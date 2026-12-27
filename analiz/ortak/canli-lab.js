/* ==========================================================================
   ACADEX ANALİZ · canlı laboratuvar (analiz/ortak/canli-lab.js), 27.12.2026 — tanıtım sayfasının (analiz/index.html) giriş animasyonu
   Aynı 60 gözlem beş analiz arasında kesintisiz biçim değiştirir: regresyon → grup karşılaştırma → yapısal model → bootstrap → güç.
   Yazan her sayı bu 60 gözlemden sayfa açılırken hesaplanır (elle yazılmış sonuç yok). Kaydırmaya bağlı değildir; kitaplık istemez.
   Erişilebilirlik: duraklat düğmesi, sahne düğmeleri; "hareketi azalt" açıkken kendiliğinden dönmez, geçiş anlıktır.
   Sekme gizliyken ve ekran dışındayken durur. Dil: document.documentElement.lang ('en' ise İngilizce), 'dil' olayıyla yenilenir.
   ========================================================================== */
(() => {
  'use strict';
  const kutu = document.getElementById('lab'); if (!kutu) return;
  const NS = 'http://www.w3.org/2000/svg', el = (t, a, p) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (p) p.appendChild(n); return n; };
  const az = matchMedia('(prefers-reduced-motion: reduce)').matches, en = () => document.documentElement.lang === 'en';
  const R = { stat: '#4de8ff', sem: '#ff5ca8', pls: '#b6ff5c', pow: '#ffc24d', ink: '#e9eeff', mute: '#8d99c2', sol: '#33406b' };

  /* ---------- veri: 60 gözlem (sabit tohum) ve hesap ---------- */
  let th = 20261227; const u = () => (th = (th * 48271) % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  const N = 60, ort = (v) => v.reduce((a, b) => a + b, 0) / v.length, ss = (v) => { const m = ort(v); return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1)); };
  const z = (v) => { const m = ort(v), s = ss(v); return v.map((x) => (x - m) / s); }, kor = (a, b) => { const x = z(a), y = z(b); return x.reduce((t, v, i) => t + v * y[i], 0) / (x.length - 1); };
  const grup = Array.from({ length: N }, (_, i) => i % 2), a = z(Array.from({ length: N }, g)), b = z(a.map((x) => 0.68 * x + 0.74 * g())), c = z(b.map((x, i) => 0.5 * x + 0.3 * a[i] + (grup[i] ? 0.62 : -0.1) + 0.62 * g()));
  /* t dağılımının iki yönlü p değeri: eksik beta (sürekli kesir) */
  const lg = (x) => { const k = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5, s = 1.000000000190015; t -= (x + 0.5) * Math.log(t); for (const q of k) s += q / ++y; return -t + Math.log(2.5066282746310005 * s / x); };
  const ibeta = (x, p, q) => { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lg(p + q) - lg(p) - lg(q) + p * Math.log(x) + q * Math.log(1 - x)); const cf = (x, p, q) => { let C = 1, D = 1 - (p + q) * x / (p + 1); D = 1 / (Math.abs(D) < 1e-30 ? 1e-30 : D); let h = D; for (let m = 1; m < 200; m++) { const e = 2 * m; let d = m * (q - m) * x / ((p - 1 + e) * (p + e)); D = 1 / (1 + d * D); C = 1 + d / C; h *= D * C; d = -(p + m) * (p + q + m) * x / ((p + e) * (p + 1 + e)); D = 1 / (1 + d * D); C = 1 + d / C; const k = D * C; h *= k; if (Math.abs(k - 1) < 1e-12) break; } return h; }; return x < (p + 1) / (p + q + 2) ? bt * cf(x, p, q) / p : 1 - bt * cf(1 - x, q, p) / q; };
  const pT = (t, sd) => ibeta(sd / (sd + t * t), sd / 2, 0.5), pY = (p) => (p < 0.001 ? 'p < .001' : 'p = ' + p.toFixed(3).slice(1)), k2 = (v) => v.toFixed(2).replace(/^(-?)0\./, '$1.').replace('-', '−'), s2 = (v) => v.toFixed(2).replace('-', '−');
  const rAB = kor(a, b), pAB = pT(rAB * Math.sqrt((N - 2) / (1 - rAB * rAB)), N - 2);
  const G = [0, 1].map((k) => c.filter((_, i) => grup[i] === k)), sp = Math.sqrt((ss(G[0]) ** 2 + ss(G[1]) ** 2) / 2), d = (ort(G[1]) - ort(G[0])) / sp, tG = d * Math.sqrt(N / 4), pG = pT(tG, N - 2);
  /* yollar: b ~ a ; c ~ a + b (standartlaştırılmış) */
  const yol = (A, B, C) => { const r1 = kor(A, B), r2 = kor(A, C), r3 = kor(B, C), pay = 1 - r1 * r1; return { a: r1, b: (r3 - r1 * r2) / pay, c: (r2 - r1 * r3) / pay }; }, Y = yol(a, b, c);
  const boot = []; for (let k = 0; k < 2000; k++) { const ix = Array.from({ length: N }, () => (u() * N) | 0), q = yol(ix.map((i) => a[i]), ix.map((i) => b[i]), ix.map((i) => c[i])); boot.push(q.a * q.b); } boot.sort((x, y) => x - y);
  const alt = boot[50], ust = boot[1949], dol = Y.a * Y.b;
  const Phi = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), q = 0.3989423 * Math.exp(-x * x / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - q : q; };
  /* Fisher z yaklaşımı: ρ = .30 için güç eğrisi; .80 gücün N'si */
  const RHO = 0.3, guc = (n) => Phi(Math.atanh(RHO) * Math.sqrt(Math.max(0, n - 3)) - 1.959964); let N80 = 4; while (guc(N80) < 0.8) N80++;

  /* ---------- sahneler: nokta hedefleri [x, y, renk, yarıçap] ---------- */
  const X = (v) => 200 + v * 62, Yk = (v) => 196 - v * 58, sinir = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const say = {}, h1 = a.map((v, i) => [sinir(X(v), 40, 372), sinir(Yk(b[i]), 40, 346), R.stat, 5]);
  const yer = [{}, {}], h2 = c.map((v, i) => { const k = grup[i], y = sinir(196 - (v - ort(c)) * 56, 44, 346), s = Math.round(y / 11); const m = (yer[k][s] = (yer[k][s] || 0) + 1); return [(k ? 278 : 132) + (m % 2 ? 1 : -1) * Math.floor(m / 2) * 12, s * 11, k ? R.sem : R.stat, 5]; });
  const OV = [[92, 250], [200, 104], [308, 250]], h3 = a.map((_, i) => { const k = i % 3, j = Math.floor(i / 3), q = (j / 20) * 2 * Math.PI - Math.PI / 2; return [OV[k][0] + Math.cos(q) * 56, OV[k][1] + Math.sin(q) * 31, R.sem, 3.6]; });
  const lo = boot[0], hi = boot[1999], bx = (v) => 48 + ((v - lo) / (hi - lo)) * 304, KUT = 15, yig = Array(KUT).fill(0), orn = Array.from({ length: N }, (_, i) => boot[Math.floor((i + 0.5) / N * 2000)]);
  const h4 = orn.map((v) => { const k = Math.min(KUT - 1, Math.floor((v - lo) / (hi - lo) * KUT)), n = yig[k]++; return [48 + (k + 0.5) * (304 / KUT), 322 - n * 18, v >= alt && v <= ust ? R.pls : '#4a6b2c', 7]; });
  const nMax = 200, gx = (n) => 52 + (n / nMax) * 312, gy = (p) => 330 - p * 270, h5 = a.map((_, i) => { const n = 5 + (i / (N - 1)) * (nMax - 5); return [gx(n), gy(guc(n)), guc(n) >= 0.8 ? R.pow : '#8a6c33', 4.4]; });

  const svg = document.getElementById('labSvg'); svg.innerHTML = '';
  const izgara = el('g', {}, svg); for (let i = 40; i <= 360; i += 40) { el('line', { x1: i, y1: 20, x2: i, y2: 360, stroke: 'rgba(150,175,255,.07)' }, izgara); el('line', { x1: 20, y1: i, x2: 380, y2: i, stroke: 'rgba(150,175,255,.07)' }, izgara); }
  const kat = Array.from({ length: 5 }, () => el('g', { class: 'lab-k' }, svg)), noktaG = el('g', {}, svg), ustK = Array.from({ length: 5 }, () => el('g', { class: 'lab-k' }, svg));
  const yaz = (p, x, y, tr, eng, o = {}) => { const t = el('text', Object.assign({ x, y, 'text-anchor': 'middle', fill: R.mute, 'font-family': 'JetBrains Mono, monospace', 'font-size': 11.5 }, o), p); t.dataset.tr = tr; t.dataset.en = eng; return t; };
  const ciz = (p, dd, o = {}) => el('path', Object.assign({ d: dd, fill: 'none', pathLength: 1, class: 'lab-c', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, o), p);
  /* 1 regresyon doğrusu ve %95 güven bandı */
  { const se = Math.sqrt((1 - rAB * rAB) * (N - 1) / (N - 2)), y = (v) => rAB * v, w = (v) => 2.0017 * se * Math.sqrt(1 / N + v * v / (N - 1)), L = []; for (let v = -2.4; v <= 2.41; v += 0.3) L.push(v);
    el('path', { d: 'M' + L.map((v) => `${X(v)},${Yk(y(v) + w(v))}`).join('L') + 'L' + [...L].reverse().map((v) => `${X(v)},${Yk(y(v) - w(v))}`).join('L') + 'Z', fill: 'rgba(77,232,255,.13)' }, kat[0]); ciz(ustK[0], `M${X(-2.4)},${Yk(y(-2.4))}L${X(2.4)},${Yk(y(2.4))}`, { stroke: R.ink }); }
  /* 2 ortalama ve %95 GA */
  [0, 1].forEach((k) => { const x = k ? 278 : 132, m = 196 - (ort(G[k]) - ort(c)) * 56, h = 2.0452 * ss(G[k]) / Math.sqrt(G[k].length) * 56; ciz(ustK[1], `M${x - 34},${m}H${x + 34}`, { stroke: R.ink, 'stroke-width': 3 }); ciz(ustK[1], `M${x},${m - h}V${m + h}M${x - 9},${m - h}H${x + 9}M${x - 9},${m + h}H${x + 9}`, { stroke: R.ink, 'stroke-width': 1.8 }); yaz(kat[1], x, 366, k ? 'B grubu' : 'A grubu', k ? 'Group B' : 'Group A'); });
  /* 3 yapısal model */
  { const oku = (i, j, v, dx, dy) => { const [x1, y1] = OV[i], [x2, y2] = OV[j], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, r = (ax) => 1 / Math.hypot(ux / 62, uy / 37) + ax, sx = x1 + ux * r(0), sy = y1 + uy * r(0), ex = x2 - ux * r(4), ey = y2 - uy * r(4); ciz(ustK[2], `M${sx},${sy}L${ex},${ey}`, { stroke: R.sem }); ciz(ustK[2], `M${ex - ux * 10 - uy * 5},${ey - uy * 10 + ux * 5}L${ex},${ey}L${ex - ux * 10 + uy * 5},${ey - uy * 10 - ux * 5}`, { stroke: R.sem }); yaz(ustK[2], (sx + ex) / 2 + dx, (sy + ey) / 2 + dy, 'β = ' + k2(v), 'β = ' + k2(v), { fill: R.sem, 'font-weight': 700, 'font-size': 13 }); };
    oku(0, 1, Y.a, -40, 0); oku(1, 2, Y.b, 40, 0); oku(0, 2, Y.c, 0, 22); [['Kalite', 'Quality'], ['Memnuniyet', 'Satisfaction'], ['Sadakat', 'Loyalty']].forEach(([t, e], k) => yaz(ustK[2], OV[k][0], OV[k][1] + 4.5, t, e, { fill: R.ink, 'font-family': 'Manrope, sans-serif', 'font-size': 13, 'font-weight': 700 })); }
  /* 4 bootstrap dağılımı */
  el('rect', { x: bx(alt), y: 50, width: bx(ust) - bx(alt), height: 284, fill: 'rgba(182,255,92,.07)' }, kat[3]); el('line', { x1: 40, y1: 334, x2: 360, y2: 334, stroke: R.sol }, kat[3]); ciz(ustK[3], `M${bx(alt)},346H${bx(ust)}`, { stroke: R.pls, 'stroke-width': 3 }); yaz(kat[3], bx(alt), 366, k2(alt), k2(alt)); yaz(kat[3], bx(ust), 366, k2(ust), k2(ust)); yaz(kat[3], 200, 40, 'dolaylı etki a × b', 'indirect effect a × b');
  /* 5 güç eğrisi */
  { let D = ''; for (let n = 5; n <= nMax; n += 3) D += (D ? 'L' : 'M') + gx(n).toFixed(1) + ',' + gy(guc(n)).toFixed(1); [0, 0.2, 0.4, 0.6, 0.8, 1].forEach((p) => yaz(kat[4], 38, gy(p) + 4, p.toFixed(1), p.toFixed(1), { 'font-size': 10 })); [50, 100, 150, 200].forEach((n) => yaz(kat[4], gx(n), 348, String(n), String(n), { 'font-size': 10 })); el('path', { d: D, fill: 'none', stroke: R.pow, 'stroke-width': 1.4, opacity: 0.6 }, kat[4]); el('line', { x1: 52, x2: 364, y1: gy(0.8), y2: gy(0.8), stroke: R.pow, 'stroke-dasharray': '4 5', opacity: 0.55 }, kat[4]); ciz(ustK[4], `M${gx(N80)},${gy(guc(N80))}V330`, { stroke: R.ink, 'stroke-width': 1.8 }); el('circle', { cx: gx(N80), cy: gy(guc(N80)), r: 8, fill: '#060a18', stroke: R.pow, 'stroke-width': 3 }, ustK[4]); yaz(ustK[4], gx(N80) + 46, 316, 'N = ' + N80, 'N = ' + N80, { fill: R.pow, 'font-weight': 700, 'font-size': 14 }); }

  const SAHNE = [
    { h: h1, renk: R.stat, mod: 'Acadex Stat', ad: ['Doğrusal regresyon', 'Linear regression'], s: () => `β = ${k2(rAB)} · R² = ${k2(rAB * rAB)} · ${pY(pAB)}` },
    { h: h2, renk: R.stat, mod: 'Acadex Stat', ad: ['İki grubu karşılaştırma', 'Comparing two groups'], s: () => `t(${N - 2}) = ${s2(tG)} · ${pY(pG)} · d = ${s2(d)}` },
    { h: h3, renk: R.sem, mod: 'Acadex SEM', ad: ['Yapısal eşitlik modeli', 'Structural equation model'], s: () => (en() ? 'indirect effect = ' : 'dolaylı etki = ') + k2(dol) },
    { h: h4, renk: R.pls, mod: 'Acadex PLS', ad: ['Bootstrap güven aralığı', 'Bootstrap confidence interval'], s: () => (en() ? `2,000 samples · 95% CI [${k2(alt)}, ${k2(ust)}]` : `2000 örneklem · %95 GA [${k2(alt)}, ${k2(ust)}]`) },
    { h: h5, renk: R.pow, mod: 'Acadex Power', ad: ['Güç analizi', 'Power analysis'], s: () => (en() ? `ρ = .30 · power .80 → N = ${N80}` : `ρ = .30 · güç .80 → N = ${N80}`) }];

  const nk = h1.map((h, i) => { const n = el('circle', { cx: h[0], cy: h[1], r: h[3], fill: h[2], 'fill-opacity': 0.88 }, noktaG); return { n, x: h[0], y: h[1], r: h[3], bx: h[0], by: h[1], br: h[3], hx: h[0], hy: h[1], hr: h[3], gec: 0, egri: 0, faz: u() * 6.28, i }; });
  const SURE = 1350, BEKLE = 4700; let k = 0, t0 = -1e9, sonraki = 0, durdu = az, gorunur = true;
  const ad = kutu.querySelector('[data-lab-ad]'), so = kutu.querySelector('[data-lab-s]'), mo = kutu.querySelector('[data-lab-m]'), dg = kutu.querySelector('.lab-dug'), dr = kutu.querySelector('.lab-dur');
  SAHNE.forEach((s, i) => { const q = document.createElement('button'); q.type = 'button'; q.onclick = () => { git(i); sonraki = performance.now() + BEKLE * 1.6; }; dg.appendChild(q); });
  function metin() { const e = en(), s = SAHNE[k]; ad.textContent = s.ad[e ? 1 : 0]; so.textContent = s.s(); mo.textContent = s.mod; kutu.style.setProperty('--lc', s.renk); svg.querySelectorAll('text[data-tr]').forEach((t) => (t.textContent = e ? t.dataset.en : t.dataset.tr)); [...dg.children].forEach((q, i) => { q.setAttribute('aria-label', SAHNE[i].ad[e ? 1 : 0]); q.setAttribute('aria-pressed', String(i === k)); q.className = i === k ? 'on' : ''; }); svg.setAttribute('aria-label', (e ? 'Live example: ' : 'Canlı örnek: ') + s.ad[e ? 1 : 0] + ', ' + s.s()); dr.setAttribute('aria-label', durdu ? (e ? 'Play the animation' : 'Animasyonu oynat') : (e ? 'Pause the animation' : 'Animasyonu duraklat')); dr.textContent = durdu ? '▶' : '❚❚'; }
  function git(i) { k = (i + SAHNE.length) % SAHNE.length; const s = SAHNE[k]; [kat, ustK].forEach((K) => K.forEach((q, j) => q.classList.toggle('on', j === k))); const yon = k % 2 ? 1 : -1;
    nk.forEach((p, j) => { const h = s.h[j]; p.bx = p.x; p.by = p.y; p.br = p.r; [p.hx, p.hy] = h; p.hr = h[3]; p.gec = (k === 2 ? (j % 20) * 14 : j * 7); p.egri = yon * (18 + (j % 7) * 6); p.n.style.fill = h[2]; }); t0 = performance.now(); if (az) { nk.forEach((p) => { p.x = p.hx; p.y = p.hy; p.r = p.hr; koy(p, 0, 0); }); } kutu.classList.remove('gec'); void kutu.offsetWidth; kutu.classList.add('gec'); metin(); }
  const koy = (p, dx, dy) => { p.n.setAttribute('cx', (p.x + dx).toFixed(2)); p.n.setAttribute('cy', (p.y + dy).toFixed(2)); p.n.setAttribute('r', p.r.toFixed(2)); }, yum = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  function kare(t) { if (!gorunur || document.hidden) { rafId = 0; return; }
    for (const p of nk) { const q = Math.max(0, Math.min(1, (t - t0 - p.gec) / SURE)), e = yum(q), L = Math.hypot(p.hx - p.bx, p.hy - p.by) || 1, kv = Math.sin(Math.PI * e) * p.egri; p.x = p.bx + (p.hx - p.bx) * e - (p.hy - p.by) / L * kv; p.y = p.by + (p.hy - p.by) * e + (p.hx - p.bx) / L * kv; p.r = p.br + (p.hr - p.br) * e; const w = durdu ? 0 : 0.9; koy(p, Math.sin(t / 900 + p.faz) * w, Math.cos(t / 1100 + p.faz * 1.7) * w); }
    if (!durdu && t > sonraki) { sonraki = t + BEKLE; git(k + 1); } rafId = requestAnimationFrame(kare); }
  let rafId = 0; const basla = () => { if (!rafId && !az) { sonraki = Math.max(sonraki, performance.now() + 1600); rafId = requestAnimationFrame(kare); } };
  dr.onclick = () => { durdu = !durdu; if (!durdu && az) { git(k + 1); durdu = true; } sonraki = performance.now() + 900; metin(); basla(); };
  if (az) dr.hidden = true;
  document.addEventListener('visibilitychange', basla); document.addEventListener('dil', metin);
  if ('IntersectionObserver' in window) new IntersectionObserver((E) => { gorunur = E[0].isIntersecting; if (gorunur) basla(); }, { threshold: 0.05 }).observe(kutu);
  git(0); sonraki = performance.now() + BEKLE; basla();
  window.CANLI_LAB = { git, SAHNE, deger: { rAB, pAB, tG, pG, d, Y, alt, ust, N80 } };
})();
