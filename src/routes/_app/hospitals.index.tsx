import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { z } from 'zod'
import { useHospitals } from '@/api/queries'
import { ErrorState, LoadingCards } from '@/components/states'
import { citiesOf, cityNear, filterHospitals, hasPosition, kmFrom } from '@/components/hospitals/hospitals'
import { useMyLocation } from '@/components/hospitals/parts'
import { DeskHospitals } from '@/components/hospitals/hospitals-desk'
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

  if (hospitals.isPending) return <LoadingCards />
  if (hospitals.error) return <ErrorState error={hospitals.error} onRetry={() => void hospitals.refetch()} />

  // every screen size: the laptop layout (phones and tablets stack the map above the list, hospitals.css)
  return (
    <DeskHospitals
      total={data?.length ?? 0}
      cities={cities}
      city={city}
      cityName={cityName}
      onCity={(key) => {
        setText('')
        setSearch({ city: key, q: '' })
      }}
      text={text}
      onText={(q) => {
        setText(q)
        setSearch({ q })
      }}
      filter={search.filter}
      onFilter={(filter) => setSearch({ filter })}
      list={list}
      limit={limit}
      setLimit={setLimit}
      position={position}
      pending={pending}
      nearMe={() => void nearMe()}
    />
  )
}
