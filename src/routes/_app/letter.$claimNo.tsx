import { Link, createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ApiError } from "@/api/errors";
import { useClaim, useMe } from "@/api/queries";
import type { Claim, Me } from "@/api/types";
import { DocFit } from "@/components/doc-fit";
import { Icon } from "@/components/icon";
import { ErrorState, LoadingCards } from "@/components/states";
import { RELATION_LABEL, amount, date } from "@/lib/format";
import "@/styles/claims.css";
import { BRAND } from "@/lib/whitelabel";

export const Route = createFileRoute("/_app/letter/$claimNo")({
  staticData: { title: "Approval Letter", back: false },
  component: Screen,
});

function Screen() {
  const { claimNo } = Route.useParams();
  const claim = useClaim(claimNo);
  const me = useMe();
  const c = claim.data;

  let body: ReactNode;
  if ((claim.error && !c) || me.error) {
    const err = me.error ?? claim.error;
    body =
      err instanceof ApiError && err.status === 404 ? (
        <div className="card empty-state">Letter not found.</div>
      ) : (
        <ErrorState
          error={err}
          onRetry={() => void (me.error ? me.refetch() : claim.refetch())}
        />
      );
  } else if (!c || !me.data) {
    body = <LoadingCards count={1} />;
  } else if (!c.letter) {
    body = <div className="card empty-state">Letter not found.</div>;
  } else {
    body = <Letter claim={c} me={me.data} />;
  }

  return (
    <div className="stack" style={{ maxWidth: 860, margin: "20px auto" }}>
      <div className="row between wrap no-print">
        <Link
          className="btn btn-ghost"
          to="/claims/$claimNo"
          params={{ claimNo }}
        >
          <Icon name="back" /> Back to claim
        </Link>
        <button
          className="btn btn-primary"
          onClick={() => window.print()}
          disabled={!c?.letter}
        >
          <Icon name="down" /> Print / Download PDF
        </button>
      </div>
      {body}
    </div>
  );
}

/** Prototype V.letter: the A4 letter, scaled down to the screen width; a tap shows it full size (scrolls). */
function Letter({ claim: c, me }: { claim: Claim; me: Me }) {
  const L = c.letter!;
  const p = me.people.find((x) => x.id === c.patientId);
  const cardNo = p?.cards.find((x) => x.policyId === c.policyId)?.cardNo ?? "";

  return (
    <DocFit
      label="Pre-authorisation letter"
      style={{ background: "#fff", padding: 44, color: "#111" }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderBottom: "2px solid #111",
          paddingBottom: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>
            CRESCENT CARE PVT. LTD.
          </div>
          <div>Credit Pre-Authorisation Department</div>
          <div className="small">
            Letter No: <b>{L.no}</b> | Date: {date(L.issued)}
          </div>
        </div>
        <img src={BRAND.logo} alt="Logo" style={{ height: 44 }} />
      </div>

      <div
        style={{
          margin: "20px 0",
          background: "#f3f4f6",
          padding: 12,
          borderRadius: 4,
          textAlign: "center",
        }}
      >
        <b style={{ fontSize: 15 }}>
          PRE-AUTHORISATION / GUARANTEE OF PAYMENT LETTER
        </b>
      </div>

      <p style={{ fontSize: 12.5 }}>
        To: <b>{c.place.toUpperCase()}</b>
        <br />
        Assalam-o-Alaikum,
      </p>
      <p style={{ fontSize: 12, margin: "8px 0" }}>
        Please be informed that the following patient is covered under our
        policy. You are requested to extend cashless in-patient treatment as per
        the limits below:
      </p>

      <table className="bx" style={{ fontSize: 12, marginTop: 10 }}>
        <tbody>
          <tr>
            <th style={{ width: "30%" }}>Patient Name</th>
            <td>
              <b>{p?.name.toUpperCase()}</b>
            </td>
          </tr>
          <tr>
            <th>Relationship</th>
            <td>{p && RELATION_LABEL[p.relation]}</td>
          </tr>
          <tr>
            <th>Employee Name</th>
            <td>
              {me.name} ({me.company})
            </td>
          </tr>
          <tr>
            <th>Card Number</th>
            <td>{cardNo}</td>
          </tr>
          <tr>
            <th>Approved Limit</th>
            <td>
              <b style={{ fontSize: 14, color: "var(--brand)" }}>
                PKR {amount(c.approved ?? 0)}
              </b>
            </td>
          </tr>
          <tr>
            <th>Length of Stay</th>
            <td>{L.stayDays === null ? '—' : `${L.stayDays} Days`}</td>
          </tr>
          <tr>
            <th>Admission Diagnosis</th>
            <td>{L.diagnosis ?? '—'}</td>
          </tr>
        </tbody>
      </table>

      <div
        style={{
          marginTop: 36,
          display: "flex",
          justifyContent: "space-between",
          fontSize: 12,
        }}
      >
        <div>
          Approved By:
          <br />
          <b>{L.approvedBy ?? BRAND.name}</b>
          <br />
          Medical Claims Department
        </div>
        <div style={{ textAlign: "right" }}>
          Employee Signature &amp; Seal
          <br />
          <b>{me.name}</b>
        </div>
      </div>
    </DocFit>
  );
}
