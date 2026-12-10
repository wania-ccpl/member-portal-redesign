import { Link, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { type FormEvent, useState } from 'react'
import { z } from 'zod'
import { API_MODE, messageOf } from '@/api'
import { useSignIn } from '@/api/queries'
import { Field, PasswordInput } from '@/components/fields'
import { queueIntro } from '@/components/app/intro'
import { AuthLayout } from '@/components/layout/auth-layout'
import { formatCnic } from '@/lib/format'
import { cnicSchema, errorsOf, safeNext } from '@/lib/validation'
import { useSession } from '@/store/session'

export const Route = createFileRoute('/login')({
  validateSearch: z.object({ next: z.string().optional().catch(undefined) }),
  beforeLoad: ({ search }) => {
    if (useSession.getState().token) throw redirect({ href: safeNext(search.next) })
  },
  component: Login,
})

const schema = z.object({ cnic: cnicSchema, password: z.string().min(1, 'Enter your password.') })
const demo = API_MODE === 'mock'
// demo accounts (mock API only): one tap signs in as each kind of user
const DEMO_PASSWORD = 'Member@123'
const DEMO_ACCOUNTS = [
  { cnic: '35202-1234567-1', who: 'Ahmed Raza', kind: 'Corporate member' },
  { cnic: '37405-2468135-7', who: 'Bilal Hussain', kind: 'Free account' },
]

function Login() {
  const { next } = Route.useSearch()
  const navigate = useNavigate()
  const signIn = useSignIn()
  const [cnic, setCnic] = useState(demo ? '35202-1234567-1' : '')
  const [password, setPassword] = useState(demo ? 'Member@123' : '')
  const [errors, setErrors] = useState<ReturnType<typeof errorsOf<typeof schema>>>(null)

  const go = (values: { cnic: string; password: string }) => {
    const found = errorsOf(schema, values)
    setErrors(found)
    if (found || signIn.isPending) return
    signIn.mutate(values, { onSuccess: () => { queueIntro(); void navigate({ href: safeNext(next), replace: true }) } })
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    go({ cnic, password })
  }
  const pick = (account: string) => {
    setCnic(account)
    setPassword(DEMO_PASSWORD)
    go({ cnic: account, password: DEMO_PASSWORD })
  }
  return (
    <AuthLayout
      title="Sign in"
      sub={
        <>
          Don&rsquo;t have an account?{' '}
          <Link to="/signup" search={{ next }} className="m-auth-switch">
            Sign up
          </Link>
        </>
      }
    >
      <form className="stack" onSubmit={submit} noValidate>
        {signIn.isError && (
          <div className="form-error" role="alert">
            {messageOf(signIn.error)}
          </div>
        )}
        <Field label="Username (CNIC)" error={errors?.cnic}>
          {(p) => (
            <input
              {...p}
              className="input mono"
              placeholder="35202-1234567-1"
              inputMode="numeric"
              autoComplete="username"
              value={cnic}
              onChange={(e) => setCnic(formatCnic(e.target.value))}
            />
          )}
        </Field>
        <Field label="Password" error={errors?.password}>
            {(p) => (
            <PasswordInput {...p} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            )}
          </Field>
        <div className="row between">
          <Link className="small" to="/activate">
            First time? Activate
          </Link>
          <Link className="small" to="/forgot-password">
            Forgot password?
          </Link>
        </div>
        <button className="btn btn-primary btn-block" style={{ marginTop: 8 }} disabled={signIn.isPending}>
          {signIn.isPending ? 'Signing in…' : 'Sign in'}
        </button>
        {demo && (
          <div className="m-auth-pick" role="group" aria-label="Sign in as a demo account">
            <small>Try a demo account</small>
            {DEMO_ACCOUNTS.map((a) => (
              <button key={a.cnic} type="button" className="m-auth-acct" onClick={() => pick(a.cnic)} disabled={signIn.isPending}>
                <b>{a.who}</b>
                <span>{a.kind}</span>
              </button>
            ))}
          </div>
        )}
      </form>
    </AuthLayout>
  )
}
