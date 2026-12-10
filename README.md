# dijiwa.labs — Landing Page 2027

Nuxt 3 · Three.js `WebGPURenderer` + TSL · GSAP · Lenis · Tailwind. Built per `docs/TDD_dijiwa_labs_Specification.docx`,
content from the 2026 company profile, UI language from the approved mockup and the Griflan reference.

```bash
npm install
npm run assets     # generates placeholder WebP thumbnails + copies the Basis transcoder
npm run dev        # http://localhost:3000
npm test           # unit tests
npm run build && node .output/server/index.mjs
```

| Route | What |
|---|---|
| `/` | Editorial landing (hero, work, services, news, vision, contact) with Lenis scroll, contextual cursor, magnetic buttons, clip-reveal cards |
| `/services`, `/services/[slug]` | Overview + IT Development, Creative & Branding, Digital Marketing pages (one shared template, content in `data/services.ts`) |
| `/labs` | Persistent WebGPU spatial canvas (drag/wheel/pinch/keys, hover raycast, velocity distortion) · Canvas/Index toggle · industry drawer |
| `/projects/[slug]` | SSR case study; reached from `/labs` via card→page morph, Back returns the camera |

Force a tier: `/labs?renderer=webgl` or `?renderer=static`. Phase map → files:

1. **Foundation & CMS**: `nuxt.config.ts`, `server/utils/cms.ts` (local JSON ⇄ DatoCMS), `server/data/*`, `cms/`, `scripts/`
2. **Core engine**: `webgl/SpatialEngine.js`, `webgl/poisson.js`
3. **Shaders & transitions**: `webgl/shaders.js` (card, post-FX), `webgl/world.js` (mosaic backdrop), `focusOnProject/restoreFromFocus`
4. **UI overlays & forms**: `components/*`, `server/api/inquiry.post.ts`
5. **QA / fallback / launch**: `composables/useCaps.ts`, `tests/`, `scripts/qa-e2e.mjs`, `docs/QA-CHECKLIST.md`, `docs/LAUNCH.md`


## Content management & admin access

Content comes from one of three sources, selected by `NUXT_CMS_PROVIDER`:

| Provider | Where you edit | Credentials |
|---|---|---|
| `db` (default) | The built-in dashboard at `/admin` (projects, page copy, leads, settings, users). Stored in SQLite. | Accounts you create in the dashboard. The first owner comes from `NUXT_ADMIN_EMAIL` / `NUXT_ADMIN_PASSWORD`. |
| `local` | `server/data/projects.json`, `data/site.ts`, `data/services.ts`. Read-only, redeploy to change. | None (repository access). |
| `dato` | Your DatoCMS dashboard (`https://<project-subdomain>.admin.datocms.com`). Models: `cms/schema.graphql`, setup: `cms/README.md`. | Your DatoCMS login. The site only needs a **read-only API token**. |

Store these in your team's password manager, **never in this repo**: the owner login, `NUXT_ADMIN_PASSWORD`, `NUXT_DATO_API_TOKEN` (if used) and the webhook URLs. Never commit `.env`; `.env.example` lists every variable.

## Backend integration — behaviour and limits

- **Catalog** (`server/utils/cms.ts`): with `db` it is read live from SQLite and falls back to the bundled JSON if the database fails. With `dato`: 6 s timeout, one retry, 60 s cache, stale fallback.
- **Inquiry** (`POST /api/inquiry`): 20 KB body cap (413), JSON only (400), honeypot + 1.5 s time-trap (silently dropped), 5 requests per IP per 10 min (429), validation (422). The lead is **saved first**, then relayed to the webhook and/or Slack (8 s timeout). With no webhook it is still stored and the visitor gets success; it only errors (503/502) if it could be neither stored nor delivered.
- **Known limits**: the rate limiter is in memory per instance (use KV/Redis for several instances); the client IP is read from `X-Forwarded-For`, so run behind a proxy that sets it and strips spoofed values.
- **Hosting**: the database is a local file, so deploy on a Node server with a **persistent disk** (VPS, Docker volume, Railway/Fly/Render with a volume). Serverless/edge hosts (Vercel, Cloudflare Pages) have no durable disk. Use `local` or `dato` there.
- Public endpoints: `GET /api/projects`, `GET /api/projects/:slug`, `GET /api/content`, `POST /api/inquiry`, `/robots.txt`, `/sitemap.xml`.

## Built-in database and security

- Data lives in a SQLite file (`NUXT_DB_PATH`, default `.data/dijiwa.db`), created, migrated and seeded once from `server/data/projects.json`. Uploaded images go to `NUXT_UPLOAD_DIR` (default `.data/uploads`, served at `/uploads/*`). Put both on a persistent volume and back them up. Requires Node ≥ 22.13 (`node:sqlite`).
- scrypt password hashes, httpOnly + SameSite=Strict session cookie (7 days), CSRF header on every write, login rate limit (8 per 15 min per IP), uploads re-encoded to WebP with sharp, `/admin` is `noindex`, JSON-LD is escaped.

## Admin dashboard (`/admin`)

Sidebar sections (each is shown only if your role allows it):

| Section | What it does |
|---|---|
| Dashboard | KPIs, 14-day lead chart, pipeline, latest leads, system status |
| Projects | Create, edit, draft/publish, delete, upload thumbnails |
| Page content | Edit every landing-page text block: hero, stats, services, values, missions, testimonials, news, footer, and the full service pages. Reset a section to the built-in copy at any time. |
| Leads | Submissions from the **Let's Connect** and **Contact** forms. Pipeline (new → contacted → qualified → proposal → won/lost/archived), owner, follow-up date, notes, search, CSV export |
| Settings | SEO and sharing, social profiles, analytics IDs (GA4, GTM, Meta Pixel, Plausible), webhooks, maintenance mode |
| Users & roles | Add users, change roles, disable, reset passwords |
| Activity log | Audit trail of sign-ins and every change |

**Roles:** `owner` (everything, incl. other owners), `admin` (everything except owners), `editor` (projects, content, leads), `viewer` (read-only). The permission matrix is in `data/rbac.ts` and is enforced on the server for every `/api/admin/*` call. The app always keeps at least one active owner.

**Dynamic content:** the public site reads `/api/content` (cached ~30 s). Edits appear within about 30 seconds. If the database is unreachable, the site falls back to the built-in copy in `data/site.ts` and `data/services.ts`. To add a new editable field, add it to `data/content-schema.ts`; the admin form is generated from that schema.

**Dashboard settings override environment variables** for webhooks (`NUXT_INQUIRY_WEBHOOK_URL`, Slack). Secret values are masked after saving. Tracking scripts are injected only from validated IDs, never from pasted code.
