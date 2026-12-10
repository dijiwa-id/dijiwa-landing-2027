import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
export default defineEventHandler(async (event) => {
  const name = getRouterParam(event, 'file') || ''
  if (!/^[a-f0-9]{8,64}\.webp$/.test(name)) throw createError({ statusCode: 404 })
  try {
    const buf = await readFile(resolve(String(useRuntimeConfig().uploadDir || '.data/uploads'), name))
    setHeader(event, 'content-type', 'image/webp'); setHeader(event, 'cache-control', 'public, max-age=31536000, immutable'); setHeader(event, 'x-content-type-options', 'nosniff')
    return buf
  } catch { throw createError({ statusCode: 404 }) }
})
