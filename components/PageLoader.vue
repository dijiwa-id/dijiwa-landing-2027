<script setup lang="ts">
// First-visit loader: the Dijiwa red sphere assembles edge by edge while the counter runs (move the cursor to spin it,
// click to speed up). At 100 % the sphere ignites and the camera flies through it: a circular iris opens from its
// centre and reveals the page.
import { makeSphere } from '~/webgl/identity.js'
import { mulberry32 } from '~/webgl/poisson.js'
const emit = defineEmits<{ (e: 'reveal'): void }>()
const root = ref<HTMLElement | null>(null)
const cv = ref<HTMLCanvasElement | null>(null)
const bg = ref<HTMLElement | null>(null)
const pct = ref(0)
const phase = ref<'run' | 'out' | 'gone'>('run')

onMounted(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduce || sessionStorage.getItem('dj-loaded')) { phase.value = 'gone'; emit('reveal'); return }
  const canvas = cv.value!, ctx = canvas.getContext('2d')!, bgEl = bg.value!
  const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 760
  const { points, edges } = makeSphere(5, mobile ? 220 : 340)
  const rnd = mulberry32(11)
  const thr = edges.map(() => rnd() * 0.94)
  let W = 0, H = 0, dpr = 1, raf = 0, mx = 0, my = 0, sx = 0, sy = 0, boost = 0, fontsReady = false, shown = 0, outStart = 0, revealed = false
  const resize = () => { dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
  resize(); addEventListener('resize', resize)
  document.fonts?.ready.then(() => (fontsReady = true)).catch(() => (fontsReady = true)); setTimeout(() => (fontsReady = true), 1500)
  const move = (e: PointerEvent) => { mx = (e.clientX / W - 0.5) * 2; my = (e.clientY / H - 0.5) * 2 }
  const press = () => (boost = 1)
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', press)
  const t0 = performance.now(); let last = t0, yaw = 0.6
  const ease = (x: number) => x * x * (3 - 2 * x)

  const loop = (now: number) => {
    raf = requestAnimationFrame(loop)
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    const el = (now - t0) / 1000
    if (phase.value === 'run') {
      const target = Math.min(fontsReady ? 100 : 96, 100 * (1 - Math.exp(-(el * (1.5 + boost * 2.4)))) * 1.04)
      shown += (target - shown) * 0.1
      pct.value = Math.min(100, Math.round(shown))
      if (pct.value >= 100) { phase.value = 'out'; outStart = now; sessionStorage.setItem('dj-loaded', '1') }
    }
    sx += (mx - sx) * 0.06; sy += (my - sy) * 0.06
    const q = phase.value === 'out' ? Math.min(1, (now - outStart) / 1700) : 0
    if (q > 0.28 && !revealed) { revealed = true; emit('reveal') }

    yaw += dt * (0.32 + q * q * 3.2) + sx * dt * 0.9
    const cx = W / 2, cy = H / 2 - H * 0.03, base = Math.min(W, H) * (mobile ? 0.26 : 0.2)
    const intro = ease(Math.min(1, el / 1.4))
    const R = base * (0.7 + 0.3 * intro) * (1 + q ** 3 * 22) * (1 + Math.sin(el * 1.3) * 0.012)
    const tilt = -0.4 + sy * 0.25, cyw = Math.cos(yaw), syw = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt)
    ctx.clearRect(0, 0, W, H)
    const fade = 1 - ease(Math.max(0, (q - 0.55) / 0.45))
    const prog = phase.value === 'out' ? 1 : shown / 100

    // projected vertices
    const P = points.map(([x, y, z]) => { const x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw, y2 = y * ct - z1 * st, z2 = y * st + z1 * ct; return [cx + x1 * R, cy + y2 * R, z2] })
    // ignition core while the sphere is about to be flown through
    if (q > 0) { const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.9); g.addColorStop(0, `rgba(225,6,19,${(0.55 * Math.min(1, q * 3) * fade).toFixed(3)})`); g.addColorStop(1, 'rgba(225,6,19,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) }
    // edges: dim far side → bright near side; freshly drawn edges flash amber
    const B = 5, bk: number[][][] = Array.from({ length: B }, () => []), hot: number[][] = []
    edges.forEach(([a, b], k) => {
      if (thr[k] > prog) return
      const pa = P[a], pb = P[b], z = (pa[2] + pb[2]) / 2, bi = Math.min(B - 1, Math.max(0, Math.floor(((z + 1) / 2) * B)))
      bk[bi].push([pa[0], pa[1], pb[0], pb[1]])
      if (prog - thr[k] < 0.05 && phase.value === 'run') hot.push([pa[0], pa[1], pb[0], pb[1]])
    })
    ctx.lineWidth = 0.9 + q * 1.2; ctx.strokeStyle = '#e10613'
    bk.forEach((arr, i) => { ctx.globalAlpha = (0.12 + 0.7 * (i / (B - 1)) ** 1.4) * fade; ctx.beginPath(); for (const l of arr) { ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]) } ctx.stroke() })
    if (hot.length) { ctx.globalAlpha = 0.95 * fade; ctx.strokeStyle = '#ff9a5a'; ctx.lineWidth = 1.4; ctx.beginPath(); for (const l of hot) { ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]) } ctx.stroke() }
    ctx.fillStyle = '#ff8a7a'; ctx.globalAlpha = 0.8 * fade; ctx.beginPath()
    points.forEach((_, i) => { const p = P[i]; if (p[2] > 0.45 && thr[i % thr.length] <= prog) { ctx.moveTo(p[0] + 1.4, p[1]); ctx.arc(p[0], p[1], 1.4, 0, 6.283) } }); ctx.fill()
    ctx.globalAlpha = 1

    if (phase.value === 'out') {
      // iris: a hole grows from the sphere's centre; a thin red ring rides its edge
      const hole = ease(Math.max(0, (q - 0.32) / 0.68)) ** 1.15 * Math.hypot(W, H) * 0.62
      bgEl.style.setProperty('--r', hole.toFixed(1) + 'px'); bgEl.style.setProperty('--cx', cx + 'px'); bgEl.style.setProperty('--cy', cy + 'px')
      if (hole > 2) { ctx.strokeStyle = '#e10613'; ctx.globalAlpha = Math.max(0, 1 - q) * 0.9; ctx.lineWidth = 2.2 * (1 - q) + 0.6; ctx.beginPath(); ctx.arc(cx, cy, hole, 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1 }
      if (q >= 1) { phase.value = 'gone'; cleanup() }
    }
  }
  const cleanup = () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('pointerdown', press); removeEventListener('resize', resize) }
  raf = requestAnimationFrame(loop)
  onBeforeUnmount(cleanup)
})
</script>

<template>
  <div v-if="phase !== 'gone'" ref="root" class="ld" :class="{ 'ld-out': phase === 'out' }" aria-hidden="true">
    <div ref="bg" class="ld-bg" />
    <canvas ref="cv" class="ld-canvas" />
    <div class="ld-ui">
      <p class="ld-top"><span>Dijiwa Labs</span><span>AI-orchestrated studio</span></p>
      <div class="ld-bottom">
        <span class="ld-count">{{ String(pct).padStart(3, '0') }}</span>
        <span class="ld-hint">Move your cursor · click to speed up</span>
      </div>
    </div>
  </div>
</template>
