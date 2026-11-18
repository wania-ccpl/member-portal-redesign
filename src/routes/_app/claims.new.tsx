/*
  New claim in 5 steps (scope document, Screens > New claim):
  1 patient · 2 what for · 3 when and where · 4 amount and documents · 5 check and submit.
  Before sending, the member API checks remaining balance, possible duplicates and the filing deadline;
  these are warnings, not blocks, because devser's reviewers make the decision.
  The draft (without files) is kept for this browser tab so a member can step away and come back.
*/
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, Landmark, Search } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { api, messageOf, type Benefit, type Person, type Policy } from '@/api'
import { useFamily, useHospitals, useMe, usePolicies, useSubmitClaim } from '@/api/queries'
import { DocumentPicker, type PickedDoc } from '@/components/document-picker'
import { Avatar, Banner, Button, Card, DetailRow, LoadingCards, Pill, TextField } from '@/components/ui'
import { appliesToPerson, CATEGORY_LABEL, CLAIM_TYPE, groupBenefits } from '@/lib/cover'
import { policyLabel } from '@/components/domain'
import { ageLabel, date, money } from '@/lib/format'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_app/claims/new')({ component: NewClaim })

const DRAFT_KEY = 'mp-claim-draft'
const STEPS = ['Patient', 'What for', 'When and where', 'Amount and bills', 'Check and send'] as const

interface Draft {
  patientId: string
  policyId: string
  benefitCode: string
  from: string
  to: string
  hospitalId: string | null
  hospital: string
  amount: string
}

const EMPTY: Draft = { patientId: '', policyId: '', benefitCode: '', from: '', to: '', hospitalId: null, hospital: '', amount: '' }
const today = () => new Date().toISOString().slice(0, 10)

function readDraft(): Draft {
  try {
    return { ...EMPTY, ...(JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? '{}') as Partial<Draft>) }
  } catch {
    return EMPTY
  }
}

function NewClaim() {
  const family = useFamily()
  const policies = usePolicies()
  const me = useMe().data
  const navigate = useNavigate()
  const submit = useSubmitClaim()
  const [step, setStep] = useState(0)
  const [d, setD] = useState<Draft>(readDraft)
  const [docs, setDocs] = useState<PickedDoc[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d)) } catch { /* draft not kept */ }
  }, [d])

  const set = (patch: Partial<Draft>) => { setD((x) => ({ ...x, ...patch })); setErrors({}) }
  const person = family.data?.find((p) => p.id === d.patientId)
  const policy = policies.data?.find((p) => p.id === d.policyId)
  const benefit = policy?.plan.benefits.find((b) => b.code === d.benefitCode)
  const amount = Number(d.amount.replace(/,/g, ''))

  function validate(s: number): boolean {
    const e: Record<string, string> = {}
    if (s === 0 && !d.patientId) e.patient = 'Choose who was treated.'
    if (s === 1 && !d.benefitCode) e.benefit = 'Choose what the claim is for.'
    if (s === 2) {
      if (!d.from) e.from = 'Enter the treatment date.'
      if (d.from && d.from > today()) e.from = 'The date can’t be in the future.'
      if (d.to && d.from && d.to < d.from) e.to = 'This can’t be before the first day.'
      if (policy && d.from && d.from < policy.startDate) e.from = `This policy started on ${date(policy.startDate)}.`
      if (!d.hospital.trim()) e.hospital = 'Choose or type the hospital, clinic or pharmacy.'
    }
    if (s === 3) {
      if (!(amount > 0)) e.amount = 'Enter the amount you paid.'
      if (amount > 10_000_000) e.amount = 'Check the amount.'
      if (!docs.some((x) => x.tag === 'invoice')) e.docs = 'Add the bill or invoice, and tag it “Invoice / bill”.'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = () => { if (validate(step)) setStep((s) => Math.min(s + 1, STEPS.length - 1)); window.scrollTo({ top: 0 }) }
  const back = () => { setStep((s) => Math.max(0, s - 1)); window.scrollTo({ top: 0 }) }

  async function send() {
    if (!policy || !benefit) return
    try {
      const claim = await submit.mutateAsync({
        policyId: policy.id, patientId: d.patientId, claimType: CLAIM_TYPE[benefit.category], benefitCode: benefit.code,
        hospital: d.hospital.trim(), hospitalId: d.hospitalId, treatmentFrom: d.from, treatmentTo: d.to || d.from, amount,
        documents: docs.map(({ name, tag, sizeKb }) => ({ name, tag, sizeKb })),
      })
      sessionStorage.removeItem(DRAFT_KEY)
      toast.success(`Claim ${claim.claimNo} sent`)
      void navigate({ to: '/claims/$claimId', params: { claimId: claim.id } })
    } catch (err) {
      toast.error(messageOf(err))
    }
  }

  if (family.isPending || policies.isPending) return <LoadingCards />

  return (
    <div>
      <Link to="/claims" className="mb-4 inline-flex items-center gap-1.5 text-[14px] font-medium"><ArrowLeft className="size-4 rtl:rotate-180" />Claims</Link>
      <p className="mp-eyebrow">New claim · Step {step + 1} of {STEPS.length}</p>
      <h1 className="mp-h1 mt-1.5">{['Who was treated?', 'What is the claim for?', 'When and where?', 'How much did you pay?', 'Check and send'][step]}</h1>
      <ol className="mb-6 mt-4 grid max-w-4xl grid-cols-5 gap-1.5 p-0" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} className="list-none" aria-current={i === step ? 'step' : undefined}>
            <span className={`block h-1.5 rounded-full ${i <= step ? 'bg-[var(--accent)]' : 'bg-[var(--track)]'}`} />
            <span className={`mt-1.5 hidden text-[12px] sm:block ${i === step ? 'font-semibold text-ink' : 'text-mute'}`}>{s}</span>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-8">
      <div>
      <Card>
        {step === 0 ? <StepPatient family={family.data ?? []} value={d.patientId} onPick={(id) => set({ patientId: id, policyId: '', benefitCode: '' })} error={errors.patient} /> : null}
        {step === 1 && person ? <StepBenefit person={person} policies={policies.data ?? []} policyId={d.policyId} benefitCode={d.benefitCode} onPick={(policyId, benefitCode) => set({ policyId, benefitCode })} error={errors.benefit} /> : null}
        {step === 2 ? <StepWhere d={d} set={set} errors={errors} /> : null}
        {step === 3 ? (
          <div className="grid gap-5">
            <TextField label="Total amount paid (Rs)" inputMode="decimal" placeholder="e.g. 4,200" value={d.amount} onChange={(e) => set({ amount: e.target.value.replace(/[^\d.,]/g, '') })} error={errors.amount} fieldClassName="num text-[18px] font-semibold" help="The total on your bills for this claim." />
            <div>
              <p className="mb-2 text-[14px] font-medium text-body">Bills and reports</p>
              <DocumentPicker value={docs} onChange={(x) => { setDocs(x); setErrors({}) }} error={errors.docs} />
            </div>
          </div>
        ) : null}
        {step === 4 && person && policy && benefit ? <StepReview d={d} amount={amount} person={person} policy={policy} benefit={benefit} docs={docs} ibanMasked={me?.ibanMasked ?? null} bankName={me?.bankName ?? null} /> : null}
      </Card>

      <div className="sticky bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom))] z-10 -mx-4 mt-5 flex gap-3 bg-[var(--bg)]/95 px-4 py-3 backdrop-blur lg:static lg:mx-0 lg:bg-transparent lg:p-0">
        {step > 0 ? <Button variant="secondary" icon={<ArrowLeft className="rtl:rotate-180" />} onClick={back}>Back</Button> : null}
        {step < STEPS.length - 1 ? (
          <Button variant="solid" className="ms-auto" onClick={next}>Continue<ArrowRight className="rtl:rotate-180" /></Button>
        ) : (
          <Button variant="solid" className="ms-auto" loading={submit.isPending} disabled={!me?.ibanMasked} onClick={send} icon={<CheckCircle2 />}>Send claim</Button>
        )}
      </div>
      </div>
      <ClaimSummary person={person} benefitName={benefit?.name} policyName={policy?.name} d={d} docs={docs.length} />
      </div>
    </div>
  )
}

/** Wide screens: what has been entered so far and what to have ready, beside the form. */
function ClaimSummary({ person, benefitName, policyName, d, docs }: { person?: Person; benefitName?: string; policyName?: string; d: Draft; docs: number }) {
  const amount = Number(d.amount.replace(/,/g, ''))
  const dash = <span className="font-normal text-faint">Not yet</span>
  return (
    <aside className="hidden content-start gap-4 lg:grid">
      <Card>
        <h2 className="mp-h3 mb-2">Your claim</h2>
        <dl className="mp-divide m-0">
          <DetailRow label="Patient">{person?.name ?? dash}</DetailRow>
          <DetailRow label="Claim for">{benefitName ? <>{benefitName}<br /><span className="text-[13px] font-normal text-mute">{policyName}</span></> : dash}</DetailRow>
          <DetailRow label="Treatment">{d.from ? (d.to && d.to !== d.from ? `${date(d.from)} – ${date(d.to)}` : date(d.from)) : dash}</DetailRow>
          <DetailRow label="Where">{d.hospital.trim() || dash}</DetailRow>
          <DetailRow label="Amount">{amount > 0 ? <span className="num">{money(amount)}</span> : dash}</DetailRow>
          <DetailRow label="Documents">{docs ? `${docs} file${docs === 1 ? '' : 's'}` : dash}</DetailRow>
        </dl>
      </Card>
      <Card>
        <h2 className="mp-h3 mb-2">Have these ready</h2>
        <ul className="m-0 grid gap-2 p-0 text-[14px] text-body">
          {['The bill or invoice, with the hospital or pharmacy name and date', 'The doctor’s prescription for any medicines', 'Lab or scan reports, if you had tests', 'The discharge summary, for a hospital stay'].map((x) => (
            <li key={x} className="flex list-none gap-2"><CheckCircle2 className="mt-0.5 size-4 flex-none text-success" />{x}</li>
          ))}
        </ul>
      </Card>
    </aside>
  )
}

function StepPatient({ family, value, onPick, error }: { family: Person[]; value: string; onPick: (id: string) => void; error?: string }) {
  const { t } = useT()
  return (
    <div className="grid gap-2.5" role="radiogroup" aria-label="Patient">
      {family.map((p, i) => (
        <button key={p.id} type="button" role="radio" aria-checked={value === p.id} className="mp-choice" onClick={() => onPick(p.id)}>
          <Avatar name={p.name} tone={i} />
          <span><span className="block font-semibold">{p.name}</span><span className="block text-[13px] text-mute">{t(`rel_${p.relation}`)} · {ageLabel(p.dob)}</span></span>
        </button>
      ))}
      {error ? <p className="mp-help mp-help--error" role="alert">{error}</p> : null}
    </div>
  )
}

/** Benefits this person can claim under, by policy (one CNIC can have several) and then by category. */
function StepBenefit({ person, policies, policyId, benefitCode, onPick, error }: { person: Person; policies: Policy[]; policyId: string; benefitCode: string; onPick: (policyId: string, code: string) => void; error?: string }) {
  const { t } = useT()
  const theirs = policies.filter((p) => p.status === 'active' && person.cover.some((c) => c.policyId === p.id))
  return (
    <div className="grid gap-6">
      {theirs.map((pol) => {
        const groups = groupBenefits(pol.plan.benefits.filter((b) => b.covered && appliesToPerson(b, person.relation)))
        return (
          <fieldset key={pol.id} className="m-0 grid gap-3 border-0 p-0">
            {theirs.length > 1 ? <legend className="mp-h3 mb-1">{policyLabel(pol)}</legend> : null}
            {groups.map((g) => (
              <div key={g.category} className="grid gap-2">
                <p className="mp-eyebrow m-0">{CATEGORY_LABEL[g.category]}</p>
                {g.benefits.map((b) => (
                  <button key={b.code} type="button" role="radio" aria-checked={policyId === pol.id && benefitCode === b.code} className="mp-choice" onClick={() => onPick(pol.id, b.code)}>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{b.name}</span>
                      <span className="mt-1 flex flex-wrap gap-1.5">
                        {b.limit !== null ? <span className="num text-[13px] text-mute">Limit {money(b.limit)}</span> : b.note ? <span className="text-[13px] text-mute">{b.note}</span> : null}
                        {b.needsPreAuth ? <Pill tone="warn">{t('needsPreAuth')}</Pill> : null}
                        {b.panelOnly ? <Pill tone="teal">{t('panelOnly')}</Pill> : null}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </fieldset>
        )
      })}
      <p className="text-[13px] text-mute">Planned hospital stays are approved before admission: the hospital asks us, and you don&rsquo;t need to claim. Use this form for bills you paid yourself.</p>
      {error ? <p className="mp-help mp-help--error" role="alert">{error}</p> : null}
    </div>
  )
}

function StepWhere({ d, set, errors }: { d: Draft; set: (p: Partial<Draft>) => void; errors: Record<string, string> }) {
  const hospitals = useHospitals().data ?? []
  const [q, setQ] = useState(d.hospitalId ? '' : d.hospital)
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (s.length < 2) return []
    return hospitals.filter((h) => `${h.name} ${h.city} ${h.area}`.toLowerCase().includes(s)).slice(0, 5)
  }, [q, hospitals])
  const picked = hospitals.find((h) => h.id === d.hospitalId)
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Treatment date" type="date" max={today()} value={d.from} onChange={(e) => set({ from: e.target.value })} error={errors.from} />
        <TextField label="Last day (if more than one)" type="date" max={today()} value={d.to} onChange={(e) => set({ to: e.target.value })} error={errors.to} help="Leave empty for a single visit." />
      </div>
      {picked ? (
        <div className="mp-choice" aria-checked="true" role="radio">
          <Building2 className="size-5 text-link" />
          <span className="flex-1"><span className="block font-semibold">{picked.name}</span><span className="block text-[13px] text-mute">{picked.area}, {picked.city} · Panel</span></span>
          <button type="button" className="mp-btn mp-btn--ghost mp-btn--sm" onClick={() => set({ hospitalId: null, hospital: '' })}>Change</button>
        </div>
      ) : (
        <div className="grid gap-2">
          <TextField
            label="Hospital, clinic or pharmacy"
            placeholder="Start typing a name"
            value={q}
            onChange={(e) => { setQ(e.target.value); set({ hospital: e.target.value, hospitalId: null }) }}
            error={errors.hospital}
            help="Pick a panel hospital from the list, or type the name if it isn't on our panel."
          />
          {matches.length ? (
            <ul className="m-0 grid gap-1.5 p-0" aria-label="Panel hospitals">
              {matches.map((h) => (
                <li key={h.id} className="list-none">
                  <button type="button" className="mp-choice !py-2.5" onClick={() => set({ hospitalId: h.id, hospital: h.name })}>
                    <Search className="size-4 text-mute" />
                    <span><span className="block font-medium">{h.name}</span><span className="block text-[12.5px] text-mute">{h.area}, {h.city}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  )
}

function StepReview({ d, amount, person, policy, benefit, docs, ibanMasked, bankName }: { d: Draft; amount: number; person: Person; policy: Policy; benefit: Benefit; docs: PickedDoc[]; ibanMasked: string | null; bankName: string | null }) {
  const check = useQuery({
    queryKey: ['claim-check', policy.id, person.id, benefit.code, d.to || d.from, amount],
    queryFn: () => api.checkClaim({ policyId: policy.id, patientId: person.id, benefitCode: benefit.code, treatmentTo: d.to || d.from, amount }),
  })
  const c = check.data
  return (
    <div className="grid gap-5">
      {c ? (
        <div className="grid gap-3">
          {c.possibleDuplicate ? <Banner tone="warn" title="This looks like a claim you already sent">Claim {c.possibleDuplicate.claimNo} has the same patient, date and amount. Only send this if it is a different bill.</Banner> : null}
          {c.overBalance ? <Banner tone="warn" title="More than the balance left">{person.name} has {money(c.remaining)} left for {benefit.name.toLowerCase()}. We can pay up to that amount.</Banner> : null}
          {c.pastDeadline ? <Banner tone="warn" title="Sent after the claim window">Claims should reach us within {c.deadlineDays} days of treatment. It may not be paid.</Banner> : null}
          {!c.possibleDuplicate && !c.overBalance && !c.pastDeadline ? <Banner tone="success">Everything looks right. {money(c.remaining)} is left for {person.name} under this benefit.</Banner> : null}
        </div>
      ) : <div className="mp-skel h-14" />}
      <dl className="mp-divide m-0">
        <DetailRow label="Patient">{person.name}</DetailRow>
        <DetailRow label="Claim for">{benefit.name}<br /><span className="text-[13px] font-normal text-mute">{policy.name}</span></DetailRow>
        <DetailRow label="Treatment">{d.to && d.to !== d.from ? `${date(d.from)} – ${date(d.to)}` : date(d.from)}</DetailRow>
        <DetailRow label="Where">{d.hospital}</DetailRow>
        <DetailRow label="Amount"><span className="num text-[17px]">{money(amount)}</span></DetailRow>
        <DetailRow label="Documents">{docs.length} file{docs.length === 1 ? '' : 's'}</DetailRow>
      </dl>
      <PayTo ibanMasked={ibanMasked} bankName={bankName} />
    </div>
  )
}

function PayTo({ ibanMasked, bankName }: { ibanMasked: string | null; bankName: string | null }): ReactNode {
  if (!ibanMasked) {
    return <Banner tone="warn" title="Add your bank account first" action={<Link to="/profile" className="mp-btn mp-btn--primary mp-btn--sm">Go to Profile</Link>}>We pay claims by bank transfer, so we need your IBAN.</Banner>
  }
  return (
    <div className="mp-tile flex items-center gap-3">
      <Landmark className="size-6 flex-none text-link" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-mute">We&rsquo;ll pay into</p>
        <p className="font-semibold text-ink">{bankName} · <span className="num font-mono">{ibanMasked}</span></p>
      </div>
      <Link to="/profile" className="text-[14px] font-medium">Change</Link>
    </div>
  )
}
