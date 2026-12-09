/*
  Guided tour (phone and laptop): it walks through the portal page by page, with a spotlight on one feature at a
  time and a short explanation, Back / Next, a progress line and Skip. It NEVER opens by itself: it starts only when
  someone chooses "Take a tour" (the profile menu, the visitor's side menu or the Help page: startTour).
  Keyboard: Esc closes, arrow keys move.

  Each kind of user gets their own tour, through the pages they can open (lib/access.ts):
    visitor    Home, finding a panel hospital, the BMI calculator, what a free account unlocks, help, signing up
    member     a free account: appointments, Doctor Online, health records, discounts, hospitals, adding company cover
    corporate  the health card, cover left, claims (tracking and making one), hospitals, salient features, family,
               health records, Doctor Online and help
  Phones get the tab bar where laptops get the side menu. A step names its page and its target ([data-tour] name or
  a CSS selector); the tour opens the page, waits for the target to appear, and skips a step whose target never
  does (e.g. a list with nothing in it).
*/
import { useNavigate } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import '@/styles/tour.css'
import { useMe } from '@/api/queries'
import { Art, type ArtName } from '@/components/home/guest-art'
import { type Access, useAccess } from '@/lib/access'
import { firstName } from '@/lib/format'
import { BRAND } from '@/lib/whitelabel'

export interface TourStep {
  /** the page the step is on */
  page: string
  /** a [data-tour] name ... */
  target?: string
  /** ... or a CSS selector */
  sel?: string
  title: string
  text: string
  /** a small drawing beside the title */
  art?: ArtName
}

const at = (page: string, target: string, title: string, text: string, art?: ArtName): TourStep => ({ page, target, title, text, art })
const on = (page: string, sel: string, title: string, text: string, art?: ArtName): TourStep => ({ page, sel, title, text, art })

// ------------------------------------------------------------------------------------------ shared steps

type Size = 'phone' | 'tablet' | 'laptop'

/** The side menu on a laptop, the Menu button that opens it on a tablet, or the tab bar on a phone. */
const navSteps = (size: Size, menu: string, tabs: string): TourStep[] =>
  size === 'phone' ? [at('/', 'tabbar', 'Quick tabs', tabs)] : [at('/', size === 'laptop' ? 'sidebar' : 'menu', 'The menu', menu)]

const sos = at('/', 'sos', 'Help in an emergency', 'SOS is at the top of every page. It shows the 24/7 helpline, 1122 for an ambulance, and the panel hospitals nearest to you.', 'emergency')

const account = at('/', 'tools', 'Your account', 'Your picture opens the account menu: switch between English and Urdu, choose light or dark, take this tour again, or sign out.')

const hospitals = (book: boolean): TourStep[] => [
  on('/hospitals', '.hk-bar', 'Find a panel hospital', 'Pick a city or search by name or area. Filter by in-patient (IPD) or out-patient (OPD) care, or tap Near me for the closest ones.', 'hospital'),
  on(
    '/hospitals',
    '.hk-cards > :first-child',
    'Every panel hospital',
    book
      ? 'Its address, phone number and directions, and the button to book a doctor there.'
      : 'Its address, phone number and directions on the map. Show your health card at the desk for cashless treatment.',
    'near',
  ),
]

const records = on('/health', '.m-folders', 'Health records', 'Lab results, prescriptions, discharge summaries, reports and invoices, in folders for you and your family. Open one to view, download or share it.', 'rec-report')

const doctor = on('/doctor', '.do-hero', 'Doctor Online', 'A video call with a general physician from home. Start a consultation; the doctor can advise you and send a prescription.', 'doctor')

const help = on('/help', '.hs-feat', 'Support', 'Call the 24/7 helpline or an ambulance in one tap. Below are quick answers you can search, and a form to send us a message.', 'tips')

// ------------------------------------------------------------------------------------------ the three tours

function guestTour(size: Size): TourStep[] {
  const phone = size === 'phone'
  return [
    at('/', 'hero', `Welcome to ${BRAND.name}`, 'You can look around without an account. This tour visits what you can use right now, and shows what opens when you sign up. Skip it any time.'),
    ...navSteps(
      size,
      'Every page is listed here. A padlock means it needs a free account, or a company health policy for the card, claims and cover.',
      'Home, Health (the BMI calculator), panel Hospitals in the middle, Help, and Sign in are always one tap away.',
    ),
    at('/', 'find', 'Find care', 'Hospital locator, Near me and Emergency are free for everyone. Pharmacy & labs is on its way.', 'near'),
    ...hospitals(false),
    on('/bmi', phone ? '.bmi-ph-headwrap' : '.bmi-stage-card', 'BMI calculator', 'Is your weight healthy for your height? Set the height and weight, for yourself or someone else, and see the result in a minute.', 'bmi'),
    at('/', 'doctors', 'Free with an account', 'The padlocked services open with a free account: book a panel doctor, see a GP on a video call, find discounts and keep your health history.', 'doctor'),
    at('/', 'join', 'Create your free account', 'Sign up with Google, Microsoft or email in under a minute. Covered by your employer? Corporate member sign in shows your health card, claims and cover.', 'join'),
    help,
    sos,
    phone
      ? at('/', 'tab-sign in', 'Sign in any time', 'The Sign in tab is always at the bottom of the screen, for a free account or your company cover.')
      : at('/', 'signin', 'Sign in any time', 'Sign in and Sign up are always at the top right of every page.'),
  ]
}

function memberTour(size: Size, first: string): TourStep[] {
  return [
    at('/', 'hero', first ? `Welcome, ${first}` : 'Welcome', 'Your free account is ready. This tour visits each thing you can use, and shows how to add your company health cover if you have one.'),
    ...navSteps(
      size,
      'Everything in one place. Items with a padlock (claims, the health card, utilization) come with a company health policy.',
      'Home, Doctor, panel Hospitals in the middle, your Bookings, and More for everything else.',
    ),
    at('/', 'doctors', 'Doctors and savings, unlocked', 'Book a panel doctor, see a GP on a video call, find discount partners and keep your health history: all open with your account.', 'doctor'),
    on('/appointments', '.mc-bar', 'Book an appointment', 'Search your requests, or book a new one: pick a panel hospital, a doctor and a time.', 'appointment'),
    on('/appointments', '.mc-card', 'Your bookings', 'Each request with its hospital, doctor, time and status, from sent to confirmed.', 'appointment'),
    doctor,
    records,
    on('/discounts', '.dc-empty-top', 'Discounts', 'Savings at partner pharmacies, labs and clinics near you, listed here as they join, with the discount and directions.', 'discount'),
    ...hospitals(true),
    at('/', 'corp-join', 'Covered by your employer?', 'Sign in with the CNIC on your company health card to add your card, claims, cover and family.', 'corporate'),
    help,
    sos,
    account,
  ]
}

function corporateTour(size: Size, first: string): TourStep[] {
  // on a phone the two claim cards are taller than the screen, and the benefit tiles are on every screen: the first
  // one stands for the rest
  const phone = size === 'phone'
  return [
    at('/', 'hero', first ? `Welcome back, ${first}` : 'Welcome back', 'Your company health cover, all in one place. This tour visits your card, your cover, claims, hospitals, policy and family. Skip it any time.'),
    ...navSteps(
      size,
      'Every page is here, grouped: the main menu, quick actions, your health, and account and support.',
      'Home, Claims, your health card in the middle, Hospitals, and More for everything else.',
    ),
    on('/card', '.hcp-stage', 'Your health card', 'Show it at any panel hospital desk for cashless treatment. Tap it to flip and see the back. Download it to your phone, or share it.', 'corporate'),
    on('/card', '.hcp-box', 'Your family’s cards', 'Everyone your policy covers has their own card. Swipe the card, or tap a name here, to show theirs.', 'join'),
    on('/utilization', '.uzd-hero', 'Cover left this year', 'How much of your yearly cover is used and how much is left.', 'cover'),
    on('/utilization', '.uzd-tiles > :first-child', 'Benefit by benefit', 'Hospital stays, OPD, maternity and the rest, each with its limit, what is used and what is left, for you and each family member.', 'opd'),
    on('/claims', '.mc-card', 'Track every claim', 'Each claim shows its status and amount. One marked in red needs documents from you: tap Send documents so it can carry on.', 'rec-invoice'),
    at('/claims', 'bell', 'Claim updates', 'Approvals, document requests and payments arrive at the bell, on every page. The red number shows how many are unread.'),
    on('/claims/new', phone ? '.nq-ask > :first-child' : '.nq-ask', 'Make a claim', 'Planning a hospital stay? Ask for pre-approval first, for cashless admission. Paid a bill yourself? Claim the money back. Each shows what to have ready.', 'rec-report'),
    ...hospitals(true),
    on('/salient', '.sal-bar', 'Salient features', 'What your policy covers and its limits, as the official document. Pick the policy, and download it as a PDF.', 'rec-lab'),
    on('/profile', '.pf-main > section.stack', 'Profile & family', 'Your policy details and every family member it covers, with their age and relation.', 'join'),
    records,
    doctor,
    help,
    sos,
    account,
  ]
}

/** The tour for this user and screen size. */
export function tourFor(access: Access, size: Size, first = ''): TourStep[] {
  if (access === 'guest') return guestTour(size)
  if (access === 'member') return memberTour(size, first)
  return corporateTour(size, first)
}

/** What the tour is called on its card. */
const TOUR_NAME: Record<Access, string> = { guest: 'Visitor tour', member: 'Free account tour', corporate: 'Member tour' }

/** Starts the tour (the profile menu, the visitor's side menu, the Help page); nothing starts it automatically. */
export const startTour = () => window.dispatchEvent(new Event('mp:tour'))

// ------------------------------------------------------------------------------------------ the spotlight

type Box = { top: number; left: number; width: number; height: number }

/**
 * The first element for a step that is actually on screen: it has a size, sits inside the window's width, and is not
 * in a closed drawer (the phone's side menu is pushed off screen and made inert, and a hidden header can hold a copy
 * of the same control).
 */
const findTarget = (step: TourStep) =>
  Array.from(document.querySelectorAll<HTMLElement>(step.sel ?? `[data-tour="${step.target}"]`)).find((el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth && !el.closest('[inert]')
  }) ?? null
const PAD = 8
/** how long to wait for a step's target on a page that is still loading, before skipping the step */
const WAIT_MS = 4000

const isTab = (s: TourStep) => s.target === 'tabbar' || !!s.target?.startsWith('tab-')

export function Tour() {
  const { access } = useAccess()
  const me = useMe()
  const first = me.data ? firstName(me.data.name) : ''
  const [steps, setSteps] = useState<TourStep[]>([])
  const [open, setOpen] = useState(false)
  const [i, setI] = useState(0)
  const [box, setBox] = useState<Box | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  // which way the member is moving, so a step that cannot be shown is skipped in that direction
  const dir = useRef<1 | -1>(1)
  const navigate = useNavigate()

  const close = useCallback(() => setOpen(false), [])

  const go = useCallback(
    (d: 1 | -1) => {
      dir.current = d
      setI((n) => {
        const next = n + d
        if (next >= steps.length) {
          setOpen(false)
          return n
        }
        return Math.max(0, next)
      })
    },
    [steps.length],
  )

  // open on request, at the first step
  useEffect(() => {
    const onStart = () => {
      // the tour for who is looking, and phones (the tab bar) or larger screens (the side menu)
      const size: Size = matchMedia('(max-width: 767px)').matches ? 'phone' : matchMedia('(max-width: 1023px)').matches ? 'tablet' : 'laptop'
      setSteps(tourFor(access, size, first))
      dir.current = 1
      setI(0)
      setBox(null)
      setOpen(true)
    }
    window.addEventListener('mp:tour', onStart)
    return () => window.removeEventListener('mp:tour', onStart)
  }, [access, first])

  // each step: open its page, wait for its target, bring it into view, then follow it while the page moves
  useEffect(() => {
    const step = steps[i]
    if (!open || !step) return
    let done = false
    let stop = () => {}
    setBox(null)
    const moving = window.location.pathname !== step.page
    if (moving) void navigate({ to: step.page as '/' })
    const t0 = Date.now()

    const show = (el: HTMLElement) => {
      // a page section just under the header (so the card has room below it); a menu item within the menu's own
      // scroll; the header and tab bar are always in view. An instant jump: the spotlight's own move is the animation.
      if (el.closest('.sidebar')) el.scrollIntoView({ block: 'nearest' })
      else if (!el.closest('.site-header, .tabbar')) {
        const head = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0
        el.style.scrollMarginTop = `${Math.max(0, head) + 18}px`
        el.scrollIntoView({ block: 'start' })
        el.style.scrollMarginTop = ''
      }
      const measure = () => {
        const r = el.getBoundingClientRect()
        setBox({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 })
      }
      measure()
      // the page's own entrance (rise-in, pictures loading) can still move it a little
      const timers = [200, 500, 900].map((ms) => setTimeout(measure, ms))
      window.addEventListener('resize', measure)
      window.addEventListener('scroll', measure, true)
      stop = () => {
        timers.forEach(clearTimeout)
        window.removeEventListener('resize', measure)
        window.removeEventListener('scroll', measure, true)
      }
    }

    const look = () => {
      if (done) return
      const el = window.location.pathname === step.page ? findTarget(step) : null
      if (el) {
        // on a page just opened, let it settle for a moment first
        const t = setTimeout(() => !done && show(el), moving ? 250 : 0)
        stop = () => clearTimeout(t)
        return
      }
      if (Date.now() - t0 > WAIT_MS) {
        // never appeared (e.g. an empty list): skip it, the way the member is going
        const next = i + dir.current
        if (next < 0 || next >= steps.length) setOpen(false)
        else setI(next)
        return
      }
      const t = setTimeout(look, 120)
      stop = () => clearTimeout(t)
    }
    look()
    return () => {
      done = true
      stop()
    }
  }, [open, i, steps, navigate])

  // while the tour is open the page gets room at its foot, so the last section can scroll up under the header too
  useEffect(() => {
    document.body.classList.toggle('tour-open', open)
    return () => document.body.classList.remove('tour-open')
  }, [open])

  // keyboard and focus
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [open, go, close])
  useEffect(() => {
    if (open && box) cardRef.current?.focus({ preventScroll: true })
  }, [open, box, i])

  if (!open || !steps[i]) return null
  // between pages: the page dims while the next one opens
  if (!box) return createPortal(<div className="tour tour-wait" aria-hidden="true" />, document.body)
  const step = steps[i]!
  const last = i === steps.length - 1

  // place the card beside the target: right if there is room, else left; else below it, else above it; and if the
  // target is taller than the room, over its lower part. The tab bar is dimmed with the rest of the page, so the
  // card may sit over it, except when a tab is the target
  const vw = window.innerWidth
  const W = Math.min(360, vw - 32)
  const vh = window.innerHeight
  // the card's real height once drawn (it varies with the text and drawing); a fair guess on the first frame
  const H = cardRef.current?.offsetHeight ?? 260
  const bar = document.querySelector('.tabbar')?.getBoundingClientRect()
  const floor = (bar && bar.height > 0 && isTab(step) ? bar.top : vh) - 12
  let left = box.left + box.width + 16
  let top = box.top
  if (left + W > vw - 16) left = box.left - W - 16
  if (left < 16) {
    left = Math.min(Math.max(16, box.left), vw - W - 16)
    const below = box.top + box.height + 12
    const above = box.top - H - 12
    top = below + H <= floor ? below : above >= 16 ? above : floor - H
  }
  top = Math.min(Math.max(16, top), floor - H)

  return createPortal(
    <div className="tour" role="presentation">
      <div className="tour-hole" style={{ top: box.top, left: box.left, width: box.width, height: box.height }} aria-hidden="true" />
      <div
        ref={cardRef}
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        tabIndex={-1}
        style={{ top, left, width: W }}
        key={i}
      >
        <span className="tour-bar" aria-hidden="true">
          <i style={{ width: `${((i + 1) / steps.length) * 100}%` }} />
        </span>
        <div className="tour-top">
          <span className="tour-count">
            {TOUR_NAME[access]} · {i + 1} of {steps.length}
          </span>
          <button className="tour-skip" onClick={close}>
            Skip tour
          </button>
        </div>
        <div className="tour-head">
          {step.art && (
            <span className="tour-art" aria-hidden="true">
              <Art name={step.art} size={44} />
            </span>
          )}
          <h2 id="tour-title">{step.title}</h2>
        </div>
        <p id="tour-text">{step.text}</p>
        <div className="tour-foot">
          <span className="tour-keys" aria-hidden="true">
            ← → to move
          </span>
          <span className="row" style={{ gap: 8 }}>
            {i > 0 && (
              <button className="btn btn-secondary" onClick={() => go(-1)}>
                Back
              </button>
            )}
            <button className="btn btn-primary" onClick={() => go(1)}>
              {last ? 'Finish' : 'Next'}
            </button>
          </span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
