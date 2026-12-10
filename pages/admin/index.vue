<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin-auth', title: 'Dashboard', perm: 'dashboard.read' })
const { api, me, can } = useAdmin()
const { data: d, error } = await useAsyncData('adm-dash', () => api<any>('/api/admin/dashboard'), { server: false })
const max = computed(() => Math.max(1, ...(d.value?.leads?.series || []).map((x: any) => x.n)))
const ST = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost']
const when = (s: string) => new Date(s).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const greet = computed(() => { const h = new Date().getHours(); return h < 11 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening' })
</script>
<template>
  <div>
    <div class="adm-head"><div><h1>{{ greet }}, {{ (me?.admin.name || 'there').split(' ')[0] }}.</h1><p>Here is what is happening on dijiwa.id.</p></div><a href="/" target="_blank" rel="noopener" class="adm-btn">View website <AdminIcon n="ext" :size="15" /></a></div>
    <p v-if="error" class="adm-err">Could not load the dashboard.</p>
    <template v-if="d">
      <div class="adm-cards">
        <div class="adm-card adm-kpi"><small>New leads</small><b>{{ d.leads?.byStatus.new ?? '—' }}</b><span>{{ d.leads ? d.leads.last30 + ' in the last 30 days' : 'No access' }}</span></div>
        <div class="adm-card adm-kpi"><small>Follow-ups due</small><b>{{ d.leads?.followUps ?? '—' }}</b><span>open leads past their date</span></div>
        <div class="adm-card adm-kpi"><small>Projects live</small><b>{{ d.projects.published }}</b><span>{{ d.projects.drafts }} draft{{ d.projects.drafts === 1 ? '' : 's' }}</span></div>
        <div class="adm-card adm-kpi"><small>Page sections edited</small><b>{{ d.content.customized }}/{{ d.content.total }}</b><span>others use built-in copy</span></div>
        <div v-if="d.users" class="adm-card adm-kpi"><small>Team</small><b>{{ d.users.active }}</b><span>active of {{ d.users.total }} user{{ d.users.total === 1 ? '' : 's' }}</span></div>
      </div>
      <div v-if="d.leads" class="adm-2">
        <section class="adm-card"><h2>Leads, last 14 days</h2><div class="adm-bars"><span v-for="x in d.leads.series" :key="x.d" :style="{ height: (x.n / max) * 100 + '%' }" :title="`${x.d}: ${x.n}`" /></div><p class="adm-muted" style="margin:8px 0 0;font-size:12px">{{ d.leads.series[0].d }} → {{ d.leads.series[13].d }}</p></section>
        <section class="adm-card"><h2>Pipeline</h2>
          <div v-for="s in ST" :key="s" style="margin-bottom:10px"><div class="adm-flex" style="justify-content:space-between"><span style="text-transform:capitalize">{{ s }}</span><b>{{ d.leads.byStatus[s] }}</b></div><div class="adm-bar"><i :style="{ width: (d.leads.total ? (d.leads.byStatus[s] / d.leads.total) * 100 : 0) + '%' }" /></div></div>
          <p class="adm-muted" style="font-size:12px;margin:12px 0 0">Sources: Let's Connect {{ d.leads.bySource['lets-connect'] }} · Contact {{ d.leads.bySource.contact }}</p></section>
      </div>
      <div class="adm-2">
        <section v-if="d.leads" class="adm-card"><div class="adm-flex" style="justify-content:space-between"><h2>Latest leads</h2><NuxtLink to="/admin/leads" class="adm-muted">View all →</NuxtLink></div>
          <p v-if="!d.leads.recent.length" class="adm-muted">No leads yet. They appear here as soon as someone uses the form.</p>
          <ul class="adm-list"><li v-for="l in d.leads.recent" :key="l.id"><div style="flex:1;min-width:0"><b>{{ l.name }}</b> <span class="adm-muted">· {{ l.company || l.email }}</span><br><small class="adm-muted">{{ when(l.createdAt) }} · {{ l.source === 'lets-connect' ? "Let's Connect" : 'Contact' }}</small></div><span class="adm-badge" :class="l.status === 'new' ? 'red' : l.status === 'won' ? 'green' : ''">{{ l.status }}</span></li></ul></section>
        <section class="adm-card"><h2>System</h2>
          <ul class="adm-list">
            <li><span style="flex:1">Content source</span><span class="adm-badge">{{ d.provider }}</span></li>
            <li><span style="flex:1">Maintenance mode</span><span class="adm-badge" :class="d.maintenance ? 'amber' : 'green'">{{ d.maintenance ? 'ON' : 'off' }}</span></li>
            <li><span style="flex:1">Search engine indexing</span><span class="adm-badge" :class="d.indexing ? 'green' : 'amber'">{{ d.indexing ? 'allowed' : 'blocked' }}</span></li>
          </ul>
          <template v-if="d.activity"><h2 style="margin-top:18px">Recent activity</h2><ul class="adm-list"><li v-for="a in d.activity.slice(0, 5)" :key="a.id" style="font-size:13px"><span style="flex:1"><b>{{ a.action }}</b> <span class="adm-muted">{{ a.target }} · {{ a.email }}</span></span><small class="adm-muted">{{ when(a.ts) }}</small></li></ul></template></section>
      </div>
      <div class="adm-flex"><NuxtLink v-if="can('content.write')" to="/admin/content" class="adm-btn">Edit page content</NuxtLink><NuxtLink v-if="can('projects.write')" to="/admin/projects" class="adm-btn">Manage projects</NuxtLink></div>
    </template>
  </div>
</template>
