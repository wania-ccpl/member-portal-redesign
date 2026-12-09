import { Link, createFileRoute } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'motion/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useAppointments, useMe } from '@/api/queries'
import type { Appointment, Me } from '@/api/types'
import { FamilyAvatar } from '@/components/family-avatar'
import { Icon } from '@/components/icon'
import { Stagger, StaggerItem } from '@/components/motion'
import { PageHero } from '@/components/page-hero'
import { EmptyState, ErrorState, LoadingCards } from '@/components/states'
import { RELATION_LABEL, age, date } from '@/lib/format'
import { useMediaQuery } from '@/lib/use-media-query'

/*
  Appointment History in the My Claims look (claims.index.tsx): a bar with the search and Book New, then one box per
  request on laptops (the .mc-table rows) and one card per request on phones and small tablets (.mcc). Every class
  here is the claims page's own, so the two screens always match; the few appointment-only rules are .ap-* in desk.css.
*/

export const Route = createFileRoute('/_app/appointments')({
  staticData: { title: 'Appointment History' },
  component: Screen,
})

const personOf = (me: Me | undefined, a: Appointment) => me?.people.find((p) => p.id === a.patientId)

function Screen() {
  const appointments = useAppointments()
  const me = useMe()
  const [q, setQ] = useState('')
  const query = q.trim()

  // on a slow connection Book New is there at once, before the list has loaded
  const bookNew = (
    <Link className="btn btn-primary mc-new" to="/book">
      <Icon name="plus" /> Book New
    </Link>
  )

  let body
  if (appointments.error || me.error) {
    body = (
      <div className="stack">
        <div className="mc-bar">{bookNew}</div>
        <ErrorState error={appointments.error ?? me.error} onRetry={() => void (appointments.error ? appointments.refetch() : me.refetch())} />
      </div>
    )
  } else if (appointments.isPending || me.isPending) {
    body = (
      <div className="stack">
        <div className="mc-bar">{bookNew}</div>
        <LoadingCards count={2} />
      </div>
    )
  } else {
    const all = appointments.data
    const list = all.filter((a) => matches(me.data, a, query))

    body = (
      <div className="stack">
        <div className="mc-bar">
          {all.length > 0 && <ApSearch value={q} onChange={setQ} />}
          {bookNew}
        </div>

        {query && (
          <div className="mc-found" role="status">
            <span>
              <b>{list.length}</b> {list.length === 1 ? 'appointment matches' : 'appointments match'} “{query}”
            </span>
            <button type="button" className="mc-found-clear" onClick={() => setQ('')}>
              Clear search
            </button>
          </div>
        )}

        <div className="card flush mc-card">
          {list.length ? (
            <>
              <ApTable list={list} me={me.data} q={query} />
              <Stagger className="mc-list">
                {list.map((a) => (
                  <StaggerItem key={a.id}>
                    <ApCard appt={a} me={me.data} />
                  </StaggerItem>
                ))}
              </Stagger>
            </>
          ) : query ? (
            <EmptyState card={false} icon="search" title={`No appointments match “${query}”`}>
              <p className="small muted" style={{ marginTop: 6, maxWidth: 340 }}>
                Try a doctor, a speciality like “Cardiology”, a hospital, a name or a date like “Nov 2026”.
              </p>
              <button type="button" className="btn btn-secondary" style={{ marginTop: 16 }} onClick={() => setQ('')}>
                Clear search
              </button>
            </EmptyState>
          ) : (
            <EmptyState card={false} icon="cal" title="No appointments yet">
              <p className="small muted" style={{ marginTop: 6, maxWidth: 320 }}>
                Pick a panel hospital and a doctor, and send your request in a minute.
              </p>
              <Link className="btn btn-primary" to="/book" style={{ marginTop: 16 }}>
                <Icon name="plus" /> Book an appointment
              </Link>
            </EmptyState>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      <PageHero title="Appointment History" />
      {body}
    </>
  )
}

/** Laptops: one box per request, as the claims table. Book again opens the same hospital's booking form. */
function ApTable({ list, me, q }: { list: Appointment[]; me: Me | undefined; q: string }) {
  const reduce = useReducedMotion()
  return (
    <div className="mc-wrap">
      <table className="mc-table ap-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Patient</th>
            <th>Doctor</th>
            <th>Hospital</th>
            <th>Requested</th>
            <th>Status</th>
            <th className="r">Action</th>
          </tr>
        </thead>
        <tbody>
          {list.map((a, k) => {
            const per = personOf(me, a)
            return (
              <motion.tr
                key={a.id}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1], delay: reduce ? 0 : Math.min(k, 8) * 0.03 }}
              >
                <td className="mc-n" data-l="#">
                  {k + 1}.
                </td>
                <td data-l="Name">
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
                <td data-l="Doctor" title={[a.doctorName, a.specialty, a.doctorTimes].filter(Boolean).join(' · ')}>
                  <b>
                    <Hl text={a.doctorName} q={q} />
                  </b>
                  <span className="mc-sub">
                    <span className="mc-kind is-opd">
                      <Hl text={a.specialty} q={q} />
                    </span>
                    {a.doctorTimes && <> {a.doctorTimes}</>}
                  </span>
                </td>
                <td data-l="Hospital">
                  <Hl text={a.hospitalName} q={q} />
                </td>
                <td data-l="Date">
                  <Hl text={date(a.sentAt)} q={q} />
                  <span className="mc-sub mc-mono">
                    <Hl text={a.ref} q={q} />
                  </span>
                </td>
                <td data-l="Status">
                  <span className="pill t-teal">Request sent</span>
                </td>
                <td className="r mc-act">
                  <Link className="btn btn-secondary mc-btn" to="/book/$hospitalId" params={{ hospitalId: a.hospitalId }}>
                    Book again
                  </Link>
                </td>
              </motion.tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Phones and small tablets (< 861px): one card per request, as the claims cards. */
function ApCard({ appt: a, me }: { appt: Appointment; me: Me | undefined }) {
  const per = personOf(me, a)
  return (
    <div className="mcc ap-card">
      <div className="mcc-top">
        <span className="mc-mono">{a.ref}</span>
        <span className="pill t-teal">Request sent</span>
      </div>
      <div className="mcc-mid">
        <div className="mcc-who">
          <div className="mcc-name">
            <b>{a.doctorName}</b>
            <span className="mcc-rel">{a.specialty}</span>
          </div>
          <span className="mcc-meta">
            {a.hospitalName}
            {per ? ` · for ${per.name}` : ''}
          </span>
        </div>
        <div className="mcc-amt">
          <span>Requested</span>
          <b>{date(a.sentAt)}</b>
        </div>
      </div>
      <div className="mcc-foot">
        <span className="mcc-docs">
          <Icon name="clock" size={16} /> {a.doctorTimes || 'Times on request'}
        </span>
        <Link className="mcc-more" to="/book/$hospitalId" params={{ hospitalId: a.hospitalId }}>
          Book again <Icon name="chev" size={16} />
        </Link>
      </div>
    </div>
  )
}

/** The words a request can be found by: doctor, speciality, hospital, patient, date and reference. */
function matches(me: Me | undefined, a: Appointment, q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const per = personOf(me, a)
  const d = new Date(`${a.sentAt}T00:00:00`)
  const hay = [
    a.doctorName,
    a.specialty,
    a.hospitalName,
    per?.name ?? '',
    per ? RELATION_LABEL[per.relation] : '',
    date(a.sentAt),
    `${d.toLocaleString('en-GB', { month: 'long' })} ${d.getFullYear()}`,
    a.ref,
  ]
    .join(' | ')
    .toLowerCase()
  return words.every((w) => hay.includes(w))
}

/** The text with each searched word marked. */
function Hl({ text, q }: { text: string; q: string }): ReactNode {
  const words = q.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!words.length || !text) return text
  const parts = text.split(new RegExp(`(${words.join('|')})`, 'gi'))
  return parts.map((p, i) => (i % 2 ? <mark key={i} className="mc-hl">{p}</mark> : p))
}

/** The claims search box without its "search in" menu; "/" jumps to it, Escape clears it. */
function ApSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  // phones (under 768px) get a short hint: the long one is cut off there (2026-12-09)
  const phone = useMediaQuery('(max-width: 767px)')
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
        placeholder={phone ? 'Search appointments' : 'Search by doctor, hospital, name or date'}
        aria-label="Search appointments"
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
    </div>
  )
}
