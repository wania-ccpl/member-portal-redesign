/* Hero visuals: one distinct shape per portal, so the four dashboards no longer open with the same gauge.
     DS.vizRings  (Member)    concentric rings, one per policy
     DS.vizDonut  (Provider)  a full ring split by status
     DS.vizPool   (Partner)   a vertical capsule filled to the pool balance
     DS.vizBars   (HR)        monthly columns against a dashed budget line
   Colours come from the portal tokens through the classes in ds.css (t-gauge-1, vz-f-gauge-2, ...). Presentation only: callers pass the numbers. */
(function (global) {
  'use strict';
  const DS = global.DS; if (!DS) return;
  const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function shell(host, w, h, aria, inner, extra) {
    host.classList.add('hero-viz');
    host.innerHTML = '<svg class="viz" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(aria) + '">' + inner + '</svg>' + (extra || '');
    host.querySelectorAll('[data-grow]').forEach((el, i) => {
      if (reduceMotion()) return;
      const kind = el.dataset.grow;
      if (kind === 'dash') {
        el.style.strokeDasharray = '0 100'; el.style.transition = 'none';
        requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = 'stroke-dasharray 1.1s cubic-bezier(.2,.8,.2,1) ' + (i * 0.12) + 's'; el.style.strokeDasharray = '100 100'; }));
      } else {
        el.style.transformBox = 'fill-box'; el.style.transformOrigin = kind === 'y' ? 'center bottom' : 'left center';
        el.style.transform = kind === 'y' ? 'scaleY(0)' : 'scaleX(0)'; el.style.transition = 'none';
        requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = 'transform .9s cubic-bezier(.2,.8,.2,1) ' + (i * 0.05) + 's'; el.style.transform = 'none'; }));
      }
    });
    return host;
  }
  const arc = (C, r, a0, a1) => {
    const pt = d => { const a = d * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; }, p0 = pt(a0), p1 = pt(a1);
    return 'M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + ((a1 - a0) > 180 ? 1 : 0) + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2);
  };
  const centre = c => '<div class="g-center"><span class="g-label">' + esc(c.label) + '</span><b class="g-value" data-count></b><span class="g-sub">' + esc(c.sub || '') + '</span></div>';
  function countInto(host, c) {
    const v = host.querySelector('[data-count]'); if (!v) return;
    const shown = n => (c.prefix || '') + (c.format ? c.format(n) : Math.round(n).toLocaleString('en-US')) + (c.suffix || '');
    if (reduceMotion()) v.textContent = shown(c.value); else DS.countUp(v, c.value, { format: shown, duration: 1200 });
  }

  /* concentric rings: spec.rings = [{ value, total, tone }], spec.center = { label, value, prefix, format, sub } */
  function vizRings(host, spec) {
    const C = 160, SW = 20, GAP = 8, R0 = 138, start = 120, sweep = 300;
    const inner = spec.rings.map((r, i) => {
      const rad = R0 - i * (SW + GAP), share = Math.max(0, Math.min(1, r.value / Math.max(1, r.total)));
      return '<path class="g-track" d="' + arc(C, rad, start, start + sweep) + '" stroke-width="' + SW + '"/>' +
        (share > 0.002 ? '<path class="g-seg t-' + (r.tone || 'gauge-2') + '" data-grow="dash" pathLength="100" d="' + arc(C, rad, start, start + sweep * share) + '" stroke-width="' + SW + '"/>' : '');
    }).join('');
    shell(host, 320, 320, spec.aria, inner, centre(spec.center)); countInto(host, spec.center); return host;
  }

  /* full donut: spec.segments = [{ value, tone }] */
  function vizDonut(host, spec) {
    const C = 160, R = 118, SW = 40, gap = 2.4, total = Math.max(1, spec.total || spec.segments.reduce((s, x) => s + Math.max(0, x.value), 0));
    let at = -90;
    const inner = '<circle class="g-track" cx="' + C + '" cy="' + C + '" r="' + R + '" stroke-width="' + SW + '" fill="none"/>' + spec.segments.filter(x => x.value > 0).map(x => {
      const span = 360 * x.value / total, from = at + gap / 2, to = at + span - gap / 2; at += span;
      return to - from > 0.4 ? '<path class="g-seg t-' + x.tone + '" data-grow="dash" pathLength="100" d="' + arc(C, R, from, Math.min(to, from + 359.5)) + '" stroke-width="' + SW + '" style="stroke-linecap:butt"/>' : '';
    }).join('');
    shell(host, 320, 320, spec.aria, inner, centre(spec.center)); countInto(host, spec.center); return host;
  }

  /* pool capsule: spec = { balance, promised, owed, center, owedLabel } */
  function vizPool(host, spec) {
    const x = 34, w = 96, top = 22, h = 276, bal = Math.max(1, spec.balance), pro = Math.max(0, Math.min(bal, spec.promised)), hp = h * pro / bal, hf = h - hp;
    const inner = '<defs><clipPath id="pool-clip"><rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '" rx="' + (w / 2) + '"/></clipPath></defs>' +
      '<rect class="vz-track" x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '" rx="' + (w / 2) + '"/>' +
      '<g clip-path="url(#pool-clip)"><rect class="vz-f-gauge-1" data-grow="y" x="' + x + '" y="' + top + '" width="' + w + '" height="' + hf.toFixed(1) + '"/>' +
      '<rect class="vz-f-saffron" data-grow="y" x="' + x + '" y="' + (top + hf).toFixed(1) + '" width="' + w + '" height="' + hp.toFixed(1) + '"/></g>' +
      [0, 0.25, 0.5, 0.75, 1].map(t => '<line class="vz-tick" x1="' + (x + w + 8) + '" x2="' + (x + w + 18) + '" y1="' + (top + h * t).toFixed(1) + '" y2="' + (top + h * t).toFixed(1) + '"/>').join('');
    const side = '<div class="viz-side"><span class="g-label">' + esc(spec.center.label) + '</span><b class="g-value" data-count></b><span class="g-sub">' + esc(spec.center.sub || '') + '</span>' +
      (spec.owed > 0 ? '<span class="viz-owed"><i></i>' + esc(spec.owedLabel || '') + '</span>' : '') + '</div>';
    shell(host, 320, 320, spec.aria, inner, side); countInto(host, spec.center); return host;
  }

  /* monthly columns: spec = { values: [number|null], labels, line, lineLabel, title } */
  function vizBars(host, spec) {
    const W = 340, H = 300, left = 8, right = 8, top = 34, bottom = 34, iw = W - left - right, ih = H - top - bottom, n = spec.values.length, slot = iw / n, bw = Math.min(18, slot * 0.62);
    const max = Math.max(spec.line * 1.25, ...spec.values.map(v => v || 0), 1), yOf = v => top + ih - ih * v / max, lineY = yOf(spec.line);
    const bars = spec.values.map((v, i) => {
      const cx = left + slot * i + slot / 2, h = v == null ? 0 : ih * v / max, over = v > spec.line;
      return (v == null
        ? '<rect class="vz-ghost" x="' + (cx - bw / 2).toFixed(1) + '" y="' + (top + ih - 6) + '" width="' + bw.toFixed(1) + '" height="6" rx="3"/>'
        : '<rect class="' + (over ? 'vz-f-gauge-1' : 'vz-f-gauge-2') + '" data-grow="y" x="' + (cx - bw / 2).toFixed(1) + '" y="' + (top + ih - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(3, h).toFixed(1) + '" rx="4"/>') +
        '<text class="vz-text" x="' + cx.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle">' + esc(spec.labels[i]) + '</text>';
    }).join('');
    const inner = '<text class="vz-text" x="' + left + '" y="16">' + esc(spec.title) + '</text>' +
      '<line class="vz-grid" x1="' + left + '" x2="' + (W - right) + '" y1="' + (top + ih) + '" y2="' + (top + ih) + '"/>' + bars +
      '<line class="vz-budget" x1="' + left + '" x2="' + (W - right) + '" y1="' + lineY.toFixed(1) + '" y2="' + lineY.toFixed(1) + '"/>' +
      '<text class="vz-text vz-strong" x="' + left + '" y="' + (lineY - 8).toFixed(1) + '">' + esc(spec.lineLabel) + '</text>';
    return shell(host, W, H, spec.aria, inner, '');
  }

  Object.assign(DS, { vizRings, vizDonut, vizPool, vizBars });
})(window);
