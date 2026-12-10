// Liveness/readiness for uptime monitors and container healthchecks. Never cached; 503 if the database is unusable.
const started = Date.now()
export default defineEventHandler((event) => {
  setHeader(event, 'cache-control', 'no-store')
  try {
    const n = Number((useDb().prepare('SELECT COUNT(*) AS n FROM projects').get() as any).n)
    return { ok: true, uptimeSec: Math.round((Date.now() - started) / 1000), projects: n }
  } catch (e) {
    console.error('[health] database check failed:', (e as Error).message)
    throw createError({ statusCode: 503, statusMessage: 'Database unavailable' })
  }
})
