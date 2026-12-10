// User & role management with safeguards. Pure (takes a Db) → unit-tested.
import type { Db } from './db-core'
import { hashPassword, verifyPassword, revokeSessions } from './auth-core'
import { isRole, assignableRoles, type Role } from '../../data/rbac'

export class RuleError extends Error { constructor(message: string, public status = 400, public field?: string) { super(message) } }
export interface Actor { id: number; role: string; email?: string }
export interface UserRow { id: number; email: string; name: string; role: Role; active: boolean; created_at: string; last_login: string | null }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const row = (r: any): UserRow => ({ id: r.id, email: r.email, name: r.name, role: r.role, active: !!r.active, created_at: r.created_at, last_login: r.last_login })
export const listUsers = (db: Db): UserRow[] => (db.prepare('SELECT id, email, name, role, active, created_at, last_login FROM admins ORDER BY id').all() as any[]).map(row)
const get = (db: Db, id: number) => { const r = db.prepare('SELECT id, email, name, role, active, created_at, last_login FROM admins WHERE id = ?').get(id); return r ? row(r) : null }
const activeOwners = (db: Db) => Number((db.prepare("SELECT COUNT(*) n FROM admins WHERE role = 'owner' AND active = 1").get() as any).n)
const cleanName = (v: unknown) => String(v ?? '').replace(/[<>\u0000-\u001F]/g, '').trim().slice(0, 80)

export function checkPassword(pw: unknown, email = ''): string {
  const p = String(pw ?? '')
  if (p.length < 10) throw new RuleError('Password must be at least 10 characters.', 422, 'password')
  if (p.length > 200) throw new RuleError('Password is too long.', 422, 'password')
  if (email && p.toLowerCase() === email.toLowerCase()) throw new RuleError('Password must not equal the email.', 422, 'password')
  return p
}
function mayTouch(actor: Actor, target: UserRow) { if (target.role === 'owner' && actor.role !== 'owner') throw new RuleError('Only an owner can change an owner.', 403) }

export function createUser(db: Db, actor: Actor, input: { email: string; name?: string; role: string; password: string }): number {
  const email = String(input.email ?? '').trim().toLowerCase()
  if (!EMAIL.test(email)) throw new RuleError('Enter a valid email.', 422, 'email')
  if (!isRole(input.role) || !assignableRoles(actor.role).includes(input.role)) throw new RuleError('You cannot assign that role.', 403, 'role')
  const pw = checkPassword(input.password, email)
  if (db.prepare('SELECT 1 FROM admins WHERE email = ?').get(email)) throw new RuleError('That email is already registered.', 409, 'email')
  return Number(db.prepare('INSERT INTO admins (email, name, password_hash, role) VALUES (?, ?, ?, ?)').run(email, cleanName(input.name), hashPassword(pw), input.role).lastInsertRowid)
}

export function updateUser(db: Db, actor: Actor, id: number, patch: { name?: string; role?: string; active?: boolean }) {
  const t = get(db, id); if (!t) throw new RuleError('User not found.', 404)
  mayTouch(actor, t)
  const role = patch.role ?? t.role, active = patch.active ?? t.active
  if (!isRole(role)) throw new RuleError('Unknown role.', 422, 'role')
  if (role !== t.role && !assignableRoles(actor.role).includes(role)) throw new RuleError('You cannot assign that role.', 403, 'role')
  if (id === actor.id && (role !== t.role || !active)) throw new RuleError('You cannot change your own role or deactivate yourself.', 403)
  if (t.role === 'owner' && t.active && (role !== 'owner' || !active) && activeOwners(db) <= 1) throw new RuleError('There must always be at least one active owner.', 409)
  db.prepare('UPDATE admins SET name = ?, role = ?, active = ? WHERE id = ?').run(patch.name === undefined ? t.name : cleanName(patch.name), role, active ? 1 : 0, id)
  if (!active || role !== t.role) revokeSessions(db, id)
}

export function resetPassword(db: Db, actor: Actor, id: number, password: string) {
  const t = get(db, id); if (!t) throw new RuleError('User not found.', 404)
  mayTouch(actor, t)
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(checkPassword(password, t.email)), id)
  revokeSessions(db, id)
}

export function deleteUser(db: Db, actor: Actor, id: number) {
  const t = get(db, id); if (!t) throw new RuleError('User not found.', 404)
  mayTouch(actor, t)
  if (id === actor.id) throw new RuleError('You cannot delete your own account.', 403)
  if (t.role === 'owner' && t.active && activeOwners(db) <= 1) throw new RuleError('There must always be at least one active owner.', 409)
  db.prepare('DELETE FROM admins WHERE id = ?').run(id)
}

export function changeOwnPassword(db: Db, id: number, current: string, next: string) {
  const r = db.prepare('SELECT email, password_hash FROM admins WHERE id = ?').get(id) as any
  if (!r || !verifyPassword(String(current ?? ''), r.password_hash)) throw new RuleError('Current password is wrong.', 403, 'current')
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(checkPassword(next, r.email)), id)
  revokeSessions(db, id)
}
