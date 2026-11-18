import { Link, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { Eye, EyeOff, Smartphone } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { api, messageOf } from '@/api'
import { AuthLayout } from '@/components/layout/auth-layout'
import { Banner, Button, TextField } from '@/components/ui'
import { formatCnic } from '@/lib/format'
import { useSession } from '@/store/session'

/** Only same-site paths may be used as the return address after sign-in (no open redirect). */
const safeNext = (next: unknown) => (typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/')

export const Route = createFileRoute('/login')({
  validateSearch: z.object({ next: z.string().optional() }),
  beforeLoad: ({ search }) => {
    if (useSession.getState().token) throw redirect({ to: safeNext(search.next) })
  },
  component: Login,
})

function Login() {
  const { next } = Route.useSearch()
  const navigate = useNavigate()
  const signIn = useSession((s) => s.signIn)
  const [cnic, setCnic] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [challenge, setChallenge] = useState<{ id: string; sentTo: string } | null>(null)
  const [code, setCode] = useState('')

  const done = (token: string) => {
    signIn(token)
    void navigate({ to: safeNext(next) })
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (cnic.replace(/\D/g, '').length !== 13) return setError('Enter your 13-digit CNIC.')
    if (!password) return setError('Enter your password.')
    setBusy(true)
    try {
      const res = await api.signIn(cnic, password)
      if (res.status === 'ok') done(res.token)
      else setChallenge({ id: res.challengeId, sentTo: res.sentTo })
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setBusy(false)
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault()
    if (!challenge) return
    setError(null)
    if (!/^\d{6}$/.test(code)) return setError('Enter the 6-digit code.')
    setBusy(true)
    try {
      done((await api.verifyDeviceOtp(challenge.id, code)).token)
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setBusy(false)
    }
  }

  if (challenge) {
    return (
      <AuthLayout title="Confirm it's you" sub={<>This is a new device, so we sent a 6-digit code to <span className="num font-semibold text-ink">{challenge.sentTo}</span>.</>}>
        <form onSubmit={verify} className="grid gap-5" noValidate>
          <TextField
            label="Code from SMS"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            fieldClassName="mp-otp"
            autoFocus
            error={error}
          />
          <Button type="submit" variant="solid" block loading={busy} icon={<Smartphone />}>Confirm and sign in</Button>
          <button type="button" className="mp-btn mp-btn--ghost" onClick={() => { setChallenge(null); setCode(''); setError(null) }}>Use a different account</button>
        </form>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Welcome back" sub="Sign in to see your cover, health card and claims.">
      <form onSubmit={submit} className="grid gap-5" noValidate>
        {error ? <Banner tone="danger">{error}</Banner> : null}
        <TextField
          label="CNIC"
          inputMode="numeric"
          autoComplete="username"
          placeholder="12345-1234567-1"
          value={cnic}
          onChange={(e) => setCnic(formatCnic(e.target.value))}
          fieldClassName="num font-mono tracking-wide"
          autoFocus
        />
        <div className="relative">
          <TextField
            label="Password"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            fieldClassName="pe-12"
          />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute bottom-0 end-0 grid h-11 w-12 cursor-pointer place-items-center border-0 bg-transparent text-mute" aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </div>
        <div className="-mt-2 flex justify-end">
          <Link to="/forgot-password" className="text-[14px] font-medium">Forgot password?</Link>
        </div>
        <Button type="submit" variant="solid" block loading={busy}>Sign in</Button>
      </form>
      <p className="mp-sub mt-6">
        First time here? Open the activation link we sent by SMS or email when your policy started.
      </p>
    </AuthLayout>
  )
}
