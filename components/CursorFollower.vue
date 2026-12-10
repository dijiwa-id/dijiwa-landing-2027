<script setup lang="ts">
// Cursor: a precise dot (with label pill over [data-cursor]) everywhere. The Dijiwa phoenix only appears while hovering an element marked [data-mascot]
// (the home hero headline). It trails the pointer on a spring, leans into the direction of travel, and its wings flap with GSAP
// (smooth phase-driven beat with tail/leg lag; only while the mouse moves, faster the quicker it moves). SVG (public/mascot-phoenix.svg, inlined so GSAP can reach its parts) + GSAP load lazily on first hover.
const dot = ref<HTMLElement | null>(null)
const mascot = ref<HTMLElement | null>(null)
const tilt = ref<HTMLElement | null>(null)
const label = ref('')
const state = ref<'idle' | 'link' | 'label'>('idle')
const down = ref(false)
const showMascot = ref(false)
const small = ref(false)   // /labs: same phoenix, half size so it never covers the project cards
const bird = ref<HTMLElement | null>(null)
const svg = ref('')
const feathers = ref<HTMLElement | null>(null)
let G: typeof import('gsap').gsap | null = null, sparkTween: any = null, lastShed = 0, alive = 0
let flap: { update: (want: number, now: number) => void } | null = null
onMounted(() => {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  document.documentElement.classList.add('has-cursor')
  let x = innerWidth / 2, y = innerHeight / 2            // pointer target
  let px = x, py = y, vx = 0, vy = 0                     // mascot position + spring velocity
  let rot = 0, sc = 1, raf = 0, last = performance.now(), seen = false
  const K = 120, C = 11                                   // spring stiffness / damping (slightly under-damped → floaty overshoot)
  const move = (e: PointerEvent) => {
    x = e.clientX; y = e.clientY
    if (!seen) { seen = true; px = x; py = y }
    if (dot.value) dot.value.style.transform = `translate3d(${x}px,${y}px,0)`
    const t = (e.target as HTMLElement)?.closest?.('[data-cursor],a,button,input,textarea,select,[role=radio],[role=button],.bento-tile,.spatial-canvas') as HTMLElement | null
    small.value = location.pathname === '/labs'
    showMascot.value = small.value || !!(e.target as HTMLElement)?.closest?.('[data-mascot]')
    if (showMascot.value && !svg.value) loadBird()
    const next = t && !t.classList.contains('spatial-canvas') ? (t.dataset.cursor ? 'label' : 'link') : 'idle'
    label.value = t?.dataset?.cursor ?? ''
    if (next !== state.value) state.value = next
  }
  async function loadBird() {
    svg.value = ' '   // guard against double-loading
    const [raw, { gsap }] = await Promise.all([$fetch<string>('/mascot-phoenix.svg', { responseType: 'text' }).catch(() => ''), import('gsap')])
    if (!raw) { svg.value = ''; return }   // file missing / offline: no mascot, plain dot cursor keeps working
    svg.value = raw; G = gsap
    await nextTick()
    const q = (sel: string) => bird.value?.querySelectorAll(sel)
    if (!bird.value) return
    gsap.set(q('.pn-wl'), { svgOrigin: '168 150' }); gsap.set(q('.pn-wr'), { svgOrigin: '268 140' })
    gsap.set(q('.pn-tail'), { svgOrigin: '235 205' }); gsap.set(q('.pn-leg'), { svgOrigin: '215 250' })
    const wl = q('.pn-wl'), wr = q('.pn-wr'), tail = q('.pn-tail'), leg = q('.pn-leg'), all = q('.pn-all')
    // Continuous, phase-driven wing-beat (no keyframe seams): a fundamental + a 2nd harmonic gives a fast down-stroke and slower recovery,
    // the tail and legs trail the wings by a phase lag. Amplitude fades to a relaxed glide pose when the mouse rests.
    let phase = 0, amp = 0, hz = 1.6, t0 = performance.now()
    flap = {
      update(want: number, now: number) {
        const dt = Math.min(0.05, (now - t0) / 1000); t0 = now
        amp += (Math.min(1, want) - amp) * Math.min(1, dt * (want > amp ? 5 : 2.2))
        hz += ((1.5 + want * 2.2) - hz) * Math.min(1, dt * 3)
        phase += dt * hz * Math.PI * 2
        const w = Math.sin(phase) + 0.22 * Math.sin(2 * phase + 0.7), lag = Math.sin(phase - 0.9)
        const rest = 4   // relaxed, slightly raised glide pose
        gsap.set(wl, { rotation: rest + amp * 20 * w, scaleY: 1 + amp * 0.025 * w })
        gsap.set(wr, { rotation: -rest - amp * 20 * w, scaleY: 1 + amp * 0.025 * w })
        gsap.set(all, { y: -amp * 7 * w })
        gsap.set(tail, { rotation: amp * 9 * lag })
        gsap.set(leg, { rotation: amp * 3.5 * lag })
      }
    }
    sparkTween = gsap.to(q('.pn-spark'), { opacity: 0.2, duration: 0.9, ease: 'sine.inOut', repeat: -1, yoyo: true })
  }
  const FEATHER = ['#FF4A55', '#E5243B', '#FF6B5E', '#FFDCCB', '#B3182C']
  /** One loose feather: drifts against the flight direction, sways side to side, tumbles and fades while it falls. */
  function shed(cx: number, cy: number, vx: number, vy: number, k = 1) {
    if (!G || !feathers.value || alive > 26) return
    const sz = (14 + Math.random() * 16) * k, wrap = document.createElement('i')
    wrap.className = 'c-feather'
    wrap.innerHTML = `<svg viewBox="0 0 20 44" width="${sz * 0.5}" height="${sz}" aria-hidden="true"><path d="M10 0C19 11 19 31 10 44C1 31 1 11 10 0Z" fill="${FEATHER[(Math.random() * FEATHER.length) | 0]}"/><path d="M10 6V42" stroke="rgba(24,22,22,.35)" stroke-width="1.2" stroke-linecap="round"/></svg>`
    feathers.value.appendChild(wrap); alive++
    const sp = Math.hypot(vx, vy) || 1, dir = { x: vx / sp, y: vy / sp }
    const x0 = cx + (Math.random() - 0.5) * 90 * k, y0 = cy + (Math.random() - 0.5) * 70 * k, dur = 1.8 + Math.random() * 1.4
    G.set(wrap, { x: x0, y: y0, rotation: Math.random() * 360, scale: 0.4, opacity: 0 })
    G.timeline({ onComplete: () => { wrap.remove(); alive-- } })
      .to(wrap, { opacity: 1, scale: 1, duration: 0.18, ease: 'power2.out' }, 0)
      .to(wrap, { x: x0 - dir.x * (50 + Math.random() * 70) + (Math.random() - 0.5) * 60, duration: dur, ease: 'power2.out' }, 0)   // kicked backwards, then slows
      .to(wrap, { y: y0 + 120 + Math.random() * 140 - dir.y * 40, duration: dur, ease: 'power1.in' }, 0)                                // gravity (slow fall)
      .to(wrap, { rotation: `+=${(Math.random() < 0.5 ? -1 : 1) * (140 + Math.random() * 220)}`, duration: dur, ease: 'sine.inOut' }, 0) // tumble
      .to(wrap, { opacity: 0, duration: dur * 0.45, ease: 'power1.in' }, dur * 0.55)
  }
  const loop = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000); last = now
    vx += ((x - px) * K - vx * C) * dt; vy += ((y - py) * K - vy * C) * dt
    px += vx * dt; py += vy * dt
    const speed = Math.hypot(vx, vy)
    if (sparkTween) sparkTween.timeScale(1 + Math.min(3, speed / 350))   // star specks shimmer faster while moving
    if (showMascot.value && speed > 220 && now - lastShed > Math.max(70, 360 - speed * 0.25)) { lastShed = now; shed(px + (small.value ? 35 : 83), py + (small.value ? 33 : 79), vx, vy, small.value ? 0.5 : 1) }
    if (flap) flap.update(speed > 40 ? 0.35 + speed / 900 : 0, now)   // wings beat only while the mouse moves; harder the faster it moves
    const drift = 40 + Math.sin(now / 1900) * 3   // banked ~40° so the phoenix flies up-and-to-the-right, with a slow roll
    const targetRot = Math.max(-26, Math.min(26, vx * 0.02)) + drift     // lean into the direction of travel
    rot += (targetRot - rot) * 0.1                                        // heavier → slower to settle than a UI icon
    const targetSc = down.value ? 0.9 : 1
    sc += (targetSc - sc) * 0.16
    const bobY = Math.sin(now / 900) * 3, bobX = Math.cos(now / 1300) * 2   // gentle hover on top of the wing-beat
    if (mascot.value) mascot.value.style.transform = `translate3d(${(px + bobX).toFixed(1)}px,${(py + bobY).toFixed(1)}px,0)`
    if (tilt.value) tilt.value.style.transform = `rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`
    raf = requestAnimationFrame(loop)
  }
  const dn = () => (down.value = true), up = () => (down.value = false)
  const leave = () => { if (dot.value) dot.value.style.opacity = '0'; if (mascot.value) mascot.value.style.opacity = '0' }
  const enter = () => { if (dot.value) dot.value.style.opacity = ''; if (mascot.value) mascot.value.style.opacity = '' }
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', dn); addEventListener('pointerup', up)
  document.documentElement.addEventListener('pointerleave', leave); document.documentElement.addEventListener('pointerenter', enter)
  raf = requestAnimationFrame(loop)
  onBeforeUnmount(() => {
    removeEventListener('pointermove', move); removeEventListener('pointerdown', dn); removeEventListener('pointerup', up)
    document.documentElement.removeEventListener('pointerleave', leave); document.documentElement.removeEventListener('pointerenter', enter)
    cancelAnimationFrame(raf); document.documentElement.classList.remove('has-cursor')
  })
})
</script>
<template>
  <div aria-hidden="true">
    <div ref="dot" class="pointer-events-none fixed left-0 top-0 z-[101] hidden transition-opacity duration-200 [.has-cursor_&]:block">
      <span class="c-dot" :data-state="state" />
      <span v-if="label" class="c-label">{{ label }}</span>
    </div>
    <div ref="feathers" class="c-feathers pointer-events-none fixed left-0 top-0 z-[99] hidden [.has-cursor_&]:block" />
    <div ref="mascot" class="pointer-events-none fixed left-0 top-0 z-[100] hidden [.has-cursor_&]:block">
      <div class="c-offset c-wrap" :data-show="showMascot" :data-size="small ? 'sm' : 'lg'">
        <div ref="tilt" class="c-tilt" :data-state="state">
          <div ref="bird" class="c-bird" v-html="svg" />
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.c-dot { position: absolute; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 999px; background: #f43b5b; transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s }
.c-dot[data-state='link'], .c-dot[data-state='label'] { transform: scale(1.8) }
.c-offset { position: absolute; left: 18px; top: 14px }
.c-wrap { opacity: 0; transform: scale(0.3); transform-origin: 0 0; transition: opacity 0.25s ease, transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) }
.c-wrap[data-show='true'] { opacity: 1; transform: scale(1) }
.c-wrap[data-size='sm'] { transform: scale(0.15) }
.c-wrap[data-size='sm'][data-show='true'] { transform: scale(0.42) }
.c-feathers { width: 0; height: 0 }
.c-feathers :deep(.c-feather) { position: absolute; left: 0; top: 0; display: block; will-change: transform, opacity; filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.3)) }
.c-bird { width: 100%; height: 100%; filter: drop-shadow(0 10px 14px rgba(0, 0, 0, 0.4)) }
.c-bird :deep(svg) { width: 100%; height: 100%; display: block; overflow: visible }
.c-tilt { width: 170px; height: 170px; margin: -20px 0 0 -20px; transform-origin: 50% 85%; will-change: transform }
.c-label { position: absolute; left: 14px; top: 12px; white-space: nowrap; padding: 5px 12px; border-radius: 999px; background: #f43b5b; color: #fffddb; font-size: 12px; letter-spacing: 0.02em; animation: c-pop 0.3s cubic-bezier(0.16, 1, 0.3, 1) }
@keyframes c-pop { from { opacity: 0; transform: translateX(-6px) scale(0.9) } to { opacity: 1; transform: none } }
</style>
