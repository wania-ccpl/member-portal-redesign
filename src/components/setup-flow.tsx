import type { UseMutationResult } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { type FormEvent, useRef, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { messageOf } from '@/api'
import type { SetPasswordInput } from '@/api/queries'
import type { SignInResult } from '@/api/types'
import { Field, PasswordInput } from '@/components/fields'
import { formatCnic } from '@/lib/format'
import { cnicSchema, errorsOf, nameSchema, newPasswordSchema } from '@/lib/validation'
import { BRAND } from '@/lib/whitelabel'

const schema = z.object({ cnic: cnicSchema, name: nameSchema, password: newPasswordSchema })
type FieldName = keyof z.input<typeof schema>

interface SetupFlowProps {
  /** useActivate() or useResetPassword() */
  submit: UseMutationResult<SignInResult, Error, SetPasswordInput>
  passwordLabel: string
  submitLabel: string
  done: string
}

/**
 * First-time setup and forgot password (decisions.md Q1-Q2): CNIC + name as on the health card + a new password.
 * The server checks them against an active card holder, sets the password and signs the member in.
 */
export function SetupFlow({ submit, passwordLabel, submitLabel, done }: SetupFlowProps) {
  const navigate = useNavigate()
  const [cnic, setCnic] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>> | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const found = errorsOf(schema, { cnic, name, password })
    setErrors(found)
    if (found) {
      // focus the first field with an error
      const first = (['cnic', 'name', 'password'] as const).find((f) => found[f])
      formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus()
      return
    }
    if (submit.isPending) return
    submit.mutate(
      { cnic, name: name.trim(), password },
      {
        onSuccess: () => {
          toast.success(done)
          void navigate({ to: '/', replace: true })
        },
      },
    )
  }

  return (
    <form ref={formRef} className="stack" onSubmit={onSubmit} noValidate>
      {submit.isError && (
        <div className="form-error" role="alert">
          {messageOf(submit.error)}
        </div>
      )}
      <Field label="CNIC" error={errors?.cnic}>
        {(p) => (
          <input
            {...p}
            name="cnic"
            className="input mono"
            placeholder="35202-1234567-1"
            inputMode="numeric"
            autoComplete="username"
            value={cnic}
            onChange={(e) => setCnic(formatCnic(e.target.value))}
          />
        )}
      </Field>
      <Field label="Full name" error={errors?.name} hint={`As printed on your ${BRAND.name} health card.`}>
        {(p) => (
          <input
            {...p}
            name="name"
            className="input"
            autoComplete="name"
            autoCapitalize="words"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>
      <Field label={passwordLabel} error={errors?.password} hint="At least 8 characters, with a letter and a number.">
        {(p) => (
          <PasswordInput {...p} name="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        )}
      </Field>
      <button className="btn btn-primary btn-block" disabled={submit.isPending}>
        {submit.isPending ? 'Please wait…' : submitLabel}
      </button>
      <Link className="small" to="/login" style={{ textAlign: 'center', display: 'block' }}>
        Back to Sign in
      </Link>
    </form>
  )
}
