export default defineEventHandler((event) => { const q = getQuery(event); return { entries: listAudit(useDb(), 100, Math.max(0, Number(q.offset) || 0)) } })
