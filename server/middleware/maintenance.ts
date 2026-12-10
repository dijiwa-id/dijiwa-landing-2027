// Maintenance mode (Settings → Maintenance): visitors see a holding page; /admin, assets and APIs the admin needs stay reachable.
const PASS = ['/admin', '/api/', '/_nuxt', '/_ipx', '/uploads', '/media', '/basis', '/files', '/fonts', '/mascot-phoenix.svg', '/favicon', '/logo', '/robots.txt', '/__nuxt']
let cache = { at: 0, on: false, msg: '' }
export default defineEventHandler((event) => {
  const path = event.path.split('?')[0]
  if (event.method !== 'GET' || PASS.some((p) => path.startsWith(p))) return
  if (Date.now() - cache.at > 10_000) { try { const m = getSettings(useDb(), 'maintenance'); cache = { at: Date.now(), on: !!m.enabled, msg: String(m.message || '') } } catch { cache = { at: Date.now(), on: false, msg: '' } } }
  if (!cache.on) return
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
  setResponseStatus(event, 503); setHeader(event, 'retry-after', 600); setHeader(event, 'content-type', 'text/html; charset=utf-8'); setHeader(event, 'cache-control', 'no-store')
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dijiwa.id — back soon</title><body style="margin:0;display:grid;min-height:100vh;place-items:center;background:#181616;color:#fffddb;font:20px Georgia,serif;text-align:center;padding:2rem"><div><h1 style="font-weight:400;font-size:clamp(2.5rem,8vw,5rem);margin:0 0 1rem">Be right back.</h1><p style="opacity:.7;max-width:30rem;margin:auto">${esc(cache.msg || 'We are polishing a few things.')}</p></div></body>`
})
