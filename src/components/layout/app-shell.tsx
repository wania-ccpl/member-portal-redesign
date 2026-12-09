/*
  The signed-in frame (prototype frame(), sidebar(), tabbar(), autoBack()): brand bar, glass header with the
  bell and account menus, the side menu (laptops >= 1024px only), the page with its automatic back
  link, the phone tab bar on top-level screens, and on phones and tablets the More sheet in place of a side menu. Screens set their title,
  back link and tab bar through the route's `staticData` (see router.tsx).
*/
import { Link, useLocation, useMatches } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, createContext, useContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { AppNotification } from "@/api/types";
import {
  useClaims,
  useCurrentPolicy,
  useLogoSrc,
  useMarkRead,
  useNotifications,
  useSignOut,
} from "@/api/queries";
import { BackLink } from "@/components/back-link";
import { HELPLINE, HELPLINE_TEL, SosButton } from "@/components/app/sheets";
import { AccountMenu } from "@/components/layout/account-menu";
import { BrandMarks, fitInCircle } from "@/components/app/brand-marks";
import { MoreSheet } from "@/components/layout/more-sheet";
import { Glyph, type GlyphName } from "@/components/app/glyph";
import { Icon, type IconName } from "@/components/icon";
import { dropdownMotion } from "@/components/motion";
import { BRAND, sameAsBrand } from "@/lib/whitelabel";
import { isOpen } from "@/lib/claim-status";
import { dayMonth, initials } from "@/lib/format";
import { install, useInstall } from "@/lib/install";
import { setTheme, useTheme } from "@/lib/theme";
import { useMediaQuery } from "@/lib/use-media-query";
import { GuestHeaderTools, HeaderSearch, HeaderWho, SidePromo, useLockedNotice } from "@/components/layout/guest";
import { type Access, allows, needFor, useAccess } from "@/lib/access";
import { LockIcon } from "@/components/home/guest-home";
import { HOME_TOUR, PHONE_TOUR, Tour } from "@/components/tour/tour";
import { IDLE_TIMEOUT_MS } from "@/store/session";

type NavTo =
  | "/"
  | "/utilization"
  | "/claims"
  | "/hospitals"
  | "/doctor"
  | "/help"
  | "/appointments"
  | "/claims/new"
  | "/salient"
  | "/bmi"
  | "/profile"
  | "/card"
  | "/health"
  | "/discounts";

const TABS: [NavTo, string, IconName][] = [
  ["/", "Home", "home"],
  ["/claims", "Claims", "file"],
  ["/card", "My card", "card"],
  ["/utilization", "Utilization", "wallet"],
  ["/hospitals", "Hospitals", "hosp"],
  ["/health", "Health", "heart"],
];

const ACTIVE = { className: "active" };

/** The side menu's locks: who is looking. */
const SideAccess = createContext<Access>("corporate");

export function AppShell({ children }: { children: ReactNode }) {
  const { me, policy } = useCurrentPolicy();
  // the partner (insurer) of the selected policy, beside Crescent Care in the side menu on laptops
  const partnerLogo = useLogoSrc(policy?.insurerLogoUrl);
  const claims = useClaims(policy?.id);
  const openClaims = claims.data?.filter(isOpen).length ?? 0;
  const { mutate: signOut } = useSignOut();

  const leaf = useMatches({ select: (m) => m[m.length - 1] });
  const pathname = useLocation({ select: (l) => l.pathname });
  const sd = leaf?.staticData ?? {};
  const params = (leaf?.params ?? {}) as Record<string, string>;
  const title = typeof sd.title === "function" ? sd.title(params) : sd.title;
  const back =
    sd.back === false ? null : (sd.back ?? { to: "/" as const, label: "Home" });

  // phones and tablets (< 1024px): no side menu; everything off the tab bar is in the More sheet.
  // Laptops keep the side menu open beside the page.
  const phone = useMediaQuery("(max-width: 1023px)");
  const [more, setMore] = useState(false);
  const openMore = () => setMore(true);
  useEffect(() => {
    window.addEventListener("mp:more", openMore);
    return () => window.removeEventListener("mp:more", openMore);
  }, []);

  // screens with their own blue header on phones (staticData.band): the shell header and back link step aside
  useEffect(() => {
    document.body.classList.toggle("has-band", !!sd.band);
    return () => document.body.classList.remove("has-band");
  }, [sd.band]);

  // route change: replay the page-enter animation, move focus to the page, name the tab
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const [enter, setEnter] = useState(true);
  useEffect(() => {
    setEnter(true);
    const t = setTimeout(() => setEnter(false), 600);
    if (!firstRender.current) mainRef.current?.focus({ preventScroll: true });
    firstRender.current = false;
    return () => clearTimeout(t);
  }, [pathname]);
  useEffect(() => {
    document.title = `${title || "Home"} · ${BRAND.name} Member Portal`;
  }, [title]);

  // idle sign-out (design doc: 15 minutes); an interval also catches a laptop waking from sleep
  useEffect(() => {
    let last = Date.now();
    const bump = () => {
      last = Date.now();
    };
    const events = [
      "pointerdown",
      "keydown",
      "wheel",
      "touchstart",
      "scroll",
    ] as const;
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const id = setInterval(() => {
      if (Date.now() - last < IDLE_TIMEOUT_MS) return;
      signOut();
      toast("You were signed out after 15 minutes without activity.");
    }, 30_000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, bump));
      clearInterval(id);
    };
  }, [signOut]);

  const name = me?.name ?? "";
  const company = me?.company ?? "";
  const laptop = !phone;
  // three-user flow (lib/access.ts): a visitor gets Sign in / Sign up and locks on everything that needs an
  // account; a free account gets locks on the corporate services only. Visitors only reach this on laptops.
  const { access } = useAccess();
  const guest = access === "guest";

  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
        }}
      >
        Skip to content
      </a>
      <div className="brandbar" />
      <header className="site-header no-print">
        <div className="container header-inner">
          <div className="row" style={{ gap: 10 }}>
            {/* the More sheet from the top left: tablets, and phone pages without the tab bar (where the tab bar
                shows, its More tab does this and the button is hidden) */}
            <button
              className="btn btn-icon mobile-menu-btn"
              aria-label="More"
              aria-haspopup="dialog"
              aria-expanded={more}
              onClick={openMore}
            >
              <Icon name="menu" />
            </button>
            <Link className="brand-group" to="/">
              <BrandMarks on="light" />
              <div className="brand-text">
                <span className="brand-title">Member Portal</span>
                <span className="brand-org">{company}</span>
              </div>
            </Link>
          </div>

          <nav className="desktop-nav" aria-label="Main Navigation">
            {TABS.map(([to, label, icon]) => (
              <Link
                key={to}
                className="nav-link"
                to={to}
                activeProps={ACTIVE}
                activeOptions={{ exact: to === "/" }}
              >
                <Icon name={icon} size={16} />
                <span>{label}</span>
              </Link>
            ))}
            <button
              type="button"
              className="nav-link nav-more"
              aria-haspopup="dialog"
              aria-expanded={more}
              onClick={openMore}
            >
              <Icon name="menu" size={16} />
              <span>More</span>
            </button>
          </nav>

          {/* laptops: a visitor searches panel hospitals here; signed in, it says who covers you (or hello) */}
          {laptop && (guest ? <HeaderSearch /> : <HeaderWho me={me} />)}

          {guest ? <GuestHeaderTools /> : <HeaderTools />}
        </div>
      </header>

      {laptop && (
      <SideAccess.Provider value={access}>
      <aside
        className="sidebar no-print"
        id="sidebar"
        data-tour="sidebar"
        aria-label="Menu"
      >
        <div className="s-head">
          <div className="row s-brand" style={{ gap: 10 }}>
            {/* Crescent Care's logo; on laptops the selected policy's partner (insurer) logo follows a divider */}
            <img src={BRAND.logo} alt={BRAND.name} style={{ height: 32 }} />
            <b className="s-title" style={{ fontSize: 16 }}>Member Portal</b>
            {policy && !sameAsBrand(policy.insurer) && (
              <>
                <span className="s-divider" aria-hidden="true" />
                <span className="s-partner" title={policy.insurer}>
                  {partnerLogo ? <img src={partnerLogo} alt={policy.insurer} onLoad={fitInCircle} /> : <span aria-label={policy.insurer}>{initials(policy.insurer)}</span>}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="s-me">
          <span
            className="user-avatar"
            style={{ width: 40, height: 40, fontSize: 14 }}
          >
            {initials(name)}
          </span>
          <div>
            <b style={{ display: "block", fontSize: 14.5 }}>{name}</b>
            <span className="small muted">{company}</span>
          </div>
        </div>

        <p className="s-sec-title">Main Menu</p>
        <nav className="s-nav" aria-label="Main Menu">
          <SideItem to="/" icon="home" label="Home" />
          <SideItem
            to="/utilization"
            icon="wallet"
            label="Utilization"
           
          />
          <SideItem
            to="/claims"
            icon="file"
            label="My Claims"
           
            count={openClaims}
          />
          <SideItem
            to="/hospitals"
            icon="hosp"
            label="Panel Hospitals"
           
          />
          <SideItem
            to="/card"
            icon="card"
            label="My Health Card"
           
          />
          <SideItem
            to="/appointments"
            icon="cal"
            label="Appointments"
           
          />
          <SideItem
            to="/doctor"
            icon="video"
            label="Doctor Online"
           
          />
        </nav>

        <p className="s-sec-title">Quick Actions</p>
        <nav className="s-nav" aria-label="Quick Actions">
          <SideItem
            to="/claims/new"
            icon="plus"
            label="New Claim"
           
          />
          <SideItem
            to="/salient"
            icon="scroll"
            label="Salient Features"
           
          />
          <SideItem
            to="/discounts"
            icon="tag"
            label="Discounts"
           
          />
        </nav>

        <p className="s-sec-title">My Health</p>
        <nav className="s-nav" aria-label="My Health">
          <SideItem
            to="/health"
            icon="heart"
            label="Health Records"
           
          />
          <SideItem
            to="/bmi"
            icon="scale"
            label="BMI Calculator"
           
          />
        </nav>

        <p className="s-sec-title">Account &amp; Support</p>
        <nav className="s-nav" aria-label="Account and Support">
          <SideItem
            to="/profile"
            icon="user"
            label="Profile & Family"
           
          />
          <SideItem
            to="/help"
            icon="help"
            label="Help & Helpline"
           
          />
          <InstallItem />

        </nav>

        {guest ? <div className="s-foot s-foot-guest"><SidePromo /></div> : <SideFoot onSignOut={() => signOut()} />}
      </aside>
      </SideAccess.Provider>
      )}

      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className={enter ? "enter" : undefined}
      >
        <div className="container">
          {back && <BackLink to={back.to}>Back to {back.label}</BackLink>}
          {children}
        </div>
      </main>

      {sd.tabbar && <Tabbar onMore={openMore} moreOpen={more} />}
      {phone && <MoreSheet open={more} onClose={() => setMore(false)} onSignOut={() => signOut()} />}
      <Tour steps={laptop ? HOME_TOUR : PHONE_TOUR} />
    </>
  );
}

function SideItem({
  to,
  icon,
  label,
  count = 0,
}: {
  to: NavTo;
  icon: IconName;
  label: string;
  count?: number;
}) {
  const notice = useLockedNotice();
  // an item the viewer cannot use has a lock; clicking it stays on this page and a notice says what it takes
  const access = useContext(SideAccess);
  const need = needFor(to);
  const locked = !allows(access, need);
  return (
    <Link
      to={to}
      activeProps={ACTIVE}
      activeOptions={{ exact: to === "/" }}
      className={locked ? "s-locked" : undefined}
      onClick={
        locked
          ? (e) => {
              e.preventDefault();
              notice({ to, label, corporate: need === "corporate" });
            }
          : undefined
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="side-active"
              className="s-active-bg"
              transition={{ type: "spring", duration: 0.45, bounce: 0.15 }}
              aria-hidden="true"
            />
          )}
          <Icon name={icon} />
          <span>{label}</span>
          {locked ? (
            <span className="s-lock" aria-label={access === "guest" ? "Needs sign in" : "For corporate members"}>
              <LockIcon />
            </span>
          ) : (
            count > 0 && <span className="s-cnt alert">{count}</span>
          )}
        </>
      )}
    </Link>
  );
}

/** Progressive web app: "Install app" while the portal can be installed (lib/install). */
function InstallItem() {
  const offer = useInstall();
  if (!offer) return null;
  return (
    <button
      type="button"
      className="s-install"
      onClick={() => {
        if (offer === "ios") {
          toast("To install: tap the Share button in Safari, then Add to Home Screen.", { duration: 8000 });
          return;
        }
        void install().then((ok) => ok && toast.success(`${BRAND.name} is on your home screen.`));
      }}
    >
      <Icon name="download" />
      <span>Install app</span>
    </button>
  );
}

function SideFoot({ onSignOut }: { onSignOut: () => void }) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  return (
    <div className="s-foot">
      <div className="row between">
        <span className="small muted">Appearance</span>
        <div className="seg" role="group" aria-label="Appearance">
          <button aria-pressed={!dark} onClick={() => setTheme("light")}>
            Light
          </button>
          <button aria-pressed={dark} onClick={() => setTheme("dark")}>
            Dark
          </button>
        </div>
      </div>
      <button
        className="btn btn-secondary btn-block"
        style={{ color: "var(--danger)", borderColor: "var(--danger-line)" }}
        onClick={onSignOut}
      >
        <Icon name="out" /> Sign out
      </button>
      {/* pinned at the bottom of the side menu: help is always one tap away, whatever page is open */}
      <div className="s-help" role="group" aria-label="Help and emergency">
        <span className="s-help-h">Need help now?</span>
        <a className="s-help-call" href={`tel:${HELPLINE_TEL}`}>
          <Icon name="phone" size={16} />
          <span>
            <b>{HELPLINE}</b>
            <small>{BRAND.name} helpline · 24/7</small>
          </span>
        </a>
        <a className="s-help-sos" href="tel:1122">
          <Icon name="alert" size={16} />
          <span>Emergency? Call <b>1122</b></span>
        </a>
      </div>
    </div>
  );
}

/** Phone bottom bar: Home, Claims, the raised card in the middle, Hospitals, and More (everything else, in a sheet). */
function Tabbar({ onMore, moreOpen }: { onMore: () => void; moreOpen: boolean }) {
  const tab = (to: "/" | "/claims" | "/hospitals", icon: GlyphName, label: string) => (
    <Link to={to} className="tab-item" activeProps={ACTIVE} activeOptions={{ exact: to === "/" }}>
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="tab-active"
              className="tab-pill"
              transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
              aria-hidden="true"
            />
          )}
          <Glyph name={icon} />
          <span>{label}</span>
        </>
      )}
    </Link>
  );
  return (
    <nav className="bottom-tabbar m-tabbar no-print" aria-label="Mobile Navigation" data-tour="tabbar">
      {tab("/", "home", "Home")}
      {tab("/claims", "receipt", "Claims")}
      <Link to="/card" className="tab-item m-tab-card" activeProps={ACTIVE}>
        <span className="m-tab-mid">
          <Glyph name="card" />
        </span>
        <span>My card</span>
      </Link>
      {tab("/hospitals", "hosp", "Hospitals")}
      <button
        type="button"
        className={`tab-item tab-more${moreOpen ? " is-open" : ""}`}
        onClick={onMore}
        aria-haspopup="dialog"
        aria-expanded={moreOpen}
        data-tour="more"
      >
        <Glyph name="grid" />
        <span>More</span>
      </button>
    </nav>
  );
}

// ------------------------------------------------------------------------------------------ header tools

/** The bell and the profile button (language, appearance, tour and sign out live in the profile menu). */
function HeaderTools() {
  const [open, setOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const notes = useNotifications();
  const markRead = useMarkRead();
  const unread: AppNotification[] = notes.data?.filter((n) => !n.read) ?? [];

  // close on a click outside the bell menu, or Esc (focus back to its button)
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!bellRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      bellRef.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="header-tools">
      <SosButton className="nv-sos hd-sos" />
      <div ref={bellRef} style={{ position: "relative" }} data-tour="bell">
        <button
          className="btn btn-icon bell-btn"
          aria-label={
            unread.length
              ? `Notifications, ${unread.length} unread`
              : "Notifications"
          }
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Icon name="bell" />
          {unread.length > 0 && (
            <span className="badge-num">{unread.length}</span>
          )}
        </button>
        <AnimatePresence>
          {open && (
            <motion.div className="user-menu bell-menu" {...dropdownMotion}>
              <div className="menu-head row between">
                <b style={{ fontSize: 13.5 }}>Notifications</b>
                {unread.length > 0 && (
                  <button
                    className="bell-clear"
                    onClick={() => {
                      markRead.mutate("all");
                      close();
                    }}
                  >
                    Mark all read
                  </button>
                )}
              </div>
              {unread.length ? (
                unread.map((n) => (
                  <Link
                    key={n.id}
                    className="bell-item"
                    to={n.link ?? "/"}
                    onClick={() => {
                      markRead.mutate([n.id]);
                      close();
                    }}
                  >
                    <b>{n.title}</b>
                    <span>{n.body}</span>
                    <small>{dayMonth(n.at)}</small>
                  </Link>
                ))
              ) : (
                <p className="small muted" style={{ padding: "14px 12px" }}>
                  You’re all caught up.
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AccountMenu />
    </div>
  );
}
