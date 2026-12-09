/* ==========================================================================
   Automated executive briefings (demo)
   Builds a short, role-specific briefing from the numbers already in the portal:
     HR      -> HR.insights() + Wellness.cohort()
     Partner -> PStore pool figures, forecast, pipeline and fraud flags
   Subscription settings and sent briefings are stored in this browser.
   To go live: run build() on a schedule on your server and send the result with your email service.
   The wording below is rule-based; the same numbers can be passed to an LLM to phrase it.
   ========================================================================== */
(function (global) {
  'use strict';
  if (global.Briefings) return;
  const f = CC.fmt, ic = CC.icon, esc = f.esc;
  const portalKey = () => document.body.dataset.portal;
  const setKey = p => 'cc.brief.settings.' + p, histKey = p => 'cc.brief.hist.' + p;
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const SECTIONS = { hr: [['kpis', 'Key figures'], ['changes', 'What changed'], ['watch', 'Watch list'], ['wellbeing', 'Wellbeing'], ['decisions', 'Decisions for you']],
    partner: [['kpis', 'Key figures'], ['changes', 'What changed'], ['watch', 'Watch list'], ['decisions', 'Decisions for you']] };

  function settings(p) {
    return Object.assign({ on: true, freq: 'weekly', day: 'Monday', time: '08:00', recipients: '', email: true, whatsapp: false, inapp: true,
      sections: { kpis: true, changes: true, watch: true, wellbeing: true, decisions: true } }, CC.store.get(setKey(p), {}));
  }
  const saveSettings = (p, s) => CC.store.set(setKey(p), s);
  const history = p => CC.store.get(histKey(p), []);

  /* ---------------- Content ---------------- */
  function buildHR() {
    const I = HR.insights(), a = HR.agg(HR.data.claims), co = Wellness.cohort(HR.data);
    const lives = co.lives;
    const stale = I.stale.length, near = I.near.length;
    return {
      title: 'Health programme briefing', who: HR.data.company ? HR.data.company.name : 'Your company',
      headline: I.headline,
      kpis: [
        { label: 'People covered', value: f.num(lives) },
        { label: 'Premium', value: f.compact(I.premium) },
        { label: 'Claims payable', value: f.compact(a.payable) },
        { label: 'Loss ratio', value: f.pct(I.lossRatio, 1), tone: I.lossRatio > 70 ? 'bad' : 'ok' },
        { label: 'Rejection rate', value: f.pct(I.rejRate, 1) }
      ],
      changes: I.bullets,
      watch: [
        near ? '<strong>' + near + '</strong> famil' + (near === 1 ? 'y is' : 'ies are') + ' above 60% of the outpatient limit.' : 'No family is close to its outpatient limit.',
        stale ? '<strong>' + stale + '</strong> claims have been open for over 30 days (' + f.money(I.stale.reduce((s, c) => s + c.payable, 0)) + ').' : 'No claim has been open for over 30 days.',
        I.lossRatio > 70 ? 'The loss ratio is above 70%, so expect a higher renewal quote.' : 'The loss ratio is healthy for renewal talks.'
      ],
      wellbeing: [
        '<strong>' + f.num(co.over40) + '</strong> covered people are 40 or over and due for routine screening.',
        'Average age of covered lives is <strong>' + co.avgAge + '</strong>. See the Wellbeing page for anonymous group totals.'
      ],
      decisions: I.actions
    };
  }
  function buildPartner(user) {
    const code = user.partner, F = PStore.poolFigures(code), FC = PStore.forecast(code), P = PStore.pipeline(code), flagged = PStore.flagged(code);
    const waitingApprovals = PStore.state.proposals.filter(x => x.partner === code && x.status === 'pending').length;
    const waitingBridge = PStore.state.bridges.filter(b => b.partner === code && b.status === 'awaiting_selection').length;
    const runway = FC.days === null ? 'No recent spend' : FC.days + ' days';
    return {
      title: 'Claims and pool briefing', who: PStore.partner(code).name,
      headline: 'The pool is ' + F.healthLabel.toLowerCase() + ' with ' + f.compact(F.free) + ' free, enough for about ' + (FC.days === null ? 'an unknown number of' : FC.days) + ' days at the current pace. ' + P.pending_review.n + ' claims await review.',
      kpis: [
        { label: 'Money in the pool', value: f.compact(F.balance) },
        { label: 'Free for new approvals', value: f.compact(F.free), tone: F.free < 0 ? 'bad' : 'ok' },
        { label: 'Runway', value: runway, tone: FC.days !== null && FC.days < 14 ? 'bad' : 'ok' },
        { label: 'Pending review', value: f.num(P.pending_review.n) + ' · ' + f.compact(P.pending_review.amt) },
        { label: 'Paid so far', value: f.compact(P.paid.amt) }
      ],
      changes: [
        '<strong>' + P.approved.n + '</strong> approved claims (' + f.compact(P.approved.amt) + ') are waiting for payment, and <strong>' + P.in_payment.n + '</strong> are in payment.',
        FC.coversQueue ? 'The free balance covers the whole review queue (' + f.compact(FC.queue) + ').' : '<strong>The free balance does not cover the review queue</strong> (' + f.compact(FC.queue) + '). Plan bridge funding.',
        F.owed ? 'The company is owed <strong>' + f.compact(F.owed) + '</strong> from bridge funding.' : 'Nothing is owed from bridge funding.'
      ],
      watch: [
        flagged.length ? '<strong>' + flagged.length + '</strong> open claims are flagged: ' + flagged.slice(0, 3).map(c => esc(c.id) + ' (' + PStore.flags(c)[0].label.toLowerCase() + ')').join(', ') + '.' : 'No open claim is flagged.',
        P.returned.n ? '<strong>' + P.returned.n + '</strong> claims were sent back to the claims department.' : 'No claims are waiting on the claims department.'
      ],
      decisions: [
        waitingApprovals ? 'Decide ' + waitingApprovals + ' proposal(s) waiting for approval.' : 'No proposals are waiting for approval.',
        waitingBridge ? 'Select claims for ' + waitingBridge + ' approved bridge-funding request(s).' : 'No bridge-funding requests need selection.',
        FC.days !== null && FC.days < 14 ? 'Top up the pool or raise a bridge request: it runs out in ' + FC.days + ' days.' : 'No pool top-up needed right now.'
      ]
    };
  }
  function build(p, user) { return p === 'hr' ? buildHR() : buildPartner(user); }

  function render(b, s) {
    const sec = (key, title, items) => (s.sections[key] === false || !items || !items.length) ? '' :
      '<h4>' + title + '</h4><ul>' + items.map(i => '<li>' + i + '</li>').join('') + '</ul>';
    const now = new Date();
    return '<article class="brief-paper"><header><div class="bp-brand"><img src="' + CC.ROOT + 'assets/brand/logo.png" alt="" width="28" height="28"><span>Crescent Care</span></div>' +
      '<div class="bp-meta"><strong>' + esc(b.title) + '</strong><span>' + esc(b.who) + ' · ' + now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '</span></div></header>' +
      '<p class="bp-headline">' + b.headline + '</p>' +
      (s.sections.kpis === false ? '' : '<div class="bp-kpis">' + b.kpis.map(k => '<div class="bp-kpi ' + (k.tone || '') + '"><span>' + esc(k.label) + '</span><b>' + esc(k.value) + '</b></div>').join('') + '</div>') +
      sec('changes', 'What changed', b.changes) + sec('watch', 'Watch list', b.watch) + sec('wellbeing', 'Wellbeing', b.wellbeing) + sec('decisions', 'Decisions for you', b.decisions) +
      '<footer>Generated automatically by Crescent Care. Figures come from live portal data.</footer></article>';
  }
  function plainText(b) {
    const strip = h => h.replace(/<[^>]+>/g, '');
    return [b.title + ' · ' + b.who, '', strip(b.headline), ''].concat(b.kpis.map(k => k.label + ': ' + k.value)).concat(['', 'What changed']).concat(b.changes.map(x => '- ' + strip(x)))
      .concat(['', 'Watch list']).concat(b.watch.map(x => '- ' + strip(x))).concat(['', 'Decisions for you']).concat(b.decisions.map(x => '- ' + strip(x))).join('\n');
  }
  function nextRun(s) {
    const t = s.time.split(':').map(Number), now = new Date();
    const at = d => { d.setHours(t[0], t[1], 0, 0); return d; };
    if (s.freq === 'weekly') {
      const want = (DAYS.indexOf(s.day) + 1) % 7, d = at(new Date(now));
      for (let i = 0; i < 8 && !(d.getDay() === want && d > now); i++) d.setDate(d.getDate() + 1);
      return d;
    }
    const firstMonday = (y, m) => { const d = at(new Date(y, m, 1)); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d; };
    const d = firstMonday(now.getFullYear(), now.getMonth());
    return d > now ? d : firstMonday(now.getFullYear(), now.getMonth() + 1);
  }

  function printHtml(html) {
    const w = window.open('', '_blank');
    if (!w) { CC.toast('Allow pop-ups to print or save as PDF', 'info'); return; }
    var accent = (getComputedStyle(document.documentElement).getPropertyValue('--paper-accent') || '#d11a35').trim();
    w.document.write('<!doctype html><title>Briefing</title><style>body{font:14px/1.55 system-ui,Segoe UI,Arial;color:#111;max-width:760px;margin:30px auto;padding:0 20px}header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid ' + accent + ';padding-bottom:12px;margin-bottom:16px}.bp-brand{display:flex;gap:8px;align-items:center;font-weight:700}.bp-meta{text-align:right;display:flex;flex-direction:column;font-size:12px;color:#555}.bp-headline{font-size:17px;font-weight:600}.bp-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0}.bp-kpi{border:1px solid #ddd;border-radius:10px;padding:10px}.bp-kpi span{display:block;font-size:12px;color:#666}.bp-kpi b{font-size:18px}h4{margin:18px 0 6px;color:' + accent + ';text-transform:uppercase;font-size:12px;letter-spacing:.06em}footer{margin-top:24px;font-size:11px;color:#777}</style>' + html + '<script>window.onload=function(){window.print()}<\/script>');
    w.document.close();
  }

  const Briefings = {
    build, render, plainText, nextRun, settings,
    mount(host, user) {
      const p = portalKey();
      let s = settings(p), cur = build(p, user);
      host.innerHTML =
        '<div class="page-head"><div><p>A short, ready-to-read summary that arrives on its own, so leaders do not have to go looking for it.</p></div>' +
        '<div class="row"><button class="btn" id="b-copy">' + ic('share', 'ic-sm') + 'Copy as text</button><button class="btn" id="b-print">' + ic('printer', 'ic-sm') + 'Print / save as PDF</button>' +
        '<button class="btn primary" id="b-send">' + ic('send', 'ic-sm') + 'Send me this now</button></div></div>' +
        '<div class="brief-layout"><section class="card brief-settings"><div class="card-head"><div><h3>Delivery</h3><p id="b-next"></p></div>' +
        '<label class="switch"><input type="checkbox" id="b-on" aria-label="Automatic briefings"><span></span></label></div><div class="card-body" id="b-form"></div></section>' +
        '<section class="brief-preview"><div class="small muted mb-8">Preview: this is exactly what recipients receive</div><div id="b-paper"></div></section></div>' +
        '<section class="card mt-16"><div class="card-head"><div><h3>Sent briefings</h3><p>The last briefings sent from this browser</p></div></div><div class="card-body" id="b-hist"></div></section>';

      const form = () => {
        const secs = SECTIONS[p];
        CC.$('#b-form').innerHTML =
          '<div class="form-grid"><div class="field"><label for="b-freq">How often</label><select class="input" id="b-freq"><option value="weekly">Every week</option><option value="monthly">First Monday of the month</option></select></div>' +
          '<div class="field"><label for="b-day">Day</label><select class="input" id="b-day">' + DAYS.map(d => '<option>' + d + '</option>').join('') + '</select></div>' +
          '<div class="field"><label for="b-time">Time</label><input class="input" type="time" id="b-time"></div></div>' +
          '<div class="field mt-16"><label for="b-rec">Also send to (comma separated emails)</label><input class="input" id="b-rec" placeholder="ceo@company.com, cfo@company.com"></div>' +
          '<div class="field mt-16"><span class="label-text">Channels</span><div class="chips" id="b-ch">' +
          [['email', 'Email', 'mail'], ['whatsapp', 'WhatsApp', 'message'], ['inapp', 'In-app', 'bell']].map(c => '<label class="chip-check"><input type="checkbox" data-ch="' + c[0] + '"><span>' + ic(c[2], 'ic-sm') + c[1] + '</span></label>').join('') + '</div></div>' +
          '<div class="field mt-16"><span class="label-text">Include</span><div class="chips" id="b-sec">' + secs.map(c => '<label class="chip-check"><input type="checkbox" data-sec="' + c[0] + '"><span>' + c[1] + '</span></label>').join('') + '</div></div>' +
          '<p class="small muted mt-16">Scheduling is simulated in this demo. Connect an email service and a scheduled job to send these automatically.</p>';
        CC.$('#b-on').checked = s.on; CC.$('#b-freq').value = s.freq; CC.$('#b-day').value = s.day; CC.$('#b-time').value = s.time; CC.$('#b-rec').value = s.recipients;
        CC.$$('[data-ch]').forEach(i => { i.checked = !!s[i.dataset.ch]; }); CC.$$('[data-sec]').forEach(i => { i.checked = s.sections[i.dataset.sec] !== false; });
        CC.$('#b-day').disabled = s.freq === 'monthly';
      };
      const paper = () => { CC.$('#b-paper').innerHTML = render(cur, s); };
      const next = () => {
        const n = nextRun(s);
        CC.$('#b-next').textContent = s.on ? 'Next briefing: ' + n.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }) + ' at ' + s.time : 'Automatic briefings are paused';
      };
      const hist = () => {
        const h = history(p);
        CC.$('#b-hist').innerHTML = h.length ? '<ul class="list-plain">' + h.map((x, i) => '<li><span><strong>' + esc(x.title) + '</strong><div class="small muted">' + f.datetime(x.at) + ' · ' + esc(x.via) + '</div></span><span class="row"><button class="btn sm" data-view="' + i + '">View</button></span></li>').join('') + '</ul>'
          : '<div class="muted small">No briefings sent yet. Choose "Send me this now" to create the first one.</div>';
      };
      const save = () => { saveSettings(p, s); next(); paper(); };
      host.addEventListener('change', e => {
        const t = e.target;
        if (t.id === 'b-on') s.on = t.checked; else if (t.id === 'b-freq') { s.freq = t.value; CC.$('#b-day').disabled = s.freq === 'monthly'; } else if (t.id === 'b-day') s.day = t.value;
        else if (t.id === 'b-time') s.time = t.value || '08:00'; else if (t.id === 'b-rec') s.recipients = t.value; else if (t.dataset.ch) s[t.dataset.ch] = t.checked;
        else if (t.dataset.sec) s.sections[t.dataset.sec] = t.checked; else return;
        save();
      });
      host.addEventListener('click', e => {
        if (e.target.closest('#b-print')) printHtml(render(cur, s));
        else if (e.target.closest('#b-copy')) { const txt = plainText(cur); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => CC.toast('Briefing copied'), () => CC.toast('Copy is not available here', 'info')); }
        else if (e.target.closest('#b-send')) {
          const via = ['email', 'whatsapp', 'inapp'].filter(c => s[c]).map(c => ({ email: 'Email', whatsapp: 'WhatsApp', inapp: 'In-app' }[c])).join(', ') || 'No channel selected';
          const h = history(p); h.unshift({ at: new Date().toISOString(), title: cur.title, via: via + (s.recipients ? ' · ' + s.recipients.split(',').length + ' extra recipient(s)' : ''), html: render(cur, s) });
          CC.store.set(histKey(p), h.slice(0, 12)); hist();
          if (global.Notify) Notify.send(p, 'brief', { title: cur.title, text: cur.headline.replace(/<[^>]+>/g, '') });
        } else {
          const v = e.target.closest('[data-view]'); if (v) CC.modal({ title: 'Briefing', size: 'lg', body: '<div class="brief-modal">' + history(p)[+v.dataset.view].html + '</div>', actions: [{ label: 'Close' }] });
        }
      });
      form(); paper(); next(); hist();
    }
  };
  global.Briefings = Briefings;
})(window);
