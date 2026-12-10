// Startup sanity checks (production) + graceful shutdown so SQLite flushes its WAL before the container stops.
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('close', () => { closeDb() })
  if (import.meta.dev) return
  const cfg = useRuntimeConfig()
  const warn = (m: string) => console.warn('[go-live] ' + m)
  try { useDb() } catch (e) { console.error('[go-live] DATABASE FAILED TO OPEN:', (e as Error).message); return }
  const db = useDb()
  if (!Number((db.prepare('SELECT COUNT(*) AS n FROM admins WHERE active = 1').get() as any).n)) warn('No active admin account. Set NUXT_ADMIN_EMAIL and NUXT_ADMIN_PASSWORD and restart.')
  if (/change.?me|password|12345|admin/i.test(String(cfg.adminPassword || ''))) warn('NUXT_ADMIN_PASSWORD looks weak or like a placeholder. Use a long unique password and rotate it in Admin → Account.')
  if (String(cfg.dbPath).startsWith('.') || !String(cfg.dbPath).startsWith('/')) warn(`NUXT_DB_PATH is relative (${cfg.dbPath}). Use an absolute path on a persistent volume so data survives redeploys.`)
  if (!/^https:\/\//.test(String(cfg.public.siteUrl))) warn('NUXT_PUBLIC_SITE_URL is not https; canonical URLs and the sitemap will be wrong.')
  if (cfg.cmsProvider === 'db' && !cfg.inquiryWebhookUrl && !cfg.inquirySlackWebhookUrl) console.info('[go-live] No env webhook. Leads are stored in the dashboard; set a webhook in Admin → Settings for instant notifications.')
})
