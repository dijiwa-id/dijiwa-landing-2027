<script setup lang="ts">
const { servicePages } = useContent()
const cfg = useRuntimeConfig()
const inquiry = useInquiry()
useReveal()
useSeoMeta({ title: 'Services — Dijiwa.id', description: 'IT development, creative & branding and digital marketing & growth from Dijiwa, an AI-orchestrated digital agency.', ogTitle: 'Services — Dijiwa.id', ogType: 'website' })
useHead({ link: [{ rel: 'canonical', href: `${cfg.public.siteUrl}/services` }] })
</script>
<template>
  <section class="mx-auto max-w-[1440px] px-4 pb-28 pt-40 text-center sm:px-8 sm:pt-48" aria-labelledby="svc-h">
    <p class="text-sm text-alabaster/60">Services</p>
    <h1 id="svc-h" class="mt-5 font-serif text-[clamp(3.2rem,9vw,8rem)] leading-[0.92]"><RollText letter text="We know what" /><br><RollText letter text="we're good at!" /></h1>
    <ul class="service-stack mt-20 space-y-1">
      <li v-for="s in servicePages" :key="s.slug" class="service-word" data-reveal>
        <NuxtLink :to="`/services/${s.slug}`" class="group block" data-cursor="Open">
          <span class="block font-serif text-[clamp(3rem,11vw,10rem)] uppercase leading-[0.95] text-crimson-600 transition-colors group-hover:text-alabaster">{{ s.title }}</span>
          <span class="mx-auto block max-w-2xl pb-6 pt-1 text-alabaster/60">{{ s.short }}</span>
        </NuxtLink>
      </li>
    </ul>
    <div class="mt-16 flex flex-wrap justify-center gap-3"><button v-magnetic type="button" class="btn-primary" @click="inquiry.open()">Start a Project</button><NuxtLink to="/labs" class="btn-ghost">View Our Work</NuxtLink></div>
  </section>
</template>
