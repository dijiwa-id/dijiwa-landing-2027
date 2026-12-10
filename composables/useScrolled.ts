// Robust "has the page scrolled?" flag: window + capture listener (any scroller) + Lenis + light polling fallback.
export function useScrolled(threshold = 80) {
  const scrolled = ref(false)
  onMounted(() => {
    const read = () => (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0)
    const f = () => { scrolled.value = read() > threshold }
    f()
    window.addEventListener('scroll', f, { passive: true })
    document.addEventListener('scroll', f, { passive: true, capture: true })
    const lenis = (useNuxtApp() as any).$lenis
    lenis?.on?.('scroll', f)
    const poll = setInterval(f, 150)
    onBeforeUnmount(() => { window.removeEventListener('scroll', f); document.removeEventListener('scroll', f, true); lenis?.off?.('scroll', f); clearInterval(poll) })
  })
  return scrolled
}
