<script setup lang="ts">
// One template for all three service pages → identical structure, rhythm and interactions.
const route = useRoute()
const cfg = useRuntimeConfig()
const inquiry = useInquiry()
const { data: catalog } = useCatalog()
const { servicePages } = useContent()
const s = servicePages.value.find((x: any) => x.slug === String(route.params.slug))
if (!s) throw createError({ statusCode: 404, statusMessage: 'Service not found', fatal: import.meta.client })
const idx = servicePages.value.findIndex((x: any) => x.slug === s.slug)
const next = servicePages.value[(idx + 1) % servicePages.value.length]
const work = computed(() => s.work.map((slug) => catalog.value.projects.find((p) => p.slug === slug)).filter(Boolean) as any[])
useReveal()
useSeoMeta({ title: `${s.title} — Dijiwa.id`, description: s.seoDescription, ogTitle: `${s.title} — Dijiwa.id`, ogDescription: s.short, ogType: 'website', twitterCard: 'summary_large_image' })
useHead({
  link: [{ rel: 'canonical', href: `${cfg.public.siteUrl}/services/${s.slug}` }],
  script: [jsonLd({
    '@context': 'https://schema.org', '@type': 'Service', name: s.title, description: s.seoDescription,
    provider: { '@type': 'Organization', name: 'Dijiwa.id', url: cfg.public.siteUrl }, areaServed: 'Worldwide',
    hasOfferCatalog: { '@type': 'OfferCatalog', name: s.title, itemListElement: s.capabilities.map((c) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: c.t, description: c.d } })) }
  }), jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: s.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) })]
})
</script>

<template>
  <article>
    <!-- 1 · Hero -->
    <header class="relative isolate overflow-hidden">
      <div class="absolute inset-x-0 bottom-0 -z-10 h-[70%] opacity-60 [mask-image:linear-gradient(to_bottom,transparent,black_50%)]"><ClientOnly><HeroWorld :seed="s.n.charCodeAt(1) * 5" :scroll-fx="false" /></ClientOnly></div>
      <div class="mx-auto flex min-h-[78svh] max-w-[1440px] flex-col items-center justify-center px-4 pb-20 pt-40 text-center sm:px-8">
        <p class="text-sm text-alabaster/60">Services · {{ s.n }}</p>
        <h1 class="mt-5 max-w-5xl font-serif text-[clamp(3.2rem,9vw,8rem)] leading-[0.92]"><RollText letter :text="s.headline" /></h1>
        <p class="mt-8 max-w-2xl text-lg text-alabaster/70 sm:text-xl">{{ s.intro }}</p>
        <div class="mt-10 flex flex-wrap justify-center gap-3">
          <button v-magnetic type="button" data-cursor="Start" class="btn-primary" @click="inquiry.open({ service: s.preset })">Start a Project</button>
          <a href="#work" class="btn-ghost">See the work</a>
        </div>
        <ul class="mt-12 flex flex-wrap justify-center gap-2" aria-label="Focus areas"><li v-for="t in s.stack" :key="t" class="rounded-lg border border-wire px-3 py-1.5 text-sm text-alabaster/70">{{ t }}</li></ul>
      </div>
    </header>

    <!-- 2 · What we do -->
    <section class="mx-auto max-w-[1440px] px-4 py-24 sm:px-8 sm:py-32" aria-labelledby="do-h">
      <h2 id="do-h" class="font-serif text-6xl leading-none sm:text-8xl" data-reveal>What we do.</h2>
      <ol class="mt-14 border-t border-wire/70">
        <li v-for="(c, i) in s.capabilities" :key="c.t" class="grid gap-3 border-b border-wire/70 py-8 transition-colors hover:bg-obsidian-800/40 sm:grid-cols-12 sm:gap-8 sm:py-10" data-reveal>
          <span class="text-sm text-crimson-500 sm:col-span-1">{{ String(i + 1).padStart(2, '0') }}</span>
          <h3 class="font-serif text-4xl leading-none sm:col-span-6 sm:text-5xl">{{ c.t }}</h3>
          <p class="text-alabaster/65 sm:col-span-5">{{ c.d }}</p>
        </li>
      </ol>
    </section>

    <!-- 3 · How we work -->
    <section class="border-t border-wire/50 px-4 py-24 sm:px-8 sm:py-32" aria-labelledby="how-h">
      <div class="mx-auto max-w-[1440px]">
        <h2 id="how-h" class="font-serif text-6xl leading-none sm:text-8xl" data-reveal>How we work.</h2>
        <ol class="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <li v-for="(p, i) in s.process" :key="p.t" class="border-t border-wire/70 pt-6" data-reveal>
            <span class="font-serif text-6xl leading-none text-crimson-600">{{ i + 1 }}</span>
            <h3 class="mt-4 font-serif text-3xl leading-none">{{ p.t }}</h3>
            <p class="mt-3 text-sm text-alabaster/65">{{ p.d }}</p>
          </li>
        </ol>
      </div>
    </section>

    <!-- 4 · Related work -->
    <section id="work" class="mx-auto max-w-[1440px] px-4 py-24 sm:px-8 sm:py-32" aria-labelledby="work-h">
      <div class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end" data-reveal>
        <h2 id="work-h" class="font-serif text-6xl leading-none sm:text-8xl">{{ s.workTitle }}</h2>
        <NuxtLink to="/labs" class="text-sm text-crimson-500 underline underline-offset-4 hover:text-alabaster">Explore everything in the Labs</NuxtLink>
      </div>
      <ul class="mt-12 grid gap-x-6 gap-y-14 md:grid-cols-2">
        <li v-for="p in work" :key="p.slug" data-reveal>
          <NuxtLink :to="`/projects/${p.slug}`" class="group block" data-cursor="View">
            <div class="clip-card overflow-hidden bg-obsidian-950"><img :src="p.canvasMedia.thumbnailFallbackWebp" :alt="`${p.title} — preview`" width="640" height="400" loading="lazy" decoding="async" class="aspect-[16/10] w-full object-cover"></div>
            <div class="mt-5 flex items-baseline justify-between gap-4"><h3 class="font-serif text-4xl leading-none">{{ p.title.split(' — ')[0] }}</h3><span class="shrink-0 text-sm text-alabaster/50">{{ p.releaseYear }}</span></div>
            <p class="mt-2 text-sm text-alabaster/60">{{ p.caseStudy.headline }}</p>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <!-- 5 · FAQ -->
    <section class="border-t border-wire/50 px-4 py-24 sm:px-8 sm:py-32" aria-labelledby="faq-h">
      <div class="mx-auto grid max-w-[1440px] gap-12 lg:grid-cols-12">
        <h2 id="faq-h" class="font-serif text-6xl leading-none sm:text-7xl lg:col-span-5" data-reveal>Good questions.</h2>
        <div class="lg:col-span-7" data-reveal>
          <details v-for="f in s.faq" :key="f.q" class="group border-b border-wire/70 py-6 first:border-t">
            <summary class="flex cursor-pointer list-none items-center justify-between gap-6 font-serif text-3xl leading-tight marker:hidden [&::-webkit-details-marker]:hidden">{{ f.q }}<span class="text-crimson-500 transition-transform duration-300 group-open:rotate-45" aria-hidden="true">+</span></summary>
            <p class="mt-4 max-w-2xl text-alabaster/65">{{ f.a }}</p>
          </details>
        </div>
      </div>
    </section>

    <!-- 6 · CTA + next service -->
    <section class="border-t border-wire/50 px-4 py-24 text-center sm:px-8 sm:py-36">
      <p class="text-sm text-alabaster/60">Ready when you are</p>
      <button type="button" class="mt-4 block w-full" data-cursor="Start" @click="inquiry.open({ service: s.preset })"><span class="font-serif text-[clamp(3.5rem,12vw,11rem)] leading-[0.9] transition-colors duration-500 hover:text-crimson-600">Let's talk.</span></button>
      <div class="mt-10 flex flex-wrap justify-center gap-3"><button v-magnetic type="button" class="btn-primary" @click="inquiry.open({ service: s.preset })">Start a Project</button><NuxtLink :to="`/services/${next.slug}`" class="btn-ghost" data-cursor="Next">Next: {{ next.title }} →</NuxtLink></div>
    </section>
  </article>
</template>
