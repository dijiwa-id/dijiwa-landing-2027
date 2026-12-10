<script setup lang="ts">
import { SETTINGS_GROUPS } from '~/data/content-schema'
definePageMeta({ layout: 'admin', middleware: 'admin-auth', title: 'Settings', perm: 'settings.read' })
const { api, can, notify, errMsg, errFields } = useAdmin()
const editable = computed(() => can('settings.write'))
const tab = ref(SETTINGS_GROUPS[0].key)
const vals = ref<Record<string, any>>({}), saved = ref<Record<string, string>>({}), meta = ref<Record<string, any>>({}), runtime = ref<any>(null), errors = ref<Record<string, string>>({}), busy = ref(false)
async function load() { const r = await api<any>('/api/admin/settings'); runtime.value = r.runtime; for (const g of r.groups) { vals.value[g.key] = structuredClone(g.value); saved.value[g.key] = JSON.stringify(g.value); meta.value[g.key] = g } }
onMounted(load)
const group = computed(() => SETTINGS_GROUPS.find((g) => g.key === tab.value))
const dirty = computed(() => !!vals.value[tab.value] && JSON.stringify(vals.value[tab.value]) !== saved.value[tab.value])
async function save() {
  busy.value = true; errors.value = {}
  try { await api(`/api/admin/settings/${tab.value}`, { method: 'PUT', body: { value: vals.value[tab.value] } }); await load(); notify('Settings saved.') }
  catch (e: any) { errors.value = errFields(e); notify(errMsg(e, 'Could not save.'), 'err') } finally { busy.value = false }
}
const ago = (s: string) => new Date(s).toLocaleString()
</script>
<template>
  <div>
    <div class="adm-head"><div><h1>Settings</h1><p>Platform configuration: SEO, social profiles, tracking, notifications and maintenance.</p></div></div>
    <div class="adm-tabs"><button v-for="g in SETTINGS_GROUPS" :key="g.key" class="adm-tab" :class="{ on: tab === g.key }" @click="tab = g.key; errors = {}">{{ g.label }}</button><button class="adm-tab" :class="{ on: tab === '_sys' }" @click="tab = '_sys'">System</button></div>
    <div v-if="tab === '_sys' && runtime" class="adm-card"><h2>System</h2><ul class="adm-list">
      <li><span style="flex:1">Content source</span><span class="adm-badge">{{ runtime.provider }}</span></li><li><span style="flex:1">Public URL</span><span class="adm-muted">{{ runtime.siteUrl }}</span></li>
      <li><span style="flex:1">Inquiry webhook from environment</span><span class="adm-badge" :class="runtime.envWebhook ? 'green' : ''">{{ runtime.envWebhook ? 'configured' : 'not set' }}</span></li>
      <li><span style="flex:1">Slack webhook from environment</span><span class="adm-badge" :class="runtime.envSlack ? 'green' : ''">{{ runtime.envSlack ? 'configured' : 'not set' }}</span></li><li><span style="flex:1">Node.js</span><span class="adm-muted">{{ runtime.node }}</span></li></ul>
      <p class="adm-muted" style="font-size:13px">Database location, uploads folder and the first admin account are set through environment variables. See the README.</p></div>
    <form v-else-if="group && vals[tab]" class="adm-card" @submit.prevent="save">
      <h2>{{ group.label }}</h2><p class="adm-muted" style="margin:-6px 0 18px">{{ group.description }}</p>
      <p v-if="!editable" class="adm-badge amber" style="margin-bottom:14px">Read-only: your role cannot change settings.</p>
      <AdminSchemaField :field="group.field" :model-value="vals[tab]" path="" :errors="errors" :readonly="!editable" bare @update:model-value="vals[tab] = $event" />
      <p v-if="meta[tab]?.updatedAt" class="adm-muted" style="font-size:12px;margin:18px 0 0">Last changed {{ ago(meta[tab].updatedAt) }} by {{ meta[tab].updatedBy }}</p>
      <div v-if="editable" class="adm-sticky"><button class="adm-btn adm-pri" :disabled="busy || !dirty">{{ busy ? 'Saving…' : 'Save settings' }}</button><span v-if="dirty" class="adm-muted">Unsaved changes</span></div>
    </form>
  </div>
</template>
