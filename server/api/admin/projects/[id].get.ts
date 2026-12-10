export default defineEventHandler((event) => {
  const p = getProjectById(useDb(), Number(getRouterParam(event, 'id')))
  if (!p) throw createError({ statusCode: 404, statusMessage: 'Project not found' })
  return p
})
