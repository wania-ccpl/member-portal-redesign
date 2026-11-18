/* Pieces shared by several member screens: claim rows, the per-policy page gate, people lookups. */
import { Link } from '@tanstack/react-router'
import { ChevronRight, FileText, Stethoscope } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { messageOf, type Claim, type Person, type Policy } from '@/api'
import { useCurrentPolicy, useFamily } from '@/api/queries'
import { ErrorState, LoadingCards, StatusPill } from '@/components/ui'
import { dayMonth, money } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { useSession } from '@/store/session'

export function usePeople() {
  const { data } = useFamily()
  return useMemo(() => new Map<string, Person>((data ?? []).map((p) => [p.id, p])), [data])
}

/** Renders a per-policy screen once the chosen policy is known. */
export function WithPolicy({ children }: { children: (policy: Policy) => ReactNode }) {
  const { policy, isLoading } = useCurrentPolicy()
  if (isLoading) return <LoadingCards />
  if (!policy) return <ErrorState message="We couldn't find a policy on your account. Please contact Crescent Care." />
  return <>{children(policy)}</>
}

/** "Group Health Takaful · Northwind Textiles", "Personal Health Plan · just you" */
export function policyLabel(p: Policy): string {
  return `${p.name} · ${p.company ?? 'Personal'}`
}

/**
 * Pick which policy a screen shows. One CNIC can be on several policies (an employer's group policy and
 * one bought personally, say); a member with only one never sees this.
 */
export function PolicyPicker() {
  const { policy, policies } = useCurrentPolicy()
  const setPolicyId = useSession((s) => s.setPolicyId)
  if (policies.length < 2 || !policy) return null
  return (
    <label className="flex w-full min-w-0 items-center gap-2 text-[13.5px] text-mute sm:w-auto">
      <span className="hidden sm:inline">Policy</span>
      {/* Full width on phones (a select is as wide as its longest option otherwise), its own width above. */}
      <select className="mp-field min-w-0 flex-1 truncate !pe-9 font-medium sm:max-w-[420px] sm:flex-none" value={policy.id} onChange={(e) => setPolicyId(e.target.value)} aria-label="Choose a policy">
        {policies.map((p) => <option key={p.id} value={p.id}>{policyLabel(p)}</option>)}
      </select>
    </label>
  )
}

/** "Covers you and 4 family members" / "Covers only you"; short: "You and 4 family members" / "Only you" */
export function CoverTypeNote({ policy, short }: { policy: Policy; short?: boolean }) {
  const family = useFamily().data ?? []
  const others = family.filter((f) => f.relation !== 'self' && f.cover.some((c) => c.policyId === policy.id)).length
  if (policy.coverType === 'self' || others === 0) return <>{short ? 'Only you' : 'Covers only you'}</>
  return <>{short ? 'You and' : 'Covers you and'} {others} family member{others === 1 ? '' : 's'}</>
}

export function QueryError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return <ErrorState message={messageOf(error)} onRetry={onRetry} />
}

/** One claim as a tappable row: patient, what for, amount, status. */
export function ClaimRow({ claim, showPolicy }: { claim: Claim; showPolicy?: string }) {
  const people = usePeople()
  const { t } = useT()
  const patient = people.get(claim.patientId)
  const amount = claim.paid ?? claim.approved ?? claim.claimed
  return (
    <Link to="/claims/$claimId" params={{ claimId: claim.id }} className="flex items-center gap-3 px-4 py-3.5 !no-underline transition-colors hover:bg-surface-2 sm:px-5">
      <span className={`grid size-10 flex-none place-items-center rounded-full ${claim.kind === 'preauth' ? 'bg-teal-soft text-teal-ink' : 'bg-track text-link'}`}>
        {claim.kind === 'preauth' ? <Stethoscope className="size-5" /> : <FileText className="size-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-ink">
          {patient?.name ?? 'Family member'}
          <span className="font-normal text-mute"> · {patient ? t(`rel_${patient.relation}`) : ''}</span>
        </span>
        <span className="block truncate text-[13.5px] text-mute">
          {claim.kind === 'preauth' ? 'Hospital pre-approval' : claim.claimType} · {claim.hospital} · {dayMonth(claim.treatmentFrom)}
          {showPolicy ? ` · ${showPolicy}` : ''}
        </span>
      </span>
      <span className="flex flex-none flex-col items-end gap-1">
        <span className="mp-amount num text-[15px]">{money(amount)}</span>
        <StatusPill status={claim.status} />
      </span>
      <ChevronRight className="size-5 flex-none text-faint rtl:rotate-180" />
    </Link>
  )
}
