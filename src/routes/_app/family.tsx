import { Link, createFileRoute } from '@tanstack/react-router'
import { CreditCard } from 'lucide-react'
import type { Person, Policy } from '@/api/types'
import { useFamily, usePolicies } from '@/api/queries'
import { QueryError } from '@/components/domain'
import { Avatar, Banner, Card, LoadingCards, PageHeader, Pill } from '@/components/ui'
import { appliesToPerson } from '@/lib/cover'
import { ageLabel, money } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { useSession } from '@/store/session'

export const Route = createFileRoute('/_app/family')({ component: Family })

function Family() {
  const { t } = useT()
  const family = useFamily()
  return (
    <>
      <PageHeader eyebrow={t('navFamily')} title="Your family" sub="Everyone covered through you, each listed once with the policies and benefits that cover them." />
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
          return policy ? <CoverLine key={c.policyId} person={person} policy={policy} cardNo={c.cardNo} /> : null
        })}
      </ul>
    </Card>
  )
}

/** One policy covering this person: its card, and the main benefits that apply to them. */
function CoverLine({ person, policy, cardNo }: { person: Person; policy: Policy; cardNo: string }) {
  const setPolicyId = useSession((s) => s.setPolicyId)
  const benefits = policy.plan.benefits.filter((b) => b.covered && !b.sublimitOf && appliesToPerson(b, person.relation))
  return (
    <li className="mp-tile list-none !py-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-ink">{policy.name}</p>
          <p className="text-[12.5px] text-mute">{policy.company ?? 'Personal'} · <span className="num font-mono">{cardNo}</span></p>
        </div>
        <Link to="/card" onClick={() => setPolicyId(policy.id)} className="mp-btn mp-btn--ghost mp-btn--sm" aria-label={`Show ${person.name}'s ${policy.name} card`}><CreditCard /></Link>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {benefits.map((b) => <Pill key={b.code} tone="info" plain>{b.name}{b.limit ? ` · ${money(b.limit)}` : ''}</Pill>)}
      </div>
    </li>
  )
}
