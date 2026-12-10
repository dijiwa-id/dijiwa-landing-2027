// Public: all landing-page copy + non-secret platform settings. Cached briefly at the edge (see routeRules); falls back to bundled defaults if the DB is down.
import { CONTENT_DEFAULTS } from '../../data/defaults'
export default defineEventHandler(() => {
  try { return { ...getContent(useDb()).content, settings: publicSettings(useDb()) } }
  catch (e) { console.error('[content] database failed, serving defaults:', (e as Error).message); return { ...CONTENT_DEFAULTS, settings: { seo: {}, social: {}, analytics: {} } } }
})
