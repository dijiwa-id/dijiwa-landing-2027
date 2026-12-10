import { RuleError } from '../../../../utils/users-core'
export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id')), b = await readBody(event).catch(() => null)
  try { resetPassword(useDb(), (event.context as any).admin, id, b?.password); audit(event, 'user.password_reset', String(id)); return { ok: true } }
  catch (e) { if (e instanceof RuleError) throw createError({ statusCode: e.status, statusMessage: e.message, data: { errors: e.field ? { [e.field]: e.message } : {} } }); throw e }
})
