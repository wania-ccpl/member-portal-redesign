import { Link, createFileRoute } from '@tanstack/react-router'
import type { KeyboardEvent } from 'react'
import { z } from 'zod'
import { useClaims, useCurrentPolicy } from '@/api/queries'
import type { Claim, ClaimDocument, Me } from '@/api/types'
import { ClaimInfo } from '@/components/claims/claim-info'
import { DocumentModal } from '@/components/claims/document-modal'
import { useOpenItem } from '@/components/claims/use-open-item'
import { Icon } from '@/components/icon'
import { Stagger, StaggerItem } from '@/components/motion'
import { PageHero } from '@/components/page-hero'
import { PolicyPicker } from '@/components/policy-picker'
import { Sheet } from '@/components/sheet'
import { EmptyState, ErrorState, LoadingCards } from '@/components/states'
import { StatusPill } from '@/components/status-pill'
import { ST, isOpen } from '@/lib/claim-status'
import { RELATION_LABEL, date, money } from '@/lib/format'

const STATUSES = ['submitted', 'action_needed', 'under_review', 'decision', 'approved', 'rejected', 'paid'] as const

export const Route = createFileRoute('/_app/claims/')({
  staticData: { title: 'My Claims', tabbar: true },
  // In Progress / Completed tab and an optional status filter, in the URL so they survive a reload and can be shared
  validateSearch: z.object({
    tab: z.enum(['open', 'done']).default('open').catch('open'),
    status: z.enum(STATUSES).optional().catch(undefined),
  }),
  component: Screen,
})

const typeOf = (c: Claim) => (c.kind === 'reimbursement' ? c.claimType : 'Hospital pre-approval')
const personOf = (me: Me, c: Claim) => me.people.find((x) => x.id === c.patientId)

function Screen() {
  const { tab, status } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { policy, me, isPending, error, refetch } = useCurrentPolicy()
  const claims = useClaims(policy?.id)
  const sheet = useOpenItem<Claim>()
  const docs = useOpenItem<ClaimDocument>()

  const hero = (
    <PageHero
      title="My Claims"
      actions={<PolicyPicker menu />}
    />
  )

  // on a slow connection New Claim is there at once, before the list has loaded
  const newClaim = (
    <Link className="btn btn-primary mc-new" to="/claims/new" aria-label="New Claim">
      <Icon name="plus" /> New<span className="mc-new-w"> Claim</span>
    </Link>
  )

  let body
  if (error || claims.error) {
    body = (
      <div className="stack">
        <div className="mc-bar">{newClaim}</div>
        <ErrorState error={error ?? claims.error} onRetry={() => void (error ? refetch() : claims.refetch())} />
      </div>
    )
  } else if (isPending || !me || (policy && claims.isPending)) {
    body = (
      <div className="stack">
        <div className="mc-bar">{newClaim}</div>
        <LoadingCards />
      </div>
    )
  } else {
    const mine = claims.data ?? []
    const list = mine.filter((c) => (tab === 'open' ? isOpen(c) : !isOpen(c)) && (!status || c.status === status))
    const openCount = mine.filter(isOpen).length
    const setTab = (t: 'open' | 'done') => void navigate({ search: { tab: t }, replace: true })

    body = (
      <div className="stack">
        {/* tabs and New Claim share one row, so the first claim starts higher */}
        <div className="mc-bar">
          <div className="seg" role="tablist">
            <button role="tab" aria-selected={tab === 'open'} aria-pressed={tab === 'open'} onClick={() => setTab('open')}>
              In Progress ({openCount})
            </button>
            <button role="tab" aria-selected={tab === 'done'} aria-pressed={tab === 'done'} onClick={() => setTab('done')}>
              Completed ({mine.length - openCount})
            </button>
          </div>
          {newClaim}
          {status && (
            <button className="btn btn-ghost mc-filter" onClick={() => void navigate({ search: { tab }, replace: true })}>
              Filter: {ST[status].label} ×
            </button>
          )}
        </div>

        <div className="card flush mc-card">
          {list.length ? (
            <>
              <ClaimsTable list={list} me={me} onOpen={(claimNo) => void navigate({ to: '/claims/$claimNo', params: { claimNo } })} />
              <Stagger key={`${tab}-${status ?? ''}`} className="mc-list">
                {list.map((c) => (
                  <StaggerItem key={c.id}>
                    <ClaimCard claim={c} me={me} onOpen={() => sheet.show(c)} />
                  </StaggerItem>
                ))}
              </Stagger>
            </>
          ) : (
            <EmptyState card={false} icon="file" title={tab === 'open' ? 'No claims currently in progress' : 'No completed claims yet'}>
              <p className="small muted" style={{ marginTop: 6, maxWidth: 320 }}>
                {tab === 'open'
                  ? 'Submit an OPD or Hospitalization claim in just 2 minutes.'
                  : 'Your settled claims and reimbursement history will appear here.'}
              </p>
              <Link className="btn btn-primary" to="/claims/new" style={{ marginTop: 16 }}>
                <Icon name="plus" /> Submit a Claim
              </Link>
            </EmptyState>
          )}
        </div>

        {sheet.item && (
          <>
            <ClaimSheet claim={sheet.item} me={me} open={sheet.open} onClose={sheet.close} onOpenDoc={docs.show} />
            <DocumentModal claim={sheet.item} viewer={docs} />
          </>
        )}
      </div>
    )
  }

  return (
    <>
      {hero}
      {body}
    </>
  )
}

/** Laptop: the claims table (prototype .mc-table); a row opens the claim. */
function ClaimsTable({ list, me, onOpen }: { list: Claim[]; me: Me; onOpen: (claimNo: string) => void }) {
  return (
    <div className="mc-wrap">
      <table className="mc-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Name</th>
            <th>Claim no</th>
            <th>Relation</th>
            <th>Type</th>
            <th>Date</th>
            <th className="r">Claim amount</th>
            <th>Status</th>
            <th className="r">Action</th>
          </tr>
        </thead>
        <tbody>
          {list.map((c, k) => {
            const per = personOf(me, c)
            const needs = c.status === 'action_needed'
            return (
              <tr key={c.id} className={needs ? 'mc-needs' : undefined} onClick={() => onOpen(c.claimNo)}>
                <td className="mc-n" data-l="#">
                  {k + 1}.
                </td>
                <td data-l="Name">
                  <b>{per?.name}</b>
                </td>
                <td data-l="Claim no" className="mc-mono">
                  {c.claimNo}
                </td>
                <td data-l="Relation">{per && RELATION_LABEL[per.relation]}</td>
                <td data-l="Type">
                  {typeOf(c)}
                  <span className="mc-sub">{c.place}</span>
                </td>
                <td data-l="Date">{date(c.treatmentDate)}</td>
                <td data-l="Claim amount" className="r">
                  <b>{money(c.claimed)}</b>
                </td>
                <td data-l="Status">
                  <StatusPill status={c.status} />
                </td>
                <td className="r mc-act" onClick={(e) => e.stopPropagation()}>
                  {needs ? (
                    <Link className="btn btn-coral mc-btn" to="/claims/$claimNo" params={{ claimNo: c.claimNo }}>
                      <Icon name="upload" /> Send documents
                    </Link>
                  ) : (
                    <Link className="btn btn-secondary mc-btn" to="/claims/$claimNo" params={{ claimNo: c.claimNo }}>
                      View
                    </Link>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Phone: one card per claim (prototype .mcc); tapping it opens the details sheet. */
function ClaimCard({ claim: c, me, onOpen }: { claim: Claim; me: Me; onOpen: () => void }) {
  const per = personOf(me, c)
  const needs = c.status === 'action_needed'
  const paid = c.paid != null
  const n = c.documents.length
  const onKey = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
    e.preventDefault()
    onOpen()
  }
  return (
    <div className={needs ? 'mcc mcc-needs' : 'mcc'} role="button" tabIndex={0} onClick={onOpen} onKeyDown={onKey}>
      <div className="mcc-top">
        <span className="mc-mono">{c.claimNo}</span>
        <StatusPill status={c.status} />
      </div>
      <div className="mcc-mid">
        <div className="mcc-who">
          <div className="mcc-name">
            <b>{per?.name}</b>
            {per && <span className="mcc-rel">{RELATION_LABEL[per.relation]}</span>}
          </div>
          <span className="mcc-meta">
            {typeOf(c)} · {date(c.treatmentDate)}
          </span>
        </div>
        <div className="mcc-amt">
          <span>{paid ? 'Paid amount' : 'Claim amount'}</span>
          <b>{money(paid ? c.paid : c.claimed)}</b>
        </div>
      </div>
      <div className="mcc-foot">
        <span className="mcc-docs">
          <Icon name="file" size={16} /> {n} document{n === 1 ? '' : 's'}
        </span>
        {needs ? (
          <Link className="btn btn-coral mc-btn" to="/claims/$claimNo" params={{ claimNo: c.claimNo }} onClick={(e) => e.stopPropagation()}>
            <Icon name="upload" /> Send documents
          </Link>
        ) : (
          <span className="mcc-more">
            Details <Icon name="chev" size={16} />
          </span>
        )}
      </div>
    </div>
  )
}

interface ClaimSheetProps {
  claim: Claim
  me: Me
  open: boolean
  onClose: () => void
  onOpenDoc: (doc: ClaimDocument) => void
}

/** Prototype claimSheet(): the claim's details in a bottom sheet (phone). */
function ClaimSheet({ claim: c, me, open, onClose, onOpenDoc }: ClaimSheetProps) {
  const name = personOf(me, c)?.name ?? ''
  return (
    <Sheet
      open={open}
      onClose={onClose}
      label={`Claim details for ${name}`}
      title={
        <div style={{ minWidth: 0 }}>
          <b className="cs-name">{name}</b>
          <div className="cs-sub">
            <span className="mc-mono">{c.claimNo}</span>
            <StatusPill status={c.status} />
          </div>
        </div>
      }
    >
      <div className="cs-body">
        <ClaimInfo claim={c} me={me} onOpenDoc={onOpenDoc} />
      </div>
      <div className="cs-foot">
        {c.status === 'action_needed' ? (
          <Link className="btn btn-coral" to="/claims/$claimNo" params={{ claimNo: c.claimNo }}>
            <Icon name="upload" /> Send documents
          </Link>
        ) : (
          <Link className="btn btn-primary" to="/claims/$claimNo" params={{ claimNo: c.claimNo }}>
            See claim progress
          </Link>
        )}
      </div>
    </Sheet>
  )
}
