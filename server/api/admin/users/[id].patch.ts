import { RuleError } from '../../../utils/users-core'
export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id')), b = await readBody(event).catch(() => null)
  try { updateUser(useDb(), (event.context as any).admin, id, { name: b?.name, role: b?.role, active: typeof b?.active === 'boolean' ? b.active : undefined }); audit(event, 'user.update', String(id), JSON.stringify({ role: b?.role, active: b?.active })); return { ok: true } }
  catch (e) { if (e instanceof RuleError) throw createError({ statusCode: e.status, statusMessage: e.message }); throw e }
})
