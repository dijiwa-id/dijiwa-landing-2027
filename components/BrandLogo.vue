<script setup lang="ts">
// Inline Dijiwa logo with an artsy hover: the vertex mark bursts into its facets and reassembles,
// letters ripple upward in sequence, and a crimson vertex line draws itself under the wordmark.
const letters = [
  { d: 'M68.8,9c-1.8-0.9-4-1.4-6.4-1.4h-8.8l5.7,4.8h2.7c2.2,0,3.8,0.6,5,1.8s1.8,2.8,1.8,5s-0.6,3.8-1.8,5c-1.2,1.1-2.8,1.8-5,1.8h-2.7V12.4h-5.7v18.5h8.8c2.4,0,4.6-0.5,6.4-1.4c1.9-0.9,3.3-2.4,4.2-4.1c1-1.8,1.5-3.8,1.5-6s-0.5-4.3-1.5-6.1C72,11.4,70.6,10,68.8,9z' },
  { r: [79.7, 12.3, 5.7, 18.5] },
  { d: 'M91.3,39.7c1.7-0.1,3-0.7,4-1.5c1.1-1,1.7-2.6,1.7-4.9V12.3h-5.7V39.7z' },
  { r: [102.9, 12.3, 5.7, 18.5] },
  { p: '133.2,22.9 130.1,12.3 124,12.3 120.9,22.9 118.3,12.3 112.6,12.3 117.6,30.9 123.8,30.9 126.9,19.7 129.8,30.9 136.1,30.9 141.1,12.3 135.7,12.3' },
  { d: 'M157.9,12.1V17v9.1h-4.3l0,0c-1-0.1-1.9-0.5-2.6-1.2c-0.8-0.8-1.2-2-1.2-3.4c0-1.4,0.4-2.5,1.2-3.3c0.8-0.8,1.6-1.1,2.6-1.2c0.1,0,0.2,0,0.3,0h4.1l-5.7-4.9l0,0c-0.2,0-0.3,0-0.5,0c-1.3,0.1-2.6,0.5-3.7,1.1c-1.2,0.8-2.3,1.9-2.9,3.3c-0.8,1.4-1,3.1-1,5s0.4,3.6,1,5c0.8,1.4,1.7,2.5,2.9,3.4c1.1,0.8,2.4,1.1,3.7,1.1l0,0h11.8V12.1H157.9z' }
]
</script>

<template>
  <svg class="brand-logo block h-auto overflow-visible" viewBox="0 -4 177.7 51" role="img" aria-label="Dijiwa" xmlns="http://www.w3.org/2000/svg">
    <g class="mark" fill="#DB2C2B">
      <polygon class="f f1" points="27.7,0 17.3,0 33.1,21.4 17.3,43.1 27.6,43.1 43.5,21.4" />
      <polygon class="f f2" points="22.3,36.3 11.9,36.3 1.3,21.9 6.5,14.9" />
      <polygon class="f f3" points="18.3,12.5 22.1,17.8 11.8,17.8 8,12.6 12,7 22.4,7" />
    </g>
    <g fill="#FDFEFF">
      <g v-for="(l, i) in letters" :key="i" class="lg-ch" :style="{ '--i': i }">
        <rect v-if="l.r" :x="l.r[0]" :y="l.r[1]" :width="l.r[2]" :height="l.r[3]" />
        <polygon v-else-if="l.p" :points="l.p" />
        <path v-else :d="l.d" />
      </g>
      <g class="lg-ch" style="--i: 6">
        <path d="M170.6,26.1v5h-1.2v-5H170.6z" /><path d="M175.1,26.4c0.4,0.2,0.7,0.5,0.9,0.8s0.3,0.8,0.3,1.3c0,0.5-0.1,0.9-0.3,1.3c-0.2,0.4-0.6,0.7-0.9,0.8c-0.4,0.2-0.8,0.3-1.4,0.3h-1.9v-5h1.9C174.2,26.1,174.7,26.2,175.1,26.4z M174.7,29.7c0.3-0.3,0.4-0.6,0.4-1c0-0.5-0.1-0.8-0.4-1c-0.3-0.3-0.7-0.4-1-0.4h-0.6V30h0.6C174.1,30,174.4,30,174.7,29.7z" /><circle cx="166.7" cy="30.1" r="0.9" />
      </g>
    </g>
    <!-- vertex line that draws itself on hover -->
    <g class="vline" stroke="#DB2C2B" fill="#DB2C2B">
      <line x1="54" y1="44" x2="171" y2="44" pathLength="1" />
      <circle cx="54" cy="44" r="1.6" stroke="none" /><circle cx="112" cy="44" r="1.1" stroke="none" /><circle cx="171" cy="44" r="1.6" stroke="none" />
    </g>
  </svg>
</template>

<style scoped>
.brand-logo { --ease: cubic-bezier(0.22, 1, 0.36, 1); shape-rendering: geometricPrecision; text-rendering: geometricPrecision; -webkit-font-smoothing: antialiased; backface-visibility: hidden; }
/* transform-box keeps every glyph/facet pivoting on its own centre; transforms exist ONLY while hovering, so the resting logo is a plain crisp vector (no leftover compositing layers) */
.f, .lg-ch { transform-box: fill-box; transform-origin: center; }
.f { transition: transform 0.6s var(--ease); }
/* facets slide apart along their own axis (no rotation: rotating tiny shapes shimmers) and re-seat on leave */
a:hover .f1, .brand-logo:hover .f1 { transform: translate3d(2.6px, 0, 0); }
a:hover .f2, .brand-logo:hover .f2 { transform: translate3d(-2.2px, 2.2px, 0); }
a:hover .f3, .brand-logo:hover .f3 { transform: translate3d(-2.2px, -2.2px, 0); }
/* letters ripple left→right: a soft lift and settle. fill-mode `backwards` (not `both`) so nothing stays promoted after the wave */
a:hover .lg-ch, .brand-logo:hover .lg-ch { animation: logo-wave 0.8s var(--ease) calc(var(--i) * 45ms) backwards; }
@keyframes logo-wave { 0% { transform: translate3d(0, 0, 0); } 40% { transform: translate3d(0, -3px, 0); fill: #ff6258; } 100% { transform: translate3d(0, 0, 0); } }
/* vertex line: constant 1px hairline regardless of logo size, draws itself in */
.vline line { vector-effect: non-scaling-stroke; stroke-width: 1px; stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset 0.8s var(--ease); }
.vline circle { opacity: 0; transform-box: fill-box; transform-origin: center; transform: scale(0); transition: transform 0.45s var(--ease), opacity 0.3s; }
a:hover .vline line, .brand-logo:hover .vline line { stroke-dashoffset: 0; }
a:hover .vline circle, .brand-logo:hover .vline circle { opacity: 1; transform: scale(1); }
a:hover .vline circle:nth-of-type(2), .brand-logo:hover .vline circle:nth-of-type(2) { transition-delay: 0.25s; }
a:hover .vline circle:nth-of-type(3), .brand-logo:hover .vline circle:nth-of-type(3) { transition-delay: 0.5s; }
@media (prefers-reduced-motion: reduce) { .f, .vline line, .vline circle { transition: none; } a:hover .lg-ch, .brand-logo:hover .lg-ch { animation: none; } }
</style>
