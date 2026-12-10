<script setup lang="ts">
const { metrics, services, values, vision, missions, quotes, newsLinks, site, footer, settings } = useContent()
const socials = computed(() => Object.entries(settings.value.social || {}).filter(([, v]) => v) as [string, string][])
const inquiry = useInquiry()
const { data: catalog } = useCatalog()
const filter = ref<string>('all')
const counts = computed(() => {
  const m: Record<string, number> = {}
  for (const p of catalog.value.projects) m[p.industryCategory.slug] = (m[p.industryCategory.slug] || 0) + 1
  return m
})
const cats = computed(() => catalog.value.categories.filter((c) => counts.value[c.slug]))   // never offer a filter that returns nothing
watch(cats, (c) => { if (filter.value !== 'all' && !c.some((x) => x.slug === filter.value)) filter.value = 'all' })
const shown = computed(() => catalog.value.projects.filter((p) => filter.value === 'all' || p.industryCategory.slug === filter.value).slice(0, 8))
const total = computed(() => filter.value === 'all' ? catalog.value.projects.length : counts.value[filter.value] || 0)
const q = ref(0)
// Bento layout (12-col, lg+): tile spans by position
// Bento layout (12-col, lg+): a tailored pattern per tile count, so every filter result tiles the grid with no holes
const A = 'lg:col-span-7 lg:row-span-2', B = 'lg:col-span-5', T = 'lg:col-span-4', F = 'lg:col-span-12'
const PATTERNS: Record<number, string[]> = {
  1: ['lg:col-span-12 lg:row-span-2'],
  2: [A, 'lg:col-span-5 lg:row-span-2'],
  3: [A, B, B],
  4: [A, B, B, F],
  5: [A, B, B, 'lg:col-span-6', 'lg:col-span-6'],
  6: [A, B, B, T, T, T],
  7: [A, B, B, T, T, T, F],
  8: [A, B, B, 'lg:col-span-4 lg:row-span-2', T, T, 'lg:col-span-8', F]
}
const bentoClass = computed(() => PATTERNS[shown.value.length] || PATTERNS[8])
const profile = computed(() => ({ label: footer.value.profileLabel ?? 'Download Company Profile', url: footer.value.profileUrl || '/files/Dijiwa-Company-Profile-2026.pdf' }))
const clients: [string, string][] = [['panon.ai', 'panon-ai'], ['Almeera Beauty', 'almeera-beauty'], ['Lemberg Wine', 'lemberg-wine'], ['Tangkas ERP', 'tangkas-erp'], ['Afrasean', 'afrasean'], ['Radiant Healthcare', 'malaysian-healthcare'], ['PLN Digital Twin', 'pln-digital-twin']]
</script>

<template>
  <div>
    <!-- Stats: full-bleed hairlines, big serif numerals -->
    <section class="border-y border-wire/70" aria-label="Studio highlights">
      <dl class="mx-auto grid max-w-[1440px] grid-cols-2 lg:grid-cols-4">
        <div v-for="(m, i) in metrics" :key="m.num" class="group relative px-5 py-10 transition-colors duration-500 hover:bg-alabaster/[0.025] sm:px-8 sm:py-14" :class="[i % 2 ? 'border-l border-wire/70' : '', i > 1 ? 'border-t border-wire/70 lg:border-t-0' : '', i > 0 ? 'lg:border-l lg:border-wire/70' : '']" data-reveal>
          <span class="absolute left-5 top-4 font-mono text-[10px] tracking-[0.2em] text-alabaster/35 sm:left-8">0{{ i + 1 }}</span>
          <dt class="font-serif text-6xl leading-none tracking-tight sm:text-8xl">{{ m.num }}</dt>
          <span class="mt-5 block h-px w-8 bg-crimson-600 transition-all duration-500 group-hover:w-16" aria-hidden="true"></span>
          <dd class="mt-4 max-w-[16rem] text-sm leading-relaxed text-alabaster/60">{{ m.label }}</dd>
        </div>
      </dl>
    </section>

    <!-- Manifesto -->
    <section id="about" class="mx-auto max-w-4xl px-4 py-28 text-center sm:px-8 sm:py-40" aria-labelledby="about-title">
      <div data-reveal class="space-y-8">
        <h2 id="about-title" class="font-serif text-6xl leading-[0.92] sm:text-8xl">Crafting brands<br>that hit hard.</h2>
        <p class="mx-auto max-w-2xl font-serif text-2xl leading-snug text-alabaster/90 sm:text-4xl">We work with companies that have something worth building and zero interest in blending in. As an AI-orchestrated digital agency, we pair smart automation with precise design to turn big ideas into digital experiences people remember.</p>
        <p class="mx-auto max-w-xl text-alabaster/60">Founded in {{ site.founded }} in Bandung, our core team of 10 runs on AI-agentic workflows. We help everyone from scrappy tech startups to enterprise giants raise the bar.</p>
        <div class="flex flex-wrap justify-center gap-3 pt-2">
          <button v-magnetic type="button" data-cursor="Start" class="btn-primary" @click="inquiry.open()">Request a Proposal</button>
          <a href="#vision" class="btn-ghost">Learn About Our Agency</a>
        </div>
      </div>
    </section>

    <!-- Selected work -->
    <section id="works" class="mx-auto max-w-[1440px] px-4 pb-28 sm:px-8 sm:pb-40" aria-labelledby="works-title">
      <div class="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end" data-reveal>
        <h2 id="works-title" class="font-serif text-6xl leading-none sm:text-8xl">Selected work.</h2>
        <div class="flex flex-wrap gap-2" role="group" aria-label="Filter work">
          <button type="button" class="chip" :aria-pressed="filter === 'all'" @click="filter = 'all'">All <span class="ml-1 opacity-50">{{ catalog.projects.length }}</span></button>
          <button v-for="c in cats" :key="c.slug" type="button" class="chip" :aria-pressed="filter === c.slug" @click="filter = c.slug">{{ c.label }} <span class="ml-1 opacity-50">{{ counts[c.slug] }}</span></button>
        </div>
      </div>
      <p class="sr-only" role="status" aria-live="polite">Showing {{ shown.length }} of {{ total }} projects</p>
      <TransitionGroup tag="ul" name="bento" appear class="bento mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:auto-rows-[15rem] lg:gap-5">
        <li v-for="(p, i) in shown" :key="p.slug" class="bento-cell" :class="bentoClass[i]" :style="{ '--i': i }">
          <NuxtLink :to="`/projects/${p.slug}`" class="bento-tile group" data-cursor="View">
            <img :src="p.canvasMedia.thumbnailFallbackWebp" :alt="`${p.title} — preview`" :width="i === 7 ? 1600 : 1000" :height="i === 7 ? 600 : 700" :loading="i < 2 ? 'eager' : 'lazy'" decoding="async" class="bento-img">
            <span class="bento-shade" aria-hidden="true" />
            <span class="bento-year">{{ p.releaseYear }}</span>
            <span class="bento-cap">
              <span class="block font-serif text-3xl leading-none sm:text-4xl">{{ p.title.split(' — ')[0] }}</span>
              <span class="bento-meta">{{ p.industryCategory.label }} · {{ p.services.slice(0, 2).join(', ') }}</span>
            </span>
          </NuxtLink>
        </li>
      </TransitionGroup>
      <div class="mt-16 flex justify-center"><NuxtLink v-magnetic to="/labs" data-cursor="Enter" class="btn-primary">See all {{ catalog.projects.length }} in the Labs</NuxtLink></div>
    </section>

    <!-- Services -->
    <section id="services" class="border-t border-wire/50 px-4 py-28 sm:px-8 sm:py-40" aria-labelledby="services-title">
      <div class="mx-auto max-w-[1440px] space-y-16">
        <h2 id="services-title" class="text-center font-serif text-5xl leading-none sm:text-7xl" data-reveal>We know what we're good at!</h2>
        <ul class="service-stack space-y-1 text-center">
          <li v-for="s in services" :key="s.n" class="service-word" data-reveal>
            <NuxtLink :to="`/services/${s.slug}`" data-cursor="Open" class="group block w-full">
              <span class="block font-serif text-[clamp(3rem,11vw,10rem)] uppercase leading-[0.95] text-crimson-600 transition-colors group-hover:text-alabaster">{{ s.title }}</span>
              <span class="mx-auto grid max-w-3xl grid-rows-[0fr] transition-[grid-template-rows] duration-500 group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr]"><span class="overflow-hidden"><span class="block pb-4 pt-2 text-sm text-alabaster/60">{{ s.copy }}</span></span></span>
            </NuxtLink>
          </li>
        </ul>
        <div class="flex flex-wrap justify-center gap-3"><button v-magnetic type="button" data-cursor="Start" class="btn-primary" @click="inquiry.open()">Request a Proposal</button><NuxtLink to="/services" class="btn-ghost">All Services</NuxtLink></div>
        <ul class="grid gap-x-8 gap-y-10 border-t border-wire/50 pt-14 sm:grid-cols-2 lg:grid-cols-5" aria-label="Our values">
          <li v-for="v in values" :key="v.t"><p class="font-serif text-3xl leading-none">{{ v.t }}</p><p class="mt-3 text-sm text-alabaster/60">{{ v.d }}</p></li>
        </ul>
      </div>
    </section>

    <!-- News -->
    <section id="news" class="mx-auto max-w-[1440px] px-4 py-28 sm:px-8 sm:py-40" aria-labelledby="news-title">
      <h2 id="news-title" class="text-center font-serif text-6xl leading-none sm:text-8xl" data-reveal>You win. <em class="not-italic text-crimson-600">We grin.</em></h2>
      <ul class="mt-16 grid gap-4 md:grid-cols-2">
        <li v-for="n in newsLinks" :key="n.slug" data-reveal>
          <NuxtLink :to="`/projects/${n.slug}`" class="group flex h-full flex-col justify-between gap-10 rounded-2xl border border-wire/70 p-7 transition-colors duration-500 hover:border-alabaster sm:p-9" data-cursor="Read">
            <div><span class="text-sm text-crimson-500">{{ n.tag }}</span><h3 class="mt-3 font-serif text-3xl leading-tight sm:text-4xl">{{ n.title }}</h3></div>
            <span class="text-sm text-alabaster/60 transition-colors group-hover:text-alabaster">Read the story ↗</span>
          </NuxtLink>
        </li>
      </ul>
      <div class="mt-24 text-center" data-reveal>
        <p class="text-sm text-alabaster/50">Recent clients</p>
        <p class="mx-auto mt-5 max-w-4xl font-serif text-3xl leading-snug sm:text-5xl">
          <template v-for="(c, i) in clients" :key="c[1]"><NuxtLink :to="`/projects/${c[1]}`" class="transition-colors hover:text-crimson-500">{{ c[0] }}</NuxtLink><span v-if="i < clients.length - 1" class="text-wire"> / </span></template>
        </p>
      </div>
    </section>

    <!-- Client confessions + vision -->
    <section id="vision" class="border-t border-wire/50 px-4 py-28 sm:px-8 sm:py-40" aria-labelledby="vision-title">
      <div class="mx-auto max-w-[1440px] space-y-28">
        <figure class="mx-auto max-w-4xl text-center" data-reveal>
          <p class="text-sm text-alabaster/50">Client confessions</p>
          <blockquote class="mt-6 font-serif text-4xl leading-tight sm:text-6xl">{{ quotes[q % quotes.length].quote }}</blockquote>
          <figcaption class="mt-8"><p class="font-medium">{{ quotes[q % quotes.length].author }}</p><p class="text-sm text-alabaster/60">{{ quotes[q % quotes.length].role }}</p></figcaption>
          <div class="mt-8 flex items-center justify-center gap-4 text-sm">
            <button type="button" class="h-10 w-10 rounded-lg border border-wire transition-colors hover:border-alabaster" aria-label="Previous quote" @click="q = (q + quotes.length - 1) % quotes.length">←</button>
            <span class="text-alabaster/50" aria-live="polite">{{ q + 1 }} / {{ quotes.length }}</span>
            <button type="button" class="h-10 w-10 rounded-lg border border-wire transition-colors hover:border-alabaster" aria-label="Next quote" @click="q = (q + 1) % quotes.length">→</button>
          </div>
        </figure>
        <div class="grid items-start gap-12 lg:grid-cols-12" data-reveal>
          <div class="space-y-5 lg:col-span-5"><h3 id="vision-title" class="font-serif text-5xl leading-none sm:text-6xl">A clear vision fuels the journey.</h3><p class="text-alabaster/60">{{ vision }}</p></div>
          <ul class="grid gap-8 sm:grid-cols-3 lg:col-span-7">
            <li v-for="m in missions" :key="m.n" class="border-t border-wire/70 pt-5"><span class="text-sm text-crimson-500">{{ m.n }}</span><h4 class="mt-2 font-serif text-3xl leading-none">{{ m.t }}</h4><p class="mt-3 text-sm text-alabaster/60">{{ m.d }}</p></li>
          </ul>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer id="contact" class="relative isolate overflow-hidden border-t border-wire/50 px-4 pb-24 pt-28 sm:px-8 sm:pt-36">
      <div class="absolute inset-x-0 bottom-0 -z-10 h-80 [mask-image:linear-gradient(to_bottom,transparent,black_35%)]"><ClientOnly><HeroWorld :seed="19" :scroll-fx="false" :sphere="false" /></ClientOnly></div>
      <div class="mx-auto max-w-[1440px] space-y-20">
        <div class="text-center">
          <p class="text-sm text-alabaster/60">{{ footer.eyebrow }}</p>
          <button type="button" class="mt-4 block w-full" data-cursor="Start" aria-label="Open the project inquiry form" @click="inquiry.open({ source: 'lets-connect' })"><span class="font-serif text-[clamp(4rem,14vw,13rem)] leading-[0.88] transition-colors duration-500 hover:text-crimson-600">{{ footer.headline }}</span></button>
          <p class="mx-auto mt-6 max-w-xl text-alabaster/60">{{ footer.blurb }}</p>
          <div class="mt-8 flex flex-wrap justify-center gap-3"><button v-magnetic type="button" class="btn-primary" @click="inquiry.open({ source: 'lets-connect' })">{{ footer.cta }}</button><a v-if="profile.label" :href="profile.url" class="btn-ghost" download target="_blank" rel="noopener" data-cursor="Download"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="mr-2"><path d="M7 1.5v8M3.5 6.5L7 10l3.5-3.5M2 12.5h10" /></svg>{{ profile.label }}</a></div>
        </div>
        <div class="grid gap-8 border-t border-wire/50 pt-10 text-sm sm:grid-cols-3">
          <div><p class="text-alabaster/50">{{ site.founder.role }}</p><p class="mt-1 font-serif text-3xl leading-none">{{ site.founder.name }}</p></div>
          <div><p class="text-alabaster/50">Say hello</p><p class="mt-1"><a :href="site.phoneHref" class="hover:text-crimson-500">{{ site.phone }}</a><br>{{ site.url.replace(/^https?:\/\//, '') }}</p></div>
          <div><p class="text-alabaster/50">Find us</p><p class="mt-1">{{ site.city }}<br>{{ site.coords }}</p></div>
        </div>
        <div class="flex flex-col items-start justify-between gap-6 text-sm text-alabaster/50 md:flex-row md:items-center">
          <NuxtLink to="/" aria-label="Dijiwa — home"><BrandLogo class="w-[150px]" /></NuxtLink>
          <nav class="flex flex-wrap gap-6" aria-label="Footer"><a href="#works" class="hover:text-alabaster">Work</a><NuxtLink to="/services" class="hover:text-alabaster">Services</NuxtLink><a href="#about" class="hover:text-alabaster">About</a><NuxtLink to="/labs" class="text-crimson-500 hover:text-alabaster">Labs ↗</NuxtLink><a href="#news" class="hover:text-alabaster">News</a></nav>
          <ul v-if="socials.length" class="flex flex-wrap gap-4" aria-label="Social profiles"><li v-for="[k, u] in socials" :key="k"><a :href="u" target="_blank" rel="noopener noreferrer" class="capitalize hover:text-alabaster">{{ k }}</a></li></ul>
          <span>{{ footer.copyright }}</span>
        </div>
      </div>
    </footer>
  </div>
</template>
