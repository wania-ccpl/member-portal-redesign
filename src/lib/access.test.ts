import { describe, expect, it } from 'vitest'
import { allows, needFor } from './access'

describe('needFor', () => {
  it('keeps Home and the free tools open to visitors', () => {
    for (const p of ['/', '/hospitals', '/hospitals/near', '/hospitals/karachi/h-1', '/bmi', '/help']) expect(needFor(p)).toBe('guest')
  })
  it('asks for a free account for the account services', () => {
    for (const p of ['/appointments', '/book/h-1', '/doctor', '/discounts', '/health']) expect(needFor(p)).toBe('member')
  })
  it('keeps the policy services for corporate members', () => {
    for (const p of ['/utilization', '/claims', '/claims/new', '/claims/CC-CLM-26-10482', '/card', '/salient', '/profile', '/letter/x'])
      expect(needFor(p)).toBe('corporate')
  })
  it('matches whole path segments only', () => {
    expect(needFor('/cardiology')).toBe('guest')
  })
})

describe('allows', () => {
  it('lets each level use its own pages and those below', () => {
    expect(allows('guest', 'guest')).toBe(true)
    expect(allows('guest', 'member')).toBe(false)
    expect(allows('member', 'member')).toBe(true)
    expect(allows('member', 'corporate')).toBe(false)
    expect(allows('corporate', 'corporate')).toBe(true)
    expect(allows('corporate', 'guest')).toBe(true)
  })
})
