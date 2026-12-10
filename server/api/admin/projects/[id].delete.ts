export default defineEventHandler((event) => {
  const id = Number(getRouterParam(event, 'id')), p = getProjectById(useDb(), id)
  if (!p || !deleteProject(useDb(), id)) throw createError({ statusCode: 404, statusMessage: 'Project not found' })
  audit(event, 'project.delete', p.slug); return { ok: true }
})
