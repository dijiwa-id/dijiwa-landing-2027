export default defineEventHandler((event) => {
  const q = getQuery(event), db = useDb()
  const as = String(q.assignedTo ?? '')
  return {
    leads: listLeads(db, { status: String(q.status || ''), source: String(q.source || ''), q: String(q.q || ''), assignedTo: as === 'none' ? 'none' : as ? Number(as) : undefined, limit: q.limit ? Math.max(1, Math.min(2000, Number(q.limit) || 500)) : undefined }),
    counts: leadCounts(db), assignees: listUsers(db).filter((u) => u.active).map((u) => ({ id: u.id, name: u.name || u.email, email: u.email })), statuses: LEAD_STATUSES
  }
})
