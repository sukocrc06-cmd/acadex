/* ==========================================================================
   Acadex Analiz · test rehberi + doğruluk sayfası üreticisi (tools/analiz-rehber.js), 26.12.2026
   Çalıştırma (Windows/macOS aynı):  node tools/analiz-rehber.js
   Üretilen (ELLE DÜZENLENMEZ): analiz/rehber/index.html, analiz/rehber/<slug>/index.html, analiz/dogruluk/index.html, sitemap.xml'in /analiz/ satırları
   İçerik tools/analiz-rehber-icerik.js, stil analiz/rehber/rehber.css (elle). Sayfalar JavaScript'siz okunur.
   Örnek sonuçları Acadex Stat çekirdeği (ST), örneklem sayıları Acadex Power motoru (PW) hesaplar: çekirdek değişirse yeniden üret.
   GUNCEL: içerik gerçekten değişince elle artırılır (arama motoruna verilen tarih; her üretimde kendiliğinden değişmez).
   Test: node tests/analiz-rehber.js
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const KOK = path.join(__dirname, '..'), oku = (p) => fs.readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');
const { KAY, GRUP, V, R } = require('./analiz-rehber-icerik.js');
const SITE = 'https://www.acadex.com.tr', GUNCEL = '2026-12-26';
const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const tarih = (g) => { const [y, a, d] = g.split('-').map(Number); return `${d} ${AY[a - 1]} ${y}`; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- motorlar ---------- */
function motor(klasor, dosyalar, disa) { const c = { console, Math, setTimeout, clearTimeout }; vm.createContext(c); for (const f of dosyalar) vm.runInContext(oku(klasor + f).replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), c, { filename: f }); return vm.runInContext(disa, c); }
const { ST } = motor('analiz/stat/kaynak/', ['stats.js', 'stats2.js', 'stats3.js'], '({ ST })');
const { PW } = motor('analiz/power/kaynak/', ['pw-dagilim.js', 'pw-motor.js', 'pw-kesin.js', 'pw-sem.js'], '({ PW })');
const ort = (a) => a.reduce((x, y) => x + y, 0) / a.length, vary = (a) => { const m = ort(a); return a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1); };
const onbellek = {};
const N = (test, g, guc, kuyruk) => { const T = PW.testBul(test), p = {}; for (const x of T.girdi) p[x.k] = x.var; Object.assign(p, { alfa: 0.05, hedef: guc }, g, kuyruk ? { kuyruk } : {}); const k = JSON.stringify([test, p]); if (!onbellek[k]) { const r = PW.analiz(test, 'apriori', p); if (r.hata) throw new Error(test + ' ' + JSON.stringify(r.hata)); onbellek[k] = r.N; } return onbellek[k]; };
const X = { ST, PW, N, ort, ss: (a) => Math.sqrt(vary(a)), med: (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; },
  f: (v, b = 2) => (Object.is(+(+v).toFixed(b), -0) ? 0 : +v).toFixed(b).replace('-', '−'), o: (v, b = 2) => X.f(v, b).replace(/^(−?)0\./, '$1.'), p: (p) => (p < 0.001 ? '< .001' : p.toFixed(3).replace(/^0/, '')), pe: (p) => (p < 0.001 ? '< .001' : '= ' + p.toFixed(3).replace(/^0/, '')),
  alfa: (k) => { const t = k[0].map((_, i) => k.reduce((a, q) => a + q[i], 0)); return k.length / (k.length - 1) * (1 - k.reduce((a, q) => a + vary(q), 0) / vary(t)); },
  havuzEgim: (x, y, g) => { let a = 0, b = 0; for (const k of new Set(g)) { const ix = g.map((q, i) => (q === k ? i : -1)).filter((i) => i >= 0), mx = ort(ix.map((i) => x[i])), my = ort(ix.map((i) => y[i])); for (const i of ix) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; } } return a / b; },
  ki2: (t) => { const s = t.map((r) => r.reduce((a, b) => a + b, 0)), k = t[0].map((_, j) => t.reduce((a, r) => a + r[j], 0)), n = s.reduce((a, b) => a + b, 0); let chi = 0, enAz = Infinity; t.forEach((r, i) => r.forEach((o, j) => { const e = s[i] * k[j] / n; enAz = Math.min(enAz, e); chi += (o - e) ** 2 / e; })); const df = (t.length - 1) * (t[0].length - 1); return { chi, df, p: ST.pchisqUpper(chi, df), V: Math.sqrt(chi / (n * Math.min(t.length - 1, t[0].length - 1))), enAz, n }; } };
/* {N:test:k=v,k=v:güç[:kuyruk]} → hesaplanmış kişi sayısı */
const jeton = (s) => String(s).replace(/\{N:(\w+):([^:}]*):([\d.]+)(?::(\d))?\}/g, (_, t, g, q, k) => String(N(t, Object.fromEntries(g.split(',').filter(Boolean).map((x) => { const [a, b] = x.split('='); return [a, isNaN(+b) ? b : +b]; })), +q, k ? +k : undefined)));
const J = (s) => esc(jeton(s));

/* ---------- grafik (SVG, JavaScript'siz) ---------- */
const adim = (a, b, n = 5) => { const h = (b - a) / n || 1, u = 10 ** Math.floor(Math.log10(h)), m = h / u, s = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * u, o = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + 1e-9; v += s) o.push(+v.toFixed(6)); return o; };
function grafik(g) { if (!g) return ''; const W = 640, H = 300, L = 56, Rr = 18, U = 16, A = 46, c = ['var(--c1)', 'var(--c2)', 'var(--c3)']; let ic = '', ad = '';
  const yEks = (a, b, et) => { const Y = (v) => H - A - (v - a) / (b - a) * (H - A - U); ic += adim(a, b).map((v) => `<line x1="${L}" x2="${W - Rr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="iz"/><text x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${v}</text>`).join('') + `<text transform="translate(14 ${(H - A + U) / 2}) rotate(-90)" text-anchor="middle" class="et">${esc(et)}</text>`; return Y; };
  const arali = (v) => { const a = Math.min(...v), b = Math.max(...v), p = (b - a) * 0.12 || 1; return [a - p, b + p]; };
  if (g.tur === 'grup') { const hep = g.g.flatMap((q) => q[1]).concat(g.cizgi ? [g.cizgi[0]] : []), Y = yEks(...arali(hep), g.y), G = (W - L - Rr) / g.g.length;
    if (g.cizgi) ic += `<line x1="${L}" x2="${W - Rr}" y1="${Y(g.cizgi[0])}" y2="${Y(g.cizgi[0])}" stroke="var(--c2)" stroke-dasharray="6 5" stroke-width="2"/><text x="${W - Rr - 4}" y="${Y(g.cizgi[0]) - 7}" text-anchor="end">${esc(g.cizgi[1])}</text>`;
    g.g.forEach(([a, v], i) => { const x0 = L + G * (i + 0.5), say = {}, m = g.medyan ? X.med(v) : ort(v); ic += v.map((q) => { const k = (say[q] = (say[q] || 0) + 1) - 1, x = x0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 13; return `<circle cx="${x.toFixed(1)}" cy="${Y(q).toFixed(1)}" r="5" fill="${c[i]}" fill-opacity=".55"/>`; }).join('') + `<line x1="${x0 - 46}" x2="${x0 + 46}" y1="${Y(m).toFixed(1)}" y2="${Y(m).toFixed(1)}" stroke="${c[i]}" stroke-width="4" stroke-linecap="round"/><text x="${x0 + 52}" y="${(Y(m) + 4).toFixed(1)}" class="dg">${X.f(m, g.medyan ? 1 : 2)}</text><text x="${x0}" y="${H - A + 22}" text-anchor="middle" class="et">${esc(a)}</text>`; }); ad = `Her nokta bir kişi, kalın çizgi grubun ${g.medyan ? 'medyanı' : 'ortalaması'}.`; }
  else if (g.tur === 'cift') { const Y = yEks(...arali(g.a.concat(g.b)), g.y), x1 = L + 150, x2 = W - Rr - 150; ic += g.a.map((v, i) => `<line x1="${x1}" x2="${x2}" y1="${Y(v).toFixed(1)}" y2="${Y(g.b[i]).toFixed(1)}" stroke="${g.b[i] >= v ? c[0] : c[1]}" stroke-opacity=".6" stroke-width="2"/><circle cx="${x1}" cy="${Y(v).toFixed(1)}" r="4" fill="${c[0]}"/><circle cx="${x2}" cy="${Y(g.b[i]).toFixed(1)}" r="4" fill="${c[0]}"/>`).join('') + `<text x="${x1}" y="${H - A + 22}" text-anchor="middle" class="et">${esc(g.ad[0])}</text><text x="${x2}" y="${H - A + 22}" text-anchor="middle" class="et">${esc(g.ad[1])}</text>`; ad = 'Her çizgi bir kişinin iki ölçümü.'; }
  else if (g.tur === 'sacilim' || g.tur === 'lojistik') { const xs = g.tur === 'lojistik' ? g.x : g.s.flatMap((q) => q[1]), [xa, xb] = arali(xs), Xx = (v) => L + (v - xa) / (xb - xa) * (W - L - Rr), Y = g.tur === 'lojistik' ? yEks(-0.05, 1.05, g.yad) : yEks(...arali(g.s.flatMap((q) => q[2])), g.y);
    ic += adim(xa, xb, 6).map((v) => `<text x="${Xx(v).toFixed(1)}" y="${H - A + 18}" text-anchor="middle">${v}</text>`).join('') + `<text x="${(L + W - Rr) / 2}" y="${H - 6}" text-anchor="middle" class="et">${esc(g.tur === 'lojistik' ? g.xad : g.x)}</text>`;
    if (g.tur === 'lojistik') { const say = {}; ic += g.x.map((v, i) => { const k = v + '|' + g.y[i], n = (say[k] = (say[k] || 0) + 1) - 1; return `<circle cx="${Xx(v).toFixed(1)}" cy="${(Y(g.y[i]) + (g.y[i] ? 1 : -1) * n * 9).toFixed(1)}" r="4.5" fill="${c[0]}" fill-opacity=".55"/>`; }).join(''); let d = ''; for (let i = 0; i <= 60; i++) { const v = xa + (xb - xa) * i / 60; d += `${i ? 'L' : 'M'}${Xx(v).toFixed(1)} ${Y(1 / (1 + Math.exp(-(g.b[0] + g.b[1] * v)))).toFixed(1)}`; } ic += `<path d="${d}" fill="none" stroke="${c[1]}" stroke-width="3"/>`; ad = 'Noktalar gözlenen sonuçlar (0 ya da 1), eğri modelin tahmin ettiği olasılık.'; }
    else { g.s.forEach(([a, x, y], i) => { const mx = ort(x), my = ort(y), b = x.reduce((t, v, k) => t + (v - mx) * (y[k] - my), 0) / x.reduce((t, v) => t + (v - mx) ** 2, 0), e1 = Math.min(...x), e2 = Math.max(...x); ic += x.map((v, k) => `<circle cx="${Xx(v).toFixed(1)}" cy="${Y(y[k]).toFixed(1)}" r="5" fill="${c[i]}" fill-opacity=".6"/>`).join('') + `<line x1="${Xx(e1).toFixed(1)}" y1="${Y(my + b * (e1 - mx)).toFixed(1)}" x2="${Xx(e2).toFixed(1)}" y2="${Y(my + b * (e2 - mx)).toFixed(1)}" stroke="${c[i]}" stroke-width="3"/>`; if (g.s.length > 1) ic += `<text x="${L + 10}" y="${U + 12 + i * 18}" fill="${c[i]}" class="dg" style="fill:${c[i]}">● ${esc(a)}</text>`; }); ad = 'Her nokta bir kişi, çizgi doğrusal eğilim.'; } }
  else if (g.tur === 'etkilesim') { const Y = yEks(...arali(g.m.flat()), g.y), xs = [L + 150, W - Rr - 170]; g.m.forEach((r, i) => { ic += `<line x1="${xs[0]}" y1="${Y(r[0]).toFixed(1)}" x2="${xs[1]}" y2="${Y(r[1]).toFixed(1)}" stroke="${c[i]}" stroke-width="3"/>` + r.map((v, j) => `<circle cx="${xs[j]}" cy="${Y(v).toFixed(1)}" r="6" fill="${c[i]}"/><text x="${xs[j] + (j ? 12 : -12)}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="${j ? 'start' : 'end'}" class="dg">${X.f(v, 1)}${j ? ' ' + esc(g.s[i]) : ''}</text>`).join(''); }); ic += g.x.map((a, j) => `<text x="${xs[j]}" y="${H - A + 22}" text-anchor="middle" class="et">${esc(a)}</text>`).join(''); ad = 'Çizgiler paralel değilse bir değişkenin etkisi ötekine göre değişiyor demektir.'; }
  else if (g.tur === 'yuzde') { const h = 60; ic = g.s.map(([a, x, y], i) => { const t = x + y, y0 = 60 + i * 95, w = W - 150 - Rr, w1 = w * x / t; return `<text x="8" y="${y0 + h / 2 + 5}" class="et">${esc(a)}</text><rect x="110" y="${y0}" width="${w1}" height="${h}" fill="${c[0]}" rx="4"/><rect x="${112 + w1}" y="${y0}" width="${w - w1}" height="${h}" fill="${c[1]}" rx="4"/><text x="${110 + w1 / 2}" y="${y0 + h / 2 + 5}" text-anchor="middle" class="ic">%${Math.round(100 * x / t)}</text><text x="${112 + w1 + (w - w1) / 2}" y="${y0 + h / 2 + 5}" text-anchor="middle" class="ic">%${Math.round(100 * y / t)}</text>`; }).join('') + g.ad.map((a, i) => `<text x="${110 + i * 140}" y="34" class="dg" style="fill:${c[i]}">■ ${esc(a)}</text>`).join(''); ad = 'Satır yüzdeleri.'; }
  return `<figure class="gr"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ad)}">${ic}</svg><figcaption>${esc(ad)}</figcaption></figure>`; }

/* ---------- sayfa parçaları ---------- */
const adOf = Object.fromEntries(R.map((r) => [r.slug, r.ad]));
const tablo = (t, sinif = '') => `<div class="tk"><table${sinif ? ` class="${sinif}"` : ''}><thead><tr>${t.bas.map((b) => `<th scope="col">${esc(b)}</th>`).join('')}</tr></thead><tbody>${t.sat.map((r) => `<tr>${r.map((v, i) => { const m = String(v).startsWith('@') ? `<a href="../${v.slice(1)}/">${esc(adOf[v.slice(1)])}</a>` : esc(v); return i ? `<td>${m}</td>` : `<th scope="row">${m}</th>`; }).join('')}</tr>`).join('')}</tbody></table></div>${t.not ? `<p class="tn"><i>Not.</i> ${J(t.not)}</p>` : ''}`;
const liste = (a, et = 'ul') => `<${et}>${a.map((x) => `<li>${J(x)}</li>`).join('')}</${et}>`;
const PANEL = { stat: 'Acadex Stat', sem: 'Acadex SEM', pls: 'Acadex PLS', power: 'Acadex Power' };
const powerAdres = (test, g) => '../../power/#aktar=' + encodeURIComponent(JSON.stringify({ v: 1, test, tur: 'apriori', g: Object.assign({ alfa: 0.05, hedef: 0.8 }, g), kaynak: 'Rehber' }));
const acAdres = (r) => (r.mod === 'stat' ? '../../stat/' + (r.ac ? '?ac=' + r.ac : '') : r.mod === 'power' ? '../../power/' : `../../${r.mod}/`);
function gucTablo(r) { const G = r.guc; if (!G) return ''; const sat = G.v.map((v, i) => [`${['Küçük', 'Orta', 'Büyük'][i]} (${G.ad} = ${v.toFixed(2)})`, N(G.test, Object.assign({}, G.p, { [G.k]: v }), 0.8), N(G.test, Object.assign({}, G.p, { [G.k]: v }), 0.9), N(G.test, Object.assign({}, G.p, { [G.k]: v }), 0.95)]);
  return `<section id="orneklem"><h2>Kaç kişi gerekir?</h2><p>α = .05 için a priori güç analizi${G.ek ? `, ${esc(G.ek)}` : ''}. Sayılar toplam kişi sayısıdır ve Acadex Power ile hesaplanmıştır.</p>${tablo({ bas: ['Beklenen etki', '%80 güç', '%90 güç', '%95 güç'], sat, not: 'Etki ölçütleri Cohen (1988). Kayıp beklentisi için ayrıca pay ekleyin.' })}<p><a class="dg2" href="${esc(powerAdres(G.test, Object.assign({}, G.p, { [G.k]: G.v[1] })))}">Kendi değerlerinizle hesaplayın</a></p></section>`; }
const TABLO_N = () => { const S = [['Bağımsız örneklem t testi', 't_bagimsiz', 'd', [0.2, 0.5, 0.8], {}], ['Eşleştirilmiş t testi', 't_bag', 'dz', [0.2, 0.5, 0.8], {}], ['Tek yönlü ANOVA, 3 grup', 'f_anova1', 'f', [0.1, 0.25, 0.4], { k: 3 }], ['Tek yönlü ANOVA, 4 grup', 'f_anova1', 'f', [0.1, 0.25, 0.4], { k: 4 }], ['Pearson korelasyonu', 'e_r', 'r', [0.1, 0.3, 0.5], { r0: 0 }], ['Çoklu regresyon, 3 yordayıcı', 'f_r2', 'f2', [0.02, 0.15, 0.35], { p: 3 }], ['Çoklu regresyon, 5 yordayıcı', 'f_r2', 'f2', [0.02, 0.15, 0.35], { p: 5 }], ['Ki-kare, 2 × 2 tablo', 'k_uyum', 'w', [0.1, 0.3, 0.5], { sd: 1 }], ['Mann-Whitney U', 'w_mwu', 'd', [0.2, 0.5, 0.8], { ana: 'normal' }]];
  return tablo({ bas: ['Test', 'Küçük etki', 'Orta etki', 'Büyük etki'], sat: S.map(([a, t, k, v, g]) => [a, ...v.map((q) => N(t, Object.assign({}, g, { [k]: q }), 0.8))]), not: 'α = .05, iki yönlü, %80 güç; toplam kişi sayısı. Etki ölçütleri Cohen (1988). Acadex Power ile hesaplanmıştır.' }); };

function bas(o) { const url = SITE + o.yol, img = `${SITE}/assets/analiz/${o.og || 'og-rehber'}.png`; const ld = { '@context': 'https://schema.org', '@graph': [o.ld ? Object.assign({ '@id': url + '#sayfa', url, inLanguage: 'tr-TR', image: img, publisher: { '@id': SITE + '/#org' } }, o.ld) : null, { '@type': 'Organization', '@id': SITE + '/#org', name: 'Acadex', url: SITE + '/', logo: SITE + '/assets/logo.png' }, { '@type': 'BreadcrumbList', itemListElement: o.iz.map(([ad, y], i) => ({ '@type': 'ListItem', position: i + 1, name: ad, item: SITE + y })) }].filter(Boolean) };
  const g = '../'.repeat(o.der);
  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.baslik)}</title>
<meta name="description" content="${esc(o.acik)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="${g}logo.svg" type="image/svg+xml">
<link rel="manifest" href="${g}analiz.webmanifest">
<meta name="theme-color" content="#0b1226">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Acadex">
<meta property="og:locale" content="tr_TR">
<meta property="og:title" content="${esc(o.baslik)}">
<meta property="og:description" content="${esc(o.acik)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${g}rehber/rehber.css?v=${GUNCEL.replace(/-/g, '')}">
</head>
<body>
<a class="atla" href="#icerik">İçeriğe geç</a>
<header class="ust"><div class="sar"><a class="logo" href="${g}"><img src="${g}logo.svg" width="28" height="28" alt="">Acadex <small>Analiz</small></a><nav aria-label="Ana menü"><a href="${g}rehber/">Rehber</a><a href="${g}dogruluk/">Doğruluk</a><a class="dg1" href="${o.ac || g + 'stat/'}">${esc(o.acAd || 'Programı aç')}</a></nav></div></header>
<main id="icerik" class="sar">
<nav class="iz2" aria-label="Sayfa yolu">${o.iz.map(([ad, y], i) => (i === o.iz.length - 1 ? `<span aria-current="page">${esc(ad)}</span>` : `<a href="${y}">${esc(ad)}</a>`)).join(' <i>/</i> ')}</nav>
`; }
const son = (g) => `</main>
<footer class="alt"><div class="sar"><p><b>Acadex Analiz</b> · <a href="${g}stat/">Stat</a> · <a href="${g}sem/">SEM</a> · <a href="${g}pls/">PLS</a> · <a href="${g}power/">Power</a> · <a href="${g}rehber/">Rehber</a> · <a href="${g}dogruluk/">Doğruluk</a></p><p>SPSS ve AMOS, IBM Corp.’un; SmartPLS, SmartPLS GmbH’nin markalarıdır. Acadex Analiz bu kuruluşlarla bağlantılı değildir.</p></div></footer>
</body>
</html>
`;

function rehberSayfa(r) { const o = r.ornek ? r.ornek(X) : null, yol = `/analiz/rehber/${r.slug}/`, B = []; const b = (id, ad, ic) => { if (ic) B.push([id, ad, ic]); };
  b('ne-zaman', r.grup === 'plan' ? 'Ne zaman gerekir?' : 'Ne zaman kullanılır?', liste(r.ne) + (r.hip ? `<dl class="hip"><div><dt>H0 (yokluk hipotezi)</dt><dd>${J(r.hip[0])}</dd></div><div><dt>H1 (araştırma hipotezi)</dt><dd>${J(r.hip[1])}</dd></div></dl>` : ''));
  if (r.vars) b('varsayimlar', 'Varsayımlar', tablo({ bas: ['Varsayım', 'Nasıl bakılır?', 'Sağlanmazsa'], sat: r.vars }, 'metin'));
  if (r.tabloN) b('tablo', 'Teste göre gereken kişi sayısı', TABLO_N());
  if (r.olcut) b('olcutler', r.slug === 'hangi-istatistik-testi' ? 'Test seçme tablosu' : r.slug === 'guc-analizi' ? 'Beş analiz türü' : r.slug === 'yapisal-esitlik-modeli' ? 'CB-SEM mi, PLS-SEM mi?' : 'Ölçütler tablosu', tablo(r.olcut, 'metin'));
  if (r.adim) b('adimlar', 'Adım adım', liste(r.adim, 'ol'));
  if (r.formul) b('formuller', 'Sık kullanılan dönüşümler', tablo({ bas: ['Ölçü', 'Formül'], sat: r.formul }, 'metin'));
  if (o) b('ornek', 'Hesaplanmış örnek', `<p>${J(o.konu)} <span class="kur">Veri kurgusaldır.</span></p>${o.veri ? `<details class="veri"><summary>Veriyi göster</summary><dl>${o.veri.map(([a, v]) => `<div><dt>${esc(a)}</dt><dd>${v.join(', ')}</dd></div>`).join('')}</dl></details>` : ''}${o.tabloVeri ? tablo(o.tabloVeri) : ''}${grafik(o.grafik)}${tablo(o.tablo)}`);
  const rapor = o ? o.rapor : typeof r.raporOrnek === 'function' ? r.raporOrnek(X) : r.raporOrnek;
  b('yorum', 'Sonuç nasıl okunur?', liste(r.oku));
  if (rapor) b('apa', 'APA 7\'ye göre nasıl yazılır?', `<blockquote class="apa">${J(rapor)}</blockquote>${o || typeof r.raporOrnek === 'function' ? '' : '<p class="tn">Örnekteki sayılar kurgusaldır.</p>'}`);
  const G = gucTablo(r); if (G) B.push(['orneklem', 'Kaç kişi gerekir?', null, G]);
  b('hatalar', 'Sık yapılan hatalar', liste(r.hata));
  b('sorular', 'Sık sorulan sorular', r.sss.map(([s, c]) => `<h3>${J(s)}</h3><p>${J(c)}</p>`).join(''));
  b('kaynakca', 'Kaynakça', `<ul class="kay">${r.kay.map((k) => KAY[k]).sort((a, c) => a[1].localeCompare(c[1], 'tr')).map((k) => `<li>${esc(k[1])}${k[2] ? ` <a href="https://doi.org/${esc(k[2])}" rel="noopener">https://doi.org/${esc(k[2])}</a>` : ''}</li>`).join('')}</ul>`);
  const acAd = `${PANEL[r.mod]}'${{ stat: 'ı', sem: 'i', pls: 'i', power: 'ı' }[r.mod]} aç`;
  return bas({ baslik: r.baslik, acik: r.acik, yol, der: 2, iz: [['Acadex Analiz', '/analiz/'], ['Rehber', '/analiz/rehber/'], [r.ad, yol]], ac: acAdres(r), acAd, ld: { '@type': 'Article', headline: r.baslik, description: r.acik, datePublished: r.ilk || '2026-12-26', dateModified: r.guncel || GUNCEL, author: { '@id': SITE + '/#org' }, mainEntityOfPage: SITE + yol } }) +
`<article>
<h1>${esc(r.ad)}</h1>
<p class="kun">Acadex Analiz ekibi · Güncelleme: <time datetime="${r.guncel || GUNCEL}">${tarih(r.guncel || GUNCEL)}</time></p>
<div class="kisa"><b>Kısa cevap</b><p>${J(r.kisa)}</p></div>
<div class="iki"><div class="govde">
${B.map(([id, ad, ic, ham]) => ham || `<section id="${id}"><h2>${esc(ad)}</h2>${ic}</section>`).join('\n')}
<section class="cagri"><h2>Kendi verinizle deneyin</h2><p>${r.mod === 'stat' ? (r.ac ? 'Acadex Stat bu analizi açık getirir; veriniz yoksa örnek veriyle başlar. Tablo ve bulgular paragrafı APA 7 biçiminde gelir.' : 'Acadex Stat\'taki test seçici sihirbaz verinize göre öneride bulunur.') : r.mod === 'power' ? 'Acadex Power 55 testte örneklem ve güç hesaplar; her alanın yanında ne yazacağınızı anlatan bilgi düğmesi vardır.' : `${PANEL[r.mod]}'de modelinizi çizin, çalıştırın; tablolar ve rapor metni hazır gelir.`} Hesap tarayıcınızda yapılır, kurulum gerekmez.</p><p><a class="dg1" href="${acAdres(r)}">${esc(acAd)}</a></p></section>
<nav class="ilg" aria-label="İlgili rehberler"><h2>İlgili rehberler</h2><ul>${r.ilgili.map((s) => `<li><a href="../${s}/">${esc(adOf[s])}</a></li>`).join('')}</ul></nav>
</div><aside class="ick" aria-label="Bu sayfada"><b>Bu sayfada</b>${B.map(([id, ad]) => `<a href="#${id}">${esc(ad)}</a>`).join('')}</aside></div>
</article>
` + son('../../'); }

function rehberAna() { const baslik = 'İstatistik Analiz Rehberi: Testler, Örnekler ve APA 7 Yazımı', acik = `Tez ve makale için ${R.length} istatistik rehberi: hangi test ne zaman kullanılır, varsayımlar, hesaplanmış örnekler, örneklem büyüklüğü ve APA 7 rapor cümleleri.`;
  return bas({ baslik, acik, yol: '/analiz/rehber/', der: 1, iz: [['Acadex Analiz', '/analiz/'], ['Rehber', '/analiz/rehber/']], ld: { '@type': 'CollectionPage', name: baslik, description: acik, dateModified: GUNCEL } }) + `<h1>İstatistik analiz rehberi</h1>
<p class="gir">Hangi test, ne zaman, nasıl raporlanır? Her rehber kısa bir cevapla başlar; varsayımlar, gerçekten hesaplanmış bir örnek ve APA 7 rapor cümlesiyle sürer.</p>
<p><a class="dg1" href="hangi-istatistik-testi/">Hangi testi seçmeliyim?</a> <a class="dg2" href="orneklem-buyuklugu-hesaplama/">Kaç kişi gerekir?</a></p>
${Object.entries(GRUP).map(([k, ad]) => `<section class="gb"><h2>${esc(ad)}</h2><ul class="kl">${R.filter((r) => r.grup === k).map((r) => `<li><a href="${r.slug}/"><b>${esc(r.ad)}</b><span>${esc(jeton(r.kisa).split(/(?<=[.!?])\s/)[0])}</span></a></li>`).join('')}</ul></section>`).join('\n')}
` + son('../'); }

/* ---------- doğruluk sayfası ---------- */
const dizi = (dosya, ad) => { const s = oku(dosya), i = s.indexOf(`const ${ad} = [`), j = s.indexOf(']];', i); return vm.runInNewContext('(' + s.slice(i + `const ${ad} = `.length, j + 2) + ')'); };
const SEM_D = [['DFA (Holzinger-Swineford): χ² = 85.306, CFI = .931, TLI = .896, RMSEA = .092, SRMR = .065', 'lavaan yayımlanmış çıktısı', 'Yayımlanan basamakta aynı'], ['Yapısal model (Political Democracy): χ² = 38.125, CFI = .995, RMSEA = .035', 'lavaan yayımlanmış çıktısı', 'Yayımlanan basamakta aynı'], ['Yük, standart hata ve χ² (ML; normal ve Wishart olabilirlik)', 'SciPy ile bağımsız çözüm', '1e−5'], ['Ölçme değişmezliği (yapısal, metrik, ölçek)', 'lavaan yayımlanmış çıktısı', 'Yayımlanan basamakta aynı'], ['Sağlam ML (Satorra-Bentler)', 'lavaan MLM çıktısı', 'Yayımlanan basamakta aynı'], ['Eksik veri (FIML), GLS, ULS, ADF', 'SciPy ile bağımsız çözüm', 'Otomatik testte'], ['Bootstrap kestirimleri', 'SciPy, aynı örneklemlerle', '1e−5'], ['MIMIC modeli ve madde yanlılığı taraması', 'R lavaan', 'Δχ² 2e−3']];
const PLS_D = [['Yol katsayısı, ağırlık ve yapı puanları (yol ve faktör şeması)', 'seminr (R paketi)', '1e−8'], ['Cronbach α, ρ_A, ρ_C, AVE, HTMT', 'seminr', '1e−6'], ['R², yollar, f², dolaylı etkiler', 'SmartPLS 4 yayımlanmış çıktısı', 'Üç basamakta aynı'], ['Bootstrap t değerleri ve güven aralıkları', 'SmartPLS 4 yayımlanmış çıktısı', 't %10, aralık .035 içinde (rastgele yöntem)'], ['PLSpredict, birer birer dışarıda bırakma', 'seminr', '1e−6'], ['PLSc, üst düzey yapı', 'seminr', '1e−6'], ['Regresyon ve lojistik regresyon', 'statsmodels', 'Otomatik testte']];
const DOG_GUNCEL = '2026-12-29';   /* yalnız doğruluk sayfasının tarihi */
function dogruluk() { const EKO_D = dizi('analiz/ekonometri/kaynak/eko-modul.js', 'EKO_DOGRU'), KR_D = dizi('analiz/karar/kaynak/krr-modul.js', 'KR_DOGRU'), NT_D = [['Cohen kappa ve uyum yüzdesi (harf ve paragraf düzeyi)', 'scikit-learn cohen_kappa_score', '1e−12'], ['Alıntı düzeyinde kappa (Brennan ve Prediger)', 'Formülden bağımsız Python hesabı', '1e−12'], ['.qdpx yazma ve geri okuma', 'REFI-QDA 1.0 şeması', 'birebir']], D = dizi('analiz/power/kaynak/pw-app.js', 'DOGRU').map(([id, tur, p, k, bek, ad]) => { const v = PW.analiz(id, tur, p)[k], ok = k === 'N' ? v === bek : Math.abs(v - bek) < 5e-7; if (!ok) throw new Error('Doğrulama tutmadı: ' + ad); return [ad, k === 'N' ? `N = ${bek}` : `güç = ${bek.toFixed(6)}`, k === 'N' ? `N = ${v}` : `güç = ${v.toFixed(6)}`]; }), S = dizi('analiz/stat/kaynak/ek11.js', 'DOGRULAMA');
  const baslik = 'Acadex Analiz Doğruluk Raporu: Sonuçlar Neyle Karşılaştırıldı?', acik = 'Acadex Stat, SEM, PLS ve Power sonuçları SciPy, statsmodels, lavaan, seminr, SmartPLS ve Power Analysis için yayımlanmış değerlerle nasıl karşılaştırılıyor? Tablolar ve bilinen farklar.';
  return bas({ baslik, acik, yol: '/analiz/dogruluk/', der: 1, iz: [['Acadex Analiz', '/analiz/'], ['Doğruluk', '/analiz/dogruluk/']], ld: { '@type': 'Article', headline: baslik, description: acik, datePublished: '2026-12-26', dateModified: DOG_GUNCEL, author: { '@id': SITE + '/#org' } } }) + `<article class="dog"><h1>Sonuçlar neyle karşılaştırıldı?</h1>
<p class="kun">Güncelleme: <time datetime="${DOG_GUNCEL}">${tarih(DOG_GUNCEL)}</time></p>
<div class="kisa"><b>Kısa cevap</b><p>Acadex Analiz'in hesap motoru kendi kodumuzdur. Sonuçlar, bağımsız istatistik kütüphanelerinin (SciPy, statsmodels, pingouin, semopy) ürettiği değerlerle ve lavaan, seminr, SmartPLS ve Power Analysis için yayımlanmış sonuçlarla otomatik testlerde karşılaştırılır. Bilinen farklar bu sayfada açıkça yazılıdır.</p></div>
<section id="nasil"><h2>Nasıl denetleniyor?</h2><ol><li>Aynı veri hem Acadex motorunda hem bağımsız referansta çözülür.</li><li>İki sonuç arasındaki fark, tabloda yazan toleransın altında kalmalıdır.</li><li>Fark toleransı aşarsa test başarısız olur ve nedeni araştırılır.</li></ol><p>"1e−9" gibi bir tolerans, sonucun yaklaşık dokuzuncu basamağa kadar aynı olması demektir. Bu karşılaştırmalar ekibimizin kendi testleridir; bağımsız bir kuruluşun onayı değildir.</p></section>
<section id="stat"><h2>Acadex Stat</h2>${tablo({ bas: ['Analiz', 'Referans', 'Tolerans'], sat: S }, 'metin')}</section>
<section id="sem"><h2>Acadex SEM</h2>${tablo({ bas: ['Ne karşılaştırıldı?', 'Referans', 'Sonuç'], sat: SEM_D }, 'metin')}</section>
<section id="pls"><h2>Acadex PLS</h2>${tablo({ bas: ['Ne karşılaştırıldı?', 'Referans', 'Sonuç'], sat: PLS_D }, 'metin')}</section>
<section id="power"><h2>Acadex Power</h2><p>Faul ve ark. (2007, 2009) makalelerinde ve kılavuzunda yayımlanmış Power Analysis örnekleri. Sağdaki sütun bu sayfa üretilirken yeniden hesaplanmıştır. Aynı tabloyu programda Yardım › Doğrulama ile kendi tarayıcınızda çalıştırabilirsiniz.</p>${tablo({ bas: ['Örnek', 'Yayımlanan', 'Acadex Power'], sat: D }, 'metin')}</section>
<section id="ekonometri"><h2>Acadex Ekonometri</h2>${tablo({ bas: ['Analiz', 'Referans', 'Tolerans'], sat: EKO_D }, 'metin')}<p>ARDL sınırları, IPS momentleri ve CIPS kritik değerleri benzetimle bulunur; bu yüzden son basamakta küçük farklar olağandır.</p></section>
<section id="karar"><h2>Acadex Karar</h2>${tablo({ bas: ['Yöntem', 'Referans', 'Tolerans'], sat: KR_D }, 'metin')}</section>
<section id="nitel"><h2>Acadex Nitel</h2>${tablo({ bas: ['Hesap', 'Referans', 'Tolerans'], sat: NT_D }, 'metin')}<p>.qdpx dosyası REFI-QDA standardının yayımlanmış şemasına göre yazılır. NVivo ve MAXQDA programlarının kendisiyle henüz denenmemiştir.</p></section>
<section id="farklar"><h2>Bilinen farklar ve sınırlar</h2><ul><li>Acadex Stat 2.1'den itibaren karma modellerin sabit etkileri Satterthwaite serbestlik dereceli t ve F testiyle sınanır (28 Aralık 2026). Önceki sürümler Wald z kullanıyordu; az gruplu verilerde eski p değerleri daha küçüktü. Wald z seçenek olarak durur.</li><li>Acadex Stat'taki DFA sıralı (WLSMV) kestirim içermez; bunun için Acadex SEM kullanılır.</li><li>TwoStep kümeleme siluet değeri ve AR(1) yapılı GEE bağıntısı yaklaşıktır.</li><li>Bootstrap ve Monte Carlo sonuçları rastgele örneklemeye dayanır; başka bir programla son basamaklarda fark olağandır. Aynı tohumla Acadex her zaman aynı sonucu verir.</li></ul><p>Tezinizde kritik bir sonucu ikinci bir programla da denetlemek iyi bir alışkanlıktır.</p></section>
<section id="yazma"><h2>Tezde nasıl yazılır?</h2><blockquote class="apa">Verilerin analizinde Acadex Stat (Acadex, 2026) kullanılmıştır.</blockquote><p>Kullandığınız sürüm numarası her çıktının altında yazar; yöntem bölümünde belirtin. Hazır APA ve BibTeX kaydı programda Yardım menüsündedir.</p></section>
<section id="kaynakca"><h2>Kaynakça</h2><ul class="kay">${[KAY.faul07, KAY.faul09].map((k) => `<li>${esc(k[1])} <a href="https://doi.org/${k[2]}" rel="noopener">https://doi.org/${k[2]}</a></li>`).join('')}</ul></section></article>
` + son('../'); }

/* ---------- site haritası: /analiz/ satırları burada, öbürlerine dokunulmaz ---------- */
function harita(eski) { const U = [['/analiz/', '0.9'], ['/analiz/stat/', '0.8'], ['/analiz/sem/', '0.8'], ['/analiz/pls/', '0.8'], ['/analiz/power/', '0.8'], ['/analiz/ekonometri/', '0.8', DOG_GUNCEL], ['/analiz/karar/', '0.8', DOG_GUNCEL], ['/analiz/nitel/', '0.8', '2026-12-29'], ['/analiz/convert/', '0.8'], ['/analiz/rehber/', '0.8'], ...R.map((r) => [`/analiz/rehber/${r.slug}/`, '0.7', r.guncel]), ['/analiz/dogruluk/', '0.6', DOG_GUNCEL]];
  const t = eski.split('\n').filter((l) => !/<loc>https:\/\/www\.acadex\.com\.tr\/analiz\//.test(l)).join('\n'); return t.replace('</urlset>', U.map(([y, o, g]) => `  <url><loc>${SITE}${y}</loc><lastmod>${g || GUNCEL}</lastmod><priority>${o}</priority></url>\n`).join('') + '</urlset>'); }

function uret() { const d = { 'analiz/rehber/index.html': rehberAna(), 'analiz/dogruluk/index.html': dogruluk(), 'sitemap.xml': harita(oku('sitemap.xml')) }; for (const r of R) d[`analiz/rehber/${r.slug}/index.html`] = rehberSayfa(r); return d; }
if (require.main === module) { const d = uret(); for (const [p, h] of Object.entries(d)) { fs.mkdirSync(path.dirname(path.join(KOK, p)), { recursive: true }); fs.writeFileSync(path.join(KOK, p), h); } console.log(Object.keys(d).length + ' dosya: ' + R.length + ' rehber, rehber ana sayfası, doğruluk sayfası, sitemap.xml'); }
module.exports = { uret, R, KAY, V, X, SITE };
