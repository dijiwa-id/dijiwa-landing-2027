<script setup lang="ts">
// <AppLoader/> from the TDD §4.1: lab-styled capability check + 0–100% preload.
const spatial = useSpatial()
const steps = computed(() => [
  { k: 'GPU adapter', v: spatial.caps.value ? (spatial.caps.value.tier === 'webgpu' ? 'WebGPU ✓' : spatial.caps.value.tier === 'webgl2' ? 'WebGL 2.0 (fallback)' : 'None → static') : 'probing…' },
  { k: 'Reduced motion', v: spatial.caps.value ? (spatial.caps.value.reducedMotion ? 'on' : 'off') : '…' },
  { k: 'Unpacking the projects', v: `${spatial.progress.value}%` }
])
</script>
<template>
  <div class="fixed inset-0 z-[60] flex flex-col justify-between bg-obsidian-950 p-6 sm:p-10" role="status" aria-live="polite" aria-label="Loading the project map">
    <div class="flex items-center justify-between text-[0.8rem] tracking-[0.04em] text-alabaster/70">
      <span class="flex items-center"><span class="mr-2 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-crimson-500" />Dijiwa Labs · warming up the studio</span>
      <NuxtLink to="/" class="transition-colors hover:text-alabaster">Skip intro →</NuxtLink>
    </div>
    <div>
      <img src="/logo-dijiwa-labs.svg" alt="Dijiwa Labs" width="207" height="40" class="mb-6 h-8 w-auto sm:h-10">
      <div class="font-display text-[22vw] leading-none text-alabaster sm:text-[16vw]">
        {{ String(spatial.progress.value).padStart(2, '0') }}<span class="text-crimson-600">%</span>
      </div>
      <div class="mt-6 h-px w-full bg-wire"><div class="h-px bg-crimson-600 transition-all duration-300" :style="{ width: spatial.progress.value + '%' }" /></div>
      <dl class="mt-6 grid max-w-xl gap-1.5 text-[0.8rem] tracking-[0.02em]">
        <div v-for="s in steps" :key="s.k" class="flex justify-between gap-6 border-b border-wire/40 pb-1.5"><dt class="text-alabaster/60">{{ s.k }}</dt><dd class="text-alabaster">{{ s.v }}</dd></div>
      </dl>
    </div>
  </div>
</template>
