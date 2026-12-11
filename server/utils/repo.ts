// Data access for projects, categories and inquiries. Pure (takes a Db), so it is covered by unit tests.
import type { Db } from './db-core'
import type { Project, Category, Catalog } from './cms'

export const MOTIFS = ['vision', 'luxury', 'geometry', 'editorial', 'pulse', 'grid'] as const
export const ASPECTS = ['16:9', '4:5', '1:1'] as const

const J = (s: string, fallback: any) => { try { return JSON.parse(s) } catch { return fallback } }

export interface ProjectRow extends Project { dbId: number; status: 'published' | 'draft'; updatedAt: string }

function toProject(r: any, cats: Map<string, string>): ProjectRow {
  return {
    dbId: r.id, id: String(r.id).padStart(2, '0'), title: r.title, slug: r.slug, clientName: r.client_name, releaseYear: r.release_year,
    featuredOrder: r.featured_order ?? null, industryCategory: { slug: r.category_slug, label: cats.get(r.category_slug) || r.category_slug },
    services: J(r.services, []), accentColor: r.accent_color, motif: r.motif,
    spatialConfig: J(r.spatial, {}), canvasMedia: (() => { const m = J(r.media, {}); return { ...m, gallery: Array.isArray(m.gallery) ? m.gallery : [] } })(), caseStudy: J(r.case_study, {}),
    status: r.status, updatedAt: r.updated_at
  } as ProjectRow
}
const catMap = (db: Db) => new Map((db.prepare('SELECT slug, label FROM categories').all() as any[]).map((c) => [c.slug, c.label]))

export function listCategories(db: Db): Category[] { return db.prepare('SELECT slug, label FROM categories ORDER BY sort, slug').all() as any }

export function listProjects(db: Db, opts: { drafts?: boolean } = {}): ProjectRow[] {
  const cats = catMap(db)
  const rows = db.prepare(`SELECT * FROM projects ${opts.drafts ? '' : "WHERE status = 'published'"} ORDER BY COALESCE(featured_order, 9999), id`).all()
  return rows.map((r) => toProject(r, cats))
}
export function publicCatalog(db: Db): Catalog {
  const projects = listProjects(db).map(({ dbId, status, updatedAt, ...p }) => p as Project)
  const used = new Set(projects.map((p) => p.industryCategory.slug))
  return { categories: listCategories(db).filter((c) => used.has(c.slug)), projects }
}
export function getProjectById(db: Db, id: number): ProjectRow | null {
  const r = db.prepare('SELECT * FROM projects WHERE id = ?').get(id)
  return r ? toProject(r, catMap(db)) : null
}

// ---------- validation ----------
const str = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max)
const num = (v: unknown, lo: number, hi: number, d = 0) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d }
const mediaUrl = (v: unknown) => { const s = str(v, 300); return /^\/(media|uploads)\/[\w.\-/]+$/.test(s) ? s : '' }

export interface ProjectInput {
  title: string; slug: string; clientName: string; releaseYear: number; featuredOrder: number | null; categorySlug: string
  services: string[]; accentColor: string; motif: string; status: 'published' | 'draft'
  spatialConfig: { posX: number; posY: number; posZ: number; cardAspectRatio: string; cardScale: number }
  canvasMedia: { thumbnailKtx2Url: string; thumbnailFallbackWebp: string; hoverPreviewVideoUrl: string | null; gallery?: string[] }
  caseStudy: { headline: string; executiveSummary: string; clientImpactMetric: string | null; liveProjectUrl: string | null; modularBlocks: any[] }
}

export function validateProject(db: Db, raw: any): { ok: true; value: ProjectInput } | { ok: false; errors: Record<string, string> } {
  const e: Record<string, string> = {}
  const title = str(raw?.title, 140), slug = str(raw?.slug, 80).toLowerCase()
  if (title.length < 2) e.title = 'Title is required (min. 2 characters).'
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < 2) e.slug = 'Slug: lowercase letters, numbers and dashes only.'
  const year = Math.round(num(raw?.releaseYear, 2000, 2100, 0)); if (!year) e.releaseYear = 'Enter a valid year.'
  const categorySlug = str(raw?.categorySlug, 40)
  if (!db.prepare('SELECT 1 FROM categories WHERE slug = ?').get(categorySlug)) e.categorySlug = 'Pick a category.'
  const thumb = mediaUrl(raw?.canvasMedia?.thumbnailFallbackWebp)
  if (!thumb) e.thumbnail = 'Upload or pick a thumbnail image.'
  // Up to 3 extra images; with the cover they form the 4-tile bento. De-duplicated, only /media|/uploads paths.
  const gallery = [...new Set((Array.isArray(raw?.canvasMedia?.gallery) ? raw.canvasMedia.gallery : []).map(mediaUrl).filter((u: string) => u && u !== thumb))].slice(0, 3) as string[]
  const headline = str(raw?.caseStudy?.headline, 200), summary = str(raw?.caseStudy?.executiveSummary, 2000)
  if (!headline) e.headline = 'Headline is required.'
  if (summary.length < 10) e.executiveSummary = 'Summary is required (min. 10 characters).'
  const live = str(raw?.caseStudy?.liveProjectUrl, 300)
  if (live && !/^https?:\/\/[^\s]+$/.test(live)) e.liveProjectUrl = 'Must start with http:// or https://'
  const color = str(raw?.accentColor, 9); const accent = /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#E10613'
  const aspect = (ASPECTS as readonly string[]).includes(raw?.spatialConfig?.cardAspectRatio) ? raw.spatialConfig.cardAspectRatio : '16:9'
  const motif = (MOTIFS as readonly string[]).includes(raw?.motif) ? raw.motif : 'grid'
  const services = (Array.isArray(raw?.services) ? raw.services : []).map((s: unknown) => str(s, 60)).filter(Boolean).slice(0, 12)
  const items = (Array.isArray(raw?.deliverables) ? raw.deliverables : []).map((s: unknown) => str(s, 120)).filter(Boolean).slice(0, 12)
  const quote = str(raw?.quote, 300)
  const blocks: any[] = []
  if (items.length) blocks.push({ type: 'DeliverablesList', items })
  if (quote) blocks.push({ type: 'Quote', text: quote })
  if (Object.keys(e).length) return { ok: false, errors: e }
  const fo = raw?.featuredOrder === null || raw?.featuredOrder === '' || raw?.featuredOrder === undefined ? null : Math.round(num(raw.featuredOrder, 1, 9999, 9999))
  return { ok: true, value: {
    title, slug, clientName: str(raw?.clientName, 120), releaseYear: year, featuredOrder: fo, categorySlug, services, accentColor: accent, motif,
    status: raw?.status === 'draft' ? 'draft' : 'published',
    spatialConfig: { posX: num(raw?.spatialConfig?.posX, -3000, 3000), posY: num(raw?.spatialConfig?.posY, -2300, 2300), posZ: num(raw?.spatialConfig?.posZ, -200, 200), cardAspectRatio: aspect, cardScale: num(raw?.spatialConfig?.cardScale, 0.5, 2.5, 1) },
    canvasMedia: { thumbnailKtx2Url: str(raw?.canvasMedia?.thumbnailKtx2Url, 300) || thumb.replace(/\.webp$/, '.ktx2'), thumbnailFallbackWebp: thumb, hoverPreviewVideoUrl: null, gallery },
    caseStudy: { headline, executiveSummary: summary, clientImpactMetric: str(raw?.caseStudy?.clientImpactMetric, 300) || null, liveProjectUrl: live || null, modularBlocks: blocks }
  } }
}

export class ConflictError extends Error {}

export function createProject(db: Db, v: ProjectInput): number {
  if (db.prepare('SELECT 1 FROM projects WHERE slug = ?').get(v.slug)) throw new ConflictError('Slug already in use.')
  const r = db.prepare(`INSERT INTO projects (slug, title, client_name, release_year, featured_order, category_slug, services, accent_color, motif, spatial, media, case_study, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(v.slug, v.title, v.clientName, v.releaseYear, v.featuredOrder, v.categorySlug, JSON.stringify(v.services), v.accentColor, v.motif,
    JSON.stringify(v.spatialConfig), JSON.stringify(v.canvasMedia), JSON.stringify(v.caseStudy), v.status)
  return Number(r.lastInsertRowid)
}
export function updateProject(db: Db, id: number, v: ProjectInput): boolean {
  if (db.prepare('SELECT 1 FROM projects WHERE slug = ? AND id != ?').get(v.slug, id)) throw new ConflictError('Slug already in use.')
  const r = db.prepare(`UPDATE projects SET slug=?, title=?, client_name=?, release_year=?, featured_order=?, category_slug=?, services=?, accent_color=?, motif=?, spatial=?, media=?, case_study=?, status=?,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`).run(v.slug, v.title, v.clientName, v.releaseYear, v.featuredOrder, v.categorySlug, JSON.stringify(v.services), v.accentColor, v.motif,
    JSON.stringify(v.spatialConfig), JSON.stringify(v.canvasMedia), JSON.stringify(v.caseStudy), v.status, id)
  return Number(r.changes) > 0
}
export function deleteProject(db: Db, id: number): boolean { return Number(db.prepare('DELETE FROM projects WHERE id = ?').run(id).changes) > 0 }

// ---------- leads (inquiries) ----------
export const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost', 'archived'] as const
export const LEAD_SOURCES = ['lets-connect', 'contact'] as const

export function saveInquiry(db: Db, v: { name: string; email: string; company: string; services: string[]; budget: string; message: string }, ipHash: string, meta: { source?: string; page?: string } = {}): number {
  const source = (LEAD_SOURCES as readonly string[]).includes(meta.source || '') ? meta.source! : 'contact'
  const page = /^\/[\w\-/.]*$/.test(meta.page || '') ? meta.page!.slice(0, 120) : ''
  return Number(db.prepare('INSERT INTO inquiries (name, email, company, services, budget, message, ip_hash, source, page) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(v.name, v.email, v.company, JSON.stringify(v.services), v.budget, v.message, ipHash, source, page).lastInsertRowid)
}
export function markInquiryDelivered(db: Db, id: number) { db.prepare('UPDATE inquiries SET delivered = 1 WHERE id = ?').run(id) }

export interface LeadFilter { status?: string; source?: string; q?: string; assignedTo?: number | 'none'; limit?: number }
const leadRow = (r: any) => ({ id: r.id, createdAt: r.created_at, updatedAt: r.updated_at, name: r.name, email: r.email, company: r.company, services: J(r.services, []), budget: r.budget, message: r.message,
  source: r.source, page: r.page, delivered: !!r.delivered, status: r.status, notes: r.notes, assignedTo: r.assigned_to ?? null, assigneeName: r.assignee_name || r.assignee_email || null, followUp: r.follow_up ?? null })
export function listLeads(db: Db, f: LeadFilter = {}) {
  const where: string[] = [], args: any[] = []
  if (f.status && (LEAD_STATUSES as readonly string[]).includes(f.status)) { where.push('i.status = ?'); args.push(f.status) }
  if (f.source && (LEAD_SOURCES as readonly string[]).includes(f.source)) { where.push('i.source = ?'); args.push(f.source) }
  if (f.assignedTo === 'none') where.push('i.assigned_to IS NULL'); else if (typeof f.assignedTo === 'number') { where.push('i.assigned_to = ?'); args.push(f.assignedTo) }
  if (f.q) { const q = '%' + f.q.replace(/[%_\\]/g, (c) => '\\' + c).slice(0, 80) + '%'; where.push("(i.name LIKE ? ESCAPE '\\' OR i.email LIKE ? ESCAPE '\\' OR i.company LIKE ? ESCAPE '\\' OR i.message LIKE ? ESCAPE '\\')"); args.push(q, q, q, q) }
  const rows = db.prepare(`SELECT i.*, a.name AS assignee_name, a.email AS assignee_email FROM inquiries i LEFT JOIN admins a ON a.id = i.assigned_to ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY i.id DESC LIMIT ?`).all(...args, Math.min(f.limit ?? 500, 2000))
  return rows.map(leadRow)
}
export const listInquiries = (db: Db, limit = 200) => listLeads(db, { limit })
export function leadCounts(db: Db) {
  const by: Record<string, number> = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0]))
  for (const r of db.prepare('SELECT status, COUNT(*) n FROM inquiries GROUP BY status').all() as any[]) by[r.status] = Number(r.n)
  const src: Record<string, number> = Object.fromEntries(LEAD_SOURCES.map((s) => [s, 0]))
  for (const r of db.prepare('SELECT source, COUNT(*) n FROM inquiries GROUP BY source').all() as any[]) src[r.source] = Number(r.n)
  return { total: Object.values(by).reduce((a, b) => a + b, 0), byStatus: by, bySource: src }
}
export function updateLead(db: Db, id: number, p: { status?: string; notes?: string; assignedTo?: number | null; followUp?: string | null }): boolean {
  const cur = db.prepare('SELECT status, notes, assigned_to, follow_up FROM inquiries WHERE id = ?').get(id) as any
  if (!cur) return false
  let status = cur.status, notes = cur.notes, assigned = cur.assigned_to, follow = cur.follow_up
  if (p.status !== undefined) { if (!(LEAD_STATUSES as readonly string[]).includes(p.status)) return false; status = p.status }
  if (p.notes !== undefined) notes = String(p.notes).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, 4000)
  if (p.assignedTo !== undefined) { if (p.assignedTo !== null && !db.prepare('SELECT 1 FROM admins WHERE id = ? AND active = 1').get(p.assignedTo)) return false; assigned = p.assignedTo }
  if (p.followUp !== undefined) { if (p.followUp !== null && !/^\d{4}-\d{2}-\d{2}$/.test(p.followUp)) return false; follow = p.followUp || null }
  db.prepare("UPDATE inquiries SET status = ?, notes = ?, assigned_to = ?, follow_up = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(status, notes, assigned, follow, id)
  return true
}
export const setInquiryStatus = (db: Db, id: number, status: string) => updateLead(db, id, { status })
export const deleteLead = (db: Db, id: number) => Number(db.prepare('DELETE FROM inquiries WHERE id = ?').run(id).changes) > 0
const csvCell = (v: unknown) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"' }
export function leadsCsv(rows: ReturnType<typeof listLeads>) {
  const head = ['id', 'created_at', 'status', 'source', 'name', 'email', 'company', 'services', 'budget', 'message', 'assigned_to', 'follow_up', 'notes']
  return [head.join(','), ...rows.map((r) => [r.id, r.createdAt, r.status, r.source, r.name, r.email, r.company, r.services.join('; '), r.budget, r.message, r.assigneeName ?? '', r.followUp ?? '', r.notes].map(csvCell).join(','))].join('\r\n')
}
