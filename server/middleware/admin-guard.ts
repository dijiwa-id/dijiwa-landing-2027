// Central gate for /api/admin/*: session → role permission → CSRF header on writes. Unknown admin routes are denied.
import { can, requiredPermission } from '../../data/rbac'
export default defineEventHandler((event) => {
  const path = event.path.split('?')[0]
  if (!path.startsWith('/api/admin/') || path === '/api/admin/login') return
  const admin = currentAdmin(event)
  if (!admin) throw createError({ statusCode: 401, statusMessage: 'Not signed in' })
  ;(event.context as any).admin = admin
  if (!['GET', 'HEAD', 'OPTIONS'].includes(event.method) && getRequestHeader(event, CSRF_HEADER) !== '1') throw createError({ statusCode: 403, statusMessage: 'Missing CSRF header' })
  const need = requiredPermission(event.method, path)
  if (need === undefined || (need !== null && !can(admin.role, need))) throw createError({ statusCode: 403, statusMessage: 'You do not have permission to do that.' })
})
