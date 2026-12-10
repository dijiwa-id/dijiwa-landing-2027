export default defineEventHandler(async (event) => {
  const key = String(getRouterParam(event, 'key')), body = await readBody(event).catch(() => null)
  const r = saveSettings(useDb(), key, body?.value, (event.context as any).admin.email)
  if (!r.ok) throw createError({ statusCode: r.status, statusMessage: 'Please fix the highlighted fields.', data: { errors: r.errors } })
  audit(event, 'settings.update', key); return { ok: true }
})
