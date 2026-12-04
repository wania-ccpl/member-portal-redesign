import type { Gender, Relation } from "@/api/types";

const pkr = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "Rs 12,500"; "—" when there is no amount */
export function money(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return `Rs ${pkr.format(Math.round(n))}`;
}

/** Plain digits with separators, for tables that print "PKR" in the header: "12,500" */
export function amount(n: number): string {
  return pkr.format(Math.round(n));
}

// Read the calendar date straight from the string so time zones never shift it a day.
function ymd(iso: string): [number, number, number] {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return [y!, m!, d!];
}

/** "6 Nov 2026" */
export function date(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m, d] = ymd(iso);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "06/11/2026" (health cards) */
export function dmy(iso: string): string {
  const [y, m, d] = ymd(iso);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}

/** "4 Dec, 3:30 pm" in the viewer's time zone, for a moment rather than a calendar date (link expiry) */
export function dateTime(iso: string): string {
  const t = new Date(iso);
  const h = t.getHours();
  const time = `${h % 12 || 12}:${String(t.getMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
  return `${t.getDate()} ${MONTHS[t.getMonth()]}, ${time}`;
}

/** "16 Nov" (notifications) */
export function dayMonth(iso: string): string {
  const [, m, d] = ymd(iso);
  return `${d} ${MONTHS[m - 1]}`;
}

/** Whole years from a date of birth. */
export function age(dob: string, now = new Date()): number {
  const [y, m, d] = ymd(dob);
  let a = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d))
    a--;
  return Math.max(0, a);
}

export const RELATION_LABEL: Record<Relation, string> = {
  self: "You",
  spouse: "Spouse",
  son: "Son",
  daughter: "Daughter",
  father: "Father",
  mother: "Mother",
};

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** "DR KAMRAN QADEER" as "Dr Kamran Qadeer" (enrolment files are often all caps); mixed-case names stay as typed */
export function displayName(name: string): string {
  if (name !== name.toUpperCase()) return name;
  return name.toLowerCase().replace(/(^|[\s.'-])(\p{L})/gu, (_, p: string, c: string) => p + c.toUpperCase());
}

/** "AR" from "Ahmed Raza Khan" */
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

/** Typed CNIC digits as 12345-1234567-1 */
export function formatCnic(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}

/** Prototype homeHero: morning 5–12, afternoon 12–17, else evening. */
export function greeting(now = new Date()): string {
  const h = now.getHours();
  return h >= 5 && h < 12
    ? "Good morning"
    : h >= 12 && h < 17
      ? "Good afternoon"
      : "Good evening";
}

/** URL slug of a name, as the prototype's slug(): "Children’s Care Clinic" → "children-s-care-clinic" */
export function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Gender as the profile writes it (prototype GENDER). */
export const GENDER_LABEL: Record<Gender, string> = { M: "Male", F: "Female" };
