// Process-wide database handle (Nuxt wrapper around db-core). First use creates the file, migrates, seeds the catalogue
// and bootstraps the first admin from NUXT_ADMIN_EMAIL / NUXT_ADMIN_PASSWORD.
import { openDb, seedIfEmpty, type Db } from './db-core'
import { createAdmin } from './auth-core'

let db: Db | null = null
export function useDb(): Db {
  if (db) return db
  const cfg = useRuntimeConfig()
  const d = openDb(String(cfg.dbPath || '.data/dijiwa.db'))
  if (seedIfEmpty(d)) console.info('[db] seeded catalogue from server/data/projects.json')
  const admins = Number((d.prepare('SELECT COUNT(*) AS n FROM admins').get() as any).n)
  if (!admins) {
    if (cfg.adminEmail && cfg.adminPassword && String(cfg.adminPassword).length >= 10) {
      createAdmin(d, String(cfg.adminEmail), String(cfg.adminPassword), 'Admin')
      console.info('[db] bootstrap admin created:', cfg.adminEmail)
    } else console.warn('[db] No admin exists. Set NUXT_ADMIN_EMAIL and NUXT_ADMIN_PASSWORD (min. 10 chars) and restart to create one.')
  }
  return (db = d)
}
/** Flush the WAL and release the file (called on graceful shutdown). */
export function closeDb() { if (!db) return; try { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); db.close() } catch { /* already closed */ } db = null }
