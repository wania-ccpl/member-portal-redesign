/*
  Member-portal UI primitives. Screens compose these instead of styling raw elements, so the look stays
  one system (styles/components.css) and accessibility details live in one place.
*/
import clsx from 'clsx'
import { AlertTriangle, Info, X } from 'lucide-react'
import {
  forwardRef, useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import type { MemberClaimStatus } from '@/api/types'
import { STATUS_TONE } from '@/lib/claim-status'
import { initials } from '@/lib/format'
import { useT } from '@/lib/i18n'

/* ------------------------------------------------------------------ button */
type ButtonVariant = 'solid' | 'primary' | 'secondary' | 'ghost' | 'danger'
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'md' | 'sm'
  block?: boolean
  loading?: boolean
  icon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', block, loading, icon, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={clsx('mp-btn', `mp-btn--${variant}`, size === 'sm' && 'mp-btn--sm', block && 'mp-btn--block', className)}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  )
})

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={clsx('animate-spin', className)} viewBox="0 0 24 24" fill="none" aria-hidden width="18" height="18">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/* ------------------------------------------------------------------ surfaces */
export function Card({ className, pad = true, children, as: Tag = 'section' }: { className?: string; pad?: boolean; children: ReactNode; as?: 'section' | 'div' | 'article' }) {
  return <Tag className={clsx('mp-card', pad && 'mp-card--pad', className)}>{children}</Tag>
}

export function PageHeader({ title, sub, eyebrow, action }: { title: ReactNode; sub?: ReactNode; eyebrow?: ReactNode; action?: ReactNode }) {
  return (
    // The Provider Portal's page hero: a dotted band across the window with the logo as a faint watermark;
    // the content after it rides up over its faded foot (.mp-hero-band in styles/frame.css).
    <header className="cc-hero mp-hero-band">
      <img className="cc-hero__wm" src={`${import.meta.env.BASE_URL}assets/images/ccpl-mark.png`} alt="" aria-hidden />
      <div className="cc-hero__row">
        <div className="cc-hero__title">
          {eyebrow ? <p className="cc-eyebrow m-0">{eyebrow}</p> : null}
          <h1 className="cc-h1">{title}</h1>
          {sub ? <p className="cc-lede">{sub}</p> : null}
        </div>
        {action ? <div className="cc-hero__actions">{action}</div> : null}
      </div>
    </header>
  )
}

export function SectionTitle({ children, action, id }: { children: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="mp-h2" id={id}>{children}</h2>
      {action}
    </div>
  )
}

/* ------------------------------------------------------------------ pills */
export function Pill({ tone = 'info', plain, children, className }: { tone?: 'info' | 'success' | 'warn' | 'danger' | 'teal' | 'mute'; plain?: boolean; children: ReactNode; className?: string }) {
  return <span className={clsx('mp-pill', `mp-pill--${tone}`, plain && 'mp-pill--plain', className)}>{children}</span>
}

export function StatusPill({ status }: { status: MemberClaimStatus }) {
  const { t } = useT()
  return <Pill tone={STATUS_TONE[status]}>{t(`st_${status}`)}</Pill>
}

/* ------------------------------------------------------------------ meter */
export function Meter({ used, limit, label }: { used: number; limit: number; label: string }) {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0
  const tone = pct >= 90 ? 'mp-meter--danger' : pct >= 70 ? 'mp-meter--warn' : ''
  return (
    <div className={clsx('mp-meter', tone)} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

/* ------------------------------------------------------------------ fields */
interface FieldShellProps { label: ReactNode; help?: ReactNode; error?: string | null; children: (id: string, describedBy: string | undefined) => ReactNode; className?: string }

export function FieldShell({ label, help, error, children, className }: FieldShellProps) {
  const id = useId()
  const helpId = `${id}-help`
  const describedBy = error || help ? helpId : undefined
  return (
    <div className={clsx('mp-label', className)}>
      <label htmlFor={id}>{label}</label>
      {children(id, describedBy)}
      {error ? <span id={helpId} className="mp-help mp-help--error" role="alert">{error}</span> : help ? <span id={helpId} className="mp-help">{help}</span> : null}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; help?: ReactNode; error?: string | null; fieldClassName?: string }
export const TextField = forwardRef<HTMLInputElement, InputProps>(function TextField({ label, help, error, className, fieldClassName, ...rest }, ref) {
  return (
    <FieldShell label={label} help={help} error={error} className={className}>
      {(id, describedBy) => <input ref={ref} id={id} aria-describedby={describedBy} aria-invalid={!!error || undefined} className={clsx('mp-field', fieldClassName)} {...rest} />}
    </FieldShell>
  )
})

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { label: ReactNode; help?: ReactNode; error?: string | null }
export function SelectField({ label, help, error, className, children, ...rest }: SelectProps) {
  return (
    <FieldShell label={label} help={help} error={error} className={className}>
      {(id, describedBy) => <select id={id} aria-describedby={describedBy} aria-invalid={!!error || undefined} className="mp-field" {...rest}>{children}</select>}
    </FieldShell>
  )
}

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: ReactNode; help?: ReactNode; error?: string | null }
export function TextAreaField({ label, help, error, className, ...rest }: TextAreaProps) {
  return (
    <FieldShell label={label} help={help} error={error} className={className}>
      {(id, describedBy) => <textarea id={id} aria-describedby={describedBy} aria-invalid={!!error || undefined} className="mp-field" rows={4} {...rest} />}
    </FieldShell>
  )
}

/** Pill-shaped tab switcher. */
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string }) {
  return (
    <div className="mp-seg" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ states */
export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('mp-skel', className)} aria-hidden />
}

export function LoadingCards({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-3" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} className="h-24 w-full rounded-[var(--radius-card)]" />)}
    </div>
  )
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: ReactNode; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {icon ? <div className="mb-3 grid size-12 place-items-center rounded-full bg-track text-link [&_svg]:size-6">{icon}</div> : null}
      <p className="mp-h3">{title}</p>
      {body ? <p className="mp-sub mt-1 max-w-sm">{body}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useT()
  return (
    <Card className="text-center">
      <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-danger-soft text-danger-ink"><AlertTriangle className="size-6" /></div>
      <p className="mp-h3">{message}</p>
      {onRetry ? <Button className="mt-4" variant="secondary" onClick={onRetry}>{t('tryAgain')}</Button> : null}
    </Card>
  )
}

export function Banner({ tone = 'info', title, children, action }: { tone?: 'info' | 'warn' | 'danger' | 'success'; title?: ReactNode; children?: ReactNode; action?: ReactNode }) {
  const styles = {
    info: 'bg-track border-[var(--panel-line)] text-ink',
    warn: 'bg-warn-soft border-[color-mix(in_srgb,var(--warn)_35%,transparent)] text-warn-ink',
    danger: 'bg-danger-soft border-[var(--danger-line)] text-danger-ink',
    success: 'bg-success-soft border-[color-mix(in_srgb,var(--success)_30%,transparent)] text-success-ink',
  }[tone]
  return (
    <div className={clsx('flex gap-3 rounded-[var(--radius-tile)] border p-4', styles)} role={tone === 'danger' || tone === 'warn' ? 'alert' : 'status'}>
      {tone === 'info' || tone === 'success' ? <Info className="mt-0.5 size-5 flex-none text-link" /> : <AlertTriangle className="mt-0.5 size-5 flex-none" />}
      <div className="min-w-0 flex-1 text-[14px] leading-relaxed">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={clsx(title && 'mt-0.5', 'text-body', tone !== 'info' && 'text-current opacity-90')}>{children}</div> : null}
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ avatar */
const AVATAR_TONES = ['bg-soft text-[var(--on-soft)]', 'bg-teal-soft text-teal-ink', 'bg-warn-soft text-warn-ink', 'bg-success-soft text-success-ink']
export function Avatar({ name, size = 40, tone = 0 }: { name: string; size?: number; tone?: number }) {
  return (
    <span aria-hidden className={clsx('grid flex-none place-items-center rounded-full font-semibold', AVATAR_TONES[tone % AVATAR_TONES.length])} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials(name)}
    </span>
  )
}

/* ------------------------------------------------------------------ sheet (dialog; bottom sheet on phones) */
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      prev?.focus()
    }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <>
      <div className="mp-scrim" onClick={onClose} />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className="mp-sheet outline-none">
        <div className="flex items-center justify-between gap-3 border-b border-hair px-5 py-4">
          <h2 id={titleId} className="mp-h2">{title}</h2>
          <button type="button" onClick={onClose} className="mp-btn mp-btn--ghost !min-h-9 !px-2" aria-label="Close"><X /></button>
        </div>
        <div className="px-5 py-5">{children}</div>
        {footer ? <div className="flex flex-wrap justify-end gap-2 border-t border-hair px-5 py-4">{footer}</div> : null}
      </div>
    </>,
    document.body,
  )
}

/* ------------------------------------------------------------------ key/value */
export function DetailRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-[14px]">
      <dt className="text-mute">{label}</dt>
      <dd className="m-0 text-end font-medium text-ink">{children}</dd>
    </div>
  )
}

/* ------------------------------------------------------------------ workflow strip */
export interface FlowStage {
  key: string
  icon: ReactNode
  label: ReactNode
  sub?: ReactNode
  value: ReactNode
  foot?: ReactNode
  /** an in-page anchor (#benefits) or nothing; onClick wins when both are given */
  href?: string
  onClick?: () => void
  active?: boolean
  tone?: 'warn' | 'danger' | 'success'
}

/**
 * A row of stages joined by dashes, as on the devser ERP dashboard's "Claims workflow": an icon tile, the
 * stage name and a short line, its figure and a small foot. Scrolls sideways on a phone.
 */
export function WorkflowStrip({ title, stages, foot }: { title: ReactNode; stages: FlowStage[]; foot?: ReactNode }) {
  return (
    <section className="cc-card mp-flow">
      <p className="cc-eyebrow m-0">{title}</p>
      <ol className="mp-flow__row">
        {stages.map((s) => {
          const body = (
            <>
              <span className="mp-flow__icon" aria-hidden>{s.icon}</span>
              <span className="mp-flow__label">{s.label}</span>
              {s.sub ? <span className="mp-flow__sub">{s.sub}</span> : null}
              <span className="mp-flow__value num">{s.value}</span>
              {s.foot ? <span className="mp-flow__foot">{s.foot}</span> : null}
            </>
          )
          const cls = clsx('mp-flow__stage', s.tone && `is-${s.tone}`, s.active && 'is-active')
          return (
            <li key={s.key}>
              {s.onClick ? <button type="button" className={cls} aria-pressed={s.active} onClick={s.onClick}>{body}</button>
                : s.href ? <a className={cls} href={s.href}>{body}</a>
                  : <div className={cls}>{body}</div>}
            </li>
          )
        })}
      </ol>
      {foot ? <p className="mp-flow__note">{foot}</p> : null}
    </section>
  )
}
