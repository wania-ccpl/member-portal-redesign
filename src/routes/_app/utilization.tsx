import { Link, createFileRoute } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { useClaims, useCurrentPolicy, useUtilization } from '@/api/queries'
import type { Gender, Policy, UtilizationPerson, UtilizationPool } from '@/api/types'
import { FamilyAvatar } from '@/components/family-avatar'
import { UtilBar, percent } from '@/components/home/util-bar'
import { DeskUtilization, isMain } from '@/components/home/util-desk'
import { UtilDetails } from '@/components/home/util-details'
import { Icon } from '@/components/icon'
import { AnimatedNumber, EASE, Stagger, StaggerItem } from '@/components/motion'
import { PageHero } from '@/components/page-hero'
import { PolicyPicker } from '@/components/policy-picker'
import { EmptyState, ErrorState, LoadingCards } from '@/components/states'
import { isOpen } from '@/lib/claim-status'
import { RELATION_LABEL, age, date, displayName, money } from '@/lib/format'
import { useMediaQuery } from '@/lib/use-media-query'

export const Route = createFileRoute('/_app/utilization')({
  staticData: { title: 'Utilization', tabbar: true },
  component: Screen,
})

/**
 * Utilization: pick the policy, then every benefit of the member's plan with its aggregate (the family pool, or the
 * covered people's own limits added up) and each person who is on that benefit (maternity: the wife only), with
 * their own limit, what approved claims used and what is left. Figures come from ccpl-api's claim limits.
 */
function Screen() {
  const current = useCurrentPolicy()
  const { me, policy } = current
  const util = useUtilization(policy?.id)
  // kept after closing so the sheet / pop-up can animate out with its content
  const [details, setDetails] = useState<{ personId: string; code: string; open: boolean } | null>(null)
  // phones show one benefit at a time with arrows / swipe ("2 of 5"), instead of a long scroll or a chip row
  const phone = useMediaQuery('(max-width: 640px)')
  // laptops get their own layout (util-desk); phones and tablets keep the cards below
  const laptop = useMediaQuery('(min-width: 1024px)')
  const [picked, setPicked] = useState<string | null>(null)

  const error = current.error ?? util.error
  const pools = util.data ?? []
  const index = Math.max(0, pools.findIndex((p) => p.code === picked))
  const active = pools[index]
  const shown = phone && active ? [active] : pools
  const go = (step: number) => {
    if (pools.length) setPicked(pools[(index + step + pools.length) % pools.length]!.code)
  }
  const detailsPerson = details && me?.people.find((p) => p.id === details.personId)
  const detailsPool = details && pools.find((p) => p.code === details.code)

  return (
    <>
      {/* laptops: the policy switch sits beside the title; phones and tablets keep it on its own row below */}
      <PageHero title="Utilization" actions={laptop ? <PolicyPicker menu onChange={() => setPicked(null)} /> : undefined} />

      <div className="stack">
        {!laptop && <PolicyPicker onChange={() => setPicked(null)} />}

        {error ? (
          <ErrorState error={error} onRetry={() => void (current.error ? current.refetch() : util.refetch())} />
        ) : !me || !policy || util.isPending ? (
          <LoadingCards count={2} />
        ) : pools.length && laptop ? (
          <DeskUtilization
            key={policy.id}
            policy={policy}
            pools={pools}
            people={me.people}
            onPerson={(personId, code) => setDetails({ personId, code, open: true })}
          />
        ) : pools.length ? (
          <>
            <Summary policy={policy} pools={pools} />
            <CoverSplit policy={policy} pools={pools} />
            <Stagger key={`${policy.id}-${phone ? active?.code : 'all'}`} className="stack">
              {shown.map((pool) => (
                <StaggerItem key={pool.code} as="section">
                  <BenefitCard
                    pool={pool}
                    compact={phone}
                    nav={phone && pools.length > 1 ? { index, total: pools.length, go } : undefined}
                    personOf={(personId) => {
                      const x = me.people.find((p) => p.id === personId)
                      return { age: x?.dob ? age(x.dob) : null, gender: x?.gender ?? null }
                    }}
                    onPerson={(personId) => {
                      if (me.people.some((p) => p.id === personId)) setDetails({ personId, code: pool.code, open: true })
                    }}
                  />
                </StaggerItem>
              ))}
            </Stagger>
          </>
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

/** The pool for a kind of cover: its usual code first, else the first main benefit of that category. */
const poolOf = (policy: Policy, pools: UtilizationPool[], code: string, category: string) =>
  pools.find((p) => p.code === code) ??
  pools.find((p) => isMain(policy, p) && policy.benefits.find((b) => b.code === p.code)?.category === category)

/**
 * The four figures a member looks for first, as small boxes (laptop: one row; phone: two by two): hospital and OPD
 * cover left, claims in progress, and claims waiting on the member's documents (red when there are any).
 */
function Summary({ policy, pools }: { policy: Policy; pools: UtilizationPool[] }) {
  const claims = useClaims(policy.id)
  const hosp = poolOf(policy, pools, 'HOSP', 'ipd')
  const opd = poolOf(policy, pools, 'OPD', 'opd')
  const list = claims.data ?? []
  const inProgress = list.filter(isOpen).length
  const waiting = list.filter((c) => c.status === 'action_needed').length
  const count = (n: number) => (claims.isPending ? '…' : String(n))
  return (
    <div className="uz-kpis">
      {hosp && (
        <div className="uz-kpi">
          <span className="uz-kpi-ico t-blue" aria-hidden="true">
            <Icon name="bed" size={18} />
          </span>
          <span className="uz-kpi-l">Hospital cover left</span>
          <b className="uz-kpi-v">{money(hosp.balance)}</b>
          <span className="uz-kpi-s">of {money(hosp.limit)}</span>
        </div>
      )}
      {opd && (
        <div className="uz-kpi">
          <span className="uz-kpi-ico t-teal" aria-hidden="true">
            <Icon name="steth" size={18} />
          </span>
          <span className="uz-kpi-l">OPD left</span>
          <b className="uz-kpi-v">{money(opd.balance)}</b>
          <span className="uz-kpi-s">of {money(opd.limit)}</span>
        </div>
      )}
      <Link className="uz-kpi" to="/claims" search={{ tab: 'open' }}>
        <span className="uz-kpi-ico t-violet" aria-hidden="true">
          <Icon name="file" size={18} />
        </span>
        <span className="uz-kpi-l">Claims in progress</span>
        <b className="uz-kpi-v">{count(inProgress)}</b>
        <span className="uz-kpi-s">
          View claims <Icon name="chev" size={14} />
        </span>
      </Link>
      <Link
        className={`uz-kpi${waiting ? ' uz-kpi-alert' : ''}`}
        to="/claims"
        search={waiting ? { tab: 'open', status: 'action_needed' } : { tab: 'open' }}
      >
        <span className="uz-kpi-ico t-red" aria-hidden="true">
          <Icon name="upload" size={18} />
        </span>
        <span className="uz-kpi-l">Documents needed</span>
        <b className="uz-kpi-v">{count(waiting)}</b>
        <span className="uz-kpi-s">{waiting ? 'Send them to continue' : 'Nothing needed'}</span>
      </Link>
    </div>
  )
}

/** Colours for the cover split, in order: the palette's greens first, then amber and sand so neighbours stay apart. */
const SPLIT = ['var(--cc-teal)', 'var(--split-2)', 'var(--warn)', 'var(--split-4)', 'var(--split-6)', 'var(--subtle)']

/**
 * Where the year's cover went: one thin bar split by benefit (main benefits only, so nothing is counted twice) and a
 * short list with each benefit's amount. Plain CSS, no chart library.
 */
function CoverSplit({ policy, pools }: { policy: Policy; pools: UtilizationPool[] }) {
  const used = pools.filter((p) => isMain(policy, p) && p.used > 0).sort((a, b) => b.used - a.used)
  const total = used.reduce((sum, p) => sum + p.used, 0)
  const untouched = pools.filter((p) => isMain(policy, p) && p.used === 0).map((p) => p.name)
  return (
    <section className="card uz-split" aria-label="Where your cover went">
      <div className="sec-head">
        <h2>Where your cover went</h2>
        <span className="sec-meta">{total ? `${money(total)} used this year` : 'Nothing used yet'}</span>
      </div>
      {total ? (
        <>
          <div className="uz-split-bar" aria-hidden="true">
            {used.map((p, i) => (
              <i key={p.code} style={{ flexGrow: p.used, background: SPLIT[i % SPLIT.length] }} />
            ))}
          </div>
          <ul className="uz-split-list">
            {used.map((p, i) => (
              <li key={p.code}>
                <span className="uz-split-dot" style={{ background: SPLIT[i % SPLIT.length] }} aria-hidden="true" />
                <span className="uz-split-name">{p.name}</span>
                <b>{money(p.used)}</b>
                <span className="uz-split-pct">{Math.round((p.used / total) * 100)}%</span>
              </li>
            ))}
          </ul>
          {untouched.length > 0 && <p className="uz-split-rest">Not used yet: {untouched.join(', ')}</p>}
        </>
      ) : (
        <p className="uz-split-rest">Your full cover is available for this year.</p>
      )}
    </section>
  )
}

/** Colour of a usage level: calm under 70%, a warning to 90%, then danger. */
const tone = (pct: number) => (pct >= 90 ? 'uz-danger' : pct >= 70 ? 'uz-warn' : 'uz-ok')

/** Icon for the usual benefit types, matched on the benefit's name. */
function benefitIcon(name: string) {
  const n = name.toLowerCase()
  if (/maternity|delivery|cesarean|caesarean|natal/.test(n)) return 'users' as const
  if (/\bopd\b|out.?patient|consult/.test(n)) return 'steth' as const
  if (/major medical|critical/.test(n)) return 'shield' as const
  if (/hospital|in.?patient|\bipd\b|room/.test(n)) return 'bed' as const
  return 'wallet' as const
}

type PersonInfo = { age: number | null; gender: Gender | null }

/** Phones: which benefit of how many, and a way to step to the previous / next one. */
type Nav = { index: number; total: number; go: (step: number) => void }

/** A horizontal swipe of at least this many px moves to the previous / next benefit. */
const SWIPE_PX = 50

function BenefitCard({
  pool,
  compact = false,
  nav,
  personOf,
  onPerson,
}: {
  pool: UtilizationPool
  compact?: boolean
  nav?: Nav
  personOf: (personId: string) => PersonInfo
  onPerson: (personId: string) => void
}) {
  const pct = percent(pool.used, pool.limit)
  const basis = pool.basis === 'family' ? 'One limit shared by the family' : pool.limitLabel
  const start = useRef<{ x: number; y: number } | null>(null)

  return (
    <article
      className="card uz-card"
      onTouchStart={nav && ((e) => (start.current = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY }))}
      onTouchEnd={
        nav &&
        ((e) => {
          const s = start.current
          start.current = null
          if (!s) return
          const dx = e.changedTouches[0]!.clientX - s.x
          const dy = e.changedTouches[0]!.clientY - s.y
          // only a mostly sideways swipe; a vertical scroll stays a scroll
          if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) nav.go(dx < 0 ? 1 : -1)
        })
      }
    >
      {nav ? (
        <header className="uz-head uz-head-nav">
          <button className="uz-arrow" onClick={() => nav.go(-1)} aria-label="Previous benefit">
            <Icon name="back" />
          </button>
          <div className="uz-title uz-title-center" aria-live="polite">
            <h2>{pool.name}</h2>
            <span>
              {basis} · {nav.index + 1} of {nav.total}
            </span>
          </div>
          <button className="uz-arrow" onClick={() => nav.go(1)} aria-label="Next benefit">
            <Icon name="chev" />
          </button>
        </header>
      ) : (
        <header className="uz-head">
          <span className="uz-icon" aria-hidden="true">
            <Icon name={benefitIcon(pool.name)} />
          </span>
          <div className="uz-title">
            <h2>{pool.name}</h2>
            <span>{basis}</span>
          </div>
        </header>
      )}
      {nav && (
        <div className="uz-dots" aria-hidden="true">
          {Array.from({ length: nav.total }, (_, i) => (
            <span key={i} className={i === nav.index ? 'on' : undefined} />
          ))}
        </div>
      )}

      <div className="uz-summary">
        <Ring pct={pct} />
        <dl className="uz-stats">
          <div>
            <dt>{pool.basis === 'family' ? 'Family limit' : 'Total limit'}</dt>
            <dd>
              <AnimatedNumber value={pool.limit} />
            </dd>
          </div>
          <div>
            <dt>Used</dt>
            <dd>
              <AnimatedNumber value={pool.used} />
            </dd>
          </div>
          <div>
            <dt>Balance</dt>
            <dd className="uz-balance">
              <AnimatedNumber value={pool.balance} />
            </dd>
          </div>
        </dl>
      </div>

      <div className="uz-claims-line">
        <Icon name="file" />
        {pool.claims ? (
          <span>
            <b>{pool.claims}</b> approved claim{pool.claims === 1 ? '' : 's'} on this benefit
          </span>
        ) : (
          <span>No claims on this benefit yet</span>
        )}
      </div>

      <h3 className="uz-sub">
        Who is covered <span>{pool.people.length}</span>
      </h3>
      {/* phones: people scroll sideways on their own, so a swipe there moves through the people, not to the next benefit */}
      {compact ? (
        <ul className="uz-tiles" onTouchStart={(e) => e.stopPropagation()} onTouchEnd={(e) => e.stopPropagation()}>
          {pool.people.map((p) => (
            <PersonTile key={p.personId} p={p} info={personOf(p.personId)} onOpen={() => onPerson(p.personId)} />
          ))}
        </ul>
      ) : (
        <ul className="uz-people">
          {pool.people.map((p) => (
            <PersonCard key={p.personId} p={p} info={personOf(p.personId)} family={pool.basis === 'family'} onOpen={() => onPerson(p.personId)} />
          ))}
        </ul>
      )}
    </article>
  )
}

/** The aggregate's usage as a ring, the percentage in the middle. */
function Ring({ pct }: { pct: number }) {
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <div className={`uz-ring ${tone(pct)}`} role="img" aria-label={`${pct}% utilized`}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="uz-ring-track" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          className="uz-ring-fill"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct / 100) }}
          transition={{ duration: 0.9, ease: EASE }}
        />
      </svg>
      <div className="uz-ring-label">
        <b>{pct}%</b>
        <span>utilized</span>
      </div>
    </div>
  )
}

/** Phones: a covered person as a small tile (portrait, name, what is left, a thin bar); tap opens the details. */
function PersonTile({ p, info, onOpen }: { p: UtilizationPerson; info: PersonInfo; onOpen: () => void }) {
  const pct = percent(p.used, p.limit)
  const name = displayName(p.name)
  return (
    <li>
      <button className="uz-tile" onClick={onOpen} aria-label={`${name}: ${money(p.balance)} left of ${money(p.limit)}. View details`}>
        <span className="uz-tile-top">
          <FamilyAvatar relation={p.relation} gender={info.gender} age={info.age} size={36} />
          <span className="uz-tile-id">
            <b>{name}</b>
            <span>{RELATION_LABEL[p.relation]}</span>
          </span>
        </span>
        <span className="uz-tile-left">
          <b>{money(p.balance)}</b> left
        </span>
        <span className={`uz-bar ${tone(pct)}`}>
          <UtilBar pct={pct} style={{ marginTop: 0 }} />
        </span>
        <span className="uz-tile-meta">
          {pct}% used{p.claims ? ` · ${p.claims} claim${p.claims === 1 ? '' : 's'}` : ''}
        </span>
      </button>
    </li>
  )
}

/**
 * One covered person: their own limit, used and balance, how much of it is used, and their claims on the benefit.
 * On a shared family pool the percentage is of the shared family limit.
 */
function PersonCard({ p, info, family, onOpen }: { p: UtilizationPerson; info: PersonInfo; family: boolean; onOpen: () => void }) {
  const pct = percent(p.used, p.limit)
  const name = displayName(p.name)
  return (
    <li className="uz-person">
      <div className="uz-person-head">
        <FamilyAvatar relation={p.relation} gender={info.gender} age={info.age} size={48} />
        <div className="uz-person-id">
          <b title={name}>{name}</b>
          <span>
            {RELATION_LABEL[p.relation]}
            {info.age !== null ? ` · ${info.age} year${info.age === 1 ? "" : "s"}` : ''}
          </span>
        </div>
      </div>

      {/* the balance leads: it is what the person can still use */}
      <div className="uz-left">
        <b>{money(p.balance)}</b>
        <span>left of {money(p.limit)}</span>
      </div>

      <div className={`uz-bar ${tone(pct)}`}>
        <UtilBar pct={pct} style={{ marginTop: 0 }} />
        <div className="uz-bar-meta">
          <span>
            {money(p.used)} used · {pct}%{family ? ' of the family limit' : ''}
          </span>
        </div>
      </div>

      <div className="uz-person-foot">
        <span className="uz-claims">
          {p.claims ? `${p.claims} claim${p.claims === 1 ? '' : 's'}` : 'No claims yet'}
          {p.claims > 0 && p.lastClaimAt && <em><span className="uz-sep">, </span>last on {date(p.lastClaimAt)}</em>}
        </span>
        <button className="uz-more" onClick={onOpen} aria-label={`View details for ${name}`}>
          Details <Icon name="chev" />
        </button>
      </div>
    </li>
  )
}
