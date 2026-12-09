/* ==========================================================================
   Care navigation and wellness nudges (demo)
   - Member: a personal care plan per family member, built from simple, explainable rules.
   - HR: anonymised workforce view. Groups smaller than MIN_GROUP are hidden, and no
     individual health data is ever shown to the employer.
   Rules are plain code so they are easy to review with a clinician. In production, keep the
   rules here and add models only where a clinician has signed them off.
   ========================================================================== */
(function (global) {
  'use strict';
  const f = CC.fmt;
  const MIN_GROUP = 5;
  const KS = 'cc.care.state', KC = 'cc.care.consent';

  /* ---------------- Rules ---------------- */
  // when(p) decides who it applies to; p = { age, gender: 'M'|'F', relation }
  const RULES = [
    { id: 'check',   icon: 'heart',     pri: 2, when: p => p.age >= 18, title: 'Annual health check', why: 'A yearly check-up is included free for adults on your plan.', cost: 'Free under your plan', cta: ['Find a lab', 'hospitals.html?type=lab'] },
    { id: 'bp',      icon: 'activity',  pri: 2, when: p => p.age >= 40, title: 'Blood pressure and sugar screening', why: 'Recommended every year from age 40 to catch problems early.', cost: 'Covered under outpatient', cta: ['Find a lab', 'hospitals.html?type=lab'] },
    { id: 'ecg',     icon: 'zap',       pri: 2, when: p => p.age >= 50, title: 'Heart check (ECG)', why: 'A baseline heart check is advised from age 50.', cost: 'Covered under outpatient', cta: ['Find a hospital', 'hospitals.html'] },
    { id: 'womens',  icon: 'shield',    pri: 3, when: p => p.gender === 'F' && p.age >= 30 && p.age <= 65, title: "Women's health screening", why: 'Routine screening is advised every one to three years for women 30 to 65.', cost: 'Covered under outpatient', cta: ['Book a doctor', 'doctor.html'] },
    { id: 'eye',     icon: 'eye',       pri: 3, when: p => p.age >= 40, title: 'Eye test', why: 'Vision changes are common after 40, and an eye test also spots diabetes early.', cost: 'Covered under outpatient', cta: ['Find a hospital', 'hospitals.html'] },
    { id: 'bone',    icon: 'layers',    pri: 3, when: p => p.age >= 60, title: 'Bone density scan', why: 'Bone loss speeds up after 60. A scan helps prevent fractures.', cost: 'Covered under outpatient', cta: ['Find a lab', 'hospitals.html?type=lab'] },
    { id: 'flu',     icon: 'sparkles',  pri: 3, when: p => p.age >= 60, title: 'Flu and pneumonia vaccine', why: 'Recommended each autumn for people over 60.', cost: 'Covered under outpatient', cta: ['Book a doctor', 'doctor.html'] },
    { id: 'vacc',    icon: 'shield',    pri: 2, when: p => p.age <= 12, title: 'Vaccination review', why: 'Keeps childhood vaccines on schedule.', cost: 'Covered under outpatient', cta: ['Book a doctor', 'doctor.html'] },
    { id: 'growth',  icon: 'trending',  pri: 3, when: p => p.age <= 12, title: 'Growth and development check', why: 'A yearly paediatric check tracks growth and learning milestones.', cost: 'Covered under outpatient', cta: ['Book a doctor', 'doctor.html'] },
    { id: 'dental',  icon: 'star',      pri: 3, when: p => p.age >= 3, title: 'Dental check-up', why: 'Two visits a year prevent bigger, costlier treatment later.', cost: 'Covered under outpatient', cta: ['Find a hospital', 'hospitals.html'] }
  ];

  /* ---------------- State (this browser) ---------------- */
  const state = () => CC.store.get(KS, {});
  const saveState = s => CC.store.set(KS, s);
  const consent = () => CC.store.get(KC, true) !== false;
  const setConsent = on => CC.store.set(KC, !!on);
  const isHidden = id => { const s = state()[id]; return !!s && (s.s === 'done' || (s.s === 'snooze' && new Date(s.until) > new Date())); };
  function mark(id, kind) {
    const s = state();
    s[id] = kind === 'done' ? { s: 'done', at: new Date().toISOString() } : { s: 'snooze', until: new Date(Date.now() + 30 * 864e5).toISOString() };
    saveState(s);
  }
  function undo(id) { const s = state(); delete s[id]; saveState(s); }

  /* ---------------- Member care plan ---------------- */
  function planFor(person) {
    const p = { age: person.age, gender: person.gender === 'Female' ? 'F' : 'M', relation: person.relation };
    const items = [];
    // personal, data-driven nudges first
    try {
      const cov = Member.personCover(person.key), limit = cov.reduce((s, c) => s + c.limit, 0), left = cov.reduce((s, c) => s + c.left, 0);
      if (limit && left / limit < 0.4) items.push({ id: person.key + ':cover', icon: 'alert-triangle', pri: 1, title: 'Cover is running low', why: f.pct(left / limit * 100) + ' of ' + person.name.split(' ')[0] + "'s cover is left (" + f.money(left) + '). Plan non-urgent care carefully.', cost: f.money(left) + ' left', cta: ['See utilization', 'utilization.html'], tone: 'warn' });
    } catch (e) { /* cover data not available */ }
    if (person.relation === 'Father' || person.relation === 'Mother') {
      const phs = Member.data.policies.find(x => x.code === 'PHS');
      if (phs) {
        const days = Math.round((new Date(phs.expiry) - new Date()) / 864e5);
        if (days > 0 && days <= 90) items.push({ id: person.key + ':renew', icon: 'calendar', pri: 1, title: 'Cover renews in ' + days + ' days', why: "Parents' cover renews on " + f.date(phs.expiry) + '. Book any planned care before then, and ask HR to confirm the new period.', cost: 'Renewal reminder', cta: ['See family cover', 'family.html'], tone: 'warn' });
      }
    }
    RULES.forEach(r => { if (r.when(p)) items.push(Object.assign({}, r, { id: person.key + ':' + r.id, tone: '' })); });
    return items.map(i => Object.assign(i, { hidden: isHidden(i.id), done: (state()[i.id] || {}).s === 'done' }));
  }
  function family() { return Object.values(Member.data.people); }
  function summary() {
    const all = family().flatMap(planFor);
    const due = all.filter(i => !i.hidden), done = all.filter(i => i.done);
    const total = done.length + due.length;
    return { due, done, score: total ? Math.round(done.length / total * 100) : 100, next: due.slice().sort((a, b) => a.pri - b.pri)[0] || null };
  }

  /* ---------------- HR: anonymised cohort ---------------- */
  const BANDS = [['0 to 17', 0, 17], ['18 to 29', 18, 29], ['30 to 39', 30, 39], ['40 to 49', 40, 49], ['50 to 59', 50, 59], ['60 and over', 60, 200]];
  function cohort(H) {
    const persons = H.employees.flatMap(e => [{ age: e.age, gender: e.gender, relation: 'Self' }].concat(e.family.map(x => ({ age: x[3], gender: x[2], relation: x[1] }))));
    const emp = H.employees.length;
    const bands = BANDS.map(b => ({ label: b[0], n: persons.filter(p => p.age >= b[1] && p.age <= b[2]).length }));
    const due = RULES.map(r => ({ id: r.id, title: r.title, n: persons.filter(p => r.when(p)).length })).filter(x => x.n > 0);
    const sup = n => n < MIN_GROUP ? null : n;
    // claims by category (all employees, aggregate only)
    const cats = {};
    H.claims.filter(c => c.status !== 'Rejected Claim').forEach(c => { cats[c.serviceCode] = (cats[c.serviceCode] || 0) + c.payable; });
    const catList = Object.entries(cats).sort((a, b) => b[1] - a[1]);
    return {
      lives: persons.length, employees: emp, dependents: persons.length - emp,
      avgAge: Math.round(persons.reduce((s, p) => s + p.age, 0) / persons.length),
      bands: bands.map(b => Object.assign(b, { n: sup(b.n) })), hiddenBands: bands.filter(b => b.n < MIN_GROUP).length,
      due: due.map(d => Object.assign(d, { n: sup(d.n) })), cats: catList, over40: persons.filter(p => p.age >= 40).length, kids: persons.filter(p => p.age <= 12).length
    };
  }

  global.Wellness = { RULES, MIN_GROUP, consent, setConsent, planFor, family, summary, mark, undo, cohort, isHidden };
})(window);
