# Member Portal: backend plan (ccpl-api member module)

Status 2026-11-30. Inputs: `docs/member-portal-design.md` (system design), `docs/decisions.md` (answers),
the React FE in this repo (contract `src/api/contract.ts`, types `src/api/types.ts`), and ccpl-api at
`EFU-Unified-PAS-Backend/apps/ccpl-api`.

## 1. Where things stand

| Area | State |
|---|---|
| Frontend (React) | All 18 screens built on mock data; typecheck, lint, 31 tests, build pass; flows clicked through. Switch to the real API with `VITE_API_MODE=live`. |
| Decisions | 27 of 28 answered (`docs/decisions.md`). Open: Q15 claim flow (waiting on Usaib). |
| ccpl-api: already there, reused | Employee/Dependent (members, CNIC as `identity_token`), Header (policy), ProductCover + sub-limits + corp pools (policy's own limits), ProductEligibility + age rules (who is insured), policy.Description (T&C text), BenefitUsage (utilization), Partner.partner_logo, Hospital (+ email, specialities), the whole claim pipeline (createIntimation, documents, AI queue, pre-auth letter), ClaimSource.MEMBER = 1, claim file storage. |
| ccpl-api: missing, to build | member login, member scoping, member API endpoints, appointment requests, hospital doctors + department emails, email sending (SMTP). |

## 2. How the module fits ccpl-api

- New module `src/modules/member/` with the same layers as the rest: `routes/` (endpoints only), `controllers/`
  (request in, response out), `services/` (rules), `dao/` (only place that talks to Prisma, incl. transactions),
  `schemas/` (Zod). Mounted at `/api/member` in `app.ts`.
- **Separate member auth**, never mixed with staff: own JWT secret `MEMBER_JWT_KEY`, token `type: "member"`, new
  `memberAuth` middleware. Staff `authHandler` rejects member tokens; `memberAuth` rejects staff tokens.
- **One security rule:** the member comes only from the token (`identity_token` → that person's Employee/Dependent
  rows). Every DAO query is filtered by it; anything not theirs returns 404. One test per endpoint proves another
  member's id is refused.
- Reuse services, don't copy them: e.g. claims call the existing `IntimationService.createIntimation` with
  `source_id = MEMBER`; utilization reads `BenefitUsage` through existing helpers where they exist.
- CORS allows only `members.crescentcare.co` (+ localhost in dev).

## 3. Database changes (migrations)

| Table | Why | Fields (draft) |
|---|---|---|
| `iam.MemberAccount` | member login | account_id, org_id, identity_token (unique), password_hash (bcrypt), failed_attempts, locked_until, last_login_at, password_changed_at, created_at |
| `core.HospitalDoctor` | booking doctor step (Q22) | doctor_id, hospital_id, speciality_code, doctor_name, days, hours, email?, is_active |
| `core.HospitalDepartmentEmail` | where the request email goes (Q21) | hospital_id, speciality_code, email (unique per hospital + speciality) |
| `claim.AppointmentRequest` | appointment history (send-only) | request_id, org_id, identity_token, emp_id, dependent_id?, hospital_id, speciality_code, doctor_id?, phone, reason?, sent_to_email, email_sent_at, email_error?, created_at |

Email routing (Q21/22): doctor email → else department email → else `Hospital.hospital_email`; if none, the
hospital can't be booked (Book button hidden).

## 4. Endpoints (FE contract → ccpl-api)

| FE call | Endpoint | Source |
|---|---|---|
| signIn | `POST /api/member/auth/login` | MemberAccount; 5 wrong → locked 15 min |
| activate (CNIC + name) | `POST /api/member/auth/activate` | Employee/Dependent by CNIC token + name match → set password |
| reset (CNIC + name) | `POST /api/member/auth/reset` | same check → new password |
| signOut | `POST /api/member/auth/logout` | stateless JWT; client drops token (server just 204) |
| me | `GET /api/member/me` | Employee/Dependent (people), Header + plan per policy, partner logo url |
| utilization | `GET /api/member/policies/:policy_id/utilization` | ProductCover limits + BenefitUsage |
| salientFeatures | `GET /api/member/policies/:policy_id/salient-features` | age rules (who), ProductCover eligibility fields → rule sentences, sub-benefits (covered items), limits, Description (T&C) |
| claims / claim | `GET /api/member/claims?policy_id=` · `GET /api/member/claims/:claim_no` | Claim + ClaimStatusHistory + ClaimDocument, mapped to member statuses |
| documentFile | `GET /api/member/documents/:id/file` | claim storage, ownership checked |
| claimOptions | `GET /api/member/policies/:policy_id/claim-options?person=` | covered benefits for that person + current documents list |
| submitClaim | `POST /api/member/claims` (multipart, 10MB × 20) | `createIntimation`, source = MEMBER (**waits on Q15**) |
| sendDocuments | `POST /api/member/claims/:claim_no/documents` | existing document upload + DOCUMENTS_PENDING requeue (**Q15**) |
| letter | inside claim detail when approved | existing letter data |
| hospitals | `GET /api/member/hospitals` | Hospital + specialities + bookable flag |
| doctors | `GET /api/member/hospitals/:id/doctors?speciality=` | HospitalDoctor |
| appointments | `GET/POST /api/member/appointments` | AppointmentRequest + email |
| notifications | `GET /api/member/notifications` · `POST /api/member/notifications/read` | built from ClaimStatusHistory; read marks stored per account |

Contract changes the FE must follow: activation/reset = CNIC + name (no code step); salient features gets new
sections; `me` adds the partner logo url; Urdu toggle and Help form removed.

## 5. Phases (each ends with tests + typecheck + a demo)

1. **Foundation** — MemberAccount migration; `memberAuth` + `MEMBER_JWT_KEY`; login / activate / reset / logout;
   lockout; rate limit on auth routes; ownership test helper. *FE: switch auth screens to CNIC + name.*
2. **Member data** — `/me`, policies, utilization, salient features (generated from policy setup), partner logo.
   *FE: salient features sections, insurer logo in sidebar + card; run FE in live mode against these.*
3. **Hospitals & appointments** — HospitalDoctor + HospitalDepartmentEmail tables (+ import from the data CCPL
   provides, + ERP setup screen later); email service (nodemailer, SMTP from env); appointments endpoints.
4. **Claims** (after Q15) — list/detail/documents/letter (read side can start before Q15); submit + send documents
   once the flow is decided.
5. **Notifications** — from ClaimStatusHistory + read marks.
6. **Hardening** — ownership tests on every endpoint, audit log lines, rate limits, CORS, env docs, phone walkthrough.

## 6. Needed from CCPL / others

- Usaib: Q15 claim flow (Drafted + review vs straight to Intimated) and which date counts.
- Doctors + department email list per hospital (Q21/22).
- SMTP mailbox details for the sender (Q21).
- Final required-documents list (Q16).
- `MEMBER_JWT_KEY` and production env values when deploying.
