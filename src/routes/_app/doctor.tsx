import { createFileRoute } from '@tanstack/react-router'
import { Icon } from '@/components/icon'
import { PageHero } from '@/components/page-hero'
import { Stagger, StaggerItem } from '@/components/motion'

export const Route = createFileRoute('/_app/doctor')({
  staticData: { title: 'Doctor Online' },
  component: Screen,
})

/** Crescent Care's video consultation app (prototype CONSULT_APP). */
const CONSULT_APP = import.meta.env.VITE_CONSULT_APP_URL || 'https://apps.crescentcare.co/consultation/'

const POINTS = [
  'Available Monday to Friday, 9:00 AM – 6:00 PM',
  'Covers you and all enrolled family members',
  'Cashless consultation included in your plan',
]

/** Prototype V.doctor. */
function Screen() {
  return (
    <>
      <PageHero title="Doctor Online" />
      <div className="card stack">
        <div className="row" style={{ gap: 16, alignItems: 'flex-start' }}>
          <div className="service-icon-box" style={{ width: 52, height: 52 }}>
            <Icon name="video" size={26} />
          </div>
          <div className="grow">
            <h2 className="h2">Video Call a General Physician (GP)</h2>
            <Stagger className="grid g3" style={{ gap: 10, marginTop: 18 }}>
              {POINTS.map((t) => (
                <StaggerItem key={t} className="tile row">
                  <Icon name="check" size={18} style={{ color: 'var(--success)', flexShrink: 0 }} /> {t}
                </StaggerItem>
              ))}
            </Stagger>
            <div style={{ marginTop: 24 }}>
              <a className="btn btn-primary" href={CONSULT_APP} target="_blank" rel="noopener noreferrer">
                <Icon name="video" /> Launch Consultation Portal
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
