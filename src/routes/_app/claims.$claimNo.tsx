import { Link, createFileRoute } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ApiError } from '@/api/errors'
import { useClaim, useMe } from '@/api/queries'
import type { Claim, ClaimDocument, Me } from '@/api/types'
import { BackLink } from '@/components/back-link'
import { ClaimInfo } from '@/components/claims/claim-info'
import { flowSteps } from '@/components/claims/claim-logic'
import { DocumentModal } from '@/components/claims/document-modal'
import { MissingDocuments } from '@/components/claims/missing-documents'
import { useOpenItem } from '@/components/claims/use-open-item'
import { Icon } from '@/components/icon'
import { AnimatedNumber, EASE, Stagger, StaggerItem } from '@/components/motion'
import { ErrorState, LoadingCards } from '@/components/states'
import { StatusPill } from '@/components/status-pill'
import { ST, isOpen } from '@/lib/claim-status'
import { date } from '@/lib/format'
import { BRAND } from '@/lib/whitelabel'

export const Route = createFileRoute('/_app/claims/$claimNo')({
  staticData: { title: (p) => p.claimNo ?? 'Claim Detail', back: false },
  component: Screen,
})

function Screen() {
  const { claimNo } = Route.useParams()
  const claim = useClaim(claimNo)
  const me = useMe()
  const c = claim.data

  let body
  if (claim.error && !c) {
    body =
      claim.error instanceof ApiError && claim.error.status === 404 ? (
        <div className="card empty-state">Claim not found.</div>
      ) : (
        <ErrorState error={claim.error} onRetry={() => void claim.refetch()} />
      )
  } else if (me.error) {
    body = <ErrorState error={me.error} onRetry={() => void me.refetch()} />
  } else if (!c || !me.data) {
    body = <LoadingCards />
  } else {
    body = <ClaimView claim={c} me={me.data} />
  }

  return (
    <>
      {/* back to the tab this claim is listed under */}
      <BackLink to="/claims" search={c ? { tab: isOpen(c) ? 'open' : 'done' } : undefined}>
        Back to claims
      </BackLink>
      <div className="stack" style={{ marginTop: 12 }}>
        {body}
      </div>
    </>
  )
}

const reveal = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.16 } },
}

function ClaimView({ claim: c, me }: { claim: Claim; me: Me }) {
  const docs = useOpenItem<ClaimDocument>()
  const p = me.people.find((x) => x.id === c.patientId)
  const pre = c.kind === 'preauth'
  const open = isOpen(c)

  return (
    <>
      {/* Claim header card (the claim row that opened it grows into it: lib/view-transitions) */}
      <section className="card" data-morph={`c-${c.claimNo}`}>
        <div className="row between wrap" style={{ alignItems: 'flex-start' }}>
          <div>
            <span className="eyebrow">
              {pre ? 'Hospital Pre-Authorisation' : 'Reimbursement Claim'} · {c.claimNo}
            </span>
            <h1 className="h2" style={{ marginTop: 4, fontSize: 24 }}>
              {c.claimType} for {p?.name}
            </h1>
            <p className="sub" style={{ marginTop: 4 }}>
              {c.place} · Submitted {date(c.submittedAt)} · Claimed <AnimatedNumber value={c.claimed} duration={0.6} />
            </p>
          </div>
          <div>
            <StatusPill status={c.status} />
          </div>
        </div>

        {/* Workflow timeline: horizontal on every screen; steps this claim skips are left out */}
        <Stagger key={c.status} className="claim-flow-desktop">
          {flowSteps(c).map(({ status, state, at }) => {
            const warn = status === 'action_needed' && state === 'cur' ? ' warn' : ''
            const danger = status === 'rejected' && state === 'cur' ? ' danger' : ''
            return (
              <StaggerItem key={status} className={`cf-step ${state}${warn}${danger}`}>
                <div className="cf-node" aria-current={state === 'cur' ? 'step' : undefined}>
                  <Icon name={ST[status].icon} />
                </div>
                <div className="cf-label">{ST[status].label}</div>
                <div className="cf-date">{state === 'todo' ? 'Upcoming' : date(at)}</div>
              </StaggerItem>
            )
          })}
        </Stagger>
      </section>

      {/* Claim details: collapsible; open claims use the old-portal View layout */}
      <details className="card cd-card">
        <summary className="cd-sum">
          <span className="h3">Claim details</span>
          <Icon name="chevd" size={18} className="cd-chev" />
        </summary>
        <ClaimInfo claim={c} me={me} onOpenDoc={docs.show} />
      </details>

      <AnimatePresence initial={false}>
        {c.status === 'action_needed' && (
          <motion.div key="missing" {...reveal}>
            <MissingDocuments claim={c} />
          </motion.div>
        )}
      </AnimatePresence>

      {pre && c.status === 'approved' && c.letter && (
        <section className="card row between wrap" style={{ background: 'var(--success-soft)', borderColor: 'var(--success-line)' }}>
          <div>
            <b style={{ fontSize: 16, color: 'var(--success-ink)' }}>Pre-Authorisation Approval Letter Ready</b>
            <p className="small" style={{ color: 'var(--success-ink)' }}>
              Show this letter at {c.place} for cashless admission.
            </p>
          </div>
          <Link className="btn btn-primary" to="/letter/$claimNo" params={{ claimNo: c.claimNo }}>
            <Icon name="file" /> View Approval Letter
          </Link>
        </section>
      )}

      {c.status === 'rejected' && (
        <div className="card" style={{ background: 'var(--danger-soft)', borderColor: 'var(--danger-line)', color: 'var(--danger-ink)' }}>
          {c.rejectionReason ? (
            <>
              <b>Reason for claim rejection:</b> {c.rejectionReason}
            </>
          ) : (
            <>
              <b>This claim was not approved.</b> Please contact {BRAND.name} for the reason.
            </>
          )}
        </div>
      )}

      {/* Claim documents on file */}
      {!open && (
        <section className="card">
          <div className="row between">
            <h2 className="h3">Documents on File</h2>
            <span className="small muted">{c.documents.length} uploaded</span>
          </div>
          <Stagger className="docgrid">
            {c.documents.map((d) => (
              <StaggerItem key={d.id}>
                <button type="button" className="docitem" style={{ width: '100%', font: 'inherit', textAlign: 'left' }} onClick={() => docs.show(d)} aria-label={`Open ${d.name}`}>
                  <Icon name="file" size={18} style={{ color: 'var(--brand)', flexShrink: 0 }} />
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</div>
                    <span className="small muted">{d.tag}</span>
                  </div>
                  <Icon name="eye" size={16} style={{ color: 'var(--brand)', flexShrink: 0 }} />
                </button>
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      <DocumentModal claim={c} viewer={docs} />
    </>
  )
}
