<script setup lang="ts">
// /projects/[slug] — fully SSR'd case study (TDD §07). When reached via the canvas morph it fades in over the zoomed card.
const route = useRoute()
const router = useRouter()
const cfg = useRuntimeConfig()
const spatial = useSpatial()
const inquiry = useInquiry()
const slug = computed(() => String(route.params.slug))

const { data, error } = await useAsyncData(`project-${slug.value}`, () => $fetch<any>(`/api/projects/${slug.value}`), { watch: [slug] })
if (error.value || !data.value) throw createError({ statusCode: 404, statusMessage: 'Project not found', fatal: import.meta.client })

const p = computed(() => data.value.project)
const cs = computed(() => p.value.caseStudy)
const deliverables = computed<string[]>(() => cs.value.modularBlocks.find((b: any) => b.type === 'DeliverablesList')?.items || [])
const abs = (u: string) => (u.startsWith('http') ? u : cfg.public.siteUrl + u)

useSeoMeta({
  title: () => `${p.value.title} — Case Study | Dijiwa.id`,
  description: () => `${cs.value.headline} ${cs.value.executiveSummary}`.slice(0, 158),
  ogTitle: () => p.value.title, ogDescription: () => cs.value.headline, ogType: 'article',
  ogImage: () => abs(p.value.canvasMedia.thumbnailFallbackWebp), twitterCard: 'summary_large_image', ogUrl: () => `${cfg.public.siteUrl}/projects/${slug.value}`
})
useHead(() => ({
  link: [{ rel: 'canonical', href: `${cfg.public.siteUrl}/projects/${slug.value}` }],
  script: [jsonLd({
    '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.value.title, headline: cs.value.headline, description: cs.value.executiveSummary,
    image: abs(p.value.canvasMedia.thumbnailFallbackWebp), dateCreated: String(p.value.releaseYear), genre: p.value.industryCategory.label,
    creator: { '@type': 'Organization', name: 'Dijiwa.id', url: cfg.public.siteUrl }, ...(cs.value.liveProjectUrl ? { url: cs.value.liveProjectUrl } : {})
  })]
}))

// Seamless morph: DOM fades in over the zoomed canvas card; once opaque, the GPU loop is parked.
const fromCanvas = ref(false)
const shown = ref(false)
const leaving = ref(false)
onMounted(() => {
  fromCanvas.value = spatial.isFocused()
  requestAnimationFrame(() => requestAnimationFrame(() => (shown.value = true)))
  if (fromCanvas.value) setTimeout(() => spatial.setActive(false), 900)
  window.scrollTo(0, 0)
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
function onKey(e: KeyboardEvent) { if (e.key === 'Escape' && !inquiry.isOpen.value) back() }
function back() {
  if (leaving.value) return
  if (spatial.isFocused()) { // camera returns to its previous position (TDD §08 phase 3 acceptance)
    leaving.value = true
    spatial.setActive(true)
    setTimeout(() => router.push('/labs'), 420)
  } else router.push('/labs')
}
</script>

<template>
  <article class="relative min-h-screen transition-[background-color] duration-700" :class="shown && !leaving ? 'bg-obsidian-900' : 'bg-obsidian-900/0'" :style="{ pointerEvents: leaving ? 'none' : 'auto' }">
    <div class="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[420px] opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]"><ClientOnly><HeroWorld :seed="slug.length * 3" :scroll-fx="false" /></ClientOnly></div>
    <div class="relative transition-opacity duration-500" :class="shown && !leaving ? 'opacity-100' : 'opacity-0'">
      <div class="mx-auto max-w-[1440px] px-4 pb-24 pt-32 sm:px-8 sm:pt-44">
        <div class="flex flex-wrap items-center justify-between gap-4 text-xs ">
          <button type="button" class="flex items-center gap-2 text-techgray transition-colors hover:text-alabaster" @click="back"><span aria-hidden="true">←</span> Back to Labs</button>
          <NuxtLink to="/#works" class="text-techgray hover:text-alabaster">All work</NuxtLink>
        </div>

        <header class="mt-10 grid items-end gap-8 lg:grid-cols-12">
          <div class="space-y-5 lg:col-span-8">
            <p class="eyebrow">{{ p.industryCategory.label }} <span class="text-techgray">// {{ p.releaseYear }}</span></p>
            <h1 class="font-display text-4xl leading-[1] sm:text-6xl lg:text-7xl">{{ p.title }}</h1>
            <p class="max-w-3xl font-serif text-2xl italic leading-snug text-alabaster/90 sm:text-4xl">{{ cs.headline }}</p>
          </div>
          <dl class="hairline grid grid-cols-2 gap-4 border-t pt-5 text-xs lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <div><dt class="text-techgray">CLIENT</dt><dd class="mt-1 text-alabaster">{{ p.clientName }}</dd></div>
            <div><dt class="text-techgray">YEAR</dt><dd class="mt-1 text-alabaster">{{ p.releaseYear }}</dd></div>
            <div class="col-span-2"><dt class="text-techgray">SERVICES</dt><dd class="mt-1 text-alabaster">{{ p.services.join(' · ') }}</dd></div>
          </dl>
        </header>

        <figure class="hairline mt-12 overflow-hidden rounded-3xl border bg-obsidian-950">
          <img :src="p.canvasMedia.thumbnailFallbackWebp" :alt="`${p.title} — key visual`" width="1280" height="720" class="max-h-[70vh] w-full object-cover" fetchpriority="high">
        </figure>

        <section v-if="p.canvasMedia.gallery?.length" class="mt-6" aria-label="Project gallery"><ProjectBento :cover="p.canvasMedia.gallery[0]" :gallery="p.canvasMedia.gallery.slice(1)" :title="p.title.split(' — ')[0]" /></section>

        <div class="mt-14 grid gap-12 lg:grid-cols-12">
          <section class="space-y-6 lg:col-span-7" aria-labelledby="summary-h">
            <h2 id="summary-h" class="eyebrow">Executive summary</h2>
            <p class="text-lg font-light leading-relaxed sm:text-xl">{{ cs.executiveSummary }}</p>
            <div v-if="cs.clientImpactMetric" class="hairline-crimson rounded-2xl border bg-crimson-600/10 p-6"><p class="text-[11px] uppercase  text-crimson-500">Client impact</p><p class="mt-2 text-lg font-medium sm:text-xl">{{ cs.clientImpactMetric }}</p></div>
            <a v-if="cs.liveProjectUrl" :href="cs.liveProjectUrl" target="_blank" rel="noopener" class="btn-ghost">Visit live project ↗</a>
          </section>
          <section class="lg:col-span-5" aria-labelledby="del-h">
            <h2 id="del-h" class="eyebrow">Deliverables</h2>
            <ul class="mt-4"><li v-for="d in deliverables" :key="d" class="hairline flex gap-3 border-b py-3"><span class="text-crimson-500" aria-hidden="true">→</span>{{ d }}</li></ul>
          </section>
        </div>

        <aside class="hairline-crimson glass-obsidian mt-20 flex flex-col items-start justify-between gap-6 rounded-3xl border p-8 sm:flex-row sm:items-center sm:p-12">
          <p class="font-display text-3xl sm:text-5xl">Dreaming up something <span class="font-serif font-normal italic text-crimson-600">like this</span>?</p>
          <button type="button" class="btn-primary shrink-0" @click="inquiry.open({ project: p.title.split(' — ')[0] })">Start a Project ↗</button>
        </aside>

        <nav class="hairline mt-16 grid gap-4 border-t pt-8 sm:grid-cols-2" aria-label="More projects">
          <NuxtLink :to="`/projects/${data.prev.slug}`" class="group"><p class="text-[11px]  text-techgray">← Previous</p><p class="mt-1 font-display text-xl transition-colors group-hover:text-crimson-500">{{ data.prev.title.split(' — ')[0] }}</p></NuxtLink>
          <NuxtLink :to="`/projects/${data.next.slug}`" class="group sm:text-right"><p class="text-[11px]  text-techgray">Next →</p><p class="mt-1 font-display text-xl transition-colors group-hover:text-crimson-500">{{ data.next.title.split(' — ')[0] }}</p></NuxtLink>
        </nav>
      </div>
    </div>
  </article>
</template>
