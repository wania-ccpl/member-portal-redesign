import { createFileRoute } from '@tanstack/react-router'
import { useHospitals, useMe } from '@/api/queries'
import { Booking } from '@/components/hospitals/booking'
import { EmptyState, ErrorState, LoadingCards } from '@/components/states'

/** Book from a hospital's page: that hospital is fixed. Book New on Appointments opens /book, where it is picked. */
export const Route = createFileRoute('/_app/book/$hospitalId')({
  staticData: { title: 'Book Appointment', back: false },
  component: Screen,
})

function Screen() {
  const { hospitalId } = Route.useParams()
  const hospitals = useHospitals()
  const me = useMe()

  if (hospitals.isPending || me.isPending) return <LoadingCards />
  if (hospitals.error || me.error) {
    return (
      <ErrorState
        error={hospitals.error ?? me.error}
        onRetry={() => void Promise.all([hospitals.refetch(), me.refetch()])}
      />
    )
  }
  const h = hospitals.data.find((x) => x.id === hospitalId)
  if (!h || !me.data.people.length) return <EmptyState>Hospital not found.</EmptyState>
  // only hospitals whose departments, doctors and appointment email are set up take online requests
  if (!h.bookable) return <EmptyState>Online booking is not available for {h.name} yet. Please call {h.phone} to book.</EmptyState>
  return <Booking key={h.id} hospital={h} people={me.data.people} />
}
