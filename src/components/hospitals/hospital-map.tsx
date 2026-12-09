/*
  Leaflet map of hospitals (prototype mountMaps), OpenStreetMap tiles. Loaded on demand through
  <HospitalMap> in parts.tsx, so Leaflet and its CSS stay out of the screens' first chunk. The map is
  supplementary: every hospital on it is also in the list beside it.

  `desk` (laptops, the Hospitals screen): a quieter grey map, brand pins with a cross, pins close together grouped
  into a number bubble that opens up when clicked, a popup with Call and Directions, and the map tied to the list:
  `active` grows that hospital's pin, and clicking a pin calls `onPick` so the list can show its card. Without
  `desk` the map is exactly as before (phones, tablets and the other screens).
*/
import 'leaflet/dist/leaflet.css'
import {
  circleMarker,
  divIcon,
  latLngBounds,
  layerGroup,
  map as leafletMap,
  marker,
  tileLayer,
  type LatLngTuple,
  type LayerGroup,
  type Map as LeafletMap,
  type Marker,
} from 'leaflet'
import { useRouter } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import type { Hospital } from '@/api/types'
import { slug } from '@/lib/format'
import type { LatLng } from './hospitals'
import { directionsUrl, hasPosition, kmFrom, mainPhone, nameCase } from './hospitals'

export interface HospitalMapProps {
  hospitals: Hospital[]
  /** the member's position (Near me), drawn as a blue dot */
  me?: LatLng
  /** popups link to the hospital with ?from=near, so its back link returns to the near list */
  from?: 'near'
  /** laptops: the richer map (see the note at the top) */
  desk?: boolean
  /** desk: the hospital whose pin is shown larger (the card under the mouse in the list) */
  active?: string | null
  /** desk: a pin was clicked */
  onPick?: (id: string) => void
  /** desk: the IPD or OPD filter is on, so every pin and number bubble takes that one colour */
  only?: 'IPD' | 'OPD'
}

const PAKISTAN: LatLngTuple = [30.4, 69.3]
/** A design-system colour (palette.css) for the map's own drawing, which cannot take a CSS variable. */
const tokenColour = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
/** desk: pins closer than this (screen pixels) share one number bubble; from this zoom on, every pin is its own */
const GROUP_PX = 46
const GROUP_UNTIL_ZOOM = 16

/** IPD pins blue, OPD dark green, a hospital with both half and half (the right half green); a white outline over all */
type PinKind = 'ipd' | 'opd' | 'both'
const kindOf = (h: Hospital): PinKind =>
  h.services.includes('IPD') ? (h.services.includes('OPD') ? 'both' : 'ipd') : 'opd'
const BODY = 'M16 38.5s12.5-11.9 12.5-22.2a12.5 12.5 0 0 0-25 0C3.5 26.6 16 38.5 16 38.5z'
const RIGHT_HALF = 'M16 38.5s12.5-11.9 12.5-22.2A12.5 12.5 0 0 0 16 3.8z'
const pinIcons: Record<PinKind, ReturnType<typeof divIcon>> = Object.fromEntries(
  (['ipd', 'opd', 'both'] as const).map((k) => [
    k,
    divIcon({
      className: `hpin-wrap ${k}`,
      html:
        `<svg class="hpin" viewBox="0 0 32 40" aria-hidden="true"><path class="hpin-body" d="${BODY}"/>` +
        (k === 'both' ? `<path class="hpin-half" d="${RIGHT_HALF}"/>` : '') +
        `<path class="hpin-line" d="${BODY}"/><path class="hpin-x" d="M16 10.5v11M10.5 16h11"/></svg>`,
      iconSize: [32, 40],
      iconAnchor: [16, 38],
      popupAnchor: [0, -34],
    }),
  ]),
) as Record<PinKind, ReturnType<typeof divIcon>>
const groupIcon = (n: number) =>
  divIcon({
    className: 'hpin-wrap',
    html: `<span class="hpin-group" aria-hidden="true">${n}</span>`,
    iconSize: [42, 42],
    iconAnchor: [21, 21],
  })

export default function HospitalMapView({ hospitals, me, from, desk = false, active = null, onPick, only }: HospitalMapProps) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<{ map: LeafletMap; pins: LayerGroup } | null>(null)
  const router = useRouter()
  // desk: the drawn pins by hospital id, and the groups (bubble + the ids in it), to mark the active one
  const singles = useRef(new Map<string, Marker>())
  const groups = useRef<{ ids: Set<string>; m: Marker }[]>([])
  const activeRef = useRef(active)
  const pickRef = useRef(onPick)
  useEffect(() => {
    pickRef.current = onPick
  }, [onPick])

  // create once, destroy on unmount
  useEffect(() => {
    const m = leafletMap(el.current!, { scrollWheelZoom: false })
    tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap' }).addTo(m)
    map.current = { map: m, pins: layerGroup().addTo(m) }
    return () => {
      m.remove()
      map.current = null
    }
  }, [])

  // redraw the pins and fit them whenever the list changes
  useEffect(() => {
    if (!map.current) return
    const { map: m, pins } = map.current
    const to = '/hospitals/$city/$hospitalId' as const
    const linkTo = (h: Hospital, text: string, className?: string) => {
      const params = { city: slug(h.city), hospitalId: h.id }
      const search = from ? { from } : {}
      // a real link (opens in a new tab with Ctrl/Cmd), routed in-app on a plain click
      const a = document.createElement('a')
      a.href = router.buildLocation({ to, params, search }).href
      a.textContent = text
      if (className) a.className = className
      a.addEventListener('click', (e) => {
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        void router.navigate({ to, params, search })
      })
      return a
    }
    const located = hospitals.filter(hasPosition)
    const pts: LatLngTuple[] = located.map((h) => [h.lat, h.lng])

    /** desk popup: name (opens the hospital), area, services, Call and Directions */
    const popupOf = (h: Hospital) => {
      const box = document.createElement('div')
      box.className = 'hpop'
      box.append(linkTo(h, nameCase(h.name), 'hpop-name'))
      if (h.area) {
        const s = document.createElement('span')
        s.className = 'hpop-addr'
        s.textContent = h.area
        box.append(s)
      }
      const tags = document.createElement('span')
      tags.className = 'hpop-tags'
      for (const s of h.services) {
        const t = document.createElement('span')
        t.className = `hpop-tag ${s.toLowerCase()}`
        t.textContent = s
        tags.append(t)
      }
      if (h.cashless) {
        const t = document.createElement('span')
        t.className = 'hpop-tag ok'
        t.textContent = 'Cashless'
        tags.append(t)
      }
      box.append(tags)
      const acts = document.createElement('div')
      acts.className = 'hpop-acts'
      const phone = mainPhone(h.phone)
      if (phone.dial) {
        const call = document.createElement('a')
        call.href = `tel:${phone.dial}`
        call.title = phone.show
        call.textContent = 'Call'
        acts.append(call)
      }
      const dir = document.createElement('a')
      dir.href = directionsUrl(h)
      dir.target = '_blank'
      dir.rel = 'noopener noreferrer'
      dir.textContent = 'Directions'
      acts.append(dir)
      box.append(acts)
      return box
    }

    /** desk: pins near each other (at this zoom) share one bubble; clicking it zooms in to them */
    const drawDesk = () => {
      pins.clearLayers()
      singles.current.clear()
      groups.current = []
      const z = m.getZoom()
      const buckets: { items: Hospital[]; at: ReturnType<LeafletMap['project']> }[] = []
      for (const h of located) {
        const at = m.project([h.lat, h.lng], z)
        const near = z >= GROUP_UNTIL_ZOOM ? undefined : buckets.find((b) => b.at.distanceTo(at) < GROUP_PX)
        if (near) near.items.push(h)
        else buckets.push({ items: [h], at })
      }
      for (const b of buckets) {
        if (b.items.length === 1) {
          const h = b.items[0]!
          const kind = only === 'IPD' ? 'ipd' : only === 'OPD' ? 'opd' : kindOf(h)
          const pin = marker([h.lat, h.lng], { icon: pinIcons[kind], title: nameCase(h.name), riseOnHover: true, keyboard: true })
          pin.bindPopup(popupOf(h), { className: 'hpop-wrap', closeButton: false, maxWidth: 260, minWidth: 220 })
          pin.on('click', () => pickRef.current?.(h.id))
          pin.addTo(pins)
          singles.current.set(h.id, pin)
        } else {
          const lat = b.items.reduce((s, h) => s + h.lat, 0) / b.items.length
          const lng = b.items.reduce((s, h) => s + h.lng, 0) / b.items.length
          const bubble = marker([lat, lng], { icon: groupIcon(b.items.length), title: `${b.items.length} hospitals here: zoom in`, keyboard: true })
          bubble.on('click', () => m.fitBounds(latLngBounds(b.items.map((h) => [h.lat, h.lng])), { padding: [70, 70], maxZoom: GROUP_UNTIL_ZOOM + 1 }))
          bubble.addTo(pins)
          groups.current.push({ ids: new Set(b.items.map((h) => h.id)), m: bubble })
        }
      }
      if (me && pts.some((p) => kmFrom(me, [p[0], p[1]]) < 30)) {
        circleMarker(me, { radius: 7, color: tokenColour('--dot-ring', '#ffffff'), weight: 3, fillColor: tokenColour('--series-b', '#0f8d99'), fillOpacity: 1 }).bindPopup('You are here').addTo(pins)
      }
      markActive()
    }

    const drawPlain = () => {
      pins.clearLayers()
      const brand = getComputedStyle(document.documentElement).getPropertyValue('--brand').trim() || '#1d3bb8'
      // hospitals without a map position (not yet in the address sheet) stay in the list but get no pin
      for (const h of located) {
        circleMarker([h.lat, h.lng], { radius: 7, color: tokenColour('--dot-ring', '#ffffff'), weight: 2, fillColor: brand, fillOpacity: 1 }).bindPopup(linkTo(h, h.name)).addTo(pins)
      }
      if (me && pts.some((p) => kmFrom(me, [p[0], p[1]]) < 30)) {
        circleMarker(me, { radius: 7, color: tokenColour('--dot-ring', '#ffffff'), weight: 3, fillColor: tokenColour('--series-b', '#0f8d99'), fillOpacity: 1 }).bindPopup('You are here').addTo(pins)
      }
    }

    // the member's dot, and the view around it, only when they are in this city (not 1,000 km away)
    const view = [...pts]
    if (me && pts.some((p) => kmFrom(me, [p[0], p[1]]) < 30)) view.push(me)
    if (view.length > 1) m.fitBounds(view, desk ? { padding: [44, 44], maxZoom: 15 } : { padding: [32, 32], maxZoom: 15 })
    else m.setView(view[0] ?? PAKISTAN, view.length ? 15 : 5)

    if (!desk) {
      drawPlain()
      return
    }
    drawDesk()
    m.on('zoomend', drawDesk)
    return () => {
      m.off('zoomend', drawDesk)
    }
  }, [hospitals, me, from, router, desk, only])

  /** desk: grow the active hospital's pin, or ring the bubble it is in */
  function markActive() {
    const id = activeRef.current
    for (const [hid, pin] of singles.current) {
      const on = hid === id
      pin.getElement()?.classList.toggle('is-active', on)
      if (on) pin.setZIndexOffset(1000)
      else pin.setZIndexOffset(0)
    }
    for (const g of groups.current) g.m.getElement()?.classList.toggle('is-active', !!id && g.ids.has(id))
  }
  useEffect(() => {
    activeRef.current = active
    if (desk) markActive()
  })

  return <div ref={el} className={`hmap${desk ? ' hmap-desk' : ''}${desk && only ? ` hmap-only-${only.toLowerCase()}` : ''}`} role="region" aria-label="Map of the hospitals in the list" />
}
