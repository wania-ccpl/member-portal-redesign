/* What a policy covers and for whom: shared by the screens and the mock API. */
import type { Benefit, BenefitCategory, Person, Policy, Relation } from '@/api/types'

export const CATEGORY_LABEL: Record<BenefitCategory, string> = {
  opd: 'Outpatient (OPD)',
  ipd: 'Hospitalisation',
  maternity: 'Maternity',
  other: 'Other benefits',
}

export const CATEGORY_ORDER: BenefitCategory[] = ['opd', 'ipd', 'maternity', 'other']

/** People on this policy. */
export function peopleOn(policy: Policy, family: Person[]): Person[] {
  return family.filter((f) => f.cover.some((c) => c.policyId === policy.id))
}

/** People on this policy that a benefit covers (a family policy may limit a benefit to, say, parents). */
export function peopleFor(policy: Policy, benefit: Benefit, family: Person[]): Person[] {
  return peopleOn(policy, family).filter((f) => !benefit.appliesTo || benefit.appliesTo.includes(f.relation))
}

export function appliesToPerson(benefit: Benefit, relation: Relation): boolean {
  return !benefit.appliesTo || benefit.appliesTo.includes(relation)
}

/** The policy's benefits by category, in display order, each main benefit followed by its sub-limits. */
export function groupBenefits(benefits: Benefit[]): { category: BenefitCategory; benefits: Benefit[] }[] {
  return CATEGORY_ORDER.map((category) => {
    const inCat = benefits.filter((b) => b.category === category)
    const ordered = inCat.filter((b) => !b.sublimitOf || !inCat.some((m) => m.code === b.sublimitOf))
      .flatMap((main) => [main, ...inCat.filter((s) => s.sublimitOf === main.code)])
    return { category, benefits: ordered }
  }).filter((g) => g.benefits.length > 0)
}

const WHO: Partial<Record<string, string>> = {
  'self,spouse,son,daughter': 'You, your spouse and children',
  'father,mother': 'Your parents',
  'self,spouse': 'You and your spouse',
}

/** "Your parents", "You, your spouse and children"; null when it covers everyone on the policy. */
export function whoLabel(benefit: Benefit, policy: Policy): string | null {
  if (!benefit.appliesTo || policy.coverType === 'self') return null
  return WHO[benefit.appliesTo.join(',')] ?? null
}

export const CLAIM_TYPE: Record<BenefitCategory, string> = {
  opd: 'OPD',
  ipd: 'Hospitalisation',
  maternity: 'Maternity',
  other: 'Other',
}
