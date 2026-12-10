# Launch checklist

1. **Content to confirm before going public**
   - Testimonials (Admin → Page content → Testimonials) are **placeholders from the mockup** — replace with client-approved quotes.
   - Metrics strip claims ("4 COUNTRIES … SG", "24/7 LIVE", "06+ YRS") come from the mockup; the company profile supports Founded 2020, 10-person core team, clients in ID/MY/ZA. Verify "SG".
   - Projects 7–15 beyond the six in the mockup are seeded from the profile's portfolio headings; their `clientImpactMetric`/summaries are generic. Replace in Admin → Projects.
   - Every project now uses a real portfolio image. Optional: `npm run assets:ktx2` for GPU-compressed textures.
2. **Env** (host dashboard): `NUXT_PUBLIC_SITE_URL`, `NUXT_ADMIN_EMAIL` + `NUXT_ADMIN_PASSWORD` (first owner; change the password after first sign-in), `NUXT_DB_PATH` and `NUXT_UPLOAD_DIR` on a persistent volume. Webhooks can be set in Admin → Settings or via `NUXT_INQUIRY_WEBHOOK_URL` / `NUXT_INQUIRY_SLACK_WEBHOOK_URL`.
3. **Deploy**: a Node server with a persistent disk (`nuxt build`, then `node .output/server/index.mjs`). Not Vercel/Cloudflare Pages unless you switch to `local`/`dato`. `routeRules` set SWR caching + security headers.
4. `robots.txt` and `sitemap.xml` are generated dynamically. Admin → Settings → SEO controls search-engine indexing; turn it on at launch.
5. Run `docs/QA-CHECKLIST.md`; ship when green.
