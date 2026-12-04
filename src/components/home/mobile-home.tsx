import { Link, type LinkProps } from '@tanstack/react-router'
import { useState } from 'react'
import { useAllClaims, useCurrentPolicy } from '@/api/queries'
import { CardFlip } from '@/components/app/card-flip'
import { Glyph, type GlyphName, Tile } from '@/components/app/glyph'
import { HELPLINE, HELPLINE_TEL, SoonSheet, SosSheet } from '@/components/app/sheets'
import { LoadingCards } from '@/components/states'
import { LOGO } from '@/lib/assets'
import { firstName } from '@/lib/format'

/** Asks the app shell to open the side menu (the shell owns the drawer). */
export const openDrawer = () => window.dispatchEvent(new Event('mp:drawer'))

type Item = { icon: GlyphName; label: string; tone: string; badge?: string } & (
  | { to: LinkProps['to']; search?: { kind: 'reimbursement' | 'preauth' } }
  | { soon: 'Pharmacy' | 'Lab tests' | 'AI Vitals' }
)

/** Home on phones: every service visible at once, grouped by what the member wants to do. */
const GROUPS: { title: string; sub: string; items: Item[] }[] = [
  {
    title: 'Claims',
    sub: 'Money back or approval first',
    items: [
      { icon: 'receipt', label: 'Reimbursement', tone: 'blue', to: '/claims/new', search: { kind: 'reimbursement' } },
      { icon: 'clock', label: 'Pre-approval', tone: 'violet', to: '/claims/new', search: { kind: 'preauth' } },
      { icon: 'list', label: 'Track claims', tone: 'green', to: '/claims' },
      { icon: 'chart', label: 'Utilization', tone: 'amber', to: '/utilization' },
    ],
  },
  {
    title: 'Find care',
    sub: 'Hospitals, doctors and savings',
    items: [
      { icon: 'hosp', label: 'Hospitals', tone: 'red', to: '/hospitals' },
      { icon: 'video', label: 'Doctor online', tone: 'teal', to: '/doctor' },
      { icon: 'tag', label: 'Discounts', tone: 'amber', to: '/discounts' },
      { icon: 'pill', label: 'Pharmacy', tone: 'green', soon: 'Pharmacy', badge: 'Soon' },
      { icon: 'flask', label: 'Lab tests', tone: 'violet', soon: 'Lab tests', badge: 'Soon' },
    ],
  },
  {
    title: 'My health',
    sub: 'Records and checks',
    items: [
      { icon: 'folder', label: 'Health records', tone: 'pink', to: '/health' },
      { icon: 'scale', label: 'BMI', tone: 'teal', to: '/bmi' },
      { icon: 'scan', label: 'AI Vitals', tone: 'green', soon: 'AI Vitals', badge: 'Soon' },
    ],
  },
  {
    title: 'My cover',
    sub: 'Your policy and family',
    items: [
      { icon: 'card', label: 'Health card', tone: 'blue', to: '/card' },
      { icon: 'doc', label: 'Salient features', tone: 'ink', to: '/salient' },
      { icon: 'users', label: 'My family', tone: 'pink', to: '/profile' },
    ],
  },
]

const SOON: Record<string, { title: string; text: string }> = {
  Pharmacy: { title: 'Temporarily unavailable', text: 'Medicine at your doorstep is not available right now. We will let you know as soon as it is.' },
  'Lab tests': { title: 'Temporarily unavailable', text: 'Lab tests at your doorstep are not available right now. We will let you know as soon as they are.' },
  'AI Vitals': {
    title: 'AI Vitals is coming soon',
    text: 'A 30-second face scan with your phone camera will estimate your pulse, breathing and stress. For wellness only, not a medical test. The video stays on your phone.',
  },
}

export function MobileHome() {
  const { me, policy, policies, setPolicyId } = useCurrentPolicy()
  const all = useAllClaims(policies)
  const [soon, setSoon] = useState<string | null>(null)
  const [sos, setSos] = useState(false)
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null)

  if (!me || !policy) return <LoadingCards count={3} />

  // the one thing waiting on the member, shown as a slim pill in the header
  const waiting = all.data.find((c) => c.status === 'action_needed')
  const patient = waiting && me.people.find((p) => p.id === waiting.patientId)
  const openSos = () => {
    setSos(true)
    navigator.geolocation?.getCurrentPosition((pos) => setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude }), () => undefined, { timeout: 6000 })
  }

  return (
    <div className="m-home">
      <div className="m-band">
        <div className="m-bar">
          <button className="m-glass" onClick={openDrawer} aria-label="Open menu">
            <Glyph name="menu" />
          </button>
          <div className="m-brand">
            <img src={LOGO} alt="" />
            Crescent Care
          </div>
          <Link className="m-glass" to="/claims" aria-label="Claim updates">
            <Glyph name="bell" />
          </Link>
          <button className="m-sos" onClick={openSos}>
            <Glyph name="alert" size={18} />
            SOS
          </button>
        </div>
        <div className="m-hi">
          <h1>Hi, {firstName(me.name)}</h1>
          <p>
            {policy.company ?? 'Personal policy'} · {policy.name}
          </p>
        </div>
        {waiting && (
          <Link className="m-pill" to="/claims/$claimNo" params={{ claimNo: waiting.claimNo }}>
            <i className="m-pdot" />
            <span>
              <b>{patient ? `${firstName(patient.name)}'s claim` : 'A claim'}</b> needs{' '}
              {waiting.missingDocuments.length > 1 ? `${waiting.missingDocuments.length} documents` : 'a document'}
            </span>
            <span className="m-pill-act">Send now</span>
          </Link>
        )}
      </div>

      <div className="m-cardwrap">
        <CardFlip key={policy.id} me={me} policy={policy} />
        <div className="m-cardmeta">
          <span>Tap the card to see your family</span>
          {policies.length > 1 && (
            <span className="m-dots" role="group" aria-label="Choose policy">
              {policies.map((p) => (
                <button key={p.id} className={p.id === policy.id ? 'on' : undefined} aria-label={p.name} aria-pressed={p.id === policy.id} onClick={() => setPolicyId(p.id)} />
              ))}
            </span>
          )}
        </div>
      </div>

      {GROUPS.map((g) => (
        <section key={g.title} className="m-grp" aria-label={g.title}>
          <h2>
            {g.title}
            <small>{g.sub}</small>
          </h2>
          <div className="m-grid">
            {g.items.map((it) => {
              const body = (
                <>
                  {it.badge && <span className="m-badge">{it.badge}</span>}
                  <Tile name={it.icon} tone={it.tone} />
                  <span className={/ /.test(it.label) ? undefined : "m-q-one"}>{it.label}</span>
                </>
              )
              return 'to' in it ? (
                <Link key={it.label} className="m-q" to={it.to} search={it.search as never}>
                  {body}
                </Link>
              ) : (
                <button key={it.label} className="m-q" onClick={() => setSoon(it.soon)}>
                  {body}
                </button>
              )
            })}
          </div>
        </section>
      ))}

      <a className="m-helpcard" href={`tel:${HELPLINE_TEL}`}>
        <span className="m-tile" style={{ width: 46, height: 46 }}>
          <Glyph name="head" />
        </span>
        <div>
          <b>We're here 24/7</b>
          <span>Call {HELPLINE}</span>
        </div>
      </a>

      <SoonSheet open={!!soon} title={soon ? SOON[soon]!.title : ''} text={soon ? SOON[soon]!.text : ''} onClose={() => setSoon(null)} />
      <SosSheet open={sos} onClose={() => setSos(false)} here={here} />
    </div>
  )
}
