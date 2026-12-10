export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id')), db = useDb()
  const v = validateProject(db, await readBody(event).catch(() => null))
  if (!v.ok) throw createError({ statusCode: 422, statusMessage: 'Validation failed', data: { errors: v.errors } })
  try { if (!updateProject(db, id, v.value)) throw createError({ statusCode: 404, statusMessage: 'Project not found' }) } catch (e) {
    if (e instanceof ConflictError) throw createError({ statusCode: 409, statusMessage: e.message, data: { errors: { slug: e.message } } })
    throw e
  }
  audit(event, 'project.update', v.value.slug); return { ok: true }
})
