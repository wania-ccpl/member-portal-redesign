import { Link, createFileRoute } from '@tanstack/react-router'
import { MailCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api, messageOf } from '@/api'
import { AuthLayout } from '@/components/layout/auth-layout'
import { Button, TextField } from '@/components/ui'
import { formatCnic } from '@/lib/format'

export const Route = createFileRoute('/forgot-password')({ component: Forgot })

function Forgot() {
  const [cnic, setCnic] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (cnic.replace(/\D/g, '').length !== 13) return setError('Enter your 13-digit CNIC.')
    setBusy(true)
    try {
      await api.requestPasswordReset(cnic)
      setSent(true)
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <AuthLayout title="Check your phone or email">
        <div className="mp-tile flex gap-3">
          <MailCheck className="size-6 flex-none text-success" />
          {/* Same message whether or not the CNIC has an account. */}
          <p className="m-0 text-[15px] text-body">If this CNIC has a member account, we have sent a reset link to the phone number or email Crescent Care has on file. The link works for 30 minutes.</p>
        </div>
        <Link to="/login" className="mp-btn mp-btn--secondary mp-btn--block mt-6">Back to sign in</Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Reset your password" sub="Enter your CNIC and we'll send a reset link to the phone or email we have for you.">
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <TextField label="CNIC" inputMode="numeric" placeholder="12345-1234567-1" value={cnic} onChange={(e) => setCnic(formatCnic(e.target.value))} fieldClassName="num font-mono tracking-wide" error={error} autoFocus />
        <Button type="submit" variant="solid" block loading={busy}>Send reset link</Button>
        <Link to="/login" className="mp-btn mp-btn--ghost">Back to sign in</Link>
      </form>
    </AuthLayout>
  )
}
