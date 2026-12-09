import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMe } from '@/api/queries'
import { LOGO } from '@/lib/assets'
import { BRAND } from '@/lib/whitelabel'
import { firstName } from '@/lib/format'
import { welcomeFor } from '@/lib/welcome'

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
 * After sign-in (phone and laptop): the logo builds itself: the green crescent fades in, then the red and blue
 * hands sweep in and close round it (the hands of care), then "Welcome back, Ahmed" (or "Welcome" the first time) rises in word by word, and a circle
 * opens onto the app. Tap to skip. Reduced motion: a short fade.
 */
export function Intro() {
  const me = useMe()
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
    const a = setTimeout(() => setLeaving(true), reduce ? 900 : 2500)
    const b = setTimeout(() => setShow(false), reduce ? 1100 : 3150)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [show])
  if (!show) return null
  const name = me.data ? firstName(me.data.name) : ''
  const hello = me.data ? (welcomeFor(me.data.id) === 'first' ? 'Welcome' : 'Welcome back') : ''
  // Straight onto <body>, like the sheets and dialogs: inside the page it was boxed in by the page's own rise-in
  // animation (a moving parent traps a full-screen layer), so it showed as a dark panel under the header.
  return createPortal(
    <div className={`m-intro${leaving ? ' is-leaving' : ''}`} onClick={() => setShow(false)} role="status" aria-live="polite">
      {/* the logo in three pieces (cut from the one image): the crescent fades in, then the red and blue hands
          close round it like hands holding someone in care, and a soft ripple goes out */}
      <div className="m-intro-mk" aria-hidden="true">
        <span className="m-intro-ripple" />
        <span className="m-intro-disc">
          {BRAND.logo === LOGO ? (
            <>
              <img className="mk-part mk-moon" src={LOGO} alt="" />
              <img className="mk-part mk-top" src={LOGO} alt="" />
              <img className="mk-part mk-bottom" src={LOGO} alt="" />
            </>
          ) : (
            // a white-label partner's logo cannot be cut into crescent and hands: it fades in whole
            <img className="mk-part mk-whole" src={BRAND.logo} alt="" />
          )}
        </span>
      </div>
      <div className="m-intro-hello">
        {hello ? (
          <>
            <span className="w1">{hello},</span> <span className="w2">{name}</span>
          </>
        ) : (
          <span className="w1">{BRAND.name}</span>
        )}
      </div>
      <div className="m-intro-sub">Your health cover, in one place</div>
    </div>,
    document.body,
  )
}
