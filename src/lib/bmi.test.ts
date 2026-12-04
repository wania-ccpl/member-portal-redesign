import { describe, expect, it } from 'vitest'
import { bandOf, bmiOf, cmToFtIn, healthyRange, offHealthy } from './bmi'

describe('bmi', () => {
  it('works out BMI and its band (South Asian cut-offs: 23 and 27.5)', () => {
    expect(bmiOf(170, 70)).toBeCloseTo(24.22, 2)
    expect(bandOf(18.4)).toBe('under')
    expect(bandOf(18.5)).toBe('healthy')
    expect(bandOf(22.99)).toBe('healthy')
    expect(bandOf(23)).toBe('over')
    expect(bandOf(27.49)).toBe('over')
    expect(bandOf(27.5)).toBe('obese')
  })

  it('clamps impossible inputs (the old portal showed 237 for 1 ft 2 in)', () => {
    // 36 cm and 30 kg would be 231; the ruler never goes under 100 cm
    expect(bmiOf(36, 30)).toBeCloseTo(30, 0)
    expect(bmiOf(170, 5000)).toBeCloseTo(200 / 1.7 ** 2, 1)
  })

  it('gives the healthy range and how far off it a weight is', () => {
    const r = healthyRange(170)
    expect(r.min).toBeCloseTo(53.5, 1)
    expect(r.max).toBeCloseTo(66.18, 1)
    expect(offHealthy(170, 65)).toBe(0)
    expect(offHealthy(170, 80)).toBeCloseTo(13.82, 1)
    expect(offHealthy(170, 50)).toBeCloseTo(-3.47, 1)
  })

  it('shows height in feet and inches, carrying 12 inches', () => {
    expect(cmToFtIn(172.7)).toEqual({ ft: 5, in: 8 })
    expect(cmToFtIn(182.6)).toEqual({ ft: 6, in: 0 })
  })
})
