import { Link, createFileRoute } from '@tanstack/react-router'
import { type FormEvent, type ReactNode, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Icon } from '@/components/icon'
import { HELPLINE, HELPLINE_TEL } from '@/components/app/sheets'
import { useMe } from '@/api/queries'
import { BrandMarks } from '@/components/app/brand-marks'
import { startTour } from '@/components/tour/tour'
import '@/styles/help.css'
import { BRAND } from '@/lib/whitelabel'
import { Dropdown } from '@/components/dropdown'

export const Route = createFileRoute('/_app/help')({
  staticData: { title: 'Help & Support' },
  component: Screen,
})

const FAQ: [string, string][] = [
  [
    'How do I claim reimbursement for an OPD bill?',
    'Go to Claims > New Claim, select Reimbursement, upload clear photos of your paid bills and doctor prescription, then tap Submit. Reimbursements are verified and paid to your company’s HR account within 5–7 working days.',
  ],
  [
    'What is hospital pre-authorisation?',
    'For planned hospital stays or surgeries, submit a Pre-Authorisation request at least 24 hours prior. We issue a Credit Letter to the panel hospital so you do not have to pay cash up front.',
  ],
  [
    'Can I visit a non-panel hospital?',
    'Yes, in emergencies or if no panel hospital is nearby. You pay the hospital bill directly and submit a reimbursement claim within 30 days.',
  ],
  [
    'How do I download my digital health card?',
    'Tap "Download Card" under the card showcase on your Home dashboard or Profile page. You can save it to your phone or print a physical copy.',
  ],
]

const TOPICS: [string, 'file' | 'hosp' | 'wallet' | 'users', string][] = [
  ['Claim Status Inquiry', 'file', 'Where is my claim, and what is next'],
  ['Panel Hospital Coordination', 'hosp', 'Admission, pre-approval, cashless care'],
  ['Benefit Limit Clarification', 'wallet', 'What is covered and how much is left'],
  ['Family Enrolment Update', 'users', 'Add or change who is on the policy'],
]

// ponytail: the member API has no support-ticket endpoint yet, so this confirms locally as the prototype does;
// wire a mutation here once one exists.
function sendTicket(e: FormEvent<HTMLFormElement>) {
  e.preventDefault()
  toast('Ticket submitted. Reference: CC-HLP-9021. Our team will contact you.')
  e.currentTarget.closest('details')?.removeAttribute('open')
  e.currentTarget.reset()
}

type IconName = Parameters<typeof Icon>[0]['name']

/** One row of the support list: an icon tile, a title with an optional line under it, and an arrow. */
function Row({ icon, title, sub, to, href }: { icon: IconName; title: string; sub?: string; to?: '/hospitals' | '/card'; href?: string }) {
  const inner = (
    <>
      <span className="hs-ic"><Icon name={icon} size={20} /></span>
      <span className="hs-tx"><b>{title}</b>{sub && <small>{sub}</small>}</span>
      <Icon name="chev" size={18} className="hs-go" />
    </>
  )
  return to ? <Link className="hs-row" to={to}>{inner}</Link> : <a className="hs-row" href={href}>{inner}</a>
}

/** A row that opens in place (the questions, the message form). */
function Fold({ icon, title, sub, id, children }: { icon: IconName; title: string; sub?: string; id?: string; children: ReactNode }) {
  return (
    <details className="hs-fold" id={id}>
      <summary className="hs-row">
        <span className="hs-ic"><Icon name={icon} size={20} /></span>
        <span className="hs-tx"><b>{title}</b>{sub && <small>{sub}</small>}</span>
        <Icon name="chev" size={18} className="hs-go" />
      </summary>
      <div className="hs-body">{children}</div>
    </details>
  )
}

/**
 * Support: a themed header with two big cards (call, emergency) over a rounded sheet of rows. Contact rows act at once,
 * the questions and the message form open in place; the search in the header filters the questions.
 */
function Screen() {
  const me = useMe()
  const [find, setFind] = useState(false)
  const [q, setQ] = useState('')
  const [topic, setTopic] = useState(TOPICS[0]![0])
  const input = useRef<HTMLInputElement>(null)
  const needle = q.trim().toLowerCase()
  const faq = needle ? FAQ.filter(([question, answer]) => (question + ' ' + answer).toLowerCase().includes(needle)) : FAQ
  const toggle = () => {
    setFind((f) => !f)
    setQ('')
    setTimeout(() => input.current?.focus(), 0)
  }
  return (
    <div className="hs">
      <header className="hs-head">
        <div className="hs-top">
          <div>
            <BrandMarks />
            <h1>Support</h1>
            <p>{me.data?.name ?? BRAND.name}</p>
          </div>
          <button type="button" className="hs-search" aria-label={find ? 'Close search' : 'Search the questions'} aria-expanded={find} onClick={toggle}>
            <Icon name={find ? 'x' : 'search'} size={20} />
          </button>
        </div>
        {find && (
          <input ref={input} className="hs-find" type="search" aria-label="Search the questions" placeholder="Search the questions" value={q} onChange={(e) => setQ(e.target.value)} />
        )}
      </header>

      <section className="hs-sheet">
        <div className="hs-feat">
          <a className="hs-card is-call" href={`tel:${HELPLINE_TEL}`}>
            <i className="hs-badge"><Icon name="phone" size={20} /></i>
            <small>Helpline · 24/7</small>
            <b>Call us now</b>
            <span>{HELPLINE}</span>
          </a>
          <a className="hs-card is-sos" href="tel:1122">
            <i className="hs-badge"><Icon name="alert" size={20} /></i>
            <small>Emergency</small>
            <b>Ambulance</b>
            <span>1122</span>
          </a>
        </div>
        <div className="hs-col">
        <h2>Contact</h2>
        <Row icon="phone" title="Call the helpline" sub={`${HELPLINE} · cashless admission and pre-approval`} href={`tel:${HELPLINE_TEL}`} />
        <Row icon="alert" title="Ambulance 1122" sub="Edhi 115 if 1122 is busy" href="tel:1122" />
        <Row icon="hosp" title="Find a panel hospital" sub="Cashless care near you" to="/hospitals" />
        <Row icon="card" title="My health card" sub="Show it at the hospital desk" to="/card" />

        </div>
        {/* the tour fits who is looking: visitor, free account or corporate member (components/tour) */}
        <div className="hs-col hs-tour">
        <h2>New to the portal?</h2>
        <button type="button" className="hs-row" onClick={startTour}>
          <span className="hs-ic"><Icon name="grid" size={20} /></span>
          <span className="hs-tx"><b>Take a tour</b><small>A short walk through every page you can use, and what each one does</small></span>
          <Icon name="chev" size={18} className="hs-go" />
        </button>
        </div>
        <div className="hs-col hs-faq">
        <h2>Questions</h2>
        {!faq.length && (
          <p className="hs-none" role="status">
            No answer matches “{q.trim()}”. Write to us below and our team will reply.
          </p>
        )}
        {faq.map(([question, answer]) => (
          <Fold key={question} icon="help" title={question}>
            <p>{answer}</p>
          </Fold>
        ))}

        </div>
        <div className="hs-col">
        <h2>Write to us</h2>
        <Fold icon="mail" title="Send a message" sub={`${BRAND.name} support team replies by phone or email`} id="ticket">
          <form className="hs-form" onSubmit={sendTicket}>
            <div className="hs-fld">
              <span id="hs-topic">Inquiry topic</span>
              <Dropdown
                aria-label="Inquiry topic"
                name="topic"
                heading="Inquiry topic"
                value={topic}
                onChange={setTopic}
                options={TOPICS.map(([label, icon, sub]) => ({ value: label, label, icon, sub }))}
              />
            </div>
            <label>
              Your message
              <textarea className="input" name="message" rows={4} placeholder="Describe your question or issue in detail…" required />
            </label>
            <button className="btn btn-primary">Send message</button>
          </form>
        </Fold>
        </div>
      </section>
    </div>
  )
}
