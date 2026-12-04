import { Link, createFileRoute } from '@tanstack/react-router'
import { useMemo } from 'react'
import { z } from 'zod'
import { useHospitals } from '@/api/queries'
import { BackLink } from '@/components/back-link'
import { Icon } from '@/components/icon'
import { PageHero } from '@/components/page-hero'
import { EmptyState, ErrorState, LoadingCards } from '@/components/states'
import { provinceOf } from '@/components/hospitals/hospitals'
import { HospitalMap, ServiceChips } from '@/components/hospitals/parts'
import { slug } from '@/lib/format'

export const Route = createFileRoute('/_app/hospitals/$city/$hospitalId')({
  staticData: { title: 'Panel Hospitals', back: false },
  // from=near when opened from Hospitals near you, so the back link returns there
  validateSearch: z.object({ from: z.enum(['near']).optional().catch(undefined) }),
  component: Screen,
})

function Screen() {
  const { city: cityKey, hospitalId } = Route.useParams()
  const { from } = Route.useSearch()
  const hospitals = useHospitals()
  const h = hospitals.data?.find((x) => x.id === hospitalId && slug(x.city) === cityKey)
  const pins = useMemo(() => (h ? [h] : []), [h])

  if (hospitals.isPending) return <LoadingCards />
  if (hospitals.error) return <ErrorState error={hospitals.error} onRetry={() => void hospitals.refetch()} />
  if (!h) return <EmptyState>Hospital not found.</EmptyState>

  return (
    <>
      {from === 'near' ? (
        <BackLink to="/hospitals/near">Back to hospitals near you</BackLink>
      ) : (
        <BackLink to="/hospitals/$city" params={{ city: cityKey }}>
          Back to {h.city}
        </BackLink>
      )}
      <PageHero eyebrow={`${h.city}, ${provinceOf(h.city)}`} title={h.name} />
      <div className="h-layout">
        <section className="card stack" style={{ gap: 14 }}>
          <div className="h-info">
            <Icon name="pin" size={18} />
            <span>
              {h.area}, {h.city}
            </span>
          </div>
          <div className="h-info">
            <Icon name="phone" size={18} />
            <a href={`tel:${h.phone}`}>{h.phone}</a>
          </div>
          <div className="h-info">
            <Icon name="mail" size={18} />
            <a href={`mailto:${h.email}`}>{h.email}</a>
          </div>
          <div className="h-info">
            <Icon name="steth" size={18} />
            <span>{h.specialities.join(', ')}</span>
          </div>
          <div className="h-chips">
            <ServiceChips hospital={h} />
            {h.cashless && <span className="h-chip">Cashless with your card</span>}
          </div>
          <div className="stack" style={{ gap: 8, marginTop: 4 }}>
            {h.bookable ? (
              <Link className="btn btn-primary btn-block" to="/book/$hospitalId" params={{ hospitalId: h.id }}>
                <Icon name="cal" /> Book appointment
              </Link>
            ) : (
              <p className="small muted" style={{ margin: 0 }}>
                Online booking is not available for this hospital yet. Please call to book.
              </p>
            )}
            <div className="row" style={{ gap: 8 }}>
              <a className="btn btn-secondary grow" href={`tel:${h.phone}`}>
                <Icon name="phone" /> Call
              </a>
              <a
                className="btn btn-secondary grow"
                href={`https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="pin" /> Directions
              </a>
            </div>
          </div>
        </section>
        <HospitalMap hospitals={pins} />
      </div>
    </>
  )
}
