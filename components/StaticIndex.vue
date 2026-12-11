<script setup lang="ts">
// Index View (TDD §1 & §4.1): pure semantic DOM — also the no-GPU fallback.
// One dynamic bento mosaic of every project (varied tile sizes, dense auto-flow). Click a tile → gallery popup (Detail / Close).
const { data: catalog } = useCatalog()
const active = ref<string | null>(null)
const list = computed(() => catalog.value.projects.filter((p) => !active.value || p.industryCategory.slug === active.value))
const bento = useBentoModal()
const peek = ref<string | null>(null)
const nameOf = (p: { title: string }) => p.title.split(' — ')[0]
/** Second picture crossfaded in on hover (images only — never a video). */
const alt = (p: { canvasMedia: { gallery: string[] } }) => p.canvasMedia.gallery.find((g) => !/\.(mp4|webm)$/i.test(g)) || ''
const pad = (i: number) => String(i + 1).padStart(2, '0')
</script>
<template>
  <section class="relative isolate mx-auto max-w-[1440px] px-4 pb-24 pt-32 sm:px-8 sm:pt-44" aria-labelledby="index-title">
    <div class="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent)]"><ClientOnly><HeroWorld :seed="11" :scroll-fx="false" /></ClientOnly></div>
    <p class="eyebrow">Index view · the quick tour</p>
    <h1 id="index-title" class="mt-3 font-display text-5xl sm:text-7xl">Everything we've made<span class="text-crimson-600">.</span></h1>
    <div class="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter by industry">
      <button type="button" class="chip" :aria-pressed="!active" @click="active = null">All · {{ catalog.projects.length }}</button>
      <button v-for="c in catalog.categories" :key="c.slug" type="button" class="chip" :aria-pressed="active === c.slug" @click="active = active === c.slug ? null : c.slug">{{ c.label }}</button>
    </div>
    <TransitionGroup tag="ol" name="bx" class="bx mt-10" aria-label="Projects">
      <li v-for="(p, i) in list" :key="p.slug" class="bx-cell min-w-0" :style="{ '--i': Math.min(i, 14) }" @pointerenter="peek = p.slug" @pointerleave="peek = null">
        <button type="button" class="bx-tile group" data-cursor="Open" :aria-label="`Open gallery: ${nameOf(p)}`" aria-haspopup="dialog" @click="bento.open(p.slug, $event.currentTarget as Element)">
          <img class="bx-img" :src="p.canvasMedia.thumbnailFallbackWebp" :alt="`${nameOf(p)} — ${p.industryCategory.label}`" :loading="i < 4 ? 'eager' : 'lazy'" :fetchpriority="i < 2 ? 'high' : undefined" decoding="async" draggable="false" />
          <img v-if="peek === p.slug && alt(p)" class="bx-img bx-alt" :src="alt(p)" alt="" aria-hidden="true" decoding="async" draggable="false" />
          <span class="bx-shade" aria-hidden="true" />
          <span class="bx-top"><span class="text-crimson-500">{{ pad(i) }}</span><span>{{ p.industryCategory.label }} · {{ p.releaseYear }}</span></span>
          <span class="bx-arrow" aria-hidden="true">↗</span>
          <span class="bx-bottom">
            <span class="bx-title">{{ nameOf(p) }}</span>
            <span class="bx-meta">{{ p.services.slice(0, 3).join(' · ') }}<template v-if="p.canvasMedia.gallery.length"> · +{{ p.canvasMedia.gallery.length }} images</template></span>
          </span>
        </button>
        <NuxtLink :to="`/projects/${p.slug}`" class="sr-only" tabindex="-1">{{ p.title }}</NuxtLink>
      </li>
    </TransitionGroup>
  </section>
</template>

<style scoped>
/* Mosaic: 2 cols (mobile) → 6 cols (md, cycle of 5) → 12 cols (lg, cycle of 7). `dense` back-fills holes so filtering never leaves gaps. */
.bx { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: clamp(9rem, 38vw, 12rem); grid-auto-flow: dense; gap: 0.7rem; }
.bx-cell:nth-child(5n + 1) { grid-column: span 2; grid-row: span 2; }
@media (min-width: 768px) {
  .bx { grid-template-columns: repeat(6, minmax(0, 1fr)); grid-auto-rows: 12rem; gap: 0.9rem; }
  .bx-cell:nth-child(n) { grid-column: span 3; grid-row: span 1; }
  .bx-cell:nth-child(5n + 1) { grid-column: span 4; grid-row: span 2; }
  .bx-cell:nth-child(5n + 2), .bx-cell:nth-child(5n + 3) { grid-column: span 2; }
}
@media (min-width: 1024px) {
  .bx { grid-template-columns: repeat(12, minmax(0, 1fr)); grid-auto-rows: 13rem; gap: 1rem; }
  .bx-cell:nth-child(n) { grid-column: span 4; grid-row: span 1; }
  .bx-cell:nth-child(7n + 1) { grid-column: span 5; grid-row: span 2; }
  .bx-cell:nth-child(7n + 3), .bx-cell:nth-child(7n + 5) { grid-column: span 3; }
  .bx-cell:nth-child(7n + 6), .bx-cell:nth-child(7n + 7) { grid-column: span 6; }
}
@media (min-width: 1280px) { .bx { grid-auto-rows: 14.5rem; } }

.bx-cell { animation: bx-in 0.8s cubic-bezier(0.22, 1, 0.36, 1) calc(var(--i) * 55ms) backwards; }
@keyframes bx-in { from { opacity: 0; transform: translateY(26px) scale(0.97); } }
.bx-move, .bx-enter-active, .bx-leave-active { transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease; }
.bx-enter-from, .bx-leave-to { opacity: 0; transform: scale(0.94); }
.bx-leave-active { position: absolute; }

.bx-tile { position: relative; display: block; width: 100%; height: 100%; overflow: hidden; border-radius: 1.2rem; cursor: pointer; text-align: left; isolation: isolate; background: #141114;
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.07); transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease; }
.bx-tile:hover { box-shadow: inset 0 0 0 1px rgb(225 6 19 / 0.7), 0 18px 50px -22px rgb(225 6 19 / 0.45); }
.bx-tile:active { transform: scale(0.97); }
.bx-tile:focus-visible { outline: 2px solid #e10613; outline-offset: 3px; }
.bx-img { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-fit: cover; transition: transform 1.1s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.5s ease; }
.bx-tile:hover .bx-img { transform: scale(1.06); }
.bx-alt { animation: bx-fade 0.5s ease backwards; }
@keyframes bx-fade { from { opacity: 0; } }
.bx-shade { position: absolute; inset: 0; z-index: -1; background: linear-gradient(to top, rgb(10 8 10 / 0.88), rgb(10 8 10 / 0.1) 55%, rgb(10 8 10 / 0.35)); transition: opacity 0.4s; }
.bx-top { position: absolute; left: 0.9rem; right: 3.2rem; top: 0.8rem; display: flex; gap: 0.6rem; font-size: 0.7rem; color: rgb(253 254 255 / 0.75); }
.bx-arrow { position: absolute; right: 0.8rem; top: 0.6rem; display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: 999px; background: rgb(10 8 10 / 0.45); backdrop-filter: blur(6px); font-size: 1rem; transform: scale(0.8); opacity: 0; transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s, background 0.3s; }
.bx-tile:hover .bx-arrow, .bx-tile:focus-visible .bx-arrow { transform: none; opacity: 1; background: #e10613; }
.bx-bottom { position: absolute; inset: auto 0.9rem 0.85rem; display: grid; gap: 0.25rem; }
.bx-title { font-family: var(--font-display, inherit); font-size: clamp(1.15rem, 2.2vw, 1.7rem); line-height: 1.05; transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1); }
.bx-cell:nth-child(5n + 1) .bx-title { font-size: clamp(1.6rem, 4.5vw, 2.6rem); }
@media (min-width: 1024px) { .bx-cell:nth-child(5n + 1) .bx-title { font-size: clamp(1.15rem, 2.2vw, 1.7rem); } .bx-cell:nth-child(7n + 1) .bx-title { font-size: clamp(1.8rem, 3vw, 2.8rem); } }
.bx-meta { font-size: 0.72rem; color: rgb(253 254 255 / 0.65); max-height: 0; opacity: 0; overflow: hidden; transition: max-height 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s; }
.bx-tile:hover .bx-meta, .bx-tile:focus-visible .bx-meta { max-height: 3rem; opacity: 1; }
.bx-tile:hover .bx-title { transform: translateY(-2px); }
@media (hover: none) { .bx-meta { max-height: 3rem; opacity: 1; } .bx-arrow { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .bx-cell, .bx-alt { animation: none; } .bx-img, .bx-tile, .bx-move, .bx-enter-active, .bx-leave-active, .bx-title, .bx-meta, .bx-arrow { transition: none; } .bx-tile:hover .bx-img { transform: none; } }
</style>
