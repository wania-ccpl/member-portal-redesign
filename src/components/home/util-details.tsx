import { Link } from '@tanstack/react-router'
import type { Person, Policy, UtilizationPool } from '@/api/types'
import { Icon } from '@/components/icon'
import { Modal } from '@/components/modal'
import { Sheet } from '@/components/sheet'
import { FamilyAvatar } from '@/components/family-avatar'
import { RELATION_LABEL, age, date, displayName, money } from '@/lib/format'
import { useMediaQuery } from '@/lib/use-media-query'
import { UtilBar, percent } from './util-bar'

interface Props {
  person: Person
  /** the policy chosen on the page: only its card is shown */
  policy: Policy
  /** the benefit the details were opened from: only it is shown */
  pool: UtilizationPool
  open: boolean
  onClose: () => void
}

/** One person on one benefit of the selected policy. A bottom sheet on phones, a pop-up on wider screens. */
export function UtilDetails({ person: x, policy, pool, open, onClose }: Props) {
  const phone = useMediaQuery('(max-width: 768px)')
  const name = displayName(x.name)
  const years = age(x.dob)
  const label = `${name}, ${pool.name}`
  const who = (
    <div className="ud-who">
      <FamilyAvatar relation={x.relation} gender={x.gender} age={years} size={44} />
      <div className="ud-who-text">
        <b>{name}</b>
        <span>
          {RELATION_LABEL[x.relation]} · {years} year{years === 1 ? '' : 's'}
        </span>
      </div>
    </div>
  )

  if (phone) {
    return (
      <Sheet open={open} onClose={onClose} label={label} title={who}>
        <div className="cs-body stack" style={{ paddingTop: 12 }}>
          <Body person={x} policy={policy} pool={pool} />
        </div>
      </Sheet>
    )
  }
  return (
    <Modal open={open} onClose={onClose} label={label} className="dd-panel">
      <div className="dd-bar">
        {who}
        <button className="btn btn-icon" style={{ width: 38, height: 38 }} aria-label="Close" onClick={onClose}>
          <Icon name="x" />
        </button>
      </div>
      <div className="dd-body stack">
        <Body person={x} policy={policy} pool={pool} />
      </div>
    </Modal>
  )
}

function Body({ person: x, policy, pool }: Pick<Props, 'person' | 'policy' | 'pool'>) {
  const me = pool.people.find((p) => p.personId === x.id)
  const cardNo = x.cards.find((c) => c.policyId === policy.id)?.cardNo ?? ''
  if (!me) return null
  const pct = percent(me.used, me.limit)

  return (
    <>
      <div className="ud-benefit">
        <div className="ud-benefit-head">
          <b>{pool.name}</b>
          <span>
            {pool.basis === 'family' ? 'One limit shared by the family' : pool.limitLabel} · {policy.policyNo}
          </span>
        </div>
        <div className="uz-left">
          <b>{money(me.balance)}</b>
          <span>left of {money(me.limit)}</span>
        </div>
        <div className="uz-bar">
          <UtilBar pct={pct} />
          <span className="uz-bar-meta">
            {pct}% used{pool.basis === 'family' ? ' of the family limit' : ''}
          </span>
        </div>
      </div>

      <dl className="ud-facts">
        <div>
          <dt>Used</dt>
          <dd>{money(me.used)}</dd>
        </div>
        <div>
          <dt>Approved claims</dt>
          <dd>{me.claims}</dd>
        </div>
        <div>
          <dt>Last claim</dt>
          <dd>{me.lastClaimAt ? date(me.lastClaimAt) : 'None yet'}</dd>
        </div>
        <div>
          <dt>Card no</dt>
          <dd className="mono">{cardNo || '—'}</dd>
        </div>
        <div>
          <dt>Date of birth</dt>
          <dd>{date(x.dob)}</dd>
        </div>
      </dl>

      {me.claimList.length > 0 && (
        <div className="ud-claim-list">
          <h3>Claims on this benefit</h3>
          <ul>
            {me.claimList.map((c, i) => {
              const row = (
                <>
                  <Icon name="file" />
                  <span className="ud-claim-no mono">{c.claimNo ?? 'Claim'}</span>
                  <span className="ud-claim-meta">
                    {money(c.amount)}
                    {c.approvedAt ? ` · ${date(c.approvedAt)}` : ''}
                  </span>
                  {c.claimNo && <Icon name="chev" />}
                </>
              )
              return (
                <li key={c.claimNo ?? i}>
                  {c.claimNo ? (
                    <Link to="/claims/$claimNo" params={{ claimNo: c.claimNo }} className="ud-claim">
                      {row}
                    </Link>
                  ) : (
                    <div className="ud-claim">{row}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </>
  )
}
