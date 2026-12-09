import { Link, useNavigate } from '@tanstack/react-router'
import { type FormEvent, type ReactNode, type Ref, useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { messageOf } from '@/api/errors'
import type { Hospital, Person } from '@/api/types'
import { useDoctors, useRequestAppointment } from '@/api/queries'
import { BackLink } from '@/components/back-link'
import { Field } from '@/components/fields'
import { Icon } from '@/components/icon'
import { PageHero } from '@/components/page-hero'
import { ErrorState } from '@/components/states'
import { SPECS, isPhone, nameCase } from '@/components/hospitals/hospitals'
import { SpecialtySheet } from '@/components/hospitals/specialty-sheet'
import { RELATION_LABEL, initials, slug } from '@/lib/format'
import { useMediaQuery } from '@/lib/use-media-query'

const PHONE_ERROR = 'Please enter a phone number we can reach you on.'

export type BookingProps = { people: Person[] } & (
  /** from a hospital's page (/book/$hospitalId): that hospital, fixed */
  | { hospital: Hospital; choices?: undefined }
  /** from Appointments' Book New (/book): the member picks one of the hospitals that take online requests */
  | { hospital?: undefined; choices: Hospital[] }
)

/**
 * Prototype V.book. Laptop (861px and up): one card, two even columns: (hospital, full width, when it is picked here)
 * patient | specialty, doctors (full width), phone | reason, send. Phone: screen 1 hospital, patient and specialty,
 * then See doctors; screen 2 doctors, then phone, reason and send.
 */
export function Booking({ hospital, choices, people }: BookingProps) {
  const wide = useMediaQuery('(min-width: 861px)')
  const navigate = useNavigate()
  const request = useRequestAppointment()
  // picked here: one hospital on offer is chosen for the member; more, and they choose
  const [hid, setHid] = useState(hospital?.id ?? (choices?.length === 1 ? choices[0]!.id : ''))
  const h = hospital ?? choices?.find((x) => x.id === hid)
  const [who, setWho] = useState(people[0]!.id)
  const [specKey, setSpecKey] = useState('')
  const [doctorId, setDoctorId] = useState('')
  const [phone, setPhone] = useState('')
  const [phoneError, setPhoneError] = useState<string>()
  const [reason, setReason] = useState('')
  const [step, setStep] = useState<1 | 2>(1)
  const [picking, setPicking] = useState(false)

  const spec = SPECS.find(([k]) => k === specKey)
  const doctors = useDoctors(spec && h?.id, spec?.[0])
  const doc = doctors.data?.find((d) => d.id === doctorId)
  const person = people.find((p) => p.id === who) ?? people[0]!
  const phoneRef = useRef<HTMLInputElement>(null)
  const spLabel = useId()

  // phone flow: each step starts at the top with focus on its first control
  const stepTop = useRef<HTMLElement>(null)
  const firstStep = useRef(true)
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false
      return
    }
    window.scrollTo(0, 0)
    stepTop.current?.focus({ preventScroll: true })
  }, [step])

  const send = (e: FormEvent) => {
    e.preventDefault()
    if (!h || !doc || request.isPending) return
    if (!isPhone(phone)) {
      setPhoneError(PHONE_ERROR)
      phoneRef.current?.focus()
      return
    }
    request.mutate(
      { hospitalId: h.id, patientId: who, specialty: specKey, doctorId: doc.id, phone: phone.trim(), reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          void navigate({ to: '/appointments' })
          toast.success('Appointment request sent to hospital.')
        },
        onError: (err) => toast.error(messageOf(err)),
      },
    )
  }

  const back = hospital ? (
    <BackLink to="/hospitals/$city/$hospitalId" params={{ city: slug(hospital.city), hospitalId: hospital.id }}>
      Back to {hospital.name}
    </BackLink>
  ) : (
    <BackLink to="/appointments">Back to Appointments</BackLink>
  )
  const hero = <PageHero eyebrow={hospital ? `${hospital.name}, ${hospital.city}` : undefined} title="Book appointment" />
  const sendButton = (block: boolean) => (
    <button type="submit" className={block ? 'btn btn-primary btn-block' : 'btn btn-primary'} disabled={!h || !doc || request.isPending}>
      <Icon name="cal" /> {request.isPending ? 'Sending…' : 'Send appointment request'}
    </button>
  )

  // the hospitals on offer by city, cities A to Z
  const byCity = new Map<string, Hospital[]>()
  for (const x of [...(choices ?? [])].sort((a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name))) {
    byCity.set(x.city, [...(byCity.get(x.city) ?? []), x])
  }
  const hospitalField = choices && (
    <Field
      label="Hospital"
      className="bk-full"
      hint={
        <>
          Only hospitals that take online requests are listed.{' '}
          <Link to="/hospitals">See every panel hospital</Link>
        </>
      }
    >
      {(p) => (
        <select
          {...p}
          ref={step === 1 ? (stepTop as Ref<HTMLSelectElement>) : undefined}
          className="input"
          value={hid}
          onChange={(e) => {
            // a doctor belongs to one hospital: a new hospital means a new doctor
            if (e.target.value !== hid) setDoctorId('')
            setHid(e.target.value)
          }}
        >
          <option value="" disabled>
            Choose a hospital
          </option>
          {[...byCity].map(([city, list]) => (
            <optgroup key={city} label={city}>
              {list.map((x) => (
                <option key={x.id} value={x.id}>
                  {nameCase(x.name)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      )}
    </Field>
  )

  const fields = (
    <>
      {hospitalField}
      <Field label="Patient">
        {(p) => (
          <select {...p} className="input" value={who} onChange={(e) => setWho(e.target.value)}>
            {people.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({RELATION_LABEL[f.relation]})
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="field">
        <span id={`${spLabel}-l`}>Specialty</span>
        <button
          ref={step === 1 && !choices ? (stepTop as Ref<HTMLButtonElement>) : undefined}
          type="button"
          className="input sel-btn"
          aria-labelledby={`${spLabel}-l ${spLabel}-v`}
          aria-haspopup="dialog"
          onClick={() => setPicking(true)}
        >
          <span id={`${spLabel}-v`}>
            {spec ? (
              <span className="sp-val">
                <b>{spec[1]}</b>
                <span>{spec[2]}</span>
              </span>
            ) : (
              <span className="muted">Choose a specialty</span>
            )}
          </span>
          <Icon name="chevd" size={18} style={{ flexShrink: 0, color: 'var(--mute)' }} />
        </button>
      </div>
      <SpecialtySheet
        open={picking}
        onClose={() => setPicking(false)}
        value={specKey}
        onPick={(k) => {
          if (k !== specKey) setDoctorId('')
          setSpecKey(k)
          setPicking(false)
        }}
      />
    </>
  )

  const docList: ReactNode = !spec || !h ? null : doctors.isPending ? (
    <div className="bk-docs" aria-busy="true">
      <span className="sr-only" role="status">
        Loading…
      </span>
      {[0, 1, 2, 3].map((k) => (
        <div key={k} className="bk-doc" aria-hidden="true">
          <div className="skel" style={{ width: 40, height: 40, borderRadius: '50%', flexShrink: 0 }} />
          <div className="grow">
            <div className="skel" style={{ height: 14, width: '55%' }} />
            <div className="skel" style={{ height: 11, width: '80%', marginTop: 8 }} />
          </div>
        </div>
      ))}
    </div>
  ) : doctors.error ? (
    <ErrorState error={doctors.error} onRetry={() => void doctors.refetch()} />
  ) : (
    <div className="bk-docs" role="radiogroup" aria-label="Doctors">
      {doctors.data.map((d) => (
        <button key={d.id} type="button" className="bk-doc" role="radio" aria-checked={doctorId === d.id} onClick={() => setDoctorId(d.id)}>
          <span className="user-avatar" style={{ width: 40, height: 40, flexShrink: 0 }}>
            {initials(d.name.replace('Dr ', ''))}
          </span>
          <span className="grow" style={{ minWidth: 0 }}>
            <b>{d.name}</b>
            <span className="small muted" style={{ display: 'block' }}>
              {spec[1]} · {d.days}, {d.hours}
            </span>
          </span>
          <span className="bk-radio" aria-hidden="true" />
        </button>
      ))}
    </div>
  )

  const phoneField = (
    <Field label="Phone number" error={phoneError}>
      {(p) => (
        <input
          {...p}
          ref={phoneRef}
          className="input"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value)
            if (phoneError) setPhoneError(undefined)
          }}
        />
      )}
    </Field>
  )
  const REASON_LABEL = 'Reason for the visit (optional)'
  const REASON_HINT = 'e.g. routine check-up, test report follow-up'
  const docHint = !h && !spec ? 'Choose a hospital and a specialty to see their doctors.' : !h ? 'Choose a hospital to see its doctors.' : 'Choose a specialty to see its doctors.'

  if (wide) {
    return (
      <>
        {back}
        {hero}
        <form className="card bk-form" onSubmit={send} noValidate>
          {fields}
          <div className="field bk-full">
            Doctor
            {spec && h ? (
              <div className="bk-box">{docList}</div>
            ) : (
              <div className="bk-hint bk-box">
                <Icon name="steth" size={20} />
                <span>{docHint}</span>
              </div>
            )}
          </div>
          {phoneField}
          <Field label={REASON_LABEL}>
            {(p) => <input {...p} className="input" placeholder={REASON_HINT} value={reason} onChange={(e) => setReason(e.target.value)} />}
          </Field>
          <div className="bk-full bk-foot">
            <div className="small muted">
              {doc && h && (
                <>
                  <b style={{ color: 'var(--ink)' }}>{doc.name}</b> · {doc.days}, {doc.hours}
                  {choices ? ` · ${nameCase(h.name)}` : ''} · for {person.name}
                </>
              )}
            </div>
            {sendButton(false)}
          </div>
        </form>
      </>
    )
  }

  if (step !== 2 || !spec || !h) {
    return (
      <>
        {back}
        {hero}
        <div className="card stack">
          {fields}
          <button type="button" className="btn btn-primary btn-block" disabled={!spec || !h} onClick={() => setStep(2)}>
            See doctors <Icon name="chev" />
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <button ref={stepTop as Ref<HTMLButtonElement>} type="button" className="back-link" onClick={() => setStep(1)}>
        <Icon name="back" size={16} /> Change {choices ? 'hospital, ' : ''}patient or specialty
      </button>
      <PageHero eyebrow={`${spec[1]} for ${person.name}${choices ? ` · ${nameCase(h.name)}` : ''}`} title="Choose a doctor" />
      <div className="stack">
        <div className="card flush">{docList}</div>
        {doc ? (
          <form className="card stack" onSubmit={send} noValidate>
            {phoneField}
            <Field label={REASON_LABEL}>
              {(p) => (
                <textarea {...p} className="input" rows={3} placeholder={REASON_HINT} value={reason} onChange={(e) => setReason(e.target.value)} />
              )}
            </Field>
            {sendButton(true)}
          </form>
        ) : (
          <p className="small muted">Pick a doctor to continue.</p>
        )}
      </div>
    </>
  )
}
