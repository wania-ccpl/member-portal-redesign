import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { type FormEvent, useRef, useState } from 'react'
import { messageOf } from '@/api/errors'
import { useHospitals, useMe, useSubmitClaim } from '@/api/queries'
import type { ClaimKind, Me, NewClaimInput } from '@/api/types'
import { type ClaimForm, type ClaimFormErrors, claimFormErrors, todayIso } from '@/components/claims/claim-logic'
import { BackLink } from '@/components/back-link'
import { BrandMarks } from '@/components/app/brand-marks'
import { ClaimSteps } from '@/components/claims/claim-steps'
import { FileDrop } from '@/components/claims/file-drop'
import { HELPLINE_TEL } from '@/components/app/sheets'
import { Field } from '@/components/fields'
import { Icon } from '@/components/icon'
import { Stagger, StaggerItem } from '@/components/motion'
import { PageHero } from '@/components/page-hero'
import { ErrorState, LoadingCards } from '@/components/states'
import { RELATION_LABEL } from '@/lib/format'

export const Route = createFileRoute('/_app/claims/new')({
  // the screen draws its own back link: from a form it goes back to the question, not to My Claims
  staticData: { title: 'New Claim', back: false },
  validateSearch: (s: Record<string, unknown>): { kind?: ClaimKind } =>
    s.kind === 'reimbursement' || s.kind === 'preauth' ? { kind: s.kind } : {},
  component: Screen,
})

/**
 * One question instead of two cards to compare: a member in a hurry answers "Are you at the hospital now?" and lands
 * on the right form. The tag keeps the official name, so members and staff still recognise it.
 */
const ANSWERS: { kind: ClaimKind; icon: 'wallet' | 'steth'; title: string; text: string; tag: string; needs: string[] }[] = [
  {
    kind: 'preauth',
    icon: 'steth',
    title: 'Yes, at the hospital or going soon',
    text: 'Get cashless approval. The hospital sends the bill to us, not you.',
    tag: 'Pre-approval',
    needs: ['Hospital and admission date', 'Hospital’s cost estimate', 'Estimate or doctor’s note'],
  },
  {
    kind: 'reimbursement',
    icon: 'wallet',
    title: 'No, I already paid the bill',
    text: 'Get your money back. Upload the bill, receipts and prescription.',
    tag: 'Reimbursement',
    needs: ['Hospital or clinic bills', 'Payment receipts', 'Prescription or report'],
  },
]

/** One answer as a card with a static list of documents to have ready. */
function AnswerCard({ a, onStart }: { a: (typeof ANSWERS)[number]; onStart: () => void }) {
  return (
    <article className="nq-opt" aria-label={a.title}>
      <span className="nq-ico">
        <Icon name={a.icon} size={26} />
      </span>
      <small>{a.tag}</small>
      <b>{a.title}</b>
      <span className="nq-text">{a.text}</span>
      <div className="nq-needs">
        <em>Have ready</em>
        <ul>
          {a.needs.map((n) => (
            <li key={n}><span className="nq-bullet" aria-hidden="true" />{n}</li>
          ))}
        </ul>
      </div>
      <button type="button" className="nq-cta" onClick={onStart}>
        Start <Icon name="chev" size={18} />
      </button>
    </article>
  )
}

function Screen() {
  const me = useMe()
  // the chosen type is in the address (?kind=), so Back (the link or the browser's) returns to the question;
  // the form keeps its values meanwhile. Home's Reimbursement / Pre-approval tiles open a form directly.
  const navigate = useNavigate()
  const kind: ClaimKind | null = Route.useSearch().kind ?? null
  const setKind = (k: ClaimKind | null) => void navigate({ to: '/claims/new', search: k ? { kind: k } : {} })
  const [form, setForm] = useState<ClaimForm>(() => ({
    policyId: '',
    patientId: '',
    amount: '',
    hospitalId: '',
    admitOn: '',
    remarks: '',
    files: [],
  }))

  if (!kind) {
    return (
      <>
        <BackLink to="/claims">Back to My Claims</BackLink>
        <ClaimSteps at={1} />
        <section className="nq-hero">
          <BrandMarks />
          <span className="nq-eyebrow">New Claim</span>
          <h1>Are you at the hospital now?</h1>
          <div className="nq-pills" aria-hidden="true">
            <span>About 2 minutes</span>
            <span>Cashless or money back</span>
          </div>
        </section>
        <div className="nq-layout">
          <Stagger className="nq-ask" role="group" aria-label="Are you at the hospital now?">
            {ANSWERS.map((a) => (
              <StaggerItem key={a.kind}>
                <AnswerCard a={a} onStart={() => setKind(a.kind)} />
              </StaggerItem>
            ))}
          </Stagger>
          <section className="nq-side">
            <h2 className="nq-h">Quick actions</h2>
            <nav className="nq-quick" aria-label="Quick actions">
              <Link to="/card"><Icon name="card" size={22} /><span>Health card</span></Link>
              <Link to="/hospitals"><Icon name="hosp" size={22} /><span>Hospitals</span></Link>
              <Link to="/claims"><Icon name="list" size={22} /><span>My claims</span></Link>
              <a href={`tel:${HELPLINE_TEL}`}><Icon name="phone" size={22} /><span>Helpline</span></a>
            </nav>
          </section>
        </div>
        <p className="nq-note">
          <Icon name="alert" size={20} />
          <span>
            <b>Emergency?</b> Don’t fill a form. Show your health card at any panel hospital desk. <Link to="/card">Open my card</Link>
          </span>
        </p>
      </>
    )
  }

  const pre = kind === 'preauth'
  return (
    <>
      <BackLink to="/claims/new" search={{}}>
        Back to claim type
      </BackLink>
      <ClaimSteps at={2} />
      <PageHero eyebrow={pre ? 'Pre-Approval' : 'Reimbursement'} title={pre ? 'Request for Pre-Approval' : 'Claim Intimation Form'} />
      {me.error ? (
        <ErrorState error={me.error} onRetry={() => void me.refetch()} />
      ) : !me.data ? (
        <LoadingCards count={2} />
      ) : (
        <IntimationForm kind={kind} me={me.data} form={form} setForm={setForm} onChangeType={() => setKind(null)} />
      )}
    </>
  )
}

interface FormProps {
  kind: ClaimKind
  me: Me
  form: ClaimForm
  setForm: (f: (prev: ClaimForm) => ClaimForm) => void
  onChangeType: () => void
}

function IntimationForm({ kind, me, form, setForm, onChangeType }: FormProps) {
  const navigate = useNavigate()
  const submitClaim = useSubmitClaim()
  const [errors, setErrors] = useState<ClaimFormErrors | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const pre = kind === 'preauth'

  const policy = me.policies.find((x) => x.id === form.policyId)
  const people = policy ? me.people.filter((x) => x.cards.some((c) => c.policyId === policy.id)) : []

  /** Change fields and drop their errors (they are checked again on Submit). */
  const set = (patch: Partial<ClaimForm>) => {
    setForm((f) => ({ ...f, ...patch }))
    setErrors((e) => {
      if (!e) return e
      const next = { ...e }
      for (const k of Object.keys(patch) as (keyof ClaimForm)[]) delete next[k]
      return next
    })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (submitClaim.isPending) return
    const found = claimFormErrors(kind, form)
    setErrors(found)
    if (found) {
      // after the errors render, take the member to the first one
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    const input: NewClaimInput = pre
      ? {
          kind,
          policyId: form.policyId,
          patientId: form.patientId,
          hospitalId: form.hospitalId,
          admitOn: form.admitOn,
          amount: Number(form.amount),
          files: form.files,
        }
      : {
          kind,
          policyId: form.policyId,
          patientId: form.patientId,
          amount: Number(form.amount),
          files: form.files,
        }
    if (form.remarks.trim()) input.remarks = form.remarks.trim()
    submitClaim.mutate(input, {
      onSuccess: (claim) => void navigate({ to: '/claims/sent', search: { claimNo: claim.claimNo, kind }, replace: true }),
    })
  }

  return (
    <form ref={formRef} className="card stack" onSubmit={submit} noValidate>
      <div className="row between wrap">
        <span className="pill t-teal">{pre ? 'Pre-Approval' : 'Reimbursement'}</span>
        <button type="button" className="btn btn-ghost" onClick={onChangeType}>
          Change Type
        </button>
      </div>

      {submitClaim.isError && (
        <div className="card" role="alert" style={{ background: 'var(--danger-soft)', color: 'var(--danger-ink)', padding: '12px 16px' }}>
          {messageOf(submitClaim.error)}
        </div>
      )}

      <div className="grid g2">
        <Field label="Select Policy *" error={errors?.policyId}>
          {(p) => (
            <select {...p} className="input" value={form.policyId} onChange={(e) => set({ policyId: e.target.value, patientId: '' })}>
              <option value="">Select your policy…</option>
              {me.policies.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name} · {x.policyNo}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field label="Patient *" error={errors?.patientId}>
          {(p) => (
            <select
              {...p}
              className="input"
              disabled={!policy}
              value={form.patientId}
              onChange={(e) => set({ patientId: e.target.value })}
            >
              <option value="">{policy ? 'Select patient…' : 'Select policy first'}</option>
              {people.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name} ({RELATION_LABEL[x.relation]})
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      {!pre ? (
        <>
          <div className="grid g2">
            <Field label="Claimed Amount (PKR) *" error={errors?.amount}>
              {(p) => (
                <input
                  {...p}
                  className="input"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="e.g. 15000"
                  value={form.amount}
                  onChange={(e) => set({ amount: e.target.value.replace(/\D/g, '') })}
                />
              )}
            </Field>
          </div>
        </>
      ) : (
        <div className="grid g2">
          <HospitalField value={form.hospitalId} error={errors?.hospitalId} onChange={(hospitalId) => set({ hospitalId })} />
          <Field label="Expected Admission Date *" error={errors?.admitOn}>
            {(p) => <input {...p} className="input" type="date" min={todayIso()} value={form.admitOn} onChange={(e) => set({ admitOn: e.target.value })} />}
          </Field>
          <Field label="Estimated Cost (PKR) *" error={errors?.amount}>
            {(p) => (
              <input
                {...p}
                className="input"
                inputMode="numeric"
                autoComplete="off"
                placeholder="As on the hospital's estimate"
                value={form.amount}
                onChange={(e) => set({ amount: e.target.value.replace(/\D/g, '') })}
              />
            )}
          </Field>
        </div>
      )}

      {/* Document upload box */}
      <Field label="Upload Documents (Invoices, Receipts, Prescriptions) *" error={errors?.files}>
        {(p) => (
          <FileDrop
            control={p}
            title="Click or drag files to upload"
            hint="PDF, PNG or JPG up to 10MB"
            files={form.files}
            onChange={(files) => set({ files })}
          />
        )}
      </Field>

      <Field label="Doctor Remarks or Notes (Optional)">
        {(p) => (
          <textarea
            {...p}
            className="input"
            placeholder="Any additional details regarding the diagnosis or treatment…"
            value={form.remarks}
            onChange={(e) => set({ remarks: e.target.value })}
          />
        )}
      </Field>

      <div className="row" style={{ justifyContent: 'flex-end', gap: 12, marginTop: 16 }}>
        <Link className="btn btn-secondary" to="/claims">
          Cancel
        </Link>
        <button className="btn btn-primary" disabled={submitClaim.isPending}>
          <Icon name="check" /> {submitClaim.isPending ? 'Submitting…' : pre ? 'Submit Request' : 'Submit Claim'}
        </button>
      </div>
    </form>
  )
}

/** Pre-approval only, so the hospital list is loaded only when it is needed. */
function HospitalField({ value, error, onChange }: { value: string; error?: string; onChange: (id: string) => void }) {
  const hospitals = useHospitals()
  return (
    <Field label="Planned Panel Hospital *" error={error ?? (hospitals.error ? messageOf(hospitals.error) : undefined)}>
      {(p) => (
        <select {...p} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{hospitals.isPending ? 'Loading…' : 'Select hospital…'}</option>
          {hospitals.data?.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name} — {h.city}
            </option>
          ))}
        </select>
      )}
    </Field>
  )
}
