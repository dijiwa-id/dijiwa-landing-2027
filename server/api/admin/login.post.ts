export default defineEventHandler(async (event) => {
  const body = await readBody(event).catch(() => null)
  const email = String(body?.email ?? '').slice(0, 160), password = String(body?.password ?? '').slice(0, 200)
  if (!email || !password) throw createError({ statusCode: 400, statusMessage: 'Email and password are required.' })
  const ip = clientIp(event)
  const kIp = 'login:' + ip, kEm = 'loginE:' + email.trim().toLowerCase(), WIN = 15 * 60_000
  if (rateBlocked(kIp, 8, WIN) || rateBlocked(kEm, 20, WIN)) throw createError({ statusCode: 429, statusMessage: 'Too many attempts. Try again in a few minutes.' })
  const db = useDb()
  const admin = authenticate(db, email, password)
  if (!admin) { rateHit(kIp, WIN); rateHit(kEm, WIN); logAudit(db, { email }, 'login.failed', ip); throw createError({ statusCode: 401, statusMessage: 'Wrong email or password.' }) }
  setSessionCookie(event, startSession(db, admin.id))
  rateReset(kIp); rateReset(kEm); logAudit(db, admin, 'login', ip)
  return { ok: true, admin }
})
