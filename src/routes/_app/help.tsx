import { createFileRoute } from '@tanstack/react-router'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { Icon } from '@/components/icon'
import { PageHero } from '@/components/page-hero'
import { Stagger, StaggerItem } from '@/components/motion'
import '@/styles/account.css'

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

const TOPICS = ['Claim Status Inquiry', 'Panel Hospital Coordination', 'Benefit Limit Clarification', 'Family Enrolment Update']

// ponytail: the member API has no support-ticket endpoint yet, so this confirms locally as the prototype does;
// wire a mutation here once one exists.
function sendTicket(e: FormEvent<HTMLFormElement>) {
  e.preventDefault()
  toast('Ticket submitted. Reference: CC-HLP-9021. Our team will contact you.')
  e.currentTarget.reset()
}

/** Prototype V.help. */
function Screen() {
  return (
    <>
      <PageHero title="Help Center" />
      <div className="dash-layout">
        <div className="dash-main stack">
          <section className="card">
            <h2 className="h2">Frequently Asked Questions</h2>
            <Stagger className="stack" style={{ gap: 12, marginTop: 16 }}>
              {FAQ.map(([q, a]) => (
                <StaggerItem key={q}>
                  <details className="tile acc-anim" style={{ cursor: 'pointer' }}>
                    <summary style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--ink)' }}>{q}</summary>
                    <p className="small" style={{ marginTop: 8, color: 'var(--body)', lineHeight: 1.5 }}>
                      {a}
                    </p>
                  </details>
                </StaggerItem>
              ))}
            </Stagger>
          </section>

          <section className="card">
            <h2 className="h2">Submit a Support Ticket</h2>
            <form className="stack" style={{ marginTop: 14 }} onSubmit={sendTicket}>
              <label className="field">
                Inquiry Topic
                <select className="input" name="topic">
                  {TOPICS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                Your Message
                <textarea
                  className="input"
                  name="message"
                  rows={4}
                  placeholder="Describe your question or issue in detail…"
                  required
                />
              </label>
              <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                Send Message
              </button>
            </form>
          </section>
        </div>

        <div className="dash-sidebar stack">
          <div className="card">
            <h3 className="h3">Direct Contact</h3>
            <p className="small muted" style={{ marginTop: 4 }}>
              Crescent Care Member Support Team
            </p>
            <div className="stack" style={{ gap: 12, marginTop: 16 }}>
              <a className="tile row acc-contact" href="tel:080000000">
                <Icon name="phone" size={18} style={{ color: 'var(--brand)' }} />
                <div>
                  <b>Toll Free: 0800-00000</b>
                  <div className="small muted">Mon–Sat, 9am–6pm</div>
                </div>
              </a>
              <a className="tile row acc-contact" href="mailto:support@crescentcare.co">
                <Icon name="mail" size={18} style={{ color: 'var(--brand)' }} />
                <div>
                  <b>support@crescentcare.co</b>
                  <div className="small muted">Official Member Inbox</div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
