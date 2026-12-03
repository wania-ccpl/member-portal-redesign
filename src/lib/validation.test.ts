import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { cnicSchema, errorsOf, nameSchema, newPasswordSchema, safeNext } from './validation'

describe('validation', () => {
  it('maps the first error to each field', () => {
    const schema = z.object({ cnic: cnicSchema, password: z.string().min(1, 'Enter your password.') })
    expect(errorsOf(schema, { cnic: '35202-1234567', password: '' })).toEqual({
      cnic: 'Enter your 13-digit CNIC.',
      password: 'Enter your password.',
    })
    expect(errorsOf(schema, { cnic: '35202-1234567-1', password: 'x' })).toBeNull()
  })

  it('new passwords follow the server rule: 8-72 characters with a letter and a number', () => {
    expect(newPasswordSchema.safeParse('Member@123').success).toBe(true)
    expect(newPasswordSchema.safeParse('short1').success).toBe(false)
    expect(newPasswordSchema.safeParse('lettersonly').success).toBe(false)
    expect(newPasswordSchema.safeParse('12345678').success).toBe(false)
    expect(newPasswordSchema.safeParse('a1'.repeat(37)).success).toBe(false)
  })

  it('names need at least 2 characters after trimming', () => {
    expect(nameSchema.safeParse('  A  ').success).toBe(false)
    expect(nameSchema.safeParse('Ahmed Raza').success).toBe(true)
  })

  it('only returns to paths inside the app', () => {
    expect(safeNext('/claims/CC-CLM-26-10482')).toBe('/claims/CC-CLM-26-10482')
    expect(safeNext('//evil.example')).toBe('/')
    expect(safeNext('https://evil.example')).toBe('/')
    expect(safeNext(undefined)).toBe('/')
  })
})
