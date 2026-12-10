<script setup lang="ts">
// Index View / Static Project Index (TDD §1 & §4.1): pure semantic DOM — also the no-GPU fallback.
const { data: catalog } = useCatalog()
const active = ref<string | null>(null)
const list = computed(() => catalog.value.projects.filter((p) => !active.value || p.industryCategory.slug === active.value))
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
    <ul class="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="p in list" :key="p.slug">
        <NuxtLink :to="`/projects/${p.slug}`" class="group block">
          <div class="hairline overflow-hidden rounded-2xl border bg-obsidian-950">
            <img :src="p.canvasMedia.thumbnailFallbackWebp" :alt="`${p.title} — preview`" loading="lazy" decoding="async" width="640" height="360" class="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-105">
          </div>
          <div class="mt-3 flex items-baseline justify-between gap-3">
            <h2 class="font-display text-xl leading-tight transition-colors group-hover:text-crimson-500">{{ p.title.split(' — ')[0] }}</h2>
            <span class="text-[11px] text-techgray">{{ p.releaseYear }}</span>
          </div>
          <p class="mt-1 text-[11px]  text-techgray">{{ p.industryCategory.label }} · {{ p.services.join(' · ') }}</p>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>
