import { Link } from '@tanstack/react-router'
import type { Claim, Person } from '@/api/types'
import { Icon } from '@/components/icon'
import { StatusPill } from '@/components/status-pill'
import { date, money } from '@/lib/format'

/** Prototype claimSnippet(c): one claim row on Home's "Claims in Progress". */
export function ClaimSnippet({ claim: c, person }: { claim: Claim; person: Person | undefined }) {
  return (
    <Link
      className="tile row between"
      to="/claims/$claimNo"
      params={{ claimNo: c.claimNo }}
      style={{ textDecoration: 'none', color: 'inherit', padding: '12px 14px' }}
    >
      <div className="row" style={{ gap: 12 }}>
        <span className="claim-ico" style={{ width: 36, height: 36, borderRadius: 10 }} aria-hidden="true">
          <Icon name={c.kind === 'reimbursement' ? 'file' : 'steth'} />
        </span>
        <div>
          <b style={{ fontSize: 14 }}>{person?.name}</b> <span className="small muted">· {c.claimType}</span>
          <div className="small muted">
            {c.place} · {date(c.treatmentDate)}
          </div>
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <b className="amount">{money(c.claimed)}</b>
        <div style={{ marginTop: 2 }}>
          <StatusPill status={c.status} />
        </div>
      </div>
    </Link>
  )
}
