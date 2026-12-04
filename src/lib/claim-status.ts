import type { Claim, ClaimStatus } from '@/api/types'
import type { IconName } from '@/components/icon'

export type StatusTone = 'info' | 'warn' | 'teal' | 'success' | 'danger'

/** Prototype `ST`: what the member sees for each status. Key order is the claim's progress order. */
export const ST: Record<ClaimStatus, { label: string; tone: StatusTone; icon: IconName; short: string }> = {
  submitted: { label: 'Received', tone: 'info', icon: 'inbox', short: 'with the claims team' },
  action_needed: { label: 'Documents pending', tone: 'warn', icon: 'file', short: 'documents needed' },
  under_review: { label: 'Pending verification', tone: 'teal', icon: 'shield', short: 'being verified' },
  decision: { label: 'Decision pending', tone: 'teal', icon: 'scale', short: 'with our doctor' },
  approved: { label: 'Approved', tone: 'success', icon: 'check', short: 'approved' },
  rejected: { label: 'Rejected', tone: 'danger', icon: 'x', short: 'with the reason' },
  paid: { label: 'Paid', tone: 'success', icon: 'card', short: 'money sent' },
}

export const STATUS_ORDER = Object.keys(ST) as ClaimStatus[]

/** Still moving: an approved claim stays open until it is paid, except a pre-approval whose letter is issued. */
export function isOpen(c: Pick<Claim, 'status' | 'letter'>): boolean {
  return ['submitted', 'action_needed', 'under_review', 'decision'].includes(c.status) || (c.status === 'approved' && !c.letter)
}
