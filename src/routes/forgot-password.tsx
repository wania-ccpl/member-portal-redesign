import { createFileRoute, redirect } from '@tanstack/react-router'
import { useResetPassword } from '@/api/queries'
import { AuthLayout } from '@/components/layout/auth-layout'
import { SetupFlow } from '@/components/setup-flow'
import { useSession } from '@/store/session'

export const Route = createFileRoute('/forgot-password')({
  beforeLoad: () => {
    if (useSession.getState().token) throw redirect({ to: '/' })
  },
  component: Page,
})

function Page() {
  const submit = useResetPassword()
  return (
    <AuthLayout title="Reset Password">
      <SetupFlow submit={submit} passwordLabel="New Password" submitLabel="Reset and Sign in" done="Your password has been changed." />
    </AuthLayout>
  )
}
