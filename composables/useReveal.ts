// Scroll-reveal via IntersectionObserver (progressive enhancement: content visible without JS).
export function useReveal() {
  onMounted(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    document.documentElement.classList.add('js-reveal')
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target) } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })
    const scan = () => document.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => io.observe(el))
    scan(); nextTick(scan); setTimeout(scan, 400)
    onBeforeUnmount(() => { io.disconnect(); document.documentElement.classList.remove('js-reveal') })
  })
}
