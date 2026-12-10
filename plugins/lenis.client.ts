// Lenis smooth scrolling (same library griflan.com ships). Disabled for reduced-motion and on the /labs canvas.
import Lenis from 'lenis'
export default defineNuxtPlugin((nuxt) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const lenis = new Lenis({ lerp: 0.09, smoothWheel: true, anchors: { offset: -80 } })
  let raf = 0
  const loop = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(loop) }
  raf = requestAnimationFrame(loop)
  nuxt.hook('page:finish', () => { lenis.resize(); if (location.pathname === '/labs') lenis.stop(); else lenis.start() })
  nuxt.hook('page:start', () => lenis.scrollTo(0, { immediate: true }))
  return { provide: { lenis } }
})
