/* ==========================================================================
   Mock data for the Member, HR and Provider portals.
   Deterministic (seeded) so the screens look the same on every load.
   Replace each section with API calls when the backend is connected.
   ========================================================================== */
(function (global) {
  'use strict';

  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  const R = rng(20261129);
  const pick = a => a[Math.floor(R() * a.length)];
  const between = (a, b) => Math.floor(a + R() * (b - a + 1));
  const round = (n, s) => Math.round(n / (s || 50)) * (s || 50);
  const pad = (n, l) => String(n).padStart(l, '0');
  const iso = d => d.toISOString().slice(0, 10);
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const TODAY = new Date('2026-11-29T10:00:00');

  const MALE = ['Ahmed', 'Bilal', 'Usman', 'Hamza', 'Ali', 'Omar', 'Faisal', 'Imran', 'Kashif', 'Saad', 'Zain', 'Hassan', 'Tariq', 'Asad', 'Junaid', 'Waqas', 'Adeel', 'Shahid', 'Nadeem', 'Rizwan'];
  const FEMALE = ['Sana', 'Ayesha', 'Fatima', 'Hira', 'Mahnoor', 'Zara', 'Amna', 'Sadia', 'Nida', 'Rabia', 'Maryam', 'Iqra', 'Saba', 'Kiran', 'Noor', 'Areeba'];
  const LAST = ['Raza', 'Khan', 'Malik', 'Qureshi', 'Siddiqui', 'Butt', 'Sheikh', 'Chaudhry', 'Hussain', 'Iqbal', 'Mirza', 'Akhtar', 'Javed', 'Anwar', 'Abbasi', 'Rana'];
  const cnic = () => '3' + between(1000, 9999) + '-' + between(1000000, 9999999) + '-' + between(1, 9);

  /* =======================================================================
     MEMBER PORTAL
     ======================================================================= */
  const people = {
    self:     { key: 'self',     name: 'Ahmed Raza',   relation: 'Self',     gender: 'Male',   dob: '1988-04-12', age: 38, memberCode: 'MC-104201-00', docNo: 'DOC-104201-00' },
    spouse:   { key: 'spouse',   name: 'Sana Ahmed',   relation: 'Spouse',   gender: 'Female', dob: '1990-09-03', age: 36, memberCode: 'MC-104201-01', docNo: 'DOC-104201-01' },
    son:      { key: 'son',      name: 'Hamza Ahmed',  relation: 'Son',      gender: 'Male',   dob: '2017-02-18', age: 9,  memberCode: 'MC-104201-02', docNo: 'DOC-104201-02' },
    daughter: { key: 'daughter', name: 'Ayesha Ahmed', relation: 'Daughter', gender: 'Female', dob: '2020-06-25', age: 6,  memberCode: 'MC-104201-03', docNo: 'DOC-104201-03' },
    father:   { key: 'father',   name: 'Raza Hussain', relation: 'Father',   gender: 'Male',   dob: '1958-01-10', age: 68, memberCode: 'MC-104201-04', docNo: 'DOC-104201-04' },
    mother:   { key: 'mother',   name: 'Nasreen Raza', relation: 'Mother',   gender: 'Female', dob: '1963-03-22', age: 63, memberCode: 'MC-104201-05', docNo: 'DOC-104201-05' }
  };

  const memberPolicies = [
    {
      no: 'OPD-26-004120', type: 'Outpatient', code: 'OPD', effective: '2026-01-01', expiry: '2026-12-31',
      cardNo: 'HC-OPD-104201', planCode: 'GLD-OPD-A', docNo: 'DOC-OPD-26-7781', category: 'Gold / A',
      sharedLimit: true, limit: 120000,
      benefits: { hospital: null, room: null, opd: 120000, normal: null, csection: null },
      members: ['self', 'spouse', 'son', 'daughter']
    },
    {
      no: 'HOS-26-008771', type: 'Hospitalisation', code: 'HOS', effective: '2026-01-01', expiry: '2026-12-31',
      cardNo: 'HC-HOS-104201', planCode: 'GLD-HOS-A', docNo: 'DOC-HOS-26-7782', category: 'Gold / A',
      sharedLimit: false, limit: 500000,
      benefits: { hospital: 500000, room: 'Private — Rs 12,000/day', opd: null, normal: 'Yes', csection: 'Yes' },
      members: ['self', 'spouse', 'son', 'daughter']
    },
    {
      no: 'PHS-26-001337', type: "Parents' Hospitalisation", code: 'PHS', effective: '2026-01-01', expiry: '2026-12-31',
      cardNo: 'HC-PHS-104201', planCode: 'GLD-PHS-A', docNo: 'DOC-PHS-26-7783', category: 'Gold / A',
      sharedLimit: false, limit: 300000,
      benefits: { hospital: 300000, room: 'Semi-private — Rs 6,000/day', opd: null, normal: 'No', csection: 'No' },
      members: ['father', 'mother']
    }
  ];

  const memberProcessed = [
    ['CLM-26-100231', 'OPD-26-004120', 'self',     '2026-01-14', 'OPD Pool', 6400,   'Paid', 'Greenview Medical Centre', 'Panel'],
    ['CLM-26-100512', 'OPD-26-004120', 'spouse',   '2026-02-03', 'OPD Pool', 4850,   'Paid', 'City Family Clinic', 'Non-panel'],
    ['CLM-26-100698', 'OPD-26-004120', 'son',      '2026-02-21', 'OPD Pool', 3200,   'Paid', 'Greenview Medical Centre', 'Panel'],
    ['CLM-26-100744', 'HOS-26-008771', 'spouse',   '2026-03-02', 'Caesarean Section', 142000, 'Paid', 'Lakeside General Hospital', 'Panel', '2026-03-02', '2026-03-05'],
    ['CLM-26-100902', 'OPD-26-004120', 'daughter', '2026-03-09', 'OPD Pool', 5150,   'Paid', 'Greenview Medical Centre', 'Panel'],
    ['CLM-26-101377', 'OPD-26-004120', 'self',     '2026-04-17', 'OPD Pool', 8900,   'Paid', 'Northpoint Diagnostics', 'Panel'],
    ['CLM-26-101588', 'PHS-26-001337', 'father',   '2026-05-08', 'Major Medical Care', 186000, 'Paid', 'Lakeside General Hospital', 'Panel', '2026-05-08', '2026-05-14'],
    ['CLM-26-101702', 'OPD-26-004120', 'spouse',   '2026-05-26', 'OPD Pool', 7600,   'Paid', 'City Family Clinic', 'Non-panel'],
    ['CLM-26-102045', 'OPD-26-004120', 'daughter', '2026-06-30', 'OPD Pool', 7200,   'Paid', 'Greenview Medical Centre', 'Panel'],
    ['CLM-26-102133', 'OPD-26-004120', 'self',     '2026-07-11', 'OPD Pool', 2300,   'Rejected', 'Wellness Pharmacy', 'Non-panel'],
    ['CLM-26-102240', 'HOS-26-008771', 'son',      '2026-07-22', 'Hospitalization Benefit', 38500, 'Paid', 'Greenview Medical Centre', 'Panel', '2026-07-22', '2026-07-24'],
    ['CLM-26-102618', 'OPD-26-004120', 'son',      '2026-08-12', 'OPD Pool', 6600,   'Paid', 'Greenview Medical Centre', 'Panel'],
    ['CLM-26-102977', 'OPD-26-004120', 'self',     '2026-09-05', 'OPD Pool', 6100,   'Paid', 'Northpoint Diagnostics', 'Panel'],
    ['CLM-26-103054', 'PHS-26-001337', 'mother',   '2026-09-27', 'Hospitalization Benefit', 24500, 'Paid', 'Crescent Heart Institute', 'Panel', '2026-09-27', '2026-09-28'],
    ['CLM-26-103390', 'OPD-26-004120', 'spouse',   '2026-10-19', 'OPD Pool', 6200,   'Valid Claim', 'City Family Clinic', 'Non-panel'],
    ['CLM-26-103702', 'PHS-26-001337', 'mother',   '2026-11-10', 'Hospitalization Benefit', 18800, 'Valid Claim', 'Crescent Heart Institute', 'Panel', '2026-11-10', '2026-11-11']
  ].map(r => {
    const p = people[r[2]];
    return {
      id: r[0], claimNo: r[0], policyNo: r[1], personKey: r[2], patient: p.name, relation: p.relation, age: p.age,
      date: r[3], serviceCode: r[4], amount: r[5], payable: r[6] === 'Rejected' ? 0 : r[5],
      paid: r[6] === 'Paid' ? r[5] : 0, status: r[6], provider: r[7], providerType: r[8],
      from: r[9] || r[3], to: r[10] || r[3]
    };
  });

  function utilisation(policy, personKey) {
    return memberProcessed.filter(c => c.policyNo === policy.no && c.status !== 'Rejected' && (!personKey || c.personKey === personKey))
      .reduce((s, c) => s + c.payable, 0);
  }

  const memberSubmitted = [
    { id: 'REF-26-55120', ref: 'REF-26-55120', policyNo: 'OPD-26-004120', date: '2026-11-24T11:20:00', amount: 4200,
      docs: [{ type: 'Invoice', name: 'invoice-24-nov.pdf' }, { type: 'Prescription', name: 'prescription.jpg' }] },
    { id: 'REF-26-55087', ref: 'REF-26-55087', policyNo: 'OPD-26-004120', date: '2026-11-18T09:05:00', amount: 7850,
      docs: [{ type: 'Invoice', name: 'pharmacy-bill.pdf' }, { type: 'Lab Report', name: 'cbc-report.pdf' }, { type: 'Prescription', name: 'rx-dr-saleem.jpg' }] },
    { id: 'REF-26-54990', ref: 'REF-26-54990', policyNo: 'PHS-26-001337', date: '2026-11-02T16:42:00', amount: 31200,
      docs: [{ type: 'Invoice', name: 'hospital-invoice.pdf' }, { type: 'Medical Report', name: 'discharge-summary.pdf' }, { type: 'Lab Report', name: 'echo-report.pdf' }, { type: 'Prescription', name: 'medication.pdf' }] }
  ];

  const member = {
    credentials: { username: 'ahmed.raza', password: 'demo123' },
    profile: {
      name: 'Ahmed Raza', firstName: 'Ahmed', cnic: '35202-4567891-3', email: 'ahmed.raza@nimbustextiles.example',
      phone: '+92 300 1234567', dob: '1988-04-12', gender: 'Male', age: 38, employer: 'Nimbus Textiles Ltd',
      employeeId: 'NT-1042', memberCode: 'MC-104201-00', location: 'Lahore', plan: 'Gold'
    },
    people, policies: memberPolicies, processed: memberProcessed, submitted: memberSubmitted, utilisation
  };

  /* =======================================================================
     HR PORTAL
     ======================================================================= */
  const hrPolicies = [
    { no: 'OPD-26-004120', type: 'Outpatient', code: 'OPD', premium: 4850000 },
    { no: 'HOS-26-008771', type: 'Hospitalisation', code: 'HOS', premium: 12600000 },
    { no: 'PHS-26-001337', type: "Parents' Hospitalisation", code: 'PHS', premium: 3900000 }
  ];
  const PANEL = ['Greenview Medical Centre', 'Lakeside General Hospital', 'Crescent Heart Institute', 'Northpoint Diagnostics', 'Riverside Children Hospital', 'Model Town Surgical', 'Al-Noor Eye Hospital'];

  const employees = [];
  // Ahmed Raza first, so the member portal's user is in the HR data too
  employees.push({ id: 'NT-1042', name: 'Ahmed Raza', gender: 'M', age: 38, memberCode: 'MC-104201',
    family: [['Sana Ahmed', 'Spouse', 'F', 36], ['Hamza Ahmed', 'Son', 'M', 9], ['Ayesha Ahmed', 'Daughter', 'F', 6], ['Raza Hussain', 'Father', 'M', 68], ['Nasreen Raza', 'Mother', 'F', 63]] });
  for (let i = 0; i < 47; i++) {
    const male = R() < 0.68;
    const first = male ? pick(MALE) : pick(FEMALE);
    const last = pick(LAST);
    const age = between(24, 58);
    const fam = [];
    if (age > 27 && R() < 0.75) fam.push([(male ? pick(FEMALE) : pick(MALE)) + ' ' + (male ? first : last), 'Spouse', male ? 'F' : 'M', age + between(-4, 3)]);
    const kids = fam.length ? between(0, 3) : 0;
    for (let k = 0; k < kids; k++) {
      const boy = R() < 0.5;
      fam.push([(boy ? pick(MALE) : pick(FEMALE)) + ' ' + (male ? first : last), boy ? 'Son' : 'Daughter', boy ? 'M' : 'F', Math.max(1, age - between(24, 34))]);
    }
    if (R() < 0.45) fam.push([pick(MALE) + ' ' + last, 'Father', 'M', age + between(24, 32)]);
    if (R() < 0.5) fam.push([pick(FEMALE) + ' ' + last, 'Mother', 'F', age + between(20, 28)]);
    const code = 1050 + i * 7;
    employees.push({ id: 'NT-' + code, name: first + ' ' + last, gender: male ? 'M' : 'F', age, memberCode: 'MC-' + (100000 + code * 3), family: fam });
  }

  // Insured persons per policy (OPD/HOS: self+spouse+children; PHS: parents)
  const insured = [];
  employees.forEach(e => {
    hrPolicies.forEach(p => {
      const list = p.code === 'PHS'
        ? e.family.filter(f => f[1] === 'Father' || f[1] === 'Mother')
        : [[e.name, 'Self', e.gender, e.age]].concat(e.family.filter(f => f[1] !== 'Father' && f[1] !== 'Mother'));
      list.forEach((f, idx) => insured.push({
        id: p.code + '-' + e.id + '-' + idx, policyNo: p.no, policyCode: p.code, employeeId: e.id, employeeName: e.name,
        name: f[0], relation: f[1], gender: f[2], age: f[3], memberCode: e.memberCode,
        healthCode: 'HC-' + p.code + '-' + e.memberCode.slice(3) + '-' + pad(idx, 2)
      }));
    });
  });

  const HR_STATUSES = [['Paid', 62], ['Valid Claim', 12], ['Pre-Authorization', 7], ['Requirement', 8], ['Rejected Claim', 11]];
  function weighted(list) { let t = list.reduce((s, x) => s + x[1], 0), r = R() * t; for (const x of list) { if ((r -= x[1]) < 0) return x[0]; } return list[0][0]; }
  const hrClaims = [];
  let seq = 200100;
  for (let i = 0; i < 280; i++) {
    const p = weighted([[hrPolicies[0], 62], [hrPolicies[1], 26], [hrPolicies[2], 12]]);
    const persons = insured.filter(x => x.policyNo === p.no);
    if (!persons.length) continue;
    const who = pick(persons);
    let service, claimed;
    if (p.code === 'OPD') { service = 'OPD Pool'; claimed = round(between(1500, 14000)); }
    else if (who.relation === 'Spouse' && R() < 0.35) { service = R() < 0.5 ? 'Normal Delivery' : 'Caesarean Section'; claimed = service === 'Normal Delivery' ? round(between(45000, 80000), 500) : round(between(110000, 190000), 500); }
    else { service = R() < 0.75 ? 'Hospitalization Benefit' : 'Major Medical Care'; claimed = round(between(18000, service === 'Major Medical Care' ? 320000 : 140000), 500); }
    const mode = p.code === 'OPD' ? (R() < 0.7 ? 'Reimbursement' : 'Cashless') : (R() < 0.3 ? 'Reimbursement' : 'Cashless');
    const status = weighted(HR_STATUSES);
    const intimation = new Date(2026, between(0, 10), between(1, 28));
    if (intimation > TODAY) intimation.setMonth(9);
    const saving = status === 'Rejected Claim' ? 0 : round(claimed * (R() < 0.5 ? 0 : R() * 0.12));
    const payable = status === 'Rejected Claim' ? 0 : claimed - saving;
    const paidDate = status === 'Paid' ? addDays(intimation, between(6, 35)) : null;
    hrClaims.push({
      id: 'CLM-26-' + (seq += between(3, 40)), claimNo: 'CLM-26-' + seq, policyNo: p.no, policyCode: p.code, policyType: p.type,
      employeeId: who.employeeId, employeeName: who.employeeName, patient: who.name, relation: who.relation, age: who.age,
      serviceCode: service, mode, status, claimed, saving, payable, paid: status === 'Paid' ? payable : 0,
      provider: mode === 'Reimbursement' && R() < 0.6 ? 'Non-panel hospital' : pick(PANEL),
      intimationDate: iso(intimation), paidDate: paidDate && paidDate <= TODAY ? iso(paidDate) : (status === 'Paid' ? iso(TODAY) : null)
    });
  }
  // claims of the member user (so the two portals agree)
  memberProcessed.forEach(c => {
    hrClaims.push({
      id: c.claimNo, claimNo: c.claimNo, policyNo: c.policyNo, policyCode: c.policyNo.slice(0, 3), policyType: memberPolicies.find(p => p.no === c.policyNo).type,
      employeeId: 'NT-1042', employeeName: 'Ahmed Raza', patient: c.patient, relation: c.relation, age: c.age, serviceCode: c.serviceCode,
      mode: c.providerType === 'Panel' && c.serviceCode !== 'OPD Pool' ? 'Cashless' : 'Reimbursement',
      status: c.status === 'Rejected' ? 'Rejected Claim' : c.status, claimed: c.amount, saving: 0, payable: c.payable, paid: c.paid,
      provider: c.providerType === 'Panel' ? c.provider : 'Non-panel hospital', intimationDate: c.date, paidDate: c.status === 'Paid' ? c.date : null
    });
  });

  const hrSubmitted = memberSubmitted.map(s => ({ id: s.ref, claimant: 'Ahmed Raza', employeeId: 'NT-1042', cnic: '35202-4567891-3', ref: s.ref, date: s.date, amount: s.amount, policyNo: s.policyNo, docs: s.docs }));
  for (let i = 0; i < 16; i++) {
    const e = employees[between(1, employees.length - 1)];
    const d = new Date(2026, 10, between(1, 28), between(8, 18), between(0, 59));
    const docs = [{ type: 'Invoice', name: 'invoice.pdf' }, { type: 'Prescription', name: 'prescription.jpg' }];
    if (R() < 0.5) docs.push({ type: 'Lab Report', name: 'lab-report.pdf' });
    if (R() < 0.3) docs.push({ type: 'Medical Report', name: 'medical-report.pdf' });
    hrSubmitted.push({ id: 'REF-26-' + (54000 + i * 61), claimant: e.name, employeeId: e.id, cnic: cnic(), ref: 'REF-26-' + (54000 + i * 61), date: d.toISOString(), amount: round(between(1800, 26000)), policyNo: R() < 0.8 ? hrPolicies[0].no : hrPolicies[2].no, docs });
  }
  hrSubmitted.sort((a, b) => b.date.localeCompare(a.date));

  const hr = {
    credentials: { company: 'NTX001', username: 'hr.admin', password: 'demo123' },
    user: { name: 'Fatima Khan', firstName: 'Fatima', title: 'HR Manager' },
    company: { name: 'Nimbus Textiles Ltd', code: 'NTX001' },
    policies: hrPolicies, employees, insured, claims: hrClaims, submitted: hrSubmitted,
    downloads: [
      ['Hospital panel list', 'Hospitals with a cashless arrangement', 'building'],
      ['Lab panel list', 'Laboratories on the panel', 'activity'],
      ['OPD claim form', 'Outpatient reimbursement claims', 'file-text'],
      ['IPD claim form', 'Inpatient (hospital stay) claims', 'file-text'],
      ['Intimation form', 'Telling the insurer about an admission', 'send'],
      ['Change of plan form', 'Moving an employee to a different plan', 'layers'],
      ['Add dependent form', 'Adding a spouse, child or parent to a policy', 'plus'],
      ['Delete dependent form', 'Removing a dependent from a policy', 'minus']
    ],
    SERVICE_CODES: ['Normal Delivery', 'Hospitalization Benefit', 'Caesarean Section', 'Major Medical Care', 'OPD Pool'],
    STATUSES: ['Paid', 'Valid Claim', 'Rejected Claim', 'Pre-Authorization', 'Requirement']
  };

  /* =======================================================================
     PROVIDER PORTAL
     ======================================================================= */
  const DIAG = [
    ['Outpatient treatment', 'Outpatient benefits'], ['Dental treatment', 'Dental cover'], ['Medical emergency', 'Medical emergency'],
    ['Acute appendicitis', 'Hospitalization Benefit'], ['Fracture of forearm', 'Hospitalization Benefit'], ['Dengue fever', 'Hospitalization Benefit'],
    ['Gastroenteritis', 'Hospitalization Benefit'], ['Normal delivery', 'Normal Delivery'], ['Caesarean delivery', 'Caesarean Section'],
    ['Cataract surgery', 'Major Medical Care'], ['Pneumonia', 'Hospitalization Benefit'], ['Coronary angiography', 'Major Medical Care']
  ];
  const EMPLOYERS = ['Nimbus Textiles Ltd', 'Orbit Logistics', 'Kestrel Pharma', 'Summit Foods', 'Bluewater Energy'];
  const PROV_STATUSES = [['Paid', 52], ['Valid Claim', 18], ['Rejected Claim', 9], ['Requirement', 10], ['Pre-Authorization', 11]];

  // Directory used by the approval request "find the patient" step
  const directory = [
    {
      cnic: '35202-4567891-3', employee: 'Ahmed Raza', employer: 'Nimbus Textiles Ltd', phone: '0300-1234567',
      cards: [
        { no: 'HC-HOS-104201', policy: 'HOS-26-008771', type: 'Hospitalisation', patients: [['Ahmed Raza', 'Self'], ['Sana Ahmed', 'Spouse'], ['Hamza Ahmed', 'Son'], ['Ayesha Ahmed', 'Daughter']] },
        { no: 'HC-PHS-104201', policy: 'PHS-26-001337', type: "Parents' Hospitalisation", patients: [['Raza Hussain', 'Father'], ['Nasreen Raza', 'Mother']] }
      ]
    }
  ];
  for (let i = 0; i < 24; i++) {
    const male = R() < 0.7, first = male ? pick(MALE) : pick(FEMALE), last = pick(LAST);
    const name = first + ' ' + last, code = 300000 + i * 137;
    const fam = [[name, 'Self']];
    if (R() < 0.7) fam.push([(male ? pick(FEMALE) : pick(MALE)) + ' ' + (male ? first : last), 'Spouse']);
    if (R() < 0.6) fam.push([pick(MALE) + ' ' + (male ? first : last), 'Son']);
    if (R() < 0.5) fam.push([pick(FEMALE) + ' ' + (male ? first : last), 'Daughter']);
    const cards = [{ no: 'HC-HOS-' + code, policy: 'HOS-26-' + pad(between(1000, 9999), 6), type: 'Hospitalisation', patients: fam }];
    if (R() < 0.4) cards.push({ no: 'HC-PHS-' + code, policy: 'PHS-26-' + pad(between(1000, 9999), 6), type: "Parents' Hospitalisation", patients: [[pick(MALE) + ' ' + last, 'Father'], [pick(FEMALE) + ' ' + last, 'Mother']] });
    directory.push({ cnic: cnic(), employee: name, employer: pick(EMPLOYERS), phone: '03' + between(0, 4) + between(0, 9) + '-' + between(1000000, 9999999), cards });
  }

  const provClaims = [];
  seq = 300400;
  for (let i = 0; i < 96; i++) {
    const p = pick(directory), card = pick(p.cards), pat = pick(card.patients);
    const dg = pick(DIAG);
    const status = weighted(PROV_STATUSES);
    const from = new Date(2025, 11 + between(0, 11), between(1, 27));
    if (from > TODAY) from.setTime(addDays(TODAY, -between(3, 30)).getTime());
    const stay = dg[1] === 'Outpatient benefits' || dg[1] === 'Dental cover' ? 0 : between(1, 5);
    const amount = dg[1] === 'Outpatient benefits' ? round(between(2000, 9000)) : dg[1] === 'Dental cover' ? round(between(4000, 22000)) : round(between(25000, 260000), 500);
    const received = addDays(from, stay + between(1, 6));
    const paidDate = status === 'Paid' ? addDays(received, between(7, 30)) : null;
    provClaims.push({
      id: 'CLM-26-' + (seq += between(5, 60)), claimNo: 'CLM-26-' + seq, insuredName: p.employee, insuredId: p.cnic,
      patientName: pat[0], relation: pat[1], diagnosis: dg[0], serviceCode: dg[1], from: iso(from), to: iso(addDays(from, stay)),
      received: iso(received > TODAY ? TODAY : received), status, policyNo: card.policy, cardNo: card.no, amount,
      paid: status === 'Paid' ? round(amount * (0.85 + R() * 0.15)) : 0, paidDate: paidDate ? iso(paidDate > TODAY ? TODAY : paidDate) : null,
      employer: p.employer
    });
  }
  provClaims.sort((a, b) => b.received.localeCompare(a.received));

  const provApprovals = [];
  for (let i = 0; i < 14; i++) {
    const p = pick(directory), card = pick(p.cards), pat = pick(card.patients), dg = pick(DIAG.slice(3));
    const d = addDays(TODAY, -between(1, 120));
    d.setHours(between(8, 20), between(0, 59));
    provApprovals.push({
      id: 'PA-26-' + (7100 + i * 13), claimNo: 'CLM-26-' + (310000 + i * 41), employee: p.employee, patient: pat[0], relation: pat[1], cnic: p.cnic,
      cardNo: card.no, createdAt: d.toISOString(), contact: p.phone, diagnosis: dg[0], status: pick(['Pre-Authorization', 'Approved', 'Approved', 'Requirement', 'Rejected']),
      expectedCost: round(between(30000, 250000), 500), physician: 'Dr. ' + pick(MALE.concat(FEMALE)) + ' ' + pick(LAST)
    });
  }
  provApprovals.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const provBills = provClaims.filter(c => c.status !== 'Pre-Authorization').slice(0, 18).map((c, i) => ({
    id: 'BL-26-' + (5200 + i), claimNo: c.claimNo, amount: c.amount, patient: c.patientName, cnic: c.insuredId, cardNo: c.cardNo, diagnosis: c.diagnosis,
    submittedBy: pick(['Usman Tariq', 'Hira Malik', 'Usman Tariq']), submittedOn: addDays(new Date(c.received), -1).toISOString(),
    status: c.status === 'Paid' ? 'Paid' : c.status === 'Rejected Claim' ? 'Rejected' : c.status === 'Requirement' ? 'Requirement' : 'Under Review'
  }));

  const provider = {
    credentials: { username: 'greenview.desk', password: 'demo123' },
    hospital: { name: 'Greenview Medical Centre', address: '14 Canal Bank Road, Gulberg, Lahore', phone: '042-35761234' },
    user: { name: 'Usman Tariq', firstName: 'Usman', title: 'Insurance Desk Officer' },
    claims: provClaims, approvals: provApprovals, bills: provBills, directory,
    DIAGNOSES: DIAG.map(d => d[0]), SERVICE_CODES: Array.from(new Set(DIAG.map(d => d[1])))
  };

  global.MOCK = { member, hr, provider, MONTHS, TODAY };
})(window);
