// Dijiwa's real brand graphics (from the 2026 company profile):
//  1) a perspective wireframe TERRAIN of low-poly waves/hills (thin lines, rolling swell)
//  2) a red wireframe low-poly SPHERE (irregular triangles, thin crimson lines, denser at the limb)
// Shared by the hero canvas, the SVG accents and the /labs WebGPU world.
import { mulberry32 } from './poisson.js'

/** Irregular triangulated sphere: jittered Fibonacci points joined to their nearest neighbours. */
export function makeSphere(seed = 5, n = 400, k = 5) {
  const rnd = mulberry32(seed)
  const ga = Math.PI * (3 - Math.sqrt(5))
  const pts = []
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), th = i * ga
    let p = [Math.cos(th) * r + (rnd() - 0.5) * 0.12, y + (rnd() - 0.5) * 0.12, Math.sin(th) * r + (rnd() - 0.5) * 0.12]
    const l = Math.hypot(p[0], p[1], p[2]); pts.push([p[0] / l, p[1] / l, p[2] / l])
  }
  const maxD = 2.7 * Math.sqrt((4 * Math.PI) / n)
  const seen = new Set(), edges = []
  for (let i = 0; i < n; i++) {
    const d = []
    for (let j = 0; j < n; j++) if (j !== i) { const dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1], dz = pts[i][2] - pts[j][2]; d.push([j, dx * dx + dy * dy + dz * dz]) }
    d.sort((a, b) => a[1] - b[1])
    for (const [j, dd] of d.slice(0, k)) {
      if (Math.sqrt(dd) > maxD) continue
      const key = i < j ? i * 10000 + j : j * 10000 + i
      if (!seen.has(key)) { seen.add(key); edges.push([i, j]) }
    }
  }
  return { points: pts, edges }
}

/**
 * Smooth "silk over water" surface: long domain-warped folds that roll like cloth, two broad soft swells that drift,
 * a gentle distance fade, plus optional expanding ripples [{x, z, t0}]. All terms are smooth (no sharp peaks).
 */
export function terrainHeight(wx, wz, t, amp = 1, ripples = null) {
  const fade = 1 / (1 + wz * 0.012)
  const warp = 0.9 * Math.sin(wz * 0.11 + t * 0.5) + 0.5 * Math.sin(wx * 0.07 - t * 0.3)
  let h = 1.5 * Math.sin(wx * 0.26 + wz * 0.34 + warp - t * 0.55)
  h += 0.85 * Math.sin(wx * 0.15 - wz * 0.5 + 1.3 * Math.sin(wx * 0.19 + t * 0.3) + t * 0.8)
  h += 0.5 * Math.sin(wx * 0.43 - wz * 0.71 + t * 0.9 + 2.1 * Math.sin(wz * 0.27 + t * 0.2))
  h += 0.3 * Math.sin(wx * 0.87 + wz * 0.39 - t * 0.7 + Math.sin(wx * 0.31))
  h *= fade * amp
  const hx = 7 * Math.sin(t * 0.17), hx2 = -22 + 9 * Math.sin(t * 0.11 + 1.7)
  h += 2.6 * amp * Math.exp(-(((wx - hx) ** 2) / (2 * 10 * 10) + ((wz - 20) ** 2) / (2 * 9 * 9)))
  h += 4.0 * amp * Math.exp(-(((wx - hx2) ** 2) / (2 * 14 * 14) + ((wz - 36) ** 2) / (2 * 12 * 12)))
  h += 3.2 * amp * Math.exp(-(((wx - 28 + 6 * Math.sin(t * 0.14)) ** 2) / (2 * 12 * 12) + ((wz - 42) ** 2) / (2 * 12 * 12)))
  if (ripples) for (const r of ripples) {
    const age = t - r.t0; if (age < 0 || age > 6) continue
    const d = Math.hypot(wx - r.x, wz - r.z)
    h += 0.9 * Math.sin(d * 1.4 - age * 6) * Math.exp(-d * 0.28) * Math.exp(-age * 0.75)
  }
  return h
}
