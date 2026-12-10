// v-magnetic: buttons gently follow the pointer (fine pointers only).
export default defineNuxtPlugin((nuxt) => {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  nuxt.vueApp.directive('magnetic', {
    mounted(el: HTMLElement, b: any) {
      if (!fine) return
      const k = b.value ?? 0.28
      el.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1)'
      el.addEventListener('pointermove', (e: PointerEvent) => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * k}px, ${(e.clientY - r.top - r.height / 2) * k}px)` })
      el.addEventListener('pointerleave', () => (el.style.transform = ''))
    }
  })
})
