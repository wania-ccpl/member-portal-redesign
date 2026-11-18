import { describe, expect, it } from 'vitest'
import { age, ageLabel, formatCnic, initials, money } from './format'

describe('format', () => {
  it('formats rupees without decimals', () => {
    expect(money(15000)).toBe('Rs 15,000')
    expect(money(null)).toBe('—')
  })

  it('formats a CNIC as it is typed', () => {
    expect(formatCnic('35202')).toBe('35202')
    expect(formatCnic('352021234567')).toBe('35202-1234567')
    expect(formatCnic('3520212345671999')).toBe('35202-1234567-1')
  })

  it('counts age by birthday, and months for babies', () => {
    const now = new Date('2026-11-18T10:00:00')
    expect(age('1994-08-12', now)).toBe(32)
    expect(age('1994-12-12', now)).toBe(31)
    expect(ageLabel('2026-06-01', now)).toBe('5 months')
  })

  it('takes initials from the first two names', () => {
    expect(initials('Ahmed Raza Khan')).toBe('AR')
  })
})
