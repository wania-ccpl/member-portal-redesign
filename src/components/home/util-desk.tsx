/*
  Utilization on every screen size (phones and tablets stack it into one column: util-desk.css, the end).
  Written for a member, not an analyst: it leads with what is still available, in a sentence, and every block
  answers one question in plain words.
    how much can I still use?            the cover left, a ring, and when the cover renews
    is anything waiting on me?           documents needed / claims being processed, with a button
    whose cover?                         the family as avatars; picking one changes everything below to that person
    which benefit?                       a tile per benefit: icon, what is left, a bar, a status
    what does it cover, who used it?     the picked tile opens a panel: what it covers and what to do next, the
                                         people on it (Details opens the existing pop-up), and its claims
  Everything comes from the data the page already loads, so no extra request.
*/
import { Link } from '@tanstack/react-router'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react'
import { useClaims } from '@/api/queries'
import type { Benefit, Person, Policy, UtilizationPerson, UtilizationPool } from '@/api/types'
import { FamilyAvatar } from '@/components/family-avatar'
import { Art, type ArtName } from '@/components/home/guest-art'
import { percent } from '@/components/home/util-bar'
import { Icon } from '@/components/icon'
import { AnimatedNumber, EASE, dropdownMotion } from '@/components/motion'
import { isOpen } from '@/lib/claim-status'
import { RELATION_LABEL, age, date, displayName, money } from '@/lib/format'
import { useMediaQuery } from '@/lib/use-media-query'
import '@/styles/util-desk.css'

/** A main benefit (not a sub-limit inside another one), so totals never count the same money twice. */
export const isMain = (policy: Policy, pool: UtilizationPool) => !policy.benefits.find((b) => b.code === pool.code)?.sublimitOf

/** At or above this share used, a benefit is shown in red as nearly used up. */
const NEARLY = 80

/** The half ring: BARS rounded bars, evenly spaced from the left end (180°) to the right end (0°), radius 90. */
const BARS = 25
const RING = Array.from({ length: BARS }, (_, i) => {
  const deg = 180 - (i * 180) / (BARS - 1)
  const rad = (deg * Math.PI) / 180
  return `translate(${(110 + 90 * Math.cos(rad)).toFixed(2)} ${(110 - 90 * Math.sin(rad)).toFixed(2)}) rotate(${(-deg).toFixed(2)})`
})

const first = (name: string) => displayName(name).split(' ')[0]!

/** One soft spring for everything that moves on this page. */
const SPRING = { type: 'spring', stiffness: 480, damping: 38, mass: 0.9 } as const

/** The highlight behind the chosen person: one pill that glides from chip to chip. */
function Glide() {
  const reduce = useReducedMotion()
  return <motion.span layoutId="uzd-chip-glide" className="uzd-chip-glide" aria-hidden="true" transition={reduce ? { duration: 0 } : SPRING} />
}

/** One benefit as the picked person (or the whole family) sees it. */
type View = {
  pool: UtilizationPool
  benefit?: Benefit
  /** the limit, what was used of it and what is left (a shared limit: the whole family's) */
  limit: number
  used: number
  left: number
  /** what the picked person used themself; null for everyone */
  mine: number | null
  shared: boolean
}

function viewOf(policy: Policy, pool: UtilizationPool, personId: string | null): View | null {
  const benefit = policy.benefits.find((b) => b.code === pool.code)
  const shared = pool.basis === 'family'
  if (!personId) return { pool, benefit, limit: pool.limit, used: pool.used, left: pool.balance, mine: null, shared }
  const p = pool.people.find((x) => x.personId === personId)
  if (!p) return null
  // a shared family limit: the limit and what is left are the family's; mine is this person's part of it
  return shared
    ? { pool, benefit, limit: pool.limit, used: pool.used, left: pool.balance, mine: p.used, shared }
    : { pool, benefit, limit: p.limit, used: p.used, left: p.balance, mine: p.used, shared }
}

/** The illustration for a benefit, by its category and name (same flat style as the Home tiles). */
function artOf(view: View): ArtName {
  const n = view.pool.name.toLowerCase()
  if (view.benefit?.category === 'mat' || /maternity|natal|delivery/.test(n)) return 'maternity'
  if (/ambulance/.test(n)) return 'emergency'
  if (/dental|teeth/.test(n)) return 'dental'
  if (/optical|lens|eye/.test(n)) return 'optical'
  if (/critical|major medical/.test(n)) return 'critical'
  if (view.benefit?.category === 'opd' || /\bopd\b|out.?patient/.test(n)) return 'opd'
  // hospital cover: the parents' own, the family's, or a bed for the rest (room and board, before and after a stay)
  if (/parent/.test(n)) return 'ipd-parents'
  if (/room|board|before|after/.test(n)) return 'bed'
  if (view.benefit?.category === 'ipd' || /hospital/.test(n)) return view.shared || /family/.test(n) ? 'ipd-family' : 'bed'
  return 'cover'
}

/** What the benefit pays for, in one plain sentence. */
function coversOf(view: View): string {
  const n = view.pool.name.toLowerCase()
  if (/ambulance/.test(n)) return 'An ambulance to take you to hospital in an emergency.'
  if (/critical/.test(n)) return 'Treatment for serious illnesses named in your policy, such as cancer, heart attack or stroke.'
  if (/dental/.test(n)) return 'Dental check-ups and treatment.'
  if (/optical|lens/.test(n)) return 'Eye tests, glasses and lenses.'
  if (/room/.test(n)) return 'Your room charges while you are admitted in hospital.'
  switch (view.benefit?.category) {
    case 'opd':
      return 'Doctor visits, medicines and tests when you go home the same day.'
    case 'ipd':
      return 'Hospital stays: your room, surgery, doctors and medicines while you are admitted.'
    case 'mat':
      return 'Pregnancy check-ups, delivery (normal or C-section) and care after birth.'
    default:
      return 'Covered as your policy describes.'
  }
}

/** The next step a member would take for this kind of benefit. */
function actionsOf(view: View) {
  const cat = view.benefit?.category
  if (cat === 'opd')
    return [
      { label: 'Claim back a payment', to: '/claims/new' as const, search: { kind: 'reimbursement' as const }, primary: true },
      { label: 'Find a clinic', to: '/hospitals' as const, search: { filter: 'OPD' as const } },
    ]
  if (cat === 'ipd' || cat === 'mat')
    return [
      { label: 'Find a panel hospital', to: '/hospitals' as const, search: { filter: 'IPD' as const }, primary: true },
      { label: 'Get approval before admission', to: '/claims/new' as const, search: { kind: 'preauth' as const } },
    ]
  return [{ label: 'Make a claim', to: '/claims/new' as const, search: {}, primary: true }]
}

export function DeskUtilization({
  policy,
  pools,
  people,
  onPerson,
}: {
  policy: Policy
  pools: UtilizationPool[]
  people: Person[]
  onPerson: (personId: string, code: string) => void
}) {
  // the people on at least one benefit, in the order of the member's family
  const onCover = people.filter((x) => pools.some((p) => p.people.some((q) => q.personId === x.id)))
  const [who, setWho] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const person = onCover.find((x) => x.id === who) ?? null

  const views = pools.map((p) => viewOf(policy, p, person?.id ?? null)).filter((v): v is View => !!v)
  const open = views.find((v) => v.pool.code === picked) ?? views[0]
  const main = views.filter((v) => isMain(policy, v.pool))
  const limit = main.reduce((s, v) => s + v.limit, 0)
  const left = main.reduce((s, v) => s + v.left, 0)
  const mine = main.reduce((s, v) => s + (v.mine ?? v.used), 0)
  const sharesAny = !!person && main.some((v) => v.shared)
  const solo = onCover.length <= 1
  // phones: the family is a dropdown instead of a row of pills that scrolls sideways
  const phone = useMediaQuery('(max-width: 767px)')

  return (
    <div className="uzd">
      <div className="uzd-top">
        <Hero policy={policy} person={person} limit={limit} left={left} used={mine} shares={sharesAny} solo={solo} benefits={main.length} />
        <Attention policyId={policy.id} />
      </div>

      {onCover.length > 1 && (
        <section className="uzd-who" aria-labelledby="uzd-who-h">
          <h2 id="uzd-who-h" className="uzd-h">
            Whose cover?
          </h2>
          {phone ? (
            <WhoMenu people={onCover} person={person} onPick={setWho} />
          ) : (
          <LayoutGroup id="uzd-chips">
          <div className="uzd-chips" role="radiogroup" aria-label="Show the cover of">
            <button type="button" role="radio" aria-checked={!person} className={`uzd-chip${!person ? ' is-on' : ''}`} onClick={() => setWho(null)}>
              {!person && <Glide />}
              <span className="uzd-chip-fam" aria-hidden="true">
                <Icon name="users" size={18} />
              </span>
              <span className="uzd-chip-text">
                <b>Everyone</b>
                <small>{onCover.length} people</small>
              </span>
            </button>
            {onCover.map((x) => (
              <button
                key={x.id}
                type="button"
                role="radio"
                aria-checked={person?.id === x.id}
                className={`uzd-chip${person?.id === x.id ? ' is-on' : ''}`}
                onClick={() => setWho(x.id)}
              >
                {person?.id === x.id && <Glide />}
                <FamilyAvatar relation={x.relation} gender={x.gender} age={x.dob ? age(x.dob) : null} size={36} />
                <span className="uzd-chip-text">
                  <b>{first(x.name)}</b>
                  <small>{RELATION_LABEL[x.relation]}</small>
                </span>
              </button>
            ))}
          </div>
          </LayoutGroup>
          )}
        </section>
      )}

      <section aria-labelledby="uzd-ben-h">
        <div className="uzd-h-row">
          <h2 id="uzd-ben-h" className="uzd-h">
            {person ? `${first(person.name)}'s benefits` : 'Your benefits'}
          </h2>
          <span className="uzd-hint">Pick one to see what it covers and who used it</span>
        </div>
        <div className="uzd-tiles" role="radiogroup" aria-label="Choose a benefit">
          <AnimatePresence mode="popLayout" initial={false}>
          {views.map((v) => (
            <Tile key={v.pool.code} view={v} policy={policy} who={person ? first(person.name) : null} solo={solo} on={v.pool.code === open?.pool.code} onPick={() => setPicked(v.pool.code)} />
          ))}
          </AnimatePresence>
        </div>
      </section>

      <AnimatePresence mode="wait" initial={false}>
        {open && (
          <Panel
            key={`${open.pool.code}-${person?.id ?? 'all'}`}
            view={open}
            people={people}
            personId={person?.id ?? null}
            onPerson={(id) => onPerson(id, open.pool.code)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/**
 * Phones: "Whose cover?" as a dropdown. The button shows who is picked (avatar, name, relation); it opens a card with
 * Everyone and each person. Arrows, Home/End, Enter and Escape work; a tap outside closes it.
 */
function WhoMenu({ people, person, onPick }: { people: Person[]; person: Person | null; onPick: (id: string | null) => void }) {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const id = useId()
  // Everyone first, then the family
  const options: (Person | null)[] = [null, ...people]
  const current = options.findIndex((x) => x?.id === person?.id)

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
    setAt(Math.max(0, current))
    setOpen(true)
  }
  const close = () => {
    setOpen(false)
    trigger.current?.focus()
  }
  const choose = (i: number) => {
    onPick(options[i]?.id ?? null)
    close()
  }
  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1
    const go: Record<string, number> = { ArrowDown: Math.min(last, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: last }
    if (e.key in go) {
      e.preventDefault()
      setAt(go[e.key]!)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(at)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      close()
    } else if (e.key === 'Tab') setOpen(false)
  }

  const face = (x: Person | null) =>
    x ? (
      <FamilyAvatar relation={x.relation} gender={x.gender} age={x.dob ? age(x.dob) : null} size={36} />
    ) : (
      <span className="uzd-chip-fam" aria-hidden="true">
        <Icon name="users" size={18} />
      </span>
    )
  const words = (x: Person | null) => (
    <span className="uzd-chip-text">
      <b>{x ? first(x.name) : 'Everyone'}</b>
      <small>{x ? RELATION_LABEL[x.relation] : `${people.length} people`}</small>
    </span>
  )

  return (
    <div className="uzd-dd" ref={box}>
      <button
        ref={trigger}
        type="button"
        className={`uzd-dd-btn${open ? ' is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`uzd-who-h ${id}-v`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !open) {
            e.preventDefault()
            show()
          }
        }}
      >
        {face(person)}
        <span id={`${id}-v`} className="uzd-dd-val">
          {words(person)}
        </span>
        <Icon name="chevd" size={18} className="uzd-dd-chev" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="uzd-dd-pop" {...dropdownMotion}>
            <ul
              ref={list}
              role="listbox"
              tabIndex={-1}
              aria-labelledby="uzd-who-h"
              aria-activedescendant={`${id}-${at}`}
              onKeyDown={onListKey}
            >
              {options.map((x, i) => (
                <li
                  key={x?.id ?? 'all'}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={i === current}
                  className={`uzd-dd-opt${i === at ? ' is-at' : ''}`}
                  onPointerEnter={() => setAt(i)}
                  onClick={() => choose(i)}
                >
                  {face(x)}
                  {words(x)}
                  {i === current && <Icon name="tick" size={18} className="uzd-dd-tick" />}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** The headline: what is still available, as a sentence, with a ring of the share left and when the cover renews. */
function Hero({
  policy,
  person,
  limit,
  left,
  used,
  shares,
  solo,
  benefits,
}: {
  policy: Policy
  person: Person | null
  limit: number
  left: number
  used: number
  shares: boolean
  solo: boolean
  benefits: number
}) {
  const leftPct = limit ? 100 - percent(limit - left, limit) : 0
  const low = leftPct <= 100 - NEARLY
  // whole bars only: a bar is lit or not, never cut part-way (at least one lit while anything is left)
  const lit = left > 0 ? Math.max(1, Math.round((leftPct / 100) * BARS)) : 0
  const end = new Date(`${policy.endDate}T00:00:00`)
  const days = Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86_400_000))
  const name = person ? first(person.name) : null
  return (
    <section className="card uzd-card uzd-hero" aria-label="Cover still available">
      <div className="uzd-hero-text">
        <span className="uzd-eyebrow">{name ? `${name}'s cover this year` : solo ? 'Your cover this year' : 'Your family cover this year'}</span>
        <b className="uzd-big">
          <AnimatedNumber value={left} /> <span>still available</span>
        </b>
        <p className="uzd-say">
          {name ? `${name} has` : 'You have'} used <b>{money(used)}</b> so far, on {benefits} {benefits === 1 ? 'benefit' : 'benefits'} worth{' '}
          {money(limit)} a year.
          {shares && ' Some of it is shared with the family.'}
        </p>
        <span className="uzd-renew">
          <Icon name="cal" size={15} /> Renews on {date(policy.endDate)}
          {days > 0 && <span> · in {days} days</span>}
        </span>
      </div>
      <svg viewBox="0 0 220 124" className="uzd-ring" role="img" aria-label={`${leftPct}% of the cover is still available`}>
        {RING.map((r, i) => (
          <rect
            key={i}
            className={i < lit ? `is-lit${low ? ' is-low' : ''}` : undefined}
            x={-11}
            y={-3.6}
            width={22}
            height={7.2}
            rx={2.6}
            transform={r}
            style={{ transitionDelay: `${i * 22}ms` }}
          />
        ))}
        <text x="110" y="92" textAnchor="middle" className="uzd-ring-pct">
          {leftPct}%
        </text>
        <text x="110" y="111" textAnchor="middle" className="uzd-ring-sub">
          left to use
        </text>
      </svg>
    </section>
  )
}

/** Only what asks something of the member, with the button to do it; a calm line when nothing does. */
function Attention({ policyId }: { policyId: string }) {
  const claims = useClaims(policyId)
  const list = claims.data ?? []
  const waiting = list.filter((c) => c.status === 'action_needed').length
  const open = list.filter(isOpen).length
  return (
    <section className="card uzd-card uzd-attn" aria-label="Your claims">
      <span className="uzd-eyebrow">Your claims</span>
      {claims.isPending ? (
        <p className="uzd-say">Checking your claims…</p>
      ) : waiting ? (
        <div className="uzd-alert">
          <Icon name="alert" size={20} />
          <p>
            <b>
              {waiting} {waiting === 1 ? 'claim is' : 'claims are'} waiting for your documents.
            </b>{' '}
            Send them so we can pay you.
          </p>
          <Link className="uzd-btn is-red" to="/claims" search={{ tab: 'open', status: 'action_needed' }}>
            Upload documents
          </Link>
        </div>
      ) : (
        <div className="uzd-ok">
          <Icon name="check" size={20} />
          <p>
            <b>You're all set.</b> Nothing is waiting on you.
          </p>
        </div>
      )}
      {!claims.isPending && (
        <Link className="uzd-attn-row" to="/claims" search={{ tab: 'open' }}>
          <span>
            {open ? (
              <>
                <b>{open}</b> {open === 1 ? 'claim is' : 'claims are'} being processed
              </>
            ) : (
              'No claims being processed'
            )}
          </span>
          <span className="uzd-go">
            Track <Icon name="chev" size={14} />
          </span>
        </Link>
      )}
    </section>
  )
}

/** One benefit: icon, what is left, a bar, and a status in words. */
function Tile({
  view,
  policy,
  who,
  solo,
  on,
  onPick,
}: {
  view: View
  policy: Policy
  who: string | null
  solo: boolean
  on: boolean
  onPick: () => void
}) {
  const pct = percent(view.used, view.limit)
  const high = pct >= NEARLY
  const parent = view.benefit?.sublimitOf ? policy.benefits.find((b) => b.code === view.benefit!.sublimitOf)?.name : null
  const status = high ? 'Nearly used up' : view.used === 0 ? 'Not used yet' : `${pct}% used`
  const reduce = useReducedMotion()
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={on}
      className={`uzd-tile${on ? ' is-on' : ''}${high ? ' is-high' : ''}`}
      onClick={onPick}
      // when the person changes, tiles that stay slide to their new place; the others fade in or out
      layout={reduce ? false : 'position'}
      initial={reduce ? false : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
      transition={SPRING}
    >
      <span className="uzd-tile-top">
        <Art name={artOf(view)} size={56} />
        <span className={`uzd-tag${high ? ' is-high' : view.used === 0 ? ' is-new' : ''}`}>{status}</span>
      </span>
      <b className="uzd-tile-name">{view.pool.name}</b>
      <span className="uzd-tile-sub">
        {parent ? `Part of ${parent}` : view.shared ? (who ? 'Shared' : 'Shared by the family') : solo ? 'Just for you' : 'For each person'}
        {view.shared && who && view.mine !== null && ` · ${who} used ${money(view.mine)}`}
      </span>
      <span className="uzd-tile-left">
        <b>
          <AnimatedNumber value={view.left} duration={0.5} />
        </b>{' '}
        left
      </span>
      <span className="uzd-bar" aria-hidden="true">
        <i style={{ width: `${pct}%` }} />
      </span>
      <span className="uzd-tile-of">of {money(view.limit)}</span>
    </motion.button>
  )
}

/** The picked benefit: what it covers and what to do next, the people on it, and its claims. */
function Panel({
  view,
  people,
  personId,
  onPerson,
}: {
  view: View
  people: Person[]
  personId: string | null
  onPerson: (personId: string) => void
}) {
  const reduce = useReducedMotion()
  const { pool, benefit } = view
  const claims = pool.people
    .filter((p) => !personId || p.personId === personId)
    .flatMap((p) => p.claimList.map((c) => ({ ...c, who: first(p.name) })))
    .sort((a, b) => (b.approvedAt ?? '').localeCompare(a.approvedAt ?? ''))
  const plain = [benefit?.who, benefit?.per].filter(Boolean).join(', ')

  return (
    <motion.section
      className="card uzd-card uzd-panel"
      aria-label={pool.name}
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: EASE }}
    >
      <div className="uzd-pcol uzd-about">
        <Art name={artOf(view)} size={76} />
        <h2 className="uzd-ph">{pool.name}</h2>
        <p className="uzd-covers">{coversOf(view)}</p>
        <ul className="uzd-facts">
          <li>
            <Icon name="wallet" size={16} /> {money(pool.limit)} {plain ? `· ${plain}` : `· ${pool.limitLabel.toLowerCase()}`}
          </li>
          {view.shared && (
            <li>
              <Icon name="users" size={16} /> One limit shared by everyone on it
            </li>
          )}
          {benefit?.note && (
            <li>
              <Icon name="help" size={16} /> {benefit.note}
            </li>
          )}
        </ul>
        <div className="uzd-actions">
          {actionsOf(view).map((a) => (
            <Link key={a.label} className={`uzd-btn${a.primary ? '' : ' is-ghost'}`} to={a.to} search={a.search}>
              {a.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="uzd-pcol">
        <h3 className="uzd-sh">Who is covered</h3>
        <ul className="uzd-people">
          {pool.people.map((p) => (
            <PersonRow key={p.personId} p={p} pool={pool} x={people.find((q) => q.id === p.personId)} on={p.personId === personId} onDetails={onPerson} />
          ))}
        </ul>
      </div>

      <div className="uzd-pcol">
        <h3 className="uzd-sh">{personId ? `${first(people.find((q) => q.id === personId)?.name ?? '')}'s claims` : 'Claims paid'}</h3>
        {claims.length ? (
          <ol className="uzd-tl">
            {claims.map((c, i) => {
              const body = (
                <>
                  <span className="uzd-tl-date">{c.approvedAt ? date(c.approvedAt) : 'Approved'}</span>
                  <span className="uzd-tl-what">
                    <b>{money(c.amount)}</b> paid for {c.who}
                  </span>
                  {c.claimNo && <Icon name="chev" size={16} className="uzd-tl-go" />}
                </>
              )
              return (
                <li key={c.claimNo ?? i}>
                  {c.claimNo ? (
                    <Link to="/claims/$claimNo" params={{ claimNo: c.claimNo }} className="uzd-tl-item" aria-label={`Claim ${c.claimNo}`}>
                      {body}
                    </Link>
                  ) : (
                    <div className="uzd-tl-item">{body}</div>
                  )}
                </li>
              )
            })}
          </ol>
        ) : (
          <div className="uzd-none">
            <Icon name="inbox" size={22} />
            <p>No claims yet. The full amount is there when you need it.</p>
          </div>
        )}
      </div>
    </motion.section>
  )
}

/** A person on the benefit: avatar, what is left for them (or what they used of a shared limit), and Details. */
function PersonRow({
  p,
  pool,
  x,
  on,
  onDetails,
}: {
  p: UtilizationPerson
  pool: UtilizationPool
  x?: Person
  on: boolean
  onDetails: (personId: string) => void
}) {
  const shared = pool.basis === 'family'
  const pct = percent(p.used, p.limit)
  const ageNow = x?.dob ? age(x.dob) : null
  return (
    <li className={`uzd-prow${on ? ' is-on' : ''}`}>
      <FamilyAvatar relation={p.relation} gender={x?.gender ?? null} age={ageNow} size={40} />
      <span className="uzd-prow-main">
        <span className="uzd-prow-name">
          <b>{displayName(p.name)}</b>
          <small>{RELATION_LABEL[p.relation]}</small>
        </span>
        <span className={`uzd-bar${pct >= NEARLY ? ' is-high' : ''}`} aria-hidden="true">
          <i style={{ width: `${pct}%` }} />
        </span>
        <small className="uzd-prow-amt">
          {shared ? (
            p.used ? (
              <>
                Used <b>{money(p.used)}</b> of the family's {money(pool.limit)}
              </>
            ) : (
              'Has not used it yet'
            )
          ) : (
            <>
              <b>{money(p.balance)}</b> left of {money(p.limit)}
            </>
          )}
        </small>
      </span>
      {x && (
        <button type="button" className="uzd-link" onClick={() => onDetails(p.personId)} aria-label={`Details for ${displayName(p.name)}`}>
          Details
        </button>
      )}
    </li>
  )
}
