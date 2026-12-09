/* Provider portal helpers: shell, shared lists, local persistence of new requests */
(function (global) {
  'use strict';
  const D = MOCK.provider;
  const KA = 'cc.provider.approvals', KB = 'cc.provider.bills';
  const OUTSTANDING = ['Valid Claim', 'Requirement', 'Pre-Authorization'];

  global.Provider = {
    data: D, OUTSTANDING,
    init() {
      return CC.initShell({
        sideOrg: u => '<strong>' + CC.fmt.esc(D.hospital.name) + '</strong><span>' + CC.fmt.esc(D.hospital.address) + '</span>' + (u && u.title ? '<span class="role">' + CC.fmt.esc(u.title) + '</span>' : ''),
      });
    },
    approvals() { return CC.store.get(KA, []).concat(D.approvals); },
    addApproval(a) { const l = CC.store.get(KA, []); l.unshift(a); CC.store.set(KA, l); },
    bills() { return CC.store.get(KB, []).concat(D.bills); },
    addBill(b) { const l = CC.store.get(KB, []); l.unshift(b); CC.store.set(KB, l); },
    /* Shared claim-details pop-up (Reports + Bills) */
    claimModal(c) {
      const f = CC.fmt;
      CC.modal({
        title: 'Claim ' + c.claimNo + ' ' + CC.badge(c.status), size: 'lg',
        body: `<div class="kv">
          <div><span>Patient</span><strong>${f.esc(c.patientName)} <span class="badge plain">${c.relation}</span></strong></div>
          <div><span>Insured name</span><strong>${f.esc(c.insuredName)}</strong></div><div><span>Insured ID</span><strong class="mono">${c.insuredId}</strong></div>
          <div><span>Treatment period</span><strong>${f.date(c.from)} – ${f.date(c.to)}</strong></div>
          <div><span>Provider</span><strong>${f.esc(D.hospital.name)}</strong></div><div><span>Policy number</span><strong class="mono">${c.policyNo}</strong></div>
          <div><span>Service code</span><strong>${c.serviceCode}</strong></div><div><span>Diagnosis</span><strong>${c.diagnosis}</strong></div>
          <div><span>Claim amount</span><strong>${f.money(c.amount)}</strong></div><div><span>Paid amount</span><strong>${f.money(c.paid)}</strong></div>
          <div><span>Claim paid date</span><strong>${c.paidDate ? f.date(c.paidDate) : 'N/A'}</strong></div></div>`
      });
    },
    /* ---------- Scan the member's digital card (QR) → instant eligibility ----------
       Uses the camera + the browser's BarcodeDetector where available; otherwise a photo
       upload, typing the card number, or the demo card. */
    lookupCard(cardNo) {
      const p = D.directory.find(x => x.cards.some(c => c.no === cardNo));
      if (!p) return null;
      const card = p.cards.find(c => c.no === cardNo);
      // limits for the demo member come from the member portal data
      const M = MOCK.member;
      const mp = M.policies.find(x => x.cardNo === cardNo);
      const people = card.patients.map(([name, rel]) => {
        const key = Object.keys(M.people).find(k => M.people[k].name === name);
        let left = null, limit = null;
        if (mp && key) { limit = mp.limit; left = mp.limit - (mp.sharedLimit ? M.utilisation(mp) : M.utilisation(mp, key)); }
        return { name, rel, left, limit };
      });
      return { person: p, card, people, policy: mp };
    },
    scanCard(onPick) {
      const f = CC.fmt;
      const hasDetector = 'BarcodeDetector' in window;
      let stream = null, timer = null;
      const m = CC.modal({
        title: CC.icon('qr') + ' Scan member card', size: 'lg', onClose: stop,
        body: `<div class="grid g-2">
            <div><div class="scanner" id="sc"><div>${CC.icon('camera', 'ic-lg')}<div class="small mt-8">Camera is off</div></div></div>
              <div class="row mt-8"><button class="btn sm primary" id="sc-cam">${CC.icon('camera', 'ic-sm')}Start camera</button>
              <label class="btn sm">${CC.icon('upload', 'ic-sm')}Upload photo<input type="file" accept="image/*" id="sc-file" hidden></label></div>
              ${hasDetector ? '' : '<p class="small muted mt-8">This browser cannot read QR codes from the camera. Use the card number or the demo card instead.</p>'}</div>
            <div><div class="field"><label>Or type the card number</label><div class="row" style="flex-wrap:nowrap"><input class="input" id="sc-no" placeholder="HC-HOS-104201"><button class="btn" id="sc-go">Check</button></div></div>
              <button class="btn soft block mt-16" id="sc-demo">${CC.icon('zap', 'ic-sm')}Use demo card (Ahmed Raza)</button>
              <div class="mt-16" id="sc-res"></div></div></div>`,
        actions: [{ label: 'Close' }]
      });
      function stop() { if (timer) clearInterval(timer); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; }
      function parse(text) {
        const parts = String(text).split('|');
        return parts[0] === 'CRESCENTCARE' ? parts[1] : String(text).trim().toUpperCase();
      }
      function show(cardNo) {
        stop();
        const r = Provider.lookupCard(cardNo), box = CC.$('#sc-res', m.el);
        if (!r) { box.innerHTML = '<div class="alert danger">' + CC.icon('x-circle') + '<span>No active cover found for ' + f.esc(cardNo) + '.</span></div>'; return; }
        box.innerHTML = `<div class="elig ok"><div class="row between"><strong>${CC.icon('check-circle', 'ic-sm')} Cover active</strong>${CC.badge(r.card.type, 'success')}</div>
          <div class="small mt-8">${f.esc(r.person.employee)} · ${f.esc(r.person.employer)}<br>Card ${r.card.no} · Policy ${r.card.policy}${r.policy ? ' · valid until ' + f.date(r.policy.expiry) : ''}</div></div>
          <div class="section-title mt-16">Covered on this card</div>
          <ul class="list-plain">${r.people.map(p => `<li><span>${f.esc(p.name)} <span class="badge plain">${p.rel}</span></span><span class="small">${p.left !== null ? '<strong>' + f.money(p.left) + '</strong> left' : 'Within policy limit'}</span></li>`).join('')}</ul>
          ${r.policy && r.policy.benefits.room ? '<div class="small muted mt-8">Room entitlement: ' + r.policy.benefits.room + '</div>' : ''}
          <button class="btn primary block mt-16" id="sc-use">${CC.icon('clipboard', 'ic-sm')}Start approval request</button>`;
        CC.$('#sc-use', m.el).addEventListener('click', () => { m.close(); onPick ? onPick(r) : (location.href = 'approval.html?card=' + encodeURIComponent(r.card.no)); });
        CC.toast('Card verified: ' + r.person.employee);
      }
      CC.$('#sc-go', m.el).addEventListener('click', () => show(parse(CC.$('#sc-no', m.el).value)));
      CC.$('#sc-no', m.el).addEventListener('keydown', e => { if (e.key === 'Enter') show(parse(e.target.value)); });
      CC.$('#sc-demo', m.el).addEventListener('click', () => {
        const box = CC.$('#sc', m.el);
        box.innerHTML = '<div class="frame"></div><div class="scan-line"></div><div style="position:relative;z-index:1" class="small">Scanning…</div>';
        setTimeout(() => show('HC-HOS-104201'), 1300);
      });
      CC.$('#sc-file', m.el).addEventListener('change', async e => {
        const file = e.target.files[0]; if (!file) return;
        if (!hasDetector) { CC.toast('This browser cannot read the QR from a photo. Type the card number instead.', 'info'); return; }
        try {
          const codes = await new BarcodeDetector({ formats: ['qr_code'] }).detect(await createImageBitmap(file));
          if (codes.length) show(parse(codes[0].rawValue)); else CC.toast('No QR code found in the photo', 'error');
        } catch (err) { CC.toast('Could not read the photo', 'error'); }
      });
      CC.$('#sc-cam', m.el).addEventListener('click', async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          const v = document.createElement('video'); v.autoplay = true; v.muted = true; v.playsInline = true; v.srcObject = stream;
          const box = CC.$('#sc', m.el); box.innerHTML = ''; box.append(v); box.insertAdjacentHTML('beforeend', '<div class="frame"></div><div class="scan-line"></div>');
          if (hasDetector) {
            const det = new BarcodeDetector({ formats: ['qr_code'] });
            timer = setInterval(async () => { try { const c = await det.detect(v); if (c.length) show(parse(c[0].rawValue)); } catch (err) { /* keep trying */ } }, 400);
          }
        } catch (err) { CC.toast('Camera not available. Use the card number or the demo card.', 'info'); }
      });
    },

    /* "12345-1234567-1" auto-dash formatting for national ID inputs */
    cnicMask(input) {
      input.addEventListener('input', () => {
        const d = input.value.replace(/\D/g, '').slice(0, 13);
        input.value = d.length > 12 ? d.slice(0, 5) + '-' + d.slice(5, 12) + '-' + d.slice(12) : d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
      });
    }
  };
})(window);
