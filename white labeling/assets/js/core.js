/* ==========================================================================
   Crescent Care Portals — shared core
   - App shell (sidebar, top bar, account menu) for every portal
   - Demo session handling (localStorage)
   - UI helpers: icons, formatting, tables, modals, tabs, toasts, gauges, charts
   Replace the session/auth functions with real API calls when wiring the backend.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------------- Icons (Feather-style, stroke based) ---------------- */
  const ICONS = {
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    pie: '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
    'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    'check-circle': '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    'x-circle': '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    bar: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
    wallet: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M16 15h2"/>',
    card: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
    video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
    'chevron-down': '<polyline points="6 9 12 15 18 9"/>',
    'chevron-left': '<polyline points="15 18 9 12 15 6"/>',
    'chevron-right': '<polyline points="9 18 15 12 9 6"/>',
    'arrow-right': '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    'arrow-left': '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    alert: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    'alert-triangle': '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
    filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
    trending: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    undo: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    bridge: '<path d="M2 18h20"/><path d="M5 18v-6"/><path d="M19 18v-6"/><path d="M2 10c4-5 16-5 20 0"/><path d="M12 18v-9"/>',
    hospital: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
    play: '<polygon points="5 3 19 12 5 21 5 3"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    sort: '<path d="M7 15l5 5 5-5"/><path d="M7 9l5-5 5 5"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    smartphone: '<rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    'map-pin': '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    navigation: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    mic: '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>',
    'mic-off': '<line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/>',
    'video-off': '<path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34l1 1L23 7v10"/><line x1="1" y1="1" x2="23" y2="23"/>',
    'phone-off': '<path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/>',
    sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v3M14 20h7"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
    maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
    'trending-down': '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>',
    palette: '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/>',
    'play-circle': '<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------------- Formatting ---------------- */
  const fmt = {
    money(n, opts) {
      if (n === null || n === undefined || n === '') return '—';
      const v = Number(n);
      const s = Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: (opts && opts.dp) || 0, minimumFractionDigits: (opts && opts.dp) || 0 });
      return (v < 0 ? '-' : '') + 'Rs ' + s;
    },
    compact(n) {
      const v = Number(n) || 0, a = Math.abs(v);
      if (a >= 1e7) return 'Rs ' + (v / 1e6).toFixed(1) + 'M';
      if (a >= 1e6) return 'Rs ' + (v / 1e6).toFixed(2) + 'M';
      if (a >= 1e3) return 'Rs ' + (v / 1e3).toFixed(1) + 'K';
      return 'Rs ' + v.toFixed(0);
    },
    num(n) { return (Number(n) || 0).toLocaleString('en-US'); },
    pct(n, dp) { return (Number(n) || 0).toFixed(dp === undefined ? 0 : dp) + '%'; },
    date(d) {
      if (!d) return 'N/A';
      const x = d instanceof Date ? d : new Date(d);
      if (isNaN(x)) return d;
      return x.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, ' ');
    },
    datetime(d) {
      if (!d) return 'N/A';
      const x = d instanceof Date ? d : new Date(d);
      return fmt.date(x) + ', ' + x.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    },
    initials(name) { return (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join(''); },
    esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  };

  /* ---------------- Status → badge colour ---------------- */
  const STATUS_TONE = {
    'paid': 'success', 'approved': 'success', 'valid claim': 'info', 'processed': 'success', 'active': 'success', 'healthy': 'success',
    'submitted': 'info', 'in payment': 'info', 'pending': 'warning', 'pending review': 'warning', 'pending approval': 'violet',
    'pre-authorization': 'violet', 'pre-auth': 'violet', 'bridge funding': 'violet', 'awaiting finance head': 'warning', 'awaiting selection': 'violet',
    'requirement': 'warning', 'returned': 'warning', 'under review': 'warning', 'outstanding': 'warning',
    'rejected': 'danger', 'rejected claim': 'danger', 'not approved': 'danger', 'disabled': 'danger', 'suspended': 'danger', 'overdrawn': 'danger',
    'withdrawn': '', 'cancelled': '', 'superseded': '', 'closed': ''
  };
  function badge(text, tone) {
    const t = tone !== undefined ? tone : (STATUS_TONE[String(text).toLowerCase()] || '');
    return '<span class="badge ' + t + '">' + fmt.esc(text) + '</span>';
  }

  /* ---------------- Session (demo only) ---------------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  const session = {
    get(portal) { return store.get('cc.session.' + portal, null); },
    set(portal, data) { store.set('cc.session.' + portal, data); },
    clear(portal) { store.del('cc.session.' + portal); }
  };

  /* ---------------- Portal definitions ---------------- */
  const PORTALS = {
    member: {
      name: 'Member Portal', login: 'login.html',
      nav: [['dashboard', 'Dashboard', 'grid'], ['card', 'My Card', 'card'], ['family', 'Family', 'heart'], ['care', 'Care plan', 'activity'], ['utilization', 'Utilization', 'pie'], ['claims', 'My Claims', 'file-text'], ['activity', 'Activity', 'clock'], ['hospitals', 'Hospitals', 'map-pin'], ['doctor', 'Doctor Online', 'video'], ['profile', 'Profile', 'user']],
      groups: { dashboard: 'Main menu', care: 'Claims & care', profile: 'Account' },
      tabs: ['dashboard', 'card', 'claims', 'family']   /* small-screen tab bar; everything else sits under More */
    },
    hr: {
      name: 'HR Portal', login: '../member/login.html?as=hr',
      nav: [['dashboard', 'Dashboard', 'grid'], ['reports', 'Reports', 'bar'], ['wellbeing', 'Wellbeing', 'heart'], ['briefings', 'Briefings', 'mail'], ['downloads', 'Downloads', 'download']],
      groups: { dashboard: 'Main menu', reports: 'Data' }
    },
    provider: {
      name: 'Provider Portal', login: 'login.html',
      nav: [['dashboard', 'Dashboard', 'grid'], ['reports', 'Reports', 'bar'], ['approval', 'Approval', 'clipboard'], ['bills', 'Bills', 'card'], ['activity', 'Activity', 'clock']],
      groups: { dashboard: 'Main menu', reports: 'Claims' }
    },
    partner: {
      name: 'Partner Portal', login: 'login.html',
      nav: [['overview', 'Overview', 'grid'], ['claims', 'Claims', 'file-text'], ['approvals', 'Approvals', 'check-circle'], ['bridge', 'Bridge funding', 'bridge'], ['activity', 'Case activity', 'clock'], ['briefings', 'Briefings', 'mail']],
      adminNav: [['admin-partners', 'Partners', 'building'], ['admin-users', 'Users', 'users']],
      groups: { overview: 'Main menu', claims: 'Claims', 'admin-partners': 'Administration' }
    }
  };

  /* ---------------- Preferences: theme, language ---------------- */
  const ROOT = (document.currentScript && document.currentScript.src || '').replace(/assets\/js\/core\.js.*$/, '');
  const prefs = {
    get theme() {
      const v = store.get('cc.theme', null);
      if (v === 'light' || v === 'dark') return v;
      return 'light';   /* light by default; dark only after the person switches it on */
    },
    /* Urdu is offered in the Member portal only; HR, Provider and Partner always use English */
    get langAllowed() { return !!document.body && document.body.dataset.portal === 'member' && !!document.body.dataset.page; },
    get lang() { return prefs.langAllowed ? store.get('cc.lang', 'en') : 'en'; },
    /* Glass look: 'auto' = on for Mac (and iPhone/iPad), or forced 'on' / 'off' from the account menu */
    get glassPref() { return store.get('cc.glass', 'auto'); },
    get isMac() { const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent; return /Mac|iPhone|iPad|iPod/i.test(p); },
    get glass() {
      const ok = window.CSS && (CSS.supports('backdrop-filter', 'blur(2px)') || CSS.supports('-webkit-backdrop-filter', 'blur(2px)'));
      return false; /* flat, solid surfaces in the current design */
    }
  };
  store.del('cc.brand'); // the client-branding switcher was removed
  if (store.get('cc.themeV', 0) !== 3) { store.del('cc.theme'); store.set('cc.themeV', 3); }
  function applyPrefs() {
    const html = document.documentElement;
    html.dataset.theme = prefs.theme;
    html.lang = prefs.lang === 'ur' ? 'ur' : 'en';
    html.dir = prefs.lang === 'ur' ? 'rtl' : 'ltr';
    html.classList.toggle('glass', prefs.glass);
    if (document.body) {
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = getComputedStyle(document.body).getPropertyValue('--primary').trim() || '#0f766e';
    }
  }
  function setPref(k, v) {
    store.set('cc.' + k, v);
    applyPrefs();
    if (k === 'theme') document.dispatchEvent(new CustomEvent('themechange')); else location.reload();
  }

  /* Urdu dictionary: English text → Urdu. Anything missing stays in English. */
  const UR = {
    'Hey': 'ہیلو', 'Main menu': 'مین مینو', 'Settings': 'ترتیبات', 'Get help': 'مدد حاصل کریں', 'Search': 'تلاش',
    'places': 'مقامات', 'Distances from': 'فاصلہ از',
    'Care plan': 'نگہداشت کا منصوبہ', 'Activity': 'سرگرمی',
    'Places nearby': 'قریبی مقامات', 'All': 'سب', 'Hospitals': 'ہسپتال', 'Labs': 'لیبز', 'Cashless': 'کیش لیس', 'Open now': 'ابھی کھلا',
    'All specialties': 'تمام شعبے', 'Search by name or area': 'نام یا علاقے سے تلاش کریں', 'Call': 'کال', 'Directions': 'راستہ', 'Card': 'کارڈ',
    'Hospital': 'ہسپتال', 'Lab': 'لیب', 'Open 24/7': '24/7 کھلا', 'Legend': 'نشانات', 'You': 'آپ', 'Live · Karachi': 'لائیو · کراچی',
    'Use my location': 'میری لوکیشن استعمال کریں', 'Find a hospital': 'ہسپتال تلاش کریں', 'Open': 'کھلا', 'Closed': 'بند',
    'No places match. Clear a filter to see more.': 'کوئی نتیجہ نہیں۔ کوئی فلٹر ہٹائیں۔', 'Zoom in': 'بڑا کریں', 'Zoom out': 'چھوٹا کریں',
    'The map needs an internet connection. The list still works.': 'نقشے کے لیے انٹرنیٹ درکار ہے۔ فہرست پھر بھی کام کرتی ہے۔',
    'Dashboard': 'ڈیش بورڈ', 'My Card': 'میرا کارڈ', 'Family': 'خاندان', 'Utilization': 'استعمال', 'My Claims': 'میرے کلیمز',
    'Hospitals': 'ہسپتال', 'Doctor Online': 'آن لائن ڈاکٹر', 'Profile': 'پروفائل', 'Log out': 'لاگ آؤٹ',
    'Reports': 'رپورٹس', 'Downloads': 'ڈاؤن لوڈز', 'Approval': 'منظوری', 'Bills': 'بلز', 'Overview': 'جائزہ', 'Claims': 'کلیمز',
    'Approvals': 'منظوریاں', 'Bridge funding': 'برج فنڈنگ', 'Partners': 'پارٹنرز', 'Users': 'صارفین', 'Claim details': 'کلیم کی تفصیل',
    'Member Portal': 'ممبر پورٹل', 'HR Portal': 'ایچ آر پورٹل', 'Provider Portal': 'پرووائیڈر پورٹل', 'Partner Portal': 'پارٹنر پورٹل',
    'Welcome back': 'خوش آمدید', 'Good morning': 'صبح بخیر', 'Good afternoon': 'سہ پہر بخیر', 'Good evening': 'شام بخیر',
    'Notifications': 'اطلاعات', 'Mark all read': 'سب پڑھ لیا', 'No new notifications': 'کوئی نئی اطلاع نہیں',
    'My insurance cards': 'میرے انشورنس کارڈز', 'Profile summary': 'پروفائل کا خلاصہ', 'Claims summary': 'کلیمز کا خلاصہ',
    'Utilization summary': 'استعمال کا خلاصہ', 'Recent claims': 'حالیہ کلیمز', 'Available limits': 'دستیاب حدود', 'For you': 'آپ کے لیے',
    'Family members': 'اہلِ خانہ', 'More Details': 'مزید تفصیل', 'View Claims': 'کلیمز دیکھیں', 'Submit Claim': 'کلیم جمع کریں',
    'Add Claim': 'نیا کلیم', 'Snap receipt': 'رسید کی تصویر لیں', 'Claims in progress': 'زیرِ کارروائی کلیمز', 'Submitted': 'جمع شدہ',
    'Processed': 'مکمل شدہ', 'Find a hospital': 'ہسپتال تلاش کریں', 'Book a consultation': 'مشورہ بُک کریں', 'Show at hospital': 'ہسپتال میں دکھائیں',
    'Add to phone': 'فون میں شامل کریں', 'Download card': 'کارڈ ڈاؤن لوڈ کریں', 'Share': 'شیئر کریں', 'Ask Crescent': 'کریسنٹ سے پوچھیں',
    'Policy details': 'پالیسی کی تفصیل', 'Dependents': 'زیرِ کفالت افراد', 'Individual statistics': 'انفرادی اعداد و شمار',
    'Cover left': 'باقی کوریج', 'Reminders': 'یاد دہانیاں', 'Upcoming consultations': 'آنے والی مشاورت', 'Your family': 'آپ کا خاندان',
    'Tap the card to flip it': 'کارڈ پلٹنے کے لیے اس پر ٹیپ کریں', 'New reimbursement claim': 'نیا ری ایمبرسمنٹ کلیم',
    'Our doctors': 'ہمارے ڈاکٹرز', 'Nearby': 'قریب ترین', 'Open now': 'ابھی کھلا ہے', 'Cashless': 'کیش لیس', 'Directions': 'راستہ',
    'Call': 'کال کریں', 'Book': 'بُک کریں', 'Start guided tour': 'رہنمائی کا دورہ شروع کریں', 'Demo controls': 'ڈیمو کنٹرولز'
  };
  function t(s) { return prefs.lang === 'ur' && UR[s] ? UR[s] : s; }
  function applyI18n(root) {
    if (prefs.lang !== 'ur') return;
    (root || document).querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n || el.textContent.trim();
      el.dataset.i18n = key;
      if (UR[key]) el.textContent = UR[key];
    });
  }

  /* Installable app (PWA) */
  let installEvent = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; document.dispatchEvent(new CustomEvent('installable')); });
  function canInstall() { return !!installEvent; }
  function install() {
    if (!installEvent) return false;
    installEvent.prompt();
    installEvent.userChoice.finally(() => { installEvent = null; });
    return true;
  }
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && ROOT) {
    window.addEventListener('load', () => navigator.serviceWorker.register(ROOT + 'sw.js').catch(() => {}));
  }
  function loadScript(src) {
    return new Promise((res, rej) => {
      if (document.querySelector('script[src="' + src + '"]')) return res();
      const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.body.appendChild(s);
    });
  }

  function greeting() {
    const h = new Date().getHours();
    return t(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
  }

  /* ---------------- App shell ----------------
     Usage: <body data-portal="member" data-page="dashboard" data-title="Dashboard">
            <main id="page"> ...page content... </main>
     The shell wraps #page with sidebar + top bar.
     opts: sideOrg, sideFoot, navCounts, topRight, menuItems, guard,
           notifications(user) → [{ id, icon, tone, title, text, href, at }] */
  function initShell(opts) {
    opts = opts || {};
    const body = document.body;
    const portalKey = body.dataset.portal;
    const portal = PORTALS[portalKey];
    const page = body.dataset.page;
    const title = body.dataset.title || '';
    const user = session.get(portalKey);
    if (!user) { location.replace(portal.login); return null; }

    const navItems = (portalKey === 'partner' && user.role === 'portal_admin') ? portal.adminNav : portal.nav;
    if (opts.guard && !opts.guard(user)) { location.replace(navItems[0][0] + '.html'); return null; }

    const pageEl = document.getElementById('page');
    const app = document.createElement('div');
    app.className = 'app';

    const sideOrg = opts.sideOrg ? '<div class="side-org">' + opts.sideOrg(user) + '</div>' : '';
    const counts = opts.navCounts ? opts.navCounts(user) : {};
    const groups = portal.groups || {};
    const navHtml = navItems.map(([id, label, ic]) =>
      (groups[id] ? '<div class="nav-group">' + t(groups[id]) + '</div>' : '') + '<a href="' + id + '.html" class="' + (id === page ? 'active' : '') + '"' + (id === page ? ' aria-current="page"' : '') + ' title="' + fmt.esc(t(label)) + '">' + icon(ic) + '<span class="nav-label">' + t(label) + '</span>' +
      (counts[id] ? '<span class="count">' + counts[id] + '</span>' : '') + '</a>').join('');

    const notes = opts.notifications ? opts.notifications(user) : null;
    const readKey = 'cc.read.' + portalKey;
    const menuExtra = opts.menuItems ? opts.menuItems(user) : '';

    // Dashboards get a greeting + page search; other pages show their title in the top bar.
    // The page's own <h1> (inside .page-head) is moved into the top bar so it isn't shown twice.
    const dashLike = page === 'dashboard' || page === 'overview';
    const HELLO = {
      member: "Here's your health cover at a glance.",
      hr: "This is what's happening with your company's health programme.",
      provider: "This is what's happening at your hospital this month.",
      partner: "This is what's happening with your claims and your pool."
    };
    const headH1 = pageEl.querySelector('.page-head h1');
    const headP = pageEl.querySelector('.page-head p');
    // the page's own <h1> and intro line move into the top bar so nothing is shown twice
    const pageTitle = dashLike ? t('Hey') + ', ' + (user.firstName || user.name) + ' \u{1F44B}' : (headH1 ? headH1.textContent.trim() : t(title));
    const pageSub = dashLike ? (opts.hello || HELLO[portalKey]) : (headP ? headP.textContent.trim() : '');
    if (headH1) headH1.remove();
    if (headP && !dashLike) headP.remove();
    const useDS = document.documentElement.hasAttribute('data-ds');
    const heroTitle = useDS ? (dashLike ? greeting() + ', ' + (user.firstName || user.name) : (headH1 ? headH1.textContent.trim() : t(title))) : '';
    const heroTitleBar = useDS ? (headH1 ? headH1.textContent.trim() : t(title)) : pageTitle;
    const today = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    const roundBtn = (attrs, ic, label) => '<button class="round-btn" ' + attrs + ' aria-label="' + label + '" title="' + label + '">' + ic + '</button>';

    app.innerHTML =
      '<aside class="sidebar" id="sidebar">' +
        '<div class="brand"><img class="brand-logo" src="' + ROOT + 'assets/brand/logo.png" alt="Crescent Care">' +
          (useDS && global.DS && global.DS.config
          ? '<div class="brand-text"><strong class="wordmark">' + fmt.esc(global.DS.config.wordmark) + '</strong><span>' + fmt.esc(global.DS.config.tagline) + '</span></div>'
          : '<div class="brand-text"><strong>Crescent Care</strong><span>' + t(portal.name) + '</span></div>') +
          '<button class="rail-toggle" data-rail aria-label="Expand or collapse menu">' + icon('chevron-right', 'ic-sm') + '</button></div>' +
        sideOrg +
        '<nav class="nav">' + navHtml + '</nav>' +
        '<div class="side-foot">' +
          (opts.sideFoot ? opts.sideFoot(user) : '') +
          '<div class="side-links">' +
            '<button type="button" data-settings>' + icon('settings') + '<span class="nav-label">' + t('Settings') + '</span></button>' +
            '<button type="button" data-help>' + icon('help') + '<span class="nav-label">' + t('Get help') + '</span></button>' +
            '<button type="button" class="danger" data-logout>' + icon('logout') + '<span class="nav-label">' + t('Log out') + '</span></button>' +
          '</div>' +
        '</div>' +
      '</aside>' +
      '<div class="backdrop" data-close-nav></div>' +
      '<div class="main">' +
        '<header class="topbar">' +
          roundBtn('data-open-nav', icon('menu'), 'Open menu').replace('round-btn', 'round-btn menu-btn') +
          (useDS
            ? '<nav class="crumbs" aria-label="Breadcrumb"><a href="' + navItems[0][0] + '.html">' + fmt.esc(t(portal.name)) + '</a><span aria-hidden="true">/</span><span aria-current="page">' + fmt.esc(heroTitleBar) + '</span></nav>' +
              '<span class="top-date-chip">' + today + '</span>'
            : '<div class="top-titles"><h1 class="top-title">' + fmt.esc(pageTitle) + '</h1>' + (pageSub ? '<p class="top-sub">' + fmt.esc(pageSub) + '</p>' : '') + '</div>') +
          '<div class="spacer"></div>' +
          (useDS
            ? '<button type="button" class="palette-btn" data-palette aria-label="Search or jump to a page (Ctrl K)">' + icon('search') + '<span>Search or jump to\u2026</span><kbd>Ctrl K</kbd></button>'
            : '<label class="top-search">' + icon('search') + '<input type="search" placeholder="' + t('Search') + '" data-jump list="cc-pages" aria-label="Search pages"></label>' +
              '<datalist id="cc-pages">' + navItems.map(n => '<option value="' + fmt.esc(t(n[1])) + '">').join('') + '</datalist>') +
          (opts.topRight ? opts.topRight(user) : '') +
          roundBtn('data-install', icon('smartphone'), 'Install app').replace('round-btn', 'round-btn hidden') +
          (prefs.langAllowed ? '<button class="round-btn top-lang" data-lang title="اردو / English" aria-label="Change language">' + (prefs.lang === 'ur' ? 'EN' : 'اردو') + '</button>' : '') +
          roundBtn('data-theme-toggle', icon(prefs.theme === 'dark' ? 'sun' : 'moon'), 'Dark / light mode') +
          (notes ? '<div class="account notif">' + roundBtn('data-notif', icon('bell') + '<span class="dot-count hidden" id="notif-count"></span>', 'Notifications') +
            '<div class="menu notif-menu" id="notif-menu"></div></div>' : '') +
          '<div class="account">' +
            '<button data-account class="avatar-btn user-chip" aria-label="Account menu" aria-haspopup="menu" aria-expanded="false"><span class="avatar">' + fmt.initials(user.name) + '</span><span class="uc-text"><strong>' + fmt.esc(user.name) + '</strong><span>' + fmt.esc(user.title || t(portal.name)) + '</span></span></button>' +
            '<div class="menu" id="account-menu">' +
              '<div class="menu-head"><strong>' + fmt.esc(user.name) + '</strong><span class="muted small">' + fmt.esc(user.subtitle || '') + '</span></div>' +
              menuExtra +
              '<button class="menu-item danger" data-logout>' + icon('logout') + t('Log out') + '</button>' +
            '</div>' +
          '</div>' +
        '</header>' +
        '<div class="content" id="content"></div>' +
      '</div>' +
      (useDS
        ? '<nav class="bottom-bar" aria-label="Main">' + (portal.tabs ? portal.tabs.map(id => navItems.find(n => n[0] === id)) : navItems.slice(0, 4)).map(([id, label, ic]) =>
            '<a href="' + id + '.html" class="' + (id === page ? 'active' : '') + '"' + (id === page ? ' aria-current="page"' : '') + '>' + icon(ic) + '<span>' + t(label.replace('Bridge funding', 'Bridge')) + '</span>' +
            (counts[id] ? '<i class="bb-count">' + counts[id] + '</i>' : '') + '</a>').join('') +
          '<button type="button" data-more>' + icon('menu') + '<span>' + t('More') + '</span></button></nav>'
        : '');

    pageEl.parentNode.insertBefore(app, pageEl);
    app.querySelector('#content').appendChild(pageEl);
    if (useDS) {
      const hero = document.createElement('header');
      hero.className = 'page-hero';
      hero.innerHTML = '<div class="ph-text"><h1>' + fmt.esc(heroTitle) + '</h1>' + (pageSub ? '<p>' + fmt.esc(pageSub) + '</p>' : '') + '</div><div class="ph-actions"></div>';
      const head = pageEl.querySelector('.page-head'), acts = hero.querySelector('.ph-actions');
      if (head) { Array.from(head.children).forEach(ch => { if (ch.children.length || ['BUTTON', 'A', 'SELECT', 'INPUT', 'LABEL'].includes(ch.tagName)) acts.appendChild(ch); }); head.remove(); }
      pageEl.parentNode.insertBefore(hero, pageEl);
    }
    if (!pageEl.hasAttribute('tabindex')) pageEl.setAttribute('tabindex', '-1');
    const skip = document.createElement('a'); skip.className = 'skip-link'; skip.href = '#page'; skip.textContent = 'Skip to content';
    skip.addEventListener('click', e => { e.preventDefault(); pageEl.focus(); });
    document.body.insertBefore(skip, document.body.firstChild);
    app.querySelector('nav.nav').setAttribute('aria-label', 'Main');

    // expandable icon rail (remembered)
    if (store.get('cc.rail', true)) body.classList.add('rail-open');
    app.querySelector('[data-rail]').addEventListener('click', () => {
      body.classList.toggle('rail-open');
      store.set('cc.rail', body.classList.contains('rail-open'));
    });
    // page search: jump to a page by name
    const jump = app.querySelector('[data-jump]');
    if (jump) {
      const go = () => {
        const q = jump.value.trim().toLowerCase(); if (!q) return;
        const hit = navItems.find(n => t(n[1]).toLowerCase().includes(q) || n[1].toLowerCase().includes(q));
        if (hit) location.href = hit[0] + '.html'; else toast('No page called "' + jump.value + '"', 'info');
      };
      jump.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      jump.addEventListener('change', () => { if (navItems.some(n => t(n[1]) === jump.value)) go(); });
    }
    if (!document.querySelector('.toasts')) {
      const tt = document.createElement('div'); tt.className = 'toasts'; document.body.appendChild(tt);
    }

    // interactions
    const menus = Array.from(app.querySelectorAll('.menu'));
    const menu = app.querySelector('#account-menu');
    app.querySelector('[data-account]').addEventListener('click', e => {
      e.stopPropagation();
      menus.forEach(m => { if (m !== menu) m.classList.remove('open'); });
      menu.classList.toggle('open');
      e.currentTarget.setAttribute('aria-expanded', menu.classList.contains('open'));
    });
    const syncExpanded = () => { const b = app.querySelector('[data-account]'); if (b) b.setAttribute('aria-expanded', menu.classList.contains('open')); };
    document.addEventListener('click', e => { menus.forEach(m => { if (!m.contains(e.target)) m.classList.remove('open'); }); syncExpanded(); });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      menus.forEach(m => m.classList.remove('open')); syncExpanded(); body.classList.remove('nav-open');
    });
    app.querySelectorAll('[data-logout]').forEach(b => b.addEventListener('click', () => {
      session.clear(portalKey);
      location.href = portal.login;
    }));
    const setBtn = app.querySelector('[data-settings]');
    if (setBtn) setBtn.addEventListener('click', () => { body.classList.remove('nav-open'); if (useDS && global.PartnerUI) global.PartnerUI.openSettings(); else if (global.Notify) global.Notify.openPrefs(portalKey); });
    const helpBtn = app.querySelector('[data-help]');
    if (helpBtn) helpBtn.addEventListener('click', () => {
      body.classList.remove('nav-open');
      modal({
        title: t('Get help'),
        body: '<p class="muted" style="margin-top:0">We are here around the clock.</p><div class="kv cols-2"><div><span>24/7 helpline</span><strong>042-111-000-222</strong></div><div><span>Portal</span><strong>' + fmt.esc(t(portal.name)) + '</strong></div></div>',
        actions: [{ label: 'Close' }].concat(global.CCDemo ? [{ label: icon('play-circle', 'ic-sm') + 'Start guided tour', cls: 'primary', onClick: m => { m.close(); global.CCDemo.startTour(); } }] : [])
      });
    });
    app.querySelector('[data-open-nav]').addEventListener('click', () => body.classList.add('nav-open'));
    app.querySelector('[data-close-nav]').addEventListener('click', () => body.classList.remove('nav-open'));
    const langBtn = app.querySelector('[data-lang]');
    if (langBtn) langBtn.addEventListener('click', () => setPref('lang', prefs.lang === 'ur' ? 'en' : 'ur'));
    const themeBtn = app.querySelector('[data-theme-toggle]');
    themeBtn.addEventListener('click', () => setPref('theme', prefs.theme === 'dark' ? 'light' : 'dark'));
    document.addEventListener('themechange', () => { themeBtn.innerHTML = icon(prefs.theme === 'dark' ? 'sun' : 'moon'); });
    const inst = app.querySelector('[data-install]');
    const showInstall = () => inst.classList.toggle('hidden', !canInstall());
    document.addEventListener('installable', showInstall);
    showInstall();
    inst.addEventListener('click', () => install());

    // notifications
    if (notes) {
      const panel = app.querySelector('#notif-menu');
      const renderNotes = () => {
        const read = store.get(readKey, []);
        const unread = notes.filter(n => !read.includes(n.id)).length;
        const cnt = app.querySelector('#notif-count');
        cnt.textContent = unread;
        cnt.classList.toggle('hidden', !unread);
        panel.innerHTML = '<div class="menu-head row between"><strong>' + t('Notifications') + '</strong>' +
          (unread ? '<button class="btn sm ghost" data-read-all>' + t('Mark all read') + '</button>' : '') + '</div>' +
          (notes.length ? notes.map(n => '<a class="notif-item ' + (read.includes(n.id) ? '' : 'unread') + '" href="' + (n.href || '#') + '" data-nid="' + n.id + '">' +
            '<span class="tile-ic ' + (n.tone || '') + '">' + icon(n.icon || 'bell', 'ic-sm') + '</span>' +
            '<span class="notif-text"><strong>' + fmt.esc(n.title) + '</strong><span>' + fmt.esc(n.text) + '</span>' + (n.at ? '<em>' + fmt.esc(n.at) + '</em>' : '') + '</span></a>').join('')
            : '<div class="empty-state small">' + t('No new notifications') + '</div>');
      };
      renderNotes();
      app.querySelector('[data-notif]').addEventListener('click', e => {
        e.stopPropagation();
        menus.forEach(m => { if (m !== panel) m.classList.remove('open'); });
        panel.classList.toggle('open');
      });
      panel.addEventListener('click', e => {
        e.stopPropagation();
        if (e.target.closest('[data-read-all]')) { store.set(readKey, notes.map(n => n.id)); renderNotes(); return; }
        const a = e.target.closest('[data-nid]');
        if (!a) return;
        const r = store.get(readKey, []);
        if (!r.includes(a.dataset.nid)) { r.push(a.dataset.nid); store.set(readKey, r); }
        if (a.getAttribute('href') === '#') { e.preventDefault(); renderNotes(); }
      });
    }

    bindTabs(document);
    // decorate collapsible filter headers + show active filters as removable chips
    document.querySelectorAll('.filters').forEach(decorateFilters);
    applyI18n(document);
    // portal extras: demo controls everywhere, AI assistant in the member portal
    if (ROOT) {
      loadScript(ROOT + 'assets/js/demo.js');
      loadScript(ROOT + 'assets/js/cases.js');
      if (portalKey === 'member') loadScript(ROOT + 'assets/js/assistant.js');
    }
    return user;
  }

  /* ---------------- Filter chips ----------------
     <details class="filters"><summary>Filters</summary> … fields with [name] … </details>
     Active fields show as "Label: value ×" chips next to the summary, plus "Clear all (n)". */
  function decorateFilters(box) {
    const s = box.querySelector(':scope > summary');
    if (!s || s.dataset.decorated) return;
    s.dataset.decorated = '1';
    s.innerHTML = '<span class="filter-ic">' + icon('filter', 'ic-sm') + '</span><span>' + s.innerHTML + '</span><span class="chip-row"></span>' + icon('chevron-down', 'chev');
    const row = s.querySelector('.chip-row');
    const fieldLabel = f => { const l = f.closest('.field') && f.closest('.field').querySelector('label'); return l ? l.textContent.replace('*', '').trim() : f.name; };
    const valueText = f => f.tagName === 'SELECT' ? f.options[f.selectedIndex].text : f.type === 'date' ? fmt.date(f.value) : f.value;
    const active = () => Array.from(box.querySelectorAll('[name]')).filter(f => f.type !== 'checkbox' && f.type !== 'radio' && f.value.trim());
    const update = () => {
      const list = active();
      row.innerHTML = list.map(f => '<button type="button" class="fchip" data-clear-field="' + f.name + '">' + fmt.esc(fieldLabel(f)) + ': ' + fmt.esc(valueText(f)) + icon('x', 'ic-sm') + '</button>').join('') +
        (list.length > 1 ? '<button type="button" class="fchip-clear" data-clear-all>Clear all (' + list.length + ')</button>' : '');
    };
    const clear = fields => {
      fields.forEach(f => { f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); });
      const apply = box.querySelector('#apply'); if (apply) apply.click();
      update();
    };
    row.addEventListener('click', e => {
      const one = e.target.closest('[data-clear-field]'), all = e.target.closest('[data-clear-all]');
      if (!one && !all) return;
      e.preventDefault(); e.stopPropagation();
      clear(all ? active() : [box.querySelector('[name="' + one.dataset.clearField + '"]')]);
    });
    box.addEventListener('input', update);
    box.addEventListener('change', update);
    box.addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('.chip-row')) setTimeout(update); });
    update();
  }

  /* ---------------- Visual helpers (reference style) ---------------- */
  // Trend pill: CC.delta(current, previous, { invert: true }) → "↑ 12.5%" (green when good, red when bad)
  function delta(cur, prev, o) {
    o = o || {};
    if (!prev) return '';
    const pct = (cur - prev) / Math.abs(prev) * 100;
    if (Math.abs(pct) < 0.05) return '<span class="delta flat">0%</span>';
    const up = pct > 0, good = o.invert ? !up : up;
    return '<span class="delta ' + (good ? 'good' : 'bad') + '">' + (up ? '↑' : '↓') + ' ' + Math.abs(pct).toFixed(pct && Math.abs(pct) < 10 ? 2 : 1) + '%</span>';
  }
  // Small sparkline for KPI cards: CC.spark([values]) → inline SVG (line + soft area)
  function spark(values, o) {
    o = o || {};
    const v = (values || []).map(Number);
    if (v.length < 2) return '';
    const W = 92, H = 34, max = Math.max(...v), min = Math.min(...v), rng = (max - min) || 1;
    const pts = v.map((y, i) => [i / (v.length - 1) * W, H - 3 - (y - min) / rng * (H - 8)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="spark-area" d="' + line + ' L' + W + ' ' + H + ' L0 ' + H + ' Z"/><path class="spark-line" d="' + line + '"/></svg>';
  }
  // Decorative flowing lines (used on callouts, status cards and sign-in panels)
  function waves(cls) {
    let p = '';
    for (let i = 0; i < 22; i++) {
      const y = 20 + i * 7, k = i * 4;
      p += '<path d="M-10 ' + (y + 40) + ' C 60 ' + (y - 30 + k) + ', 130 ' + (y + 90 - k) + ', 200 ' + (y + 10) + ' S 290 ' + (y - 40 + k / 2) + ', 330 ' + (y + 30) + '"/>';
    }
    return '<svg class="waves ' + (cls || '') + '" viewBox="0 0 300 220" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".7">' + p + '</svg>';
  }
  // Status cards with a coloured header band. items: [{ title, value, delta, sub, tone: 'blue'|'orange'|'yellow'|'green'|'pink', href, key }]
  function bandCards(items, o) {
    o = o || {};
    return '<div class="bands">' + items.map(it => {
      const tag = it.href ? 'a' : (it.key ? 'button' : 'div');
      return '<' + tag + ' class="band-card band-' + (it.tone || 'blue') + (it.active ? ' active' : '') + '"' + (it.href ? ' href="' + it.href + '"' : '') + (it.key ? ' type="button" data-band="' + it.key + '"' : '') + '>' +
        '<div class="band-head">' + fmt.esc(it.title) + '</div>' +
        '<div class="band-body">' + waves('band-waves') + '<span class="band-num">' + it.value + '</span>' +
          '<span class="band-meta">' + (it.delta || '') + '<span class="band-sub">' + fmt.esc(it.sub || '') + '</span></span></div></' + tag + '>';
    }).join('') + '</div>';
  }
  // Big callout card: { icon, value, unit, text (html allowed), href, waves }
  function callout(c) {
    return '<div class="callout' + (c.waves ? ' has-waves' : '') + '">' + (c.waves ? waves('callout-waves') : '') +
      '<span class="callout-ic">' + icon(c.icon || 'check') + '</span>' +
      '<div class="callout-big"><strong>' + c.value + '</strong> ' + fmt.esc(c.unit || '') + '</div>' +
      '<p>' + c.text + '</p></div>';
  }
  function calloutPair(a, b, href) {
    return '<div class="callout-pair">' + callout(a) + '<a class="callout-link" href="' + (href || '#') + '" aria-label="Open">' + icon('arrow-right') + '</a>' + callout(Object.assign({ waves: true }, b)) + '</div>';
  }

  /* ---------------- Tabs ----------------
     <div class="tabs" data-tabs="grp"><button data-tab="a" class="active">A</button>...</div>
     <section data-tab-panel="grp:a">...</section> */
  function bindTabs(root) {
    root.querySelectorAll('[data-tabs]').forEach(bar => {
      if (bar.dataset.bound) return;
      bar.dataset.bound = '1';
      const grp = bar.dataset.tabs;
      bar.addEventListener('click', e => {
        const b = e.target.closest('[data-tab]');
        if (!b) return;
        activateTab(grp, b.dataset.tab);
      });
    });
  }
  function activateTab(grp, tab) {
    const bar = document.querySelector('[data-tabs="' + grp + '"]');
    if (!bar) return;
    bar.setAttribute('role', 'tablist');
    bar.querySelectorAll('[data-tab]').forEach(x => { const on = x.dataset.tab === tab; x.classList.toggle('active', on); x.setAttribute('role', 'tab'); x.setAttribute('aria-selected', on); });
    document.querySelectorAll('[data-tab-panel^="' + grp + ':"]').forEach(p => p.classList.toggle('hidden', p.dataset.tabPanel !== grp + ':' + tab));
    bar.dispatchEvent(new CustomEvent('tabchange', { detail: tab }));
  }

  /* ---------------- Toasts ---------------- */
  function toast(msg, type) {
    let wrap = document.querySelector('.toasts');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toasts'; document.body.appendChild(wrap); }
    const t = document.createElement('div');
    t.className = 'toast ' + (type || 'success');
    t.innerHTML = icon(type === 'error' ? 'x-circle' : type === 'info' ? 'alert' : 'check-circle') + '<span>' + fmt.esc(msg) + '</span>';
    wrap.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, 3200);
    setTimeout(() => t.remove(), 3600);
  }

  /* ---------------- Modal ----------------
     CC.modal({ title, body, size:'lg', actions:[{label, cls, onClick(m)}] }) → { el, close, setBody, setActions } */
  function modal(o) {
    const ov = document.createElement('div');
    ov.className = 'modal-overlay' + (o.side ? ' side' : '');
    const tid = 'mt-' + Math.random().toString(36).slice(2, 7);
    const opener = document.activeElement;
    ov.innerHTML = '<div class="modal ' + (o.size || '') + '" role="dialog" aria-modal="true" aria-labelledby="' + tid + '">' +
      '<div class="modal-head"><div><h2 id="' + tid + '">' + (o.title || '') + '</h2>' + (o.subtitle ? '<div class="muted small">' + o.subtitle + '</div>' : '') + '</div>' +
      '<button class="btn icon ghost" data-close aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body"></div><div class="modal-foot"></div></div>';
    const m = {
      el: ov,
      body: ov.querySelector('.modal-body'),
      close() { ov.remove(); document.removeEventListener('keydown', onKey); if (opener && opener.focus && document.contains(opener)) opener.focus(); if (o.onClose) o.onClose(); },
      setBody(html) { m.body.innerHTML = html; },
      setTitle(html) { ov.querySelector('.modal-head h2').innerHTML = html; },
      setActions(actions) {
        const foot = ov.querySelector('.modal-foot');
        foot.innerHTML = '';
        foot.classList.toggle('hidden', !actions || !actions.length);
        (actions || []).forEach(a => {
          const b = document.createElement('button');
          b.className = 'btn ' + (a.cls || '');
          b.innerHTML = a.label;
          if (a.disabled) b.disabled = true;
          if (a.id) b.id = a.id;
          b.addEventListener('click', () => a.onClick ? a.onClick(m, b) : m.close());
          foot.appendChild(b);
        });
      }
    };
    function onKey(e) {
      if (e.key === 'Escape') { m.close(); return; }
      if (e.key !== 'Tab') return;
      const f = [...ov.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !ov.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !ov.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
    if (typeof o.body === 'string') m.body.innerHTML = o.body; else if (o.body) m.body.appendChild(o.body);
    m.setActions(o.actions === undefined ? [{ label: 'Close' }] : o.actions);
    ov.querySelector('[data-close]').addEventListener('click', () => m.close());
    ov.addEventListener('mousedown', e => { if (e.target === ov) m.close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(ov);
    const firstField = ov.querySelector('.modal-body input:not([type=hidden]),.modal-body select,.modal-body textarea,.modal-foot .btn.primary') || ov.querySelector('.modal-foot .btn') || ov.querySelector('[data-close]');
    if (firstField) setTimeout(() => firstField.focus({ preventScroll: true }), 30);
    return m;
  }
  function confirmDialog(title, html, okLabel, okCls) {
    return new Promise(resolve => {
      modal({
        title, body: html, onClose: () => resolve(false),
        actions: [{ label: 'Cancel', onClick: m => m.close() }, { label: okLabel || 'Confirm', cls: okCls || 'primary', onClick: m => { resolve(true); m.close(); } }]
      });
    });
  }

  /* ---------------- Data table ----------------
     CC.table(el, { columns:[{key,label,num,render(row,i),sort:true}], rows, pageSize, empty, rowNumbers,
                    selectable(row) → bool, onSelect(selectedRows), onRowClick(row), footer(rows) → html }) */
  function table(el, o) {
    if (typeof el === 'string') el = document.querySelector(el);
    const state = { rows: o.rows || [], page: 0, size: o.pageSize || 10, sortKey: o.sortKey || null, sortDir: o.sortDir || 1, selected: new Set() };
    const keyOf = o.rowKey || (r => r.id);

    function sorted() {
      if (!state.sortKey) return state.rows;
      const col = o.columns.find(c => c.key === state.sortKey);
      const val = col && col.sortValue ? col.sortValue : (r => r[state.sortKey]);
      return state.rows.slice().sort((a, b) => {
        const x = val(a), y = val(b);
        return (x > y ? 1 : x < y ? -1 : 0) * state.sortDir;
      });
    }

    function render() {
      const all = sorted();
      const pages = Math.max(1, Math.ceil(all.length / state.size));
      if (state.page >= pages) state.page = pages - 1;
      const start = state.page * state.size;
      const rows = all.slice(start, start + state.size);
      const sel = !!o.selectable;
      const selectableOnPage = sel ? rows.filter(o.selectable) : [];
      const allChecked = selectableOnPage.length && selectableOnPage.every(r => state.selected.has(keyOf(r)));

      let h = '<div class="table-wrap"><table class="table"><thead><tr>';
      if (sel) h += '<th style="width:36px"><input type="checkbox" data-all ' + (allChecked ? 'checked' : '') + (selectableOnPage.length ? '' : ' disabled') + ' aria-label="Select all"></th>';
      if (o.rowNumbers) h += '<th style="width:48px">#</th>';
      o.columns.forEach(c => {
        const arrow = state.sortKey === c.key ? (state.sortDir > 0 ? ' ▲' : ' ▼') : '';
        h += '<th class="' + (c.num ? 'num ' : '') + (c.sort ? 'sortable' : '') + '" data-sort="' + (c.sort ? c.key : '') + '">' + c.label + arrow + '</th>';
      });
      h += '</tr></thead><tbody>';
      if (!rows.length) {
        h += '<tr><td class="empty" colspan="' + (o.columns.length + (sel ? 1 : 0) + (o.rowNumbers ? 1 : 0)) + '">' + (o.empty || 'No records found') + '</td></tr>';
      }
      rows.forEach((r, i) => {
        const k = keyOf(r);
        const isSel = state.selected.has(k);
        h += '<tr data-key="' + fmt.esc(k) + '" class="' + (o.onRowClick ? 'clickable ' : '') + (isSel ? 'selected' : '') + '">';
        if (sel) h += '<td><input type="checkbox" data-row ' + (isSel ? 'checked' : '') + (o.selectable(r) ? '' : ' disabled') + ' aria-label="Select row"></td>';
        if (o.rowNumbers) h += '<td class="muted">' + (start + i + 1) + '</td>';
        o.columns.forEach(c => {
          const v = c.render ? c.render(r, start + i) : fmt.esc(r[c.key]);
          h += '<td data-label="' + fmt.esc(c.label || '') + '" class="' + (c.num ? 'num' : '') + (c.cls ? ' ' + c.cls : '') + '">' + (v === undefined || v === null || v === '' ? '—' : v) + '</td>';
        });
        h += '</tr>';
      });
      h += '</tbody>';
      if (o.footer && all.length) h += '<tfoot>' + o.footer(all) + '</tfoot>';
      h += '</table></div>';
      if (o.paging !== false) {
        h += '<div class="pager"><div class="info">' + (all.length ? 'Showing ' + (start + 1) + '–' + (start + rows.length) + ' of ' + all.length : '0 records') + '</div>' +
          '<div class="row pager-nav"><span class="pager-count">' + (state.page + 1) + ' of ' + pages + '</span>' +
          '<button class="sq-btn" data-prev aria-label="Previous page" ' + (state.page === 0 ? 'disabled' : '') + '>' + icon('chevron-left', 'ic-sm') + '</button>' +
          '<button class="sq-btn" data-next aria-label="Next page" ' + (state.page >= pages - 1 ? 'disabled' : '') + '>' + icon('chevron-right', 'ic-sm') + '</button></div></div>';
      }
      el.innerHTML = h;
      rowIndex = {};
      rows.forEach(r => { rowIndex[keyOf(r)] = r; });
    }
    let rowIndex = {};

    el.addEventListener('click', e => {
      if (e.target.closest('[data-prev]')) { state.page--; render(); return; }
      if (e.target.closest('[data-next]')) { state.page++; render(); return; }
      const th = e.target.closest('th[data-sort]');
      if (th && th.dataset.sort) {
        if (state.sortKey === th.dataset.sort) state.sortDir *= -1; else { state.sortKey = th.dataset.sort; state.sortDir = 1; }
        render(); return;
      }
      if (e.target.matches('[data-all]')) {
        const all = sorted().slice(state.page * state.size, state.page * state.size + state.size).filter(o.selectable);
        all.forEach(r => e.target.checked ? state.selected.add(keyOf(r)) : state.selected.delete(keyOf(r)));
        render(); fireSelect(); return;
      }
      if (e.target.matches('[data-row]')) {
        const k = e.target.closest('tr').dataset.key;
        const r = rowIndex[k];
        if (e.target.checked) state.selected.add(keyOf(r)); else state.selected.delete(keyOf(r));
        render(); fireSelect(); return;
      }
      const act = e.target.closest('[data-action]');
      if (act && o.onAction) {
        const k = act.closest('tr').dataset.key;
        o.onAction(act.dataset.action, rowIndex[k], act);
        return;
      }
      if (o.onRowClick && !e.target.closest('button, a, input')) {
        const tr = e.target.closest('tbody tr[data-key]');
        if (tr && rowIndex[tr.dataset.key]) o.onRowClick(rowIndex[tr.dataset.key]);
      }
    });
    function fireSelect() {
      if (o.onSelect) o.onSelect(state.rows.filter(r => state.selected.has(keyOf(r))));
    }

    render();
    return {
      setRows(rows, keepPage) { state.rows = rows; if (!keepPage) state.page = 0;
        const keys = new Set(rows.filter(o.selectable || (() => false)).map(keyOf));
        state.selected.forEach(k => { if (!keys.has(k)) state.selected.delete(k); });
        render(); fireSelect(); },
      getRows() { return sorted(); },
      getSelected() { return state.rows.filter(r => state.selected.has(keyOf(r))); },
      clearSelection() { state.selected.clear(); render(); fireSelect(); },
      setSort(key, dir) { state.sortKey = key; state.sortDir = dir || 1; render(); },
      render
    };
  }

  /* ---------------- Filters helper ----------------
     Reads all [name] fields inside a container into an object. */
  function readForm(container) {
    const o = {};
    container.querySelectorAll('[name]').forEach(f => {
      if (f.type === 'checkbox') o[f.name] = f.checked;
      else if (f.type === 'radio') { if (f.checked) o[f.name] = f.value; }
      else o[f.name] = f.value.trim();
    });
    return o;
  }
  function clearForm(container) {
    container.querySelectorAll('[name]').forEach(f => {
      if (f.type === 'checkbox' || f.type === 'radio') f.checked = false; else f.value = '';
    });
  }
  const has = (hay, needle) => !needle || String(hay || '').toLowerCase().includes(String(needle).toLowerCase());

  /* ---------------- CSV export ---------------- */
  function exportCsv(filename, columns, rows) {
    const esc = v => '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"';
    const lines = [columns.map(c => esc(c.label)).join(',')].concat(rows.map(r => columns.map(c => esc(c.csv ? c.csv(r) : r[c.key])).join(',')));
    downloadBlob(filename, lines.join('\r\n'), 'text/csv');
  }
  function downloadBlob(filename, content, type) {
    const blob = new Blob([content], { type: type || 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------------- Gauge (semi-circle SVG) ---------------- */
  function gauge(pct, o) {
    o = o || {};
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    const color = o.color || (p >= 85 ? 'var(--danger)' : p >= 60 ? 'var(--warning)' : 'var(--primary)');
    const r = 70, c = Math.PI * r, off = c * (1 - p / 100);
    return '<div class="gauge"><svg viewBox="0 0 180 110">' +
      '<path d="M20 95 A70 70 0 0 1 160 95" fill="none" stroke="var(--neutral-soft)" stroke-width="16" stroke-linecap="round"/>' +
      '<path d="M20 95 A70 70 0 0 1 160 95" fill="none" stroke="' + color + '" stroke-width="16" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/>' +
      '<text x="90" y="90" text-anchor="middle" class="g-val">' + p.toFixed(o.dp || 0) + '%</text></svg>' +
      (o.label ? '<div class="g-label">' + o.label + '</div>' : '') + (o.sub ? '<div class="g-sub">' + o.sub + '</div>' : '') + '</div>';
  }

  /* ---------------- Misc ---------------- */
  function qs(name) { return new URLSearchParams(location.search).get(name); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
  function monthCalendar(date) {
    const d = date || new Date();
    const y = d.getFullYear(), m = d.getMonth();
    const first = new Date(y, m, 1);
    const startDay = (first.getDay() + 6) % 7; // Monday first
    const daysIn = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    let h = '<div class="row between mb-8"><strong>' + d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + '</strong></div><table class="cal"><thead><tr>' +
      ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(x => '<th>' + x + '</th>').join('') + '</tr></thead><tbody><tr>';
    let cell = 0;
    for (let i = 0; i < startDay; i++, cell++) h += '<td class="other"><span>' + (prevDays - startDay + i + 1) + '</span></td>';
    for (let day = 1; day <= daysIn; day++, cell++) {
      if (cell % 7 === 0 && cell) h += '</tr><tr>';
      h += '<td class="' + (day === d.getDate() ? 'today' : '') + '"><span>' + day + '</span></td>';
    }
    let n = 1;
    while (cell % 7 !== 0) { h += '<td class="other"><span>' + (n++) + '</span></td>'; cell++; }
    return h + '</tr></tbody></table>';
  }
  /* Simulated document download (no backend yet) */
  function fakeDownload(name, text) {
    downloadBlob(name.replace(/\s+/g, '-') + '.txt', text || ('Crescent Care\n' + name + '\n\nPlaceholder file — connect this button to the real document endpoint.'));
    toast('Downloading ' + name);
  }

  applyPrefs();

  /* ---------------- Accessibility pass ----------------
     Links every form control to a visible label (or gives it an aria-label), also for content rendered later. */
  function a11yPass() {
    document.querySelectorAll('input:not([type=hidden]),select,textarea').forEach(el => {
      if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.closest('label')) return;
      if (el.id && document.querySelector('label[for="' + el.id.replace(/"/g, '\\"') + '"]')) return;
      const field = el.closest('.field');
      const lab = field && field.querySelector('label');
      if (lab && !lab.htmlFor && !lab.contains(el)) {
        if (!el.id) el.id = 'f-' + Math.random().toString(36).slice(2, 8);
        lab.htmlFor = el.id; return;
      }
      const name = el.placeholder || el.title || el.name || el.id;
      if (name) el.setAttribute('aria-label', String(name).replace(/[-_]+/g, ' '));
    });
  }
  let a11yTimer;
  const queueA11y = () => { clearTimeout(a11yTimer); a11yTimer = setTimeout(a11yPass, 120); };
  document.addEventListener('DOMContentLoaded', () => {
    a11yPass();
    new MutationObserver(queueA11y).observe(document.body, { childList: true, subtree: true });
  });

  global.CC = {
    icon, fmt, badge, store, session, PORTALS, initShell, ROOT, prefs, setPref, applyPrefs, t, applyI18n, canInstall, install, loadScript, delta, spark, waves, bandCards, callout, calloutPair, decorateFilters, bindTabs, activateTab, toast, modal, confirm: confirmDialog,
    table, readForm, clearForm, has, exportCsv, downloadBlob, fakeDownload, gauge, qs, $, $$, monthCalendar, greeting
  };
})(window);
