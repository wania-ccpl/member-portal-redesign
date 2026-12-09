import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { LogoIntro } from '@/components/app/logo-intro'
import { LOGO } from '@/lib/assets'
import { BRAND } from '@/lib/whitelabel'

const KEY = 'mp-intro'

/** Called on a successful sign-in: the next app screen opens with the intro, and greets the member afresh. */
export const queueIntro = () => {
  try {
    sessionStorage.setItem(KEY, '1')
    // a new sign-in is a new visit: decide Welcome / Welcome back again, and replay Home's entrance
    sessionStorage.removeItem('mp-welcome')
    sessionStorage.removeItem('mp-home-entered')
  } catch {
    // private mode: no intro, the app still opens
  }
}

/**
 * After sign-in (phone and laptop): the animated Crescent Care logo (LogoIntro, 5 seconds: the crescent turns in,
 * the red and blue hands slide in and cradle it, then the name and "Care, in every hand."), on white, or the dark
 * background in dark mode; then a circle opens onto the app. Tap to skip. A white-label partner's own logo fades in
 * instead. Reduced motion: the finished logo, briefly.
 */
export function Intro() {
  const [show, setShow] = useState(() => {
    try {
      return sessionStorage.getItem(KEY) === '1'
    } catch {
      return false
    }
  })
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    if (!show) return
    try {
      sessionStorage.removeItem(KEY)
    } catch {
      // nothing to clear
    }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const a = setTimeout(() => setLeaving(true), reduce ? 1200 : 5000)
    const b = setTimeout(() => setShow(false), reduce ? 1400 : 5650)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [show])
  if (!show) return null
  // Straight onto <body>, like the sheets and dialogs: inside the page it was boxed in by the page's own rise-in
  // animation (a moving parent traps a full-screen layer), so it showed as a dark panel under the header.
  return createPortal(
    <div className={`m-intro${leaving ? ' is-leaving' : ''}`} onClick={() => setShow(false)} role="status">
      {BRAND.logo === LOGO ? (
        <LogoIntro replay={false} />
      ) : (
        // a white-label partner's own logo: it fades in whole, with a soft ripple
        <div className="m-intro-mk" aria-hidden="true">
          <span className="m-intro-ripple" />
          <span className="m-intro-disc">
            <img className="mk-part mk-whole" src={BRAND.logo} alt="" />
          </span>
        </div>
      )}
      <span className="sr-only">Signed in</span>
    </div>,
    document.body,
  )
}
