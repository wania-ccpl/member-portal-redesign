import { createFileRoute } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { Clock, ExternalLink, FileText, ShieldCheck, Stethoscope, Video } from 'lucide-react'
import { toast } from 'sonner'
import { api, messageOf } from '@/api'
import { Banner, Button, Card, PageHeader } from '@/components/ui'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_app/doctor')({ component: Doctor })

function Doctor() {
  const { t } = useT()
  // A one-time hand-over link: the consult app opens already signed in (no second login).
  const open = useMutation({
    mutationFn: api.consultHandover,
    onSuccess: ({ url }) => {
      const w = window.open(url, '_blank', 'noopener')
      if (!w) toast.error('Your browser blocked the new tab. Allow pop-ups for this site and try again.')
    },
    onError: (err) => toast.error(messageOf(err)),
  })
  return (
    <>
      <PageHeader eyebrow={t('navDoctor')} title="Talk to a doctor online" sub="A video call with a Crescent Care GP for you or anyone on your policy. Prescriptions are sent to you after the call." />
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <Card className="mp-hero">
          <div className="grid size-14 place-items-center rounded-2xl bg-[var(--accent)] text-[var(--on-accent)]"><Stethoscope className="size-7" /></div>
          <h2 className="mp-h2 mt-4">Start a consultation</h2>
          <p className="mp-sub mt-1 max-w-lg">You&rsquo;ll choose who needs care, describe the symptoms and join the queue. Most calls start within 15 minutes.</p>
          <Button className="mt-5" variant="solid" icon={<Video />} loading={open.isPending} onClick={() => open.mutate()}>
            Open Doctor online <ExternalLink className="!size-4" />
          </Button>
          <ul className="mt-6 grid gap-3 p-0 sm:grid-cols-3">
            {[
              { icon: <Clock />, title: '9am – 9pm', body: 'Every day' },
              { icon: <FileText />, title: 'Prescription', body: 'In the app after the call' },
              { icon: <ShieldCheck />, title: 'Private', body: 'Your consent is asked first' },
            ].map((x) => (
              <li key={x.title} className="mp-tile flex list-none items-center gap-3 !bg-[var(--surface)] [&_svg]:size-5 [&_svg]:text-link">
                {x.icon}<span><span className="block text-[14px] font-semibold text-ink">{x.title}</span><span className="block text-[12.5px] text-mute">{x.body}</span></span>
              </li>
            ))}
          </ul>
        </Card>
        <Banner tone="warn" title="In an emergency, don't wait">
          Chest pain, difficulty breathing, heavy bleeding or loss of consciousness: call 1122 or go straight to the nearest emergency department.
        </Banner>
      </div>
    </>
  )
}
