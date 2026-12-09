/*
  Panel Hospitals on every screen size. Laptops (>= 1024px): every control in one row, the list on the left and the
  map beside it, held in view while the list scrolls. Phones and tablets: the controls in rows and the map above the
  list (hospitals.css). The two are tied: the card under the mouse grows its pin on the map, and clicking a pin
  brings its card into view and marks it.
*/
import { Link } from '@tanstack/react-router'
import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Hospital } from '@/api/types'
import { Icon } from '@/components/icon'
import { slug } from '@/lib/format'
import { SaveHeart } from '@/components/save-heart'
import { type City, type LatLng, type ServiceFilter, directionsUrl, hasPosition, kmLabel, mainPhone, nameCase } from './hospitals'
import { HospitalMap } from './parts'
import { Dropdown } from '@/components/dropdown'

type Sort = 'suggested' | 'az' | 'near'
type Item = { h: Hospital; km: number | undefined }

const FILTERS = [
  ['all', 'All'],
  ['IPD', 'IPD'],
  ['OPD', 'OPD'],
] as const
const PAGE = 25
const SPRING = { type: 'spring', stiffness: 480, damping: 38, mass: 0.9 } as const

export interface DeskHospitalsProps {
  total: number
  cities: City[]
  city: string
  cityName?: string
  onCity: (key: string) => void
  text: string
  onText: (q: string) => void
  filter: ServiceFilter
  onFilter: (f: ServiceFilter) => void
  /** the hospitals for this city, filter and search (nearest first when the position is known) */
  list: Item[]
  limit: number
  setLimit: (n: number) => void
  position?: LatLng
  pending: boolean
  nearMe: () => void
}

export function DeskHospitals(p: DeskHospitalsProps) {
  const { list, limit, setLimit, position, city, cityName } = p
  const [sort, setSort] = useState<Sort>(position ? 'near' : 'suggested')
  const [hover, setHover] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const all = city === 'all'

  // Near me turns on "Nearest"; "Nearest" without a position asks for it
  const hadPosition = useRef(!!position)
  useEffect(() => {
    if (position && !hadPosition.current) setSort('near')
    hadPosition.current = !!position
  }, [position])

  const sorted = useMemo(() => {
    if (sort === 'az') return [...list].sort((a, b) => nameCase(a.h.name).localeCompare(nameCase(b.h.name)))
    if (sort === 'near') return list // already nearest first when there is a position
    // suggested: hospitals that take online booking first, otherwise as listed
    return [...list].sort((a, b) => Number(!!b.h.bookable) - Number(!!a.h.bookable))
  }, [list, sort])
  const shown = sorted.slice(0, limit)
  const pins = useMemo(() => list.map((x) => x.h), [list])
  const mapped = pins.some(hasPosition)

  /** a pin was clicked: show its card (loading more of the list if it is further down) and mark it */
  const pick = (id: string) => {
    const at = sorted.findIndex((x) => x.h.id === id)
    if (at >= limit) setLimit(Math.ceil((at + 1) / PAGE) * PAGE)
    setPicked(id)
  }
  useEffect(() => {
    if (!picked) return
    const card = document.getElementById(`hk-${picked}`)
    card?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })
    const t = setTimeout(() => setPicked(null), 2400)
    return () => clearTimeout(t)
  }, [picked])

  const where = cityName ? ` in ${cityName}` : all ? ' in all cities' : ''

  return (
    <div className="hk">
      <div className="hk-bar">
        <div className="hk-city">
          <Dropdown
            pill
            icon="pin"
            aria-label="City"
            heading="City"
            placeholder="Finding your city…"
            value={city}
            onChange={p.onCity}
            options={[
              { value: 'all', label: `All cities (${p.total})`, icon: 'hosp' },
              ...p.cities.map((c) => ({ value: c.key, label: c.name, sub: `${c.count} hospitals` })),
            ]}
          />
        </div>

        <label className="hk-search">
          <Icon name="search" size={18} />
          <input
            type="search"
            value={p.text}
            onChange={(e) => p.onText(e.target.value)}
            placeholder={cityName ? `Search hospitals in ${cityName}` : 'Search hospitals'}
            aria-label="Search hospitals by name or area"
          />
          {p.text && (
            <button type="button" className="hk-clear" onClick={() => p.onText('')} aria-label="Clear search">
              <Icon name="close" size={14} />
            </button>
          )}
        </label>

        <FilterSeg value={p.filter} onChange={p.onFilter} />

        <button type="button" className="hk-near" onClick={p.nearMe} disabled={p.pending} aria-pressed={!!position}>
          <Icon name="pin" size={16} /> {p.pending ? 'Locating…' : 'Near me'}
        </button>
      </div>

      <div className={`hk-grid${mapped ? '' : ' no-map'}`}>
        <section className="hk-list" aria-label="Hospitals">
          <div className="hk-head">
            <span role="status">
              <b>{list.length}</b> hospital{list.length === 1 ? '' : 's'}
              {where}
            </span>
            <div className="hk-sort">
              <span>Sort</span>
              <Dropdown
                pill
                icon="list"
                aria-label="Sort"
                heading="Sort hospitals"
                value={sort}
                onChange={(v) => {
                  const next = v as Sort
                  setSort(next)
                  setLimit(PAGE)
                  if (next === 'near' && !position) p.nearMe()
                }}
                options={[
                  { value: 'suggested', label: 'Online booking first', sub: 'Hospitals you can book online come first', icon: 'cal' },
                  { value: 'az', label: 'Name, A to Z', icon: 'list' },
                  { value: 'near', label: 'Nearest to me', sub: 'Uses your location', icon: 'pin' },
                ]}
              />
            </div>
          </div>

          {shown.length ? (
            <div className="hk-cards">
              {shown.map(({ h, km }) => (
                <HospitalCard
                  key={h.id}
                  h={h}
                  km={km}
                  showCity={all}
                  active={hover === h.id}
                  picked={picked === h.id}
                  onActive={(on) => setHover(on ? h.id : null)}
                />
              ))}
            </div>
          ) : (
            <div className="hk-empty">
              <b>{p.text.trim() ? 'No hospital matches that search' : 'No hospitals for this filter'}</b>
              <span>Try another name or area, or pick a different city.</span>
              {p.text.trim() && (
                <button type="button" className="hk-btn" onClick={() => p.onText('')}>
                  Clear search
                </button>
              )}
            </div>
          )}

          {sorted.length > shown.length && (
            <button type="button" className="hk-more" onClick={() => setLimit(limit + PAGE)}>
              Show more ({sorted.length - shown.length} left)
            </button>
          )}
        </section>

        {mapped && (
          <aside className="hk-map" aria-label="Map">
            <HospitalMap hospitals={pins} me={position} desk active={hover ?? picked} onPick={pick} only={p.filter === 'all' ? undefined : p.filter} />
            <div className="hk-legend" aria-hidden="true">
              {p.filter !== 'OPD' && <span><i /> IPD</span>}
              {p.filter !== 'IPD' && <span><i className="opd" /> OPD</span>}
              {p.filter === 'all' && <span><i className="both" /> Both</span>}
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

/** All / IPD / OPD with a filled pill that slides to the chosen one */
function FilterSeg({ value, onChange }: { value: ServiceFilter; onChange: (f: ServiceFilter) => void }) {
  const group = useId()
  const reduce = useReducedMotion()
  return (
    <LayoutGroup id={group}>
      <div className="hk-seg" role="group" aria-label="Show hospitals for">
        {FILTERS.map(([k, label]) => {
          const on = value === k
          return (
            <button key={k} type="button" className={`s-${k.toLowerCase()}`} aria-pressed={on} onClick={() => onChange(k)} title={k === 'IPD' ? 'Admission (in-patient)' : k === 'OPD' ? 'Doctor visits (out-patient)' : undefined}>
              {on && <motion.span layoutId="hk-seg-glide" className={`hk-seg-glide g-${k.toLowerCase()}`} transition={reduce ? { duration: 0 } : SPRING} />}
              {k !== 'all' && <span className={`hk-dot ${k.toLowerCase()}`} aria-hidden="true" />}
              <span>{label}</span>
            </button>
          )
        })}
      </div>
    </LayoutGroup>
  )
}

/** One hospital: name (opens it), where, what it covers, and Call / Directions / Book right on the card */
function HospitalCard({
  h,
  km,
  showCity,
  active,
  picked,
  onActive,
}: {
  h: Hospital
  km?: number
  showCity: boolean
  active: boolean
  picked: boolean
  onActive: (on: boolean) => void
}) {
  const specs = h.specialities.filter(Boolean)
  const more = specs.length - 2
  const phone = mainPhone(h.phone)
  const place = [h.area, showCity || !h.area ? h.city : ''].filter(Boolean).join(', ')
  return (
    <article
      id={`hk-${h.id}`}
      data-morph={`h-${h.id}`}
      className={`hk-card${active ? ' is-active' : ''}${picked ? ' is-picked' : ''}`}
      onMouseEnter={() => onActive(true)}
      onMouseLeave={() => onActive(false)}
      onFocus={() => onActive(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onActive(false)
      }}
    >
      <div className="hk-top">
        <div className="hk-who">
          <Link className="hk-name" to="/hospitals/$city/$hospitalId" params={{ city: slug(h.city), hospitalId: h.id }}>
            {nameCase(h.name)}
          </Link>
          {place && <span className="hk-addr">{place}</span>}
        </div>
        {km !== undefined && <span className="hk-km">{kmLabel(km)}</span>}
        <SaveHeart id={h.id} name={nameCase(h.name)} />
      </div>

      <div className="hk-tags">
        {h.services.map((s) => (
          <span key={s} className={`hk-tag ${s.toLowerCase()}`} title={s === 'IPD' ? 'Admission (in-patient)' : 'Doctor visits (out-patient)'}>
            {s}
          </span>
        ))}
        {h.cashless && (
          <span className="hk-tag ok" title="Treatment billed to your insurer, nothing to pay up front">
            <Icon name="tick" size={12} /> Cashless
          </span>
        )}
        {specs.slice(0, 2).map((s) => (
          <span key={s} className="hk-tag soft">
            {s}
          </span>
        ))}
        {more > 0 && (
          <span className="hk-tag soft" title={specs.slice(2).join(', ')}>
            +{more} more
          </span>
        )}
      </div>

      <div className="hk-acts">
        {phone.dial && (
          <a className="hk-act" href={`tel:${phone.dial}`} title={h.phone} aria-label={`Call ${nameCase(h.name)}, ${phone.show}`}>
            <Icon name="phone" size={15} />
            <span className="hk-num">{phone.show}</span>
            <span className="hk-short">Call</span>
          </a>
        )}
        <a className="hk-act" href={directionsUrl(h)} target="_blank" rel="noopener noreferrer" aria-label={`Directions to ${nameCase(h.name)} (opens Google Maps)`}>
          <Icon name="arrow" size={15} />
          Directions
        </a>
        {h.bookable && (
          <Link className="hk-act primary" to="/book/$hospitalId" params={{ hospitalId: h.id }}>
            <Icon name="cal" size={15} />
            Book<span className="hk-long"> appointment</span>
          </Link>
        )}
      </div>
    </article>
  )
}
