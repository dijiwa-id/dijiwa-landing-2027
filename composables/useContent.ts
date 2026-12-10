// Landing-page copy + public platform settings, editable from /admin. Falls back to the built-in defaults, so the site renders even if the API fails.
import { CONTENT_DEFAULTS } from '~/data/defaults'
export function useContent() {
  const { data } = useFetch<Record<string, any>>('/api/content', { key: 'site-content', default: () => null, server: true })
  const all = computed<Record<string, any>>(() => ({ ...CONTENT_DEFAULTS, ...(data.value || {}) }))
  const pick = (k: string) => computed<any>(() => all.value[k])
  const settings = computed<any>(() => ({ seo: {}, social: {}, analytics: {}, ...(all.value.settings || {}) }))
  const list = (k: string) => pick(k) as ComputedRef<any[]>
  return { site: pick('site'), hero: pick('hero'), niches: list('niches') as ComputedRef<string[]>, metrics: list('metrics'), services: list('services'), values: list('values'), vision: pick('vision'),
    missions: list('missions'), quotes: list('quotes'), newsLinks: list('news'), footer: pick('footer'), servicePages: list('servicePages'), settings }
}
