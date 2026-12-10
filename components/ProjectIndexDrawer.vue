<script setup lang="ts">
// Industry Index Drawer (TDD §4.4): projects grouped by sector, thumbnail preview on hover, filters the canvas.
const open = useState('index-drawer', () => false)
const spatial = useSpatial()
const { data: catalog } = useCatalog()
const router = useRouter()
const route = useRoute()
const preview = ref<any>(null)
const groups = computed(() => catalog.value.categories.map((c) => ({ ...c, projects: catalog.value.projects.filter((p) => p.industryCategory.slug === c.slug) })).filter((g) => g.projects.length))
watch(() => route.path, () => (open.value = false))
function pick(slug: string | null) { spatial.setFilter(spatial.filter.value === slug ? null : slug) }
function go(p: any) {
  open.value = false
  if (route.path === '/labs' && spatial.view.value === 'canvas' && spatial.status.value === 'ready') spatial.openProject(p.slug)
  else router.push(`/projects/${p.slug}`)
}
function enter(p: any) { preview.value = p; spatial.pulse(p.slug) }
function leave() { preview.value = null; spatial.pulse(null) }
function onKey(e: KeyboardEvent) { if (e.key === 'Escape') open.value = false }
</script>
<template>
  <Transition name="drawer" class="drawer-left">
    <div v-if="open" id="industry-drawer" class="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Project index by industry" @keydown="onKey">
      <div class="absolute inset-0 bg-obsidian-950/70 backdrop-blur-sm" @click="open = false" />
      <aside class="drawer-panel bg-obsidian-900 absolute left-0 top-0 flex h-full w-full max-w-md flex-col border-r">
        <div class="flex border-wire/50 flex items-center justify-between border-b p-5">
          <div><p class="eyebrow">Industry Index</p><p class="mt-1 font-display text-2xl">{{ catalog.projects.length }} projects</p></div>
          <button type="button" class="rounded-full border hairline px-3 py-2 text-xs hover:border-crimson-600" aria-label="Close index" autofocus @click="open = false">✕</button>
        </div>
        <div class="flex border-wire/50 flex flex-wrap gap-2 border-b p-4" role="group" aria-label="Filter by industry">
          <button type="button" class="chip" :aria-pressed="!spatial.filter.value" @click="spatial.setFilter(null)">All</button>
          <button v-for="g in groups" :key="g.slug" type="button" class="chip" :aria-pressed="spatial.filter.value === g.slug" @click="pick(g.slug)">{{ g.label }} · {{ g.projects.length }}</button>
        </div>
        <div class="flex-1 overflow-y-auto overscroll-contain p-5" data-lenis-prevent>
          <section v-for="g in groups" :key="g.slug" class="mb-7" :class="spatial.filter.value && spatial.filter.value !== g.slug ? 'opacity-40' : ''">
            <h3 class="mb-2 text-[11px] uppercase  text-techgray">{{ g.label }}</h3>
            <ul>
              <li v-for="p in g.projects" :key="p.slug">
                <button type="button" class="hairline group flex w-full items-baseline justify-between gap-4 border-b py-3 text-left transition-colors hover:text-crimson-500" @mouseenter="enter(p)" @focus="enter(p)" @mouseleave="leave" @blur="leave" @click="go(p)">
                  <span class="font-display text-lg leading-tight">{{ p.title.split(' — ')[0] }}</span>
                  <span class="shrink-0 text-[11px] text-techgray group-hover:text-crimson-500">{{ p.releaseYear }} ↗</span>
                </button>
              </li>
            </ul>
          </section>
        </div>
        <div class="hairline h-44 border-t bg-obsidian-950/60 p-4" aria-hidden="true">
          <img v-if="preview" :src="preview.canvasMedia.thumbnailFallbackWebp" :alt="''" class="h-full w-full rounded-lg object-cover" width="640" height="360">
          <p v-else class="grid h-full place-items-center text-[11px]  text-techgray">Hover a project for a sneak peek</p>
        </div>
      </aside>
    </div>
  </Transition>
</template>
