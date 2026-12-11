// Cached SSR pages (routeRules swr/cache) are sent with `Last-Modified` but no `max-age`, so browsers apply *heuristic* freshness and can
// keep serving an old HTML document after a deploy. Paired with the new JS bundle that causes hydration mismatches.
// `max-age=0` makes browsers revalidate; the CDN/shared cache keeps the 30 s window.
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('beforeResponse', (event, response) => {
    const type = String(getResponseHeader(event, 'content-type') || '')
    if (!type.startsWith('text/html')) return
    const cc = String(getResponseHeader(event, 'cache-control') || '')
    if (/no-store|private/.test(cc) || !/s-maxage|max-age/.test(cc)) { if (!cc) setResponseHeader(event, 'cache-control', 'no-cache'); return }
    setResponseHeader(event, 'cache-control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=120')
  })
})
