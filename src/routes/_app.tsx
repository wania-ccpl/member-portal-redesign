import { Navigate, Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { useLiveClaimStatus } from '@/api/live-status'
import { Intro } from '@/components/app/intro'
import { AppShell } from '@/components/layout/app-shell'
import { useSession } from '@/store/session'

/** Every member screen sits behind sign-in. */
export const Route = createFileRoute('/_app')({
  beforeLoad: ({ location }) => {
    if (!useSession.getState().token) throw redirect({ to: '/login', search: { next: location.href } })
  },
  component: AppLayout,
})

function AppLayout() {
  useLiveClaimStatus()
  // The session can also end while a screen is open (sign out, idle timeout, a 401).
  const token = useSession((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return (
    <AppShell>
      <Intro />
      <Outlet />
    </AppShell>
  )
}
