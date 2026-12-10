// Loads tracking scripts configured in Admin → Settings → Analytics. IDs are validated server-side (strict patterns), so they are safe to interpolate.
export default defineNuxtPlugin((nuxtApp) => {
  const { settings } = useContent()
  const run = () => {
    const a = settings.value.analytics || {}, d = document
    const add = (src: string, attrs: Record<string, string> = {}) => { const s = d.createElement('script'); s.async = true; s.src = src; Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v)); d.head.appendChild(s) }
    const w = window as any
    if (a.ga4Id) { w.dataLayer = w.dataLayer || []; w.gtag = function () { w.dataLayer.push(arguments) }; w.gtag('js', new Date()); w.gtag('config', a.ga4Id); add(`https://www.googletagmanager.com/gtag/js?id=${a.ga4Id}`) }
    if (a.gtmId) { w.dataLayer = w.dataLayer || []; w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' }); add(`https://www.googletagmanager.com/gtm.js?id=${a.gtmId}`) }
    if (a.plausibleDomain) add('https://plausible.io/js/script.js', { defer: '', 'data-domain': a.plausibleDomain })
    if (a.metaPixelId) { const f: any = (w.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments) }); f.push = f; f.loaded = true; f.version = '2.0'; f.queue = []; add('https://connect.facebook.net/en_US/fbevents.js'); w.fbq('init', a.metaPixelId); w.fbq('track', 'PageView') }
  }
  nuxtApp.hook('app:mounted', () => { if (location.pathname.startsWith('/admin')) return; ('requestIdleCallback' in window ? (window as any).requestIdleCallback(run, { timeout: 4000 }) : setTimeout(run, 2500)) })
})
