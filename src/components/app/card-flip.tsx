import { type KeyboardEvent, useState } from 'react'
import type { Me, Policy } from '@/api/types'
import { cardBenefits, cardNo } from '@/components/health-card'
import { InsurerLogo } from '@/components/insurer-logo'
import { BRAND } from '@/lib/whitelabel'
import { RELATION_LABEL, age, dmy } from '@/lib/format'

/**
 * The Crescent Care health card as printed (logos, red rule, policy no, member, dates, card no, policy type, benefits
 * covered). Tap or Enter flips it: the back has the CNIC, gender/age, category and the family on this card.
 */
export function CardFlip({ me, policy: p }: { me: Me; policy: Policy }) {
  const [back, setBack] = useState(false)
  const fam = me.people.filter((x) => x.relation !== 'self' && x.cards.some((c) => c.policyId === p.id))
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setBack((b) => !b)
    }
  }
  return (
    <div
      className={`m-flip${back ? ' is-back' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={back ? 'Health card, back. Tap to see the front' : 'Health card, front. Tap to see your family'}
      onClick={() => setBack((b) => !b)}
      onKeyDown={onKey}
    >
      <div className="m-flip-in">
        <div className="m-oc" aria-hidden={back}>
          <div className="m-stripe" />
          <div className="m-oc-m">
            <div className="m-oc-head">
              <div className="m-oc-brand">
                <img src={BRAND.logo} alt="" />
                {BRAND.legalName}
              </div>
              <InsurerLogo url={p.insurerLogoUrl} insurer={p.insurer} className="m-oc-ins" fallback={<b className="m-oc-insname">{p.insurer}</b>} />
            </div>
            <div className="m-oc-pno">{p.policyNo}</div>
            <div className="m-oc-who">
              <div style={{ minWidth: 0 }}>
                <b>{me.name}</b>
                <span>{p.company ?? 'Personal policy'}</span>
              </div>
              <div className="m-oc-dates">
                <div>
                  <small>Effective Date</small>
                  <b>{dmy(p.startDate)}</b>
                </div>
                <div>
                  <small>Expiry Date</small>
                  <b>{dmy(p.endDate)}</b>
                </div>
              </div>
            </div>
            <dl className="m-oc-kv">
              <dt>Card No</dt>
              <dd>{cardNo(me, p.id)}</dd>
              <dt>Policy Type</dt>
              <dd>Takaful</dd>
            </dl>
            <div className="m-oc-tag">BENEFITS COVERED</div>
            <dl className="m-oc-ben">
              {cardBenefits(p).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v.replace(/^Rss*/, '')}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="m-oc is-b" aria-hidden={!back}>
          <div className="m-stripe" />
          <div className="m-oc-m">
            <dl className="m-oc-kv" style={{ marginTop: 0 }}>
              <dt>CNIC</dt>
              <dd>{me.cnicMasked}</dd>
              <dt>Gender/Age</dt>
              <dd>
                {me.gender}/{age(me.dob)}
              </dd>
              <dt>Category</dt>
              <dd>{p.plan}</dd>
            </dl>
            {fam.length ? (
              <table className="m-oc-fam">
                <thead>
                  <tr>
                    <th>Family Members</th>
                    <th>Relation</th>
                    <th>Age</th>
                  </tr>
                </thead>
                <tbody>
                  {fam.slice(0, 5).map((x) => (
                    <tr key={x.id}>
                      <td>{x.name}</td>
                      <td>{RELATION_LABEL[x.relation].toUpperCase()}</td>
                      <td>{age(x.dob)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="m-oc-solo">Individual cover</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
