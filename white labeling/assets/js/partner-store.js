/* ==========================================================================
   Partner Portal — demo data store + business rules
   Everything the backend would enforce is mirrored here so the frontend can be
   exercised end to end. State lives in localStorage ("cc.partner.state").
   Swap each exported function for an API call when wiring the real backend.
   ========================================================================== */
(function (global) {
  'use strict';
  const KEY = 'cc.partner.state';
  const NOW = new Date('2026-11-29T10:00:00');

  const ROLES = {
    admin: 'Partner admin', reviewer: 'Partner reviewer', viewer: 'Partner viewer', portal_admin: 'Portal administrator'
  };
  const STATUS = {
    pending_review: 'Pending review', pending_approval: 'Pending approval', bridge_funding: 'Bridge funding', approved: 'Approved',
    in_payment: 'In payment', paid: 'Paid', returned: 'Returned', cancelled: 'Cancelled', superseded: 'Superseded'
  };
  const STAGES = [
    ['pending_review', 'Pending review'], ['pending_approval', 'Pending approval'], ['bridge_funding', 'Bridge funding'], ['approved', 'Approved'],
    ['in_payment', 'In payment'], ['paid', 'Paid'], ['returned', 'Returned'], ['closed', 'Closed'], ['all', 'All']
  ];
  const BRIDGE_STATUS = { awaiting_finance: 'Awaiting finance head', awaiting_selection: 'Awaiting selection', closed: 'Closed', not_approved: 'Not approved' };
  const DECISIONS = { pool: 'Approve and pay from the pool', bridge: 'Send for bridge funding', return: 'Send back to the claims department' };
  const RETURN_REASONS = ['Discharge summary missing', 'Charges above contract tariff', 'Possible duplicate', 'Policy not in force', 'Pre-existing condition'];
  const MIN = { bridge: 10, return: 5, reject: 5 };

  /* ---------------- Seed data ---------------- */
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function seed() {
    const R = rng(777);
    const pick = a => a[Math.floor(R() * a.length)];
    const between = (a, b) => Math.floor(a + R() * (b - a + 1));
    const round = (n, s) => Math.round(n / s) * s;
    const daysAgo = (n, h) => new Date(NOW.getTime() - n * 864e5 - (h || between(0, 8)) * 36e5).toISOString();
    const FIRST = ['Ahmed', 'Bilal', 'Usman', 'Sana', 'Ayesha', 'Fatima', 'Hamza', 'Zara', 'Imran', 'Hira', 'Omar', 'Nida', 'Faisal', 'Amna', 'Saad', 'Rabia', 'Tariq', 'Maryam'];
    const LAST = ['Raza', 'Khan', 'Malik', 'Qureshi', 'Siddiqui', 'Butt', 'Sheikh', 'Chaudhry', 'Hussain', 'Iqbal', 'Mirza', 'Akhtar'];
    const CORP = ['Nimbus Textiles Ltd', 'Orbit Logistics', 'Kestrel Pharma', 'Summit Foods', 'Bluewater Energy'];
    const HOSP = ['Greenview Medical Centre', 'Lakeside General Hospital', 'Crescent Heart Institute', 'Riverside Children Hospital', 'Model Town Surgical'];
    const DED = ['Charges above contract tariff', 'Non-medical items', 'Co-payment 10%', 'Room rent above entitlement', 'Consumables not covered'];

    const partners = [
      { code: 'AGI', name: 'Alpha General Insurance', email: 'claims@alphagen.example', status: 'active',
        pools: [{ code: 'FND-AGI-01', name: 'Alpha Health Pool', balance: 0 }, { code: 'FND-AGI-02', name: 'Alpha Corporate Pool', balance: 0 }] },
      { code: 'SLI', name: 'Sterling Life & Health', email: 'health@sterling.example', status: 'active',
        pools: [{ code: 'FND-SLI-01', name: 'Sterling Health Pool', balance: 0 }] },
      { code: 'HMT', name: 'Harbor Mutual Takaful', email: 'ops@harbormutual.example', status: 'suspended',
        pools: [{ code: 'FND-HMT-01', name: 'Harbor Takaful Pool', balance: 1250000 }] }
    ];
    const users = [
      { id: 'u1', email: 'admin@alphagen.example', name: 'Sara Malik', role: 'admin', partner: 'AGI', status: 'active' },
      { id: 'u2', email: 'reviewer@alphagen.example', name: 'Bilal Ahmed', role: 'reviewer', partner: 'AGI', status: 'active' },
      { id: 'u3', email: 'reviewer2@alphagen.example', name: 'Hira Qureshi', role: 'reviewer', partner: 'AGI', status: 'active' },
      { id: 'u4', email: 'viewer@alphagen.example', name: 'Omar Siddiqui', role: 'viewer', partner: 'AGI', status: 'active' },
      { id: 'u5', email: 'disabled@alphagen.example', name: 'Kamran Butt', role: 'reviewer', partner: 'AGI', status: 'disabled' },
      { id: 'u6', email: 'admin@sterling.example', name: 'Nida Khan', role: 'admin', partner: 'SLI', status: 'active' },
      { id: 'u7', email: 'admin@crescentcare.example', name: 'Adeel Javed', role: 'portal_admin', partner: null, status: 'active' }
    ];

    const claims = [];
    let n = 48100;
    function mk(partner, pool, status, o) {
      o = o || {};
      const cashless = R() < 0.6, corporate = R() < 0.75;
      const member = pick(FIRST) + ' ' + pick(LAST);
      const claimed = round(between(cashless ? 25000 : 4000, cashless ? 420000 : 65000), 100);
      const deductions = [];
      if (R() < 0.45) for (let i = between(1, 2); i > 0; i--) deductions.push({ reason: pick(DED), amount: round(claimed * (0.02 + R() * 0.07), 100) });
      const received = o.received || daysAgo(between(2, 35));
      const id = 'CC-' + (n += between(3, 29));
      const c = {
        key: id + '-v1', id, version: 1, partner, pool, type: cashless ? 'cashless' : 'reimbursement', clientType: corporate ? 'corporate' : 'individual',
        client: corporate ? pick(CORP) : member, member, policy: (corporate ? 'GRP-' : 'IND-') + between(100000, 999999),
        payeeType: cashless ? 'hospital' : 'member', payee: cashless ? pick(HOSP) : member,
        claimed, deductions, approved: claimed - deductions.reduce((s, d) => s + d.amount, 0),
        status, source: o.source || null, received, decidedBy: null, decidedAt: null, paidAt: null, paymentRef: null,
        requirement: null, paymentFlag: null, previous: [], proposalRef: null, bridgeRef: null, financeIssue: null,
        timeline: [{ at: received, event: 'Received', by: 'Claims department', note: 'Validated and sent to the portal' }]
      };
      claims.push(c);
      return c;
    }
    const ev = (c, at, event, by, note) => c.timeline.push({ at, event, by, note: note || null });
    function decided(c, by, at, source) {
      c.source = source; c.decidedBy = by; c.decidedAt = at;
      ev(c, at, 'Approved', by, source === 'pool' ? 'Paid from the pool' : 'Funded by bridge funding');
    }

    // --- AGI ---
    for (let i = 0; i < 20; i++) mk('AGI', i < 14 ? 'FND-AGI-01' : 'FND-AGI-02', 'pending_review');
    claims[3].financeIssue = 'Payee account details not verified by finance';
    // a likely duplicate: same member, payee and almost the same amount, two days apart
    const orig = claims.find(c => c.status === 'pending_review' && c.type === 'cashless' && !c.financeIssue);
    const dup = mk('AGI', orig.pool, 'pending_review', { received: new Date(new Date(orig.received).getTime() + 2 * 864e5).toISOString() });
    Object.assign(dup, { type: orig.type, clientType: orig.clientType, client: orig.client, member: orig.member, policy: orig.policy, payeeType: orig.payeeType, payee: orig.payee,
      claimed: orig.claimed, deductions: [], approved: Math.round(orig.approved * 1.02 / 100) * 100 });

    // two claims returned earlier and resubmitted as version 2
    [0, 1].forEach(i => {
      const v1 = mk('AGI', 'FND-AGI-01', 'superseded', { received: daysAgo(between(30, 45)) });
      v1.requirement = pick(['Discharge summary missing', 'Charges above contract tariff — please attach tariff sheet']);
      ev(v1, daysAgo(25), 'Returned', 'Sara Malik', v1.requirement);
      ev(v1, daysAgo(between(8, 12)), 'Superseded', 'Claims department', 'Replaced by version 2');
      const v2 = JSON.parse(JSON.stringify(v1));
      v2.version = 2; v2.key = v1.id + '-v2'; v2.status = 'pending_review'; v2.requirement = null;
      v2.received = daysAgo(between(5, 7));
      v2.previous = [v1.key];
      v2.timeline.push({ at: v2.received, event: 'New version received', by: 'Claims department', note: 'Corrected claim — version 2' });
      claims.push(v2);
    });

    const admin = 'Sara Malik';
    // proposals waiting
    const pPool = [mk('AGI', 'FND-AGI-01', 'pending_approval'), mk('AGI', 'FND-AGI-01', 'pending_approval'), mk('AGI', 'FND-AGI-02', 'pending_approval')];
    const pRet = [mk('AGI', 'FND-AGI-01', 'pending_approval')];
    const proposals = [
      { ref: 'PRP-1038', partner: 'AGI', decision: 'pool', claimKeys: pPool.map(c => c.key), total: pPool.reduce((s, c) => s + c.approved, 0),
        proposedBy: 'reviewer2@alphagen.example', proposedByName: 'Hira Qureshi', at: daysAgo(1, 3), reason: 'Documents complete, within tariff.', status: 'pending' },
      { ref: 'PRP-1039', partner: 'AGI', decision: 'return', claimKeys: pRet.map(c => c.key), total: pRet[0].approved,
        proposedBy: 'reviewer@alphagen.example', proposedByName: 'Bilal Ahmed', at: daysAgo(0, 4), reason: 'Possible duplicate of an earlier claim for the same admission.', status: 'pending' }
    ];
    pPool.forEach(c => { c.proposalRef = 'PRP-1038'; ev(c, proposals[0].at, 'Proposal made', 'Hira Qureshi', 'Approve and pay from the pool (PRP-1038)'); });
    pRet.forEach(c => { c.proposalRef = 'PRP-1039'; ev(c, proposals[1].at, 'Proposal made', 'Bilal Ahmed', 'Send back (PRP-1039)'); });
    proposals.push(
      { ref: 'PRP-1031', partner: 'AGI', decision: 'pool', claimKeys: [], total: 486300, proposedBy: 'reviewer@alphagen.example', proposedByName: 'Bilal Ahmed', at: daysAgo(14), reason: 'Routine approvals.', status: 'approved', decidedBy: admin, decidedAt: daysAgo(13) },
      { ref: 'PRP-1034', partner: 'AGI', decision: 'pool', claimKeys: [], total: 912000, proposedBy: 'reviewer2@alphagen.example', proposedByName: 'Hira Qureshi', at: daysAgo(9), reason: 'Large cashless batch.', status: 'rejected', decidedBy: admin, decidedAt: daysAgo(9), decisionNote: 'Tariff check needed on two invoices.' },
      { ref: 'PRP-1036', partner: 'AGI', decision: 'return', claimKeys: [], total: 38400, proposedBy: 'reviewer@alphagen.example', proposedByName: 'Bilal Ahmed', at: daysAgo(6), reason: 'Missing lab report.', status: 'withdrawn' }
    );

    // bridge funding requests
    const bfA = [0, 1, 2].map(() => mk('AGI', 'FND-AGI-01', 'bridge_funding'));
    const bfB = [0, 1, 2, 3].map(() => mk('AGI', 'FND-AGI-01', 'bridge_funding'));
    const bfC = [0, 1, 2].map(() => mk('AGI', 'FND-AGI-01', 'approved', { received: daysAgo(between(25, 40)) }));
    const sum = l => l.reduce((s, c) => s + c.approved, 0);
    const bridges = [
      { ref: 'BFR-218', partner: 'AGI', pool: 'FND-AGI-01', at: daysAgo(2), claimKeys: bfA.map(c => c.key), requested: sum(bfA), reason: 'Pool cannot cover these cashless claims until the next top-up.',
        status: 'awaiting_finance', finance: null, selected: null, owed: 0,
        history: [{ at: daysAgo(2), event: 'Requested', by: admin, amount: sum(bfA), note: 'Pool cannot cover these cashless claims until the next top-up.' }] },
      { ref: 'BFR-219', partner: 'AGI', pool: 'FND-AGI-01', at: daysAgo(4), claimKeys: bfB.map(c => c.key), requested: sum(bfB), reason: 'High-value admissions above free pool balance.',
        status: 'awaiting_selection', finance: { approved: true, by: 'Finance head', at: daysAgo(1), note: 'Approved. Select the claims to fund.' }, selected: null, owed: 0,
        history: [{ at: daysAgo(4), event: 'Requested', by: admin, amount: sum(bfB), note: 'High-value admissions above free pool balance.' },
                  { at: daysAgo(1), event: 'Approved', by: 'Finance head', amount: sum(bfB), note: 'Approved. Select the claims to fund.' }] },
      { ref: 'BFR-215', partner: 'AGI', pool: 'FND-AGI-01', at: daysAgo(20), claimKeys: bfC.slice(0, 2).map(c => c.key), requested: sum(bfC), reason: 'Month-end pool shortfall.',
        status: 'closed', finance: { approved: true, by: 'Finance head', at: daysAgo(18), note: 'Approved.' }, selected: sum(bfC.slice(0, 2)), owed: sum(bfC.slice(0, 2)),
        history: [{ at: daysAgo(20), event: 'Requested', by: admin, amount: sum(bfC), note: 'Month-end pool shortfall.' },
                  { at: daysAgo(18), event: 'Approved', by: 'Finance head', amount: sum(bfC) },
                  { at: daysAgo(17), event: 'Selected', by: admin, amount: sum(bfC.slice(0, 2)), note: '2 of 3 claims selected' },
                  { at: daysAgo(17), event: 'Released', by: admin, amount: bfC[2].approved, note: '1 claim returned to Pending review' },
                  { at: daysAgo(17), event: 'Closed', by: 'System' }] },
      { ref: 'BFR-212', partner: 'AGI', pool: 'FND-AGI-02', at: daysAgo(28), claimKeys: [], requested: 742500, reason: 'Corporate pool shortfall.',
        status: 'not_approved', finance: { approved: false, by: 'Finance head', at: daysAgo(27), note: 'Not approved — insurer top-up expected this week.' }, selected: null, owed: 0,
        history: [{ at: daysAgo(28), event: 'Requested', by: admin, amount: 742500, note: 'Corporate pool shortfall.' },
                  { at: daysAgo(27), event: 'Rejected', by: 'Finance head', note: 'Not approved — insurer top-up expected this week.' }] }
    ];
    bfA.forEach(c => { c.bridgeRef = 'BFR-218'; ev(c, bridges[0].at, 'Sent for funding', admin, 'BFR-218'); });
    bfB.forEach(c => { c.bridgeRef = 'BFR-219'; ev(c, bridges[1].at, 'Sent for funding', admin, 'BFR-219'); });
    bfC.forEach((c, i) => {
      c.bridgeRef = 'BFR-215'; ev(c, bridges[2].at, 'Sent for funding', admin, 'BFR-215');
      if (i < 2) { c.source = 'bridge'; c.decidedBy = admin; c.decidedAt = daysAgo(17); ev(c, daysAgo(17), 'Selected', admin, 'Funded by bridge funding (BFR-215)'); }
      else { c.status = 'pending_review'; c.bridgeRef = null; ev(c, daysAgo(17), 'Released', admin, 'Not selected on BFR-215 — back to Pending review'); }
    });
    bfC[0].status = 'in_payment'; ev(bfC[0], daysAgo(10), 'Payment started', 'Finance');

    // approved from pool
    for (let i = 0; i < 6; i++) { const c = mk('AGI', i < 4 ? 'FND-AGI-01' : 'FND-AGI-02', 'approved', { received: daysAgo(between(6, 14)) }); decided(c, admin, daysAgo(between(1, 5)), 'pool'); }
    // in payment
    for (let i = 0; i < 4; i++) {
      const c = mk('AGI', i < 3 ? 'FND-AGI-01' : 'FND-AGI-02', 'in_payment', { received: daysAgo(between(12, 20)) });
      decided(c, admin, daysAgo(between(6, 10)), 'pool'); ev(c, daysAgo(between(2, 5)), 'Payment started', 'Finance');
      if (i === 0) { c.paymentFlag = 'Payment on hold'; ev(c, daysAgo(1), 'Payment on hold', 'Finance', 'Awaiting payee confirmation'); }
      if (i === 1) { c.paymentFlag = 'Payment being redone'; ev(c, daysAgo(1), 'Payment returned by bank', 'Finance', 'Payment being redone'); }
    }
    // paid
    for (let i = 0; i < 14; i++) {
      const c = mk('AGI', i < 10 ? 'FND-AGI-01' : 'FND-AGI-02', 'paid', { received: daysAgo(between(25, 70)) });
      const d = new Date(c.received).getTime();
      decided(c, admin, new Date(d + 3 * 864e5).toISOString(), 'pool');
      ev(c, new Date(d + 5 * 864e5).toISOString(), 'Payment started', 'Finance');
      c.paidAt = new Date(d + between(7, 12) * 864e5).toISOString(); c.paymentRef = 'PAY-' + between(200000, 299999);
      ev(c, c.paidAt, 'Paid', 'Finance', 'Reference ' + c.paymentRef);
    }
    // returned
    for (let i = 0; i < 4; i++) {
      const c = mk('AGI', 'FND-AGI-01', 'returned', { received: daysAgo(between(8, 20)) });
      c.requirement = pick(RETURN_REASONS) + (R() < 0.5 ? ' — please attach the supporting documents.' : '.');
      c.decidedBy = admin; c.decidedAt = daysAgo(between(2, 6));
      ev(c, c.decidedAt, 'Returned', admin, c.requirement);
    }
    // cancelled
    for (let i = 0; i < 2; i++) {
      const c = mk('AGI', 'FND-AGI-02', 'cancelled', { received: daysAgo(between(20, 30)) });
      c.requirement = 'Policy not in force';
      ev(c, daysAgo(18), 'Returned', admin, c.requirement); ev(c, daysAgo(12), 'Cancelled', 'Claims department', 'Cancelled after review');
    }

    // --- SLI (other insurer: never visible to AGI users) ---
    for (let i = 0; i < 9; i++) mk('SLI', 'FND-SLI-01', 'pending_review');
    for (let i = 0; i < 5; i++) { const c = mk('SLI', 'FND-SLI-01', 'paid', { received: daysAgo(between(20, 50)) }); decided(c, 'Nida Khan', daysAgo(15), 'pool'); c.paidAt = daysAgo(8); c.paymentRef = 'PAY-' + between(300000, 399999); }
    for (let i = 0; i < 3; i++) { const c = mk('SLI', 'FND-SLI-01', 'approved'); decided(c, 'Nida Khan', daysAgo(2), 'pool'); }

    // Pool balances: set relative to what is already promised so the health states are interesting
    const promised = code => claims.filter(c => c.pool === code && c.source === 'pool' && (c.status === 'approved' || c.status === 'in_payment')).reduce((s, c) => s + c.approved, 0);
    partners[0].pools[0].balance = promised('FND-AGI-01') + 1450000;
    partners[0].pools[1].balance = promised('FND-AGI-02') + 2800000;
    partners[1].pools[0].balance = promised('FND-SLI-01') + 3000000;

    return { v: 2, partners, users, claims, proposals, bridges, seq: { proposal: 1040, bridge: 220 }, updatedAt: NOW.toISOString() };
  }

  /* ---------------- Persistence ---------------- */
  let S = null;
  function load() {
    const saved = CC.store.get(KEY, null);
    S = saved && saved.v === 2 ? saved : seed();
    if (S !== saved) save();
    return S;
  }
  function save() { S.updatedAt = new Date().toISOString(); CC.store.set(KEY, S); }
  function reset() { S = seed(); save(); }
  function nowIso() { return new Date().toISOString(); }
  load();

  /* ---------------- Queries ---------------- */
  const claim = key => S.claims.find(c => c.key === key);
  const partner = code => S.partners.find(p => p.code === code);
  const pool = code => S.partners.flatMap(p => p.pools).find(p => p.code === code);
  const claimsOf = code => S.claims.filter(c => c.partner === code);
  const sumApproved = list => list.reduce((s, c) => s + c.approved, 0);

  function poolFigures(partnerCode, poolCode) {
    const pools = partner(partnerCode).pools.filter(p => !poolCode || p.code === poolCode);
    const codes = pools.map(p => p.code);
    const cl = claimsOf(partnerCode).filter(c => codes.includes(c.pool));
    const balance = pools.reduce((s, p) => s + p.balance, 0);
    const promised = sumApproved(cl.filter(c => c.source === 'pool' && (c.status === 'approved' || c.status === 'in_payment')));
    const owed = S.bridges.filter(b => b.partner === partnerCode && codes.includes(b.pool)).reduce((s, b) => s + (b.owed || 0), 0);
    const pendingReview = sumApproved(cl.filter(c => c.status === 'pending_review'));
    const free = balance - promised;
    const health = free < 0 ? 'over' : (free < balance * 0.25 || free < pendingReview) ? 'low' : 'healthy';
    return { balance, promised, free, owed, pendingReview, health, healthLabel: { over: 'Overdrawn', low: 'Running low', healthy: 'Healthy' }[health] };
  }
  function pipeline(partnerCode) {
    const cl = claimsOf(partnerCode);
    const st = s => cl.filter(c => c.status === s);
    const approved = st('approved');
    return {
      pending_review: { n: st('pending_review').length, amt: sumApproved(st('pending_review')) },
      pending_approval: { n: st('pending_approval').length, amt: sumApproved(st('pending_approval')) },
      bridge_funding: { n: st('bridge_funding').length, amt: sumApproved(st('bridge_funding')) },
      approved: { n: approved.length, amt: sumApproved(approved), pool: sumApproved(approved.filter(c => c.source === 'pool')), bridge: sumApproved(approved.filter(c => c.source === 'bridge')),
        poolN: approved.filter(c => c.source === 'pool').length, bridgeN: approved.filter(c => c.source === 'bridge').length },
      in_payment: { n: st('in_payment').length, amt: sumApproved(st('in_payment')) },
      paid: { n: st('paid').length, amt: sumApproved(st('paid')) },
      returned: { n: st('returned').length, amt: sumApproved(st('returned')) }
    };
  }
  function inStage(c, stage) {
    if (stage === 'all') return true;
    if (stage === 'closed') return c.status === 'cancelled' || c.status === 'superseded';
    return c.status === stage;
  }
  const isLatest = c => !S.claims.some(x => x.id === c.id && x.version > c.version);

  /* ---------------- Fraud flags ----------------
     duplicate: same member + payee, approved amount within 5%, received within 30 days
     outlier:   approved amount more than 2 standard deviations above the insurer's average for that claim type */
  const OPEN_FOR_FLAGS = ['pending_review', 'pending_approval', 'bridge_funding', 'approved'];
  function flags(c) {
    const out = [];
    if (!c || c.status === 'cancelled' || c.status === 'superseded') return out;
    const peers = S.claims.filter(x => x.partner === c.partner && x.id !== c.id && x.status !== 'superseded' && x.status !== 'cancelled');
    const dup = peers.find(x => x.member === c.member && x.payee === c.payee && Math.abs(x.approved - c.approved) <= c.approved * 0.05 &&
      Math.abs(new Date(x.received) - new Date(c.received)) <= 30 * 864e5);
    if (dup) out.push({ kind: 'duplicate', label: 'Possible duplicate', note: 'Similar to ' + dup.id + ' (same member and payee, ' + CC.fmt.money(dup.approved) + ', received ' + CC.fmt.date(dup.received) + ')', other: dup.key });
    const same = S.claims.filter(x => x.partner === c.partner && x.type === c.type && x.status !== 'superseded').map(x => x.approved);
    const mean = same.reduce((a, b) => a + b, 0) / same.length;
    const sd = Math.sqrt(same.reduce((a, b) => a + (b - mean) ** 2, 0) / same.length);
    if (c.approved > mean + 2 * sd) out.push({ kind: 'outlier', label: 'High cost', note: CC.fmt.money(c.approved) + ' is ' + (c.approved / mean).toFixed(1) + '× the average ' + c.type + ' claim (' + CC.fmt.money(mean) + ')' });
    return out;
  }
  function flagged(partnerCode) { return claimsOf(partnerCode).filter(c => OPEN_FOR_FLAGS.includes(c.status) && isLatest(c) && flags(c).length); }

  /* ---------------- Pool forecast ----------------
     Average daily approvals from the pool over the last 30 days → days until "free for new approvals" reaches zero. */
  function forecast(partnerCode, poolCode) {
    const F = poolFigures(partnerCode, poolCode);
    const now = Date.now() > NOW.getTime() ? new Date() : NOW;
    const since = now.getTime() - 30 * 864e5;
    const recent = claimsOf(partnerCode).filter(c => c.source === 'pool' && c.decidedAt && new Date(c.decidedAt).getTime() >= since && (!poolCode || c.pool === poolCode));
    const queue = F.pendingReview + sumApproved(claimsOf(partnerCode).filter(c => c.status === 'pending_approval' && (!poolCode || c.pool === poolCode)));
    // recent pace, or the waiting queue decided over the next 14 days, whichever is higher
    const perDay = Math.max(sumApproved(recent) / 30, queue / 14);
    const days = perDay > 0 ? Math.max(0, Math.floor(F.free / perDay)) : null;
    const series = [];
    for (let d = 0; d <= 30; d += 3) series.push(Math.round(F.free - perDay * d));
    const runsOut = days !== null ? new Date(now.getTime() + days * 864e5) : null;
    return { perDay, days, runsOut, series, queue, free: F.free, coversQueue: F.free >= queue };
  }

  /* ---------------- Permissions ---------------- */
  const can = {
    decide: u => u.role === 'admin',
    propose: u => u.role === 'reviewer',
    review: u => u.role === 'admin' || u.role === 'reviewer',
    checker: u => u.role === 'admin',
    bridgeSelect: u => u.role === 'admin'
  };

  /* ---------------- Commands ---------------- */
  function err(msg) { return { ok: false, error: msg }; }
  function event(c, ev, by, note) { c.timeline.push({ at: nowIso(), event: ev, by, note: note || null }); }

  function check(user, keys, allowed) {
    const list = keys.map(claim);
    if (list.some(c => !c)) return err('One or more claims no longer exist.');
    if (list.some(c => c.partner !== user.partner)) return err('You can only act on your own company\'s claims.');
    if (list.some(c => !isLatest(c))) return err('Only the latest version of a claim can be decided.');
    if (list.some(c => !allowed.includes(c.status))) return err('Some of these claims have already been decided. Nothing was changed.');
    return { ok: true, list };
  }
  function validateReason(decision, reason) {
    if (decision === 'bridge' && (reason || '').trim().length < MIN.bridge) return 'A reason for the finance head of at least ' + MIN.bridge + ' characters is needed.';
    if (decision === 'return' && (reason || '').trim().length < MIN.return) return 'A written requirement of at least ' + MIN.return + ' characters is needed.';
    return null;
  }
  function poolCheck(partnerCode, list) {
    const byPool = {};
    list.forEach(c => { byPool[c.pool] = (byPool[c.pool] || 0) + c.approved; });
    for (const code in byPool) {
      const f = poolFigures(partnerCode, code);
      if (byPool[code] > f.free) return 'The total for ' + pool(code).name + ' (' + CC.fmt.money(byPool[code]) + ') is more than the amount free for new approvals (' + CC.fmt.money(f.free) + ').';
    }
    return null;
  }

  /* Carries out a decision immediately (partner admin, or an approved proposal) */
  function execute(user, list, decision, reason, viaRef) {
    const by = user.name, at = nowIso();
    const result = { refs: [], notAccepted: [] };
    if (decision === 'pool') {
      list.forEach(c => {
        if (c.financeIssue) {
          result.notAccepted.push({ key: c.key, id: c.id, reason: c.financeIssue });
          c.status = 'pending_review'; c.proposalRef = null;
          event(c, 'Not accepted by finance', 'Finance', c.financeIssue);
          return;
        }
        c.status = 'approved'; c.source = 'pool'; c.decidedBy = by; c.decidedAt = at; c.proposalRef = null;
        event(c, 'Approved', by, 'Paid from the pool' + (viaRef ? ' (' + viaRef + ')' : ''));
      });
    } else if (decision === 'return') {
      list.forEach(c => {
        c.status = 'returned'; c.requirement = reason.trim(); c.decidedBy = by; c.decidedAt = at; c.proposalRef = null;
        event(c, 'Returned', by, c.requirement);
      });
    } else if (decision === 'bridge') {
      const byPool = {};
      list.forEach(c => { (byPool[c.pool] = byPool[c.pool] || []).push(c); });
      Object.keys(byPool).forEach(code => {
        const ref = 'BFR-' + (++S.seq.bridge);
        const cl = byPool[code];
        S.bridges.unshift({
          ref, partner: user.partner, pool: code, at, claimKeys: cl.map(c => c.key), requested: sumApproved(cl), reason: reason.trim(),
          status: 'awaiting_finance', finance: null, selected: null, owed: 0, viaProposal: viaRef || null,
          history: [{ at, event: 'Requested', by, amount: sumApproved(cl), note: reason.trim() }]
        });
        cl.forEach(c => { c.status = 'bridge_funding'; c.bridgeRef = ref; c.proposalRef = null; event(c, 'Sent for funding', by, ref); });
        result.refs.push(ref);
      });
    }
    return result;
  }

  function decide(user, keys, decision, reason) {
    if (!can.review(user)) return err('Your role cannot review claims.');
    const chk = check(user, keys, ['pending_review']);
    if (!chk.ok) return chk;
    const rErr = validateReason(decision, reason);
    if (rErr) return err(rErr);
    if (decision === 'pool') { const pErr = poolCheck(user.partner, chk.list); if (pErr) return err(pErr); }

    if (can.decide(user)) {
      const r = execute(user, chk.list, decision, reason);
      save();
      return { ok: true, kind: decision === 'bridge' ? 'bridge' : 'decision', refs: r.refs, notAccepted: r.notAccepted, count: chk.list.length, total: sumApproved(chk.list) };
    }
    // reviewer → proposal (maker)
    const ref = 'PRP-' + (++S.seq.proposal);
    S.proposals.unshift({
      ref, partner: user.partner, decision, claimKeys: keys.slice(), total: sumApproved(chk.list), proposedBy: user.email, proposedByName: user.name,
      at: nowIso(), reason: (reason || '').trim(), status: 'pending'
    });
    chk.list.forEach(c => { c.status = 'pending_approval'; c.proposalRef = ref; event(c, 'Proposal made', user.name, DECISIONS[decision] + ' (' + ref + ')'); });
    save();
    return { ok: true, kind: 'proposal', refs: [ref], notAccepted: [], count: chk.list.length, total: sumApproved(chk.list) };
  }

  function proposal(ref) { return S.proposals.find(p => p.ref === ref); }
  function approveProposal(user, ref) {
    const p = proposal(ref);
    if (!p || p.partner !== user.partner) return err('Proposal not found.');
    if (!can.checker(user)) return err('Only a partner admin can approve proposals.');
    if (p.status !== 'pending') return err('This proposal is no longer pending. Nothing was changed.');
    if (p.proposedBy === user.email) return err('Nobody can approve their own proposal.');
    const chk = check(user, p.claimKeys, ['pending_approval']);
    if (!chk.ok) return chk;
    if (p.decision === 'pool') { const pErr = poolCheck(user.partner, chk.list); if (pErr) return err(pErr); }
    const r = execute(user, chk.list, p.decision, p.decision === 'return' ? p.reason : p.reason || 'Approved proposal ' + ref, ref);
    p.status = 'approved'; p.decidedBy = user.name; p.decidedAt = nowIso();
    save();
    return { ok: true, refs: r.refs, notAccepted: r.notAccepted };
  }
  function rejectProposal(user, ref, note) {
    const p = proposal(ref);
    if (!p || p.partner !== user.partner) return err('Proposal not found.');
    if (!can.checker(user)) return err('Only a partner admin can reject proposals.');
    if (p.status !== 'pending') return err('This proposal is no longer pending. Nothing was changed.');
    if ((note || '').trim().length < MIN.reject) return err('A rejection reason of at least ' + MIN.reject + ' characters is needed.');
    p.status = 'rejected'; p.decidedBy = user.name; p.decidedAt = nowIso(); p.decisionNote = note.trim();
    p.claimKeys.map(claim).forEach(c => { if (c && c.status === 'pending_approval') { c.status = 'pending_review'; c.proposalRef = null; event(c, 'Proposal rejected', user.name, note.trim()); } });
    save();
    return { ok: true };
  }
  function withdrawProposal(user, ref) {
    const p = proposal(ref);
    if (!p || p.partner !== user.partner) return err('Proposal not found.');
    if (p.proposedBy !== user.email) return err('Only the person who made a proposal can withdraw it.');
    if (p.status !== 'pending') return err('This proposal is no longer pending. Nothing was changed.');
    p.status = 'withdrawn'; p.decidedAt = nowIso();
    p.claimKeys.map(claim).forEach(c => { if (c && c.status === 'pending_approval') { c.status = 'pending_review'; c.proposalRef = null; event(c, 'Proposal withdrawn', user.name); } });
    save();
    return { ok: true };
  }

  function bridge(ref) { return S.bridges.find(b => b.ref === ref); }
  function selectBridge(user, ref, keys) {
    const b = bridge(ref);
    if (!b || b.partner !== user.partner) return err('Request not found.');
    if (!can.bridgeSelect(user)) return err('Only a partner admin can select claims.');
    if (b.status !== 'awaiting_selection') return err('Claims on this request have already been selected. Nothing was changed.');
    if (!keys.length) return err('Select at least one claim to fund.');
    const at = nowIso();
    const chosen = b.claimKeys.filter(k => keys.includes(k)).map(claim);
    const rest = b.claimKeys.filter(k => !keys.includes(k)).map(claim);
    chosen.forEach(c => { c.status = 'approved'; c.source = 'bridge'; c.decidedBy = user.name; c.decidedAt = at; event(c, 'Selected', user.name, 'Funded by bridge funding (' + ref + ')'); });
    rest.forEach(c => { c.status = 'pending_review'; c.bridgeRef = null; event(c, 'Released', user.name, 'Not selected on ' + ref + ' — back to Pending review'); });
    b.selected = sumApproved(chosen); b.owed = b.selected; b.status = 'closed';
    b.claimKeys = chosen.map(c => c.key);
    b.history.push({ at, event: 'Selected', by: user.name, amount: b.selected, note: chosen.length + ' of ' + (chosen.length + rest.length) + ' claims selected' });
    if (rest.length) b.history.push({ at, event: 'Released', by: user.name, amount: sumApproved(rest), note: rest.length + ' claim(s) returned to Pending review' });
    b.history.push({ at, event: 'Closed', by: 'System' });
    save();
    return { ok: true, selected: chosen.length, released: rest.length, amount: b.selected };
  }
  function canTakeOff(c) { return c && (c.status === 'bridge_funding' || (c.status === 'approved' && c.source === 'bridge')); }
  function takeOff(user, ref, key) {
    const b = bridge(ref), c = claim(key);
    if (!b || b.partner !== user.partner) return err('Request not found.');
    if (!can.bridgeSelect(user)) return err('Only a partner admin can take claims off a request.');
    if (!b.claimKeys.includes(key) || !canTakeOff(c)) return err('Only claims that are not yet in payment can be taken off.');
    const wasSelected = c.status === 'approved';
    c.status = 'pending_review'; c.source = null; c.bridgeRef = null;
    event(c, 'Released', user.name, 'Taken off ' + ref);
    b.claimKeys = b.claimKeys.filter(k => k !== key);
    if (wasSelected) { b.selected -= c.approved; b.owed -= c.approved; } else b.requested -= c.approved;
    b.history.push({ at: nowIso(), event: 'Released', by: user.name, amount: c.approved, note: c.id + ' taken off the request' });
    if (!b.claimKeys.length && b.status !== 'closed') { b.status = 'closed'; b.history.push({ at: nowIso(), event: 'Closed', by: 'System', note: 'No claims left on the request' }); }
    save();
    return { ok: true };
  }

  /* ---------------- Portal administration ---------------- */
  function addPartner(d) {
    if (!/^[A-Z0-9]{2,6}$/.test(d.code)) return err('Code must be 2–6 capital letters or digits.');
    if (partner(d.code)) return err('An insurer with this code already exists.');
    if (!d.name || !/^\S+@\S+\.\S+$/.test(d.email)) return err('Enter a name and a valid contact email.');
    S.partners.push({ code: d.code, name: d.name, email: d.email, status: 'active', pools: [] }); save(); return { ok: true };
  }
  function addPool(code, d) {
    const p = partner(code);
    if (!p) return err('Insurer not found.');
    if (!d.code || !d.name) return err('Enter the finance fund code and a name.');
    if (pool(d.code)) return err('This fund code is already linked.');
    p.pools.push({ code: d.code, name: d.name, balance: 0 }); save(); return { ok: true };
  }
  function setPartnerStatus(code, status) { partner(code).status = status; save(); return { ok: true }; }
  function sync() {
    // simulated sync from the finance system: nudges balances, adds nothing new
    S.partners.forEach(p => p.pools.forEach(pl => { pl.syncedAt = nowIso(); }));
    save();
    return { ok: true, partners: S.partners.length, pools: S.partners.reduce((s, p) => s + p.pools.length, 0) };
  }
  function saveUser(d) {
    if (!/^\S+@\S+\.\S+$/.test(d.email || '')) return err('Enter a valid email.');
    if (!d.name) return err('Enter a name.');
    if (d.role !== 'portal_admin' && !d.partner) return err('Insurer roles need an insurer.');
    if (d.role === 'portal_admin') d.partner = null;
    const existing = d.id ? S.users.find(u => u.id === d.id) : null;
    if (S.users.some(u => u.email.toLowerCase() === d.email.toLowerCase() && u.id !== d.id)) return err('A user with this email already exists.');
    if (existing) Object.assign(existing, d);
    else S.users.push(Object.assign({ id: 'u' + Date.now(), status: 'active' }, d));
    save();
    return { ok: true };
  }

  function signIn(email) {
    const u = S.users.find(x => x.email.toLowerCase() === (email || '').trim().toLowerCase());
    if (!u) return err('No account found for this email. Ask your portal administrator for access.');
    if (u.status !== 'active') return err('This account is disabled. Contact your portal administrator.');
    if (u.partner && partner(u.partner).status !== 'active') return err('Access for ' + partner(u.partner).name + ' is suspended.');
    return { ok: true, user: u };
  }

  global.PStore = {
    ROLES, STATUS, STAGES, BRIDGE_STATUS, DECISIONS, RETURN_REASONS, MIN,
    get state() { return S; }, load, reset, save,
    claim, partner, pool, claimsOf, poolFigures, pipeline, flags, flagged, forecast, inStage, isLatest, sumApproved, proposal, bridge, canTakeOff, can,
    decide, approveProposal, rejectProposal, withdrawProposal, selectBridge, takeOff,
    addPartner, addPool, setPartnerStatus, sync, saveUser, signIn
  };
})(window);
