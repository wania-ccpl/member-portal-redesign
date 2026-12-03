import { describe, expect, it } from 'vitest'
import { age, date, dmy, firstName, formatCnic, initials, money, slug } from './format'

describe('format', () => {
  it('formats rupees without decimals', () => {
    expect(money(15000)).toBe('Rs 15,000')
    expect(money(4199.6)).toBe('Rs 4,200')
    expect(money(null)).toBe('—')
  })

  it('formats dates without a time-zone shift', () => {
    expect(date('2026-11-06')).toBe('6 Nov 2026')
    expect(date('2026-11-06T23:30:00Z')).toBe('6 Nov 2026')
    expect(date(null)).toBe('')
    expect(dmy('2026-04-01')).toBe('01/04/2026')
  })

  it('counts age by birthday', () => {
    const now = new Date('2026-11-23T10:00:00')
    expect(age('1994-08-12', now)).toBe(32)
    expect(age('1994-12-12', now)).toBe(31)
    expect(age('2025-06-21', now)).toBe(1)
  })

  it('takes names apart', () => {
    expect(initials('Ahmed Raza Khan')).toBe('AR')
    expect(firstName('Ahmed Raza')).toBe('Ahmed')
  })

  it('formats a CNIC as it is typed', () => {
    expect(formatCnic('35202')).toBe('35202')
    expect(formatCnic('352021234567')).toBe('35202-1234567')
    expect(formatCnic('3520212345671999')).toBe('35202-1234567-1')
  })

  it('slugs hospital names like the prototype', () => {
    expect(slug('Children’s Care Clinic')).toBe('children-s-care-clinic')
    expect(slug('Indus Bone & Joint')).toBe('indus-bone-joint')
  })
})
