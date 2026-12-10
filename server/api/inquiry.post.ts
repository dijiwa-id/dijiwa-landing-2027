// POST /api/inquiry — server-side validation, honeypot, time-trap, rate limit, webhook relay (TDD §04.4, §07)
export default defineEventHandler(async (event) => {
  const cfg = useRuntimeConfig()
  if (Number(getRequestHeader(event, 'content-length') || 0) > 20_000) throw createError({ statusCode: 413, statusMessage: 'Payload too large' })
  const body = await readBody(event).catch(() => null)
  if (!body || typeof body !== 'object') throw createError({ statusCode: 400, statusMessage: 'Invalid body' })

  // Anti-spam: honeypot field filled, or form submitted impossibly fast (<1.5s) → silently accept & drop.
  const tooFast = typeof body.elapsedMs === 'number' && body.elapsedMs < 1500
  if (body.website || tooFast) return { ok: true }

  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  if (rateLimited(ip)) throw createError({ statusCode: 429, statusMessage: 'Too many requests. Please try again later.' })

  const result = validateInquiry(body)
  if (!result.ok) throw createError({ statusCode: 422, statusMessage: 'Validation failed', data: { errors: result.errors } })
  const v = result.value

  // Save first: a lead must never be lost, even if every webhook is down.
  let leadId = 0
  try { leadId = saveInquiry(useDb(), v, hashIp(ip, String(cfg.dbPath)), { source: String(body.source ?? ''), page: String(body.page ?? '') }) } catch (e) { console.error('[inquiry] could not store lead:', (e as Error).message) }

  const payload = { source: 'dijiwa.labs', receivedAt: new Date().toISOString(), ...v }
  const text = `*New project inquiry*\n*Name:* ${v.name}\n*Email:* ${v.email}\n*Company:* ${v.company || '-'}\n*Services:* ${v.services.join(', ')}\n*Budget:* ${v.budget}\n*Brief:* ${v.message}`
  // Webhooks configured in the dashboard take priority over environment variables.
  let ns: Record<string, any> = {}
  try { ns = getSettings(useDb(), 'notifications') } catch { /* fall back to env */ }
  const hook = ns.inquiryWebhookUrl || cfg.inquiryWebhookUrl, slack = ns.slackWebhookUrl || cfg.inquirySlackWebhookUrl
  const jobs: Promise<unknown>[] = []
  if (hook) jobs.push($fetch(hook, { method: 'POST', body: { ...payload, source: String(body.source || 'contact'), leadId }, timeout: 8000 }))
  if (slack) jobs.push($fetch(slack, { method: 'POST', body: { text }, timeout: 8000 }))

  if (!jobs.length) {
    if (!leadId) throw createError({ statusCode: 503, statusMessage: 'Could not save your inquiry. Please email us directly.' })
    return { ok: true, delivered: false, stored: true }
  }
  const settled = await Promise.allSettled(jobs)
  const delivered = settled.some((s) => s.status === 'fulfilled')
  if (!delivered) {
    console.error('[inquiry] all deliveries failed', settled)
    if (!leadId) throw createError({ statusCode: 502, statusMessage: 'Could not deliver your inquiry. Please email us directly.' })
  }
  if (delivered && leadId) markInquiryDelivered(useDb(), leadId)
  return { ok: true, delivered, stored: !!leadId }
})
