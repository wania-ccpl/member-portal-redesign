import { createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { z } from 'zod'
import type { Hospital } from '@/api/types'
import { useHospitals } from '@/api/queries'
import { Icon } from '@/components/icon'
import { Stagger, StaggerItem } from '@/components/motion'
import { PageHero } from '@/components/page-hero'
import { ErrorState, LoadingCards } from '@/components/states'
import { type City, citiesOf, matches } from '@/components/hospitals/hospitals'
import { CityTile, HospitalRow, SearchBox, Seg, useMyLocation } from '@/components/hospitals/parts'

type Mode = 'city' | 'name'

export const Route = createFileRoute('/_app/hospitals/')({
  staticData: { title: 'Panel Hospitals', tabbar: true },
  // search text and Search by (City name | Hospital name), in the URL
  validateSearch: z.object({
    q: z.string().default('').catch(''),
    mode: z.enum(['city', 'name']).default('city').catch('city'),
  }),
  component: Screen,
})

const MODES = [
  ['city', 'City name'],
  ['name', 'Hospital name'],
] as const

function Screen() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const hospitals = useHospitals()
  const { locate, pending } = useMyLocation()
  // the field keeps its own value so typing never waits on the router; the URL follows it
  const [text, setText] = useState(search.q)
  const cities = useMemo(() => citiesOf(hospitals.data ?? []), [hospitals.data])

  const setSearch = (next: { q?: string; mode?: Mode }) =>
    void navigate({ search: (s) => ({ ...s, ...next }), replace: true })
  const nearMe = async () => {
    if (await locate()) void navigate({ to: '/hospitals/near' })
  }

  return (
    <>
      <PageHero
        title="Panel Hospitals"
        actions={
          <button className="btn btn-secondary" onClick={nearMe} disabled={pending}>
            <Icon name="pin" /> Near me
          </button>
        }
      />

      {hospitals.isPending ? (
        <LoadingCards />
      ) : hospitals.error ? (
        <ErrorState error={hospitals.error} onRetry={() => void hospitals.refetch()} />
      ) : (
        <div className="stack">
          <section className="card">
            <div className="row wrap h-search-row">
              <Seg label="Search by" options={MODES} value={search.mode} onChange={(mode) => setSearch({ mode })} />
              <SearchBox
                value={text}
                onChange={(q) => {
                  setText(q)
                  setSearch({ q })
                }}
                placeholder={search.mode === 'city' ? 'Search for a city' : 'Search for a hospital'}
                label="Search"
              />
            </div>
            <div className="h-results">
              <Results q={text} mode={search.mode} hospitals={hospitals.data} cities={cities} />
            </div>
          </section>

          <section>
            <div className="row between" style={{ marginBottom: 12 }}>
              <h2 className="h3">Cities</h2>
              <span className="small muted">
                {hospitals.data.length} hospitals in {cities.length} cities
              </span>
            </div>
            <Stagger className="hc-grid">
              {cities.map((c) => (
                <StaggerItem key={c.key}>
                  <CityTile city={c} />
                </StaggerItem>
              ))}
            </Stagger>
          </section>
        </div>
      )}
    </>
  )
}

/** Search results (prototype hResults): hospitals by name, or cities. */
function Results({ q, mode, hospitals, cities }: { q: string; mode: Mode; hospitals: Hospital[]; cities: City[] }) {
  const t = q.trim().toLowerCase()
  if (!t) return null
  if (mode === 'name') {
    const list = hospitals.filter((h) => matches(h, t)).slice(0, 20)
    if (!list.length) return <p className="small muted">No hospital matches that name.</p>
    return (
      <Stagger className="card flush h-list">
        {list.map((h) => (
          <StaggerItem key={h.id}>
            <HospitalRow hospital={h} />
          </StaggerItem>
        ))}
      </Stagger>
    )
  }
  const cs = cities.filter((c) => c.name.toLowerCase().includes(t))
  if (!cs.length) return <p className="small muted">We have no panel hospitals in that city yet.</p>
  return (
    <div className="hc-grid">
      {cs.map((c) => (
        <div key={c.key}>
          <CityTile city={c} />
        </div>
      ))}
    </div>
  )
}
