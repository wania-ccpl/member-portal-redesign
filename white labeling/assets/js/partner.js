/* Partner portal UI helpers: shell, badges, the review-and-decide flow */
(function (global) {
  'use strict';
  const f = CC.fmt;

  function statusBadge(c) {
    const label = PStore.STATUS[c.status];
    let h = CC.badge(label, c.status === 'returned' ? 'danger' : undefined);
    if (c.paymentFlag) h += ' ' + CC.badge(c.paymentFlag, 'danger');
    return h;
  }
  function sourceLabel(c) {
    if (c.source === 'pool') return '<span class="badge plain primary">Pool</span>';
    if (c.source === 'bridge') return '<span class="badge plain violet">Bridge</span>';
    return '<span class="muted">—</span>';
  }
  function claimLink(c) { return '<a href="claim.html?key=' + encodeURIComponent(c.key) + '" class="mono">' + c.id + '</a>' + (c.version > 1 ? ' <span class="badge plain">v' + c.version + '</span>' : ''); }

  const Partner = {
    statusBadge, sourceLabel, claimLink,
    init(opts) {
      opts = opts || {};
      return CC.initShell({
        guard: opts.admin ? (u => u.role === 'portal_admin') : (u => u.role !== 'portal_admin'),
        sideOrg: u => u.partner
          ? '<strong>' + f.esc(PStore.partner(u.partner).name) + '</strong><span>' + PStore.ROLES[u.role] + '</span>'
          : '<strong>Crescent Care</strong><span>' + PStore.ROLES[u.role] + '</span>',
        navCounts: u => {
          if (!u.partner) return {};
          const S = PStore.state;
          return {
            approvals: S.proposals.filter(p => p.partner === u.partner && p.status === 'pending').length || '',
            bridge: S.bridges.filter(b => b.partner === u.partner && b.status === 'awaiting_selection').length || ''
          };
        },
        topRight: u => '<span class="badge ' + (u.role === 'viewer' ? '' : 'violet') + ' plain" style="margin-right:8px">' + PStore.ROLES[u.role] + '</span>'
      });
    },

    /* -------- Review and decide (one claim or a selection) --------
       Step 1: choose decision → Step 2: confirm summary → Step 3: result */
    review(user, keys, onDone) {
      const list = keys.map(PStore.claim);
      const total = PStore.sumApproved(list);
      const isReviewer = user.role === 'reviewer';
      const byPool = {};
      list.forEach(c => { byPool[c.pool] = (byPool[c.pool] || 0) + c.approved; });
      const poolRows = Object.keys(byPool).map(code => ({ code, name: PStore.pool(code).name, need: byPool[code], free: PStore.poolFigures(user.partner, code).free }));
      const poolOk = poolRows.every(p => p.need <= p.free);
      let decision = null;

      const m = CC.modal({ title: 'Review ' + (list.length === 1 ? 'claim ' + list[0].id : list.length + ' claims'), size: 'lg', actions: [] });

      function step1() {
        m.setTitle('Review ' + (list.length === 1 ? 'claim ' + list[0].id : list.length + ' claims'));
        m.setBody(`
          ${isReviewer ? '<div class="alert info mb-16">' + CC.icon('alert') + '<span>You are a reviewer: your decision becomes a <strong>proposal</strong> that waits for a partner admin.</span></div>' : ''}
          <div class="table-wrap mb-16" style="max-height:220px;overflow:auto;border:1px solid var(--border);border-radius:10px"><table class="table">
            <thead><tr><th>Claim</th><th>Member</th><th>Payee</th><th class="num">Approved amount</th></tr></thead>
            <tbody>${list.map(c => `<tr><td class="mono">${c.id}</td><td>${f.esc(c.member)}</td><td>${f.esc(c.payee)}</td><td class="num">${f.money(c.approved)}</td></tr>`).join('')}</tbody>
            <tfoot><tr><td colspan="3">${list.length} claim(s)</td><td class="num">${f.money(total)}</td></tr></tfoot></table></div>
          <div class="label-text mb-8">Decision</div>
          <div class="stack" style="gap:10px" id="dec">
            <label class="choice-card ${poolOk ? '' : 'disabled'}"><input type="radio" name="dec" value="pool" ${poolOk ? '' : 'disabled'}>
              <div><strong>${PStore.DECISIONS.pool}</strong>
              <span>${poolRows.map(p => f.esc(p.name) + ': needs ' + f.money(p.need) + ', free ' + f.money(p.free)).join('<br>')}</span>
              ${poolOk ? '' : '<div class="small" style="color:var(--danger);margin-top:4px">The total is more than the amount free for new approvals. Use bridge funding instead.</div>'}</div></label>
            <label class="choice-card"><input type="radio" name="dec" value="bridge"><div><strong>${PStore.DECISIONS.bridge}</strong><span>Creates a request for the company's finance head.</span></div></label>
            <label class="choice-card"><input type="radio" name="dec" value="return"><div><strong>${PStore.DECISIONS.return}</strong><span>Returns the claims with a written requirement.</span></div></label>
          </div>
          <div class="field mt-16 hidden" id="reason-box">
            <label id="reason-label"></label>
            <div class="chips mb-8 hidden" id="quick">${PStore.RETURN_REASONS.map(r => `<button type="button" class="chip" data-q="${r}">${r}</button>`).join('')}</div>
            <textarea class="input" id="reason"></textarea>
            <div class="hint" id="reason-hint"></div>
          </div>
          ${isReviewer ? '' : ''}
          <div class="alert danger hidden mt-16" id="r-err"></div>`);
        const box = CC.$('#reason-box', m.el), ta = CC.$('#reason', m.el);
        const updateHint = () => {
          const min = decision === 'bridge' ? PStore.MIN.bridge : decision === 'return' ? PStore.MIN.return : 0;
          CC.$('#reason-hint', m.el).textContent = min ? ta.value.trim().length + ' / at least ' + min + ' characters' : 'Optional';
        };
        CC.$('#dec', m.el).addEventListener('change', e => {
          decision = e.target.value;
          CC.$$('.choice-card', m.el).forEach(c => c.classList.toggle('selected', c.querySelector('input').checked));
          box.classList.remove('hidden');
          CC.$('#quick', m.el).classList.toggle('hidden', decision !== 'return');
          CC.$('#reason-label', m.el).innerHTML = decision === 'bridge' ? 'Reason for the finance head <span class="req">*</span>' : decision === 'return' ? 'Requirement <span class="req">*</span>' : 'Note (optional)';
          updateHint();
        });
        CC.$('#quick', m.el).addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) { ta.value = ta.value ? ta.value + '; ' + b.dataset.q : b.dataset.q; updateHint(); } });
        ta.addEventListener('input', updateHint);
        m.setActions([{ label: 'Cancel' }, {
          label: 'Continue', cls: 'primary', onClick: () => {
            const e = CC.$('#r-err', m.el);
            const fail = msg => { e.innerHTML = CC.icon('alert') + '<span>' + msg + '</span>'; e.classList.remove('hidden'); };
            if (!decision) return fail('Choose a decision.');
            const reason = ta.value.trim();
            if (decision === 'bridge' && reason.length < PStore.MIN.bridge) return fail('The reason must be at least ' + PStore.MIN.bridge + ' characters.');
            if (decision === 'return' && reason.length < PStore.MIN.return) return fail('The requirement must be at least ' + PStore.MIN.return + ' characters.');
            step2(reason);
          }
        }]);
      }

      function step2(reason) {
        m.setTitle('Confirm ' + (isReviewer ? 'proposal' : 'decision'));
        m.setBody(`<div class="kv cols-2">
            <div><span>Decision</span><strong>${PStore.DECISIONS[decision]}</strong></div>
            <div><span>Carried out</span><strong>${isReviewer ? 'After a partner admin approves the proposal' : 'Immediately'}</strong></div>
            <div><span>Number of claims</span><strong>${list.length}</strong></div>
            <div><span>Total</span><strong>${f.money(total)}</strong></div>
          </div>
          ${reason ? `<div class="section-title mt-24">${decision === 'return' ? 'Requirement' : decision === 'bridge' ? 'Reason' : 'Note'}</div><div class="t-note" style="background:var(--surface-2);padding:10px 12px;border-radius:8px">${f.esc(reason)}</div>` : ''}`);
        m.setActions([{ label: CC.icon('arrow-left', 'ic-sm') + 'Back', onClick: () => step1() }, {
          label: isReviewer ? 'Submit proposal' : 'Submit decision', cls: 'primary', onClick: (mm, btn) => {
            btn.disabled = true; // a decision cannot be submitted twice
            if (list.length > 10) progress(() => finish(reason)); else finish(reason);
          }
        }]);
      }

      function progress(done) {
        m.setTitle('Processing in the background');
        m.setBody('<p class="muted">Processing ' + list.length + ' claims…</p><div class="progress mt-16"><div id="pg" style="width:0%"></div></div><div class="small muted mt-8" id="pg-t">0 of ' + list.length + '</div>');
        m.setActions([]);
        let i = 0;
        const t = setInterval(() => {
          i = Math.min(list.length, i + Math.ceil(list.length / 12));
          CC.$('#pg', m.el).style.width = (i / list.length * 100) + '%';
          CC.$('#pg-t', m.el).textContent = i + ' of ' + list.length;
          if (i >= list.length) { clearInterval(t); setTimeout(done, 250); }
        }, 120);
      }

      function finish(reason) {
        const r = PStore.decide(user, keys, decision, reason);
        if (!r.ok) {
          m.setTitle('Nothing was changed');
          m.setBody('<div class="alert danger">' + CC.icon('x-circle') + '<span>' + f.esc(r.error) + '</span></div>');
          m.setActions([{ label: 'Close', onClick: mm => { mm.close(); onDone && onDone(); } }]);
          return;
        }
        const accepted = r.count - r.notAccepted.length;
        let head;
        if (r.kind === 'proposal') head = 'Proposal <strong>' + r.refs[0] + '</strong> was sent to the partner admin. The claims wait in Pending approval.';
        else if (r.kind === 'bridge') head = 'Bridge funding request ' + r.refs.map(x => '<strong>' + x + '</strong>').join(', ') + ' was sent to the finance head.';
        else if (decision === 'pool') head = accepted + ' claim(s) approved and sent to finance for payment from the pool.';
        else head = r.count + ' claim(s) sent back to the claims department.';
        m.setTitle('Done');
        m.setBody('<div class="alert success">' + CC.icon('check-circle') + '<span>' + head + '</span></div>' +
          (r.notAccepted.length ? '<div class="section-title mt-24">Not accepted by finance</div><ul class="list-plain">' +
            r.notAccepted.map(x => '<li><span class="mono">' + x.id + '</span><span class="small" style="color:var(--danger)">' + f.esc(x.reason) + '</span></li>').join('') +
            '</ul><p class="small muted mt-8">These claims are back in Pending review.</p>' : ''));
        m.setActions([{ label: 'Close', cls: 'primary', onClick: mm => { mm.close(); onDone && onDone(r); } }]);
      }

      step1();
    }
  };

  global.Partner = Partner;
})(window);
