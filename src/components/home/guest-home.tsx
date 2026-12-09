/*
  Home, at every screen size, in the three-user flow (lib/access.ts). The site opens here, before anyone signs in.
  Top to bottom: a full-width slideshow of partner banners (pictures), Find care and Check your health (free tools), Doctors and savings
  (locked until signed in), then a card to join:
    visitor     Create a free account, and Corporate member sign in
    free        Corporate member sign in only (the corporate services are locked in the side menu)
    corporate   nothing to join: everything is open
  Phones and tablets get this same Home, folded to fit (phone.css); the banners have a phone version (Banners below).
*/
import { Link } from '@tanstack/react-router'
import { type ReactNode, useEffect, useState } from 'react'
import { Glyph } from '@/components/app/glyph'
import { SoonSheet, SosSheet } from '@/components/app/sheets'
import { useGoSignIn, useLockedNotice } from '@/components/layout/guest'
import { useAccess } from '@/lib/access'
import { useMediaQuery } from '@/lib/use-media-query'
import { Art, type ArtName } from './guest-art'
import { BRAND, WL } from '@/lib/whitelabel'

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
  | { kind: 'link'; to: '/hospitals' | '/hospitals/near' | '/bmi' | '/appointments' | '/doctor' | '/discounts' | '/health' }
  | { kind: 'soon'; soon: Soon }
  | { kind: 'sos' }
  | { kind: 'locked'; next: '/appointments' | '/doctor' | '/discounts' | '/health' }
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
  // a locked service, clicked: Home stays put and a notice says to sign in (same as the side menu's locks)
  const notice = useLockedNotice()
  const { access } = useAccess()
  const guest = access === 'guest'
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
    // the account services open for anyone signed in
    if (item.kind === 'locked' && !guest) item = { ...item, kind: 'link', to: item.next } as unknown as Item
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
    const onClick = item.kind === 'soon' ? () => setSoon(item.soon) : item.kind === 'sos' ? openSos : () => notice({ to: item.next, label: item.title, corporate: false })
    return (
      <button key={item.title} type="button" className={`ga-tile${item.kind === 'locked' ? ' is-locked' : ''}`} onClick={onClick}>
        {body}
      </button>
    )
  }

  return (
    <div className="ga">
      {/* white label: the partner's own welcome instead of other insurers' offers */}
      {WL ? <PartnerSlide /> : <Banners />}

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

      {guest ? (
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
          <button type="button" className="ga-more" aria-label="Sign in to see every service" onClick={() => notice({ to: '/appointments', label: 'Doctors and savings', corporate: false })}>
            <Glyph name="chev" size={22} />
          </button>
        </Section>
      ) : (
        <Section id="ga-locked" title="Doctors and savings" all={<Link className="ga-all" to="/appointments">See all <Glyph name="chev" size={16} /></Link>}>
          {LOCKED.map(tile)}
          <Link className="ga-more" to="/appointments" aria-label="See all of Doctors and savings">
            <Glyph name="chev" size={22} />
          </Link>
        </Section>
      )}

      {access === 'member' && (
        <section className="ga-join is-corp-only" aria-label="Corporate member sign in">
          <CorporateJoin onSignIn={() => goSignIn()} text={`Your health card, claims, cover and family come with a company health policy. If your employer covers you with ${BRAND.name}, sign in with the CNIC on your health card.`} />
        </section>
      )}

      {guest && (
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
        <CorporateJoin onSignIn={() => goSignIn()} text="Sign in with the Member ID from your company’s policy to see your health card, claims and cover." />
      </section>
      )}

      <SoonSheet open={!!soon} title={soon ? SOON[soon].title : ''} text={soon ? SOON[soon].text : ''} onClose={() => setSoon(null)} />
      {sos && <SosSheet open={sos.open} here={sos.here} onClose={() => setSos({ ...sos, open: false })} />}
    </div>
  )
}

/** "Covered by your employer?": the corporate member's way in. */
function CorporateJoin({ text, onSignIn }: { text: string; onSignIn: () => void }) {
  return (
    <div className="ga-join-corp">
      <Art name="corporate" size={64} />
      <div>
        <b>Covered by your employer?</b>
        <p>{text}</p>
        <button type="button" className="ga-link" onClick={onSignIn}>
          Corporate member sign in <Glyph name="chev" size={16} />
        </button>
      </div>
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

/** White label (lib/whitelabel.ts): one slide in the partner's colors with its logo, in place of the offers below. */
function PartnerSlide() {
  return (
    <section className="ga-hero" aria-label={`Welcome to ${BRAND.name}`}>
      <div className="ga-slides">
        <div className="ga-slide is-deep on wl-slide">
          <div>
            <span className="ga-eyebrow">{BRAND.name} Member Portal</span>
            <h2>Your health cover, always with you.</h2>
            <p>Your health card, claims, cover and panel hospitals, for you and your family, in one place.</p>
            <Link className="btn btn-primary" to="/card">
              View my health card
            </Link>
          </div>
          <div className="ga-slide-art">
            <span className="wl-slide-logo">
              <img src={BRAND.logo} alt="" />
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

/**
 * Promotional banners on laptops and tablets (768px and wider): a picture 1600 x 500 px (3.2 : 1), words and
 * buttons drawn in. Pictures of another shape still fill the box, losing a thin strip at the edges. Phones run
 * PHONE_ADS instead. Pictures go in public/assets/images/banners as .webp, under about 60 KB each for slow connections.
 */
type Slide = { name: string; desktop: string; alt: string }
const SLIDES: Slide[] = [
  {
    name: 'Jubilee Family Takaful',
    desktop: 'jubilee-family-takaful.webp',
    alt: 'Jubilee Family Takaful: Shariah-compliant financial security with Takaful solutions, designed to safeguard your future with mutual cooperation and trust.',
  },
  {
    name: 'EFU Life award',
    desktop: 'efu-life-award-2025.webp',
    alt: 'EFU Life wins Best Corporate & Sustainability Reports Award 2025.',
  },
  {
    name: 'myUIC app',
    desktop: 'myuic-app.webp',
    alt: 'myUIC General Insurance app: purchase, manage and renew policies at your fingertips. Download it on Google Play, the App Store or AppGallery.',
  },
]
const BANNER_DIR = `${import.meta.env.BASE_URL}assets/images/banners/`

/**
 * Phones (under 768px) run their own ads instead of the laptop banners (2026-12-09, user's pictures), each shown
 * whole-width in a 2 : 1 frame (phone.css), so a picture of about that shape loses at most a thin strip at the
 * edges. Pictures go in public/assets/images/banners/phone.
 */
type Ad = { name: string; src: string; alt: string }
const PHONE_ADS: Ad[] = [
  {
    name: 'EFU Life PlanIT app',
    src: 'phone/efu-life-planit-app.png',
    alt: 'EFU Life PlanIT app. Connect with us anywhere, anytime: see your policy, pay your premium and start service requests.',
  },
  {
    name: 'Child education plans',
    src: 'phone/child-education-plans.png',
    alt: 'Plans for child education: secure your child’s education with a plan that ensures their dreams never pause.',
  },
  {
    name: 'State Life Titanium',
    src: 'phone/state-life-titanium.png',
    alt: 'State Life Titanium: one plan, one payment, 5x return for every Pakistani.',
  },
]

/**
 * The banner slideshow: one banner at a time, changes every 7 seconds. It stops while the pointer or keyboard
 * focus is on it, and with the pause button; with reduced motion it never moves by itself. Phones get each
 * banner's mobile version (SLIDES above).
 */
function Banners() {
  const [at, setAt] = useState(0)
  const [held, setHeld] = useState(false)
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const phone = useMediaQuery('(max-width: 767px)')
  // phones run PHONE_ADS, laptops and tablets SLIDES
  const list: { name: string; src: string; alt: string }[] = phone
    ? PHONE_ADS
    : SLIDES.map((s) => ({ name: s.name, src: s.desktop, alt: s.alt }))
  const count = list.length
  const shown = at % count
  useEffect(() => {
    if (held || paused) return
    const id = setInterval(() => setAt((i) => (i + 1) % count), 7000)
    return () => clearInterval(id)
  }, [held, paused, count])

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
        {list.map((s, i) => (
          <div
            key={s.src}
            className={`ga-slide ga-slide-img${phone ? ' is-mobile' : ''}${i === shown ? ' on' : ''}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={i !== shown}
            inert={i !== shown}
          >
            <img
              src={BANNER_DIR + s.src}
              alt={s.alt}
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
              draggable={false}
            />
          </div>
        ))}
      </div>
      <div className="ga-dots">
        {list.map((s, i) => (
          <button key={s.src} type="button" aria-label={`Show banner ${i + 1}: ${s.name}`} aria-current={i === shown} className={i === shown ? 'on' : undefined} onClick={() => setAt(i)} />
        ))}
        <button type="button" className="ga-pause" aria-label={paused ? 'Play the banners' : 'Pause the banners'} onClick={() => setPaused(!paused)}>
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
