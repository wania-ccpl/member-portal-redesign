/* Upload and remove a client's logo (used by the admin accounts page and the partner's "My clients" page). */
window.ClientLogo = (function () {
  'use strict';
  /* SVG is drawn to a PNG in the browser; scripts inside an SVG never run this way */
  async function asPng(file) {
    if (!/svg/i.test(file.type) && !/\.svg$/i.test(file.name)) return file;
    const url = URL.createObjectURL(new Blob([await file.text()], { type: 'image/svg+xml' })), img = new Image();
    try { img.src = url; await img.decode(); } catch (e) { throw new Error('That SVG could not be read'); }
    finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
    const w = img.naturalWidth || 512, h = img.naturalHeight || 512, k = 512 / Math.max(w, h), c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new File([await new Promise(r => c.toBlob(r, 'image/png'))], 'logo.png', { type: 'image/png' });
  }
  function html(client) {
    const preview = client.hasLogo
      ? `<img src="/api/client-logo/${client.id}?t=${Date.now()}" alt="Client logo" style="max-width:100%;max-height:100%;object-fit:contain">`
      : '<span class="muted" style="font-size:11px">No logo</span>';
    return `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:12px">
      <span style="display:grid;place-items:center;width:112px;height:56px;padding:4px;border:1px solid #E4E7EC;border-radius:12px;background:#fff;overflow:hidden">${preview}</span>
      <label class="btn" style="margin:0">${client.hasLogo ? 'Change client logo' : 'Upload client logo'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-logo="${client.id}" hidden></label>
      ${client.hasLogo ? `<button class="btn danger" type="button" data-unlogo="${client.id}">Remove logo</button>` : ''}</div>`;
  }
  async function send(url, options) {
    const r = await fetch(url, Object.assign({ headers: { 'X-WL': '1' } }, options));
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(body.detail || 'Request failed');
    return body;
  }
  /* base: the clients API for this page; run: the page's "do it, reload, report" helper */
  function listen(base, run) {
    document.addEventListener('change', e => {
      const input = e.target.closest('[data-logo]');
      if (!input || !input.files[0]) return;
      const file = input.files[0];
      run(async () => { const form = new FormData(); form.append('file', await asPng(file)); return send(`${base}/${input.dataset.logo}/logo`, { method: 'POST', body: form }); });
    });
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-unlogo]');
      if (b && confirm('Remove this client logo?')) run(() => send(`${base}/${b.dataset.unlogo}/logo`, { method: 'DELETE' }));
    });
  }
  return { asPng, html, listen };
})();
