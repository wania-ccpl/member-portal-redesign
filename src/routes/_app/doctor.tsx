import { createFileRoute } from '@tanstack/react-router'
import { Icon } from '@/components/icon'
import { HELPLINE, HELPLINE_TEL } from '@/components/app/sheets'
import { useAccess } from '@/lib/access'
import { BRAND } from '@/lib/whitelabel'

export const Route = createFileRoute('/_app/doctor')({
  staticData: { title: 'Doctor Online' },
  component: Screen,
})

/** Crescent Care's video consultation app (prototype CONSULT_APP). */
const CONSULT_APP = import.meta.env.VITE_CONSULT_APP_URL || 'https://apps.crescentcare.co/consultation/'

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

const STEPS = [
  `Tap Start consultation to open the ${BRAND.name} consultation app.`,
  'Sign in and choose who the consultation is for.',
  'A general physician joins you on video and can send a prescription.',
]

/** Doctor Online: video call with a general physician through Crescent Care's consultation app. */
function Screen() {
  const { access } = useAccess()
  const facts = access === 'corporate' ? CORPORATE_FACTS : FREE_FACTS
  return (
    <div className="stack dr">
      <section className="dr-hero">
        <span className="dr-ico">
          <Icon name="video" size={26} />
        </span>
        <h1>Talk to a doctor on video</h1>
        <p>See a general physician (GP) from home, for fever, flu, follow-ups and everyday health questions.</p>
        <a className="dr-cta" href={CONSULT_APP} target="_blank" rel="noopener noreferrer">
          <Icon name="video" size={18} /> Start consultation
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </section>

      <div className="dr-facts">
        {facts.map((f) => (
          <div key={f.title} className="dr-fact">
            <Icon name={f.icon} size={20} />
            <b>{f.title}</b>
            <span>{f.text}</span>
          </div>
        ))}
      </div>

      <section className="card">
        <h2 className="h3">How it works</h2>
        <ol className="dr-steps">
          {STEPS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <a className="card dr-help" href={`tel:${HELPLINE_TEL}`}>
        <Icon name="phone" size={20} />
        <span className="grow">
          <b>Need help or an emergency?</b>
          <span>Call {BRAND.name} {HELPLINE}</span>
        </span>
        <Icon name="chev" size={18} />
      </a>
    </div>
  )
}
