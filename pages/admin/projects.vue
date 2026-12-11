<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin-auth', title: 'Projects', perm: 'projects.read' })
const { api, can, notify, errMsg, errFields } = useAdmin()
const editable = computed(() => can('projects.write'))
const data = ref<any>({ categories: [], projects: [] }), form = ref<any>(null), errors = ref<Record<string, string>>({}), busy = ref(false), q = ref(''), st = ref('all')
const load = async () => { data.value = await api('/api/admin/projects') }
onMounted(load)
const list = computed(() => data.value.projects.filter((p: any) => (st.value === 'all' || p.status === st.value) && (!q.value || (p.title + p.clientName).toLowerCase().includes(q.value.toLowerCase()))))
const blank = () => ({ id: null, title: '', slug: '', clientName: '', releaseYear: new Date().getFullYear(), featuredOrder: '', categorySlug: data.value.categories[0]?.slug || '', status: 'draft', servicesText: '', accentColor: '#E10613', motif: 'grid',
  spatialConfig: { posX: 0, posY: 0, posZ: 0, cardAspectRatio: '16:9', cardScale: 1 }, canvasMedia: { thumbnailFallbackWebp: '', gallery: [] }, headline: '', executiveSummary: '', clientImpactMetric: '', liveProjectUrl: '', deliverablesText: '', quote: '' })
function edit(p?: any) {
  errors.value = {}
  if (!p) { form.value = blank(); return }
  const b = p.caseStudy?.modularBlocks || []
  form.value = { id: p.dbId, title: p.title, slug: p.slug, clientName: p.clientName, releaseYear: p.releaseYear, featuredOrder: p.featuredOrder ?? '', categorySlug: p.industryCategory.slug, status: p.status, servicesText: (p.services || []).join(', '),
    accentColor: p.accentColor, motif: p.motif, spatialConfig: { ...p.spatialConfig }, canvasMedia: { ...p.canvasMedia, gallery: [...(p.canvasMedia?.gallery || [])] }, headline: p.caseStudy?.headline || '', executiveSummary: p.caseStudy?.executiveSummary || '',
    clientImpactMetric: p.caseStudy?.clientImpactMetric || '', liveProjectUrl: p.caseStudy?.liveProjectUrl || '', deliverablesText: (b.find((x: any) => x.type === 'DeliverablesList')?.items || []).join('\n'), quote: b.find((x: any) => x.type === 'Quote')?.text || '' }
}
const payload = () => { const f = form.value; return { title: f.title, slug: f.slug, clientName: f.clientName, releaseYear: f.releaseYear, featuredOrder: f.featuredOrder, categorySlug: f.categorySlug, status: f.status,
  services: f.servicesText.split(',').map((s: string) => s.trim()).filter(Boolean), accentColor: f.accentColor, motif: f.motif, spatialConfig: f.spatialConfig, canvasMedia: f.canvasMedia,
  caseStudy: { headline: f.headline, executiveSummary: f.executiveSummary, clientImpactMetric: f.clientImpactMetric, liveProjectUrl: f.liveProjectUrl }, deliverables: f.deliverablesText.split('\n'), quote: f.quote } }
async function save() {
  busy.value = true; errors.value = {}
  try { const f = form.value; await api(f.id ? `/api/admin/projects/${f.id}` : '/api/admin/projects', { method: f.id ? 'PUT' : 'POST', body: payload() }); notify('Project saved.'); form.value = null; await load() }
  catch (e: any) { errors.value = errFields(e); notify(errMsg(e, 'Could not save.'), 'err') } finally { busy.value = false }
}
async function remove(p: any) { if (!confirm(`Delete "${p.title}"? This cannot be undone.`)) return; try { await api(`/api/admin/projects/${p.dbId}`, { method: 'DELETE' }); notify('Deleted.'); await load() } catch (e: any) { notify(errMsg(e), 'err') } }
async function toggle(p: any) { edit(p); form.value.status = p.status === 'published' ? 'draft' : 'published'; await save() }
async function uploadGallery(ev: Event) {
  const input = ev.target as HTMLInputElement, files = [...(input.files || [])]; input.value = ''
  const g: string[] = form.value.canvasMedia.gallery
  for (const file of files.slice(0, 3 - g.length)) {
    const fd = new FormData(); fd.append('file', file); notify('Uploading…')
    try { const r: any = await api('/api/admin/media', { method: 'POST', body: fd }); g.push(r.url); notify('Image added.') } catch (e: any) { notify(errMsg(e, 'Upload failed.'), 'err') }
  }
}
async function upload(ev: Event) {
  const file = (ev.target as HTMLInputElement).files?.[0]; if (!file) return
  const fd = new FormData(); fd.append('file', file); notify('Uploading…')
  try { const r: any = await api('/api/admin/media', { method: 'POST', body: fd }); form.value.canvasMedia.thumbnailFallbackWebp = r.url; notify('Image uploaded.') } catch (e: any) { notify(errMsg(e, 'Upload failed.'), 'err') }
}
</script>
<template>
  <div>
    <div class="adm-head"><div><h1>Projects</h1><p>Portfolio items shown in Selected work, the Labs canvas and case-study pages.</p></div><button v-if="editable && !form" class="adm-btn adm-pri" @click="edit()"><AdminIcon n="plus" :size="15" /> New project</button></div>
    <template v-if="!form">
      <div class="adm-flex" style="margin-bottom:16px"><input v-model="q" class="adm-input" style="max-width:280px;margin:0" placeholder="Search projects…" aria-label="Search projects"><button v-for="s in ['all', 'published', 'draft']" :key="s" class="adm-tab" :class="{ on: st === s }" @click="st = s">{{ s }}</button></div>
      <div class="adm-card adm-scroll" style="padding:4px 8px"><table class="adm-table"><thead><tr><th /><th>Project</th><th>Category</th><th>Year</th><th>Status</th><th /></tr></thead><tbody>
        <tr v-for="p in list" :key="p.dbId"><td style="width:92px"><img :src="p.canvasMedia.thumbnailFallbackWebp" alt="" width="80" height="48" loading="lazy" style="width:80px;height:48px;object-fit:cover;border-radius:8px"></td>
          <td><b>{{ p.title.split(' — ')[0] }}</b><br><small class="adm-muted">/projects/{{ p.slug }}</small></td><td class="adm-muted">{{ p.industryCategory.label }}</td><td class="adm-muted">{{ p.releaseYear }}</td>
          <td><span class="adm-badge" :class="p.status === 'published' ? 'green' : 'amber'">{{ p.status }}</span></td>
          <td style="text-align:right;white-space:nowrap"><template v-if="editable"><button class="adm-btn adm-sm" @click="edit(p)">Edit</button> <button class="adm-btn adm-sm" @click="toggle(p)">{{ p.status === 'published' ? 'Unpublish' : 'Publish' }}</button> <button class="adm-btn adm-sm adm-danger" aria-label="Delete" @click="remove(p)"><AdminIcon n="trash" :size="14" /></button></template><a v-else :href="`/projects/${p.slug}`" target="_blank" class="adm-btn adm-sm">View</a></td></tr>
        <tr v-if="!list.length"><td colspan="6" class="adm-muted" style="text-align:center;padding:30px">No projects match.</td></tr></tbody></table></div>
    </template>
    <form v-else class="adm-card" @submit.prevent="save">
      <h2>{{ form.id ? 'Edit project' : 'New project' }}</h2>
      <div class="adm-grid">
        <label class="adm-lbl">Title <span class="adm-req">*</span><input v-model="form.title" class="adm-input" required><span class="adm-err">{{ errors.title }}</span></label>
        <label class="adm-lbl">Slug (URL) <span class="adm-req">*</span><input v-model="form.slug" class="adm-input" required><span class="adm-err">{{ errors.slug }}</span></label>
        <label class="adm-lbl">Client<input v-model="form.clientName" class="adm-input"></label>
        <label class="adm-lbl">Year<input v-model.number="form.releaseYear" type="number" class="adm-input"><span class="adm-err">{{ errors.releaseYear }}</span></label>
        <label class="adm-lbl">Category<select v-model="form.categorySlug" class="adm-input"><option v-for="c in data.categories" :key="c.slug" :value="c.slug">{{ c.label }}</option></select><span class="adm-err">{{ errors.categorySlug }}</span></label>
        <label class="adm-lbl">Order (lower = earlier)<input v-model="form.featuredOrder" type="number" class="adm-input"></label>
        <label class="adm-lbl">Status<select v-model="form.status" class="adm-input"><option value="published">Published</option><option value="draft">Draft (hidden)</option></select></label>
        <label class="adm-lbl">Labs card ratio<select v-model="form.spatialConfig.cardAspectRatio" class="adm-input"><option v-for="a in ['16:9', '4:5', '1:1']" :key="a">{{ a }}</option></select></label>
        <label class="adm-lbl adm-full">Services (comma separated)<input v-model="form.servicesText" class="adm-input"></label>
        <div class="adm-full"><p class="adm-lbl">Thumbnail <span class="adm-req">*</span></p><div class="adm-flex"><img v-if="form.canvasMedia.thumbnailFallbackWebp" :src="form.canvasMedia.thumbnailFallbackWebp" alt="" style="height:70px;border-radius:10px"><input type="file" accept="image/png,image/jpeg,image/webp" @change="upload"></div><span class="adm-err">{{ errors.thumbnail }}</span><small class="adm-help">JPG, PNG or WebP up to 10 MB. Converted to WebP automatically.</small></div>
        <div class="adm-full"><p class="adm-lbl">Gallery <small class="adm-help" style="display:inline">(up to 3 extra images — with the thumbnail they form the 4-tile bento on /labs)</small></p>
          <div class="adm-flex" style="flex-wrap:wrap;gap:10px">
            <div v-for="(g, i) in form.canvasMedia.gallery" :key="g" style="position:relative"><video v-if="/\.(mp4|webm)$/i.test(g)" :src="g" muted style="height:70px;border-radius:10px" /><img v-else :src="g" alt="" style="height:70px;border-radius:10px"><button type="button" class="adm-btn" style="position:absolute;top:2px;right:2px;padding:0 6px" :aria-label="`Remove gallery image ${i + 1}`" @click="form.canvasMedia.gallery.splice(i, 1)">×</button></div>
            <input v-if="form.canvasMedia.gallery.length < 3" type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,video/mp4" @change="uploadGallery">
          </div><small class="adm-help">JPG, PNG, WebP, animated GIF (kept animated) or H.264 MP4, up to 10 MB each. Images are converted to WebP automatically.</small></div>
        <label class="adm-lbl adm-full">Headline <span class="adm-req">*</span><input v-model="form.headline" class="adm-input"><span class="adm-err">{{ errors.headline }}</span></label>
        <label class="adm-lbl adm-full">Summary <span class="adm-req">*</span><textarea v-model="form.executiveSummary" rows="4" class="adm-input" /><span class="adm-err">{{ errors.executiveSummary }}</span></label>
        <label class="adm-lbl">Impact metric<input v-model="form.clientImpactMetric" class="adm-input"></label>
        <label class="adm-lbl">Live URL<input v-model="form.liveProjectUrl" class="adm-input" placeholder="https://"><span class="adm-err">{{ errors.liveProjectUrl }}</span></label>
        <label class="adm-lbl">Deliverables (one per line)<textarea v-model="form.deliverablesText" rows="4" class="adm-input" /></label>
        <label class="adm-lbl">Quote<textarea v-model="form.quote" rows="4" class="adm-input" /></label>
      </div>
      <div class="adm-sticky"><button class="adm-btn adm-pri" :disabled="busy || !editable">{{ busy ? 'Saving…' : 'Save project' }}</button><button type="button" class="adm-btn" @click="form = null">Cancel</button></div>
    </form>
  </div>
</template>
