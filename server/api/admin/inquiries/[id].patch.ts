export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id')), b = await readBody(event).catch(() => null) || {}
  const patch: any = {}
  if ('status' in b) patch.status = String(b.status)
  if ('notes' in b) patch.notes = String(b.notes ?? '')
  if ('assignedTo' in b) patch.assignedTo = b.assignedTo === null || b.assignedTo === '' ? null : Number(b.assignedTo)
  if ('followUp' in b) patch.followUp = b.followUp ? String(b.followUp) : null
  if (!updateLead(useDb(), id, patch)) throw createError({ statusCode: 404, statusMessage: 'Lead not found or invalid value.' })
  audit(event, 'lead.update', String(id), Object.keys(patch).join(',')); return { ok: true }
})
