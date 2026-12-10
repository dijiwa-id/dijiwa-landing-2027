// "Vertex World" — Dijiwa's backdrop for /labs: one full-bleed faceted vertex mosaic (low-poly triangles + glowing vertices)
// that ripples under the pointer, with a faint constellation of connected vertices. Clean and quiet by design.
// Everything is TSL / flat-colour geometry, so it compiles to WGSL (WebGPU) and GLSL (WebGL2).
import * as THREE from 'three/webgpu'
import {
  Fn, uniform, float, vec2, vec3, vec4, mix, smoothstep, step, floor, fract, sin, exp, pow, max, min, abs,
  length, normalize, dot, positionWorld, instanceIndex, fwidth, color
} from 'three/tsl'
import { poissonDisc } from './poisson.js'

const HORIZON = 900                 // world-Y of the mosaic's brightest band
const SUN = { x: 1150 }             // x of the soft light column in the mosaic
const C = (hex) => new THREE.Color(hex)

export function createVertexWorld({ isMobile = false, reducedMotion = false } = {}) {
  const group = new THREE.Group()
  const disposables = []
  const uTime = uniform(0)
  const track = (o) => { disposables.push(o); return o }

  const dotGeo = track(new THREE.CircleGeometry(1, 10))

  // ------------------------------------------------------------------ VERTEX CONSTELLATION (sky network)
  {
    const pts = poissonDisc({ width: 14000, height: 3200, minDist: isMobile ? 760 : 560, count: isMobile ? 36 : 70, seed: 21 })
      .map((p) => [p.x, p.y + HORIZON + 2300])
    const segs = [], seen = new Set()
    pts.forEach((a, i) => {
      pts.map((b, j) => [j, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2]).filter(([j]) => j !== i).sort((u, v) => u[1] - v[1]).slice(0, 2).forEach(([j]) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`; if (seen.has(key)) return; seen.add(key)
        segs.push(a[0], a[1], 0, pts[j][0], pts[j][1], 0)
      })
    })
    const lg = track(new THREE.BufferGeometry()); lg.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3))
    const lines = new THREE.LineSegments(lg, track(new THREE.LineBasicNodeMaterial({ color: C('#ff7a6a'), transparent: true, opacity: 0.12, depthWrite: false })))
    lines.position.z = -380; group.add(lines)
    const dm = track(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }))
    dm.colorNode = color('#fffddb'); dm.opacityNode = sin(uTime.mul(1.1).add(instanceIndex.mul(7.31))).mul(0.4).add(0.55)
    const inst = new THREE.InstancedMesh(dotGeo, dm, pts.length); const m4 = new THREE.Matrix4()
    pts.forEach((p, i) => { const s = 9 + (i % 3) * 4; m4.compose(new THREE.Vector3(p[0], p[1], 0), new THREE.Quaternion(), new THREE.Vector3(s, s, 1)); inst.setMatrixAt(i, m4) })
    inst.position.z = -379; inst.frustumCulled = false; group.add(inst)
  }

  // ------------------------------------------------------------------ WATER (faceted, rippling)
  const ripples = Array.from({ length: 5 }, () => uniform(new THREE.Vector4(0, 0, -100, 0))) // x, y, startTime, amplitude
  const waterMat = track(new THREE.MeshBasicNodeMaterial({ depthWrite: true }))
  {
    const CELL = 78
    const waveH = Fn(([pp]) => {
      let h = sin(pp.x.mul(0.0042).add(pp.y.mul(0.0021)).add(uTime.mul(0.9))).mul(10.0)
      h = h.add(sin(pp.x.mul(-0.0031).add(pp.y.mul(0.0055)).add(uTime.mul(1.3))).mul(7.0))
      h = h.add(sin(pp.x.mul(0.011).sub(pp.y.mul(0.0087)).sub(uTime.mul(1.9))).mul(3.5))
      for (const r of ripples) {
        const d = length(pp.sub(r.xy)), age = uTime.sub(r.z)
        const ring = sin(d.mul(0.028).sub(age.mul(5.5))).mul(exp(d.mul(-0.0034))).mul(exp(age.mul(-0.75))).mul(step(0.0, age)).mul(r.w)
        h = h.add(ring.mul(46.0))
      }
      return h
    })
    const p = positionWorld.xy
    const g = p.div(CELL), fl = floor(g), fr = fract(g)
    const upper = step(1.0, fr.x.add(fr.y))
    const centroid = fl.add(mix(vec2(1 / 3, 1 / 3), vec2(2 / 3, 2 / 3), upper)).mul(CELL)   // one normal per triangle → faceted
    const e = float(22.0)
    const hx = waveH(centroid.add(vec2(e, 0))).sub(waveH(centroid.sub(vec2(e, 0))))
    const hy = waveH(centroid.add(vec2(0, e))).sub(waveH(centroid.sub(vec2(0, e))))
    const n = normalize(vec3(hx.mul(-0.05), hy.mul(-0.05), 1.0))
    const L = normalize(vec3(0.18, 0.55, 0.8))
    const diff = max(dot(n, L), 0.0)
    const H = normalize(L.add(vec3(0, 0, 1)))
    const spec = pow(max(dot(n, H), 0.0), 70.0)
    const below = abs(p.y.sub(1100.0))
    const nearHorizon = exp(below.div(-2400.0))
    const sunCol = exp(p.x.sub(SUN.x).div(950.0).pow(2.0).negate())                          // reflection column under the sun
    let c = mix(color('#0c070b'), color('#3a0a18'), pow(diff, 3.0).mul(0.9))
    c = mix(c, color('#5a0d1a'), nearHorizon.mul(0.5))
    c = c.add(color('#ffb15a').mul(spec).mul(mix(float(0.55), float(2.4), sunCol)).mul(mix(float(0.5), float(1.0), nearHorizon)))
    // ripple crests catch light
    c = c.add(color('#ff6a5a').mul(smoothstep(6.0, 22.0, abs(waveH(centroid)).sub(14.0).max(0.0))).mul(0.18))
    // poly wireframe: facet edges + lattice vertices
    const edgeD = min(min(fr.x, fr.y), abs(float(1.0).sub(fr.x).sub(fr.y)).mul(0.7071))
    const fw = fwidth(edgeD).mul(1.4).add(0.002)
    const edge = float(1.0).sub(smoothstep(0.0, fw.mul(1.2), edgeD))
    const vtx = float(1.0).sub(smoothstep(0.03, 0.075, length(fr))) // dots at the lattice vertices
    c = c.add(color('#ff3a3a').mul(edge).mul(0.04).mul(nearHorizon.mul(0.8).add(0.3)))
    c = c.add(color('#ff9a8a').mul(vtx).mul(sin(uTime.mul(1.2).add(fl.x.mul(1.7)).add(fl.y.mul(2.3))).mul(0.4).add(0.6)).mul(0.14))
    waterMat.colorNode = vec4(c, 1.0)
  }
  const water = new THREE.Mesh(track(new THREE.PlaneGeometry(18000, 14000)), waterMat)
  water.position.set(0, 1500, -420); group.add(water)

  // ------------------------------------------------------------------ API
  let t = 0, idx = 0
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 420)  // z = -420
  const hit = new THREE.Vector3()
  return {
    group, waterZ: -420,
    update(dt) {
      if (reducedMotion) return
      t += dt; uTime.value = t
    },
    ripple(x, y, amp = 1) {
      if (reducedMotion) return
      ripples[idx++ % ripples.length].value.set(x, y, t, Math.min(2.4, amp))
    },
    /** project a camera ray onto the water plane */
    pointOnWater(raycaster) { return raycaster.ray.intersectPlane(plane, hit) ? hit : null },
    dispose() { disposables.forEach((d) => d.dispose?.()) }
  }
}
