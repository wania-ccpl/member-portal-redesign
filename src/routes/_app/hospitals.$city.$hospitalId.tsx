import { Link, createFileRoute } from '@tanstack/react-router'
import { useMemo } from 'react'
import { z } from 'zod'
import { useHospitals } from '@/api/queries'
import { BackLink } from '@/components/back-link'
import { Icon } from '@/components/icon'
import { PageHero } from '@/components/page-hero'
import { SaveHeart } from '@/components/save-heart'
import { EmptyState, ErrorState, LoadingCards } from '@/components/states'
import { hasPosition, provinceOf } from '@/components/hospitals/hospitals'
import { HospitalMap, ServiceChips } from '@/components/hospitals/parts'
import { slug } from '@/lib/format'
import { directionsUrl } from '@/components/app/sheets'

export const Route = createFileRoute('/_app/hospitals/$city/$hospitalId')({
  staticData: { title: 'Panel Hospitals', back: false },
  // kept so old links (?from=near) still open
  validateSearch: z.object({ from: z.enum(['near']).optional().catch(undefined) }),
  component: Screen,
})

/** One hospital: Call, Directions and Book together (Book works only where the admin set up online booking). */
function Screen() {
  const { city: cityKey, hospitalId } = Route.useParams()
  const hospitals = useHospitals()
  const h = hospitals.data?.find((x) => x.id === hospitalId && slug(x.city) === cityKey)
  const pins = useMemo(() => (h ? [h] : []), [h])

  if (hospitals.isPending) return <LoadingCards />
  if (hospitals.error) return <ErrorState error={hospitals.error} onRetry={() => void hospitals.refetch()} />
  if (!h) return <EmptyState>Hospital not found.</EmptyState>

  return (
    <>
      <BackLink to="/hospitals" search={{ city: cityKey }}>
        Back to hospitals
      </BackLink>
      <PageHero
        eyebrow={[h.city, provinceOf(h.city)].filter(Boolean).join(', ')}
        title={h.name}
        morph={`h-${h.id}`}
        actions={<SaveHeart id={h.id} name={h.name} className="save-heart-hero" />}
      />
      <div className="h-actions">
        <a className="h-act" href={`tel:${h.phone}`}>
          <Icon name="phone" size={20} />
          Call
        </a>
        <a className="h-act" href={directionsUrl(h)} target="_blank" rel="noopener noreferrer">
          <Icon name="pin" size={20} />
          Directions
        </a>
        {h.bookable ? (
          <Link className="h-act primary" to="/book/$hospitalId" params={{ hospitalId: h.id }}>
            <Icon name="cal" size={20} />
            Book
          </Link>
        ) : (
          <button type="button" className="h-act" disabled aria-describedby="h-book-note">
            <Icon name="cal" size={20} />
            Book
          </button>
        )}
      </div>
      {!h.bookable && (
        <p id="h-book-note" className="small muted" style={{ margin: '8px 2px 0' }}>
          Online booking for this hospital is coming soon. Please call to book for now.
        </p>
      )}
      <div className="h-layout" style={{ marginTop: 16 }}>
        <section className="card stack" style={{ gap: 14 }}>
          {h.area && (
            <div className="h-info">
              <Icon name="pin" size={18} />
              <span>
                {h.area}, {h.city}
              </span>
            </div>
          )}
          {h.phone && (
            <div className="h-info">
              <Icon name="phone" size={18} />
              <a href={`tel:${h.phone}`}>{h.phone}</a>
            </div>
          )}
          {h.email && (
            <div className="h-info">
              <Icon name="mail" size={18} />
              <a href={`mailto:${h.email}`}>{h.email}</a>
            </div>
          )}
          {h.specialities.length > 0 && (
            <div className="h-info">
              <Icon name="steth" size={18} />
              <span>{h.specialities.join(', ')}</span>
            </div>
          )}
          <div className="h-chips">
            <ServiceChips hospital={h} />
            {h.cashless && <span className="h-chip">Cashless with your card</span>}
          </div>
        </section>
        {hasPosition(h) && <HospitalMap hospitals={pins} />}
      </div>
    </>
  )
}
