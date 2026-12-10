import { describe, it, expect, beforeEach } from 'vitest'
import { validateInquiry, rateLimited, __resetRateLimit } from '../server/utils/inquiry'

const good = { name: 'Arya Pratama', email: 'Arya@Company.com', services: ['IT Development'], budget: '$2k – $5k', message: 'We need a WebGPU portfolio.' }

describe('validateInquiry', () => {
  it('accepts a valid payload and normalises email', () => {
    const r = validateInquiry(good)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value.email).toBe('arya@company.com')
  })
  it('rejects bad email, empty services, unknown budget, short message', () => {
    const r = validateInquiry({ ...good, email: 'nope', services: ['hack'], budget: 'free', message: 'hi' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['budget', 'email', 'message', 'services'])
  })
  it('strips angle brackets and control chars', () => {
    const r = validateInquiry({ ...good, name: '<b>Arya</b>\u0007' })
    expect(r.ok && r.value.name).toBe('bArya/b')
  })
  it('caps message length', () => {
    const r = validateInquiry({ ...good, message: 'x'.repeat(5000) })
    expect(r.ok && r.value.message.length).toBe(2000)
  })
})

describe('rateLimited', () => {
  beforeEach(() => __resetRateLimit())
  it('blocks after max hits within the window, then recovers', () => {
    const t = 1_000_000
    for (let i = 0; i < 5; i++) expect(rateLimited('ip', 5, 1000, t + i)).toBe(false)
    expect(rateLimited('ip', 5, 1000, t + 10)).toBe(true)
    expect(rateLimited('ip', 5, 1000, t + 5000)).toBe(false)
  })
})
