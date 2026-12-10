import { RuleError } from '../../../utils/users-core'
export default defineEventHandler(async (event) => {
  const b = await readBody(event).catch(() => null); const a = (event.context as any).admin
  if (rateLimited('pw:' + a.id, 6, 15 * 60_000)) throw createError({ statusCode: 429, statusMessage: 'Too many attempts.' })
  try { changeOwnPassword(useDb(), a.id, b?.current, b?.next); audit(event, 'account.password_change', a.email); clearSessionCookie(event); return { ok: true, signedOut: true } }
  catch (e) { if (e instanceof RuleError) throw createError({ statusCode: e.status, statusMessage: e.message, data: { errors: e.field ? { [e.field]: e.message } : {} } }); throw e }
})
