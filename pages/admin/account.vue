<script setup lang="ts">
import { ROLE_INFO } from '~/data/rbac'
definePageMeta({ layout: 'admin', middleware: 'admin-auth', title: 'My account' })
const { api, me, notify, errMsg, errFields } = useAdmin()
const f = reactive({ current: '', next: '', again: '' }), errors = ref<Record<string, string>>({}), busy = ref(false)
async function submit() {
  errors.value = {}
  if (f.next !== f.again) { errors.value = { again: 'Passwords do not match.' }; return }
  busy.value = true
  try { await api('/api/admin/account/password', { method: 'POST', body: { current: f.current, next: f.next } }); notify('Password changed. Please sign in again.'); me.value = null; await navigateTo('/admin/login') }
  catch (e: any) { errors.value = errFields(e); notify(errMsg(e), 'err') } finally { busy.value = false }
}
</script>
<template>
  <div v-if="me">
    <div class="adm-head"><div><h1>My account</h1></div></div>
    <div class="adm-2">
      <section class="adm-card"><h2>Profile</h2><ul class="adm-list"><li><span style="flex:1" class="adm-muted">Name</span>{{ me.admin.name || '—' }}</li><li><span style="flex:1" class="adm-muted">Email</span>{{ me.admin.email }}</li><li><span style="flex:1" class="adm-muted">Role</span><span class="adm-badge red">{{ me.admin.role }}</span></li></ul>
        <p class="adm-muted" style="font-size:13px;margin:12px 0 0">{{ ROLE_INFO[me.admin.role as keyof typeof ROLE_INFO]?.blurb }}</p></section>
      <form class="adm-card" @submit.prevent="submit"><h2>Change password</h2>
        <label class="adm-lbl">Current password<input v-model="f.current" type="password" class="adm-input" required autocomplete="current-password"><span class="adm-err">{{ errors.current }}</span></label>
        <label class="adm-lbl" style="margin-top:12px">New password (min. 10 characters)<input v-model="f.next" type="password" class="adm-input" minlength="10" required autocomplete="new-password"><span class="adm-err">{{ errors.password }}</span></label>
        <label class="adm-lbl" style="margin-top:12px">Repeat new password<input v-model="f.again" type="password" class="adm-input" required autocomplete="new-password"><span class="adm-err">{{ errors.again }}</span></label>
        <button class="adm-btn adm-pri" style="margin-top:18px" :disabled="busy">{{ busy ? 'Saving…' : 'Update password' }}</button></form>
    </div>
  </div>
</template>
