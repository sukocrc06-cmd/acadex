/* ===== Acadex Stat — SVG grafikler ===== */
const CH = (() => {
  'use strict';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function pal() {
    const cs = getComputedStyle(document.documentElement);
    const g = k => cs.getPropertyValue(k).trim();
    return { acc: g('--acc'), acc2: g('--acc2'), ink: g('--ink'), mute: g('--mute'), line: g('--line'), line2: g('--line2'), panel: g('--panel'), bad: g('--bad'), warn: g('--warn'),
      series: document.documentElement.dataset.theme === 'dark' ? ['#4de8ff', '#ff5ca8', '#b6ff5c', '#ffc24d', '#a78bfa', '#fb923c', '#34d399', '#f472b6'] : ['#0e7490', '#be185d', '#4d7c0f', '#b45309', '#6d28d9', '#c2410c', '#047857', '#9d174d'] };
  }
  function nice(lo, hi, n = 5) {
    if (lo === hi) { lo -= 1; hi += 1; }
    const span = hi - lo, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => span / s <= n) || 10 * mag;
    const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, t = [];
    for (let v = a; v <= b + step * 1e-9; v += step) t.push(+v.toFixed(10));
    return t;
  }
  const fmtT = v => Math.abs(v) >= 1e4 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(1) : +v.toFixed(4) + '';
  const W = 600, H = 380, M = { l: 62, r: 22, t: 24, b: 58 };
  function frame(xTitle, yTitle, body, P, extra = '') {
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Manrope, sans-serif" font-size="11">
<rect width="${W}" height="${H}" fill="${P.panel}"/>${body}
<text x="${M.l + (W - M.l - M.r) / 2}" y="${H - 12}" text-anchor="middle" fill="${P.mute}" font-size="12" font-weight="600">${esc(xTitle)}</text>
<text transform="translate(16 ${M.t + (H - M.t - M.b) / 2}) rotate(-90)" text-anchor="middle" fill="${P.mute}" font-size="12" font-weight="600">${esc(yTitle)}</text>${extra}</svg>`;
  }
  function yAxis(ticks, sy, P) {
    return ticks.map(t => `<line x1="${M.l}" x2="${W - M.r}" y1="${sy(t)}" y2="${sy(t)}" stroke="${P.line}"/><text x="${M.l - 8}" y="${sy(t) + 4}" text-anchor="end" fill="${P.mute}" font-family="JetBrains Mono" font-size="10">${fmtT(t)}</text>`).join('');
  }
  function xAxisNum(ticks, sx, P) {
    return `<line x1="${M.l}" x2="${W - M.r}" y1="${H - M.b}" y2="${H - M.b}" stroke="${P.mute}"/>` + ticks.map(t => `<line x1="${sx(t)}" x2="${sx(t)}" y1="${H - M.b}" y2="${H - M.b + 5}" stroke="${P.mute}"/><text x="${sx(t)}" y="${H - M.b + 18}" text-anchor="middle" fill="${P.mute}" font-family="JetBrains Mono" font-size="10">${fmtT(t)}</text>`).join('');
  }
  const scale = (d0, d1, r0, r1) => v => r0 + (v - d0) / (d1 - d0) * (r1 - r0);

  function histogram(vals, title, opts = {}) {
    const P = pal(), n = vals.length; if (!n) return '';
    const s = Float64Array.from(vals).sort(); const lo = s[0], hi = s[n - 1];
    const k = Math.max(5, Math.min(30, Math.ceil(Math.log2(n) + 1)));
    let edges = nice(lo, hi, k); if (edges.length < 3) edges = [lo - .5, lo + .5];
    const bw = edges[1] - edges[0], counts = new Array(edges.length - 1).fill(0);
    for (const v of s) { let i = Math.floor((v - edges[0]) / bw); if (i >= counts.length) i = counts.length - 1; if (i < 0) i = 0; counts[i]++; }
    const m = s.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(s.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1));
    let ymax = Math.max(...counts); const curve = opts.normal !== false && sd > 0;
    const dens = x => n * bw * Math.exp(-0.5 * ((x - m) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
    if (curve) ymax = Math.max(ymax, dens(m));
    const yt = nice(0, ymax, 5), sx = scale(edges[0], edges[edges.length - 1], M.l, W - M.r), sy = scale(0, yt[yt.length - 1], H - M.b, M.t);
    let b = yAxis(yt, sy, P) + xAxisNum(nice(edges[0], edges[edges.length - 1], 7).filter(t => t >= edges[0] && t <= edges[edges.length - 1]), sx, P);
    counts.forEach((c, i) => { const x0 = sx(edges[i]), x1 = sx(edges[i + 1]); b += `<rect x="${x0 + .5}" y="${sy(c)}" width="${Math.max(0, x1 - x0 - 1)}" height="${H - M.b - sy(c)}" fill="${P.acc}" fill-opacity=".78" stroke="${P.panel}"/>`; });
    if (curve) { let d = ''; for (let i = 0; i <= 120; i++) { const x = edges[0] + (edges[edges.length - 1] - edges[0]) * i / 120; d += (i ? 'L' : 'M') + sx(x).toFixed(1) + ',' + sy(dens(x)).toFixed(1); } b += `<path d="${d}" fill="none" stroke="${P.ink}" stroke-width="2"/>`; }
    const leg = `<text x="${W - M.r}" y="${M.t + 4}" text-anchor="end" fill="${P.mute}" font-family="JetBrains Mono" font-size="10">Ort. = ${m.toFixed(2)}  ·  SS = ${sd.toFixed(2)}  ·  N = ${n}</text>`;
    return frame(title, 'Frekans', b, P, leg);
  }

  function bars(labels, values, xTitle, yTitle, opts = {}) {
    const P = pal(); const err = opts.err; let ymax = Math.max(0, ...values.map((v, i) => err ? err[i][1] : v)), ymin = Math.min(0, ...values);
    const yt = nice(ymin, ymax || 1, 5), sy = scale(yt[0], yt[yt.length - 1], H - M.b, M.t);
    const n = labels.length, band = (W - M.l - M.r) / n, bwid = Math.min(70, band * .66);
    let b = yAxis(yt, sy, P) + `<line x1="${M.l}" x2="${W - M.r}" y1="${sy(0)}" y2="${sy(0)}" stroke="${P.mute}"/>`;
    labels.forEach((l, i) => {
      const cx = M.l + band * (i + .5), v = values[i];
      b += `<rect x="${cx - bwid / 2}" y="${Math.min(sy(v), sy(0))}" width="${bwid}" height="${Math.abs(sy(0) - sy(v))}" rx="3" fill="${opts.colors ? opts.colors[i % opts.colors.length] : P.acc}" fill-opacity=".85"/>`;
      if (err) b += `<path d="M${cx},${sy(err[i][0])}V${sy(err[i][1])}M${cx - 8},${sy(err[i][0])}h16M${cx - 8},${sy(err[i][1])}h16" stroke="${P.ink}" stroke-width="1.5" fill="none"/>`;
      if (opts.showVals) b += `<text x="${cx}" y="${sy(v) - 6}" text-anchor="middle" fill="${P.ink}" font-family="JetBrains Mono" font-size="10">${opts.showVals(v, i)}</text>`;
      const lab = String(l).length > 14 ? String(l).slice(0, 13) + '…' : l;
      b += `<text x="${cx}" y="${H - M.b + 18}" text-anchor="middle" fill="${P.mute}" font-size="11">${esc(lab)}</text>`;
    });
    return frame(xTitle, yTitle, b, P);
  }

  function groupedBars(cats, groups, matrix, xTitle, yTitle, legendTitle) {
    const P = pal(), ymax = Math.max(1, ...matrix.flat()), yt = nice(0, ymax, 5), sy = scale(0, yt[yt.length - 1], H - M.b, M.t);
    const band = (W - M.l - M.r) / cats.length, gw = Math.min(28, band * .8 / groups.length);
    let b = yAxis(yt, sy, P) + `<line x1="${M.l}" x2="${W - M.r}" y1="${sy(0)}" y2="${sy(0)}" stroke="${P.mute}"/>`;
    cats.forEach((c, i) => {
      const cx = M.l + band * (i + .5), start = cx - gw * groups.length / 2;
      groups.forEach((g, j) => { const v = matrix[i][j]; b += `<rect x="${start + j * gw + 1}" y="${sy(v)}" width="${gw - 2}" height="${sy(0) - sy(v)}" rx="2" fill="${P.series[j % 8]}"/>`; });
      b += `<text x="${cx}" y="${H - M.b + 18}" text-anchor="middle" fill="${P.mute}">${esc(String(c).slice(0, 14))}</text>`;
    });
    let leg = `<text x="${W - M.r}" y="${M.t + 2}" text-anchor="end" fill="${P.mute}" font-weight="700">${esc(legendTitle)}</text>`;
    groups.forEach((g, j) => { const y = M.t + 18 + j * 16; leg += `<rect x="${W - M.r - 10}" y="${y - 9}" width="10" height="10" rx="2" fill="${P.series[j % 8]}"/><text x="${W - M.r - 16}" y="${y}" text-anchor="end" fill="${P.ink}">${esc(String(g).slice(0, 18))}</text>`; });
    return frame(xTitle, yTitle, b, P, leg);
  }

  function pie(labels, counts, title) {
    const P = pal(), tot = counts.reduce((a, b) => a + b, 0); if (!tot) return '';
    const cx = 210, cy = 190, r = 140; let a0 = -Math.PI / 2, b = '';
    counts.forEach((c, i) => {
      const a1 = a0 + 2 * Math.PI * c / tot, large = a1 - a0 > Math.PI ? 1 : 0;
      const p = c === tot ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${P.series[i % 8]}"/>` : `<path d="M${cx},${cy}L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)}A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)}Z" fill="${P.series[i % 8]}" stroke="${P.panel}" stroke-width="2"/>`;
      b += p; const am = (a0 + a1) / 2, pc = c / tot * 100;
      if (pc >= 5) b += `<text x="${cx + r * .65 * Math.cos(am)}" y="${cy + r * .65 * Math.sin(am) + 4}" text-anchor="middle" fill="#fff" font-weight="700" font-size="12">%${pc.toFixed(1)}</text>`;
      a0 = a1;
    });
    labels.forEach((l, i) => { const y = 70 + i * 22; b += `<rect x="390" y="${y - 11}" width="13" height="13" rx="3" fill="${P.series[i % 8]}"/><text x="410" y="${y}" fill="${P.ink}" font-size="12">${esc(String(l).slice(0, 22))} <tspan fill="${P.mute}" font-family="JetBrains Mono" font-size="10">(${counts[i]})</tspan></text>`; });
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Manrope, sans-serif"><rect width="${W}" height="${H}" fill="${P.panel}"/><text x="${W / 2}" y="${H - 8}" text-anchor="middle" fill="${P.mute}" font-size="12" font-weight="600">${esc(title)}</text>${b}</svg>`;
  }

  // groups: [{label, sorted(Float64Array), ids}]
  function boxplot(groups, xTitle, yTitle) {
    const P = pal(); const all = groups.flatMap(g => Array.from(g.sorted)); if (!all.length) return '';
    const yt = nice(Math.min(...all), Math.max(...all), 6), sy = scale(yt[0], yt[yt.length - 1], H - M.b, M.t);
    const band = (W - M.l - M.r) / groups.length, bw = Math.min(70, band * .5);
    let b = yAxis(yt, sy, P);
    groups.forEach((g, i) => {
      const cx = M.l + band * (i + .5), s = g.sorted; if (!s.length) return;
      const [q1, md, q3] = ST.tukeyHinges(s), iqr = q3 - q1;
      const inF = s.filter(v => v >= q1 - 1.5 * iqr && v <= q3 + 1.5 * iqr); const wl = Math.min(...inF), wh = Math.max(...inF);
      b += `<path d="M${cx},${sy(wl)}V${sy(q1)}M${cx},${sy(q3)}V${sy(wh)}M${cx - bw / 4},${sy(wl)}h${bw / 2}M${cx - bw / 4},${sy(wh)}h${bw / 2}" stroke="${P.ink}" stroke-width="1.4"/>`;
      b += `<rect x="${cx - bw / 2}" y="${sy(q3)}" width="${bw}" height="${Math.max(1, sy(q1) - sy(q3))}" fill="${P.acc}" fill-opacity=".25" stroke="${P.acc}" stroke-width="1.6" rx="2"/>`;
      b += `<line x1="${cx - bw / 2}" x2="${cx + bw / 2}" y1="${sy(md)}" y2="${sy(md)}" stroke="${P.ink}" stroke-width="2.4"/>`;
      s.forEach((v, k) => {
        if (v < q1 - 3 * iqr || v > q3 + 3 * iqr) b += `<text x="${cx}" y="${sy(v) + 4}" text-anchor="middle" fill="${P.bad}" font-size="13" font-weight="700">*</text>`;
        else if (v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr) b += `<circle cx="${cx}" cy="${sy(v)}" r="3.5" fill="none" stroke="${P.warn}" stroke-width="1.5"/>`;
      });
      b += `<text x="${cx}" y="${H - M.b + 18}" text-anchor="middle" fill="${P.mute}">${esc(String(g.label).slice(0, 16))}</text>`;
    });
    b += `<line x1="${M.l}" x2="${W - M.r}" y1="${H - M.b}" y2="${H - M.b}" stroke="${P.mute}"/>`;
    return frame(xTitle, yTitle, b, P);
  }

  function qq(vals, title) {
    const P = pal(), s = Float64Array.from(vals).sort(), n = s.length; if (n < 3) return '';
    const m = s.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(s.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1));
    const ex = Array.from(s, (_, i) => m + sd * ST.qnorm((i + 1 - 0.375) / (n + 0.25))); // Blom
    const lo = Math.min(s[0], ex[0]), hi = Math.max(s[n - 1], ex[n - 1]);
    const t = nice(lo, hi, 6), sx = scale(t[0], t[t.length - 1], M.l, W - M.r), sy = scale(t[0], t[t.length - 1], H - M.b, M.t);
    let b = yAxis(t, sy, P) + xAxisNum(t, sx, P) + `<line x1="${sx(t[0])}" y1="${sy(t[0])}" x2="${sx(t[t.length - 1])}" y2="${sy(t[t.length - 1])}" stroke="${P.ink}" stroke-width="1.5"/>`;
    for (let i = 0; i < n; i++) b += `<circle cx="${sx(s[i]).toFixed(1)}" cy="${sy(ex[i]).toFixed(1)}" r="3.2" fill="${P.acc}" fill-opacity=".75"/>`;
    return frame('Gözlenen değer — ' + title, 'Beklenen normal değer', b, P);
  }

  function scatter(xs, ys, xTitle, yTitle, opts = {}) {
    const P = pal(), n = xs.length; if (!n) return '';
    const tx = nice(Math.min(...xs), Math.max(...xs), 6), ty = nice(Math.min(...ys), Math.max(...ys), 6);
    const sx = scale(tx[0], tx[tx.length - 1], M.l, W - M.r), sy = scale(ty[0], ty[ty.length - 1], H - M.b, M.t);
    let b = yAxis(ty, sy, P) + xAxisNum(tx, sx, P);
    const grp = opts.groups, gl = grp ? [...new Set(grp)] : null;
    for (let i = 0; i < n; i++) b += `<circle cx="${sx(xs[i]).toFixed(1)}" cy="${sy(ys[i]).toFixed(1)}" r="3.6" fill="${grp ? P.series[gl.indexOf(grp[i]) % 8] : P.acc}" fill-opacity=".7"/>`;
    let extra = '';
    if (opts.fit && n > 2) {
      const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n; let sxy = 0, sxx = 0, syy = 0;
      for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
      if (sxx > 0) {
        const bb = sxy / sxx, a = my - bb * mx, x0 = tx[0], x1 = tx[tx.length - 1];
        b += `<line x1="${sx(x0)}" y1="${sy(a + bb * x0)}" x2="${sx(x1)}" y2="${sy(a + bb * x1)}" stroke="${P.ink}" stroke-width="2" clip-path="url(#cp)"/>`;
        const r2 = sxy * sxy / (sxx * syy);
        extra += `<text x="${W - M.r}" y="${M.t + 4}" text-anchor="end" fill="${P.mute}" font-family="JetBrains Mono" font-size="10">R² doğrusal = ${r2.toFixed(3)}  ·  y = ${a.toFixed(2)} ${bb < 0 ? '−' : '+'} ${Math.abs(bb).toFixed(3)}x</text>`;
      }
    }
    if (gl) gl.forEach((g, j) => { const y = M.t + 22 + j * 16; extra += `<circle cx="${W - M.r - 5}" cy="${y - 4}" r="5" fill="${P.series[j % 8]}"/><text x="${W - M.r - 14}" y="${y}" text-anchor="end" fill="${P.ink}">${esc(String(g).slice(0, 18))}</text>`; });
    const cid = 'cp' + Math.random().toString(36).slice(2, 8);
    b = b.replace('url(#cp)', `url(#${cid})`);
    b = `<defs><clipPath id="${cid}"><rect x="${M.l}" y="${M.t}" width="${W - M.l - M.r}" height="${H - M.t - M.b}"/></clipPath></defs>` + b;
    return frame(xTitle, yTitle, b, P, extra);
  }

  function lines(xLabels, series, xTitle, yTitle, legendTitle) { // series: [{name, values, err:[[lo,hi]]}]
    const P = pal(); const all = series.flatMap(s => s.values.concat(s.err ? s.err.flat() : [])).filter(isFinite); if (!all.length) return '';
    const yt = nice(Math.min(...all), Math.max(...all), 6), sy = scale(yt[0], yt[yt.length - 1], H - M.b, M.t), band = (W - M.l - M.r - 120 * (series.length > 1)) / xLabels.length;
    let b = yAxis(yt, sy, P) + `<line x1="${M.l}" x2="${W - M.r}" y1="${H - M.b}" y2="${H - M.b}" stroke="${P.mute}"/>`;
    const sx = i => M.l + band * (i + .5);
    xLabels.forEach((l, i) => b += `<text x="${sx(i)}" y="${H - M.b + 18}" text-anchor="middle" fill="${P.mute}">${esc(String(l).slice(0, 14))}</text>`);
    series.forEach((s, k) => { const c = series.length > 1 ? P.series[k % 8] : P.acc; const off = (k - (series.length - 1) / 2) * 4;
      if (s.err) s.err.forEach((e, i) => { if (isFinite(e[0])) b += `<path d="M${sx(i) + off},${sy(e[0])}V${sy(e[1])}M${sx(i) + off - 5},${sy(e[0])}h10M${sx(i) + off - 5},${sy(e[1])}h10" stroke="${c}" stroke-width="1.3" opacity=".7"/>`; });
      b += `<path d="${s.values.map((v, i) => (i ? 'L' : 'M') + (sx(i) + off) + ',' + sy(v)).join('')}" fill="none" stroke="${c}" stroke-width="2.4"/>` + s.values.map((v, i) => `<circle cx="${sx(i) + off}" cy="${sy(v)}" r="4.5" fill="${P.panel}" stroke="${c}" stroke-width="2.2"/>`).join(''); });
    let leg = ''; if (series.length > 1) { leg += `<text x="${W - M.r}" y="${M.t + 4}" text-anchor="end" fill="${P.mute}" font-weight="700">${esc(legendTitle || '')}</text>`; series.forEach((s, k) => { const y = M.t + 22 + k * 17; leg += `<line x1="${W - M.r - 22}" x2="${W - M.r - 6}" y1="${y - 4}" y2="${y - 4}" stroke="${P.series[k % 8]}" stroke-width="3"/><text x="${W - M.r - 28}" y="${y}" text-anchor="end" fill="${P.ink}">${esc(String(s.name).slice(0, 16))}</text>`; }); }
    return frame(xTitle, yTitle, b, P, leg);
  }
  function pp(vals, title) { // standartlaştırılmış değerlerin normal P-P grafiği
    const P = pal(), s = Float64Array.from(vals).sort(), n = s.length; if (n < 3) return '';
    const m = s.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(s.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1));
    const t = [0, .2, .4, .6, .8, 1], sx = scale(0, 1, M.l, W - M.r), sy = scale(0, 1, H - M.b, M.t);
    let b = yAxis(t, sy, P) + xAxisNum(t, sx, P) + `<line x1="${sx(0)}" y1="${sy(0)}" x2="${sx(1)}" y2="${sy(1)}" stroke="${P.ink}" stroke-width="1.5"/>`;
    for (let i = 0; i < n; i++) b += `<circle cx="${sx((i + 1 - .375) / (n + .25)).toFixed(1)}" cy="${sy(ST.pnorm((s[i] - m) / sd)).toFixed(1)}" r="3" fill="${P.acc}" fill-opacity=".75"/>`;
    return frame('Gözlenen birikimli olasılık' + (title ? ' — ' + title : ''), 'Beklenen birikimli olasılık', b, P);
  }

  function dendro(steps, labels, method) { // SPSS gibi 0-25 yeniden ölçekli
    const P = pal(), n = labels.length, order = [], kids = {}; const node = i => kids[i] || i;
    const tree = {}; steps.forEach((s, k) => { const a = tree[s.a] || { leaf: s.a }, b = tree[s.b] || { leaf: s.b }; tree[s.a] = { l: a, r: b, h: s.coef }; });
    const root = tree[steps[steps.length - 1].a]; const walk = t => { if (t.leaf !== undefined) { order.push(t.leaf); return; } walk(t.l); walk(t.r); }; walk(root);
    const hs = steps.map(s => s.coef), hmin = Math.min(...hs), hmax = Math.max(...hs), sc = h => 1 + 24 * (h - hmin) / ((hmax - hmin) || 1);
    const rowH = Math.max(9, Math.min(16, 520 / n)), Hh = 40 + n * rowH, x0 = 150, x1 = 580, X = v => x0 + (x1 - x0) * v / 25, pos = {};
    order.forEach((leaf, i) => pos['L' + leaf] = { y: 30 + i * rowH + rowH / 2, x: x0 });
    let b = '';
    [0, 5, 10, 15, 20, 25].forEach(t => b += `<line x1="${X(t)}" x2="${X(t)}" y1="18" y2="${Hh - 6}" stroke="${P.line}"/><text x="${X(t)}" y="14" text-anchor="middle" fill="${P.mute}" font-size="10" font-family="JetBrains Mono">${t}</text>`);
    order.forEach((leaf, i) => b += `<text x="${x0 - 6}" y="${pos['L' + leaf].y + 3.5}" text-anchor="end" fill="${P.ink}" font-size="${Math.min(11, rowH - 1)}">${esc(String(labels[leaf]).slice(0, 22))}</text>`);
    const draw = t => { if (t.leaf !== undefined) return pos['L' + t.leaf]; const a = draw(t.l), c = draw(t.r), x = X(sc(t.h)); b += `<path d="M${a.x},${a.y}H${x}V${c.y}H${c.x}" fill="none" stroke="${P.acc}" stroke-width="1.4"/>`; return { x, y: (a.y + c.y) / 2 }; };
    draw(root);
    return `<svg viewBox="0 0 ${W} ${Hh}" xmlns="http://www.w3.org/2000/svg" font-family="Manrope, sans-serif"><rect width="${W}" height="${Hh}" fill="${P.panel}"/>${b}</svg>`;
  }

  function steps(series, xTitle, yTitle) { // series: [{name, pts:[{t,S}], cens:[{t,S}]}]
    const P = pal(); const tmax = Math.max(...series.flatMap(s => s.pts.map(p => p.t).concat(s.cens.map(c => c.t))), 1);
    const xt = nice(0, tmax, 6), yt = [0, .2, .4, .6, .8, 1], sx = scale(0, xt[xt.length - 1], M.l, W - M.r), sy = scale(0, 1, H - M.b, M.t);
    let b = yAxis(yt, sy, P) + xAxisNum(xt, sx, P), leg = '';
    series.forEach((s, k) => { const c = series.length > 1 ? P.series[k % 8] : P.acc; let d = `M${sx(0)},${sy(1)}`, cur = 1; s.pts.forEach(p => { d += `H${sx(p.t)}V${sy(p.S)}`; cur = p.S; }); d += `H${sx(tmax)}`; b += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.2"/>`; s.cens.forEach(cn => b += `<path d="M${sx(cn.t)},${sy(cn.S) - 5}v10" stroke="${c}" stroke-width="1.6"/>`);
      if (series.length > 1) { const y = M.t + 8 + k * 17; leg += `<line x1="${W - M.r - 22}" x2="${W - M.r - 6}" y1="${y - 4}" y2="${y - 4}" stroke="${c}" stroke-width="3"/><text x="${W - M.r - 28}" y="${y}" text-anchor="end" fill="${P.ink}">${esc(String(s.name).slice(0, 18))}</text>`; } });
    return frame(xTitle, yTitle, b, P, leg + `<text x="${M.l + 6}" y="${H - M.b - 6}" fill="${P.mute}" font-size="10">| sansürlü</text>`);
  }
  function curves(xs, ys, fits, xTitle, yTitle) { // fits: [{name, f}]
    const P = pal(); const xt = nice(Math.min(...xs), Math.max(...xs), 6); const xg = Array.from({ length: 120 }, (_, i) => xt[0] + (xt[xt.length - 1] - xt[0]) * i / 119);
    const curvesY = fits.map(f => xg.map(x => { const v = f.f(x); return isFinite(v) ? v : null; })); const all = ys.concat(curvesY.flat().filter(v => v !== null)); const lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo; const yt = nice(Math.max(Math.min(...all), lo - span), Math.min(Math.max(...all), hi + span), 6);
    const sx = scale(xt[0], xt[xt.length - 1], M.l, W - M.r), sy = scale(yt[0], yt[yt.length - 1], H - M.b, M.t), cid = 'cv' + Math.random().toString(36).slice(2, 7);
    let b = `<defs><clipPath id="${cid}"><rect x="${M.l}" y="${M.t}" width="${W - M.l - M.r}" height="${H - M.t - M.b}"/></clipPath></defs>` + yAxis(yt, sy, P) + xAxisNum(xt, sx, P); xs.forEach((x, i) => b += `<circle cx="${sx(x).toFixed(1)}" cy="${sy(ys[i]).toFixed(1)}" r="3" fill="${P.mute}" fill-opacity=".55"/>`);
    let leg = ''; fits.forEach((f, k) => { let d = '', pen = false; xg.forEach((x, i) => { const v = curvesY[k][i]; if (v === null) { pen = false; return; } d += (pen ? 'L' : 'M') + sx(x).toFixed(1) + ',' + sy(v).toFixed(1); pen = true; }); b += `<path d="${d}" fill="none" stroke="${P.series[k % 8]}" stroke-width="2.2" clip-path="url(#${cid})"/>`; const y = M.t + 8 + k * 16; leg += `<line x1="${W - M.r - 22}" x2="${W - M.r - 6}" y1="${y - 4}" y2="${y - 4}" stroke="${P.series[k % 8]}" stroke-width="3"/><text x="${W - M.r - 28}" y="${y}" text-anchor="end" fill="${P.ink}">${esc(f.name)}</text>`; });
    return frame(xTitle, yTitle, b, P, leg);
  }
  function tsplot(obs, fit, fc, lo, hi, title) {
    const P = pal(), n = obs.length, T = n + fc.length, all = obs.concat(fc, lo, hi, fit.filter(v => v !== null)).filter(isFinite), yt = nice(Math.min(...all), Math.max(...all), 6);
    const sx = scale(0, T - 1, M.l, W - M.r), sy = scale(yt[0], yt[yt.length - 1], H - M.b, M.t), xt = nice(1, T, 8).filter(t => t >= 1 && t <= T);
    let b = yAxis(yt, sy, P) + xAxisNum(xt.map(t => t), t => sx(t - 1), P);
    if (fc.length) { let d = `M${sx(n - 1)},${sy(obs[n - 1])}`; hi.forEach((v, i) => d += `L${sx(n + i)},${sy(v)}`); for (let i = lo.length - 1; i >= 0; i--) d += `L${sx(n + i)},${sy(lo[i])}`; b += `<path d="${d}Z" fill="${P.acc}" fill-opacity=".14"/>`; }
    b += `<path d="${obs.map((v, i) => (i ? 'L' : 'M') + sx(i).toFixed(1) + ',' + sy(v).toFixed(1)).join('')}" fill="none" stroke="${P.ink}" stroke-width="1.6"/>`;
    let d = '', pen = false; fit.forEach((v, i) => { if (v === null || !isFinite(v)) { pen = false; return; } d += (pen ? 'L' : 'M') + sx(i).toFixed(1) + ',' + sy(v).toFixed(1); pen = true; }); b += `<path d="${d}" fill="none" stroke="${P.acc}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
    if (fc.length) b += `<path d="M${sx(n - 1)},${sy(obs[n - 1])}${fc.map((v, i) => `L${sx(n + i)},${sy(v)}`).join('')}" fill="none" stroke="${P.acc}" stroke-width="2.4"/>`;
    const leg = `<text x="${W - M.r}" y="${M.t + 4}" text-anchor="end" fill="${P.mute}" font-size="10">— gözlenen   - - uyum   — öngörü (%95 bant)</text>`;
    return frame('Zaman', title, b, P, leg);
  }
  function acfbars(vals, se, title) {
    const P = pal(), K = vals.length, yt = [-1, -.5, 0, .5, 1], sy = scale(-1, 1, H - M.b, M.t), band = (W - M.l - M.r) / K;
    let b = yAxis(yt, sy, P); let up = '', dn = ''; vals.forEach((v, i) => { const cx = M.l + band * (i + .5); b += `<rect x="${cx - band * .3}" y="${Math.min(sy(v), sy(0))}" width="${band * .6}" height="${Math.abs(sy(0) - sy(v))}" fill="${Math.abs(v) > 1.96 * se[i] ? P.acc : P.line2}"/>`; if (K <= 24 || i % 2 === 0) b += `<text x="${cx}" y="${H - M.b + 16}" text-anchor="middle" fill="${P.mute}" font-size="10">${i + 1}</text>`; up += (i ? 'L' : 'M') + (M.l + band * i) + ',' + sy(1.96 * se[i]) + 'H' + (M.l + band * (i + 1)); dn += (i ? 'L' : 'M') + (M.l + band * i) + ',' + sy(-1.96 * se[i]) + 'H' + (M.l + band * (i + 1)); });
    b += `<path d="${up}" fill="none" stroke="${P.bad}" stroke-dasharray="4 3"/><path d="${dn}" fill="none" stroke="${P.bad}" stroke-dasharray="4 3"/><line x1="${M.l}" x2="${W - M.r}" y1="${sy(0)}" y2="${sy(0)}" stroke="${P.mute}"/>`;
    return frame('Gecikme', title, b, P);
  }
  function labeled(pts, xTitle, yTitle) { // pts: [{x,y,label,g}]
    const P = pal(), xs = pts.map(p => p.x), ys = pts.map(p => p.y), xt = nice(Math.min(...xs, 0), Math.max(...xs, 0), 6), yt = nice(Math.min(...ys, 0), Math.max(...ys, 0), 6), sx = scale(xt[0], xt[xt.length - 1], M.l, W - M.r), sy = scale(yt[0], yt[yt.length - 1], H - M.b, M.t);
    let b = yAxis(yt, sy, P) + xAxisNum(xt, sx, P) + `<line x1="${sx(0)}" x2="${sx(0)}" y1="${M.t}" y2="${H - M.b}" stroke="${P.line2}"/><line x1="${M.l}" x2="${W - M.r}" y1="${sy(0)}" y2="${sy(0)}" stroke="${P.line2}"/>`;
    pts.forEach(p => { const c = P.series[(p.g || 0) % 8]; b += p.g === 1 ? `<rect x="${sx(p.x) - 4}" y="${sy(p.y) - 4}" width="8" height="8" fill="${c}"/>` : `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="4.5" fill="${c}"/>`; if (p.label !== undefined) b += `<text x="${sx(p.x) + 7}" y="${sy(p.y) - 6}" fill="${P.ink}" font-size="10.5">${esc(String(p.label).slice(0, 20))}</text>`; });
    return frame(xTitle, yTitle, b, P);
  }
  function stacked(cats, groups, matrix, xTitle, legendTitle) { // yüzde yığılmış
    const P = pal(), sy = scale(0, 100, H - M.b, M.t), band = (W - M.l - M.r - 120) / cats.length, bw = Math.min(60, band * .7);
    let b = yAxis([0, 20, 40, 60, 80, 100], sy, P); cats.forEach((c, i) => { const tot = matrix[i].reduce((a, v) => a + v, 0) || 1, cx = M.l + band * (i + .5); let acc = 0; matrix[i].forEach((v, j) => { const pc = 100 * v / tot; b += `<rect x="${cx - bw / 2}" y="${sy(acc + pc)}" width="${bw}" height="${sy(acc) - sy(acc + pc)}" fill="${P.series[j % 8]}" stroke="${P.panel}"/>`; if (pc >= 8) b += `<text x="${cx}" y="${sy(acc + pc / 2) + 4}" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">${pc.toFixed(0)}%</text>`; acc += pc; }); b += `<text x="${cx}" y="${H - M.b + 18}" text-anchor="middle" fill="${P.mute}">${esc(String(c).slice(0, 14))}</text>`; });
    let leg = `<text x="${W - M.r}" y="${M.t + 2}" text-anchor="end" fill="${P.mute}" font-weight="700">${esc(legendTitle)}</text>`; groups.forEach((g, j) => { const y = M.t + 18 + j * 16; leg += `<rect x="${W - M.r - 10}" y="${y - 9}" width="10" height="10" rx="2" fill="${P.series[j % 8]}"/><text x="${W - M.r - 16}" y="${y}" text-anchor="end" fill="${P.ink}">${esc(String(g).slice(0, 16))}</text>`; });
    return frame(xTitle, 'Yüzde', b, P, leg);
  }
  function spm(cols, names) { // saçılım matrisi
    const P = pal(), k = cols.length, S = 600, pad = 30, cell = (S - pad) / k; let b = '';
    cols.forEach((cy, i) => cols.forEach((cx, j) => { const x0 = pad + j * cell, y0 = i * cell; b += `<rect x="${x0 + 2}" y="${y0 + 2}" width="${cell - 4}" height="${cell - 4}" fill="none" stroke="${P.line}"/>`;
      if (i === j) { b += `<text x="${x0 + cell / 2}" y="${y0 + cell / 2 + 4}" text-anchor="middle" fill="${P.ink}" font-weight="700" font-size="12">${esc(String(names[i]).slice(0, 14))}</text>`; return; }
      const ok = cx.map((v, q) => v !== null && cy[q] !== null), xs = cx.filter((_, q) => ok[q]), ys = cy.filter((_, q) => ok[q]); const mnx = Math.min(...xs), mxx = Math.max(...xs), mny = Math.min(...ys), mxy = Math.max(...ys);
      xs.forEach((v, q) => b += `<circle cx="${(x0 + 6 + (cell - 12) * (v - mnx) / ((mxx - mnx) || 1)).toFixed(1)}" cy="${(y0 + cell - 6 - (cell - 12) * (ys[q] - mny) / ((mxy - mny) || 1)).toFixed(1)}" r="1.8" fill="${P.acc}" fill-opacity=".55"/>`); }));
    return `<svg viewBox="0 0 ${S} ${S - pad}" xmlns="http://www.w3.org/2000/svg" font-family="Manrope, sans-serif"><rect width="${S}" height="${S - pad}" fill="${P.panel}"/>${b}</svg>`;
  }
  function tree(root, label) { // karar ağacı diyagramı
    const P = pal(), leaves = []; const lay = (n, d) => { n.d = d; if (!n.kids) { n.x = leaves.length; leaves.push(n); return n.x; } const xs = n.kids.map(k => lay(k, d + 1)); n.x = (xs[0] + xs[xs.length - 1]) / 2; return n.x; }; lay(root, 0);
    let maxD = 0; const walkD = n => { maxD = Math.max(maxD, n.d); (n.kids || []).forEach(walkD); }; walkD(root);
    const bw = 118, bh = 58, gx = Math.max(bw + 14, 600 / Math.max(1, leaves.length)), Wd = Math.max(600, leaves.length * gx + 20), Hd = (maxD + 1) * (bh + 46) + 20, X = n => 10 + n.x * gx + gx / 2, Y = n => 10 + n.d * (bh + 46);
    let b = ''; const draw = n => { (n.kids || []).forEach((k, i) => { b += `<path d="M${X(n)},${Y(n) + bh}V${Y(n) + bh + 18}H${X(k)}V${Y(k)}" fill="none" stroke="${P.mute}" stroke-width="1.2"/><text x="${X(k)}" y="${Y(k) - 6}" text-anchor="middle" fill="${P.acc}" font-size="9.5" font-weight="700">${esc(label.edge(n, i).slice(0, 40))}</text>`; draw(k); });
      b += `<rect x="${X(n) - bw / 2}" y="${Y(n)}" width="${bw}" height="${bh}" rx="8" fill="${P.panel}" stroke="${n.kids ? P.line2 : P.acc}" stroke-width="${n.kids ? 1.2 : 1.8}"/><text x="${X(n) - bw / 2 + 7}" y="${Y(n) + 14}" fill="${P.mute}" font-size="9.5" font-family="JetBrains Mono">Düğüm ${n.id} · n = ${n.n}</text>` + label.body(n).map((t, i) => `<text x="${X(n) - bw / 2 + 7}" y="${Y(n) + 29 + i * 12}" fill="${P.ink}" font-size="10">${esc(t).slice(0, 22)}</text>`).join(''); };
    draw(root); return `<svg viewBox="0 0 ${Wd} ${Hd}" style="--tw:${Wd}px" xmlns="http://www.w3.org/2000/svg" font-family="Manrope, sans-serif"><rect width="${Wd}" height="${Hd}" fill="${P.panel}"/>${b}</svg>`;
  }
  return { histogram, bars, groupedBars, pie, boxplot, qq, scatter, lines, pp, dendro, steps, curves, tsplot, acfbars, labeled, stacked, spm, tree, esc };
})();
