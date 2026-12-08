/*
  Demo data from the approved prototype (prototype/src/member-portal-v2.html), in api/types.ts shapes.
  Generated once from the prototype; edit here from now on. Demo member only: no real personal data.
*/
import type { AppNotification, Appointment, Claim, HealthRecord, Hospital, Me, SalientFeatures } from '../types'
import { PGI_LOGO } from '@/lib/assets'
import panel from './panel-hospitals.json'

/** Demo sign-in (mock API only). */
export const DEMO_CNIC = '35202-1234567-1'
export const DEMO_PASSWORD = 'Member@123'

/**
 * Demo free account (mock API only): Bilal Hussain signed up on his own and has no company policy. He gets the
 * services that come with a free account (appointments, doctor online, discounts, health records) and none of the
 * corporate ones (card, claims, utilization, salient features, family). He has one appointment requested and one
 * lab report in his folder. Same password as the demo member.
 */
const bilal: Me = {
  id: 'm-bilal-hussain',
  name: 'Bilal Hussain',
  cnicMasked: '37405-•••••••-7',
  email: 'bilal.hussain@example.com',
  phoneMasked: '0333 •••• 135',
  dob: '1990-11-02',
  gender: 'M',
  company: null,
  employeeNo: null,
  people: [{ id: 'p-bilal-self', name: 'Bilal Hussain', relation: 'self', gender: 'M', dob: '1990-11-02', cards: [] }],
  policies: [],
}

export const FREE_ACCOUNTS: { key: string; cnic: string; me: Me }[] = [
  { key: 'bilal', cnic: '37405-2468135-7', me: bilal },
]

export const me: Me = {
  id: 'm-ahmed-raza',
  name: 'Ahmed Raza',
  cnicMasked: '35202-•••••••-1',
  email: 'ahmed.raza@example.com',
  phoneMasked: '0300 •••• 567',
  dob: '1994-08-12',
  gender: 'M',
  company: 'Northwind Textiles (Pvt) Ltd',
  employeeNo: 'NWT-0418',
  people: [
    {
      id: 'p-self',
      name: 'Ahmed Raza',
      relation: 'self',
      gender: 'M',
      dob: '1994-08-12',
      cards: [
        {
          policyId: 'pol-grp',
          cardNo: 'CC26-NWT-0418'
        },
        {
          policyId: 'pol-ind',
          cardNo: 'CC26-IND-02231'
        }
      ]
    },
    {
      id: 'p-spouse',
      name: 'Ayesha Ahmed',
      relation: 'spouse',
      gender: 'F',
      dob: '1996-02-03',
      cards: [
        {
          policyId: 'pol-grp',
          cardNo: 'CC26-NWT-0418-01'
        }
      ]
    },
    {
      id: 'p-son',
      name: 'Hamza Ahmed',
      relation: 'son',
      gender: 'M',
      dob: '2025-06-21',
      cards: [
        {
          policyId: 'pol-grp',
          cardNo: 'CC26-NWT-0418-02'
        }
      ]
    },
    {
      id: 'p-father',
      name: 'Raza Hussain',
      relation: 'father',
      gender: 'M',
      dob: '1960-01-15',
      cards: [
        {
          policyId: 'pol-grp',
          cardNo: 'CC26-NWT-0418-03'
        }
      ]
    },
    {
      id: 'p-mother',
      name: 'Nasreen Raza',
      relation: 'mother',
      gender: 'F',
      dob: '1969-11-30',
      cards: [
        {
          policyId: 'pol-grp',
          cardNo: 'CC26-NWT-0418-04'
        }
      ]
    }
  ],
  policies: [
    {
      id: 'pol-grp',
      policyNo: 'CC-GHI-00413/26',
      name: 'Group Health Takaful',
      company: 'Northwind Textiles (Pvt) Ltd',
      type: 'Group Health Insurance Policy',
      covers: 'You and 4 family members',
      insurer: 'Crescent Takaful',
      insurerLogoUrl: PGI_LOGO,
      startDate: '2026-04-01',
      endDate: '2027-03-31',
      status: 'active',
      plan: 'Plan A',
      room: 'Private room',
      benefits: [
        {
          code: 'OPD',
          name: 'Doctor visits and medicines',
          category: 'opd',
          sublimitOf: null,
          limit: 15000,
          covered: true,
          who: 'You, your spouse and children',
          per: 'per person, per year',
          needsPreAuth: false,
          panelOnly: false
        },
        {
          code: 'DIAG',
          name: 'Lab tests and scans',
          category: 'opd',
          sublimitOf: 'OPD',
          limit: null,
          covered: true,
          note: 'Within the OPD limit',
          needsPreAuth: false,
          panelOnly: false
        },
        {
          code: 'DENT',
          name: 'Dental treatment',
          category: 'opd',
          sublimitOf: 'OPD',
          limit: 5000,
          covered: true,
          per: 'per person, per year',
          needsPreAuth: false,
          panelOnly: true
        },
        {
          code: 'OPTI',
          name: 'Glasses and eye tests',
          category: 'opd',
          sublimitOf: null,
          limit: null,
          covered: false,
          needsPreAuth: false,
          panelOnly: false
        },
        {
          code: 'HOSP',
          name: 'Hospital stay and surgery',
          category: 'ipd',
          sublimitOf: null,
          limit: 300000,
          covered: true,
          who: 'You, your spouse and children',
          per: 'per year, shared',
          needsPreAuth: true,
          panelOnly: false
        },
        {
          code: 'DAYC',
          name: 'Day-care procedures',
          category: 'ipd',
          sublimitOf: 'HOSP',
          limit: null,
          covered: true,
          note: 'Within the hospital limit',
          needsPreAuth: true,
          panelOnly: true
        },
        {
          code: 'PREPOST',
          name: 'Before and after a hospital stay',
          category: 'ipd',
          sublimitOf: 'HOSP',
          limit: 20000,
          covered: true,
          per: 'per year',
          needsPreAuth: false,
          panelOnly: false,
          conditions: [
            'Tests, consultations, physiotherapy and medicines up to 30 days before and 30 days after the stay'
          ]
        },
        {
          code: 'ROOM',
          name: 'Room and board',
          category: 'ipd',
          sublimitOf: 'HOSP',
          limit: null,
          covered: true,
          note: 'Rs 18,500 a day',
          needsPreAuth: false,
          panelOnly: false,
          conditions: [
            'A more expensive room is not paid for: you pay the difference'
          ]
        },
        {
          code: 'LENS',
          name: 'Cataract lens',
          category: 'ipd',
          sublimitOf: 'HOSP',
          limit: 25000,
          covered: true,
          per: 'per lens',
          needsPreAuth: true,
          panelOnly: false,
          conditions: [
            'Standard foldable lens only'
          ]
        },
        {
          code: 'EDENT',
          name: 'Emergency dental after an accident',
          category: 'ipd',
          sublimitOf: 'HOSP',
          limit: null,
          covered: true,
          note: 'Within the hospital limit',
          needsPreAuth: false,
          panelOnly: false,
          conditions: [
            'Pain relief within 48 hours of the accident'
          ]
        },
        {
          code: 'HOSP-P',
          name: 'Parents’ hospital stay and surgery',
          category: 'ipd',
          sublimitOf: null,
          limit: 250000,
          covered: true,
          who: 'Your parents',
          per: 'per year, shared',
          needsPreAuth: true,
          panelOnly: false
        },
        {
          code: 'MAT',
          name: 'Maternity',
          category: 'mat',
          sublimitOf: null,
          limit: 90000,
          covered: true,
          who: 'You and your spouse',
          per: 'per year',
          needsPreAuth: true,
          panelOnly: false,
          conditions: [
            'Mothers up to 45 years of age'
          ]
        },
        {
          code: 'MAT-N',
          name: 'Normal delivery',
          category: 'mat',
          sublimitOf: 'MAT',
          limit: 60000,
          covered: true,
          per: 'per delivery',
          needsPreAuth: false,
          panelOnly: false
        },
        {
          code: 'MAT-C',
          name: 'Caesarean delivery',
          category: 'mat',
          sublimitOf: 'MAT',
          limit: 90000,
          covered: true,
          per: 'per delivery',
          needsPreAuth: false,
          panelOnly: false
        },
        {
          code: 'PRENAT',
          name: 'Check-ups before and after birth',
          category: 'mat',
          sublimitOf: 'MAT',
          limit: 5000,
          covered: true,
          needsPreAuth: false,
          panelOnly: false,
          conditions: [
            '10% of the normal delivery limit or Rs 5,000, whichever is less'
          ]
        },
        {
          code: 'CIRC',
          name: 'Circumcision for a baby boy',
          category: 'mat',
          sublimitOf: 'MAT',
          limit: 5000,
          covered: true,
          needsPreAuth: false,
          panelOnly: false,
          conditions: [
            '10% of the normal delivery limit or Rs 5,000, whichever is less'
          ]
        },
        {
          code: 'AMB',
          name: 'Ambulance',
          category: 'other',
          sublimitOf: null,
          limit: 5000,
          covered: true,
          per: 'per year',
          needsPreAuth: false,
          panelOnly: false,
          conditions: [
            'Local road ambulance, in an emergency only'
          ]
        },
        {
          code: 'MMC',
          name: 'Corporate major medical pool',
          category: 'other',
          sublimitOf: null,
          limit: null,
          covered: true,
          note: 'Rs 750,000 company pool',
          needsPreAuth: true,
          panelOnly: false,
          conditions: [
            'One pool for the whole company, for major illness after your hospital limit'
          ]
        }
      ]
    },
    {
      id: 'pol-ind',
      policyNo: 'CC-IHP-02231/26',
      name: 'Personal Health Plan',
      company: null,
      type: 'Individual Health Insurance Policy',
      covers: 'Only you',
      insurer: 'Crescent Takaful',
      insurerLogoUrl: null,
      startDate: '2026-07-01',
      endDate: '2027-06-30',
      status: 'active',
      plan: 'Silver',
      room: 'Semi-private room',
      benefits: [
        {
          code: 'HOSP',
          name: 'Hospital stay and surgery',
          category: 'ipd',
          sublimitOf: null,
          limit: 500000,
          covered: true,
          per: 'per year',
          needsPreAuth: true,
          panelOnly: false
        },
        {
          code: 'DAYC',
          name: 'Day-care procedures',
          category: 'ipd',
          sublimitOf: 'HOSP',
          limit: null,
          covered: true,
          note: 'Within the hospital limit',
          needsPreAuth: true,
          panelOnly: false
        },
        {
          code: 'CRIT',
          name: 'Critical illness lump sum',
          category: 'other',
          sublimitOf: null,
          limit: 1000000,
          covered: true,
          per: 'once',
          needsPreAuth: false,
          panelOnly: false,
          conditions: [
            'Paid once, on first diagnosis of a listed illness'
          ]
        },
        {
          code: 'AMB',
          name: 'Ambulance',
          category: 'other',
          sublimitOf: null,
          limit: 10000,
          covered: true,
          per: 'per year',
          needsPreAuth: false,
          panelOnly: false
        },
        {
          code: 'OPD',
          name: 'Doctor visits and medicines',
          category: 'opd',
          sublimitOf: null,
          limit: null,
          covered: false,
          needsPreAuth: false,
          panelOnly: false
        }
      ]
    }
  ]
}

/** Salient features in the server's generated shape (built from each policy's own setup). */
export const salient: Record<string, SalientFeatures> = {
  'pol-grp': {
    policyId: 'pol-grp',
    policyNo: 'CC-GHI-00413/26',
    plan: 'Plan A',
    company: 'Northwind Textiles (Pvt) Ltd',
    insurer: 'Crescent Takaful',
    insurerLogoUrl: PGI_LOGO,
    startDate: '2026-04-01',
    endDate: '2027-03-31',
    issuedDate: '2026-03-28',
    whoIsInsured: [
      'Working employee',
      'Spouse',
      'Dependant children, up to 4 per family',
      'Parents'
    ],
    planRules: ['Room entitlement: Private Room'],
    confinement: null,
    benefits: [
      {
        code: 'HOSP',
        name: 'Hospitalization',
        rules: [
          'Pre & post hospitalization expenses 30 days before and 30 days after are covered',
          'Outside the panel network you pay 20% of the bill'
        ],
        limits: [
          { label: 'Per-insured annual limit', amount: 200000 },
          { label: 'Daily Room & Board Sub Limit', amount: 10000 }
        ],
        items: [
          { name: 'Daily Room & Board', limit: 'Rs 10,000' },
          { name: 'Day-care surgery and procedures', limit: null },
          { name: 'Local road ambulance', limit: 'Rs 3,000' }
        ]
      },
      {
        code: 'MAT',
        name: 'Maternity',
        rules: ['Up to 3 days of hospital stay per ailment'],
        limits: [{ label: 'Per family annual limit', amount: 60000 }],
        items: [
          { name: 'Normal delivery', limit: 'Rs 40,000' },
          { name: 'Caesarean delivery', limit: 'Rs 60,000' },
          { name: 'Check-ups before and after birth', limit: '10% of the benefit limit' }
        ]
      },
      {
        code: 'OPD',
        name: 'Out-patient (OPD)',
        rules: [],
        limits: [{ label: 'Per-insured annual limit', amount: 15000 }],
        items: [
          { name: 'Specialist consultation', limit: null },
          { name: 'Medicines', limit: null },
          { name: 'Dental treatment', limit: 'Rs 5,000' }
        ]
      }
    ],
    terms:
      'Exclusions\n' +
      '- Cosmetic or plastic surgery, unless needed after an injury\n' +
      '- Fertility, infertility, contraception or sterilisation\n' +
      '- Treatment outside Pakistan, except an emergency\n\n' +
      'Definitions\n' +
      'Hospitalization means an admission of at least 24 hours on a doctor’s advice.'
  },
  'pol-ind': {
    policyId: 'pol-ind',
    policyNo: 'CC-IHP-02231/26',
    plan: 'Silver',
    company: null,
    insurer: 'Crescent Takaful',
    insurerLogoUrl: null,
    startDate: '2026-07-01',
    endDate: '2027-06-30',
    issuedDate: '2026-06-24',
    whoIsInsured: ['Working employee'],
    planRules: ['Room entitlement: Semi-Private Room (2–4 Beds)'],
    confinement: '60',
    benefits: [
      {
        code: 'HOSP',
        name: 'Hospitalization',
        rules: ['Pre & post hospitalization expenses 15 days before and 15 days after are covered'],
        limits: [{ label: 'Per-insured annual limit', amount: 500000 }],
        items: []
      }
    ],
    terms: null
  }
}

export const claims: Claim[] = [
  {
    id: 'c-1',
    claimNo: 'CC-CLM-26-10482',
    policyId: 'pol-grp',
    kind: 'reimbursement',
    patientId: 'p-spouse',
    claimType: 'OPD',
    place: 'Gulberg Family Clinic',
    panel: false,
    treatmentDate: '2026-11-04',
    submittedAt: '2026-11-06',
    status: 'action_needed',
    claimed: 4200,
    approved: null,
    paid: null,
    deductions: [],
    rejectionReason: null,
    missingDocuments: [
      'Doctor’s prescription for the medicines on the pharmacy bill',
      'Pharmacy bill showing the pharmacy’s name and date'
    ],
    documents: [
      {
        id: 'c-1-d1',
        name: 'clinic-invoice.pdf',
        tag: 'Invoice'
      }
    ],
    timeline: [
      {
        status: 'submitted',
        at: '2026-11-06'
      },
      {
        status: 'under_review',
        at: '2026-11-07'
      },
      {
        status: 'action_needed',
        at: '2026-11-10',
        note: 'Two documents are needed before we can finish checking this claim.'
      }
    ],
    letter: null
  },
  {
    id: 'c-7',
    claimNo: 'CC-PA-26-03390',
    policyId: 'pol-grp',
    kind: 'preauth',
    patientId: 'p-father',
    claimType: 'Hospitalisation',
    place: 'Lakeview General Hospital',
    city: 'Lahore',
    panel: true,
    treatmentDate: '2026-11-20',
    submittedAt: '2026-11-15',
    status: 'approved',
    claimed: 145000,
    approved: 145000,
    paid: null,
    deductions: [],
    rejectionReason: null,
    missingDocuments: [],
    documents: [
      {
        id: 'c-7-d1',
        name: 'admission-advice.pdf',
        tag: 'Medical report'
      }
    ],
    timeline: [
      {
        status: 'submitted',
        at: '2026-11-15',
        note: 'Pre-approval asked for a planned cataract surgery'
      },
      {
        status: 'approved',
        at: '2026-11-16',
        note: 'Approval letter issued. Show it at the admission desk.'
      }
    ],
    letter: {
      no: 'PIHGCI00034/26',
      issued: '2026-11-16',
      validUntil: '2026-12-16',
      admitOn: '2026-11-20',
      stayDays: 2,
      diagnosis: 'Cataract surgery (phaco emulsification) with foldable lens, left eye',
      approvedBy: 'Dr Rukhsaar'
    }
  },
  {
    id: 'c-8',
    claimNo: 'CC-PA-26-03122',
    policyId: 'pol-grp',
    kind: 'preauth',
    patientId: 'p-mother',
    claimType: 'Hospitalisation',
    place: 'Lakeview General Hospital',
    city: 'Lahore',
    panel: true,
    treatmentDate: '2026-11-05',
    submittedAt: '2026-10-30',
    status: 'approved',
    claimed: 60000,
    approved: 60000,
    paid: null,
    deductions: [],
    rejectionReason: null,
    missingDocuments: [],
    documents: [
      {
        id: 'c-8-d1',
        name: 'doctor-advice.pdf',
        tag: 'Medical report'
      }
    ],
    timeline: [
      {
        status: 'submitted',
        at: '2026-10-30',
        note: 'Pre-approval asked for a day-care cataract surgery'
      },
      {
        status: 'approved',
        at: '2026-10-31',
        note: 'Approval letter issued. Show it at the admission desk.'
      }
    ],
    letter: {
      no: 'PIHGCI00029/26',
      issued: '2026-10-31',
      validUntil: '2026-11-30',
      admitOn: '2026-11-05',
      stayDays: 1,
      diagnosis: 'Day-care cataract surgery, right eye',
      approvedBy: 'Dr Rukhsaar'
    }
  },
  {
    id: 'c-2',
    claimNo: 'CC-CLM-26-10311',
    policyId: 'pol-grp',
    kind: 'reimbursement',
    patientId: 'p-self',
    claimType: 'OPD',
    place: 'Shifa Diagnostics, Johar Town',
    panel: false,
    treatmentDate: '2026-10-21',
    submittedAt: '2026-10-22',
    status: 'under_review',
    claimed: 3150,
    approved: null,
    paid: null,
    deductions: [],
    rejectionReason: null,
    missingDocuments: [],
    documents: [
      {
        id: 'c-2-d1',
        name: 'lab-bill.jpg',
        tag: 'Invoice'
      },
      {
        id: 'c-2-d2',
        name: 'lab-report.pdf',
        tag: 'Lab report'
      }
    ],
    timeline: [
      {
        status: 'submitted',
        at: '2026-10-22'
      },
      {
        status: 'under_review',
        at: '2026-10-24'
      }
    ],
    letter: null
  },
  {
    id: 'c-3',
    claimNo: 'CC-CLM-26-09870',
    policyId: 'pol-grp',
    kind: 'reimbursement',
    patientId: 'p-self',
    claimType: 'OPD',
    place: 'City Medical Centre',
    panel: false,
    treatmentDate: '2026-09-14',
    submittedAt: '2026-09-15',
    status: 'paid',
    claimed: 5740,
    approved: 5240,
    paid: 5240,
    deductions: [
      {
        reason: 'Multivitamins are not covered under OPD',
        amount: 500
      }
    ],
    rejectionReason: null,
    missingDocuments: [],
    documents: [
      {
        id: 'c-3-d1',
        name: 'invoice.pdf',
        tag: 'Invoice'
      },
      {
        id: 'c-3-d2',
        name: 'prescription.jpg',
        tag: 'Prescription'
      }
    ],
    timeline: [
      {
        status: 'submitted',
        at: '2026-09-15'
      },
      {
        status: 'under_review',
        at: '2026-09-16'
      },
      {
        status: 'approved',
        at: '2026-09-22'
      },
      {
        status: 'paid',
        at: '2026-09-29'
      }
    ],
    letter: null
  },
  {
    id: 'c-4',
    claimNo: 'CC-CLM-26-09102',
    policyId: 'pol-grp',
    kind: 'reimbursement',
    patientId: 'p-spouse',
    claimType: 'OPD',
    place: 'Vision Opticals',
    panel: false,
    treatmentDate: '2026-08-02',
    submittedAt: '2026-08-03',
    status: 'rejected',
    claimed: 9800,
    approved: null,
    paid: null,
    deductions: [],
    rejectionReason: 'Glasses and eye tests are not covered by your plan (Plan A). See the salient features of your policy.',
    missingDocuments: [],
    documents: [
      {
        id: 'c-4-d1',
        name: 'optician-bill.jpg',
        tag: 'Invoice'
      }
    ],
    timeline: [
      {
        status: 'submitted',
        at: '2026-08-03'
      },
      {
        status: 'under_review',
        at: '2026-08-04'
      },
      {
        status: 'rejected',
        at: '2026-08-06'
      }
    ],
    letter: null
  },
  {
    id: 'c-5',
    claimNo: 'CC-CLM-26-08455',
    policyId: 'pol-grp',
    kind: 'reimbursement',
    patientId: 'p-son',
    claimType: 'OPD',
    place: 'Children’s Care Clinic',
    panel: false,
    treatmentDate: '2026-07-10',
    submittedAt: '2026-07-11',
    status: 'paid',
    claimed: 3479,
    approved: 2912,
    paid: 2912,
    deductions: [
      {
        reason: 'Consultation fee above the panel rate',
        amount: 567
      }
    ],
    rejectionReason: null,
    missingDocuments: [],
    documents: [
      {
        id: 'c-5-d1',
        name: 'invoice.pdf',
        tag: 'Invoice'
      }
    ],
    timeline: [
      {
        status: 'submitted',
        at: '2026-07-11'
      },
      {
        status: 'under_review',
        at: '2026-07-12'
      },
      {
        status: 'approved',
        at: '2026-07-16'
      },
      {
        status: 'paid',
        at: '2026-07-22'
      }
    ],
    letter: null
  },
  {
    id: 'c-9',
    claimNo: 'CC-CLM-26-10120',
    policyId: 'pol-ind',
    kind: 'reimbursement',
    patientId: 'p-self',
    claimType: 'Hospitalisation',
    place: 'Lakeview General Hospital',
    city: 'Lahore',
    panel: false,
    treatmentDate: '2026-10-02',
    submittedAt: '2026-10-03',
    status: 'paid',
    claimed: 38000,
    approved: 38000,
    paid: 38000,
    deductions: [],
    rejectionReason: null,
    missingDocuments: [],
    documents: [
      {
        id: 'c-9-d1',
        name: 'discharge-summary.pdf',
        tag: 'Medical report'
      },
      {
        id: 'c-9-d2',
        name: 'final-bill.pdf',
        tag: 'Invoice'
      }
    ],
    timeline: [
      {
        status: 'submitted',
        at: '2026-10-03'
      },
      {
        status: 'under_review',
        at: '2026-10-04'
      },
      {
        status: 'approved',
        at: '2026-10-08'
      },
      {
        status: 'paid',
        at: '2026-10-12'
      }
    ],
    letter: null
  }
]

// CCPL's real panel: core."Hospital" (active rows) exported from the local database on 2026-12-04, with address, IPD/OPD
// and map position merged from Crescent Care's verified hospital sheet (scratchpad export_panel.cjs). Aga Khan University
// Hospital and Shifa International take online appointment requests first; the admin sets up other hospitals later.
const BOOKABLE = /^(aga khan university hospital|shifa international hospital)$/i
export const hospitals: Hospital[] = (panel as unknown as Hospital[]).map((h) => ({
  ...h,
  // the sheet has Shifa International at longitude 63.84 (Afghanistan); its H-8/4 site is at about 73.07
  ...(/^shifa international hospital$/i.test(h.name) && h.lng < 70 ? { lng: 73.0727 } : {}),
  bookable: BOOKABLE.test(h.name),
}))

export const notifications: AppNotification[] = [
  {
    id: 'n-1',
    title: 'Hospital stay approved for Raza Hussain',
    body: 'Lakeview General Hospital can admit him on 20 Nov. The approval letter is ready.',
    at: '2026-11-16',
    read: false,
    link: '/claims/CC-PA-26-03390'
  },
  {
    id: 'n-2',
    title: 'Documents needed for Ayesha’s claim',
    body: 'Claim CC-CLM-26-10482 needs 2 more documents before we can finish checking it.',
    at: '2026-11-10',
    read: false,
    link: '/claims/CC-CLM-26-10482'
  },
  {
    id: 'n-3',
    title: 'Claim under review',
    body: 'We have started checking claim CC-CLM-26-10311.',
    at: '2026-10-24',
    read: true,
    link: '/claims/CC-CLM-26-10311'
  },
  {
    id: 'n-4',
    title: 'Rs 5,240 claim paid',
    body: 'Claim CC-CLM-26-09870 was paid to your company’s HR account.',
    at: '2026-09-29',
    read: true,
    link: '/claims/CC-CLM-26-09870'
  },
  {
    id: 'n-5',
    title: 'Your 2026–27 health cards are ready',
    body: 'Cards for both of your policies are in the portal.',
    at: '2026-04-01',
    read: true,
    link: '/'
  }
]

export const appointments: Appointment[] = [
  {
    id: 'ap-1',
    ref: 'AP-26-1180',
    hospitalId: 'ea66b83b-f9c1-49c8-ac0e-3dea5c94f2e0',
    hospitalName: 'Shifa International Hospital',
    hospitalEmail: '',
    patientId: 'p-father',
    specialty: 'Cardiology',
    doctorName: 'Dr Sana Malik',
    doctorTimes: 'Mon, Wed, Fri · 5:00 pm – 9:00 pm',
    reason: 'Follow-up consultation',
    sentAt: '2026-11-22'
  },
  // the free account Bilal Hussain's own booking
  {
    id: 'ap-bilal-1',
    ref: 'AP-26-1191',
    hospitalId: 'ea66b83b-f9c1-49c8-ac0e-3dea5c94f2e0',
    hospitalName: 'Shifa International Hospital',
    hospitalEmail: '',
    patientId: 'p-bilal-self',
    specialty: 'General Medicine',
    doctorName: 'Dr Bilal Ahmed',
    doctorTimes: 'Mon to Fri · 10:00 am – 2:00 pm',
    reason: 'Fever and sore throat',
    sentAt: '2026-12-02'
  }
]

/**
 * Lab at Doorstep reports already in the family's folders (demo). The rest of a folder is gathered from the
 * documents sent with that person's claims (mock-api healthRecordsOf).
 */
export const labReports: HealthRecord[] = [
  { id: 'lab-b1', personId: 'p-bilal-self', title: 'Complete blood count', tag: 'Lab report', date: '2026-10-30', source: 'lab', origin: 'Lab at Doorstep', fileName: 'cbc.pdf', mime: 'application/pdf' },
  { id: 'lab-1', personId: 'p-self', title: 'Lipid profile', tag: 'Lab report', date: '2026-11-18', source: 'lab', origin: 'Lab at Doorstep', fileName: 'lipid-profile.pdf', mime: 'application/pdf' },
  { id: 'lab-2', personId: 'p-self', title: 'HbA1c (3-month sugar)', tag: 'Lab report', date: '2026-05-09', source: 'lab', origin: 'Lab at Doorstep', fileName: 'hba1c.pdf', mime: 'application/pdf' },
  { id: 'lab-3', personId: 'p-spouse', title: 'Complete blood count', tag: 'Lab report', date: '2026-10-12', source: 'lab', origin: 'Lab at Doorstep', fileName: 'cbc.pdf', mime: 'application/pdf' },
  { id: 'lab-4', personId: 'p-father', title: 'Kidney function tests', tag: 'Lab report', date: '2026-09-03', source: 'lab', origin: 'Lab at Doorstep', fileName: 'kidney-function.pdf', mime: 'application/pdf' },
  { id: 'lab-5', personId: 'p-mother', title: 'Thyroid profile', tag: 'Lab report', date: '2025-12-20', source: 'lab', origin: 'Lab at Doorstep', fileName: 'thyroid-profile.pdf', mime: 'application/pdf' },
]
