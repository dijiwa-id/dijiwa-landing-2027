<script setup lang="ts">
// Gallery popup for /labs, modelled on labs.griflan.com: pressing a project makes its pictures fly out of the card they sit on into an enlarged
// bento (staggered, expo-out, ~1.1 s) while everything else dims; "Close" / Esc / backdrop fly them back home. "Detail" opens the case study.
import { bentoRects } from '~/webgl/bentoLayout.js'
const bento = useBentoModal()
const spatial = useSpatial()
const { data: catalog } = useCatalog()
const nuxt = useNuxtApp() as any

const project = computed(() => (bento.slug.value ? catalog.value.projects.find((p) => p.slug === bento.slug.value) || null : null))
const mounted = ref(false)
const busy = ref(false)
const root = ref<HTMLElement | null>(null)
const backdrop = ref<HTMLElement | null>(null)
const closeBtn = ref<HTMLElement | null>(null)
let lastFocus: HTMLElement | null = null
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const FLY = 1100, STAGGER_OUT = 80, STAGGER_HOME = 60
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const name = computed(() => project.value?.title.split(' — ')[0] || '')

const tiles = () => [...(root.value?.querySelectorAll<HTMLElement>('.pbento-cell') || [])]
const chrome = () => [...(root.value?.querySelectorAll<HTMLElement>('[data-chrome]') || [])]
/** Where tile i of n sits on the origin card (same fractions the GPU texture uses). */
function homeRect(i: number, n: number) {
  const o = bento.origin.value || { x: innerWidth / 2 - 130, y: innerHeight / 2 - 73, w: 260, h: 146 }
  const [fx, fy, fw, fh] = bentoRects(n, o.h > o.w * 1.05)[i]
  return { x: o.x + fx * o.w, y: o.y + fy * o.h, w: o.w * fw, h: o.h * fh }
}
function fromHome(el: HTMLElement, i: number, n: number) {
  const r = el.getBoundingClientRect(), h = homeRect(i, n)
  return `translate(${h.x - r.x}px, ${h.y - r.y}px) scale(${h.w / r.width}, ${h.h / r.height})`
}
function lock(on: boolean) {
  document.documentElement.classList.toggle('bento-lock', on)
  if (on) nuxt.$lenis?.stop?.(); else if (location.pathname !== '/labs') nuxt.$lenis?.start?.()
}
async function show() {
  lastFocus = document.activeElement as HTMLElement | null
  mounted.value = true; lock(true)
  await nextTick(); await new Promise((r) => requestAnimationFrame(r))
  closeBtn.value?.focus({ preventScroll: true })
  if (reduce()) return
  busy.value = true
  const ts = tiles(), n = ts.length
  backdrop.value?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out', fill: 'backwards' })
  chrome().forEach((c) => c.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 450, easing: EASE, fill: 'backwards' }))
  const anims = ts.map((el, i) => el.animate([{ transform: fromHome(el, i, n), opacity: 0.9 }, { transform: 'none', opacity: 1 }], { duration: FLY, delay: i * STAGGER_OUT, easing: EASE, fill: 'backwards' }))
  Promise.all(anims.map((a) => a.finished.catch(() => null))).then(() => { busy.value = false })
}
function finish() { mounted.value = false; busy.value = false; lock(false); bento.close(); lastFocus?.focus?.({ preventScroll: true }) }
function close() {
  if (!mounted.value) return
  const ts = tiles(), n = ts.length
  if (reduce() || !ts.length) return finish()
  busy.value = true
  chrome().forEach((c) => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }))
  backdrop.value?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: 450, easing: 'ease-in', fill: 'forwards' })
  const anims = ts.map((el, i) => el.animate([{ transform: 'none' }, { transform: fromHome(el, i, n) }], { duration: 900, delay: i * STAGGER_HOME, easing: EASE, fill: 'forwards' }))
  Promise.all(anims.map((a) => a.finished.catch(() => null))).then(() => setTimeout(finish, 120))
}
function detail() {
  const s = project.value?.slug; if (!s) return
  mounted.value = false; busy.value = false; lock(false); bento.close()
  spatial.openProject(s)
}
function onKey(e: KeyboardEvent) {
  if (!mounted.value) return
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return }
  if (e.key === 'Tab' && root.value) {   // keep focus inside the dialog
    const f = [...root.value.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')].filter((x) => x.offsetParent !== null)
    if (!f.length) return
    const first = f[0], last = f[f.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
}
watch(() => project.value?.slug, (s) => { if (s && !mounted.value) show(); else if (!s && mounted.value && !busy.value) finish() }, { flush: 'post' })
// Browser Back / any navigation while the popup is open: drop it immediately (no animation) so it never lingers over the next page
const route = useRoute()
watch(() => route.fullPath, () => { if (mounted.value) finish() })
onMounted(() => window.addEventListener('keydown', onKey, true))
onBeforeUnmount(() => { window.removeEventListener('keydown', onKey, true); lock(false) })
</script>

<template>
  <div v-if="mounted && project" ref="root" class="fixed inset-0 z-[70]" role="dialog" aria-modal="true" :aria-label="`${name} — gallery`">
    <div ref="backdrop" class="absolute inset-0 bg-obsidian-950/90 backdrop-blur-md" @click="close" />
    <div class="absolute inset-0 overflow-y-auto overscroll-contain" data-lenis-prevent @click.self="close">
      <div class="mx-auto flex min-h-full max-w-[1240px] flex-col justify-center px-4 pb-10 pt-28 sm:px-8 sm:pt-32" @click.self="close">
        <div data-chrome class="mb-5 max-w-3xl pointer-events-none">
          <p class="text-[11px] text-techgray"><span class="text-crimson-500">{{ project.industryCategory.label }}</span> · {{ project.releaseYear }} · {{ project.services.join(' · ') }}</p>
          <h2 class="mt-1 font-display text-3xl leading-tight sm:text-5xl">{{ name }}</h2>
          <p class="mt-2 font-serif text-lg italic leading-snug text-alabaster/80 max-sm:hidden">{{ project.caseStudy.headline }}</p>
        </div>
        <ProjectBento large :cover="project.canvasMedia.thumbnailFallbackWebp" :gallery="project.canvasMedia.gallery" :title="name" />
      </div>
    </div>
    <div data-chrome class="pointer-events-none fixed inset-x-0 top-0 z-[2] flex justify-end gap-2 px-4 pt-4 sm:px-8 sm:pt-6">
      <button type="button" class="btn-primary pointer-events-auto !px-5 !py-2.5 !text-xl" @click="detail">Detail <span class="ml-2" aria-hidden="true">↗</span></button>
      <button ref="closeBtn" type="button" class="btn-ghost pointer-events-auto !px-5 !py-2.5 !text-xl" aria-label="Close gallery" @click="close">Close <span class="ml-2" aria-hidden="true">✕</span></button>
    </div>
  </div>
</template>
