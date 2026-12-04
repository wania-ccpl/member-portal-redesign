/*
  Demo data from the approved prototype (prototype/src/member-portal-v2.html), in api/types.ts shapes.
  Generated once from the prototype; edit here from now on. Demo member only: no real personal data.
*/
import type { AppNotification, Appointment, Claim, HealthRecord, Hospital, Me, SalientFeatures } from '../types'
import { PGI_LOGO } from '@/lib/assets'

/** Demo sign-in (mock API only). */
export const DEMO_CNIC = '35202-1234567-1'
export const DEMO_PASSWORD = 'Member@123'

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

export const hospitals: Hospital[] = [
  // the two hospitals that take online appointment requests first (departments and doctors come from the admin later)
  {
    id: 'aga-khan-university-hospital',
    name: 'Aga Khan University Hospital',
    city: 'Karachi',
    area: 'National Stadium Road',
    tier: 'A',
    specialities: ['Cardiology', 'Surgery', 'Maternity', 'Eye', 'Paediatrics', 'Orthopaedics'],
    phone: '021-111-911-911',
    email: '',
    cashless: true,
    services: ['IPD', 'OPD'],
    lat: 24.8928,
    lng: 67.08294,
    bookable: true,
  },
  {
    id: 'shifa-international-hospital',
    name: 'Shifa International Hospital',
    city: 'Islamabad',
    area: 'Sector H-8/4',
    tier: 'A',
    specialities: ['Cardiology', 'Surgery', 'Maternity', 'Eye', 'Paediatrics', 'Orthopaedics'],
    phone: '051-8463666',
    email: '',
    cashless: true,
    services: ['IPD', 'OPD'],
    lat: 33.6753,
    lng: 73.0727,
    bookable: true,
  },
  {
    id: 'lakeview-general-hospital',
    name: 'Lakeview General Hospital',
    city: 'Lahore',
    area: 'Gulberg III',
    tier: 'A',
    specialities: [
      'Surgery',
      'Maternity',
      'Cardiology',
      'Eye'
    ],
    phone: '042-35710000',
    email: 'appointments@lakeview.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 31.5112,
    lng: 74.3455
  },
  {
    id: 'shifa-diagnostics',
    name: 'Shifa Diagnostics',
    city: 'Lahore',
    area: 'Johar Town',
    tier: 'B',
    specialities: [
      'Lab tests',
      'Radiology'
    ],
    phone: '042-35290011',
    email: 'appointments@shifadiagnostics.pk',
    cashless: true,
    services: [
      'OPD'
    ],
    lat: 31.4697,
    lng: 74.2728
  },
  {
    id: 'children-s-care-clinic',
    name: 'Children’s Care Clinic',
    city: 'Lahore',
    area: 'DHA Phase 5',
    tier: 'B',
    specialities: [
      'Paediatrics'
    ],
    phone: '042-37180022',
    email: 'appointments@children.pk',
    cashless: false,
    services: [
      'OPD'
    ],
    lat: 31.4625,
    lng: 74.4102
  },
  {
    id: 'ravi-medical-complex',
    name: 'Ravi Medical Complex',
    city: 'Lahore',
    area: 'Shadman',
    tier: 'A',
    specialities: [
      'Surgery',
      'Orthopaedics',
      'Neurology'
    ],
    phone: '042-37560033',
    email: 'appointments@ravi.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 31.5381,
    lng: 74.3275
  },
  {
    id: 'seaside-hospital',
    name: 'Seaside Hospital',
    city: 'Karachi',
    area: 'Clifton',
    tier: 'A',
    specialities: [
      'Surgery',
      'Maternity',
      'Cardiology',
      'Oncology'
    ],
    phone: '021-35870044',
    email: 'appointments@seaside.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 24.8138,
    lng: 67.0301
  },
  {
    id: 'gulshan-health-centre',
    name: 'Gulshan Health Centre',
    city: 'Karachi',
    area: 'Gulshan-e-Iqbal',
    tier: 'B',
    specialities: [
      'General medicine',
      'Maternity'
    ],
    phone: '021-34980055',
    email: 'appointments@gulshan.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 24.9215,
    lng: 67.0934
  },
  {
    id: 'harbour-dental-studio',
    name: 'Harbour Dental Studio',
    city: 'Karachi',
    area: 'DHA Phase 6',
    tier: 'C',
    specialities: [
      'Dental'
    ],
    phone: '021-35340066',
    email: 'appointments@harbourdental.pk',
    cashless: false,
    services: [
      'OPD'
    ],
    lat: 24.7995,
    lng: 67.0672
  },
  {
    id: 'indus-bone-joint',
    name: 'Indus Bone & Joint',
    city: 'Karachi',
    area: 'PECHS',
    tier: 'A',
    specialities: [
      'Orthopaedics',
      'Physiotherapy'
    ],
    phone: '021-34550111',
    email: 'appointments@indusbonejoint.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 24.8693,
    lng: 67.0641
  },
  {
    id: 'margalla-hospital',
    name: 'Margalla Hospital',
    city: 'Islamabad',
    area: 'F-8',
    tier: 'A',
    specialities: [
      'Surgery',
      'Cardiology',
      'Maternity',
      'Eye'
    ],
    phone: '051-2850077',
    email: 'appointments@margalla.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 33.7104,
    lng: 73.0405
  },
  {
    id: 'capital-eye-ent',
    name: 'Capital Eye & ENT',
    city: 'Islamabad',
    area: 'Blue Area',
    tier: 'B',
    specialities: [
      'Eye',
      'ENT'
    ],
    phone: '051-2270088',
    email: 'appointments@capitaleyeent.pk',
    cashless: true,
    services: [
      'OPD'
    ],
    lat: 33.7163,
    lng: 73.0722
  },
  {
    id: 'pindi-family-hospital',
    name: 'Pindi Family Hospital',
    city: 'Rawalpindi',
    area: 'Saddar',
    tier: 'B',
    specialities: [
      'General medicine',
      'Maternity',
      'Paediatrics'
    ],
    phone: '051-5560099',
    email: 'appointments@pindi.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 33.5984,
    lng: 73.0471
  },
  {
    id: 'canal-view-medical',
    name: 'Canal View Medical',
    city: 'Faisalabad',
    area: 'Canal Road',
    tier: 'B',
    specialities: [
      'Surgery',
      'Orthopaedics'
    ],
    phone: '041-8710100',
    email: 'appointments@canal.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 31.4302,
    lng: 73.1104
  },
  {
    id: 'khyber-medical-centre',
    name: 'Khyber Medical Centre',
    city: 'Peshawar',
    area: 'University Town',
    tier: 'A',
    specialities: [
      'Surgery',
      'Maternity',
      'Cardiology'
    ],
    phone: '091-5840120',
    email: 'appointments@khybermedical.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 34.0021,
    lng: 71.4952
  },
  {
    id: 'frontier-diagnostics',
    name: 'Frontier Diagnostics',
    city: 'Peshawar',
    area: 'Saddar',
    tier: 'B',
    specialities: [
      'Lab tests',
      'Radiology'
    ],
    phone: '091-5270131',
    email: 'appointments@frontierdx.pk',
    cashless: true,
    services: [
      'OPD'
    ],
    lat: 34.0031,
    lng: 71.5352
  },
  {
    id: 'bolan-care-hospital',
    name: 'Bolan Care Hospital',
    city: 'Quetta',
    area: 'Jinnah Road',
    tier: 'B',
    specialities: [
      'General medicine',
      'Surgery',
      'Maternity'
    ],
    phone: '081-2830142',
    email: 'appointments@bolancare.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 30.1912,
    lng: 67.0068
  },
  {
    id: 'indus-valley-hospital',
    name: 'Indus Valley Hospital',
    city: 'Hyderabad',
    area: 'Latifabad',
    tier: 'B',
    specialities: [
      'Surgery',
      'Maternity',
      'Paediatrics'
    ],
    phone: '022-3860153',
    email: 'appointments@indusvalley.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 25.3672,
    lng: 68.3741
  },
  {
    id: 'multan-care-hospital',
    name: 'Multan Care Hospital',
    city: 'Multan',
    area: 'Gulgasht Colony',
    tier: 'A',
    specialities: [
      'Surgery',
      'Cardiology',
      'Orthopaedics'
    ],
    phone: '061-6510164',
    email: 'appointments@multancare.pk',
    cashless: true,
    services: [
      'IPD',
      'OPD'
    ],
    lat: 30.2291,
    lng: 71.4762
  },
  {
    id: 'gulgasht-eye-clinic',
    name: 'Gulgasht Eye Clinic',
    city: 'Multan',
    area: 'Bosan Road',
    tier: 'C',
    specialities: [
      'Eye'
    ],
    phone: '061-6750175',
    email: 'appointments@gulgashteye.pk',
    cashless: true,
    services: [
      'OPD'
    ],
    lat: 30.2205,
    lng: 71.4688
  }
]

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
    hospitalId: 'margalla-hospital',
    hospitalName: 'Margalla Hospital',
    hospitalEmail: 'appointments@margalla.pk',
    patientId: 'p-father',
    specialty: 'Cardiology',
    doctorName: 'Dr Sana Malik',
    doctorTimes: 'Mon, Wed, Fri · 5:00 pm – 9:00 pm',
    reason: 'Follow-up consultation',
    sentAt: '2026-11-22'
  }
]

/**
 * Lab at Doorstep reports already in the family's folders (demo). The rest of a folder is gathered from the
 * documents sent with that person's claims (mock-api healthRecordsOf).
 */
export const labReports: HealthRecord[] = [
  { id: 'lab-1', personId: 'p-self', title: 'Lipid profile', tag: 'Lab report', date: '2026-11-18', source: 'lab', origin: 'Lab at Doorstep', fileName: 'lipid-profile.pdf', mime: 'application/pdf' },
  { id: 'lab-2', personId: 'p-self', title: 'HbA1c (3-month sugar)', tag: 'Lab report', date: '2026-05-09', source: 'lab', origin: 'Lab at Doorstep', fileName: 'hba1c.pdf', mime: 'application/pdf' },
  { id: 'lab-3', personId: 'p-spouse', title: 'Complete blood count', tag: 'Lab report', date: '2026-10-12', source: 'lab', origin: 'Lab at Doorstep', fileName: 'cbc.pdf', mime: 'application/pdf' },
  { id: 'lab-4', personId: 'p-father', title: 'Kidney function tests', tag: 'Lab report', date: '2026-09-03', source: 'lab', origin: 'Lab at Doorstep', fileName: 'kidney-function.pdf', mime: 'application/pdf' },
  { id: 'lab-5', personId: 'p-mother', title: 'Thyroid profile', tag: 'Lab report', date: '2025-12-20', source: 'lab', origin: 'Lab at Doorstep', fileName: 'thyroid-profile.pdf', mime: 'application/pdf' },
]
