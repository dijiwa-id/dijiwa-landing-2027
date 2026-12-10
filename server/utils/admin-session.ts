// Cookie + CSRF plumbing for the admin API. Session cookie: httpOnly, SameSite=Strict, Secure in production.
import type { H3Event } from 'h3'
export const COOKIE = 'dj_admin'
export const CSRF_HEADER = 'x-dijiwa-admin'

export function setSessionCookie(event: H3Event, token: string) {
  setCookie(event, COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: !import.meta.dev, path: '/', maxAge: SESSION_TTL_MS / 1000 })
}
export function clearSessionCookie(event: H3Event) { deleteCookie(event, COOKIE, { path: '/' }) }
export function currentAdmin(event: H3Event) { return sessionAdmin(useDb(), getCookie(event, COOKIE)) }
export function requireAdmin(event: H3Event) {
  const a = (event.context as any).admin || currentAdmin(event)
  if (!a) throw createError({ statusCode: 401, statusMessage: 'Not signed in' })
  return a as { id: number; email: string; name: string; role: string }
}
export function clientIp(event: H3Event) { return getRequestIP(event, { xForwardedFor: true }) || 'unknown' }
export function audit(event: H3Event, action: string, target = '', detail = '') { const a = (event.context as any).admin; logAudit(useDb(), a || null, action, target, detail) }
