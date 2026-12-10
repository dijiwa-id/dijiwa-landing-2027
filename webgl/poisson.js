// Poisson-disc sampling (Bridson) for procedural card placement when a CMS entry has no manual coords (TDD §4.2).
// Deterministic via seeded PRNG so layouts are stable between sessions.
export function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function poissonDisc({ width, height, minDist, count, seed = 7, k = 30 }) {
  const rand = mulberry32(seed)
  const cell = minDist / Math.SQRT2
  const gw = Math.ceil(width / cell), gh = Math.ceil(height / cell)
  const grid = new Int32Array(gw * gh).fill(-1)
  const pts = [], active = []
  const fits = (x, y) => {
    const gx = (x / cell) | 0, gy = (y / cell) | 0
    for (let j = Math.max(0, gy - 2); j <= Math.min(gh - 1, gy + 2); j++)
      for (let i = Math.max(0, gx - 2); i <= Math.min(gw - 1, gx + 2); i++) {
        const id = grid[j * gw + i]
        if (id >= 0) { const dx = pts[id][0] - x, dy = pts[id][1] - y; if (dx * dx + dy * dy < minDist * minDist) return false }
      }
    return true
  }
  const add = (x, y) => { pts.push([x, y]); active.push(pts.length - 1); grid[((y / cell) | 0) * gw + ((x / cell) | 0)] = pts.length - 1 }
  add(rand() * width, rand() * height)
  while (active.length && pts.length < count) {
    const ai = (rand() * active.length) | 0, [px, py] = pts[active[ai]]
    let found = false
    for (let n = 0; n < k; n++) {
      const a = rand() * Math.PI * 2, r = minDist * (1 + rand())
      const x = px + Math.cos(a) * r, y = py + Math.sin(a) * r
      if (x >= 0 && x < width && y >= 0 && y < height && fits(x, y)) { add(x, y); found = true; break }
    }
    if (!found) active.splice(ai, 1)
  }
  // centre on origin; small z jitter for parallax (TDD: "variasi sumbu-z kecil")
  return pts.slice(0, count).map(([x, y]) => ({ x: x - width / 2, y: y - height / 2, z: Math.round((rand() - 0.5) * 100) }))
}
