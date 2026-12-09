/*
  Pure helpers for the panel hospital and booking screens (prototype CITIES, hResults, hCityList, kmFrom,
  SPECS, specOpts). No React here, so they are unit-tested on their own.
*/
import type { Hospital, HospitalService } from '@/api/types'
import { slug } from '@/lib/format'

/** Province shown under a city's name (prototype CITIES). Cities come from the hospital list itself. */
const PROVINCE: Record<string, string> = {
  Karachi: 'Sindh',
  Lahore: 'Punjab',
  Islamabad: 'Islamabad Capital Territory',
  Rawalpindi: 'Punjab',
  Faisalabad: 'Punjab',
  Peshawar: 'Khyber Pakhtunkhwa',
  Quetta: 'Balochistan',
  Hyderabad: 'Sindh',
  Multan: 'Punjab',
}
export const provinceOf = (city: string) => PROVINCE[city] ?? ''

export interface City {
  name: string
  /** URL segment, e.g. "karachi" */
  key: string
  count: number
}

/** Every city with panel hospitals, most hospitals first (prototype V.hospitals). */
export function citiesOf(hospitals: Hospital[]): City[] {
  const counts = new Map<string, number>()
  for (const h of hospitals) counts.set(h.city, (counts.get(h.city) ?? 0) + 1)
  return [...counts]
    .map(([name, count]) => ({ name, key: slug(name), count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

/** Name, area or speciality contains the search text (prototype hResults / hCityList). */
export function matches(h: Hospital, q: string): boolean {
  const t = q.trim().toLowerCase()
  return !t || `${h.name} ${h.area} ${h.specialities.join(', ')}`.toLowerCase().includes(t)
}

export type ServiceFilter = 'all' | HospitalService

/** A city's list after the All / IPD / OPD filter and the search box. */
export function filterHospitals(list: Hospital[], filter: ServiceFilter, q: string): Hospital[] {
  return list.filter((h) => (filter === 'all' || h.services.includes(filter)) && matches(h, q))
}

export type LatLng = [number, number]

/** Great-circle distance in km (prototype kmFrom). */
export function kmFrom([a, b]: LatLng, [c, d]: LatLng): number {
  const r = Math.PI / 180
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(x))
}

/** Has a map position (some panel hospitals are not in the address sheet yet). */
export const hasPosition = (h: Pick<Hospital, 'lat' | 'lng'>) => Number.isFinite(h.lat) && Number.isFinite(h.lng)

/**
 * Drops map positions that sit far from the rest of their city (the address sheet has wrong coordinates, e.g. a
 * Karachi hospital placed in Balochistan): one stray pin zooms the city map out to the whole country. The hospital
 * stays in the list, without a pin.
 */
export function dropStrayPins(list: Hospital[], maxKm = 40): Hospital[] {
  const byCity = new Map<string, Hospital[]>()
  for (const h of list) if (hasPosition(h)) byCity.set(h.city, [...(byCity.get(h.city) ?? []), h])
  const centre = new Map<string, LatLng>()
  const mid = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)]!
  for (const [city, hs] of byCity) centre.set(city, [mid(hs.map((h) => h.lat)), mid(hs.map((h) => h.lng))])
  return list.map((h) =>
    hasPosition(h) && kmFrom(centre.get(h.city)!, [h.lat, h.lng]) > maxKm ? { ...h, lat: NaN, lng: NaN } : h,
  )
}

/** The city whose hospital is nearest to the member (their current city); undefined when no hospital has a pin. */
export const cityNear = (hospitals: Hospital[], at: LatLng) => nearest(hospitals, at, 1)[0]?.hospital.city

/** The `limit` nearest hospitals with their distance, nearest first (prototype hNear: 20). */
export function nearest(hospitals: Hospital[], from: LatLng, limit = 20): { hospital: Hospital; km: number }[] {
  return hospitals
    .filter(hasPosition)
    .map((hospital) => ({ hospital, km: kmFrom(from, [hospital.lat, hospital.lng]) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, limit)
}

/** "3.4 km" under 10 km, "27 km" above. */
export const kmLabel = (km: number) => `${km < 10 ? km.toFixed(1) : Math.round(km)} km`

/** Bookable specialties: [key sent to the API, title, problems it covers] (prototype SPECS). */
export const SPECS = [
  ['General physician', 'General Physician', 'Fever, flu, general check-up'],
  ['Cardiology', 'Cardiologist', 'Heart, blood pressure, chest pain'],
  ['Orthopaedics', 'Orthopaedic Surgeon', 'Bones, joints, back pain'],
  ['Gynaecology', 'Gynaecologist', 'Women’s health, maternity'],
  ['Paediatrics', 'Paediatrician', 'Child healthcare'],
  ['Eye', 'Eye Specialist', 'Eyesight, cataracts, vision'],
] as const

export type Spec = (typeof SPECS)[number]

/** Specialties whose title or problems contain the search (prototype specOpts: "back pain" finds orthopaedics). */
export function findSpecs(q: string): readonly Spec[] {
  const t = q.trim().toLowerCase()
  return SPECS.filter(([, title, about]) => `${title} ${about}`.toLowerCase().includes(t))
}

/** At least 10 digits (a Pakistani mobile or landline with area code), spaces and dashes allowed. */
export const isPhone = (v: string) => /^[\d\s()+-]+$/.test(v.trim()) && v.replace(/\D/g, '').length >= 10

/** Google Maps directions to a place (opens the app on phones); no API key needed. */
export const directionsUrl = (h: Pick<Hospital, 'name' | 'city' | 'lat' | 'lng'>) =>
  Number.isFinite(h.lat) && Number.isFinite(h.lng) && h.lat !== null
    ? `https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${h.name} ${h.city}`)}`

/**
 * The first number when the sheet lists several, and how to dial it: "Ph: 055-3735211 (055) 3253901" -> 055-3735211,
 * "(051) 111 786 005" stays whole. Groups are added while the number stays a Pakistani length (12 digits; 13 with +92).
 * Empty when there is no number ("N/A").
 */
export function mainPhone(phone: string): { show: string; dial: string } {
  const first = phone.split(/[,;/]/)[0] ?? ''
  const start = first.search(/\(?\+?\d/)
  if (start < 0) return { show: '', dial: '' }
  const rest = first.slice(start)
  const max = /^\(?\+?92/.test(rest) ? 13 : 12
  let digits = 0
  let end = 0
  for (const m of rest.matchAll(/[^\s-]+/g)) {
    const n = m[0].replace(/\D/g, '').length
    if (!n || (digits >= 10 && digits + n > max)) break
    digits += n
    end = m.index + m[0].length
  }
  const show = rest.slice(0, end).replace(/[\s-]+$/, '')
  return { show, dial: show.replace(/[^\d+]/g, '') }
}

const SMALL = new Set(['of', 'and', 'the', 'for', 'in', 'at', 'by', 'e'])
/**
 * A hospital name as a title, for display: "Al-faisal hospital" -> "Al-Faisal Hospital". Only words that start in
 * lower case change, so short forms the sheet already capitalises (CMH, PAF, ENT, M.H.) are left as they are.
 */
export function nameCase(name: string): string {
  return name
    .trim()
    .split(/(\s+)/)
    .map((w, i) =>
      /\s/.test(w) || (i > 0 && SMALL.has(w))
        ? w
        : w
            .split('-')
            .map((p) => (/^[a-z]/.test(p) ? p[0]!.toUpperCase() + p.slice(1) : p))
            .join('-'),
    )
    .join('')
}
