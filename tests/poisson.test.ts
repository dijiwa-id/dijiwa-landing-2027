import { describe, it, expect } from 'vitest'
import { poissonDisc } from '../webgl/poisson.js'
describe('poissonDisc', () => {
  it('keeps every pair at least minDist apart and is deterministic', () => {
    const a = poissonDisc({ width: 4000, height: 3000, minDist: 500, count: 12, seed: 3 })
    const b = poissonDisc({ width: 4000, height: 3000, minDist: 500, count: 12, seed: 3 })
    expect(a).toEqual(b)
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) expect(Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y)).toBeGreaterThanOrEqual(499.9)
  })
  it('keeps z jitter small', () => {
    for (const p of poissonDisc({ width: 4000, height: 3000, minDist: 500, count: 10 })) expect(Math.abs(p.z)).toBeLessThanOrEqual(50)
  })
})
