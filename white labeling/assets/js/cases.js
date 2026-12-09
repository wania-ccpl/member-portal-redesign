/* ==========================================================================
   Unified case timeline + omnichannel alerts (demo)
   - Cases: one consistent timeline for every claim, pre-authorization and bill, per portal.
   - Notify: alert preferences (in-app, SMS, WhatsApp, email) and message previews.
   Data comes from each portal's existing seeded data. To go live, replace build*() with
   calls to a shared case API and replace Notify.deliver() with your SMS / WhatsApp / email provider.
   ========================================================================== */
(function (global) {
  'use strict';
  if (global.__ccCases) return;
  global.__ccCases = true;
  const f = CC.fmt, ic = CC.icon, esc = f.esc;
  const portalKey = () => document.body.dataset.portal;

  /* ---------------- Notify: channels, topics, preferences ---------------- */
  const CHANNELS = [['inapp', 'In-app', 'bell'], ['sms', 'SMS', 'phone'], ['whatsapp', 'WhatsApp', 'message'], ['email', 'Email', 'mail']];
  const TOPICS = [
    ['claim', 'Case updates', 'A claim, approval or bill moves to its next step'],
    ['payment', 'Payments', 'Money is sent or received'],
    ['action', 'Action needed', 'Missing documents or a decision is waiting'],
    ['care', 'Care reminders', 'Check-ups, renewals and wellbeing nudges'],
    ['brief', 'Executive briefings', 'Scheduled summaries for leaders']
  ];
  const DEFAULTS = {
    claim: { inapp: 1, email: 1 }, payment: { inapp: 1, sms: 1, email: 1 }, action: { inapp: 1, sms: 1, whatsapp: 1 },
    care: { inapp: 1 }, brief: { email: 1 }
  };
  const prefKey = p => 'cc.alert.prefs.' + p, histKey = p => 'cc.alert.sent.' + p;
  const Notify = {
    CHANNELS, TOPICS,
    prefs(p) {
      const saved = CC.store.get(prefKey(p || portalKey()), null);
      if (saved) return saved;
      const o = {}; TOPICS.forEach(t => { o[t[0]] = Object.assign({}, DEFAULTS[t[0]]); }); return o;
    },
    set(p, topic, ch, on) {
      const o = Notify.prefs(p); o[topic] = o[topic] || {}; o[topic][ch] = on ? 1 : 0; CC.store.set(prefKey(p), o);
    },
    history(p) { return CC.store.get(histKey(p || portalKey()), []); },
    /* In production this hands the message to your messaging provider. Here it shows a preview. */
    deliver(p, topic, msg) {
      const on = CHANNELS.filter(c => (Notify.prefs(p)[topic] || {})[c[0]]);
      const sent = on.map(c => ({ ch: c[0], at: new Date().toISOString(), title: msg.title, text: msg.text, topic }));
      CC.store.set(histKey(p), sent.concat(Notify.history(p)).slice(0, 30));
      return sent;
    },
    send(p, topic, msg) {
      p = p || portalKey();
      const sent = Notify.deliver(p, topic, msg);
      if (!sent.length) { CC.toast('Update saved. All channels are off for "' + (TOPICS.find(t => t[0] === topic) || [0, topic])[1] + '".', 'info'); return sent; }
      let stack = document.querySelector('.msg-stack');
      if (!stack) { stack = document.createElement('div'); stack.className = 'msg-stack'; stack.setAttribute('aria-live', 'polite'); document.body.appendChild(stack); }
      sent.filter(s => s.ch !== 'inapp').concat(sent.filter(s => s.ch === 'inapp')).forEach((s, i) => {
        const meta = CHANNELS.find(c => c[0] === s.ch);
        const el = document.createElement('div');
        el.className = 'msg msg-' + s.ch; el.style.animationDelay = (i * 120) + 'ms';
        el.innerHTML = '<span class="msg-ic">' + ic(meta[2], 'ic-sm') + '</span><div><div class="msg-head"><strong>' + meta[1] + '</strong><span>now</span></div>' +
          '<div class="msg-title">' + esc(s.title) + '</div><div class="msg-text">' + esc(s.text) + '</div></div>';
        stack.appendChild(el);
        setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 7000 + i * 600);
      });
      return sent;
    },
    openPrefs(p) {
      p = p || portalKey();
      const drawAll = () => {
        const pr = Notify.prefs(p);
        return '<p class="muted small" style="margin-top:0">Choose how you hear about each kind of update. This is a preview: no real messages are sent until your SMS, WhatsApp and email services are connected.</p>' +
          '<div class="table-wrap"><table class="table pref-table"><thead><tr><th>What</th>' + CHANNELS.map(c => '<th class="center">' + ic(c[2], 'ic-sm') + '<span>' + c[1] + '</span></th>').join('') + '</tr></thead><tbody>' +
          TOPICS.map(t => '<tr><td><strong>' + t[1] + '</strong><div class="small muted">' + t[2] + '</div></td>' +
            CHANNELS.map(c => '<td class="center"><label class="switch"><input type="checkbox" data-t="' + t[0] + '" data-c="' + c[0] + '" ' + ((pr[t[0]] || {})[c[0]] ? 'checked' : '') +
              ' aria-label="' + t[1] + ' by ' + c[1] + '"><span></span></label></td>').join('') + '</tr>').join('') + '</tbody></table></div>' +
          '<div class="pref-acc">' + TOPICS.map(t => '<details><summary><span>' + t[1] + '<small>' + t[2] + '</small></span></summary>' +
            CHANNELS.map(c => '<div class="pa-row"><span>' + ic(c[2], 'ic-sm') + ' ' + c[1] + '</span><label class="switch"><input type="checkbox" data-t="' + t[0] + '" data-c="' + c[0] + '" ' + ((pr[t[0]] || {})[c[0]] ? 'checked' : '') +
              ' aria-label="' + t[1] + ' by ' + c[1] + ' (list)"><span></span></label></div>').join('') + '</details>').join('') + '</div>';
      };
      // exactly one layout is rendered per breakpoint: the switch matrix on wide screens, an accordion on narrow ones
      const narrowQ = window.matchMedia('(max-width: 900px)');
      const draw = () => {
        const h = drawAll();
        return narrowQ.matches ? h.replace(/<div class="table-wrap"><table class="table pref-table">[\s\S]*?<\/table><\/div>/, '') : h.replace(/<div class="pref-acc">[\s\S]*$/, '');
      };
      const redraw = () => m.setBody(draw());
      narrowQ.addEventListener('change', redraw);
      const m = CC.modal({
        onClose: () => narrowQ.removeEventListener('change', redraw),
        title: 'Alert preferences', subtitle: 'Pick the channels for each update', size: 'lg', body: draw(),
        actions: [
          { label: ic('send', 'ic-sm') + 'Send a test message', onClick: () => Notify.send(p, 'claim', { title: 'Test message', text: 'This is how your updates will look on each channel.' }) },
          { label: 'Done', cls: 'primary', onClick: mm => mm.close() }
        ]
      });
      m.body.addEventListener('change', e => {
        const i = e.target.closest('input[data-t]');
        if (!i) return;
        Notify.set(p, i.dataset.t, i.dataset.c, i.checked);
        m.body.querySelectorAll('input[data-t="' + i.dataset.t + '"][data-c="' + i.dataset.c + '"]').forEach(x => { x.checked = i.checked; }); // keep table and list in sync
      });
    }
  };

  /* ---------------- Cases: build a consistent shape from each portal's data ---------------- */
  const DAY = 864e5;
  const addDays = (iso, n) => new Date(new Date(iso).getTime() + n * DAY).toISOString();
  const extraKey = p => 'cc.cases.extra.' + p;
  const clampNow = iso => { const cap = new Date(Date.now() - 6 * 36e5); return new Date(iso) > cap ? cap.toISOString() : iso; }; // seeded history always sits before simulated updates

  function makeCase(o) {
    // o: id, kind, title, sub, amount, date, steps[], actors[], details[], base (stage index), state ('progress'|'action'|'done'|'rejected'), offsets[]
    const extra = CC.store.get(extraKey(o.portal), {})[o.id] || 0;
    const last = o.steps.length - 1;
    let stage = o.base, state = o.state;
    const events = [];
    const upTo = o.state === 'rejected' ? Math.min(o.base, last) : Math.min(o.base, last);
    for (let i = 0; i <= upTo; i++) {
      events.push({ at: clampNow(addDays(o.date, (o.offsets || [0, 1, 3, 6, 8])[i] || i)), label: o.steps[i], actor: o.actors[i], detail: o.details[i] || '' });
    }
    if (state === 'rejected') events.push({ at: clampNow(addDays(o.date, (o.offsets || [0, 1, 3, 6, 8])[upTo] + 1)), label: 'Rejected', actor: o.actors[Math.min(upTo, o.actors.length - 1)], detail: o.rejectNote || 'The insurer could not approve this case.' });
    if (state === 'action') events.push({ at: clampNow(addDays(o.date, (o.offsets || [0, 1, 3, 6, 8])[upTo] + 1)), label: 'More information needed', actor: o.actors[Math.min(upTo, o.actors.length - 1)], detail: o.actionNote || 'A document is missing or unclear.' });
    // demo: simulated progress saved in this browser
    for (let n = 0; n < extra && state !== 'done' && state !== 'rejected'; n++) {
      if (state === 'action') { state = 'progress'; events.push({ at: new Date(Date.now() - (extra - n) * 60000).toISOString(), label: 'Information received', actor: o.actors[0], detail: 'Thank you. The case is back in review.' }); continue; }
      if (stage >= last) break;
      stage++; events.push({ at: new Date(Date.now() - (extra - n) * 60000).toISOString(), label: o.steps[stage], actor: o.actors[stage], detail: o.details[stage] || '' });
      if (stage >= last) state = 'done';
    }
    return Object.assign({}, o, { stage, state, events, canAdvance: state !== 'done' && state !== 'rejected' });
  }

  function buildMember() {
    const M = Member.data;
    const steps = ['Submitted', 'Documents checked', 'Approved', 'Paid to your account'], actors = ['You', 'Claims team', 'Insurer', 'Finance team'];
    const out = [];
    Member.submitted().forEach(c => {
      const tr = Member.track(c), docs = (c.docs || []).length;
      out.push(makeCase({ portal: 'member', id: c.ref, kind: 'Claim', title: c.ref, sub: 'Reimbursement claim', who: 'Your submission', amount: c.amount, date: c.date, steps, actors,
        details: ['Received with ' + docs + ' document(s).', 'All documents look complete.', 'Approved for ' + f.money(c.amount) + '.', f.money(c.amount) + ' sent to your account.'],
        base: Math.max(0, tr.stage), state: 'progress' }));
    });
    M.processed.forEach(c => {
      const paid = c.status === 'Paid', rej = c.status === 'Rejected';
      out.push(makeCase({ portal: 'member', id: c.claimNo, kind: 'Claim', title: c.claimNo, sub: c.patient + ' · ' + c.serviceCode, who: c.provider, amount: c.payable || c.amount, date: c.date + 'T09:00:00', steps, actors,
        details: ['Claim received from ' + c.provider + '.', 'All documents look complete.', 'Approved for ' + f.money(c.payable || c.amount) + '.', f.money(c.paid || c.amount) + ' sent to your account.'],
        base: rej ? 1 : paid ? 3 : 2, state: rej ? 'rejected' : paid ? 'done' : 'progress', rejectNote: 'This service is not covered under the policy.' }));
    });
    return out.sort((a, b) => b.date.localeCompare(a.date));
  }

  function buildProvider() {
    const D = MOCK.provider, out = [];
    const paSteps = ['Requested', 'Under review', 'Decision'], paActors = ['Your desk', 'Insurer medical team', 'Insurer'];
    D.approvals.forEach(a => {
      const st = a.status;
      out.push(makeCase({ portal: 'provider', id: a.id, kind: 'Pre-auth', title: a.id, sub: a.patient + ' · ' + a.diagnosis, who: a.patient, amount: a.expectedCost, date: a.createdAt, steps: paSteps, actors: paActors,
        details: ['Pre-authorization request sent for ' + a.diagnosis + '.', 'Medical team is reviewing the request.', 'Approved. You can admit the patient.'],
        base: st === 'Approved' ? 2 : st === 'Rejected' ? 1 : 1, state: st === 'Approved' ? 'done' : st === 'Rejected' ? 'rejected' : st === 'Requirement' ? 'action' : 'progress',
        offsets: [0, 1, 2], actionNote: 'The insurer asked for a clinical document.', rejectNote: 'The procedure is not covered or the limit is reached.' }));
    });
    const bSteps = ['Submitted', 'Under review', 'Approved', 'Paid'], bActors = ['Your desk', 'Insurer claims team', 'Insurer', 'Finance team'];
    D.bills.forEach(b => {
      const st = b.status;
      out.push(makeCase({ portal: 'provider', id: b.claimNo, kind: 'Bill', title: b.claimNo, sub: b.patient + ' · ' + b.diagnosis, who: b.patient, amount: b.amount, date: b.submittedOn, steps: bSteps, actors: bActors,
        details: ['Bill submitted by ' + b.submittedBy + '.', 'Claims team is checking the bill.', 'Approved for payment.', 'Payment sent to your hospital account.'],
        base: st === 'Paid' ? 3 : 1, state: st === 'Paid' ? 'done' : st === 'Rejected' ? 'rejected' : st === 'Requirement' ? 'action' : 'progress',
        actionNote: 'The insurer needs a missing document before approving.', rejectNote: 'The bill did not match the approved treatment.' }));
    });
    return out.sort((a, b) => b.date.localeCompare(a.date));
  }

  function buildPartner(user) {
    const steps = ['Received', 'In review', 'Approved', 'In payment', 'Paid'], actors = ['Claims department', 'Reviewer', 'Approver', 'Finance', 'Finance'];
    const stage = { pending_review: 1, pending_approval: 1, bridge_funding: 1, approved: 2, in_payment: 3, paid: 4, returned: 1 };
    return PStore.claimsOf(user.partner).filter(c => PStore.isLatest(c) && c.status !== 'cancelled' && c.status !== 'superseded').map(c => {
      const base = stage[c.status] === undefined ? 1 : stage[c.status];
      const o = makeCase({ portal: 'partner', id: c.key, kind: c.type === 'cashless' ? 'Cashless' : 'Reimbursement', title: c.id, sub: c.member + ' · ' + c.payee, who: c.client, amount: c.approved, date: c.received, steps, actors,
        details: [], base, state: c.status === 'paid' ? 'done' : c.status === 'returned' ? 'action' : 'progress', actionNote: 'Sent back to the claims department.', href: 'claim.html?key=' + encodeURIComponent(c.key) });
      // use the real audit timeline for this claim
      o.events = c.timeline.map(t => ({ at: t.at, label: t.event, actor: t.by, detail: t.note || '' }));
      const extra = CC.store.get(extraKey('partner'), {})[c.key] || 0;
      let st = base, state = o.state;
      for (let n = 0; n < extra && state !== 'done'; n++) {
        if (st >= steps.length - 1) break; st++;
        o.events.push({ at: new Date(Date.now() - (extra - n) * 60000).toISOString(), label: steps[st], actor: actors[st], detail: 'Demo update' });
        if (st >= steps.length - 1) state = 'done';
      }
      o.stage = st; o.state = state; o.canAdvance = state !== 'done';
      return o;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }

  const Cases = {
    all(user) { const p = portalKey(); return p === 'member' ? buildMember() : p === 'provider' ? buildProvider() : p === 'partner' ? buildPartner(user) : []; },
    advance(c) {
      const p = c.portal, all = CC.store.get(extraKey(p), {}); all[c.id] = (all[c.id] || 0) + 1; CC.store.set(extraKey(p), all);
    },
    timelineHtml(c) {
      const evs = c.events.slice().sort((a, b) => b.at.localeCompare(a.at));
      return '<ol class="vtl">' + evs.map((e, i) => {
        const tone = /reject/i.test(e.label) ? 'bad' : /need|return/i.test(e.label) ? 'warn' : i === 0 ? 'now' : 'done';
        return '<li class="vtl-item ' + tone + '"><span class="vtl-dot">' + (tone === 'done' ? ic('check', 'ic-sm') : tone === 'bad' ? ic('x', 'ic-sm') : tone === 'warn' ? ic('alert', 'ic-sm') : '') + '</span>' +
          '<div class="vtl-body"><div class="vtl-head"><strong>' + esc(e.label) + '</strong><time class="small muted">' + f.datetime(e.at) + '</time></div>' +
          '<div class="small muted">' + esc(e.actor || '') + (e.detail ? ' · ' + esc(e.detail) : '') + '</div></div></li>';
      }).join('') + '</ol>';
    },
    stateBadge(c) {
      return c.state === 'done' ? CC.badge('Complete', 'success') : c.state === 'rejected' ? CC.badge('Rejected', 'danger') : c.state === 'action' ? CC.badge('Action needed', 'warning') : CC.badge('In progress', 'info');
    },
    stepper(c) {
      return '<div class="tracker"><div class="track-steps" style="grid-template-columns:repeat(' + c.steps.length + ',1fr)">' + c.steps.map((s, i) => {
        const cls = c.state === 'done' || i < c.stage ? 'done' : i === c.stage ? (c.state === 'rejected' ? 'bad' : 'now') : '';
        return '<div class="track-step ' + cls + '"><span class="dot">' + (cls === 'done' ? ic('check') : '') + '</span>' + esc(s) + '</div>';
      }).join('') + '</div></div>';
    },

    /* the page: filter chips + case list + detail */
    mount(host, user) {
      const p = portalKey();
      let list = Cases.all(user), filter = 'all', q = '', sel = list[0] ? list[0].id : null;
      const counts = () => ({ all: list.length, progress: list.filter(c => c.state === 'progress').length, action: list.filter(c => c.state === 'action').length, done: list.filter(c => c.state === 'done' || c.state === 'rejected').length });
      host.innerHTML =
        '<div class="page-head"><div><p>Every claim, approval and bill on one timeline, with the same story for everyone involved.</p></div>' +
        '<div class="row"><button class="btn" id="open-prefs">' + ic('bell', 'ic-sm') + 'Alert preferences</button></div></div>' +
        '<div class="case-layout" data-view="list"><section class="card case-list-card"><div class="case-tools"><div class="input-group grow">' + ic('search') + '<input class="input" id="cq" placeholder="Search cases" aria-label="Search cases"></div>' +
        '<div class="chips" id="cf" role="group" aria-label="Filter cases"></div></div><div class="case-list" id="cl"></div></section>' +
        '<section class="card case-detail" id="cd" aria-live="polite"></section></div>' +
        '<div class="card mt-16"><div class="card-head"><div><h3>Recent messages</h3><p>What was sent to you on each channel (preview)</p></div></div><div class="card-body" id="hist"></div></div>';
      const drawFilters = () => {
        const c = counts();
        CC.$('#cf').innerHTML = [['all', 'All'], ['progress', 'In progress'], ['action', 'Action needed'], ['done', 'Closed']].map(x =>
          '<button class="chip' + (filter === x[0] ? ' on' : '') + '" data-f="' + x[0] + '">' + x[1] + ' <span class="tab-count">' + c[x[0]] + '</span></button>').join('');
      };
      const visible = () => list.filter(c => (filter === 'all' || (filter === 'done' ? (c.state === 'done' || c.state === 'rejected') : c.state === filter)) &&
        (!q || (c.title + ' ' + c.sub + ' ' + (c.who || '')).toLowerCase().includes(q)));
      const drawList = () => {
        const v = visible();
        CC.$('#cl').innerHTML = v.length ? v.map(c => {
          const pct = c.state === 'done' ? 100 : Math.round(c.stage / (c.steps.length - 1) * 100);
          return '<button class="case-item' + (c.id === sel ? ' active' : '') + '" data-id="' + esc(c.id) + '"><div class="ci-top"><strong>' + esc(c.title) + '</strong>' + Cases.stateBadge(c) + '</div>' +
            '<div class="small muted">' + esc(c.sub) + '</div><div class="ci-meta"><span>' + f.money(c.amount) + '</span><span class="muted small">' + esc(c.kind) + '</span></div>' +
            '<div class="ci-bar"><i style="width:' + pct + '%"></i></div></button>';
        }).join('') : '<div class="empty-state">' + ic('inbox') + '<div>No cases match</div></div>';
      };
      const drawDetail = () => {
        const c = list.find(x => x.id === sel), el = CC.$('#cd');
        if (!c) { el.innerHTML = '<div class="empty-state">' + ic('clock') + '<div>Pick a case to see its timeline</div></div>'; return; }
        el.innerHTML = '<div class="card-head"><div><button type="button" class="btn sm ghost cd-back">' + ic('arrow-left', 'ic-sm') + 'All cases</button><div class="small muted">' + esc(c.kind) + '</div><h2>' + esc(c.title) + '</h2><p>' + esc(c.sub) + '</p></div><div class="cd-amount"><b>' + f.money(c.amount) + '</b>' + Cases.stateBadge(c) + '</div></div>' +
          '<div class="card-body">' + Cases.stepper(c) +
          (c.state === 'action' ? '<div class="alert warning mt-16">' + ic('alert-triangle') + '<span><strong>Action needed.</strong> ' + esc(c.actionNote || 'More information is needed to continue.') + '</span></div>' : '') +
          '<div class="row between mt-16"><h3>Timeline</h3><div class="row">' + (c.href ? '<a class="btn sm" href="' + c.href + '">Open claim</a>' : '') +
          (c.canAdvance ? '<button class="btn sm soft" id="adv" title="Demo only">' + ic('zap', 'ic-sm') + (c.state === 'action' ? 'Simulate: info received' : 'Simulate next update') + '</button>' : '') + '</div></div>' +
          '<div class="mt-8">' + Cases.timelineHtml(c) + '</div></div>';
        const adv = CC.$('#adv');
        if (adv) adv.onclick = () => {
          Cases.advance(c); list = Cases.all(user); const n = list.find(x => x.id === c.id);
          const last = n.events.slice().sort((a, b) => b.at.localeCompare(a.at))[0];
          const topic = /paid|payment sent|in payment/i.test(last.label) ? 'payment' : /need|return/i.test(last.label) ? 'action' : 'claim';
          Notify.send(p, topic, { title: n.title + ': ' + last.label, text: (last.detail || 'Your case has a new update.') + ' ' + f.money(n.amount) });
          drawFilters(); drawList(); drawDetail(); drawHist();
        };
      };
      const drawHist = () => {
        const h = Notify.history(p).slice(0, 8);
        CC.$('#hist').innerHTML = h.length ? '<ul class="list-plain">' + h.map(m => { const ch = CHANNELS.find(c => c[0] === m.ch); return '<li><span class="row" style="gap:10px;flex-wrap:nowrap"><span class="msg-ic sm">' + ic(ch[2], 'ic-sm') + '</span><span><strong>' + esc(m.title) + '</strong><div class="small muted">' + esc(m.text) + '</div></span></span><span class="small muted nowrap">' + ch[1] + ' · ' + f.datetime(m.at) + '</span></li>'; }).join('') + '</ul>'
          : '<div class="muted small">Nothing yet. Use "Simulate next update" on a case to see how alerts reach you.</div>';
      };
      host.addEventListener('click', e => {
        const chip = e.target.closest('[data-f]'); if (chip) { filter = chip.dataset.f; drawFilters(); drawList(); return; }
        if (e.target.closest('.cd-back')) { CC.$('.case-layout').dataset.view = 'list'; return; }
        const it = e.target.closest('.case-item'); if (it) { sel = it.dataset.id; drawList(); drawDetail(); CC.$('.case-layout').dataset.view = 'detail'; if (window.innerWidth < 900) window.scrollTo({ top: 0, behavior: 'smooth' }); }
        if (e.target.closest('#open-prefs')) Notify.openPrefs(p);
      });
      host.addEventListener('input', e => { if (e.target.id === 'cq') { q = e.target.value.toLowerCase(); drawList(); } });
      drawFilters(); drawList(); drawDetail(); drawHist();
    }
  };

  /* account menu: Alert preferences on every page of every portal */
  function addMenuItem() {
    const menu = document.getElementById('account-menu');
    if (!menu || menu.querySelector('[data-alert-prefs]')) return;
    const b = document.createElement('button');
    b.className = 'menu-item'; b.setAttribute('data-alert-prefs', ''); b.innerHTML = ic('bell') + 'Alert preferences';
    b.addEventListener('click', () => { menu.classList.remove('open'); Notify.openPrefs(portalKey()); });
    const logout = menu.querySelector('[data-logout]');
    menu.insertBefore(b, logout);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addMenuItem); else addMenuItem();
  setTimeout(addMenuItem, 400);

  global.Notify = Notify; global.Cases = Cases; CC.Notify = Notify; CC.Cases = Cases;
})(window);
