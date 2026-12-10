<script setup lang="ts">
import type { Permission } from '~/data/rbac'
const { me, toast, can, logout, api } = useAdmin()
const route = useRoute()
const nav = ref(false)
const newLeads = ref(0)
interface Item { to: string; label: string; icon: string; perm: Permission; exact?: boolean }
const groups: { title: string; items: Item[] }[] = [
  { title: 'Overview', items: [{ to: '/admin', label: 'Dashboard', icon: 'dash', perm: 'dashboard.read', exact: true }] },
  { title: 'Content', items: [{ to: '/admin/projects', label: 'Projects', icon: 'folder', perm: 'projects.read' }, { to: '/admin/content', label: 'Page content', icon: 'doc', perm: 'content.read' }] },
  { title: 'Growth', items: [{ to: '/admin/leads', label: 'Leads', icon: 'inbox', perm: 'inquiries.read' }] },
  { title: 'Platform', items: [{ to: '/admin/settings', label: 'Settings', icon: 'cog', perm: 'settings.read' }, { to: '/admin/users', label: 'Users & roles', icon: 'users', perm: 'users.manage' }, { to: '/admin/activity', label: 'Activity log', icon: 'pulse', perm: 'audit.read' }] }
]
const visible = computed(() => groups.map((g) => ({ ...g, items: g.items.filter((i) => can(i.perm)) })).filter((g) => g.items.length))
const active = (i: Item) => (i.exact ? route.path === i.to : route.path === i.to || route.path.startsWith(i.to + '/'))
watch(() => route.fullPath, () => (nav.value = false))
async function pollLeads() { if (!can('inquiries.read')) return; try { newLeads.value = (await api('/api/admin/inquiries', { query: { limit: 1 } })).counts.byStatus.new } catch { /* ignore */ } }
watch(() => route.path, pollLeads); onMounted(pollLeads)
const initials = computed(() => (me.value?.admin.name || me.value?.admin.email || '?').split(/[\s@.]/).filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase())
useHead({ title: 'Dijiwa Studio', meta: [{ name: 'robots', content: 'noindex,nofollow' }] })
</script>
<template>
  <div class="adm">
    <template v-if="me">
      <aside class="adm-side" :class="{ open: nav }" aria-label="Admin navigation">
        <div class="adm-brand"><span class="adm-dot" />Dijiwa <em>Studio</em></div>
        <nav>
          <div v-for="g in visible" :key="g.title" class="adm-grp">
            <p>{{ g.title }}</p>
            <NuxtLink v-for="i in g.items" :key="i.to" :to="i.to" :class="{ on: active(i) }"><AdminIcon :n="i.icon" /> <span>{{ i.label }}</span><b v-if="i.to === '/admin/leads' && newLeads" class="adm-pill">{{ newLeads }}</b></NuxtLink>
          </div>
        </nav>
        <div class="adm-me">
          <NuxtLink to="/admin/account" class="adm-who"><span class="adm-av">{{ initials }}</span><span><b>{{ me.admin.name || me.admin.email }}</b><small>{{ me.admin.role }}</small></span></NuxtLink>
          <div class="adm-me-a"><a href="/" target="_blank" rel="noopener" title="Open the website"><AdminIcon n="ext" :size="16" /></a><button type="button" title="Sign out" @click="logout"><AdminIcon n="out" :size="16" /></button></div>
        </div>
      </aside>
      <div v-if="nav" class="adm-scrim" @click="nav = false" />
      <div class="adm-main">
        <header class="adm-top"><button type="button" class="adm-burger" aria-label="Open menu" @click="nav = true"><AdminIcon n="menu" /></button><span class="adm-crumb">{{ route.meta.title || 'Dashboard' }}</span></header>
        <main class="adm-page"><slot /></main>
      </div>
    </template>
    <slot v-else />
    <div v-if="toast" :key="toast.id" class="adm-toast" :class="toast.kind" role="status">{{ toast.msg }}</div>
  </div>
</template>
<style>
.adm { --bd: rgba(255, 253, 219, .12); --bg2: rgba(255, 253, 219, .035); --mut: rgba(255, 253, 219, .55); min-height: 100vh; background: #141212; color: #fffddb; font-size: 14px; display: flex; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif }
.adm a { text-decoration: none; color: inherit }
.adm-side { position: sticky; top: 0; height: 100vh; width: 248px; flex: none; display: flex; flex-direction: column; border-right: 1px solid var(--bd); background: #181616; padding: 18px 12px; z-index: 40 }
.adm-brand { font-family: 'Instrument Serif', Georgia, serif; font-size: 26px; display: flex; align-items: center; gap: 10px; padding: 4px 10px 18px } .adm-brand em { color: #E10613; font-style: normal }
.adm-dot { width: 10px; height: 10px; border-radius: 99px; background: #E10613; box-shadow: 0 0 14px #E10613 }
.adm-side nav { flex: 1; overflow: auto } .adm-grp { margin-bottom: 14px } .adm-grp p { font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--mut); padding: 6px 12px }
.adm-grp a { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 10px; color: rgba(255, 253, 219, .75); transition: background .2s, color .2s } .adm-grp a:hover { background: var(--bg2); color: #fffddb }
.adm-grp a.on { background: rgba(225, 6, 19, .14); color: #fffddb; box-shadow: inset 2px 0 0 #E10613 } .adm-pill { margin-left: auto; background: #E10613; color: #fff; border-radius: 99px; font-size: 11px; padding: 1px 7px }
.adm-me { border-top: 1px solid var(--bd); padding-top: 12px; display: flex; align-items: center; justify-content: space-between; gap: 6px } .adm-who { display: flex; align-items: center; gap: 10px; min-width: 0 } .adm-who b { display: block; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 110px } .adm-who small { color: var(--mut); text-transform: capitalize }
.adm-av { width: 34px; height: 34px; border-radius: 99px; background: #E10613; display: grid; place-items: center; font-size: 12px; font-weight: 600; flex: none }
.adm-me-a { display: flex; gap: 2px } .adm-me-a a, .adm-me-a button { padding: 7px; border-radius: 8px; color: var(--mut); background: none; border: 0; cursor: pointer } .adm-me-a a:hover, .adm-me-a button:hover { background: var(--bg2); color: #fffddb }
.adm-main { flex: 1; min-width: 0; width: 100% } .adm-top { display: none; min-height: 52px; align-items: center; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--bd); position: sticky; top: 0; background: #141212; z-index: 30 } .adm-burger { background: none; border: 0; color: inherit; cursor: pointer }
.adm-page { width: 100%; max-width: none; margin: 0; padding: 32px clamp(16px, 2.5vw, 40px) 80px } .adm-scrim { position: fixed; inset: 0; background: rgba(0, 0, 0, .6); z-index: 35 }
@media (max-width: 900px) { .adm-side { position: fixed; left: 0; top: 0; transform: translateX(-100%); transition: transform .3s; box-shadow: 0 0 60px rgba(0, 0, 0, .6) } .adm-side.open { transform: none } .adm-top { display: flex } .adm-page { padding: 20px 14px 70px } .adm h1 { font-size: 32px } }
@media (max-width: 1280px) { .adm-side { width: 220px } }
@media (max-width: 600px) { .adm-cards { grid-template-columns: 1fr 1fr } .adm-kpi b { font-size: 34px } .adm-head { align-items: flex-start } .adm-head > div:last-child, .adm-head > .adm-btn { width: 100% } .adm-grid { grid-template-columns: 1fr } .adm-card { padding: 16px; border-radius: 14px } .adm-toast { left: 12px; right: 12px; max-width: none } .adm-modal > div { padding: 18px } .adm-input, .adm-btn { min-height: 42px } .adm-table th, .adm-table td { padding: 10px 8px } .adm-sticky { position: fixed; left: 0; right: 0; bottom: 0; margin: 0; padding: 12px 14px; background: #141212; border-top: 1px solid var(--bd); z-index: 25 } }
@media (min-width: 1700px) { .adm-cards { grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)) } }
.adm h1 { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; font-size: 40px; line-height: 1.05; margin: 0 } .adm h2 { font-size: 15px; font-weight: 600; margin: 0 0 12px }
.adm-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 14px; margin-bottom: 26px } .adm-head p { color: var(--mut); margin: 6px 0 0; max-width: 60ch }
.adm-card { border: 1px solid var(--bd); border-radius: 16px; background: var(--bg2); padding: 20px } .adm-cards { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); margin-bottom: 14px }
.adm-kpi small { color: var(--mut); display: block } .adm-kpi b { font-family: 'Instrument Serif', Georgia, serif; font-weight: 400; font-size: 44px; line-height: 1.1; display: block; margin-top: 4px } .adm-kpi span { color: var(--mut); font-size: 12px }
.adm-2 { display: grid; gap: 14px; grid-template-columns: 1fr 1fr; margin-bottom: 14px } @media (max-width: 900px) { .adm-2 { grid-template-columns: 1fr } }
.adm-btn { display: inline-flex; align-items: center; gap: 7px; border: 1px solid var(--bd); background: transparent; color: inherit; border-radius: 10px; padding: 9px 14px; cursor: pointer; font: inherit; transition: background .2s, border-color .2s } .adm-btn:hover { background: var(--bg2); border-color: rgba(255, 253, 219, .3) }
.adm-btn:disabled { opacity: .45; cursor: not-allowed } .adm-pri { background: #E10613; border-color: #E10613; color: #fff } .adm-pri:hover { background: #c40510; border-color: #c40510 } .adm-danger { color: #ff7a82; border-color: rgba(255, 122, 130, .35) } .adm-danger:hover { background: rgba(255, 122, 130, .1) } .adm-sm { padding: 6px 10px; font-size: 12.5px }
.adm-input { width: 100%; background: rgba(0, 0, 0, .25); border: 1px solid var(--bd); border-radius: 10px; color: inherit; padding: 9px 12px; font: inherit; margin-top: 5px } .adm-input:focus { outline: 2px solid rgba(225, 6, 19, .55); outline-offset: 1px } select.adm-input option { color: #181616 } textarea.adm-input { resize: vertical }
.adm-lbl { display: block; font-size: 12.5px; color: var(--mut); margin: 0 0 4px } .adm-req { color: #E10613 } .adm-help { display: block; color: var(--mut); font-size: 12px; margin-top: 4px } .adm-count { opacity: .7 } .adm-err { color: #ff7a82; font-size: 12.5px; margin: 5px 0 0 }
.adm-grid { display: grid; gap: 14px 16px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)) } .adm-full { grid-column: 1 / -1 } .adm-sub { font-weight: 600; margin: 4px 0 10px }
.adm-row { display: flex; gap: 6px; align-items: center; margin-bottom: 6px } .adm-row .adm-input { margin-top: 0 } .adm-ico { background: none; border: 1px solid transparent; color: var(--mut); border-radius: 8px; padding: 6px; cursor: pointer } .adm-ico:hover { background: var(--bg2); color: #fffddb }
.adm-item { border: 1px solid var(--bd); border-radius: 12px; margin-bottom: 8px; background: rgba(0, 0, 0, .12) } .adm-item-h { display: flex; align-items: center; justify-content: space-between; padding: 4px 6px 4px 12px } .adm-item-t { flex: 1; text-align: left; background: none; border: 0; color: inherit; padding: 9px 0; cursor: pointer; display: flex; gap: 8px; align-items: center; font: inherit } .adm-item-b { padding: 4px 14px 16px; border-top: 1px solid var(--bd) } .adm-acts { display: flex }
.adm-switch { display: flex; gap: 12px; align-items: flex-start; cursor: pointer } .adm-switch input { position: absolute; opacity: 0 } .adm-track { width: 38px; height: 22px; border-radius: 99px; background: rgba(255, 253, 219, .18); position: relative; flex: none; transition: background .2s } .adm-track::after { content: ''; position: absolute; left: 3px; top: 3px; width: 16px; height: 16px; border-radius: 99px; background: #fffddb; transition: transform .2s } .adm-switch input:checked + .adm-track { background: #E10613 } .adm-switch input:checked + .adm-track::after { transform: translateX(16px) } .adm-switch input:focus-visible + .adm-track { outline: 2px solid #E10613; outline-offset: 2px }
.adm-badge { display: inline-block; border-radius: 99px; padding: 2px 9px; font-size: 11.5px; border: 1px solid var(--bd); color: var(--mut); text-transform: capitalize; white-space: nowrap } .adm-badge.red { color: #ff8b92; border-color: rgba(255, 122, 130, .4); background: rgba(225, 6, 19, .1) } .adm-badge.green { color: #7be0a4; border-color: rgba(123, 224, 164, .35); background: rgba(123, 224, 164, .08) } .adm-badge.amber { color: #ffc46b; border-color: rgba(255, 196, 107, .35); background: rgba(255, 196, 107, .08) }
.adm-table { width: 100%; min-width: 560px; border-collapse: collapse } .adm-table th { text-align: left; font-weight: 500; color: var(--mut); font-size: 12px; padding: 10px 12px; border-bottom: 1px solid var(--bd) } .adm-table td { padding: 12px; border-bottom: 1px solid var(--bd); vertical-align: middle } .adm-table tr:last-child td { border-bottom: 0 } .adm-scroll { overflow-x: auto }
.adm-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 18px } .adm-tab { border: 1px solid var(--bd); background: none; color: var(--mut); padding: 7px 14px; border-radius: 99px; cursor: pointer; font: inherit; display: inline-flex; gap: 6px; align-items: center } .adm-tab:hover { color: #fffddb } .adm-tab.on { background: #fffddb; color: #181616; border-color: #fffddb }
.adm-toast { position: fixed; right: 20px; bottom: 20px; z-index: 100; background: #1f1c1c; border: 1px solid var(--bd); border-left: 3px solid #7be0a4; border-radius: 12px; padding: 12px 16px; box-shadow: 0 12px 40px rgba(0, 0, 0, .5); max-width: 360px } .adm-toast.err { border-left-color: #E10613 }
.adm-bars { display: flex; align-items: flex-end; gap: 6px; height: 110px } .adm-bars span { flex: 1; background: rgba(225, 6, 19, .75); border-radius: 4px 4px 0 0; min-height: 3px; position: relative } .adm-bars span:hover { background: #E10613 }
.adm-bar { height: 8px; border-radius: 99px; background: rgba(255, 253, 219, .08); overflow: hidden } .adm-bar i { display: block; height: 100%; background: #E10613; border-radius: 99px }
.adm-modal { position: fixed; inset: 0; background: rgba(0, 0, 0, .65); display: grid; place-items: center; z-index: 80; padding: 16px } .adm-modal > div { background: #1c1a1a; border: 1px solid var(--bd); border-radius: 18px; padding: 24px; width: 100%; max-width: 480px; max-height: 92vh; overflow: auto }
.adm-muted { color: var(--mut) } .adm-flex { display: flex; gap: 10px; flex-wrap: wrap; align-items: center } .adm-list > li { display: flex; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--bd) } .adm-list > li:last-child { border: 0 }
.adm-sticky { position: sticky; bottom: 0; background: linear-gradient(to top, #141212 70%, transparent); padding: 16px 0 6px; margin-top: 18px; display: flex; gap: 10px; align-items: center }
</style>
