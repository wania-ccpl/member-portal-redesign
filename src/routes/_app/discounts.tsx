import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { BrandMarks } from '@/components/app/brand-marks'
import { SosButton } from '@/components/app/sheets'
import { Art } from '@/components/home/guest-art'
import { Icon } from '@/components/icon'
import { useAccess } from '@/lib/access'
import { useMediaQuery } from '@/lib/use-media-query'
import { BRAND } from '@/lib/whitelabel'

export const Route = createFileRoute('/_app/discounts')({
  staticData: { title: 'Discount Locator', back: { to: '/', label: 'Home' } },
  component: Screen,
})

const CATEGORIES = ['All', 'Labs', 'Dental', 'Pharmacy', 'Optical', 'Radiology'] as const
type Category = (typeof CATEGORIES)[number]

/** What each partner will show once listed (the empty state previews it). */
const PREVIEW = [
  { icon: 'pin', title: 'Address', text: 'Where the partner is in your city' },
  { icon: 'percent', title: 'Discount', text: 'How much you save on the bill' },
  { icon: 'arrow', title: 'Directions', text: 'One tap to open the route in Maps' },
] as const

/**
 * Discount locator: partner labs, dentists, pharmacies and opticians that give a discount on showing the health card
 * (useful when the OPD limit is used up or a service is not covered). Crescent Care's team adds the partners from the
 * admin side; until then the list is empty.
 */
function Screen() {
  const [cat, setCat] = useState<Category>('All')
  const phone = useMediaQuery('(max-width: 767px)')
  // a free account has no health card and no OPD limit to run out of
  const corporate = useAccess().access === 'corporate'
  const where = cat === 'All' ? 'discount partners' : `${cat === 'Labs' ? 'lab' : cat.toLowerCase()} partners`
  return (
    <div className="m-page dc">
      <header className="m-ph">
        <div className="m-bar">
          <BrandMarks />
          <SosButton className="nv-sos m-bar-sos" />
        </div>
        <h1>Discount locator</h1>
        <p>
          {corporate
            ? 'Show your health card at partner labs, dentists, pharmacies and opticians and save, even when your OPD limit is used up.'
            : 'Discounts at partner labs, dentists, pharmacies and opticians near you.'}
        </p>
      </header>

      <section className="dc-sec" aria-labelledby="dc-h">
        <div className="dc-head">
          <h2 id="dc-h">Partners</h2>
          {/* phones: one dropdown (the chips ran off the screen); larger screens: the chips in a row */}
          {phone && (
            <label className="dc-pick">
              <Icon name="tag" size={16} />
              <span className="sr-only">Category</span>
              <select value={cat} onChange={(e) => setCat(e.target.value as Category)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All categories' : c}
                  </option>
                ))}
              </select>
              <Icon name="chevd" size={16} />
            </label>
          )}
        </div>
        {!phone && (
          <div className="m-chips dc-chips" role="group" aria-label="Category">
            {CATEGORIES.map((c) => (
              <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>
                {c}
              </button>
            ))}
          </div>
        )}

        <div className="dc-empty">
          <div className="dc-empty-top">
            <Art name="discount" size={phone ? 88 : 104} />
            <div>
              <span className="dc-soon">Coming soon</span>
              <b>No {where} yet</b>
              <p>{BRAND.name} is adding discount partners in your city. Each one will be listed here with:</p>
            </div>
          </div>
          <ul className="dc-preview">
            {PREVIEW.map((p) => (
              <li key={p.title}>
                <span className="dc-ic">
                  <Icon name={p.icon} size={18} />
                </span>
                <span>
                  <b>{p.title}</b>
                  <small>{p.text}</small>
                </span>
              </li>
            ))}
          </ul>
          <Link className="btn btn-secondary dc-alt" to="/hospitals">
            <Icon name="hosp" size={18} /> Find a panel hospital meanwhile
          </Link>
        </div>
      </section>
    </div>
  )
}
