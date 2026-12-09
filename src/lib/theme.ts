import { useCallback, useSyncExternalStore } from 'react'
import { revealTheme } from '@/lib/view-transitions'

/** Light / dark, as in the ERP: <html data-theme>, set before first paint by index.html. */
export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'mp-theme'
const listeners = new Set<() => void>()

const current = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')

export function setTheme(theme: Theme): void {
  const root = document.documentElement
  const apply = () => {
    root.classList.add('theme-switching')
    root.dataset.theme = theme
    void root.offsetHeight
    requestAnimationFrame(() => root.classList.remove('theme-switching'))
    // told here, not straight away: behind the circle the change lands a frame later
    listeners.forEach((l) => l())
  }
  // a real change spreads out from the tap as a circle (lib/view-transitions); choosing the same theme does nothing
  if (current() !== theme) revealTheme(apply)
  else apply()
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // storage blocked: applies for this visit
  }
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, current, () => 'light' as Theme)
  const toggle = useCallback(() => setTheme(current() === 'dark' ? 'light' : 'dark'), [])
  return { theme, toggle }
}
