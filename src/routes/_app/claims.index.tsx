import { Link, createFileRoute } from '@tanstack/react-router'
import { AlertCircle, BadgeCheck, FilePlus2, FileText, Inbox, ShieldCheck, SlidersHorizontal, Wallet, XCircle } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import type { MemberClaimStatus, Policy } from '@/api/types'
import { useClaims, useFamily } from '@/api/queries'
import { ClaimRow, PolicyPicker, QueryError, WithPolicy, policyLabel } from '@/components/domain'
import { Card, EmptyState, LoadingCards, PageHeader, Segmented, SelectField, TextField, WorkflowStrip } from '@/components/ui'
import { isOpen } from '@/lib/claim-status'
import { money } from '@/lib/format'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_app/claims/')({ component: () => <WithPolicy>{(p) => <Claims key={p.id} policy={p} />}</WithPolicy> })

const STATUSES: MemberClaimStatus[] = ['submitted', 'under_review', 'action_needed', 'approved', 'rejected', 'paid']

/** The claims workflow stages, as on the devser ERP dashboard, in the member's words. */
const STAGE: Record<MemberClaimStatus, { icon: ReactNode; sub: string }> = {
  submitted: { icon: <Inbox />, sub: 'with Crescent Care' },
  under_review: { icon: <ShieldCheck />, sub: 'being checked' },
  action_needed: { icon: <AlertCircle />, sub: 'documents needed' },
  approved: { icon: <BadgeCheck />, sub: 'awaiting payment' },
  rejected: { icon: <XCircle />, sub: 'with the reason' },
  paid: { icon: <Wallet />, sub: 'money sent' },
}

function Claims({ policy }: { policy: Policy }) {
  const { t } = useT()
  const claims = useClaims(policy.id)
  const family = useFamily().data ?? []
  const [tab, setTab] = useState<'open' | 'done'>('open')
  const [showFilters, setShowFilters] = useState(false)
  const [patient, setPatient] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')

  const list = useMemo(() => (claims.data ?? []).filter((c) =>
    (tab === 'open' ? isOpen(c.status) : !isOpen(c.status)) &&
    (!patient || c.patientId === patient) &&
    (!status || c.status === status) &&
    (!from || c.treatmentFrom >= from),
  ), [claims.data, tab, patient, status, from])

  const openCount = (claims.data ?? []).filter((c) => isOpen(c.status)).length
  const paidTotal = (claims.data ?? []).reduce((s, c) => s + (c.paid ?? 0), 0)
  const people = family.filter((p) => p.cover.some((c) => c.policyId === policy.id))
  const filtersOn = !!(patient || status || from)

  return (
    <>
      <PageHeader
        eyebrow={`${t('navClaims')} · ${policyLabel(policy)}`}
        title="Claims"
        sub="Claims you sent us and hospital pre-approvals, from submission to payment."
        action={<><PolicyPicker /><Link to="/claims/new" className="mp-btn mp-btn--solid"><FilePlus2 />{t('newClaim')}</Link></>}
      />

      <div className="mb-4">
        <WorkflowStrip
          title={`Claims workflow · ${policy.policyNo}`}
          stages={STATUSES.map((s) => {
            const n = (claims.data ?? []).filter((c) => c.status === s).length
            const total = claims.data?.length ?? 0
            return {
              key: s, icon: STAGE[s].icon, label: t(`st_${s}`), sub: STAGE[s].sub, value: n,
              foot: total ? `${((n / total) * 100).toFixed(1)}%` : '0%',
              tone: s === 'action_needed' && n ? 'warn' as const : undefined,
              active: status === s,
              onClick: () => { setTab(isOpen(s) ? 'open' : 'done'); setStatus(status === s ? '' : s) },
            }
          })}
          foot={<>Your claims on this policy by where they are now; each percentage is a share of all {claims.data?.length ?? 0} claims. {openCount} in progress, {money(paidTotal)} paid so far. Tap a step to list its claims.</>}
        />
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Claim list" value={tab} onChange={setTab} options={[{ value: 'open', label: 'In progress' }, { value: 'done', label: 'Completed' }]} />
        <button type="button" className={`mp-btn mp-btn--sm ${filtersOn ? 'mp-btn--primary' : 'mp-btn--secondary'}`} aria-expanded={showFilters} onClick={() => setShowFilters((s) => !s)}>
          <SlidersHorizontal />Filter{filtersOn ? ' · on' : ''}
        </button>
      </div>

      {showFilters ? (
        <Card className="mb-3 grid gap-3 sm:grid-cols-4 sm:items-end">
          <SelectField label="Patient" value={patient} onChange={(e) => setPatient(e.target.value)}>
            <option value="">Everyone</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </SelectField>
          <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Any status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{t(`st_${s}`)}</option>)}
          </SelectField>
          <TextField label="Treated on or after" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <button type="button" className="mp-btn mp-btn--ghost" onClick={() => { setPatient(''); setStatus(''); setFrom('') }} disabled={!filtersOn}>Clear filters</button>
        </Card>
      ) : null}

      {claims.isError ? <QueryError error={claims.error} onRetry={() => claims.refetch()} /> : claims.isPending ? <LoadingCards /> : (
        <Card pad={false} className="overflow-hidden">
          {list.length === 0 ? (
            <EmptyState
              icon={<FileText />}
              title={filtersOn ? 'No claims match these filters' : tab === 'open' ? 'Nothing in progress' : 'No completed claims yet'}
              body={tab === 'open' && !filtersOn ? 'Paid a bill yourself? Claim it back in a few minutes.' : undefined}
              action={tab === 'open' && !filtersOn ? <Link to="/claims/new" className="mp-btn mp-btn--primary">{t('newClaim')}</Link> : undefined}
            />
          ) : (
            <div className="mp-divide">{list.map((c) => <ClaimRow key={c.id} claim={c} />)}</div>
          )}
        </Card>
      )}
    </>
  )
}
