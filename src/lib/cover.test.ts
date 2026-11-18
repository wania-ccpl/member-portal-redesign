import { describe, expect, it } from 'vitest'
import { family, policies } from '@/api/mock/seed'
import { groupBenefits, peopleFor, peopleOn, whoLabel } from './cover'

const group = policies.find((p) => p.id === 'pol-grp')!
const personal = policies.find((p) => p.id === 'pol-ind')!
const benefit = (code: string) => group.plan.benefits.find((b) => b.code === code)!

describe('cover', () => {
  it('lists only the people a policy covers: a self-only policy has just the member', () => {
    expect(peopleOn(group, family).map((p) => p.relation)).toEqual(['self', 'spouse', 'son', 'father', 'mother'])
    expect(peopleOn(personal, family).map((p) => p.relation)).toEqual(['self'])
  })

  it('limits a benefit to the relations it applies to', () => {
    expect(peopleFor(group, benefit('HOSP-P'), family).map((p) => p.relation)).toEqual(['father', 'mother'])
    expect(peopleFor(group, benefit('OPD'), family).map((p) => p.relation)).toEqual(['self', 'spouse', 'son'])
  })

  it('groups benefits by category with each sub-limit right after its main benefit', () => {
    const opd = groupBenefits(group.plan.benefits).find((g) => g.category === 'opd')!
    expect(opd.benefits.map((b) => b.code)).toEqual(['OPD', 'DIAG', 'DENT', 'OPTI'])
  })

  it('says who a benefit covers on a family policy, and nothing on a self-only one', () => {
    expect(whoLabel(benefit('HOSP-P'), group)).toBe('Your parents')
    expect(whoLabel(personal.plan.benefits[0]!, personal)).toBeNull()
  })
})
