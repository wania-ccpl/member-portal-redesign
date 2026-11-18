import { Link, createFileRoute } from '@tanstack/react-router'
import { AlertCircle, CalendarClock, ChevronRight, CreditCard, FilePlus2, FileText, Hospital, Stethoscope } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAllClaims, useMe, usePolicies, useUsage } from '@/api/queries'
import type { Claim, Policy } from '@/api/types'
import { ClaimRow, QueryError, usePeople } from '@/components/domain'
import { Card, EmptyState, Meter, Pill, SectionTitle, Skeleton } from '@/components/ui'
import { date, daysUntil, firstName, greeting, money } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { useSession } from '@/store/session'

export const Route = createFileRoute('/_app/')({ component: Home })

function Home() {
  const { t } = useT()
  const me = useMe()
  const policies = usePolicies()
  const claims = useAllClaims()

  const attention = (claims.data ?? []).filter((c) => c.status === 'action_needed')
  const upcoming = (claims.data ?? []).filter((c) => c.kind === 'preauth' && c.status === 'approved' && daysUntil(c.treatmentFrom) >= 0)
  const expiring = (policies.data ?? []).filter((p) => p.status === 'active' && daysUntil(p.endDate) <= 30)

  return (
    <div className="grid gap-6 sm:gap-8">
      {/* Greeting + the four things members come for */}
      <section className="mp-hero p-5 sm:p-8">
        <p className="mp-eyebrow">{me.data?.company ?? ' '}</p>
        <h1 className="mp-h1 mt-1.5">{me.data ? `${greeting()}, ${firstName(me.data.name)}` : <Skeleton className="h-8 w-64" />}</h1>
        <p className="mp-sub mt-1.5">Here&rsquo;s your family&rsquo;s cover at a glance.</p>
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
          <Link to="/claims/new" className="mp-btn mp-btn--solid col-span-2 sm:col-span-1"><FilePlus2 />{t('newClaim')}</Link>
          <Link to="/card" className="mp-btn mp-btn--secondary"><CreditCard />{t('showCard')}</Link>
          <Link to="/hospitals" className="mp-btn mp-btn--secondary"><Hospital />{t('findHospital')}</Link>
          <Link to="/doctor" className="mp-btn mp-btn--secondary col-span-2 sm:col-span-1"><Stethoscope />{t('seeDoctor')}</Link>
        </div>
      </section>

      {attention.length || upcoming.length || expiring.length ? (
        <section aria-labelledby="attention">
          <SectionTitle id="attention">{t('homeNeedsAction')}</SectionTitle>
          <div className="grid gap-3 md:grid-cols-2">
            {attention.map((c) => <ActionClaim key={c.id} claim={c} />)}
            {upcoming.map((c) => <UpcomingAdmission key={c.id} claim={c} />)}
            {expiring.map((p) => (
              <AttentionCard key={p.id} tone="warn" icon={<CalendarClock />} title={`${p.name} ends on ${date(p.endDate)}`} body="Your employer renews this policy. If you leave the company, cover ends on your last day." />
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="policies">
        <SectionTitle id="policies">{t('homeYourPolicies')}</SectionTitle>
        {policies.isError ? <QueryError error={policies.error} onRetry={() => policies.refetch()} /> : (
          <div className="grid gap-3 md:grid-cols-3">
            {policies.data ? policies.data.map((p) => <PolicyTile key={p.id} policy={p} />) : [0, 1, 2].map((i) => <Skeleton key={i} className="h-44 rounded-[var(--radius-card)]" />)}
          </div>
        )}
      </section>

      <section aria-labelledby="recent">
        <SectionTitle id="recent" action={<Link to="/claims" className="text-[14px] font-medium">{t('viewAll')}</Link>}>{t('homeRecentClaims')}</SectionTitle>
        <Card pad={false} className="overflow-hidden">
          {claims.isError ? <QueryError error={claims.error} /> : !claims.data ? (
            <div className="grid gap-2 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : claims.data.length === 0 ? (
            <EmptyState icon={<FileText />} title="No claims yet" body="When you claim back a bill, you can follow it here until it's paid." />
          ) : (
            <div className="mp-divide">{claims.data.slice(0, 5).map((c) => <ClaimRow key={c.id} claim={c} showPolicy={policies.data?.find((p) => p.id === c.policyId)?.name} />)}</div>
          )}
        </Card>
      </section>
    </div>
  )
}

function PolicyTile({ policy }: { policy: Policy }) {
  const { t } = useT()
  const usage = useUsage(policy.id).data
  const setPolicyId = useSession((s) => s.setPolicyId)
  const left = usage ? usage.limit - usage.used : null
  const head = usage?.benefits[0]
  return (
    <Link to="/coverage" onClick={() => setPolicyId(policy.id)} className="mp-card mp-card--pad mp-card--link flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="mp-h3">{policy.name}</p>
          <p className="num mt-0.5 font-mono text-[12.5px] text-mute">{policy.policyNo}</p>
        </div>
        <Pill tone={policy.status === 'active' ? 'success' : 'mute'}>{policy.status === 'active' ? 'Active' : 'Expired'}</Pill>
      </div>
      <div>
        {usage && left !== null ? (
          <>
            <p className="text-[13.5px] text-mute">{head?.scope === 'person' ? 'Left across the family' : 'Left for the family'}</p>
            <p className="mp-amount num mt-0.5 text-[24px]">{money(left)}</p>
            <div className="mt-2"><Meter used={usage.used} limit={usage.limit} label={`${policy.name} used`} /></div>
            <p className="num mt-1.5 text-[12.5px] text-mute">{money(usage.used)} used {t('of')} {money(usage.limit)}{head?.scope === 'person' ? ` (${money(head.byPerson[0]?.limit ?? 0)} each)` : ''}</p>
          </>
        ) : <Skeleton className="h-20" />}
      </div>
      <p className="mt-auto flex items-center justify-between text-[13px] text-mute">
        <span>{t('validUntil')} {date(policy.endDate)}</span>
        <ChevronRight className="size-4 rtl:rotate-180" />
      </p>
    </Link>
  )
}

function AttentionCard({ tone, icon, title, body, children }: { tone: 'warn' | 'info'; icon: ReactNode; title: ReactNode; body?: ReactNode; children?: ReactNode }) {
  return (
    <div className={`mp-card flex gap-3 p-4 sm:p-5 ${tone === 'warn' ? '!border-[color-mix(in_srgb,var(--warn)_40%,var(--line))]' : ''}`}>
      <span className={`grid size-10 flex-none place-items-center rounded-full [&_svg]:size-5 ${tone === 'warn' ? 'bg-warn-soft text-warn-ink' : 'bg-teal-soft text-teal-ink'}`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink">{title}</p>
        {body ? <p className="mt-0.5 text-[14px] text-body">{body}</p> : null}
        {children}
      </div>
    </div>
  )
}

function ActionClaim({ claim }: { claim: Claim }) {
  const person = usePeople().get(claim.patientId)
  return (
    <AttentionCard tone="warn" icon={<AlertCircle />} title={`${person?.name ?? 'A'}’s claim needs ${claim.missingDocuments.length || 'more'} document${claim.missingDocuments.length === 1 ? '' : 's'}`} body={`${claim.claimType} at ${claim.hospital}, ${money(claim.claimed)}`}>
      <Link to="/claims/$claimId" params={{ claimId: claim.id }} className="mp-btn mp-btn--primary mp-btn--sm mt-3">Send documents</Link>
    </AttentionCard>
  )
}

function UpcomingAdmission({ claim }: { claim: Claim }) {
  const person = usePeople().get(claim.patientId)
  return (
    <AttentionCard tone="info" icon={<Stethoscope />} title={`${person?.name ?? 'Hospital stay'} approved for ${date(claim.treatmentFrom)}`} body={`${claim.hospital}. Show the approval letter ${claim.letterNo ?? ''} at the admission desk.`}>
      <Link to="/claims/$claimId" params={{ claimId: claim.id }} className="mp-btn mp-btn--primary mp-btn--sm mt-3">View letter</Link>
    </AttentionCard>
  )
}
