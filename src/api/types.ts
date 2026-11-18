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
  /** the policies covering this person, with their own card number on each. verifyToken is an opaque,
   *  signed token for the card's QR code: a hospital scans it to check the card; it carries no CNIC or card number. */
  cover: { policyId: ID; cardNo: string; verifyToken: string }[]
}

export type PolicyLine = 'opd' | 'family_hospitalisation' | 'parents_hospitalisation'

export interface Benefit {
  code: string
  name: string
  /** headline limit in PKR; null when the benefit is covered without its own limit (shares the plan limit) */
  limit: number | null
  covered: boolean
  /** short text when a limit is not a sum, e.g. "Covered", "Private room" */
  note?: string
  /** whether the limit is per person or shared by the family */
  scope: 'person' | 'family'
  needsPreAuth: boolean
  panelOnly: boolean
}

export interface Plan {
  code: string
  name: string
  /** the member's own plan on this policy; shown first, marked "Your plan" */
  isMine: boolean
  roomEntitlement: string | null
  benefits: Benefit[]
}

export interface Policy {
  id: ID
  policyNo: string
  line: PolicyLine
  name: string
  insurer: string
  startDate: ISODate
  endDate: ISODate
  status: 'active' | 'expired' | 'suspended'
  /** the member's own card number on this policy */
  cardNo: string
  planName: string
  /** overall limit of the member's plan, for the Home tile */
  sumInsured: number
  plans: Plan[]
  hasSchedulePdf: boolean
}

export interface BenefitUsage {
  benefitCode: string
  name: string
  limit: number
  used: number
  scope: 'person' | 'family'
  /** for person-scoped benefits: what each person has used */
  byPerson: { personId: ID; used: number; limit: number }[]
}

export interface PolicyUsage {
  policyId: ID
  limit: number
  used: number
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
