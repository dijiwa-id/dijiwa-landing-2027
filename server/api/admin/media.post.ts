// Image upload: validated by actually decoding it with sharp, then re-encoded to WebP (max 2000 px) — strips metadata
// and anything that is not a real image. Stored outside the app bundle (NUXT_UPLOAD_DIR) and served from /uploads/*.
import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
export default defineEventHandler(async (event) => {
  if (Number(getRequestHeader(event, 'content-length') || 0) > 12_000_000) throw createError({ statusCode: 413, statusMessage: 'Image too large (max. 10 MB).' })
  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file')
  if (!file?.data?.length) throw createError({ statusCode: 400, statusMessage: 'No file uploaded.' })
  if (file.data.length > 10_000_000) throw createError({ statusCode: 413, statusMessage: 'Image too large (max. 10 MB).' })
  let out: Buffer
  try { out = await sharp(file.data, { limitInputPixels: 80_000_000 }).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer() }
  catch { throw createError({ statusCode: 415, statusMessage: 'That file is not a valid image (use JPG, PNG or WebP).' }) }
  const dir = resolve(String(useRuntimeConfig().uploadDir || '.data/uploads'))
  await mkdir(dir, { recursive: true })
  const name = randomBytes(12).toString('hex') + '.webp'
  await writeFile(resolve(dir, name), out)
  audit(event, 'media.upload', name); return { ok: true, url: '/uploads/' + name }
})
