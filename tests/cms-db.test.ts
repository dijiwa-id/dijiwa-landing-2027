import { describe, it, expect, beforeEach } from 'vitest'
import { openDb, seedIfEmpty, type Db } from '../server/utils/db-core'
import { createAdmin, authenticate, startSession, sessionAdmin, endSession, hashPassword, verifyPassword } from '../server/utils/auth-core'
import { RuleError, createUser, updateUser, deleteUser, resetPassword, changeOwnPassword, listUsers } from '../server/utils/users-core'
import { getContent, saveContent, resetContent, getSettings, saveSettings, adminSettings, publicSettings } from '../server/utils/content-core'
import { rateBlocked, rateHit, rateReset, __resetRateLimit } from '../server/utils/inquiry'
import { logAudit, listAudit } from '../server/utils/audit-core'
import { can, requiredPermission, assignableRoles } from '../data/rbac'
import { CONTENT_SECTIONS } from '../data/content-schema'
import { CONTENT_DEFAULTS } from '../data/defaults'
import { sanitizeRoot } from '../data/schema'
import { listLeads, leadCounts, updateLead, deleteLead, leadsCsv, listProjects, publicCatalog, validateProject, createProject, updateProject, deleteProject, getProjectById, saveInquiry, listInquiries, setInquiryStatus, markInquiryDelivered, ConflictError } from '../server/utils/repo'

let db: Db
beforeEach(() => { db = openDb(':memory:'); seedIfEmpty(db) })

const input = (o: any = {}) => ({
  title: 'Test Project', slug: 'test-project', clientName: 'ACME', releaseYear: 2026, categorySlug: 'uiux', services: ['UI/UX'],
  canvasMedia: { thumbnailFallbackWebp: '/media/test.webp' }, caseStudy: { headline: 'Headline', executiveSummary: 'A long enough summary.' },
  deliverables: ['One', 'Two'], quote: 'Nice.', ...o
})

describe('seed + catalog', () => {
  it('imports the bundled catalogue once', () => {
    const n = listProjects(db).length
    expect(n).toBeGreaterThanOrEqual(15)
    expect(seedIfEmpty(db)).toBe(false)
    expect(listProjects(db).length).toBe(n)
  })
  it('orders by featured_order and hides drafts from the public catalogue', () => {
    const first = listProjects(db)[0]
    db.prepare("UPDATE projects SET status = 'draft' WHERE id = ?").run(first.dbId)
    expect(publicCatalog(db).projects.find((p) => p.slug === first.slug)).toBeUndefined()
    expect(listProjects(db, { drafts: true }).some((p) => p.slug === first.slug)).toBe(true)
    expect(publicCatalog(db).projects[0]).not.toHaveProperty('status')
  })
})

describe('project validation + CRUD', () => {
  it('rejects bad input with field errors', () => {
    const r = validateProject(db, { title: 'x', slug: 'Bad Slug', categorySlug: 'nope', releaseYear: 'abc', canvasMedia: { thumbnailFallbackWebp: 'http://evil/x.png' }, caseStudy: {} })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(r.errors)).toEqual(expect.arrayContaining(['title', 'slug', 'categorySlug', 'releaseYear', 'thumbnail', 'headline', 'executiveSummary']))
  })
  it('creates, reads, updates and deletes', () => {
    const v = validateProject(db, input()); expect(v.ok).toBe(true); if (!v.ok) return
    const id = createProject(db, v.value)
    const p = getProjectById(db, id)!
    expect(p.slug).toBe('test-project'); expect(p.caseStudy.modularBlocks).toHaveLength(2); expect(p.industryCategory.label).toBeTruthy()
    const v2 = validateProject(db, input({ title: 'Renamed', status: 'draft' })); if (!v2.ok) throw new Error('x')
    expect(updateProject(db, id, v2.value)).toBe(true)
    expect(getProjectById(db, id)!.title).toBe('Renamed'); expect(getProjectById(db, id)!.status).toBe('draft')
    expect(deleteProject(db, id)).toBe(true); expect(getProjectById(db, id)).toBeNull()
  })
  it('enforces unique slugs', () => {
    const v = validateProject(db, input()); if (!v.ok) throw new Error('x')
    createProject(db, v.value)
    expect(() => createProject(db, v.value)).toThrow(ConflictError)
  })
  it('clamps spatial values and falls back to safe defaults', () => {
    const v = validateProject(db, input({ accentColor: 'red', motif: 'x', spatialConfig: { posX: 99999, cardAspectRatio: '9:9', cardScale: 99 } })); if (!v.ok) throw new Error('x')
    expect(v.value.accentColor).toBe('#E10613'); expect(v.value.motif).toBe('grid')
    expect(v.value.spatialConfig).toMatchObject({ posX: 3000, cardAspectRatio: '16:9', cardScale: 2.5 })
  })
})

describe('auth', () => {
  it('hashes and verifies passwords', () => {
    const h = hashPassword('correct horse battery'); expect(h).not.toContain('correct')
    expect(verifyPassword('correct horse battery', h)).toBe(true); expect(verifyPassword('wrong', h)).toBe(false); expect(verifyPassword('x', 'garbage')).toBe(false)
  })
  it('logs in, resolves a session, expires and logs out', () => {
    createAdmin(db, 'Admin@Example.com', 'a-very-strong-pass')
    expect(authenticate(db, 'admin@example.com', 'nope')).toBeNull()
    expect(authenticate(db, 'ghost@example.com', 'a-very-strong-pass')).toBeNull()
    const a = authenticate(db, ' ADMIN@example.com ', 'a-very-strong-pass')!; expect(a.email).toBe('admin@example.com')
    const t = startSession(db, a.id, 1000)
    expect(sessionAdmin(db, t, 2000)?.email).toBe('admin@example.com')
    expect(sessionAdmin(db, t, 1000 + 8 * 24 * 3600_000)).toBeNull()
    expect(sessionAdmin(db, 'short')).toBeNull()
    endSession(db, t); expect(sessionAdmin(db, t, 2000)).toBeNull()
  })
})

describe('inquiries', () => {
  it('stores, lists, updates status', () => {
    const id = saveInquiry(db, { name: 'A', email: 'a@b.co', company: '', services: ['IT Development'], budget: '$2k – $5k', message: 'hello there world' }, 'hash')
    markInquiryDelivered(db, id)
    const l = listInquiries(db); expect(l[0]).toMatchObject({ id, delivered: true, status: 'new', services: ['IT Development'] })
    expect(setInquiryStatus(db, id, 'contacted')).toBe(true); expect(setInquiryStatus(db, id, 'bogus')).toBe(false)
    expect(listInquiries(db)[0].status).toBe('contacted')
  })
})

const ownerOf = (e = 'o@x.co') => { createAdmin(db, e, 'owner-password-1', 'Owner', 'owner'); return (db.prepare('SELECT id FROM admins WHERE email = ?').get(e) as any).id as number }

describe('RBAC', () => {
  it('maps roles to permissions', () => {
    expect(can('viewer', 'projects.write')).toBe(false); expect(can('editor', 'content.write')).toBe(true); expect(can('editor', 'users.manage')).toBe(false); expect(can('admin', 'settings.write')).toBe(true); expect(can('nobody', 'dashboard.read')).toBe(false)
    expect(can('editor', 'inquiries.delete')).toBe(false); expect(can('admin', 'inquiries.delete')).toBe(true)
  })
  it('requires a permission for every admin route and denies unknown ones', () => {
    expect(requiredPermission('PUT', '/api/admin/content/hero')).toBe('content.write'); expect(requiredPermission('GET', '/api/admin/settings')).toBe('settings.read')
    expect(requiredPermission('DELETE', '/api/admin/inquiries/3')).toBe('inquiries.delete'); expect(requiredPermission('GET', '/api/admin/users')).toBe('users.manage')
    expect(requiredPermission('GET', '/api/admin/me')).toBeNull(); expect(requiredPermission('GET', '/api/admin/whatever')).toBeUndefined()
  })
  it('only owners can assign owner', () => { expect(assignableRoles('owner')).toContain('owner'); expect(assignableRoles('admin')).not.toContain('owner'); expect(assignableRoles('editor')).toEqual([]) })
})

describe('user management', () => {
  it('creates users with role rules and unique email', () => {
    const o = ownerOf(); const owner = { id: o, role: 'owner' }
    const id = createUser(db, owner, { email: 'Ed@X.co', name: 'Ed', role: 'editor', password: 'long-enough-pw' })
    expect(listUsers(db).find((u) => u.id === id)).toMatchObject({ email: 'ed@x.co', role: 'editor', active: true })
    expect(() => createUser(db, owner, { email: 'ed@x.co', role: 'viewer', password: 'long-enough-pw' })).toThrow(/already/)
    expect(() => createUser(db, owner, { email: 'a@x.co', role: 'viewer', password: 'short' })).toThrow(RuleError)
    expect(() => createUser(db, { id, role: 'editor' }, { email: 'b@x.co', role: 'viewer', password: 'long-enough-pw' })).toThrow(/cannot assign/)
    expect(() => createUser(db, { id: 99, role: 'admin' }, { email: 'c@x.co', role: 'owner', password: 'long-enough-pw' })).toThrow(/cannot assign/)
  })
  it('protects owners, self and the last owner', () => {
    const o = ownerOf(); const owner = { id: o, role: 'owner' }
    const adm = createUser(db, owner, { email: 'adm@x.co', role: 'admin', password: 'long-enough-pw' })
    expect(() => updateUser(db, { id: adm, role: 'admin' }, o, { active: false })).toThrow(/owner/)
    expect(() => updateUser(db, owner, o, { role: 'viewer' })).toThrow(RuleError)
    expect(() => deleteUser(db, owner, o)).toThrow(/own account/)
    const o2 = createUser(db, owner, { email: 'o2@x.co', role: 'owner', password: 'long-enough-pw' })
    updateUser(db, owner, o2, { role: 'admin' }); expect(listUsers(db).find((u) => u.id === o2)!.role).toBe('admin')
    expect(() => deleteUser(db, { id: adm, role: 'admin' }, o)).toThrow(/owner/)
  })
  it('deactivating or resetting a password signs the user out and blocks login', () => {
    const o = ownerOf(); const owner = { id: o, role: 'owner' }
    const id = createUser(db, owner, { email: 'u@x.co', role: 'editor', password: 'first-password-1' })
    const t = startSession(db, id); expect(sessionAdmin(db, t)?.role).toBe('editor')
    resetPassword(db, owner, id, 'second-password-2'); expect(sessionAdmin(db, t)).toBeNull()
    expect(authenticate(db, 'u@x.co', 'first-password-1')).toBeNull(); expect(authenticate(db, 'u@x.co', 'second-password-2')).not.toBeNull()
    const t2 = startSession(db, id); updateUser(db, owner, id, { active: false })
    expect(sessionAdmin(db, t2)).toBeNull(); expect(authenticate(db, 'u@x.co', 'second-password-2')).toBeNull()
    expect(() => deleteUser(db, owner, 9999)).toThrow(/not found/)
  })
  it('changes own password only with the current one', () => {
    const o = ownerOf()
    expect(() => changeOwnPassword(db, o, 'wrong', 'brand-new-password')).toThrow(/Current password/)
    changeOwnPassword(db, o, 'owner-password-1', 'brand-new-password'); expect(authenticate(db, 'o@x.co', 'brand-new-password')).not.toBeNull()
  })
})

describe('page content', () => {
  it('defaults satisfy their own schema', () => {
    for (const s of CONTENT_SECTIONS) { const r = sanitizeRoot(s.field, CONTENT_DEFAULTS[s.key]); expect(r.errors, s.key).toEqual({}) }
  })
  it('falls back to defaults, saves, sanitises and resets', () => {
    expect(getContent(db).content.hero.lines.length).toBeGreaterThan(0)
    const r = saveContent(db, 'hero', { lines: ['  Hello <b>world  ', '', 'Second'] }, 'me'); expect(r.ok).toBe(true)
    expect(getContent(db).content.hero.lines).toEqual(['Hello <b>world', 'Second']); expect(getContent(db).meta.hero?.updatedBy).toBe('me')
    expect(resetContent(db, 'hero')).toBe(true); expect(getContent(db).meta.hero).toBeNull()
  })
  it('rejects invalid input', () => {
    const bad = saveContent(db, 'site', { ...CONTENT_DEFAULTS.site, email: 'nope', phoneHref: 'x', url: 'ftp://x' }, 'me')
    expect(bad.ok).toBe(false); if (!bad.ok) expect(Object.keys(bad.errors)).toEqual(expect.arrayContaining(['email', 'phoneHref', 'url']))
    expect(saveContent(db, 'metrics', [], 'me').ok).toBe(false)
    const dup = structuredClone(CONTENT_DEFAULTS.servicePages); dup[1].slug = dup[0].slug
    expect(saveContent(db, 'servicePages', dup, 'me').ok).toBe(false); expect(saveContent(db, 'nope', {}, 'me')).toMatchObject({ ok: false, status: 404 })
  })
})

describe('platform settings', () => {
  it('validates IDs, masks secrets and keeps them when unchanged', () => {
    expect(saveSettings(db, 'analytics', { ga4Id: 'bad' }, 'me').ok).toBe(false)
    expect(saveSettings(db, 'analytics', { ga4Id: 'G-ABCD1234', plausibleDomain: 'dijiwa.id' }, 'me').ok).toBe(true)
    expect(publicSettings(db).analytics.ga4Id).toBe('G-ABCD1234')
    saveSettings(db, 'notifications', { inquiryWebhookUrl: 'https://hooks.example.com/abcdef123456' }, 'me')
    const shown = adminSettings(db).find((g) => g.key === 'notifications')!.value.inquiryWebhookUrl; expect(shown).toMatch(/^•+3456$/)
    saveSettings(db, 'notifications', { inquiryWebhookUrl: shown }, 'me'); expect(getSettings(db, 'notifications').inquiryWebhookUrl).toBe('https://hooks.example.com/abcdef123456')
    expect(JSON.stringify(publicSettings(db))).not.toContain('hooks.example.com')
    expect(saveSettings(db, 'nope', {}, 'me')).toMatchObject({ ok: false, status: 404 })
  })
})

describe('leads', () => {
  const mk = (n: string, extra: any = {}) => saveInquiry(db, { name: n, email: n.toLowerCase() + '@x.co', company: 'Co', services: ['IT Development'], budget: '$2k – $5k', message: 'Hello there, a message' }, 'h', extra)
  it('records the source form and page, and sanitises them', () => {
    const a = mk('Ann', { source: 'lets-connect', page: '/services/it-development' }), b = mk('Bob', { source: 'evil', page: 'javascript:x' })
    const l = listLeads(db); expect(l.find((x) => x.id === a)).toMatchObject({ source: 'lets-connect', page: '/services/it-development' }); expect(l.find((x) => x.id === b)).toMatchObject({ source: 'contact', page: '' })
    expect(leadCounts(db).bySource).toMatchObject({ 'lets-connect': 1, contact: 1 })
  })
  it('filters, searches (safely) and updates the pipeline', () => {
    const a = mk('Ann', { source: 'lets-connect' }); mk('Bob')
    expect(listLeads(db, { source: 'lets-connect' }).map((x) => x.name)).toEqual(['Ann']); expect(listLeads(db, { q: 'bob' })).toHaveLength(1); expect(listLeads(db, { q: "%' OR 1=1 --" })).toHaveLength(0)
    const adm = ownerOf()
    expect(updateLead(db, a, { status: 'qualified', notes: 'Call Monday', assignedTo: adm, followUp: '2026-12-20' })).toBe(true)
    expect(listLeads(db, { status: 'qualified' })[0]).toMatchObject({ notes: 'Call Monday', assignedTo: adm, followUp: '2026-12-20' })
    expect(updateLead(db, a, { followUp: 'tomorrow' })).toBe(false); expect(updateLead(db, a, { assignedTo: 999 })).toBe(false); expect(updateLead(db, 9999, { status: 'won' })).toBe(false)
    expect(listLeads(db, { assignedTo: 'none' }).map((x) => x.name)).toEqual(['Bob'])
    expect(deleteLead(db, a)).toBe(true); expect(deleteLead(db, a)).toBe(false)
  })
  it('exports CSV with formula-injection protection', () => {
    mk('=cmd()'); const csv = leadsCsv(listLeads(db)); expect(csv.split('\r\n')[0]).toContain('email'); expect(csv).toContain('"\'=cmd()"')
  })
  it('migrates old statuses', () => { expect(db.prepare('PRAGMA user_version').get()).toMatchObject({ user_version: 2 }) })
})

describe('audit log', () => {
  it('records and lists newest first', () => { logAudit(db, { id: 1, email: 'a@x.co' }, 'one'); logAudit(db, null, 'two', 'target'); expect(listAudit(db, 5).map((e) => e.action)).toEqual(['two', 'one']) })
})

describe('content cross-validation', () => {
  it('services must point at existing service pages and vice versa', () => {
    const sv = structuredClone(CONTENT_DEFAULTS.services); sv[0].slug = 'does-not-exist'
    expect(saveContent(db, 'services', sv, 'me').ok).toBe(false)
    const pages = CONTENT_DEFAULTS.servicePages.slice(1)
    const r = saveContent(db, 'servicePages', pages, 'me'); expect(r.ok).toBe(false); if (!r.ok) expect(r.errors._).toMatch(/still links/)
    expect(saveContent(db, 'servicePages', CONTENT_DEFAULTS.servicePages, 'me').ok).toBe(true)
  })
  it('news must reference published projects', () => {
    const n = structuredClone(CONTENT_DEFAULTS.news); n[0].slug = 'ghost'
    expect(saveContent(db, 'news', n, 'me').ok).toBe(false)
    const real = listProjects(db)[0].slug; n[0].slug = real; n.length = 1
    expect(saveContent(db, 'news', n, 'me').ok).toBe(true)
  })
  it('the seed catalogue is not re-imported after everything is deleted', () => {
    for (const p of listProjects(db, { drafts: true })) deleteProject(db, p.dbId)
    expect(seedIfEmpty(db)).toBe(false); expect(listProjects(db, { drafts: true })).toHaveLength(0)
  })
})

describe('login throttling helpers', () => {
  it('blocks only after failures and resets on success', () => {
    __resetRateLimit()
    for (let i = 0; i < 7; i++) rateHit('k', 60_000); expect(rateBlocked('k', 8, 60_000)).toBe(false)
    rateHit('k', 60_000); expect(rateBlocked('k', 8, 60_000)).toBe(true)
    expect(rateBlocked('k', 8, 60_000, Date.now() + 61_000)).toBe(false)
    rateReset('k'); expect(rateBlocked('k', 8, 60_000)).toBe(false)
  })
})

describe('project gallery', () => {
  it('keeps at most 3 valid, unique gallery images and drops the cover / foreign URLs', () => {
    const r = validateProject(db, input({ canvasMedia: { thumbnailFallbackWebp: '/media/test.webp', gallery: ['/media/test.webp', '/media/gallery/a.webp', '/media/gallery/a.webp', 'http://evil/x.png', '/uploads/b.webp', '/media/gallery/c.mp4', '/media/gallery/d.webp'] } }))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value.canvasMedia.gallery).toEqual(['/media/gallery/a.webp', '/uploads/b.webp', '/media/gallery/c.mp4'])
  })
  it('seeds galleries and always exposes a gallery array', () => {
    const p = publicCatalog(db).projects
    expect(p.find((x: any) => x.slug === 'panon-ai')!.canvasMedia.gallery!.length).toBeGreaterThan(0)
    expect(p.every((x: any) => Array.isArray(x.canvasMedia.gallery))).toBe(true)
  })
})
