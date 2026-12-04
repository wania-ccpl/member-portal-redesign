/*
  Leaflet map of hospitals (prototype mountMaps), OpenStreetMap tiles. Loaded on demand through
  <HospitalMap> in parts.tsx, so Leaflet and its CSS stay out of the screens' first chunk. The map is
  supplementary: every hospital on it is also in the list beside it.
*/
import 'leaflet/dist/leaflet.css'
import { circleMarker, layerGroup, map as leafletMap, tileLayer, type LatLngTuple, type LayerGroup, type Map as LeafletMap } from 'leaflet'
import { useRouter } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import type { Hospital } from '@/api/types'
import { slug } from '@/lib/format'
import type { LatLng } from './hospitals'
import { hasPosition, kmFrom } from './hospitals'

export interface HospitalMapProps {
  hospitals: Hospital[]
  /** the member's position (Near me), drawn as a blue dot */
  me?: LatLng
  /** popups link to the hospital with ?from=near, so its back link returns to the near list */
  from?: 'near'
}

const PAKISTAN: LatLngTuple = [30.4, 69.3]

export default function HospitalMapView({ hospitals, me, from }: HospitalMapProps) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<{ map: LeafletMap; pins: LayerGroup } | null>(null)
  const router = useRouter()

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
    pins.clearLayers()
    const brand = getComputedStyle(document.documentElement).getPropertyValue('--brand').trim() || '#1d3bb8'
    // hospitals without a map position (not yet in the address sheet) stay in the list but get no pin
    const pts: LatLngTuple[] = hospitals.filter(hasPosition).map((h) => {
      const to = '/hospitals/$city/$hospitalId' as const
      const params = { city: slug(h.city), hospitalId: h.id }
      const search = from ? { from } : {}
      // a real link (opens in a new tab with Ctrl/Cmd), routed in-app on a plain click
      const a = document.createElement('a')
      a.href = router.buildLocation({ to, params, search }).href
      a.textContent = h.name
      a.addEventListener('click', (e) => {
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        void router.navigate({ to, params, search })
      })
      circleMarker([h.lat, h.lng], { radius: 7, color: '#ffffff', weight: 2, fillColor: brand, fillOpacity: 1 }).bindPopup(a).addTo(pins)
      return [h.lat, h.lng]
    })
    // the member's dot, and the view around it, only when they are in this city (not 1,000 km away)
    if (me && pts.some((p) => kmFrom(me, [p[0], p[1]]) < 30)) {
      circleMarker(me, { radius: 7, color: '#ffffff', weight: 3, fillColor: '#0ea5e9', fillOpacity: 1 }).bindPopup('You are here').addTo(pins)
      pts.push(me)
    }
    if (pts.length > 1) m.fitBounds(pts, { padding: [32, 32], maxZoom: 15 })
    else m.setView(pts[0] ?? PAKISTAN, pts.length ? 15 : 5)
  }, [hospitals, me, from, router])

  return <div ref={el} className="hmap" role="region" aria-label="Map of the hospitals in the list" />
}
