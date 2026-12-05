/*
  The signed-in frame (prototype frame(), sidebar(), tabbar(), autoBack()): brand bar, glass header with the
  bell and account menus, the side menu (a drawer on phones and tablets, fixed on laptops >= 1180px), the
  page with its automatic back link, and the phone tab bar on top-level screens. Screens set their title,
  back link and tab bar through the route's `staticData` (see router.tsx).
*/
import { Link, useLocation, useMatches } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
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
import { Glyph, type GlyphName } from "@/components/app/glyph";
import { Icon, type IconName } from "@/components/icon";
import { dropdownMotion } from "@/components/motion";
import { LOGO } from "@/lib/assets";
import { isOpen } from "@/lib/claim-status";
import { dayMonth, initials } from "@/lib/format";
import { install, useInstall } from "@/lib/install";
import { setTheme, useTheme } from "@/lib/theme";
import { useDialog } from "@/lib/use-dialog";
import { useMediaQuery } from "@/lib/use-media-query";
import { todayLine, welcomeFor } from "@/lib/welcome";
import { Tour, startTour, tourDone } from "@/components/tour/tour";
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

  // phone / tablet drawer
  const [drawer, setDrawer] = useState(false);
  // phones and tablets: the side menu is a drawer; laptops (>= 1024px) keep it open beside the page
  const phone = useMediaQuery("(max-width: 1023px)");
  const asideRef = useRef<HTMLElement>(null);
  useDialog(drawer && phone, asideRef, () => setDrawer(false), {
    lockScroll: false,
  });
  useEffect(() => {
    document.body.classList.toggle("side-open", drawer);
    return () => document.body.classList.remove("side-open");
  }, [drawer]);
  const closeDrawer = () => setDrawer(false);
  useEffect(() => {
    const open = () => setDrawer(true);
    window.addEventListener("mp:drawer", open);
    return () => window.removeEventListener("mp:drawer", open);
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
    document.title = `${title || "Home"} · Crescent Care Member Portal`;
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
  const welcome = welcomeFor(me?.id);

  // laptops: the guided tour starts by itself the first time a member reaches Home (after the sign-in intro)
  useEffect(() => {
    if (!laptop || !me || pathname !== "/" || tourDone()) return;
    const t = setTimeout(startTour, welcome === "first" ? 2900 : 1200);
    return () => clearTimeout(t);
  }, [laptop, me, pathname, welcome]);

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
            <button
              className="btn btn-icon mobile-menu-btn"
              aria-label="Open menu"
              aria-controls="sidebar"
              aria-expanded={drawer}
              onClick={() => setDrawer(true)}
            >
              <Icon name="menu" />
            </button>
            <Link className="brand-group" to="/">
              <img src={LOGO} alt="Crescent Care" className="brand-logo" />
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
              aria-controls="sidebar"
              aria-expanded={drawer}
              onClick={() => setDrawer(true)}
            >
              <Icon name="menu" size={16} />
              <span>More</span>
            </button>
          </nav>

          {laptop && me && (
            <div className="hd-welcome" data-tour="welcome">
              <b>
                {welcome === "first" ? "Welcome" : "Welcome back"}, {name.split(" ")[0]}
              </b>
              <span>{todayLine()}</span>
            </div>
          )}

          <HeaderTools
            name={name}
            company={company}
            laptop={laptop}
            onSignOut={() => signOut()}
          />
        </div>
      </header>

      <div className="side-scrim no-print" onClick={closeDrawer} />
      <aside
        ref={asideRef}
        className="sidebar no-print"
        id="sidebar"
        data-tour="sidebar"
        aria-label="Menu Drawer"
        inert={phone && !drawer}
      >
        <div className="s-head">
          <div className="row s-brand" style={{ gap: 10 }}>
            {/* Crescent Care's logo; on laptops the selected policy's partner (insurer) logo follows a divider */}
            <img src={LOGO} alt="Crescent Care" style={{ height: 32 }} />
            <b className="s-title" style={{ fontSize: 16 }}>Member Portal</b>
            {policy && (
              <>
                <span className="s-divider" aria-hidden="true" />
                <span className="s-partner" title={policy.insurer}>
                  {partnerLogo ? <img src={partnerLogo} alt={policy.insurer} /> : <span>{policy.insurer}</span>}
                </span>
              </>
            )}
          </div>
          <button
            className="btn btn-icon"
            style={{ width: 38, height: 38 }}
            aria-label="Close menu"
            onClick={closeDrawer}
          >
            <Icon name="close" />
          </button>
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
          <SideItem to="/" icon="home" label="Home" onClick={closeDrawer} />
          <SideItem
            to="/utilization"
            icon="wallet"
            label="Utilization"
            onClick={closeDrawer}
          />
          <SideItem
            to="/claims"
            icon="file"
            label="My Claims"
            onClick={closeDrawer}
            count={openClaims}
          />
          <SideItem
            to="/hospitals"
            icon="hosp"
            label="Panel Hospitals"
            onClick={closeDrawer}
          />
          <SideItem
            to="/card"
            icon="card"
            label="My Health Card"
            onClick={closeDrawer}
          />
          <SideItem
            to="/appointments"
            icon="cal"
            label="Appointment History"
            onClick={closeDrawer}
          />
          <SideItem
            to="/doctor"
            icon="video"
            label="Doctor Online"
            onClick={closeDrawer}
          />
        </nav>

        <p className="s-sec-title">Quick Actions</p>
        <nav className="s-nav" aria-label="Quick Actions">
          <SideItem
            to="/claims/new"
            icon="plus"
            label="New Claim"
            onClick={closeDrawer}
          />
          <SideItem
            to="/salient"
            icon="scroll"
            label="Salient Features"
            onClick={closeDrawer}
          />
          <SideItem
            to="/discounts"
            icon="tag"
            label="Discounts"
            onClick={closeDrawer}
          />
        </nav>

        <p className="s-sec-title">My Health</p>
        <nav className="s-nav" aria-label="My Health">
          <SideItem
            to="/health"
            icon="heart"
            label="Health Records"
            onClick={closeDrawer}
          />
          <SideItem
            to="/bmi"
            icon="scale"
            label="BMI Calculator"
            onClick={closeDrawer}
          />
        </nav>

        <p className="s-sec-title">Account &amp; Support</p>
        <nav className="s-nav" aria-label="Account and Support">
          <SideItem
            to="/profile"
            icon="user"
            label="Profile & Family"
            onClick={closeDrawer}
          />
          <SideItem
            to="/help"
            icon="help"
            label="Help & Helpline"
            onClick={closeDrawer}
          />
          <InstallItem onDone={closeDrawer} />

        </nav>

        <SideFoot
          onSignOut={() => {
            closeDrawer();
            signOut();
          }}
        />
      </aside>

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

      {sd.tabbar && <Tabbar />}
      {laptop && <Tour />}
    </>
  );
}

function SideItem({
  to,
  icon,
  label,
  count = 0,
  onClick,
}: {
  to: NavTo;
  icon: IconName;
  label: string;
  count?: number;
  onClick: () => void;
}) {
  return (
    <Link
      to={to}
      activeProps={ACTIVE}
      activeOptions={{ exact: to === "/" }}
      onClick={onClick}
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
          {count > 0 && <span className="s-cnt alert">{count}</span>}
        </>
      )}
    </Link>
  );
}

/** Progressive web app: "Install app" while the portal can be installed (lib/install). */
function InstallItem({ onDone }: { onDone: () => void }) {
  const offer = useInstall();
  if (!offer) return null;
  return (
    <button
      type="button"
      className="s-install"
      onClick={() => {
        onDone();
        if (offer === "ios") {
          toast("To install: tap the Share button in Safari, then Add to Home Screen.", { duration: 8000 });
          return;
        }
        void install().then((ok) => ok && toast.success("Crescent Care is on your home screen."));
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
      <div className="small muted" style={{ textAlign: "center" }}>
        Helpline: 0800-00000 · Mon–Sat, 9am–6pm
      </div>
    </div>
  );
}

/** Phone bottom bar: Home, Claims, the raised card in the middle, Hospitals, Health. */
function Tabbar() {
  const tab = (to: "/" | "/claims" | "/hospitals" | "/health", icon: GlyphName, label: string) => (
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
    <nav className="bottom-tabbar m-tabbar no-print" aria-label="Mobile Navigation">
      {tab("/", "home", "Home")}
      {tab("/claims", "receipt", "Claims")}
      <Link to="/card" className="tab-item m-tab-card" activeProps={ACTIVE}>
        <span className="m-tab-mid">
          <Glyph name="card" />
        </span>
        <span>My card</span>
      </Link>
      {tab("/hospitals", "hosp", "Hospitals")}
      {tab("/health", "heart", "Health")}
    </nav>
  );
}

// ------------------------------------------------------------------------------------------ header tools

function HeaderTools({
  name,
  company,
  laptop,
  onSignOut,
}: {
  name: string;
  company: string;
  /** laptops: language and appearance live in the account menu, whose links are already in the side menu */
  laptop: boolean;
  onSignOut: () => void;
}) {
  const { theme, toggle } = useTheme();
  const urdu = () => toast("Urdu: Urdu translations available in the production build.");
  const [open, setOpen] = useState<"bell" | "menu" | null>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const notes = useNotifications();
  const markRead = useMarkRead();
  const unread: AppNotification[] = notes.data?.filter((n) => !n.read) ?? [];

  // close on a click outside the open menu, or Esc (focus back to its button)
  useEffect(() => {
    if (!open) return;
    const box = open === "bell" ? bellRef.current : menuRef.current;
    const onDown = (e: PointerEvent) => {
      if (!box?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      box?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(null);

  return (
    <div className="header-tools" data-tour="tools">
      {!laptop && (
        <>
          <div className="seg no-print" role="group" aria-label="Language">
            <button aria-pressed="true">EN</button>
            <button aria-pressed="false" lang="ur" onClick={urdu}>
              اردو
            </button>
          </div>

          <button className="btn btn-icon" aria-label="Toggle theme" onClick={toggle}>
            <Icon name={theme === "dark" ? "sun" : "moon"} />
          </button>
        </>
      )}

      <div ref={bellRef} style={{ position: "relative" }} data-tour="bell">
        <button
          className="btn btn-icon bell-btn"
          aria-label={
            unread.length
              ? `Notifications, ${unread.length} unread`
              : "Notifications"
          }
          aria-expanded={open === "bell"}
          onClick={() => setOpen(open === "bell" ? null : "bell")}
        >
          <Icon name="bell" />
          {unread.length > 0 && (
            <span className="badge-num">{unread.length}</span>
          )}
        </button>
        <AnimatePresence>
          {open === "bell" && (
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

      <div ref={menuRef} style={{ position: "relative" }}>
        <button
          className="user-chip"
          aria-label={`Account menu, ${name}`}
          aria-expanded={open === "menu"}
          onClick={() => setOpen(open === "menu" ? null : "menu")}
        >
          <span className="user-avatar">{initials(name)}</span>
          <span className="user-info">
            <span className="user-name">{name}</span>
            <span className="user-role">
              {company ? "Policyholder" : "Member"}
            </span>
          </span>
          <Icon
            name="chevd"
            size={15}
            style={{ color: "var(--mute)", marginLeft: 2 }}
          />
        </button>
        <AnimatePresence>
          {open === "menu" && (
            <motion.div className="user-menu" {...dropdownMotion}>
              <div className="menu-head">
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{name}</div>
                <div className="small muted">{company}</div>
              </div>
              {laptop ? (
                <>
                  <div className="menu-row">
                    <span>Language</span>
                    <div className="seg" role="group" aria-label="Language">
                      <button aria-pressed="true">EN</button>
                      <button aria-pressed="false" lang="ur" onClick={urdu}>
                        اردو
                      </button>
                    </div>
                  </div>
                  <div className="menu-row">
                    <span>Appearance</span>
                    <div className="seg" role="group" aria-label="Appearance">
                      <button aria-pressed={theme !== "dark"} onClick={() => setTheme("light")}>
                        <Icon name="sun" size={14} /> Light
                      </button>
                      <button aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>
                        <Icon name="moon" size={14} /> Dark
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      close();
                      startTour();
                    }}
                  >
                    <Icon name="help" /> Take a tour
                  </button>
                </>
              ) : (
                <>
                  <Link to="/profile" onClick={close}>
                    <Icon name="user" /> Profile &amp; Family
                  </Link>
                  <Link to="/salient" onClick={close}>
                    <Icon name="scroll" /> Salient Features
                  </Link>
                  <Link to="/help" onClick={close}>
                    <Icon name="help" /> Help &amp; Support
                  </Link>
                </>
              )}
              <div
                style={{
                  height: 1,
                  background: "var(--hair)",
                  margin: "4px 0",
                }}
              />
              <button
                style={{ color: "var(--danger)" }}
                onClick={() => {
                  close();
                  onSignOut();
                }}
              >
                <Icon name="out" /> Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
