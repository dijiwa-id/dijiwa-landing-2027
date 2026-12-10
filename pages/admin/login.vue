<script setup lang="ts">
definePageMeta({ layout: 'admin' })
const { api, load, errMsg } = useAdmin()
const email = ref(''), password = ref(''), error = ref(''), busy = ref(false)
async function submit() {
  error.value = ''; busy.value = true
  try { await api('/api/admin/login', { method: 'POST', body: { email: email.value, password: password.value } }); await load(); await navigateTo('/admin') }
  catch (e: any) { error.value = errMsg(e, 'Sign-in failed.') } finally { busy.value = false }
}
</script>
<template>
  <main style="min-height:100vh;display:grid;place-items:center;padding:24px;width:100%">
    <form class="adm-card" style="width:100%;max-width:400px;padding:32px" @submit.prevent="submit">
      <div class="adm-brand" style="padding:0 0 18px"><span class="adm-dot" />Dijiwa <em>Studio</em></div>
      <h1 style="font-size:34px;margin-bottom:6px">Welcome back</h1><p class="adm-muted" style="margin:0 0 22px">Sign in to manage the website.</p>
      <label class="adm-lbl">Email<input v-model="email" class="adm-input" type="email" required autocomplete="username"></label>
      <label class="adm-lbl" style="margin-top:14px">Password<input v-model="password" class="adm-input" type="password" required autocomplete="current-password"></label>
      <p v-if="error" class="adm-err" role="alert">{{ error }}</p>
      <button class="adm-btn adm-pri" style="width:100%;justify-content:center;margin-top:20px" :disabled="busy">{{ busy ? 'Signing in…' : 'Sign in' }}</button>
    </form>
  </main>
</template>
