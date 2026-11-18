/*
  The member app's frame. ERP family traits: the Crescent Care brand hairline, the logo + product label,
  the soft-blue selected state, light/dark toggle. Consumer traits: few top-level destinations, big
  targets, a bottom tab bar on phones (Home · Claims · Card · Hospitals · More), and the policy
  switcher only on screens that show one policy at a time.
*/
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import clsx from 'clsx'
import {
  Bell, ChevronDown, CreditCard, FileText, HeartPulse, Home, Hospital, LifeBuoy, LogOut, Menu, Moon,
  PieChart, ShieldCheck, Stethoscope, Sun, User, Users,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api } from '@/api'
import { useCurrentPolicy, useMe, useNotifications } from '@/api/queries'
import { Avatar, Sheet } from '@/components/ui'
import { firstName } from '@/lib/format'
import { useDocumentLanguage, useT, type StringKey } from '@/lib/i18n'
import { useTheme } from '@/lib/theme'
import { IDLE_TIMEOUT_MS, useSession } from '@/store/session'
import { BrandHairline, Logo } from './brand'

type NavItem = { to: string; key: StringKey; icon: ReactNode; exact?: boolean }

const PRIMARY: NavItem[] = [
  { to: '/', key: 'navHome', icon: <Home />, exact: true },
  { to: '/coverage', key: 'navCoverage', icon: <ShieldCheck /> },
  { to: '/claims', key: 'navClaims', icon: <FileText /> },
  { to: '/card', key: 'navCard', icon: <CreditCard /> },
  { to: '/usage', key: 'navUsage', icon: <PieChart /> },
  { to: '/hospitals', key: 'navHospitals', icon: <Hospital /> },
]

const SECONDARY: NavItem[] = [
  { to: '/family', key: 'navFamily', icon: <Users /> },
  { to: '/doctor', key: 'navDoctor', icon: <Stethoscope /> },
  { to: '/help', key: 'navHelp', icon: <LifeBuoy /> },
  { to: '/profile', key: 'navProfile', icon: <User /> },
]

const BOTTOM: NavItem[] = [
  { to: '/', key: 'navHome', icon: <Home />, exact: true },
  { to: '/claims', key: 'navClaims', icon: <FileText /> },
  { to: '/card', key: 'navCard_short', icon: <CreditCard /> },
  { to: '/hospitals', key: 'navHospitals', icon: <Hospital /> },
]

/** Screens that show one policy at a time get the switcher. */
const PER_POLICY = ['/coverage', '/card', '/claims', '/usage']

export function AppShell({ children }: { children: ReactNode }) {
  useDocumentLanguage()
  useIdleSignOut()
  const { t } = useT()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [moreOpen, setMoreOpen] = useState(false)
  const showSwitcher = PER_POLICY.some((p) => pathname === p || (pathname.startsWith(`${p}/`) && !pathname.startsWith('/claims/')))

  return (
    <div className="min-h-dvh pb-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+16px)] lg:pb-10">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 mp-btn mp-btn--secondary">Skip to content</a>
      <header className="mp-topbar">
        <BrandHairline />
        <div className="mx-auto flex h-16 max-w-[var(--shell-max)] items-center gap-3 px-4 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5 !no-underline" aria-label="Crescent Care member portal, home">
            <Logo />
            <span className="hidden min-w-0 flex-col leading-tight sm:flex">
              <span className="text-[15px] font-semibold text-ink">{t('brand')}</span>
              <span className="mp-eyebrow !text-[10px]">{t('appName')}</span>
            </span>
          </Link>
          <nav className="ms-4 hidden items-center gap-1 lg:flex" aria-label="Main">
            {PRIMARY.map((item) => (
              <Link key={item.to} to={item.to} className="mp-nav-link" activeOptions={{ exact: item.exact }}>
                {t(item.key)}
              </Link>
            ))}
            <MoreMenu />
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <LangSwitch />
            <ThemeButton />
            <BellButton />
            <AccountMenu />
          </div>
        </div>
        {showSwitcher ? <PolicySwitcher /> : null}
      </header>

      <main id="main" className="mx-auto max-w-[var(--shell-max)] px-4 pt-5 sm:px-6 sm:pt-8">{children}</main>

      {/* Phone tab bar */}
      <nav className="mp-bottomnav lg:hidden" aria-label="Main">
        {BOTTOM.map((item) => (
          <Link key={item.to} to={item.to} activeOptions={{ exact: item.exact }}>
            {item.icon}
            <span>{t(item.key)}</span>
          </Link>
        ))}
        <button type="button" onClick={() => setMoreOpen(true)} aria-haspopup="dialog">
          <Menu />
          <span>{t('navMore')}</span>
        </button>
      </nav>
      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title={t('navMore')}>
        <div className="grid grid-cols-2 gap-2">
          {[PRIMARY[1]!, PRIMARY[4]!, ...SECONDARY, { to: '/notifications', key: 'navNotifications' as const, icon: <Bell /> }].map((item) => (
            <Link key={item.to} to={item.to} onClick={() => setMoreOpen(false)} className="mp-choice !no-underline [&_svg]:size-5 [&_svg]:text-link">
              {item.icon}
              <span className="font-medium">{t(item.key)}</span>
            </Link>
          ))}
        </div>
      </Sheet>
    </div>
  )
}

function MoreMenu() {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const ref = useOutsideClose<HTMLDivElement>(open, () => setOpen(false))
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const active = SECONDARY.some((i) => pathname.startsWith(i.to))
  return (
    <div className="relative" ref={ref}>
      <button type="button" className="mp-nav-link cursor-pointer border-0 bg-transparent" data-status={active ? 'active' : undefined} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {t('navMore')} <ChevronDown className="!size-4" />
      </button>
      {open ? (
        <div className="absolute start-0 top-12 z-50 w-56 rounded-[var(--radius-tile)] border border-line bg-surface p-1.5 shadow-[var(--shadow-menu)]">
          {SECONDARY.map((item) => (
            <Link key={item.to} to={item.to} onClick={() => setOpen(false)} className="mp-nav-link w-full !justify-start !rounded-[10px]">
              {item.icon}
              {t(item.key)}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function PolicySwitcher() {
  const { t } = useT()
  const { policy, policies } = useCurrentPolicy()
  const setPolicyId = useSession((s) => s.setPolicyId)
  if (!policies.length) return null
  return (
    <div className="border-t border-hair bg-surface-2/60">
      <div className="mx-auto flex max-w-[var(--shell-max)] items-center gap-3 px-4 py-2 sm:px-6">
        <span className="mp-eyebrow hidden sm:inline">{t('policy')}</span>
        <div className="mp-seg" role="tablist" aria-label="Choose a policy">
          {policies.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={p.id === policy?.id} onClick={() => setPolicyId(p.id)}>
              {p.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function LangSwitch() {
  const lang = useSession((s) => s.lang)
  const setLang = useSession((s) => s.setLang)
  return (
    <div role="radiogroup" aria-label="Language" className="hidden rounded-full border border-line bg-surface-2 p-0.5 sm:flex" dir="ltr">
      {([['en', 'EN'], ['ur', 'اردو']] as const).map(([k, label]) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={lang === k}
          onClick={() => setLang(k)}
          className={clsx('h-8 cursor-pointer rounded-full border-0 px-3 text-[13px] font-semibold', k === 'ur' && 'urdu', lang === k ? 'bg-surface text-ink shadow-sm' : 'bg-transparent text-mute hover:text-ink')}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function ThemeButton() {
  const { theme, toggle } = useTheme()
  return (
    <button type="button" className="mp-btn mp-btn--icon hidden sm:inline-flex" onClick={toggle} aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>
      {theme === 'dark' ? <Sun /> : <Moon />}
    </button>
  )
}

function BellButton() {
  const { t } = useT()
  const unread = useNotifications().data?.filter((n) => !n.read).length ?? 0
  return (
    <Link to="/notifications" className="mp-btn mp-btn--icon" aria-label={`${t('navNotifications')}${unread ? `, ${unread} unread` : ''}`}>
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
  const { theme, toggle } = useTheme()
  const lang = useSession((s) => s.lang)
  const setLang = useSession((s) => s.setLang)
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account" className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface p-1 pe-1 sm:pe-3">
        <Avatar name={me?.name ?? '?'} size={34} />
        <span className="hidden text-[14px] font-medium text-ink sm:inline">{me ? firstName(me.name) : ''}</span>
      </button>
      {open ? (
        <div className="absolute end-0 top-12 z-50 w-64 rounded-[var(--radius-tile)] border border-line bg-surface p-1.5 shadow-[var(--shadow-menu)]">
          {me ? (
            <div className="border-b border-hair px-3 pb-3 pt-2">
              <p className="font-semibold text-ink">{me.name}</p>
              <p className="text-[13px] text-mute">{me.company}</p>
            </div>
          ) : null}
          <Link to="/profile" onClick={() => setOpen(false)} className="mp-nav-link mt-1 w-full !rounded-[10px]"><User />{t('navProfile')}</Link>
          <Link to="/family" onClick={() => setOpen(false)} className="mp-nav-link w-full !rounded-[10px]"><Users />{t('navFamily')}</Link>
          <Link to="/help" onClick={() => setOpen(false)} className="mp-nav-link w-full !rounded-[10px]"><LifeBuoy />{t('navHelp')}</Link>
          {/* On phones the language and theme switches live here (no room in the top bar). */}
          <div className="sm:hidden">
            <button type="button" onClick={() => setLang(lang === 'en' ? 'ur' : 'en')} className="mp-nav-link w-full cursor-pointer border-0 bg-transparent !rounded-[10px]"><HeartPulse />{lang === 'en' ? 'اردو' : 'English'}</button>
            <button type="button" onClick={toggle} className="mp-nav-link w-full cursor-pointer border-0 bg-transparent !rounded-[10px]">{theme === 'dark' ? <Sun /> : <Moon />}{theme === 'dark' ? 'Light theme' : 'Dark theme'}</button>
          </div>
          <button type="button" onClick={signOut} className="mp-nav-link mt-1 w-full cursor-pointer border-0 border-t border-hair bg-transparent !rounded-[10px] text-danger-ink"><LogOut />{t('signOut')}</button>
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
