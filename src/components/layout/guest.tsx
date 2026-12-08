/*
  Pieces of the laptop frame for the three-user flow (guest, signed-up user, corporate member):
  the way to sign in, the top bar's search and guest buttons, and the side menu's "create an account" card.
*/
import { useNavigate } from '@tanstack/react-router'
import { type FormEvent, useState } from 'react'
import { useSignOut } from '@/api/queries'
import { Glyph } from '@/components/app/glyph'
import { SosButton } from '@/components/app/sheets'
import { Art } from '@/components/home/guest-art'

/**
 * Open the sign-in page, then come back to `next`. The portal still opens signed in for now (demo data), so this
 * first ends that session; a real guest has none, and only goes to the sign-in page.
 */
export function useGoSignIn() {
  const navigate = useNavigate()
  const signOut = useSignOut()
  return (next?: string) => signOut.mutate(undefined, { onSettled: () => void navigate({ to: '/login', search: { next } }) })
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
    <form className="hd-search" role="search" onSubmit={submit}>
      <Glyph name="search" size={18} />
      <label className="sr-only" htmlFor="hd-q">
        Search panel hospitals
      </label>
      <input id="hd-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search panel hospitals..." autoComplete="off" />
    </form>
  )
}

/** Top bar for a visitor: SOS stays, and Sign in / Sign up take the place of the bell and the account menu. */
export function GuestHeaderTools() {
  const goSignIn = useGoSignIn()
  return (
    <div className="header-tools">
      <SosButton className="nv-sos hd-sos" />
      <button type="button" className="btn btn-secondary" onClick={() => goSignIn()}>
        Sign in
      </button>
      <button type="button" className="btn btn-primary" onClick={() => goSignIn()}>
        Sign up
      </button>
    </div>
  )
}

/** The card at the foot of the side menu for a visitor. */
export function SidePromo() {
  const goSignIn = useGoSignIn()
  return (
    <div className="s-promo">
      <Art name="join" size={44} />
      <b>Create a free account</b>
      <span>Book doctors and save on medicines.</span>
      <button type="button" className="s-promo-btn" onClick={() => goSignIn()}>
        Sign up
      </button>
    </div>
  )
}
