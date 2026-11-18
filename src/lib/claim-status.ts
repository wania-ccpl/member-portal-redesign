import type { MemberClaimStatus } from '@/api/types'

/**
 * devser claim status → what the member sees (scope document, "Claim status: devser to member").
 * Internal review steps, fraud checks included, are all "Under review". Superseded claims are hidden.
 * Statuses are the seeded ClaimStatus names in ccpl-api (prisma/seed_core_master_data.ts).
 */
const MAP: Record<string, MemberClaimStatus | 'hidden'> = {
  Intimated: 'submitted',
  Processing: 'under_review',
  'Human Review': 'under_review',
  Pass: 'under_review',
  Fail: 'under_review',
  'Pending Verification': 'under_review',
  Fraud: 'under_review',
  'Documents Pending': 'action_needed',
  Approved: 'approved',
  Rejected: 'rejected',
  Disbursed: 'paid',
  Paid: 'paid',
  Superseded: 'hidden',
}

/** Unknown statuses fall back to "Under review" so a new devser status never leaks to members. */
export function toMemberStatus(devserStatus: string): MemberClaimStatus | 'hidden' {
  return MAP[devserStatus] ?? 'under_review'
}

export const STATUS_TONE: Record<MemberClaimStatus, 'info' | 'warn' | 'success' | 'danger' | 'teal'> = {
  submitted: 'info',
  under_review: 'teal',
  action_needed: 'warn',
  approved: 'success',
  rejected: 'danger',
  paid: 'success',
}

/** The order a claim moves through, for the progress track on the claim screen. */
export const STATUS_STEPS: MemberClaimStatus[] = ['submitted', 'under_review', 'approved', 'paid']

export function isOpen(status: MemberClaimStatus): boolean {
  return status === 'submitted' || status === 'under_review' || status === 'action_needed' || status === 'approved'
}
