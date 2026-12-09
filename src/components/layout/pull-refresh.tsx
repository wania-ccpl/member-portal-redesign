import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'

/** how far (px, after damping) the page must be pulled before letting go refreshes it */
const READY = 64
const MAX = 96
/** the spinner stays at least this long, so a quick refresh still reads as one */
const MIN_SPIN = 700

/**
 * Phones and tablets: pull the page down from the very top to refresh what it shows. The crescent of the logo comes
 * down with the finger, turning as it goes; let go past the mark and it spins while the data reloads. The browser's
 * own pull-to-reload is turned off on these screens (interact.css), so the page is never reloaded from scratch.
 * Not in sheets, dialogs, the map or anything that scrolls on its own.
 */
export function PullRefresh() {
  const qc = useQueryClient()
  const [pull, setPull] = useState(0)
  const [busy, setBusy] = useState(false)
  const state = useRef({ y0: -1, pull: 0, busy: false })

  useEffect(() => {
    const s = state.current
    const small = window.matchMedia('(max-width: 1023px)')
    const blocked = (t: EventTarget | null) =>
      !!(t as Element | null)?.closest?.('.leaflet-container, [role="dialog"], .sheet, .tour, input, textarea, select, [data-no-pull]') ||
      document.body.classList.contains('tour-open')
    const start = (e: TouchEvent) => {
      s.y0 = -1
      if (!small.matches || s.busy || window.scrollY > 0 || e.touches.length !== 1 || blocked(e.target)) return
      s.y0 = e.touches[0]!.clientY
    }
    const move = (e: TouchEvent) => {
      if (s.y0 < 0) return
      const dy = e.touches[0]!.clientY - s.y0
      if (dy <= 0 || window.scrollY > 0) {
        if (s.pull) {
          s.pull = 0
          setPull(0)
        }
        return
      }
      // the finger moves the crescent at half speed, and less the further it goes
      s.pull = Math.min(MAX, dy * 0.5)
      setPull(s.pull)
      if (e.cancelable) e.preventDefault()
    }
    const end = () => {
      if (s.y0 < 0) return
      s.y0 = -1
      if (s.pull >= READY) {
        s.busy = true
        setBusy(true)
        const t0 = Date.now()
        void qc.refetchQueries({ type: 'active' }).finally(() => {
          setTimeout(
            () => {
              s.busy = false
              s.pull = 0
              setBusy(false)
              setPull(0)
            },
            Math.max(0, MIN_SPIN - (Date.now() - t0)),
          )
        })
      } else {
        s.pull = 0
        setPull(0)
      }
    }
    window.addEventListener('touchstart', start, { passive: true })
    window.addEventListener('touchmove', move, { passive: false })
    window.addEventListener('touchend', end)
    window.addEventListener('touchcancel', end)
    return () => {
      window.removeEventListener('touchstart', start)
      window.removeEventListener('touchmove', move)
      window.removeEventListener('touchend', end)
      window.removeEventListener('touchcancel', end)
    }
  }, [qc])

  const shown = busy ? READY : pull
  if (!shown) return null
  const ready = busy || pull >= READY
  return (
    <div
      className={`ptr${busy ? ' is-busy' : ''}${ready ? ' is-ready' : ''}`}
      style={{ transform: `translate(-50%, ${shown - 44}px)`, opacity: Math.min(1, shown / 40) }}
      role="status"
      aria-label={busy ? 'Refreshing' : ready ? 'Release to refresh' : 'Pull to refresh'}
    >
      <svg viewBox="0 0 200 200" width="26" height="26" style={busy ? undefined : { transform: `rotate(${shown * 4}deg)` }} aria-hidden="true">
        <defs>
          <mask id="ptr-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
            <rect width="200" height="200" fill="#fff" />
            <circle cx="122" cy="100" r="52" fill="#000" />
          </mask>
        </defs>
        <circle cx="96" cy="100" r="64" fill="#2e9a5a" mask="url(#ptr-cut)" />
      </svg>
    </div>
  )
}
