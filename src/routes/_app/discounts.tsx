import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Tile } from '@/components/app/glyph'
import { useAccess } from '@/lib/access'
import { BRAND } from '@/lib/whitelabel'

export const Route = createFileRoute('/_app/discounts')({
  staticData: { title: 'Discount Locator', back: { to: '/', label: 'Home' } },
  component: Screen,
})

const CATEGORIES = ['All', 'Labs', 'Dental', 'Pharmacy', 'Optical', 'Radiology'] as const

/**
 * Discount locator: partner labs, dentists, pharmacies and opticians that give a discount on showing the health card
 * (useful when the OPD limit is used up or a service is not covered). Crescent Care's team adds the partners from the
 * admin side; until then the list is empty.
 */
function Screen() {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('All')
  // a free account has no health card and no OPD limit to run out of
  const corporate = useAccess().access === 'corporate'
  return (
    <div className="m-page">
      <header className="m-ph is-plain">
        <h1>Discount locator</h1>
        <p>
          {corporate
            ? 'Show your health card at partner labs, dentists, pharmacies and opticians and save, even when your OPD limit is used up.'
            : 'Discounts at partner labs, dentists, pharmacies and opticians near you.'}
        </p>
      </header>
      <div className="m-chips" role="group" aria-label="Category">
        {CATEGORIES.map((c) => (
          <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="m-empty">
        <Tile name="tag" tone="amber" size={64} />
        <b>Partners coming soon</b>
        <span>{BRAND.name} is adding discount partners in your city. They will appear here with their address, discount and directions.</span>
      </div>
    </div>
  )
}
