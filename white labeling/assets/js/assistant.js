/* ==========================================================================
   "Ask Crescent": member AI assistant (loaded automatically in the member portal)
   Answers come from the member's own policy data (MOCK.member / Member helpers).
   For production, send the question + policy context to an LLM endpoint instead
   of answer() below; the UI stays the same.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__ccAssistant || !window.Member) return;
  window.__ccAssistant = true;
  const M = Member.data, f = CC.fmt, ic = CC.icon;
  const KEY = 'cc.ai.chat';
  const SUGGEST = ['Is dental covered?', 'How much OPD is left?', 'Where is my claim?', 'Cashless hospital near DHA', 'Is C-section covered?', "Are my parents covered?"];

  const pol = code => M.policies.find(p => p.code === code);
  const link = (href, label) => '<a class="btn sm soft" href="' + href + '">' + label + '</a>';
  const personByName = q => Object.values(M.people).find(p => q.includes(p.name.split(' ')[0].toLowerCase()) || q.includes(p.relation.toLowerCase()));

  /* ---------- the "brain": intent matching over the member's data ---------- */
  function answer(raw) {
    const q = raw.toLowerCase();
    const has = (...w) => w.some(x => q.includes(x));

    if (has('hello', 'hi ', 'salam', 'assalam', 'hey') && q.length < 20) return { text: 'Wa alaikum assalam, ' + M.profile.firstName + '! Ask me anything about your cover, claims, hospitals or your digital card.' };

    if (has('dental', 'teeth', 'tooth', 'dentist')) {
      const o = Member.opdUse();
      return { text: 'Yes. Dental consultations, fillings and extractions are covered under your Outpatient policy (' + pol('OPD').no + ').\n\nYour family has ' + f.money(o.limit - o.used) + ' of outpatient cover left this year. Cosmetic work such as whitening or braces is not covered.', html: link('hospitals.html?type=hospital', 'Find a dental clinic') };
    }
    if (has('opd', 'outpatient', 'out-patient', 'clinic limit')) {
      const o = Member.opdUse();
      return { text: 'Outpatient (shared by the family):\n• Limit: ' + f.money(o.limit) + '\n• Used: ' + f.money(o.used) + ' (' + f.pct(o.pct) + ')\n• Left: ' + f.money(o.limit - o.used) + '\n\nIt resets on ' + f.date('2027-01-01') + '.', html: link('utilization.html?policy=' + pol('OPD').no, 'See breakdown') };
    }
    if (has('c-section', 'caesarean', 'cesarean', 'csection', 'delivery', 'maternity', 'pregnan')) {
      const h = pol('HOS');
      return { text: 'Maternity is covered on your Hospitalisation policy (' + h.no + '):\n• Normal delivery: ' + h.benefits.normal + '\n• C-section: ' + h.benefits.csection + '\n• Within the ' + f.money(h.limit) + ' hospital limit per person\n\nAt a panel hospital it is cashless. Just show your digital card.', html: link('hospitals.html', 'Maternity hospitals near you') };
    }
    if (has('parent', 'father', 'mother', 'abbu', 'ammi')) {
      const p = pol('PHS');
      const lines = ['father', 'mother'].map(k => { const c = Member.personCover(k)[0]; return '• ' + M.people[k].name + ': ' + f.money(c.left) + ' left of ' + f.money(c.limit); });
      return { text: "Yes. Your parents are on the Parents' Hospitalisation policy (" + p.no + '), valid until ' + f.date(p.expiry) + '.\n' + lines.join('\n') + '\n\nRoom: ' + p.benefits.room + '.', html: link('family.html', 'Open family hub') };
    }
    if (has('claim', 'reimburse', 'paid', 'payment', 'ref-')) {
      if (has('how', 'submit', 'file', 'new claim')) return { text: 'Submitting takes about 20 seconds:\n1. Open My Claims\n2. Tap "Snap receipt" and take a photo\n3. Check the amount we read, add any other documents\n4. Tap Submit Claim\n\nMost claims are paid within 4 working days.', html: link('claims.html', 'Submit a claim') };
      const subs = Member.submitted();
      const lines = subs.slice(0, 3).map(c => { const t = Member.track(c); return '• ' + c.ref + ' (' + f.money(c.amount) + '): ' + t.label + (t.eta ? ', expected by ' + t.eta.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''); });
      const appr = M.processed.filter(c => c.status === 'Valid Claim').map(c => '• ' + c.claimNo + ' (' + f.money(c.payable) + '): Approved, payment on the way');
      return { text: 'Here is where your claims are:\n' + appr.concat(lines).join('\n'), html: link('claims.html', 'Track claims') };
    }
    if (has('hospital', 'cashless', 'lab', 'near', 'clinic')) {
      const area = Member.HOSPITALS.map(h => h.area.toLowerCase()).find(a => q.includes(a.split(' ')[0]));
      const wantLab = has('lab', 'test');
      let list = Member.HOSPITALS.filter(h => h.cashless && (!wantLab || h.type === 'lab'));
      const origin = area ? Member.HOSPITALS.find(h => h.area.toLowerCase() === area) : Member.HOME;
      list = list.map(h => Object.assign({ km: Member.distanceKm(origin, h) }, h)).sort((a, b) => a.km - b.km).slice(0, 3);
      return { text: 'Nearest cashless ' + (wantLab ? 'labs' : 'places') + (area ? ' to ' + origin.area : ' to your office') + ':\n' + list.map(h => '• ' + h.name + ' (' + h.area + '), ' + h.km.toFixed(1) + ' km, ' + (h.hours === '24/7' ? 'open 24/7' : h.hours)).join('\n'), html: link('hospitals.html' + (wantLab ? '?type=lab' : ''), 'Open map') };
    }
    if (has('room')) {
      return { text: 'Room entitlement:\n• You and your family: ' + pol('HOS').benefits.room + '\n• Your parents: ' + pol('PHS').benefits.room + '\n\nIf you choose a higher room, the difference is deducted from the claim.' };
    }
    if (has('card', 'qr')) return { text: 'Your digital card is always in the portal. Tap "Show at hospital" and the desk scans the QR code. You can also save it as an image or install the portal on your phone.', html: link('card.html', 'Open my card') };
    if (has('doctor', 'consult', 'video', 'sick', 'fever')) return { text: 'You can talk to a doctor by video now, free under your plan. Dr. Sadia Rehman (General physician) is online with about a 4 minute wait.', html: link('doctor.html', 'See a doctor') };
    if (has('eye', 'glasses', 'optical', 'lens')) return { text: 'Eye check-ups are covered under Outpatient. Glasses and contact lenses are not covered. Eye surgery (e.g. cataract) is covered under Hospitalisation at panel hospitals such as Al-Noor Eye Hospital.' };
    if (has('expire', 'expiry', 'renew', 'valid')) return { text: 'All three policies run ' + f.date(pol('OPD').effective) + ' to ' + f.date(pol('OPD').expiry) + '. HR renews them every January, and nothing is needed from you.' };
    const who = personByName(q);
    if (who || has('limit', 'left', 'balance', 'remaining', 'how much')) {
      const p = who || M.people.self;
      const lines = Member.personCover(p.key).map(c => '• ' + c.policy.type + ': ' + f.money(c.left) + ' left' + (c.shared ? ' (shared family limit)' : ''));
      return { text: 'Cover left for ' + p.name + ':\n' + lines.join('\n'), html: link('family.html?p=' + p.key, 'Open family hub') };
    }
    if (has('thank', 'shukriya', 'great')) return { text: "You're welcome! Anything else?" };
    return { text: "I'm not sure about that one yet. I can help with your cover and limits, claims, hospitals near you, your digital card, maternity, dental and your parents' policy.", sugg: true };
  }

  /* ---------- UI ---------- */
  const fab = document.createElement('button');
  fab.className = 'ai-fab';
  fab.setAttribute('aria-label', 'Ask Crescent');
  fab.innerHTML = ic('message') + '<span>' + CC.t('Ask Crescent') + '</span>';
  document.body.appendChild(fab);
  let panel = null;
  const history = (() => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } })();
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-30))); } catch (e) { /* ignore */ } };

  function bubble(m) {
    return '<div class="ai-msg ' + m.who + '">' + f.esc(m.text) + (m.html ? '<div>' + m.html + '</div>' : '') + '</div>';
  }
  function open() {
    panel = document.createElement('div');
    panel.className = 'ai-panel';
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    panel.innerHTML = '<div class="ai-head"><span class="avatar">' + ic('message', 'ic-sm') + '</span><div style="flex:1"><strong>' + CC.t('Ask Crescent') + '</strong><small>Help with your cover, claims and hospitals</small></div>' +
      '<button class="btn sm icon ghost" style="color:#fff" data-x aria-label="Close">' + ic('x', 'ic-sm') + '</button></div>' +
      '<div class="ai-msgs" id="ai-msgs"></div>' +
      '<div class="ai-sugg" id="ai-sugg">' + SUGGEST.map(s => '<button class="chip" data-s="' + s + '">' + s + '</button>').join('') + '</div>' +
      '<form class="ai-form" id="ai-form"><input class="input" id="ai-in" placeholder="Ask about your cover…" autocomplete="off">' +
      (Rec ? '<button type="button" class="btn icon" data-mic title="Speak" aria-label="Speak">' + ic('mic', 'ic-sm') + '</button>' : '') +
      '<button class="btn icon primary" aria-label="Send">' + ic('send', 'ic-sm') + '</button></form>';
    document.body.appendChild(panel);
    const msgs = panel.querySelector('#ai-msgs');
    if (!history.length) history.push({ who: 'bot', text: 'Hi ' + M.profile.firstName + '! I know your policies, limits and claims. What would you like to know?' });
    msgs.innerHTML = history.map(bubble).join('');
    msgs.scrollTop = msgs.scrollHeight;
    panel.querySelector('#ai-in').focus();

    function ask(text) {
      if (!text.trim()) return;
      history.push({ who: 'me', text }); msgs.insertAdjacentHTML('beforeend', bubble({ who: 'me', text }));
      const typing = document.createElement('div'); typing.className = 'ai-msg bot'; typing.innerHTML = '<span class="typing-dots"><span></span><span></span><span></span></span>';
      msgs.appendChild(typing); msgs.scrollTop = msgs.scrollHeight;
      setTimeout(() => {
        typing.remove();
        const a = answer(text);
        const m = { who: 'bot', text: a.text, html: a.html };
        history.push(m); save();
        msgs.insertAdjacentHTML('beforeend', bubble(m));
        msgs.scrollTop = msgs.scrollHeight;
      }, 650 + Math.random() * 500);
      save();
    }
    panel.querySelector('#ai-form').addEventListener('submit', e => { e.preventDefault(); const i = panel.querySelector('#ai-in'); ask(i.value); i.value = ''; });
    panel.querySelector('#ai-sugg').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) ask(b.dataset.s); });
    panel.querySelector('[data-x]').addEventListener('click', close);
    const mic = panel.querySelector('[data-mic]');
    if (mic) mic.addEventListener('click', () => {
      try {
        const r = new Rec(); r.lang = CC.prefs.lang === 'ur' ? 'ur-PK' : 'en-US'; r.interimResults = false;
        mic.classList.add('primary');
        r.onresult = ev => { mic.classList.remove('primary'); ask(ev.results[0][0].transcript); };
        r.onerror = r.onend = () => mic.classList.remove('primary');
        r.start();
      } catch (e) { CC.toast('Voice input is not available here', 'info'); }
    });
  }
  function close() { if (panel) { panel.remove(); panel = null; } }
  fab.addEventListener('click', () => panel ? close() : open());
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  window.CCAssistant = { answer, open, close };
})();
