import { describe, expect, it } from 'vitest'
import { STATUS_ORDER, isOpen } from './claim-status'

const letter = { no: 'L1', issued: '2026-11-16', validUntil: '2026-12-16', admitOn: '2026-11-20', stayDays: 2, diagnosis: 'x', approvedBy: 'y' }

describe('claim status', () => {
  it('keeps the prototype progress order', () => {
    expect(STATUS_ORDER).toEqual(['submitted', 'action_needed', 'under_review', 'decision', 'approved', 'rejected', 'paid'])
  })

  it('treats claims still moving as open', () => {
    expect(isOpen({ status: 'submitted', letter: null })).toBe(true)
    expect(isOpen({ status: 'decision', letter: null })).toBe(true)
    expect(isOpen({ status: 'approved', letter: null })).toBe(true)
    expect(isOpen({ status: 'approved', letter })).toBe(false)
    expect(isOpen({ status: 'paid', letter: null })).toBe(false)
    expect(isOpen({ status: 'rejected', letter: null })).toBe(false)
  })
})
