# Member Portal — Day 1 design (for review)

Spec: the HTML prototype (archived outside the repo, `D:/member-portal-archive/prototype`). This document says how it is built on top of ccpl-api.

## 1. Where the code goes

| Part | Where |
|---|---|
| Backend | `ERPs-Backend/apps/ccpl-api/src/modules/member-portal/` (routes → controllers → services → dao), mounted in `app.ts` |
| API prefix | `/api/member/...` — nothing else is opened to members |
| Database | The CCPL database. Reads existing tables; adds 2 new tables (section 4) |
| Frontend | `CCPL-Member-Portal-Frontend` (React 19, TanStack Router + Query, Tailwind, Zod) — mock API replaced by the real one |

What ccpl-api already has and we reuse instead of rewriting:

- **Members:** `policy.Employee` / `policy.Dependent` (one row per policy, versioned with `is_current`), CNIC stored as `identity_token` (hash) — `cnicTokens()` in `utils/enrollment-identity` already finds a member by CNIC (`IntimationServices.findCardHolderByCnic`).
- **Claims:** `claim.Claim` already has every field of both forms, `ClaimSource` already has **1 = Member**, `IntimationServices.createIntimation` / `uploadBills` / `getLetter` already do intimation, documents and the approval letter.
- **Hospital users** are already scoped to their own hospital (`HOSPITAL_ALLOWED` in `auth-handler.ts`) — the member side follows the same idea, but with its own login.
- **Utilization:** `claim.BenefitUsage` (amount used per benefit, per person).
- **Bank account:** `policy.EmpBankDetail` (from enrolment) — shown read-only; the member does not type it.
- **Hospitals:** `core.Hospital` (+ tier, specialities, phone, email).
- **Required documents:** `ReqDocType` / `ClaimDocType` lookups (to confirm on Day 2 which one maps benefit → documents).

## 2. Login (member auth)

- **Account:** new table `iam.MemberAccount` keyed by the CNIC hash, so one login sees every policy the person is on (each `Employee` row with that `identity_token`, `is_current = true`).
- **Sign in:** CNIC + password (bcrypt). 5 wrong tries → locked 15 minutes.
- **Token:** JWT signed with a **separate secret** (`MEMBER_JWT_KEY`) and `type: "member"`. Staff routes verify with `JWT_KEY`, so a member token fails there automatically; member routes use a new `memberAuth` middleware and reject staff tokens.
- **Idle sign-out:** 15-minute access token, renewed on activity.
- **First-time setup:** CNIC + health card number → one-time code to the email on enrolment (`Employee.email`) → set password. *(Decision A)*
- **Forgot password:** same code flow.

## 3. The one security rule

The member is taken **only from the token**, never from the request. Every query adds `identity_token = <from token>` (or the policy/emp ids resolved from it). A claim, document or letter that does not belong to the member returns **404**, not 403, so ids can't be probed. One test per endpoint proves another member's id is refused.

## 4. New tables (everything else exists)

| Table | Fields |
|---|---|
| `iam.MemberAccount` | account_id, org_id, identity_token (unique), password_hash, email, failed_attempts, locked_until, last_login_at, created_at |
| `claim.AppointmentRequest` | request_id, org_id, identity_token, emp_id, dependent_id?, hospital_id, preferred_date, note, email_sent_at, created_at |

Notifications v1: no table — built from `ClaimStatusHistory` of the member's own claims (status changes, documents needed, letter issued).

## 5. Endpoints

| Screen | Endpoint | Reads / writes |
|---|---|---|
| Sign in / setup / forgot | `POST /api/member/auth/login` · `/auth/setup/start` · `/auth/setup/verify` · `/auth/password/reset` | MemberAccount, Employee |
| Home, card, profile | `GET /api/member/me` | Employee, Dependent, Header (policy), Plan, EmpBankDetail |
| Utilization | `GET /api/member/policies/:policy_id/utilization` | policy benefit limits + BenefitUsage |
| Salient features | `GET /api/member/policies/:policy_id/salient-features` | plan's benefits and limits (fixed wording stays in the frontend) |
| Claims list | `GET /api/member/claims?policy_id=` | Claim (+ status) |
| Claim detail | `GET /api/member/claims/:claim_no` | Claim, ClaimStatusHistory, ClaimDocument |
| Document file | `GET /api/member/documents/:claim_doc_id/file` | ClaimDocument (ownership checked) |
| Approval letter | `GET /api/member/claims/:claim_no/letter` | reuses `getLetter` |
| New claim: benefits + docs | `GET /api/member/policies/:policy_id/claim-options?person=` | covered benefits for that person, required documents |
| New claim | `POST /api/member/claims` (multipart) | reuses `createIntimation` with source = Member |
| Send missing documents | `POST /api/member/claims/:claim_no/documents` | reuses `uploadBills` |
| Hospitals | `GET /api/member/hospitals?q=&city=` | Hospital |
| Book appointment | `POST /api/member/appointments` | AppointmentRequest + email to the hospital |
| Appointment history | `GET /api/member/appointments` | AppointmentRequest |
| Notifications | `GET /api/member/notifications` | ClaimStatusHistory |

## 6. Decisions needed

- **A. Account setup:** CNIC + health card number + code to the enrolment email (recommended), or a temporary password from CCPL?
- **B. Email sender:** which mailbox sends the appointment emails and setup codes, and is `Hospital.hospital_email` the right address for appointments?
- **C. Salient features:** confirm the limits come from the policy's own benefit tables (not just the product plan), so a policy with custom limits shows its own numbers.
- **D. Pre-authorisation source:** member pre-auths go in with source = Member and land in the same intimation queue the claims team already uses — OK?

## 7. Order of work

1. Day 2 — `MemberAccount` migration, login/setup, `memberAuth`, `/me`, utilization, salient features.
2. Day 3 — claims (list, detail, documents, letter, new claim, send documents), hospitals, appointments, notifications.
3. Days 4–6 — frontend screens from the prototype, on the real API.
4. Day 7 — ownership tests on every endpoint, phone check, walkthrough.
