import { createFileRoute, redirect } from '@tanstack/react-router'
import { useActivate } from '@/api/queries'
import { AuthLayout } from '@/components/layout/auth-layout'
import { SetupFlow } from '@/components/setup-flow'
import { useSession } from '@/store/session'

export const Route = createFileRoute('/activate')({
  beforeLoad: () => {
    if (useSession.getState().token) throw redirect({ to: '/' })
  },
  component: Page,
})

function Page() {
  const submit = useActivate()
  return (
    <AuthLayout title="Activate Account">
      <SetupFlow submit={submit} passwordLabel="Create Password" submitLabel="Activate and Sign in" done="Your account is ready." />
    </AuthLayout>
  )
}
