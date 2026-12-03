import type { ClaimStatus } from '@/api/types'
import { ST } from '@/lib/claim-status'

/** Prototype pill(status): coloured claim status label. */
export function StatusPill({ status }: { status: ClaimStatus }) {
  const s = ST[status]
  return <span className={`pill t-${s.tone}`}>{s.label}</span>
}
