<script setup lang="ts">
import { CONTENT_SECTIONS } from '~/data/content-schema'
definePageMeta({ layout: 'admin', middleware: 'admin-auth', title: 'Page content', perm: 'content.read' })
const { api } = useAdmin()
const { data } = await useAsyncData('adm-content', () => api<any>('/api/admin/content'), { server: false })
const pages = computed(() => { const m = new Map<string, typeof CONTENT_SECTIONS>(); for (const s of CONTENT_SECTIONS) m.set(s.page, [...(m.get(s.page) || []), s]); return [...m] })
const ago = (s: string) => new Date(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
</script>
<template>
  <div>
    <div class="adm-head"><div><h1>Page content</h1><p>Every piece of copy on the landing pages. Changes go live within about 30 seconds. Sections you have not edited use the built-in copy.</p></div></div>
    <section v-for="[page, secs] in pages" :key="page" style="margin-bottom:26px">
      <h2 class="adm-muted" style="text-transform:uppercase;letter-spacing:.08em;font-size:12px">{{ page }}</h2>
      <div class="adm-cards" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">
        <NuxtLink v-for="s in secs" :key="s.key" :to="`/admin/content/${s.key}`" class="adm-card" style="display:block;transition:border-color .2s">
          <div class="adm-flex" style="justify-content:space-between"><b>{{ s.label }}</b><span class="adm-badge" :class="data?.meta[s.key] ? 'green' : ''">{{ data?.meta[s.key] ? 'edited' : 'default' }}</span></div>
          <p class="adm-muted" style="margin:8px 0 0;font-size:13px">{{ s.description }}</p>
          <p v-if="data?.meta[s.key]" class="adm-muted" style="margin:10px 0 0;font-size:12px">Updated {{ ago(data.meta[s.key].updatedAt) }} by {{ data.meta[s.key].updatedBy }}</p>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
