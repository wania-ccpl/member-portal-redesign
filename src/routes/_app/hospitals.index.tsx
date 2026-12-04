import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { z } from 'zod'
import type { Hospital } from '@/api/types'
import { useHospitals } from '@/api/queries'
import { Icon } from '@/components/icon'
import { ErrorState, LoadingCards } from '@/components/states'
import { citiesOf, cityNear, filterHospitals, hasPosition, kmFrom } from '@/components/hospitals/hospitals'
import { HospitalMap, HospitalRow, SearchBox, Seg, useMyLocation } from '@/components/hospitals/parts'
import { slug } from '@/lib/format'

export const Route = createFileRoute('/_app/hospitals/')({
  staticData: { title: 'Panel Hospitals', tabbar: true },
  // city ('all' = every city; none yet = take it from the member's location), search text, IPD/OPD filter
  validateSearch: z.object({
    city: z.string().optional().catch(undefined),
    q: z.string().default('').catch(''),
    filter: z.enum(['all', 'IPD', 'OPD']).default('all').catch('all'),
  }),
  component: Screen,
})

const FILTERS = [
  ['all', 'All'],
  ['IPD', 'IPD'],
  ['OPD', 'OPD'],
] as const
const PAGE = 25

/**
 * Hospitals and booking in one place. Opens on the member's current city (from their location; the biggest city
 * when location is off), nearest first. The city picker shows other cities or all of them.
 */
function Screen() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const hospitals = useHospitals()
  const { position, locate, pending } = useMyLocation()
  const [text, setText] = useState(search.q)
  const [limit, setLimit] = useState(PAGE)
  const data = hospitals.data
  const cities = useMemo(() => citiesOf(data ?? []), [data])

  const setSearch = (next: Partial<typeof search>) => {
    setLimit(PAGE)
    void navigate({ search: (s) => ({ ...s, ...next }), replace: true })
  }

  /** Ask for the location and open the member's own city. */
  const nearMe = async () => {
    if (!data) return
    const at = await locate()
    const city = at && cityNear(data, at)
    setSearch({ city: city ? slug(city) : (search.city ?? cities[0]?.key) })
  }

  // first visit: pick the city from the location (asked once), else the city with most hospitals
  const asked = useRef(false)
  useEffect(() => {
    if (!data || search.city || asked.current) return
    asked.current = true
    void nearMe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, search.city])

  const city = search.city ?? ''
  const cityName = cities.find((c) => c.key === city)?.name
  const list = useMemo(() => {
    const inCity = (data ?? []).filter((h) => city === 'all' || slug(h.city) === city)
    const found = filterHospitals(inCity, search.filter, text)
    if (!position) return found.map((h) => ({ h, km: undefined }))
    // nearest first; hospitals without a map position go last
    return found
      .map((h) => ({ h, km: hasPosition(h) ? kmFrom(position, [h.lat, h.lng]) : undefined }))
      .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity))
  }, [data, city, search.filter, text, position])
  const pins = useMemo<Hospital[]>(() => (city === 'all' ? [] : list.map((x) => x.h)), [list, city])

  if (hospitals.isPending) return <LoadingCards />
  if (hospitals.error) return <ErrorState error={hospitals.error} onRetry={() => void hospitals.refetch()} />

  const shown = list.slice(0, limit)
  return (
    <div className="stack hx">
      <div className="hx-top">
        <label className="hx-city">
          <Icon name="pin" size={18} />
          <select
            aria-label="City"
            value={city}
            onChange={(e) => {
              setText('')
              setSearch({ city: e.target.value, q: '' })
            }}
          >
            {!city && <option value="">Finding your city…</option>}
            <option value="all">All cities ({data?.length ?? 0})</option>
            {cities.map((c) => (
              <option key={c.key} value={c.key}>
                {c.name} ({c.count})
              </option>
            ))}
          </select>
          <Icon name="chevd" size={16} />
        </label>
        <button type="button" className="hx-near" onClick={() => void nearMe()} disabled={pending} aria-pressed={!!position}>
          <Icon name="pin" size={16} /> {pending ? 'Locating…' : 'Near me'}
        </button>
      </div>

      <SearchBox
        value={text}
        onChange={(q) => {
          setText(q)
          setSearch({ q })
        }}
        placeholder={cityName ? `Search in ${cityName}` : 'Search hospitals'}
        label="Search hospitals"
        className="h-search"
      />
      <Seg label="Filter hospitals" options={FILTERS} value={search.filter} onChange={(filter) => setSearch({ filter })} />

      {city && city !== 'all' && pins.some(hasPosition) && <HospitalMap hospitals={pins} me={position} />}

      <span className="small muted" role="status">
        {list.length} hospital{list.length === 1 ? '' : 's'}
        {cityName ? ` in ${cityName}` : city === 'all' ? ' in all cities' : ''}
        {position ? ', nearest first' : ''}
      </span>
      {shown.length ? (
        <div className="card flush h-list">
          {shown.map(({ h, km }) => (
            <HospitalRow key={h.id} hospital={h} km={km} showCity={city === 'all'} />
          ))}
        </div>
      ) : (
        <p className="small muted card">{text.trim() ? 'No hospital matches that search.' : 'No hospitals for this filter.'}</p>
      )}
      {list.length > shown.length && (
        <button className="btn btn-secondary btn-block" onClick={() => setLimit(limit + PAGE)}>
          Show more ({list.length - shown.length} left)
        </button>
      )}
    </div>
  )
}
