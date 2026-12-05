/*
  Guided tour (laptop): a spotlight on one part of the screen at a time with a short explanation, Back / Next,
  step dots and Skip. Starts on its own the first time a member reaches Home on a laptop; "Take a tour" in the
  side menu replays it. Keyboard: Esc closes, arrow keys move. Each step finds its target by [data-tour]; a step
  whose target is not on screen (e.g. no claim needs documents) is skipped.
*/
import { useNavigate, useLocation } from '@tanstack/react-router'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import '@/styles/tour.css'

export interface TourStep {
  target: string
  title: string
  text: string
}

export const HOME_TOUR: TourStep[] = [
  { target: 'welcome', title: 'Welcome to your Member Portal', text: 'This short tour shows where everything is. It takes about a minute; you can skip it and replay it any time from "Take a tour" in your profile menu (top right).' },
  { target: 'sidebar', title: 'Your menu', text: 'Every part of the portal is here: claims, your health card, utilization, panel hospitals, appointments, Doctor online, health records, discounts and your profile. At the top, Crescent Care with your policy partner.' },
  { target: 'cover', title: 'Your cover at a glance', text: 'How much hospital cover is left this year, your OPD balance, room entitlement and how many family members are covered. Open Full utilization for every benefit.' },
  { target: 'card', title: 'Your health card', text: 'Show this card at any panel hospital for cashless treatment. Download it to your device or open it to see the back and your family. Arrows switch between policies.' },
  { target: 'attention', title: 'Things that need you', text: 'When a claim needs more documents it shows here in red. Click Send to upload them so your claim can continue.' },
  { target: 'new-claim', title: 'Make a claim', text: 'Paid a bill yourself? Claim the money back here. Planning a hospital stay? Ask for pre-approval first and get a credit letter for cashless admission.' },
  { target: 'claims', title: 'Track your claims', text: 'Each claim shows its progress bar: blue steps are done, red means it waits on you. Click a claim to see its full timeline and documents.' },
  { target: 'bell', title: 'Notifications', text: 'Claim updates, approvals and document requests arrive here. The red number shows how many are unread.' },
  { target: 'tools', title: 'Your profile menu', text: 'Click your name to switch between English and Urdu, choose light or dark mode, replay this tour, or sign out.' },
]

/** The same tour for phone Home, in the order a thumb meets things. */
export const PHONE_TOUR: TourStep[] = [
  { target: 'cover', title: 'Welcome to your Member Portal', text: 'Up top: how much hospital cover is left this year, your OPD balance and how many family members are covered. Replay this tour any time from your profile menu.' },
  { target: 'attention', title: 'Things that need you', text: 'When a claim needs more documents it shows here in red. Tap Send to upload them so your claim can continue.' },
  { target: 'new-claim', title: 'Make a claim', text: 'Paid a bill yourself? Claim the money back. Planning a hospital stay? Ask for pre-approval first.' },
  { target: 'claims', title: 'Track your claims', text: 'How many claims are in progress. Tap to see each one with its timeline and documents.' },
  { target: 'card', title: 'Your health card', text: 'Show this card at any panel hospital for cashless treatment. Open it to flip, download or share it.' },
  { target: 'services', title: 'More services', text: 'Pre-approval, utilization, discounts, health records, BMI, salient features, your family and appointments.' },
  { target: 'menu', title: 'Your menu', text: 'Every part of the portal, with Crescent Care and your policy partner at the top.' },
  { target: 'sos', title: 'In an emergency', text: 'SOS shows the helpline and the nearest panel hospitals to you.' },
  { target: 'tools', title: 'Your profile menu', text: 'Switch between English and Urdu, choose light or dark mode, replay this tour, or sign out.' },
  { target: 'tabbar', title: 'Quick tabs', text: 'Home, Claims, your card in the middle, Hospitals and Health are always one tap away.' },
]

const DONE = 'mp-tour-done'
export const tourDone = () => {
  try {
    return localStorage.getItem(DONE) === '1'
  } catch {
    return true
  }
}
const markDone = () => {
  try {
    localStorage.setItem(DONE, '1')
  } catch {
    // storage blocked: the tour may show again next visit
  }
}

/** Starts the tour from anywhere (the side menu button, Help). */
export const startTour = () => window.dispatchEvent(new Event('mp:tour'))

type Box = { top: number; left: number; width: number; height: number }

/** The first element for a step that is actually on screen (a hidden header can hold a copy of the same control). */
const findTarget = (target: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`)).find((el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }) ?? null
const PAD = 8

export function Tour({ steps = HOME_TOUR }: { steps?: TourStep[] }) {
  const [open, setOpen] = useState(false)
  const [i, setI] = useState(0)
  const [box, setBox] = useState<Box | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const pathname = useLocation({ select: (l) => l.pathname })

  const visible = useCallback((s: TourStep) => !!findTarget(s.target), [])

  const close = useCallback(() => {
    setOpen(false)
    markDone()
  }, [])

  const go = useCallback(
    (dir: 1 | -1, from: number) => {
      let n = from + dir
      while (n >= 0 && n < steps.length && !visible(steps[n]!)) n += dir
      if (n < 0) return
      if (n >= steps.length) return close()
      setI(n)
    },
    [steps, visible, close],
  )

  // open on request; the tour lives on Home, so go there first
  useEffect(() => {
    const onStart = () => {
      if (pathname !== '/') void navigate({ to: '/' })
      setTimeout(() => {
        setI(0)
        setOpen(true)
      }, pathname !== '/' ? 500 : 0)
    }
    window.addEventListener('mp:tour', onStart)
    return () => window.removeEventListener('mp:tour', onStart)
  }, [navigate, pathname])

  // measure the current target, and keep measuring while the page scrolls or resizes
  useLayoutEffect(() => {
    if (!open) return
    const el = findTarget(steps[i]!.target)
    if (!el) return void go(1, i)
    el.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    const measure = () => {
      const r = el.getBoundingClientRect()
      setBox({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 })
    }
    measure()
    const t = setTimeout(measure, 350)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      clearTimeout(t)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [open, i, steps, go])

  // keyboard and focus
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    cardRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') go(1, i)
      else if (e.key === 'ArrowLeft') go(-1, i)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [open, i, go, close])

  if (!open || !box) return null
  const step = steps[i]!
  const shown = steps.filter(visible)
  const pos = shown.indexOf(step)

  // place the card beside the target: right if there is room, else left, else below
  const vw = window.innerWidth
  const W = Math.min(340, vw - 32)
  const vh = window.innerHeight
  let left = box.left + box.width + 16
  let top = box.top
  if (left + W > vw - 16) left = box.left - W - 16
  if (left < 16) {
    left = Math.min(Math.max(16, box.left), vw - W - 16)
    top = box.top + box.height + 16
    if (top + 220 > vh) top = Math.max(16, box.top - 236)
  }
  top = Math.min(Math.max(16, top), vh - 240)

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
        key={step.target}
      >
        <div className="tour-top">
          <span className="tour-count">
            Step {pos + 1} of {shown.length}
          </span>
          <button className="tour-skip" onClick={close}>
            Skip tour
          </button>
        </div>
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-text">{step.text}</p>
        <div className="tour-foot">
          <span className="tour-dots" aria-hidden="true">
            {shown.map((s, k) => (
              <i key={s.target} className={k === pos ? 'on' : k < pos ? 'done' : undefined} />
            ))}
          </span>
          <span className="row" style={{ gap: 8 }}>
            {pos > 0 && (
              <button className="btn btn-secondary" onClick={() => go(-1, i)}>
                Back
              </button>
            )}
            <button className="btn btn-primary" onClick={() => go(1, i)}>
              {pos === shown.length - 1 ? 'Finish' : 'Next'}
            </button>
          </span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
