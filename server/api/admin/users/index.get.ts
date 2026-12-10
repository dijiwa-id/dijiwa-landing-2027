import { assignableRoles } from '../../../../data/rbac'
export default defineEventHandler((event) => ({ users: listUsers(useDb()), assignable: assignableRoles((event.context as any).admin.role) }))
