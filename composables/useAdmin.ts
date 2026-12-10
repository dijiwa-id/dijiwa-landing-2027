import { can as canRole, type Permission } from '~/data/rbac'
export interface AdminMe { admin: { id: number; email: string; name: string; role: string }; permissions: Permission[] }
export function useAdmin() {
  const me = useState<AdminMe | null>('adm-me', () => null)
  const toast = useState<{ msg: string; kind: 'ok' | 'err'; id: number } | null>('adm-toast', () => null)
  let timer: any
  const notify = (msg: string, kind: 'ok' | 'err' = 'ok') => { toast.value = { msg, kind, id: Date.now() }; clearTimeout(timer); timer = setTimeout(() => (toast.value = null), kind === 'err' ? 6000 : 2800) }
  async function api<T = any>(url: string, opts: { method?: string; body?: any; query?: any } = {}): Promise<T> {
    try { return await $fetch<T>(url, { method: (opts.method || 'GET') as any, body: opts.body, query: opts.query, headers: { 'x-dijiwa-admin': '1' } }) }
    catch (e: any) { if (e?.statusCode === 401 || e?.status === 401) { me.value = null; if (!url.endsWith('/login')) await navigateTo('/admin/login') } throw e }
  }
  const errMsg = (e: any, fallback = 'Something went wrong.') => e?.data?.statusMessage || e?.statusMessage || fallback
  const errFields = (e: any): Record<string, string> => e?.data?.data?.errors || {}
  async function load() { try { me.value = await api<AdminMe>('/api/admin/me') } catch { me.value = null } return me.value }
  const can = (p: Permission) => !!me.value && canRole(me.value.admin.role, p)
  async function logout() { try { await api('/api/admin/logout', { method: 'POST' }) } catch { /* already out */ } me.value = null; await navigateTo('/admin/login') }
  return { me, toast, notify, api, errMsg, errFields, load, can, logout }
}
