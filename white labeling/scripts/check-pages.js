/* Page audit for the four portals. Presentation checks only; nothing here touches app data.
 *
 * Run it from any page of the app (the browser console or the preview pane), after signing in or letting it create demo sessions:
 *     const s = document.createElement('script'); s.src = '/scripts/check-pages.js'; document.head.appendChild(s);
 *     // then, once loaded:
 *     CheckPages.run().then(CheckPages.print)
 * Options: CheckPages.run({ portals: ['member'], themes: ['dark'], widths: [1440], surfaces: ['mac'] })
 *
 * For every page, theme, surface and width it reports:
 *   h1       the number of <h1> elements (should be 1)
 *   overflow the page scrolls sideways
 *   empty    buttons with no text, icon or label
 *   contrast text whose contrast against its effective background is under WCAG AA (4.5:1, or 3:1 for large text)
 * Text on a gradient background (the hero cards) is skipped here; those are covered by the scrim values in the theme files.
 */
(function (global) {
  'use strict';
  const PAGES = {
    partner: ['overview', 'claims', 'approvals', 'bridge', 'activity', 'briefings', 'claim', 'admin-partners', 'admin-users'],
    provider: ['dashboard', 'reports', 'approval', 'bills', 'activity'],
    member: ['dashboard', 'family', 'claims', 'utilization', 'care', 'card', 'activity', 'hospitals', 'doctor', 'profile'],
    hr: ['dashboard', 'reports', 'wellbeing', 'briefings', 'downloads']
  };
  const SESSIONS = {
    partner: { id: 'u1', email: 'admin@alphagen.example', name: 'Sara Malik', firstName: 'Sara', role: 'admin', partner: 'AGI', subtitle: 'Alpha General Insurance · Partner admin' },
    provider: { name: 'Usman Tariq', firstName: 'Usman', title: 'Insurance Desk Officer', subtitle: 'Greenview Medical Centre' },
    member: { name: 'Ahmed Raza', firstName: 'Ahmed', subtitle: 'Nimbus Textiles Ltd', employer: 'Nimbus Textiles Ltd' },
    hr: { name: 'Fatima Khan', firstName: 'Fatima', subtitle: 'HR Manager · Nimbus Textiles Ltd', company: { name: 'Nimbus Textiles Ltd', code: 'NTX001' } }
  };
  const ADMIN_SESSION = { id: 'u7', email: 'admin@crescentcare.example', name: 'Adeel Javed', firstName: 'Adeel', role: 'portal_admin', partner: null, subtitle: 'Crescent Care · Portal administrator' };
  const SURFACE_LEVEL = { mac: 'rich', desktop: 'subtle', touch: 'off' };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function ensureSessions() {
    if (!global.CC || !CC.session) return;
    Object.keys(SESSIONS).forEach(k => { try { if (!CC.session.get(k)) CC.session.set(k, SESSIONS[k]); } catch (e) { /* ignore */ } });
  }

  function audit(win) {
    const d = win.document, cv = d.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgba = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const p = cv.getImageData(0, 0, 1, 1).data; return [p[0], p[1], p[2], p[3] / 255]; };
    const lum = ([r, g, b]) => { const f = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
    const over = (t, b) => [t[0] * t[3] + b[0] * (1 - t[3]), t[1] * t[3] + b[1] * (1 - t[3]), t[2] * t[3] + b[2] * (1 - t[3]), 1];
    const fails = [];
    d.querySelectorAll('body *').forEach(e => {
      if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
      const cs = win.getComputedStyle(e);
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return;
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) return;
      if (r.right < 0 || r.bottom < -50 || r.left > win.innerWidth) return;                    // off-screen (skip link, hidden drawers)
      if (e.closest('[hidden], .hidden, .sr-only, .leaflet-container, svg, .skip-link') || e.classList.contains('skip-link')) return;
      const chain = []; let gradient = false;
      if (e.closest('.tabs, .seg, .chips') && (e.classList.contains('active') || e.closest('button.active, .active'))) {   // fill comes from a separate sliding indicator
        const probe = d.createElement('i'); probe.style.cssText = 'position:absolute;background:var(--ink-fill)'; d.body.appendChild(probe); const f = rgba(win.getComputedStyle(probe).backgroundColor); probe.remove(); if (f[3] > .5) chain.push(f);
      }
      for (let n = e; n && n.nodeType === 1; n = n.parentElement) {
        const s = win.getComputedStyle(n);
        if (s.backgroundImage && s.backgroundImage !== 'none' && /gradient/.test(s.backgroundImage) && n !== d.body && n !== d.documentElement) { gradient = true; break; }
        const b = rgba(s.backgroundColor); if (b[3] > 0) chain.push(b); if (b[3] >= .99) break;
      }
      if (gradient) return;
      if (!chain.length || chain[chain.length - 1][3] < .99) chain.push([255, 255, 255, 1]);
      let bg = chain.pop(); while (chain.length) bg = over(chain.pop(), bg);
      const fg = over(rgba(cs.color), bg), a = lum(fg), b2 = lum(bg), ratio = (Math.max(a, b2) + .05) / (Math.min(a, b2) + .05);
      const px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
      if (ratio < (large ? 3 : 4.5)) fails.push({ ratio: +ratio.toFixed(2), el: e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).trim().split(/\s+/).slice(0, 2).join('.'), text: e.textContent.trim().slice(0, 24) });
    });
    const empty = [...d.querySelectorAll('button, a.btn')].filter(b => !b.textContent.trim() && !b.querySelector('svg, img') && !b.getAttribute('aria-label') && !b.title && b.offsetParent).length;
    return {
      themeApplied: d.documentElement.dataset.theme,
      h1: d.querySelectorAll('h1').length,
      overflow: d.documentElement.scrollWidth > win.innerWidth + 1,
      empty, contrast: fails
    };
  }

  async function run(opts) {
    opts = opts || {};
    ensureSessions();
    const portals = opts.portals || Object.keys(PAGES), themes = opts.themes || ['light', 'dark'], widths = opts.widths || [1440], surfaces = opts.surfaces || ['desktop'];
    const results = [], prevTheme = localStorage.getItem('cc.theme'), prevGlass = localStorage.getItem('cc.glass.level');
    const frame = document.createElement('iframe'); frame.style.cssText = 'position:fixed;left:-20000px;top:0;height:900px;border:0'; document.body.appendChild(frame);
    for (const th of themes) for (const sf of surfaces) for (const w of widths) {
      localStorage.setItem('cc.theme', JSON.stringify(th)); localStorage.setItem('cc.glass.level', JSON.stringify(SURFACE_LEVEL[sf] || 'auto')); frame.style.width = w + 'px';
      for (const p of portals) for (const page of PAGES[p]) {
        const url = '/' + p + '/' + page + '.html';
        if (p === 'partner' && global.CC && CC.session) CC.session.set('partner', page.indexOf('admin-') === 0 ? ADMIN_SESSION : SESSIONS.partner);   // the admin pages need the portal-administrator account
        await new Promise(res => { frame.onload = res; frame.src = url; });
        await sleep(1300);
        let r;
        try { r = audit(frame.contentWindow); } catch (e) { r = { error: String(e) }; }
        const redirected = !frame.contentWindow.location.pathname.endsWith(url);
        results.push(Object.assign({ page: url, theme: th, surface: sf, width: w, signedOut: redirected }, r));
      }
    }
    frame.remove();
    if (prevTheme === null) localStorage.removeItem('cc.theme'); else localStorage.setItem('cc.theme', prevTheme);
    if (prevGlass === null) localStorage.removeItem('cc.glass.level'); else localStorage.setItem('cc.glass.level', prevGlass);
    return results;
  }

  function print(results) {
    const bad = results.filter(r => r.error || (r.themeApplied && r.theme && r.themeApplied !== r.theme) || r.signedOut || r.h1 !== 1 || r.overflow || r.empty || (r.contrast && r.contrast.length));
    const lines = [results.length + ' page checks, ' + bad.length + ' with findings'];
    bad.forEach(r => lines.push([r.page, r.theme, r.surface, r.width + 'px', r.signedOut ? 'SIGNED OUT' : '', r.error || '', r.themeApplied && r.themeApplied !== r.theme ? 'THEME NOT APPLIED (' + r.themeApplied + ')' : '',  r.h1 !== 1 ? 'h1=' + r.h1 : '', r.overflow ? 'OVERFLOW' : '', r.empty ? 'empty buttons=' + r.empty : '',
      r.contrast && r.contrast.length ? 'contrast x' + r.contrast.length + ' [' + r.contrast.slice(0, 4).map(f => f.ratio + ' ' + f.el + ' "' + f.text + '"').join(' | ') + ']' : ''].filter(Boolean).join('  ')));
    const out = lines.join('\n'); if (global.console) console.log(out); return out;
  }
  global.CheckPages = { run, print, PAGES };
})(window);
