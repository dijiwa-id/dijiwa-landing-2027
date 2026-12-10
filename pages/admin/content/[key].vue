<script setup lang="ts">
import { CONTENT_SECTIONS } from '~/data/content-schema'
definePageMeta({ layout: 'admin', middleware: 'admin-auth', title: 'Edit content', perm: 'content.read' })
const route = useRoute(), { api, can, notify, errMsg, errFields } = useAdmin()
const sec = CONTENT_SECTIONS.find((s) => s.key === route.params.key)
if (!sec) throw createError({ statusCode: 404, statusMessage: 'Unknown content section', fatal: true })
const editable = computed(() => can('content.write'))
const model = ref<any>(null), saved = ref(''), errors = ref<Record<string, string>>({}), busy = ref(false), isEdited = ref(false)
async function load() { const r = await api<any>('/api/admin/content'); model.value = structuredClone(r.content[sec!.key]); saved.value = JSON.stringify(model.value); isEdited.value = !!r.meta[sec!.key] }
onMounted(load)
const dirty = computed(() => model.value !== null && JSON.stringify(model.value) !== saved.value)
async function save() {
  busy.value = true; errors.value = {}
  try { const r = await api<any>(`/api/admin/content/${sec!.key}`, { method: 'PUT', body: { value: model.value } }); model.value = r.value; saved.value = JSON.stringify(r.value); isEdited.value = true; notify('Saved. Live on the site within ~30 seconds.') }
  catch (e: any) { errors.value = errFields(e); notify(errMsg(e, 'Could not save.') + (errors.value._ ? ' ' + errors.value._ : ''), 'err') } finally { busy.value = false }
}
async function reset() {
  if (!confirm('Reset this section to the built-in copy? Your edits will be lost.')) return
  try { await api(`/api/admin/content/${sec!.key}`, { method: 'DELETE' }); await load(); notify('Reset to default.') } catch (e: any) { notify(errMsg(e), 'err') }
}
onBeforeRouteLeave(() => !dirty.value || confirm('You have unsaved changes. Leave without saving?'))
const warn = (e: BeforeUnloadEvent) => { if (dirty.value) e.preventDefault() }
onMounted(() => window.addEventListener('beforeunload', warn)); onBeforeUnmount(() => window.removeEventListener('beforeunload', warn))
const preview = sec.page.startsWith('Services') ? '/services' : '/'
</script>
<template>
  <div v-if="sec">
    <div class="adm-head"><div><NuxtLink to="/admin/content" class="adm-muted">← Page content</NuxtLink><h1 style="margin-top:8px">{{ sec.label }}</h1><p>{{ sec.description }}</p></div>
      <div class="adm-flex"><a :href="preview" target="_blank" rel="noopener" class="adm-btn">Open page <AdminIcon n="ext" :size="15" /></a><button v-if="editable && isEdited" class="adm-btn adm-danger" @click="reset">Reset to default</button></div></div>
    <p v-if="!editable" class="adm-badge amber" style="margin-bottom:16px">Read-only: your role cannot edit content.</p>
    <p v-if="errors._" class="adm-err" role="alert">{{ errors._ }}</p>
    <div v-if="model !== null" class="adm-card"><AdminSchemaField :field="sec.field" :model-value="model" path="" :errors="errors" :readonly="!editable" bare @update:model-value="model = $event" /></div>
    <div v-if="editable" class="adm-sticky"><button class="adm-btn adm-pri" :disabled="busy || !dirty" @click="save">{{ busy ? 'Saving…' : 'Save changes' }}</button><span v-if="dirty" class="adm-muted">Unsaved changes</span></div>
  </div>
</template>
