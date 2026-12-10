// Brotli/gzip for dynamic text responses (SSR HTML, JSON, sitemap). Static build assets are already pre-compressed and skipped.
// A reverse proxy that compresses (Caddy `encode`, nginx, Cloudflare) is fine too: responses that already carry Content-Encoding are left alone.
import { brotliCompress, gzip, constants } from 'node:zlib'
import { ServerResponse } from 'node:http'

export default defineEventHandler((event) => {
  if (import.meta.dev) return
  const req = event.node.req, res = event.node.res
  if (!(res instanceof ServerResponse)) return   // internal sub-requests (e.g. the Nuxt error page) use a mock response: never touch those
  if (req.method === 'HEAD' || req.headers.range) return
  const ae = String(req.headers['accept-encoding'] || '')
  const enc = /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : ''
  if (!enc) return
  const chunks: Buffer[] = [], write = res.write.bind(res), end = res.end.bind(res)
  let ended = false
  res.write = ((chunk: any, e?: any, cb?: any) => { if (ended) return true; chunks.push(Buffer.from(chunk, typeof e === 'string' ? (e as BufferEncoding) : undefined)); const f = typeof e === 'function' ? e : cb; if (f) f(); return true }) as any
  // Idempotent: some code paths (error handling) call res.end() twice. Only the first call carries the body; later calls must not close the response early.
  res.end = ((chunk?: any, e?: any, cb?: any) => {
    if (typeof chunk === 'function') { cb = chunk; chunk = undefined } else if (typeof e === 'function') { cb = e; e = undefined }
    if (ended) { if (cb) cb(); return res }
    ended = true
    if (chunk) chunks.push(Buffer.from(chunk, typeof e === 'string' ? (e as BufferEncoding) : undefined))
    const body = Buffer.concat(chunks), type = String(res.getHeader('content-type') || '')
    // headers already flushed (explicit writeHead) → too late to add Content-Encoding: pass through untouched
    if (res.headersSent || res.getHeader('content-encoding') || body.length < 1024 || res.statusCode === 204 || res.statusCode === 304 || !/text\/|json|xml|javascript|svg/.test(type)) { write(body); return end(cb) }
    const done = (err: Error | null, out: Buffer) => {
      if (err || res.headersSent) { write(body); return end(cb) }
      res.setHeader('content-encoding', enc); res.setHeader('vary', [res.getHeader('vary'), 'Accept-Encoding'].filter(Boolean).join(', ')); res.removeHeader('content-length')
      write(out); end(cb)
    }
    if (enc === 'br') brotliCompress(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }, done as any); else gzip(body, { level: 6 }, done as any)
    return res
  }) as any
})
