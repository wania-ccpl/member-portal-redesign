import { useEffect, useState } from 'react'
import { LOGO } from '@/lib/assets'

const KEY = 'mp-intro'

/** Called on a successful sign-in: the next app screen opens with the intro. */
export const queueIntro = () => {
  try {
    sessionStorage.setItem(KEY, '1')
  } catch {
    // private mode: no intro, the app still opens
  }
}

/** After sign-in: the logo pops in, a ring sweeps round it, then a circle opens onto the app. Tap to skip. */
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
    const a = setTimeout(() => setLeaving(true), reduce ? 150 : 1800)
    const b = setTimeout(() => setShow(false), reduce ? 200 : 2450)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [show])
  if (!show) return null
  return (
    <div className={`m-intro${leaving ? ' is-leaving' : ''}`} onClick={() => setShow(false)} aria-hidden="true">
      <div className="m-intro-mk">
        <svg viewBox="0 0 150 150">
          <circle className="m-intro-ring" cx="75" cy="75" r="70" />
        </svg>
        <img src={LOGO} alt="" />
      </div>
      <div className="m-intro-wm">Crescent Care</div>
    </div>
  )
}
