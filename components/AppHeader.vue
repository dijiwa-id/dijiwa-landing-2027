<script setup lang="ts">
// Header layout follows griflan.com: stacked mini-menu (left) · centred logo · text link + red button (right). No bar background.
const { services } = useContent()
const route = useRoute()
const inquiry = useInquiry()
const spatial = useSpatial()
const { data: catalog } = useCatalog()
const drawer = useState('index-drawer', () => false)
const mobileOpen = ref(false)
const svcOpen = ref(false)
const isLabs = computed(() => route.path === '/labs')
const scrolled = useScrolled(80)
watch(() => route.fullPath, () => { mobileOpen.value = false; svcOpen.value = false })
const staticOnly = computed(() => spatial.status.value === 'fallback')
function setView(v: 'canvas' | 'index') { if (!staticOnly.value) spatial.view.value = v }
function pickService(preset: string) { svcOpen.value = false; inquiry.open({ service: preset }) }
</script>

<template>
  <header class="pointer-events-none fixed inset-x-0 top-0 z-40" role="banner">
    <div class="relative grid w-full grid-cols-[1fr_auto_1fr] items-start gap-4 px-4 pt-4 sm:px-6 sm:pt-6">
      <!-- Stacked mini menu -->
      <nav class="pointer-events-auto hidden origin-top-left text-base leading-[1.4] transition-transform duration-500 ease-out lg:block" :class="scrolled ? 'scale-[1.45] mix-blend-difference' : ''" aria-label="Primary">
        <ul>
          <li><NuxtLink to="/#works" class="hover:text-crimson-500">Work ({{ catalog.projects.length }})</NuxtLink></li>
          <li><NuxtLink to="/#about" class="hover:text-crimson-500">Agency</NuxtLink></li>
          <li class="relative" @mouseenter="svcOpen = true" @mouseleave="svcOpen = false" @focusin="svcOpen = true" @focusout="(e: FocusEvent) => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) svcOpen = false }">
            <NuxtLink to="/services" class="inline-flex items-center gap-1 hover:text-crimson-500" :aria-expanded="svcOpen" aria-haspopup="true">Services <svg width="9" height="6" viewBox="0 0 9 6" fill="none" stroke="#E10613" stroke-width="1.6" aria-hidden="true" class="transition-transform" :class="svcOpen ? 'rotate-180' : ''"><path d="M1 1l3.5 3.5L8 1" /></svg></NuxtLink>
            <ul v-show="svcOpen" class="absolute left-0 top-full z-10 w-60 rounded-lg border border-wire/70 bg-obsidian-900 p-3">
              <li v-for="s in services" :key="s.n"><NuxtLink :to="`/services/${s.slug}`" class="block w-full py-1 text-left text-alabaster/80 hover:text-crimson-500">{{ s.title }}</NuxtLink></li>
            </ul>
          </li>
          <li><NuxtLink to="/#news" class="hover:text-crimson-500">News</NuxtLink></li>
          <li><NuxtLink to="/labs" class="hover:text-crimson-500" :aria-current="isLabs ? 'page' : undefined">Labs</NuxtLink></li>
        </ul>
      </nav>
      <button type="button" class="pointer-events-auto justify-self-start rounded-lg border border-wire bg-obsidian-900/80 p-2.5 lg:hidden" :aria-expanded="mobileOpen" aria-controls="mobile-nav" aria-label="Toggle menu" @click="mobileOpen = !mobileOpen">
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5"><path :d="mobileOpen ? 'M3 3l12 12M15 3L3 15' : 'M2 5h14M2 13h14'" /></svg>
      </button>

      <!-- Centred logo -->
      <NuxtLink to="/" class="pointer-events-auto justify-self-center pt-0.5 transition-all duration-500 ease-out" :class="[isLabs ? 'mix-blend-difference' : '', scrolled ? '!pointer-events-none -translate-y-6 !opacity-0 invisible delay-150' : '']" :tabindex="scrolled ? -1 : undefined" :aria-hidden="scrolled" aria-label="Dijiwa — home">
        <BrandLogo :variant="isLabs ? 'labs' : 'main'" :class="isLabs ? 'w-[168px] sm:w-[220px]' : 'w-[120px] sm:w-[152px]'" />
      </NuxtLink>

      <!-- Right: text link + button -->
      <div class="pointer-events-auto flex items-center justify-self-end gap-3 transition-all duration-500 ease-out sm:gap-6" :class="scrolled ? '!pointer-events-none -translate-y-6 !opacity-0 invisible delay-150' : ''" :inert="scrolled">
        <template v-if="isLabs">
          <div class="hidden items-center overflow-hidden rounded-lg border border-wire bg-obsidian-900/80 text-sm sm:flex" role="group" aria-label="View mode">
            <button type="button" class="px-3 py-2 transition-colors" :class="spatial.view.value === 'canvas' && !staticOnly ? 'bg-alabaster text-obsidian-900' : 'text-techgray hover:text-alabaster'" :aria-pressed="spatial.view.value === 'canvas'" :disabled="staticOnly" :title="staticOnly ? 'Canvas unavailable on this device' : ''" @click="setView('canvas')">Canvas</button>
            <button type="button" class="px-3 py-2 transition-colors" :class="spatial.view.value === 'index' ? 'bg-alabaster text-obsidian-900' : 'text-techgray hover:text-alabaster'" :aria-pressed="spatial.view.value === 'index'" @click="setView('index')">Index</button>
          </div>
          <button type="button" class="hidden text-sm text-crimson-500 underline underline-offset-4 hover:text-alabaster sm:block" :aria-expanded="drawer" aria-controls="industry-drawer" @click="drawer = !drawer">Browse by industry</button>
        </template>
        <NuxtLink v-else to="/labs" class="hidden text-sm text-crimson-500 underline underline-offset-4 transition-colors hover:text-alabaster sm:block">Step into the Labs</NuxtLink>
        <button type="button" class="rounded-lg bg-crimson-600 px-4 py-2.5 font-serif text-xl leading-none transition-colors duration-500 hover:bg-alabaster hover:text-obsidian-900 sm:px-5" @click="inquiry.open()">Let's Connect</button>
      </div>
    </div>
    <div v-show="mobileOpen" id="mobile-nav" class="pointer-events-auto mx-4 mt-3 rounded-lg border border-wire/70 bg-obsidian-900 px-5 py-5 lg:hidden">
      <nav class="flex flex-col font-serif text-4xl" aria-label="Mobile">
        <NuxtLink to="/#works" class="py-1 hover:text-crimson-500">Work ({{ catalog.projects.length }})</NuxtLink>
        <NuxtLink to="/#about" class="py-1 hover:text-crimson-500">Agency</NuxtLink>
        <NuxtLink to="/services" class="py-1 hover:text-crimson-500">Services</NuxtLink>
        <NuxtLink to="/#news" class="py-1 hover:text-crimson-500">News</NuxtLink>
        <NuxtLink to="/labs" class="py-1 text-crimson-500">Labs ↗</NuxtLink>
      </nav>
    </div>
  </header>
</template>
