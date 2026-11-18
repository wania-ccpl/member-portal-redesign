import { createFileRoute } from '@tanstack/react-router'
import { BedDouble, Building2, CheckCircle2, FileDown, Search, ShieldCheck, XCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import type { Benefit, Policy } from '@/api/types'
import { CoverTypeNote, PolicyPicker, WithPolicy } from '@/components/domain'
import { Button, Card, DetailRow, EmptyState, PageHeader, Pill } from '@/components/ui'
import { CATEGORY_LABEL, groupBenefits, whoLabel } from '@/lib/cover'
import { date, money } from '@/lib/format'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_app/coverage')({ component: () => <WithPolicy>{(p) => <Coverage key={p.id} policy={p} />}</WithPolicy> })

function Coverage({ policy }: { policy: Policy }) {
  const { t } = useT()
  const { plan } = policy
  const [q, setQ] = useState('')
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase()
    return groupBenefits(s ? plan.benefits.filter((b) => `${b.name} ${CATEGORY_LABEL[b.category]}`.toLowerCase().includes(s)) : plan.benefits)
  }, [plan, q])

  return (
    <>
      <PageHeader
        eyebrow={`${t('navCoverage')} · ${policy.company ?? 'Personal policy'}`}
        title={policy.name}
        sub={<><CoverTypeNote policy={policy} />. What this policy pays for, in plain words; the policy schedule has the full terms.</>}
        action={<PolicyPicker />}
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-4">
          <div className="mp-field flex items-center gap-2 !px-3.5 focus-within:border-[var(--accent)]">
            <Search className="size-5 text-mute" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Is it covered? Try “dental” or “delivery”"
              aria-label="Search benefits"
              className="h-11 flex-1 border-0 bg-transparent text-[15px] text-ink outline-none"
            />
          </div>

          {groups.length === 0 ? (
            <Card><EmptyState icon={<Search />} title="Nothing matches that" body="It may still be covered under another name. Check the policy schedule or ask us in Help." /></Card>
          ) : groups.map((g) => (
            <section key={g.category} aria-labelledby={`cat-${g.category}`}>
              <h2 id={`cat-${g.category}`} className="mp-eyebrow mb-2 mt-2">{CATEGORY_LABEL[g.category]}</h2>
              <Card pad={false} className="overflow-hidden">
                <ul className="mp-divide m-0 p-0">{g.benefits.map((b) => <BenefitRow key={b.code} b={b} policy={policy} />)}</ul>
              </Card>
            </section>
          ))}
          <p className="text-[13px] text-mute">
            Co-pays, deductibles, waiting periods, age limits and other conditions are in the policy schedule. Limits marked &ldquo;shared&rdquo; are one amount for the whole family.
          </p>
        </div>

        <aside className="grid content-start gap-4">
          <Card>
            <div className="mb-2 flex items-center gap-2"><ShieldCheck className="size-5 text-link" /><h2 className="mp-h3">Policy details</h2></div>
            <dl className="mp-divide m-0">
              {policy.company ? <DetailRow label="Company">{policy.company}</DetailRow> : null}
              <DetailRow label="Covers"><CoverTypeNote policy={policy} short /></DetailRow>
              <DetailRow label="Policy number"><span className="num font-mono text-[13px]">{policy.policyNo}</span></DetailRow>
              <DetailRow label="Your card number"><span className="num font-mono text-[13px]">{policy.cardNo}</span></DetailRow>
              <DetailRow label={t('yourPlan')}>{plan.name}</DetailRow>
              <DetailRow label="Status"><Pill tone={policy.status === 'active' ? 'success' : 'mute'}>{policy.status === 'active' ? 'Active' : 'Expired'}</Pill></DetailRow>
              <DetailRow label="Cover period"><span className="num">{date(policy.startDate)} – {date(policy.endDate)}</span></DetailRow>
              <DetailRow label="Takaful operator">{policy.insurer}</DetailRow>
            </dl>
          </Card>
          {plan.roomEntitlement ? (
            <Card className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-teal-soft text-teal-ink"><BedDouble className="size-5" /></span>
              <div><p className="text-[13px] text-mute">Hospital room</p><p className="font-semibold text-ink">{plan.roomEntitlement}</p></div>
            </Card>
          ) : null}
          <Card>
            <h2 className="mp-h3">Policy schedule</h2>
            <p className="mp-sub mt-1">The full terms of your cover: every limit and condition.</p>
            <Button
              className="mt-4"
              block
              variant="secondary"
              icon={<FileDown />}
              disabled={!policy.hasSchedulePdf}
              onClick={() => toast.info('The policy schedule PDF will download from devser once the member API is connected.')}
            >
              {t('download')} PDF
            </Button>
          </Card>
        </aside>
      </div>
    </>
  )
}

function BenefitRow({ b, policy }: { b: Benefit; policy: Policy }) {
  const { t } = useT()
  const who = whoLabel(b, policy)
  // A sub-limit (dental within OPD) sits indented under its main benefit.
  const sub = !!b.sublimitOf
  return (
    <li className={`flex list-none flex-wrap items-center gap-x-4 gap-y-2 py-4 pe-4 sm:pe-5 ${sub ? 'bg-surface-2/50 ps-10 sm:ps-14' : 'ps-4 sm:ps-5'}`}>
      <span className={`grid size-9 flex-none place-items-center rounded-full ${b.covered ? 'bg-success-soft text-success-ink' : 'bg-surface-2 text-faint'}`}>
        {b.covered ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={`${sub ? 'font-medium' : 'font-semibold'} ${b.covered ? 'text-ink' : 'text-mute'}`}>{b.name}</p>
        {b.covered && who ? <p className="text-[13px] text-mute">{who}</p> : null}
        {b.covered && (b.needsPreAuth || b.panelOnly) ? (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {b.needsPreAuth ? <Pill tone="warn">{t('needsPreAuth')}</Pill> : null}
            {b.panelOnly ? <Pill tone="teal"><Building2 className="size-3.5" />{t('panelOnly')}</Pill> : null}
          </div>
        ) : null}
      </div>
      <div className="text-end">
        {b.covered && b.limit !== null ? (
          <>
            <p className="mp-amount num text-[16px]">{money(b.limit)}</p>
            <p className="text-[12.5px] text-mute">{policy.coverType === 'self' ? 'per year' : b.scope === 'family' ? 'shared, per year' : 'per person, per year'}</p>
          </>
        ) : (
          <p className={`text-[14px] font-medium ${b.covered ? 'text-body' : 'text-mute'}`}>{b.note ?? (b.covered ? t('covered') : t('notCovered'))}</p>
        )}
      </div>
    </li>
  )
}
