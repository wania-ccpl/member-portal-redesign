import { Fragment, type KeyboardEvent } from 'react'
import type { Benefit, Me, Policy } from '@/api/types'
import { Icon } from '@/components/icon'
import { InsurerLogo } from '@/components/insurer-logo'
import { Modal } from '@/components/modal'
import { BRAND } from '@/lib/whitelabel'
import { RELATION_LABEL, age, dmy, initials, money } from '@/lib/format'

interface CardProps {
  me: Me
  policy: Policy
}

const self = (me: Me) => me.people.find((p) => p.relation === 'self') ?? me.people[0]
export const cardNo = (me: Me, policyId: string) => self(me)?.cards.find((c) => c.policyId === policyId)?.cardNo ?? ''

/**
 * The four limits printed on a card (prototype cardBenefits). Demo benefits have named codes; live ones carry the
 * ccpl-api benefit code, so they are matched by category and name instead.
 */
export function cardBenefits(p: Policy): [string, string][] {
  const lim = (code: string, match: (b: Benefit) => boolean) => p.benefits.find((x) => x.covered && (x.code === code || match(x)))
  const amount = (b: Benefit | undefined) => (b?.limit === null || b?.limit === undefined ? '' : money(b.limit))
  const rows: [string, string][] = [
    ['Hospital Limit', amount(lim('HOSP', (b) => b.category === 'ipd' && !b.sublimitOf && !!b.limit))],
    ['Normal Delivery', amount(lim('MAT-N', (b) => b.category === 'mat' && /normal/i.test(b.name)))],
    ['Room Entitlement', lim('ROOM', () => false)?.note?.replace(' a day', '') ?? p.room],
    ['Cesarean Section', amount(lim('MAT-C', (b) => b.category === 'mat' && /c(a)?esarean|c-section/i.test(b.name)))],
  ]
  return rows.filter(([, v]) => v)
}

/** Full card, laid out like the old Crescent Care portal card (prototype healthCardMarkup). */
export function HealthCard({ me, policy: p }: CardProps) {
  const fam = me.people.filter((x) => x.relation !== 'self' && x.cards.some((c) => c.policyId === p.id))
  const org = p.company ?? p.insurer
  const kv: [string, string][] = [
    ['Card No', cardNo(me, p.id)],
    ['CNIC', me.cnicMasked],
    ['Policy No', p.policyNo],
    ['Gender/Age', `${me.gender}/${age(me.dob)}`],
    ['Category', p.plan],
    ['Policy Type', 'Takaful'],
  ]
  return (
    <div className="ccard oc">
      <div className="ccard-stripe" />
      <div className="ccard-main">
        <div className="oc-head">
          <div className="oc-brand">
            <img src={BRAND.logo} alt={BRAND.name} />
            <span>{BRAND.legalName}</span>
          </div>
          <InsurerLogo
            url={p.insurerLogoUrl}
            insurer={p.insurer}
            style={{ height: 40, maxWidth: 110, objectFit: 'contain' }}
            fallback={
              <span className="oc-org" title={org}>
                {initials(org)}
              </span>
            }
          />
        </div>

        <div className="oc-who">
          <div>
            <b>{me.name}</b>
            <span>{org}</span>
          </div>
          <div className="oc-dates">
            <div>
              <small>Effective Date</small>
              {dmy(p.startDate)}
            </div>
            <div>
              <small>Expiry Date</small>
              {dmy(p.endDate)}
            </div>
          </div>
        </div>

        <div className="oc-grid">
          <dl className="oc-kv">
            {kv.map(([k, v]) => (
              <Fragment key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </Fragment>
            ))}
          </dl>
          {fam.length ? (
            <table className="oc-fam">
              <thead>
                <tr>
                  <th>Family Members</th>
                  <th>Relation</th>
                  <th>Age</th>
                </tr>
              </thead>
              <tbody>
                {fam.map((x) => (
                  <tr key={x.id}>
                    <td>{x.name}</td>
                    <td>{RELATION_LABEL[x.relation].toUpperCase()}</td>
                    <td>{age(x.dob)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="oc-solo">Individual cover</p>
          )}
        </div>

        <div className="oc-ben-tag">BENEFITS COVERED</div>
        <dl className="oc-ben">
          {cardBenefits(p).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}

/**
 * Phone card: the shape of a real wallet card (85.6 × 54 mm ratio) with who it belongs to, the card number and how long
 * it is valid. The family and benefits are on the full card, one tap away (HealthCardModal).
 */
export function HealthCardMini({ me, policy: p, onOpen }: CardProps & { onOpen: () => void }) {
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onOpen()
    }
  }
  return (
    <div className="ccard-mini" role="button" tabIndex={0} aria-label={`Open the full ${p.name} card`} onClick={onOpen} onKeyDown={onKey}>
      <div className="ccard-stripe" />
      <div className="cm-main">
        <div className="cm-top">
          <img src={BRAND.logo} alt={BRAND.name} />
          <InsurerLogo
            url={p.insurerLogoUrl}
            insurer={p.insurer}
            style={{ height: 26, maxWidth: 90, objectFit: 'contain' }}
            fallback={<span className="cm-ins">{p.insurer}</span>}
          />
        </div>
        <div className="cm-who">
          <div className="cm-name">{me.name}</div>
          <div className="cm-co">{p.company ?? 'Personal Policy'}</div>
        </div>
        <div className="cm-facts">
          <div>
            <span>Card No</span>
            <b>{cardNo(me, p.id)}</b>
          </div>
          <div>
            <span>Valid till</span>
            <b>{dmy(p.endDate)}</b>
          </div>
        </div>
        <div className="cm-foot">
          <span>{p.name}</span>
          <span className="cm-open">
            Full card <Icon name="chev" size={14} />
          </span>
        </div>
      </div>
    </div>
  )
}

/** The full card in a pop-up (prototype showCard). */
export function HealthCardModal({ me, policy, open, onClose }: CardProps & { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} label={`${policy.name} health card`} className="cm-pop">
      <button className="cs-x cm-x" onClick={onClose} aria-label="Close">
        <Icon name="close" size={20} />
      </button>
      <HealthCard me={me} policy={policy} />
    </Modal>
  )
}

/**
 * Prototype printCard(): prints the card shown inside `container` (the active carousel slide's card, else the
 * first card), so the member can save it as a PDF.
 */
export function printHealthCard(container: HTMLElement | null) {
  const root = container ?? document
  const card = root.querySelector<HTMLElement>('.carousel-slide.on .ccard') ?? root.querySelector<HTMLElement>('.ccard')
  if (!card) return
  document.querySelectorAll('.ccard').forEach((x) => x.classList.remove('printme'))
  card.classList.add('printme')
  document.body.classList.add('printing')
  window.print()
  document.body.classList.remove('printing')
  card.classList.remove('printme')
}
