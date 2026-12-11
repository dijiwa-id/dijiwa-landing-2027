// Singleton state + lifecycle bridge between Vue and the (non-reactive) SpatialEngine.
import { shallowRef } from 'vue'
import type { Project } from '~/server/utils/cms'

let engine: any = null
let initPromise: Promise<any> | null = null

export function useSpatial() {
  const caps = useState<any>('caps', () => null)
  const view = useState<'canvas' | 'index'>('view', () => 'canvas')
  const status = useState<'idle' | 'detecting' | 'loading' | 'ready' | 'fallback'>('spatial-status', () => 'idle')
  const progress = useState('spatial-progress', () => 0)
  const backend = useState('spatial-backend', () => '—')
  const notice = useState<string>('spatial-notice', () => '')
  const hovered = useState<Project | null>('spatial-hover', () => null)
  const hoverPos = useState('spatial-hover-pos', () => ({ x: 0, y: 0 }))
  const filter = useState<string | null>('spatial-filter', () => null)
  const canvasOn = useState('spatial-canvas-on', () => false)
  const focused = useState('spatial-focused', () => false)
  const router = useRouter()
  const route = useRoute()
  const bento = useBentoModal()

  const getEngine = () => engine

  async function ensureEngine(canvas: HTMLCanvasElement, projects: Project[]) {
    if (engine) return engine
    if (initPromise) return initPromise
    status.value = 'detecting'
    initPromise = (async () => {
      const override = (route.query.renderer as string) || null
      const c = await useCaps(override)
      caps.value = c
      if (c.tier === 'static') return fallback(c.reason)
      status.value = 'loading'
      try {
        const { SpatialEngine } = await import('~/webgl/SpatialEngine.js')
        const ktx2 = await $fetch<string[]>('/media/ktx2-manifest.json').catch(() => [])
        const mk = (backendOpt: 'auto' | 'webgl') => new SpatialEngine(canvas, projects, { backend: backendOpt, reducedMotion: c.reducedMotion, isMobile: c.isMobile, ktx2 })
        let e = mk(c.tier === 'webgpu' ? 'auto' : 'webgl')
        const withTimeout = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('engine init timeout')), ms))])
        try {
          await withTimeout(e.init({ onProgress: (p: number) => (progress.value = p) }), 20000)
        } catch (err) {
          // WebGPU path failed at runtime (bad driver etc.) → retry forced WebGL2 once, on a fresh canvas context
          console.warn('[spatial] primary init failed:', err)
          e.dispose?.()
          if (c.tier === 'webgpu') {
            const fresh = canvas.cloneNode(false) as HTMLCanvasElement
            canvas.replaceWith(fresh)
            notice.value = 'No WebGPU here, no problem. Running in WebGL 2.0 mode.'
            e = new SpatialEngine(fresh, projects, { backend: 'webgl', reducedMotion: c.reducedMotion, isMobile: c.isMobile, ktx2 })
            await withTimeout(e.init({ onProgress: (p: number) => (progress.value = p) }), 20000)
          } else throw err
        }
        engine = e
        backend.value = e.backendName
        bind(e)
        status.value = 'ready'
        return e
      } catch (err) {
        console.error('[spatial] engine failed → static index', err)
        return fallback('Renderer failed to initialise')
      }
    })()
    return initPromise
  }

  function fallback(reason: string) {
    status.value = 'fallback'
    view.value = 'index'
    backend.value = 'static-dom'
    notice.value = `Your device is taking the scenic route, so we're showing the Index View instead (${reason}). Every project is still just a click away.`
    return null
  }

  function bind(e: any) {
    e.on('hover', (h: any) => (hovered.value = h?.project || null))
    e.on('hovermove', (p: any) => (hoverPos.value = p))
    // a pick opens the gallery popup (its Detail button does the card → page morph via openProject)
    e.on('select', ({ project }: any) => bento.open(project.slug, e.getScreenRect?.(project.slug) || hoverPos.value))
    e.on('quality', ({ level }: any) => { notice.value = level < 2 ? 'Lite mode is on to keep things buttery smooth.' : '' })
    e.on('contextlost', () => { fallback('GPU context lost'); engine = null; initPromise = null; canvasOn.value = false })
    if (filter.value) e.setFilter(filter.value)
  }

  /** Card → page morph if the canvas is live, otherwise plain navigation. */
  function openProject(slug: string) {
    const to = `/projects/${slug}`
    if (engine && canvasOn.value && view.value === 'canvas') { focused.value = true; engine.focusOnProject(slug, () => router.push(to)) }
    else router.push(to)
  }

  function setFilter(slug: string | null) { filter.value = slug; engine?.setFilter(slug) }
  function setActive(on: boolean) { canvasOn.value = on; engine?.setActive(on) }
  function zoom(f: number) { engine?.zoomBy(f) }
  function reset() { engine?.reset() }
  function flyTo(slug: string) { engine?.flyToProject(slug) }
  function pulse(slug: string | null) { engine?.pulseProject(slug || '') }
  function restore(cb?: () => void) { const done = () => { focused.value = false; cb?.() }; engine ? engine.restoreFromFocus(done) : done() }
  const isFocused = () => focused.value

  return { caps, view, status, progress, backend, notice, hovered, hoverPos, filter, canvasOn, focused, getEngine, ensureEngine, openProject, setFilter, setActive, zoom, reset, flyTo, pulse, restore, isFocused }
}
