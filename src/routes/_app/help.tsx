import { createFileRoute } from '@tanstack/react-router'
import { ChevronDown, LifeBuoy, MessageSquarePlus, Phone, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { messageOf, type Ticket, type TicketCategory } from '@/api'
import { useAllClaims, useCreateTicket, useReplyTicket, useTickets } from '@/api/queries'
import { QueryError } from '@/components/domain'
import { Button, Card, EmptyState, LoadingCards, PageHeader, Pill, SectionTitle, SelectField, Sheet, TextAreaField, TextField } from '@/components/ui'
import { ago, dateTime } from '@/lib/format'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_app/help')({
  validateSearch: z.object({ claim: z.string().optional() }),
  component: Help,
})

const CATEGORIES: { value: TicketCategory; label: string }[] = [
  { value: 'claim', label: 'A claim' },
  { value: 'card', label: 'My health card' },
  { value: 'coverage', label: 'What is covered' },
  { value: 'account', label: 'My account or sign-in' },
  { value: 'other', label: 'Something else' },
]

const FAQ = [
  { q: 'How long does a claim take?', a: 'Most claims are decided within 7 working days once we have all the documents, and paid to your bank within 5 working days after that.' },
  { q: 'Why was less paid than I claimed?', a: 'Open the claim: each amount that was not covered is listed with the reason, for example a fee above the panel rate or an item the plan does not cover.' },
  { q: 'Do I need approval before a hospital stay?', a: 'Yes, for planned stays. The panel hospital asks us for approval, and the approval letter appears under Claims. In an emergency, go straight to hospital and tell them you are a Crescent Care member.' },
  { q: 'How do I add my newborn?', a: 'Ask your company’s HR to add the baby to the policy. Once Crescent Care approves the change, the baby appears under My family with their own card.' },
  { q: 'I changed my phone number. What do I do?', a: 'Go to Profile and request the change. For your security we confirm it before it applies.' },
]

function Help() {
  const { t } = useT()
  const { claim } = Route.useSearch()
  const tickets = useTickets()
  const [asking, setAsking] = useState(!!claim)
  const [openId, setOpenId] = useState<string | null>(null)
  const open = tickets.data?.find((x) => x.id === openId) ?? null

  return (
    <>
      <PageHeader
        eyebrow={t('navHelp')}
        title="How can we help?"
        sub="Ask us anything about your cover or a claim. We reply here and by SMS, usually within one working day."
        action={<Button variant="solid" icon={<MessageSquarePlus />} onClick={() => setAsking(true)}>Ask a question</Button>}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid content-start gap-6">
          <section>
            <SectionTitle>Your questions</SectionTitle>
            {tickets.isError ? <QueryError error={tickets.error} onRetry={() => tickets.refetch()} /> : tickets.isPending ? <LoadingCards count={2} /> : (
              <Card pad={false} className="overflow-hidden">
                {tickets.data.length === 0 ? <EmptyState icon={<LifeBuoy />} title="No questions yet" body="When you ask us something, the conversation shows here." /> : (
                  <ul className="mp-divide m-0 p-0">
                    {tickets.data.map((tk) => (
                      <li key={tk.id} className="list-none">
                        <button type="button" onClick={() => setOpenId(tk.id)} className="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-5 py-4 text-start hover:bg-surface-2">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold text-ink">{tk.subject}</span>
                            <span className="block text-[13px] text-mute"><span className="num">{tk.ref}</span> · updated {ago(tk.messages.at(-1)!.at)}</span>
                          </span>
                          <TicketStatus status={tk.status} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )}
          </section>
          <section>
            <SectionTitle>Common questions</SectionTitle>
            <Card pad={false} className="overflow-hidden">
              <div className="mp-divide">
                {FAQ.map((f) => (
                  <details key={f.q} className="group px-5 py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-ink">{f.q}<ChevronDown className="size-5 flex-none text-mute transition-transform group-open:rotate-180" /></summary>
                    <p className="mb-0 mt-2 text-[14.5px] text-body">{f.a}</p>
                  </details>
                ))}
              </div>
            </Card>
          </section>
        </div>
        <aside className="grid content-start gap-4">
          <Card>
            <h2 className="mp-h3">Prefer to talk?</h2>
            <p className="mp-sub mt-1">Our helpline is open 9am to 6pm, Monday to Saturday.</p>
            <a href="tel:080000000" className="mp-btn mp-btn--secondary mp-btn--block mt-4"><Phone />0800-00000</a>
          </Card>
        </aside>
      </div>

      <AskSheet open={asking} onClose={() => setAsking(false)} claimId={claim ?? null} onCreated={(id) => { setAsking(false); setOpenId(id) }} />
      <Sheet open={!!open} onClose={() => setOpenId(null)} title={open?.subject ?? ''}>{open ? <Conversation ticket={open} /> : null}</Sheet>
    </>
  )
}

function TicketStatus({ status }: { status: Ticket['status'] }) {
  return status === 'answered' ? <Pill tone="success">Answered</Pill> : status === 'open' ? <Pill tone="info">Waiting for us</Pill> : <Pill tone="mute">Closed</Pill>
}

function AskSheet({ open, onClose, claimId, onCreated }: { open: boolean; onClose: () => void; claimId: string | null; onCreated: (id: string) => void }) {
  const claims = useAllClaims().data ?? []
  const create = useCreateTicket()
  const linked = claims.find((c) => c.id === claimId)
  const [category, setCategory] = useState<TicketCategory>(claimId ? 'claim' : 'claim')
  const [claim, setClaim] = useState(claimId ?? '')
  const [subject, setSubject] = useState(linked ? `About claim ${linked.claimNo}` : '')
  const [body, setBody] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!subject.trim() || body.trim().length < 5) return setError('Add a short subject and your question.')
    try {
      const tk = await create.mutateAsync({ category, subject, body, claimId: category === 'claim' && claim ? claim : null })
      toast.success(`Sent. Your reference is ${tk.ref}.`)
      setBody('')
      onCreated(tk.id)
    } catch (err) {
      setError(messageOf(err))
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Ask a question">
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <SelectField label="It's about" value={category} onChange={(e) => setCategory(e.target.value as TicketCategory)}>
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </SelectField>
        {category === 'claim' ? (
          <SelectField label="Which claim?" value={claim} onChange={(e) => setClaim(e.target.value)}>
            <option value="">Not about a specific claim</option>
            {claims.map((c) => <option key={c.id} value={c.id}>{c.claimNo} · {c.hospital}</option>)}
          </SelectField>
        ) : null}
        <TextField label="Subject" value={subject} onChange={(e) => { setSubject(e.target.value); setError(null) }} maxLength={120} />
        <TextAreaField label="Your question" value={body} onChange={(e) => { setBody(e.target.value); setError(null) }} maxLength={2000} error={error} help="Please don't include card or bank numbers." />
        <Button type="submit" variant="solid" loading={create.isPending} icon={<Send />}>Send</Button>
      </form>
    </Sheet>
  )
}

function Conversation({ ticket }: { ticket: Ticket }) {
  const reply = useReplyTicket()
  const [body, setBody] = useState('')
  async function send(e: FormEvent) {
    e.preventDefault()
    if (!body.trim()) return
    try {
      await reply.mutateAsync({ id: ticket.id, body })
      setBody('')
    } catch (err) {
      toast.error(messageOf(err))
    }
  }
  return (
    <div className="grid gap-4">
      <p className="m-0 text-[13px] text-mute">Reference <span className="num font-mono">{ticket.ref}</span></p>
      <ul className="m-0 grid gap-3 p-0">
        {ticket.messages.map((m) => (
          <li key={m.at + m.from} className={`max-w-[85%] list-none rounded-2xl px-4 py-3 ${m.from === 'member' ? 'ms-auto bg-soft text-[var(--on-soft)]' : 'bg-surface-2 text-ink'}`}>
            <p className="m-0 text-[14.5px] leading-relaxed">{m.body}</p>
            <p className="num m-0 mt-1 text-[11.5px] opacity-70">{m.from === 'member' ? 'You' : 'Crescent Care'} · {dateTime(m.at)}</p>
          </li>
        ))}
      </ul>
      {ticket.status !== 'closed' ? (
        <form onSubmit={send} className="flex items-end gap-2">
          <textarea className="mp-field flex-1" rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a reply" aria-label="Reply" maxLength={2000} />
          <Button type="submit" variant="solid" loading={reply.isPending} aria-label="Send reply" icon={<Send />} />
        </form>
      ) : null}
    </div>
  )
}
