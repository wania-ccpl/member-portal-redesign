/* Pieces shared by the panel hospital screens (prototype hRow, cityTile, svcChips, .seg, .h-search, nearMe). */
import { Link } from '@tanstack/react-router'
import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query'
import { type ReactNode, type Ref, Suspense, lazy, useState } from 'react'
import { toast } from 'sonner'
import type { Hospital } from '@/api/types'
import { Icon } from '@/components/icon'
import { slug } from '@/lib/format'
import { type City, type LatLng, kmLabel } from './hospitals'
import type { HospitalMapProps } from './hospital-map'
import '@/styles/hospitals.css'
import { SaveHeart } from '@/components/save-heart'

// ------------------------------------------------------------------------------------------------- map

function MapOff() {
  return (
    <div className="hmap">
      <p className="hm-off">The map could not load. Check your internet connection.</p>
    </div>
  )
}

const LeafletMap = lazy(() => import('./hospital-map').catch(() => ({ default: MapOff })))

/** The Leaflet map, loaded after the list so the list never waits for it. */
export function HospitalMap(props: HospitalMapProps) {
  return (
    <Suspense fallback={<div className="hmap skel" aria-hidden="true" />}>
      <LeafletMap {...props} />
    </Suspense>
  )
}

// ------------------------------------------------------------------------------------------- list items

export function ServiceChips({ hospital }: { hospital: Hospital }) {
  return hospital.services.map((s) => (
    <span key={s} className={`h-chip ${s.toLowerCase()}`}>
      {s}
    </span>
  ))
}

/** One hospital in a list: name, area, IPD/OPD, distance when known; Online booking marked. `extra` sits before the name. */
export function HospitalRow({
  hospital: h,
  extra,
  from,
  km,
  showCity,
}: {
  hospital: Hospital
  extra?: ReactNode
  from?: 'near'
  km?: number
  showCity?: boolean
}) {
  return (
    <Link
      className="h-row"
      data-morph={`h-${h.id}`}
      to="/hospitals/$city/$hospitalId"
      params={{ city: slug(h.city), hospitalId: h.id }}
      search={from ? { from } : {}}
    >
      {extra}
      <div className="grow" style={{ minWidth: 0 }}>
        <b className="h-name">{h.name}</b>
        <span className="h-addr">{[h.area, showCity || !h.area ? h.city : ''].filter(Boolean).join(', ')}</span>
        <div className="h-chips">
          <ServiceChips hospital={h} />
          {h.bookable && <span className="h-chip book">Online booking</span>}
          {km !== undefined && <span className="h-dist">{kmLabel(km)}</span>}
        </div>
      </div>
      <SaveHeart id={h.id} name={h.name} />
      <Icon name="chev" size={18} className="h-chev" />
    </Link>
  )
}

export function CityTile({ city }: { city: City }) {
  return (
    <Link className="hc-tile" to="/hospitals/$city" params={{ city: city.key }}>
      <span className="hc-ico">
        <Icon name="pin" size={18} />
      </span>
      <span style={{ minWidth: 0 }}>
        <b>{city.name}</b>
        <span>
          {city.count} hospital{city.count === 1 ? '' : 's'}
        </span>
      </span>
    </Link>
  )
}

// ---------------------------------------------------------------------------------------------- controls

/** Prototype .seg: a row of toggle buttons, one pressed. */
export function Seg<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly (readonly [T, string])[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([k, text]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}>
          {text}
        </button>
      ))}
    </div>
  )
}

/** Prototype .h-search: search field with the magnifier inside. */
export function SearchBox({
  value,
  onChange,
  placeholder,
  label,
  className = 'h-search grow',
  inputRef,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  label: string
  className?: string
  inputRef?: Ref<HTMLInputElement>
}) {
  return (
    <label className={className}>
      <Icon name="search" size={18} />
      <input
        ref={inputRef}
        className="input"
        type="search"
        placeholder={placeholder}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

// ------------------------------------------------------------------------------------------- my location

// Held in the query cache (memory only, never the URL or storage) so the near list survives a visit to a
// hospital and back. Fetched only when the member asks: no permission prompt on page load.
const myLocation = queryOptions({
  queryKey: ['hospitals', 'my-location'],
  queryFn: () =>
    new Promise<LatLng>((resolve, reject) =>
      navigator.geolocation.getCurrentPosition((p) => resolve([p.coords.latitude, p.coords.longitude]), reject, {
        timeout: 10000,
      }),
    ),
  staleTime: Infinity,
  gcTime: 30 * 60_000,
  retry: false,
})

/** The member's position (prototype nearMe): `locate()` asks for it, with the prototype's toasts. */
export function useMyLocation() {
  const qc = useQueryClient()
  const position = useQuery({ ...myLocation, enabled: false }).data
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function locate(): Promise<LatLng | null> {
    if (!('geolocation' in navigator)) {
      toast('Your browser cannot share location. Search by city instead.')
      setFailed(true)
      return null
    }
    const id = toast.loading('Getting your location…')
    setPending(true)
    try {
      const at = await qc.fetchQuery({ ...myLocation, staleTime: 0 })
      toast.dismiss(id)
      setFailed(false)
      return at
    } catch {
      toast('Location is turned off. Search by city instead.', { id })
      setFailed(true)
      return null
    } finally {
      setPending(false)
    }
  }

  return { position, locate, pending, failed }
}
