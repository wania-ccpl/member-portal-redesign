import { Link, Navigate, createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { ClaimSteps } from '@/components/claims/claim-steps'
import { Icon } from '@/components/icon'

export const Route = createFileRoute('/_app/claims/sent')({
  staticData: { title: 'Claim Submitted', back: { to: '/claims', label: 'My Claims' } },
  // the claim just sent (the new claim form navigates here with it); no claim number = nothing to confirm
  validateSearch: z.object({
    claimNo: z.string().regex(/^[A-Z0-9-]{1,40}$/).optional().catch(undefined),
    kind: z.enum(['reimbursement', 'preauth']).default('reimbursement').catch('reimbursement'),
  }),
  component: Screen,
})

function Screen() {
  const { claimNo, kind } = Route.useSearch()
  if (!claimNo) return <Navigate to="/claims" replace />
  const pre = kind === 'preauth'

  return (
    <>
    <ClaimSteps at={3} />
    <div className="card stack" style={{ maxWidth: 580, margin: '24px auto 48px', textAlign: 'center', padding: '40px 24px' }}>
      <div
        style={{
          width: 68,
          height: 68,
          borderRadius: '50%',
          background: 'var(--success-soft)',
          color: 'var(--success)',
          display: 'grid',
          placeItems: 'center',
          margin: '0 auto',
        }}
      >
        <Icon name="check" size={34} strokeWidth={2.5} />
      </div>
      <h1 className="h2" style={{ marginTop: 16 }}>
        {pre ? 'Pre-Authorisation Requested' : 'Claim Submitted'}
      </h1>
      <p className="sub" style={{ marginTop: 6 }}>
        {pre ? (
          <>
            Reference <b className="mono">{claimNo}</b>. Our claims team checks it first, then our medical team reviews it. Follow it live in My Claims; the
            approval letter appears there.
          </>
        ) : (
          <>
            Claim reference <b className="mono">{claimNo}</b>. Our claims team checks it first. Follow each step live in My Claims.
          </>
        )}
      </p>
      <div className="row" style={{ justifyContent: 'center', marginTop: 24, gap: 12 }}>
        <Link className="btn btn-primary" to="/claims">
          View My Claims
        </Link>
        <Link className="btn btn-secondary" to="/">
          Back to Home
        </Link>
      </div>
    </div>
    </>
  )
}
