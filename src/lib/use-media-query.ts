import { useCallback, useSyncExternalStore } from 'react'

/** Live result of a CSS media query, e.g. useMediaQuery('(min-width: 1100px)') for the prototype's wideNow(). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', notify)
      return () => mql.removeEventListener('change', notify)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}
