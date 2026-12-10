<script setup lang="ts">
// Persistent canvas host. Engine is created lazily on first visit to /labs and then survives navigation.
const route = useRoute()
const spatial = useSpatial()
const { data: catalog } = useCatalog()
const canvasEl = ref<HTMLCanvasElement | null>(null)

const onLabs = computed(() => route.path === '/labs')
const onProject = computed(() => route.path.startsWith('/projects/'))
const wantCanvas = computed(() => onLabs.value && spatial.view.value === 'canvas' && spatial.status.value !== 'fallback')

// Visible on /labs, and beneath a project page while it fades in from the card morph.
const visible = computed(() => (onLabs.value && spatial.view.value === 'canvas' && spatial.status.value !== 'fallback') || (onProject.value && spatial.isFocused()))

async function sync() {
  if (wantCanvas.value && canvasEl.value) {
    const e = await spatial.ensureEngine(canvasEl.value, catalog.value.projects)
    if (!e || !wantCanvas.value) return
    spatial.setActive(true)
    if (e.focused) spatial.restore() // returning from a case study → camera glides back
  } else if (!onProject.value || !spatial.isFocused()) {
    spatial.setActive(false)
  }
}
watch([wantCanvas, () => catalog.value.projects.length], sync, { flush: 'post' })
onMounted(sync)

// Park the render loop once the DOM project page fully covers the canvas
watch(() => spatial.canvasOn.value, () => {})
defineExpose({})
</script>

<template>
  <canvas
    ref="canvasEl"
    class="spatial-canvas fixed inset-0 z-10 h-full w-full"
    :class="visible ? 'opacity-100' : 'pointer-events-none opacity-0'"
    :aria-hidden="!visible"
    :tabindex="visible && onLabs ? 0 : -1"
    role="application"
    aria-label="Interactive project map. Drag or use arrow keys to pan, plus and minus to zoom, Enter to open the highlighted project."
  />
  <SpatialLoader v-if="onLabs && spatial.view.value === 'canvas' && ['detecting', 'loading'].includes(spatial.status.value)" />
  <template v-if="onLabs && spatial.view.value === 'canvas' && spatial.status.value === 'ready'">
    <SpatialHud />
    <HoverLabel />
  </template>
</template>
