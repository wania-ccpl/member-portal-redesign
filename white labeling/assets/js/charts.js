/* ==========================================================================
   Crescent Care — tiny dependency-free SVG chart library (works offline)
   CC.charts.bar(el, labels, datasets, opts)
   CC.charts.line(el, labels, datasets, opts)
   CC.charts.combo(el, labels, barDataset, lineDataset)   // bars on left axis, line on right axis
   CC.charts.doughnut(el, labels, data, opts)
   dataset: { label, data:[...], color?, money? }
   opts: { horizontal, money, legend, colors, center:{value,label} }
   `el` is a sized container, e.g. <div class="chart-box"></div>
   ========================================================================== */
(function (global) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const BASE = ['#111827', '#f59e0b', '#22c55e', '#8b5cf6', '#38bdf8', '#ec4899', '#94a3b8', '#14b8a6'];
  const fmt = global.CC.fmt;

  function primary() { return getComputedStyle(document.body).getPropertyValue('--primary').trim() || '#0f766e'; }
  // a portal may define its own series colours (--chart-palette: comma separated); other portals keep the default list
  function palette() {
    const custom = getComputedStyle(document.body).getPropertyValue('--chart-palette').trim();
    return custom ? custom.split(',').map(c => c.trim()) : [primary()].concat(BASE);
  }

  // black or white, whichever reads better on a slice of this color (labels sit on the slices)
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function labelOn(color) {
    probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#000'; probe.fillStyle = color; probe.fillRect(0, 0, 1, 1);
    const d = probe.getImageData(0, 0, 1, 1).data;
    const f = v => (v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    const l = 0.2126 * f(d[0]) + 0.7152 * f(d[1]) + 0.0722 * f(d[2]);
    return (l + 0.05) / 0.05 > 1.05 / (l + 0.05) ? '#000000' : '#FFFFFF';   // the better one is always 4.58:1 or more
  }

  function niceMax(v) {
    if (!(v > 0)) return 1;
    const e = Math.pow(10, Math.floor(Math.log10(v))), f = v / e;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
  }
  function tick(v, money) {
    if (money) return fmt.compact(v).replace('Rs ', '');
    if (v >= 1e6) return (v / 1e6).toFixed(1).replace('.0', '') + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1).replace('.0', '') + 'K';
    return String(Math.round(v * 10) / 10);
  }
  const val = (v, money) => money ? fmt.money(v) : fmt.num(v);

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function text(parent, x, y, s, attrs) {
    const t = el('text', Object.assign({ x, y }, attrs || {}), parent);
    t.textContent = s;
    return t;
  }

  /* mount: renders on resize, returns controller */
  function mount(target, draw) {
    const host = typeof target === 'string' ? document.querySelector(target) : target;
    host.classList.add('svgchart');
    let current = draw;
    function render() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      host.innerHTML = '';
      current(host, w, h);
    }
    if (global.ResizeObserver) new ResizeObserver(render).observe(host); else global.addEventListener('resize', render);
    render();
    return { update(d) { current = d; render(); }, el: host };
  }

  /* smooth line through points (Catmull-Rom to Bezier) */
  function smooth(pts) {
    if (pts.length < 3) return 'M' + pts.map(p => p.join(',')).join(' L');
    let d = 'M' + pts[0].join(',');
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, k = 0.18;
      d += ' C' + [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k].join(',') + ' ' + [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k].join(',') + ' ' + p2.join(',');
    }
    return d;
  }

  function legendHtml(items) {
    return '<div class="chart-legend">' + items.map(i => '<span><i style="background:' + i.color + '"></i>' + fmt.esc(i.label) + '</span>').join('') + '</div>';
  }
  function tooltip(host) {
    const t = document.createElement('div');
    t.className = 'chart-tip';
    host.appendChild(t);
    return {
      show(html, x, y) {
        t.innerHTML = html; t.style.display = 'block';
        const hw = host.clientWidth, tw = t.offsetWidth;
        t.style.left = Math.min(Math.max(4, x + 12), hw - tw - 4) + 'px';
        t.style.top = Math.max(0, y - t.offsetHeight - 8) + 'px';
      },
      hide() { t.style.display = 'none'; }
    };
  }

  /* ---------- cartesian (vertical bars + lines, optional right axis) ---------- */
  function cartesian(labels, series, opts) {
    opts = opts || {};
    return function (host, W, H) {
      const showLegend = series.length > 1 || opts.legend;
      if (showLegend) host.insertAdjacentHTML('beforeend', legendHtml(series.map(s => ({ label: s.label, color: s.color }))));
      const legH = showLegend ? 26 : 0;
      const h = H - legH;
      const svg = el('svg', { width: W, height: h, viewBox: '0 0 ' + W + ' ' + h }, host);
      const hasY1 = series.some(s => s.axis === 'y1');
      const left = series.filter(s => s.axis !== 'y1'), right = series.filter(s => s.axis === 'y1');
      const maxL = niceMax(Math.max(0, ...left.flatMap(s => s.data)));
      const maxR = hasY1 ? niceMax(Math.max(0, ...right.flatMap(s => s.data))) : 1;
      const moneyL = left.some(s => s.money), moneyR = right.some(s => s.money);
      const P = { l: 46, r: hasY1 ? 46 : 10, t: 10, b: 26 };
      const cw = W - P.l - P.r, ch = h - P.t - P.b;
      const n = labels.length, band = cw / Math.max(1, n);
      const yL = v => P.t + ch - (v / maxL) * ch, yR = v => P.t + ch - (v / maxR) * ch;

      // grid + axes
      for (let i = 0; i <= 4; i++) {
        const y = P.t + ch - (ch * i / 4);
        el('line', { x1: P.l, x2: W - P.r, y1: y, y2: y, class: 'grid' }, svg);
        text(svg, P.l - 6, y + 4, tick(maxL * i / 4, moneyL), { 'text-anchor': 'end' });
        if (hasY1) text(svg, W - P.r + 6, y + 4, tick(maxR * i / 4, moneyR), { 'text-anchor': 'start' });
      }
      const every = Math.ceil(n / Math.max(1, Math.floor(cw / 46)));
      labels.forEach((lb, i) => { if (i % every === 0) text(svg, P.l + band * i + band / 2, h - 8, lb, { 'text-anchor': 'middle' }); });

      const hl = el('rect', { x: 0, y: P.t, width: band, height: ch, class: 'hl', opacity: 0 }, svg);

      // bars
      const bars = series.filter(s => s.type !== 'line');
      const gw = Math.min(band * 0.46, 18 * bars.length + 4 * (bars.length - 1));
      const bw = (gw - 4 * (bars.length - 1)) / Math.max(1, bars.length);
      bars.forEach((s, si) => {
        const yf = s.axis === 'y1' ? yR : yL;
        s.data.forEach((v, i) => {
          const x = P.l + band * i + (band - gw) / 2 + si * (bw + 4);
          const y = yf(v || 0), bh = P.t + ch - y, w = Math.max(1, bw), r = Math.min(6, w / 2, bh);
          // bar with fully rounded top corners
          if (bh > 0) el('path', { d: 'M' + x + ',' + (y + bh) + ' V' + (y + r) + ' Q' + x + ',' + y + ' ' + (x + r) + ',' + y + ' H' + (x + w - r) + ' Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + ' V' + (y + bh) + ' Z', fill: s.color, 'fill-opacity': s.opacity || 1 }, svg);
        });
      });
      // lines
      series.filter(s => s.type === 'line').forEach(s => {
        const yf = s.axis === 'y1' ? yR : yL;
        const pts = s.data.map((v, i) => [P.l + band * i + band / 2, yf(v || 0)]);
        const base = P.t + ch, d = smooth(pts);
        if (s.fill) el('path', { d: d + ' L' + pts[pts.length - 1][0] + ',' + base + ' L' + pts[0][0] + ',' + base + 'Z', fill: s.color, 'fill-opacity': .1 }, svg);
        el('path', { d: d, fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
        if (pts.length <= 16) pts.forEach(p => el('circle', { cx: p[0], cy: p[1], r: 3, style: 'fill:var(--surface)', stroke: s.color, 'stroke-width': 2 }, svg));
      });

      // hover
      const tip = tooltip(host);
      const hit = el('rect', { x: P.l, y: P.t, width: cw, height: ch, fill: 'transparent' }, svg);
      hit.addEventListener('mousemove', e => {
        const r = svg.getBoundingClientRect();
        const i = Math.min(n - 1, Math.max(0, Math.floor((e.clientX - r.left - P.l) / band)));
        hl.setAttribute('x', P.l + band * i); hl.setAttribute('opacity', 1);
        tip.show('<strong>' + fmt.esc(labels[i]) + '</strong>' + series.map(s => '<div><i style="background:' + s.color + '"></i>' + fmt.esc(s.label) + ': <b>' + val(s.data[i] || 0, s.money) + '</b></div>').join(''),
          e.clientX - r.left, e.clientY - r.top + legH);
      });
      hit.addEventListener('mouseleave', () => { hl.setAttribute('opacity', 0); tip.hide(); });
    };
  }

  /* ---------- horizontal bars (rankings) ---------- */
  function horizontal(labels, series) {
    return function (host, W, H) {
      const showLegend = series.length > 1;
      if (showLegend) host.insertAdjacentHTML('beforeend', legendHtml(series.map(s => ({ label: s.label, color: s.color }))));
      const h = H - (showLegend ? 26 : 0);
      const svg = el('svg', { width: W, height: h, viewBox: '0 0 ' + W + ' ' + h }, host);
      const labelW = Math.min(150, W * 0.38);
      const P = { l: labelW, r: 70, t: 6, b: 6 };
      const cw = W - P.l - P.r, ch = h - P.t - P.b;
      const n = labels.length, band = ch / Math.max(1, n);
      const max = Math.max(1, ...series.flatMap(s => s.data));
      const bh = Math.min(22, (band * 0.7) / series.length);
      const tip = tooltip(host);
      labels.forEach((lb, i) => {
        const cy = P.t + band * i + band / 2;
        const short = lb.length > 22 ? lb.slice(0, 21) + '…' : lb;
        text(svg, P.l - 8, cy + 4, short, { 'text-anchor': 'end', class: 'lbl' });
        series.forEach((s, si) => {
          const y = cy - (bh * series.length) / 2 + si * bh;
          const w = Math.max(2, (s.data[i] / max) * cw);
          const r = el('rect', { x: P.l, y: y + 1, width: w, height: bh - 2, rx: Math.min(4, (bh - 2) / 2), fill: s.color }, svg);
          text(svg, P.l + w + 6, y + bh / 2 + 4, s.money ? fmt.compact(s.data[i]) : fmt.num(s.data[i]), { class: 'vl' });
          r.addEventListener('mousemove', e => { const b = svg.getBoundingClientRect(); tip.show('<strong>' + fmt.esc(lb) + '</strong><div>' + fmt.esc(s.label) + ': <b>' + val(s.data[i], s.money) + '</b></div>', e.clientX - b.left, e.clientY - b.top); });
          r.addEventListener('mouseleave', tip.hide);
        });
      });
    };
  }

  /* ---------- doughnut ---------- */
  function doughnutDraw(labels, data, opts) {
    return function (host, W, H) {
      const colors = opts.colors || palette();
      const svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H }, host);
      const R = Math.min(W, H) / 2 - 6, r = R * 0.6, cx = W / 2, cy = H / 2;
      const total = data.reduce((a, b) => a + b, 0) || 1;
      const tip = tooltip(host);
      let a0 = -Math.PI / 2;
      data.forEach((v, i) => {
        const frac = v / total;
        if (frac <= 0) return;
        const a1 = a0 + frac * Math.PI * 2 - (frac < 1 ? 0.012 : 0.0001);
        const large = a1 - a0 > Math.PI ? 1 : 0;
        const p = (rad, ang) => [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)];
        const [x0, y0] = p(R, a0), [x1, y1] = p(R, a1), [x2, y2] = p(r, a1), [x3, y3] = p(r, a0);
        const path = el('path', { d: 'M' + x0 + ',' + y0 + ' A' + R + ',' + R + ' 0 ' + large + ' 1 ' + x1 + ',' + y1 + ' L' + x2 + ',' + y2 + ' A' + r + ',' + r + ' 0 ' + large + ' 0 ' + x3 + ',' + y3 + 'Z', fill: colors[i % colors.length], class: 'slice', style: 'stroke:var(--surface);stroke-width:3' }, svg);
        if (frac >= 0.06 && opts.labels !== false) {
          const mid = a0 + frac * Math.PI, rm = (R + r) / 2;
          text(svg, cx + rm * Math.cos(mid), cy + rm * Math.sin(mid) + 4, Math.round(frac * 100) + '%', { 'text-anchor': 'middle', class: 'slice-lbl', style: 'fill:' + labelOn(colors[i % colors.length]) + ';stroke:none' });
        }
        path.addEventListener('mousemove', e => { const b = svg.getBoundingClientRect(); tip.show('<strong>' + fmt.esc(labels[i]) + '</strong><div>' + val(v, opts.money) + ' · ' + (frac * 100).toFixed(1) + '%</div>', e.clientX - b.left, e.clientY - b.top); });
        path.addEventListener('mouseleave', tip.hide);
        a0 += frac * Math.PI * 2;
      });
      if (opts.center) {
        text(svg, cx, cy + 2, opts.center.value, { 'text-anchor': 'middle', class: 'c-val' });
        text(svg, cx, cy + 20, opts.center.label || '', { 'text-anchor': 'middle' });
      }
    };
  }

  function normalise(datasets, startIdx) {
    const pal = palette();
    // in a white-labelled portal the brand palette wins over colors fixed in the page
    const branded = document.documentElement.hasAttribute('data-wl');
    return datasets.map((d, i) => Object.assign({}, d, branded || !d.color ? { color: pal[((startIdx || 0) + i) % pal.length] } : {}));
  }

  const charts = {
    palette,
    bar(target, labels, datasets, opts) {
      opts = opts || {};
      const s = normalise(datasets).map(d => Object.assign({ type: 'bar', money: d.money || opts.money }, d));
      return mount(target, opts.horizontal ? horizontal(labels, s) : cartesian(labels, s, opts));
    },
    line(target, labels, datasets, opts) {
      opts = opts || {};
      const s = normalise(datasets).map(d => Object.assign({ type: 'line', money: d.money || opts.money }, d));
      return mount(target, cartesian(labels, s, opts));
    },
    combo(target, labels, bar, line) {
      const pal = palette();
      const s = [Object.assign({ type: 'bar', color: pal[0], opacity: 1 }, bar), Object.assign({ type: 'line', axis: 'y1', color: '#f59e0b' }, line)];
      if (document.documentElement.hasAttribute('data-wl')) { s[0].color = pal[0]; s[1].color = pal[1 % pal.length]; }
      return mount(target, cartesian(labels, s, { legend: true }));
    },
    doughnut(target, labels, data, opts) {
      return mount(target, doughnutDraw(labels, data, opts || {}));
    }
  };
  global.CC.charts = charts;
})(window);
