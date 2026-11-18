import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Bell, CalendarClock, CheckCheck, CreditCard, FileText, LifeBuoy, Paperclip, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import type { AppNotification, NotificationKind } from '@/api/types'
import { useMarkRead, useNotifications } from '@/api/queries'
import { QueryError } from '@/components/domain'
import { Button, Card, EmptyState, LoadingCards, PageHeader } from '@/components/ui'
import { ago } from '@/lib/format'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_app/notifications')({ component: Notifications })

const ICON: Record<NotificationKind, ReactNode> = {
  claim: <FileText />, documents: <Paperclip />, payment: <Wallet />, card: <CreditCard />, policy: <CalendarClock />, ticket: <LifeBuoy />,
}

function Notifications() {
  const { t } = useT()
  const q = useNotifications()
  const mark = useMarkRead()
  const navigate = useNavigate()
  const unread = q.data?.filter((n) => !n.read).length ?? 0

  function openItem(n: AppNotification) {
    if (!n.read) mark.mutate([n.id])
    if (n.link) void navigate({ to: n.link })
  }

  return (
    <>
      <PageHeader
        eyebrow={t('navNotifications')}
        title="Notifications"
        sub="We also send these by SMS and email. You can't miss a request for documents or a payment."
        action={unread ? <Button variant="secondary" icon={<CheckCheck />} loading={mark.isPending} onClick={() => mark.mutate('all')}>Mark all as read</Button> : undefined}
      />
      {q.isError ? <QueryError error={q.error} onRetry={() => q.refetch()} /> : q.isPending ? <LoadingCards /> : (
        <Card pad={false} className="overflow-hidden">
          {q.data.length === 0 ? <EmptyState icon={<Bell />} title="You're all caught up" /> : (
            <ul className="mp-divide m-0 p-0">
              {q.data.map((n) => (
                <li key={n.id} className="list-none">
                  <button type="button" onClick={() => openItem(n)} className={`flex w-full cursor-pointer items-start gap-3 border-0 px-5 py-4 text-start hover:bg-surface-2 ${n.read ? 'bg-transparent' : 'bg-[color-mix(in_srgb,var(--accent)_5%,transparent)]'}`}>
                    <span className={`grid size-10 flex-none place-items-center rounded-full [&_svg]:size-5 ${n.kind === 'documents' ? 'bg-warn-soft text-warn-ink' : n.kind === 'payment' ? 'bg-success-soft text-success-ink' : 'bg-track text-link'}`}>{ICON[n.kind]}</span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-ink ${n.read ? 'font-medium' : 'font-semibold'}`}>{n.title}</span>
                      <span className="block text-[14px] text-body">{n.body}</span>
                      <span className="mt-1 block text-[12.5px] text-mute">{ago(n.at)}</span>
                    </span>
                    {!n.read ? <span className="mt-2 size-2.5 flex-none rounded-full bg-[var(--accent)]" aria-label="Unread" /> : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </>
  )
}
