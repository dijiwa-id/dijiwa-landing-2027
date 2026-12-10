export default defineEventHandler((event) => {
  const q = getQuery(event)
  setHeader(event, 'content-type', 'text/csv; charset=utf-8'); setHeader(event, 'content-disposition', `attachment; filename="dijiwa-leads-${new Date().toISOString().slice(0, 10)}.csv"`)
  audit(event, 'lead.export')
  return '﻿' + leadsCsv(listLeads(useDb(), { status: String(q.status || ''), source: String(q.source || ''), q: String(q.q || ''), limit: 2000 }))
})
