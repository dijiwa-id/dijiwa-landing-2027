export default defineEventHandler((event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!deleteLead(useDb(), id)) throw createError({ statusCode: 404, statusMessage: 'Lead not found' })
  audit(event, 'lead.delete', String(id)); return { ok: true }
})
