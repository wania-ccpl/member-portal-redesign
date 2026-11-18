import { createFileRoute } from '@tanstack/react-router'
import { Download, Info, Share2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import type { Person, Policy } from '@/api/types'
import { useFamily } from '@/api/queries'
import { PolicyPicker, WithPolicy } from '@/components/domain'
import { Logo } from '@/components/layout/brand'
import { QrCode } from '@/components/qr-code'
import { Avatar, Banner, Button, Card, LoadingCards, PageHeader } from '@/components/ui'
import { ageLabel, date } from '@/lib/format'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_app/card')({ component: () => <WithPolicy>{(p) => <HealthCard key={p.id} policy={p} />}</WithPolicy> })

/** Where a hospital lands when it scans the QR code: a check page showing name, validity and policy only. */
const VERIFY_BASE = 'https://members.crescentcare.co/verify/'

function HealthCard({ policy }: { policy: Policy }) {
  const { t } = useT()
  const family = useFamily()
  const covered = (family.data ?? []).filter((p) => p.cover.some((c) => c.policyId === policy.id))
  const [personId, setPersonId] = useState<string | null>(null)
  const person = covered.find((p) => p.id === personId) ?? covered[0]

  if (family.isPending) return <LoadingCards count={2} />
  if (!person) return <Banner tone="warn">No one in your family is on this policy.</Banner>
  const cover = person.cover.find((c) => c.policyId === policy.id)!

  async function share() {
    const text = `Crescent Care health card\n${person!.name}\nCard ${cover.cardNo}\n${policy.name} · ${policy.policyNo}\nValid until ${date(policy.endDate)}`
    try {
      if (navigator.share) await navigator.share({ title: 'Crescent Care health card', text })
      else {
        await navigator.clipboard.writeText(text)
        toast.success('Card details copied. Paste them into a message to the hospital.')
      }
    } catch {
      // the member closed the share sheet
    }
  }

  return (
    <>
      <PageHeader eyebrow={t('navCard')} title="Health card" sub="Show this at the hospital's front desk. Each person on the policy has their own card." action={<PolicyPicker />} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,460px)_1fr]">
        <div className="grid content-start gap-4">
          <div className="mp-healthcard print-card p-5 sm:p-6">
            <div className="relative z-10 flex h-full flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-10 place-items-center rounded-xl bg-white"><Logo size={28} /></span>
                  <div className="leading-tight">
                    <p className="text-[15px] font-semibold">Crescent Care</p>
                    <p className="text-[11px] uppercase tracking-[.12em] text-white/75">{policy.name}</p>
                  </div>
                </div>
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11.5px] font-semibold">{policy.plan.name}</span>
              </div>
              <div className="mt-auto flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[20px] font-semibold sm:text-[22px]">{person.name}</p>
                  <p className="num mt-0.5 font-mono text-[14px] tracking-wider text-white/90">{cover.cardNo}</p>
                  <div className="mt-2.5 flex gap-5 text-[11.5px] text-white/80">
                    <div><p className="uppercase tracking-wider">Valid until</p><p className="num text-[13px] font-semibold text-white">{date(policy.endDate)}</p></div>
                    <div className="min-w-0"><p className="uppercase tracking-wider">{policy.company ? 'Company' : 'Cover'}</p><p className="truncate text-[13px] font-semibold text-white">{policy.company ?? 'Personal'}</p></div>
                  </div>
                </div>
                <QrCode value={`${VERIFY_BASE}${cover.verifyToken}`} size={88} label={`QR code to check ${person.name}'s card`} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="secondary" icon={<Download />} onClick={() => window.print()}>Save as PDF</Button>
            <Button variant="secondary" icon={<Share2 />} onClick={share}>Share</Button>
          </div>
          <p className="flex gap-2 text-[13px] text-mute">
            <Info className="mt-0.5 size-4 flex-none" />
            The QR code opens a Crescent Care check page that shows the name, policy and validity. It does not contain the CNIC.
          </p>
        </div>

        <div className="grid content-start gap-4">
          <Card pad={false}>
            <div className="px-5 pb-2 pt-5"><h2 className="mp-h3">Cards on this policy</h2><p className="mp-sub mt-0.5">Tap a name to show their card.</p></div>
            <div className="grid gap-2 p-3">
              {covered.map((p, i) => <PersonChoice key={p.id} person={p} tone={i} cardNo={p.cover.find((c) => c.policyId === policy.id)!.cardNo} active={p.id === person.id} onPick={() => setPersonId(p.id)} />)}
            </div>
          </Card>
          <Banner tone="info" title="At the hospital">
            Panel hospitals can treat you without payment for covered care. For a planned stay, the hospital asks Crescent Care for approval first. Your approval letter appears under Claims.
          </Banner>
        </div>
      </div>
    </>
  )
}

function PersonChoice({ person, cardNo, active, onPick, tone }: { person: Person; cardNo: string; active: boolean; onPick: () => void; tone: number }) {
  const { t } = useT()
  return (
    <button type="button" className="mp-choice" aria-pressed={active} onClick={onPick}>
      <Avatar name={person.name} tone={tone} />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{person.name}</span>
        <span className="block text-[13px] text-mute">{t(`rel_${person.relation}`)} · {ageLabel(person.dob)} · <span className="num font-mono">{cardNo}</span></span>
      </span>
    </button>
  )
}
