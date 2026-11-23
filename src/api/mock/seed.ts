/*
  Demo data for the mock API. Every person, company, policy and hospital here is made up; none of it
  comes from a real member. Shapes follow what the ccpl-api member module will return.

  Demo sign-in (also in README.md):
    CNIC      35202-1234567-1
    Password  Member@123
    OTP       123456   (asked on a new device and during activation)
    Activation link: /activate?token=demo
*/
import type { AppNotification, Claim, Device, Hospital, Member, Person, Policy, Relation, Ticket } from '../types'

export const DEMO = {
  cnic: '3520212345671',
  password: 'Member@123',
  otp: '123456',
  activationToken: 'demo',
} as const

export const member: Member = {
  id: 'm-1',
  name: 'Ahmed Raza',
  cnicMasked: '35202-•••••••-1',
  email: 'ahmed.raza@example.com',
  phoneMasked: '0300 •••• 567',
  dob: '1994-08-12',
  gender: 'M',
  company: 'Northwind Textiles (Pvt) Ltd',
  employeeNo: 'NWT-0418',
  ibanMasked: 'PK•• •••• •••• •••• 4821',
  bankName: 'Meezan Bank',
}

export const family: Person[] = [
  { id: 'p-self', name: 'Ahmed Raza', relation: 'self', gender: 'M', dob: '1994-08-12', cover: [{ policyId: 'pol-grp', cardNo: 'CC26-NWT-0418', verifyToken: 'v1.255036abadd34c3675e464b4' }, { policyId: 'pol-ind', cardNo: 'CC26-IND-02231', verifyToken: 'v1.9a148927825ef3fd74984ec4' }] },
  { id: 'p-spouse', name: 'Ayesha Ahmed', relation: 'spouse', gender: 'F', dob: '1996-02-03', cover: [{ policyId: 'pol-grp', cardNo: 'CC26-NWT-0418-01', verifyToken: 'v1.79aba7963edd33bee0a97d2d' }] },
  { id: 'p-son', name: 'Hamza Ahmed', relation: 'son', gender: 'M', dob: '2025-06-21', cover: [{ policyId: 'pol-grp', cardNo: 'CC26-NWT-0418-02', verifyToken: 'v1.84c7f22523e40b7224b719ab' }] },
  { id: 'p-father', name: 'Raza Hussain', relation: 'father', gender: 'M', dob: '1960-01-15', cover: [{ policyId: 'pol-grp', cardNo: 'CC26-NWT-0418-03', verifyToken: 'v1.ec56ae3fbbf094ae1e5a519f' }] },
  { id: 'p-mother', name: 'Nasreen Raza', relation: 'mother', gender: 'F', dob: '1969-11-30', cover: [{ policyId: 'pol-grp', cardNo: 'CC26-NWT-0418-04', verifyToken: 'v1.7d5d6dfcfa6b3864f820b607' }] },
]

const KIDS_AND_COUPLE: Relation[] = ['self', 'spouse', 'son', 'daughter']
const PARENTS: Relation[] = ['father', 'mother']

/*
  One CNIC can be on several policies. Here: the employer's group policy, which covers the member and
  their family, and a personal policy the member bought, which covers only them. OPD, hospitalisation and
  maternity are benefits inside a policy, and each policy has its own set and limits.
*/
export const policies: Policy[] = [
  {
    id: 'pol-grp', policyNo: 'CC-GHI-00413/26', name: 'Group Health Takaful', company: 'Northwind Textiles (Pvt) Ltd', coverType: 'family',
    insurer: 'Crescent Takaful', startDate: '2026-04-01', endDate: '2027-03-31', status: 'active', cardNo: 'CC26-NWT-0418', hasSchedulePdf: true,
    plan: { code: 'A', name: 'Plan A', roomEntitlement: 'Private room', benefits: [
      { code: 'OPD', name: 'Doctor visits and medicines', category: 'opd', sublimitOf: null, appliesTo: KIDS_AND_COUPLE, limit: 15000, covered: true, scope: 'person', needsPreAuth: false, panelOnly: false },
      { code: 'DIAG', name: 'Lab tests and scans', category: 'opd', sublimitOf: 'OPD', appliesTo: KIDS_AND_COUPLE, limit: null, covered: true, note: 'Within the OPD limit', scope: 'person', needsPreAuth: false, panelOnly: false },
      { code: 'DENT', name: 'Dental treatment', category: 'opd', sublimitOf: 'OPD', appliesTo: KIDS_AND_COUPLE, limit: 5000, covered: true, scope: 'person', needsPreAuth: false, panelOnly: true },
      { code: 'OPTI', name: 'Glasses and eye tests', category: 'opd', sublimitOf: null, appliesTo: null, limit: null, covered: false, note: 'Not covered', scope: 'person', needsPreAuth: false, panelOnly: false },
      { code: 'HOSP', name: 'Hospital stay and surgery', category: 'ipd', sublimitOf: null, appliesTo: KIDS_AND_COUPLE, limit: 300000, covered: true, scope: 'family', needsPreAuth: true, panelOnly: false },
      { code: 'HOSP-P', name: 'Parents’ hospital stay and surgery', category: 'ipd', sublimitOf: null, appliesTo: PARENTS, limit: 250000, covered: true, scope: 'family', needsPreAuth: true, panelOnly: false },
      { code: 'DAYC', name: 'Day-care procedures', category: 'ipd', sublimitOf: 'HOSP', appliesTo: null, limit: null, covered: true, note: 'Within the hospital limit', scope: 'family', needsPreAuth: true, panelOnly: true },
      { code: 'PREPOST', name: 'Before and after a hospital stay (30 days)', category: 'ipd', sublimitOf: 'HOSP', appliesTo: KIDS_AND_COUPLE, limit: 20000, covered: true, scope: 'family', needsPreAuth: false, panelOnly: false,
        conditions: ['Tests, consultations, physiotherapy and medicines up to 30 days before and 30 days after the stay'] },
      { code: 'ROOM', name: 'Room and board', category: 'ipd', sublimitOf: 'HOSP', appliesTo: KIDS_AND_COUPLE, limit: null, covered: true, note: 'Rs 18,500 a day', scope: 'family', needsPreAuth: false, panelOnly: false,
        conditions: ['A more expensive room than this is not paid for: you pay the difference'] },
      { code: 'LENS', name: 'Cataract lens', category: 'ipd', sublimitOf: 'HOSP', appliesTo: null, limit: 25000, covered: true, scope: 'family', needsPreAuth: true, panelOnly: false,
        conditions: ['Standard foldable lens only; IQ and Restore lenses are not covered'] },
      { code: 'EDENT', name: 'Emergency dental after an accident', category: 'ipd', sublimitOf: 'HOSP', appliesTo: null, limit: null, covered: true, note: 'Within the hospital limit', scope: 'family', needsPreAuth: false, panelOnly: false,
        conditions: ['Pain relief within 48 hours of the accident'] },
      { code: 'MAT', name: 'Maternity', category: 'maternity', sublimitOf: null, appliesTo: ['self', 'spouse'], limit: 90000, covered: true, scope: 'family', needsPreAuth: true, panelOnly: false,
        conditions: ['Mothers up to 45 years of age', 'Includes the hospital stay, labour room, doctors’ fees and baby care while the mother is in hospital'] },
      { code: 'MAT-N', name: 'Normal delivery', category: 'maternity', sublimitOf: 'MAT', appliesTo: ['self', 'spouse'], limit: 60000, covered: true, scope: 'family', needsPreAuth: true, panelOnly: false },
      { code: 'MAT-C', name: 'Caesarean delivery', category: 'maternity', sublimitOf: 'MAT', appliesTo: ['self', 'spouse'], limit: 90000, covered: true, scope: 'family', needsPreAuth: true, panelOnly: false },
      { code: 'PRENAT', name: 'Check-ups before and after birth', category: 'maternity', sublimitOf: 'MAT', appliesTo: ['self', 'spouse'], limit: 5000, covered: true, scope: 'family', needsPreAuth: false, panelOnly: false,
        conditions: ['10% of the normal delivery limit or Rs 5,000, whichever is less'] },
      { code: 'CIRC', name: 'Circumcision for a baby boy', category: 'maternity', sublimitOf: 'MAT', appliesTo: null, limit: 5000, covered: true, scope: 'family', needsPreAuth: false, panelOnly: false,
        conditions: ['10% of the normal delivery limit or Rs 5,000, whichever is less'] },
      { code: 'AMB', name: 'Ambulance', category: 'other', sublimitOf: null, appliesTo: null, limit: 5000, covered: true, scope: 'family', needsPreAuth: false, panelOnly: false,
        conditions: ['Local road ambulance, in an emergency only'] },
      { code: 'MMC', name: 'Corporate major medical pool', category: 'other', sublimitOf: null, appliesTo: null, limit: null, covered: true, note: 'Rs 750,000 company pool', scope: 'family', needsPreAuth: true, panelOnly: false,
        conditions: ['One pool for the whole company, used for major illness after your hospital limit runs out'] },
    ] },
    schedule: {
      policyType: 'Group Health Insurance Policy',
      effectiveDate: '2026-03-28',
      terms: [
        'Pre-existing conditions are covered under the maternity benefit.',
        'Pre-existing conditions are covered up to 100% of your hospital care limit.',
        'Birth defects present from birth are covered up to 100% of your hospital care limit.',
        'Medicines, consultations and tests for Hepatitis B and C are covered up to 100% of your hospital care limit.',
        'Check-ups before and after birth are paid from the maternity limit left.',
        'Knee implants are not covered.',
        'Routine medical tests are not covered.',
      ],
      inclusions: [
        { title: 'Hospital care', items: [
          'Tests, consultations, physiotherapy and medicines up to 30 days before and 30 days after a hospital stay',
          'Day-care surgery and procedures such as endoscopy, angiography and dialysis',
          'Specialised tests: MRI, CT, PET and bone scans, echocardiography, mammography, biopsies and more',
          'Treatment of fractures and wounds',
          'Local road ambulance in an emergency',
          'Emergency dental treatment after an accident (pain relief within 48 hours)',
        ] },
        { title: 'Maternity', items: [
          'Hospital charges, room, labour room or operation theatre, gynaecologist and anaesthetist fees',
          'Medicines and tests during the hospital stay',
          'Baby care while the mother is in hospital',
          'Check-ups before and after birth, and circumcision for a baby boy, up to 10% of the normal delivery limit or Rs 5,000',
        ] },
      ],
      exclusions: [
        'Treatment at a spa, sanatorium, nursing home or long-term care facility that is not a hospital',
        'Routine check-ups, eye or ear tests, vaccinations, medical certificates, spectacles, contact lenses and hearing aids',
        'Correction of eyesight (laser and similar procedures)',
        'Cosmetic or plastic surgery, unless needed after an injury',
        'Fertility, infertility, contraception or sterilisation',
        'Prostheses and medical appliances that are not needed for surgery',
        'Mental or nervous disorders',
        'Self-inflicted injury, attempted suicide, alcohol or drug abuse',
        'Dangerous sports, racing, and flying other than as a paying airline passenger',
        'Treatment outside Pakistan, except an emergency (paid at Pakistan network-hospital rates)',
        'War, riots, terrorism, illegal acts and nuclear contamination',
        'A more expensive room than your room and board limit allows (you pay the difference)',
        'Non-medical items such as phone, television or a family member’s stay',
        'Weight-loss treatment',
        'Natural disasters and epidemics',
        'HIV, AIDS and other sexually transmitted diseases',
        'Air ambulance, evacuation and repatriation',
      ],
    },
  },
  {
    id: 'pol-ind', policyNo: 'CC-IHP-02231/26', name: 'Personal Health Plan', company: null, coverType: 'self',
    insurer: 'Crescent Takaful', startDate: '2026-07-01', endDate: '2027-06-30', status: 'active', cardNo: 'CC26-IND-02231', hasSchedulePdf: true,
    plan: { code: 'SILVER', name: 'Silver', roomEntitlement: 'Semi-private room', benefits: [
      { code: 'HOSP', name: 'Hospital stay and surgery', category: 'ipd', sublimitOf: null, appliesTo: null, limit: 500000, covered: true, scope: 'person', needsPreAuth: true, panelOnly: false },
      { code: 'DAYC', name: 'Day-care procedures', category: 'ipd', sublimitOf: 'HOSP', appliesTo: null, limit: null, covered: true, note: 'Within the hospital limit', scope: 'person', needsPreAuth: true, panelOnly: false },
      { code: 'CRIT', name: 'Critical illness lump sum', category: 'other', sublimitOf: null, appliesTo: null, limit: 1000000, covered: true, scope: 'person', needsPreAuth: false, panelOnly: false },
      { code: 'AMB', name: 'Ambulance', category: 'other', sublimitOf: null, appliesTo: null, limit: 10000, covered: true, scope: 'person', needsPreAuth: false, panelOnly: false },
      { code: 'OPD', name: 'Doctor visits and medicines', category: 'opd', sublimitOf: null, appliesTo: null, limit: null, covered: false, note: 'Not covered', scope: 'person', needsPreAuth: false, panelOnly: false },
    ] },
    schedule: {
      policyType: 'Individual Health Insurance Policy',
      effectiveDate: '2026-06-24',
      terms: [
        'Conditions you had before the policy started are covered after 12 months of cover.',
        'The critical illness lump sum is paid once, on first diagnosis of a listed illness.',
      ],
      inclusions: [
        { title: 'Hospital care', items: [
          'Room, nursing, surgery, doctors’ fees, medicines and tests during a hospital stay',
          'Day-care surgery and procedures',
          'Local road ambulance in an emergency',
        ] },
      ],
      exclusions: [
        'Doctor visits and medicines without a hospital stay (OPD)',
        'Maternity and childbirth',
        'Cosmetic or plastic surgery, unless needed after an injury',
        'Treatment outside Pakistan, except an emergency',
      ],
    },
  },
]

const doc = (id: string, name: string, tag: Claim['documents'][number]['tag'], at: string, sizeKb = 420) => ({ id, name, tag, sizeKb, uploadedAt: at })

export const claims: Claim[] = [
  {
    id: 'c-1', claimNo: 'CC-CLM-26-10482', policyId: 'pol-grp', kind: 'reimbursement', patientId: 'p-spouse', claimType: 'OPD', benefitCode: 'OPD',
    hospital: 'Gulberg Family Clinic', panel: false, treatmentFrom: '2026-11-04', treatmentTo: '2026-11-04', submittedAt: '2026-11-06T09:12:00',
    status: 'action_needed', claimed: 4200, approved: null, paid: null, deductions: [], rejectionReason: null,
    missingDocuments: ['Doctor’s prescription for the medicines on the pharmacy bill', 'Pharmacy bill showing the pharmacy’s name and date'],
    documents: [doc('d-1', 'clinic-invoice.pdf', 'invoice', '2026-11-06T09:12:00')],
    timeline: [
      { status: 'submitted', at: '2026-11-06T09:12:00' },
      { status: 'under_review', at: '2026-11-07T11:40:00' },
      { status: 'action_needed', at: '2026-11-10T15:05:00', note: 'Two documents are needed before we can finish checking this claim.' },
    ],
    payment: null, letterNo: null,
  },
  {
    id: 'c-2', claimNo: 'CC-CLM-26-10311', policyId: 'pol-grp', kind: 'reimbursement', patientId: 'p-self', claimType: 'OPD', benefitCode: 'OPD',
    hospital: 'Shifa Diagnostics, Johar Town', panel: true, treatmentFrom: '2026-10-21', treatmentTo: '2026-10-21', submittedAt: '2026-10-22T18:30:00',
    status: 'under_review', claimed: 3150, approved: null, paid: null, deductions: [], rejectionReason: null, missingDocuments: [],
    documents: [doc('d-2', 'lab-bill.jpg', 'invoice', '2026-10-22T18:30:00', 880), doc('d-3', 'lab-report.pdf', 'lab_report', '2026-10-22T18:30:00')],
    timeline: [{ status: 'submitted', at: '2026-10-22T18:30:00' }, { status: 'under_review', at: '2026-10-24T10:02:00' }],
    payment: null, letterNo: null,
  },
  {
    id: 'c-3', claimNo: 'CC-CLM-26-09870', policyId: 'pol-grp', kind: 'reimbursement', patientId: 'p-self', claimType: 'OPD', benefitCode: 'OPD',
    hospital: 'City Medical Centre', panel: false, treatmentFrom: '2026-09-14', treatmentTo: '2026-09-14', submittedAt: '2026-09-15T08:00:00',
    status: 'paid', claimed: 5740, approved: 5240, paid: 5240, deductions: [{ reason: 'Multivitamins are not covered under OPD', amount: 500 }],
    rejectionReason: null, missingDocuments: [],
    documents: [doc('d-4', 'invoice.pdf', 'invoice', '2026-09-15T08:00:00'), doc('d-5', 'prescription.jpg', 'prescription', '2026-09-15T08:00:00', 610)],
    timeline: [
      { status: 'submitted', at: '2026-09-15T08:00:00' }, { status: 'under_review', at: '2026-09-16T09:20:00' },
      { status: 'approved', at: '2026-09-22T14:10:00' }, { status: 'paid', at: '2026-09-29T12:00:00' },
    ],
    payment: { date: '2026-09-29', reference: 'IBFT-88213904' }, letterNo: null,
  },
  {
    id: 'c-4', claimNo: 'CC-CLM-26-09102', policyId: 'pol-grp', kind: 'reimbursement', patientId: 'p-spouse', claimType: 'OPD', benefitCode: 'OPTI',
    hospital: 'Vision Opticals', panel: false, treatmentFrom: '2026-08-02', treatmentTo: '2026-08-02', submittedAt: '2026-08-03T13:45:00',
    status: 'rejected', claimed: 9800, approved: 0, paid: null, deductions: [],
    rejectionReason: 'Glasses and eye tests are not covered by your OPD plan (Plan A). See "Glasses and eye tests" under Coverage.',
    missingDocuments: [], documents: [doc('d-6', 'optician-bill.jpg', 'invoice', '2026-08-03T13:45:00', 720)],
    timeline: [{ status: 'submitted', at: '2026-08-03T13:45:00' }, { status: 'under_review', at: '2026-08-04T10:00:00' }, { status: 'rejected', at: '2026-08-06T16:30:00' }],
    payment: null, letterNo: null,
  },
  {
    id: 'c-5', claimNo: 'CC-CLM-26-08455', policyId: 'pol-grp', kind: 'reimbursement', patientId: 'p-son', claimType: 'OPD', benefitCode: 'OPD',
    hospital: 'Children’s Care Clinic', panel: true, treatmentFrom: '2026-07-10', treatmentTo: '2026-07-10', submittedAt: '2026-07-11T10:30:00',
    status: 'paid', claimed: 3479, approved: 2912, paid: 2912, deductions: [{ reason: 'Consultation fee above the panel rate', amount: 567 }],
    rejectionReason: null, missingDocuments: [], documents: [doc('d-7', 'invoice.pdf', 'invoice', '2026-07-11T10:30:00')],
    timeline: [
      { status: 'submitted', at: '2026-07-11T10:30:00' }, { status: 'under_review', at: '2026-07-12T09:00:00' },
      { status: 'approved', at: '2026-07-16T11:00:00' }, { status: 'paid', at: '2026-07-22T12:00:00' },
    ],
    payment: { date: '2026-07-22', reference: 'IBFT-80455120' }, letterNo: null,
  },
  {
    id: 'c-6', claimNo: 'CC-PA-26-01277', policyId: 'pol-grp', kind: 'preauth', patientId: 'p-spouse', claimType: 'Maternity', benefitCode: 'MAT-C',
    hospital: 'Lakeview General Hospital', panel: true, treatmentFrom: '2025-06-20', treatmentTo: '2025-06-23', submittedAt: '2025-06-18T09:00:00',
    status: 'paid', claimed: 245790, approved: 90000, paid: 90000,
    deductions: [{ reason: 'Above the caesarean delivery limit (Rs 90,000)', amount: 155790 }],
    rejectionReason: null, missingDocuments: [],
    documents: [doc('d-8', 'discharge-summary.pdf', 'discharge_summary', '2025-06-23T17:00:00'), doc('d-9', 'final-bill.pdf', 'invoice', '2025-06-23T17:00:00')],
    timeline: [
      { status: 'submitted', at: '2025-06-18T09:00:00', note: 'Raised by Lakeview General Hospital' },
      { status: 'approved', at: '2025-06-18T15:30:00', note: 'Approval letter issued to the hospital' },
      { status: 'paid', at: '2025-07-10T12:00:00', note: 'Paid directly to the hospital' },
    ],
    payment: { date: '2025-07-10', reference: 'HOSP-SETTLE-2207' }, letterNo: 'AL-26-01277',
  },
  {
    id: 'c-7', claimNo: 'CC-PA-26-03390', policyId: 'pol-grp', kind: 'preauth', patientId: 'p-father', claimType: 'Hospitalisation', benefitCode: 'HOSP-P',
    hospital: 'Lakeview General Hospital', panel: true, treatmentFrom: '2026-11-20', treatmentTo: '2026-11-22', submittedAt: '2026-11-15T10:00:00',
    status: 'approved', claimed: 145000, approved: 145000, paid: null, deductions: [], rejectionReason: null, missingDocuments: [],
    documents: [doc('d-10', 'admission-advice.pdf', 'medical_report', '2026-11-15T10:00:00')],
    timeline: [
      { status: 'submitted', at: '2026-11-15T10:00:00', note: 'Raised by Lakeview General Hospital for a planned cataract surgery' },
      { status: 'approved', at: '2026-11-16T12:20:00', note: 'Approval letter issued. Show it at the admission desk.' },
    ],
    payment: null, letterNo: 'AL-26-03390',
  },
]

export const hospitals: Hospital[] = [
  { id: 'h-1', name: 'Lakeview General Hospital', city: 'Lahore', area: 'Gulberg III', address: '12 Main Boulevard, Gulberg III, Lahore', tier: 'A', specialities: ['Surgery', 'Maternity', 'Cardiology', 'Eye'], phone: '042-35710000', cashless: true, panel: true },
  { id: 'h-2', name: 'Shifa Diagnostics', city: 'Lahore', area: 'Johar Town', address: '88-B Johar Town, Lahore', tier: 'B', specialities: ['Lab tests', 'Radiology'], phone: '042-35290011', cashless: true, panel: true },
  { id: 'h-3', name: 'Children’s Care Clinic', city: 'Lahore', area: 'DHA Phase 5', address: '23 Commercial Area, DHA Phase 5, Lahore', tier: 'B', specialities: ['Paediatrics'], phone: '042-37180022', cashless: false, panel: true },
  { id: 'h-4', name: 'Ravi Medical Complex', city: 'Lahore', area: 'Shadman', address: '5 Jail Road, Shadman, Lahore', tier: 'A', specialities: ['Surgery', 'Orthopaedics', 'Neurology'], phone: '042-37560033', cashless: true, panel: true },
  { id: 'h-5', name: 'Seaside Hospital', city: 'Karachi', area: 'Clifton', address: 'Block 4, Clifton, Karachi', tier: 'A', specialities: ['Surgery', 'Maternity', 'Cardiology', 'Oncology'], phone: '021-35870044', cashless: true, panel: true },
  { id: 'h-6', name: 'Gulshan Health Centre', city: 'Karachi', area: 'Gulshan-e-Iqbal', address: 'Block 13-D, Gulshan-e-Iqbal, Karachi', tier: 'B', specialities: ['General medicine', 'Maternity'], phone: '021-34980055', cashless: true, panel: true },
  { id: 'h-7', name: 'Harbour Dental Studio', city: 'Karachi', area: 'DHA Phase 6', address: 'Bukhari Commercial, DHA Phase 6, Karachi', tier: 'C', specialities: ['Dental'], phone: '021-35340066', cashless: false, panel: true },
  { id: 'h-8', name: 'Margalla Hospital', city: 'Islamabad', area: 'F-8', address: 'F-8 Markaz, Islamabad', tier: 'A', specialities: ['Surgery', 'Cardiology', 'Maternity', 'Eye'], phone: '051-2850077', cashless: true, panel: true },
  { id: 'h-9', name: 'Capital Eye & ENT', city: 'Islamabad', area: 'Blue Area', address: 'Jinnah Avenue, Blue Area, Islamabad', tier: 'B', specialities: ['Eye', 'ENT'], phone: '051-2270088', cashless: true, panel: true },
  { id: 'h-10', name: 'Pindi Family Hospital', city: 'Rawalpindi', area: 'Saddar', address: 'Mall Road, Saddar, Rawalpindi', tier: 'B', specialities: ['General medicine', 'Maternity', 'Paediatrics'], phone: '051-5560099', cashless: true, panel: true },
  { id: 'h-11', name: 'Canal View Medical', city: 'Faisalabad', area: 'Canal Road', address: 'Canal Road, Faisalabad', tier: 'B', specialities: ['Surgery', 'Orthopaedics'], phone: '041-8710100', cashless: true, panel: true },
  { id: 'h-12', name: 'Indus Bone & Joint', city: 'Karachi', area: 'PECHS', address: 'Shahrah-e-Faisal, PECHS, Karachi', tier: 'A', specialities: ['Orthopaedics', 'Physiotherapy'], phone: '021-34550111', cashless: true, panel: true },
]

export const notifications: AppNotification[] = [
  { id: 'n-1', kind: 'documents', title: 'Documents needed for Ayesha’s claim', body: 'Claim CC-CLM-26-10482 needs 2 more documents before we can finish checking it.', at: '2026-11-10T15:05:00', read: false, link: '/claims/c-1' },
  { id: 'n-2', kind: 'claim', title: 'Hospital stay approved for Raza Hussain', body: 'Lakeview General Hospital can admit him on 20 Nov. The approval letter is ready.', at: '2026-11-16T12:20:00', read: false, link: '/claims/c-7' },
  { id: 'n-3', kind: 'claim', title: 'Claim under review', body: 'We have started checking claim CC-CLM-26-10311.', at: '2026-10-24T10:02:00', read: true, link: '/claims/c-2' },
  { id: 'n-4', kind: 'payment', title: 'Rs 5,240 paid to your account', body: 'Claim CC-CLM-26-09870 was paid to your Meezan Bank account ending 4821.', at: '2026-09-29T12:00:00', read: true, link: '/claims/c-3' },
  { id: 'n-5', kind: 'card', title: 'Your 2026–27 health cards are ready', body: 'Cards for both of your policies are in the app.', at: '2026-04-01T09:00:00', read: true, link: '/card' },
]

export const tickets: Ticket[] = [
  {
    id: 't-1', ref: 'HLP-20431', subject: 'Why was the consultation fee reduced?', category: 'claim', status: 'answered', claimId: 'c-5', createdAt: '2026-07-23T09:10:00',
    messages: [
      { from: 'member', body: 'Hamza’s claim was paid Rs 2,912 but the bill was Rs 3,479. Why the difference?', at: '2026-07-23T09:10:00' },
      { from: 'crescent', body: 'The clinic’s consultation fee was Rs 567 above the agreed panel rate, so that part was not covered. Panel clinics show their rates at the front desk.', at: '2026-07-23T14:42:00' },
    ],
  },
]

export const devices: Device[] = [
  { id: 'dev-1', name: 'This browser', lastSeen: new Date().toISOString(), current: true },
  { id: 'dev-2', name: 'Android phone · Chrome', lastSeen: '2026-11-12T20:15:00', current: false },
]
