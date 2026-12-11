// SQLite (node:sqlite, built into Node ≥ 22.13) — schema, migrations and first-run seed. Pure: no Nuxt imports, unit-testable.
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import projectsFile from '../data/projects.json'

export type Db = DatabaseSync

const MIGRATIONS: string[] = [
  `CREATE TABLE categories (slug TEXT PRIMARY KEY, label TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0);
   CREATE TABLE projects (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     slug TEXT NOT NULL UNIQUE,
     title TEXT NOT NULL,
     client_name TEXT NOT NULL DEFAULT '',
     release_year INTEGER NOT NULL,
     featured_order INTEGER,
     category_slug TEXT NOT NULL REFERENCES categories(slug) ON UPDATE CASCADE,
     services TEXT NOT NULL DEFAULT '[]',
     accent_color TEXT NOT NULL DEFAULT '#E10613',
     motif TEXT NOT NULL DEFAULT 'grid',
     spatial TEXT NOT NULL,
     media TEXT NOT NULL,
     case_study TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','draft')),
     created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
     updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
   );
   CREATE INDEX idx_projects_order ON projects(status, featured_order);
   CREATE TABLE admins (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     email TEXT NOT NULL UNIQUE,
     name TEXT NOT NULL DEFAULT '',
     password_hash TEXT NOT NULL,
     created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
     last_login TEXT
   );
   CREATE TABLE sessions (
     token_hash TEXT PRIMARY KEY,
     admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
     expires_at INTEGER NOT NULL,
     created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
   );
   CREATE INDEX idx_sessions_exp ON sessions(expires_at);
   CREATE TABLE inquiries (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
     name TEXT NOT NULL, email TEXT NOT NULL, company TEXT NOT NULL DEFAULT '',
     services TEXT NOT NULL DEFAULT '[]', budget TEXT NOT NULL, message TEXT NOT NULL,
     ip_hash TEXT NOT NULL DEFAULT '',
     delivered INTEGER NOT NULL DEFAULT 0,
     status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','replied','archived'))
   );
   CREATE INDEX idx_inquiries_created ON inquiries(created_at DESC);`,
  // 2 — roles, content, settings, audit log, leads pipeline
  `ALTER TABLE admins ADD COLUMN role TEXT NOT NULL DEFAULT 'owner';
   ALTER TABLE admins ADD COLUMN active INTEGER NOT NULL DEFAULT 1;
   CREATE TABLE content (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), updated_by TEXT NOT NULL DEFAULT '');
   CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), updated_by TEXT NOT NULL DEFAULT '');
   CREATE TABLE audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), admin_id INTEGER, email TEXT NOT NULL DEFAULT '', action TEXT NOT NULL, target TEXT NOT NULL DEFAULT '', detail TEXT NOT NULL DEFAULT '');
   CREATE INDEX idx_audit_ts ON audit_log(id DESC);
   CREATE TABLE inquiries_new (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
     updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
     name TEXT NOT NULL, email TEXT NOT NULL, company TEXT NOT NULL DEFAULT '',
     services TEXT NOT NULL DEFAULT '[]', budget TEXT NOT NULL, message TEXT NOT NULL,
     source TEXT NOT NULL DEFAULT 'contact', page TEXT NOT NULL DEFAULT '',
     ip_hash TEXT NOT NULL DEFAULT '', delivered INTEGER NOT NULL DEFAULT 0,
     status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','qualified','proposal','won','lost','archived')),
     notes TEXT NOT NULL DEFAULT '', assigned_to INTEGER REFERENCES admins(id) ON DELETE SET NULL, follow_up TEXT
   );
   INSERT INTO inquiries_new (id, created_at, updated_at, name, email, company, services, budget, message, ip_hash, delivered, status)
     SELECT id, created_at, created_at, name, email, company, services, budget, message, ip_hash, delivered,
            CASE status WHEN 'read' THEN 'contacted' WHEN 'replied' THEN 'contacted' ELSE status END FROM inquiries;
   DROP TABLE inquiries;
   ALTER TABLE inquiries_new RENAME TO inquiries;
   CREATE INDEX idx_inquiries_created ON inquiries(created_at DESC);
   CREATE INDEX idx_inquiries_status ON inquiries(status);`
]

export function openDb(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;')
  const cur = Number((db.prepare('PRAGMA user_version').get() as any).user_version)
  for (let v = cur; v < MIGRATIONS.length; v++) {
    db.exec('BEGIN')
    try { db.exec(MIGRATIONS[v]); db.exec(`PRAGMA user_version = ${v + 1}`); db.exec('COMMIT') } catch (e) { db.exec('ROLLBACK'); throw e }
  }
  backfillGalleries(db)
  return db
}

/** One-off: databases seeded before galleries existed get the bundled gallery images (only where the project has no `gallery` key yet). */
function backfillGalleries(db: Db) {
  if (db.prepare("SELECT 1 FROM settings WHERE key = '_gallery_seed_v1'").get()) return
  const rows = db.prepare('SELECT id, slug, media FROM projects').all() as any[]
  const bundled = new Map((projectsFile as any).projects.map((p: any) => [p.slug, p.canvasMedia?.gallery || []]))
  db.exec('BEGIN')
  try {
    for (const r of rows) {
      let m: any; try { m = JSON.parse(r.media) } catch { continue }
      const g = bundled.get(r.slug) as string[] | undefined
      if (m && !('gallery' in m) && g?.length) db.prepare('UPDATE projects SET media = ? WHERE id = ?').run(JSON.stringify({ ...m, gallery: g }), r.id)
    }
    db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('_gallery_seed_v1', '1')").run()
    db.exec('COMMIT')
  } catch (e) { db.exec('ROLLBACK'); throw e }
}

/** First run only: import the bundled catalogue (server/data/projects.json) so the site is never empty. */
export function seedIfEmpty(db: Db) {
  // Seed exactly once: deleting every project later must not bring the sample catalogue back on restart.
  const flag = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('_seeded', '1')")
  if (db.prepare("SELECT 1 FROM settings WHERE key = '_seeded'").get()) return false
  const n = Number((db.prepare('SELECT COUNT(*) AS n FROM projects').get() as any).n)
  if (n > 0) { flag.run(); return false }
  const f = projectsFile as any
  db.exec('BEGIN')
  try {
    const ic = db.prepare('INSERT OR IGNORE INTO categories (slug, label, sort) VALUES (?, ?, ?)')
    f.categories.forEach((c: any, i: number) => ic.run(c.slug, c.label, i))
    const ip = db.prepare(`INSERT INTO projects (slug, title, client_name, release_year, featured_order, category_slug, services, accent_color, motif, spatial, media, case_study)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    for (const p of f.projects) {
      ip.run(p.slug, p.title, p.clientName || '', p.releaseYear, p.featuredOrder ?? null, p.industryCategory.slug, JSON.stringify(p.services || []),
        p.accentColor || '#E10613', p.motif || 'grid', JSON.stringify(p.spatialConfig), JSON.stringify(p.canvasMedia), JSON.stringify(p.caseStudy))
    }
    flag.run()
    db.exec('COMMIT')
  } catch (e) { db.exec('ROLLBACK'); throw e }
  return true
}
