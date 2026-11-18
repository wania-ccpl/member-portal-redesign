import { Link, createFileRoute } from '@tanstack/react-router'
import { CreditCard } from 'lucide-react'
import type { Person } from '@/api/types'
import { useFamily, usePolicies, useUsage } from '@/api/queries'
import { QueryError } from '@/components/domain'
import { Avatar, Banner, Card, LoadingCards, PageHeader, Pill } from '@/components/ui'
import { ageLabel, money } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { useSession } from '@/store/session'

export const Route = createFileRoute('/_app/family')({ component: Family })

function Family() {
  const { t } = useT()
  const family = useFamily()
  return (
    <>
      <PageHeader eyebrow={t('navFamily')} title="Your family" sub="Everyone covered through you, each listed once with the policies that cover them." />
      {family.isError ? <QueryError error={family.error} onRetry={() => family.refetch()} /> : family.isPending ? <LoadingCards /> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{family.data.map((p, i) => <PersonCard key={p.id} person={p} tone={i} />)}</div>
      )}
      <div className="mt-6">
        <Banner tone="info" title="Adding a newborn or a spouse?">
          Ask your company&rsquo;s HR to add them to the policy. They&rsquo;ll appear here, with their own card, once Crescent Care approves the change.
        </Banner>
      </div>
    </>
  )
}

function PersonCard({ person, tone }: { person: Person; tone: number }) {
  const { t } = useT()
  const policies = usePolicies().data ?? []
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Avatar name={person.name} size={48} tone={tone} />
        <div className="min-w-0">
          <p className="mp-h3 truncate">{person.name}</p>
          <p className="text-[13.5px] text-mute">{t(`rel_${person.relation}`)} · {ageLabel(person.dob)} · {person.gender === 'F' ? 'Female' : 'Male'}</p>
        </div>
      </div>
      <ul className="mt-4 grid gap-2 p-0">
        {person.cover.map((c) => {
          const policy = policies.find((p) => p.id === c.policyId)
          return policy ? <CoverLine key={c.policyId} personId={person.id} policyId={policy.id} name={policy.name} cardNo={c.cardNo} /> : null
        })}
      </ul>
    </Card>
  )
}

function CoverLine({ personId, policyId, name, cardNo }: { personId: string; policyId: string; name: string; cardNo: string }) {
  const usage = useUsage(policyId).data
  const setPolicyId = useSession((s) => s.setPolicyId)
  const head = usage?.benefits[0]
  const mine = head?.scope === 'person' ? head.byPerson.find((p) => p.personId === personId) : null
  return (
    <li className="mp-tile flex list-none items-center gap-3 !py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-ink">{name}</p>
        <p className="num font-mono text-[12.5px] text-mute">{cardNo}</p>
      </div>
      {mine ? <Pill tone="mute" plain>{money(mine.used)} used</Pill> : head ? <Pill tone="mute" plain>Shared limit</Pill> : null}
      <Link to="/card" onClick={() => setPolicyId(policyId)} className="mp-btn mp-btn--ghost mp-btn--sm" aria-label={`Show ${name} card`}><CreditCard /></Link>
    </li>
  )
}

