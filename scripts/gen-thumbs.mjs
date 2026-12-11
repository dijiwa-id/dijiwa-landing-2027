// Generates placeholder project thumbnails (WebP) from the CMS data → public/media/<slug>.webp
// Replace with real artwork by dropping a same-named file in public/media (or via the CMS CDN URLs).
// Existing files are kept unless --force is passed.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/%20/g, ' ')), '..')
const data = JSON.parse(fs.readFileSync(path.join(root, 'server/data/projects.json'), 'utf8'))
const out = path.join(root, 'public/media')
fs.mkdirSync(out, { recursive: true })
const force = process.argv.includes('--force')
const SIZE = { '16:9': [1280, 720], '4:5': [960, 1200], '1:1': [1080, 1080] }
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

function motifSvg(m, w, h, c) {
  const cx = w / 2, cy = h / 2, r = Math.min(w, h)
  const L = (a) => `stroke="${c}" stroke-opacity="${a}" fill="none"`
  switch (m) {
    case 'vision': return [0.12, 0.2, 0.3, 0.42].map((k, i) => `<circle cx="${cx}" cy="${cy}" r="${r * k}" ${L(0.25 + i * 0.12)} stroke-width="2"/>`).join('') +
      `<circle cx="${cx}" cy="${cy}" r="${r * 0.06}" fill="${c}"/><path d="M0 ${cy}H${w}M${cx} 0V${h}" ${L(0.35)} stroke-dasharray="6 10"/>` +
      Array.from({ length: 14 }, (_, i) => `<path d="M0 ${(i * h) / 14}H${w}" ${L(0.06)}/>`).join('')
    case 'luxury': return `<circle cx="${cx}" cy="${cy}" r="${r * 0.34}" fill="url(#glow)"/><circle cx="${cx}" cy="${cy}" r="${r * 0.3}" ${L(0.6)} stroke-width="1.5"/><circle cx="${cx}" cy="${cy}" r="${r * 0.22}" ${L(0.35)}/>` +
      `<text x="${cx}" y="${cy + r * 0.08}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="${r * 0.26}" fill="${c}" fill-opacity="0.9">A</text>`
    case 'geometry': { const d = r * 0.3; return `<path d="M${cx} ${cy - d}L${cx + d} ${cy}L${cx} ${cy + d}L${cx - d} ${cy}Z" ${L(0.85)} stroke-width="2"/><path d="M${cx} ${cy - d}L${cx} ${cy + d}M${cx - d} ${cy}H${cx + d}" ${L(0.4)}/><path d="M${cx - d} ${cy}L${cx} ${cy - d * 0.45}L${cx + d} ${cy}L${cx} ${cy + d * 0.45}Z" ${L(0.55)}/><path d="M${cx - d * 1.5} ${cy}L${cx} ${cy - d * 1.5}L${cx + d * 1.5} ${cy}L${cx} ${cy + d * 1.5}Z" ${L(0.2)}/>` }
    case 'editorial': return `<text x="${w * 0.08}" y="${h * 0.62}" font-family="Georgia,serif" font-style="italic" font-size="${r * 0.5}" fill="${c}" fill-opacity="0.9">Aa</text>` +
      Array.from({ length: 6 }, (_, i) => `<rect x="${w * 0.08}" y="${h * 0.72 + i * 14}" width="${w * (0.5 - (i % 3) * 0.08)}" height="3" fill="#F4F4F5" fill-opacity="0.18"/>`).join('')
    case 'pulse': { const y = cy, s = w / 12; let d = `M0 ${y}`; for (let i = 0; i < 12; i++) d += i === 5 ? ` L${i * s} ${y} L${i * s + s * 0.3} ${y - h * 0.28} L${i * s + s * 0.6} ${y + h * 0.22} L${i * s + s} ${y}` : ` L${(i + 1) * s} ${y}`; return `<path d="${d}" ${L(0.95)} stroke-width="3"/><circle cx="${w * 0.46}" cy="${cy - h * 0.28}" r="7" fill="${c}"/>` }
    default: { // grid
      let g = ''; for (let i = 1; i < 12; i++) g += `<path d="M${(w * i) / 12} 0V${h}M0 ${(h * i) / 12}H${w}" ${L(0.1)}/>`
      const bars = [0.3, 0.55, 0.4, 0.75, 0.5, 0.9, 0.65].map((k, i) => `<rect x="${w * 0.12 + i * w * 0.108}" y="${h * 0.8 - h * 0.5 * k}" width="${w * 0.07}" height="${h * 0.5 * k}" fill="${c}" fill-opacity="${0.25 + k * 0.5}"/>`).join('')
      return g + bars
    }
  }
}

let made = 0
for (const p of data.projects) {
  if (p.canvasMedia?.thumbnailFallbackWebp && p.canvasMedia.thumbnailFallbackWebp !== `/media/${p.slug}.webp`) continue // real artwork lives elsewhere (e.g. /media/gallery/…): no placeholder needed
  const file = path.join(out, `${p.slug}.webp`)
  if (!force && fs.existsSync(file)) continue
  const [w, h] = SIZE[p.spatialConfig.cardAspectRatio]
  const c = p.accentColor || '#E10613'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><radialGradient id="glow"><stop offset="0" stop-color="${c}" stop-opacity="0.55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#202023"/><stop offset="1" stop-color="#121214"/></linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <rect width="${w}" height="${h}" fill="url(#glow)" opacity="0.35"/>
  ${motifSvg(p.motif, w, h, c)}
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" fill="none" stroke="#3F3F46" stroke-width="2"/>
  <text x="${w * 0.05}" y="${h * 0.09}" font-family="monospace" font-size="${Math.min(w, h) * 0.032}" fill="#9A9AA2" letter-spacing="3">${esc(p.industryCategory.label.toUpperCase())} // ${p.releaseYear}</text>
  <text x="${w * 0.05}" y="${h * 0.94}" font-family="sans-serif" font-weight="700" font-size="${Math.min(w, h) * 0.055}" fill="#F4F4F5">${esc(p.title.split(' — ')[0])}</text>
  <text x="${w * 0.95}" y="${h * 0.94}" text-anchor="end" font-family="monospace" font-size="${Math.min(w, h) * 0.04}" fill="${c}">${p.id}</text>
</svg>`
  await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(file)
  made++
}
console.log(`[thumbs] generated ${made} / ${data.projects.length} (existing kept; use --force to overwrite)`)
