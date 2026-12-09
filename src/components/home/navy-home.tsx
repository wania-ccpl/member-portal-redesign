/*
  Home in the Navy Bento look (2026-12 redesign): a navy cover panel with the brand rings, then tiles.
  Phones (NavyPhoneHome) and laptops (NavyDeskHome) keep separate layouts; both use the same data and links as
  the screens they replace, so nothing a member can do has changed.
*/
import { Link } from '@tanstack/react-router'
import { type CSSProperties, type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useAllClaims, useClaims, useCurrentPolicy, useLogoSrc, useUtilization } from '@/api/queries'
import type { Claim, Me, Policy } from '@/api/types'
import { downloadCard } from '@/components/app/card-download'
import { CardFlip } from '@/components/app/card-flip'
import { Glyph, type GlyphName } from '@/components/app/glyph'
import { HELPLINE, HELPLINE_TEL, SoonSheet, SosButton } from '@/components/app/sheets'
import { flowSteps } from '@/components/claims/claim-logic'
import { cardNo } from '@/components/health-card'
import { AccountMenu } from '@/components/layout/account-menu'
import { BrandMarks } from '@/components/app/brand-marks'
import { ErrorState, LoadingCards } from '@/components/states'
import { ST, isOpen } from '@/lib/claim-status'
import { dmy, firstName, money } from '@/lib/format'
import { BRAND } from '@/lib/whitelabel'

/**
 * Home's entrance plays on the first Home view of a visit only (Home is opened many times a day; after that it
 * appears at once). Right after sign-in it waits for the intro to open onto the app.
 */
function useEntrance(): { enter: boolean; base: number; style: CSSProperties } {
  const [state] = useState(() => {
    try {
      const first = !sessionStorage.getItem('mp-home-entered')
      const afterIntro = sessionStorage.getItem('mp-intro') === '1'
      sessionStorage.setItem('mp-home-entered', '1')
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
      return { enter: first, base: afterIntro ? (reduce ? 900 : 2300) : 0 }
    } catch {
      return { enter: false, base: 0 }
    }
  })
  return { enter: state.enter, base: state.base, style: { ['--nv-base' as string]: `${state.base}ms` } }
}



/** Services on the way: a "Soon" tile on phone Home opens a short note instead of a page. */
const SOON = {
  Pharmacy: { title: 'Temporarily unavailable', text: 'Medicine at your doorstep is not available right now. We will let you know as soon as it is.' },
  'Lab tests': { title: 'Temporarily unavailable', text: 'Lab tests at your doorstep are not available right now. We will let you know as soon as they are.' },
  'AI Vitals': {
    title: 'AI Vitals is coming soon',
    text: 'A 30-second face scan with your phone camera will estimate your pulse, breathing and stress. For wellness only, not a medical test. The video stays on your phone.',
  },
} as const
type Soon = keyof typeof SOON

/** The figures on the navy panel: what is left of hospital and OPD cover, from utilization (limits as fallback). */
function useCover(me: Me, policy: Policy) {
  const util = useUtilization(policy.id)
  const pools = util.data ?? []
  const pool = (code: string, cat: string) =>
    pools.find((p) => p.code === code) ?? pools.find((p) => policy.benefits.find((b) => b.code === p.code)?.category === cat)
  const limit = (cat: string) => policy.benefits.find((b) => b.category === cat && !b.sublimitOf && b.limit)?.limit ?? null
  const hosp = pool('HOSP', 'ipd')
  const opd = pool('OPD', 'opd')
  const people = me.people.filter((p) => p.cards.some((c) => c.policyId === policy.id)).length
  return {
    hospital: hosp ? hosp.balance : limit('ipd'),
    opd: opd ? opd.balance : limit('opd'),
    opdUsed: opd && opd.limit ? Math.round((opd.used / opd.limit) * 100) : null,
    opdLimit: opd ? opd.limit : limit('opd'),
    maternity: limit('mat'),
    people,
    pending: util.isPending,
  }
}

const Rings = () => (
  <span className="nv-rings-clip" aria-hidden="true">
    <span className="nv-rings">
      <i />
      <i />
      <i />
    </span>
  </span>
)

function Gauge({ people }: { people: number }) {
  return (
    <span className="nv-gauge" role="img" aria-label={`${people} ${people === 1 ? 'person' : 'people'} covered`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="g-arc g1" cx="50" cy="50" r="44" pathLength="100" />
        <circle className="g-arc g2" cx="50" cy="50" r="44" pathLength="100" />
        <circle className="g-arc g3" cx="50" cy="50" r="44" pathLength="100" />
      </svg>
      <span>
        <span>
          <small>Covered</small>
          <b>{people}</b>
          <small>{people === 1 ? 'person' : 'people'}</small>
        </span>
      </span>
    </span>
  )
}

function PolicyDots({ policies, policy, setPolicyId }: { policies: Policy[]; policy: Policy; setPolicyId: (id: string) => void }) {
  if (policies.length < 2) return null
  return (
    <span className="nv-dots" role="group" aria-label="Choose policy">
      {policies.map((p) => (
        <button key={p.id} className={p.id === policy.id ? 'on' : undefined} aria-label={p.name} aria-pressed={p.id === policy.id} onClick={() => setPolicyId(p.id)} />
      ))}
    </span>
  )
}

/** The claim steps as a slim bar: done steps blue, the current one red when it waits on the member. */
function Steps({ claim }: { claim: Claim }) {
  const steps = flowSteps(claim)
  return (
    <span className="nv-steps" aria-hidden="true">
      {steps.map((s) => (
        <i key={s.status} className={s.state === 'todo' ? undefined : s.status === 'action_needed' && s.state === 'cur' ? 'warn' : 'on'} />
      ))}
    </span>
  )
}

const typeOf = (c: Claim) => (c.kind === 'reimbursement' ? c.claimType : 'Hospital pre-approval')

/**
 * The red banner for claims waiting on the member's documents: its own block at the top, never mixed into a list.
 * One claim opens that claim; several open My Claims filtered to them.
 */
function NeedsAlert({ me, waiting }: { me: Me; waiting: Claim[] }) {
  const first = waiting[0]
  if (!first) return null
  const many = waiting.length > 1
  const who = me.people.find((p) => p.id === first.patientId)
  const n = first.missingDocuments.length
  // a notice slip: the count on a torn-off stub, a small "Action needed" label, then what and where
  const body = (
    <>
      <span className="nv-stub" aria-hidden="true">
        <b>{many ? waiting.length : n}</b>
        <small>{many ? 'claims' : n > 1 ? 'docs' : 'doc'}</small>
      </span>
      <span className="grow">
        <span className="nv-eyebrow">Action needed</span>
        <span className="nv-t">
          {many
            ? `${waiting.length} claims need documents`
            : `${who ? `${firstName(who.name)}'s` : 'A'} claim needs ${n > 1 ? `${n} documents` : 'a document'}`}
        </span>
        <span className="nv-s">
          {many ? (
            'Send them so your claims can continue'
          ) : (
            <>
              {first.place} · <span className="nv-nw">{money(first.claimed)}</span>
            </>
          )}
        </span>
      </span>
      <span className="nv-act">
        Send documents <Glyph name="chev" size={16} />
      </span>
    </>
  )
  return many ? (
    <Link className="nv-tile nv-row nv-alert" to="/claims" search={{ tab: 'open', status: 'action_needed' }} role="alert" data-tour="attention">
      {body}
    </Link>
  ) : (
    <Link className="nv-tile nv-row nv-alert" to="/claims/$claimNo" params={{ claimNo: first.claimNo }} role="alert" data-tour="attention">
      {body}
    </Link>
  )
}

/**
 * Home's claims in progress (phone and laptop), each with its status and progress bar. It replaces the count tile
 * and the tracking bar, which showed the same claims twice. Claims waiting on documents are in the red banner above
 * (NeedsAlert), so they are left out here. `empty` decides what shows when nothing else is in progress.
 */
function YourClaims({ me, policy, policies, max, empty, summary }: { me: Me; policy: Policy; policies: Policy[]; max: number; empty: 'hide' | 'note'; summary?: boolean }) {
  const all = useAllClaims(policies)
  const claims = useClaims(policy.id)
  const waiting = all.data.filter((c) => c.status === 'action_needed')
  const open = (claims.data ?? []).filter(isOpen)
  const rows = open.filter((c) => c.status !== 'action_needed').slice(0, max)
  if (empty === 'hide' && !rows.length) return null
  return (
    <section className="nv-tile yc" aria-label="Your claims" data-tour="claims">
      <div className="sec-head">
        <h2>Your claims</h2>
        <Link className="sec-link" to="/claims">
          View all <Glyph name="chev" size={14} />
        </Link>
      </div>
      {claims.isPending && !rows.length ? (
        <div className="skel" style={{ height: 72 }} aria-busy="true" />
      ) : claims.error && !rows.length ? (
        <ErrorState error={claims.error} onRetry={() => void claims.refetch()} />
      ) : rows.length ? (
        <ul className="yc-list">
          {rows.map((c) => {
            const who = me.people.find((p) => p.id === c.patientId)
            return (
              <li key={c.claimNo}>
                <Link className="yc-row" to="/claims/$claimNo" params={{ claimNo: c.claimNo }}>
                  <span className="yc-top">
                    <b>
                      {who ? `${firstName(who.name)}'s` : 'Your'} {typeOf(c)}
                    </b>
                    <b className="yc-amt">{money(c.claimed)}</b>
                  </span>
                  <span className="yc-mid">
                    <span className="yc-st">
                      {ST[c.status].label} · {c.place}
                    </span>
                  </span>
                  <Steps claim={c} />
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="small muted">{waiting.length ? 'Nothing else in progress.' : 'No claims in progress. Paid a bill? You can claim it back anytime.'}</p>
      )}
      {summary && claims.data && (
        <div className="nv-claimsum">
          <Link to="/claims">
            <b>{open.length}</b> in progress
          </Link>
          <Link to="/claims" search={{ tab: 'done' }}>
            <b>{claims.data.length - open.length}</b> completed
          </Link>
        </div>
      )}
    </section>
  )
}

const Chip = ({ icon, label, to, search, soon, onSoon }: { icon: GlyphName; label: string; to?: string; search?: object; soon?: Soon; onSoon?: (s: Soon) => void }) =>
  soon ? (
    <button type="button" className="nv-chip" onClick={() => onSoon?.(soon)} aria-label={`${label}, coming soon`}>
      <em aria-hidden="true">Soon</em>
      <Glyph name={icon} size={20} />
      {label}
    </button>
  ) : (
    <Link className="nv-chip" to={to as never} search={search as never}>
      <Glyph name={icon} size={20} />
      {label}
    </Link>
  )

/** An amount that counts up when it first appears (laptop home); shown at once for reduced motion. */
function CountUp({ value, animate = true, delay = 0 }: { value: number | null; animate?: boolean; delay?: number }) {
  const [shown, setShown] = useState(animate ? 0 : (value ?? 0))
  useEffect(() => {
    if (value == null || !animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return setShown(value ?? 0)
    let raf = 0
    const start = performance.now() + delay
    const tick = (t: number) => {
      const k = Math.max(0, Math.min(1, (t - start) / 900))
      setShown(Math.round(value * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, animate, delay])
  return <>{value == null ? money(null) : money(shown)}</>
}

/**
 * Swipe sideways to switch policy (phones): the panel follows the finger, and past 60px it moves to the next or
 * previous policy, whose figures slide in from that side. Vertical scrolling is untouched: the gesture only takes
 * over once the finger has clearly moved sideways (touch-action: pan-y does the rest).
 */
function useSwipe(onPrev: () => void, onNext: () => void, enabled: boolean) {
  const start = useRef<{ x: number; y: number; axis?: 'x' | 'y' } | null>(null)
  const [dx, setDx] = useState(0)
  const [from, setFrom] = useState<'left' | 'right' | null>(null)
  const end = (e: ReactPointerEvent<HTMLElement>) => {
    const s = start.current
    start.current = null
    setDx(0)
    if (!s || s.axis !== 'x') return
    const d = e.clientX - s.x
    if (d < -60) {
      setFrom('right')
      onNext()
    } else if (d > 60) {
      setFrom('left')
      onPrev()
    }
  }
  return {
    from,
    handlers: enabled
      ? {
          onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
            if (e.pointerType !== 'mouse') start.current = { x: e.clientX, y: e.clientY }
          },
          onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
            const s = start.current
            if (!s) return
            const ddx = e.clientX - s.x
            const ddy = e.clientY - s.y
            if (!s.axis) {
              if (Math.abs(ddx) < 8 && Math.abs(ddy) < 8) return
              s.axis = Math.abs(ddx) > Math.abs(ddy) ? 'x' : 'y'
              if (s.axis === 'x') e.currentTarget.setPointerCapture(e.pointerId)
            }
            if (s.axis === 'x') setDx(ddx)
          },
          onPointerUp: end,
          onPointerCancel: end,
        }
      : {},
    style: { transform: dx ? `translateX(${dx}px)` : undefined, transition: dx ? 'none' : undefined } as CSSProperties,
  }
}

// ------------------------------------------------------------------------------------------------ phone

export function NavyPhoneHome() {
  const { me, policy, policies, setPolicyId } = useCurrentPolicy()
  const all = useAllClaims(policies)
  const [soon, setSoon] = useState<Soon | null>(null)
  const cover = useCover(me ?? ({ people: [] } as unknown as Me), policy ?? ({ id: undefined, benefits: [] } as unknown as Policy))
  const entrance = useEntrance()
  const stepRef = useRef<(d: number) => void>(() => undefined)
  const swipe = useSwipe(() => stepRef.current(-1), () => stepRef.current(1), policies.length > 1)

  if (!me || !policy) return <LoadingCards count={3} />

  const waiting = all.data.find((c) => c.status === 'action_needed')
  const idx = policies.findIndex((p) => p.id === policy.id)
  stepRef.current = (d: number) => setPolicyId(policies[(idx + d + policies.length) % policies.length]!.id)

  return (
    <div className={`nv-phone${entrance.enter ? ' nv-enter' : ''}`} style={entrance.style}>
      <section className="nv-hero">
        <Rings />
        <div className="nv-bar">
          <BrandMarks />
          <div className="nv-hi">
            <b>Member Portal</b>
            <span className="nv-soft">{BRAND.name}</span>
          </div>
          <Link className="nv-glass" to="/claims" aria-label="Claim updates" data-tour="bell">
            <Glyph name="bell" />
            {waiting && <span className="nv-dot">1</span>}
          </Link>
          <SosButton tour="sos" />
          <AccountMenu band />
        </div>
        <div className="nv-greet">
          Assalam o Alaikum, <b>{firstName(me.name)}</b>
        </div>

        <div className="nv-swipe" {...swipe.handlers} style={swipe.style}>
        <div key={policy.id} className={`nv-swipe-in${swipe.from ? ` from-${swipe.from}` : ''}`}>
        <div className="nv-cover" data-tour="cover">
          <Gauge people={cover.people} />
          <div style={{ minWidth: 0 }}>
            <div className="small nv-soft">Hospital cover available</div>
            <div className="nv-amount">{cover.pending ? '…' : <CountUp value={cover.hospital} animate={entrance.enter} delay={entrance.base} />}</div>
            <div className="small nv-soft">
              {policy.name} · till {dmy(policy.endDate)}
            </div>
          </div>
        </div>
        <div className="nv-stats">
          <div className="nv-stat">
            <small>OPD left</small>
            <b>{cover.pending ? '…' : money(cover.opd)}</b>
          </div>
          <div className="nv-stat">
            <small>Room</small>
            <b>{policy.room}</b>
          </div>
        </div>
        </div>
        </div>
        {policies.length > 1 && (
          <div className="row between" style={{ marginTop: 14 }}>
            <span className="small nv-soft">
              Policy {idx + 1} of {policies.length} · swipe to switch
            </span>
            <PolicyDots policies={policies} policy={policy} setPolicyId={setPolicyId} />
          </div>
        )}
      </section>

      <section className="nv-cardsec" aria-label="Health card" data-tour="card">
        <CardFlip key={policy.id} me={me} policy={policy} />
        <div className="nv-cardmeta">
          <span>Tap the card to see your family</span>
          <Link to="/card">
            Open card <Glyph name="chev" size={15} />
          </Link>
        </div>
      </section>

      <div className="nv-body">
        <NeedsAlert me={me} waiting={all.data.filter((c) => c.status === 'action_needed')} />
        <YourClaims me={me} policy={policy} policies={policies} max={3} empty="hide" />

        <div className="nv-grid">
          {/* a claim ticket: a perforated stub on the right holds the + */}
          <Link className="nv-tile nv-row nv-wide nv-blue nv-ticket" to="/claims/new" data-tour="new-claim">
            <span className="grow">
              <span className="nv-t">New claim</span>
              <span className="nv-s">Money back or pre-approval</span>
            </span>
            <span className="nv-ticket-go" aria-hidden="true">
              <Glyph name="plus" />
            </span>
          </Link>
        </div>

        {/* plain list rows, like a settings list: icon, name and a line of help, an arrow */}
        <nav className="nv-care" aria-label="Get care">
          <Link className="nv-care-row" to="/hospitals">
            <Glyph name="hosp" size={20} />
            <span className="grow">
              <span className="nv-care-t">Hospitals</span>
              <span className="nv-care-s">Cashless treatment near you</span>
            </span>
            <Glyph name="chev" size={18} />
          </Link>
          <Link className="nv-care-row" to="/doctor">
            <Glyph name="video" size={20} />
            <span className="grow">
              <span className="nv-care-t">Doctor online</span>
              <span className="nv-care-s">Video call a GP</span>
            </span>
            <Glyph name="chev" size={18} />
          </Link>
        </nav>

        <p className="nv-sec">More services</p>
        <div className="nv-chips" data-tour="services">
          <Chip icon="clock" label="Pre-approval" to="/claims/new" search={{ kind: 'preauth' }} />
          <Chip icon="chart" label="Utilization" to="/utilization" />
          <Chip icon="tag" label="Discounts" to="/discounts" />
          <Chip icon="folder" label="Health records" to="/health" />
          <Chip icon="scale" label="BMI" to="/bmi" />
          <Chip icon="users" label="My family" to="/profile" />
          <Chip icon="receipt" label="Reimburse" to="/claims/new" search={{ kind: 'reimbursement' }} />
          <Chip icon="cal" label="Appointments" to="/appointments" />
          <Chip icon="pill" label="Pharmacy" soon="Pharmacy" onSoon={setSoon} />
          <Chip icon="flask" label="Lab tests" soon="Lab tests" onSoon={setSoon} />
          <Chip icon="scan" label="AI Vitals" soon="AI Vitals" onSoon={setSoon} />
        </div>

        <a className="nv-tile nv-row nv-help" href={`tel:${HELPLINE_TEL}`}>
          <span className="nv-ico">
            <Glyph name="head" />
          </span>
          <span>
            <span className="nv-t">We're here 24/7</span>
            <span className="nv-s">Call {HELPLINE}</span>
          </span>
        </a>
      </div>

      <SoonSheet open={!!soon} title={soon ? SOON[soon].title : ''} text={soon ? SOON[soon].text : ''} onClose={() => setSoon(null)} />
    </div>
  )
}

// ------------------------------------------------------------------------------------------------ laptop



export function NavyDeskHome() {
  const { me, policy, policies, setPolicyId, isPending, error, refetch } = useCurrentPolicy()
  const all = useAllClaims(policies)
  const logo = useLogoSrc(policy?.insurerLogoUrl)
  const cover = useCover(me ?? ({ people: [] } as unknown as Me), policy ?? ({ id: undefined, benefits: [] } as unknown as Policy))
  const entrance = useEntrance()
  const base = entrance.base

  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (isPending || !me || !policy) return <LoadingCards count={4} />

  const waiting = all.data.filter((c) => c.status === 'action_needed')
  const idx = policies.findIndex((p) => p.id === policy.id)
  const go = (d: number) => setPolicyId(policies[(idx + d + policies.length) % policies.length]!.id)

  const download = () =>
    downloadCard(me, policy, logo).then(() => toast.success('Card saved to your downloads'), () => toast.error('Could not save the card. Please try again.'))

  return (
    <div className={`nv-desk2${entrance.enter ? ' nv-enter' : ''}`} style={entrance.style}>
      <section className="nv-hero" aria-label="Your cover" data-tour="cover">
        <Rings />
        <div className="small nv-soft">
          {policy.company ?? 'Personal policy'} · <b style={{ color: '#fff' }}>{policy.type}</b>
        </div>
        <div className="row" style={{ gap: 18, alignItems: 'center' }}>
          <Gauge people={cover.people} />
          <div style={{ minWidth: 0 }}>
            <div className="small nv-soft">Hospital cover available</div>
            <div className="nv-amount">{cover.pending ? '…' : <CountUp value={cover.hospital} animate={entrance.enter} delay={base} />}</div>
            <div className="small nv-soft">
              {policy.name} · till {dmy(policy.endDate)}
            </div>
          </div>
        </div>
        <div className="nv-stats">
          <div className="nv-stat">
            <small>OPD left</small>
            <b>{cover.pending ? '…' : <CountUp value={cover.opd} animate={entrance.enter} delay={base} />}</b>
          </div>
          <div className="nv-stat">
            <small>Room</small>
            <b>{policy.room}</b>
          </div>
          {cover.maternity != null && (
            <div className="nv-stat">
              <small>Maternity</small>
              <b>{money(cover.maternity)}</b>
            </div>
          )}
        </div>
        {cover.opdUsed != null && (
          <div className="nv-meter">
            <div className="row between small">
              <span className="nv-soft">OPD used this year</span>
              <b>
                {cover.opdUsed}% of {money(cover.opdLimit)}
              </b>
            </div>
            <span className="nv-meter-bar" aria-hidden="true">
              <i style={{ transform: `scaleX(${Math.min(1, cover.opdUsed / 100)})` }} />
            </span>
          </div>
        )}
        <div className="nv-links">
          <Link to="/utilization">Full utilization</Link>
          <Link to="/salient">Salient features</Link>
          <Link to="/profile">Profile &amp; family</Link>
        </div>
      </section>

      <section className="nv-tile nv-cardbox" aria-label="Health card" data-tour="card">
        <div className="row between" style={{ gap: 8 }}>
          <span className="nv-t sec-t">
            My health card
            {policies.length > 1 && (
              <span className="nv-s" style={{ display: 'inline', marginLeft: 6 }}>
                {idx + 1} of {policies.length}
              </span>
            )}
          </span>
          <div className="row" style={{ gap: 6 }}>
            {policies.length > 1 && (
              <>
                <button className="btn btn-icon" style={{ width: 34, height: 34, minHeight: 34 }} aria-label="Previous policy" onClick={() => go(-1)}>
                  <Glyph name="back" size={16} />
                </button>
                <button className="btn btn-icon" style={{ width: 34, height: 34, minHeight: 34 }} aria-label="Next policy" onClick={() => go(1)}>
                  <Glyph name="chev" size={16} />
                </button>
              </>
            )}
            <button className="btn btn-soft" style={{ minHeight: 34, padding: '0 12px', fontSize: 13 }} onClick={download}>
              <Glyph name="download" size={15} /> Download
            </button>
            <Link className="btn btn-secondary" style={{ minHeight: 34, padding: '0 12px', fontSize: 13 }} to="/card">
              Open
            </Link>
          </div>
        </div>
        {/* the facts a hospital desk asks for, large enough to read across the counter; the full card is one tap away */}
        <Link to="/card" className="hc-facts" aria-label="Open my health card">
          <span className="hc-who">
            <small>Member</small>
            <b>{me.name}</b>
          </span>
          <span className="hc-no">
            <small>Card number</small>
            <b>{cardNo(me, policy.id)}</b>
          </span>
          <span className="hc-kv">
            <span>
              <small>Policy</small>
              <b>{policy.name}</b>
              <em>{policy.policyNo}</em>
            </span>
            <span>
              <small>Valid till</small>
              <b>{dmy(policy.endDate)}</b>
            </span>
            <span>
              <small>Room</small>
              <b>{policy.room}</b>
            </span>
            <span>
              <small>Covered</small>
              <b>
                {cover.people} {cover.people === 1 ? 'person' : 'people'}
              </b>
            </span>
          </span>
          <span className="hc-view">
            Show this at the hospital desk · <u>View full card</u> <Glyph name="chev" size={14} />
          </span>
        </Link>
      </section>

      <div className="nv-row3">
        <div className="nv-stack">
          <NeedsAlert me={me} waiting={waiting} />
          <Link className="nv-tile nv-row nv-blue nv-ticket" to="/claims/new" data-tour="new-claim">
            <span className="grow">
              <span className="nv-t">New claim</span>
              <span className="nv-s">Money back or pre-approval</span>
            </span>
            <span className="nv-ticket-go" aria-hidden="true">
              <Glyph name="plus" />
            </span>
          </Link>
        </div>


        <YourClaims me={me} policy={policy} policies={policies} max={3} empty="note" summary />
      </div>
    </div>
  )
}
