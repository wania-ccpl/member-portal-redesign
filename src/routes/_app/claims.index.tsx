import { Link, createFileRoute } from '@tanstack/react-router'
import { AnimatePresence, LayoutGroup, animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { z } from 'zod'
import { useClaims, useCurrentPolicy } from '@/api/queries'
import type { Claim, Me } from '@/api/types'
import { FamilyAvatar } from '@/components/family-avatar'
import { type IconName, Icon } from '@/components/icon'
import { AnimatedNumber, Stagger, StaggerItem, dropdownMotion } from '@/components/motion'
import { PageHero } from '@/components/page-hero'
import { PolicyPicker } from '@/components/policy-picker'
import { EmptyState, ErrorState, LoadingCards } from '@/components/states'
import { StatusPill } from '@/components/status-pill'
import { ST, isOpen } from '@/lib/claim-status'
import { RELATION_LABEL, age, date, money } from '@/lib/format'
import { useMediaQuery } from '@/lib/use-media-query'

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
/** laptops colour IPD and OPD apart (desk.css .mc-kind) */
const kindOf = (type: string) => (type.startsWith('IPD') ? ' is-ipd' : type.startsWith('OPD') ? ' is-opd' : '')
const personOf = (me: Me, c: Claim) => me.people.find((x) => x.id === c.patientId)

function Screen() {
  const { tab, status } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { policy, me, isPending, error, refetch } = useCurrentPolicy()
  const claims = useClaims(policy?.id)
  // search the claims by name, date, type or amount
  const [q, setQ] = useState('')
  const [field, setField] = useState<Field>('all')
  const query = q.trim()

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
    const hits = mine.filter((c) => (!status || c.status === status) && matches(me, c, query, field))
    const inTab = (c: Claim) => (tab === 'open' ? isOpen(c) : !isOpen(c))
    const list = hits.filter(inTab)
    const elsewhere = hits.length - list.length
    const openCount = mine.filter(isOpen).length
    const setTab = (t: 'open' | 'done') => void navigate({ search: { tab: t }, replace: true })

    body = (
      <div className="stack">
        {/* tabs and New Claim share one row, so the first claim starts higher */}
        <div className="mc-bar">
          <ClaimTabs tab={tab} open={openCount} done={mine.length - openCount} onTab={setTab} />
          <ClaimSearch value={q} onChange={setQ} field={field} onField={setField} />
          {newClaim}
          {status && (
            <button className="btn btn-ghost mc-filter" onClick={() => void navigate({ search: { tab }, replace: true })}>
              Filter: {ST[status].label} ×
            </button>
          )}
        </div>

        {query && (
          <div className="mc-found" role="status">
            <span>
              <b>{list.length}</b> {list.length === 1 ? 'claim matches' : 'claims match'} “{query}”
              {field !== 'all' && <> in {FIELDS.find((x) => x.key === field)?.label.toLowerCase()}</>}
            </span>
            {elsewhere > 0 && (
              <button type="button" className="mc-found-go" onClick={() => setTab(tab === 'open' ? 'done' : 'open')}>
                {elsewhere} more in {tab === 'open' ? 'Completed' : 'In Progress'} <Icon name="chev" size={14} />
              </button>
            )}
            <button type="button" className="mc-found-clear" onClick={() => setQ('')}>
              Clear search
            </button>
          </div>
        )}

        <div className="card flush mc-card">
          {list.length ? (
            <>
              <ClaimsTable list={list} me={me} q={query} onOpen={(claimNo) => void navigate({ to: '/claims/$claimNo', params: { claimNo } })} />
              <Stagger key={`${tab}-${status ?? ''}`} className="mc-list">
                {list.map((c) => (
                  <StaggerItem key={c.id}>
                    <ClaimCard claim={c} me={me} onOpen={() => void navigate({ to: '/claims/$claimNo', params: { claimNo: c.claimNo } })} />
                  </StaggerItem>
                ))}
              </Stagger>
            </>
          ) : query ? (
            <EmptyState card={false} icon="search" title={`No claims match “${query}”`}>
              <p className="small muted" style={{ marginTop: 6, maxWidth: 340 }}>
                Try a name, a date like “Nov 2026”, a type like “OPD”, or an amount like “4200”.
              </p>
              <button type="button" className="btn btn-secondary" style={{ marginTop: 16 }} onClick={() => setQ('')}>
                Clear search
              </button>
            </EmptyState>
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

/** how far a phone claim card slides to uncover its action */
const SWIPE = 128

/** Laptop: the claims table (prototype .mc-table); a row opens the claim. */
function ClaimsTable({ list, me, q, onOpen }: { list: Claim[]; me: Me; q: string; onOpen: (claimNo: string) => void }) {
  const reduce = useReducedMotion()
  return (
    <div className="mc-wrap">
      <table className="mc-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Name</th>
            <th className="mc-th-no">Claim no</th>
            <th className="mc-th-rel">Relation</th>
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
              <motion.tr
                key={c.id}
                data-morph={`c-${c.claimNo}`}
                className={needs ? 'mc-needs' : undefined}
                onClick={() => onOpen(c.claimNo)}
                layout={reduce ? false : 'position'}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1], delay: reduce ? 0 : Math.min(k, 8) * 0.03 }}
              >
                <td className="mc-n" data-l="#">
                  {k + 1}.
                </td>
                <td data-l="Name">
                  {/* laptops: the person's portrait beside the name (hidden on tablets) */}
                  <span className="mc-who">
                    {per && (
                      <FamilyAvatar relation={per.relation} gender={per.gender} age={per.dob ? age(per.dob) : null} size={34} className="mc-av" />
                    )}
                    <span className="mc-who-text">
                      <b>
                        <Hl text={per?.name ?? ''} q={q} />
                      </b>
                      {per && <small className="mc-rel">{RELATION_LABEL[per.relation]}</small>}
                    </span>
                  </span>
                </td>
                <td data-l="Claim no" className="mc-mono mc-td-no">
                  {c.claimNo}
                </td>
                <td data-l="Relation">{per && RELATION_LABEL[per.relation]}</td>
                <td data-l="Type" title={`${typeOf(c)} · ${c.place}`}>
                  <span className={`mc-kind${kindOf(typeOf(c))}`}>
                    <Hl text={typeOf(c)} q={q} />
                  </span>
                  <span className="mc-sub">
                    <Hl text={c.place} q={q} />
                  </span>
                  {/* smaller laptops: the claim number moves here, under the type */}
                  <span className="mc-no-sub mc-mono">{c.claimNo}</span>
                </td>
                <td data-l="Date">
                  <Hl text={date(c.treatmentDate)} q={q} />
                </td>
                <td data-l="Claim amount" className="r">
                  <b>{q ? <Hl text={money(c.claimed)} q={q} /> : <AnimatedNumber value={c.claimed} duration={0.6} />}</b>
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
              </motion.tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Phones and small tablets (< 861px): one card per claim in place of the table; tapping it opens the claim, as a table
 * row does. Swiping it left uncovers its action (Send documents when the claim needs them, else View claim); swiping
 * back or tapping it covers the action again.
 */
function ClaimCard({ claim: c, me, onOpen }: { claim: Claim; me: Me; onOpen: () => void }) {
  const per = personOf(me, c)
  const needs = c.status === 'action_needed'
  const paid = c.paid != null
  const n = c.documents.length
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const [open, setOpen] = useState(false)
  // a drag ends with a click on the card: that click must not open the claim
  const dragged = useRef(false)
  const settle = (to: boolean) => {
    setOpen(to)
    animate(x, to ? -SWIPE : 0, reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 42 })
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
    e.preventDefault()
    onOpen()
  }
  return (
    <div className="mcc-swipe" data-morph={`c-${c.claimNo}`}>
      <button type="button" className={`mcc-swipe-act${needs ? ' is-needs' : ''}`} tabIndex={-1} aria-hidden={!open} onClick={onOpen}>
        <Icon name={needs ? 'upload' : 'file'} size={20} />
        {needs ? 'Send documents' : 'View claim'}
      </button>
      <motion.div
        className={needs ? 'mcc mcc-needs' : 'mcc'}
        role="button"
        tabIndex={0}
        style={{ x }}
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -SWIPE, right: 0 }}
        dragElastic={0.06}
        dragMomentum={false}
        onDragStart={() => {
          dragged.current = true
        }}
        onDragEnd={(_, info) => {
          settle(info.velocity.x < -300 ? true : info.velocity.x > 300 ? false : x.get() < -SWIPE / 2)
          setTimeout(() => {
            dragged.current = false
          }, 0)
        }}
        onClick={() => {
          if (dragged.current) return
          if (open) settle(false)
          else onOpen()
        }}
        onKeyDown={onKey}
      >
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
            <b>
              <AnimatedNumber value={(paid ? c.paid : c.claimed) ?? 0} duration={0.6} />
            </b>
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
      </motion.div>
    </div>
  )
}

/**
 * In Progress / Completed. Laptops: the chosen tab is a filled pill that slides across to the other tab, and each
 * count is a small badge (the brackets are hidden). Phones and tablets: the same buttons as before, text "(2)".
 */
function ClaimTabs({ tab, open, done, onTab }: { tab: 'open' | 'done'; open: number; done: number; onTab: (t: 'open' | 'done') => void }) {
  const group = useId()
  const reduce = useReducedMotion()
  const tabs = [
    { key: 'open' as const, label: 'In Progress', n: open },
    { key: 'done' as const, label: 'Completed', n: done },
  ]
  return (
    <LayoutGroup id={group}>
      <div className="seg mc-seg" role="tablist">
        {tabs.map((t) => {
          const on = tab === t.key
          return (
            <button key={t.key} role="tab" aria-selected={on} aria-pressed={on} onClick={() => onTab(t.key)}>
              {on && (
                <motion.span
                  layoutId="mc-seg-glide"
                  className="seg-glide"
                  aria-hidden="true"
                  transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38, mass: 0.9 }}
                />
              )}
              {t.label}{' '}
              <span className="seg-n">
                <span className="seg-p">(</span>
                {t.n}
                <span className="seg-p">)</span>
              </span>
            </button>
          )
        })}
      </div>
    </LayoutGroup>
  )
}

/** What a search looks in. */
type Field = 'all' | 'name' | 'date' | 'type' | 'amount'
/** short: the search box's hint on phones (under 768px), where the long one is cut off (2026-12-09) */
const FIELDS: { key: Field; label: string; hint: string; short: string; icon: IconName; eg: string }[] = [
  { key: 'all', label: 'Everything', hint: 'name, date, type or amount', short: 'Search claims', icon: 'search', eg: 'Name, date, type or amount' },
  { key: 'name', label: 'Name', hint: 'a name or relation, e.g. Ayesha', short: 'Name, e.g. Ayesha', icon: 'user', eg: 'e.g. Ayesha, or spouse' },
  { key: 'date', label: 'Date', hint: 'a date, e.g. 4 Nov or Nov 2026', short: 'Date, e.g. 4 Nov', icon: 'cal', eg: 'e.g. 4 Nov, or Nov 2026' },
  { key: 'type', label: 'Type', hint: 'a type or place, e.g. OPD', short: 'Type, e.g. OPD', icon: 'tag', eg: 'e.g. OPD, IPD or a hospital' },
  { key: 'amount', label: 'Amount', hint: 'an amount, e.g. 4200', short: 'Amount, e.g. 4200', icon: 'wallet', eg: 'e.g. 4200' },
]

/** The words a claim can be found by, for one field (or all of them). Amounts also without commas: 4,200 = 4200. */
function wordsOf(me: Me, c: Claim, field: Field): string {
  const per = personOf(me, c)
  const d = new Date(`${c.treatmentDate}T00:00:00`)
  const month = d.toLocaleString('en-GB', { month: 'long' })
  const name = [per?.name ?? '', per ? RELATION_LABEL[per.relation] : '']
  const when = [date(c.treatmentDate), c.treatmentDate, `${month} ${d.getFullYear()}`]
  const type = [typeOf(c), c.place]
  const amount = [money(c.claimed), String(c.claimed)]
  const pick: Record<Field, string[]> = {
    name,
    date: when,
    type,
    amount,
    all: [...name, ...when, ...type, ...amount, c.claimNo, ST[c.status].label],
  }
  return pick[field].join(' | ').toLowerCase()
}

/** Every word of the search must be found (so "ayesha nov" finds Ayesha's November claims). */
function matches(me: Me, c: Claim, q: string, field: Field) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const hay = wordsOf(me, c, field)
  return words.every((w) => hay.includes(w) || (/^[\d,]+$/.test(w) && hay.includes(w.replace(/,/g, ''))))
}

/** The text with each searched word marked. */
function Hl({ text, q }: { text: string; q: string }): ReactNode {
  const words = q.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!words.length || !text) return text
  const parts = text.split(new RegExp(`(${words.join('|')})`, 'gi'))
  return parts.map((p, i) => (i % 2 ? <mark key={i} className="mc-hl">{p}</mark> : p))
}

/**
 * Laptops: one search box with a small "search in" menu (everything, name, date, type, amount). "/" jumps to it from
 * anywhere on the page, Escape clears it.
 */
function ClaimSearch({ value, onChange, field, onField }: { value: string; onChange: (v: string) => void; field: Field; onField: (f: Field) => void }) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key !== '/' || el.closest('input, textarea, select, [contenteditable="true"]')) return
      e.preventDefault()
      input.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  const phone = useMediaQuery('(max-width: 767px)')
  const f = FIELDS.find((x) => x.key === field)!
  return (
    <div className={`mc-search${value ? ' has-text' : ''}`} role="search">
      <Icon name="search" size={18} className="mc-search-ico" />
      <input
        ref={input}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault()
            onChange('')
          }
        }}
        placeholder={phone ? f.short : `Search by ${f.hint}`}
        aria-label="Search claims"
      />
      {value ? (
        <button type="button" className="mc-search-x" onClick={() => (onChange(''), input.current?.focus())} aria-label="Clear search">
          <Icon name="x" size={14} />
        </button>
      ) : (
        <kbd className="mc-search-kbd" aria-hidden="true">
          /
        </kbd>
      )}
      <FieldMenu field={field} onField={onField} />
    </div>
  )
}

/** "Search in": a pill that opens a small card of choices (arrows, Home/End, Enter, Escape; a click outside closes it). */
function FieldMenu({ field, onField }: { field: Field; onField: (f: Field) => void }) {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const id = useId()
  const cur = FIELDS.find((x) => x.key === field)!

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])
  useEffect(() => {
    if (open) list.current?.focus()
  }, [open])

  const show = () => {
    setAt(Math.max(0, FIELDS.findIndex((x) => x.key === field)))
    setOpen(true)
  }
  const close = () => {
    setOpen(false)
    trigger.current?.focus()
  }
  const choose = (k: Field) => {
    onField(k)
    close()
  }
  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = FIELDS.length - 1
    const go: Record<string, number> = { ArrowDown: Math.min(last, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: last }
    if (e.key in go) {
      e.preventDefault()
      setAt(go[e.key]!)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(FIELDS[at]!.key)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close()
    } else if (e.key === 'Tab') setOpen(false)
  }

  return (
    <div className="mc-in" ref={box}>
      <button
        ref={trigger}
        type="button"
        className={`mc-in-btn${open ? ' is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Search in: ${cur.label}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !open) {
            e.preventDefault()
            show()
          }
        }}
      >
        <Icon name={cur.icon} size={15} />
        <span>{cur.key === 'all' ? 'Everything' : cur.label}</span>
        <Icon name="chevd" size={14} className="mc-in-chev" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="mc-in-pop" {...dropdownMotion}>
            <span className="mc-in-h">Search in</span>
            <ul
              ref={list}
              role="listbox"
              tabIndex={-1}
              aria-label="Search in"
              aria-activedescendant={`${id}-${FIELDS[at]!.key}`}
              onKeyDown={onListKey}
            >
              {FIELDS.map((x, i) => (
                <li
                  key={x.key}
                  id={`${id}-${x.key}`}
                  role="option"
                  aria-selected={x.key === field}
                  className={`mc-in-opt${i === at ? ' is-at' : ''}`}
                  onPointerEnter={() => setAt(i)}
                  onClick={() => choose(x.key)}
                >
                  <span className="mc-in-ico">
                    <Icon name={x.icon} size={16} />
                  </span>
                  <span className="mc-in-text">
                    <b>{x.label}</b>
                    <small>{x.eg}</small>
                  </span>
                  {x.key === field && <Icon name="tick" size={16} className="mc-in-tick" />}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
