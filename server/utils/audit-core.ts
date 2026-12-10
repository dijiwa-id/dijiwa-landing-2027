import type { Db } from './db-core'
export function logAudit(db: Db, actor: { id?: number; email?: string } | null, action: string, target = '', detail = '') {
  try { db.prepare('INSERT INTO audit_log (admin_id, email, action, target, detail) VALUES (?, ?, ?, ?, ?)').run(actor?.id ?? null, actor?.email ?? '', action, String(target).slice(0, 200), String(detail).slice(0, 500)); db.prepare('DELETE FROM audit_log WHERE id < (SELECT MAX(id) FROM audit_log) - 5000').run() } catch { /* auditing must never break a request */ }
}
export const listAudit = (db: Db, limit = 100, offset = 0) => db.prepare('SELECT id, ts, email, action, target, detail FROM audit_log ORDER BY id DESC LIMIT ? OFFSET ?').all(limit, offset) as any[]
