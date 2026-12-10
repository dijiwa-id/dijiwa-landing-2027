import { RuleError } from '../../../utils/users-core'
export default defineEventHandler(async (event) => {
  const b = await readBody(event).catch(() => null); const actor = (event.context as any).admin
  try { const id = createUser(useDb(), actor, { email: b?.email, name: b?.name, role: b?.role, password: b?.password }); audit(event, 'user.create', String(b?.email), `role=${b?.role}`); return { ok: true, id } }
  catch (e) { if (e instanceof RuleError) throw createError({ statusCode: e.status, statusMessage: e.message, data: { errors: e.field ? { [e.field]: e.message } : {} } }); throw e }
})
