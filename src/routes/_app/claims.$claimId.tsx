import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, Check, Download, FileText, MessageCircleQuestion, Paperclip, Upload } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { messageOf, type Claim, type MemberClaimStatus } from '@/api'
import { useClaim, usePolicies, useUploadMissing } from '@/api/queries'
import { QueryError, policyLabel, usePeople } from '@/components/domain'
import { DocumentPicker, type PickedDoc } from '@/components/document-picker'
import { Banner, Button, Card, DetailRow, LoadingCards, Pill, StatusPill } from '@/components/ui'
import { STATUS_STEPS } from '@/lib/claim-status'
import { date, dateTime, money } from '@/lib/format'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_app/claims/$claimId')({ component: ClaimDetail })

const DOC_LABEL: Record<Claim['documents'][number]['tag'], string> = {
  invoice: 'Invoice / bill', prescription: 'Prescription', lab_report: 'Lab report', medical_report: 'Medical report', discharge_summary: 'Discharge summary',
}

function ClaimDetail() {
  const { claimId } = Route.useParams()
  const q = useClaim(claimId)
  return (
    <>
      <Link to="/claims" className="mb-4 inline-flex items-center gap-1.5 text-[14px] font-medium"><ArrowLeft className="size-4 rtl:rotate-180" />All claims</Link>
      {q.isError ? <QueryError error={q.error} onRetry={() => q.refetch()} /> : q.isPending ? <LoadingCards count={3} /> : <Detail claim={q.data} />}
    </>
  )
}

function Detail({ claim }: { claim: Claim }) {
  const { t } = useT()
  const person = usePeople().get(claim.patientId)
  const policy = usePolicies().data?.find((p) => p.id === claim.policyId)
  const preauth = claim.kind === 'preauth'

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="grid content-start gap-5">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="mp-eyebrow">{preauth ? 'Hospital pre-approval' : 'Claim'} · <span className="num">{claim.claimNo}</span></p>
              <h1 className="mp-h1 mt-1.5">{person?.name ?? 'Family member'}</h1>
              <p className="mp-sub mt-1">{claim.claimType} at {claim.hospital}{claim.panel ? ' (panel)' : ''}</p>
            </div>
            <StatusPill status={claim.status} />
          </div>
          <Progress claim={claim} />
        </Card>

        {claim.status === 'action_needed' ? <MissingDocs claim={claim} /> : null}
        {claim.status === 'rejected' && claim.rejectionReason ? <Banner tone="danger" title="Why this claim was rejected">{claim.rejectionReason}</Banner> : null}
        {preauth && claim.letterNo && (claim.status === 'approved' || claim.status === 'paid') ? (
          <Banner tone="success" title={`Approval letter ${claim.letterNo}`} action={<Button size="sm" variant="secondary" icon={<Download />} onClick={() => toast.info('The approval letter PDF will download from devser once the member API is connected.')}>Download letter</Button>}>
            Show this letter at the hospital&rsquo;s admission desk. The hospital is paid directly for approved care.
          </Banner>
        ) : null}

        <Card>
          <h2 className="mp-h3 mb-3">Amounts</h2>
          <dl className="mp-divide m-0">
            <DetailRow label={preauth ? 'Estimated by hospital' : 'You claimed'}><span className="num">{money(claim.claimed)}</span></DetailRow>
            <DetailRow label="Approved"><span className="num">{claim.approved === null ? 'Not decided yet' : money(claim.approved)}</span></DetailRow>
            {claim.deductions.map((d) => (
              <DetailRow key={d.reason} label={<span className="text-body">Not covered: {d.reason}</span>}><span className="num text-danger-ink">− {money(d.amount)}</span></DetailRow>
            ))}
            <DetailRow label={preauth ? 'Paid to hospital' : 'Paid to you'}><span className="num text-[16px]">{claim.paid === null ? '—' : money(claim.paid)}</span></DetailRow>
            {claim.payment ? <DetailRow label="Payment">{date(claim.payment.date)} · <span className="num font-mono text-[13px]">{claim.payment.reference}</span></DetailRow> : null}
          </dl>
        </Card>

        <Card>
          <h2 className="mp-h3 mb-4">What happened</h2>
          <ol className="relative m-0 grid gap-5 p-0 ps-6 before:absolute before:inset-y-1 before:start-[7px] before:w-0.5 before:bg-[var(--line)]">
            {[...claim.timeline].reverse().map((e, i) => (
              <li key={`${e.status}-${e.at}`} className="relative list-none">
                <span className={`absolute -start-6 top-1 size-4 rounded-full border-2 border-[var(--surface)] ${i === 0 ? 'bg-[var(--accent)]' : 'bg-[var(--sky)]'}`} />
                <p className="font-semibold text-ink">{t(`st_${e.status}`)}</p>
                <p className="num text-[13px] text-mute">{dateTime(e.at)}</p>
                {e.note ? <p className="mt-1 text-[14px] text-body">{e.note}</p> : null}
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <aside className="grid content-start gap-4">
        <Card>
          <h2 className="mp-h3 mb-2">Details</h2>
          <dl className="mp-divide m-0">
            <DetailRow label="Patient">{person ? `${person.name} (${t(`rel_${person.relation}`)})` : '—'}</DetailRow>
            <DetailRow label="Benefit">{policy?.plan.benefits.find((b) => b.code === claim.benefitCode)?.name ?? claim.claimType}</DetailRow>
            <DetailRow label="Policy">{policy ? policyLabel(policy) : '—'}</DetailRow>
            <DetailRow label="Treatment">{claim.treatmentFrom === claim.treatmentTo ? date(claim.treatmentFrom) : `${date(claim.treatmentFrom)} – ${date(claim.treatmentTo)}`}</DetailRow>
            <DetailRow label="Submitted">{date(claim.submittedAt)}</DetailRow>
          </dl>
        </Card>
        <Card>
          <h2 className="mp-h3 mb-2">Documents ({claim.documents.length})</h2>
          <ul className="m-0 grid gap-2 p-0">
            {claim.documents.map((d) => (
              <li key={d.id} className="mp-tile flex list-none items-center gap-3 !py-2.5">
                <FileText className="size-5 flex-none text-link" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-ink">{d.name}</span>
                  <span className="block text-[12.5px] text-mute">{DOC_LABEL[d.tag]} · {d.sizeKb} KB</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mp-h3">Question about this claim?</h2>
          <p className="mp-sub mt-1">Ask us and we&rsquo;ll reply here and by SMS, usually within one working day.</p>
          <Link to="/help" search={{ claim: claim.id }} className="mp-btn mp-btn--secondary mp-btn--block mt-4"><MessageCircleQuestion />Ask about this claim</Link>
        </Card>
      </aside>
    </div>
  )
}

/** Submitted → Under review → Approved → Paid, with "Action needed" and "Rejected" shown in place. */
function Progress({ claim }: { claim: Claim }) {
  const { t } = useT()
  const reached = (s: MemberClaimStatus) => claim.timeline.some((e) => e.status === s)
  return (
    <ol className="mt-6 grid grid-cols-4 gap-1.5 p-0" aria-label="Claim progress">
      {STATUS_STEPS.map((s, i) => {
        let label = t(`st_${s}`)
        let tone: 'done' | 'now' | 'warn' | 'bad' | 'todo' = reached(s) ? 'done' : 'todo'
        if (s === 'under_review' && claim.status === 'action_needed') { label = t('st_action_needed'); tone = 'warn' }
        if (s === 'approved' && claim.status === 'rejected') { label = t('st_rejected'); tone = 'bad' }
        if (claim.status === s) tone = 'now'
        const bar = { done: 'bg-[var(--accent)]', now: 'bg-[var(--accent)]', warn: 'bg-[var(--warn)]', bad: 'bg-[var(--danger)]', todo: 'bg-[var(--track)]' }[tone]
        return (
          <li key={s} className="list-none">
            <span className={`block h-1.5 rounded-full ${bar}`} />
            <span className={`mt-2 flex items-center gap-1 text-[12.5px] ${tone === 'todo' ? 'text-faint' : 'font-semibold text-ink'}`}>
              {tone === 'done' && i < 3 ? <Check className="size-3.5 text-success" /> : null}{label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function MissingDocs({ claim }: { claim: Claim }) {
  const [docs, setDocs] = useState<PickedDoc[]>([])
  const upload = useUploadMissing(claim.id)
  async function send() {
    try {
      await upload.mutateAsync(docs.map(({ name, tag, sizeKb }) => ({ name, tag, sizeKb })))
      toast.success('Documents sent. We’re checking your claim again.')
      setDocs([])
    } catch (err) {
      toast.error(messageOf(err))
    }
  }
  return (
    <Card className="!border-[color-mix(in_srgb,var(--warn)_45%,var(--line))]">
      <div className="flex items-center gap-2"><Pill tone="warn">Action needed</Pill></div>
      <h2 className="mp-h2 mt-3">We need {claim.missingDocuments.length === 1 ? 'one more document' : `${claim.missingDocuments.length} more documents`}</h2>
      <ul className="mt-3 grid gap-2 p-0">
        {claim.missingDocuments.map((m) => (
          <li key={m} className="flex list-none items-start gap-2 text-[15px] text-body"><Paperclip className="mt-1 size-4 flex-none text-warn" />{m}</li>
        ))}
      </ul>
      <div className="mt-4"><DocumentPicker value={docs} onChange={setDocs} /></div>
      <Button className="mt-4" variant="solid" icon={<Upload />} loading={upload.isPending} disabled={docs.length === 0} onClick={send}>
        Send {docs.length || ''} document{docs.length === 1 ? '' : 's'}
      </Button>
    </Card>
  )
}
