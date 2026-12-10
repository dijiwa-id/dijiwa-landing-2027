# QA, Fallback & Launch checklist (TDD §08 Phase 5)

Legend: ✅ verified in the build environment · 🔲 must be run on real devices before launch.

## Automated
- ✅ `npm test` — inquiry validation, rate limiter, Poisson sampling, seed-data integrity (unique slugs, spatial bounds), CMS database, RBAC, leads, content and settings.
- 🔲 `npm run qa:e2e` — Playwright: all renderer tiers (`?renderer=auto|webgl|static`), drag → camera moves, SSR/SEO tags, 404, form validation. Needs Chromium system libs (this sandbox lacks `libnss3`, so it was **not** run here).

## Renderer tiers (force with query string)
| URL | Expect |
|---|---|
| `/labs` | WebGPU if `navigator.gpu` adapter exists, else WebGL 2 automatically |
| `/labs?renderer=webgl` | HUD badge says `webgl2`; same visuals |
| `/labs?renderer=static` | Index View only; Canvas toggle disabled; notice banner |
| DevTools → disable GPU / `chrome://flags` WebGPU off | Falls to WebGL2, no blocking error |
| `webglcontextlost` | Switches to Index View |

## Manual device matrix 🔲
Chrome, Edge, Safari (macOS + iOS), Chrome Android, Firefox (WebGL2 path).
For each: drag, wheel pan, ctrl/⌘+wheel zoom, pinch, keyboard (arrows, +/−, Enter, Tab through project links, Esc), card → project morph, Back restores camera, filter drawer, inquiry form.

## Performance targets 🔲
- Lighthouse (mobile) Performance > 90, SEO ≥ 95 on `/`, `/projects/panon-ai`. `/labs` is canvas-heavy: judge by FPS, not LCP.
- 60 FPS desktop / stable on iOS Safari: watch the HUD FPS readout; engine auto-drops post-FX then DPR after 3 s below 32 FPS.
- VRAM: HUD-less check via `engine.stats.vramMB` in console (`<250 MB` desktop, `<120 MB` mobile). Replace placeholder WebP with real art, then run `npm run assets:ktx2`.

## Accessibility (WCAG 2.1 AA) 🔲
- Skip link, focus rings, dialogs trap focus + Esc, form errors use `role=alert`.
- `prefers-reduced-motion`: no Lenis, no curtain/cursor, camera damping = 1, post-FX off.
- Verify with VoiceOver/NVDA; run axe on `/`, `/labs?view=index`, a project page.

## Security
- ✅ No write keys in client bundle (CMS token is server-only `runtimeConfig`).
- ✅ `/api/inquiry`: server validation, honeypot, time-trap, per-IP rate limit (in-memory — use KV/Redis if >1 instance), leads are stored in the database before any webhook is called (never silently dropped).
- 🔲 Add a CAPTCHA/Turnstile if spam appears. Run `npm audit`.
