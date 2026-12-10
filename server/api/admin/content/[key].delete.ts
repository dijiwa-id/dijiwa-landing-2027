import { CONTENT_SECTIONS } from '../../../../data/content-schema'
export default defineEventHandler((event) => {
  const key = String(getRouterParam(event, 'key'))
  if (!CONTENT_SECTIONS.some((s) => s.key === key)) throw createError({ statusCode: 404, statusMessage: 'Unknown section' })
  resetContent(useDb(), key); audit(event, 'content.reset', key); return { ok: true }
})
