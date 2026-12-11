// dijiwa.labs Spatial Engine — Three.js WebGPURenderer (auto/forced WebGL2 backend) + TSL + GSAP.
// Implements TDD §4.2/§4.3: inertial pan/zoom camera, GPU raycast hover, frustum culling w/ VRAM release,
// velocity-based post-processing, seamless card-to-page morph.
import * as THREE from 'three/webgpu'
import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { createCardMaterial, createPostPipeline } from './shaders.js'
import { createVertexWorld } from './world.js'
import { poissonDisc } from './poisson.js'
import { bentoRects } from './bentoLayout.js'

gsap.registerPlugin(CustomEase)
CustomEase.create('dijiwa', 'M0,0 C0.7,0 0.1,1 1,1') // expo.inOut-ish, matches TDD focus feel

const CARD_BASE = { '16:9': [480, 270], '4:5': [300, 375], '1:1': [360, 360] }
const MARGIN = 1.25      // frustum margin buffer (TDD: 25%)
const RELEASE = 2.4      // beyond this multiple of the view → texture released from VRAM
const FOV = 45

export class SpatialEngine {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {Array} projects  CMS projects
   * @param {{backend?:'auto'|'webgl', reducedMotion?:boolean, isMobile?:boolean, ktx2?:string[]}} opts
   */
  constructor(canvas, projects, opts = {}) {
    this.canvas = canvas
    this.projects = projects
    this.opts = opts
    this.reducedMotion = !!opts.reducedMotion
    this.isMobile = !!opts.isMobile
    this.ktx2Slugs = new Set(opts.ktx2 || [])

    this.meshes = []
    this.isDisposed = false
    this.active = false
    this.transitioning = false
    this.focused = null
    this.saved = null
    this.listeners = {}

    // Camera physics state
    this.cameraTarget = new THREE.Vector3(0, 0, 1900)
    this.cameraCurrent = new THREE.Vector3(0, 0, 1900)
    this.momentum = new THREE.Vector2()
    this.damping = this.reducedMotion ? 1 : 0.085
    this.bounds = { minX: -3200, maxX: 3200, minY: -2400, maxY: 2400, minZ: 450, maxZ: 2600 }

    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2(-999, -999)
    this.pointerPx = { x: 0, y: 0 }
    this.hoveredMesh = null
    this.hoverUV = null
    this.tilt = new Set()
    this.pointerDirty = false
    this.dragging = false
    this.pointers = new Map()
    this.velocity = 0
    this.filter = null

    this.frame = 0
    this.fps = 60
    this.lowFpsSince = 0
    this.qualityLevel = 2 // 2 full, 1 no post, 0 dpr 1
    this.backendName = 'unknown'
    this.stats = { loaded: 0, released: 0, vramMB: 0, visible: 0 }
    this._queue = []
    this._inflight = 0
  }

  // ---------------------------------------------------------------- events
  on(name, fn) { (this.listeners[name] ||= new Set()).add(fn); return () => this.listeners[name].delete(fn) }
  emit(name, payload) { this.listeners[name]?.forEach((fn) => fn(payload)) }

  // ---------------------------------------------------------------- init
  async init({ onProgress } = {}) {
    const forceWebGL = this.opts.backend === 'webgl'
    this.renderer = new THREE.WebGPURenderer({
      canvas: this.canvas, antialias: !this.isMobile, powerPreference: 'high-performance', forceWebGL
    })
    await this.renderer.init()
    this.backendName = this.renderer.backend?.isWebGPUBackend ? 'webgpu' : 'webgl2'
    this.dprCap = this.isMobile ? 1.75 : 2
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.dprCap))
    this.renderer.setSize(window.innerWidth, window.innerHeight, false)

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#191718')
    this.camera = new THREE.PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, 10, 6000)
    this.camera.position.copy(this.cameraCurrent)

    this.placeholder = new THREE.DataTexture(new Uint8Array([24, 24, 26, 255]), 1, 1)
    this.placeholder.colorSpace = THREE.SRGBColorSpace
    this.placeholder.needsUpdate = true
    this.cardGeometry = new THREE.PlaneGeometry(1, 1)

    // Dijiwa "vertex world": sky + poly sun + low-poly mountains + vertex network + rippling faceted water
    this.vworld = createVertexWorld({ isMobile: this.isMobile, reducedMotion: this.reducedMotion })
    this.world = this.vworld.group
    this.scene.add(this.world)
    this._wake = { x: 0, y: 0, t: 0 }

    this.buildProjectCards()

    if (!this.reducedMotion && this.opts.postFx !== false) {
      this.post = createPostPipeline(this.renderer, this.scene, this.camera)
      this.post.uniforms.uStrength.value = this.isMobile ? 0.55 : 1
    }

    this.bindEvents()
    await this.preloadPriority(onProgress)
    this.updateCulling(true)
    this.renderer.setAnimationLoop((t) => this.render(t))
    this.active = true
    this.emit('ready', { backend: this.backendName })
    return this
  }

  buildProjectCards() {
    // Procedural fallback coordinates for any project lacking (0,0,0) config (Poisson disc)
    const needs = this.projects.filter((p) => !p.spatialConfig || (p.spatialConfig.posX === 0 && p.spatialConfig.posY === 0))
    const auto = needs.length ? poissonDisc({ width: 5200, height: 3600, minDist: 640, count: needs.length }) : []
    let ai = 0
    for (const item of this.projects) {
      const sc = item.spatialConfig
      const pos = auto.length && needs.includes(item) ? auto[ai++] : { x: sc.posX, y: sc.posY, z: sc.posZ }
      const [bw, bh] = CARD_BASE[sc.cardAspectRatio] || CARD_BASE['16:9']
      const s = sc.cardScale || 1
      const { material, texNode, uniforms } = createCardMaterial(this.placeholder, item.accentColor)
      const mesh = new THREE.Mesh(this.cardGeometry, material)
      mesh.position.set(pos.x, pos.y, pos.z)
      mesh.scale.set(bw * s, bh * s, 1); uniforms.uAspect.value = bw / bh
      mesh.userData = { project: item, uniforms, texNode, w: bw * s, h: bh * s, base: { x: pos.x, y: pos.y, z: pos.z }, state: 'idle', tex: null, bytes: 0, farFrames: 0, dim: false }
      this.scene.add(mesh)
      this.meshes.push(mesh)
    }
  }

  // ---------------------------------------------------------------- textures (progressive, VRAM-aware)
  async loadTextureFor(mesh) {
    const ud = mesh.userData
    if (ud.state !== 'idle') return
    ud.state = 'loading'
    const url = ud.project.canvasMedia.thumbnailFallbackWebp
    try {
      let tex = null
      const gallery = ud.project.canvasMedia.gallery || []
      // Projects with several images are shown as a bento of ALL their images (cover + gallery) instead of one picture.
      if (gallery.length) tex = await this.composeBento(ud.project, ud.project.spatialConfig?.cardAspectRatio).catch((e) => { console.warn('[engine] bento failed, using cover', e); return null })
      if (!tex && this.ktx2Slugs.has(ud.project.slug) && !gallery.length) tex = await this.loadKtx2(ud.project.canvasMedia.thumbnailKtx2Url).catch(() => null)
      if (!tex) tex = await new THREE.TextureLoader().loadAsync(url)
      if (this.isDisposed) { tex.dispose(); return }
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = this.isMobile ? 2 : 8
      if (ud.state !== 'loading') { tex.dispose(); return }
      ud.tex = tex
      ud.texNode.value = tex
      const img = tex.image
      ud.bytes = tex.isCompressedTexture ? (tex.mipmaps?.[0]?.data?.byteLength || 0) * 1.33 : (img?.width || 1024) * (img?.height || 576) * 4 * 1.33
      ud.state = 'loaded'
      this.stats.loaded++
      this.recountVram()
      gsap.fromTo(ud.uniforms.uReveal, { value: 0 }, { value: 1, duration: 0.5 })
    } catch (e) {
      ud.state = 'idle'
      console.warn('[engine] texture failed', url, e)
    }
  }

  /** Current on-screen rect (CSS px) of a project's card — lets the DOM popup fly its pictures out of the card. */
  getScreenRect(slug) {
    const m = this.meshes.find((x) => x.userData.project.slug === slug); if (!m) return null
    const cam = this.camera, ud = m.userData, v = new THREE.Vector3()
    cam.updateMatrixWorld(); const W = this.canvas?.clientWidth || window.innerWidth, H = this.canvas?.clientHeight || window.innerHeight
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v.set(m.position.x + (sx * ud.w) / 2 * (m.scale.x / ud.w), m.position.y + (sy * ud.h) / 2 * (m.scale.y / ud.h), m.position.z).project(cam)
      const px = (v.x * 0.5 + 0.5) * W, py = (-v.y * 0.5 + 0.5) * H
      x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py)
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
  }

  /** Draw cover + gallery into one canvas laid out like the DOM bento (1: full · 2: halves · 3: big + 2 stacked · 4: big + wide + 2 squares). */
  async composeBento(item, aspect = '16:9') {
    const urls = [item.canvasMedia.thumbnailFallbackWebp, ...(item.canvasMedia.gallery || [])].filter(Boolean).slice(0, 4)
    const media = (await Promise.all(urls.map((u) => this.loadDrawable(u)))).filter(Boolean)
    if (!media.length) throw new Error('no drawable media')
    const k = this.isMobile ? 0.75 : 1
    const [cw, ch] = ({ '16:9': [1280, 720], '4:5': [960, 1200], '1:1': [1080, 1080] }[aspect] || [1280, 720]).map((v) => Math.round(v * k))
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch
    const g = cv.getContext('2d'); g.fillStyle = '#100e0e'; g.fillRect(0, 0, cw, ch)
    const rects = bentoRects(media.length, ch > cw)
    const gap = Math.max(4, Math.round(Math.min(cw, ch) * 0.012)), rad = gap * 2.2
    media.forEach((m, i) => {
      const [fx, fy, fw, fh] = rects[i]
      const x = fx * cw + gap / 2, y = fy * ch + gap / 2, w = fw * cw - gap, h = fh * ch - gap
      const sw = m.videoWidth || m.naturalWidth || m.width, sh = m.videoHeight || m.naturalHeight || m.height
      const sc = Math.max(w / sw, h / sh), dw = sw * sc, dh = sh * sc   // object-fit: cover
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, rad); g.clip()
      g.drawImage(m, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
      g.restore()
    })
    return new THREE.CanvasTexture(cv)
  }

  /** Image → decoded <img>; mp4 → <video> parked on an early frame. Resolves null on failure so one bad file never blanks the card. */
  loadDrawable(url) {
    return new Promise((resolve) => {
      const done = (v) => resolve(v), t = setTimeout(() => done(null), 8000)
      if (/\.(mp4|webm)(\?|$)/i.test(url)) {
        const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'
        v.onloadeddata = () => { v.currentTime = Math.min(0.4, (v.duration || 1) / 2) }
        v.onseeked = () => { clearTimeout(t); done(v) }
        v.onerror = () => { clearTimeout(t); done(null) }
        v.src = url
      } else {
        const img = new Image(); img.decoding = 'async'
        img.onload = () => { clearTimeout(t); done(img) }; img.onerror = () => { clearTimeout(t); done(null) }
        img.src = url
      }
    })
  }

  async loadKtx2(url) {
    if (!this._ktx2) {
      const { KTX2Loader } = await import('three/examples/jsm/loaders/KTX2Loader.js')
      this._ktx2 = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(this.renderer)
    }
    return this._ktx2.loadAsync(url)
  }

  releaseTexture(mesh) {
    const ud = mesh.userData
    if (ud.state !== 'loaded') return
    ud.texNode.value = this.placeholder
    ud.tex?.dispose()
    ud.tex = null; ud.bytes = 0; ud.state = 'idle'
    this.stats.released++
    this.recountVram()
  }
  recountVram() {
    this.stats.vramMB = +(this.meshes.reduce((a, m) => a + m.userData.bytes, 0) / 1048576).toFixed(1)
  }

  enqueue(mesh) {
    if (mesh.userData.state !== 'idle' || this._queue.includes(mesh)) return
    this._queue.push(mesh); this.pump()
  }
  pump() {
    while (this._inflight < 4 && this._queue.length) {
      const m = this._queue.shift()
      this._inflight++
      this.loadTextureFor(m).finally(() => { this._inflight--; this.pump() })
    }
  }

  async preloadPriority(onProgress) {
    // Closest cards to the start camera first, resolved with Promise.all with 0–100% progress (TDD §4.1)
    const sorted = [...this.meshes].sort((a, b) => Math.hypot(a.position.x, a.position.y) - Math.hypot(b.position.x, b.position.y))
    const priority = sorted.slice(0, 8)
    let done = 0
    onProgress?.(0)
    await Promise.all(priority.map((m) => this.loadTextureFor(m).finally(() => onProgress?.(Math.round((++done / priority.length) * 100)))))
  }

  // ---------------------------------------------------------------- culling (frustum + margin, VRAM release)
  updateCulling(force = false) {
    const cam = this.cameraCurrent
    const halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), halfW = halfH * this.camera.aspect
    let visible = 0
    for (const m of this.meshes) {
      const ud = m.userData
      const dist = Math.max(50, cam.z - m.position.z)
      const hx = dist * halfW, hy = dist * halfH
      const dx = Math.abs(m.position.x - cam.x) - m.scale.x / 2
      const dy = Math.abs(m.position.y - cam.y) - m.scale.y / 2
      const inView = dx < hx * MARGIN && dy < hy * MARGIN
      const far = dx > hx * RELEASE || dy > hy * RELEASE
      m.visible = inView || this.focused === m
      if (m.visible) visible++
      if (inView) { ud.farFrames = 0; if (ud.state === 'idle') this.enqueue(m) }
      else if (far && ud.state === 'loaded' && ++ud.farFrames > (force ? 0 : 3)) this.releaseTexture(m)
    }
    this.stats.visible = visible
  }

  // ---------------------------------------------------------------- input
  bindEvents() {
    const c = this.canvas
    this._on = (t, e, fn, o) => { t.addEventListener(e, fn, o); (this._unbind ||= []).push(() => t.removeEventListener(e, fn, o)) }
    this._on(c, 'pointerdown', (e) => this.onPointerDown(e))
    this._on(window, 'pointermove', (e) => this.onPointerMove(e))
    this._on(window, 'pointerup', (e) => this.onPointerUp(e))
    this._on(window, 'pointercancel', (e) => this.onPointerUp(e))
    this._on(c, 'wheel', (e) => this.onWheel(e), { passive: false })
    this._on(c, 'keydown', (e) => this.onKey(e))
    this._on(c, 'pointerleave', () => { this.pointer.set(-999, -999); this.pointerDirty = true })
    this._on(window, 'resize', () => this.resize())
    this._on(c, 'webglcontextlost', (e) => { e.preventDefault(); this.emit('contextlost') })
    this._on(document, 'visibilitychange', () => { this._hidden = document.hidden })
  }

  worldPerPx() { return (2 * this.cameraCurrent.z * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / window.innerHeight }

  onPointerDown(e) {
    if (!this.canInteract()) return
    this.canvas.setPointerCapture?.(e.pointerId)
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    this.dragging = true
    this.downInfo = { x: e.clientX, y: e.clientY, t: performance.now() }
    this.momentum.set(0, 0)
    this.canvas.style.cursor = 'grabbing'
    if (this.pointers.size === 2) this.pinchDist = this.pinchDistance()
  }
  pinchDistance() { const [a, b] = [...this.pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  onPointerMove(e) {
    this.pointerPx = { x: e.clientX, y: e.clientY }
    this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
    this.pointerDirty = true
    if (!this.dragging || !this.pointers.has(e.pointerId)) return
    const prev = this.pointers.get(e.pointerId)
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (this.pointers.size >= 2) { // pinch-to-zoom
      const d = this.pinchDistance()
      if (this.pinchDist) this.zoomBy(this.pinchDist / d, true)
      this.pinchDist = d
      return
    }
    const k = this.worldPerPx()
    this.cameraTarget.x -= dx * k
    this.cameraTarget.y += dy * k
    this.momentum.set(-dx * k, dy * k).multiplyScalar(0.9).add(this.momentum.multiplyScalar(0.1)) // smoothed release velocity
  }
  onPointerUp(e) {
    if (!this.pointers.has(e.pointerId)) return
    this.pointers.delete(e.pointerId)
    if (this.pointers.size < 2) this.pinchDist = 0
    if (this.pointers.size === 0) {
      this.dragging = false
      this.canvas.style.cursor = this.hoveredMesh ? 'pointer' : 'grab'
      const d = this.downInfo
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6 && performance.now() - d.t < 450) this.handleClick(e)
      this.downInfo = null
    }
  }
  onWheel(e) {
    if (!this.canInteract()) return
    e.preventDefault()
    if (e.ctrlKey || e.metaKey) { this.zoomBy(Math.exp(e.deltaY * 0.0022), false); return } // trackpad pinch / ctrl+wheel
    const k = this.worldPerPx() * (e.deltaMode === 1 ? 16 : 1)
    this.momentum.x += e.deltaX * k * 0.12
    this.momentum.y -= e.deltaY * k * 0.12
    this.cameraTarget.x += e.deltaX * k * 0.5
    this.cameraTarget.y -= e.deltaY * k * 0.5
  }
  onKey(e) {
    if (!this.canInteract()) return
    const step = this.worldPerPx() * 140
    const map = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }
    if (map[e.key]) { this.cameraTarget.x += map[e.key][0] * step; this.cameraTarget.y += map[e.key][1] * step; e.preventDefault() }
    else if (e.key === '+' || e.key === '=') { this.zoomBy(0.8); e.preventDefault() }
    else if (e.key === '-' || e.key === '_') { this.zoomBy(1.25); e.preventDefault() }
    else if (e.key === '0' || e.key === 'Home') { this.reset(); e.preventDefault() }
    else if ((e.key === 'Enter' || e.key === ' ') && this.hoveredMesh) { this.select(this.hoveredMesh); e.preventDefault() }
  }
  canInteract() { return this.active && !this.transitioning && !this.focused }

  zoomBy(factor, immediate = false) {
    this.cameraTarget.z = THREE.MathUtils.clamp(this.cameraTarget.z * factor, this.bounds.minZ, this.bounds.maxZ)
    if (immediate) this.cameraCurrent.z = this.cameraTarget.z
  }
  reset() { this.flyTo(0, 0, 1900) }
  flyTo(x, y, z, duration = 1.0) {
    this.momentum.set(0, 0)
    gsap.to(this.cameraTarget, { x, y, z, duration: this.reducedMotion ? 0.01 : duration, ease: 'dijiwa', overwrite: true })
  }
  flyToProject(slug) {
    const m = this.meshes.find((x) => x.userData.project.slug === slug)
    if (m) this.flyTo(m.position.x, m.position.y, 1050)
    return !!m
  }

  // ---------------------------------------------------------------- interaction: raycast hover / click
  updateHover() {
    if (this.dragging || !this.canInteract()) return
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const hits = this.raycaster.intersectObjects(this.meshes.filter((m) => m.visible && !m.userData.dim))
    const hit = hits.length ? hits[0].object : null
    this.hoverUV = hit && hits[0].uv ? hits[0].uv : null
    if (hit !== this.hoveredMesh) {
      const prev = this.hoveredMesh
      if (prev) { gsap.to(prev.userData.uniforms.uHover, { value: 0, duration: 0.4, overwrite: true }); this.lift(prev, false) }
      if (hit) { gsap.to(hit.userData.uniforms.uHover, { value: 1, duration: 0.4, overwrite: true }); this.lift(hit, true) }
      if (hit) this.vworld.ripple(hit.position.x, hit.position.y - hit.scale.y * 0.5, 0.9)
      this.hoveredMesh = hit
      this.canvas.style.cursor = hit ? 'pointer' : 'grab'
      this.emit('hover', hit ? { project: hit.userData.project } : null)
    }
    if (hit) this.emit('hovermove', { x: this.pointerPx.x, y: this.pointerPx.y })
  }
  /** Hover affordance: the card rises ~4% and (in updateTilt) leans gently toward the pointer. Skipped for reduced motion. */
  lift(m, on) {
    if (this.reducedMotion) return
    const ud = m.userData, k = on ? 1.04 : 1
    gsap.to(m.scale, { x: ud.w * k, y: ud.h * k, duration: on ? 0.45 : 0.6, ease: 'power3.out', overwrite: 'auto' })
    if (on) this.tilt.add(m)
  }
  updateTilt() {
    if (!this.tilt.size) return
    for (const m of this.tilt) {
      const on = m === this.hoveredMesh && !this.transitioning && this.hoverUV
      const ty = on ? (this.hoverUV.x - 0.5) * 0.14 : 0, tx = on ? -(this.hoverUV.y - 0.5) * 0.14 : 0
      m.rotation.y += (ty - m.rotation.y) * 0.14; m.rotation.x += (tx - m.rotation.x) * 0.14
      if (!on && Math.abs(m.rotation.x) + Math.abs(m.rotation.y) < 0.0008) { m.rotation.set(0, 0, 0); this.tilt.delete(m) }
    }
  }
  handleClick(e) {
    this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const hits = this.raycaster.intersectObjects(this.meshes.filter((m) => m.visible && !m.userData.dim))
    if (hits.length) { const o = hits[0].object; this.vworld.ripple(o.position.x, o.position.y, 2) ; this.select(o) }
    else this.rippleAtPointer(2)
  }
  /** Drop a ripple on the water plane under the pointer (throttled by distance/time). */
  rippleAtPointer(amp, spacing = 0) {
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const p = this.vworld.pointOnWater(this.raycaster)
    if (!p) return
    const w = this._wake, now = performance.now()
    if (spacing && (Math.hypot(p.x - w.x, p.y - w.y) < spacing || now - w.t < 110)) return
    w.x = p.x; w.y = p.y; w.t = now
    this.vworld.ripple(p.x, p.y, amp)
  }
  select(mesh) { this.emit('select', { project: mesh.userData.project }) }

  // ---------------------------------------------------------------- transitions: card ↔ page morph (TDD §4.3)
  focusOnProject(slug, onComplete) {
    const mesh = this.meshes.find((m) => m.userData.project.slug === slug)
    if (!mesh) { onComplete?.(); return }
    this.transitioning = true
    this.saved = { x: this.cameraTarget.x, y: this.cameraTarget.y, z: this.cameraTarget.z }
    this.momentum.set(0, 0)
    this.focused = mesh
    mesh.visible = true
    const ud = mesh.userData
    const aspect = window.innerWidth / window.innerHeight
    const cardAspect = ud.w / ud.h
    const cover = Math.max(1, aspect / cardAspect)                          // mesh interpolates to fill viewport
    const dist = (ud.h * cover) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))
    const dur = this.reducedMotion ? 0.01 : 1.1
    this.hoveredMesh = null
    this.emit('hover', null)
    gsap.killTweensOf(mesh.scale)   // a running hover-lift must not fight the morph
    const tl = gsap.timeline({ onComplete: () => { this.transitioning = false; onComplete?.() } })
    tl.to(this.cameraTarget, { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z + dist, duration: dur, ease: 'dijiwa' }, 0)
    tl.to(mesh.scale, { x: ud.w * cover, y: ud.h * cover, duration: dur, ease: 'dijiwa' }, 0)
    tl.to(ud.uniforms.uHover, { value: 0, duration: dur * 0.5 }, 0)
    for (const m of this.meshes) if (m !== mesh) tl.to(m.userData.uniforms.uFade, { value: 0, duration: dur * 0.6, ease: 'power2.out' }, 0)
    tl.to(this.world.position, { z: -900, duration: dur, ease: 'dijiwa' }, 0)
  }

  restoreFromFocus(onComplete) {
    const mesh = this.focused
    if (!mesh) { onComplete?.(); return }
    this.transitioning = true
    this.active = true
    const ud = mesh.userData
    const dur = this.reducedMotion ? 0.01 : 1.0
    const s = this.saved || { x: 0, y: 0, z: 1900 }
    const tl = gsap.timeline({ onComplete: () => { this.focused = null; this.transitioning = false; onComplete?.() } })
    tl.to(this.cameraTarget, { ...s, duration: dur, ease: 'dijiwa' }, 0)
    tl.to(mesh.scale, { x: ud.w, y: ud.h, duration: dur, ease: 'dijiwa' }, 0)
    for (const m of this.meshes) if (m !== mesh) tl.to(m.userData.uniforms.uFade, { value: 1, duration: dur * 0.7, ease: 'power2.in' }, dur * 0.3)
    tl.to(this.world.position, { z: 0, duration: dur, ease: 'dijiwa' }, 0)
  }

  /** Category filter (Industry Index drawer). null = show all. */
  setFilter(slug) {
    this.filter = slug
    for (const m of this.meshes) {
      const dim = !!slug && m.userData.project.industryCategory.slug !== slug
      m.userData.dim = dim
      gsap.to(m.userData.uniforms.uDim, { value: dim ? 1 : 0, duration: 0.5 })
    }
    if (this.hoveredMesh?.userData.dim) { this.lift(this.hoveredMesh, false); this.hoveredMesh = null; this.emit('hover', null) }
  }
  /** Highlight (drawer row hover) without navigating. */
  pulseProject(slug) {
    for (const m of this.meshes) gsap.to(m.userData.uniforms.uHover, { value: m.userData.project.slug === slug ? 1 : 0, duration: 0.3, overwrite: true })
  }

  // ---------------------------------------------------------------- lifecycle
  setActive(on) {
    if (this.isDisposed) return
    this.active = on
    this.renderer?.setAnimationLoop(on || this.transitioning ? (t) => this.render(t) : null)
    if (on) this.resize()
  }
  resize() {
    if (!this.renderer) return
    const w = window.innerWidth, h = window.innerHeight
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.qualityLevel === 0 ? 1 : this.dprCap))
    this.renderer.setSize(w, h, false)
  }

  adaptQuality(now) {
    if (this.fps < 32) { this.lowFpsSince ||= now; }
    else this.lowFpsSince = 0
    if (this.lowFpsSince && now - this.lowFpsSince > 3000 && this.qualityLevel > 0) {
      this.qualityLevel--; this.lowFpsSince = 0
      if (this.qualityLevel === 1 && this.post) this.post.uniforms.uStrength.value = 0
      if (this.qualityLevel === 0) this.resize()
      this.emit('quality', { level: this.qualityLevel })
    }
  }

  render(now = performance.now()) {
    if (this.isDisposed) return
    const dt = Math.min(0.05, (now - (this._last || now)) / 1000 || 0.016)
    this._last = now
    this.frame++
    this.fps += (Math.min(144, 1 / Math.max(dt, 0.001)) - this.fps) * 0.05
    if (this.frame % 30 === 0) this.adaptQuality(now)

    // Inertia: leftover drag momentum glides, exponentially decayed
    if (!this.dragging && (Math.abs(this.momentum.x) > 0.01 || Math.abs(this.momentum.y) > 0.01) && !this.transitioning) {
      this.cameraTarget.x += this.momentum.x
      this.cameraTarget.y += this.momentum.y
      this.momentum.multiplyScalar(Math.pow(0.92, dt * 60))
    }
    // Boundary clamping (skipped while focused so the morph can leave the box)
    const b = this.bounds
    if (!this.focused) {
      this.cameraTarget.x = THREE.MathUtils.clamp(this.cameraTarget.x, b.minX, b.maxX)
      this.cameraTarget.y = THREE.MathUtils.clamp(this.cameraTarget.y, b.minY, b.maxY)
    }
    this.cameraTarget.z = THREE.MathUtils.clamp(this.cameraTarget.z, this.focused ? 100 : b.minZ, b.maxZ)

    const prev = this.cameraCurrent.clone()
    const a = 1 - Math.pow(1 - this.damping, dt * 60) // frame-rate independent lerp (damping 0.085)
    this.cameraCurrent.lerp(this.cameraTarget, a)
    this.camera.position.copy(this.cameraCurrent)

    // Velocity → post-processing uniform
    const speed = prev.sub(this.cameraCurrent).length() / Math.max(60, this.cameraCurrent.z * 0.035)
    this.velocity += (Math.min(1, speed) - this.velocity) * 0.2
    if (this.post) this.post.uniforms.uVelocity.value = this.reducedMotion ? 0 : this.velocity

    this.vworld.update(dt)
    if (this.pointerDirty || speed > 0.001) {
      if (this.pointerDirty && this.pointer.x > -2 && !this.transitioning) this.rippleAtPointer(0.35 + this.velocity * 1.2, this.dragging ? 160 : 260)
      this.pointerDirty = false; this.updateHover()
    }
    this.updateTilt()
    if (this.frame % 6 === 0 || speed > 0.002) this.updateCulling()

    if (this.post && this.qualityLevel >= 1) this.post.pipeline.render()
    else this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.isDisposed = true
    this.renderer?.setAnimationLoop(null)
    gsap.killTweensOf(this.cameraTarget)
    this._unbind?.forEach((f) => f())
    for (const m of this.meshes) { m.userData.tex?.dispose(); m.material.dispose(); gsap.killTweensOf(m.userData.uniforms.uHover) }
    this.cardGeometry?.dispose(); this.vworld?.dispose()
    this.placeholder?.dispose(); this._ktx2?.dispose()
    this.post?.pipeline.dispose?.()
    this.renderer?.dispose()
    this.listeners = {}
  }
}
