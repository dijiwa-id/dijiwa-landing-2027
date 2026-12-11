import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { resolve } from 'node:path'
// Serves /uploads/*. WebP is read whole; MP4 is streamed with HTTP Range support (Safari/iOS refuse to play video without it).
export default defineEventHandler(async (event) => {
  const name = getRouterParam(event, 'file') || ''
  const m = /^[a-f0-9]{8,64}\.(webp|mp4)$/.exec(name)
  if (!m) throw createError({ statusCode: 404 })
  const path = resolve(String(useRuntimeConfig().uploadDir || '.data/uploads'), name)
  let size: number
  try { size = (await stat(path)).size } catch { throw createError({ statusCode: 404 }) }
  setHeader(event, 'content-type', m[1] === 'mp4' ? 'video/mp4' : 'image/webp')
  setHeader(event, 'cache-control', 'public, max-age=31536000, immutable'); setHeader(event, 'x-content-type-options', 'nosniff'); setHeader(event, 'accept-ranges', 'bytes')
  const range = /^bytes=(\d*)-(\d*)$/.exec(String(getRequestHeader(event, 'range') || ''))
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : size - Number(range[2]), end = range[1] && range[2] ? Number(range[2]) : size - 1
    start = Math.max(0, start); end = Math.min(size - 1, end)
    if (start > end || start >= size) { setResponseStatus(event, 416); setHeader(event, 'content-range', `bytes */${size}`); return '' }
    setResponseStatus(event, 206); setHeader(event, 'content-range', `bytes ${start}-${end}/${size}`); setHeader(event, 'content-length', end - start + 1)
    return sendStream(event, createReadStream(path, { start, end }))
  }
  setHeader(event, 'content-length', size)
  return sendStream(event, createReadStream(path))
})
