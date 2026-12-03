import { describe, expect, it } from 'vitest'
import { percent } from './util-bar'

describe('percent', () => {
  it('rounds, caps at 100 and treats a zero limit as 0%', () => {
    expect(percent(4200, 300000)).toBe(1)
    expect(percent(150000, 300000)).toBe(50)
    expect(percent(400000, 300000)).toBe(100)
    expect(percent(10, 0)).toBe(0)
  })
})
