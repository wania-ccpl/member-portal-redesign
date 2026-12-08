/*
  Home for laptops (>= 1024px) in the new three-user flow: what a visitor sees before signing in.
  Top to bottom: a full-width banner slideshow, Find care and Check your health (free tools), the services that need
  a free account (with a lock), then Create a free account / corporate member sign in.
  Phones and tablets keep their own Home (navy-home.tsx); nothing here reaches them.
*/
import { Link } from '@tanstack/react-router'
import { type ReactNode, useEffect, useState } from 'react'
import { Glyph } from '@/components/app/glyph'
import { SoonSheet, SosSheet } from '@/components/app/sheets'
import { useGoSignIn } from '@/components/layout/guest'
import { Art, type ArtName } from './guest-art'

/** Services that are on the way: their tile opens a short note instead of a page. */
const SOON = {
  pharmacy: { title: 'Pharmacy & labs: coming soon', text: 'Finding a partner pharmacy or lab near you is on its way. We will let you know as soon as it is ready.' },
  vaccine: { title: 'Vaccination: coming soon', text: 'Vaccination schedules for children are on their way. We will let you know as soon as they are ready.' },
  tips: { title: 'Health tips: coming soon', text: 'Short, trusted reads from our doctors are on their way. We will let you know as soon as they are ready.' },
  vitals: {
    title: 'AI Vitals: coming soon',
    text: 'A 30-second face scan with your camera will estimate your pulse, breathing and stress. For wellness only, not a medical test.',
  },
} as const
type Soon = keyof typeof SOON

type Item = { art: ArtName; title: string; sub: string } & (
  | { kind: 'link'; to: '/hospitals' | '/hospitals/near' | '/bmi' }
  | { kind: 'soon'; soon: Soon }
  | { kind: 'sos' }
  | { kind: 'locked'; next: string }
)

const FIND_CARE: Item[] = [
  { kind: 'link', to: '/hospitals', art: 'hospital', title: 'Hospital locator', sub: 'Panel hospitals by city' },
  { kind: 'link', to: '/hospitals/near', art: 'near', title: 'Near me', sub: 'The closest panel hospitals' },
  { kind: 'soon', soon: 'pharmacy', art: 'pharmacy', title: 'Pharmacy & labs', sub: 'Find one near you' },
  { kind: 'sos', art: 'emergency', title: 'Emergency', sub: 'Ambulance and helplines' },
]

const CHECK_HEALTH: Item[] = [
  { kind: 'link', to: '/bmi', art: 'bmi', title: 'BMI calculator', sub: 'Check yours in a minute' },
  { kind: 'soon', soon: 'vaccine', art: 'vaccine', title: 'Vaccination', sub: 'Schedules for children' },
  { kind: 'soon', soon: 'tips', art: 'tips', title: 'Health tips', sub: 'Short, trusted reads' },
  { kind: 'soon', soon: 'vitals', art: 'vitals', title: 'AI Vitals', sub: 'A quick face scan' },
]

const LOCKED: Item[] = [
  { kind: 'locked', next: '/appointments', art: 'appointment', title: 'Book appointment', sub: 'See a panel doctor' },
  { kind: 'locked', next: '/doctor', art: 'doctor', title: 'Doctor online', sub: 'Video call a GP' },
  { kind: 'locked', next: '/discounts', art: 'discount', title: 'Discount locator', sub: 'Savings at partners' },
  { kind: 'locked', next: '/health', art: 'history', title: 'Health history', sub: 'Your records in one place' },
]

export function GuestDeskHome() {
  const goSignIn = useGoSignIn()
  const [soon, setSoon] = useState<Soon | null>(null)
  const [sos, setSos] = useState<{ open: boolean; here: { lat: number; lng: number } | null } | null>(null)

  const openSos = () => {
    setSos({ open: true, here: null })
    navigator.geolocation?.getCurrentPosition(
      (p) => setSos({ open: true, here: { lat: p.coords.latitude, lng: p.coords.longitude } }),
      () => undefined,
      { timeout: 6000 },
    )
  }

  const tile = (item: Item) => {
    const body = (
      <>
        {item.kind === 'locked' && (
          <span className="ga-badge ga-lock" title="Needs a free account">
            <LockIcon />
            <span className="sr-only">Needs a free account.</span>
          </span>
        )}
        {item.kind === 'soon' && <span className="ga-badge ga-soon">Soon</span>}
        <Art name={item.art} />
        <b className="ga-t">{item.title}</b>
        <span className="ga-s">{item.sub}</span>
      </>
    )
    if (item.kind === 'link')
      return (
        <Link key={item.title} className="ga-tile" to={item.to}>
          {body}
        </Link>
      )
    const onClick = item.kind === 'soon' ? () => setSoon(item.soon) : item.kind === 'sos' ? openSos : () => goSignIn(item.next)
    return (
      <button key={item.title} type="button" className={`ga-tile${item.kind === 'locked' ? ' is-locked' : ''}`} onClick={onClick}>
        {body}
      </button>
    )
  }

  return (
    <div className="ga">
      <Banners onJoin={() => goSignIn()} />

      <Section id="ga-find" title="Find care" all={<Link className="ga-all" to="/hospitals">See all <Glyph name="chev" size={16} /></Link>}>
        {FIND_CARE.map(tile)}
        <Link className="ga-more" to="/hospitals" aria-label="See all of Find care">
          <Glyph name="chev" size={22} />
        </Link>
      </Section>

      <Section id="ga-health" title="Check your health" all={<Link className="ga-all" to="/bmi">See all <Glyph name="chev" size={16} /></Link>}>
        {CHECK_HEALTH.map(tile)}
        <Link className="ga-more" to="/bmi" aria-label="See all of Check your health">
          <Glyph name="chev" size={22} />
        </Link>
      </Section>

      <Section
        id="ga-locked"
        title="Doctors and savings"
        note={
          <span className="ga-note">
            <LockIcon /> Free with an account
          </span>
        }
        all={
          <button type="button" className="ga-all" onClick={() => goSignIn()}>
            Sign in to use <Glyph name="chev" size={16} />
          </button>
        }
      >
        {LOCKED.map(tile)}
        <button type="button" className="ga-more" aria-label="Sign in to see every service" onClick={() => goSignIn()}>
          <Glyph name="chev" size={22} />
        </button>
      </Section>

      <section className="ga-join" aria-label="Create an account">
        <div className="ga-join-main">
          <Art name="join" size={88} />
          <div>
            <h2>Create a free account</h2>
            <p>Book appointments, see a doctor online, save on medicines and keep your health history, with Google, Microsoft or email.</p>
            <div className="ga-join-acts">
              <button type="button" className="btn btn-primary" onClick={() => goSignIn()}>
                Sign up, it&rsquo;s free
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => goSignIn()}>
                I have an account
              </button>
            </div>
          </div>
        </div>
        <div className="ga-join-corp">
          <Art name="corporate" size={64} />
          <div>
            <b>Covered by your employer?</b>
            <p>Sign in with the Member ID from your company&rsquo;s policy to see your health card, claims and cover.</p>
            <button type="button" className="ga-link" onClick={() => goSignIn()}>
              Corporate member sign in <Glyph name="chev" size={16} />
            </button>
          </div>
        </div>
      </section>

      <SoonSheet open={!!soon} title={soon ? SOON[soon].title : ''} text={soon ? SOON[soon].text : ''} onClose={() => setSoon(null)} />
      {sos && <SosSheet open={sos.open} here={sos.here} onClose={() => setSos({ ...sos, open: false })} />}
    </div>
  )
}

function Section({ id, title, note, all, children }: { id: string; title: string; note?: ReactNode; all: ReactNode; children: ReactNode }) {
  return (
    <section className="ga-sec" aria-labelledby={id}>
      <div className="ga-head">
        <h2 id={id}>{title}</h2>
        {note}
        <span className="grow" />
        {all}
      </div>
      <div className="ga-row">{children}</div>
    </section>
  )
}

export function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

// ------------------------------------------------------------------------------------------------ banners

type Slide = { tone: 'deep' | 'soft' | 'sand'; eyebrow: string; title: string; text: string; art: ReactNode; cta: ReactNode }

/**
 * The promotions slideshow: one slide at a time, changes every 7 seconds. It stops while the pointer or keyboard
 * focus is on it, and with the pause button; with reduced motion it never moves by itself.
 */
function Banners({ onJoin }: { onJoin: () => void }) {
  const slides: Slide[] = [
    {
      tone: 'deep',
      eyebrow: 'Cashless treatment',
      title: 'Your health card, welcome at panel hospitals',
      text: 'Show your Crescent Care card at the hospital desk and get covered treatment without paying upfront.',
      art: <CardsArt />,
      cta: (
        <Link className="btn ga-btn-light" to="/hospitals">
          Find a panel hospital
        </Link>
      ),
    },
    {
      tone: 'soft',
      eyebrow: 'Doctor online',
      title: 'See a GP by video, from home',
      text: 'Create a free account to book a video consultation or an appointment with a panel doctor.',
      art: <CallArt />,
      cta: (
        <button type="button" className="btn btn-primary" onClick={onJoin}>
          Create free account
        </button>
      ),
    },
    {
      tone: 'sand',
      eyebrow: 'Savings',
      title: 'Save at partner pharmacies and labs',
      text: 'Discounts on medicines and lab tests at our partners, with a free account.',
      art: <SavingsArt />,
      cta: (
        <button type="button" className="btn btn-primary" onClick={onJoin}>
          Sign up to save
        </button>
      ),
    },
  ]
  const [at, setAt] = useState(0)
  const [held, setHeld] = useState(false)
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (held || paused) return
    const id = setInterval(() => setAt((i) => (i + 1) % slides.length), 7000)
    return () => clearInterval(id)
  }, [held, paused, slides.length])

  return (
    <section
      className="ga-hero"
      aria-roledescription="carousel"
      aria-label="Offers"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
    >
      <div className="ga-slides">
        {slides.map((s, i) => (
          <div
            key={s.title}
            className={`ga-slide is-${s.tone}${i === at ? ' on' : ''}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            aria-hidden={i !== at}
            inert={i !== at}
          >
            <div className="ga-slide-text">
              <span className="ga-eyebrow">{s.eyebrow}</span>
              <h2>{s.title}</h2>
              <p>{s.text}</p>
              {s.cta}
            </div>
            <div className="ga-slide-art">{s.art}</div>
          </div>
        ))}
      </div>
      <div className="ga-dots">
        {slides.map((s, i) => (
          <button key={s.title} type="button" aria-label={`Show offer ${i + 1}: ${s.eyebrow}`} aria-current={i === at} className={i === at ? 'on' : undefined} onClick={() => setAt(i)} />
        ))}
        <button type="button" className="ga-pause" aria-label={paused ? 'Play the offers' : 'Pause the offers'} onClick={() => setPaused(!paused)}>
          {paused ? (
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <path d="M8 5v14l11-7z" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
            </svg>
          )}
        </button>
      </div>
    </section>
  )
}

/** Three health cards fanned out, like cards in a wallet. */
function CardsArt() {
  const card = (cls: string, x: number, y: number, rot: number) => (
    <g transform={`translate(${x} ${y}) rotate(${rot} 110 68)`}>
      <rect className={cls} width="220" height="136" rx="16" />
      <circle className="a" cx="190" cy="30" r="12" />
      <circle className={`${cls} ns`} cx="195" cy="26" r="10" />
      <rect className="b" x="20" y="44" width="32" height="24" rx="5" />
      <path d="M20 56h32M36 44v24" />
      <path className="sa w3" d="M20 94h30M60 94h30M100 94h30" />
      <path d="M20 116h72" />
    </g>
  )
  return (
    <svg className="art ga-art" viewBox="0 0 420 240" aria-hidden="true" focusable="false">
      <g className="g">
        {card('b', 150, 18, 9)}
        {card('c', 118, 50, -3)}
        {card('p', 82, 84, -12)}
        <g transform="translate(296 176)">
          <rect className="p" width="112" height="44" rx="22" />
          <circle className="a" cx="22" cy="22" r="12" />
          <path className="sp" d="M16.5 22l4 4 7-7.5" />
          <path className="sa" d="M44 17h48M44 28h32" />
        </g>
      </g>
    </svg>
  )
}

/** A GP on a video call, with a chat bubble and a heart-rate card. */
function CallArt() {
  return (
    <svg className="art ga-art" viewBox="0 0 420 240" aria-hidden="true" focusable="false">
      <g className="g">
        <rect className="p" x="112" y="26" width="200" height="134" rx="10" />
        <rect className="c" x="124" y="38" width="176" height="110" rx="4" />
        <path className="p" d="M168 148c0-26 18-38 42-38s42 12 42 38z" />
        <path d="M200 111l10 14 10-14" />
        <path d="M194 118c0 13 7 19 16 19s16-6 16-19" />
        <circle className="a" cx="210" cy="137" r="4" />
        <circle className="p" cx="210" cy="84" r="20" />
        <path className="a" d="M190 82a20 20 0 0 1 40 0c-6-7-13-10-20-10s-14 3-20 10z" />
        <rect className="b" x="264" y="108" width="28" height="32" rx="4" />
        <path className="p" d="M92 160h240l-14 18H106z" />
        <g transform="translate(22 34)">
          <path className="p" d="M14 0h72a14 14 0 0 1 14 14v18a14 14 0 0 1-14 14H34l-14 12V46h-6A14 14 0 0 1 0 32V14A14 14 0 0 1 14 0z" />
          <path className="sa" d="M16 17h60M16 29h38" />
        </g>
        <g transform="translate(20 168)">
          <rect className="p" width="118" height="54" rx="14" />
          <path className="sa" d="M14 30h18l6-12 8 22 6-10h20" />
          <circle className="b" cx="98" cy="27" r="10" />
        </g>
        <circle className="a" cx="356" cy="64" r="24" />
        <path className="sp" d="M344 57h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-14a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3zM361 62l8-4.5v13l-8-4.5" />
      </g>
    </svg>
  )
}

/** A pharmacy bag with a discount tag, a capsule and coins. */
function SavingsArt() {
  return (
    <svg className="art ga-art" viewBox="0 0 420 240" aria-hidden="true" focusable="false">
      <g className="g">
        <path d="M178 82V64a32 32 0 0 1 64 0v18" />
        <path className="p" d="M142 82h136l-10 136H152z" />
        <rect className="c" x="185" y="122" width="50" height="50" rx="10" />
        <path className="sa w3" d="M210 133v28M196 147h28" />
        <g transform="translate(282 34) rotate(18)">
          <path className="b" d="M0 34L34 0h44v44L44 78z" />
          <circle className="p" cx="62" cy="16" r="6" />
          <circle className="a ns" cx="30" cy="40" r="4.5" />
          <circle className="a ns" cx="46" cy="56" r="4.5" />
          <path className="sa" d="M26 60l24-24" />
        </g>
        <g transform="translate(52 120) rotate(-28)">
          <rect className="p" width="66" height="26" rx="13" />
          <path className="a" d="M33 0h20a13 13 0 0 1 0 26H33z" />
        </g>
        <circle className="c" cx="330" cy="180" r="16" />
        <path d="M319 169l22 22" />
        <circle className="b" cx="98" cy="196" r="16" />
        <circle cx="98" cy="196" r="9" />
        <circle className="b" cx="124" cy="214" r="11" />
      </g>
    </svg>
  )
}
