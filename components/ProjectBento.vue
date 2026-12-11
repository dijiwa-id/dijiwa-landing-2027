<script setup lang="ts">
// Bento gallery for one project: cover + up to 3 gallery images (4 tiles max). Layout adapts to however many images exist.
const props = defineProps<{ cover: string; gallery?: string[]; title: string; priority?: boolean; large?: boolean }>()
const imgs = computed(() => [props.cover, ...(props.gallery || [])].filter(Boolean).slice(0, 4))
const isVideo = (u: string) => /\.(mp4|webm)$/i.test(u)
// Videos only play while on screen (saves battery/bandwidth); reduced-motion users get the first frame, no autoplay.
const root = ref<HTMLElement | null>(null)
onMounted(() => {
  const vids = root.value?.querySelectorAll('video'); if (!vids?.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const io = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target as HTMLVideoElement; if (e.isIntersecting) v.play().catch(() => {}); else v.pause() }), { threshold: 0.25 })
  vids.forEach((v) => io.observe(v)); onBeforeUnmount(() => io.disconnect())
})
</script>
<template>
  <div ref="root" class="pbento" :class="{ 'is-lg': large }" :data-n="imgs.length">
    <figure v-for="(src, i) in imgs" :key="src" class="pbento-cell" :style="{ '--i': i }">
      <video v-if="isVideo(src)" :src="src" :aria-label="`${title} — motion preview ${i + 1} of ${imgs.length}`" muted loop playsinline preload="metadata" class="pbento-img" />
      <img v-else :src="src" :alt="`${title} — image ${i + 1} of ${imgs.length}`" :loading="priority && i === 0 ? 'eager' : 'lazy'" :fetchpriority="priority && i === 0 ? 'high' : undefined" decoding="async" width="1000" height="700" class="pbento-img">
    </figure>
  </div>
</template>
<style scoped>
.pbento { display: grid; gap: 0.75rem; grid-template-columns: repeat(2, 1fr); grid-auto-rows: clamp(9rem, 32vw, 13rem); }
.pbento-cell { position: relative; margin: 0; overflow: hidden; border-radius: 1.1rem; background: #100e0e; isolation: isolate; border: 1px solid rgba(255, 253, 219, 0.08); }
.pbento-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: saturate(0.92); transition: transform 1.1s cubic-bezier(0.16, 1, 0.3, 1), filter 0.5s ease; }
.pbento-cell:hover .pbento-img { transform: scale(1.05); filter: saturate(1.08); }
/* mobile (2 cols): the cover spans the full width, the rest tile beneath */
.pbento-cell:first-child { grid-column: span 2; grid-row: span 2; }
.pbento[data-n='1'] .pbento-cell:first-child { grid-row: span 2; }
.pbento[data-n='2'] .pbento-cell:first-child { grid-row: span 1; }
.pbento[data-n='2'] .pbento-cell:nth-child(2) { grid-column: span 2; }
.pbento[data-n='4'] .pbento-cell:nth-child(2) { grid-column: span 2; }
@media (min-width: 768px) {
  .pbento { grid-template-columns: repeat(4, 1fr); grid-auto-rows: clamp(8rem, 13vw, 12.5rem); }
  .pbento-cell:first-child { grid-column: span 2; grid-row: span 2; }
  .pbento[data-n='1'] .pbento-cell:first-child { grid-column: span 4; grid-row: span 2; }
  .pbento[data-n='2'] .pbento-cell:first-child { grid-column: span 2; grid-row: span 2; }
  .pbento[data-n='2'] .pbento-cell:nth-child(2) { grid-column: span 2; grid-row: span 2; }
  /* 3 images: big cover + two stacked halves */
  .pbento[data-n='3'] .pbento-cell:nth-child(2), .pbento[data-n='3'] .pbento-cell:nth-child(3) { grid-column: span 2; grid-row: span 1; }
  /* 4 images: cover 2x2, one wide, two squares */
  .pbento[data-n='4'] .pbento-cell:nth-child(2) { grid-column: span 2; grid-row: span 1; }
  .pbento[data-n='4'] .pbento-cell:nth-child(3), .pbento[data-n='4'] .pbento-cell:nth-child(4) { grid-column: span 1; grid-row: span 1; }
}
/* enlarged (popup) */
.pbento.is-lg { gap: 0.9rem; grid-auto-rows: clamp(9.5rem, 38vw, 15rem); }
.pbento.is-lg .pbento-cell { will-change: transform; transform-origin: 0 0; }
@media (min-width: 768px) { .pbento.is-lg { grid-auto-rows: clamp(10rem, 17vw, 16.5rem); } }
@media (prefers-reduced-motion: reduce) { .pbento-img { transition: none; } }
</style>
