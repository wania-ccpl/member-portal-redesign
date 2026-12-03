import { describe, expect, it } from 'vitest'
import { displayName } from '@/lib/format'
import { avatarVariant } from './family-avatar'

describe('family portraits', () => {
  it('picks the portrait from relation, gender and age', () => {
    expect(avatarVariant('self', 'M', 46)).toBe('man')
    expect(avatarVariant('self', 'F', 40)).toBe('woman')
    expect(avatarVariant('spouse', 'F', 47)).toBe('woman')
    expect(avatarVariant('son', 'M', 12)).toBe('boy')
    expect(avatarVariant('daughter', null, 13)).toBe('girl')
    expect(avatarVariant('daughter', 'F', 22)).toBe('woman')
    expect(avatarVariant('father', 'M', 55)).toBe('elder-man')
    expect(avatarVariant('mother', 'F', 70)).toBe('elder-woman')
    expect(avatarVariant('self', 'M', 63)).toBe('elder-man')
  })

  it('shows all-caps enrolment names in title case and leaves typed names alone', () => {
    expect(displayName('DR KAMRAN QADEER')).toBe('Dr Kamran Qadeer')
    expect(displayName("MUHAMMAD ALI D'SOUZA-KHAN")).toBe("Muhammad Ali D'Souza-Khan")
    expect(displayName('Ahmed Raza')).toBe('Ahmed Raza')
  })
})
