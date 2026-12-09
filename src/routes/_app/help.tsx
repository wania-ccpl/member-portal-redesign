import { createFileRoute } from '@tanstack/react-router'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { Icon } from '@/components/icon'
import { PageHero } from '@/components/page-hero'
import { Stagger, StaggerItem } from '@/components/motion'
import '@/styles/account.css'
import '@/styles/help.css'
import { BRAND } from '@/lib/whitelabel'
import { Art } from '@/components/home/guest-art'
import { startTour } from '@/components/tour/tour'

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

/**
 * Prototype V.help. Laptops (help.css): the questions as one list with dividers and a turning arrow, a roomier
 * form, and the contact rows with an icon circle; the extra lines and arrows (hp-desk) are hidden on phones,
 * which keep their look.
 */
function Screen() {
  return (
    <>
      <PageHero title="Help Center" />
      <div className="dash-layout hp">
        <div className="dash-main stack">
          {/* the tour fits who is looking: visitor, free account or corporate member (components/tour) */}
          <section className="hp-tour" aria-labelledby="hp-tour-h">
            <Art name="tips" size={56} />
            <div>
              <h2 id="hp-tour-h">New to the portal?</h2>
              <p>A short tour of every page you can use, and what each one does.</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={startTour}>
              Take a tour
            </button>
          </section>
          <section className="card hp-card">
            <div className="hp-head">
              <span className="hp-ico hp-desk" aria-hidden="true">
                <FaqMark />
              </span>
              <div>
                <h2 className="h2">Frequently Asked Questions</h2>
                <p className="hp-sub hp-desk">Quick answers to what members ask most</p>
              </div>
            </div>
            <Stagger className="stack hp-faq" style={{ gap: 12, marginTop: 16 }}>
              {FAQ.map(([q, a]) => (
                <StaggerItem key={q}>
                  <details className="tile acc-anim hp-q" style={{ cursor: 'pointer' }}>
                    <summary style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--ink)' }}>
                      <span>{q}</span>
                      <span className="hp-chev hp-desk" aria-hidden="true">
                        <Icon name="chevd" size={16} />
                      </span>
                    </summary>
                    <p className="small" style={{ marginTop: 8, color: 'var(--body)', lineHeight: 1.5 }}>
                      {a}
                    </p>
                  </details>
                </StaggerItem>
              ))}
            </Stagger>
          </section>

          <section className="card hp-card">
            <div className="hp-head">
              <span className="hp-ico hp-desk" aria-hidden="true">
                <SendMark />
              </span>
              <div>
                <h2 className="h2">Submit a Support Ticket</h2>
                <p className="hp-sub hp-desk">Tell us what you need and our team will get back to you</p>
              </div>
            </div>
            <form className="stack hp-form" style={{ marginTop: 14 }} onSubmit={sendTicket}>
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

        <div className="dash-sidebar stack hp-side">
          <div className="card hp-card">
            <h3 className="h3">Direct Contact</h3>
            <p className="small muted" style={{ marginTop: 4 }}>
              {BRAND.name} Member Support Team
            </p>
            <div className="stack hp-contacts" style={{ gap: 12, marginTop: 16 }}>
              <a className="tile row acc-contact" href="tel:080000000">
                <span className="hp-cico">
                  <Icon name="phone" size={18} style={{ color: 'var(--brand)' }} />
                </span>
                <div>
                  <b>Toll Free: 0800-00000</b>
                  <div className="small muted">Mon–Sat, 9am–6pm</div>
                </div>
              </a>
              <a className="tile row acc-contact" href="mailto:support@crescentcare.co">
                <span className="hp-cico">
                  <Icon name="mail" size={18} style={{ color: 'var(--brand)' }} />
                </span>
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

/** Heading mark for the questions (laptops): a speech bubble with a question mark. */
function FaqMark() {
  return (
    <svg className="hp-mark" viewBox="0 0 24 24" width="24" height="24" focusable="false">
      <path d="M6.5 3.5h11A2.5 2.5 0 0 1 20 6v7.5a2.5 2.5 0 0 1-2.5 2.5H11.2L7 19.6V16h-.5A2.5 2.5 0 0 1 4 13.5V6a2.5 2.5 0 0 1 2.5-2.5z" />
      <path d="M9.9 8.2a2.15 2.15 0 1 1 2.95 2c-.5.2-.85.62-.85 1.15v.3" />
      <path className="hp-dot" d="M12 13.9h.01" />
    </svg>
  )
}

/** Heading mark for the ticket form (laptops): a paper plane. */
function SendMark() {
  return (
    <svg className="hp-mark" viewBox="0 0 24 24" width="24" height="24" focusable="false">
      <path d="M20.5 3.5 3.8 10.1a.6.6 0 0 0 0 1.12l6.6 2.33 2.33 6.6a.6.6 0 0 0 1.12 0z" />
      <path d="m20.5 3.5-10.1 10.05" />
    </svg>
  )
}
