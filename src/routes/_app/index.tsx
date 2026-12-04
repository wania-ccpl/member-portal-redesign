import { Link, createFileRoute } from "@tanstack/react-router";
import type { CSSProperties, ReactNode } from "react";
import { useAllClaims, useClaims, useCurrentPolicy } from "@/api/queries";
import { ClaimSnippet } from "@/components/home/claim-snippet";
import { HealthCardShowcase } from "@/components/home/health-card-showcase";
import { Icon } from "@/components/icon";
import { Stagger, StaggerItem } from "@/components/motion";
import { ErrorState } from "@/components/states";
import { MobileHome } from "@/components/home/mobile-home";
import { isOpen } from "@/lib/claim-status";
import { useMediaQuery } from "@/lib/use-media-query";
import { initials, money } from "@/lib/format";

export const Route = createFileRoute("/_app/")({
  staticData: { title: "Home", back: false, tabbar: true, band: true },
  component: Screen,
});

/** Prototype V[''] (Home). */
function Screen() {
  const { me, policy, policies, setPolicyId, isPending, error, refetch } =
    useCurrentPolicy();
  const claims = useClaims(policy?.id);
  const allClaims = useAllClaims(policies);
  // phones get the app layout (own blue header, grouped services); laptops keep the dashboard
  const phone = useMediaQuery("(max-width: 767px)");
  if (phone) return <MobileHome />;

  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (isPending || !me || !policy) return <HomeSkeleton />;

  const personOf = (id: string) => me.people.find((p) => p.id === id);
  const list = claims.data ?? [];
  const attention = allClaims.data.find((c) => c.status === "action_needed");
  const inProgress = list.filter(isOpen).slice(0, 2);

  return (
    <>
      {attention && (
        <div className="attn-card" role="alert">
          <div className="attn-left">
            <span className="attn-dot" />
            <div>
              <div className="attn-tag">Needs your attention</div>
              <div className="attn-title">
                {personOf(attention.patientId)?.name}’s claim needs{" "}
                {attention.missingDocuments.length} documents
              </div>
              <div className="attn-sub">
                {attention.claimType} at {attention.place} · Claimed{" "}
                {money(attention.claimed)}
              </div>
            </div>
          </div>
          <Link
            className="btn btn-coral"
            to="/claims/$claimNo"
            params={{ claimNo: attention.claimNo }}
          >
            <Icon name="upload" /> Send documents
          </Link>
        </div>
      )}

      <div className="dash-layout">
        <div className="dash-main stack">
          <HealthCardShowcase
            me={me}
            policies={policies}
            policy={policy}
            setPolicyId={setPolicyId}
          />
        </div>

        <div className="dash-sidebar stack">
          <Link className="new-claim-card" to="/claims/new">
            <div>
              <div className="nc-title">New Claim</div>
              <div className="nc-sub">
                Claim back a bill or request hospital pre-approval
              </div>
            </div>
            <div className="nc-plus-btn" aria-hidden="true">
              <Icon name="plus" size={24} strokeWidth={2.5} />
            </div>
          </Link>

          <div className="service-list-card">
            <ServiceItem
              to="/hospitals"
              icon={<Icon name="hosp" />}
              title="Panel Hospitals"
              sub="Cashless network & appointments"
            />
            <ServiceItem
              to="/doctor"
              icon={<Icon name="video" />}
              title="Doctor Online"
              sub="Video call a GP from home"
            />
            <ServiceItem
              to="/utilization"
              icon={<Icon name="wallet" />}
              title="Utilization"
              sub="Check OPD & hospitalization limits"
            />
            <ServiceItem
              to="/profile"
              icon={initials(me.name)}
              iconStyle={{
                background: "var(--brand)",
                color: "#fff",
                fontWeight: 700,
              }}
              title="My Profile & Family"
              sub="Your details & covered family"
            />
          </div>

          <div className="helpline-card">
            <div className="helpline-icon" aria-hidden="true">
              <Icon name="phone" />
            </div>
            <div className="grow">
              <b style={{ fontSize: 14.5, display: "block" }}>
                24/7 Member Helpline
              </b>
              <span className="small muted">
                Call <b style={{ color: "var(--ink)" }}>0800-00000</b> for
                emergency admissions
              </span>
            </div>
            <a
              className="btn btn-secondary"
              href="tel:080000000"
              style={{ padding: "0 14px", minHeight: 38 }}
            >
              Call
            </a>
          </div>

          <section className="card">
            <div className="row between" style={{ marginBottom: 12 }}>
              <div>
                <h3 className="h3">Claims in Progress</h3>
                <p className="small muted">
                  Track pending intimations &amp; approvals
                </p>
              </div>
              <Link className="btn btn-ghost" to="/claims">
                All claims <Icon name="chev" />
              </Link>
            </div>
            {claims.isPending ? (
              <div className="stack" style={{ gap: 8 }} aria-busy="true">
                <span className="sr-only" role="status">
                  Loading…
                </span>
                {[0, 1].map((k) => (
                  <div
                    key={k}
                    className="skel"
                    style={{ height: 64 }}
                    aria-hidden="true"
                  />
                ))}
              </div>
            ) : claims.error ? (
              <ErrorState
                error={claims.error}
                onRetry={() => void claims.refetch()}
              />
            ) : inProgress.length ? (
              <Stagger className="stack" style={{ gap: 8 }}>
                {inProgress.map((c) => (
                  <StaggerItem key={c.id}>
                    <ClaimSnippet claim={c} person={personOf(c.patientId)} />
                  </StaggerItem>
                ))}
              </Stagger>
            ) : (
              <p className="small muted" style={{ padding: "16px 0" }}>
                No active claims in progress. Paid a hospital or doctor bill?
                You can claim it back anytime.
              </p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

interface ServiceItemProps {
  to: "/hospitals" | "/doctor" | "/utilization" | "/profile";
  icon: ReactNode;
  iconStyle?: CSSProperties;
  title: string;
  sub: string;
}

/** Prototype .service-item quick link. */
function ServiceItem({ to, icon, iconStyle, title, sub }: ServiceItemProps) {
  return (
    <Link className="service-item" to={to}>
      <div className="service-icon-box" style={iconStyle} aria-hidden="true">
        {icon}
      </div>
      <div className="grow">
        <b style={{ fontSize: 15, display: "block" }}>{title}</b>
        <span className="small muted">{sub}</span>
      </div>
      <span className="chevron" aria-hidden="true">
        <Icon name="chev" size={18} />
      </span>
    </Link>
  );
}

/** Home's layout in placeholders while the account loads, so nothing jumps when it arrives. */
function HomeSkeleton() {
  return (
    <div className="dash-layout" aria-busy="true">
      <span className="sr-only" role="status">
        Loading…
      </span>
      <div className="dash-main stack" aria-hidden="true">
        <div className="card card-showcase">
          <div className="skel" style={{ height: 22, width: "35%" }} />
          <div
            className="skel"
            style={{ height: 12, width: "50%", marginTop: 10 }}
          />
          <div className="skel" style={{ height: 300, marginTop: 18 }} />
          <div className="skel" style={{ height: 44, marginTop: 40 }} />
        </div>
      </div>
      <div className="dash-sidebar stack" aria-hidden="true">
        <div className="skel" style={{ height: 96 }} />
        <div className="skel" style={{ height: 160 }} />
        <div className="card">
          <div className="skel" style={{ height: 18, width: "45%" }} />
          <div className="skel" style={{ height: 64, marginTop: 14 }} />
          <div className="skel" style={{ height: 64, marginTop: 8 }} />
        </div>
      </div>
    </div>
  );
}
