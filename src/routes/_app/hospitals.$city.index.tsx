import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { z } from 'zod'
import { useHospitals } from '@/api/queries'
import { BackLink } from '@/components/back-link'
import { AnimatedNumber, Stagger, StaggerItem } from '@/components/motion'
import { PageHero } from '@/components/page-hero'
import { EmptyState, ErrorState, LoadingCards } from '@/components/states'
import { type ServiceFilter, filterHospitals, provinceOf } from '@/components/hospitals/hospitals'
import { HospitalMap, HospitalRow, SearchBox, Seg } from '@/components/hospitals/parts'
import { slug } from '@/lib/format'

export const Route = createFileRoute('/_app/hospitals/$city/')({
  staticData: { title: 'Panel Hospitals', back: false },
  // the search box and the All / IPD / OPD filter, in the URL
  validateSearch: z.object({
    q: z.string().default('').catch(''),
    filter: z.enum(['all', 'IPD', 'OPD']).default('all').catch('all'),
  }),
  // a fresh screen per city, so the search box never carries over from the last city
  component: function CityScreen() {
    return <Screen key={Route.useParams().city} />
  },
})

const FILTERS = [
  ['all', 'All'],
  ['IPD', 'IPD'],
  ['OPD', 'OPD'],
] as const
const PAGE = 30
const count = (n: number) => String(Math.round(n))

function Screen() {
  const { city: key } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const hospitals = useHospitals()
  const [text, setText] = useState(search.q)
  // "Show more" adds 30; a new search or filter starts again at 30
  const [more, setMore] = useState({ for: '', n: PAGE })
  const listKey = `${text}|${search.filter}`
  const limit = more.for === listKey ? more.n : PAGE

  const all = useMemo(() => (hospitals.data ?? []).filter((h) => slug(h.city) === key), [hospitals.data, key])
  const pins = useMemo(() => filterHospitals(all, search.filter, ''), [all, search.filter])
  const list = useMemo(() => filterHospitals(pins, 'all', text), [pins, text])

  const setSearch = (next: { q?: string; filter?: ServiceFilter }) =>
    void navigate({ search: (s) => ({ ...s, ...next }), replace: true })

  if (hospitals.isPending) return <LoadingCards />
  if (hospitals.error) return <ErrorState error={hospitals.error} onRetry={() => void hospitals.refetch()} />
  const city = all[0]?.city
  if (!city) return <EmptyState>City not found.</EmptyState>

  const shown = list.slice(0, limit)
  const stat = (n: number, label: string) => (
    <div className="hs-stat">
      <b>
        <AnimatedNumber value={n} format={count} />
      </b>
      <span>{label}</span>
    </div>
  )

  return (
    <>
      <BackLink to="/hospitals">Back to cities</BackLink>
      <PageHero eyebrow={provinceOf(city)} title={`Hospitals in ${city}`} />
      <div className="stack">
        <div className="hs-stats">
          {stat(all.length, 'Hospitals')}
          {stat(all.filter((h) => h.services.includes('IPD')).length, 'IPD')}
          {stat(all.filter((h) => h.services.includes('OPD')).length, 'OPD')}
        </div>
        <div className="h-layout">
          <HospitalMap hospitals={pins} />
          <section className="stack" style={{ gap: 12 }}>
            <div className="row wrap hc-tools">
              <SearchBox
                value={text}
                onChange={(q) => {
                  setText(q)
                  setSearch({ q })
                }}
                placeholder={`Search hospitals in ${city}`}
                label={`Search hospitals in ${city}`}
              />
              <Seg label="Filter hospitals" options={FILTERS} value={search.filter} onChange={(filter) => setSearch({ filter })} />
            </div>
            <div className="stack" style={{ gap: 10 }}>
              <span className="small muted" role="status">
                {list.length} found
              </span>
              {shown.length ? (
                <Stagger className="card flush h-list">
                  {shown.map((h) => (
                    <StaggerItem key={h.id}>
                      <HospitalRow hospital={h} />
                    </StaggerItem>
                  ))}
                </Stagger>
              ) : (
                <div className="card flush h-list">
                  <p className="small muted" style={{ padding: 16 }}>
                    {text.trim() ? 'No hospital matches that search.' : 'No hospitals for this filter.'}
                  </p>
                </div>
              )}
              {list.length > shown.length && (
                <button className="btn btn-secondary btn-block" onClick={() => setMore({ for: listKey, n: limit + PAGE })}>
                  Show more ({list.length - shown.length} left)
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
