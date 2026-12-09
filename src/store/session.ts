import { create } from 'zustand'
import { WL, WL_PAGES, goToServer } from '@/lib/whitelabel'

/*
  The sign-in token lives in sessionStorage (this tab only, gone when the browser closes), never localStorage.
  Only the last policy picked is remembered across visits: an opaque id, no personal data.

  White label (lib/whitelabel.ts): the white-label server signs the member in with its own cookie before the app
  loads, so the app starts signed in, and signing out (also the idle timeout) goes to the server's sign-out page.
*/
const TOKEN_KEY = 'mp-session'
const POLICY_KEY = 'mp-policy'

function read(storage: () => Storage, key: string): string | null {
  try {
    return storage().getItem(key)
  } catch {
    return null
  }
}

function write(storage: () => Storage, key: string, value: string | null) {
  try {
    if (value === null) storage().removeItem(key)
    else storage().setItem(key, value)
  } catch {
    // storage blocked: the value lasts for this visit only
  }
}

const session = () => sessionStorage
const local = () => localStorage

interface SessionState {
  token: string | null
  policyId: string | null
  signIn: (token: string) => void
  signOut: () => void
  setPolicyId: (id: string) => void
}

export const useSession = create<SessionState>((set) => ({
  token: WL ? `wl.${WL.user}` : read(session, TOKEN_KEY),
  policyId: read(local, POLICY_KEY),
  signIn: (token) => {
    write(session, TOKEN_KEY, token)
    set({ token })
  },
  signOut: () => {
    write(session, TOKEN_KEY, null)
    // white label: the page stays as it is while the browser leaves for the server's sign-out
    if (WL) return goToServer(WL_PAGES.signOut)
    set({ token: null })
  },
  setPolicyId: (policyId) => {
    write(local, POLICY_KEY, policyId)
    set({ policyId })
  },
}))

/** Sign out after this long without any input (design doc: 15 minutes). */
export const IDLE_TIMEOUT_MS = 15 * 60 * 1000
