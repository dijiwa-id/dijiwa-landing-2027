// Password hashing + session tokens. scrypt (Node built-in): no native deps. Pure and unit-testable.
import { scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto'
import type { Db } from './db-core'

export const SESSION_TTL_MS = 7 * 24 * 3600_000

export function hashPassword(pw: string): string {
  const salt = randomBytes(16)
  const key = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 })
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`
}
export function verifyPassword(pw: string, stored: string): boolean {
  const [alg, s, k] = stored.split('$')
  if (alg !== 'scrypt' || !s || !k) return false
  const key = Buffer.from(k, 'base64')
  const test = scryptSync(pw, Buffer.from(s, 'base64'), key.length, { N: 16384, r: 8, p: 1 })
  return key.length === test.length && timingSafeEqual(key, test)
}
const sha = (v: string) => createHash('sha256').update(v).digest('hex')
export const hashIp = (ip: string, salt = '') => sha(salt + ip).slice(0, 32)

export function createAdmin(db: Db, email: string, password: string, name = '', role = 'owner') {
  db.prepare('INSERT INTO admins (email, name, password_hash, role) VALUES (?, ?, ?, ?)').run(email.trim().toLowerCase(), name, hashPassword(password), role)
}
// Constant-ish time: always runs a hash even for unknown emails so response time does not reveal valid accounts.
const DUMMY = hashPassword('dummy-password-for-timing')
export function authenticate(db: Db, email: string, password: string) {
  const row = db.prepare('SELECT id, email, name, role, active, password_hash FROM admins WHERE email = ?').get(email.trim().toLowerCase()) as any
  const ok = verifyPassword(password, row?.password_hash ?? DUMMY)
  return row && ok && row.active ? { id: row.id as number, email: row.email as string, name: row.name as string, role: row.role as string } : null
}
export function startSession(db: Db, adminId: number, now = Date.now()) {
  const token = randomBytes(32).toString('base64url')
  db.prepare('INSERT INTO sessions (token_hash, admin_id, expires_at) VALUES (?, ?, ?)').run(sha(token), adminId, now + SESSION_TTL_MS)
  db.prepare('UPDATE admins SET last_login = strftime(\'%Y-%m-%dT%H:%M:%fZ\',\'now\') WHERE id = ?').run(adminId)
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now)
  return token
}
export function sessionAdmin(db: Db, token: string | undefined, now = Date.now()) {
  if (!token || token.length < 20) return null
  const r = db.prepare(`SELECT a.id, a.email, a.name, a.role FROM sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token_hash = ? AND s.expires_at > ? AND a.active = 1`).get(sha(token), now) as any
  return r ? { id: r.id as number, email: r.email as string, name: r.name as string, role: r.role as string } : null
}
export function revokeSessions(db: Db, adminId: number) { db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(adminId) }
export function endSession(db: Db, token: string | undefined) { if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token)) }
