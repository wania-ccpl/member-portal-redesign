/* Member portal helpers: shell, alerts & nudges, QR, claim tracker, hospitals, doctors, bookings */
(function (global) {
  'use strict';
  const M = MOCK.member;
  const f = CC.fmt;
  const KEY = 'cc.member.submitted';
  const KBOOK = 'cc.member.bookings';
  const TODAY = MOCK.TODAY;
  const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  const addWorkDays = (d, n) => { const x = new Date(d); while (n > 0) { x.setDate(x.getDate() + 1); if (x.getDay() !== 0 && x.getDay() !== 6) n--; } return x; };

  /* ---------------- Claim tracker ---------------- */
  const STEPS = ['Submitted', 'Documents checked', 'Approved', 'Paid to your account'];
  // demo progress for the seeded submitted claims (new ones start at step 0)
  const SEEDED_STAGE = { 'REF-26-54990': 2, 'REF-26-55087': 1, 'REF-26-55120': 0 };
  function track(c) {
    if (c.ref) {
      const stage = SEEDED_STAGE[c.ref] !== undefined ? SEEDED_STAGE[c.ref] : 0;
      const eta = addWorkDays(c.date, 4 + (c.amount > 20000 ? 2 : 0));
      return { stage, eta, label: STEPS[stage], done: false };
    }
    if (c.status === 'Paid') return { stage: 4, eta: null, label: 'Paid', done: true };
    if (c.status === 'Rejected') return { stage: -1, eta: null, label: 'Rejected', done: true };
    return { stage: 2, eta: addWorkDays(c.date, 6), label: 'Approved', done: false };
  }
  function trackerHtml(c, title, sub) {
    const tr = track(c);
    const steps = STEPS.map((s, i) => {
      const cls = i < tr.stage || tr.stage === 4 ? 'done' : i === tr.stage ? 'now' : '';
      return '<div class="track-step ' + cls + '"><span class="dot">' + (cls === 'done' ? CC.icon('check') : '') + '</span>' + s + '</div>';
    }).join('');
    const etaTxt = tr.eta ? (tr.eta < TODAY ? 'Payment expected any moment' : 'Expected by ' + tr.eta.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })) : '';
    return '<div class="tracker"><div class="row between"><div><strong>' + title + '</strong><div class="small muted">' + sub + '</div></div>' +
      (etaTxt ? '<span class="eta">' + CC.icon('clock', 'ic-sm') + etaTxt + '</span>' : '') + '</div><div class="track-steps">' + steps + '</div></div>';
  }

  /* ---------------- Alerts & nudges ---------------- */
  function opdUse() {
    const p = M.policies.find(x => x.code === 'OPD');
    return { used: M.utilisation(p), limit: p.limit, pct: M.utilisation(p) / p.limit * 100 };
  }
  function alerts() {
    const opd = opdUse();
    const phs = M.policies.find(p => p.code === 'PHS');
    const renewIn = daysBetween(TODAY, phs.expiry);
    const paid = M.processed.filter(c => c.status === 'Paid').sort((a, b) => b.date.localeCompare(a.date))[0];
    const approved = M.processed.filter(c => c.status === 'Valid Claim').sort((a, b) => b.date.localeCompare(a.date))[0];
    const list = [
      { id: 'opd-' + Math.floor(opd.pct / 10), icon: 'activity', tone: opd.pct >= 80 ? 'danger' : 'warning', title: 'Outpatient limit ' + f.pct(opd.pct) + ' used',
        text: 'Your family has used ' + f.money(opd.used) + ' of ' + f.money(opd.limit) + '. ' + f.money(opd.limit - opd.used) + ' left until 31 Dec.', href: 'utilization.html?policy=' + M.policies[0].no, at: 'Today' },
      { id: 'appr-' + approved.claimNo, icon: 'check-circle', tone: 'success', title: 'Claim approved: ' + f.money(approved.payable),
        text: approved.patient + "'s claim " + approved.claimNo + ' is approved. Payment is on the way.', href: 'claims.html', at: '2 days ago' },
      { id: 'paid-' + paid.claimNo, icon: 'wallet', tone: 'success', title: 'Claim paid: ' + f.money(paid.paid),
        text: paid.claimNo + ' for ' + paid.patient + ' was paid to your account.', href: 'claims.html', at: f.date(paid.date) },
      { id: 'renew-phs', icon: 'calendar', tone: 'info', title: "Parents' cover renews in " + renewIn + ' days',
        text: 'Cover for Raza Hussain and Nasreen Raza renews on ' + f.date(phs.expiry) + '. HR will confirm the new period.', href: 'family.html', at: 'Reminder' },
      { id: 'checkup-2026', icon: 'heart', tone: '', title: 'Free annual health check',
        text: 'Your plan includes a free yearly check-up for you and your spouse. Book before 31 Dec.', href: 'hospitals.html?type=lab', at: 'Benefit' }
    ];
    const next = bookings().filter(b => new Date(b.at) >= new Date(Date.now() - 36e5)).sort((a, b) => a.at.localeCompare(b.at))[0];
    if (next) list.unshift({ id: 'book-' + next.id, icon: 'video', tone: 'info', title: 'Consultation with ' + next.doctor, text: f.datetime(next.at) + ' · for ' + next.patient, href: 'doctor.html', at: 'Upcoming' });
    return list;
  }

  /* ---------------- QR (uses assets/vendor/qrcode.js) ---------------- */
  function qrPayload(policy) { return 'CRESCENTCARE|' + policy.cardNo + '|' + M.profile.cnic + '|' + M.profile.name; }
  function qrSvg(text, cell) {
    if (!global.qrcode) return '<div class="small" style="color:#0f172a;padding:20px;text-align:center">QR unavailable</div>';
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: cell || 4, margin: 0, scalable: true });
  }
  function qrMatrix(text) {
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), m = [];
    for (let r = 0; r < n; r++) { m.push([]); for (let c = 0; c < n; c++) m[r].push(q.isDark(r, c)); }
    return m;
  }

  /* ---------------- Hospitals & labs (panel) ----------------
     Demo places in Karachi. Replace with your places API: each place needs
     id, name, type ('hospital' | 'lab'), area, lat, lng, cashless, hours ('24/7' or '08:00–22:00'), specialties[], phone, rating. */
  const HOSPITALS = [
    { id: 'h1', name: 'Greenview Medical Centre', type: 'hospital', area: 'Saddar', lat: 24.8559, lng: 67.0298, cashless: true, hours: '24/7', specialties: ['Emergency', 'General medicine', 'Surgery', 'Maternity'], phone: '021-35761234', rating: 4.6 },
    { id: 'h2', name: 'Lakeside General Hospital', type: 'hospital', area: 'DHA Phase 5', lat: 24.8002, lng: 67.0636, cashless: true, hours: '24/7', specialties: ['Emergency', 'Maternity', 'Orthopaedics', 'Cardiology'], phone: '021-37180000', rating: 4.7 },
    { id: 'h3', name: 'Crescent Heart Institute', type: 'hospital', area: 'PECHS', lat: 24.8691, lng: 67.0645, cashless: true, hours: '24/7', specialties: ['Cardiology', 'Emergency'], phone: '021-35881100', rating: 4.8 },
    { id: 'h4', name: 'Riverside Children Hospital', type: 'hospital', area: 'Gulshan-e-Iqbal', lat: 24.9166, lng: 67.0930, cashless: true, hours: '24/7', specialties: ['Paediatrics', 'Emergency'], phone: '021-37550990', rating: 4.5 },
    { id: 'h5', name: 'Metro Surgical Centre', type: 'hospital', area: 'Bahadurabad', lat: 24.8770, lng: 67.0680, cashless: true, hours: '08:00–22:00', specialties: ['Surgery', 'ENT', 'Orthopaedics'], phone: '021-35160022', rating: 4.3 },
    { id: 'h6', name: 'Al-Noor Eye Hospital', type: 'hospital', area: 'North Nazimabad', lat: 24.9390, lng: 67.0420, cashless: true, hours: '09:00–21:00', specialties: ['Eye care'], phone: '021-35311444', rating: 4.6 },
    { id: 'h7', name: 'Harbour View Medical', type: 'hospital', area: 'Korangi', lat: 24.8450, lng: 67.1330, cashless: false, hours: '24/7', specialties: ['General medicine', 'Emergency'], phone: '021-35420077', rating: 4.1 },
    { id: 'h8', name: 'Cantt Family Clinic', type: 'hospital', area: 'Cantonment', lat: 24.8620, lng: 67.0390, cashless: true, hours: '09:00–23:00', specialties: ['General medicine', 'Paediatrics', 'Dental'], phone: '021-36600311', rating: 4.4 },
    { id: 'h9', name: "Karsaz Women's Hospital", type: 'hospital', area: 'Karsaz', lat: 24.8689, lng: 67.0856, cashless: true, hours: '24/7', specialties: ['Maternity', 'Gynaecology'], phone: '021-37800451', rating: 4.5 },
    { id: 'l1', name: 'Northpoint Diagnostics', type: 'lab', area: 'Tariq Road', lat: 24.8741, lng: 67.0543, cashless: true, hours: '07:00–23:00', specialties: ['Lab tests', 'Radiology', 'Health check'], phone: '021-111-222-333', rating: 4.7 },
    { id: 'l2', name: 'City Lab Network', type: 'lab', area: 'Clifton', lat: 24.8200, lng: 67.0310, cashless: true, hours: '24/7', specialties: ['Lab tests', 'Home sampling', 'Health check'], phone: '021-111-555-777', rating: 4.5 },
    { id: 'l3', name: 'Bahria Health Diagnostics', type: 'lab', area: 'Bahria Town', lat: 25.0020, lng: 67.3110, cashless: false, hours: '08:00–20:00', specialties: ['Lab tests', 'Radiology'], phone: '021-37861010', rating: 4.2 }
  ];
  const HOME = { lat: 24.8575, lng: 67.0270, label: 'Your office, Saddar' };
  function isOpen(h, d) {
    if (h.hours === '24/7') return true;
    const m = h.hours.match(/(\d+):(\d+)–(\d+):(\d+)/); if (!m) return true;
    const now = (d || new Date()), mins = now.getHours() * 60 + now.getMinutes();
    return mins >= +m[1] * 60 + +m[2] && mins < +m[3] * 60 + +m[4];
  }
  function distanceKm(a, b) {
    const R = 6371, toR = x => x * Math.PI / 180;
    const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  /* ---------------- Doctors & bookings ---------------- */
  const DOCTORS = [
    { id: 'd1', name: 'Dr. Sadia Rehman', spec: 'General physician', years: 12, rating: 4.9, reviews: 1240, langs: 'Urdu, English', color: '#104D2B', online: true },
    { id: 'd2', name: 'Dr. Kamran Aziz', spec: 'Paediatrician', years: 15, rating: 4.8, reviews: 860, langs: 'Urdu, English, Punjabi', color: '#1B6B3A', online: true },
    { id: 'd3', name: 'Dr. Mehwish Tariq', spec: 'Gynaecologist', years: 10, rating: 4.9, reviews: 970, langs: 'Urdu, English', color: '#0B2B1B', online: false },
    { id: 'd4', name: 'Dr. Farhan Saleem', spec: 'Dermatologist', years: 8, rating: 4.7, reviews: 540, langs: 'Urdu, English', color: '#145A32', online: true },
    { id: 'd5', name: 'Dr. Rubina Shah', spec: 'Mental wellbeing', years: 14, rating: 4.9, reviews: 610, langs: 'Urdu, English', color: '#2F6B4F', online: false },
    { id: 'd6', name: 'Dr. Asim Javed', spec: 'Cardiologist', years: 18, rating: 4.8, reviews: 720, langs: 'Urdu, English', color: '#0F5C42', online: false }
  ];
  function bookings() { return CC.store.get(KBOOK, []); }
  function addBooking(b) { const l = bookings(); l.push(b); CC.store.set(KBOOK, l); }
  function cancelBooking(id) { CC.store.set(KBOOK, bookings().filter(b => b.id !== id)); }

  /* Mock video consultation screen (asks for the camera only if the user turns it on) */
  function startCall(doc) {
    const el = document.createElement('div');
    el.className = 'call-screen';
    el.innerHTML = '<div class="call-main"><div class="call-top"><span><span class="online-dot"></span>Secure consultation · end-to-end encrypted</span><span id="call-t">Connecting…</span></div>' +
      '<div class="call-doc"><div class="doc-photo" style="background:' + doc.color + '">' + f.initials(doc.name.replace('Dr. ', '')) + '</div><h2>' + doc.name + '</h2><div style="opacity:.7">' + doc.spec + '</div>' +
      '<div class="mt-16" id="call-status" style="opacity:.8"><span class="typing-dots"><span></span><span></span><span></span></span></div></div>' +
      '<div class="call-self" id="self">' + CC.icon('user', 'ic-lg') + '</div></div>' +
      '<div class="call-bar"><button class="call-btn" data-mic title="Mute">' + CC.icon('mic') + '</button>' +
      '<button class="call-btn off" data-cam title="Camera">' + CC.icon('video-off') + '</button>' +
      '<button class="call-btn" data-chat title="Chat">' + CC.icon('message') + '</button>' +
      '<button class="call-btn end" data-end title="End call">' + CC.icon('phone-off') + '</button></div>';
    document.body.appendChild(el);
    let secs = 0, stream = null, timer = null;
    setTimeout(() => {
      el.querySelector('#call-status').innerHTML = 'Connected';
      timer = setInterval(() => { secs++; el.querySelector('#call-t').textContent = String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0'); }, 1000);
    }, 2200);
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if ('mic' in b.dataset) { b.classList.toggle('off'); b.innerHTML = CC.icon(b.classList.contains('off') ? 'mic-off' : 'mic'); }
      if ('cam' in b.dataset) {
        if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; el.querySelector('#self').innerHTML = CC.icon('user', 'ic-lg'); b.classList.add('off'); b.innerHTML = CC.icon('video-off'); return; }
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          const v = document.createElement('video'); v.autoplay = true; v.muted = true; v.playsInline = true; v.srcObject = stream;
          const self = el.querySelector('#self'); self.innerHTML = ''; self.appendChild(v);
          b.classList.remove('off'); b.innerHTML = CC.icon('video');
        } catch (err) { CC.toast('Camera not available in this browser', 'info'); }
      }
      if ('chat' in b.dataset) CC.toast(doc.name + ': "Hello! Please describe your symptoms."', 'info');
      if ('end' in b.dataset) {
        clearInterval(timer); if (stream) stream.getTracks().forEach(t => t.stop());
        el.remove();
        CC.modal({ title: 'Consultation ended', body: '<div class="alert success">' + CC.icon('check-circle') + '<span>Your e-prescription and notes from ' + doc.name + ' will appear here and in your email within 10 minutes. No claim needed: Doctor Online is free under your plan.</span></div>' });
      }
    });
  }

  const Member = {
    data: M, STEPS, HOSPITALS, HOME, DOCTORS,
    init() {
      const user = CC.initShell({
        sideOrg: () => '<strong>' + f.esc(M.profile.name) + '</strong><span>' + f.esc(M.policies[0].category) + ' plan · Member ID ' + M.people.self.memberCode + '</span><span>' + f.esc(M.profile.employer) + '</span>',
        menuItems: () => '<a href="card.html">' + CC.icon('qr') + 'My digital card</a><a href="doctor.html">' + CC.icon('video') + 'Doctor Online</a>',
        notifications: alerts
      });
      return user;
    },
    policy(no) { return M.policies.find(p => p.no === no); },
    policyOptions(selected, includeAll) {
      return (includeAll ? '<option value="">All policies</option>' : '') +
        M.policies.map(p => '<option value="' + p.no + '"' + (p.no === selected ? ' selected' : '') + '>' + p.no + ' — ' + p.type + '</option>').join('');
    },
    submitted() { return CC.store.get(KEY, []).concat(M.submitted).sort((a, b) => b.date.localeCompare(a.date)); },
    addSubmitted(claim) { const list = CC.store.get(KEY, []); list.unshift(claim); CC.store.set(KEY, list); },
    totals() {
      let limit = 0, used = 0;
      const byPolicy = M.policies.map(p => {
        const l = p.sharedLimit ? p.limit : p.limit * p.members.length;
        const u = M.utilisation(p);
        limit += l; used += u;
        return { policy: p, limit: l, used: u, balance: l - u };
      });
      return { limit, used, balance: limit - used, byPolicy };
    },
    personCover(key) {
      // remaining cover for one person across their policies
      return M.policies.filter(p => p.members.includes(key)).map(p => {
        const used = M.utilisation(p, key);
        const limit = p.sharedLimit ? p.limit : p.limit;
        const familyUsed = p.sharedLimit ? M.utilisation(p) : used;
        return { policy: p, used, limit, left: Math.max(0, limit - familyUsed), shared: p.sharedLimit };
      });
    },
    /* one rule for "how much cover is left" colors, used by the dashboard and the family hub */
    coverTone: pct => pct < 30 ? 'danger' : pct < 60 ? 'warning' : 'success',
    alerts, track, trackerHtml, qrPayload, qrSvg, qrMatrix, isOpen, distanceKm, bookings, addBooking, cancelBooking, startCall, opdUse
  };
  global.Member = Member;
})(window);
