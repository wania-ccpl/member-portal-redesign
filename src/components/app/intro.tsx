import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMe } from '@/api/queries'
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
 * After sign-in (phone and laptop): the brand's red, green and blue arcs draw round the logo one after another,
 * the logo settles, then "Welcome back, Ahmed" (or "Welcome" the first time) rises in word by word, and a circle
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
    const a = setTimeout(() => setLeaving(true), reduce ? 900 : 2100)
    const b = setTimeout(() => setShow(false), reduce ? 1100 : 2750)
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
      <div className="m-intro-mk" aria-hidden="true">
        <svg viewBox="0 0 150 150">
          <circle className="m-intro-track" cx="75" cy="75" r="68" />
          <circle className="m-intro-arc a1" cx="75" cy="75" r="68" pathLength="300" />
          <circle className="m-intro-arc a2" cx="75" cy="75" r="68" pathLength="300" />
          <circle className="m-intro-arc a3" cx="75" cy="75" r="68" pathLength="300" />
        </svg>
        <img src={BRAND.logo} alt="" />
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
