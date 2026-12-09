import { useState } from 'react'
import { useHospitals } from '@/api/queries'
import type { Hospital } from '@/api/types'
import { Glyph, Tile } from '@/components/app/glyph'
import { Sheet } from '@/components/sheet'
import { BRAND } from '@/lib/whitelabel'

/** The 24/7 helpline: Crescent Care's, or the white-label partner's (lib/whitelabel.ts). */
export const HELPLINE = BRAND.helpline
export const HELPLINE_TEL = BRAND.helplineTel

/** Google Maps directions to a place (opens the app on phones); no API key needed. */
export const directionsUrl = (h: Pick<Hospital, 'name' | 'city' | 'lat' | 'lng'>) =>
  Number.isFinite(h.lat) && Number.isFinite(h.lng) && h.lat !== null
    ? `https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${h.name} ${h.city}`)}`

/** "Temporarily unavailable" / "coming soon" (Pharmacy, Lab tests, AI Vitals). */
export function SoonSheet({ open, title, text, onClose }: { open: boolean; title: string; text: string; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} label={title} title={<b style={{ fontSize: 19 }}>{title}</b>}>
      <div className="m-sheet-body">
        <p className="m-sheet-text">{text}</p>
        <button className="m-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </Sheet>
  )
}

/**
 * The red SOS button, on every page (phone Home's cover panel, the top bar everywhere else, the band headers).
 * It opens Emergency help and asks for the member's location for the nearest hospitals. The sheet, and with it the
 * panel-hospital list, loads only once SOS is first tapped, so the button adds nothing to a page's download.
 */
export function SosButton({ className = 'nv-sos', tour }: { className?: string; tour?: string }) {
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState(false)
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null)
  const start = () => {
    setOpened(true)
    setOpen(true)
    navigator.geolocation?.getCurrentPosition((pos) => setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude }), () => undefined, {
      timeout: 6000,
    })
  }
  return (
    <>
      <button type="button" className={className} onClick={start} aria-haspopup="dialog" aria-label="SOS: emergency help" data-tour={tour}>
        <Glyph name="alert" size={18} />
        <span aria-hidden="true">SOS</span>
      </button>
      {opened && <SosSheet open={open} onClose={() => setOpen(false)} here={here} />}
    </>
  )
}

const km = (a: { lat: number; lng: number }, h: Hospital) => Math.hypot((h.lat - a.lat) * 111, (h.lng - a.lng) * 101)

/**
 * Emergency: call 1122 (Edhi 115 if busy), the helpline, share location, the nearest panel hospitals.
 * `here` is the member's position when they shared it; otherwise the list falls back to the panel's first hospitals.
 */
export function SosSheet({ open, onClose, here }: { open: boolean; onClose: () => void; here: { lat: number; lng: number } | null }) {
  const hospitals = useHospitals()
  const located = (hospitals.data ?? []).filter((h) => Number.isFinite(h.lat) && h.lat !== null)
  const nearest = here ? [...located].sort((a, b) => km(here, a) - km(here, b)).slice(0, 3) : located.slice(0, 3)
  const shareText = here ? `I need help. My location: https://www.google.com/maps?q=${here.lat},${here.lng}` : 'I need help. Please call me.'
  return (
    <Sheet open={open} onClose={onClose} label="Emergency help" title={<b style={{ fontSize: 19 }}>Emergency help</b>}>
      <div className="m-sheet-body">
        <p className="m-sheet-text">In a life-threatening emergency, call 1122 first.</p>
        <a className="m-sos-call" href="tel:1122">
          <Glyph name="phone" size={30} />
          <div>
            <b>Call ambulance · 1122</b>
            <span>Edhi 115 if 1122 is busy</span>
          </div>
        </a>
        <a className="m-srow" href={`tel:${HELPLINE_TEL}`}>
          <Tile name="head" tone="blue" size={44} />
          <div>
            <b>{BRAND.name} helpline</b>
            <span>{HELPLINE} · cashless admission and pre-approval</span>
          </div>
        </a>
        <a className="m-srow" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">
          <Tile name="pin" tone="teal" size={44} />
          <div>
            <b>Share my location</b>
            <span>Send it to family on WhatsApp</span>
          </div>
        </a>
        {nearest.length > 0 && (
          <>
            <p className="m-sheet-h">{here ? 'Nearest panel hospitals' : 'Panel hospitals'}</p>
            {nearest.map((h) => (
              <a key={h.id} className="m-srow" href={directionsUrl(h)} target="_blank" rel="noopener noreferrer">
                <Tile name="hosp" tone="red" size={44} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b>{h.name}</b>
                  <span>
                    {here ? `${km(here, h).toFixed(1)} km · ` : `${h.city} · `}panel · cashless
                  </span>
                </div>
                <span className="m-go">Go</span>
              </a>
            ))}
          </>
        )}
        <p className="m-fine">Police 15 · Fire 16 · Motorway 130. {BRAND.name} does not send ambulances.</p>
      </div>
    </Sheet>
  )
}
