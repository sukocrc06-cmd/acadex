/* ==========================================================================
   Acadex SEM · PROCESS tipi modeller (sem-process.js), Faz 8 · 19.12.2026
   Hayes'in PROCESS makrosunun (Hayes, 2022) karşılığı: gözlenen değişkenlerle, her denklem ayrı EKK (OLS) regresyonu.
   Modeller: 1 (düzenleyici), 2 (iki düzenleyici), 3 (üçlü etkileşim), 4 (paralel aracılık), 5 (doğrudan etki düzenlenmiş aracılık),
             6 (seri aracılık), 7 (birinci aşama), 8 (7 + doğrudan), 14 (ikinci aşama), 15 (14 + doğrudan), 58 (iki aşama aynı W), 59 (bütün yollar aynı W).
   (2, 3, 5, 59: 20.12.2026, Acadex PLS kapanış turu; referans tests/fixtures/sem-process.json J–M.)
   - Katsayı S.H.: EKK ya da HC3 (Long ve Ervin, 2000); model F'si seçilen kovaryansla Wald (EKK'da klasik F'ye eşit).
   - Etkileşim testi: R²-değişimi (terimsiz modelle) ve Wald F (EKK'da t²).
   - Koşullu etkiler: W ikili ise iki değeri; değilse 16./50./84. yüzdelik (Hyndman-Fan tip 7) ya da ort. ± SS.
   - Johnson-Neyman (Model 1, sürekli W): (b₁ + b₃w)² = t²(V₁₁ + 2wV₁₃ + w²V₃₃) köklerinin gözlenen aralıktakileri.
   - Dolaylı etkiler yüzdelik bootstrap ile (varsayılan 5000; Hayes: 5000'de 125. ve 4876. sıradaki değerler);
     iadeli örneklem mulberry32 ile (aynı tohum → aynı sonuç; SEM bootstrap'ıyla aynı üreteç), tekil örneklem yenilenir.
   - Eksik veri: kullanılan değişkenlerde liste bazında silme (PROCESS gibi). Merkezleme: çarpım terimine giren
     değişkenler analiz örnekleminin ortalamasına göre bir kez merkezlenir (PROCESS center=1).
   DOM'suz; Node'da da çalışır. Doğrulama: tests/fixtures/sem-process.json (statsmodels + numpy/scipy, aynı bootstrap dizinleri).
   ========================================================================== */
const PRC = (() => {
  'use strict';
  const MODELLER = {
    0: { tr: 'Özel model: her yolun düzenleyicisi ayrı seçilir (seri, paralel ya da karışık aracılar)', en: 'Custom model: moderation chosen path by path (serial, parallel or mixed mediators)', M: [0, 6], W: false, ozel: true },
    1: { tr: 'Düzenleyici (moderatör) etki', en: 'Moderation', M: [0, 0], W: true },
    2: { tr: 'İki düzenleyici (toplamsal: XW ve XZ)', en: 'Two moderators (additive: XW and XZ)', M: [0, 0], W: true, Z: true },
    3: { tr: 'Üçlü etkileşim (düzenlenmiş düzenleme: XWZ)', en: 'Three-way interaction (moderated moderation: XWZ)', M: [0, 0], W: true, Z: true },
    4: { tr: 'Paralel aracılık', en: 'Parallel mediation', M: [1, 6], W: false },
    5: { tr: 'Aracılık + doğrudan etki düzenlenmiş', en: 'Mediation with moderated direct effect', M: [1, 4], W: true },
    6: { tr: 'Seri aracılık', en: 'Serial mediation', M: [2, 4], W: false },
    7: { tr: 'Birinci aşama düzenlenmiş aracılık (X → M)', en: 'First-stage moderated mediation (X → M)', M: [1, 4], W: true },
    8: { tr: 'Birinci aşama + doğrudan etki düzenlenmiş', en: 'First-stage and direct-effect moderated mediation', M: [1, 4], W: true },
    14: { tr: 'İkinci aşama düzenlenmiş aracılık (M → Y)', en: 'Second-stage moderated mediation (M → Y)', M: [1, 4], W: true },
    15: { tr: 'İkinci aşama + doğrudan etki düzenlenmiş', en: 'Second-stage and direct-effect moderated mediation', M: [1, 4], W: true },
    58: { tr: 'İki aşama aynı düzenleyiciyle düzenlenmiş aracılık', en: 'First- and second-stage moderated mediation (same W)', M: [1, 4], W: true },
    59: { tr: 'Bütün yollar aynı düzenleyiciyle düzenlenmiş (a, b, c′)', en: 'All paths moderated by the same W (a, b, c′)', M: [1, 4], W: true },
    9: { tr: 'Birinci aşama iki düzenleyiciyle (toplamsal: XW, XZ)', en: 'First stage moderated by W and Z (additive)', M: [1, 4], W: true, Z: true, ozel: true },
    10: { tr: 'Birinci aşama ve doğrudan etki iki düzenleyiciyle (toplamsal)', en: 'First stage and direct effect moderated by W and Z (additive)', M: [1, 4], W: true, Z: true, ozel: true },
    11: { tr: 'Birinci aşama düzenlenmiş düzenleme (XWZ)', en: 'First-stage moderated moderation (XWZ)', M: [1, 4], W: true, Z: true, ozel: true },
    12: { tr: 'Birinci aşama ve doğrudan etki düzenlenmiş düzenleme (XWZ)', en: 'First-stage and direct-effect moderated moderation (XWZ)', M: [1, 4], W: true, Z: true, ozel: true },
    16: { tr: 'İkinci aşama iki düzenleyiciyle (toplamsal: MW, MZ)', en: 'Second stage moderated by W and Z (additive)', M: [1, 4], W: true, Z: true, ozel: true },
    17: { tr: 'İkinci aşama ve doğrudan etki iki düzenleyiciyle (toplamsal)', en: 'Second stage and direct effect moderated by W and Z (additive)', M: [1, 4], W: true, Z: true, ozel: true },
    18: { tr: 'İkinci aşama düzenlenmiş düzenleme (MWZ)', en: 'Second-stage moderated moderation (MWZ)', M: [1, 4], W: true, Z: true, ozel: true },
    19: { tr: 'İkinci aşama ve doğrudan etki düzenlenmiş düzenleme (MWZ)', en: 'Second-stage and direct-effect moderated moderation (MWZ)', M: [1, 4], W: true, Z: true, ozel: true },
    21: { tr: 'Birinci aşama W ile, ikinci aşama Z ile', en: 'First stage moderated by W, second stage by Z', M: [1, 4], W: true, Z: true, ozel: true },
    74: { tr: 'X, M → Y yolunu düzenler (X × M)', en: 'X moderates the M → Y path (X × M)', M: [1, 4], W: false, ozel: true }
  };
  const ILK = [7, 8, 58, 59], IKINCI = [14, 15, 58, 59], DOGRUDAN_W = [1, 5, 8, 15, 59], IKI_W = [2, 3], ARACISIZ = [1, 2, 3];
  /* ---------- sayısal yardımcılar ---------- */
  const uretec = (tohum) => { let a = tohum >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const ptIki = (t, nu) => SEMM.ptIki(Math.abs(t), nu), pF = (f, d1, d2) => SEMM.pF(f, d1, d2);
  function qt(p, nu) { /* tek yanlı üst kuyruk: P(T > t) = 1 − p */ const hedef = 2 * (1 - p); let lo = 0, hi = 1e3; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (ptIki(m, nu) > hedef) lo = m; else hi = m; } return (lo + hi) / 2; }
  function ters(A) { const n = A.length, M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-12) return null; [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c]; for (let j = 0; j < 2 * n; j++) M[c][j] /= d; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; if (f) for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j]; } }
    return M.map((r) => r.slice(n)); }
  /* EKK: X satır dizisi (sabit dahil), y; tam = S.H. ve uyum da */
  function ekk(X, y, tam, hc3) {
    const n = X.length, k = X[0].length, XtX = Array.from({ length: k }, () => new Array(k).fill(0)), Xty = new Array(k).fill(0);
    for (let i = 0; i < n; i++) { const x = X[i]; for (let a = 0; a < k; a++) { Xty[a] += x[a] * y[i]; for (let b = a; b < k; b++) XtX[a][b] += x[a] * x[b]; } }
    for (let a = 0; a < k; a++) for (let b = 0; b < a; b++) XtX[a][b] = XtX[b][a];
    const I = ters(XtX); if (!I) return null; const b = I.map((r) => r.reduce((s, v, j) => s + v * Xty[j], 0)); if (!tam) return { b };
    const e = y.map((v, i) => v - X[i].reduce((s, x, j) => s + x * b[j], 0)), sse = e.reduce((s, v) => s + v * v, 0), my = y.reduce((s, v) => s + v, 0) / n, sst = y.reduce((s, v) => s + (v - my) ** 2, 0), df2 = n - k, mse = sse / df2;
    let V;
    if (hc3) { const O = Array.from({ length: k }, () => new Array(k).fill(0)); for (let i = 0; i < n; i++) { const x = X[i], Ix = I.map((r) => r.reduce((s, v, j) => s + v * x[j], 0)), h = x.reduce((s, v, j) => s + v * Ix[j], 0), w = (e[i] / (1 - h)) ** 2; for (let a = 0; a < k; a++) for (let c = 0; c < k; c++) O[a][c] += w * x[a] * x[c]; }
      V = I.map((r) => O[0].map((_, j) => r.reduce((s, v, m) => s + v * O[m].reduce((t, o, q) => t + o * I[q][j], 0), 0))); }
    else V = I.map((r) => r.map((v) => v * mse));
    return { b, V, se: V.map((r, i) => Math.sqrt(r[i])), sse, sst, R2: 1 - sse / sst, mse, df2, n, k, e };
  }
  /* Wald F (sabit dışı katsayılar ya da verilen dizinler) */
  function wald(f, idx) { const q = idx.length, Vs = idx.map((i) => idx.map((j) => f.V[i][j])), Is = ters(Vs); if (!Is) return { F: NaN, df1: q, df2: f.df2, p: NaN }; const bs = idx.map((i) => f.b[i]), F = bs.reduce((s, v, i) => s + v * Is[i].reduce((t, w, j) => t + w * bs[j], 0), 0) / q; return { F, df1: q, df2: f.df2, p: pF(F, q, f.df2) }; }
  /* Hyndman-Fan tip 7 yüzdelik (R ve numpy varsayılanı) */
  function yuzdelik(v, q) { const s = [...v].sort((a, b) => a - b), h = (s.length - 1) * q, l = Math.floor(h); return s[l] + (h - l) * ((s[Math.min(l + 1, s.length - 1)]) - s[l]); }
  const ort = (v) => v.reduce((s, x) => s + x, 0) / v.length, ss = (v) => { const m = ort(v); return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1)); };
  /* Hayes yüzdelik bootstrap GA: B·α/2'inci ve B − B·α/2 + 1'inci sıradaki değerler (1 tabanlı) */
  function bootGA(v, guven) { const s = [...v].sort((a, b) => a - b), B = s.length, j = Math.max(1, Math.floor((B * (1 - guven)) / 2 + 1e-9));   /* 5000·(1−,90)/2 kayan noktada 249,999… olur; 250. değer kastedilir */ return [s[j - 1], s[Math.min(B - 1, B - j)]]; }

  /* ---------- model kurulumu ---------- */
  function denklemler(t) {
    const m = +t.model, M = t.m || [], W = t.w, cov = t.cov || [], D = [];
    if (m === 1) { D.push({ y: t.y, terim: [t.x, W, [t.x, W]], cov }); return D; }
    if (m === 2) { D.push({ y: t.y, terim: [t.x, W, t.z, [t.x, W], [t.x, t.z]], cov }); return D; }
    if (m === 3) { D.push({ y: t.y, terim: [t.x, W, t.z, [t.x, W], [t.x, t.z], [W, t.z], [t.x, W, t.z]], cov }); return D; }
    M.forEach((mi, i) => { const ter = [t.x]; if (m === 6) for (let j = 0; j < i; j++) ter.push(M[j]); if (ILK.includes(m)) ter.push(W, [t.x, W]); D.push({ y: mi, terim: ter, cov }); });
    const ty = [t.x, ...M]; if ([5, 8, 14, 15, 58, 59].includes(m)) ty.push(W); if ([5, 8, 15, 59].includes(m)) ty.push([t.x, W]); if (IKINCI.includes(m)) M.forEach((mi) => ty.push([mi, W]));
    D.push({ y: t.y, terim: ty, cov }); return D;
  }
  const terimAd = (x) => (Array.isArray(x) ? x.join(' × ') : x);
  function tanimDenetle(t, adlar) {
    const md = MODELLER[+t.model]; if (!md) return 'Model seçin.'; if (md.ozel) { if (+t.model && ((t.m || []).length < md.M[0] || (t.m || []).length > md.M[1])) return `Bu modelde ${md.M[0]}–${md.M[1]} aracı (M) seçilmeli.`; return ozelDenetle(t, adlar); }
    const has = (a) => adlar.includes(a); if (!has(t.x) || !has(t.y)) return 'X ve Y seçilmeli.'; if (t.x === t.y) return 'X ile Y aynı değişken olamaz.';
    const M = t.m || []; if (M.length < md.M[0] || M.length > md.M[1]) return md.M[1] === 0 ? 'Model 1\'de aracı (M) olmaz.' : `Bu modelde ${md.M[0]}–${md.M[1]} aracı (M) seçilmeli.`;
    if (md.W && !has(t.w)) return 'Düzenleyici (W) seçilmeli.'; if (md.Z && !has(t.z)) return 'İkinci düzenleyici (Z) seçilmeli.'; const hepsi = [t.x, t.y, ...M, ...(md.W ? [t.w] : []), ...(md.Z ? [t.z] : []), ...(t.cov || [])];
    if (new Set(hepsi).size !== hepsi.length) return 'Bir değişken iki rolde kullanılamaz.'; return null;
  }

  /* ---------- tek örneklemde bütün denklemler (bootstrap için hızlı yol) ---------- */
  function tasarim(D, sut, idx) { return D.map((d) => { const X = [], y = []; for (const i of idx) { const r = [1]; for (const tm of d.terim) r.push(Array.isArray(tm) ? tm.reduce((p, a) => p * sut[a][i], 1) : sut[tm][i]); for (const c of d.cov) r.push(sut[c][i]); X.push(r); y.push(sut[d.y][i]); } return { X, y }; }); }
  const katsayi = (D, d, tm) => 1 + D[d].terim.findIndex((x) => terimAd(x) === terimAd(tm));

  /* hedef nicelikler: dolaylı (koşullu) etkiler ve indeksler; bs = denklem katsayı vektörleri */
  function hedefler(t, D, bs, wler) {
    const m = +t.model, M = t.m || [], W = t.w, yD = D.length - 1, out = [], k = (d, tm) => bs[d][katsayi(D, d, tm)];
    if (m === 4 || m === 5) { let top = 0; M.forEach((mi, i) => { const v = k(i, t.x) * k(yD, mi); top += v; out.push({ tur: 'dolayli', ad: `${t.x} → ${mi} → ${t.y}`, m: mi, v }); }); if (M.length > 1) out.push({ tur: 'dolayli', ad: 'TOPLAM', m: null, v: top }); return out; }
    if (m === 6) { let top = 0; const n = M.length; for (let mask = 1; mask < 1 << n; mask++) { const yol = M.filter((_, i) => mask & (1 << i)); let v = k(M.indexOf(yol[0]), t.x); for (let j = 1; j < yol.length; j++) v *= k(M.indexOf(yol[j]), yol[j - 1]); v *= k(yD, yol[yol.length - 1]); top += v; out.push({ tur: 'dolayli', ad: [t.x, ...yol, t.y].join(' → '), m: yol.join(','), v, sira: yol.length * 100 + mask }); } out.sort((a, b) => a.sira - b.sira); out.push({ tur: 'dolayli', ad: 'TOPLAM', m: null, v: top }); return out; }
    M.forEach((mi, i) => {
      const a1 = k(i, t.x), a3 = ILK.includes(m) ? k(i, [t.x, W]) : 0, b1 = k(yD, mi), b3 = IKINCI.includes(m) ? k(yD, [mi, W]) : 0;
      wler.forEach((w, j) => out.push({ tur: 'kosullu', m: mi, w, j, v: (a1 + a3 * w) * (b1 + b3 * w) }));
      if (m !== 58 && m !== 59) out.push({ tur: 'indeks', m: mi, v: ILK.includes(m) ? a3 * b1 : a1 * b3 });
    });
    return out;
  }

  /* ---------- ana işlev ---------- */
  function calistir(veri, t, ilerle) {
    if (MODELLER[+t.model] && MODELLER[+t.model].ozel) return ozelCalistir(veri, t, ilerle);
    const adlar = veri.ad, hata = tanimDenetle(t, adlar); if (hata) throw new Error(hata);
    const m = +t.model, md = MODELLER[m], M = t.m || [], W = md.W ? t.w : null, Zm = md.Z ? t.z : null, cov = t.cov || [], kullan = [t.x, t.y, ...M, ...(W ? [W] : []), ...(Zm ? [Zm] : []), ...cov];
    const ham = {}; kullan.forEach((a) => (ham[a] = veri.cols[adlar.indexOf(a)]));
    const N0 = ham[t.x].length, tam = []; for (let i = 0; i < N0; i++) if (kullan.every((a) => { const v = ham[a][i]; return v !== null && v !== undefined && v !== '' && isFinite(v); })) tam.push(i);
    const n = tam.length; if (n < kullan.length + 3) throw new Error('Tam vaka sayısı çok az.');
    const sut = {}; kullan.forEach((a) => (sut[a] = tam.map((i) => +ham[a][i])));
    const merkez = {}; if (t.merkez) { const urun = new Set(); denklemler({ ...t, model: m, w: W, z: Zm }).forEach((d) => d.terim.forEach((x) => Array.isArray(x) && x.forEach((v) => urun.add(v)))); urun.forEach((a) => { const mu = ort(sut[a]); merkez[a] = mu; sut[a] = sut[a].map((v) => v - mu); }); }
    const D = denklemler({ ...t, model: m, w: W, z: Zm }), idx = sut[t.x].map((_, i) => i), guven = t.guven || 0.95, tasA = tasarim(D, sut, idx);
    const tc = (df) => qt(1 - (1 - guven) / 2, df);
    const den = D.map((d, j) => { const f = ekk(tasA[j].X, tasA[j].y, true, !!t.hc3); if (!f) throw new Error(`${d.y} denkleminde tasarım matrisi tekil (değişkenler doğrusal bağımlı).`); const ad = ['sabit', ...d.terim.map(terimAd), ...d.cov], t2 = tc(f.df2);
      const sat = ad.map((a, i) => { const tv = f.b[i] / f.se[i]; return { ad: a, b: f.b[i], se: f.se[i], t: tv, p: ptIki(tv, f.df2), ll: f.b[i] - t2 * f.se[i], ul: f.b[i] + t2 * f.se[i] }; });
      const genel = wald(f, ad.map((_, i) => i).slice(1)), etk = d.terim.map((tm, i) => (Array.isArray(tm) ? i + 1 : -1)).filter((i) => i > 0).map((i) => { const ind = ad.map((_, q) => q).filter((q) => q !== i), r = ekk(tasA[j].X.map((x) => ind.map((q) => x[q])), tasA[j].y, true, false), wt = wald(f, [i]); return { terim: ad[i], R2chng: f.R2 - r.R2, F: wt.F, df1: 1, df2: f.df2, p: wt.p }; });
      return { y: d.y, ad, sat, R: Math.sqrt(Math.max(f.R2, 0)), R2: f.R2, MSE: f.mse, F: genel.F, df1: genel.df1, df2: f.df2, pF: genel.p, etkilesim: etk, _f: f }; });
    const sonuc = { model: m, ad: md, n, dusen: N0 - n, tanim: { ...t }, merkez, guven, denklemler: den.map(({ _f, ...r }) => r) };
    /* toplam etki (4, 6): Y = c X + kovaryatlar */
    if (m === 4 || m === 6) { const X = idx.map((i) => [1, sut[t.x][i], ...cov.map((c) => sut[c][i])]), f = ekk(X, sut[t.y], true, !!t.hc3), tv = f.b[1] / f.se[1], t2 = tc(f.df2); sonuc.toplam = { b: f.b[1], se: f.se[1], t: tv, p: ptIki(tv, f.df2), ll: f.b[1] - t2 * f.se[1], ul: f.b[1] + t2 * f.se[1], R2: f.R2, df2: f.df2 }; }
    /* doğrudan etki (koşulsuz) */
    const yS = den[den.length - 1], dx = yS.sat.find((s) => s.ad === t.x);
    if (!DOGRUDAN_W.includes(m) && !IKI_W.includes(m)) sonuc.dogrudan = { ...dx };
    /* düzenleyici değerleri */
    let wler = [], wTur = null;
    if (W) { const wv = sut[W], tek = [...new Set(wv)].sort((a, b) => a - b); if (tek.length <= 2) { wler = tek; wTur = 'ikili'; } else if (t.prob === 'ortsd') { const mu = ort(wv), s = ss(wv); wler = [mu - s, mu, mu + s]; wTur = 'ortsd'; } else { wler = [0.16, 0.5, 0.84].map((q) => yuzdelik(wv, q)); wTur = 'yuzdelik'; } }
    sonuc.wler = wler; sonuc.wTur = wTur;
    /* Model 2 ve 3: X'in koşullu etkisi W × Z değerlerinin bütün birleşimlerinde; θ = b_X + b_XW·w + b_XZ·z (+ b_XWZ·w·z) */
    if (IKI_W.includes(m)) { const zv = sut[Zm], zt = [...new Set(zv)].sort((a, b) => a - b); let zler, zTur; if (zt.length <= 2) { zler = zt; zTur = 'ikili'; } else if (t.prob === 'ortsd') { const mu = ort(zv), s0 = ss(zv); zler = [mu - s0, mu, mu + s0]; zTur = 'ortsd'; } else { zler = [0.16, 0.5, 0.84].map((q) => yuzdelik(zv, q)); zTur = 'yuzdelik'; }
      sonuc.zler = zler; sonuc.zTur = zTur; const f = den[0]._f, tm = D[0].terim, ix = (a) => 1 + tm.findIndex((x) => terimAd(x) === terimAd(a)), iX = ix(t.x), iXW = ix([t.x, W]), iXZ = ix([t.x, Zm]), iXWZ = m === 3 ? ix([t.x, W, Zm]) : -1, t2 = tc(f.df2);
      sonuc.kosullu = []; for (const w of wler) for (const z of zler) { const c = new Array(f.b.length).fill(0); c[iX] = 1; c[iXW] = w; c[iXZ] = z; if (iXWZ > 0) c[iXWZ] = w * z; const e = c.reduce((a, v, i) => a + v * f.b[i], 0); let vv = 0; for (let a = 0; a < c.length; a++) for (let b = 0; b < c.length; b++) vv += c[a] * c[b] * f.V[a][b]; const se = Math.sqrt(vv), tv = e / se; sonuc.kosullu.push({ w, z, etki: e, se, t: tv, p: ptIki(tv, f.df2), ll: e - t2 * se, ul: e + t2 * se }); } }
    /* koşullu doğrudan / odak etki (1, 8, 15) */
    if (DOGRUDAN_W.includes(m)) { const f = den[den.length - 1]._f, ix = 1 + D[D.length - 1].terim.findIndex((x) => x === t.x), iw = 1 + D[D.length - 1].terim.findIndex((x) => Array.isArray(x) && x[0] === t.x), t2 = tc(f.df2);
      const kos = (w) => { const e = f.b[ix] + f.b[iw] * w, se = Math.sqrt(f.V[ix][ix] + w * w * f.V[iw][iw] + 2 * w * f.V[ix][iw]), tv = e / se; return { w, etki: e, se, t: tv, p: ptIki(tv, f.df2), ll: e - t2 * se, ul: e + t2 * se }; };
      sonuc.kosullu = wler.map(kos);
      if (m === 1 && wTur !== 'ikili') { const b1 = f.b[ix], b3 = f.b[iw], V11 = f.V[ix][ix], V13 = f.V[ix][iw], V33 = f.V[iw][iw], c2 = t2 * t2, A = b3 * b3 - c2 * V33, Bq = 2 * (b1 * b3 - c2 * V13), C = b1 * b1 - c2 * V11, wv = sut[W], lo = Math.min(...wv), hi = Math.max(...wv);
        let kok = []; if (Math.abs(A) > 1e-14) { const dsk = Bq * Bq - 4 * A * C; if (dsk >= 0) kok = [(-Bq - Math.sqrt(dsk)) / (2 * A), (-Bq + Math.sqrt(dsk)) / (2 * A)]; } else if (Math.abs(Bq) > 1e-14) kok = [-C / Bq];
        kok = kok.filter((r) => r >= lo && r <= hi).sort((a, b) => a - b);
        const izgara = Array.from({ length: 21 }, (_, i) => lo + ((hi - lo) * i) / 20); sonuc.jn = { kokler: kok.map((r) => ({ w: r, alt: (wv.filter((v) => v < r).length / n) * 100, ust: (wv.filter((v) => v > r).length / n) * 100 })), tablo: [...izgara, ...kok].sort((a, b) => a - b).map(kos), aralik: [lo, hi] }; }
      /* basit eğim grafiği verisi (Model 1): X'in 16/50/84 (ya da ort ± SS) değerlerinde, kovaryatlar ortalamada */
      if (m === 1) { const xv = sut[t.x], xs = [...new Set(xv)].length <= 2 ? [...new Set(xv)].sort((a, b) => a - b) : t.prob === 'ortsd' ? [ort(xv) - ss(xv), ort(xv), ort(xv) + ss(xv)] : [0.16, 0.5, 0.84].map((q) => yuzdelik(xv, q)), cm = cov.map((c) => ort(sut[c])), b = f.b;
        sonuc.egim = { xs, cizgi: wler.map((w) => ({ w, y: xs.map((x) => b[0] + b[ix] * x + b[1 + D[0].terim.findIndex((q) => q === W)] * w + b[iw] * x * w + cm.reduce((s, c, i) => s + c * b[1 + D[0].terim.length + i], 0)) })) }; }
    }
    /* bootstrap (dolaylı etkiler; Model 1'de yok) */
    if (!ARACISIZ.includes(m)) {
      const B = Math.max(200, Math.min(50000, Math.round(t.B || 5000))), rnd = uretec((t.tohum >>> 0) || 1), birikim = []; let tamam = 0, kotu = 0; const bi = new Array(n);
      const orj = hedefler(t, D, den.map((d) => d.sat.map((s) => s.b)), wler);
      while (tamam < B) { for (let i = 0; i < n; i++) bi[i] = Math.floor(rnd() * n); const T = tasarim(D, sut, bi), bs = []; let ok = true; for (const x of T) { const f = ekk(x.X, x.y, false); if (!f) { ok = false; break; } bs.push(f.b); } if (!ok) { if (++kotu > B) throw new Error('Bootstrap örneklemleri tekrar tekrar tekil çıktı.'); continue; } birikim.push(hedefler(t, D, bs, wler).map((h) => h.v)); tamam++; if (ilerle && tamam % 500 === 0) ilerle(tamam, B); }
      sonuc.boot = { B, tohum: (t.tohum >>> 0) || 1, yenilenen: kotu };
      sonuc.hedef = orj.map((h, i) => { const v = birikim.map((r) => r[i]), [ll, ul] = bootGA(v, guven); return { ...h, bootSE: ss(v), ll, ul }; });
    }
    return sonuc;
  }

  /* ---------- 20.12.2026 (PLS Faz 8): genel koşullu süreç modeli ("Özel model", model 0) ----------
     Hayes'in şablonları yolların hangi düzenleyiciyle düzenlendiğinin bir seçimidir; burada her yol ayrı seçilir:
     a_i: X → M_i, b_i: M_i → Y, c′: X → Y, d_ij: M_i → M_j (i < j; seri, paralel ya da karışık aracı yapısı, Model 80–92 türü).
     Düzenleme biçimi: '' yok · 'W' · 'Z' · 'W+Z' (toplamsal) · 'W*Z' (üçlü etkileşim, düzenlenmiş düzenleme) · 'X' (yalnız b; Model 74).
     Yolu düzenleyen değişkenin ana etkisi o denklemde bir kez yer alır (PROCESS'teki gibi). Koşullu yol katsayısı θ = β_P + β_PW·w + β_PZ·z + β_PWZ·w·z;
     dolaylı etki zincirdeki θ'ların çarpımı, düzenleyicilerin 16/50/84. yüzdelik (ya da ort ± SS, ikili ise iki değer) bütün birleşimlerinde; yüzdelik bootstrap GA.
     Düzenlenmiş aracılık indeksi yalnız dolaylı etki bir düzenleyicinin doğrusal işleviyse (o düzenleyici zincirde tek yolda, üçlü etkileşimsiz, öteki yollar düzenlenmemiş) verilir.
     Numaralı modellerin bir kısmı da bu motordan geçer (HAYES_OZEL). Referans: tests/fixtures/sem-process-ozel-ref.py (statsmodels, bağımsız yazım). */
  const OZ_SEC = ['', 'W', 'Z', 'W+Z', 'W*Z'], OZ_HARF = { '': [], W: ['W'], Z: ['Z'], 'W+Z': ['W', 'Z'], 'W*Z': ['W', 'Z', 'WZ'], X: ['X'] };
  const HAYES_OZEL = { 9: { a: 'W+Z' }, 10: { a: 'W+Z', c: 'W+Z' }, 11: { a: 'W*Z' }, 12: { a: 'W*Z', c: 'W*Z' }, 16: { b: 'W+Z' }, 17: { b: 'W+Z', c: 'W+Z' }, 18: { b: 'W*Z' }, 19: { b: 'W*Z', c: 'W*Z' }, 21: { a: 'W', b: 'Z' }, 74: { b: 'X' } };
  function ozelYapi(t) { const M = t.m || [], m = +t.model, h = HAYES_OZEL[m], y = h ? { a: M.map(() => h.a || ''), b: M.map(() => h.b || ''), c: h.c || '', bag: [], d: {} } : t.yapi || {};
    const a = M.map((_, i) => (y.a && y.a[i]) || ''), b = M.map((_, i) => (y.b && y.b[i]) || ''), bag = (y.bag || []).filter(([i, j]) => i >= 0 && j < M.length && i < j).map(([i, j]) => [i, j]), d = {}; bag.forEach(([i, j]) => (d[i + '-' + j] = (y.d && y.d[i + '-' + j]) || ''));
    return { a, b, c: y.c || '', bag, d }; }
  const ozHarfler = (Y) => { const s = new Set(); [...Y.a, ...Y.b, Y.c, ...Object.values(Y.d)].forEach((sp) => (OZ_HARF[sp] || []).forEach((h) => { if (h !== 'WZ') s.add(h); })); return s; };
  function ozelDenetle(t, adlar) { const M = t.m || [], Y = ozelYapi(t), has = (a) => adlar.includes(a); if (!has(t.x) || !has(t.y)) return 'X ve Y seçilmeli.'; if (t.x === t.y) return 'X ile Y aynı değişken olamaz.'; if (M.length > 6) return 'En çok 6 aracı.';
    for (const sp of [...Y.a, ...Y.b, Y.c, ...Object.values(Y.d)]) if (!(sp in OZ_HARF)) return 'Geçersiz düzenleme biçimi: ' + sp;
    if ([...Y.a, Y.c, ...Object.values(Y.d)].includes('X')) return 'X yalnız M → Y (b) yolunu düzenleyebilir.';
    const H = ozHarfler(Y); if (H.has('W') && !has(t.w)) return 'Düzenleyici (W) seçilmeli.'; if (H.has('Z') && !has(t.z)) return 'İkinci düzenleyici (Z) seçilmeli.';
    if (!M.length && !H.size) return 'Aracı ya da düzenleyici olmayan model basit regresyondur; Hesapla › Doğrusal regresyon.';
    const hepsi = [t.x, t.y, ...M, ...(H.has('W') ? [t.w] : []), ...(H.has('Z') ? [t.z] : []), ...(t.cov || [])]; if (new Set(hepsi).size !== hepsi.length) return 'Bir değişken iki rolde kullanılamaz.'; return null; }
  /* yol terimleri: P, P×W, P×Z, P×W×Z ya da P×X; ana etkiler ayrı */
  function ozTerim(P, sp, t) { const r = [P]; for (const h of OZ_HARF[sp]) r.push(h === 'W' ? [P, t.w] : h === 'Z' ? [P, t.z] : h === 'X' ? [P, t.x] : [P, t.w, t.z]); return r; }
  function ozAna(sp, t) { const r = []; for (const h of OZ_HARF[sp]) { if (h === 'W') r.push(t.w); else if (h === 'Z') r.push(t.z); else if (h === 'WZ') r.push([t.w, t.z]); } return r; }
  function ozelDenklemler(t) { const M = t.m || [], Y = ozelYapi(t), cov = t.cov || [], D = [], ekle = (dz, x) => { if (!dz.some((q) => terimAd(q) === terimAd(x))) dz.push(x); };
    M.forEach((mi, j) => { const yol = [], ana = []; ozTerim(t.x, Y.a[j], t).forEach((x) => ekle(yol, x)); ozAna(Y.a[j], t).forEach((x) => ana.push(x));
      Y.bag.filter(([, q]) => q === j).forEach(([i]) => { const sp = Y.d[i + '-' + j]; ozTerim(M[i], sp, t).forEach((x) => ekle(yol, x)); ozAna(sp, t).forEach((x) => ana.push(x)); });
      ana.forEach((x) => ekle(yol, x)); D.push({ y: mi, terim: yol, cov }); });
    const yol = [], ana = []; ozTerim(t.x, Y.c, t).forEach((x) => ekle(yol, x)); ozAna(Y.c, t).forEach((x) => ana.push(x)); M.forEach((mi, i) => { ozTerim(mi, Y.b[i], t).forEach((x) => ekle(yol, x)); ozAna(Y.b[i], t).forEach((x) => ana.push(x)); });
    ana.forEach((x) => ekle(yol, x)); D.push({ y: t.y, terim: yol, cov }); return D; }
  /* zincirler: X → M_i0 → … → M_ik → Y (bağlar boyunca) */
  function ozZincir(t, Y) { const M = t.m || [], out = [], git = (yol) => { out.push(yol.slice()); Y.bag.filter(([i]) => i === yol[yol.length - 1]).forEach(([, j]) => { yol.push(j); git(yol); yol.pop(); }); };
    M.forEach((_, i) => git([i])); return out.map((z) => ({ z, yol: [{ eq: z[0], P: t.x, sp: Y.a[z[0]] }, ...z.slice(1).map((j, k) => ({ eq: j, P: M[z[k]], sp: Y.d[z[k] + '-' + j] })), { eq: M.length, P: M[z[z.length - 1]], sp: Y.b[z[z.length - 1]] }] })); }
  const ozKullanilan = (yollar) => { const s = new Set(); yollar.forEach((p) => OZ_HARF[p.sp].forEach((h) => (h === 'WZ' ? (s.add('W'), s.add('Z')) : s.add(h)))); return ['W', 'Z', 'X'].filter((h) => s.has(h)); };
  function ozIzgara(harf, probe) { let g = [{}]; for (const h of harf) g = g.flatMap((o) => probe[h].map((v) => Object.assign({}, o, { [h]: v }))); return g; }
  /* koşullu yol katsayısı */
  function ozTheta(D, bs, p, v, t) { const k = (tm) => { const i = D[p.eq].terim.findIndex((x) => terimAd(x) === terimAd(tm)); return i < 0 ? 0 : bs[p.eq][i + 1]; }; let th = k(p.P);
    for (const h of OZ_HARF[p.sp]) th += h === 'W' ? k([p.P, t.w]) * v.W : h === 'Z' ? k([p.P, t.z]) * v.Z : h === 'X' ? k([p.P, t.x]) * v.X : k([p.P, t.w, t.z]) * v.W * v.Z; return th; }
  function ozHedef(t, D, bs, Z, probe) { const out = [], M = t.m || [], ad = (z) => [t.x, ...z.z.map((i) => M[i]), t.y].join(' → '); let top = 0, hepsiKosulsuz = true;
    for (const z of Z) { const harf = ozKullanilan(z.yol); if (harf.length) hepsiKosulsuz = false;
      for (const v of ozIzgara(harf, probe)) { const val = z.yol.reduce((p, q) => p * ozTheta(D, bs, q, v, t), 1); if (!harf.length) top += val; out.push({ tur: harf.length ? 'kosullu' : 'dolayli', ad: ad(z), m: z.z.map((i) => M[i]).join(','), deg: v, v: val }); }
      for (const h of harf) { const ilgili = z.yol.filter((q) => OZ_HARF[q.sp].some((x) => x === h || (x === 'WZ' && (h === 'W' || h === 'Z')))); if (ilgili.length !== 1) continue; const q = ilgili[0]; if (q.sp === 'W*Z' || z.yol.some((r) => r !== q && r.sp !== '')) continue;
        const i = D[q.eq].terim.findIndex((x) => terimAd(x) === terimAd([q.P, h === 'W' ? t.w : h === 'Z' ? t.z : t.x])), diger = z.yol.filter((r) => r !== q).reduce((p, r) => p * ozTheta(D, bs, r, {}, t), 1); out.push({ tur: 'indeks', ad: ad(z), m: z.z.map((i2) => M[i2]).join(','), mod: h, v: bs[q.eq][i + 1] * diger }); }
      /* tek yolda W × Z (Model 11, 12, 18, 19 türü): düzenlenmiş düzenlenmiş aracılık indeksi ve koşullu düzenlenmiş aracılık indeksleri (Hayes, 2018) */
      const uc = z.yol.filter((q) => q.sp === 'W*Z'); if (uc.length === 1 && z.yol.every((r) => r === uc[0] || r.sp === '')) { const q = uc[0], k = (tm) => bs[q.eq][1 + D[q.eq].terim.findIndex((x) => terimAd(x) === terimAd(tm))], diger = z.yol.filter((r) => r !== q).reduce((p, r) => p * ozTheta(D, bs, r, {}, t), 1), bWZ = k([q.P, t.w, t.z]);
        out.push({ tur: 'indeks', ad: ad(z), m: z.z.map((i) => M[i]).join(','), mod: 'WZ', v: bWZ * diger });
        probe.Z.forEach((zv) => out.push({ tur: 'kindeks', ad: ad(z), m: z.z.map((i) => M[i]).join(','), mod: 'W', deg: { Z: zv }, v: (k([q.P, t.w]) + bWZ * zv) * diger }));
        probe.W.forEach((wv) => out.push({ tur: 'kindeks', ad: ad(z), m: z.z.map((i) => M[i]).join(','), mod: 'Z', deg: { W: wv }, v: (k([q.P, t.z]) + bWZ * wv) * diger })); } }
    if (hepsiKosulsuz && Z.length > 1) out.push({ tur: 'dolayli', ad: 'TOPLAM', m: null, deg: {}, v: top }); return out; }
  function ozProbe(x, prob) { const tek = [...new Set(x)].sort((a, b) => a - b); if (tek.length <= 2) return { v: tek, tur: 'ikili' }; if (prob === 'ortsd') { const mu = ort(x), s0 = ss(x); return { v: [mu - s0, mu, mu + s0], tur: 'ortsd' }; } return { v: [0.16, 0.5, 0.84].map((q) => yuzdelik(x, q)), tur: 'yuzdelik' }; }
  function ozelCalistir(veri, t, ilerle) {
    const adlar = veri.ad, hata = ozelDenetle(t, adlar); if (hata) throw new Error(hata);
    const M = t.m || [], Y = ozelYapi(t), H = ozHarfler(Y), W = H.has('W') ? t.w : null, Zm = H.has('Z') ? t.z : null, cov = t.cov || [], kullan = [t.x, t.y, ...M, ...(W ? [W] : []), ...(Zm ? [Zm] : []), ...cov];
    const ham = {}; kullan.forEach((a) => (ham[a] = veri.cols[adlar.indexOf(a)]));
    const N0 = ham[t.x].length, tam = []; for (let i = 0; i < N0; i++) if (kullan.every((a) => { const v = ham[a][i]; return v !== null && v !== undefined && v !== '' && isFinite(v); })) tam.push(i);
    const n = tam.length; if (n < kullan.length + 3) throw new Error('Tam vaka sayısı çok az.');
    const sut = {}; kullan.forEach((a) => (sut[a] = tam.map((i) => +ham[a][i])));
    const tt = Object.assign({}, t, { w: W, z: Zm }), D0 = ozelDenklemler(tt), merkez = {};
    if (t.merkez) { const urun = new Set(); D0.forEach((d) => d.terim.forEach((x) => Array.isArray(x) && x.forEach((v) => urun.add(v)))); urun.forEach((a) => { const mu = ort(sut[a]); merkez[a] = mu; sut[a] = sut[a].map((v) => v - mu); }); }
    const D = D0, idx = sut[t.x].map((_, i) => i), guven = t.guven || 0.95, tasA = tasarim(D, sut, idx), tc = (df) => qt(1 - (1 - guven) / 2, df);
    const den = D.map((d, j) => { const f = ekk(tasA[j].X, tasA[j].y, true, !!t.hc3); if (!f) throw new Error(`${d.y} denkleminde tasarım matrisi tekil (değişkenler doğrusal bağımlı).`); const ad = ['sabit', ...d.terim.map(terimAd), ...d.cov], t2 = tc(f.df2);
      const sat = ad.map((a, i) => { const tv = f.b[i] / f.se[i]; return { ad: a, b: f.b[i], se: f.se[i], t: tv, p: ptIki(tv, f.df2), ll: f.b[i] - t2 * f.se[i], ul: f.b[i] + t2 * f.se[i] }; });
      const genel = wald(f, ad.map((_, i) => i).slice(1)), etk = d.terim.map((tm, i) => (Array.isArray(tm) ? i + 1 : -1)).filter((i) => i > 0).map((i) => { const ind = ad.map((_, q) => q).filter((q) => q !== i), r = ekk(tasA[j].X.map((x) => ind.map((q) => x[q])), tasA[j].y, true, false), wt = wald(f, [i]); return { terim: ad[i], R2chng: f.R2 - r.R2, F: wt.F, df1: 1, df2: f.df2, p: wt.p }; });
      return { y: d.y, ad, sat, R: Math.sqrt(Math.max(f.R2, 0)), R2: f.R2, MSE: f.mse, F: genel.F, df1: genel.df1, df2: f.df2, pF: genel.p, etkilesim: etk, _f: f }; });
    const probe = {}, probeTur = {}; for (const [h, a] of [['W', W], ['Z', Zm], ['X', t.x]]) if (a) { const p = ozProbe(sut[a], t.prob); probe[h] = p.v; probeTur[h] = p.tur; }
    const sonuc = { model: +t.model || 0, ozel: true, ad: MODELLER[+t.model] || MODELLER[0], yapi: Y, n, dusen: N0 - n, tanim: Object.assign({}, t, { w: W, z: Zm }), merkez, guven, denklemler: den.map(({ _f, ...r }) => r), probe, probeTur, wler: probe.W || [], wTur: probeTur.W || null };
    /* doğrudan etki: c′ düzenlenmemişse tek değer, düzenlenmişse düzenleyici değerlerinde (delta yöntemi, t dağılımı) */
    const yI = D.length - 1, f = den[yI]._f, cHarf = ozKullanilan([{ sp: Y.c }]), ix = (tm) => 1 + D[yI].terim.findIndex((x) => terimAd(x) === terimAd(tm)), t2 = tc(f.df2);
    if (!cHarf.length) sonuc.dogrudan = Object.assign({}, den[yI].sat.find((s) => s.ad === t.x));
    else sonuc.kosullu = ozIzgara(cHarf, probe).map((v) => { const c = new Array(f.b.length).fill(0); c[ix(t.x)] = 1; for (const h of OZ_HARF[Y.c]) { if (h === 'W') c[ix([t.x, W])] = v.W; else if (h === 'Z') c[ix([t.x, Zm])] = v.Z; else c[ix([t.x, W, Zm])] = v.W * v.Z; }
      const e = c.reduce((a, x, i) => a + x * f.b[i], 0); let vv = 0; for (let a = 0; a < c.length; a++) for (let b = 0; b < c.length; b++) vv += c[a] * c[b] * f.V[a][b]; const se = Math.sqrt(vv), tv = e / se; return { deg: v, etki: e, se, t: tv, p: ptIki(tv, f.df2), ll: e - t2 * se, ul: e + t2 * se }; });
    /* toplam etki: hiçbir yol düzenlenmemişse Y = c X + kovaryatlar */
    if (M.length && !H.size) { const X = idx.map((i) => [1, sut[t.x][i], ...cov.map((c) => sut[c][i])]), g = ekk(X, sut[t.y], true, !!t.hc3), tv = g.b[1] / g.se[1], t3 = tc(g.df2); sonuc.toplam = { b: g.b[1], se: g.se[1], t: tv, p: ptIki(tv, g.df2), ll: g.b[1] - t3 * g.se[1], ul: g.b[1] + t3 * g.se[1], R2: g.R2, df2: g.df2 }; }
    if (M.length) { const Z = ozZincir(t, Y), B = Math.max(200, Math.min(50000, Math.round(t.B || 5000))), rnd = uretec((t.tohum >>> 0) || 1), birikim = [], bi = new Array(n); let tamam = 0, kotu = 0;
      const orj = ozHedef(tt, D, den.map((d) => d.sat.map((s) => s.b)), Z, probe);
      while (tamam < B) { for (let i = 0; i < n; i++) bi[i] = Math.floor(rnd() * n); const T = tasarim(D, sut, bi), bs = []; let ok = true; for (const x of T) { const g = ekk(x.X, x.y, false); if (!g) { ok = false; break; } bs.push(g.b); } if (!ok) { if (++kotu > B) throw new Error('Bootstrap örneklemleri tekrar tekrar tekil çıktı.'); continue; } birikim.push(ozHedef(tt, D, bs, Z, probe).map((h) => h.v)); tamam++; if (ilerle && tamam % 500 === 0) ilerle(tamam, B); }
      sonuc.boot = { B, tohum: (t.tohum >>> 0) || 1, yenilenen: kotu }; sonuc.hedef = orj.map((h, i) => { const v = birikim.map((r) => r[i]), [ll, ul] = bootGA(v, guven); return Object.assign({}, h, { bootSE: ss(v), ll, ul }); }); }
    return sonuc; }
  const OZ_YAZ = { tr: { '': 'düzenlenmemiş', W: 'W ile', Z: 'Z ile', 'W+Z': 'W ve Z ile (toplamsal)', 'W*Z': 'W × Z ile (üçlü etkileşim)', X: 'X ile' }, en: { '': 'not moderated', W: 'by W', Z: 'by Z', 'W+Z': 'by W and Z (additive)', 'W*Z': 'by W × Z (three-way)', X: 'by X' } };
  function htmlOzel(s, dil) {
    const T = L[dil], t = s.tanim, M = t.m || [], Y = s.yapi, gp = Math.round(s.guven * 100), en = dil === 'en', LL = en ? 'LLCI' : 'AGS', UL = en ? 'ULCI' : 'ÜGS', BLL = en ? 'BootLLCI' : 'BootAGS', BUL = en ? 'BootULCI' : 'BootÜGS', BSE = en ? 'BootSE' : 'BootS.H.', adY = (a) => (a === 'sabit' ? T.sabit : esc(a)), mAd = { W: t.w, Z: t.z, X: t.x };
    const yolSat = [...M.map((mi, i) => [`a${M.length > 1 ? i + 1 : ''}: ${esc(t.x)} → ${esc(mi)}`, OZ_YAZ[dil][Y.a[i]]]), ...Y.bag.map(([i, j]) => [`d${i + 1}${j + 1}: ${esc(M[i])} → ${esc(M[j])}`, OZ_YAZ[dil][Y.d[i + '-' + j]]]), ...M.map((mi, i) => [`b${M.length > 1 ? i + 1 : ''}: ${esc(mi)} → ${esc(t.y)}`, OZ_YAZ[dil][Y.b[i]]]), [`c′: ${esc(t.x)} → ${esc(t.y)}`, OZ_YAZ[dil][Y.c]]];
    let h = tab(T.bilgi, ['', ''], [[T.model, s.model ? `PROCESS ${s.model} · ${esc(s.ad[dil])}` : esc(MODELLER[0][dil])], ['Y', esc(t.y)], ['X', esc(t.x)], ...M.map((mi, i) => [`M${M.length > 1 ? i + 1 : ''}`, esc(mi)]), ...(t.w ? [['W', esc(t.w)]] : []), ...(t.z ? [['Z', esc(t.z)]] : []), ...((t.cov || []).length ? [[T.cov, t.cov.map(esc).join(', ')]] : []), [T.n, `${s.n}${s.dusen ? ` (${s.dusen} ${T.dus})` : ''}`], [T.yontem, `${T.ekk}; ${T.se}: ${t.hc3 ? T.hc3 : T.ekk}`], [T.merkez, Object.keys(s.merkez).length ? Object.keys(s.merkez).map(esc).join(', ') : T.yok], ...(Object.keys(s.probe).length ? [[T.prob, T[s.probeTur[Object.keys(s.probe)[0]]]]] : []), ...(s.boot ? [[T.boot, `${s.boot.B} · ${en ? 'seed' : 'tohum'} ${s.boot.tohum} · ${en ? gp + '%' : '%' + gp}`]] : [])], '', true);
    h += tab(en ? 'Paths and moderation' : 'Yollar ve düzenleme', [T.yol, en ? 'Moderation' : 'Düzenleme'], yolSat);
    for (const d of s.denklemler) { h += tab(`${T.sonuc}: ${esc(d.y)} · ${T.ozet}`, ['R', 'R²', 'MSE', 'F', 'df1', 'df2', 'p'], [[f4(d.R), f4(d.R2), f4(d.MSE), f4(d.F), d.df1, d.df2, pY(d.pF)]]);
      h += tab(`${T.sonuc}: ${esc(d.y)} · ${T.kats}`, [T.terim, en ? 'coeff' : 'katsayı', T.se, 't', 'p', LL, UL], d.sat.map((r) => [adY(r.ad), { v: f4(r.b), c: r.ad !== 'sabit' && r.p < 0.05 ? 'sig' : '' }, f4(r.se), f2(r.t), pY(r.p), f4(r.ll), f4(r.ul)]));
      if (d.etkilesim.length) h += tab(`${esc(d.y)} · ${T.etk}`, [T.terim, T.R2c, 'F', 'df1', 'df2', 'p'], d.etkilesim.map((e) => [esc(e.terim), f4(e.R2chng), f4(e.F), e.df1, e.df2, pY(e.p)])); }
    const kol = (o) => ['W', 'Z', 'X'].filter((x) => x in o);
    if (s.toplam) h += tab(T.toplam.replace('X', esc(t.x)).replace('Y', esc(t.y)), ['', T.etki, T.se, 't', 'p', LL, UL], [['c', { v: f4(s.toplam.b), c: s.toplam.p < 0.05 ? 'sig' : '' }, f4(s.toplam.se), f2(s.toplam.t), pY(s.toplam.p), f4(s.toplam.ll), f4(s.toplam.ul)]]);
    if (s.dogrudan) h += tab(T.dogrudan.replace('X', esc(t.x)).replace('Y', esc(t.y)), ['', T.etki, T.se, 't', 'p', LL, UL], [["c′", { v: f4(s.dogrudan.b), c: s.dogrudan.p < 0.05 ? 'sig' : '' }, f4(s.dogrudan.se), f2(s.dogrudan.t), pY(s.dogrudan.p), f4(s.dogrudan.ll), f4(s.dogrudan.ul)]]);
    if (s.kosullu) { const K = kol(s.kosullu[0].deg); h += tab((M.length ? T.kosDD : T.kosD).replace('X', esc(t.x)).replace('Y', esc(t.y)), [...K.map((x) => esc(mAd[x])), T.etki, T.se, 't', 'p', LL, UL], s.kosullu.map((k) => [...K.map((x) => f4(k.deg[x])), { v: f4(k.etki), c: anl(k.ll, k.ul) }, f4(k.se), f2(k.t), pY(k.p), f4(k.ll), f4(k.ul)])); }
    if (s.hedef) { const dol = s.hedef.filter((x) => x.tur === 'dolayli'), kos = s.hedef.filter((x) => x.tur === 'kosullu'), ind = s.hedef.filter((x) => x.tur === 'indeks');
      if (dol.length) h += tab(T.dol.replace('X', esc(t.x)).replace('Y', esc(t.y)), [T.yol, T.etki, BSE, BLL, BUL], dol.map((x) => [x.ad === 'TOPLAM' ? (en ? 'TOTAL' : 'TOPLAM') : esc(x.ad), { v: f4(x.v), c: anl(x.ll, x.ul) }, f4(x.bootSE), f4(x.ll), f4(x.ul)]));
      if (kos.length) { const K = ['W', 'Z', 'X'].filter((x) => kos.some((k) => x in k.deg)); h += tab(T.kosDol.replace('X', esc(t.x)).replace('Y', esc(t.y)), [T.yol, ...K.map((x) => esc(mAd[x])), T.etki, BSE, BLL, BUL], kos.map((x) => [esc(x.ad), ...K.map((q) => (q in x.deg ? f4(x.deg[q]) : '—')), { v: f4(x.v), c: anl(x.ll, x.ul) }, f4(x.bootSE), f4(x.ll), f4(x.ul)])); }
      if (ind.length) h += tab(T.ind, [T.yol, en ? 'Moderator' : 'Düzenleyici', en ? 'Index' : 'İndeks', BSE, BLL, BUL], ind.map((x) => [esc(x.ad), x.mod === 'WZ' ? `${esc(t.w)} × ${esc(t.z)} (${en ? 'moderated moderated mediation' : 'düzenlenmiş düzenlenmiş aracılık'})` : esc(mAd[x.mod]), { v: f4(x.v), c: anl(x.ll, x.ul) }, f4(x.bootSE), f4(x.ll), f4(x.ul)]), en ? 'Index = moderated coefficient × the other (unmoderated) path coefficients of the chain (Hayes, 2015); given only when the indirect effect is a linear function of that moderator.' : 'İndeks = düzenlenen katsayı × zincirin öteki (düzenlenmemiş) yol katsayıları (Hayes, 2015); yalnız dolaylı etki o düzenleyicinin doğrusal işleviyse verilir.');
      const kin = s.hedef.filter((x) => x.tur === 'kindeks'); if (kin.length) h += tab(en ? 'Indices of conditional moderated mediation' : 'Koşullu düzenlenmiş aracılık indeksleri', [T.yol, en ? 'Moderator' : 'Düzenleyici', en ? 'At' : 'Koşul', en ? 'Index' : 'İndeks', BSE, BLL, BUL], kin.map((x) => [esc(x.ad), esc(mAd[x.mod]), Object.entries(x.deg).map(([q, v]) => `${esc(mAd[q])} = ${f4(v)}`).join(', '), { v: f4(x.v), c: anl(x.ll, x.ul) }, f4(x.bootSE), f4(x.ll), f4(x.ul)]), en ? 'Index of moderated mediation by one moderator, at values of the other (Hayes, 2018).' : 'Bir düzenleyiciye göre düzenlenmiş aracılık indeksi, öteki düzenleyicinin değerlerinde (Hayes, 2018).');
      if (kos.length && !ind.length) h += `<div class="fn">${en ? 'The indirect effect is not a linear function of a single moderator here, so no single index is given; compare the conditional indirect effects (Hayes, 2022).' : 'Burada dolaylı etki tek bir düzenleyicinin doğrusal işlevi değildir; tek bir indeks yoktur, koşullu dolaylı etkileri karşılaştırın (Hayes, 2022).'}</div>`; }
    h += `<div class="fn">${en ? `Each equation is estimated by ordinary least squares, as in PROCESS (Hayes, 2022); a moderator's main effect is included in every equation where it moderates a path. ${s.boot ? `Indirect effects: percentile bootstrap confidence intervals (${s.boot.B} resamples; seed ${s.boot.tohum}).` : ''}` : `Her denklem PROCESS'teki gibi EKK ile kestirilir (Hayes, 2022); bir düzenleyicinin ana etkisi, düzenlediği yolun bulunduğu her denklemde yer alır. ${s.boot ? `Dolaylı etkiler: yüzdelik bootstrap güven aralığı (${s.boot.B} örneklem; tohum ${s.boot.tohum}).` : ''}`}</div>`;
    h += `<div class="apa"><span class="lbl">${en ? 'APA 7 · report draft' : 'APA 7 · rapor taslağı'}</span>${apaOzel(s, dil)}</div>`; return h; }
  function apaOzel(s, dil) { const t = s.tanim, en = dil === 'en', gp = Math.round(s.guven * 100), bga = en ? `${gp}% bootstrap CI` : `%${gp} bootstrap GA`, ga = en ? `${gp}% CI` : `%${gp} GA`, mAd = { W: t.w, Z: t.z, X: t.x }, ref = '(Hayes, 2022)';
    let p = en ? `The conditional process model was tested${s.model ? ` (PROCESS Model ${s.model})` : ' with path-specific moderation'}${s.boot ? ` with ${s.boot.B} bootstrap resamples` : ''} ${ref}. ` : `Koşullu süreç modeli ${s.boot ? `${s.boot.B} bootstrap örneklemiyle ` : ''}${s.model ? `PROCESS Model ${s.model} ile ` : 'yol yol tanımlanan düzenlemeyle '}test edilmiştir ${ref}. `;
    s.denklemler.forEach((d) => d.etkilesim.forEach((e) => { const r = d.sat.find((q) => q.ad === e.terim); p += en ? `${esc(e.terim)} (outcome ${esc(d.y)}): <i>b</i> = ${apaS(r.b)}, <i>t</i>(${d.df2}) = ${apaS(r.t)}, ${apaP(r.p)}. ` : `${esc(e.terim)} (sonuç ${esc(d.y)}): <i>b</i> = ${apaS(r.b)}, <i>t</i>(${d.df2}) = ${apaS(r.t)}, ${apaP(r.p)}. `; }));
    const hd = s.hedef || [], kd = (x) => Object.entries(x.deg).map(([k, v]) => `${esc(mAd[k])} = ${apaS(v)}`).join(', ');
    hd.filter((x) => x.tur === 'dolayli').forEach((d) => (p += en ? `${d.ad === 'TOPLAM' ? 'Total indirect effect' : `Indirect effect ${esc(d.ad)}`}: ${apaS(d.v)} (${bga} [${apaS(d.ll)}, ${apaS(d.ul)}]). ` : `${d.ad === 'TOPLAM' ? 'Toplam dolaylı etki' : `${esc(d.ad)} dolaylı etkisi`}: ${apaS(d.v)} (${bga} [${apaS(d.ll)}, ${apaS(d.ul)}]). `));
    hd.filter((x) => x.tur === 'indeks').forEach((d) => (p += en ? `Index of ${d.mod === 'WZ' ? 'moderated moderated mediation' : 'moderated mediation'} (${esc(d.ad)}, moderator ${d.mod === 'WZ' ? esc(t.w) + ' × ' + esc(t.z) : esc(mAd[d.mod])}): ${apaS(d.v, 3)} (${bga} [${apaS(d.ll, 3)}, ${apaS(d.ul, 3)}]). ` : `${d.mod === 'WZ' ? 'Düzenlenmiş düzenlenmiş aracılık indeksi' : 'Düzenlenmiş aracılık indeksi'} (${esc(d.ad)}, düzenleyici ${d.mod === 'WZ' ? esc(t.w) + ' × ' + esc(t.z) : esc(mAd[d.mod])}): ${apaS(d.v, 3)} (${bga} [${apaS(d.ll, 3)}, ${apaS(d.ul, 3)}]). `));
    const kos = hd.filter((x) => x.tur === 'kosullu'); if (kos.length) p += (en ? 'Conditional indirect effects: ' : 'Koşullu dolaylı etkiler: ') + kos.map((k) => `${esc(k.ad)} (${kd(k)}): ${apaS(k.v)} [${apaS(k.ll)}, ${apaS(k.ul)}]`).join('; ') + '. ';
    if (s.dogrudan) p += en ? `Direct effect of ${esc(t.x)} on ${esc(t.y)}: <i>b</i> = ${apaS(s.dogrudan.b)}, ${apaP(s.dogrudan.p)}.` : `${esc(t.x)}'in ${esc(t.y)} üzerindeki doğrudan etkisi: <i>b</i> = ${apaS(s.dogrudan.b)}, ${apaP(s.dogrudan.p)}.`;
    if (s.kosullu) p += (en ? ' Conditional direct effects: ' : ' Koşullu doğrudan etkiler: ') + s.kosullu.map((k) => `${kd(k)}: <i>b</i> = ${apaS(k.etki)}, ${ga} [${apaS(k.ll)}, ${apaS(k.ul)}]`).join('; ') + '.';
    if (s.toplam) p += en ? ` Total effect: ${apaS(s.toplam.b)} (${apaP(s.toplam.p)}).` : ` Toplam etki: ${apaS(s.toplam.b)} (${apaP(s.toplam.p)}).`;
    return p.trim(); }


  /* arayüz yardımcıları (DOM'a yalnız verilen öğe üzerinden dokunur; PLS ve SEM diyalogları ortak kullanır) */
  function sekil(n, yapi, mSayi) { const M = Array.from({ length: Math.max(1, mSayi || 1) }, (_, i) => (mSayi > 1 ? 'M' + (i + 1) : 'M')), t = { model: n, x: 'X', y: 'Y', m: M, w: 'W', z: 'Z', yapi }, Y = ozelYapi(t), H = ozHarfler(Y); if (n === 0 && !mSayi && !H.size) return 'Aşağıda her yolun düzenleme biçimini seçin.';
    return ozelDenklemler(Object.assign({}, t, { w: H.has('W') ? 'W' : null, z: H.has('Z') ? 'Z' : null })).map((d) => `${d.y} = b₀ + ${d.terim.map((x) => (Array.isArray(x) ? x.join('') : x)).join(' + ')}`).join(' · '); }
  const OZ_ETIKET = { '': 'düzenlenmemiş', W: 'W ile', Z: 'Z ile', 'W+Z': 'W ve Z ile (toplamsal)', 'W*Z': 'W × Z ile (üçlü)', X: 'X ile (Model 74 türü)' };
  function ozelArayuz(yapi, M) { const Y = ozelYapi({ model: 0, m: M, yapi }), sec = (k, v, x) => `<select class="inp" data-oz="${k}">${(x ? [...OZ_SEC, 'X'] : OZ_SEC).map((o) => `<option value="${o}"${o === v ? ' selected' : ''}>${OZ_ETIKET[o]}</option>`).join('')}</select>`, es = (a) => esc(a);
    if (!M.length) return `<div class="prc-l">Aracı seçilmedi: yalnız X → Y (c′) yolu düzenlenir</div><div class="prc-g"><label class="prc-s">c′: X → Y ${sec('c', Y.c)}</label></div>`;
    const baglar = []; for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) { const var_ = Y.bag.some(([a, b]) => a === i && b === j); baglar.push(`<label class="prc-s"><span><input type="checkbox" data-oz-bag="${i}-${j}"${var_ ? ' checked' : ''}> ${es(M[i])} → ${es(M[j])}</span>${sec('d' + i + '-' + j, Y.d[i + '-' + j] || '')}</label>`); }
    return `<div class="prc-l">Yollar ve düzenleme (W, Z yukarıda seçilir; X yalnız M → Y yolunu düzenleyebilir)</div><div class="prc-g">${M.map((m, i) => `<label class="prc-s">a: X → ${es(m)} ${sec('a' + i, Y.a[i])}</label><label class="prc-s">b: ${es(m)} → Y ${sec('b' + i, Y.b[i], true)}</label>`).join('')}<label class="prc-s">c′: X → Y ${sec('c', Y.c)}</label></div>${baglar.length ? `<div class="prc-l">Aracılar arası yollar (işaretsiz = paralel; hepsi = seri; bir kısmı = karışık, Model 80–92 türü). Yön seçim sırasıyla.</div><div class="prc-g">${baglar.join('')}</div>` : ''}`; }
  function ozelOku(el, M) { const g = (k) => { const x = el.querySelector(`[data-oz="${k}"]`); return x ? x.value : ''; }, bag = [], d = {}; el.querySelectorAll('[data-oz-bag]').forEach((c) => { if (c.checked) { const [i, j] = c.dataset.ozBag.split('-').map(Number); bag.push([i, j]); d[i + '-' + j] = g('d' + i + '-' + j); } });
    return { a: M.map((_, i) => g('a' + i)), b: M.map((_, i) => g('b' + i)), c: g('c'), bag, d }; }
  /* ---------- kart (iki dilde; sem-dil.js görünmeyen dili çıkarır) ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f4 = (v) => (v === null || v === undefined || !isFinite(v) ? '' : v.toFixed(4)), f2 = (v) => (!isFinite(v) ? '' : v.toFixed(2));
  const apaS = (v, d = 2) => (!isFinite(v) ? '—' : v.toFixed(d).replace(/^(-?)0\./, '$1.')), apaP = (p) => (p < 0.001 ? '<i>p</i> < .001' : `<i>p</i> = ${apaS(p, 3)}`), pY = (p) => (p < 0.001 ? '< .001' : p.toFixed(4));
  const tab = (bas, sut, sat, not, sol) => `<div class="prc-blok"><div class="blk-title">${bas}</div><div style="overflow-x:auto"><table class="ot${sol ? ' prc-sol' : ''}"><thead><tr>${sut.map((s, i) => `<th${i === 0 ? ' style="text-align:left"' : ''}>${s}</th>`).join('')}</tr></thead><tbody>${sat.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<td class="rh">${c}</td>` : typeof c === 'object' && c ? `<td class="${c.c || ''}">${c.v}</td>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>${not ? `<div class="fn">${not}</div>` : ''}</div>`;
  const anl = (ll, ul) => (ll > 0 || ul < 0 ? 'sig' : '');
  const L = {
    tr: { bilgi: 'Model bilgisi', sonuc: 'Sonuç değişkeni', ozet: 'Model özeti', kats: 'Katsayılar', terim: 'Terim', etk: 'En yüksek düzey etkileşim testi', R2c: 'R²-değ.', sabit: 'sabit', toplam: 'X\'in Y üzerindeki toplam etkisi', dogrudan: 'X\'in Y üzerindeki doğrudan etkisi', kosD: 'X\'in Y üzerindeki koşullu etkisi', kosDD: 'X\'in Y üzerindeki koşullu doğrudan etkisi', dol: 'X\'in Y üzerindeki dolaylı etkisi', kosDol: 'X\'in Y üzerindeki koşullu dolaylı etkileri', ind: 'Düzenlenmiş aracılık indeksi', etki: 'Etki', yol: 'Yol', jn: 'Johnson-Neyman anlamlılık bölgeleri', kok: 'Sınır değer', alt: 'altında (%)', ust: 'üstünde (%)', jnTab: 'Düzenleyicinin değerlerine göre koşullu etki', egim: 'Basit eğimler (kovaryatlar ortalamada)', model: 'Model', yontem: 'Yöntem', n: 'Örneklem', boot: 'Bootstrap', se: 'S.H.', hc3: 'HC3 (sağlam)', ekk: 'EKK', merkez: 'Merkezlenen', yok: 'yok', prob: 'Düzenleyici değerleri', yuzdelik: '16., 50. ve 84. yüzdelik', ortsd: 'ort. − SS, ort., ort. + SS', ikili: 'ikili değişkenin iki değeri', cov: 'Kovaryatlar', dus: 'liste bazında silinen' },
    en: { bilgi: 'Model information', sonuc: 'Outcome variable', ozet: 'Model summary', kats: 'Coefficients', terim: 'Term', etk: 'Test of highest-order unconditional interaction', R2c: 'R²-chng', sabit: 'constant', toplam: 'Total effect of X on Y', dogrudan: 'Direct effect of X on Y', kosD: 'Conditional effect of X on Y', kosDD: 'Conditional direct effect of X on Y', dol: 'Indirect effect of X on Y', kosDol: 'Conditional indirect effects of X on Y', ind: 'Index of moderated mediation', etki: 'Effect', yol: 'Path', jn: 'Johnson-Neyman regions of significance', kok: 'Boundary value', alt: 'below (%)', ust: 'above (%)', jnTab: 'Conditional effect across values of the moderator', egim: 'Simple slopes (covariates at their means)', model: 'Model', yontem: 'Method', n: 'Sample size', boot: 'Bootstrap', se: 'S.E.', hc3: 'HC3 (robust)', ekk: 'OLS', merkez: 'Mean-centered', yok: 'none', prob: 'Moderator values', yuzdelik: '16th, 50th and 84th percentiles', ortsd: 'mean − SD, mean, mean + SD', ikili: 'the two values of a dichotomous variable', cov: 'Covariates', dus: 'listwise deleted' }
  };
  function html(s, dil) {
    if (s.ozel) return htmlOzel(s, dil);
    const T = L[dil], t = s.tanim, gp = Math.round(s.guven * 100), LL = dil === 'en' ? 'LLCI' : 'AGS', UL = dil === 'en' ? 'ULCI' : 'ÜGS', BLL = dil === 'en' ? 'BootLLCI' : 'BootAGS', BUL = dil === 'en' ? 'BootULCI' : 'BootÜGS', BSE = dil === 'en' ? 'BootSE' : 'BootS.H.';
    const adY = (a) => (a === 'sabit' ? T.sabit : esc(a));
    let h = tab(T.bilgi, ['', ''], [[T.model, `PROCESS ${s.model} · ${esc(s.ad[dil])}`], ['Y', esc(t.y)], ['X', esc(t.x)], ...(t.m || []).map((mi, i) => [`M${(t.m.length > 1 ? i + 1 : '')}`, esc(mi)]), ...(s.ad.W ? [['W', esc(t.w)]] : []), ...(s.ad.Z ? [['Z', esc(t.z)]] : []), ...((t.cov || []).length ? [[T.cov, t.cov.map(esc).join(', ')]] : []), [T.n, `${s.n}${s.dusen ? ` (${s.dusen} ${T.dus})` : ''}`], [T.yontem, `${T.ekk}; ${T.se}: ${t.hc3 ? T.hc3 : T.ekk}`], [T.merkez, Object.keys(s.merkez).length ? Object.keys(s.merkez).map(esc).join(', ') : T.yok], ...(s.wler.length ? [[T.prob, T[s.wTur]]] : []), ...(s.boot ? [[T.boot, `${s.boot.B} · ${dil === 'en' ? 'seed' : 'tohum'} ${s.boot.tohum} · ${dil === 'en' ? gp + '%' : '%' + gp}`]] : [])], '', true);
    for (const d of s.denklemler) {
      h += tab(`${T.sonuc}: ${esc(d.y)} · ${T.ozet}`, ['R', 'R²', 'MSE', 'F', 'df1', 'df2', 'p'].map((x, i) => (i === 0 ? x : x)), [[f4(d.R), f4(d.R2), f4(d.MSE), f4(d.F), d.df1, d.df2, pY(d.pF)]].map((r) => r));
      h += tab(`${T.sonuc}: ${esc(d.y)} · ${T.kats}`, [T.terim, dil === 'en' ? 'coeff' : 'katsayı', T.se, 't', 'p', LL, UL], d.sat.map((r) => [adY(r.ad), { v: f4(r.b), c: r.ad !== 'sabit' && r.p < 0.05 ? 'sig' : '' }, f4(r.se), f2(r.t), pY(r.p), f4(r.ll), f4(r.ul)]));
      if (d.etkilesim.length) h += tab(`${esc(d.y)} · ${T.etk}`, [T.terim, T.R2c, 'F', 'df1', 'df2', 'p'], d.etkilesim.map((e) => [esc(e.terim), f4(e.R2chng), f4(e.F), e.df1, e.df2, pY(e.p)]));
    }
    if (s.toplam) h += tab(T.toplam.replace('X', esc(t.x)).replace('Y', esc(t.y)), [T.etki, T.se, 't', 'p', LL, UL], [[{ v: f4(s.toplam.b), c: s.toplam.p < 0.05 ? 'sig' : '' }, f4(s.toplam.se), f2(s.toplam.t), pY(s.toplam.p), f4(s.toplam.ll), f4(s.toplam.ul)]].map((r) => ['c', ...r]));
    if (s.dogrudan) h += tab(T.dogrudan.replace('X', esc(t.x)).replace('Y', esc(t.y)), ['', T.etki, T.se, 't', 'p', LL, UL], [["c′", { v: f4(s.dogrudan.b), c: s.dogrudan.p < 0.05 ? 'sig' : '' }, f4(s.dogrudan.se), f2(s.dogrudan.t), pY(s.dogrudan.p), f4(s.dogrudan.ll), f4(s.dogrudan.ul)]]);
    if (s.kosullu) h += tab((ARACISIZ.includes(s.model) ? T.kosD : T.kosDD).replace('X', esc(t.x)).replace('Y', esc(t.y)), [esc(t.w), ...(s.ad.Z ? [esc(t.z)] : []), T.etki, T.se, 't', 'p', LL, UL], s.kosullu.map((k) => [f4(k.w), ...(s.ad.Z ? [f4(k.z)] : []), { v: f4(k.etki), c: anl(k.ll, k.ul) }, f4(k.se), f2(k.t), pY(k.p), f4(k.ll), f4(k.ul)]));
    if (s.jn) { h += s.jn.kokler.length ? tab(T.jn, [T.kok + ` (${esc(t.w)})`, T.alt, T.ust], s.jn.kokler.map((k) => [f4(k.w), f2(k.alt), f2(k.ust)]), dil === 'en' ? `Values of ${esc(t.w)} at which the conditional effect of ${esc(t.x)} crosses the ${gp}% significance boundary (observed range ${f4(s.jn.aralik[0])} to ${f4(s.jn.aralik[1])}).` : `${esc(t.x)}'in koşullu etkisinin %${gp} anlamlılık sınırını geçtiği ${esc(t.w)} değerleri (gözlenen aralık ${f4(s.jn.aralik[0])} – ${f4(s.jn.aralik[1])}).`) : `<div class="fn">${dil === 'en' ? `No Johnson-Neyman boundary within the observed range of ${esc(t.w)}: the conditional effect is ${s.kosullu.every((k) => k.p < 0.05) ? 'significant' : 'not significant'} across the whole range.` : `${esc(t.w)}'nin gözlenen aralığında Johnson-Neyman sınırı yok: koşullu etki bütün aralıkta ${s.kosullu.every((k) => k.p < 0.05) ? 'anlamlıdır' : 'anlamlı değildir'}.`}</div>`;
      h += tab(T.jnTab, [esc(t.w), T.etki, T.se, 't', 'p', LL, UL], s.jn.tablo.map((k) => [f4(k.w), { v: f4(k.etki), c: anl(k.ll, k.ul) }, f4(k.se), f2(k.t), pY(k.p), f4(k.ll), f4(k.ul)])) + jnSvg(s, dil); }
    if (s.egim) h += egimSvg(s, dil);
    if (s.hedef) {
      const dol = s.hedef.filter((x) => x.tur === 'dolayli'), kos = s.hedef.filter((x) => x.tur === 'kosullu'), ind = s.hedef.filter((x) => x.tur === 'indeks');
      if (dol.length) h += tab(T.dol.replace('X', esc(t.x)).replace('Y', esc(t.y)), [T.yol, T.etki, BSE, BLL, BUL], dol.map((x) => [x.ad === 'TOPLAM' ? (dil === 'en' ? 'TOTAL' : 'TOPLAM') : esc(x.ad), { v: f4(x.v), c: anl(x.ll, x.ul) }, f4(x.bootSE), f4(x.ll), f4(x.ul)]));
      if (kos.length) h += tab(T.kosDol.replace('X', esc(t.x)).replace('Y', esc(t.y)), [dil === 'en' ? 'Mediator' : 'Aracı', esc(t.w), T.etki, BSE, BLL, BUL], kos.map((x) => [esc(x.m), f4(x.w), { v: f4(x.v), c: anl(x.ll, x.ul) }, f4(x.bootSE), f4(x.ll), f4(x.ul)]));
      if (ind.length) h += tab(T.ind, [dil === 'en' ? 'Mediator' : 'Aracı', dil === 'en' ? 'Index' : 'İndeks', BSE, BLL, BUL], ind.map((x) => [esc(x.m), { v: f4(x.v), c: anl(x.ll, x.ul) }, f4(x.bootSE), f4(x.ll), f4(x.ul)]), s.model === 7 || s.model === 8 ? (dil === 'en' ? 'Index = a₃b (Hayes, 2015). A confidence interval that excludes zero indicates that the indirect effect depends linearly on W.' : 'İndeks = a₃b (Hayes, 2015). Sıfırı içermeyen güven aralığı dolaylı etkinin W\'ye doğrusal olarak bağlı olduğunu gösterir.') : (dil === 'en' ? 'Index = a·b₃ (Hayes, 2015). A confidence interval that excludes zero indicates that the indirect effect depends linearly on W.' : 'İndeks = a·b₃ (Hayes, 2015). Sıfırı içermeyen güven aralığı dolaylı etkinin W\'ye doğrusal olarak bağlı olduğunu gösterir.'));
      if (s.model === 58 || s.model === 59) h += `<div class="fn">${dil === 'en' ? `In Model ${s.model} the indirect effect is a quadratic function of W, so there is no single index of moderated mediation; compare the conditional indirect effects (Hayes, 2022).` : `Model ${s.model}'de dolaylı etki W\'nin ikinci dereceden bir işlevidir; tek bir düzenlenmiş aracılık indeksi yoktur, koşullu dolaylı etkileri karşılaştırın (Hayes, 2022).`}</div>`;
    }
    h += `<div class="fn">${dil === 'en' ? `Each equation is estimated by ordinary least squares, as in PROCESS (Hayes, 2022). ${s.boot ? `Indirect effects: percentile bootstrap confidence intervals (${s.boot.B} resamples; seed ${s.boot.tohum}; the same seed gives the same result).` : ''} Coloured values: p < .05 or a confidence interval that excludes zero. Acadex add-on: equivalent to the PROCESS macro's output layout, computed in the browser.` : `Her denklem PROCESS'teki gibi en küçük kareler (EKK) ile kestirilir (Hayes, 2022). ${s.boot ? `Dolaylı etkiler: yüzdelik bootstrap güven aralığı (${s.boot.B} örneklem; tohum ${s.boot.tohum}; aynı tohum aynı sonucu verir).` : ''} Renkli değerler: p < .05 ya da sıfırı içermeyen güven aralığı. AGS/ÜGS: güven aralığının alt/üst sınırı. Acadex ek modülü: PROCESS makrosunun çıktı düzeninin karşılığı, tarayıcıda hesaplanır.`}</div>`;
    h += `<div class="apa"><span class="lbl">${dil === 'en' ? 'APA 7 · report draft' : 'APA 7 · rapor taslağı'}</span>${apa(s, dil)}</div>`;
    return h;
  }
  /* APA paragrafı: yalnız hesaplanan sayılar; "anlamlı" = p < .05 ya da GA sıfırı içermiyor */
  function apa(s, dil) {
    if (s.ozel) return apaOzel(s, dil);
    const t = s.tanim, en = dil === 'en', gp = Math.round(s.guven * 100), ga = en ? `${gp}% CI` : `%${gp} GA`, bga = en ? `${gp}% bootstrap CI` : `%${gp} bootstrap GA`, x = esc(t.x), y = esc(t.y), w = esc(t.w), yD = s.denklemler[s.denklemler.length - 1];
    const ref = '(Hayes, 2022)', bs = s.boot && en ? ` with ${s.boot.B} bootstrap resamples` : '';
    const kat = (d, ad) => d.sat.find((r) => r.ad === ad), kYaz = (r, df) => `<i>b</i> = ${apaS(r.b)}, <i>t</i>(${df}) = ${apaS(r.t)}, ${apaP(r.p)}`;
    const wAd = (k) => (s.wTur === 'ikili' ? `${w} = ${apaS(k.w)}` : s.wTur === 'ortsd' ? `${w} = ${apaS(k.w)}` : `${w} = ${apaS(k.w)}`), duzey = en ? ['low', 'moderate', 'high'] : ['düşük', 'orta', 'yüksek'];
    if (s.model === 1) { const e = yD.etkilesim[0], r = kat(yD, `${t.x} × ${t.w}`);
      let p = en ? `The moderating role of ${w} in the relationship between ${x} and ${y} was tested with PROCESS Model 1 ${ref}. The ${x} × ${w} interaction was ${r.p < 0.05 ? 'significant' : 'not significant'} (${kYaz(r, yD.df2)}, Δ<i>R</i>² = ${apaS(e.R2chng, 3)}). `
        : `${w} değişkeninin ${x} ile ${y} arasındaki ilişkideki düzenleyici rolü PROCESS Model 1 ile test edilmiştir ${ref}. ${x} × ${w} etkileşimi ${r.p < 0.05 ? 'anlamlıdır' : 'anlamlı değildir'} (${kYaz(r, yD.df2)}, Δ<i>R</i>² = ${apaS(e.R2chng, 3)}). `;
      p += (en ? `The conditional effect of ${x} on ${y} was ` : `${x}'in ${y} üzerindeki koşullu etkisi `) + s.kosullu.map((k, i) => `${s.wTur === 'ikili' ? '' : duzey[i] + (en ? ' ' : ' ')}${en ? 'at ' : ''}(${wAd(k)}) <i>b</i> = ${apaS(k.etki)}, ${ga} [${apaS(k.ll)}, ${apaS(k.ul)}]`).join('; ') + (en ? '.' : ' olarak bulunmuştur.');
      if (s.jn && s.jn.kokler.length) p += en ? ` The Johnson-Neyman technique indicated region boundaries at ${w} = ${s.jn.kokler.map((k) => apaS(k.w)).join(' and ')}.` : ` Johnson-Neyman tekniği anlamlılık bölgesi sınırlarını ${w} = ${s.jn.kokler.map((k) => apaS(k.w)).join(' ve ')} olarak vermiştir.`;
      return p; }
    if (IKI_W.includes(s.model)) { const z = esc(t.z), et = yD.etkilesim, sat = (a) => kat(yD, a);
      let p = en ? `The moderating roles of ${w} and ${z} in the relationship between ${x} and ${y} were tested with PROCESS Model ${s.model} ${ref}. ` : `${w} ve ${z} değişkenlerinin ${x} ile ${y} arasındaki ilişkideki düzenleyici rolleri PROCESS Model ${s.model} ile test edilmiştir ${ref}. `;
      const yaz = (ad) => { const r = sat(ad), e = et.find((q) => q.terim === ad); return `${esc(ad)}: ${r.p < 0.05 ? (en ? 'significant' : 'anlamlı') : en ? 'not significant' : 'anlamlı değil'} (${kYaz(r, yD.df2)}${e ? `, Δ<i>R</i>² = ${apaS(e.R2chng, 3)}` : ''})`; };
      p += (en ? 'Interactions: ' : 'Etkileşimler: ') + (s.model === 3 ? [`${t.x} × ${t.w} × ${t.z}`] : [`${t.x} × ${t.w}`, `${t.x} × ${t.z}`]).map(yaz).join('; ') + '. ';
      p += (en ? `Conditional effects of ${x} on ${y}: ` : `${x}'in ${y} üzerindeki koşullu etkileri: `) + s.kosullu.map((k) => `${w} = ${apaS(k.w)}, ${z} = ${apaS(k.z)}: <i>b</i> = ${apaS(k.etki)}, ${ga} [${apaS(k.ll)}, ${apaS(k.ul)}]`).join('; ') + '.';
      return p; }
    let p = en ? `The model was tested with PROCESS Model ${s.model} ${ref}${bs}. ` : `Model, ${s.boot ? `${s.boot.B} bootstrap örneklemiyle ` : ''}PROCESS Model ${s.model} kullanılarak test edilmiştir ${ref}. `;
    const aYol = s.denklemler.slice(0, -1).map((d) => { const r = kat(d, t.x); return en ? `${x} → ${esc(d.y)}: ${kYaz(r, d.df2)}` : `${x} → ${esc(d.y)}: ${kYaz(r, d.df2)}`; });
    p += (en ? 'Paths: ' : 'Yollar: ') + aYol.concat((t.m || []).map((mi) => `${esc(mi)} → ${y}: ${kYaz(kat(yD, mi), yD.df2)}`)).join('; ') + '. ';
    const hd = s.hedef || [];
    for (const d of hd.filter((x) => x.tur === 'dolayli')) p += en ? `The ${d.ad === 'TOPLAM' ? 'total indirect effect' : `indirect effect via ${esc(d.ad.split(' → ').slice(1, -1).join(' and '))}`} was ${apaS(d.v)} (${bga} [${apaS(d.ll)}, ${apaS(d.ul)}])${d.ll > 0 || d.ul < 0 ? ', and the interval did not include zero' : ', and the interval included zero'}. ` : `${d.ad === 'TOPLAM' ? 'Toplam dolaylı etki' : `${esc(d.ad.split(' → ').slice(1, -1).join(' ve '))} üzerinden dolaylı etki`} ${apaS(d.v)} olarak bulunmuştur (${bga} [${apaS(d.ll)}, ${apaS(d.ul)}]); aralık sıfırı ${d.ll > 0 || d.ul < 0 ? 'içermemektedir' : 'içermektedir'}. `;
    for (const d of hd.filter((x) => x.tur === 'indeks')) p += en ? `The index of moderated mediation for ${esc(d.m)} was ${apaS(d.v, 3)} (${bga} [${apaS(d.ll, 3)}, ${apaS(d.ul, 3)}]). ` : `${esc(d.m)} için düzenlenmiş aracılık indeksi ${apaS(d.v, 3)} olarak bulunmuştur (${bga} [${apaS(d.ll, 3)}, ${apaS(d.ul, 3)}]). `;
    const kos = hd.filter((x) => x.tur === 'kosullu');
    if (kos.length) p += (en ? 'Conditional indirect effects: ' : 'Koşullu dolaylı etkiler: ') + kos.map((k) => `${esc(k.m)}, ${s.wTur === 'ikili' ? '' : duzey[k.j] + ' '}${w} (${apaS(k.w)}): ${apaS(k.v)} [${apaS(k.ll)}, ${apaS(k.ul)}]`).join('; ') + '. ';
    const dd = s.dogrudan; if (dd) p += en ? `The direct effect of ${x} on ${y} was ${dd.p < 0.05 ? 'significant' : 'not significant'} (${kYaz(dd, yD.df2)}).` : `${x}'in ${y} üzerindeki doğrudan etkisi ${dd.p < 0.05 ? 'anlamlıdır' : 'anlamlı değildir'} (${kYaz(dd, yD.df2)}).`;
    if (s.kosullu) p += (en ? ` Conditional direct effects: ` : ` Koşullu doğrudan etkiler: `) + s.kosullu.map((k, i) => `${s.wTur === 'ikili' ? '' : duzey[i] + ' '}${w} (${apaS(k.w)}): <i>b</i> = ${apaS(k.etki)}, ${ga} [${apaS(k.ll)}, ${apaS(k.ul)}]`).join('; ') + '.';
    if (s.toplam) p += en ? ` The total effect was ${apaS(s.toplam.b)} (${apaP(s.toplam.p)}).` : ` Toplam etki ${apaS(s.toplam.b)} olarak bulunmuştur (${apaP(s.toplam.p)}).`;
    return p.trim();
  }
  /* küçük SVG grafikler (Word'e girmez; tablo değerleri aynı) */
  function egimSvg(s, dil) { const E = s.egim, G = 440, Y = 210, pd = 40, sag = 96, ys = E.cizgi.flatMap((c) => c.y), lo = Math.min(...ys), hi = Math.max(...ys), xlo = Math.min(...E.xs), xhi = Math.max(...E.xs), px = (x) => pd + ((x - xlo) / (xhi - xlo || 1)) * (G - pd - sag), py = (v) => Y - pd + 10 - ((v - lo) / (hi - lo || 1)) * (Y - 2 * pd), renk = ['#7c5cff', '#e0892b', '#2c9a6b'];
    return `<div><div class="blk-title">${L[dil].egim}</div><svg viewBox="0 0 ${G} ${Y}" width="100%" style="max-width:520px" role="img" aria-label="${L[dil].egim}"><line x1="${pd}" y1="${Y - pd + 10}" x2="${G - sag}" y2="${Y - pd + 10}" stroke="currentColor" opacity=".4"/><line x1="${pd}" y1="10" x2="${pd}" y2="${Y - pd + 10}" stroke="currentColor" opacity=".4"/>${E.cizgi.map((c, i) => `<polyline fill="none" stroke="${renk[i % 3]}" stroke-width="2" points="${E.xs.map((x, j) => `${px(x).toFixed(1)},${py(c.y[j]).toFixed(1)}`).join(' ')}"/><text x="${G - sag + 6}" y="${(py(c.y[c.y.length - 1]) + 3).toFixed(1)}" font-size="10" fill="${renk[i % 3]}">${esc(s.tanim.w)} = ${f2(c.w)}</text>`).join('')}<text x="${(G - sag + pd) / 2}" y="${Y - 4}" font-size="10" text-anchor="middle" fill="currentColor">${esc(s.tanim.x)}</text>${E.xs.map((x) => `<text x="${px(x).toFixed(1)}" y="${Y - pd + 22}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".7">${f2(x)}</text>`).join('')}<text x="10" y="${Y / 2}" font-size="10" fill="currentColor" transform="rotate(-90 10 ${Y / 2})" text-anchor="middle">${esc(s.tanim.y)}</text></svg></div>`; }
  function jnSvg(s, dil) { const T = s.jn.tablo, G = 360, Y = 180, pd = 36, ws = T.map((k) => k.w), vs = T.flatMap((k) => [k.ll, k.ul, 0]), lo = Math.min(...vs), hi = Math.max(...vs), px = (x) => pd + ((x - ws[0]) / (ws[ws.length - 1] - ws[0] || 1)) * (G - 2 * pd), py = (v) => Y - pd + 10 - ((v - lo) / (hi - lo || 1)) * (Y - 2 * pd);
    const band = T.map((k) => `${px(k.w).toFixed(1)},${py(k.ul).toFixed(1)}`).concat([...T].reverse().map((k) => `${px(k.w).toFixed(1)},${py(k.ll).toFixed(1)}`)).join(' ');
    return `<div><div class="blk-title">${dil === 'en' ? 'Johnson-Neyman plot' : 'Johnson-Neyman grafiği'}</div><svg viewBox="0 0 ${G} ${Y}" width="100%" style="max-width:520px" role="img" aria-label="Johnson-Neyman"><polygon points="${band}" fill="#7c5cff" opacity=".18"/><polyline fill="none" stroke="#7c5cff" stroke-width="2" points="${T.map((k) => `${px(k.w).toFixed(1)},${py(k.etki).toFixed(1)}`).join(' ')}"/><line x1="${pd}" y1="${py(0).toFixed(1)}" x2="${G - pd}" y2="${py(0).toFixed(1)}" stroke="currentColor" stroke-dasharray="4 3" opacity=".5"/>${s.jn.kokler.map((k) => `<line x1="${px(k.w).toFixed(1)}" y1="10" x2="${px(k.w).toFixed(1)}" y2="${Y - pd + 10}" stroke="#e0892b" stroke-dasharray="3 3"/>`).join('')}<text x="${G / 2}" y="${Y - 4}" font-size="10" text-anchor="middle" fill="currentColor">${esc(s.tanim.w)}</text><text x="${pd}" y="${Y - pd + 22}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".7">${f2(ws[0])}</text><text x="${G - pd}" y="${Y - pd + 22}" font-size="9" text-anchor="middle" fill="currentColor" opacity=".7">${f2(ws[ws.length - 1])}</text><text x="${pd - 4}" y="${(py(0) + 3).toFixed(1)}" font-size="9" text-anchor="end" fill="currentColor" opacity=".7">0</text>${s.jn.kokler.map((k) => `<text x="${px(k.w).toFixed(1)}" y="9" font-size="9" text-anchor="middle" fill="#e0892b">${f2(k.w)}</text>`).join('')}</svg><div class="fn">${dil === 'en' ? `Line: conditional effect of ${esc(s.tanim.x)}; band: ${Math.round(s.guven * 100)}% confidence interval; dashed vertical lines: Johnson-Neyman boundaries.` : `Çizgi: ${esc(s.tanim.x)}\'in koşullu etkisi; bant: %${Math.round(s.guven * 100)} güven aralığı; kesikli dikey çizgiler: Johnson-Neyman sınırları.`}</div></div>`; }
  function kart(s) { return { id: 'process', baslik: s.model ? `PROCESS · Model ${s.model}` : 'PROCESS · Özel model', tag: 'Acadex ek modülü', govde: `<div data-dil="tr">${html(s, 'tr')}</div><div data-dil="en" hidden>${html(s, 'en')}</div>` }; }
  /* SEM diyagramına aktarım (yalnız 4 ve 6: etkileşim terimi yok): etiketli yollar + := dolaylı etkiler */
  function sozdizimi(t) { const m = +t.model, M = t.m || [], c = t.cov || []; if (m !== 4 && m !== 6) return null;
    const sat = M.map((mi, i) => `${mi} ~ a${i + 1}*${t.x}${m === 6 ? M.slice(0, i).map((q, j) => ` + d${i + 1}${j + 1}*${q}`).join('') : ''}${c.map((v) => ' + ' + v).join('')}`);
    sat.push(`${t.y} ~ cp*${t.x}${M.map((mi, i) => ` + b${i + 1}*${mi}`).join('')}${c.map((v) => ' + ' + v).join('')}`);
    const tan = []; if (m === 4) M.forEach((_, i) => tan.push(`ind${i + 1} := a${i + 1}*b${i + 1}`)); else { const n = M.length; let k = 1; for (let mask = 1; mask < 1 << n; mask++) { const yol = M.map((_, i) => i).filter((i) => mask & (1 << i)); let e = `a${yol[0] + 1}`; for (let j = 1; j < yol.length; j++) e += `*d${yol[j] + 1}${yol[j - 1] + 1}`; e += `*b${yol[yol.length - 1] + 1}`; tan.push(`ind${k++} := ${e}`); } }
    if (m === 4 && M.length > 1) tan.push(`toplam_dolayli := ${M.map((_, i) => `a${i + 1}*b${i + 1}`).join(' + ')}`);
    return `# yapısal ilişkiler\n${sat.join('\n')}\n# tanımlı parametreler\n${tan.join('\n')}`; }
  return { MODELLER, calistir, kart, html, apa, sozdizimi, tanimDenetle, denklemler, ekk, qt, yuzdelik, bootGA, uretec, ozelDenklemler, ozelYapi, OZ_SEC, HAYES_OZEL, sekil, ozelArayuz, ozelOku };
})();
if (typeof module !== 'undefined') module.exports = PRC;
