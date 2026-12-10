// Consistent online backup of the SQLite database (safe while the site is running). Usage: npm run backup [-- <db> <dir> <keep>]
// Uploaded images live in NUXT_UPLOAD_DIR: back that folder up too (rsync / volume snapshot).
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
const src = resolve(process.argv[2] || process.env.NUXT_DB_PATH || '.data/dijiwa.db')
const dir = resolve(process.argv[3] || process.env.BACKUP_DIR || '.data/backups')
const keep = Number(process.argv[4] || process.env.BACKUP_KEEP || 14)
if (!existsSync(src)) { console.error('[backup] database not found:', src); process.exit(1) }
mkdirSync(dir, { recursive: true })
const out = join(dir, `dijiwa-${new Date().toISOString().replace(/[:.]/g, '-')}.db`)
const db = new DatabaseSync(src); db.exec('PRAGMA busy_timeout = 5000'); db.exec(`VACUUM INTO '${out.replace(/'/g, "''")}'`); db.close()
const check = new DatabaseSync(out); const ok = check.prepare('PRAGMA integrity_check').get().integrity_check; check.close()
if (ok !== 'ok') { console.error('[backup] integrity check FAILED for', out); process.exit(2) }
const old = readdirSync(dir).filter((f) => /^dijiwa-.*\.db$/.test(f)).sort().slice(0, -keep)
old.forEach((f) => rmSync(join(dir, f)))
console.log(`[backup] ok → ${out} (kept ${Math.min(keep, readdirSync(dir).length)}, pruned ${old.length})`)
