import type {
  AppNotification, ChangeRequest, Claim, ClaimCheck, Device, Hospital, ID, Member, NewClaimInput,
  Person, Policy, PolicyUsage, SignInResult, Ticket, TicketCategory,
} from './types'

/**
 * The member module's API, as the portal uses it. Two implementations: api/mock (in-browser demo data,
 * the default until the ccpl-api member module exists) and api/http (the real endpoints under /api/member).
 * Every call after sign-in is scoped by the token to one member and their family; no call takes a CNIC,
 * employee ID or policy holder ID in its path.
 */
export interface MemberApi {
  // --- account
  signIn(cnic: string, password: string): Promise<SignInResult>
  verifyDeviceOtp(challengeId: string, code: string): Promise<{ token: string }>
  /** always resolves the same way, whether or not the CNIC has an account */
  requestPasswordReset(cnic: string): Promise<void>
  getActivation(token: string): Promise<{ name: string; sentTo: string }>
  completeActivation(token: string, code: string, password: string): Promise<{ token: string }>
  signOut(): Promise<void>
  changePassword(current: string, next: string): Promise<void>

  // --- member
  me(): Promise<Member>
  family(): Promise<Person[]>
  /** every policy this CNIC is on (one CNIC can hold several), each with only the member's own plan */
  policies(): Promise<Policy[]>
  usage(policyId: ID): Promise<PolicyUsage>
  devices(): Promise<Device[]>
  signOutDevice(id: ID): Promise<void>
  changeRequests(): Promise<ChangeRequest[]>
  requestChange(field: ChangeRequest['field'], value: string): Promise<ChangeRequest>

  // --- claims
  claims(policyId: ID): Promise<Claim[]>
  claim(id: ID): Promise<Claim>
  checkClaim(input: Pick<NewClaimInput, 'policyId' | 'patientId' | 'benefitCode' | 'treatmentTo' | 'amount'>): Promise<ClaimCheck>
  submitClaim(input: NewClaimInput): Promise<Claim>
  uploadMissingDocuments(claimId: ID, files: { name: string; tag: Claim['documents'][number]['tag']; sizeKb: number }[]): Promise<Claim>

  // --- hospitals
  hospitals(): Promise<Hospital[]>

  // --- notifications
  notifications(): Promise<AppNotification[]>
  markNotificationsRead(ids: ID[] | 'all'): Promise<void>

  // --- help
  tickets(): Promise<Ticket[]>
  createTicket(input: { category: TicketCategory; subject: string; body: string; claimId: ID | null }): Promise<Ticket>
  replyTicket(id: ID, body: string): Promise<Ticket>

  // --- doctor online
  /** a one-time hand-over link that opens the consult app already signed in */
  consultHandover(): Promise<{ url: string }>
}
