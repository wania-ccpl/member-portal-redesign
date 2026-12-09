/*
  The profile button and its menu (phone and laptop): who is signed in, Language (English / Urdu), Appearance
  (light / dark), Take a tour and Sign out. Pages, profile and help are in the side menu, so they are not repeated
  here. Used in the page header and in phone Home's own navy header.
*/
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useCurrentPolicy, useSignOut } from '@/api/queries'
import { Icon } from '@/components/icon'
import { dropdownMotion } from '@/components/motion'
import { startTour } from '@/components/tour/tour'
import { initials } from '@/lib/format'
import { setTheme, useTheme } from '@/lib/theme'
import { WL, WL_PAGES, goToServer } from '@/lib/whitelabel'

const urdu = () => toast('Urdu: Urdu translations available in the production build.')

/** `band`: the round avatar on phone Home's navy header (no name beside it). */
export function AccountMenu({ band = false }: { band?: boolean }) {
  const { me } = useCurrentPolicy()
  const { mutate: signOut } = useSignOut()
  const { theme } = useTheme()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const name = me?.name ?? ''
  const company = me?.company ?? ''

  // close on a click outside, or Esc (focus back to the button)
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      box.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={box} className={`acct${band ? ' acct-band' : ''}`} data-tour="tools">
      {band ? (
        <button className="acct-avatar" aria-label={`Account menu, ${name}`} aria-expanded={open} onClick={() => setOpen(!open)}>
          {initials(name)}
        </button>
      ) : (
        <button className="user-chip" aria-label={`Account menu, ${name}`} aria-expanded={open} onClick={() => setOpen(!open)}>
          {/* phones and tablets: initials; laptops (desk.css): a plain person picture instead */}
          <span className="user-avatar">
            <span className="ua-initials">{initials(name)}</span>
            <svg className="ua-person" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
              <circle cx="20" cy="15.5" r="7" />
              <path d="M5.5 39c0-8.6 6.5-14 14.5-14s14.5 5.4 14.5 14z" />
            </svg>
          </span>
          <span className="user-info">
            <span className="user-name">{name}</span>
            <span className="user-role">{company ? 'Policyholder' : 'Member'}</span>
          </span>
          <Icon name="chevd" size={15} style={{ color: 'var(--mute)', marginLeft: 2 }} />
        </button>
      )}
      <AnimatePresence>
        {open && (
          <motion.div className="user-menu acct-menu" {...dropdownMotion}>
            <div className="menu-head">
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{name}</div>
              <div className="small muted">{company}</div>
            </div>
            <div className="menu-row">
              <span>Language</span>
              <div className="seg" role="group" aria-label="Language">
                <button aria-pressed="true">EN</button>
                <button aria-pressed="false" lang="ur" onClick={urdu}>
                  اردو
                </button>
              </div>
            </div>
            <div className="menu-row">
              <span>Appearance</span>
              <div className="seg" role="group" aria-label="Appearance">
                <button aria-pressed={theme !== 'dark'} onClick={() => setTheme('light')}>
                  <Icon name="sun" size={14} /> Light
                </button>
                <button aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}>
                  <Icon name="moon" size={14} /> Dark
                </button>
              </div>
            </div>
            <button
              onClick={() => {
                setOpen(false)
                startTour()
              }}
            >
              <Icon name="help" /> Take a tour
            </button>
            {/* white label: passwords are kept by the white-label server (not while an admin is viewing this account) */}
            {WL && !WL.viewing && (
              <button onClick={() => goToServer(WL_PAGES.password)}>
                <Icon name="lock" /> Change password
              </button>
            )}
            <div style={{ height: 1, background: 'var(--hair)', margin: '4px 0' }} />
            <button
              style={{ color: 'var(--danger)' }}
              onClick={() => {
                setOpen(false)
                signOut()
              }}
            >
              <Icon name="out" /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
