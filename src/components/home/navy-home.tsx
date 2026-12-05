/*
  Home in the Navy Bento look (2026-12 redesign): a navy cover panel with the brand rings, then tiles.
  Phones (NavyPhoneHome) and laptops (NavyDeskHome) keep separate layouts; both use the same data and links as
  the screens they replace, so nothing a member can do has changed.
*/
import { Link } from '@tanstack/react-router'
import { type CSSProperties, type PointerEvent as ReactPointerEvent, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useAllClaims, useClaims, useCurrentPolicy, useLogoSrc, useUtilization } from '@/api/queries'
import type { Claim, Me, Policy } from '@/api/types'
import { downloadCard } from '@/components/app/card-download'
import { Glyph, type GlyphName } from '@/components/app/glyph'
import { HELPLINE, HELPLINE_TEL, SoonSheet, SosSheet } from '@/components/app/sheets'
import { flowSteps } from '@/components/claims/claim-logic'
import { HealthCard, cardNo } from '@/components/health-card'
import { ErrorState, LoadingCards } from '@/components/states'
import { ST, isOpen } from '@/lib/claim-status'
import { dmy, firstName, money } from '@/lib/format'

/** Asks the app shell to open the side menu (the shell owns the drawer). */
export const openDrawer = () => window.dispatchEvent(new Event('mp:drawer'))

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
      return { enter: first, base: afterIntro ? 2300 : 0 }
    } catch {
      return { enter: false, base: 0 }
    }
  })
  return { enter: state.enter, base: state.base, style: { ['--nv-base' as string]: `${state.base}ms` } }
}

const urduSoon = () => toast('Urdu: Urdu translations available in the production build.')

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
  <span className="nv-rings" aria-hidden="true">
    <i />
    <i />
    <i />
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

const Chip = ({ icon, label, to, search, soon, onSoon }: { icon: GlyphName; label: string; to?: string; search?: object; soon?: Soon; onSoon?: (s: Soon) => void }) =>
  soon ? (
    <button type="button" className="nv-chip" onClick={() => onSoon?.(soon)}>
      <em>Soon</em>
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

// ------------------------------------------------------------------------------------------------ phone

export function NavyPhoneHome() {
  const { me, policy, policies, setPolicyId } = useCurrentPolicy()
  const all = useAllClaims(policies)
  const claims = useClaims(policy?.id)
  const [soon, setSoon] = useState<Soon | null>(null)
  const [sos, setSos] = useState(false)
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null)
  const cover = useCover(me ?? ({ people: [] } as unknown as Me), policy ?? ({ id: undefined, benefits: [] } as unknown as Policy))
  const entrance = useEntrance()

  if (!me || !policy) return <LoadingCards count={3} />

  const waiting = all.data.find((c) => c.status === 'action_needed')
  const patient = waiting && me.people.find((p) => p.id === waiting.patientId)
  const open = (claims.data ?? []).filter(isOpen)
  const tracking = open.find((c) => c.claimNo !== waiting?.claimNo) ?? open[0]
  const trackingWho = tracking && me.people.find((p) => p.id === tracking.patientId)
  const openSos = () => {
    setSos(true)
    navigator.geolocation?.getCurrentPosition((pos) => setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude }), () => undefined, { timeout: 6000 })
  }

  return (
    <div className={`nv-phone${entrance.enter ? ' nv-enter' : ''}`} style={entrance.style}>
      <section className="nv-hero">
        <Rings />
        <div className="nv-bar">
          <button className="nv-glass" onClick={openDrawer} aria-label="Open menu">
            <Glyph name="menu" />
          </button>
          <div className="nv-hi nv-soft">
            Assalam o Alaikum
            <b>{firstName(me.name)}</b>
          </div>
          <button className="nv-glass" lang="ur" onClick={urduSoon} aria-label="Urdu">
            اردو
          </button>
          <Link className="nv-glass" to="/claims" aria-label="Claim updates">
            <Glyph name="bell" />
            {waiting && <span className="nv-dot">1</span>}
          </Link>
          <button className="nv-sos" onClick={openSos}>
            <Glyph name="alert" size={18} />
            SOS
          </button>
        </div>

        <div className="nv-cover">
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
        {policies.length > 1 && (
          <div className="row between" style={{ marginTop: 14 }}>
            <span className="small nv-soft">
              Policy {policies.findIndex((p) => p.id === policy.id) + 1} of {policies.length}
            </span>
            <PolicyDots policies={policies} policy={policy} setPolicyId={setPolicyId} />
          </div>
        )}
      </section>

      <div className="nv-body">
        {waiting && (
          <Link className="nv-tile nv-row nv-alert" to="/claims/$claimNo" params={{ claimNo: waiting.claimNo }}>
            <span className="nv-ico">
              <Glyph name="alert" size={20} />
            </span>
            <span className="grow">
              <span className="nv-t">
                {patient ? `${firstName(patient.name)}'s claim` : 'A claim'} needs{' '}
                {waiting.missingDocuments.length > 1 ? `${waiting.missingDocuments.length} documents` : 'a document'}
              </span>
              <span className="nv-s">
                {waiting.claimType} · {waiting.place} · {money(waiting.claimed)}
              </span>
            </span>
            <span className="nv-act">Send</span>
          </Link>
        )}

        <div className="nv-grid">
          <Link className="nv-tile nv-blue" to="/claims/new" style={{ justifyContent: 'space-between', gap: 20 }}>
            <span className="nv-ico">
              <Glyph name="plus" />
            </span>
            <span>
              <span className="nv-t">New claim</span>
              <span className="nv-s">Money back or pre-approval</span>
            </span>
          </Link>
          <Link className="nv-tile" to="/claims">
            <span className="nv-s" style={{ fontWeight: 600 }}>
              Claims
            </span>
            <span className="nv-big">{claims.isPending ? '…' : open.length}</span>
            <span className="nv-s">in progress · track all</span>
          </Link>

          <Link className="nv-tile nv-row nv-wide" to="/card">
            <span className="nv-minicard" aria-hidden="true">
              <span>{cardNo(me, policy.id)}</span>
            </span>
            <span className="grow">
              <span className="nv-t">My health card</span>
              <span className="nv-s">Valid till {dmy(policy.endDate)} · show at the hospital</span>
            </span>
            <Glyph name="chev" size={18} />
          </Link>

          <Link className="nv-tile" to="/hospitals">
            <span className="nv-ico" style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}>
              <Glyph name="hosp" />
            </span>
            <span>
              <span className="nv-t">Hospitals</span>
              <span className="nv-s">Cashless near you</span>
            </span>
          </Link>
          <Link className="nv-tile nv-green" to="/doctor">
            <span className="nv-ico">
              <Glyph name="video" />
            </span>
            <span>
              <span className="nv-t">Doctor online</span>
              <span className="nv-s">Video call a GP</span>
            </span>
          </Link>

          {tracking && (
            <Link className="nv-tile nv-wide" to="/claims/$claimNo" params={{ claimNo: tracking.claimNo }}>
              <span className="row between" style={{ gap: 8 }}>
                <span className="nv-t" style={{ fontSize: 14 }}>
                  {trackingWho ? `${firstName(trackingWho.name)}'s` : 'Your'} {tracking.claimType} claim · {money(tracking.claimed)}
                </span>
                <span className="small" style={{ color: 'var(--brand)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                  {ST[tracking.status].label}
                </span>
              </span>
              <Steps claim={tracking} />
            </Link>
          )}
        </div>

        <p className="nv-sec">More services</p>
        <div className="nv-chips">
          <Chip icon="clock" label="Pre-approval" to="/claims/new" search={{ kind: 'preauth' }} />
          <Chip icon="chart" label="Utilization" to="/utilization" />
          <Chip icon="tag" label="Discounts" to="/discounts" />
          <Chip icon="folder" label="Health records" to="/health" />
          <Chip icon="scale" label="BMI" to="/bmi" />
          <Chip icon="doc" label="Salient features" to="/salient" />
          <Chip icon="users" label="My family" to="/profile" />
          <Chip icon="receipt" label="Reimburse" to="/claims/new" search={{ kind: 'reimbursement' }} />
          <Chip icon="pill" label="Pharmacy" soon="Pharmacy" onSoon={setSoon} />
          <Chip icon="flask" label="Lab tests" soon="Lab tests" onSoon={setSoon} />
          <Chip icon="scan" label="AI Vitals" soon="AI Vitals" onSoon={setSoon} />
          <Chip icon="cal" label="Appointments" to="/appointments" />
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
      <SosSheet open={sos} onClose={() => setSos(false)} here={here} />
    </div>
  )
}

// ------------------------------------------------------------------------------------------------ laptop



/** A service on the laptop home: icon tile and label, like the phone's chips but roomier. */
function Service({ icon, tone, label, sub, to, search }: { icon: GlyphName; tone: string; label: string; sub: string; to: string; search?: object }) {
  return (
    <Link className="nv-svc" to={to as never} search={search as never}>
      <span className={`nv-svc-ico t-${tone}`}>
        <Glyph name={icon} size={22} />
      </span>
      <span>
        <b>{label}</b>
        <small>{sub}</small>
      </span>
    </Link>
  )
}

export function NavyDeskHome() {
  const { me, policy, policies, setPolicyId, isPending, error, refetch } = useCurrentPolicy()
  const claims = useClaims(policy?.id)
  const all = useAllClaims(policies)
  const logo = useLogoSrc(policy?.insurerLogoUrl)
  const cover = useCover(me ?? ({ people: [] } as unknown as Me), policy ?? ({ id: undefined, benefits: [] } as unknown as Policy))
  const entrance = useEntrance()
  const base = entrance.base

  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (isPending || !me || !policy) return <LoadingCards count={4} />

  const personOf = (id: string) => me.people.find((p) => p.id === id)
  const attention = all.data.find((c) => c.status === 'action_needed')
  const who = attention && personOf(attention.patientId)
  const open = (claims.data ?? []).filter(isOpen)
  const idx = policies.findIndex((p) => p.id === policy.id)
  const go = (d: number) => setPolicyId(policies[(idx + d + policies.length) % policies.length]!.id)

  // the card leans a little toward the mouse (laptops with a mouse only; off for reduced motion)
  const tilt = (e: ReactPointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    e.currentTarget.style.transform = `perspective(900px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg)`
  }
  const untilt = (e: ReactPointerEvent<HTMLAnchorElement>) => {
    e.currentTarget.style.transform = ''
  }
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
          <span className="nv-t">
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
        <Link to="/card" className="nv-cardlink" aria-label="Open my health card" onPointerMove={tilt} onPointerLeave={untilt}>
          <HealthCard me={me} policy={policy} />
        </Link>
      </section>

      <div className="nv-row3">
        <div className="nv-stack">
          {attention && (
            <Link className="nv-tile nv-row nv-alert" to="/claims/$claimNo" params={{ claimNo: attention.claimNo }} role="alert" data-tour="attention">
              <span className="nv-ico">
                <Glyph name="alert" size={20} />
              </span>
              <span className="grow">
                <span className="nv-t">
                  {who ? `${firstName(who.name)}'s` : 'A'} claim needs {attention.missingDocuments.length > 1 ? `${attention.missingDocuments.length} documents` : 'a document'}
                </span>
                <span className="nv-s">
                  {attention.place} · {money(attention.claimed)}
                </span>
              </span>
              <span className="nv-act">Send</span>
            </Link>
          )}
          <Link className="nv-tile nv-row nv-blue" to="/claims/new" data-tour="new-claim">
            <span className="nv-ico">
              <Glyph name="plus" />
            </span>
            <span className="grow">
              <span className="nv-t">New claim</span>
              <span className="nv-s">Money back or pre-approval</span>
            </span>
          </Link>
        </div>

        <section className="nv-tile" aria-label="Services" data-tour="services">
          <span className="nv-t">Services</span>
          <div className="nv-svcs">
            <Service icon="hosp" tone="red" label="Hospitals" sub="Cashless network" to="/hospitals" />
            <Service icon="video" tone="teal" label="Doctor online" sub="Video call a GP" to="/doctor" />
            <Service icon="clock" tone="violet" label="Pre-approval" sub="Before admission" to="/claims/new" search={{ kind: 'preauth' }} />
            <Service icon="chart" tone="amber" label="Utilization" sub="Limits used" to="/utilization" />
            <Service icon="folder" tone="pink" label="Records" sub="Reports & files" to="/health" />
            <Service icon="tag" tone="green" label="Discounts" sub="Partner savings" to="/discounts" />
            <Service icon="cal" tone="blue" label="Bookings" sub="Your appointments" to="/appointments" />
            <Service icon="scale" tone="ink" label="BMI" sub="Height & weight" to="/bmi" />
          </div>
        </section>

        <section className="nv-tile" aria-label="Claims in progress" data-tour="claims">
          <div className="row between">
            <span className="nv-t">Claims in progress</span>
            <Link className="small" to="/claims" style={{ fontWeight: 700 }}>
              All claims
            </Link>
          </div>
          {claims.isPending ? (
            <div className="skel" style={{ height: 88 }} aria-busy="true" />
          ) : claims.error ? (
            <ErrorState error={claims.error} onRetry={() => void claims.refetch()} />
          ) : open.length ? (
            <div>
              {open.slice(0, 2).map((c) => (
                <Link key={c.id} className="nv-claim" to="/claims/$claimNo" params={{ claimNo: c.claimNo }}>
                  <span className="row between" style={{ gap: 10 }}>
                    <b>
                      {firstName(personOf(c.patientId)?.name ?? '')} · {c.claimType}
                    </b>
                    <b className="amount">{money(c.claimed)}</b>
                  </span>
                  <span className="small muted">{ST[c.status].label}</span>
                  <Steps claim={c} />
                </Link>
              ))}
            </div>
          ) : (
            <p className="small muted">No claims in progress. Paid a bill? You can claim it back anytime.</p>
          )}
          {claims.data && (
            <div className="nv-claimsum">
              <Link to="/claims">
                <b>{open.length}</b> in progress
              </Link>
              <Link to="/claims">
                <b>{claims.data.length - open.length}</b> completed
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
