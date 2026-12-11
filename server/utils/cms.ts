// CMS access layer (TDD §05). One interface, two providers:
//   db    → SQLite + admin panel at /admin (default)
//   local → server/data/*.json (read-only, bundled)
//   dato  → DatoCMS GraphQL with a READ-ONLY token (server-side, cached at the edge via routeRules)
import projectsFile from '../data/projects.json'

export interface Category { slug: string; label: string }
export interface Project {
  id: string; title: string; slug: string; clientName: string; releaseYear: number
  featuredOrder: number | null; industryCategory: Category; services: string[]
  accentColor?: string; motif?: string
  spatialConfig: { posX: number; posY: number; posZ: number; cardAspectRatio: '16:9' | '4:5' | '1:1'; cardScale: number }
  canvasMedia: { thumbnailKtx2Url: string; thumbnailFallbackWebp: string; hoverPreviewVideoUrl: string | null; gallery?: string[] }
  caseStudy: {
    headline: string; executiveSummary: string; clientImpactMetric: string | null
    liveProjectUrl: string | null; modularBlocks: Array<Record<string, any>>
  }
}
export interface Catalog { categories: Category[]; projects: Project[] }

const DATO_QUERY = `{
  allCategories { slug label }
  allProjects(orderBy: featuredOrder_ASC, first: 100) {
    id title slug clientName releaseYear featuredOrder
    industryCategory { slug label }
    services accentColor motif
    spatialConfig { posX posY posZ cardAspectRatio cardScale }
    canvasMedia { thumbnailKtx2Url thumbnailFallbackWebp hoverPreviewVideoUrl }
    caseStudy { headline executiveSummary clientImpactMetric liveProjectUrl modularBlocks }
  }
}`

async function datoFetch(token: string) {
  const res = await $fetch<any>('https://graphql.datocms.com/', {
    method: 'POST',
    headers: { Authorization: token, Accept: 'application/json' },
    body: { query: DATO_QUERY },
    timeout: 6000,
    retry: 1,
    retryDelay: 400
  })
  if (res?.errors?.length) throw new Error('DatoCMS: ' + JSON.stringify(res.errors[0]))
  if (!Array.isArray(res?.data?.allProjects) || !Array.isArray(res?.data?.allCategories)) throw new Error('DatoCMS: unexpected response shape')
  return res.data
}

function normalizeProject(p: any): Project {
  const sc = p.spatialConfig || {}
  return {
    ...p,
    featuredOrder: p.featuredOrder ?? null,
    spatialConfig: {
      posX: clampNum(sc.posX, -5000, 5000), posY: clampNum(sc.posY, -5000, 5000), posZ: clampNum(sc.posZ, -200, 200),
      cardAspectRatio: ['16:9', '4:5', '1:1'].includes(sc.cardAspectRatio) ? sc.cardAspectRatio : '16:9',
      cardScale: sc.cardScale > 0 ? sc.cardScale : 1
    },
    services: p.services || [],
    canvasMedia: { hoverPreviewVideoUrl: null, ...(p.canvasMedia || {}), gallery: Array.isArray(p.canvasMedia?.gallery) ? p.canvasMedia.gallery : [] },
    caseStudy: { clientImpactMetric: null, liveProjectUrl: null, modularBlocks: [], ...(p.caseStudy || {}) }
  }
}
function clampNum(v: any, lo: number, hi: number) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : 0
}

const localCatalog = (): Catalog => {
  const f = projectsFile as any
  return { categories: f.categories, projects: f.projects.map(normalizeProject) }
}

// Per-instance micro-cache: one upstream call serves every request for 60 s, concurrent requests share one
// in-flight fetch, and a failed refresh keeps serving the last good catalog (then local data) instead of erroring.
const TTL = 60_000
let cache: { at: number; data: Catalog } | null = null
let inflight: Promise<Catalog> | null = null

export async function getCatalog(): Promise<Catalog> {
  const cfg = useRuntimeConfig()
  if (cfg.cmsProvider === 'db') {
    try { return publicCatalog(useDb()) } catch (e) { console.error('[cms] database failed, serving bundled data:', (e as Error).message); return localCatalog() }
  }
  if (cfg.cmsProvider !== 'dato' || !cfg.datoApiToken) return localCatalog()
  if (cache && Date.now() - cache.at < TTL) return cache.data
  inflight ??= datoFetch(cfg.datoApiToken)
    .then((d) => (cache = { at: Date.now(), data: { categories: d.allCategories, projects: d.allProjects.map(normalizeProject) } }).data)
    .catch((e) => {
      console.error('[cms] DatoCMS failed, serving ' + (cache ? 'last good catalog' : 'local data') + ':', (e as Error).message)
      if (cache) cache.at = Date.now() - TTL + 10_000        // retry in ~10 s, not on every request
      return cache ? cache.data : localCatalog()
    })
    .finally(() => { inflight = null })
  return inflight
}

export async function getProject(slug: string) {
  const { projects } = await getCatalog()
  const i = projects.findIndex((p) => p.slug === slug)
  if (i < 0) return null
  return { project: projects[i], prev: projects[(i - 1 + projects.length) % projects.length], next: projects[(i + 1) % projects.length] }
}
