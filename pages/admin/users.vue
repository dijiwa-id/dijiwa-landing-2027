<script setup lang="ts">
import { ROLES, ROLE_INFO, ROLE_PERMISSIONS, PERMISSIONS, PERMISSION_LABEL } from '~/data/rbac'
definePageMeta({ layout: 'admin', middleware: 'admin-auth', title: 'Users & roles', perm: 'users.manage' })
const { api, me, notify, errMsg, errFields } = useAdmin()
const users = ref<any[]>([]), assignable = ref<string[]>([]), modal = ref<null | 'new' | 'edit' | 'pw'>(null), form = reactive<any>({}), errors = ref<Record<string, string>>({}), busy = ref(false)
async function load() { const r = await api<any>('/api/admin/users'); users.value = r.users; assignable.value = r.assignable }
onMounted(load)
const when = (s: string | null) => (s ? new Date(s).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Never')
const gen = () => { const a = new Uint8Array(14); crypto.getRandomValues(a); return Array.from(a, (b) => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 55]).join('') }
function open(kind: 'new' | 'edit' | 'pw', u?: any) { errors.value = {}; modal.value = kind; Object.keys(form).forEach((k) => delete form[k]); Object.assign(form, kind === 'new' ? { email: '', name: '', role: assignable.value.includes('editor') ? 'editor' : assignable.value[0], password: gen() } : kind === 'edit' ? { id: u.id, name: u.name, email: u.email, role: u.role, active: u.active } : { id: u.id, email: u.email, password: gen() }) }
const canTouch = (u: any) => u.role !== 'owner' || me.value?.admin.role === 'owner'
async function submit() {
  busy.value = true; errors.value = {}
  try {
    if (modal.value === 'new') { await api('/api/admin/users', { method: 'POST', body: { email: form.email, name: form.name, role: form.role, password: form.password } }); notify(`User created. Share the password with ${form.email} securely.`) }
    else if (modal.value === 'edit') { await api(`/api/admin/users/${form.id}`, { method: 'PATCH', body: { name: form.name, role: form.role, active: form.active } }); notify('User updated.') }
    else { await api(`/api/admin/users/${form.id}/password`, { method: 'POST', body: { password: form.password } }); notify('Password reset. The user was signed out everywhere.') }
    modal.value = null; await load()
  } catch (e: any) { errors.value = errFields(e); notify(errMsg(e), 'err') } finally { busy.value = false }
}
async function del(u: any) { if (!confirm(`Delete ${u.email}? They will lose access immediately.`)) return; try { await api(`/api/admin/users/${u.id}`, { method: 'DELETE' }); notify('User deleted.'); await load() } catch (e: any) { notify(errMsg(e), 'err') } }
const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); notify('Copied.') } catch { /* ignore */ } }
</script>
<template>
  <div>
    <div class="adm-head"><div><h1>Users &amp; roles</h1><p>Invite teammates and control what each person can do. Changing a role or password signs that person out immediately.</p></div><button class="adm-btn adm-pri" :disabled="!assignable.length" @click="open('new')"><AdminIcon n="plus" :size="15" /> Add user</button></div>
    <div class="adm-card adm-scroll" style="padding:4px 8px;margin-bottom:22px"><table class="adm-table"><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Last sign-in</th><th /></tr></thead><tbody>
      <tr v-for="u in users" :key="u.id"><td><b>{{ u.name || '—' }}</b> <span v-if="u.id === me?.admin.id" class="adm-badge">you</span><br><small class="adm-muted">{{ u.email }}</small></td><td><span class="adm-badge" :class="u.role === 'owner' ? 'red' : ''">{{ u.role }}</span></td>
        <td><span class="adm-badge" :class="u.active ? 'green' : 'amber'">{{ u.active ? 'active' : 'disabled' }}</span></td><td class="adm-muted">{{ when(u.last_login) }}</td>
        <td style="text-align:right;white-space:nowrap"><template v-if="canTouch(u)"><button class="adm-btn adm-sm" @click="open('edit', u)">Edit</button> <button class="adm-btn adm-sm" @click="open('pw', u)">Reset password</button> <button v-if="u.id !== me?.admin.id" class="adm-btn adm-sm adm-danger" aria-label="Delete user" @click="del(u)"><AdminIcon n="trash" :size="14" /></button></template><small v-else class="adm-muted">Owner only</small></td></tr></tbody></table></div>
    <h2>What each role can do</h2>
    <div class="adm-card adm-scroll" style="padding:4px 8px"><table class="adm-table"><thead><tr><th>Permission</th><th v-for="r in ROLES" :key="r" style="text-transform:capitalize">{{ r }}</th></tr></thead><tbody>
      <tr v-for="p in PERMISSIONS" :key="p"><td>{{ PERMISSION_LABEL[p] }}</td><td v-for="r in ROLES" :key="r"><AdminIcon v-if="ROLE_PERMISSIONS[r].includes(p)" n="check" :size="16" style="color:#7be0a4" /><span v-else class="adm-muted">—</span></td></tr></tbody></table></div>
    <ul class="adm-muted" style="font-size:13px;margin-top:12px;padding-left:18px"><li v-for="r in ROLES" :key="r"><b style="text-transform:capitalize">{{ r }}</b>: {{ ROLE_INFO[r].blurb }}</li></ul>

    <div v-if="modal" class="adm-modal" @click.self="modal = null"><form @submit.prevent="submit">
      <h2 style="font-size:20px;font-family:'Instrument Serif',serif;font-weight:400">{{ modal === 'new' ? 'Add a user' : modal === 'edit' ? 'Edit user' : 'Reset password' }}</h2>
      <p v-if="modal !== 'new'" class="adm-muted" style="margin-top:-6px">{{ form.email }}</p>
      <template v-if="modal !== 'pw'">
        <label v-if="modal === 'new'" class="adm-lbl" style="margin-top:10px">Email<input v-model="form.email" type="email" class="adm-input" required><span class="adm-err">{{ errors.email }}</span></label>
        <label class="adm-lbl" style="margin-top:12px">Name<input v-model="form.name" class="adm-input" maxlength="80"></label>
        <label class="adm-lbl" style="margin-top:12px">Role<select v-model="form.role" class="adm-input" :disabled="modal === 'edit' && form.id === me?.admin.id"><option v-for="r in (form.role && !assignable.includes(form.role) ? [form.role, ...assignable] : assignable)" :key="r" :value="r" style="text-transform:capitalize">{{ r }} — {{ ROLE_INFO[r as keyof typeof ROLE_INFO].blurb }}</option></select><span class="adm-err">{{ errors.role }}</span></label>
        <label v-if="modal === 'edit'" class="adm-switch" style="margin-top:14px"><input v-model="form.active" type="checkbox" :disabled="form.id === me?.admin.id"><span class="adm-track" /><span>Account active</span></label>
      </template>
      <template v-if="modal !== 'edit'"><label class="adm-lbl" style="margin-top:12px">{{ modal === 'new' ? 'Initial password' : 'New password' }} <small>(min. 10 characters)</small>
        <div class="adm-row" style="margin-top:5px"><input v-model="form.password" class="adm-input" minlength="10" required autocomplete="new-password"><button type="button" class="adm-btn adm-sm" @click="form.password = gen()">Generate</button><button type="button" class="adm-btn adm-sm" @click="copy(form.password)">Copy</button></div><span class="adm-err">{{ errors.password }}</span></label>
        <small class="adm-help">Share it securely (password manager, not chat). Ask the user to change it under Account.</small></template>
      <div class="adm-flex" style="margin-top:22px"><button class="adm-btn adm-pri" :disabled="busy">{{ busy ? 'Saving…' : modal === 'new' ? 'Create user' : 'Save' }}</button><button type="button" class="adm-btn" @click="modal = null">Cancel</button></div>
    </form></div>
  </div>
</template>
