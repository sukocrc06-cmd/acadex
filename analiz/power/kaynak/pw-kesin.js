/* ==========================================================================
   Acadex Power · kesin testler ve genelleştirilmiş regresyon (pw-kesin.js), Faz 3 · 20.12.2026
   PW.TESTLER'e eklenir (pw-motor.js'ten sonra yüklenir). DOM'suz.
   Kesin (exact):
     e_r        korelasyon, iki değişkenli normal model: örneklem r'nin kesin dağılımı (Hotelling yoğunluğu, ₂F₁ serisi),
                z = atanh(r) uzayında bileşik Gauss-Legendre tümlevi; iki yönlüde α/2 her kuyrukta (Power Analysis kılavuzu bölüm 3)
     e_regrast  çoklu regresyon, rastgele model: R²'nin kesin dağılımı = negatif binom ağırlıklı Beta karışımı (Lee, 1971)
     e_binom, e_isaret, e_genel  binom testleri: kritik değer gerçek α ≤ nominal α; iki yönlüde α/2 her kuyruk (Power Analysis varsayılanı)
     e_mcnemar  McNemar, koşulsuz kesin: N_D ~ B(N, π_D), koşullu binom testinin gücü ağırlıklı toplanır (kılavuz bölüm 5)
     e_fisher   Fisher kesin testi: bütün tablolar sayılır; tek yönlüde T = x₂ hipergeometrik kritik değeri, iki yönlüde
                Fisher ölçütü (olasılığı gözlenenden büyük olmayan tablolar; 1 + 1e−7 göreli tolerans, scipy ile aynı)
     e_kosulsuz iki bağımsız oran, koşulsuz (Suissa ve Shuster, 1985): birleşik z istatistiği; ret bölgesi, sıkıntı parametresi π
                üzerinden en büyük I. tür hata ≤ α olacak biçimde (Barnard yaklaşımı; scipy.stats.barnard_exact ile aynı tanım)
     e_kosulsuz_ofset  aynı, H0: π₂ − π₁ = δ₀ (Farrington-Manning kısıtlı en çok olabilirlik varyansı); Power Analysis ile karşılaştırılmadı
   z: z_oran2 (iki bağımsız oran; H0 birleşik, H1 ayrık varyans), z_lojistik (Demidenko, 2007, Wald, varyans düzeltmesiz;
      X ikili ya da normal; diğer yordayıcılarla R² → N(1 − R²), Hsieh ve ark., 1998), z_poisson (Signorini, 1991 ve Demidenko
      Wald; maruz kalma süresi), z_tetra (tetrakorik korelasyon, Wald z, asimptotik varyans delta yöntemiyle; Brown ve Benedetti, 1977).
   t: t_kesisim (iki grupta kesişim farkı; Armitage ve ark., 2002 yaklaşımı: Var(â) = σ²(1/n + μx²/(n σx²)), sd n₁ + n₂ − 4).
   Doğrulama: tests/fixtures/power-ref.json (scipy/mpmath bağımsız referans + Power Analysis yayımlanmış örnekleri).
   ========================================================================== */
(() => {
  'use strict';
  const D = DAG, { E, KUY } = PW, lg = D.lgam;
  const lc = (n, k) => lg(n + 1) - lg(k + 1) - lg(n - k + 1);
  const binomPmf = (n, p) => { const v = new Float64Array(n + 1); if (p <= 0) { v[0] = 1; return v; } if (p >= 1) { v[n] = 1; return v; } const a = Math.log(p), b = Math.log1p(-p); for (let k = 0; k <= n; k++) v[k] = Math.exp(lc(n, k) + k * a + (n - k) * b); return v; };
  /* ---------- binom testi: kritik değerler (gerçek α ≤ nominal) ---------- */
  function binomKritik(n, p0, alfa, yon) { /* yon: 'ust' | 'alt' | 'iki' ; döner {lo, hi, a} : ret x ≤ lo ya da x ≥ hi */
    const f = binomPmf(n, p0); let lo = -1, hi = n + 1, aL = 0, aU = 0; const aa = yon === 'iki' ? alfa / 2 : alfa;
    if (yon !== 'alt') { let s = 0; for (let x = n; x >= 0; x--) { if (s + f[x] > aa + 1e-15) break; s += f[x]; hi = x; } aU = s; }
    if (yon !== 'ust') { let s = 0; for (let x = 0; x <= n; x++) { if (s + f[x] > aa + 1e-15) break; s += f[x]; lo = x; } aL = s; }
    return { lo, hi, a: aL + aU }; }
  const binomGucK = (n, p1, k) => { const f = binomPmf(n, p1); let g = 0; for (let x = 0; x <= k.lo; x++) g += f[x]; for (let x = Math.max(0, k.hi); x <= n; x++) g += f[x]; return g; };
  const yonBul = (kuyruk, buyuk) => (kuyruk === 2 ? 'iki' : buyuk ? 'ust' : 'alt');
  function binomTest(n, p0, p1, alfa, kuyruk) { const k = binomKritik(n, p0, alfa, yonBul(kuyruk, p1 > p0)); const kr = []; if (k.lo >= 0) kr.push(k.lo); if (k.hi <= n) kr.push(k.hi);
    return { guc: binomGucK(n, p1, k), kritik: kr, gercekAlfa: k.a, ncp: null, df: [], dag: { tur: 'binom', n, p0, p1, lo: k.lo, hi: k.hi, kritik: kr } }; }
  /* ---------- örneklem korelasyonunun kesin dağılımı ---------- */
  function rYog(r, rho, n) { /* ln f(r) */ const x = (1 + rho * r) / 2, c = n - 0.5; let t = 1, s = 1; for (let k = 0; k < 20000; k++) { t *= ((k + 0.5) * (k + 0.5) * x) / ((c + k) * (k + 1)); s += t; if (t < 1e-17 * s) break; }
    return Math.log(n - 2) + lg(n - 1) + ((n - 1) / 2) * Math.log1p(-rho * rho) + ((n - 4) / 2) * Math.log1p(-r * r) - 0.5 * Math.log(2 * Math.PI) - lg(n - 0.5) - (n - 1.5) * Math.log1p(-rho * r) + Math.log(s); }
  const GL = (() => { /* 16 noktalı Gauss-Legendre */ const x = [0.0950125098376374, 0.2816035507792589, 0.4580167776572274, 0.6178762444026438, 0.7554044083550030, 0.8656312023878318, 0.9445750230732326, 0.9894009349916499], w = [0.1894506104550685, 0.1826034150449236, 0.1691565193950025, 0.1495959888165767, 0.1246289712555339, 0.0951585116824928, 0.0622535239386479, 0.0271524594117541]; return { x: [...x.map((v) => -v).reverse(), ...x], w: [...[...w].reverse(), ...w] }; })();
  function tumlev(f, a, b, parca) { if (b === a) return 0; if (b < a) return -tumlev(f, b, a, parca); let s = 0; const h = (b - a) / parca; for (let i = 0; i < parca; i++) { const m = a + (i + 0.5) * h; for (let j = 0; j < 16; j++) s += GL.w[j] * f(m + (GL.x[j] * h) / 2); } return (s * h) / 2; }
  function rCdf(x, rho, n) { /* P(R ≤ x); z = atanh(r) uzayında */ if (x <= -1) return 0; if (x >= 1) return 1;
    const g = (z) => { const r = Math.tanh(z); return Math.exp(rYog(r, rho, n)) * (1 - r * r); }, mu = Math.atanh(rho), sd = 1 / Math.sqrt(Math.max(n - 3, 0.5)), gen = 16 * sd + 3 / (n - 1.5), lo = mu - gen, hi = mu + gen, xz = Math.atanh(x);
    const parca = 64; if (xz <= lo) return 0; if (xz >= hi) return 1;
    if (xz < mu) return Math.min(1, tumlev(g, lo, xz, parca)); return Math.max(0, 1 - tumlev(g, xz, hi, parca)); }
  const bellek = new Map(), anim = (k, f) => { if (bellek.has(k)) return bellek.get(k); if (bellek.size > 4000) bellek.clear(); const v = f(); bellek.set(k, v); return v; };   /* kritik değerler etkiden bağımsız: duyarlılık ve eğride yeniden hesaplanmaz */
  const rTers = (p, rho, n) => anim(`r|${p}|${rho}|${n}`, () => rTers0(p, rho, n));
  function rTers0(p, rho, n) { /* P(R ≤ x) = p */ let a = -1 + 1e-15, b = 1 - 1e-15; for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (rCdf(m, rho, n) < p) a = m; else b = m; if (b - a < 1e-14) break; } return (a + b) / 2; }
  /* ---------- R² kesin dağılımı (rastgele yordayıcılar) ---------- */
  function r2Cdf(x, rho2, n, m) { if (x <= 0) return 0; if (x >= 1) return 1; const a = m / 2, b = (n - m - 1) / 2, v = (n - 1) / 2; if (rho2 <= 0) return D.betai(a, b, x);
    const lw = (k) => lg(v + k) - lg(v) - lg(k + 1) + k * Math.log(rho2) + v * Math.log1p(-rho2), mod = Math.max(0, Math.floor((v * rho2) / (1 - rho2))); let s = 0;
    for (let k = mod; k < mod + 200000; k++) { const w = Math.exp(lw(k)); s += w * D.betai(a + k, b, x); if (k > mod + 5 && w < 1e-18) break; } for (let k = mod - 1; k >= 0; k--) { const w = Math.exp(lw(k)); s += w * D.betai(a + k, b, x); if (w < 1e-18) break; } return Math.min(1, s); }
  function r2Yog(x, rho2, n, m) { if (x <= 0 || x >= 1) return 0; const a = m / 2, b = (n - m - 1) / 2, v = (n - 1) / 2, bp = (aa) => Math.exp((aa - 1) * Math.log(x) + (b - 1) * Math.log1p(-x) - lg(aa) - lg(b) + lg(aa + b)); if (rho2 <= 0) return bp(a);
    const lw = (k) => lg(v + k) - lg(v) - lg(k + 1) + k * Math.log(rho2) + v * Math.log1p(-rho2), mod = Math.max(0, Math.floor((v * rho2) / (1 - rho2))); let s = 0;
    for (let k = mod; k < mod + 200000; k++) { const w = Math.exp(lw(k)); s += w * bp(a + k); if (k > mod + 5 && w < 1e-16) break; } for (let k = mod - 1; k >= 0; k--) { const w = Math.exp(lw(k)); s += w * bp(a + k); if (w < 1e-16) break; } return s; }
  const r2Ters = (p, rho2, n, m) => anim(`R|${p}|${rho2}|${n}|${m}`, () => r2Ters0(p, rho2, n, m));
  const r2Ters0 = (p, rho2, n, m) => { let a = 0, b = 1; for (let i = 0; i < 200; i++) { const c = (a + b) / 2; if (r2Cdf(c, rho2, n, m) < p) a = c; else b = c; if (b - a < 1e-15) break; } return (a + b) / 2; };
  /* ---------- McNemar ---------- */
  function mcnemar(N, OR, piD, alfa, kuyruk, kural) { const wN = binomPmf(N, piD), p1 = OR / (1 + OR); let g = 0, a = 0;
    for (let nd = 0; nd <= N; nd++) { const w = wN[nd]; if (w < 1e-16 && nd > N * piD) break; if (w < 1e-16) continue; const k = kuyruk === 2 && kural === 'kucuk' ? kucukKuyruk(nd, 0.5, alfa, p1 > 0.5) : binomKritik(nd, 0.5, alfa, yonBul(kuyruk, p1 > 0.5)); g += w * binomGucK(nd, p1, k); a += w * k.a; }
    return { guc: g, gercekAlfa: a, kritik: [], ncp: null, df: [], dag: null, ek: { p12: (OR * piD) / (1 + OR), p21: piD / (1 + OR) } }; }
  /* iki yönlü, "küçük kuyruğa α/2, kalanı büyük kuyruğa" (Power Analysis seçeneği 2): simetrik H0'da (p = ½) kuyruklar eşittir;
     önce bir kuyruk α/2 ile kurulur, gerçekleşen α'sı a₁; öteki kuyruk α − a₁ ile kurulur */
  function kucukKuyruk(n, p0, alfa, buyuk) { /* küçük kuyruk = etkinin ters yönü */ const f = binomPmf(n, p0);
    if (buyuk) { const ilk = binomKritik(n, p0, alfa / 2, 'alt'); let s = 0, hi = n + 1; for (let x = n; x > ilk.lo; x--) { if (s + f[x] > alfa - ilk.a + 1e-15) break; s += f[x]; hi = x; } return { lo: ilk.lo, hi, a: ilk.a + s }; }
    const ilk = binomKritik(n, p0, alfa / 2, 'ust'); let s = 0, lo = -1; for (let x = 0; x < ilk.hi; x++) { if (s + f[x] > alfa - ilk.a + 1e-15) break; s += f[x]; lo = x; } return { lo, hi: ilk.hi, a: ilk.a + s }; }
  /* ---------- iki bağımsız oran: tablo sayımı ---------- */
  function fisherGuc(n1, n2, p1, p2, alfa, kuyruk) { const b1 = binomPmf(n1, p1), b2 = binomPmf(n2, p2), N = n1 + n2, buyuk = p2 > p1; let g = 0, aMax = 0;
    for (let m = 0; m <= N; m++) { const x1lo = Math.max(0, m - n2), x1hi = Math.min(n1, m), L = lc(N, m), h = []; for (let x1 = x1lo; x1 <= x1hi; x1++) h.push(Math.exp(lc(n1, x1) + lc(n2, m - x1) - L));
      const ret = new Uint8Array(h.length);
      if (kuyruk === 1) { /* T = x₂ = m − x₁: büyük x₂ (p₂ > p₁) → küçük x₁ */ let s = 0; if (buyuk) { for (let i = 0; i < h.length; i++) { if (s + h[i] > alfa * (1 + 1e-12)) break; s += h[i]; ret[i] = 1; } } else { for (let i = h.length - 1; i >= 0; i--) { if (s + h[i] > alfa * (1 + 1e-12)) break; s += h[i]; ret[i] = 1; } } }
      else { const sir = h.map((v, i) => i).sort((a, b) => h[a] - h[b]); let s = 0, i = 0; while (i < sir.length) { let j = i, top = 0; const esik = h[sir[i]] * (1 + 1e-7); while (j < sir.length && h[sir[j]] <= esik) { top += h[sir[j]]; j++; } if (s + top > alfa * (1 + 1e-12)) break; s += top; for (let q = i; q < j; q++) ret[sir[q]] = 1; i = j; } }
      for (let i = 0; i < h.length; i++) if (ret[i]) { const x1 = x1lo + i; g += b1[x1] * b2[m - x1]; } }
    return { guc: g, kritik: [], ncp: null, df: [], dag: null }; }
  /* koşulsuz (Suissa-Shuster / Barnard): z istatistiği, sup_π I. tür hata ≤ α */
  function kosulsuz(n1, n2, p1, p2, alfa, kuyruk, d0 = 0) { const yon = kuyruk === 2 ? 0 : d0 ? 1 : p2 > p1 ? 1 : -1, B = anim(`K|${n1}|${n2}|${alfa}|${yon}|${d0}`, () => kosulsuzBolge(n1, n2, alfa, yon, d0)), b1 = binomPmf(n1, p1), b2 = binomPmf(n2, p2); let g = 0;
    for (let i = 0; i < B.k; i++) g += b1[B.T[i][1]] * b2[B.T[i][2]]; return { guc: g, gercekAlfa: B.a, kritik: B.k ? [B.T[B.k - 1][0] * (yon === -1 ? -1 : 1)] : [], ncp: null, df: [], dag: null }; }
  /* ret bölgesi p₁, p₂'den bağımsızdır (yalnız n₁, n₂, α, yön, δ₀): bir kez kurulur, duyarlılık ve eğride yeniden kullanılır */
  function kosulsuzBolge(n1, n2, alfa, yon, d0) { const N = n1 + n2, T = [], lc1 = [], lc2 = [];
    for (let x = 0; x <= n1; x++) lc1.push(lc(n1, x)); for (let x = 0; x <= n2; x++) lc2.push(lc(n2, x));
    const zIst = (x1, x2) => { const a = x1 / n1, b = x2 / n2; if (!d0) { const p = (x1 + x2) / N, v = p * (1 - p) * (1 / n1 + 1 / n2); return v > 0 ? (b - a) / Math.sqrt(v) : 0; } const [r1, r2] = fmKisitli(a, b, n1, n2, d0), v = (r1 * (1 - r1)) / n1 + (r2 * (1 - r2)) / n2; return v > 0 ? (b - a - d0) / Math.sqrt(v) : (b - a - d0 > 0 ? 1e9 : b - a - d0 < 0 ? -1e9 : 0); };
    for (let x1 = 0; x1 <= n1; x1++) for (let x2 = 0; x2 <= n2; x2++) { const z = zIst(x1, x2); T.push([yon === 0 ? Math.abs(z) : yon * z, x1, x2]); }
    T.sort((u, v) => v[0] - u[0]);
    /* sıkıntı parametresi: d0 = 0'da ortak π; d0 ≠ 0'da π₁ = π, π₂ = π + d0 */
    const alan = d0 ? [Math.max(0, -d0), Math.min(1, 1 - d0)] : [0, 1];
    const hata = (k) => { /* ilk k tablo (eşitler dahil) ret bölgesi: sup_π P_π */ const top = (pi) => { const q1 = pi, q2 = pi + d0; if (q1 < 0 || q1 > 1 || q2 < 0 || q2 > 1) return 0; const l1a = Math.log(q1), l1b = Math.log1p(-q1), l2a = Math.log(q2), l2b = Math.log1p(-q2); let s = 0; for (let i = 0; i < k; i++) { const [, x1, x2] = T[i]; s += Math.exp(lc1[x1] + (x1 ? x1 * l1a : 0) + (n1 - x1 ? (n1 - x1) * l1b : 0) + lc2[x2] + (x2 ? x2 * l2a : 0) + (n2 - x2 ? (n2 - x2) * l2b : 0)); } return s; };
      const G = 120; let en = 0, enP = alan[0]; for (let i = 0; i <= G; i++) { const pi = alan[0] + ((alan[1] - alan[0]) * i) / G, v = top(Math.min(Math.max(pi, 1e-12), 1 - 1e-12)); if (v > en) { en = v; enP = pi; } }
      let a = Math.max(alan[0], enP - (alan[1] - alan[0]) / G), b = Math.min(alan[1], enP + (alan[1] - alan[0]) / G); for (let i = 0; i < 60; i++) { const c1 = a + (b - a) * 0.382, c2 = a + (b - a) * 0.618; if (top(c1) > top(c2)) b = c2; else a = c1; } return Math.max(en, top((a + b) / 2)); };
    /* eşit istatistikli tablolar birlikte girer: blok sınırları */ const sinir = []; for (let i = 1; i <= T.length; i++) if (i === T.length || Math.abs(T[i][0] - T[i - 1][0]) > 1e-9 * Math.max(1, Math.abs(T[i][0]))) sinir.push(i);
    let lo = -1, hi = sinir.length; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (hata(sinir[m]) <= alfa * (1 + 1e-9)) lo = m; else hi = m; }
    const k = lo >= 0 ? sinir[lo] : 0; return { T, k, a: k ? hata(k) : 0 }; }
  /* Farrington-Manning kısıtlı ML (π₂ − π₁ = d0) */
  function fmKisitli(a, b, n1, n2, d0) { /* a = p̂₁, b = p̂₂; d = −d0 tanımıyla (π₁ − π₂ = −d0) Miettinen-Nurminen çözümü */ const th = n2 / n1, d = -d0, A = 1 + th, B = -(1 + th + a + th * b + d * (th + 2)), C = d * d + d * (2 * a + th + 1) + a + th * b, Dd = -a * d * (1 + d);
    const v = B * B * B / (27 * A * A * A) - (B * C) / (6 * A * A) + Dd / (2 * A), u = Math.sign(v || 1) * Math.sqrt(Math.max(0, (B * B) / (9 * A * A) - C / (3 * A))), w = (Math.PI + Math.acos(Math.max(-1, Math.min(1, u === 0 ? 0 : v / (u * u * u))))) / 3;
    const r1 = 2 * u * Math.cos(w) - B / (3 * A), r2 = r1 - d; return [Math.min(1, Math.max(0, r1)), Math.min(1, Math.max(0, r2))]; }
  /* ---------- genelleştirilmiş doğrusal model bilgi matrisi (X ikili ya da normal) ---------- */
  const GH = (() => { /* 40 noktalı Gauss-Hermite (olasılıkçı), Golub-Welsch yerine hazır düğümler: x = √2·t */ const n = 40, x = [], w = []; /* Newton ile Hermite kökleri */ for (let i = 0; i < n; i++) { let z = i === 0 ? Math.sqrt(2 * n + 1) - 1.85575 * Math.pow(2 * n + 1, -1 / 6) : i === 1 ? x[0] - (1.14 * Math.pow(n, 0.426)) / x[0] : i === 2 ? 1.86 * x[1] - 0.86 * x[0] : i === 3 ? 1.91 * x[2] - 0.91 * x[1] : 2 * x[i - 1] - x[i - 2]; let pp = 0; for (let it = 0; it < 100; it++) { let p1 = Math.pow(Math.PI, -0.25), p2 = 0; for (let j = 1; j <= n; j++) { const p3 = p2; p2 = p1; p1 = z * Math.sqrt(2 / j) * p2 - Math.sqrt((j - 1) / j) * p3; } pp = Math.sqrt(2 * n) * p2; const z1 = z; z = z1 - p1 / pp; if (Math.abs(z - z1) < 1e-15) break; } x.push(z); w.push(2 / (pp * pp)); } return { x: x.map((v) => v * Math.SQRT2), w: w.map((v) => v / Math.sqrt(Math.PI)) }; })();
  const dagX = (p) => (p.xdag === 'ikili' ? [[0, 1 - p.xpi], [1, p.xpi]] : GH.x.map((z, i) => [p.xort + p.xss * z, GH.w[i]]));
  function bilgiV(b0, b1, X, vf) { let a = 0, b = 0, c = 0; for (const [x, w] of X) { const v = w * vf(b0 + b1 * x); a += v; b += v * x; c += v * x * x; } return a / (a * c - b * b); /* [I⁻¹]₂₂ */ }
  const lojV = (e) => { const p = 1 / (1 + Math.exp(-e)); return p * (1 - p); };
  /* ---------- tetrakorik: Wald z, asimptotik varyans delta yöntemiyle ---------- */
  function phi2(h, k, r) { return Math.exp(-(h * h - 2 * r * h * k + k * k) / (2 * (1 - r * r))) / (2 * Math.PI * Math.sqrt(1 - r * r)); }
  function Phi2(h, k, r) { /* iki değişkenli normal F(h,k;r) = Φ(h)Φ(k) + ∫₀^r φ₂(h,k;t) dt (Plackett) */ return D.pnorm(h) * D.pnorm(k) + tumlev((t) => phi2(h, k, t), 0, r, 8) * (r >= 0 ? 1 : 1); }
  function tetraVar(pa, pb, r) { const h = D.qnorm(pa), k = D.qnorm(pb), p11 = Phi2(h, k, r), f = phi2(h, k, r), s = Math.sqrt(1 - r * r), dPh = D.dnorm(h) * D.pnorm((k - r * h) / s), dPk = D.dnorm(k) * D.pnorm((h - r * k) / s);
    const g = [1 / f, -(dPh / D.dnorm(h)) / f, -(dPk / D.dnorm(k)) / f], P = [p11, pa - p11, pb - p11, 1 - pa - pb + p11], A = [[1, 0, 0, 0], [1, 1, 0, 0], [1, 0, 1, 0]];
    let v = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let c = 0; for (let u = 0; u < 4; u++) for (let w = 0; w < 4; w++) c += A[i][u] * A[j][w] * ((u === w ? P[u] : 0) - P[u] * P[w]); v += g[i] * g[j] * c; } return v; }

  const PR = (k, tr, en, v, o = {}) => E(k, tr, en, v, Object.assign({ min: 1e-6, max: 1 - 1e-6, adim: 0.01 }, o));
  const IKI_YON = E('kural', 'İki yönlü α dağılımı', 'Two-sided α', 'esit', { secenek: [['esit', { tr: 'Her kuyruğa α/2', en: 'α/2 on each side' }], ['kucuk', { tr: 'Küçük kuyruğa α/2, kalanı büyüğe', en: 'α/2 on minor tail, rest on major' }]] });
  const KESIN = ['apriori', 'posthoc', 'duyarlilik'];
  const YENI = [
    { id: 't_kesisim', aile: 't', ad: { tr: 'Doğrusal iki değişkenli regresyon: iki grup, kesişimler arası fark', en: 'Linear bivariate regression: Two groups, difference between intercepts' }, orn: 'iki', etki: 'fark', etkiAd: '|Δa|', nMin: 3,
      girdi: [KUY, E('fark', '|Δ kesişim|', '|Δ intercept|', 0.5, { etki: true, min: 1e-9, max: 1e6, adim: 0.01 }), E('s', 'Artık σ (ortak)', 'Std dev residual σ', 1, { min: 1e-9, max: 1e9, adim: 0.1 }), E('mx1', 'Ortalama X, grup 1', 'Mean μ_X1', 0, { min: -1e9, max: 1e9, adim: 0.1 }), E('mx2', 'Ortalama X, grup 2', 'Mean μ_X2', 0, { min: -1e9, max: 1e9, adim: 0.1 }), E('sx1', 'σ (X), grup 1', 'Std dev σ_X1', 1, { min: 1e-9, max: 1e9, adim: 0.1 }), E('sx2', 'σ (X), grup 2', 'Std dev σ_X2', 1, { min: 1e-9, max: 1e9, adim: 0.1 }), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      hesap: (p) => { const { n1, n2 } = p, se = p.s * Math.sqrt(1 / n1 + (p.mx1 * p.mx1) / (n1 * p.sx1 * p.sx1) + 1 / n2 + (p.mx2 * p.mx2) / (n2 * p.sx2 * p.sx2)), delta = p.fark / se; return Object.assign(PW.tGuc(delta, n1 + n2 - 4, p.alfa, p.kuyruk), { ncp: delta, df: [n1 + n2 - 4] }); } },
    /* kesin */
    { id: 'e_r', ist: 'r', aile: 'exact', ad: { tr: 'Korelasyon: iki değişkenli normal model (kesin)', en: 'Correlation: Bivariate normal model' }, orn: 'N', etki: 'r', nMin: 4,
      girdi: [KUY, E('r', 'H1 korelasyonu ρ', 'Correlation ρ H1', 0.3, { etki: true, min: -0.9999, max: 0.9999, adim: 0.01 }), E('r0', 'H0 korelasyonu ρ₀', 'Correlation ρ H0', 0, { min: -0.9999, max: 0.9999, adim: 0.01 })],
      kisit: (p) => (Math.abs(p.r - p.r0) < 1e-6 ? { tr: 'H1 ve H0 korelasyonları farklı olmalı.', en: 'H1 and H0 correlations must differ.' } : null),
      etkiAralik: (p) => (p.r < p.r0 ? [-0.9999, p.r0] : [p.r0, 0.9999]), azalan: (p) => p.r < p.r0,
      hesap: (p) => { const n = p.N, ust = p.r > p.r0; let kr, g;
        if (p.kuyruk === 2) { const lo = rTers(p.alfa / 2, p.r0, n), hi = rTers(1 - p.alfa / 2, p.r0, n); kr = [lo, hi]; g = rCdf(lo, p.r, n) + 1 - rCdf(hi, p.r, n); }
        else if (ust) { const hi = rTers(1 - p.alfa, p.r0, n); kr = [hi]; g = 1 - rCdf(hi, p.r, n); } else { const lo = rTers(p.alfa, p.r0, n); kr = [lo]; g = rCdf(lo, p.r, n); }
        return { guc: g, kritik: kr, ncp: null, df: [], dag: { tur: 'r', n, r: p.r, r0: p.r0, kritik: kr } }; }, egriNokta: 20 },
    { id: 'e_regrast', ist: 'R²', aile: 'exact', ad: { tr: 'Çoklu doğrusal regresyon: rastgele model', en: 'Linear multiple regression: Random model' }, orn: 'N', etki: 'rho2',
      girdi: [KUY, E('rho2', 'H1 ρ²', 'H1 ρ²', 0.1, { etki: true, min: 0, max: 0.9999, adim: 0.01 }), E('rho02', 'H0 ρ²', 'H0 ρ²', 0, { min: 0, max: 0.9999, adim: 0.01 }), E('p', 'Yordayıcı sayısı', 'Number of predictors', 5, { min: 1, max: 1e3, adim: 1, tam: true })],
      kisit: (p) => (Math.abs(p.rho2 - p.rho02) < 1e-6 ? { tr: 'H1 ve H0 ρ² farklı olmalı.', en: 'H1 and H0 ρ² must differ.' } : null),
      etkiAralik: (p) => (p.rho2 < p.rho02 ? [0, p.rho02] : [p.rho02, 0.9999]), azalan: (p) => p.rho2 < p.rho02,
      nAlt: (p) => p.p + 2,
      hesap: (p) => { const n = p.N, m = p.p, ust = p.rho2 > p.rho02; let kr, g;
        if (p.kuyruk === 2) { const lo = r2Ters(p.alfa / 2, p.rho02, n, m), hi = r2Ters(1 - p.alfa / 2, p.rho02, n, m); kr = [lo, hi]; g = r2Cdf(lo, p.rho2, n, m) + 1 - r2Cdf(hi, p.rho2, n, m); }
        else if (ust) { const hi = r2Ters(1 - p.alfa, p.rho02, n, m); kr = [hi]; g = 1 - r2Cdf(hi, p.rho2, n, m); } else { const lo = r2Ters(p.alfa, p.rho02, n, m); kr = [lo]; g = r2Cdf(lo, p.rho2, n, m); }
        return { guc: g, kritik: kr, ncp: null, df: [m, n - m - 1], dag: { tur: 'R2', n, m, rho2: p.rho2, rho02: p.rho02, kritik: kr } }; }, egriNokta: 30 },
    { id: 'e_binom', ist: 'x', aile: 'exact', ad: { tr: 'Oran: sabitten fark (binom testi)', en: 'Proportion: Difference from constant (binomial test, one sample case)' }, orn: 'N', etki: 'g', nMin: 1, tarama: true, turlar: KESIN,
      girdi: [KUY, E('g', 'Etki büyüklüğü g = π − π₀', 'Effect size g', 0.15, { etki: true, min: -0.999999, max: 0.999999, adim: 0.01 }), PR('p0', 'Sabit oran π₀', 'Constant proportion', 0.5)],
      kisit: (p) => (p.p0 + p.g <= 0 || p.p0 + p.g >= 1 ? { tr: 'π₀ + g, 0 ile 1 arasında olmalı.', en: 'π₀ + g must lie in (0, 1).' } : null),
      etkiAralik: (p) => (p.g < 0 ? [-p.p0 + 1e-9, 0] : [0, 1 - p.p0 - 1e-9]), azalan: (p) => p.g < 0,
      hesap: (p) => binomTest(p.N, p.p0, p.p0 + p.g, p.alfa, p.kuyruk) },
    { id: 'e_isaret', ist: 'x', aile: 'exact', ad: { tr: 'Oran: işaret testi (binom)', en: 'Proportion: Sign test (binomial test)' }, orn: 'N', etki: 'g', nMin: 1, tarama: true, turlar: KESIN,
      girdi: [KUY, E('g', 'Etki büyüklüğü g = π − ½', 'Effect size g', 0.15, { etki: true, min: -0.499999, max: 0.499999, adim: 0.01 })],
      etkiAralik: (p) => (p.g < 0 ? [-0.5 + 1e-9, 0] : [0, 0.5 - 1e-9]), azalan: (p) => p.g < 0,
      hesap: (p) => binomTest(p.N, 0.5, 0.5 + p.g, p.alfa, p.kuyruk) },
    { id: 'e_genel', ist: 'x', aile: 'exact', ad: { tr: 'Genel binom testi', en: 'Generic binomial test' }, orn: 'N', etki: 'p1', nMin: 1, tarama: true, turlar: ['apriori', 'posthoc'],
      girdi: [KUY, PR('p1', 'H1 olasılığı π₁', 'Prob H1', 0.65, { etki: true }), PR('p0', 'H0 olasılığı π₀', 'Prob H0', 0.5)],
      kisit: (p) => (Math.abs(p.p1 - p.p0) < 1e-6 ? { tr: 'π₁ ve π₀ farklı olmalı.', en: 'π₁ and π₀ must differ.' } : null),
      hesap: (p) => binomTest(p.N, p.p0, p.p1, p.alfa, p.kuyruk) },
    { id: 'e_mcnemar', aile: 'exact', ad: { tr: 'Oranlar: iki bağımlı grup eşitsizliği (McNemar)', en: 'Proportions: Inequality, two dependent groups (McNemar)' }, orn: 'N', etki: 'OR', nMin: 1, tarama: true, turlar: KESIN,
      girdi: [KUY, E('OR', 'Odds oranı π₁₂/π₂₁', 'Odds ratio', 0.25, { etki: true, min: 1e-6, max: 1e6, adim: 0.05 }), PR('piD', 'Uyumsuz çift oranı π_D', 'Prop discordant pairs', 0.4), IKI_YON],
      kisit: (p) => (Math.abs(p.OR - 1) < 1e-6 ? { tr: 'Odds oranı 1\'den farklı olmalı.', en: 'Odds ratio must differ from 1.' } : null),
      etkiAralik: (p) => (p.OR < 1 ? [1e-6, 1] : [1, 1e6]), azalan: (p) => p.OR < 1,
      hesap: (p) => mcnemar(p.N, p.OR, p.piD, p.alfa, p.kuyruk, p.kural) },
    { id: 'e_fisher', aile: 'exact', ad: { tr: 'Oranlar: iki bağımsız grup eşitsizliği (Fisher kesin testi)', en: "Proportions: Inequality, two independent groups (Fisher's exact test)" }, orn: 'iki', etki: 'p2', nMin: 2, tarama: true, turlar: KESIN, taramaUst: 3000,
      girdi: [KUY, PR('p2', 'Oran p₂ (H1)', 'Proportion p2', 0.6, { etki: true }), PR('p1', 'Oran p₁', 'Proportion p1', 0.3), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      kisit: (p) => (Math.abs(p.p2 - p.p1) < 1e-6 ? { tr: 'p₁ ve p₂ farklı olmalı.', en: 'p1 and p2 must differ.' } : p.n1 * p.n2 > 4e6 ? { tr: 'Kesin sayım için gruplar çok büyük (n₁·n₂ > 4 milyon); z testini kullanın.', en: 'Groups too large for exact enumeration; use the z test.' } : null),
      taramaBas: (p) => Math.max(2, 0.6 * zOranN(p)), etkiAralik: (p) => (p.p2 < p.p1 ? [1e-6, p.p1] : [p.p1, 1 - 1e-6]), azalan: (p) => p.p2 < p.p1,
      hesap: (p) => fisherGuc(p.n1, p.n2, p.p1, p.p2, p.alfa, p.kuyruk), egriNokta: 16 },
    { id: 'e_kosulsuz', ist: 'z', aile: 'exact', ad: { tr: 'Oranlar: iki bağımsız grup eşitsizliği (koşulsuz)', en: 'Proportions: Inequality, two independent groups (unconditional)' }, orn: 'iki', etki: 'p2', nMin: 2, tarama: true, turlar: KESIN, taramaUst: 400,
      girdi: [KUY, PR('p2', 'Oran p₂ (H1)', 'Proportion p2', 0.6, { etki: true }), PR('p1', 'Oran p₁', 'Proportion p1', 0.3), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      kisit: (p) => (Math.abs(p.p2 - p.p1) < 1e-6 ? { tr: 'p₁ ve p₂ farklı olmalı.', en: 'p1 and p2 must differ.' } : (p.n1 + 1) * (p.n2 + 1) > 90000 ? { tr: 'Koşulsuz kesin test için gruplar çok büyük (grup başına ~300 üstü); Fisher ya da z testini kullanın.', en: 'Groups too large for the unconditional exact test.' } : null),
      taramaBas: (p) => Math.max(2, 0.75 * zOranN(p)), etkiAralik: (p) => (p.p2 < p.p1 ? [1e-6, p.p1] : [p.p1, 1 - 1e-6]), azalan: (p) => p.p2 < p.p1,
      hesap: (p) => kosulsuz(p.n1, p.n2, p.p1, p.p2, p.alfa, p.kuyruk), egriNokta: 0 },
    { id: 'e_kosulsuz_ofset', ist: 'z', aile: 'exact', ad: { tr: 'Oranlar: iki bağımsız grup, ofsetli eşitsizlik (koşulsuz; üstünlük / eşit olmama)', en: 'Proportions: Inequality (offset), two independent groups (unconditional)' }, orn: 'iki', etki: 'p2', nMin: 2, tarama: true, turlar: KESIN, taramaUst: 400,
      girdi: [PR('p2', 'Oran p₂ (H1)', 'Proportion p2', 0.65, { etki: true }), PR('p1', 'Oran p₁', 'Proportion p1', 0.5), E('d0', 'Ofset δ₀ (H0: p₂ − p₁ ≤ δ₀)', 'Offset δ0', -0.1, { min: -0.99, max: 0.99, adim: 0.01 }), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      kisit: (p) => (p.p2 - p.p1 <= p.d0 ? { tr: 'H1 farkı (p₂ − p₁) ofsetten büyük olmalı (tek yönlü üstünlük/eşit olmama sınaması).', en: 'p2 − p1 must exceed the offset.' } : (p.n1 + 1) * (p.n2 + 1) > 90000 ? { tr: 'Koşulsuz kesin test için gruplar çok büyük.', en: 'Groups too large for the unconditional exact test.' } : null),
      taramaBas: (p) => Math.max(2, 0.75 * zOranN(Object.assign({}, p, { kuyruk: 1, p1: p.p1 + p.d0 }))), etkiAralik: (p) => [Math.min(1 - 1e-6, p.p1 + p.d0 + 1e-6), 1 - 1e-6],
      hesap: (p) => kosulsuz(p.n1, p.n2, p.p1, p.p2, p.alfa, 1, p.d0), egriNokta: 0 },
    /* z */
    { id: 'z_oran2', aile: 'z', ad: { tr: 'Oranlar: iki bağımsız oranın farkı', en: 'Proportions: Difference between two independent proportions' }, orn: 'iki', etki: 'p2', nMin: 2,
      girdi: [KUY, PR('p2', 'Oran p₂ (H1)', 'Proportion p2', 0.6, { etki: true }), PR('p1', 'Oran p₁', 'Proportion p1', 0.4), E('oran', 'Tahsis oranı n2/n1', 'Allocation ratio N2/N1', 1, { min: 0.01, max: 100, adim: 0.1, oran: true })],
      kisit: (p) => (Math.abs(p.p2 - p.p1) < 1e-6 ? { tr: 'p₁ ve p₂ farklı olmalı.', en: 'p1 and p2 must differ.' } : null),
      etkiAralik: (p) => (p.p2 < p.p1 ? [1e-6, p.p1] : [p.p1, 1 - 1e-6]), azalan: (p) => p.p2 < p.p1,
      hesap: (p) => { const { n1, n2 } = p, pb = (n1 * p.p1 + n2 * p.p2) / (n1 + n2), s0 = Math.sqrt(pb * (1 - pb) * (1 / n1 + 1 / n2)), s1 = Math.sqrt((p.p1 * (1 - p.p1)) / n1 + (p.p2 * (1 - p.p2)) / n2), d = p.p2 - p.p1;
        return Object.assign(PW.zGuc(d / s0, s1 / s0, p.alfa, p.kuyruk), { ncp: d / s0, df: [], ek: { s: s1 / s0 } }); } },
    { id: 'z_lojistik', aile: 'z', ad: { tr: 'Lojistik regresyon', en: 'Logistic regression' }, orn: 'N', etki: 'p1', nMin: 3,
      girdi: [KUY, PR('p1', 'Pr(Y=1 | X=1) H1', 'Pr(Y=1|X=1) H1', 0.15, { etki: true }), PR('p0', 'Pr(Y=1 | X=1) H0 (= X = 0\'daki oran)', 'Pr(Y=1|X=1) H0', 0.1), E('R2', 'Diğer yordayıcılarla R²', 'R² other X', 0, { min: 0, max: 0.99, adim: 0.05 }), E('xdag', 'X dağılımı', 'X distribution', 'normal', { secenek: [['normal', { tr: 'Normal', en: 'Normal' }], ['ikili', { tr: 'İkili (binom)', en: 'Binomial' }]] }), E('xort', 'X ortalaması (normal)', 'X parm μ', 0, { min: -1e6, max: 1e6, adim: 0.1 }), E('xss', 'X standart sapması (normal)', 'X parm σ', 1, { min: 1e-6, max: 1e6, adim: 0.1 }), PR('xpi', 'Pr(X = 1) (ikili)', 'X parm π', 0.5)],
      kisit: (p) => (Math.abs(p.p1 - p.p0) < 1e-6 ? { tr: 'H1 ve H0 olasılıkları farklı olmalı.', en: 'H1 and H0 probabilities must differ.' } : null),
      etkiAralik: (p) => (p.p1 < p.p0 ? [1e-6, p.p0] : [p.p0, 1 - 1e-6]), azalan: (p) => p.p1 < p.p0,
      hesap: (p) => { const b0 = Math.log(p.p0 / (1 - p.p0)), b1 = Math.log(p.p1 / (1 - p.p1)) - b0, V = bilgiV(b0, b1, dagX(p), lojV), Ne = p.N * (1 - p.R2), m = b1 * Math.sqrt(Ne / V);
        return Object.assign(PW.zGuc(m, 1, p.alfa, p.kuyruk), { ncp: m, df: [], ek: { OR: Math.exp(b1), b0, b1 } }); } },
    { id: 'z_poisson', aile: 'z', ad: { tr: 'Poisson regresyonu', en: 'Poisson regression' }, orn: 'N', etki: 'expb1', nMin: 3,
      girdi: [KUY, E('expb1', 'Exp(β₁) (oran oranı)', 'Exp(β1)', 1.3, { etki: true, min: 1e-6, max: 1e6, adim: 0.05 }), E('expb0', 'Temel oran exp(β₀)', 'Base rate exp(β0)', 0.85, { min: 1e-9, max: 1e9, adim: 0.05 }), E('t', 'Ortalama maruz kalma', 'Mean exposure', 1, { min: 1e-9, max: 1e9, adim: 0.1 }), E('R2', 'Diğer yordayıcılarla R²', 'R² other X', 0, { min: 0, max: 0.99, adim: 0.05 }), E('xdag', 'X dağılımı', 'X distribution', 'ikili', { secenek: [['normal', { tr: 'Normal', en: 'Normal' }], ['ikili', { tr: 'İkili (binom)', en: 'Binomial' }]] }), E('xort', 'X ortalaması (normal)', 'X parm μ', 0, { min: -1e6, max: 1e6, adim: 0.1 }), E('xss', 'X standart sapması (normal)', 'X parm σ', 1, { min: 1e-6, max: 1e6, adim: 0.1 }), PR('xpi', 'Pr(X = 1) (ikili)', 'X parm π', 0.5), E('yontem', 'Yöntem', 'Method', 'signorini', { secenek: [['signorini', { tr: 'Signorini (1991)', en: 'Signorini (1991)' }], ['wald', { tr: 'Demidenko (2007) Wald', en: 'Demidenko (2007) Wald' }]] })],
      kisit: (p) => (Math.abs(p.expb1 - 1) < 1e-6 ? { tr: 'Exp(β₁) 1\'den farklı olmalı.', en: 'Exp(β1) must differ from 1.' } : null),
      etkiAralik: (p) => (p.expb1 < 1 ? [1e-6, 1] : [1, 1e3]), azalan: (p) => p.expb1 < 1,
      hesap: (p) => { const b0 = Math.log(p.expb0 * p.t), b1 = Math.log(p.expb1), X = dagX(p), V1 = bilgiV(b0, b1, X, Math.exp), V0 = p.yontem === 'signorini' ? bilgiV(b0, 0, X, Math.exp) : V1, Ne = p.N * (1 - p.R2), m = b1 * Math.sqrt(Ne / V0), s = Math.sqrt(V1 / V0);
        return Object.assign(PW.zGuc(m, s, p.alfa, p.kuyruk), { ncp: m, df: [], ek: { s } }); } },
    { id: 'z_tetra', aile: 'z', ad: { tr: 'Tetrakorik korelasyon', en: 'Tetrachoric correlation' }, orn: 'N', etki: 'r', nMin: 3,
      girdi: [KUY, E('r', 'H1 korelasyonu ρ', 'Correlation ρ H1', 0.3, { etki: true, min: -0.999, max: 0.999, adim: 0.01 }), E('r0', 'H0 korelasyonu ρ₀', 'Correlation ρ H0', 0, { min: -0.999, max: 0.999, adim: 0.01 }), PR('pa', 'Pr(X = 1) (1. değişkenin marjinal oranı)', 'Marginal prob x', 0.5), PR('pb', 'Pr(Y = 1) (2. değişkenin marjinal oranı)', 'Marginal prob y', 0.5)],
      kisit: (p) => (Math.abs(p.r - p.r0) < 1e-6 ? { tr: 'H1 ve H0 korelasyonları farklı olmalı.', en: 'H1 and H0 correlations must differ.' } : null),
      etkiAralik: (p) => (p.r < p.r0 ? [-0.999, p.r0] : [p.r0, 0.999]), azalan: (p) => p.r < p.r0,
      hesap: (p) => { const v0 = tetraVar(p.pa, p.pb, p.r0), v1 = tetraVar(p.pa, p.pb, p.r), m = (p.r - p.r0) / Math.sqrt(v0 / p.N), s = Math.sqrt(v1 / v0);
        return Object.assign(PW.zGuc(m, s, p.alfa, p.kuyruk), { ncp: m, df: [], ek: { s, se0: Math.sqrt(v0 / p.N) } }); } }
  ];
  /* iki oranın z yaklaşımıyla grup 1 büyüklüğü (kesin testlerde taramanın başlangıcı) */
  function zOranN(p) { const za = D.qnorm(1 - p.alfa / (p.kuyruk === 2 ? 2 : 1)), zb = D.qnorm(p.hedef || 0.8), r = p.oran || 1, pb = (p.p1 + r * p.p2) / (1 + r), d = Math.abs(p.p2 - p.p1) || 1e-6;
    return Math.pow(za * Math.sqrt(pb * (1 - pb) * (1 + 1 / r)) + zb * Math.sqrt(p.p1 * (1 - p.p1) + (p.p2 * (1 - p.p2)) / r), 2) / (d * d); }
  PW.TESTLER.push(...YENI);
  Object.assign(PW, { kesin: { binomPmf, rYog, r2Yog, binomKritik, binomTest, rCdf, rTers, r2Cdf, r2Ters, mcnemar, fisherGuc, kosulsuz, fmKisitli, bilgiV, tetraVar, Phi2, GH } });
})();
