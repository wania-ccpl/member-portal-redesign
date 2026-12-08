import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useCurrentPolicy } from "@/api/queries";
import type { Policy } from "@/api/types";
import { Icon } from "@/components/icon";
import { InsurerLogo } from "@/components/insurer-logo";
import { EASE } from "@/components/motion";
import { date } from "@/lib/format";
import { useMediaQuery } from "@/lib/use-media-query";

/**
 * The member's policies as pill buttons: one tap switches, and every name is readable (the old dropdown cut long
 * names off on phones). Two policies share the width; more scroll sideways. With a single policy it shows that
 * policy, so the member always sees which one the page is about. `onChange` lets a page reset its own state.
 *
 * `menu`: on laptops (>= 1024px) a dropdown instead (page headings, where a row of pills would not fit however many
 * policies the member has). Phones and tablets always get the pills.
 */
export function PolicyPicker({ onChange, menu = false }: { onChange?: (id: string) => void; menu?: boolean }) {
  const { policy, policies, setPolicyId } = useCurrentPolicy();
  const laptop = useMediaQuery("(min-width: 1024px)");
  if (!policies.length) return null;
  const pick = (id: string) => {
    if (id === policy?.id) return;
    setPolicyId(id);
    onChange?.(id);
  };
  if (menu && laptop && policy) return <PolicyMenu policy={policy} policies={policies} onPick={pick} />;
  return (
    <div className={`pol-pills${policies.length > 2 ? " pol-many" : ""}`} role="group" aria-label="Policy">
      {policies.map((p) => (
        <button key={p.id} type="button" aria-pressed={p.id === policy?.id} onClick={() => pick(p.id)}>
          <b>{p.name}</b>
          <small>{p.company ?? "Personal plan"}</small>
        </button>
      ))}
    </div>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** The insurer's logo in a round frame, or the policy's initials when there is none. */
function PolicyMark({ p }: { p: Policy }) {
  return (
    <span className="pm-mark" aria-hidden="true">
      <InsurerLogo url={p.insurerLogoUrl} insurer={p.insurer} fallback={<b>{initials(p.name)}</b>} />
    </span>
  );
}

/**
 * Laptops: the chosen policy as one button (logo, name, company); it opens a list of every policy with its number,
 * company and dates, the chosen one ticked. Arrow keys move through the list, Enter picks, Escape or a click
 * outside closes it, and focus goes back to the button.
 */
function PolicyMenu({ policy, policies, onPick }: { policy: Policy; policies: Policy[]; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const reduce = useReducedMotion();

  // close on a click outside
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  // on opening, focus the chosen policy
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  const onKeys = (e: KeyboardEvent) => {
    const items = [...(list.current?.querySelectorAll<HTMLButtonElement>("[role=option]") ?? [])];
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number) => items[(i + items.length) % items.length]?.focus();
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      go(at + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      go(at - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      go(0);
    } else if (e.key === "End") {
      e.preventDefault();
      go(items.length - 1);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div className="pm" ref={wrap}>
      <button
        ref={trigger}
        type="button"
        className={`pm-trigger${open ? " is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`Policy: ${policy.name}. Change policy`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <PolicyMark p={policy} />
        <span className="pm-text">
          <b>{policy.name}</b>
          <small>{policy.company ?? "Personal plan"}</small>
        </span>
        <Icon name="chevd" size={18} className="pm-chev" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="pm-pop"
            initial={reduce ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE }}
            onKeyDown={onKeys}
          >
            <span className="pm-head">
              Your policies <span>{policies.length}</span>
            </span>
            <ul ref={list} id={id} role="listbox" aria-label="Your policies" className="pm-list">
              {policies.map((p) => {
                const on = p.id === policy.id;
                return (
                  <li key={p.id} role="none">
                    <button
                      type="button"
                      role="option"
                      aria-selected={on}
                      className={`pm-opt${on ? " is-on" : ""}`}
                      onClick={() => {
                        onPick(p.id);
                        close();
                      }}
                    >
                      <PolicyMark p={p} />
                      <span className="pm-text">
                        <b>{p.name}</b>
                        <small>
                          {p.company ?? "Personal plan"} · {p.policyNo}
                        </small>
                        <small className="pm-dates">
                          {p.status === "active" ? "Valid till" : p.status === "expired" ? "Ended on" : "Suspended ·"} {date(p.endDate)}
                        </small>
                      </span>
                      {on ? <Icon name="check" size={18} className="pm-tick" /> : <span className="pm-tick" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
