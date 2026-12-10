<script setup lang="ts">
// Hover card for the Labs canvas: follows the pointer with easing, flips away from screen edges and previews the project.
const spatial = useSpatial()
const p = computed(() => spatial.hovered.value)
const el = ref<HTMLElement | null>(null)
const W = 304, GAP = 22
let raf = 0, cx = 0, cy = 0, primed = false
const place = () => {
  const node = el.value; if (!node) return
  const t = spatial.hoverPos.value, h = node.offsetHeight || 300, vw = window.innerWidth, vh = window.innerHeight
  let tx = t.x + GAP, ty = t.y + GAP
  if (tx + W > vw - 12) tx = t.x - GAP - W          // flip to the left of the cursor
  if (ty + h > vh - 12) ty = t.y - GAP - h          // flip above the cursor
  tx = Math.max(12, tx); ty = Math.max(12, ty)
  if (!primed) { cx = tx; cy = ty; primed = true }
  cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2     // easing: the card trails the cursor slightly
  node.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`
}
const loop = () => { place(); raf = requestAnimationFrame(loop) }
watch(p, (v) => { cancelAnimationFrame(raf); if (v) raf = requestAnimationFrame(loop); else primed = false }, { flush: 'post' })
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>
<template>
  <div ref="el" class="pointer-events-none fixed left-0 top-0 z-40" :style="{ width: W + 'px' }" role="status" aria-live="polite">
    <Transition name="hl" mode="out-in">
      <article v-if="p" :key="p.slug" class="hl-card">
        <div class="hl-media"><img :src="p.canvasMedia.thumbnailFallbackWebp" :alt="`${p.title.split(' — ')[0]} preview`" width="304" height="170" decoding="async"><span class="hl-chip">{{ p.industryCategory.label }}</span></div>
        <div class="hl-body">
          <div class="hl-row"><h3>{{ p.title.split(' — ')[0] }}</h3><span>{{ p.releaseYear }}</span></div>
          <p class="hl-line">{{ p.caseStudy.headline }}</p>
          <p class="hl-meta">{{ p.services.slice(0, 3).join(' · ') }}</p>
          <p class="hl-cta"><span>View project</span><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11L11 3M5 3h6v6" /></svg></p>
        </div>
      </article>
    </Transition>
  </div>
</template>
<style scoped>
.hl-card { overflow: hidden; border-radius: 1rem; border: 1px solid rgba(255, 253, 219, 0.16); background: rgba(24, 22, 22, 0.82); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45); color: #fffddb; }
.hl-media { position: relative; aspect-ratio: 16 / 9; background: #100e0e; overflow: hidden }
.hl-media img { width: 100%; height: 100%; object-fit: cover; display: block; animation: hl-zoom 1.4s cubic-bezier(0.16, 1, 0.3, 1) both }
.hl-chip { position: absolute; left: 10px; top: 10px; padding: 3px 10px; border-radius: 999px; font-size: 11px; background: rgba(24, 22, 22, 0.72); backdrop-filter: blur(6px); border: 1px solid rgba(255, 253, 219, 0.18) }
.hl-body { padding: 14px 16px 15px }
.hl-row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px }
.hl-row h3 { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; font-size: 26px; line-height: 1; margin: 0 }
.hl-row span { font-size: 12px; color: rgba(255, 253, 219, 0.5) }
.hl-line { margin: 8px 0 0; font-size: 13px; line-height: 1.4; color: rgba(255, 253, 219, 0.78); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden }
.hl-meta { margin: 8px 0 0; font-size: 11.5px; color: rgba(255, 253, 219, 0.45) }
.hl-cta { margin: 12px 0 0; display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: #ff4a55; border-top: 1px solid rgba(255, 253, 219, 0.1); padding-top: 11px; width: 100% }
.hl-cta svg { transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1); animation: hl-nudge 1.8s ease-in-out infinite }
.hl-enter-active { transition: opacity 0.28s ease, transform 0.45s cubic-bezier(0.16, 1, 0.3, 1) }
.hl-leave-active { transition: opacity 0.14s ease, transform 0.14s ease }
.hl-enter-from { opacity: 0; transform: translateY(8px) scale(0.96) }
.hl-leave-to { opacity: 0; transform: scale(0.98) }
@keyframes hl-zoom { from { transform: scale(1.08) } to { transform: scale(1) } }
@keyframes hl-nudge { 0%, 100% { transform: translate(0, 0) } 50% { transform: translate(2px, -2px) } }
@media (prefers-reduced-motion: reduce) { .hl-media img, .hl-cta svg { animation: none } .hl-enter-active, .hl-leave-active { transition: opacity 0.15s } }
</style>
