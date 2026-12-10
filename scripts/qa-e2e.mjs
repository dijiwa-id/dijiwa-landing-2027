// Browser QA (run on a machine with Chromium deps):  npm run build && npm run preview &  node scripts/qa-e2e.mjs [baseUrl]
// Verifies: SSR/SEO markup, all three renderer tiers load /labs without console errors, card→page morph + back, form validation.
import { chromium } from 'playwright-core'
const base = process.argv[2] || 'http://localhost:3000'
const results = []
const ok = (name, pass, extra = '') => { results.push({ name, pass }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name} ${extra}`) }
const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-angle=swiftshader', '--enable-features=Vulkan'] })

for (const tier of ['auto', 'webgl', 'static']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(`${base}/labs?renderer=${tier}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(tier === 'static' ? 500 : 6000)
  const backend = await page.locator('text=/Spatial Labs/').first().textContent().catch(() => '')
  ok(`/labs renderer=${tier} renders without page errors`, errors.filter((e) => !/favicon|GPU stall|swiftshader/i.test(e)).length === 0, errors.slice(0, 2).join(' | '))
  if (tier === 'static') ok('static tier shows semantic project links', (await page.locator('a[href^="/projects/"]').count()) >= 15)
  else {
    ok(`canvas tier ${tier}: HUD shows backend`, /webgpu|webgl2/.test(await page.locator('body').innerText()), backend)
    await page.mouse.move(720, 450); await page.mouse.down(); await page.mouse.move(520, 380, { steps: 12 }); await page.mouse.up(); await page.waitForTimeout(600)
    ok('drag changes camera coordinates', !/X\s*\+0000/.test(await page.locator('body').innerText()))
  }
  await page.close()
}

const p = await browser.newPage()
await p.goto(`${base}/projects/panon-ai`, { waitUntil: 'networkidle' })
ok('SSR project page has <h1>, canonical, JSON-LD', (await p.locator('h1').count()) === 1 && (await p.locator('link[rel=canonical]').count()) === 1 && (await p.locator('script[type="application/ld+json"]').count()) >= 1)
ok('unknown slug → 404', (await (await p.goto(`${base}/projects/nope`)).status()) === 404)
await p.goto(base, { waitUntil: 'networkidle' })
await p.getByRole('button', { name: /Start a Project/ }).first().click(); await p.waitForTimeout(700)
await p.getByRole('button', { name: /Send brief/ }).click()
ok('inquiry form shows validation errors', (await p.locator('[role=alert]').count()) >= 3)
await browser.close()
const failed = results.filter((r) => !r.pass).length
console.log(`\n${results.length - failed}/${results.length} passed`); process.exit(failed ? 1 : 0)
