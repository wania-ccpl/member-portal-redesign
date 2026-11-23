/*
  The member app's frame, the same as the devser Provider Portal's: the Crescent Care brand stripe, a header
  (logo, "Member portal" and the member's company; theme, notifications and account on the right) and a row
  of tabs under it. On a phone the tab row scrolls sideways, as it does on the Provider Portal.
*/
import { Link, useNavigate } from '@tanstack/react-router'
import clsx from 'clsx'
import { Bell, LifeBuoy, LogOut, Moon, Sun, User, Users } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api } from '@/api'
import { useMe, useNotifications } from '@/api/queries'
import { initials } from '@/lib/format'
import { useDocumentLanguage, useT, type StringKey } from '@/lib/i18n'
import { useTheme } from '@/lib/theme'
import { IDLE_TIMEOUT_MS, useSession } from '@/store/session'
import { LOGO_SRC } from './brand'

type NavItem = { to: string; key: StringKey; exact?: boolean }

const TABS: NavItem[] = [
  { to: '/', key: 'navHome', exact: true },
  { to: '/coverage', key: 'navCoverage' },
  { to: '/claims', key: 'navClaims' },
  { to: '/card', key: 'navCard' },
  { to: '/usage', key: 'navUsage' },
  { to: '/hospitals', key: 'navHospitals' },
  { to: '/family', key: 'navFamily' },
  { to: '/doctor', key: 'navDoctor' },
  { to: '/help', key: 'navHelp' },
]

export function AppShell({ children }: { children: ReactNode }) {
  useDocumentLanguage()
  useIdleSignOut()
  const { t } = useT()
  const me = useMe().data

  return (
    <div className="mp-frame">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 cc-btn cc-btn--secondary">Skip to content</a>
      <header className="mp-chrome">
        <div className="cc-brandbar" aria-hidden />
        <div className="cc-header">
          <Link to="/" className="cc-brand" aria-label="Crescent Care member portal, home">
            <img src={LOGO_SRC} alt="" />
            <span className="mp-brand__text">
              <b>Member Portal</b>
              <span className="cc-ell">{me?.company ?? t('brand')}</span>
            </span>
          </Link>
          <div className="cc-header__tools">
            <LangSwitch />
            <ThemeButton />
            <BellButton />
            <AccountMenu />
          </div>
        </div>
        <nav className="cc-nav cc-chrome-row2" aria-label="Main">
          {TABS.map((item) => (
            <Link key={item.to} to={item.to} activeOptions={{ exact: item.exact }}>
              {t(item.key)}
            </Link>
          ))}
        </nav>
      </header>

      <main id="main" className="mp-main">{children}</main>
    </div>
  )
}

function LangSwitch() {
  const lang = useSession((s) => s.lang)
  const setLang = useSession((s) => s.setLang)
  return (
    <div role="radiogroup" aria-label="Language" className="cc-seg !hidden sm:!inline-flex" dir="ltr">
      {([['en', 'EN'], ['ur', 'اردو']] as const).map(([k, label]) => (
        <button key={k} type="button" role="radio" aria-checked={lang === k} aria-pressed={lang === k} onClick={() => setLang(k)} className={clsx(k === 'ur' && 'urdu')}>
          {label}
        </button>
      ))}
    </div>
  )
}

function ThemeButton() {
  const { theme, toggle } = useTheme()
  return (
    <button type="button" className="cc-btn cc-btn--secondary cc-btn--icon" onClick={toggle} aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>
      {theme === 'dark' ? <Sun /> : <Moon />}
    </button>
  )
}

function BellButton() {
  const { t } = useT()
  const unread = useNotifications().data?.filter((n) => !n.read).length ?? 0
  return (
    <Link to="/notifications" className="cc-btn cc-btn--secondary cc-btn--icon relative" aria-label={`${t('navNotifications')}${unread ? `, ${unread} unread` : ''}`}>
      <Bell />
      {unread ? (
        <span className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--badge)] px-1 text-[11px] font-bold text-[var(--on-badge)]">{unread}</span>
      ) : null}
    </Link>
  )
}

function AccountMenu() {
  const { t } = useT()
  const me = useMe().data
  const [open, setOpen] = useState(false)
  const ref = useOutsideClose<HTMLDivElement>(open, () => setOpen(false))
  const signOut = useSignOut()
  const lang = useSession((s) => s.lang)
  const setLang = useSession((s) => s.setLang)
  const item = 'flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-3 py-2 text-[13.5px] text-ink !no-underline hover:bg-surface-2 [&_svg]:size-4 [&_svg]:text-mute'
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account" className="cc-user">
        <span className="cc-avatar">{initials(me?.name ?? '?')}</span>
        <span className="cc-user__text">
          <b className="cc-ell cc-user__name">{me?.name ?? ''}</b>
          <span>Member</span>
        </span>
      </button>
      {open ? (
        <div className="absolute end-0 top-12 z-50 w-64 rounded-[var(--radius-tile)] border border-line bg-surface p-1.5 shadow-[var(--shadow-menu)]">
          {me ? (
            <div className="border-b border-hair px-3 pb-3 pt-2">
              <p className="m-0 text-[13px] font-semibold text-ink">{me.name}</p>
              <p className="m-0 text-[12.5px] text-mute">{me.company}</p>
            </div>
          ) : null}
          <Link to="/profile" onClick={() => setOpen(false)} className={clsx(item, 'mt-1')}><User />{t('navProfile')}</Link>
          <Link to="/family" onClick={() => setOpen(false)} className={item}><Users />{t('navFamily')}</Link>
          <Link to="/help" onClick={() => setOpen(false)} className={item}><LifeBuoy />{t('navHelp')}</Link>
          {/* On phones the language switch lives here (no room in the header). */}
          <button type="button" onClick={() => setLang(lang === 'en' ? 'ur' : 'en')} className={clsx(item, 'sm:!hidden')}>{lang === 'en' ? 'اردو' : 'English'}</button>
          <button type="button" onClick={signOut} className={clsx(item, 'mt-1 !text-danger-ink')}><LogOut />{t('signOut')}</button>
        </div>
      ) : null}
    </div>
  )
}

export function useSignOut() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const signOut = useSession((s) => s.signOut)
  return () => {
    void api.signOut().catch(() => undefined)
    signOut()
    qc.clear() // no member data left in memory after sign-out
    try { sessionStorage.removeItem('mp-claim-draft') } catch { /* nothing stored */ }
    void navigate({ to: '/login' })
  }
}

/** Sign out after 15 minutes with no input (scope document, Sessions). */
function useIdleSignOut() {
  const signOut = useSignOut()
  const ref = useRef(signOut)
  ref.current = signOut
  useEffect(() => {
    let timer = window.setTimeout(() => ref.current(), IDLE_TIMEOUT_MS)
    const reset = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => ref.current(), IDLE_TIMEOUT_MS)
    }
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    return () => {
      window.clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, reset))
    }
  }, [])
}

function useOutsideClose<T extends HTMLElement>(open: boolean, close: () => void) {
  const ref = useRef<T>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])
  return ref
}
