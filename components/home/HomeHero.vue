<script setup lang="ts">
const inquiry = useInquiry()
const { niches, hero } = useContent()
const lines = computed<string[]>(() => hero.value.lines)
const sec = ref<HTMLElement | null>(null)
const i = ref(0)
const fade = ref(true)
let t: any
onMounted(() => {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && matchMedia('(hover: hover)').matches) typeplay()
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) t = setInterval(() => { fade.value = false; setTimeout(() => { i.value = (i.value + 1) % niches.value.length; fade.value = true }, 220) }, 2800)
})
// Typography play: letters near the cursor lean away, grow, turn italic and warm toward crimson
function typeplay() {
  const root = sec.value!, chars = [...root.querySelectorAll<HTMLElement>('.ch')]
  const S = chars.map(() => ({ x: 0, y: 0, s: 1, r: 0, k: 0 }))
  let mx = -9999, my = -9999, active = false, raf = 0, idle = 0
  const h1 = root.querySelector<HTMLElement>('#hero-title')!
  const onMove = (e: PointerEvent) => { if (!h1.classList.contains('ty-free')) { const m = getComputedStyle(h1.querySelector('.mask-line > span')!).transform; if (m === 'none' || m === 'matrix(1, 0, 0, 1, 0, 0)') h1.classList.add('ty-free') } mx = e.clientX; my = e.clientY; active = true; idle = 0; if (!raf) raf = requestAnimationFrame(tick) }
  const onLeave = () => { active = false; idle = 0; if (!raf) raf = requestAnimationFrame(tick) }
  const tick = () => {
    raf = 0
    const rects = chars.map((c, i) => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2 - S[i].x, r.top + r.height / 2 - S[i].y, r.width] })
    let moving = false
    chars.forEach((c, i) => {
      const [cx, cy, w] = rects[i], dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1, k = active ? Math.exp(-((d / (w * 2.4 + 70)) ** 2)) : 0
      const s = S[i], tx = (-dx / d) * 9 * k, ty = (-dy / d) * 6 * k - 2 * k, ts = 1 + 0.06 * k, tr = (-dx / d) * 2.5 * k
      s.x += (tx - s.x) * 0.16; s.y += (ty - s.y) * 0.16; s.s += (ts - s.s) * 0.16; s.r += (tr - s.r) * 0.16; s.k += (k - s.k) * 0.16
      if (Math.abs(tx - s.x) + Math.abs(ty - s.y) + Math.abs(ts - s.s) > 0.01) moving = true
      c.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) rotate(${s.r.toFixed(2)}deg) scale(${s.s.toFixed(3)})`
      c.style.color = s.k > 0.05 ? `color-mix(in srgb, #ff2a35 ${Math.round(s.k * 100)}%, #fffddb)` : ''
      c.style.fontStyle = s.k > 0.4 ? 'italic' : ''
    })
    if (moving || active) raf = requestAnimationFrame(tick)
  }
  root.addEventListener('pointermove', onMove, { passive: true }); root.addEventListener('pointerleave', onLeave)
  onBeforeUnmount(() => { cancelAnimationFrame(raf); root.removeEventListener('pointermove', onMove); root.removeEventListener('pointerleave', onLeave) })
}
onBeforeUnmount(() => clearInterval(t))
</script>
<template>
  <section ref="sec" class="relative isolate flex min-h-[100svh] flex-col overflow-hidden" aria-labelledby="hero-title">
    <div class="absolute inset-0 -z-10"><ClientOnly><LazyHeroWorld /></ClientOnly></div>
    <!-- brand hairlines (as on the company profile) -->
    <div class="pointer-events-none absolute inset-y-0 left-[8%] -z-10 w-px bg-alabaster/[0.07]" aria-hidden="true" />
    <div class="pointer-events-none absolute inset-y-0 right-[8%] -z-10 w-px bg-alabaster/[0.07]" aria-hidden="true" />
    <div class="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-center justify-center px-4 pb-24 pt-32 text-center sm:px-8">
      <h1 id="hero-title" data-mascot class="whitespace-nowrap font-serif text-[clamp(1.9rem,8vw,9.5rem)] leading-[0.92]" aria-label="Helping our partners build original brands that shine.">
        <span v-for="(ln, li) in lines" :key="li" class="mask-line" :style="`--i:${li}`" aria-hidden="true"><span><span v-for="(c, ci) in ln.split('')" :key="ci" class="ch">{{ c === ' ' ? '\u00A0' : c }}</span></span></span>
      </h1>
      <p class="mt-8 flex max-w-xl flex-wrap items-center justify-center gap-x-2 text-lg text-alabaster/70 sm:text-xl">
        An AI-orchestrated studio for <em class="font-serif text-2xl not-italic text-alabaster transition-opacity duration-200 sm:text-3xl" :class="fade ? 'opacity-100' : 'opacity-0'">{{ niches[i % niches.length] }}</em> brands.
      </p>
      <div class="mt-10 flex flex-wrap items-center justify-center gap-3">
        <button v-magnetic type="button" data-cursor="Start" class="btn-primary" @click="inquiry.open()">Start a Project</button>
        <NuxtLink v-magnetic to="/labs" data-cursor="Enter" class="btn-ghost">Explore the Labs</NuxtLink>
      </div>
    </div>
    <div class="relative mx-auto flex w-full max-w-[1440px] items-end justify-between px-4 pb-8 text-sm text-alabaster/55 sm:px-8">
      <span class="hidden items-center gap-3 sm:flex"><span class="h-px w-16 bg-crimson-600" aria-hidden="true"></span>Beyond conventional agencies</span>
      <a href="#works" class="ml-auto flex items-center gap-2 transition-colors hover:text-alabaster" data-cursor="Scroll">Scroll <svg width="18" height="14" viewBox="0 0 18 14" fill="#E10613" class="rotate-90" aria-hidden="true"><path d="M0 0h5l7 7-7 7H0l7-7zM6 0h5l7 7-7 7H6l7-7z" /></svg></a>
    </div>
  </section>
</template>
