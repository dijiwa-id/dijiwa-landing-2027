import { RuleError } from '../../../utils/users-core'
export default defineEventHandler((event) => {
  const id = Number(getRouterParam(event, 'id'))
  try { deleteUser(useDb(), (event.context as any).admin, id); audit(event, 'user.delete', String(id)); return { ok: true } }
  catch (e) { if (e instanceof RuleError) throw createError({ statusCode: e.status, statusMessage: e.message }); throw e }
})
