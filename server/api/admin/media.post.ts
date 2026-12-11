// Media upload. Images are validated by actually decoding them with sharp, then re-encoded to WebP (max 2000 px) — strips metadata
// and anything that is not a real image. Animated GIF/WebP keep their animation (re-encoded as animated WebP). MP4 (H.264/AAC) is accepted
// after an ISO-BMFF signature check and stored as-is. Files live outside the app bundle (NUXT_UPLOAD_DIR) and are served from /uploads/*.
import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'

const MP4_BRANDS = ['isom', 'iso2', 'mp41', 'mp42', 'avc1', 'M4V ', 'dash']
const MAX_FRAMES = 300

export default defineEventHandler(async (event) => {
  if (Number(getRequestHeader(event, 'content-length') || 0) > 12_000_000) throw createError({ statusCode: 413, statusMessage: 'File too large (max. 10 MB).' })
  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file')
  if (!file?.data?.length) throw createError({ statusCode: 400, statusMessage: 'No file uploaded.' })
  if (file.data.length > 10_000_000) throw createError({ statusCode: 413, statusMessage: 'File too large (max. 10 MB).' })

  const dir = resolve(String(useRuntimeConfig().uploadDir || '.data/uploads'))
  await mkdir(dir, { recursive: true })
  const id = randomBytes(12).toString('hex')

  // Video: bytes 4..8 must be "ftyp" followed by a known MP4 brand.
  if (file.data.length > 12 && file.data.subarray(4, 8).toString('latin1') === 'ftyp') {
    if (!MP4_BRANDS.includes(file.data.subarray(8, 12).toString('latin1'))) throw createError({ statusCode: 415, statusMessage: 'Unsupported video. Use an H.264 MP4.' })
    await writeFile(resolve(dir, id + '.mp4'), file.data)
    audit(event, 'media.upload', id + '.mp4'); return { ok: true, url: `/uploads/${id}.mp4`, kind: 'video' }
  }

  let out: Buffer, animated = false
  try {
    const meta = await sharp(file.data, { animated: true, limitInputPixels: 80_000_000 }).metadata()
    animated = (meta.pages || 1) > 1
    if (animated && (meta.pages || 1) > MAX_FRAMES) throw new Error('too many frames')
    const img = sharp(file.data, { animated, limitInputPixels: 80_000_000 })
    out = await (animated ? img.resize({ width: 1280, withoutEnlargement: true }) : img.rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })).webp({ quality: animated ? 55 : 82, ...(animated ? { effort: 5, smartSubsample: true } : {}) }).toBuffer()
  } catch { throw createError({ statusCode: 415, statusMessage: 'That file is not a valid image or MP4 (use JPG, PNG, WebP, GIF or MP4).' }) }
  await writeFile(resolve(dir, id + '.webp'), out)
  audit(event, 'media.upload', id + '.webp'); return { ok: true, url: `/uploads/${id}.webp`, kind: animated ? 'animation' : 'image' }
})
