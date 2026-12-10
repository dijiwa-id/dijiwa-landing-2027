import { ROLE_PERMISSIONS, type Role } from '../../../data/rbac'
export default defineEventHandler((event) => { const admin = requireAdmin(event); return { admin, permissions: ROLE_PERMISSIONS[admin.role as Role] ?? [] } })
