import type {
  AppNotification, Appointment, AppointmentInput, BmiInput, BmiResult, Claim, ClaimOption, Doctor, HealthRecord,
  Hospital, ID, Me, NewClaimInput, RecordsShare, RecordsShareInput, SalientFeatures, SharedRecords, SignInResult, SignUpInput,
  UtilizationPool,
} from './types'

/**
 * The member API as the portal uses it (docs/member-portal-design.md, section 5). Two implementations:
 * api/mock (in-browser demo data, the default until the ccpl-api member module is live) and api/http-api
 * (the real endpoints under /api/member). The member is always taken from the token: no call sends a CNIC
 * or member id to choose whose data comes back, and anything not on the member's account returns 404.
 */
export interface MemberApi {
  // --- auth: CNIC + password; first-time setup and reset use CNIC + name as enrolled (decisions.md Q1-Q2)
  signIn(cnic: string, password: string): Promise<SignInResult>
  /** first-time setup: CNIC + name as enrolled match an active card holder; sets the password and signs in */
  activate(cnic: string, name: string, password: string): Promise<SignInResult>
  /** forgot password: the same CNIC + name proof; sets a new password and signs in */
  resetPassword(cnic: string, name: string, password: string): Promise<SignInResult>
  /** a free account (no company policy): name, CNIC, date of birth, mobile, optional email and a password; signs them in */
  signUp(input: SignUpInput): Promise<SignInResult>
  signOut(): Promise<void>

  // --- member (home, card, profile)
  me(): Promise<Me>
  utilization(policyId: ID): Promise<UtilizationPool[]>
  salientFeatures(policyId: ID): Promise<SalientFeatures>
  /** the salient features document as a PDF file made by the server, fetched with the session token */
  salientPdf(policyId: ID): Promise<Blob>
  /** an insurer logo served by the API (an insurerLogoUrl under /api/member), fetched with the session token */
  logoFile(url: string): Promise<Blob>

  /** BMI, its band, the healthy weight for the height and tips with their sources (nothing is stored) */
  bmi(input: BmiInput): Promise<BmiResult>

  // --- claims
  claims(policyId: ID): Promise<Claim[]>
  /** by claim number, e.g. CC-CLM-26-10482 */
  claim(claimNo: string): Promise<Claim>
  /**
   * One document's file (ownership checked by the server). Fetched with the session token, because a plain
   * link cannot carry the Authorization header; show it with URL.createObjectURL.
   */
  documentFile(documentId: ID): Promise<Blob>
  claimOptions(policyId: ID, personId: ID): Promise<ClaimOption[]>
  submitClaim(input: NewClaimInput): Promise<Claim>
  sendDocuments(claimNo: string, files: File[]): Promise<Claim>

  // --- hospitals and appointments
  hospitals(): Promise<Hospital[]>
  doctors(hospitalId: ID, specialty: string): Promise<Doctor[]>
  appointments(): Promise<Appointment[]>
  requestAppointment(input: AppointmentInput): Promise<Appointment>

  // --- notifications
  notifications(): Promise<AppNotification[]>
  markNotificationsRead(ids: ID[] | 'all'): Promise<void>

  // --- health records (My health folders) and sharing them
  /** one family member's records, newest first */
  healthRecords(personId: ID): Promise<HealthRecord[]>
  /** one record's file, fetched with the session token */
  recordFile(recordId: ID): Promise<Blob>
  /** an expiring link to some of one person's records (sent on WhatsApp or shown as a QR) */
  createRecordsShare(input: RecordsShareInput): Promise<RecordsShare>
  /** stop a link before it expires */
  revokeRecordsShare(token: string): Promise<void>
  /** public, no session: what a shared link shows; 404 once it has expired or been stopped */
  sharedRecords(token: string): Promise<SharedRecords>
  /** public, no session: one file of a shared link */
  sharedRecordFile(token: string, recordId: ID): Promise<Blob>
}
