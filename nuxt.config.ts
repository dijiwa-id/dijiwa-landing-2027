// dijiwa.labs — Nuxt 3 config (TDD §03)

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  modules: ['@nuxtjs/tailwindcss'],
  css: ['~/assets/css/main.css'],
  // SSR on: /projects/[slug] must be fully server-rendered for SEO (TDD §07).
  // The WebGPU canvas is client-only and mounted by <SpatialCanvas/> in the persistent layout.
  ssr: true,
  runtimeConfig: {
    // Server-only secrets — never exposed to the client bundle (TDD §07 "Zero Exposed API Write Keys")
    cmsProvider: 'db',     // 'db' (SQLite + admin, default) | 'local' (bundled JSON) | 'dato'
    dbPath: '.data/dijiwa.db',
    uploadDir: '.data/uploads',
    adminEmail: '',        // bootstrap admin (created only if no admin exists yet)
    adminPassword: '',
    datoApiToken: '',      // READ-ONLY public token
    inquiryWebhookUrl: '', // Slack / CRM / email-relay webhook
    inquirySlackWebhookUrl: '',
    public: {
      siteUrl: 'https://dijiwa.id',
      contactEmail: 'Dijiwa.id@gmail.com',
      contactPhone: '+62 878 3200 5669'
    }
  },
  routeRules: {
    '/': { swr: 30 },
    '/labs': { swr: 30 },   // cannot 404, and SSR of 18 cards is the most expensive render on the site
    // Routes that can 404 (deleted project, renamed slug) use a plain TTL cache: with SWR a failed revalidation keeps serving the stale page forever.
    '/services/**': { cache: { maxAge: 30, swr: false } },
    '/projects/**': { cache: { maxAge: 30, swr: false } },
    '/api/content': { swr: 30, headers: { 'cache-control': 'public, s-maxage=30, stale-while-revalidate=120' } },
    '/api/projects/**': { cache: { maxAge: 30, swr: false }, headers: { 'cache-control': 'public, s-maxage=30, stale-while-revalidate=120' } },
    '/api/admin/**': { headers: { 'cache-control': 'no-store' } },
    '/admin/**': { ssr: false, headers: { 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'no-store', 'x-frame-options': 'DENY' } },
    '/uploads/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    '/basis/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    // /media files keep their names when art is replaced, so no `immutable`: revalidate daily.
    '/fonts/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    '/mascot-phoenix.svg': { headers: { 'cache-control': 'public, max-age=86400' } },
    '/files/**': { headers: { 'cache-control': 'public, max-age=86400' } },
    '/media/**': { headers: { 'cache-control': 'public, max-age=86400, stale-while-revalidate=604800' } },
    '/**': {
      headers: {
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'permissions-policy': 'camera=(), microphone=(), geolocation=()',
        'x-frame-options': 'SAMEORIGIN',
        'strict-transport-security': 'max-age=31536000',
        'content-security-policy': "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'"
      }
    }
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      script: [{ innerHTML: "try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!sessionStorage.getItem('dj-loaded'))document.documentElement.classList.add('js-curtain')}catch(e){}" }],
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#181616' }
      ],
      link: [
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/instrument-serif-latin-normal.woff2', crossorigin: 'anonymous' },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }
      ]
    }
  },
  vite: {
    build: { target: 'esnext' }, // top-level await in three/webgpu
    esbuild: { target: 'esnext' },
    optimizeDeps: { esbuildOptions: { target: 'esnext' }, exclude: ['three'] }
  },
  nitro: { compressPublicAssets: true, esbuild: { options: { target: 'esnext' } } },
  typescript: { strict: false }
})
