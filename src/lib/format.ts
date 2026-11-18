import type { Relation } from '@/api/types'

const pkr = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 })

/** Rs 12,500 */
export function money(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return `Rs ${pkr.format(Math.round(n))}`
}

/** Rs 12.5k for tight spaces */
export function moneyShort(n: number): string {
  if (n >= 100000) return `Rs ${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)} lakh`
  if (n >= 1000) return `Rs ${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`
  return money(n)
}

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true })

/** "4 Nov 2026" (dates without a time are read as calendar dates, not UTC midnight) */
export function date(iso: string): string {
  return dateFmt.format(parse(iso))
}

export function dayMonth(iso: string): string {
  return dayFmt.format(parse(iso))
}

export function dateTime(iso: string): string {
  const d = parse(iso)
  return `${dateFmt.format(d)}, ${timeFmt.format(d)}`
}

function parse(iso: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso)
}

/** "2 days ago", "just now" — for notifications */
export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - parse(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  const d = Math.floor(s / 86400)
  if (d < 30) return d === 1 ? 'yesterday' : `${d} days ago`
  return date(iso)
}

export function daysUntil(iso: string, now = Date.now()): number {
  return Math.ceil((parse(iso).getTime() - now) / 864e5)
}

export function age(dob: string, now = new Date()): number {
  const b = parse(dob)
  let a = now.getFullYear() - b.getFullYear()
  const m = now.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) a--
  return Math.max(0, a)
}

/** "1 yr", "8 months" for babies */
export function ageLabel(dob: string, now = new Date()): string {
  const a = age(dob, now)
  if (a >= 1) return `${a} yr${a === 1 ? '' : 's'}`
  const b = parse(dob)
  const months = (now.getFullYear() - b.getFullYear()) * 12 + now.getMonth() - b.getMonth()
  return `${Math.max(0, months)} month${months === 1 ? '' : 's'}`
}

export const RELATION_LABEL: Record<Relation, string> = {
  self: 'You',
  spouse: 'Spouse',
  son: 'Son',
  daughter: 'Daughter',
  father: 'Father',
  mother: 'Mother',
}

export function firstName(name: string): string {
  return name.split(' ')[0] ?? name
}

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
}

/** Format typed CNIC digits as 12345-1234567-1 */
export function formatCnic(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 13)
  if (d.length <= 5) return d
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`
}

export function greeting(now = new Date()): string {
  const h = now.getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}
