import { Link, createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { messageOf } from "@/api";
import { useCurrentPolicy, useSalient, useSalientPdf } from "@/api/queries";
import type { SalientBenefit, SalientFeatures } from "@/api/types";
import { DocFit } from "@/components/doc-fit";
import { Icon } from "@/components/icon";
import { PolicyPicker } from "@/components/policy-picker";
import { InsurerLogo } from "@/components/insurer-logo";
import { ErrorState, LoadingCards } from "@/components/states";
import { amount, date } from "@/lib/format";
import { BRAND, WL } from "@/lib/whitelabel";

export const Route = createFileRoute("/_app/salient")({
  staticData: { title: "Salient Features", back: false },
  component: Screen,
});

/**
 * Salient features as the printed A4 document, in the layout of CCPL's salient features documents (e.g. Engage
 * Digital): Crescent Care logo left, insurer logo right; who is insured, what is insured, one block per benefit in the
 * member's plan, the policy's exclusions/T&C, then how to use the cover. Fixed CCPL wording lives here; everything that
 * belongs to the policy (company, plan, relations, limits, rules, covered items, T&C) comes from the server.
 */
function Screen() {
  const { policy: p, me, isPending, error, refetch } = useCurrentPolicy();
  const salient = useSalient(p?.id);
  const failed = error ?? salient.error;
  const pdf = useSalientPdf();

  /** the server-made PDF, saved as a file (no print dialog, no browser date/URL headers) */
  const download = () => {
    if (!p || !salient.data) return;
    const policyNo = salient.data.policyNo;
    pdf.mutate(p.id, {
      onSuccess: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Salient Features - ${policyNo.replace(/[^\w.-]+/g, "-")}.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      },
      onError: (e) => toast.error(messageOf(e)),
    });
  };

  return (
    <div className="stack" style={{ maxWidth: 860, margin: "20px auto" }}>
      {/* Back on the left; the policy switch and Download on the right, in line with the document's edge */}
      <div className="row no-print sal-bar">
        <Link className="btn btn-ghost" to="/">
          <Icon name="back" /> Back
        </Link>
        <PolicyPicker />
        <button className="btn btn-primary" onClick={download} disabled={!salient.data || pdf.isPending}>
          <Icon name="down" /> {pdf.isPending ? "Preparing PDF…" : "Download PDF"}
        </button>
      </div>

      {failed ? (
        <ErrorState error={failed} onRetry={() => void (error ? refetch() : salient.refetch())} />
      ) : isPending || !p || !me || !salient.data ? (
        <LoadingCards count={2} />
      ) : (
        <Document s={salient.data} issuedTo={p.company ?? me.name} group={!!p.company} />
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ styles

// black and grey only, like a printed policy document
const INK = "#111";
const RULE = "#bdbdbd";
const DOC = { background: "#fff", color: INK, padding: "22px 44px 20px", fontFamily: "Calibri, Carlito, Arial, sans-serif", fontSize: 12.5, lineHeight: 1.6 } as const;
/** section headings: bold, uppercase, underlined, as on the printed documents */
const H2 = { fontSize: 12.5, fontWeight: 700, textTransform: "uppercase" as const, textDecoration: "underline", textUnderlineOffset: 3, margin: "14px 0 4px", color: INK };
const P = { margin: "0 0 8px", textAlign: "justify" as const };
const BULLETS = { margin: "4px 0 10px", paddingLeft: 22, listStyle: "disc" } as const;
const LIMITS = { borderCollapse: "collapse" as const, margin: "4px 0 10px", minWidth: 440 };
const CELL = { border: `1px solid ${INK}`, padding: "5px 10px" } as const;

// ------------------------------------------------------------------------- fixed CCPL wording (same on every policy)

const WHO_LEAD = "Following persons are insured provided their names have been enrolled with us and a Health Card has been issued.";

/**
 * "What is insured". Policy wording (what hospitalization covers, accidental injury, …) is written in each policy's
 * Terms & Conditions, so only two lines are fixed here: confinement, and only when the policy sets it, and the panel
 * hospitals note that applies to every card.
 */
function confinementLine(days: string): string {
  const limit = /^\d+$/.test(days) ? ` Confinement is covered up to ${days} days per ailment.` : ` Confinement: ${days}.`;
  return `means that an insured person is registered as a bed patient in a hospital on the advice of a qualified doctor requiring 24 hours hospital admission.${limit}`;
}
const PANEL_HOSPITALS =
  "mean the hospitals on our approved network. Health Card – meant for hospital admission. In all cases, except for emergency cases, panel hospitals must be used. Panel hospitals would not demand from you any cash deposit for hospitalization expenses, and we will settle their bills directly with them.";

/** Standard explanation for the usual benefit types, matched on the benefit's name. */
function benefitIntro(name: string): { lead?: string; itemsLead?: string } {
  const n = name.toLowerCase();
  if (/major medical/.test(n))
    return { lead: "Major Medical Care benefit is the top-up layer limit of Basic Hospitalization benefit. It helps cover major medical expenses, including hospitalization, surgeries, and essential treatments." };
  if (/maternity|delivery/.test(n)) return { lead: "Following benefits are available.", itemsLead: "Following are treated as part of maternity benefits." };
  if (/\bopd\b|out.?patient/.test(n))
    return {
      lead: "Out-patient expense means all Medically Necessary Treatment and services provided by or on the order of a Physician to the Insured Members, as a result of day-to-day sicknesses or injuries.",
      itemsLead: "Subject to the Out-patient the following services are hereby covered:",
    };
  // the hospitalization benefit itself only (not "Pre & Post Hospitalization" or other benefits)
  if (/hospitali[sz]ation|in.?patient|\bipd\b/.test(n) && !/\bpre\b|\bpost\b/.test(n))
    return { lead: `Day care surgeries for cataract and hernia, not requiring 24 hours hospital admissions, are also deemed to mean hospitalization. Any other day surgeries may also be allowed as day care surgeries with prior approval of ${WL ? BRAND.name : "CCPL"}.` };
  return {};
}

/** Section heading for a benefit, like the documents: IN HOSPITAL BENEFITS, OPD BENEFIT, ... */
function benefitHeading(name: string): string {
  const n = name.toLowerCase();
  if (/maternity|delivery/.test(n)) return "Annual Maternity Benefits";
  if (/major medical/.test(n)) return "Major Medical Care Benefit";
  if (/\bopd\b|out.?patient/.test(n)) return "OPD Benefit";
  if (/hospitali[sz]ation|in.?patient|\bipd\b/.test(n) && !/\bpre\b|\bpost\b/.test(n)) return "In Hospital Benefits";
  return name;
}

const CHECKLIST = [
  "Proper original hospital bill with breakup of all charges.",
  "Hospital Discharge Summary indicating diagnosis.",
  "Original cash memos for all medicines purchased.",
  "Doctor’s prescription for all medicines purchased.",
  "Lab and Ultrasound reports and receipts (if applicable).",
  "X-ray reports and original film indicating lesion (if applicable).",
];

// ------------------------------------------------------------------------------------------------ the document

function Document({ s, issuedTo, group }: { s: SalientFeatures; issuedTo: string; group: boolean }) {
  return (
    <DocFit label="Salient features of health cover" style={DOC}>
      {/* letterhead: Crescent Care left, the insurer right */}
      {/* letterhead as on the printed documents: two logos, then the centred title block */}
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <img src={BRAND.logo} alt={BRAND.legalName} style={{ height: 52 }} />
        <InsurerLogo url={s.insurerLogoUrl} insurer={s.insurer} style={{ height: 50, maxWidth: 160, objectFit: "contain" }} fallback={<b style={{ fontSize: 13 }}>{s.insurer}</b>} />
      </header>

      <div style={{ textAlign: "center", margin: "4px 0 10px", lineHeight: 1.3 }}>
        {s.plan && <div style={{ fontSize: 14, fontWeight: 700 }}>For {s.plan}</div>}
        <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>
          Salient features of {group ? "Corporate Group Health Policy" : "Health Policy"} issued to
        </div>
        <div style={{ fontSize: 19, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: 3, marginTop: 2 }}>{issuedTo}</div>
        <div style={{ fontSize: 11, color: "#444", marginTop: 4 }}>
          Policy No. <b>{s.policyNo}</b>
          <span style={{ margin: "0 8px" }}>|</span>
          {s.insurer}
          <span style={{ margin: "0 8px" }}>|</span>
          {date(s.startDate)} to {date(s.endDate)}
        </div>
      </div>

      <h2 style={H2}>Who is insured</h2>
      <p style={P}>{WHO_LEAD}</p>
      <ul style={BULLETS}>
        {s.whoIsInsured.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>

      <h2 style={H2}>What is insured</h2>
      {s.confinement && (
        <p style={P}>
          <b>Hospital Confinement</b> {confinementLine(s.confinement)}
        </p>
      )}
      <p style={P}>
        <b>Approved panel hospitals</b> {PANEL_HOSPITALS}
      </p>
      {s.planRules.map((r) => (
        <p key={r} style={P}>
          {r}.
        </p>
      ))}

      {s.benefits.map((b) => (
        <Benefit key={b.code} b={b} />
      ))}

      {s.terms && (
        <>
          <h2 style={H2}>Terms and Conditions</h2>
          <div style={{ ...P, whiteSpace: "pre-wrap" }}>{s.terms}</div>
        </>
      )}

      <h2 style={H2}>Procedure for availing hospitalization benefits – how to get admitted in an approved panel hospital</h2>
      <p style={P}>
        If any insured person is advised by a qualified doctor to be hospitalized, then with the doctor’s referral letter you should contact any of the hospitals on our approved list. An attested photocopy of the Health Card should be submitted to the hospital concerned. If desired by the hospital, the original letter may be offered for verification. The attending hospital will retain the attested photocopy of the Health Card and extend the required hospitalization services to the insured patient as advised by the attending doctor.
      </p>

      <h2 style={H2}>Signing the hospital bill</h2>
      <p style={P}>
        It is essential that before the panel concerned submits your bill to us, you should check and sign the same at the time of discharge. Therefore, please insist that hospital prepare your bill at the time of discharge. If the amount of your bill exceeds the benefit limits (whether room rent, or overall hospitalization limit or any item which is not covered) it is your duty to make such payment directly to the hospital at the time of discharge. All hospitals on our panel have already been issued instructions to get the patient’s signature on the bill, but it is in your interest to ensure that it is applied in your case.
      </p>
      <p style={P}>
        However, in case of emergency you may go to the nearest hospital, but you must inform us as soon as possible, but not later than 24 hours of such emergency hospitalization. In such cases you will first have to settle the hospital bill and then seek reimbursement from us through your employer.
      </p>

      <h2 style={H2}>Important note</h2>
      <p style={P}>Please ensure that before submission, your in-patient claim must be supported by documents according to the check list mentioned below.</p>
      <p style={{ ...P, fontWeight: 700 }}>CHECK LIST (in support of your in-patient claim):</p>
      <ol style={{ ...BULLETS, listStyle: "decimal" }}>
        {CHECKLIST.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>

      <p style={{ ...P, marginTop: 16, padding: "8px 12px", border: `1px solid ${INK}`, textAlign: "center" }}>
        <b>For detailed information, please contact your HR for the policy schedule.</b>
      </p>

      <footer style={{ marginTop: 20, borderTop: `1px solid ${RULE}`, paddingTop: 6, fontSize: 10.5, color: "#555", display: "flex", justifyContent: "space-between" }}>
        <span>{BRAND.legalName}</span>
        <span>Salient features · {s.policyNo}</span>
      </footer>
    </DocFit>
  );
}

/** One benefit block: heading, limit table, its rule sentences, then its covered items (sub-benefits). */
function Benefit({ b }: { b: SalientBenefit }) {
  const intro = benefitIntro(b.name);
  return (
    <section style={{ breakInside: "avoid" }}>
      <h2 style={H2}>{benefitHeading(b.name)}</h2>
      {intro.lead && /following benefits/i.test(intro.lead) && <p style={P}>{intro.lead}</p>}
      {b.limits.length > 0 && (
        <table style={LIMITS}>
          <tbody>
            {b.limits.map((l, i) => (
              <tr key={l.label}>
                <td style={CELL}>{i === 0 ? `Maximum limit: ${l.label}` : l.label}</td>
                <td style={{ ...CELL, textAlign: "right", fontWeight: 700 }}>{amount(l.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {intro.lead && !/following benefits/i.test(intro.lead) && <p style={P}>{intro.lead}</p>}
      {b.rules.map((r) => (
        <p key={r} style={P}>
          {r}.
        </p>
      ))}
      {b.items.length > 0 && (
        <>
          {/* the items are the benefit's sub-benefits; without a lead they read as a bare list */}
          <p style={P}>{intro.itemsLead ?? "Subject to the above limits and the policy terms and conditions, the following are covered under this benefit:"}</p>
          <ul style={BULLETS}>
            {b.items.map((i) => (
              <li key={i.name}>
                {i.name}
                {i.limit ? ` – up to ${i.limit}` : ""}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
