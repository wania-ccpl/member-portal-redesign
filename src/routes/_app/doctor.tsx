import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { Icon, type IconName } from '@/components/icon'
import { HELPLINE, HELPLINE_TEL } from '@/components/app/sheets'
import { useAccess } from '@/lib/access'
import '@/styles/doctor.css'

export const Route = createFileRoute('/_app/doctor')({
  staticData: { title: 'Doctor Online' },
  component: Screen,
})

/** Crescent Care's video consultation app (prototype CONSULT_APP). The call itself happens there. */
const CONSULT_APP = import.meta.env.VITE_CONSULT_APP_URL || 'https://apps.crescentcare.co/consultation/'

/**
 * The picture at the top (2026-12-09, user's choice). It is a Dreamstime stock preview and still carries its
 * watermark: buy the licence (or swap in Crescent Care's own picture) before this goes live.
 */
const PICTURE = `${import.meta.env.BASE_URL}assets/images/doctor/doctors-team.png`

/** Opening hours: Monday to Friday, 9:00 AM to 6:00 PM (the device's own clock). */
const OPEN_DAYS = [1, 2, 3, 4, 5]
const OPEN_FROM = 9
const OPEN_TO = 18

/** "Doctors available now", or when the doctors are next in. */
function availability(now: Date): { open: boolean; text: string } {
  const day = now.getDay()
  const hour = now.getHours() + now.getMinutes() / 60
  const weekday = OPEN_DAYS.includes(day)
  if (weekday && hour >= OPEN_FROM && hour < OPEN_TO) return { open: true, text: 'Doctors available now' }
  if (weekday && hour < OPEN_FROM) return { open: false, text: 'Opens today at 9 AM' }
  if (day >= 1 && day <= 4) return { open: false, text: 'Opens tomorrow at 9 AM' }
  return { open: false, text: 'Opens Monday at 9 AM' }
}

const HOURS = { icon: 'clock', title: 'Mon to Fri', text: '9:00 AM – 6:00 PM' } as const

/** A corporate member's plan covers the whole family at no charge. */
const CORPORATE_FACTS = [
  HOURS,
  { icon: 'users', title: 'Whole family', text: 'You and every enrolled member' },
  { icon: 'wallet', title: 'No charge', text: 'Included in your plan' },
] as const

/** A free account has no plan behind it: no family on a policy, and nothing said about the fee. */
const FREE_FACTS = [
  HOURS,
  { icon: 'user', title: 'For you', text: 'Consultations on your account' },
  { icon: 'file', title: 'Prescription', text: 'Sent to you after the call' },
] as const

/** What people most often see a GP online for. Each opens the consultation app. */
const TOPICS = [
  'Fever and flu',
  'Cough and cold',
  'Stomach upset',
  'Skin rash',
  'Children’s health',
  'BP and sugar check-in',
  'Follow-up visit',
  'Prescription refill',
]

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'video', title: 'Open the app', text: 'Tap Start consultation' },
  { icon: 'users', title: 'Choose the patient', text: 'Sign in and pick who it’s for' },
  { icon: 'steth', title: 'See the doctor', text: 'A GP joins you on video' },
]

const READY = [
  'Good internet, on Wi-Fi if you can',
  'A quiet, well-lit place',
  'Your health card or CNIC',
  'The medicines you take now',
  'Any recent reports or test results',
]

/** Doctor Online (2026-12-09, user: picture-led): a video call with a GP through Crescent Care's consultation app. */
function Screen() {
  const { access } = useAccess()
  const corporate = access === 'corporate'
  const facts = corporate ? CORPORATE_FACTS : FREE_FACTS
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])
  const status = availability(now)

  // phones: a Start consultation bar above the tab bar, once the hero's own button has scrolled away
  const cta = useRef<HTMLAnchorElement>(null)
  const [sticky, setSticky] = useState(false)
  useEffect(() => {
    const el = cta.current
    if (!el) return
    // the top bar covers the first 80px or so, so a button tucked under it counts as gone
    const io = new IntersectionObserver(([e]) => setSticky(!e!.isIntersecting && e!.boundingClientRect.top < 100), {
      rootMargin: '-80px 0px 0px 0px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const faqs = [
    { q: 'When can I talk to a doctor?', a: 'Monday to Friday, 9:00 AM to 6:00 PM.' },
    {
      q: 'Who can use it?',
      a: corporate ? 'You and every member of your family on the policy.' : 'You, on your own account.',
    },
    ...(corporate ? [{ q: 'Does it cost anything?', a: 'No. Doctor Online is included in your plan.' }] : []),
    { q: 'How do I get my prescription?', a: 'The doctor sends it to you after the call.' },
  ]

  return (
    <div className="do">
      <section className="do-hero" aria-labelledby="do-title">
        <div className="do-pic">
          <img src={PICTURE} alt="" width={800} height={800} decoding="async" />
        </div>
        <div className="do-hero-text">
          <span className={`do-status${status.open ? ' is-open' : ''}`}>
            <i aria-hidden="true" />
            {status.text}
          </span>
          <h1 id="do-title">Talk to a doctor from home</h1>
          <p>See a general physician (GP) on video for fever, flu, follow-ups and everyday health questions.</p>
          <a ref={cta} className="do-cta" href={CONSULT_APP} target="_blank" rel="noopener noreferrer">
            <Icon name="video" size={19} /> Start consultation
            <span className="sr-only"> (opens the consultation app in a new tab)</span>
          </a>
        </div>
      </section>

      <div className="do-facts">
        {facts.map((f) => (
          <div key={f.title} className="do-fact">
            <span className="do-fact-ic">
              <Icon name={f.icon} size={19} />
            </span>
            <b>{f.title}</b>
            <span>{f.text}</span>
          </div>
        ))}
      </div>

      <section className="do-card" aria-labelledby="do-topics">
        <h2 id="do-topics">What can I get help with?</h2>
        <div className="do-topics">
          {TOPICS.map((t) => (
            <a key={t} className="do-topic" href={CONSULT_APP} target="_blank" rel="noopener noreferrer">
              {t}
            </a>
          ))}
        </div>
      </section>

      <section className="do-card" aria-labelledby="do-how">
        <h2 id="do-how">How it works</h2>
        <ol className="do-steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="do-step-ic">
                <Icon name={s.icon} size={20} />
                <em>{i + 1}</em>
              </span>
              <b>{s.title}</b>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="do-card" aria-labelledby="do-ready">
        <h2 id="do-ready">Before your call</h2>
        <ul className="do-ready">
          {READY.map((r) => (
            <li key={r}>
              <Icon name="tick" size={16} />
              {r}
            </li>
          ))}
        </ul>
      </section>

      <section className="do-sos" aria-labelledby="do-sos">
        <span className="do-sos-ic">
          <Icon name="alert" size={22} />
        </span>
        <div>
          <h2 id="do-sos">Not for emergencies</h2>
          <p>Chest pain, trouble breathing, a bad injury or heavy bleeding: call for help now.</p>
          <div className="do-sos-acts">
            <a className="do-sos-call" href="tel:1122">
              <Icon name="phone" size={16} /> Call 1122
            </a>
            <a className="do-sos-help" href={`tel:${HELPLINE_TEL}`}>
              Helpline {HELPLINE}
            </a>
          </div>
        </div>
      </section>

      <section className="do-card" aria-labelledby="do-faq">
        <h2 id="do-faq">Questions</h2>
        <div className="do-faqs">
          {faqs.map((f) => (
            <details key={f.q}>
              <summary>
                {f.q}
                <Icon name="chevd" size={18} />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <a
        className={`do-sticky${sticky ? ' is-on' : ''}`}
        href={CONSULT_APP}
        target="_blank"
        rel="noopener noreferrer"
        aria-hidden={!sticky}
        tabIndex={sticky ? undefined : -1}
      >
        <Icon name="video" size={19} /> Start consultation
      </a>
    </div>
  )
}
