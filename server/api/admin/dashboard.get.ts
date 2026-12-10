import { can } from '../../../data/rbac'
import { CONTENT_SECTIONS } from '../../../data/content-schema'
export default defineEventHandler((event) => {
  const db = useDb(), a = (event.context as any).admin
  const one = (sql: string, ...args: any[]) => Number((db.prepare(sql).get(...args) as any).n)
  const days = db.prepare("SELECT substr(created_at,1,10) d, COUNT(*) n FROM inquiries WHERE created_at >= date('now','-13 days') GROUP BY d").all() as any[]
  const series = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10); return { d, n: Number(days.find((x) => x.d === d)?.n ?? 0) } })
  const leads = can(a.role, 'inquiries.read')
  return {
    projects: { published: one("SELECT COUNT(*) n FROM projects WHERE status='published'"), drafts: one("SELECT COUNT(*) n FROM projects WHERE status='draft'") },
    content: { customized: one('SELECT COUNT(*) n FROM content'), total: CONTENT_SECTIONS.length },
    users: can(a.role, 'users.manage') ? { active: one('SELECT COUNT(*) n FROM admins WHERE active = 1'), total: one('SELECT COUNT(*) n FROM admins') } : null,
    leads: leads ? { ...leadCounts(db), series, last30: one("SELECT COUNT(*) n FROM inquiries WHERE created_at >= date('now','-30 days')"), followUps: one("SELECT COUNT(*) n FROM inquiries WHERE follow_up IS NOT NULL AND follow_up <= date('now') AND status NOT IN ('won','lost','archived')"), recent: listLeads(db, { limit: 5 }) } : null,
    activity: can(a.role, 'audit.read') ? listAudit(db, 8) : null,
    maintenance: !!getSettings(db, 'maintenance').enabled, indexing: !!getSettings(db, 'seo').indexing,
    provider: String(useRuntimeConfig().cmsProvider)
  }
})
