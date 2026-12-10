<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin-auth', title: 'Activity log', perm: 'audit.read' })
const { api } = useAdmin()
const rows = ref<any[]>([]), more = ref(true), busy = ref(false)
async function load() { busy.value = true; const r = await api<any>('/api/admin/audit', { query: { offset: rows.value.length } }); rows.value.push(...r.entries); more.value = r.entries.length === 100; busy.value = false }
onMounted(load)
const when = (s: string) => new Date(s).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })
const tone = (a: string) => (a.includes('delete') || a.includes('failed') ? 'red' : a.includes('create') || a === 'login' ? 'green' : '')
</script>
<template>
  <div>
    <div class="adm-head"><div><h1>Activity log</h1><p>Who changed what, and when. Sign-ins, content edits, settings, users and leads.</p></div></div>
    <div class="adm-card adm-scroll" style="padding:4px 8px"><table class="adm-table"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Details</th></tr></thead><tbody>
      <tr v-for="r in rows" :key="r.id"><td class="adm-muted" style="white-space:nowrap">{{ when(r.ts) }}</td><td>{{ r.email || '—' }}</td><td><span class="adm-badge" :class="tone(r.action)">{{ r.action }}</span></td><td>{{ r.target }}</td><td class="adm-muted">{{ r.detail }}</td></tr>
      <tr v-if="!rows.length && !busy"><td colspan="5" class="adm-muted" style="text-align:center;padding:30px">Nothing recorded yet.</td></tr></tbody></table></div>
    <div v-if="more && rows.length" style="text-align:center;margin-top:16px"><button class="adm-btn" :disabled="busy" @click="load">Load more</button></div>
  </div>
</template>
