export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') || ''
  const hit = /^[a-z0-9-]{1,80}$/.test(slug) ? await getProject(slug) : null
  if (!hit) throw createError({ statusCode: 404, statusMessage: 'Project not found' })
  return hit
})
