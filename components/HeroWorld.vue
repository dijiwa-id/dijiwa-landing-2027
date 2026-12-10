<script setup lang="ts">
// Hero background — Dijiwa's real identity, alive: a perspective wireframe terrain of rolling low-poly waves
// and the red wireframe low-poly sphere rising behind the hills. Canvas 2D (no GPU requirement), batched strokes.
import { makeSphere, terrainHeight } from '~/webgl/identity.js'
import { mulberry32 } from '~/webgl/poisson.js'
const props = withDefaults(defineProps<{ seed?: number; scrollFx?: boolean; sphere?: boolean; glow?: number }>(), { seed: 5, scrollFx: true, sphere: true, glow: 0.2 })
const cv = ref<HTMLCanvasElement | null>(null)

onMounted(() => {
  const canvas = cv.value!, ctx = canvas.getContext('2d')!
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 760
  const BG = '#181616'
  const sphere = makeSphere(props.seed, mobile ? 240 : 340)
  const rnd = mulberry32(31)
  const stars = Array.from({ length: mobile ? 36 : 70 }, () => ({ x: rnd(), y: rnd(), r: 0.5 + rnd() * 1.1, a: 0.25 + rnd() * 0.5, ph: rnd() * 6.28 }))
  const DX = mobile ? 0.6 : 0.3, HALF = mobile ? 100 : 190, ROWS = mobile ? 40 : 62
  const Z0 = 3.3, Z1 = 78, CAM = 2.2
  const ripples: { x: number; z: number; t0: number }[] = []
  let W = 0, H = 0, dpr = 1, colStep = 1, raf = 0, visible = true, t = 0, last = 0
  let px = 0, py = 0, tpx = 0, tpy = 0, scrollY0 = 0, lastRip = 0, slow = 0
  // constellation: each star links to its two nearest neighbours
  const links: [number, number][] = []
  { const seen = new Set<string>(); stars.forEach((a, i) => { stars.map((b, j) => [j, Math.hypot((a.x - b.x) * 1.6, a.y - b.y)] as [number, number]).filter(([j]) => j !== i).sort((u, v) => u[1] - v[1]).slice(0, 2).forEach(([j, d]) => { const key = i < j ? i + '-' + j : j + '-' + i; if (d < 0.17 && !seen.has(key)) { seen.add(key); links.push([i, j]) } }) }) }
  const lit = new Float32Array(stars.length), SP = new Float32Array(stars.length * 2)
  const sparks: { x: number; y: number; vx: number; vy: number; t0: number; life: number }[] = []
  const PN = mobile ? 2 : 3
  type Pulse = { si: number; t0: number; dur: number; sg: number; hit: boolean }
  const mk = (t0: number): Pulse => ({ si: Math.floor(rnd() * stars.length), t0, dur: 2.2 + rnd() * 1.8, sg: rnd() < 0.5 ? -1 : 1, hit: false })
  const pulses: Pulse[] = Array.from({ length: PN }, (_, i) => mk(3.5 + i * 4.2 + rnd() * 2))
  const flashes: { x: number; y: number; t0: number; ang: number }[] = []
  const edgeThr = sphere.edges.map(() => rnd() * 0.85)
  const hbuf = Array.from({ length: ROWS + 1 }, () => new Float32Array(HALF * 2 + 1))

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5); W = r.width; H = r.height
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (!reduce) t += dt * 0.5
    // adaptive quality: halve terrain columns if we can't hold ~35fps for 2s
    slow = dt > 0.03 ? slow + dt : Math.max(0, slow - dt); if (slow > 2 && colStep === 1) colStep = 2
    px += (tpx - px) * 0.05; py += (tpy - py) * 0.05
    const scroll = Math.min(900, scrollY0), amp = 0.62 + Math.min(1, scroll / 650) * 0.3
    const f = Math.max(W * 0.5, 520), hy = H * 0.68 - scroll * 0.06
    ctx.clearRect(0, 0, W, H)

    // constellation: gently drifting stars (no pointer interaction)
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i]
      const X = st.x * W + Math.sin(t * 0.8 + st.ph) * 10 * st.r, Y = st.y * hy * 0.95 + Math.cos(t * 0.6 + st.ph * 1.7) * 7 * st.r
      SP[i * 2] = X; SP[i * 2 + 1] = Y
    }
    ctx.fillStyle = '#e8e4d8'
    for (let i = 0; i < stars.length; i++) { const st = stars[i]; ctx.globalAlpha = Math.min(1, st.a * (0.65 + 0.35 * Math.sin(t * 1.4 + st.ph))); ctx.beginPath(); ctx.arc(SP[i * 2], SP[i * 2 + 1], st.r, 0, 6.283); ctx.fill() }
    ctx.lineWidth = 0.7; ctx.strokeStyle = '#ff7a6a'
    for (const [i, j] of links) { const l = Math.max(lit[i], lit[j]); ctx.globalAlpha = Math.min(0.7, 0.035 + l * 0.28); ctx.beginPath(); ctx.moveTo(SP[i * 2], SP[i * 2 + 1]); ctx.lineTo(SP[j * 2], SP[j * 2 + 1]); ctx.stroke() }
    ctx.fillStyle = '#ffb4a4'
    for (let i = 0; i < stars.length; i++) { if (lit[i] > 0.03) { ctx.globalAlpha = Math.min(1, lit[i]); ctx.beginPath(); ctx.arc(SP[i * 2], SP[i * 2 + 1], 2 + lit[i] * 3, 0, 6.283); ctx.fill() } lit[i] *= 0.955 }
    ctx.globalAlpha = 1

    const R0 = Math.min(W * 0.15, H * 0.17), R = R0 * (1 + 0.016 * Math.sin(t * 1.1)), rise = (1 - Math.min(1, t / 2.6) ** 0.4) * R * 1.4
    const cx = W * 0.5 + px * 22, cy = hy - R - H * 0.16 + rise + scroll * 0.32

    // ---------------- wireframe terrain (far → near, painter's occlusion) ----------------
    ctx.fillStyle = BG; ctx.fillRect(0, hy + 2, W, H - hy)           // ground below the horizon hides the sphere's lower half
    const sc: number[] = [], lo: number[] = [], hi: number[] = []
    for (let j = 0; j <= ROWS; j++) {
      const z = Z0 * (Z1 / Z0) ** (j / ROWS), s = f / z, half = Math.min(HALF, Math.ceil((W / 2 + 160) / s / DX))
      sc.push(s); lo.push(-half); hi.push(half)
      for (let i = -half; i <= half; i++) hbuf[j][i + HALF] = terrainHeight(i * DX * 2.2, z * 1.7, t, amp, ripples) * (0.2 + 0.8 * Math.min(1, (z - Z0) / 22))
    }
    const X = (j: number, i: number) => W / 2 + px * -10 + i * DX * sc[j]
    const Y = (j: number, i: number) => hy + (CAM - hbuf[j][i + HALF]) * sc[j]
    for (let j = ROWS - 1; j >= 0; j--) {
      const a = lo[j], b = hi[j], st = colStep
      // occluding strip
      ctx.beginPath(); ctx.moveTo(X(j + 1, a), Y(j + 1, a))
      for (let i = a + st; i <= b; i += st) ctx.lineTo(X(j + 1, i), Y(j + 1, i))
      for (let i = b; i >= a; i -= st) ctx.lineTo(X(j, i), Y(j, i))
      ctx.closePath(); ctx.fillStyle = BG; ctx.fill()
      const depth = 1 - j / ROWS
      ctx.lineWidth = 0.5
      ctx.strokeStyle = '#a4a6aa'; ctx.globalAlpha = 0.06 + depth * 0.24
      ctx.beginPath()
      for (let i = a; i <= b; i += st) {
        const x0 = X(j, i), y0 = Y(j, i), x1 = X(j + 1, i), y1 = Y(j + 1, i)
        ctx.moveTo(x0, y0); ctx.lineTo(x1, y1)                                       // depth lines
        if (i + st <= b) { const xn = X(j, i + st), yn = Y(j, i + st), xf = X(j + 1, i + st), yf = Y(j + 1, i + st); ctx.lineTo(xn, yn); ctx.moveTo(x0, y0); ctx.lineTo(xn, yn); if (((i / st) + j) & 1) { ctx.moveTo(x0, y0); ctx.lineTo(xf, yf) } else { ctx.moveTo(xn, yn); ctx.lineTo(x1, y1) } }
      }
      ctx.stroke()
      // crimson crest glow on the high swells (brand red)
      ctx.strokeStyle = '#ff2a35'; ctx.globalAlpha = 0.1 + depth * 0.3; ctx.beginPath()
      for (let i = a; i < b; i += st) {
        const hh = (hbuf[j][i + HALF] + hbuf[j][i + st + HALF] + hbuf[j + 1][i + HALF]) / 3
        if (hh > 1.9) { ctx.moveTo(X(j, i), Y(j, i)); ctx.lineTo(X(j, i + st), Y(j, i + st)); ctx.lineTo(X(j + 1, i + st), Y(j + 1, i + st)) }
      }
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    {   // one continuous wash that deepens all the way to the bottom edge — no horizon line
      const y0 = H * 0.2, fg = ctx.createLinearGradient(0, y0, 0, H)
      for (let k = 0; k <= 8; k++) { const u = k / 8; fg.addColorStop(u, `rgba(225,6,19,${(props.glow * u ** 2.2).toFixed(4)})`) }
      ctx.fillStyle = fg; ctx.fillRect(0, y0, W, H - y0)
    }

    // ---------------- red wireframe sphere (assembles, breathes, orbits) ----------------
    if (props.sphere) {
    const reveal = Math.min(1, t / 2.4), yaw = t * 0.2 + px * 0.5, tilt = -0.38 + py * 0.12
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt)
    const P = sphere.points.map(([x, y, z]) => { const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw, y2 = y * ct - z1 * st, z2 = y * st + z1 * ct; return [cx + x1 * R, cy + y2 * R, z2, y2] })
    const B = 6, buckets: number[][][] = Array.from({ length: B }, () => [])
    sphere.edges.forEach(([a, b], k) => {
      if (edgeThr[k] > reveal) return
      const pa = P[a], pb = P[b], z = (pa[2] + pb[2]) / 2, bi = Math.min(B - 1, Math.max(0, Math.floor(((z + 1) / 2) * B)))
      buckets[bi].push([pa[0], pa[1], pb[0], pb[1]])
    })
    ctx.lineWidth = 0.8; ctx.strokeStyle = '#e10613'
    buckets.forEach((arr, i) => { ctx.globalAlpha = 0.1 + 0.55 * (i / (B - 1)) ** 1.5; ctx.beginPath(); for (const l of arr) { ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]) } ctx.stroke() })
    // meteors leave a star node and drop onto the sphere: thin tapered streak, a small flash, a fine spray of tiny sparks
    for (let i = 0; i < pulses.length; i++) {
      const pl = pulses[i], p = (t - pl.t0) / pl.dur
      if (p < 0) continue
      const sx = SP[pl.si * 2], sy = SP[pl.si * 2 + 1]
      const dx = sx - cx, dy = sy - cy, d = Math.hypot(dx, dy) || 1
      const tx = cx + (dx / d) * R * 1.01, ty = cy + (dy / d) * R * 1.01
      const qx = (sx + tx) / 2 - (ty - sy) * 0.07 * pl.sg, qy = (sy + ty) / 2 + (tx - sx) * 0.07 * pl.sg
      const at = (u: number) => { const k = 1 - u; return [k * k * sx + 2 * k * u * qx + u * u * tx, k * k * sy + 2 * k * u * qy + u * u * ty] }
      if (p < 1) {
        if (p < 0.12) lit[pl.si] = 1
        const e = Math.min(1, p) ** 2.1, head = at(e), L = 16
        ctx.lineCap = 'round'
        for (let k = 0; k < L; k++) {
          const a0 = at(Math.max(0, e - k * 0.016)), b0 = at(Math.max(0, e - (k + 1) * 0.016)), f = 1 - k / L
          ctx.strokeStyle = `rgba(255,${Math.round(236 - 120 * (k / L))},${Math.round(215 - 150 * (k / L))},${(f ** 1.5 * 0.85).toFixed(3)})`; ctx.lineWidth = 0.6 + 1.6 * f
          ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(b0[0], b0[1]); ctx.stroke()
        }
        ctx.lineCap = 'butt'; ctx.fillStyle = '#fff6e6'; ctx.beginPath(); ctx.arc(head[0], head[1], 1.8, 0, 6.283); ctx.fill()
      } else if (!pl.hit) {
        pl.hit = true; const ang = Math.atan2(dy, dx)
        flashes.push({ x: tx, y: ty, t0: t, ang }); if (flashes.length > 4) flashes.shift()
        for (let n = 0; n < 70; n++) { const a = ang + (rnd() - 0.5) * 2.6, v = 40 + rnd() ** 1.4 * 190; sparks.push({ x: tx, y: ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: t, life: 0.6 + rnd() * 1 }) }
        if (sparks.length > 260) sparks.splice(0, sparks.length - 260)
      }
      if (p > 1.05) pulses[i] = mk(t + 4.5 + rnd() * 5)
    }
    ctx.globalCompositeOperation = 'lighter'
    for (let q = sparks.length - 1; q >= 0; q--) {   // tiny dots under light gravity, cooling from warm white to red
      const sp = sparks[q], a = t - sp.t0, k = a / sp.life
      if (k >= 1) { sparks.splice(q, 1); continue }
      ctx.fillStyle = `rgba(${k < 0.4 ? '255,226,180' : '255,120,70'},${((1 - k) ** 1.3).toFixed(3)})`
      ctx.beginPath(); ctx.arc(sp.x + sp.vx * a, sp.y + sp.vy * a + 70 * a * a, 0.35 + 0.65 * (1 - k), 0, 6.283); ctx.fill()
    }
    for (let q = flashes.length - 1; q >= 0; q--) {   // small soft flash at the point of impact
      const f = flashes[q], k = (t - f.t0) / 0.45
      if (k >= 1) { flashes.splice(q, 1); continue }
      const rad = 6 + k * 20, g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad)
      g.addColorStop(0, `rgba(255,245,225,${(0.8 * (1 - k)).toFixed(3)})`); g.addColorStop(1, 'rgba(255,110,60,0)')
      ctx.fillStyle = g; ctx.fillRect(f.x - rad, f.y - rad, rad * 2, rad * 2)
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1
    }
  }

  const loop = (now: number) => { raf = requestAnimationFrame(loop); if (visible && !document.hidden) { try { frame(now) } catch (e) { console.error('[HeroWorld]', e) } } }
  const onMove = (e: PointerEvent) => {
    tpx = (e.clientX / innerWidth - 0.5) * 2; tpy = (e.clientY / innerHeight - 0.5) * 2
    const r = canvas.getBoundingClientRect(), now = performance.now(), hy = H * 0.68
    if (now - lastRip > 140 && e.clientY - r.top > hy + 30) {
      lastRip = now; const f = Math.max(W * 0.5, 520), z = (CAM * f) / (e.clientY - r.top - hy)
      ripples.push({ x: ((e.clientX - r.left - W / 2) / (f / z)), z, t0: t }); if (ripples.length > 7) ripples.shift()
    }
  }
  const onScroll = () => props.scrollFx && (scrollY0 = window.scrollY || document.documentElement.scrollTop || 0)
  resize(); onScroll()
  const ro = new ResizeObserver(resize); ro.observe(canvas)
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting)); io.observe(canvas)
  if (reduce) { t = 2.5; frame(performance.now()); onBeforeUnmount(() => { ro.disconnect(); io.disconnect() }); return }
  addEventListener('pointermove', onMove, { passive: true }); addEventListener('scroll', onScroll, { passive: true })
  raf = requestAnimationFrame(loop)
  onBeforeUnmount(() => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', onMove); removeEventListener('scroll', onScroll) })
})
</script>

<template>
  <canvas ref="cv" class="pointer-events-none absolute inset-0 block h-full w-full" aria-hidden="true" />
</template>
