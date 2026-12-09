import { type InputHTMLAttributes, type ReactNode, useId, useState } from 'react'
import { SuccessTick } from '@/components/success-tick'

export interface FieldControlProps {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface FieldProps {
  label: ReactNode
  /** shown under the control in red, and announced */
  error?: string
  hint?: ReactNode
  className?: string
  /** render the control with these props spread on it, so label, hint and error are wired up */
  children: (control: FieldControlProps) => ReactNode
}

/**
 * Prototype .field (label over the control) with a visible label, hint and error tied to the control. A field that
 * turns red gives a short shake (interact.css); once the member puts it right, a tick draws in beside its label.
 */
export function Field({ label, error, hint, className, children }: FieldProps) {
  const id = useId()
  // the error a moment ago, and whether this field has since been put right (set while rendering, not in an effect)
  const [was, setWas] = useState(error)
  const [fixed, setFixed] = useState(false)
  if (was !== error) {
    setWas(error)
    setFixed(!!was && !error)
  }
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  return (
    <div className={className ? `field ${className}` : 'field'}>
      <label htmlFor={id}>
        {label}
        {fixed && (
          <span className="field-ok">
            <SuccessTick size={16} />
          </span>
        )}
      </label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': describedBy })}
      {hint && (
        <span id={hintId} className="small muted" style={{ fontWeight: 400 }}>
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

/** Password input with a Show / Hide button. */
export function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const [shown, setShown] = useState(false)
  return (
    <div className="pw-wrap">
      <input {...props} type={shown ? 'text' : 'password'} className="input" />
      <button type="button" className="pw-toggle" aria-pressed={shown} onClick={() => setShown(!shown)}>
        {shown ? 'Hide' : 'Show'}
        <span className="sr-only"> password</span>
      </button>
    </div>
  )
}
