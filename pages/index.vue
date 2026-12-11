<script setup lang="ts">
const cfg = useRuntimeConfig()
const { site, settings } = useContent()
useReveal()
useSeoMeta({
  title: () => settings.value.seo.defaultTitle || 'Dijiwa.id — AI-Orchestrated Digital Agency · Branding, UI/UX & IT Development',
  description: () => settings.value.seo.defaultDescription || 'Dijiwa.id is an AI-orchestrated digital agency in Bandung, Indonesia — IT development, creative & branding, and digital marketing. Explore our work in an interactive WebGPU canvas.',
  // Fallback preview so shared links always carry an image.
  ogImage: () => settings.value.seo.ogImage || `${String(cfg.public.siteUrl).replace(/\/$/, '')}/media/panon-ai.webp`, twitterSite: () => settings.value.seo.twitterHandle || undefined,
  ogTitle: 'Dijiwa.id — Beyond conventional agencies.', ogDescription: 'AI-orchestrated digital agency. Explore the portfolio in Spatial Labs.', ogType: 'website', ogUrl: cfg.public.siteUrl, twitterCard: 'summary_large_image'
})
useHead({
  link: [{ rel: 'canonical', href: cfg.public.siteUrl }],
  script: [computed(() => { const s = site.value; return jsonLd({
    '@context': 'https://schema.org', '@type': 'Organization', name: s.name, url: s.url, foundingDate: String(s.founded), logo: `${s.url}/logo-dijiwa.svg`, email: s.email, telephone: s.phone,
    address: { '@type': 'PostalAddress', addressLocality: s.city.split(',')[0], addressCountry: 'ID' }, founder: { '@type': 'Person', name: s.founder.name }, sameAs: Object.values(settings.value.social || {}) }) }) as any]
})
</script>
<template>
  <div>
    <HomeHero />
    <LazyHomeSections hydrate-on-visible />
  </div>
</template>
