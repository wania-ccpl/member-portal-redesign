# Member Portal: decisions for the backend build

Write your answer under each question. Anything left blank I will ask again before building that part.

> **ccpl-api checked 2026-11-30** (`EFU-Unified-PAS-Backend/apps/ccpl-api`). "Found:" notes below say what already exists.
> Big gaps: no definitions text, no benefit descriptions/covered-item lists, no insured-categories setting, no documents-per-benefit mapping, no doctors table, no email/SMS sending at all.

## 1. Login and account

1. **First-time setup:** member enters CNIC + health card number, gets a code on the enrolment email, sets a password. OK, or a temporary password from CCPL instead?
   Answer (2026-11-30): corporate members may have no email, so NO email code. Activate with **CNIC + name**: if a current policy exists for that CNIC, the member sets their own password. Risk accepted by the user: anyone with a member's CNIC copy and name could activate the account first.
2. **Code by email or SMS?** (email is ready to build; SMS needs a provider)
   Answer (2026-11-30): no codes. Forgot password = same as activation: CNIC + name, then set a new password.
3. **Wrong password:** lock for 15 minutes after 5 wrong tries. OK?
   Answer (2026-11-30): yes, 5 tries then 15 minutes.
4. **Idle sign-out after 15 minutes.** OK?
   Answer (2026-11-30): yes, 15 minutes.
5. **One login sees every policy on that CNIC** (group policy through the company + personal policy). OK?
   Answer (2026-11-30): yes, one login, all current policies, switch with the dropdown.

## 2. Salient features (generated per policy + plan)

6. **Who is insured:** where is this stored per policy in CCPL policy administration (insured categories: employees, spouses, children, parents)? If it is not stored yet, should we add it there?
   Found: no "insured categories" field. Can be DERIVED per policy from `policy.ProductEligibilityRwAgeRule` (which relations have a cover-age rule) + `ProductEligibility` (max children, family size). Option A: derive it (no new setup). Option B: add an explicit checklist in policy setup.
   Answer (2026-11-30): derive from the policy's age rules (option A).
7. **What is insured** (hospitalization, hospital confinement, accidental injury, panel hospitals, health card): is this text written per policy, or one standard text for all policies with the policy able to change it?
   Found: NOT stored anywhere. Only free text per policy is `policy.Description` (the Terms & Conditions box). Needs a new field/screen in policy administration (or one standard text).
   Answer (2026-11-30): no new text field. The rule lines come from each benefit's "Eligibility & Co-pay" setup on the policy (`policy.ProductCover`): limit type, pre-hospitalization days, post-hospitalization days, per ailment / confinement days, outside-network co-pay %/amount, deductible %/flat, ex-gratia allowed. The portal turns these into sentences (e.g. "Pre & post hospitalization expenses 30 days before and 60 days after are covered"). Definitions (hospitalization, accidental injury, panel hospitals, cause) and other soft rules are written by CCPL in the policy's Terms & Conditions (`policy.Description`) and shown as written.
8. **Benefit descriptions and covered items** (e.g. day care, pre/post hospitalization, OPD covered services list): stored per benefit in the product/plan setup, or per policy?
   Found: NOT stored. `core.Benefit` has only name/category. Pre/post hospitalisation exists only as day counts (`ProductCover.pre_hospt/post_hospt`). Needs new description + covered-items fields (per benefit in core, overridable per policy?).
   Option explained: default text on `core.Benefit`; same fields on `policy.ProductCover`, empty = use default, filled = this policy's own text.
   Answer (2026-11-30): a benefit's covered items = its SUB-BENEFITS from the policy setup (the sub-benefit names/limits under that benefit, e.g. OPD → specialist consultation, medicines, lab/X-ray). No new free-text field for this.
9. **Exclusions:** come from the terms and conditions set up in policy administration. Which screen/table holds them?
   Found: `policy.Description` (per policy, `pol_desc_json.text`), one free-text box, also read by the claims AI terms check. No separate exclusions list. Show the whole T&C text as-is, or split into a structured exclusions list?
   Answer (2026-11-30): show the policy's T&C text as written.
10. **Limits:** from the policy's own benefit limits (so a policy with custom limits shows its own numbers), not the product's default. Confirm.
    Found: possible. Per policy: `policy.ProductCover` (+ PolicyBenfOptLimit / RelSubLimit / SecondCoverSubLimit, corp pools). Room & board: `ProductEligibility.panel_room_limit`. Per person vs per family: via `limit_type_code` (to confirm).
    Answer (2026-11-30): the policy's own limits.
11. **Download:** member downloads salient features as PDF. Generated in the browser (print to PDF) or by the server?
    Answer (2026-11-30): browser print-to-PDF.

## 3. Branding

12. **Sidebar logo = the policyholder company's logo** (e.g. Sindh Insurance). Where is the company logo stored? If nowhere, add an upload in policy administration?
    Found: `core.Client.client_logo` (policyholder), `core.Partner.partner_logo` (insurer), `core.OrgProfile.org_logo` (TPA). Files on local disk (`DOC_STORAGE_PATH`). Is "Sindh Insurance" the client (policyholder) or the partner (insurer)?
    Answer (2026-11-30, corrected): insurer (partner) logo, `core.Partner.partner_logo`.
13. A member with two policies from different companies: which logo shows? (suggestion: the logo of the policy currently selected)
    Answer (2026-11-30, corrected): the selected policy's partner (insurer) logo, changes with the dropdown.
14. **Health card logo** (top right of the card): the same company logo?
    Answer (2026-11-30): insurer (partner) logo, `core.Partner.partner_logo`.

## 4. Claims

15. Member claims go into the same intimation queue the claims team already uses, with source = Member. OK?
    Answer (2026-11-30, confirmed with Usaib Ahmed): ONE queue for hospital-portal and member-portal claims; only the channel differs (source = Member / Hospital). Portal claims arrive with status Drafted/Received. On the Claim Intimation screen (Add Intimation) a queue lists these drafted claims; the doctor opens each, reviews, and clicks Save Intimation; then the AI assessment starts.
    DECIDED (2026-12-01, apply Usaib's decision): ONE review queue for portal claims from BOTH the member portal and the hospital portal (channel tag Member / Hospital, not separate queues). Portal claims arrive as Drafted; doctor reviews each on the Claim Intimation screen and clicks Save Intimation; then the AI starts. Consequence: hospital-portal claims, which go straight to Intimated today, will also pass through this queue. Paper claims by staff unchanged.
    Found in ccpl-api (provider portal, 2026-11-30): there is NO drafted status and NO review queue today. A hospital-portal claim is saved straight away as INTIMATED (1) with source = PROVIDER (2) and goes into the AI queue immediately (`IntimationService.createProviderIntimation` → `createIntimation` → `ClaimQueueService.kick()`). Staff "Add Intimation" is a separate path for paper claims. Usaib's plan (Drafted + doctor review + Save Intimation) therefore needs a NEW status and a new queue screen, and would differ from the hospital path. OPEN: follow the hospital path, or build Usaib's review step?
    Dates (recommended, to confirm with Sir Muneer): keep BOTH. `submitted_at` = when the member submitted on the portal (shown to the member, and used for the 30-day late check so queue delay never counts against the member); intimation date = when the doctor saves the intimation.
16. **Required documents per benefit:** which table maps benefit → required documents (ReqDocType or ClaimDocType)?
    Found: no mapping exists. `ClaimDocType` is just a list of document types. Add a benefit → document-type mapping table, or one fixed list per claim type (OPD / hospitalisation / maternity)?
    Answer (2026-11-30): for now use the current list already in the portal (per claim type); the user will confirm the final list later.
17. **Max file size and types:** PDF, PNG, JPG up to 20 MB each. OK? Max files per claim?
    Answer (2026-11-30, changed): same as the hospital portal: PDF/PNG/JPG, **10 MB each, up to 20 files** (ccpl-api `uploadClaimFiles`). Portal FE check must change from 20 MB to 10 MB.
18. **Filing deadline:** how many days after treatment can a reimbursement be claimed?
    Found: not a policy setting. ccpl-api claim checks use a fixed **30 days** from the last expense (`src/modules/claim/checks/stage1.ts`, "late_submission", agreed Oct 2026); late claims get a recommended rejection a person confirms.
    Note: that 30-day check is currently switched OFF in ccpl-api (`stage1.ts:160`, "off for now, 18 Oct 2026"); when on it counts to `form_date ?? intimation_date`.
    Answer (2026-11-30, corrected): NO warning in the portal; member submits normally. The existing 30-day check in claims handles late claims.
19. **Pre-authorisation:** panel hospitals only, documents = prescription only, claim closes when the approval letter is issued. Still correct?
    Answer (2026-11-30): yes, still correct.
20. **Payment:** paid to the company HR account or the member's own bank account? Show the bank account on the profile?
    Answer (2026-11-30): paid to the company HR account; no bank account on the profile.

## 5. Appointments

21. Appointment request is emailed to the hospital. Which mailbox sends it, and is the hospital email in core.Hospital the right address?
    Found: `core.Hospital.hospital_email` exists (also `HospitalPoc.poc_email`). ccpl-api has NO email sending yet (no SMTP/nodemailer). We need an SMTP account/provider for this and for login codes.
    Answer (2026-11-30): email goes to the hospital DEPARTMENT's email for the chosen specialty (one email per hospital + department; CCPL will provide the list). Sender = a CCPL mailbox; CCPL will set up SMTP. Needs: a hospital-department email table (hospital_id + speciality + email) + setup in the ERP, and an email service in ccpl-api.
22. **Doctor list per hospital and specialty:** is there a doctors table in CCPL, or do we drop the doctor step and send only the specialty?
    Found: no doctors table. Specialities exist (`core.HospitalSpeciality`). Options: drop the doctor step (send specialty only), or add a hospital-doctors table + setup screen.
    Answer (2026-12-01, updated): KEEP hospital → specialty → doctor. NO doctor email. Email goes to the department email for that specialty (new column `dept_email` on existing `core.HospitalSpeciality`), else the hospital's general email. New table only for doctors: `core.HospitalDoctor` (hospital, specialty, name, days, hours, active). Doctors/department data comes at the end.
    Map (in scope now): each branch is its own Hospital row; add latitude/longitude/geo_source/geo_checked/services on Hospital; one-time geocoding script over the panel list + manual review list; FE clusters pins and shows full branch names.

## 6. Notifications

23. Notifications are built from claim status history (no new table). Also send email/SMS when a claim changes status?
    Found: only in-app notifications for staff (`iam.Notification` + live updates). No email/SMS.
    Answer (2026-11-30): bell only for now; SMS later.

## 7. Open items from the frontend

24. **Urdu toggle** in the header: remove it for now, or build Urdu?
    Answer (2026-11-30): remove it for now; English only at launch.
25. **Help page support form:** build a support ticket endpoint, or remove the form and keep phone/email only?
    Answer (2026-11-30): remove the form; keep FAQs + phone + email.
26. **Doctor Online:** the link to the consult app. Should the member be signed in there automatically (handover token), or sign in again?
    Answer (2026-11-30): just open the consult app; member signs in there. Auto sign-in later.

## 8. Deployment

27. Where will the portal be hosted, and under which address (e.g. member.crescentcare.co)?
    Answer (2026-11-30): its own separate deployment (the old app.crescentcare.co is another vendor's software). Address chosen: **members.crescentcare.co** (frontend), calling ccpl-api's `/api/member` (CORS allows only that origin).
28. Same server/database as ccpl-api in production?
    Answer (2026-11-30): same server, same DB, same ccpl-api backend with a new member module; the portal frontend is deployed separately.
