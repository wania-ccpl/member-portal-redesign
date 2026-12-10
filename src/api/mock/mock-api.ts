/*
  In-browser stand-in for ccpl-api's member module, so the portal runs and demos before the backend exists.
  Same shapes, latency and safe error messages as the real API; ids that are not on the demo account get 404.
  Claims, appointments and read notifications the demo member creates are kept in localStorage (demo data
  only, never the phone number typed into a booking) so a demo survives a reload. resetMockData() wipes them.
*/
import type { MemberApi } from '../contract'
import { assessBmi } from './bmi'
import { ApiError } from '../errors'
import type {
  AppNotification, Appointment, Benefit, BenefitCategory, Claim, ClaimDocument, Doctor, HealthRecord, Hospital, ID, Me,
  Person, Policy, RecordTag, UtilizationPool,
} from '../types'
import { demoPdf } from './demo-pdf'
import { firstName } from '@/lib/format'
import { useSession } from '@/store/session'
import * as seed from './seed'
import { personaliseSeed } from './whitelabel'
import { BRAND, WL } from '@/lib/whitelabel'

// white label: the demo data carries the signed-in account's names, and each account keeps its own saved demo data
personaliseSeed()
const DB_KEY = WL ? `mp-mock-db-v3.${WL.user}` : 'mp-mock-db-v3'

interface Db {
  claims: Claim[]
  appointments: Appointment[]
  notifications: AppNotification[]
  /** shared-records links; kept here so "Reset demo data" drops them too */
  shares?: MockShare[]
  seq: number
}

interface MockShare {
  token: string
  personId: ID
  recordIds: ID[]
  expiresAt: string
  revoked: boolean
}

function fresh(): Db {
  return {
    claims: structuredClone(seed.claims),
    appointments: structuredClone(seed.appointments),
    notifications: structuredClone(seed.notifications),
    shares: [],
    seq: 0,
  }
}

function load(): Db {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const saved = JSON.parse(raw) as Db
      // demo data added to the seed after this browser saved its copy (a new demo account's booking) joins it
      const have = new Set(saved.appointments.map((a) => a.id))
      saved.appointments.push(...structuredClone(seed.appointments.filter((a) => !have.has(a.id))))
      return saved
    }
  } catch {
    // storage blocked or corrupt: start from the seed
  }
  return fresh()
}

let db = load()

function save() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    // storage blocked: changes last for this visit only
  }
}

/** Back to the prototype's demo data (drops claims, bookings and read marks made in the demo). */
export function resetMockData(): void {
  try {
    localStorage.removeItem(DB_KEY)
  } catch {
    // nothing stored
  }
  db = fresh()
}

// ------------------------------------------------------------------------------------------------ helpers

const wait = (ms = 250 + Math.random() * 350) => new Promise((r) => setTimeout(r, ms))
const clone = <T>(v: T): T => structuredClone(v)
const today = () => new Date().toISOString().slice(0, 10)
const digits = (s: string) => s.replace(/\D/g, '')

const notFound = (what: string) => new ApiError(404, 'not_found', `We couldn’t find that ${what}.`)
const invalid = (message: string) => new ApiError(400, 'invalid', message)

/** Every member call needs a session, as the real API does. */
async function authed(): Promise<void> {
  await wait()
  if (!useSession.getState().token) {
    useSession.getState().signOut()
    throw new ApiError(401, 'unauthenticated', 'Your session has ended. Please sign in again.')
  }
}

/*
  Demo accounts: the corporate member (seed.me) and the free accounts with no company policy (seed.FREE_ACCOUNTS).
  The token says which one is signed in (mock.free.<key>.<random> for a free account), so the choice survives a
  reload like a real session does.
*/
const FREE_TOKEN = 'mock.free.'

/*
  Accounts made with Sign up in this demo. The profile (masked CNIC and phone, as the API returns them) is kept in
  sessionStorage so a reload keeps the new member signed in; the CNIC and password stay in memory only, so they can
  sign in again until the page is reloaded. Nothing typed into the form is stored in full.
*/
const SIGNUPS_KEY = 'mp-mock-signups'
const signUpLogins = new Map<string, { key: string; password: string }>() // CNIC digits -> account
function signedUp(): { key: string; me: Me }[] {
  try {
    return JSON.parse(sessionStorage.getItem(SIGNUPS_KEY) ?? '[]') as { key: string; me: Me }[]
  } catch {
    return []
  }
}

function freeAccount() {
  const token = useSession.getState().token
  if (!token?.startsWith(FREE_TOKEN)) return null
  const key = token.slice(FREE_TOKEN.length).split('.')[0]
  return seed.FREE_ACCOUNTS.find((a) => a.key === key) ?? signedUp().find((a) => a.key === key) ?? seed.FREE_ACCOUNTS[0]!
}
const isFree = () => freeAccount() !== null
const meNow = (): Me => freeAccount()?.me ?? seed.me
/** an appointment belongs to whoever has its patient on their account */
const ownsAppointment = (a: Appointment) => meNow().people.some((p) => p.id === a.patientId)

const policyOf = (id: ID): Policy => {
  const p = meNow().policies.find((x) => x.id === id)
  if (!p) throw notFound('policy')
  return p
}
const personOf = (id: ID): Person => {
  const p = meNow().people.find((x) => x.id === id)
  if (!p) throw notFound('person')
  return p
}
const hospitalOf = (id: ID): Hospital => {
  const h = seed.hospitals.find((x) => x.id === id)
  if (!h) throw notFound('hospital')
  return h
}
const covers = (policy: Policy, person: Person) => person.cards.some((c) => c.policyId === policy.id)

// Who a "who" sentence covers (prototype WHO); a benefit without one covers everyone on the policy.
const WHO: Record<string, Person['relation'][]> = {
  'You, your spouse and children': ['self', 'spouse', 'son', 'daughter'],
  'Your parents': ['father', 'mother'],
  'You and your spouse': ['self', 'spouse'],
}
function benefitCovers(policy: Policy, b: Benefit, person: Person): boolean {
  const main = b.sublimitOf ? policy.benefits.find((x) => x.code === b.sublimitOf) ?? b : b
  return !main.who || (WHO[main.who] ?? []).includes(person.relation)
}

// ---------------------------------------------------------------------------------------- utilization

const POOL_NAME: Record<string, string> = {
  OPD: 'Outpatient (OPD)', HOSP: 'Family Hospitalisation', 'HOSP-P': 'Parents Hospitalisation', MAT: 'Maternity',
  AMB: 'Ambulance', CRIT: 'Critical Illness',
}

/** The pool a claim is paid from (prototype poolOf). */
function poolOf(c: Claim, policy: Policy): string {
  if (c.claimType === 'OPD') return 'OPD'
  if (c.claimType === 'Maternity') return 'MAT'
  const parent = ['father', 'mother'].includes(personOf(c.patientId).relation)
  return parent && policy.benefits.some((b) => b.code === 'HOSP-P') ? 'HOSP-P' : 'HOSP'
}

/** Paid, or approved and not yet paid, counts as used (prototype usedBy). */
const usedOf = (c: Claim) => c.paid ?? (c.status === 'approved' ? c.approved ?? 0 : 0)

export function utilizationOf(policy: Policy, claims: Claim[]): UtilizationPool[] {
  return policy.benefits
    .filter((b) => !b.sublimitOf && b.covered && b.limit !== null)
    .map((b) => {
      // like the server: maternity is for the wife only (a married woman)
      const people = seed.me.people.filter(
        (x) => covers(policy, x) && benefitCovers(policy, b, x) && (b.category !== 'mat' || (x.gender === 'F' && ['self', 'spouse'].includes(x.relation)))
      )
      // like the server's usage ledger: only claims that charged something count
      const mine = claims.filter((c) => c.policyId === policy.id && poolOf(c, policy) === b.code && usedOf(c) > 0)
      const usedBy = (id?: ID) => mine.filter((c) => !id || c.patientId === id).reduce((n, c) => n + usedOf(c), 0)
      const claimsOf = (id: ID) => mine.filter((c) => c.patientId === id)
      const family = !!b.per?.includes('shared')
      const limit = b.limit! * (family ? 1 : people.length)
      const used = usedBy()
      return {
        code: b.code,
        name: b.code === 'HOSP' && !policy.company ? 'Hospitalisation' : POOL_NAME[b.code] ?? b.name,
        basis: family ? ('family' as const) : ('member' as const),
        limitLabel: family ? 'Per family annual limit' : 'Per-insured annual limit',
        limit,
        used,
        balance: Math.max(0, limit - used),
        claims: mine.length,
        people: people.map((x) => {
          const own = usedBy(x.id)
          const balance = Math.max(0, family ? Math.min(b.limit! - own, limit - used) : b.limit! - own)
          const claimList = claimsOf(x.id)
            .map((c) => ({ claimNo: c.claimNo, amount: usedOf(c), approvedAt: c.submittedAt.slice(0, 10) }))
            .sort((a, z) => z.approvedAt.localeCompare(a.approvedAt))
          const lastClaimAt = claimList[0]?.approvedAt ?? null
          return { personId: x.id, name: x.name, relation: x.relation, limit: b.limit!, used: own, balance, claims: claimList.length, lastClaimAt, claimList }
        }),
      }
    })
}

// -------------------------------------------------------------------------------------------- claims

const REQUIRED_DOCS: Record<BenefitCategory, string[]> = {
  opd: ['Paid bill or invoice', 'Doctor’s prescription'],
  ipd: ['Final hospital bill', 'Discharge summary'],
  mat: ['Final hospital bill', 'Discharge summary'],
  other: ['Paid bill or invoice', 'Medical report'],
}
const CLAIM_TYPE: Record<BenefitCategory, string> = { opd: 'OPD', ipd: 'Hospitalisation', mat: 'Maternity', other: 'Hospitalisation' }

const fileDocs = (claimId: ID, start: number, files: File[], tag: string): ClaimDocument[] =>
  files.map((f, k) => ({ id: `${claimId}-d${start + k + 1}`, name: f.name, tag }))

const claimByNo = (claimNo: string) => {
  const c = db.claims.find((x) => x.claimNo === claimNo)
  if (!c) throw notFound('claim')
  return c
}

// ----------------------------------------------------------------------------------------- doctors

// Doctors are generated the way the prototype's booking screen does: the same hospital and specialty
// always list the same four doctors.
const hashOf = (s: string) => [...s].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7)
const DOC_NAMES = ['Dr Ayesha Siddiqui', 'Dr Bilal Ahmed', 'Dr Sana Malik', 'Dr Usman Tariq', 'Dr Hina Qureshi', 'Dr Faisal Iqbal', 'Dr Mariam Khan', 'Dr Omer Farooq', 'Dr Zainab Raza']
const HOURS = ['9:00 am – 1:00 pm', '10:00 am – 2:00 pm', '5:00 pm – 9:00 pm']
const DAYS = ['Mon, Wed, Fri', 'Tue, Thu, Sat', 'Mon to Fri', 'Sat, Sun']

export function doctorsAt(h: Hospital, specialty: string): Doctor[] {
  return [0, 1, 2, 3].map((k) => ({
    id: `${hashOf(specialty).toString(36)}-${k}`,
    name: DOC_NAMES[(hashOf(h.name + specialty) + k) % DOC_NAMES.length]!,
    specialty,
    hours: HOURS[k % HOURS.length]!,
    days: DAYS[(hashOf(specialty) + k) % DAYS.length]!,
  }))
}

// ------------------------------------------------------------------------------------------- account

let failedSignIns = 0
let password = seed.DEMO_PASSWORD

/** Same words in any order and case (the backend also forgives small spelling slips; the demo keeps it simple). */
const nameKey = (n: string) => n.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ')

/** Activation and reset proof, as on ccpl-api: CNIC + name of an active card holder. */
function matchCardHolder(cnic: string, name: string) {
  if (digits(cnic) !== digits(seed.DEMO_CNIC) || nameKey(name) !== nameKey(seed.me.name)) {
    throw invalid('We could not match that CNIC and name to an active health card. Check them, or call the helpline.')
  }
}

// getRandomValues, not randomUUID: randomUUID exists only on https / localhost, and the demo is also opened over the LAN
const newToken = (prefix = 'mock.') => `${prefix}${Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')}`

// -------------------------------------------------------------------------------------------- the API

export const mockApi: MemberApi = {
  // open to visitors (no sign-in), like hospitals and doctors: the BMI tool is on the visitor's Home
  async bmi(input) {
    await wait()
    return assessBmi(input)
  },

  async signIn(cnic, pass) {
    await wait()
    if (failedSignIns >= 5) {
      throw new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many wrong passwords. Try again in 15 minutes, or use Forgot password.')
    }
    // the free account keeps the demo password (activation and reset only change the corporate member's)
    const made = signUpLogins.get(digits(cnic))
    const free = seed.FREE_ACCOUNTS.find((a) => digits(a.cnic) === digits(cnic) && pass === seed.DEMO_PASSWORD) ??
      (made && made.password === pass ? made : undefined)
    if (!free && (digits(cnic) !== digits(seed.DEMO_CNIC) || pass !== password)) {
      failedSignIns++
      throw new ApiError(401, 'AUTH_FAILURE', 'That CNIC and password don’t match. Check them and try again.')
    }
    failedSignIns = 0
    return { token: newToken(free ? `${FREE_TOKEN}${free.key}.` : undefined) }
  },

  // Demo: activation and reset both set the password, so either flow can be tried end to end.
  async activate(cnic, name, newPassword) {
    await wait()
    matchCardHolder(cnic, name)
    password = newPassword // in memory only: a reload goes back to the demo password
    failedSignIns = 0
    return { token: newToken() }
  },

  async resetPassword(cnic, name, newPassword) {
    await wait()
    matchCardHolder(cnic, name)
    password = newPassword
    failedSignIns = 0
    return { token: newToken() }
  },

  // Demo: a new free account, signed in at once. A CNIC that already has an account is told to sign in instead.
  async signUp({ name, cnic, dob, phone, email, password: pass }) {
    await wait()
    const id = digits(cnic)
    const born = new Date(dob)
    if (id.length !== 13) throw invalid('Enter your 13-digit CNIC.')
    if (Number.isNaN(born.getTime()) || born > new Date()) throw invalid('Enter your date of birth.')
    if (id === digits(seed.DEMO_CNIC) || seed.FREE_ACCOUNTS.some((a) => digits(a.cnic) === id) || signUpLogins.has(id)) {
      throw new ApiError(409, 'ACCOUNT_EXISTS', 'This CNIC already has an account. Sign in, or use Forgot password.')
    }
    const key = `new${(db.seq += 1)}${Date.now().toString(36)}`
    save()
    const tel = digits(phone)
    // Pakistani CNIC: the last digit is odd for men and even for women
    const gender = Number(id.at(-1)) % 2 === 1 ? 'M' : 'F'
    const me: Me = {
      id: `m-${key}`,
      name: name.trim(),
      cnicMasked: `${id.slice(0, 5)}-•••••••-${id.slice(12)}`,
      email: email.trim(),
      phoneMasked: `${tel.slice(0, 4)} •••• ${tel.slice(-3)}`,
      dob,
      gender,
      company: null,
      employeeNo: null,
      people: [{ id: `p-${key}-self`, name: name.trim(), relation: 'self', gender, dob, cards: [] }],
      policies: [],
    }
    signUpLogins.set(id, { key, password: pass })
    try {
      sessionStorage.setItem(SIGNUPS_KEY, JSON.stringify([...signedUp(), { key, me }]))
    } catch {
      // storage blocked: the account lasts until the page is reloaded
    }
    failedSignIns = 0
    return { token: newToken(`${FREE_TOKEN}${key}.`) }
  },

  async signOut() {
    await wait(100)
  },

  async me() {
    await authed()
    return clone(meNow())
  },

  async utilization(policyId) {
    await authed()
    return utilizationOf(policyOf(policyId), db.claims)
  },

  async salientFeatures(policyId) {
    await authed()
    policyOf(policyId)
    return clone(seed.salient[policyId]!)
  },

  async salientPdf(policyId) {
    await authed()
    policyOf(policyId)
    // the PDF is drawn by ccpl-api; the in-browser demo has no server to draw it
    throw new ApiError(501, 'demo', 'The PDF download works on the live portal.')
  },

  async logoFile(url) {
    await authed()
    return (await fetch(url)).blob()
  },

  async claims(policyId) {
    await authed()
    policyOf(policyId)
    return clone(db.claims.filter((c) => c.policyId === policyId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)))
  },

  async claim(claimNo) {
    await authed()
    return clone(claimByNo(claimNo))
  },

  async documentFile(documentId) {
    await authed()
    const doc = db.claims.flatMap((c) => c.documents).find((d) => d.id === documentId)
    if (!doc) throw notFound('document')
    return new Blob([`${doc.name}: Verified claim document on file with ${BRAND.name}.`], { type: 'text/plain' })
  },

  async claimOptions(policyId, personId) {
    await authed()
    const policy = policyOf(policyId)
    const person = personOf(personId)
    if (!covers(policy, person)) throw notFound('person')
    return policy.benefits
      .filter((b) => b.covered && benefitCovers(policy, b, person))
      .map((b) => ({ code: b.code, name: b.name, requiredDocuments: REQUIRED_DOCS[b.category] }))
  },

  async submitClaim(input) {
    await authed()
    const policy = policyOf(input.policyId)
    const person = personOf(input.patientId)
    if (!covers(policy, person)) throw notFound('person')
    if (!input.files.length) throw invalid('Please upload supporting documents.')
    const pre = input.kind === 'preauth'
    const hospital = pre ? hospitalOf(input.hospitalId ?? '') : null
    if (pre && !input.admitOn) throw invalid('Please choose the expected admission date.')
    if (pre && !(input.amount && input.amount > 0)) throw invalid('Please enter the estimated cost.')
    if (!pre && !(input.amount && input.amount > 0)) throw invalid('Please enter the claimed amount.')

    const first = policy.benefits.find((b) => input.benefitCodes?.includes(b.code))
    const n = db.seq++
    const id = `c-new-${Date.now().toString(36)}`
    const claim: Claim = {
      id,
      claimNo: pre ? `CC-PA-26-${String(3411 + n).padStart(5, '0')}` : `CC-CLM-26-${10551 + n}`,
      policyId: policy.id,
      kind: input.kind,
      patientId: person.id,
      claimType: pre ? 'Hospitalisation' : first ? CLAIM_TYPE[first.category] : 'OPD',
      place: hospital?.name ?? '',
      ...(hospital ? { city: hospital.city } : {}),
      panel: !!hospital,
      treatmentDate: (pre ? input.admitOn : input.treatmentDate) ?? today(),
      submittedAt: today(),
      status: 'submitted',
      claimed: input.amount ?? 0,
      approved: null,
      paid: null,
      deductions: [],
      rejectionReason: null,
      missingDocuments: [],
      documents: fileDocs(id, 0, input.files, 'Uploaded'),
      timeline: [{ status: 'submitted', at: today(), ...(input.remarks ? { note: input.remarks } : {}) }],
      letter: null,
    }
    db.claims.unshift(claim)
    save()
    return clone(claim)
  },

  async sendDocuments(claimNo, files) {
    await authed()
    const c = claimByNo(claimNo)
    if (!files.length) throw invalid('Please add at least one document.')
    c.documents.push(...fileDocs(c.id, c.documents.length, files, 'New'))
    if (c.status === 'action_needed') {
      c.status = 'under_review'
      c.missingDocuments = []
      c.timeline.push({ status: 'under_review', at: today() })
    }
    save()
    return clone(c)
  },

  async hospitals() {
    await wait()
    return clone(seed.hospitals)
  },

  async doctors(hospitalId, specialty) {
    await wait()
    return doctorsAt(hospitalOf(hospitalId), specialty)
  },

  async appointments() {
    await authed()
    return clone(db.appointments.filter(ownsAppointment))
  },

  async requestAppointment(input) {
    await authed()
    const h = hospitalOf(input.hospitalId)
    personOf(input.patientId)
    const doc = doctorsAt(h, input.specialty).find((d) => d.id === input.doctorId)
    if (!doc) throw invalid('Please choose a doctor.')
    if (digits(input.phone).length < 10) throw invalid('Please enter a phone number we can reach you on.')
    const appointment: Appointment = {
      id: `ap-${Date.now().toString(36)}`,
      ref: `AP-26-${1200 + db.appointments.length}`,
      hospitalId: h.id,
      hospitalName: h.name,
      hospitalEmail: h.email,
      patientId: input.patientId,
      specialty: input.specialty,
      doctorName: doc.name,
      doctorTimes: `${doc.days} · ${doc.hours}`,
      ...(input.reason ? { reason: input.reason } : {}),
      sentAt: new Date().toISOString(),
    }
    db.appointments.unshift(appointment)
    db.notifications.unshift({
      id: `n-${appointment.id}`,
      title: `Appointment requested at ${h.name}`,
      body: `${doc.name} (${input.specialty}). Hospital will email time confirmation.`,
      at: appointment.sentAt,
      read: false,
      link: '/appointments',
    })
    save()
    return clone(appointment)
  },

  async notifications() {
    await authed()
    // an appointment's note goes to its owner; the rest (claims, cover) are the corporate member's
    const apOwner = new Map(db.appointments.map((a) => [`n-${a.id}`, ownsAppointment(a)]))
    return clone(db.notifications.filter((n) => apOwner.get(n.id) ?? !isFree()))
  },

  async markNotificationsRead(ids) {
    await authed()
    for (const n of db.notifications) if (ids === 'all' || ids.includes(n.id)) n.read = true
    save()
  },

  async healthRecords(personId) {
    await authed()
    personOf(personId)
    return clone(healthRecordsOf(personId, db.claims))
  },

  async recordFile(recordId) {
    await authed()
    return recordPdf(recordById(recordId))
  },

  async createRecordsShare({ personId, recordIds, hours }) {
    await authed()
    personOf(personId)
    const own = new Set(healthRecordsOf(personId, db.claims).map((r) => r.id))
    if (recordIds.length === 0) throw invalid('Choose at least one record to share.')
    // another person's (or a made-up) record id is treated as not found, like the real API
    if (!recordIds.every((id) => own.has(id))) throw notFound('record')
    if (!(hours > 0 && hours <= 24 * 7)) throw invalid('A link can stay open for up to 7 days.')
    const share: MockShare = {
      token: randomToken(),
      personId,
      recordIds: [...new Set(recordIds)],
      expiresAt: new Date(Date.now() + hours * 3_600_000).toISOString(),
      revoked: false,
    }
    ;(db.shares ??= []).push(share)
    save()
    return { token: share.token, url: shareUrl(share.token), expiresAt: share.expiresAt, recordIds: [...share.recordIds] }
  },

  async revokeRecordsShare(token) {
    await authed()
    const share = (db.shares ?? []).find((s) => s.token === token)
    if (!share) throw notFound('link')
    share.revoked = true
    save()
  },

  // Public: no session. The demo data lives in this browser, so a link only opens here (scanning it from another
  // phone shows "expired"); on the live portal the server answers for any device.
  async sharedRecords(token) {
    await wait()
    const share = liveShare(token)
    const records = healthRecordsOf(share.personId, db.claims).filter((r) => share.recordIds.includes(r.id))
    return {
      sharedBy: firstName(seed.me.name),
      personName: firstName(personOf(share.personId).name),
      expiresAt: share.expiresAt,
      records: clone(records),
    }
  },

  async sharedRecordFile(token, recordId) {
    await wait()
    const share = liveShare(token)
    if (!share.recordIds.includes(recordId)) throw notFound('record')
    return recordPdf(recordById(recordId))
  },
}

// ------------------------------------------------------------------------------------------ health records

const words = (fileName: string) => {
  const base = fileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
  return base.charAt(0).toUpperCase() + base.slice(1)
}

function tagOf(doc: ClaimDocument): RecordTag {
  if (/discharge/i.test(doc.name)) return 'Discharge summary'
  const known: RecordTag[] = ['Lab report', 'Prescription', 'Medical report', 'Invoice']
  return known.find((t) => t === doc.tag) ?? 'Medical report'
}

/**
 * One person's folder: every document sent with their claims, plus their Lab at Doorstep reports, newest first.
 * Demo files are all served as PDFs, so names end in .pdf.
 */
export function healthRecordsOf(personId: ID, claims: Claim[]): HealthRecord[] {
  const fromClaims = claims
    .filter((c) => c.patientId === personId)
    .flatMap((c) =>
      c.documents.map<HealthRecord>((d) => ({
        id: `rec-${d.id}`,
        personId,
        title: words(d.name),
        tag: tagOf(d),
        date: c.treatmentDate,
        source: 'claim',
        origin: `Claim ${c.claimNo} · ${c.place}`,
        fileName: d.name.replace(/\.[^.]+$/, '.pdf'),
        mime: 'application/pdf',
      })),
    )
  const labs = seed.labReports.filter((r) => r.personId === personId)
  return [...fromClaims, ...labs].sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
}

function recordById(recordId: ID): HealthRecord {
  for (const p of meNow().people) {
    const r = healthRecordsOf(p.id, db.claims).find((x) => x.id === recordId)
    if (r) return r
  }
  throw notFound('record')
}

function recordPdf(r: HealthRecord): Blob {
  const person = meNow().people.find((p) => p.id === r.personId)
  return demoPdf([
    `${r.title}`,
    `${r.tag} - ${r.date}`,
    `Patient: ${person?.name ?? ''}`,
    `From: ${r.origin}`,
    `Demo record from the ${BRAND.name} member portal (made-up data).`,
  ])
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function shareUrl(token: string): string {
  // the single-file prototype routes with #/ addresses (router.tsx)
  if (import.meta.env.MODE === 'prototype') return `${location.href.split('#')[0]}#/shared/${token}`
  const base = import.meta.env.BASE_URL || '/'
  return `${location.origin}${base.endsWith('/') ? base : `${base}/`}shared/${token}`
}

/** An open link, or 404 (the same answer for unknown, expired and stopped, so links can't be probed). */
function liveShare(token: string): MockShare {
  const share = (db.shares ?? []).find((s) => s.token === token)
  if (!share || share.revoked || Date.parse(share.expiresAt) <= Date.now()) {
    throw new ApiError(404, 'not_found', 'This link has expired or was stopped.')
  }
  return share
}
