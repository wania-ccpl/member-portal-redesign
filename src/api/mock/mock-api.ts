/*
  In-browser stand-in for the ccpl-api member module, so the portal can be built and demoed before the
  backend exists. It behaves like the real API where the portal depends on it: same shapes, latency,
  errors with safe messages, an OTP step on new devices, and no reveal of whether a CNIC has an account.
  Changes (new claims, tickets, read notifications) are kept in localStorage so a demo survives a reload.
*/
import type { MemberApi } from '../contract'
import { ApiError } from '../errors'
import type {
  AppNotification, BenefitUsage, ChangeRequest, Claim, ClaimCheck, Device, ID, NewClaimInput, Policy,
  PolicyUsage, Ticket,
} from '../types'
import { peopleFor } from '@/lib/cover'
import * as seed from './seed'

const DB_KEY = 'mp-mock-db-v2'
const TRUSTED_KEY = 'mp-mock-trusted-device'
/** Filing window after treatment, until the open question on deadlines is answered. */
export const CLAIM_DEADLINE_DAYS = 90

interface Db {
  claims: Claim[]
  notifications: AppNotification[]
  tickets: Ticket[]
  devices: Device[]
  changeRequests: ChangeRequest[]
  seq: number
}

function fresh(): Db {
  return {
    claims: structuredClone(seed.claims),
    notifications: structuredClone(seed.notifications),
    tickets: structuredClone(seed.tickets),
    devices: structuredClone(seed.devices),
    changeRequests: [],
    seq: 1000,
  }
}

function load(): Db {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) return JSON.parse(raw) as Db
  } catch {
    // storage blocked or corrupt: start from the seed
  }
  return fresh()
}

const db: Db = load()

function save() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    // storage blocked: changes last for this visit only
  }
}

const wait = (ms = 220 + Math.random() * 280) => new Promise((r) => setTimeout(r, ms))
const nextId = (prefix: string) => `${prefix}-${++db.seq}`
const now = () => new Date().toISOString()
const digits = (s: string) => s.replace(/\D/g, '')

let signedIn = false
const challenges = new Map<string, true>()

function requireSession() {
  if (!signedIn && !sessionStorage.getItem('mp-session')) throw new ApiError(401, 'unauthenticated', 'Your session has ended. Please sign in again.')
}

function policyOf(id: ID): Policy {
  const p = seed.policies.find((x) => x.id === id)
  if (!p) throw new ApiError(404, 'not_found', 'That policy is not on your account.')
  return p
}

/** Claims that count against limits: approved or paid, treated inside the policy period. */
function counted(policy: Policy) {
  return db.claims.filter(
    (c) => c.policyId === policy.id && (c.status === 'approved' || c.status === 'paid') && c.treatmentFrom >= policy.startDate,
  )
}

function computeUsage(policy: Policy): PolicyUsage {
  const used = counted(policy)
  const benefits: BenefitUsage[] = policy.plan.benefits
    .filter((b) => b.covered && b.limit !== null)
    .map((b) => {
      // A claim under a sub-limit (dental within OPD) also uses up the main benefit.
      const codes = new Set([b.code, ...policy.plan.benefits.filter((x) => x.sublimitOf === b.code).map((x) => x.code)])
      const forBenefit = used.filter((c) => codes.has(c.benefitCode))
      const people = peopleFor(policy, b, seed.family)
      const byPerson = people.map((p) => ({
        personId: p.id,
        used: forBenefit.filter((c) => c.patientId === p.id).reduce((s, c) => s + (c.approved ?? 0), 0),
        limit: b.limit!,
      }))
      const total = byPerson.reduce((s, x) => s + x.used, 0)
      return {
        benefitCode: b.code, name: b.name, category: b.category, sublimitOf: b.sublimitOf, scope: b.scope,
        limit: b.scope === 'family' ? b.limit! : b.limit! * people.length, used: total, byPerson,
      }
    })
  return { benefits }
}

function leftOn(usage: BenefitUsage | undefined, patientId: ID): number | null {
  if (!usage) return null
  if (usage.scope === 'family') return Math.max(0, usage.limit - usage.used)
  const mine = usage.byPerson.find((p) => p.personId === patientId)
  return mine ? Math.max(0, mine.limit - mine.used) : 0
}

/** What's left for this person under a benefit: its own limit and, for a sub-limit, the main benefit's. */
function remainingFor(policy: Policy, patientId: ID, benefitCode: string): number {
  const all = computeUsage(policy).benefits
  const benefit = policy.plan.benefits.find((b) => b.code === benefitCode)
  const own = leftOn(all.find((u) => u.benefitCode === benefitCode), patientId)
  const main = benefit?.sublimitOf ? leftOn(all.find((u) => u.benefitCode === benefit.sublimitOf), patientId) : null
  const limits = [own, main].filter((x): x is number => x !== null)
  return limits.length ? Math.min(...limits) : 0
}

function claimOrThrow(id: ID): Claim {
  const c = db.claims.find((x) => x.id === id)
  if (!c) throw new ApiError(404, 'not_found', 'We could not find that claim on your account.')
  return c
}

function pushNotification(n: Omit<AppNotification, 'id' | 'at' | 'read'>) {
  db.notifications.unshift({ ...n, id: nextId('n'), at: now(), read: false })
}

export const mockApi: MemberApi = {
  async signIn(cnic, password) {
    await wait(500)
    if (digits(cnic) !== seed.DEMO.cnic || password !== seed.DEMO.password) {
      throw new ApiError(401, 'invalid_credentials', 'That CNIC and password don’t match. Check them and try again.')
    }
    if (localStorage.getItem(TRUSTED_KEY)) {
      signedIn = true
      return { status: 'ok', token: 'mock-token' }
    }
    const challengeId = `ch-${Date.now()}`
    challenges.set(challengeId, true)
    return { status: 'otp_required', challengeId, sentTo: seed.member.phoneMasked }
  },

  async verifyDeviceOtp(challengeId, code) {
    await wait(400)
    if (!challenges.has(challengeId)) throw new ApiError(410, 'expired', 'This code has expired. Please sign in again.')
    if (code !== seed.DEMO.otp) throw new ApiError(400, 'invalid_code', 'That code isn’t right. Check the SMS and try again.')
    challenges.delete(challengeId)
    localStorage.setItem(TRUSTED_KEY, '1')
    signedIn = true
    return { token: 'mock-token' }
  },

  async requestPasswordReset() {
    await wait(500)
    // Same answer whether or not the CNIC has an account.
  },

  async getActivation(token) {
    await wait()
    if (token !== seed.DEMO.activationToken) {
      throw new ApiError(410, 'expired', 'This activation link has expired or was already used. Ask Crescent Care for a new one.')
    }
    return { name: seed.member.name.split(' ')[0], sentTo: seed.member.phoneMasked }
  },

  async completeActivation(token, code) {
    await wait(500)
    if (token !== seed.DEMO.activationToken) throw new ApiError(410, 'expired', 'This activation link has expired.')
    if (code !== seed.DEMO.otp) throw new ApiError(400, 'invalid_code', 'That code isn’t right. Check the SMS and try again.')
    localStorage.setItem(TRUSTED_KEY, '1')
    signedIn = true
    return { token: 'mock-token' }
  },

  async signOut() {
    signedIn = false
  },

  async changePassword(current) {
    await wait(500)
    if (current !== seed.DEMO.password) throw new ApiError(400, 'invalid_password', 'Your current password isn’t right.')
  },

  async me() { requireSession(); await wait(); return structuredClone(seed.member) },
  async family() { requireSession(); await wait(); return structuredClone(seed.family) },
  async policies() { requireSession(); await wait(); return structuredClone(seed.policies) },
  async usage(policyId) { requireSession(); await wait(); return computeUsage(policyOf(policyId)) },
  async devices() { requireSession(); await wait(); return structuredClone(db.devices) },

  async signOutDevice(id) {
    await wait()
    db.devices = db.devices.filter((d) => d.id !== id || d.current)
    save()
  },

  async changeRequests() { requireSession(); await wait(); return structuredClone(db.changeRequests) },

  async requestChange(field, value) {
    await wait(500)
    const v = value.trim()
    const masked = field === 'email' ? v.replace(/^(.).*(@.*)$/, '$1•••$2') : `•••• ${digits(v).slice(-4)}`
    const req: ChangeRequest = { id: nextId('cr'), field, newValueMasked: masked, status: 'pending', createdAt: now() }
    db.changeRequests = [req, ...db.changeRequests.filter((r) => !(r.field === field && r.status === 'pending'))]
    save()
    return req
  },

  async claims(policyId) {
    requireSession(); await wait()
    return structuredClone(db.claims.filter((c) => c.policyId === policyId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)))
  },

  async claim(id) { requireSession(); await wait(); return structuredClone(claimOrThrow(id)) },

  async checkClaim({ policyId, patientId, benefitCode, treatmentTo, amount }): Promise<ClaimCheck> {
    await wait(250)
    const policy = policyOf(policyId)
    const remaining = remainingFor(policy, patientId, benefitCode)
    const dup = db.claims.find((c) => c.patientId === patientId && c.treatmentTo === treatmentTo && c.claimed === amount)
    const ageDays = treatmentTo ? (Date.now() - Date.parse(treatmentTo)) / 864e5 : 0
    return {
      remaining,
      overBalance: amount > remaining,
      possibleDuplicate: dup ? { claimNo: dup.claimNo } : null,
      pastDeadline: ageDays > CLAIM_DEADLINE_DAYS,
      deadlineDays: CLAIM_DEADLINE_DAYS,
    }
  },

  async submitClaim(input: NewClaimInput) {
    requireSession(); await wait(700)
    if (!(input.amount > 0)) throw new ApiError(422, 'invalid_amount', 'Enter the amount you paid.')
    if (input.documents.length === 0) throw new ApiError(422, 'no_documents', 'Add at least one document, such as the bill.')
    const at = now()
    const claim: Claim = {
      id: nextId('c'), claimNo: `CC-CLM-26-${db.seq + 10000}`, policyId: input.policyId, kind: 'reimbursement', patientId: input.patientId,
      claimType: input.claimType, benefitCode: input.benefitCode, hospital: input.hospital,
      panel: !!input.hospitalId && seed.hospitals.some((h) => h.id === input.hospitalId && h.panel),
      treatmentFrom: input.treatmentFrom, treatmentTo: input.treatmentTo, submittedAt: at, status: 'submitted',
      claimed: input.amount, approved: null, paid: null, deductions: [], rejectionReason: null, missingDocuments: [],
      documents: input.documents.map((d) => ({ ...d, id: nextId('d'), uploadedAt: at })),
      timeline: [{ status: 'submitted', at }], payment: null, letterNo: null,
    }
    db.claims.unshift(claim)
    pushNotification({ kind: 'claim', title: 'Claim received', body: `We have your claim ${claim.claimNo} and will start checking it within 2 working days.`, link: `/claims/${claim.id}` })
    save()
    return structuredClone(claim)
  },

  async uploadMissingDocuments(claimId, files) {
    requireSession(); await wait(700)
    const c = claimOrThrow(claimId)
    if (c.status !== 'action_needed') throw new ApiError(409, 'not_pending', 'This claim is not waiting for documents any more.')
    const at = now()
    c.documents.push(...files.map((f) => ({ ...f, id: nextId('d'), uploadedAt: at })))
    c.missingDocuments = []
    c.status = 'under_review'
    c.timeline.push({ status: 'under_review', at, note: 'You sent the documents. We are checking the claim again.' })
    db.notifications.forEach((n) => { if (n.link === `/claims/${c.id}` && n.kind === 'documents') n.read = true })
    save()
    return structuredClone(c)
  },

  async hospitals() { await wait(); return structuredClone(seed.hospitals) },

  async notifications() { requireSession(); await wait(); return structuredClone(db.notifications) },

  async markNotificationsRead(ids) {
    await wait(120)
    db.notifications.forEach((n) => { if (ids === 'all' || ids.includes(n.id)) n.read = true })
    save()
  },

  async tickets() { requireSession(); await wait(); return structuredClone(db.tickets) },

  async createTicket({ category, subject, body, claimId }) {
    requireSession(); await wait(600)
    if (!subject.trim() || !body.trim()) throw new ApiError(422, 'invalid', 'Add a subject and a message.')
    const at = now()
    const t: Ticket = { id: nextId('t'), ref: `HLP-${20000 + db.seq}`, subject: subject.trim(), category, status: 'open', claimId, createdAt: at, messages: [{ from: 'member', body: body.trim(), at }] }
    db.tickets.unshift(t)
    save()
    return structuredClone(t)
  },

  async replyTicket(id, body) {
    requireSession(); await wait(400)
    const t = db.tickets.find((x) => x.id === id)
    if (!t) throw new ApiError(404, 'not_found', 'We could not find that request.')
    t.messages.push({ from: 'member', body: body.trim(), at: now() })
    t.status = 'open'
    save()
    return structuredClone(t)
  },

  async consultHandover() {
    await wait(400)
    // The teleconsult app's patient entry (CCPL-Teleconsult-Frontend, port 5175 in dev).
    return { url: 'http://localhost:5175/patient/home' }
  },
}

/** Reset the demo data (Profile > Reset demo data, mock mode only). */
export function resetMockData() {
  Object.assign(db, fresh())
  save()
  localStorage.removeItem(TRUSTED_KEY)
}
