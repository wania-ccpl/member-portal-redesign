import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { type FormEvent, useId, useRef, useState } from 'react'
import { messageOf } from '@/api/errors'
import { useClaimOptions, useHospitals, useMe, useSubmitClaim } from '@/api/queries'
import type { ClaimKind, Me, NewClaimInput } from '@/api/types'
import { type ClaimForm, type ClaimFormErrors, claimFormErrors, todayIso } from '@/components/claims/claim-logic'
import { FileDrop } from '@/components/claims/file-drop'
import { Field } from '@/components/fields'
import { Icon } from '@/components/icon'
import { Stagger, StaggerItem } from '@/components/motion'
import { PageHero } from '@/components/page-hero'
import { ErrorState, LoadingCards } from '@/components/states'
import { RELATION_LABEL } from '@/lib/format'

export const Route = createFileRoute('/_app/claims/new')({
  staticData: { title: 'New Claim', back: { to: '/claims', label: 'My Claims' } },
  component: Screen,
})

const CHOICES: { kind: ClaimKind; icon: 'wallet' | 'steth'; title: string; points: string[]; button: string }[] = [
  {
    kind: 'reimbursement',
    icon: 'wallet',
    title: 'Reimbursement Claim',
    points: ['Fill intimation details', 'Upload invoices & prescriptions', 'Track your claim live in My Claims'],
    button: 'Continue with Reimbursement',
  },
  {
    kind: 'preauth',
    icon: 'steth',
    title: 'Request for Pre-Approval',
    points: ['Request approval in advance', 'Receive official Credit Letter', 'Cashless admission at hospital'],
    button: 'Continue with Pre-Approval',
  },
]

function Screen() {
  const me = useMe()
  // the type stays chosen while the member goes back and forth (prototype S.nc.started); the form keeps its values
  const [kind, setKind] = useState<ClaimKind | null>(null)
  const [form, setForm] = useState<ClaimForm>(() => ({
    policyId: '',
    patientId: '',
    amount: '',
    treatmentDate: todayIso(),
    benefitCodes: [],
    hospitalId: '',
    admitOn: '',
    remarks: '',
    files: [],
  }))

  if (!kind) {
    return (
      <>
        <PageHero eyebrow="New Claim" title="Select Claim Type" />
        <Stagger className="grid g2" style={{ gap: 16 }}>
          {CHOICES.map((ch) => (
            <StaggerItem key={ch.kind} className="card hover-lift choice" style={{ cursor: 'pointer', padding: 0 }}>
              {/* the whole card picks the type for a mouse or touch; the button is the keyboard way in */}
              <div className="choice" style={{ flex: 1, padding: 28 }} onClick={() => setKind(ch.kind)}>
                <span className="service-icon-box" style={{ width: 50, height: 50 }}>
                  <Icon name={ch.icon} size={24} />
                </span>
                <h2 className="h2" style={{ marginTop: 16 }}>
                  {ch.title}
                </h2>
                <ul className="stack" style={{ gap: 8, marginTop: 18, fontSize: 13.5, color: 'var(--body)' }}>
                  {ch.points.map((pt) => (
                    <li key={pt} className="row">
                      <Icon name="check" size={16} style={{ color: 'var(--success)' }} /> {pt}
                    </li>
                  ))}
                </ul>
                <button type="button" className="btn btn-primary btn-block" style={{ marginTop: 24 }}>
                  {ch.button}
                </button>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </>
    )
  }

  const pre = kind === 'preauth'
  return (
    <>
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
  const benefitsLabel = useId()
  const pre = kind === 'preauth'

  const policy = me.policies.find((x) => x.id === form.policyId)
  const people = policy ? me.people.filter((x) => x.cards.some((c) => c.policyId === policy.id)) : []
  const options = useClaimOptions(!pre ? policy?.id : undefined, !pre && form.patientId ? form.patientId : undefined)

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
          treatmentDate: form.treatmentDate,
          benefitCodes: form.benefitCodes,
          files: form.files,
        }
    if (form.remarks.trim()) input.remarks = form.remarks.trim()
    submitClaim.mutate(input, {
      onSuccess: (claim) => void navigate({ to: '/claims/sent', search: { claimNo: claim.claimNo, kind }, replace: true }),
    })
  }

  const toggleBenefit = (code: string) =>
    set({ benefitCodes: form.benefitCodes.includes(code) ? form.benefitCodes.filter((c) => c !== code) : [...form.benefitCodes, code] })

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
            <select {...p} className="input" value={form.policyId} onChange={(e) => set({ policyId: e.target.value, patientId: '', benefitCodes: [] })}>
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
              onChange={(e) => set({ patientId: e.target.value, benefitCodes: [] })}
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
            <Field label="Treatment Date *" error={errors?.treatmentDate}>
              {(p) => (
                <input {...p} className="input" type="date" max={todayIso()} value={form.treatmentDate} onChange={(e) => set({ treatmentDate: e.target.value })} />
              )}
            </Field>
          </div>

          <div className="field" role="group" aria-labelledby={benefitsLabel} aria-describedby={errors?.benefitCodes ? `${benefitsLabel}-error` : undefined}>
            <span id={benefitsLabel}>Select Covered Benefits *</span>
            {options.error ? (
              <ErrorState error={options.error} onRetry={() => void options.refetch()} />
            ) : options.isFetching && !options.data ? (
              <div className="grid g2" style={{ marginTop: 4 }} aria-busy="true">
                <div className="skel" style={{ height: 52 }} />
                <div className="skel" style={{ height: 52 }} />
              </div>
            ) : (
              options.data && (
                <Stagger key={form.patientId} className="grid g2" style={{ marginTop: 4 }}>
                  {options.data.map((b, i) => (
                    <StaggerItem key={b.code}>
                      <label className="tile row" style={{ cursor: 'pointer', height: '100%' }}>
                        <input
                          type="checkbox"
                          style={{ width: 18, height: 18, flexShrink: 0 }}
                          checked={form.benefitCodes.includes(b.code)}
                          onChange={() => toggleBenefit(b.code)}
                          aria-invalid={i === 0 && !!errors?.benefitCodes}
                        />
                        <span className="grow" style={{ fontSize: 13.5 }}>
                          {b.name}
                          {b.requiredDocuments.length > 0 && <span className="nc-docs">{b.requiredDocuments.join(' · ')}</span>}
                        </span>
                      </label>
                    </StaggerItem>
                  ))}
                </Stagger>
              )
            )}
            {errors?.benefitCodes && (
              <span id={`${benefitsLabel}-error`} className="field-error" role="alert">
                {errors.benefitCodes}
              </span>
            )}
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
