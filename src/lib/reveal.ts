import { useEffect } from 'react'

/*
  Sections and cards that start below the fold rise in as they scroll into view, a few at a time (50ms apart), on
  every page but Home (which has its own entrance). What is on screen when the page opens is left to the page's own
  fade-in. Lists that load later are picked up as they appear. Reduced motion: nothing is hidden or moved.
*/
const ITEMS = [
  'section',
  'article',
  '.card',
  '.tile',
  '.mcc',
  '.m-fam',
  '.hk-card',
  '.h-row',
  '.do-faq',
  '.hp-card',
  '.dc-card',
].join(', ')
/** never inside these: they move on their own, or are not part of the page */
const SKIP = '.leaflet-container, [role="dialog"], .sheet, .tour, table, .ga-hero, [data-no-reveal]'

export function useScrollReveal(pathname: string) {
  useEffect(() => {
    const main = document.getElementById('main')
    if (!main || pathname === '/' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (typeof IntersectionObserver !== 'function') return

    let batch = 0
    let batchTimer = 0
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          const el = e.target as HTMLElement
          el.style.setProperty('--rv-d', `${Math.min(batch++, 4) * 50}ms`)
          el.classList.add('rv-in')
          io.unobserve(el)
        }
        clearTimeout(batchTimer)
        batchTimer = window.setTimeout(() => (batch = 0), 120)
      },
      { rootMargin: '0px 0px -6% 0px' },
    )

    const scan = () => {
      const fold = window.innerHeight
      for (const el of main.querySelectorAll<HTMLElement>(ITEMS)) {
        if (el.dataset.rv || el.closest(SKIP)) continue
        // inside something that already rises as one: it comes with it
        if (el.parentElement?.closest('.rv')) {
          el.dataset.rv = 'in'
          continue
        }
        const top = el.getBoundingClientRect().top
        if (top < fold || el.offsetParent === null) {
          el.dataset.rv = 'seen'
          continue
        }
        el.dataset.rv = 'wait'
        el.classList.add('rv')
        io.observe(el)
      }
    }

    // after the page's own fade-in has started, and again whenever more of it loads
    const first = window.setTimeout(scan, 60)
    let later = 0
    const mo = new MutationObserver(() => {
      clearTimeout(later)
      later = window.setTimeout(scan, 120)
    })
    mo.observe(main, { childList: true, subtree: true })
    return () => {
      clearTimeout(first)
      clearTimeout(later)
      clearTimeout(batchTimer)
      mo.disconnect()
      io.disconnect()
      // a page left half-revealed shows everything (the next page brings new elements anyway)
      for (const el of main.querySelectorAll<HTMLElement>('.rv:not(.rv-in)')) el.classList.add('rv-in')
    }
  }, [pathname])
}
