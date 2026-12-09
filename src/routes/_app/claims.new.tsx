import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { messageOf } from '@/api/errors'
import { useHospitals, useMe, useSubmitClaim } from '@/api/queries'
import type { ClaimKind, Me, NewClaimInput } from '@/api/types'
import { type ClaimForm, type ClaimFormErrors, claimFormErrors, todayIso } from '@/components/claims/claim-logic'
import { BackLink } from '@/components/back-link'
import { FileDrop } from '@/components/claims/file-drop'
import { Field } from '@/components/fields'
import { Icon } from '@/components/icon'
import { Stagger, StaggerItem } from '@/components/motion'
import { FamilyAvatar } from '@/components/family-avatar'
import { ErrorState, LoadingCards } from '@/components/states'
import { RELATION_LABEL, age } from '@/lib/format'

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
const ANSWERS: { kind: ClaimKind; icon: 'wallet' | 'steth'; title: string; text: string; tag: string }[] = [
  {
    kind: 'preauth',
    icon: 'steth',
    title: 'Yes, at the hospital or going soon',
    text: 'Get cashless approval. The hospital sends the bill to us, not you.',
    tag: 'Pre-approval',
  },
  {
    kind: 'reimbursement',
    icon: 'wallet',
    title: 'No, I already paid the bill',
    text: 'Get your money back. Upload the bill, receipts and prescription.',
    tag: 'Reimbursement',
  },
]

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
        <section className="nc2-hero">
          <span className="nc2-eyebrow">New Claim</span>
          <h1>Are you at the hospital now?</h1>
          <p>Pick the one that fits. It takes about two minutes.</p>
        </section>
        <Stagger className="nc-ask" role="group" aria-label="Are you at the hospital now?">
          {ANSWERS.map((a) => (
            <StaggerItem key={a.kind}>
              <button type="button" className="nc-opt" onClick={() => setKind(a.kind)}>
                <span className="nc-ico">
                  <Icon name={a.icon} size={24} />
                </span>
                <span className="nc-txt">
                  <small>{a.tag}</small>
                  <b>{a.title}</b>
                  <span>{a.text}</span>
                </span>
                <span className="nc-go">
                  <Icon name="chev" size={20} />
                </span>
              </button>
            </StaggerItem>
          ))}
        </Stagger>
        <p className="nc-note">
          <Icon name="card" size={16} />
          <span>
            Emergency? Show your health card at any panel hospital desk. <Link to="/card">Open my card</Link>
          </span>
        </p>
      </>
    )
  }

  return (
    <>
      <BackLink to="/claims/new" search={{}}>
        Back to claim type
      </BackLink>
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

  // one policy: nothing to choose
  const onlyPolicy = me.policies.length === 1 ? me.policies[0]!.id : ''
  useEffect(() => {
    if (onlyPolicy && !form.policyId) set({ policyId: onlyPolicy, patientId: '' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onlyPolicy])

  const amountLabel = pre ? 'Estimated cost (PKR)' : 'Claimed amount (PKR)'
  const amountText = form.amount ? Number(form.amount).toLocaleString('en-PK') : ''

  return (
    <form ref={formRef} className="nc2" onSubmit={submit} noValidate>
      <section className="nc2-hero">
        <div className="nc2-top">
          <span className="nc2-type">{pre ? 'Pre-Approval' : 'Reimbursement'}</span>
          <button type="button" className="nc2-change" onClick={onChangeType}>
            Change type
          </button>
        </div>
        <h1>{pre ? 'Request for Pre-Approval' : 'Claim Intimation Form'}</h1>
        <label className="nc2-amount" htmlFor="nc-amount">
          <span>{amountLabel} *</span>
          <span className="nc2-money">
            <b>Rs</b>
            <input
              id="nc-amount"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              aria-invalid={errors?.amount ? true : undefined}
              aria-describedby={errors?.amount ? 'nc-amount-err' : undefined}
              value={amountText}
              onChange={(e) => set({ amount: e.target.value.replace(/\D/g, '') })}
            />
          </span>
        </label>
        {errors?.amount && (
          <p id="nc-amount-err" className="nc2-err" role="alert">
            {errors.amount}
          </p>
        )}
      </section>

      {submitClaim.isError && (
        <div className="nc2-alert" role="alert">
          {messageOf(submitClaim.error)}
        </div>
      )}

      {me.policies.length > 1 && (
        <section className="nc2-card">
          <h2>Select policy *</h2>
          <div className="nc2-chips" role="group" aria-label="Policy" tabIndex={-1} aria-invalid={errors?.policyId ? true : undefined}>
            {me.policies.map((x) => (
              <button key={x.id} type="button" className="nc2-chip" aria-pressed={x.id === form.policyId} onClick={() => set({ policyId: x.id, patientId: '' })}>
                <span className="nc2-chip-t">
                  <b>{x.name}</b>
                  <small>{x.policyNo}</small>
                </span>
              </button>
            ))}
          </div>
          {errors?.policyId && <p className="nc2-err" role="alert">{errors.policyId}</p>}
        </section>
      )}

      <section className="nc2-card">
        <h2>Who is the patient? *</h2>
        {policy ? (
          <div className="nc2-chips" role="group" aria-label="Patient" tabIndex={-1} aria-invalid={errors?.patientId ? true : undefined}>
            {people.map((x) => (
              <button key={x.id} type="button" className="nc2-chip" aria-pressed={x.id === form.patientId} onClick={() => set({ patientId: x.id })}>
                <FamilyAvatar relation={x.relation} gender={x.gender} age={x.dob ? age(x.dob) : null} size={36} />
                <span className="nc2-chip-t">
                  <b>{x.name.split(' ')[0]}</b>
                  <small>{RELATION_LABEL[x.relation]}</small>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="nc2-hint">Select a policy first.</p>
        )}
        {errors?.patientId && <p className="nc2-err" role="alert">{errors.patientId}</p>}
      </section>

      {pre && (
        <section className="nc2-card">
          <h2>Hospital stay</h2>
          <div className="grid g2">
            <HospitalField value={form.hospitalId} error={errors?.hospitalId} onChange={(hospitalId) => set({ hospitalId })} />
            <Field label="Expected Admission Date *" error={errors?.admitOn}>
              {(p) => <input {...p} className="input" type="date" min={todayIso()} value={form.admitOn} onChange={(e) => set({ admitOn: e.target.value })} />}
            </Field>
          </div>
        </section>
      )}

      <section className="nc2-card stack">
        <h2>Documents</h2>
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
      </section>

      <div className="nc2-bar">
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
