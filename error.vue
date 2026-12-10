<script setup lang="ts">
const props = defineProps<{ error: { statusCode: number; statusMessage?: string } }>()
const is404 = computed(() => props.error?.statusCode === 404)
useHead({ title: () => (is404.value ? 'Page not found — Dijiwa.id' : 'Something went wrong — Dijiwa.id'), meta: [{ name: 'robots', content: 'noindex' }] })
</script>
<template>
  <main class="grid min-h-screen place-items-center bg-obsidian-950 px-6 text-center text-alabaster">
    <div>
      <p class="text-sm text-alabaster/50">{{ error?.statusCode || 500 }}</p>
      <h1 class="mt-3 font-serif text-6xl leading-none sm:text-8xl">{{ is404 ? 'Lost in space.' : 'Something broke.' }}</h1>
      <p class="mx-auto mt-6 max-w-md text-alabaster/60">{{ is404 ? "That page doesn't exist (anymore). Let's get you back to the good stuff." : 'Our team has been notified. Please try again in a moment.' }}</p>
      <div class="mt-10 flex flex-wrap justify-center gap-3"><button class="btn-primary" @click="clearError({ redirect: '/' })">Back to home</button><NuxtLink to="/services" class="btn-ghost" @click="clearError()">See services</NuxtLink></div>
    </div>
  </main>
</template>
