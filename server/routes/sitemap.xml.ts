export default defineEventHandler(async (event) => {
  setHeader(event, 'content-type', 'application/xml; charset=utf-8'); setHeader(event, 'cache-control', 'public, max-age=900')
  const base = String(useRuntimeConfig().public.siteUrl || 'https://dijiwa.id').replace(/\/$/, '')
  const db = useDb(); const { content } = getContent(db); const cat = await getCatalog()
  const urls = ['/', '/services', '/labs', ...content.servicePages.map((s: any) => `/services/${s.slug}`), ...cat.projects.map((p) => `/projects/${p.slug}`)]
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n')}\n</urlset>`
})
