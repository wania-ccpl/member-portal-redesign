import { create } from 'zustand'

export type Lang = 'en' | 'ur'

/*
  The sign-in token lives in sessionStorage (one tab, gone when the browser closes), never localStorage.
  Only harmless preferences are remembered across visits: language and the last policy picked.
*/
const TOKEN_KEY = 'mp-session'
const PREFS_KEY = 'mp-prefs'

interface Prefs {
  lang: Lang
  policyId: string | null
}

function readPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>
    return { lang: p.lang === 'ur' ? 'ur' : 'en', policyId: typeof p.policyId === 'string' ? p.policyId : null }
  } catch {
    return { lang: 'en', policyId: null }
  }
}

function readToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

interface SessionState extends Prefs {
  token: string | null
  signIn: (token: string) => void
  signOut: () => void
  setLang: (lang: Lang) => void
  setPolicyId: (id: string) => void
}

function persist(prefs: Prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // storage blocked: preferences last for this visit
  }
}

export const useSession = create<SessionState>((set, get) => ({
  ...readPrefs(),
  token: readToken(),
  signIn: (token) => {
    try { sessionStorage.setItem(TOKEN_KEY, token) } catch { /* tab-only session */ }
    set({ token })
  },
  signOut: () => {
    try { sessionStorage.removeItem(TOKEN_KEY) } catch { /* nothing stored */ }
    set({ token: null })
  },
  setLang: (lang) => {
    set({ lang })
    persist({ lang, policyId: get().policyId })
  },
  setPolicyId: (policyId) => {
    set({ policyId })
    persist({ lang: get().lang, policyId })
  },
}))

/** Sign out after this long without any input (scope document: 15 minutes). */
export const IDLE_TIMEOUT_MS = 15 * 60 * 1000
