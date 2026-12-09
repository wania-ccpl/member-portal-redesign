/*
  Screen-to-screen motion with the browser's View Transitions (router.tsx turns them on for page changes).

  Shared element ("morph"): a list item and the page it opens carry the same data-morph key (a hospital card and the
  hospital's header, a claim row and the claim's header card). Tapping one names that key, and during the next page
  change the browser grows the item into the header, or shrinks it back on the way back. Anything else changes at
  once; the page's own fade-in (#main.enter) does the rest, so only one thing moves at a time.

  Theme: switching light / dark spreads the new colours from where the member tapped, as a growing circle.
  With reduced motion, or a browser without View Transitions, both simply change at once.
*/

const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

let style: HTMLStyleElement | null = null

/** The item tapped last: it, and the page header with the same key, share one name while the page changes. */
export function setMorph(key: string) {
  if (!style) return
  style.textContent = `[data-morph="${CSS.escape(key)}"] { view-transition-name: vt-morph; }`
}

let point = { x: window.innerWidth - 40, y: 40 }

/** Once, at start-up: follow taps (for the morph key and the theme circle's centre). */
export function installViewTransitions() {
  if (style) return
  style = document.createElement('style')
  style.id = 'vt-morph'
  document.head.appendChild(style)
  const pick = (e: Event) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-morph]')
    if (el?.dataset.morph) setMorph(el.dataset.morph)
  }
  document.addEventListener('click', pick, true)
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Enter' || e.key === ' ') pick(e)
    },
    true,
  )
  document.addEventListener(
    'pointerdown',
    (e) => {
      point = { x: e.clientX, y: e.clientY }
    },
    true,
  )
}

/** Runs `apply` (the theme change) behind a circle that grows from the last tap. */
export function revealTheme(apply: () => void) {
  if (typeof document.startViewTransition !== 'function' || reduce()) {
    apply()
    return
  }
  const root = document.documentElement
  const r = Math.hypot(Math.max(point.x, window.innerWidth - point.x), Math.max(point.y, window.innerHeight - point.y))
  root.style.setProperty('--vt-x', `${point.x}px`)
  root.style.setProperty('--vt-y', `${point.y}px`)
  root.style.setProperty('--vt-r', `${Math.ceil(r)}px`)
  root.classList.add('vt-theme')
  const t = document.startViewTransition(apply)
  void t.finished.finally(() => root.classList.remove('vt-theme'))
}
