import { createFileRoute } from '@tanstack/react-router'
import { Fragment, type ReactNode } from 'react'
import type { Person } from '@/api/types'
import { useCurrentPolicy } from '@/api/queries'
import { ProfileCard } from '@/components/account/profile-card'
import { FamilyAvatar } from '@/components/family-avatar'
import { Icon } from '@/components/icon'
import { PageHero } from '@/components/page-hero'
import { PolicyPicker } from '@/components/policy-picker'
import { Stagger, StaggerItem } from '@/components/motion'
import { EmptyState, ErrorState, LoadingCards } from '@/components/states'
import { GENDER_LABEL, RELATION_LABEL, age, date, firstName } from '@/lib/format'
import '@/styles/account.css'

export const Route = createFileRoute('/_app/profile')({
  staticData: { title: 'Profile & Family' },
  component: Screen,
})

function KV({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="pf-kv">
      {rows.map(([k, v]) => (
        <Fragment key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </Fragment>
      ))}
    </dl>
  )
}

const depId = (personId: string) => `dep-${personId}`

/** Phone avatar row: open the dependent's row and bring it into view. */
function openDependent(personId: string) {
  const d = document.getElementById(depId(personId))
  if (!(d instanceof HTMLDetailsElement)) return
  d.open = true
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  d.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
  d.querySelector('summary')?.focus({ preventScroll: true })
}

/** Prototype V.profile (old-portal layout: details and dependents left, member card right; card first on phone). */
function Screen() {
  const { policy: p, me, isPending, error, refetch } = useCurrentPolicy()

  let body: ReactNode
  if (error) body = <ErrorState error={error} onRetry={() => void refetch()} />
  else if (isPending) body = <LoadingCards count={3} />
  else if (!me || !p) body = <EmptyState icon="card" title="No policies on your account." />
  else {
    const card = (x: Person) => x.cards.find((c) => c.policyId === p.id)?.cardNo
    const self = me.people.find((x) => x.relation === 'self')
    const deps = me.people.filter((x) => x.relation !== 'self' && x.cards.some((c) => c.policyId === p.id))
    body = (
      <div className="pf-grid">
        <ProfileCard me={me} policy={p} />

        <div className="stack pf-main">
          <div className="pf-pol">
            <PolicyPicker />
          </div>

          <section className="card">
            <h2 className="h3">Policy details</h2>
            <KV
              rows={[
                ['No. of dependents', deps.length],
                ['Plan code', p.plan],
                ['Member code', self && card(self)],
                ['Policy number', p.policyNo],
                ['Effective date', date(p.startDate)],
                ['Expiry date', date(p.endDate)],
              ]}
            />
          </section>

          <section className="stack" style={{ gap: 10 }}>
            <h2 className="h3">Dependents</h2>
            {deps.length ? (
              <>
                <div className="pf-avs">
                  {deps.map((x) => (
                    <button key={x.id} type="button" aria-controls={depId(x.id)} onClick={() => openDependent(x.id)}>
                      <FamilyAvatar relation={x.relation} gender={x.gender} age={age(x.dob)} size={44} />
                      <span>{firstName(x.name)}</span>
                    </button>
                  ))}
                </div>
                {/* keyed by policy so the rows come in again when the policy changes */}
                <Stagger key={p.id} className="stack">
                  {deps.map((x) => (
                    <StaggerItem key={x.id}>
                      <details className="card pf-dep acc-anim" id={depId(x.id)}>
                        <summary>
                          <FamilyAvatar relation={x.relation} gender={x.gender} age={age(x.dob)} size={44} />
                          <span className="pf-dep-who">
                            <b>{x.name}</b>
                            <span>
                              {RELATION_LABEL[x.relation]} · {age(x.dob)} {age(x.dob) === 1 ? 'year' : 'years'}
                            </span>
                          </span>
                          <Icon name="chevd" size={18} />
                        </summary>
                        <KV
                          rows={[
                            ['Relation', RELATION_LABEL[x.relation]],
                            ['Gender', GENDER_LABEL[x.gender]],
                            ['Date of birth', date(x.dob)],
                            ['Age', age(x.dob)],
                            ['Member code', card(x)],
                          ]}
                        />
                      </details>
                    </StaggerItem>
                  ))}
                </Stagger>
              </>
            ) : (
              <div className="card empty-state">No dependents on this policy.</div>
            )}
          </section>
        </div>
      </div>
    )
  }

  return (
    <>
      <PageHero eyebrow="Profile & Family" title="Profile" />
      {body}
    </>
  )
}
