/*
  The signed-in frame (prototype frame(), sidebar(), tabbar(), autoBack()): brand bar, glass header with the
  bell and account menus, the side menu, and the page with its automatic back link. The same at every screen
  size: on laptops the side menu stays open beside the page; on phones and tablets (< 1024px) it slides in
  from the left off the menu button. Screens set their title and back link through the route's `staticData`
  (see router.tsx).
*/
import { Link, useLocation, useMatches } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { type CSSProperties, type ReactNode, createContext, useContext, useEffect, useRef, useState } from "react";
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
import { Icon, type IconName } from "@/components/icon";
import { dropdownMotion } from "@/components/motion";
import { BRAND, sameAsBrand } from "@/lib/whitelabel";
import { isOpen } from "@/lib/claim-status";
import { dayMonth, initials } from "@/lib/format";
import { install, useInstall } from "@/lib/install";
import { setTheme, useTheme } from "@/lib/theme";
import { useMediaQuery } from "@/lib/use-media-query";
import { GuestHeaderTools, HeaderSearch, HeaderWho, JoinSheet, SidePromo, useLockedNotice } from "@/components/layout/guest";
import { type Access, allows, needFor, useAccess } from "@/lib/access";
import { LockIcon } from "@/components/home/guest-home";
import { Tour } from "@/components/tour/tour";
import { PullRefresh } from "@/components/layout/pull-refresh";
import { useScrollReveal } from "@/lib/reveal";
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
  // below-the-fold sections and cards rise in as they come into view (every page but Home)
  useScrollReveal(pathname);
  const sd = leaf?.staticData ?? {};
  const params = (leaf?.params ?? {}) as Record<string, string>;
  const title = typeof sd.title === "function" ? sd.title(params) : sd.title;
  const back =
    sd.back === false ? null : (sd.back ?? { to: "/" as const, label: "Home" });

  // phones and tablets (< 1024px): the same side menu, as a drawer off the menu button (portal.css
  // body.side-open). It closes on a new page, on Escape, on the dimmed page behind it, and when the
  // screen grows to laptop width (where the menu is always open).
  const narrow = useMediaQuery("(max-width: 1023px)");
  // phones: the tab bar along the bottom (TabBar)
  const phone = useMediaQuery("(max-width: 767px)");
  const [menu, setMenu] = useState(false);
  const menuOpen = narrow && menu;
  useEffect(() => {
    setMenu(false);
  }, [pathname]);
  // a tour started from inside the side menu (the visitor's "Take a tour") closes it, so the page is in view
  useEffect(() => {
    const close = () => setMenu(false);
    window.addEventListener("mp:tour", close);
    return () => window.removeEventListener("mp:tour", close);
  }, []);
  useEffect(() => {
    document.body.classList.toggle("side-open", menuOpen);
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("side-open");
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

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
  // three-user flow (lib/access.ts): a visitor gets Sign in / Sign up and locks on everything that needs an
  // account; a free account gets locks on the corporate services only.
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
      <header className={`site-header no-print${guest ? " is-guest" : ""}`}>
        <div className="container header-inner">
          <div className="row" style={{ gap: 10 }}>
            {/* phones and tablets: opens the side menu (hidden on laptops, where it is always open) */}
            <button
              className="btn btn-icon mobile-menu-btn"
              data-tour="menu"
              aria-label="Menu"
              aria-controls="sidebar"
              aria-expanded={menuOpen}
              onClick={() => setMenu((o) => !o)}
            >
              <Icon name="menu" />
            </button>
            <Link className="brand-group" to="/">
              <BrandMarks on="light" />
              {/* a visitor's phone top bar shows the logo with "Crescent Care, Health services" (phone.css) */}
              <div className="brand-text">
                <span className="brand-title">{guest ? BRAND.name : "Member Portal"}</span>
                <span className="brand-org">{guest ? "Health services" : company}</span>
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
              aria-controls="sidebar"
              aria-expanded={menuOpen}
              onClick={() => setMenu((o) => !o)}
            >
              <Icon name="menu" size={16} />
              <span>More</span>
            </button>
          </nav>

          {/* a visitor searches panel hospitals here; signed in, it says who covers you (or hello) */}
          {guest ? <HeaderSearch /> : <HeaderWho me={me} />}

          {guest ? <GuestHeaderTools /> : <HeaderTools />}
        </div>
      </header>

      <SideAccess.Provider value={access}>
      {narrow && <div className="side-scrim no-print" aria-hidden="true" onClick={() => setMenu(false)} />}
      <aside
        className="sidebar no-print"
        id="sidebar"
        data-tour="sidebar"
        aria-label="Menu"
        inert={narrow && !menu}
      >
        <div className="s-head">
          <div className="row s-brand" style={{ gap: 10 }}>
            {/* The portal's logo (Crescent Care, or the white-label partner), then the selected policy's partner (insurer) logo after a divider */}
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

        {/* the menu scrolls on its own, ending above the help box at the foot (never under it) */}
        <div className="s-scroll">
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
            icon="pie"
            label="Utilization"
           
          />
          <SideItem
            to="/claims"
            icon="receipt"
            label="My Claims"
           
            count={openClaims}
          />
          <SideItem
            to="/hospitals"
            icon="hospital"
            label="Panel Hospitals"
           
          />
          <SideItem
            to="/card"
            icon="idcard"
            label="My Health Card"
           
          />
          <SideItem
            to="/appointments"
            icon="calcheck"
            label="Appointments"
           
          />
          <SideItem
            to="/doctor"
            icon="docvideo"
            label="Doctor Online"
           
          />
        </nav>

        <p className="s-sec-title">Quick Actions</p>
        <nav className="s-nav" aria-label="Quick Actions">
          <SideItem
            to="/claims/new"
            icon="fileplus"
            label="New Claim"
           
          />
          <SideItem
            to="/salient"
            icon="shieldstar"
            label="Salient Features"
           
          />
          <SideItem
            to="/discounts"
            icon="percent"
            label="Discounts"
           
          />
        </nav>

        <p className="s-sec-title">My Health</p>
        <nav className="s-nav" aria-label="My Health">
          <SideItem
            to="/health"
            icon="records"
            label="Health Records"
           
          />
          <SideItem
            to="/bmi"
            icon="weigh"
            label="BMI Calculator"
           
          />
        </nav>

        <p className="s-sec-title">Account &amp; Support</p>
        <nav className="s-nav" aria-label="Account and Support">
          <SideItem
            to="/profile"
            icon="users"
            label="Profile & Family"
           
          />
          <SideItem
            to="/help"
            icon="headset"
            label="Help & Helpline"
           
          />
          <InstallItem />

        </nav>
        </div>

        {guest ? <div className="s-foot s-foot-guest"><Appearance className="s-theme-guest" /><SidePromo /></div> : <SideFoot onSignOut={() => signOut()} />}
      </aside>
      </SideAccess.Provider>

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

      {phone && (
        <SideAccess.Provider value={access}>
          <TabBar
            services={menuOpen}
            onServices={() => setMenu((o) => !o)}
            needsDocs={claims.data?.some((c) => c.status === "action_needed") ?? false}
          />
        </SideAccess.Provider>
      )}

      <Tour />
      {/* phones and tablets: pull down from the top to refresh, with the crescent as the spinner */}
      <PullRefresh />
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
      data-tour={`nav${to}`}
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

/**
 * One tab of the phone tab bar: a page, or a button (More opens the side menu, Sign in opens JoinSheet). dot: a
 * small amber dot on the icon, with these words for screen readers.
 */
type TabSlot = { label: string; icon: IconName; on: boolean; dot?: string } & (
  | { to: NavTo }
  | { onTap: () => void; controls?: string }
);

/**
 * Phones (< 768px): the tab bar along the foot of the screen (2026-12-09, user's design and reference). The
 * middle tab is a raised round button on a bump of the bar; a short line slides above the current tab (and hides
 * on the middle one, whose button is lit already). Who is looking decides the tabs (2026-12-09, user's choice):
 *   visitor    Home, Health (BMI and health checks), Hospitals (middle), Help and Sign in (opens JoinSheet):
 *              everything works without an account, and the way in is always one tap away
 *   member     a free account: Home, Doctor (Doctor Online), Hospitals (middle), Bookings (appointment requests,
 *              and booking a new one) and More (the side menu). Every tab works for them: no locked Profile.
 *   corporate  Home, Claims (an amber dot while a claim needs documents), Card (middle: the health card, for the
 *              hospital desk), Hospitals and More. Profile is the round account picture at the top.
 */
function TabBar({ services, onServices, needsDocs }: { services: boolean; onServices: () => void; needsDocs: boolean }) {
  const notice = useLockedNotice();
  const access = useContext(SideAccess);
  const { pathname } = useLocation();
  const [join, setJoin] = useState(false);
  const under = (...prefixes: string[]) => prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const home: TabSlot = { to: "/", label: "Home", icon: "home", on: pathname === "/" };
  // a free account books from its Bookings tab, so booking pages light that tab rather than Hospitals
  const hospitals: TabSlot = {
    to: "/hospitals",
    label: "Hospitals",
    icon: "hospital",
    on: access === "member" ? under("/hospitals") : under("/hospitals", "/book"),
  };
  const card: TabSlot = { to: "/card", label: "Card", icon: "idcard", on: under("/card") };
  const more: TabSlot = { onTap: onServices, controls: "sidebar", label: "More", icon: "grid", on: services };
  const slots: TabSlot[] =
    access === "guest"
      ? [
          home,
          { to: "/bmi", label: "Health", icon: "heart", on: under("/bmi") },
          hospitals,
          { to: "/help", label: "Help", icon: "headset", on: under("/help") },
          { onTap: () => setJoin(true), label: "Sign in", icon: "signin", on: join },
        ]
      : access === "member"
        ? [
            home,
            { to: "/doctor", label: "Doctor", icon: "docvideo", on: under("/doctor") },
            hospitals,
            { to: "/appointments", label: "Bookings", icon: "calcheck", on: under("/appointments", "/book") },
            more,
          ]
        : [
            home,
            {
              to: "/claims",
              label: "Claims",
              icon: "receipt",
              on: under("/claims", "/letter"),
              dot: needsDocs ? "a claim needs documents" : undefined,
            },
            card,
            hospitals,
            more,
          ];
  // slot of the highlight (-1 none). A button that is open (Services, Sign in) takes it from the page's tab. It
  // moves the moment a finger touches a tab, before the next page has drawn, and glides there in CSS (phone.css
  // .tb-pill), which keeps running while a heavy page such as the map is being drawn (a JavaScript animation froze).
  const [press, setPress] = useState<number | null>(null);
  useEffect(() => setPress(null), [pathname, services]);
  const open = slots.findIndex((s) => !("to" in s) && s.on);
  const current = open >= 0 ? open : slots.findIndex((s) => s.on);
  const at = press ?? current;
  // the raised middle button: the health card for a corporate member, Hospitals for everyone else
  const centre = slots.indexOf(access === "corporate" ? card : hospitals);
  const inner = (s: TabSlot) => (
    <>
      <span className="tb-ic">
        <Icon name={s.icon} size={22} />
        {s.dot && <i className="tb-dot" aria-hidden="true" />}
      </span>
      <span className="tb-label">
        {s.label}
        {s.dot && <span className="sr-only">, {s.dot}</span>}
      </span>
    </>
  );
  const item = (s: TabSlot, slot: number) => {
    const cls = `tb-item${slot === centre ? " tb-centre" : ""}${at === slot ? " on" : ""}`;
    if (!("to" in s))
      return (
        <button key={s.label} type="button" className={cls} aria-controls={s.controls} aria-expanded={s.on} onClick={s.onTap} data-tour={`tab-${s.label.toLowerCase()}`}>
          {inner(s)}
        </button>
      );
    const need = needFor(s.to);
    const locked = !allows(access, need);
    return (
      <Link
        key={s.to}
        to={s.to}
        className={cls}
        data-tour={`tab-${s.label.toLowerCase()}`}
        aria-current={s.on && open < 0 ? "page" : undefined}
        onPointerDown={locked || s.on ? undefined : () => setPress(slot)}
        onPointerCancel={() => setPress(null)}
        onClick={
          locked
            ? (e) => {
                e.preventDefault();
                notice({ to: s.to, label: s.label, corporate: need === "corporate" });
              }
            : undefined
        }
      >
        {inner(s)}
      </Link>
    );
  };
  return (
    <>
      <nav
        className="tabbar no-print"
        aria-label="Quick tabs"
        data-tour="tabbar"
        style={{ "--tb-at": Math.max(at, 0), "--tb-n": slots.length } as CSSProperties}
      >
        <span className={`tb-pill${at < 0 || at === centre ? " is-off" : ""}`} aria-hidden="true" />
        {slots.map(item)}
      </nav>
      {access === "guest" && <JoinSheet open={join} onClose={() => setJoin(false)} />}
    </>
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

/** Light / Dark: in the side menu for members, and for visitors on phones (their laptop top bar has a button). */
function Appearance({ className = "" }: { className?: string }) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  return (
    <div className={`row between ${className}`}>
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
  );
}

function SideFoot({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="s-foot">
      <Appearance />
      <button
        className="btn btn-secondary btn-block"
        style={{ color: "var(--danger)", borderColor: "var(--danger-line)" }}
        onClick={onSignOut}
      >
        <Icon name="out" /> Sign out
      </button>
      {/* pinned at the bottom of the side menu: help is always one tap away, whatever page is open */}
      <div className="s-help" role="group" aria-label="Help and emergency" data-tour="helpdesk">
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
      <SosButton className="nv-sos hd-sos" tour="sos" />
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
