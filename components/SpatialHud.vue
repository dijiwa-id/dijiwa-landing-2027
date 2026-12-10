<script setup lang="ts">
// Persistent Labs controls: one quiet pill with zoom out / zoom in / reset. No readouts, no minimap.
const spatial = useSpatial()
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 top-24 bottom-0 z-30 sm:top-32" aria-label="Canvas controls">
    <p class="absolute bottom-5 left-1/2 hidden -translate-x-1/2 text-xs tracking-wide text-alabaster/40 sm:block">Drag around, splash the water, click a card to dive in</p>
    <div class="pointer-events-auto absolute bottom-4 right-4 sm:bottom-5 sm:right-8">
      <div class="hud-pill" role="group" aria-label="Zoom and view">
        <button type="button" class="hud-btn" aria-label="Zoom out" @click="spatial.zoom(1.3)"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M3 7h8" /></svg></button>
        <button type="button" class="hud-btn" aria-label="Zoom in" @click="spatial.zoom(0.77)"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M3 7h8M7 3v8" /></svg></button>
        <span class="hud-sep" aria-hidden="true" />
        <button type="button" class="hud-btn" aria-label="Reset view" title="Reset view" @click="spatial.reset()"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7a4.5 4.5 0 1 0 1.4-3.3M2.5 2v2.8h2.8" /></svg></button>
      </div>
    </div>
    <p v-if="spatial.notice.value" class="pointer-events-none absolute right-4 top-4 max-w-xs rounded-lg border border-wire bg-obsidian-950/80 p-3 text-xs text-alabaster/60 backdrop-blur sm:right-8 sm:top-6">{{ spatial.notice.value }}</p>
  </div>
</template>

<style scoped>
.hud-pill { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border-radius: 999px; border: 1px solid rgba(255, 253, 219, 0.14); background: rgba(24, 22, 22, 0.55); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
.hud-btn { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 999px; color: rgba(255, 253, 219, 0.6); background: transparent; border: 0; cursor: pointer; transition: background 0.25s, color 0.25s; }
.hud-btn:hover { background: rgba(255, 253, 219, 0.1); color: #fffddb; }
.hud-btn:focus-visible { outline: 2px solid #e10613; outline-offset: 1px; }
.hud-sep { width: 1px; height: 14px; margin: 0 2px; background: rgba(255, 253, 219, 0.16); }
</style>
