<script setup lang="ts">
// Rolling text: on hover every letter slides up and an identical (crimson) copy rolls in from below, staggered left → right.
// Screen readers get the plain text once; the visual letters are aria-hidden.
// `letter`: only the letter(s) under the pointer roll (long headlines); default: the whole text rolls together.
const props = defineProps<{ text: string; letter?: boolean }>()
let n = 0
const words = computed(() => { n = 0; return props.text.split(' ').map((w) => [...w].map((ch) => ({ ch, i: n++ }))) })
</script>
<template>
  <span class="roll" :class="{ 'roll-letter': letter }">
    <span class="sr-only">{{ text }}</span>
    <span aria-hidden="true">
      <template v-for="(w, wi) in words" :key="wi">
        <span class="rw"><span v-for="c in w" :key="c.i" class="rc" :style="{ '--i': c.i }"><span class="rc-a">{{ c.ch }}</span><span class="rc-b">{{ c.ch }}</span></span></span>
        <template v-if="wi < words.length - 1">{{ ' ' }}</template>
      </template>
    </span>
  </span>
</template>
<style scoped>
.roll { display: inline-block; max-width: 100%; cursor: default; --pad: 0.14em; }
.rw { display: inline-block; white-space: nowrap; }
/* the window is taller than the line box (padding) so ascenders/descenders are not clipped; negative margin keeps the layout height unchanged */
.rc { position: relative; display: inline-block; overflow: hidden; vertical-align: top; margin-block: calc(var(--pad) * -1); }
.rc-a, .rc-b { display: block; padding-block: var(--pad); transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1); transition-delay: calc(var(--i) * 28ms); will-change: transform; }
.roll-letter .rc-a, .roll-letter .rc-b { transition-delay: 0s; }
.rc-b { position: absolute; inset: 0; transform: translateY(100%); color: #e10613; }
.roll:not(.roll-letter):hover .rc-a, .roll-letter .rc:hover .rc-a, button:focus-visible .rc-a { transform: translateY(-100%); }
.roll:not(.roll-letter):hover .rc-b, .roll-letter .rc:hover .rc-b, button:focus-visible .rc-b { transform: translateY(0); }
@media (prefers-reduced-motion: reduce) {
  .rc-a, .rc-b { transition: none; }
  .rc-b { display: none; }
  .roll:not(.roll-letter):hover .rc-a, .roll-letter .rc:hover .rc-a, button:focus-visible .rc-a { transform: none; color: #e10613; }
}
</style>
