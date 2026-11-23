import { createFileRoute } from '@tanstack/react-router'
import {
  Ban, BedDouble, Building2, CheckCircle2, FileDown, ListChecks, ScrollText, Search, ShieldCheck, XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import type { Benefit, Policy } from '@/api/types'
import { CoverTypeNote, PolicyPicker, WithPolicy } from '@/components/domain'
import { Button, Card, DetailRow, EmptyState, PageHeader, Pill } from '@/components/ui'
import { CATEGORY_LABEL, CATEGORY_ORDER, whoLabel } from '@/lib/cover'
import { date, money } from '@/lib/format'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_app/coverage')({ component: () => <WithPolicy>{(p) => <Coverage key={p.id} policy={p} />}</WithPolicy> })

/** A main benefit of the plan with the sub-limits that sit inside it (devser ProductCover + its sub-limit rows). */
type BenefitNode = { main: Benefit; subs: Benefit[] }

function Coverage({ policy }: { policy: Policy }) {
  const { t } = useT()
  const { plan, schedule } = policy
  const [q, setQ] = useState('')

  const all = useMemo(() => toNodes(plan.benefits), [plan])
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase()
    const hit = (b: Benefit) => `${b.name} ${CATEGORY_LABEL[b.category]} ${(b.conditions ?? []).join(' ')}`.toLowerCase().includes(s)
    const nodes = !s ? all : all.flatMap((n) => (hit(n.main) ? [n] : n.subs.some(hit) ? [{ main: n.main, subs: n.subs.filter(hit) }] : []))
    return CATEGORY_ORDER.map((c) => ({ category: c, nodes: nodes.filter((n) => n.main.category === c) })).filter((g) => g.nodes.length)
  }, [all, q])

  return (
    <>
      <PageHeader
        eyebrow={`${t('navCoverage')} · ${policy.company ?? 'Personal policy'}`}
        title={policy.name}
        sub={<><CoverTypeNote policy={policy} />. Your plan in this policy, its benefits and the sub-limits inside each one, as the policy schedule sets them.</>}
        action={<PolicyPicker />}
      />

      <div className="grid gap-5">
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="grid content-start gap-5">
            <div className="mp-field flex items-center gap-2 !px-3.5 focus-within:border-[var(--accent)]">
              <Search className="size-5 text-mute" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Is it covered? Try “dental” or “delivery”"
                aria-label="Search benefits"
                className="h-10 flex-1 border-0 bg-transparent text-[14px] text-ink outline-none"
              />
            </div>

            <section id="benefits" className="grid scroll-mt-32 gap-4" aria-label="Benefits and sub-limits">
              {groups.length === 0 ? (
                <Card><EmptyState icon={<Search />} title="Nothing matches that" body="It may still be covered under another name. Check the policy schedule or ask us in Help." /></Card>
              ) : groups.map((g) => (
                <div key={g.category} className="grid gap-2.5">
                  <h2 className="cc-eyebrow m-0">{CATEGORY_LABEL[g.category]}</h2>
                  {g.nodes.map((n) => <BenefitFlow key={n.main.code} node={n} policy={policy} />)}
                </div>
              ))}
            </section>

            {schedule ? (
              <>
                <Card as="section">
                  <h2 id="terms" className="mp-h3 flex scroll-mt-32 items-center gap-2"><ScrollText className="size-5 text-link" />Terms and conditions</h2>
                  <ul className="mp-divide m-0 mt-2 p-0">
                    {schedule.terms.map((x) => <li key={x} className="list-none py-2.5 text-[14px] text-body">{x}</li>)}
                  </ul>
                </Card>
                <Card as="section">
                  <h2 id="included" className="mp-h3 flex scroll-mt-32 items-center gap-2"><ListChecks className="size-5 text-success" />What’s included</h2>
                  <div className="mt-3 grid gap-4 md:grid-cols-2">
                    {schedule.inclusions.map((g) => (
                      <div key={g.title} className="mp-tile">
                        <p className="m-0 font-semibold text-ink">{g.title}</p>
                        <ul className="m-0 mt-2 grid gap-1.5 p-0">
                          {g.items.map((x) => <li key={x} className="flex list-none gap-2 text-[13.5px] text-body"><CheckCircle2 className="mt-0.5 size-4 flex-none text-success" />{x}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                </Card>
                <Exclusions items={schedule.exclusions} />
              </>
            ) : null}
          </div>

          <aside className="grid content-start gap-4">
            <Card>
              <div id="details" className="mb-2 flex scroll-mt-32 items-center gap-2"><ShieldCheck className="size-5 text-link" /><h2 className="mp-h3">Policy details</h2></div>
              <dl className="mp-divide m-0">
                {policy.company ? <DetailRow label="Policyholder">{policy.company}</DetailRow> : null}
                {schedule ? <DetailRow label="Policy type">{schedule.policyType}</DetailRow> : null}
                <DetailRow label="Covers"><CoverTypeNote policy={policy} short /></DetailRow>
                <DetailRow label="Policy number"><span className="num font-mono text-[13px]">{policy.policyNo}</span></DetailRow>
                <DetailRow label="Your card number"><span className="num font-mono text-[13px]">{policy.cardNo}</span></DetailRow>
                <DetailRow label={t('yourPlan')}>{plan.name}</DetailRow>
                <DetailRow label="Status"><Pill tone={policy.status === 'active' ? 'success' : 'mute'}>{policy.status === 'active' ? 'Active' : 'Expired'}</Pill></DetailRow>
                {schedule ? <DetailRow label="Schedule issued"><span className="num">{date(schedule.effectiveDate)}</span></DetailRow> : null}
                <DetailRow label="Period of insurance"><span className="num">{date(policy.startDate)} – {date(policy.endDate)}</span></DetailRow>
                <DetailRow label="Takaful operator">{policy.insurer}</DetailRow>
              </dl>
            </Card>
            {plan.roomEntitlement ? (
              <Card className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-teal-soft text-teal-ink"><BedDouble className="size-5" /></span>
                <div><p className="m-0 text-[13px] text-mute">Hospital room</p><p className="m-0 font-semibold text-ink">{plan.roomEntitlement}</p></div>
              </Card>
            ) : null}
            <Card>
              <h2 className="mp-h3">Policy schedule</h2>
              <p className="mp-sub mt-1">The signed schedule: every limit, term and exclusion of this policy.</p>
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
      </div>
    </>
  )
}

/** Main benefits in plan order, each with its sub-limits; a sub-limit whose main benefit is missing stands on its own. */
function toNodes(benefits: Benefit[]): BenefitNode[] {
  const isMain = (b: Benefit) => !b.sublimitOf || !benefits.some((m) => m.code === b.sublimitOf)
  return benefits.filter(isMain).map((main) => ({ main, subs: benefits.filter((s) => s.sublimitOf === main.code) }))
}

function BenefitFlow({ node, policy }: { node: BenefitNode; policy: Policy }) {
  const { main, subs } = node
  return (
    <Card pad={false} className="overflow-hidden">
      <BenefitLine b={main} policy={policy} main />
      {subs.length ? (
        <>
          <p className="cc-eyebrow m-0 px-5 pb-1 !text-[10.5px]">{subs.length === 1 ? 'Sub-limit' : `${subs.length} sub-limits`} inside {main.name.toLowerCase()}</p>
          <ul className="mp-btree pe-4 sm:pe-5">
            {subs.map((s) => (
              <li key={s.code} className="list-none py-1.5">
                <div className="rounded-[var(--radius-stat)] border border-hair bg-surface-2"><BenefitLine b={s} policy={policy} /></div>
              </li>
            ))}
          </ul>
          <div className="h-3" />
        </>
      ) : null}
    </Card>
  )
}

function BenefitLine({ b, policy, main }: { b: Benefit; policy: Policy; main?: boolean }) {
  const { t } = useT()
  const who = whoLabel(b, policy)
  return (
    <div className={`flex flex-wrap items-start gap-x-4 gap-y-2 ${main ? 'p-4 sm:p-5' : 'px-3.5 py-3'}`}>
      <span className={`grid flex-none place-items-center rounded-full ${main ? 'size-9' : 'size-7'} ${b.covered ? 'bg-success-soft text-success-ink' : 'bg-surface-2 text-faint'}`}>
        {b.covered ? <CheckCircle2 className={main ? 'size-5' : 'size-4'} /> : <XCircle className={main ? 'size-5' : 'size-4'} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={`m-0 ${main ? 'font-semibold' : 'text-[13.5px] font-medium'} ${b.covered ? 'text-ink' : 'text-mute'}`}>{b.name}</p>
        {b.covered && who ? <p className="m-0 text-[12.5px] text-mute">{who}</p> : null}
        {b.covered && b.conditions?.length ? (
          <ul className="m-0 mt-1 grid gap-0.5 p-0">{b.conditions.map((c) => <li key={c} className="list-none text-[12.5px] text-body">{c}</li>)}</ul>
        ) : null}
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
            <p className={`mp-amount num m-0 ${main ? 'text-[16px]' : 'text-[14px]'}`}>{money(b.limit)}</p>
            <p className="m-0 text-[12px] text-mute">{policy.coverType === 'self' ? 'per year' : b.scope === 'family' ? 'shared, per year' : 'per person, per year'}</p>
          </>
        ) : (
          <p className={`m-0 text-[13.5px] font-medium ${b.covered ? 'text-body' : 'text-mute'}`}>{b.note ?? (b.covered ? t('covered') : t('notCovered'))}</p>
        )}
      </div>
    </div>
  )
}

function Exclusions({ items }: { items: string[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, 6)
  return (
    <Card as="section">
      <h2 id="exclusions" className="mp-h3 flex scroll-mt-32 items-center gap-2"><Ban className="size-5 text-danger" />Not covered</h2>
      <p className="mp-sub mt-1">The policy does not pay for these.</p>
      <ul className="m-0 mt-3 grid gap-2 p-0 md:grid-cols-2">
        {shown.map((x) => <li key={x} className="flex list-none gap-2 text-[13.5px] text-body"><XCircle className="mt-0.5 size-4 flex-none text-danger" />{x}</li>)}
      </ul>
      {items.length > 6 ? (
        <button type="button" className="mp-btn mp-btn--ghost mt-2 !px-0" aria-expanded={all} onClick={() => setAll((a) => !a)}>
          {all ? 'Show fewer' : `Show all ${items.length}`}
        </button>
      ) : null}
    </Card>
  )
}
