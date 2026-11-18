import { createFileRoute } from '@tanstack/react-router'
import { Building2, MapPin, Navigation, Phone, Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { z } from 'zod'
import type { Hospital } from '@/api/types'
import { useHospitals } from '@/api/queries'
import { QueryError } from '@/components/domain'
import { Card, EmptyState, LoadingCards, PageHeader, Pill, SelectField } from '@/components/ui'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_app/hospitals')({
  validateSearch: z.object({ city: z.string().optional(), q: z.string().optional() }),
  component: Hospitals,
})

function Hospitals() {
  const { t } = useT()
  const hospitals = useHospitals()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const [q, setQ] = useState(search.q ?? '')
  const deferred = useDeferredValue(q)
  const [speciality, setSpeciality] = useState('')
  const [cashlessOnly, setCashlessOnly] = useState(false)
  const city = search.city ?? ''

  const all = useMemo(() => hospitals.data ?? [], [hospitals.data])
  const cities = useMemo(() => [...new Set(all.map((h) => h.city))].sort(), [all])
  const specialities = useMemo(() => [...new Set(all.flatMap((h) => h.specialities))].sort(), [all])
  const list = useMemo(() => {
    const s = deferred.trim().toLowerCase()
    return all
      .filter((h) => (!city || h.city === city) && (!speciality || h.specialities.includes(speciality)) && (!cashlessOnly || h.cashless))
      .filter((h) => !s || `${h.name} ${h.area} ${h.city} ${h.specialities.join(' ')}`.toLowerCase().includes(s))
      .sort((a, b) => a.tier.localeCompare(b.tier) || a.name.localeCompare(b.name))
  }, [all, city, speciality, cashlessOnly, deferred])

  return (
    <>
      <PageHeader eyebrow={t('navHospitals')} title="Panel hospitals" sub="Show your health card at these hospitals. Cashless ones bill Crescent Care directly for covered care." />
      <Card className="mb-4 grid gap-3 md:grid-cols-[2fr_1fr_1fr] md:items-end">
        <div className="mp-label">
          <label htmlFor="hq">Search</label>
          <div className="mp-field flex items-center gap-2 !px-3.5 focus-within:border-[var(--accent)]">
            <Search className="size-5 text-mute" />
            <input id="hq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, area or speciality" className="h-11 flex-1 border-0 bg-transparent text-[15px] text-ink outline-none" />
          </div>
        </div>
        <SelectField label="City" value={city} onChange={(e) => void navigate({ search: (s) => ({ ...s, city: e.target.value || undefined }), replace: true })}>
          <option value="">All cities</option>
          {cities.map((c) => <option key={c}>{c}</option>)}
        </SelectField>
        <SelectField label="Speciality" value={speciality} onChange={(e) => setSpeciality(e.target.value)}>
          <option value="">Any</option>
          {specialities.map((s) => <option key={s}>{s}</option>)}
        </SelectField>
        <label className="flex cursor-pointer items-center gap-2 text-[14px] text-body md:col-span-3">
          <input type="checkbox" checked={cashlessOnly} onChange={(e) => setCashlessOnly(e.target.checked)} className="size-4 accent-[var(--accent)]" />
          Only show hospitals with a cashless desk
        </label>
      </Card>

      {hospitals.isError ? <QueryError error={hospitals.error} onRetry={() => hospitals.refetch()} /> : hospitals.isPending ? <LoadingCards /> : list.length === 0 ? (
        <Card><EmptyState icon={<Building2 />} title="No panel hospitals match" body="Try another city or clear the filters. You can still claim back bills from hospitals that are not on our panel." /></Card>
      ) : (
        <>
          <p className="mb-2 text-[13.5px] text-mute" aria-live="polite">{list.length} hospital{list.length === 1 ? '' : 's'}</p>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{list.map((h) => <HospitalCard key={h.id} h={h} />)}</div>
        </>
      )}
    </>
  )
}

function HospitalCard({ h }: { h: Hospital }) {
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${h.name}, ${h.address}`)}`
  return (
    <Card as="article" className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="mp-h3">{h.name}</h2>
          <p className="mt-0.5 flex items-center gap-1 text-[13.5px] text-mute"><MapPin className="size-4 flex-none" />{h.area}, {h.city}</p>
        </div>
        <Pill tone="mute" plain>Tier {h.tier}</Pill>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {h.cashless ? <Pill tone="success">Cashless</Pill> : <Pill tone="mute">Pay and claim back</Pill>}
        {h.specialities.map((s) => <Pill key={s} tone="info" plain>{s}</Pill>)}
      </div>
      <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
        <a href={`tel:${h.phone.replace(/\D/g, '')}`} className="mp-btn mp-btn--secondary mp-btn--sm"><Phone />Call</a>
        <a href={maps} target="_blank" rel="noreferrer noopener" className="mp-btn mp-btn--secondary mp-btn--sm"><Navigation />Directions</a>
      </div>
    </Card>
  )
}
