/* Puts the signed-in partner, client and member names into the demo portals.
   Loaded after ui.js, data.js, member.js and partner-store.js; safe to run more than once. */
(function () {
  'use strict';
  var W = window.WL;
  if (!W) return;

  if (window.DS && DS.config) {
    DS.config.tagline = W.partner;
    if (W.role === 'client') DS.config.wordmark = 'Client Portal';
    if (W.role === 'partner') DS.config.wordmark = 'Partner Portal';
    if (W.mark) {
      DS.config.mark = { light: W.mark.light.fill, dark: W.mark.dark.fill };
      DS.config.themeColor = { light: W.mark.light.canvas, dark: W.mark.dark.canvas };
    }
  }

  /* ---- every account gets its own names and figures (still demo data) ---- */
  var size = W.scale.size, use = W.scale.use;
  function times(list, keys, f) {
    (list || []).forEach(function (o) {
      keys.forEach(function (k) { if (o && typeof o[k] === 'number') o[k] = Math.round(o[k] * f / 10) * 10; });
    });
  }
  function rename(node, change, seen) {          /* apply change() to every text value */
    if (!node || typeof node !== 'object' || seen.indexOf(node) > -1) return;
    seen.push(node);
    Object.keys(node).forEach(function (k) {
      if (typeof node[k] === 'string') node[k] = change(node[k]); else rename(node[k], change, seen);
    });
  }

  var M = window.MOCK;
  if (M && !M.wl) {
    M.wl = true;
    var first = W.name.split(' ')[0];
    if (W.role === 'member') {
      var D = M.member;
      rename(D, function (s) {
        return s.split('Ahmed Raza').join(W.name).replace(/ Ahmed$/, ' ' + first).split('Nimbus Textiles Ltd').join(W.client);
      }, []);
      D.profile.firstName = first; D.profile.employer = W.client;
      times(D.policies, ['limit'], size);
      times(D.policies.map(function (p) { return p.benefits; }), ['hospital', 'opd'], size);
      times(D.processed, ['amount', 'payable', 'paid'], size * use);
      times(D.submitted, ['amount'], size * use);
    }
    if (W.role === 'client') {
      var H = M.hr, names = {};
      W.members.forEach(function (n, i) { if (H.employees[i]) names[H.employees[i].name] = n; });
      rename([H.employees, H.insured, H.claims, H.submitted], function (s) { return names.hasOwnProperty(s) ? names[s] : s; }, []);
      H.company.name = W.client; H.company.code = W.code;
      H.user.name = W.name; H.user.firstName = first;
      times(H.policies, ['premium'], size);
      times(H.claims, ['claimed', 'saving', 'payable', 'paid'], size);
      times(H.submitted, ['amount'], size);
    }
  }

  if (window.Member && W.mark) {
    Member.DOCTORS.forEach(function (d, i) { d.color = i % 2 ? W.mark.light.mid : W.mark.light.fill; });
  }

  if (window.PStore) {
    var partner = PStore.partner('AGI');
    if (partner) partner.name = W.partner;
    var me = PStore.state.users.find(function (u) { return u.id === 'u1'; });
    if (me) me.name = W.name;
    var S = PStore.state;
    if (!S.wlScaled) {                       /* one factor for every amount keeps pools and totals consistent */
      S.wlScaled = true;
      times(S.claims, ['claimed', 'approved'], size);
      S.claims.forEach(function (c) { times(c.deductions, ['amount'], size); });
      S.partners.forEach(function (p) { times(p.pools, ['balance'], size); });
      times(S.proposals, ['total'], size);
      times(S.bridges, ['requested', 'selected', 'owed'], size);
      S.bridges.forEach(function (b) { times(b.history, ['amount'], size); });
      PStore.save();
    }
  }

  /* ---- a way down the hierarchy, in the side menu ---- */
  if ((W.role === 'partner' || W.role === 'client') && !W.linked) {
    W.linked = true;
    document.addEventListener('DOMContentLoaded', function () {
      var add = function () {
        var nav = document.querySelector('.sidebar .nav');
        if (!nav) return false;
        var a = document.createElement('a');
        a.href = '/network';
        a.title = W.role === 'partner' ? 'My clients' : 'My members';
        a.innerHTML = (window.CC ? CC.icon('users') : '') + '<span class="nav-label"></span>';
        a.querySelector('.nav-label').textContent = a.title;
        nav.appendChild(a);
        return true;
      };
      if (!add()) new MutationObserver(function (_, o) { if (add()) o.disconnect(); }).observe(document.body, { childList: true, subtree: true });
    });
  }

  /* while the admin previews a portal: switch between the looks, approve one, or go back */
  if (W.viewing && !W.banner) {
    W.banner = true;
    document.addEventListener('DOMContentLoaded', function () {
      var make = function (tag, css, text) { var e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; };
      var pill = 'min-height:32px;padding:0 13px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;font:600 13px Figtree,sans-serif;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;white-space:nowrap';
      var bar = make('div', 'position:fixed;left:50%;bottom:' + (innerWidth <= 820 ? 84 : 16) + 'px;transform:translateX(-50%);z-index:400;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;align-items:center;width:max-content;max-width:calc(100% - 20px);padding:8px 10px;border-radius:24px;background:#141A22;color:#fff;font:600 13px Figtree,sans-serif;box-shadow:0 18px 40px -16px rgba(0,0,0,.55)');
      bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Preview');
      var send = function (url, body) {
        return fetch(url, { method: 'POST', headers: { 'X-WL': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
          .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.detail || 'Request failed'); return j; }); });
      };
      var fail = function (e) { alert(e.message); };
      var names = { partner: 'Partner', client: 'Client', member: 'Member' };
      bar.appendChild(make('span', 'padding:0 6px', W.preview ? 'Previewing ' + names[W.preview.portal] + ' Portal' : 'Viewing as ' + W.name));
      if (W.preview) {
        var current = W.preview.options.filter(function (o) { return o.n === W.preview.n; })[0];
        if (W.preview.options.length > 1) {
          W.preview.options.forEach(function (o) {
            var b = make('button', pill + (o.n === W.preview.n ? ';background:#fff;color:#141A22;border-color:#fff' : ''), o.n + '. ' + o.name);
            b.type = 'button'; b.setAttribute('aria-pressed', o.n === W.preview.n);
            b.addEventListener('click', function () { send('/api/preview/option', { option: o.n }).then(function () { location.reload(); }).catch(fail); });
            bar.appendChild(b);
          });
        } else { bar.appendChild(make('span', 'opacity:.8', current.name)); }
        var yes = make('button', pill + ';background:#3FBF6F;border-color:#3FBF6F;color:#06210F', 'Approve and apply');
        yes.type = 'button';
        yes.addEventListener('click', function () { send('/api/preview/apply').then(function (j) { location.href = j.redirect; }).catch(fail); });
        bar.appendChild(yes);
      }
      var back = make('a', pill, 'Back to Admin'); back.href = '/back-to-admin';
      bar.appendChild(back);
      document.body.appendChild(bar);
    });
  }

  if (!W.viewing && !W.passwordLink) {
    W.passwordLink = true;
    document.addEventListener('DOMContentLoaded', function () {
      var add = function () {
        var links = document.querySelector('.sidebar .side-links');
        if (!links) return false;
        var b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = (window.CC ? CC.icon('lock') : '') + '<span class="nav-label">Password</span>';
        b.addEventListener('click', function () { location.href = '/password'; });
        links.insertBefore(b, links.lastElementChild);
        return true;
      };
      if (!add()) new MutationObserver(function (_, o) { if (add()) o.disconnect(); }).observe(document.body, { childList: true, subtree: true });
    });
  }

  /* ---- Client Portal: the client's own logo beside the partner's ---- */
  if (W.clientLogo && !W.cobrand) {
    W.cobrand = true;
    var clientImg = function (css, cls) {
      var img = document.createElement('img');
      img.src = W.clientLogo; img.alt = W.client + ' logo'; img.className = cls; img.style.cssText = css;
      return img;
    };
    var box = 'object-fit:contain;background:#fff;border-radius:10px;padding:4px;';
    var place = function () {
      var org = document.querySelector('.sidebar .side-org');
      if (org && !org.querySelector('.wl-client')) org.insertBefore(clientImg(box + 'display:block;width:100%;height:56px;margin-bottom:8px;border:1px solid rgba(20,26,34,.1)', 'wl-client'), org.firstChild);
      var bar = document.querySelector('.topbar'), account = bar && bar.querySelector('.account');
      if (bar && account && !bar.querySelector('.wl-co')) {     /* used wherever the side menu does not show it */
        var pair = document.createElement('span');
        pair.className = 'wl-co';
        pair.style.cssText = 'gap:6px;align-items:center;flex:none';
        var partner = document.createElement('img');
        partner.src = '../assets/brand/logo.png'; partner.alt = W.partner + ' logo'; partner.style.cssText = box + 'width:34px;height:34px;border:1px solid rgba(20,26,34,.1)';
        pair.appendChild(partner);
        pair.appendChild(clientImg(box + 'width:34px;height:34px;border:1px solid rgba(20,26,34,.1)', 'wl-client-small'));
        bar.insertBefore(pair, account);
      }
      var shown = org && org.querySelector('.wl-client'), r = shown && shown.getBoundingClientRect();
      var co = document.querySelector('.topbar .wl-co');
      if (co) {
        var want = r && r.width > 40 && r.right > 40 ? 'none' : 'flex';
        if (co.style.display !== want) co.style.display = want;
      }
      document.querySelectorAll('.bp-brand, img[src$="assets/brand/logo.png"][style*="52px"]').forEach(function (el) {
        var paper = el.tagName === 'IMG', home = paper ? el.parentNode : el;
        if (home.querySelector('.wl-client-paper')) return;
        var img = clientImg(paper ? 'display:block;max-width:140px;height:44px;object-fit:contain;margin:0 0 8px auto' : 'height:28px;max-width:96px;object-fit:contain;margin-left:8px', 'wl-client-paper');
        if (paper) home.insertBefore(img, el); else home.appendChild(img);
      });
    };
    document.addEventListener('DOMContentLoaded', function () {
      place();
      new MutationObserver(place).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      addEventListener('resize', place);
      setTimeout(place, 400);
    });
  }

  /* the insurer name printed on cards and papers */
  if (!window.WL.watching) {
    window.WL.watching = true;
    var rename = function () {
      document.querySelectorAll('.hc-brand, .w-brand, .bp-brand span, .auth-logo').forEach(function (el) {
        el.childNodes.forEach(function (n) {
          if (n.nodeType === 3 && n.textContent.indexOf('Crescent Care') > -1) n.textContent = n.textContent.replace('Crescent Care', W.partner);
        });
        if (el.childElementCount === 0 && el.textContent === 'Crescent Care') el.textContent = W.partner;
      });
      document.querySelectorAll('img.brand-logo').forEach(function (img) { if (img.alt !== W.partner) img.alt = W.partner; });
      if (W.role === 'client') {            /* the HR portal is the Client Portal in this product */
        document.querySelectorAll('.crumbs a, .uc-text span, .menu-head span').forEach(function (el) {
          if (el.textContent.indexOf('HR Portal') > -1) el.textContent = el.textContent.replace('HR Portal', 'Client Portal');
        });
        if (document.title.indexOf('HR Portal') > -1) document.title = document.title.replace('HR Portal', 'Client Portal');
      }
    };
    document.addEventListener('DOMContentLoaded', function () {
      rename();
      new MutationObserver(rename).observe(document.body, { childList: true, subtree: true });
    });
  }
})();
