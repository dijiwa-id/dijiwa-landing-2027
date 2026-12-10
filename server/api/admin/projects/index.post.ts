export default defineEventHandler(async (event) => {
  const db = useDb(), v = validateProject(db, await readBody(event).catch(() => null))
  if (!v.ok) throw createError({ statusCode: 422, statusMessage: 'Validation failed', data: { errors: v.errors } })
  try { const id = createProject(db, v.value); audit(event, 'project.create', v.value.slug); return { ok: true, id } } catch (e) {
    if (e instanceof ConflictError) throw createError({ statusCode: 409, statusMessage: e.message, data: { errors: { slug: e.message } } })
    throw e
  }
})
