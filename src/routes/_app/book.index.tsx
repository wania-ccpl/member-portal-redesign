import { Link, createFileRoute } from '@tanstack/react-router'
import { useHospitals, useMe } from '@/api/queries'
import { Booking } from '@/components/hospitals/booking'
import { EmptyState, ErrorState, LoadingCards } from '@/components/states'

/** Book New on Appointments: the booking form straight away, with the hospital picked on it (only those that take online requests). */
export const Route = createFileRoute('/_app/book/')({
  staticData: { title: 'Book Appointment', back: false },
  component: Screen,
})

function Screen() {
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
  const open = hospitals.data.filter((h) => h.bookable)
  if (!me.data.people.length) return <EmptyState>No one on this account to book for.</EmptyState>
  if (!open.length) {
    return (
      <EmptyState icon="hosp" title="Online booking is not open yet">
        <p className="small muted" style={{ marginTop: 6, maxWidth: 340 }}>
          Call the hospital to book for now. Find its number in the panel hospitals list.
        </p>
        <Link className="btn btn-primary" to="/hospitals" style={{ marginTop: 16 }}>
          See panel hospitals
        </Link>
      </EmptyState>
    )
  }
  return <Booking choices={open} people={me.data.people} />
}
