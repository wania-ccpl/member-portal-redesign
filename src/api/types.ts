/*
  What the member module in ccpl-api returns to the portal. These are member-facing shapes, not devser
  tables: the module reads Header, PolicyProduct, ProductCover, PlanBenfMap, Employee, Dependent,
  Claim, ClaimStatusHistory, BenefitUsage and Hospital, and returns only what one signed-in member may see.
  Nothing here carries a full CNIC, IBAN or account number: those come back masked.
*/

export type ID = string
/** ISO date (YYYY-MM-DD) or date-time. */
export type ISODate = string

export type Relation = 'self' | 'spouse' | 'son' | 'daughter' | 'father' | 'mother'
export type Gender = 'M' | 'F'

export interface Member {
  id: ID
  name: string
  /** e.g. 35202-•••••••-1 */
  cnicMasked: string
  email: string
  /** e.g. 0300 •••• 567 */
  phoneMasked: string
  dob: ISODate
  gender: Gender
  company: string
  employeeNo: string
  /** e.g. PK•• •••• •••• •••• 4821, bank name */
  ibanMasked: string | null
  bankName: string | null
}

export interface Person {
  id: ID
  name: string
  relation: Relation
  gender: Gender
  dob: ISODate
  /** the policies covering this person, each with their own card. verifyToken is an opaque, signed token
   *  for the card's QR code: a hospital scans it to check the card; it carries no CNIC or card number. */
  cover: { policyId: ID; cardNo: string; verifyToken: string }[]
}

/** How a policy's benefits are grouped for members. OPD, hospitalisation (IPD) and maternity are benefits
 *  inside a policy, not separate policies; which ones a policy has, and their limits, differ per policy. */
export type BenefitCategory = 'opd' | 'ipd' | 'maternity' | 'other'

export interface Benefit {
  code: string
  name: string
  category: BenefitCategory
  /** a limit inside a bigger benefit (devser sub-limit), e.g. dental within OPD: the code of that benefit */
  sublimitOf: string | null
  /** who the benefit covers; null = everyone on the policy (e.g. parents' hospitalisation: father, mother) */
  appliesTo: Relation[] | null
  /** headline limit in PKR; null when the benefit is covered without its own limit (shares the plan limit) */
  limit: number | null
  covered: boolean
  /** short text when a limit is not a sum, e.g. "Covered", "Private room" */
  note?: string
  /** whether the limit is per person or shared by the family */
  scope: 'person' | 'family'
  needsPreAuth: boolean
  panelOnly: boolean
  /** the policy schedule's conditions on this benefit, in plain words (age cap, "within 48 hours", "whichever is less") */
  conditions?: string[]
}

export interface Plan {
  code: string
  name: string
  roomEntitlement: string | null
  benefits: Benefit[]
}

export interface Policy {
  id: ID
  policyNo: string
  name: string
  /** the company that holds a group policy; null for a policy the member bought themselves */
  company: string | null
  /** 'self': only the member; 'family': the member and the dependents listed on the policy */
  coverType: 'self' | 'family'
  insurer: string
  startDate: ISODate
  endDate: ISODate
  status: 'active' | 'expired' | 'suspended'
  /** the member's own card number on this policy */
  cardNo: string
  /** the member's own plan only. Other employees' plans on the same group policy are never sent. */
  plan: Plan
  hasSchedulePdf: boolean
  /** the member-facing parts of the policy schedule (devser Header + Description + PolicyProvision); the
   *  premium calculation is the policyholder's and is never sent */
  schedule: PolicySchedule | null
}

export interface PolicySchedule {
  /** e.g. "Group Health Insurance Policy" */
  policyType: string
  /** the day the schedule was issued; the cover period is startDate to endDate */
  effectiveDate: ISODate
  /** "Terms & Conditions" under Underwriting Terms */
  terms: string[]
  /** what each benefit pays for, e.g. Hospital care: pre- and post-hospitalisation, day-care surgery … */
  inclusions: { title: string; items: string[] }[]
  exclusions: string[]
}

export interface BenefitUsage {
  benefitCode: string
  name: string
  category: BenefitCategory
  sublimitOf: string | null
  limit: number
  used: number
  scope: 'person' | 'family'
  /** for person-scoped benefits: what each person it applies to has used */
  byPerson: { personId: ID; used: number; limit: number }[]
}

export interface PolicyUsage {
  /** one entry per benefit with a limit; a claim under a sub-limit also counts against its main benefit */
  benefits: BenefitUsage[]
}

/** The six statuses a member sees (see lib/claim-status.ts for the devser mapping). */
export type MemberClaimStatus = 'submitted' | 'under_review' | 'action_needed' | 'approved' | 'rejected' | 'paid'

export type ClaimKind = 'reimbursement' | 'preauth'
export type DocTag = 'invoice' | 'prescription' | 'lab_report' | 'medical_report' | 'discharge_summary'

export interface ClaimDocument {
  id: ID
  name: string
  tag: DocTag
  sizeKb: number
  uploadedAt: ISODate
}

export interface ClaimEvent {
  status: MemberClaimStatus
  at: ISODate
  note?: string
}

export interface Claim {
  id: ID
  claimNo: string
  policyId: ID
  kind: ClaimKind
  patientId: ID
  claimType: string
  benefitCode: string
  hospital: string
  panel: boolean
  treatmentFrom: ISODate
  treatmentTo: ISODate
  submittedAt: ISODate
  status: MemberClaimStatus
  claimed: number
  approved: number | null
  paid: number | null
  deductions: { reason: string; amount: number }[]
  rejectionReason: string | null
  /** filled by the devser reviewer when the claim is set to Documents Pending */
  missingDocuments: string[]
  documents: ClaimDocument[]
  timeline: ClaimEvent[]
  payment: { date: ISODate; reference: string } | null
  /** pre-auth only: the approval letter can be downloaded */
  letterNo: string | null
}

export interface Hospital {
  id: ID
  name: string
  city: string
  area: string
  address: string
  tier: 'A' | 'B' | 'C'
  specialities: string[]
  phone: string
  cashless: boolean
  panel: boolean
}

export type NotificationKind = 'claim' | 'documents' | 'payment' | 'card' | 'policy' | 'ticket'

export interface AppNotification {
  id: ID
  kind: NotificationKind
  title: string
  body: string
  at: ISODate
  read: boolean
  /** in-app path to open, e.g. /claims/c-1 */
  link: string | null
}

export type TicketStatus = 'open' | 'answered' | 'closed'
export type TicketCategory = 'claim' | 'card' | 'coverage' | 'account' | 'other'

export interface Ticket {
  id: ID
  ref: string
  subject: string
  category: TicketCategory
  status: TicketStatus
  claimId: ID | null
  createdAt: ISODate
  messages: { from: 'member' | 'crescent'; body: string; at: ISODate }[]
}

export interface ChangeRequest {
  id: ID
  field: 'phone' | 'email' | 'iban'
  newValueMasked: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: ISODate
}

export interface Device {
  id: ID
  name: string
  lastSeen: ISODate
  current: boolean
}

export interface NewClaimInput {
  policyId: ID
  patientId: ID
  claimType: string
  benefitCode: string
  hospital: string
  hospitalId: ID | null
  treatmentFrom: ISODate
  treatmentTo: ISODate
  amount: number
  documents: { name: string; tag: DocTag; sizeKb: number }[]
}

export interface ClaimCheck {
  /** remaining balance for this person and benefit before this claim */
  remaining: number
  overBalance: boolean
  /** an existing claim for the same person, date and amount */
  possibleDuplicate: { claimNo: string } | null
  /** treatment ended more than the filing window ago */
  pastDeadline: boolean
  deadlineDays: number
}

export type SignInResult = { status: 'ok'; token: string } | { status: 'otp_required'; challengeId: string; sentTo: string }
