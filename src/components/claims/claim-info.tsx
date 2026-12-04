import type { Claim, ClaimDocument, Me } from '@/api/types'
import { Icon } from '@/components/icon'
import { ST, isOpen } from '@/lib/claim-status'
import { RELATION_LABEL, age, date, money } from '@/lib/format'
import { docGroups } from './claim-logic'

interface ClaimInfoProps {
  claim: Claim
  me: Me
  onOpenDoc: (doc: ClaimDocument) => void
}

const Grid = ({ rows }: { rows: [string, string][] }) => (
  <div className="cd-grid">
    {rows.map(([k, v]) => (
      <div key={k} className={v.length > 22 ? "cd-item wide" : "cd-item"}>
        <span>{k}</span>
        <b>{v}</b>
      </div>
    ))}
  </div>
)

/**
 * Prototype claimInfo(): claim details for the claim page's collapsible section and the phone bottom sheet.
 * Open claims show personal details and documents by type; closed ones show the settlement.
 */
export function ClaimInfo({ claim: c, me, onOpenDoc }: ClaimInfoProps) {
  const p = me.people.find((x) => x.id === c.patientId)
  const policyNo = me.policies.find((x) => x.id === c.policyId)?.policyNo ?? ''
  const name = p?.name ?? ''
  const relation = p ? RELATION_LABEL[p.relation] : ''
  const years = p ? `${age(p.dob)} years` : ''
  const service = c.kind === 'reimbursement' ? c.claimType : `Hospital pre-approval, ${c.claimType}`

  if (!isOpen(c)) {
    return (
      <>
        <h4 className="cd-h">Personal details</h4>
        <Grid
          rows={[
            ['Name', name],
            ['Relation', relation],
            ['Employee CNIC', me.cnicMasked],
            ['Age', years],
            ['Policy no', policyNo],
            ['Claim no', c.claimNo],
            ['Date', date(c.treatmentDate)],
            ['Service', service],
            ['Claimed amount', money(c.claimed)],
            ['Payable amount', c.approved != null ? money(c.approved) : c.status === 'rejected' ? 'Rs 0' : 'Being worked out'],
            // what was taken off the claimed amount, and why
            ...c.deductions.map((d): [string, string] => [d.reason, `- ${money(d.amount)}`]),
            ['Paid amount', c.paid != null ? money(c.paid) : 'Not paid yet'],
            ['Service provider', c.place + (c.panel ? ' (panel hospital)' : ' (non-panel)')],
            ['Treatment date', date(c.treatmentDate)],
            ['Claim status', ST[c.status].label],
          ]}
        />
      </>
    )
  }

  return (
    <>
      <h4 className="cd-h">Personal details</h4>
      <Grid
        rows={[
          ['CNIC', me.cnicMasked],
          ['Relation', relation],
          ['Age', years],
          ['Policy number', policyNo],
          ['Claim no', c.claimNo],
          ['Service', service],
          ['Date', date(c.treatmentDate)],
          ['Claim amount', money(c.claimed)],
        ]}
      />
      <h4 className="cd-h">Submitted documents</h4>
      <div className="cd-docs">
        {docGroups(c.documents).map(([group, list]) => (
          <div key={group} className="cd-group">
            <b className="cd-gname">{group}</b>
            {list.map((d) => (
              <button key={d.id} type="button" className="cd-file" onClick={() => onOpenDoc(d)} aria-label={`Open ${d.name}`}>
                <span>{d.name}</span>
                <Icon name="download" size={16} />
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  )
}
