export default defineEventHandler((event) => {
  setHeader(event, 'content-type', 'text/plain; charset=utf-8'); setHeader(event, 'cache-control', 'public, max-age=300')
  const base = String(useRuntimeConfig().public.siteUrl || 'https://dijiwa.id').replace(/\/$/, '')
  let indexing = true; try { indexing = !!getSettings(useDb(), 'seo').indexing } catch { /* default allow */ }
  return indexing ? `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\nSitemap: ${base}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n'
})
