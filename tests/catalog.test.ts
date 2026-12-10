import { describe, it, expect } from 'vitest'
import data from '../server/data/projects.json'
describe('CMS seed data (TDD §08 phase 1: 15 dummy projects)', () => {
  const ps = (data as any).projects
  it('has at least 15 projects with unique slugs', () => { expect(ps.length).toBeGreaterThanOrEqual(15); expect(new Set(ps.map((p: any) => p.slug)).size).toBe(ps.length) })
  it('respects spatial bounds & aspect ratios', () => {
    for (const p of ps) { const s = p.spatialConfig
      expect(Math.abs(s.posX)).toBeLessThanOrEqual(5000); expect(Math.abs(s.posY)).toBeLessThanOrEqual(5000); expect(Math.abs(s.posZ)).toBeLessThanOrEqual(200)
      expect(['16:9', '4:5', '1:1']).toContain(s.cardAspectRatio) }
  })
  it('keeps cards from overlapping in world space', () => {
    const W: any = { '16:9': [480, 270], '4:5': [300, 375], '1:1': [360, 360] }
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i].spatialConfig, b = ps[j].spatialConfig, [aw, ah] = W[a.cardAspectRatio], [bw, bh] = W[b.cardAspectRatio]
      const ox = Math.abs(a.posX - b.posX) < (aw * a.cardScale + bw * b.cardScale) / 2, oy = Math.abs(a.posY - b.posY) < (ah * a.cardScale + bh * b.cardScale) / 2
      expect(ox && oy, `${ps[i].slug} overlaps ${ps[j].slug}`).toBe(false)
    }
  })
  it('every category referenced exists', () => { const c = new Set((data as any).categories.map((x: any) => x.slug)); for (const p of ps) expect(c.has(p.industryCategory.slug)).toBe(true) })
})
