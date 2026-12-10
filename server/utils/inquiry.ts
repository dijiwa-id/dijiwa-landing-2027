// Pure validation/sanitisation for the inquiry form — shared by the endpoint and unit tests.
export const SERVICES = ['IT Development', 'Creative & Branding', 'Digital Marketing & Growth', 'AI / Computer Vision', 'Digital Twin / IoT', 'Not sure yet'] as const
export const BUDGETS = ['< $2k', '$2k – $5k', '$5k – $15k', '$15k+'] as const

export interface InquiryInput {
  name: string; email: string; company?: string; services: string[]; budget: string; message: string; website?: string
}
export type InquiryResult = { ok: true; value: Required<Omit<InquiryInput, 'website'>> } | { ok: false; errors: Record<string, string> }

const clean = (s: unknown, max: number) =>
  String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/[<>]/g, '').trim().slice(0, max)

export function validateInquiry(raw: any): InquiryResult {
  const errors: Record<string, string> = {}
  const name = clean(raw?.name, 80)
  const email = clean(raw?.email, 120).toLowerCase()
  const company = clean(raw?.company, 100)
  const message = clean(raw?.message, 2000)
  const budget = clean(raw?.budget, 40)
  const services = (Array.isArray(raw?.services) ? raw.services : []).map((s: unknown) => clean(s, 60)).filter((s: string) => (SERVICES as readonly string[]).includes(s))
  if (name.length < 2) errors.name = 'Please enter your name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Please enter a valid email.'
  if (!services.length) errors.services = 'Pick at least one service.'
  if (!(BUDGETS as readonly string[]).includes(budget)) errors.budget = 'Pick a budget range.'
  if (message.length < 10) errors.message = 'Tell us a little more (min. 10 characters).'
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { name, email, company, services, budget, message } }
}

// Sliding-window in-memory limiter (per instance). For multi-instance prod, back with KV/Redis.
const hits = new Map<string, number[]>()
export function rateLimited(key: string, max = 5, windowMs = 10 * 60_000, now = Date.now()) {
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs)
  if (arr.length >= max) { hits.set(key, arr); return true }
  arr.push(now); hits.set(key, arr)
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k)
  return false
}
/** Non-incrementing check + explicit hit/reset: lets the login limiter count only FAILED attempts. */
export function rateBlocked(key: string, max: number, windowMs: number, now = Date.now()) { return (hits.get(key) || []).filter((t) => now - t < windowMs).length >= max }
export function rateHit(key: string, windowMs: number, now = Date.now()) { hits.set(key, [...(hits.get(key) || []).filter((t) => now - t < windowMs), now]) }
export function rateReset(key: string) { hits.delete(key) }
export function __resetRateLimit() { hits.clear() }
