import { Navigate, Outlet, createFileRoute, redirect, useLocation } from '@tanstack/react-router'
import { useLiveClaimStatus } from '@/api/live-status'
import { Intro } from '@/components/app/intro'
import { AppShell } from '@/components/layout/app-shell'
import { CorporateOnly } from '@/components/layout/guest'
import { allows, needFor, useAccess, visitorsWelcome } from '@/lib/access'
import { useSession } from '@/store/session'

/**
 * The portal's pages. A visitor can open the open ones (Home, panel hospitals, BMI, help) without
 * signing in; everything else sits behind sign-in. A signed-in free account
 * that opens a corporate page gets a short note about it instead (lib/access.ts says which page needs what).
 */
export const Route = createFileRoute('/_app')({
  beforeLoad: ({ location }) => {
    if (useSession.getState().token) return
    if (visitorsWelcome() && needFor(location.pathname) === 'guest') return
    throw redirect({ to: '/login', search: { next: location.href } })
  },
  component: AppLayout,
})

function AppLayout() {
  useLiveClaimStatus()
  const location = useLocation()
  const { access, pending } = useAccess()
  const need = needFor(location.pathname)

  // The session can also end while a screen is open (sign out, idle timeout, a 401): a visitor keeps the open
  // pages, and goes to sign in for the rest.
  if (access === 'guest' && need !== 'guest') return <Navigate to="/login" search={{ next: location.href }} replace />

  return (
    <AppShell>
      <Intro />
      {pending && need !== 'guest' ? null : allows(access, need) ? <Outlet /> : <CorporateOnly />}
    </AppShell>
  )
}
