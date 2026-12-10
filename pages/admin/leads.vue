<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin-auth', title: 'Leads', perm: 'inquiries.read' })
const { api, can, notify, errMsg } = useAdmin()
const canEdit = computed(() => can('inquiries.write')), canDelete = computed(() => can('inquiries.delete'))
const res = ref<any>({ leads: [], counts: { total: 0, byStatus: {}, bySource: {} }, assignees: [], statuses: [] })
const f = reactive({ status: '', source: '', q: '', assignedTo: '' }), sel = ref<any>(null), notes = ref(''), busy = ref(false)
async function load() { res.value = await api('/api/admin/inquiries', { query: { ...f } }); if (sel.value) sel.value = res.value.leads.find((l: any) => l.id === sel.value.id) || null; if (sel.value) notes.value = sel.value.notes }
onMounted(load)
let t: any; watch(() => f.q, () => { clearTimeout(t); t = setTimeout(load, 300) }); watch(() => [f.status, f.source, f.assignedTo], load)
const pick = (l: any) => { sel.value = l; notes.value = l.notes }
const when = (s: string) => new Date(s).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const srcLabel = (s: string) => (s === 'lets-connect' ? "Let's Connect" : 'Contact')
const overdue = (l: any) => l.followUp && l.followUp <= new Date().toISOString().slice(0, 10) && !['won', 'lost', 'archived'].includes(l.status)
async function patch(body: any) { if (!sel.value) return; busy.value = true; try { await api(`/api/admin/inquiries/${sel.value.id}`, { method: 'PATCH', body }); await load(); notify('Saved.') } catch (e: any) { notify(errMsg(e), 'err') } finally { busy.value = false } }
async function del() { if (!sel.value || !confirm(`Permanently delete the lead from ${sel.value.name}?`)) return; try { await api(`/api/admin/inquiries/${sel.value.id}`, { method: 'DELETE' }); sel.value = null; await load(); notify('Lead deleted.') } catch (e: any) { notify(errMsg(e), 'err') } }
const exportUrl = computed(() => '/api/admin/inquiries/export?' + new URLSearchParams(Object.entries(f).filter(([k, v]) => v && k !== 'assignedTo') as any))
const tone = (s: string) => (s === 'new' ? 'red' : s === 'won' ? 'green' : s === 'lost' || s === 'archived' ? '' : 'amber')
</script>
<template>
  <div>
    <div class="adm-head"><div><h1>Leads</h1><p>Everyone who used the Let's Connect or Contact form, stored here the moment they hit send.</p></div><a :href="exportUrl" class="adm-btn"><AdminIcon n="dl" :size="15" /> Export CSV</a></div>
    <div class="adm-tabs"><button class="adm-tab" :class="{ on: !f.status }" @click="f.status = ''">All <b>{{ res.counts.total }}</b></button><button v-for="s in res.statuses" :key="s" class="adm-tab" :class="{ on: f.status === s }" @click="f.status = s" style="text-transform:capitalize">{{ s }} <b>{{ res.counts.byStatus[s] ?? 0 }}</b></button></div>
    <div class="adm-flex" style="margin-bottom:16px"><input v-model="f.q" class="adm-input" style="max-width:260px;margin:0" placeholder="Search name, email, message…" aria-label="Search leads">
      <select v-model="f.source" class="adm-input" style="width:auto;margin:0" aria-label="Form source"><option value="">All forms</option><option value="lets-connect">Let's Connect ({{ res.counts.bySource['lets-connect'] ?? 0 }})</option><option value="contact">Contact ({{ res.counts.bySource.contact ?? 0 }})</option></select>
      <select v-model="f.assignedTo" class="adm-input" style="width:auto;margin:0" aria-label="Owner"><option value="">Anyone</option><option value="none">Unassigned</option><option v-for="a in res.assignees" :key="a.id" :value="a.id">{{ a.name }}</option></select></div>
    <div style="display:grid;gap:14px;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);align-items:start" class="adm-split">
      <div class="adm-card" style="padding:4px 12px"><p v-if="!res.leads.length" class="adm-muted" style="padding:28px;text-align:center">No leads match. New form submissions appear here.</p>
        <ul class="adm-list"><li v-for="l in res.leads" :key="l.id" style="cursor:pointer;border-radius:10px;padding:12px 8px" :style="sel?.id === l.id ? 'background:rgba(225,6,19,.1)' : ''" tabindex="0" @click="pick(l)" @keydown.enter="pick(l)">
          <div style="flex:1;min-width:0"><b>{{ l.name }}</b> <span class="adm-muted">{{ l.company }}</span><br><span class="adm-muted" style="font-size:13px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ l.message }}</span><small class="adm-muted">{{ when(l.createdAt) }} · {{ srcLabel(l.source) }}<template v-if="overdue(l)"> · <span style="color:#ffc46b">follow-up due</span></template></small></div>
          <span class="adm-badge" :class="tone(l.status)">{{ l.status }}</span></li></ul></div>
      <div v-if="sel" class="adm-card">
        <div class="adm-flex" style="justify-content:space-between;align-items:flex-start"><div><h2 style="font-size:22px;margin:0">{{ sel.name }}</h2><a :href="`mailto:${sel.email}`" style="color:#ff8b92">{{ sel.email }}</a><span v-if="sel.company" class="adm-muted"> · {{ sel.company }}</span></div><span class="adm-badge">{{ srcLabel(sel.source) }}</span></div>
        <p class="adm-muted" style="font-size:12.5px;margin:6px 0 14px">Received {{ when(sel.createdAt) }}<template v-if="sel.page"> on {{ sel.page }}</template> · {{ sel.delivered ? 'forwarded to webhook' : 'stored only' }}</p>
        <div class="adm-flex" style="margin-bottom:12px"><span v-for="s in sel.services" :key="s" class="adm-badge">{{ s }}</span><span class="adm-badge amber">{{ sel.budget }}</span></div>
        <p style="white-space:pre-wrap;background:rgba(0,0,0,.2);border-radius:12px;padding:14px;margin:0 0 16px">{{ sel.message }}</p>
        <div class="adm-grid" style="margin-bottom:14px">
          <label class="adm-lbl">Status<select class="adm-input" :value="sel.status" :disabled="!canEdit || busy" @change="patch({ status: ($event.target as HTMLSelectElement).value })"><option v-for="s in res.statuses" :key="s" :value="s">{{ s }}</option></select></label>
          <label class="adm-lbl">Owner<select class="adm-input" :value="sel.assignedTo ?? ''" :disabled="!canEdit || busy" @change="patch({ assignedTo: ($event.target as HTMLSelectElement).value || null })"><option value="">Unassigned</option><option v-for="a in res.assignees" :key="a.id" :value="a.id">{{ a.name }}</option></select></label>
          <label class="adm-lbl">Follow-up date<input type="date" class="adm-input" :value="sel.followUp || ''" :disabled="!canEdit || busy" @change="patch({ followUp: ($event.target as HTMLInputElement).value || null })"></label></div>
        <label class="adm-lbl">Internal notes<textarea v-model="notes" rows="4" class="adm-input" :readonly="!canEdit" placeholder="Call notes, quote sent, next steps…" /></label>
        <div class="adm-flex" style="margin-top:14px"><button v-if="canEdit" class="adm-btn adm-pri" :disabled="busy || notes === sel.notes" @click="patch({ notes })">Save notes</button><a :href="`mailto:${sel.email}?subject=${encodeURIComponent('Re: your project inquiry — Dijiwa')}`" class="adm-btn">Reply by email</a><button v-if="canDelete" class="adm-btn adm-danger" style="margin-left:auto" @click="del"><AdminIcon n="trash" :size="14" /> Delete</button></div>
      </div>
      <div v-else class="adm-card adm-muted" style="text-align:center;padding:50px 20px">Select a lead to see the details, update its status and add notes.</div>
    </div>
  </div>
</template>
<style>@media (max-width: 1100px) { .adm-split { grid-template-columns: 1fr !important } }</style>
