export default defineEventHandler(async (event) => {
  const key = String(getRouterParam(event, 'key')), body = await readBody(event).catch(() => null)
  const r = saveContent(useDb(), key, body?.value, (event.context as any).admin.email)
  if (!r.ok) throw createError({ statusCode: r.status, statusMessage: r.status === 404 ? 'Unknown section' : 'Please fix the highlighted fields.', data: { errors: r.errors } })
  audit(event, 'content.update', key); return { ok: true, value: r.value }
})
