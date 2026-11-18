import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Check, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { api, messageOf } from '@/api'
import { AuthLayout } from '@/components/layout/auth-layout'
import { Banner, Button, Skeleton, TextField } from '@/components/ui'
import { useSession } from '@/store/session'

export const Route = createFileRoute('/activate')({
  validateSearch: z.object({ token: z.string().optional() }),
  component: Activate,
})

/** Password rules, shown as a live checklist. */
const RULES = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'A letter and a number', test: (p: string) => /[A-Za-z]/.test(p) && /\d/.test(p) },
  { label: 'Not a CNIC number', test: (p: string) => p.length > 0 && !/^\d{5}-?\d{7}-?\d$/.test(p) },
]

function Activate() {
  const { token } = Route.useSearch()
  const navigate = useNavigate()
  const signIn = useSession((s) => s.signIn)
  const info = useQuery({ queryKey: ['activation', token], queryFn: () => api.getActivation(token ?? ''), enabled: !!token, retry: false })
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [agree, setAgree] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const valid = RULES.every((r) => r.test(password))

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!/^\d{6}$/.test(code)) return setError('Enter the 6-digit code from the SMS.')
    if (!valid) return setError('Choose a password that meets all the rules.')
    if (password !== confirm) return setError('The two passwords don’t match.')
    if (!agree) return setError('Please accept the terms to continue.')
    setBusy(true)
    try {
      signIn((await api.completeActivation(token!, code, password)).token)
      void navigate({ to: '/' })
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setBusy(false)
    }
  }

  if (!token || info.isError) {
    return (
      <AuthLayout title="This link doesn't work">
        <Banner tone="warn">{info.error ? messageOf(info.error) : 'Open the activation link from your SMS or email. It is valid for 24 hours.'}</Banner>
        <Link to="/login" className="mp-btn mp-btn--secondary mp-btn--block mt-6">Go to sign in</Link>
      </AuthLayout>
    )
  }

  if (info.isPending) {
    return (
      <AuthLayout title="Setting up your account">
        <Skeleton className="h-40 w-full" />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title={`Welcome, ${info.data.name}`} sub={<>Let&rsquo;s set up your account. We sent a 6-digit code to <span className="num font-semibold text-ink">{info.data.sentTo}</span>.</>}>
      <form onSubmit={submit} className="grid gap-5" noValidate>
        {error ? <Banner tone="danger">{error}</Banner> : null}
        <TextField label="Code from SMS" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} fieldClassName="mp-otp" autoFocus />
        <TextField label="Choose a password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <ul className="-mt-2 grid gap-1 p-0">
          {RULES.map((r) => {
            const ok = r.test(password)
            return (
              <li key={r.label} className={`flex list-none items-center gap-2 text-[13px] ${ok ? 'text-success-ink' : 'text-mute'}`}>
                {ok ? <Check className="size-4" /> : <X className="size-4" />}{r.label}
              </li>
            )
          })}
        </ul>
        <TextField label="Type it again" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <label className="flex cursor-pointer items-start gap-3 text-[14px] text-body">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 size-4 accent-[var(--accent)]" />
          <span>I agree to the terms of use and to Crescent Care using my health data to manage my cover.</span>
        </label>
        <Button type="submit" variant="solid" block loading={busy}>Activate my account</Button>
      </form>
    </AuthLayout>
  )
}
