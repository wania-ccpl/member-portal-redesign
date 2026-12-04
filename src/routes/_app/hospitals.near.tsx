import { createFileRoute } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useHospitals } from '@/api/queries'
import { BackLink } from '@/components/back-link'
import { Icon } from '@/components/icon'
import { Stagger, StaggerItem } from '@/components/motion'
import { PageHero } from '@/components/page-hero'
import { ErrorState, LoadingCards } from '@/components/states'
import { kmLabel, nearest } from '@/components/hospitals/hospitals'
import { HospitalMap, HospitalRow, useMyLocation } from '@/components/hospitals/parts'

export const Route = createFileRoute('/_app/hospitals/near')({
  staticData: { title: 'Panel Hospitals', back: false },
  component: Screen,
})

function Screen() {
  const hospitals = useHospitals()
  const { position, locate, pending, failed } = useMyLocation()
  const list = useMemo(() => (position && hospitals.data ? nearest(hospitals.data, position) : []), [position, hospitals.data])
  const pins = useMemo(() => list.map((x) => x.hospital), [list])

  if (!position) {
    return (
      <>
        <BackLink to="/hospitals">Back to cities</BackLink>
        <div className="card empty-state">
          <h3 className="h3">Location not shared</h3>
          {failed && <p className="small muted">Location is turned off. Search by city instead.</p>}
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => void locate()} disabled={pending}>
            <Icon name="pin" /> Use my location
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <BackLink to="/hospitals">Back to cities</BackLink>
      <PageHero eyebrow="Around your current location" title="Hospitals near you" />
      {hospitals.isPending ? (
        <LoadingCards />
      ) : hospitals.error ? (
        <ErrorState error={hospitals.error} onRetry={() => void hospitals.refetch()} />
      ) : (
        <div className="h-layout">
          <HospitalMap hospitals={pins} me={position} from="near" />
          <section className="stack" style={{ gap: 12 }}>
            <span className="small muted">{list.length} nearest panel hospitals</span>
            <Stagger className="card flush h-list">
              {list.map(({ hospital, km }) => (
                <StaggerItem key={hospital.id}>
                  <HospitalRow
                    hospital={hospital}
                    from="near"
                    extra={
                      <span className="h-km">
                        <Icon name="pin" size={14} />
                        {kmLabel(km)}
                      </span>
                    }
                  />
                </StaggerItem>
              ))}
            </Stagger>
          </section>
        </div>
      )}
    </>
  )
}
