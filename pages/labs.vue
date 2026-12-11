<script setup lang="ts">
// /labs — the spatial canvas route. SSR emits a semantic project list (SEO + keyboard/screen-reader path);
// the persistent <SpatialCanvas/> in the layout draws the GPU view behind it.
const route = useRoute()
const cfg = useRuntimeConfig()
const spatial = useSpatial()
const bento = useBentoModal()
const { data: catalog } = useCatalog()

useSeoMeta({
  title: 'Spatial Labs — dijiwa.labs · Interactive Project Map',
  description: 'Explore every Dijiwa project on one infinite 2.5D canvas — WebGPU-powered, with an accessible index view.',
  ogTitle: 'dijiwa.labs — Spatial Portfolio', ogDescription: 'Drag, zoom and open projects on a WebGPU canvas.', ogType: 'website'
})
useHead({ link: [{ rel: 'canonical', href: `${cfg.public.siteUrl}/labs` }] })

if (route.query.view === 'index') spatial.view.value = 'index'

const canvasMode = computed(() => spatial.view.value === 'canvas' && spatial.status.value !== 'fallback')
onMounted(() => { document.body.classList.toggle('labs-lock', canvasMode.value) })
watch(canvasMode, (v) => document.body.classList.toggle('labs-lock', v))
onBeforeUnmount(() => document.body.classList.remove('labs-lock'))

function onLinkFocus(slug: string) { if (canvasMode.value) { spatial.flyTo(slug); spatial.pulse(slug) } }
function onLinkClick(e: MouseEvent, slug: string) {
  if (canvasMode.value && spatial.status.value === 'ready') { e.preventDefault(); bento.open(slug, e.currentTarget as Element) }
}
</script>

<template>
  <div>
    <StaticIndex v-if="!canvasMode" />
    <!-- Always SSR'd; visually hidden while the canvas is the active view (TDD §07 SEO & a11y) -->
    <nav v-if="canvasMode" aria-label="All projects" class="pointer-events-none">
      <h1 class="sr-only">dijiwa.labs — Spatial project map</h1>
      <ul class="sr-only-focusable pointer-events-auto fixed left-4 top-24 z-[45] max-h-[60vh] w-72 overflow-auto rounded-xl border hairline bg-obsidian-950/95 p-3 text-sm">
        <li v-for="p in catalog.projects" :key="p.slug">
          <NuxtLink :to="`/projects/${p.slug}`" class="block rounded px-2 py-1.5 hover:bg-obsidian-800" @focus="onLinkFocus(p.slug)" @click="onLinkClick($event, p.slug)">{{ p.title }} <span class="text-techgray">({{ p.industryCategory.label }}, {{ p.releaseYear }})</span></NuxtLink>
        </li>
      </ul>
    </nav>
    <!-- Browsers with JS on parse <noscript> content as plain text, so Vue's vnode tree never matches it: tell hydration to skip its children -->
    <noscript data-allow-mismatch="children"><StaticIndex /></noscript>
  </div>
</template>
