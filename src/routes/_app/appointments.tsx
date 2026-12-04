import { Link, createFileRoute } from "@tanstack/react-router";
import { useAppointments, useMe } from "@/api/queries";
import { Icon } from "@/components/icon";
import { Stagger, StaggerItem } from "@/components/motion";
import { PageHero } from "@/components/page-hero";
import { EmptyState, ErrorState, LoadingCards } from "@/components/states";
import { date } from "@/lib/format";

export const Route = createFileRoute("/_app/appointments")({
  staticData: { title: "Appointment History" },
  component: Screen,
});

function Screen() {
  const appointments = useAppointments();
  const me = useMe();
  const nameOf = (id: string) =>
    me.data?.people.find((p) => p.id === id)?.name ?? "";

  return (
    <>
      <PageHero
        title="Appointment History"
        actions={
          <Link className="btn btn-primary" to="/hospitals">
            <Icon name="plus" /> Book New
          </Link>
        }
      />

      {appointments.isPending ? (
        <LoadingCards count={2} />
      ) : appointments.error ? (
        <ErrorState
          error={appointments.error}
          onRetry={() => void appointments.refetch()}
        />
      ) : !appointments.data.length ? (
        <EmptyState>No appointments booked yet.</EmptyState>
      ) : (
        // a table on laptops; portal.css stacks each row as a card on phones (.ap-k labels appear)
        <Stagger
          className="card flush ap-list"
          role="table"
          aria-label="Appointment History"
        >
          <div className="ap-row ap-head" role="row">
            <span role="columnheader">Doctor</span>
            <span role="columnheader">Hospital</span>
            <span role="columnheader">Patient</span>
            <span role="columnheader">Requested</span>
            <span role="columnheader">Status</span>
          </div>
          {appointments.data.map((a) => (
            <StaggerItem key={a.id} className="ap-row" role="row">
              <span
                className="row"
                style={{ gap: 12, minWidth: 0 }}
                role="cell"
              >
                <span
                  className="service-icon-box"
                  style={{
                    background: "var(--success-soft)",
                    color: "var(--success)",
                    flexShrink: 0,
                  }}
                >
                  <Icon name="cal" />
                </span>
                <span style={{ minWidth: 0 }}>
                  <b style={{ color: "var(--ink)" }}>{a.doctorName}</b>
                  <span className="small muted" style={{ display: "block" }}>
                    {a.specialty}
                    {a.doctorTimes ? ` · ${a.doctorTimes}` : ""}
                  </span>
                </span>
              </span>
              <span role="cell">
                <span className="ap-k">Hospital</span>
                {a.hospitalName}
                <span className="small muted" style={{ display: "block" }}>
                  {a.hospitalEmail}
                </span>
              </span>
              <span role="cell">
                <span className="ap-k">Patient</span>
                {nameOf(a.patientId)}
              </span>
              <span role="cell">
                <span className="ap-k">Requested</span>
                {date(a.sentAt)}
                <span className="small muted" style={{ display: "block" }}>
                  {a.ref}
                </span>
              </span>
              <span role="cell">
                <span className="pill t-teal">Request sent</span>
              </span>
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </>
  );
}
