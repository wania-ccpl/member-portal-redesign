import { describe, expect, it } from 'vitest'
import { isOpen, toMemberStatus } from './claim-status'

describe('toMemberStatus', () => {
  it('maps every seeded devser status as the scope document says', () => {
    expect(toMemberStatus('Intimated')).toBe('submitted')
    for (const s of ['Processing', 'Human Review', 'Pass', 'Fail', 'Pending Verification', 'Fraud']) {
      expect(toMemberStatus(s)).toBe('under_review')
    }
    expect(toMemberStatus('Documents Pending')).toBe('action_needed')
    expect(toMemberStatus('Approved')).toBe('approved')
    expect(toMemberStatus('Rejected')).toBe('rejected')
    expect(toMemberStatus('Disbursed')).toBe('paid')
    expect(toMemberStatus('Paid')).toBe('paid')
    expect(toMemberStatus('Superseded')).toBe('hidden')
  })

  it('never shows an unknown internal status to a member', () => {
    expect(toMemberStatus('Some New Internal Step')).toBe('under_review')
  })
})

describe('isOpen', () => {
  it('treats paid and rejected claims as completed', () => {
    expect(isOpen('paid')).toBe(false)
    expect(isOpen('rejected')).toBe(false)
    expect(isOpen('action_needed')).toBe(true)
  })
})
