// Roles & permissions — one source of truth for the API guard and the admin UI.
export const ROLES = ['owner', 'admin', 'editor', 'viewer'] as const
export type Role = (typeof ROLES)[number]
export const ROLE_INFO: Record<Role, { label: string; blurb: string }> = {
  owner: { label: 'Owner', blurb: 'Full control, including other owners and security.' },
  admin: { label: 'Admin', blurb: 'Manage content, settings and users (cannot touch owners).' },
  editor: { label: 'Editor', blurb: 'Edit projects, page content and handle inquiries.' },
  viewer: { label: 'Viewer', blurb: 'Read-only access to the dashboard, projects and content.' }
}
export const PERMISSIONS = ['dashboard.read', 'projects.read', 'projects.write', 'content.read', 'content.write', 'media.write', 'inquiries.read', 'inquiries.write', 'inquiries.delete', 'settings.read', 'settings.write', 'users.manage', 'audit.read'] as const
export type Permission = (typeof PERMISSIONS)[number]
export const PERMISSION_LABEL: Record<Permission, string> = {
  'dashboard.read': 'View dashboard', 'projects.read': 'View projects', 'projects.write': 'Create / edit / delete projects', 'content.read': 'View page content', 'content.write': 'Edit page content',
  'media.write': 'Upload images', 'inquiries.read': 'View inquiries', 'inquiries.write': 'Update leads (status, notes, owner)', 'inquiries.delete': 'Delete leads', 'settings.read': 'View platform settings', 'settings.write': 'Change platform settings',
  'users.manage': 'Manage users & roles', 'audit.read': 'View activity log'
}
const ALL = [...PERMISSIONS] as Permission[]
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: ALL,
  admin: ALL,
  editor: ['dashboard.read', 'projects.read', 'projects.write', 'content.read', 'content.write', 'media.write', 'inquiries.read', 'inquiries.write'],
  viewer: ['dashboard.read', 'projects.read', 'content.read']
}
export const can = (role: string | undefined, perm: Permission) => !!role && (ROLE_PERMISSIONS as Record<string, Permission[]>)[role]?.includes(perm) === true
export const isRole = (v: unknown): v is Role => (ROLES as readonly string[]).includes(String(v))
/** Roles `actor` may assign / modify. Only owners can create or change owners. */
export const assignableRoles = (actor: string): Role[] => (actor === 'owner' ? [...ROLES] : actor === 'admin' ? ['admin', 'editor', 'viewer'] : [])

/** Which permission an API call needs. null = any signed-in user. undefined = unknown route → deny. */
export function requiredPermission(method: string, path: string): Permission | null | undefined {
  const m = method.toUpperCase(), write = !['GET', 'HEAD'].includes(m)
  if (path === '/api/admin/me' || path === '/api/admin/logout' || path === '/api/admin/account/password') return null
  if (path === '/api/admin/dashboard') return 'dashboard.read'
  if (path.startsWith('/api/admin/projects')) return write ? 'projects.write' : 'projects.read'
  if (path.startsWith('/api/admin/media')) return 'media.write'
  if (path.startsWith('/api/admin/content')) return write ? 'content.write' : 'content.read'
  if (path.startsWith('/api/admin/inquiries')) return m === 'DELETE' ? 'inquiries.delete' : write ? 'inquiries.write' : 'inquiries.read'
  if (path.startsWith('/api/admin/settings')) return write ? 'settings.write' : 'settings.read'
  if (path.startsWith('/api/admin/users')) return 'users.manage'
  if (path.startsWith('/api/admin/audit')) return 'audit.read'
  return undefined
}
