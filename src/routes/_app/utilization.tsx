import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useCurrentPolicy, useUtilization } from '@/api/queries'
import { DeskUtilization } from '@/components/home/util-desk'
import { UtilDetails } from '@/components/home/util-details'
import { PageHero } from '@/components/page-hero'
import { PolicyPicker } from '@/components/policy-picker'
import { EmptyState, ErrorState, LoadingCards } from '@/components/states'

export const Route = createFileRoute('/_app/utilization')({
  staticData: { title: 'Utilization', tabbar: true },
  component: Screen,
})

/**
 * Utilization: pick the policy, then every benefit of the member's plan with its aggregate (the family pool, or the
 * covered people's own limits added up) and each person who is on that benefit (maternity: the wife only), with
 * their own limit, what approved claims used and what is left. Figures come from ccpl-api's claim limits.
 * Every screen size gets the same layout (util-desk.tsx); on phones and tablets it stacks into one column.
 */
function Screen() {
  const current = useCurrentPolicy()
  const { me, policy } = current
  const util = useUtilization(policy?.id)
  // kept after closing so the sheet / pop-up can animate out with its content
  const [details, setDetails] = useState<{ personId: string; code: string; open: boolean } | null>(null)

  const error = current.error ?? util.error
  const pools = util.data ?? []
  const detailsPerson = details && me?.people.find((p) => p.id === details.personId)
  const detailsPool = details && pools.find((p) => p.code === details.code)

  return (
    <>
      {/* the policy switch sits beside the title (it wraps under it on a narrow phone) */}
      <PageHero title="Utilization" actions={<PolicyPicker menu />} />

      <div className="stack">
        {error ? (
          <ErrorState error={error} onRetry={() => void (current.error ? current.refetch() : util.refetch())} />
        ) : !me || !policy || util.isPending ? (
          <LoadingCards count={2} />
        ) : pools.length ? (
          <DeskUtilization
            key={policy.id}
            policy={policy}
            pools={pools}
            people={me.people}
            onPerson={(personId, code) => setDetails({ personId, code, open: true })}
          />
        ) : (
          <EmptyState title="No benefits with a limit on this policy" />
        )}
      </div>

      {detailsPerson && detailsPool && policy && (
        <UtilDetails
          person={detailsPerson}
          policy={policy}
          pool={detailsPool}
          open={details.open}
          onClose={() => setDetails((d) => d && { ...d, open: false })}
        />
      )}
    </>
  )
}
