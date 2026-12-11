<script setup lang="ts">
const loaded = ref(false)
// `loaded` flips when the first-visit loader starts lifting (or immediately on later visits / reduced motion)
onMounted(() => setTimeout(() => (loaded.value = true), 4500)) // safety net
</script>

<template>
  <div :class="{ 'is-loaded': loaded }" class="relative min-h-screen bg-obsidian-900 text-alabaster">
    <a href="#main" class="sr-only-focusable fixed left-4 top-4 z-[90] rounded bg-crimson-600 px-4 py-2 font-mono text-xs">Skip to content</a>
    <PageLoader @reveal="loaded = true" />
    <CursorFollower />
    <AppHeader />
    <!-- Persistent GPU canvas: lives in the layout so it survives route changes (TDD §1, principle 3) -->
    <ClientOnly><SpatialCanvas /></ClientOnly>
    <main id="main" class="relative z-20">
      <slot />
    </main>
    <LazyProjectIndexDrawer hydrate-on-idle />
    <LazyInquiryDrawer hydrate-on-idle />
    <ClientOnly><ProjectBentoModal /></ClientOnly>
    <ClientOnly><ToastHost /></ClientOnly>
  </div>
</template>
