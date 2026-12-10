// Landing-page content (copy) stored per section as JSON. Missing sections fall back to the built-in defaults, so the site never breaks.
import type { Db } from './db-core'
import { CONTENT_SECTIONS, SETTINGS_GROUPS, SETTINGS_DEFAULTS } from '../../data/content-schema'
import { CONTENT_DEFAULTS } from '../../data/defaults'
import { sanitizeRoot } from '../../data/schema'

const MIN_ITEMS: Record<string, number> = { servicePages: 1, services: 1, metrics: 1, quotes: 1, niches: 1 }
const parse = (s: string, d: any) => { try { return JSON.parse(s) } catch { return d } }
const BULLET = '••••••••'

export function getContent(db: Db) {
  const rows = new Map((db.prepare('SELECT key, value, updated_at, updated_by FROM content').all() as any[]).map((r) => [r.key, r]))
  const out: Record<string, any> = {}, meta: Record<string, { updatedAt: string; updatedBy: string } | null> = {}
  for (const s of CONTENT_SECTIONS) {
    const r = rows.get(s.key)
    out[s.key] = r ? parse(r.value, CONTENT_DEFAULTS[s.key]) : CONTENT_DEFAULTS[s.key]
    meta[s.key] = r ? { updatedAt: r.updated_at, updatedBy: r.updated_by } : null
  }
  return { content: out, meta }
}

export function saveContent(db: Db, key: string, value: unknown, by: string) {
  const sec = CONTENT_SECTIONS.find((s) => s.key === key); if (!sec) return { ok: false as const, status: 404, errors: { _: 'Unknown section.' } }
  const r = sanitizeRoot(sec.field, value); const errors = { ...r.errors }
  if (MIN_ITEMS[key] && Array.isArray(r.value) && r.value.length < MIN_ITEMS[key]) errors._ = `Keep at least ${MIN_ITEMS[key]} item.`
  if (key === 'hero' && !r.value.lines.length) errors._ = 'Add at least one headline line.'
  if (key === 'services' && !errors._) { const have = new Set((getContent(db).content.servicePages as any[]).map((x) => x.slug)); r.value.forEach((x: any, i: number) => { if (!have.has(x.slug)) errors[`[${i}].slug`] = `No service page "${x.slug}" exists. Create it under Service pages first.` }) }
  if (key === 'news' && !errors._) r.value.forEach((x: any, i: number) => { if (!db.prepare("SELECT 1 FROM projects WHERE slug = ? AND status = 'published'").get(x.slug)) errors[`[${i}].slug`] = `No published project "${x.slug}".` })
  if (key === 'servicePages' && !errors._) {
    const keep = new Set(r.value.map((x: any) => x.slug)); const gone = (getContent(db).content.services as any[]).find((s) => !keep.has(s.slug))
    if (gone) errors._ = `The Services overview still links to "${gone.slug}". Update that list first.`
    const slugs = r.value.map((x: any) => x.slug); if (new Set(slugs).size !== slugs.length) errors._ = 'Service page slugs must be unique.' }
  if (Object.keys(errors).length) return { ok: false as const, status: 422, errors }
  db.prepare(`INSERT INTO content (key, value, updated_by) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`).run(key, JSON.stringify(r.value), by)
  return { ok: true as const, value: r.value }
}
export const resetContent = (db: Db, key: string) => Number(db.prepare('DELETE FROM content WHERE key = ?').run(key).changes) > 0

// ---------- platform settings ----------
export function getSettings(db: Db, key: string): Record<string, any> {
  const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as any
  return { ...(SETTINGS_DEFAULTS[key] || {}), ...(r ? parse(r.value, {}) : {}) }
}
export function adminSettings(db: Db) {
  return SETTINGS_GROUPS.map((g) => {
    const v = getSettings(db, g.key)
    for (const [k, f] of Object.entries(g.field.fields)) if (f.type === 'text' && f.secret && v[k]) v[k] = BULLET + String(v[k]).slice(-4)
    const m = db.prepare('SELECT updated_at, updated_by FROM settings WHERE key = ?').get(g.key) as any
    return { key: g.key, value: v, updatedAt: m?.updated_at ?? null, updatedBy: m?.updated_by ?? '' }
  })
}
export function saveSettings(db: Db, key: string, incoming: any, by: string) {
  const g = SETTINGS_GROUPS.find((x) => x.key === key); if (!g) return { ok: false as const, status: 404, errors: { _: 'Unknown group.' } }
  const existing = getSettings(db, key); const src = { ...(incoming || {}) }
  for (const [k, f] of Object.entries(g.field.fields)) if (f.type === 'text' && f.secret && String(src[k] ?? '').startsWith('•')) src[k] = existing[k] ?? ''
  const r = sanitizeRoot(g.field, src)
  if (!r.ok) return { ok: false as const, status: 422, errors: r.errors }
  db.prepare(`INSERT INTO settings (key, value, updated_by) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`).run(key, JSON.stringify(r.value), by)
  return { ok: true as const }
}
/** Non-secret settings safe to ship to every visitor. */
export function publicSettings(db: Db) {
  const social = Object.fromEntries(Object.entries(getSettings(db, 'social')).filter(([, v]) => v))
  const an = getSettings(db, 'analytics'); const seo = getSettings(db, 'seo')
  return { seo: { defaultTitle: seo.defaultTitle, defaultDescription: seo.defaultDescription, ogImage: seo.ogImage, twitterHandle: seo.twitterHandle }, social,
    analytics: { ga4Id: an.ga4Id || '', gtmId: an.gtmId || '', metaPixelId: an.metaPixelId || '', plausibleDomain: an.plausibleDomain || '' } }
}
