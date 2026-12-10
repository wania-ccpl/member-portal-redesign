import { Link, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { type FormEvent, useRef, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { messageOf } from '@/api'
import { useSignUp } from '@/api/queries'
import { Field, PasswordInput } from '@/components/fields'
import { queueIntro } from '@/components/app/intro'
import { AuthLayout } from '@/components/layout/auth-layout'
import { firstName, formatCnic } from '@/lib/format'
import { cnicSchema, errorsOf, newPasswordSchema, safeNext } from '@/lib/validation'
import { useSession } from '@/store/session'

export const Route = createFileRoute('/signup')({
  validateSearch: z.object({ next: z.string().optional().catch(undefined) }),
  beforeLoad: ({ search }) => {
    if (useSession.getState().token) throw redirect({ href: safeNext(search.next) })
  },
  component: SignUp,
})

/** Typed mobile digits as 0300-1234567 */
const formatPhone = (raw: string) => {
  const d = raw.replace(/\D/g, '').slice(0, 11)
  return d.length <= 4 ? d : `${d.slice(0, 4)}-${d.slice(4)}`
}

const today = () => new Date().toISOString().slice(0, 10)

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(100, 'Use at most 100 characters.'),
  cnic: cnicSchema,
  dob: z
    .string()
    .min(1, 'Enter your date of birth.')
    .refine((v) => v <= today(), 'Your date of birth can’t be in the future.')
    .refine((v) => v >= '1900-01-01', 'Check the year of your date of birth.'),
  phone: z.string().refine((v) => /^03\d{9}$/.test(v.replace(/\D/g, '')), 'Enter your mobile number, like 0300-1234567.'),
  email: z.union([z.literal(''), z.string().trim().email('Check your email address, or leave it empty.')]),
  password: newPasswordSchema,
  agree: z.literal(true, { message: 'Tick the box to agree to the terms.' }),
})
type FieldName = keyof z.input<typeof schema>
const ORDER: FieldName[] = ['name', 'cnic', 'dob', 'phone', 'email', 'password', 'agree']

/**
 * Sign up (2026-12-10): a free account for anyone, with no company policy. It opens Appointments, Doctor Online,
 * Discounts and Health; the card, claims and cover come with a corporate policy (those members use Activate).
 * They sign in later with the CNIC given here.
 */
function SignUp() {
  const { next } = Route.useSearch()
  const navigate = useNavigate()
  const signUp = useSignUp()
  const formRef = useRef<HTMLFormElement>(null)
  const [v, setV] = useState({ name: '', cnic: '', dob: '', phone: '', email: '', password: '', agree: false })
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>> | null>(null)
  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) => setV((s) => ({ ...s, [k]: value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = errorsOf(schema, v)
    setErrors(found)
    if (found) {
      const first = ORDER.find((f) => found[f])
      formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus()
      return
    }
    if (signUp.isPending) return
    const { agree: _agree, ...input } = v
    signUp.mutate(
      { ...input, name: v.name.trim(), email: v.email.trim() },
      {
        onSuccess: () => {
          toast.success(`Welcome, ${firstName(v.name.trim())}. Your free account is ready.`)
          queueIntro()
          void navigate({ href: safeNext(next), replace: true })
        },
      },
    )
  }

  return (
    <AuthLayout
      title="Create account"
      sub={
        <>
          Already have an account?{' '}
          <Link to="/login" search={{ next }} className="m-auth-switch">
            Sign in
          </Link>
        </>
      }
    >
      <form ref={formRef} className="stack m-auth-signup" onSubmit={submit} noValidate>
        {signUp.isError && (
          <div className="form-error" role="alert">
            {messageOf(signUp.error)}
          </div>
        )}
        <Field label="Full name" error={errors?.name}>
          {(p) => (
            <input
              {...p}
              name="name"
              className="input"
              autoComplete="name"
              autoCapitalize="words"
              value={v.name}
              onChange={(e) => set('name', e.target.value)}
            />
          )}
        </Field>
        <Field label="CNIC" error={errors?.cnic} hint="You’ll sign in with this.">
          {(p) => (
            <input
              {...p}
              name="cnic"
              className="input mono"
              placeholder="12345-1234567-1"
              inputMode="numeric"
              autoComplete="username"
              value={v.cnic}
              onChange={(e) => set('cnic', formatCnic(e.target.value))}
            />
          )}
        </Field>
        <Field label="Date of birth" error={errors?.dob}>
          {(p) => (
            <input
              {...p}
              name="dob"
              type="date"
              className="input"
              autoComplete="bday"
              min="1900-01-01"
              max={today()}
              value={v.dob}
              onChange={(e) => set('dob', e.target.value)}
            />
          )}
        </Field>
        <Field label="Mobile number" error={errors?.phone}>
          {(p) => (
            <input
              {...p}
              name="phone"
              type="tel"
              className="input mono"
              placeholder="0300-1234567"
              inputMode="numeric"
              autoComplete="tel-national"
              value={v.phone}
              onChange={(e) => set('phone', formatPhone(e.target.value))}
            />
          )}
        </Field>
        <Field label="Email (optional)" error={errors?.email}>
          {(p) => (
            <input
              {...p}
              name="email"
              type="email"
              className="input"
              autoComplete="email"
              inputMode="email"
              value={v.email}
              onChange={(e) => set('email', e.target.value)}
            />
          )}
        </Field>
        <Field label="Create password" error={errors?.password} hint="At least 8 characters, with a letter and a number.">
          {(p) => (
            <PasswordInput {...p} name="password" autoComplete="new-password" value={v.password} onChange={(e) => set('password', e.target.value)} />
          )}
        </Field>
        <div className="m-auth-agree">
          <label>
            <input
              type="checkbox"
              name="agree"
              checked={v.agree}
              aria-invalid={!!errors?.agree}
              aria-describedby={errors?.agree ? 'agree-error' : undefined}
              onChange={(e) => set('agree', e.target.checked)}
            />
            <span>I agree to the terms of use and the privacy policy</span>
          </label>
          {errors?.agree && (
            <span id="agree-error" className="field-error" role="alert">
              {errors.agree}
            </span>
          )}
        </div>
        <button className="btn btn-primary btn-block" disabled={signUp.isPending}>
          {signUp.isPending ? 'Creating your account…' : 'Create account'}
        </button>
        <p className="m-auth-corp">
          Covered by your employer? <Link to="/activate">Activate your account</Link> with the CNIC on your health card instead.
        </p>
      </form>
    </AuthLayout>
  )
}
