/*
  Progressive web app: the service worker (public/sw.js) and the "Install app" offer.

  Chrome, Edge and Android fire `beforeinstallprompt` once the portal can be installed; we keep that event so a button
  can show the browser's own install dialog. iPhone Safari has no such event: there the member adds it from the Share
  menu, so the button explains that instead. Inside the installed app (standalone) nothing is offered.
*/
import { useSyncExternalStore } from 'react'

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallPromptEvent | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Called once from main.tsx, before the app renders, so the install event is never missed. */
export function setUpPwa() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallPromptEvent
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    notify()
  })
  // service workers need https (or localhost); in dev they would fight hot reload, so only the built app registers one
  if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined)
    })
  }
}

/** 'prompt': the browser can install it now; 'ios': show the Share > Add to Home Screen steps; null: nothing to offer. */
export function useInstall(): 'prompt' | 'ios' | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => (isStandalone() ? null : deferred ? 'prompt' : isIos() ? 'ios' : null),
    () => null,
  )
}

/** Shows the browser's install dialog; true when the member installed it. */
export async function install(): Promise<boolean> {
  const e = deferred
  if (!e) return false
  await e.prompt()
  const { outcome } = await e.userChoice
  deferred = null
  notify()
  return outcome === 'accepted'
}
