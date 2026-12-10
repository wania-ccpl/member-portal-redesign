/*
  Pieces of the laptop frame for the three-user flow (guest, signed-up user, corporate member):
  the way to sign in, the top bar's search and guest buttons, and the side menu's "create an account" card.
*/
import { Link, useNavigate } from '@tanstack/react-router'
import { type FormEvent, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useSignOut } from '@/api/queries'
import { Glyph } from '@/components/app/glyph'
import { Icon } from '@/components/icon'
import { SosButton } from '@/components/app/sheets'
import { Art } from '@/components/home/guest-art'
import { Sheet } from '@/components/sheet'
import type { Me } from '@/api/types'
import { useMediaQuery } from '@/lib/use-media-query'
import { useSession } from '@/store/session'
import { startTour } from '@/components/tour/tour'
import { BRAND } from '@/lib/whitelabel'
import { useTheme } from '@/lib/theme'

/**
 * Open the sign-in page, then come back to `next`. A visitor just goes there; someone already signed in (a free
 * account switching to their corporate sign-in) is signed out first.
 */
export function useGoSignIn() {
  const navigate = useNavigate()
  const signOut = useSignOut()
  return (next?: string) => {
    const go = () => void navigate({ to: '/login', search: { next } })
    if (useSession.getState().token) signOut.mutate(undefined, { onSettled: go })
    else go()
  }
}

/** Open the Create account page (a visitor), then come back to `next`. */
export function useGoSignUp() {
  const navigate = useNavigate()
  return (next?: string) => void navigate({ to: '/signup', search: { next } })
}

const CORPORATE_TEXT =
  `Your health card, claims, cover and family come with a company health policy. If your employer covers you with ${BRAND.name}, sign in with the CNIC on your health card to see them.`

/**
 * A locked side-menu item, clicked: the page stays as it is and a notice says what it takes to use that service,
 * with a button to do it. Visitor, free service: sign in or sign up. Visitor, corporate service: sign in with the
 * health card's CNIC. Free account, corporate service: the same, as a corporate member.
 */
export function useLockedNotice() {
  const goSignIn = useGoSignIn()
  return ({ to, label, corporate }: { to: string; label: string; corporate: boolean }) => {
    const title = corporate ? `${label} is for corporate members` : `Sign in to use ${label}`
    const description = corporate
      ? 'It comes with a company health policy. Sign in with the CNIC on your health card.'
      : 'It comes with a free account. Sign in, or sign up if you are new.'
    toast(title, {
      id: 'locked-service',
      description,
      duration: 7000,
      action: { label: 'Sign in', onClick: () => goSignIn(to) },
    })
  }
}

/** In place of a corporate page when a free account opens its address directly. */
export function CorporateOnly() {
  const goSignIn = useGoSignIn()
  return (
    <section className="corp-only" aria-labelledby="corp-only-h">
      <Art name="corporate" size={96} />
      <h1 id="corp-only-h">For corporate members</h1>
      <p>{CORPORATE_TEXT}</p>
      <div className="corp-only-acts">
        <button type="button" className="btn btn-primary" onClick={() => goSignIn()}>
          Corporate member sign in
        </button>
        <Link className="btn btn-secondary" to="/">
          Back to Home
        </Link>
      </div>
    </section>
  )
}

/** Top bar search: finds panel hospitals by name, city or area (the Panel hospitals page with the words filled in). */
export function HeaderSearch() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    void navigate({ to: '/hospitals', search: { q: q.trim() } })
  }
  return (
    <form className="hd-search" role="search" onSubmit={submit} data-tour="search">
      <Glyph name="search" size={18} />
      <label className="sr-only" htmlFor="hd-q">
        Search panel hospitals
      </label>
      <input id="hd-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search panel hospitals..." autoComplete="off" />
    </form>
  )
}

/** The current time, ticking every 30 seconds. */
function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(id)
  }, [])
  return now
}

/**
 * Left of the top bar once signed in (a visitor gets the hospital search there instead): a greeting, and under it
 * today's date. The same for every signed-in user.
 */
export function HeaderWho({ me }: { me: Me | undefined }) {
  const now = useNow()
  // phones (under 768px) say "Hi, Ahmed": "Good afternoon, Ahmed" ran out of room and cut the name (2026-12-09, user)
  const phone = useMediaQuery('(max-width: 767px)')
  if (!me) return <div aria-hidden="true" />
  const hour = now.getHours()
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
  // the date only (2026-12-09, user: "remove time")
  const when = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div className="hd-org">
      <span className="hd-org-text">
        <span className="hd-hi">
          {phone ? 'Hi' : `Good ${part}`}, <b>{me.name.split(' ')[0]}</b>
        </span>
        <small>
          <time dateTime={now.toISOString().slice(0, 10)}>{when}</time>
        </small>
      </span>
    </div>
  )
}

/** Top bar for a visitor: SOS stays, and Sign in / Sign up take the place of the bell and the account menu. */
export function GuestHeaderTools() {
  const goSignIn = useGoSignIn()
  const goSignUp = useGoSignUp()
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  return (
    <div className="header-tools hd-guest" data-tour="signin">
      <SosButton className="nv-sos hd-sos" tour="sos" />
      {/* night mode without an account: the same setting as Appearance once signed in, kept on this device */}
      <button
        type="button"
        className="hd-theme"
        onClick={toggle}
        aria-label={dark ? 'Switch to light mode' : 'Switch to night mode'}
        title={dark ? 'Light mode' : 'Night mode'}
      >
        <Icon name={dark ? 'sun' : 'moon'} size={19} />
      </button>
      {/* phones: Sign in only, filled (phone.css); Sign up stays in the Create a free account card and the side menu */}
      <button type="button" className="btn btn-secondary hd-signin" onClick={() => goSignIn()}>
        Sign in
      </button>
      <button type="button" className="btn btn-primary hd-signup" onClick={() => goSignUp()}>
        Sign up
      </button>
    </div>
  )
}

/**
 * Phones: the visitor's "Sign in" tab opens this sheet (2026-12-09): the one clear way in. Both buttons go to the
 * sign-in page, which offers Google, Microsoft or email for a new account and the CNIC for corporate members.
 */
export function JoinSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const goSignIn = useGoSignIn()
  const goSignUp = useGoSignUp()
  return (
    <Sheet open={open} onClose={onClose} label="Sign in or create a free account" title={<b style={{ fontSize: 19 }}>Welcome to Crescent Care</b>}>
      <div className="m-sheet-body join-sheet">
        <div className="join-sheet-top">
          <Art name="join" size={64} />
          <div>
            <b>Create a free account</b>
            <p>Book appointments, see a doctor online, save on medicines and keep your health history.</p>
          </div>
        </div>
        <button type="button" className="m-btn" onClick={() => goSignUp()}>
          Sign up, it&rsquo;s free
        </button>
        <button type="button" className="m-btn m-btn-ghost" onClick={() => goSignIn()}>
          I have an account
        </button>
        <p className="join-sheet-corp">Covered by your employer? Sign in with the CNIC on your health card to see your card, claims and cover.</p>
      </div>
    </Sheet>
  )
}

/** The card at the foot of the side menu for a visitor. */
export function SidePromo() {
  const goSignUp = useGoSignUp()
  return (
    <div className="s-promo">
      <Art name="join" size={44} />
      <b>Create a free account</b>
      <span>Book doctors and save on medicines.</span>
      <button type="button" className="s-promo-btn" onClick={() => goSignUp()}>
        Sign up
      </button>
      <button type="button" className="s-promo-tour" onClick={startTour}>
        New here? Take a tour
      </button>
    </div>
  )
}
