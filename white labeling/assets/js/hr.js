/* HR portal helpers: shell + claim aggregation */
(function (global) {
  'use strict';
  const H = MOCK.hr;
  const OUTSTANDING = ['Valid Claim', 'Requirement', 'Pre-Authorization'];

  function agg(claims) {
    const a = { claims: claims.length, paid: 0, outstanding: 0, reimbursement: 0, cashless: 0, preauth: 0, rejected: 0, requirement: 0, payable: 0, paidAmt: 0, saving: 0, outstandingAmt: 0 };
    claims.forEach(c => {
      if (c.status === 'Paid') { a.paid++; a.paidAmt += c.paid; }
      if (OUTSTANDING.includes(c.status)) { a.outstanding++; a.outstandingAmt += c.payable; }
      if (c.mode === 'Reimbursement') a.reimbursement++; else a.cashless++;
      if (c.status === 'Pre-Authorization') a.preauth++;
      if (c.status === 'Rejected Claim') a.rejected++;
      if (c.status === 'Requirement') a.requirement++;
      a.payable += c.payable; a.saving += c.saving;
    });
    return a;
  }

  /* ---------- AI monthly summary ----------
     Plain-English insights generated from the claims data. In production, the same numbers
     can be sent to an LLM to phrase the summary; the calculations below stay the source of truth. */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function insights() {
    const f = CC.fmt, C = H.claims, now = MOCK.TODAY, cm = now.getMonth(), pm = cm - 1;
    const inM = m => C.filter(c => new Date(c.intimationDate).getMonth() === m);
    const cur = inM(cm), prev = inM(pm);
    const sum = l => l.reduce((s, c) => s + c.payable, 0);
    const chg = (a, b) => b ? Math.round((a - b) / b * 100) : 0;
    const countChg = chg(cur.length, prev.length), costChg = chg(sum(cur), sum(prev));
    // biggest driver: service code with the largest increase in payable
    const codes = Array.from(new Set(C.map(c => c.serviceCode)));
    const driver = codes.map(s => ({ s, d: sum(cur.filter(c => c.serviceCode === s)) - sum(prev.filter(c => c.serviceCode === s)), n: cur.filter(c => c.serviceCode === s).length }))
      .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
    // families close to their shared OPD limit (Rs 120,000)
    const OPD_LIMIT = 120000;
    const near = H.employees.map(e => ({ e, used: sum(C.filter(c => c.employeeId === e.id && c.policyCode === 'OPD' && c.status !== 'Rejected Claim')) }))
      .filter(x => x.used / OPD_LIMIT >= 0.6).sort((a, b) => b.used - a.used);
    const stale = C.filter(c => OUTSTANDING.includes(c.status) && (now - new Date(c.intimationDate)) / 864e5 > 30);
    const a = agg(C);
    const rejRate = a.claims ? a.rejected / a.claims * 100 : 0;
    const premium = H.policies.reduce((s, p) => s + p.premium, 0);
    const lossRatio = a.payable / premium * 100;
    const reimbShare = a.claims ? a.reimbursement / a.claims * 100 : 0;
    const up = n => n >= 0 ? 'up ' + n + '%' : 'down ' + Math.abs(n) + '%';
    return {
      month: MONTHS[cm], prevMonth: MONTHS[pm], cur, prev, countChg, costChg, driver, near, stale, lossRatio, rejRate, reimbShare, premium,
      headline: 'In ' + MONTHS[cm] + ', ' + cur.length + ' claims were reported (' + up(countChg) + ' on ' + MONTHS[pm] + ') with ' + f.money(sum(cur)) + ' payable (' + up(costChg) + ').',
      bullets: [
        driver.d >= 0
          ? '<strong>' + driver.s + '</strong> is the biggest driver this month: ' + f.money(driver.d) + ' more than ' + MONTHS[pm] + ' across ' + driver.n + ' claims.'
          : '<strong>' + driver.s + '</strong> costs fell the most: ' + f.money(-driver.d) + ' less than ' + MONTHS[pm] + '.',
        'Year to date, claims cost <strong>' + f.pct(lossRatio, 1) + '</strong> of the premium paid (' + f.compact(a.payable) + ' of ' + f.compact(premium) + ')' + (lossRatio > 70 ? ', so expect a higher renewal quote.' : ', which is a healthy level for renewal talks.'),
        near.length ? '<strong>' + near.length + ' famil' + (near.length === 1 ? 'y has' : 'ies have') + '</strong> used over 60% of the outpatient limit, led by ' + near.slice(0, 3).map(x => x.e.name).join(', ') + '.' : 'No family is close to its outpatient limit.',
        stale.length ? '<strong>' + stale.length + ' claims</strong> have been open for more than 30 days (' + f.money(sum(stale)) + '). Worth a follow-up with the insurer.' : 'No claims have been open for more than 30 days.',
        f.pct(reimbShare) + ' of claims are reimbursements, where employees pay first. Promoting the panel hospital list could move more to cashless.'
      ],
      actions: ['Share the panel hospital list with staff', 'Follow up on the ' + stale.length + ' long-open claims', 'Prepare for renewal with the loss ratio above']
    };
  }

  global.HR = {
    data: H, agg, OUTSTANDING, insights,
    init() {
      return CC.initShell({
        sideOrg: u => '<strong>' + CC.fmt.esc(H.company.name) + '</strong><span>Company code ' + H.company.code + '</span>' + '<span class="role">' + CC.fmt.esc(H.user.title) + '</span>'
      });
    },
    policyOptions(includeAll) {
      return (includeAll ? '<option value="">All policies</option>' : '') + H.policies.map(p => '<option value="' + p.no + '">' + p.no + ' — ' + p.type + '</option>').join('');
    },
    lives() { return H.insured.length; }
  };
})(window);
