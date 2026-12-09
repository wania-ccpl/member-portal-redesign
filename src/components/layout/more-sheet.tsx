/*
  Phones and tablets (< 1024px): everything that is not on the tab bar, in one bottom sheet opened by the More tab
  (and by the menu button on pages without a tab bar). It replaces the side drawer: the same pages, in thumb reach,
  as the same tiles Home uses. Laptops keep the side menu. Nothing here loads from the server.
*/
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Glyph, type GlyphName } from "@/components/app/glyph";
import { HELPLINE, HELPLINE_TEL } from "@/components/app/sheets";
import { Icon } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import { install, useInstall } from "@/lib/install";
import { setTheme, useTheme } from "@/lib/theme";
import { BRAND, WL, WL_PAGES, goToServer } from "@/lib/whitelabel";

type To =
  | "/claims/new"
  | "/doctor"
  | "/utilization"
  | "/appointments"
  | "/salient"
  | "/discounts"
  | "/health"
  | "/bmi"
  | "/profile"
  | "/help";

interface Item {
  to: To;
  icon: GlyphName;
  label: string;
  search?: { kind: "preauth" | "reimbursement" };
}

const GROUPS: [string, Item[]][] = [
  [
    "Claims and care",
    [
      { to: "/claims/new", icon: "plus", label: "New claim" },
      { to: "/claims/new", icon: "clock", label: "Pre-approval", search: { kind: "preauth" } },
      { to: "/doctor", icon: "video", label: "Doctor online" },
      { to: "/appointments", icon: "cal", label: "Appointments" },
    ],
  ],
  [
    "Your cover",
    [
      { to: "/utilization", icon: "chart", label: "Utilization" },
      { to: "/salient", icon: "doc", label: "Salient features" },
      { to: "/discounts", icon: "tag", label: "Discounts" },
      { to: "/profile", icon: "users", label: "Profile and family" },
    ],
  ],
  [
    "Your health",
    [
      { to: "/health", icon: "folder", label: "Health records" },
      { to: "/bmi", icon: "scale", label: "BMI" },
      { to: "/help", icon: "head", label: "Help" },
    ],
  ],
];

export function MoreSheet({ open, onClose, onSignOut }: { open: boolean; onClose: () => void; onSignOut: () => void }) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const offer = useInstall();

  return (
    <Sheet open={open} onClose={onClose} label="More" title={<b style={{ fontSize: 19 }}>More</b>}>
      <div className="more-body">
        {GROUPS.map(([title, items]) => (
          <section key={title} className="more-sec" aria-label={title}>
            <h3 className="more-h">{title}</h3>
            <div className="nv-chips">
              {items.map((it) => (
                <Link key={it.label} className="nv-chip" to={it.to} search={it.search} onClick={onClose}>
                  <Glyph name={it.icon} />
                  {it.label}
                </Link>
              ))}
              {title === "Your health" && offer && (
                <button
                  type="button"
                  className="nv-chip"
                  onClick={() => {
                    onClose();
                    if (offer === "ios") {
                      toast("To install: tap the Share button in Safari, then Add to Home Screen.", { duration: 8000 });
                      return;
                    }
                    void install().then((ok) => ok && toast.success(`${BRAND.name} is on your home screen.`));
                  }}
                >
                  <Glyph name="download" />
                  Install app
                </button>
              )}
            </div>
          </section>
        ))}

        {/* help is always here too, whatever page the member is on */}
        <div className="more-help" role="group" aria-label="Help and emergency">
          <a className="more-call" href={`tel:${HELPLINE_TEL}`}>
            <Glyph name="phone" size={18} />
            <span>
              <b>{HELPLINE}</b>
              <small>Helpline · 24/7</small>
            </span>
          </a>
          <a className="more-call more-sos" href="tel:1122">
            <Glyph name="alert" size={18} />
            <span>
              <b>1122</b>
              <small>Emergency</small>
            </span>
          </a>
        </div>

        <div className="more-foot">
          <div className="seg" role="group" aria-label="Appearance">
            <button aria-pressed={!dark} onClick={() => setTheme("light")}>
              Light
            </button>
            <button aria-pressed={dark} onClick={() => setTheme("dark")}>
              Dark
            </button>
          </div>
          {WL && !WL.viewing && (
            <button type="button" className="more-out wl-password" onClick={() => goToServer(WL_PAGES.password)}>
              <Icon name="lock" size={18} />
              Password
            </button>
          )}
          <button
            type="button"
            className="more-out"
            onClick={() => {
              onClose();
              onSignOut();
            }}
          >
            <Glyph name="out" size={18} />
            Sign out
          </button>
        </div>
      </div>
    </Sheet>
  );
}
