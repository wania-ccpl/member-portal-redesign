/* LoginShell: one sign-in structure, four branded identities.
   LoginShell.mount('partner' | 'provider' | 'member' | 'hr') applies that portal's colours to the page (call it from <head>, before first paint).
   The hero panel is always a dark, near-black base tinted with the portal's colour and a glow rising from the bottom (assets/css/login.css).
   Colours are never shared between portals: each entry below is the single source for that portal's login identity. */
(function (global) {
  'use strict';
  const PORTALS = {
    partner:  { name: 'Partner In', base: '#140803', glow1: '#FF5B0A', glow2: '#CC2B02', glow3: '#FFE9D3', pill: '#FF7E32', accent: '#CC2B02', accentDark: '#FFAD6D', themeColor: { light: '#FFF5EC', dark: '#140803' } },
    provider: { name: 'Provider', base: '#070B24', glow1: '#2563EB', glow2: '#1D4ED8', glow3: '#BFDBFE', pill: '#60A5FA', accent: '#1D4ED8', accentDark: '#60A5FA', themeColor: { light: '#F8FAFC', dark: '#070B24' } },
    member:   { name: 'Member', base: '#04130B', glow1: '#168B45', glow2: '#104D2B', glow3: '#DCEBDD', pill: '#55D96B', accent: '#104D2B', accentDark: '#55D96B', themeColor: { light: '#F8FAF8', dark: '#04130B' } },
    hr:       { name: 'HR', base: '#0B0614', glow1: '#60358B', glow2: '#542B78', glow3: '#BCA8E8', pill: '#9B82D0', accent: '#60358B', accentDark: '#BCA8E8', themeColor: { light: '#F5EFFB', dark: '#0B0614' } }
  };
  let current = null;
  function mount(key) {
    const p = PORTALS[key]; if (!p) return;
    current = key;
    const r = document.documentElement.style;
    r.setProperty('--login-base', p.base); r.setProperty('--login-glow-1', p.glow1); r.setProperty('--login-glow-2', p.glow2);
    r.setProperty('--login-glow-3', p.glow3); r.setProperty('--login-pill-tint', p.pill);
    r.setProperty('--login-accent', p.accent); r.setProperty('--login-accent-dark', p.accentDark);
    document.documentElement.dataset.login = key;
    let m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
    m.content = p.themeColor[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
  }
  global.LoginShell = { mount, portals: PORTALS, get current() { return current; } };
})(window);
