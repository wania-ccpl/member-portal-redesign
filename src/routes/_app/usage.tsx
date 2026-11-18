import { createFileRoute } from '@tanstack/react-router'
import { ChevronDown, PieChart } from 'lucide-react'
import { useState } from 'react'
import type { BenefitUsage, Policy } from '@/api/types'
import { useClaims, useUsage } from '@/api/queries'
import { ClaimRow, QueryError, WithPolicy, usePeople } from '@/components/domain'
import { Card, EmptyState, LoadingCards, Meter, PageHeader } from '@/components/ui'
import { money } from '@/lib/format'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_app/usage')({ component: () => <WithPolicy>{(p) => <Usage key={p.id} policy={p} />}</WithPolicy> })

function Usage({ policy }: { policy: Policy }) {
  const { t } = useT()
  const usage = useUsage(policy.id)
  return (
    <>
      <PageHeader eyebrow={`${t('navUsage')} · ${policy.name}`} title="What's used and what's left" sub="Balances update when a claim is approved. Tap a benefit to see the claims behind it." />
      {usage.isError ? <QueryError error={usage.error} onRetry={() => usage.refetch()} /> : usage.isPending ? <LoadingCards /> : usage.data.benefits.length === 0 ? (
        <Card><EmptyState icon={<PieChart />} title="No limits to show" body="This policy's benefits don't have their own limits. See Coverage for details." /></Card>
      ) : (
        <div className="grid items-start gap-3 xl:grid-cols-2">{usage.data.benefits.map((b) => <BenefitCard key={b.benefitCode} policy={policy} b={b} />)}</div>
      )}
      <p className="mt-4 text-[13px] text-mute">Only approved and paid claims count against your limits. Claims still under review are not included yet.</p>
    </>
  )
}

function BenefitCard({ policy, b }: { policy: Policy; b: BenefitUsage }) {
  const { t } = useT()
  const people = usePeople()
  const [open, setOpen] = useState(false)
  const claims = useClaims(open ? policy.id : undefined).data?.filter((c) => c.benefitCode === b.benefitCode && (c.status === 'approved' || c.status === 'paid') && c.treatmentFrom >= policy.startDate)
  const left = b.limit - b.used
  return (
    <Card pad={false} className="overflow-hidden">
      <button type="button" className="flex w-full cursor-pointer flex-col gap-3 border-0 bg-transparent p-5 text-start sm:p-6" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <div className="flex w-full items-start justify-between gap-3">
          <div>
            <p className="mp-h3">{b.name}</p>
            <p className="text-[13px] text-mute">{b.scope === 'family' ? 'One limit shared by the family' : `${money(b.byPerson[0]?.limit ?? 0)} for each person`}</p>
          </div>
          <div className="text-end">
            <p className="mp-amount num text-[20px]">{money(left)}</p>
            <p className="text-[12.5px] text-mute">{t('left')} {t('of')} {money(b.limit)}</p>
          </div>
        </div>
        <div className="w-full"><Meter used={b.used} limit={b.limit} label={`${b.name}: ${money(b.used)} used of ${money(b.limit)}`} /></div>
        {b.scope === 'person' ? (
          <div className="grid w-full gap-2.5 pt-1 sm:grid-cols-2">
            {b.byPerson.map((p) => (
              <div key={p.personId} className="mp-tile !py-2.5">
                <div className="mb-1.5 flex justify-between text-[13.5px]"><span className="font-medium text-ink">{people.get(p.personId)?.name ?? '—'}</span><span className="num text-mute">{money(p.limit - p.used)} {t('left')}</span></div>
                <Meter used={p.used} limit={p.limit} label={`${people.get(p.personId)?.name}: ${money(p.used)} used`} />
              </div>
            ))}
          </div>
        ) : null}
        <span className="flex items-center gap-1 text-[13.5px] font-medium text-link">{open ? 'Hide claims' : 'Show claims'}<ChevronDown className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} /></span>
      </button>
      {open ? (
        <div className="mp-divide border-t border-hair">
          {!claims ? <div className="p-4"><div className="mp-skel h-12" /></div> : claims.length === 0 ? <p className="m-0 p-5 text-[14px] text-mute">No approved claims under this benefit yet.</p> : claims.map((c) => <ClaimRow key={c.id} claim={c} />)}
        </div>
      ) : null}
    </Card>
  )
}

