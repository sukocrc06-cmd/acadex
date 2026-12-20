/* ==========================================================================
   tests/analiz-power.js — Acadex Analiz · Acadex Power, Faz 1 (20.12.2026)
   NEDEN VAR: güç analizi sonucu (gerekli N) doğrudan tezlerin ve etik kurul başvurularının "örneklem" bölümüne girer;
   hesap tarayıcıda ve bizim kodumuz. Her sayı iki bağımsız kaynakla sınanır:
     (1) scipy.stats (nct, ncx2, ncf, norm, chi2) + brentq ile ayrı yazılmış referans (tests/fixtures/power-ref.py → power-ref.json),
     (2) G*Power 3.1 kılavuzu ve Faul ve ark. (2009) makalesindeki yayımlanmış çıktılar (aynı dosyada "gpower").
   A) Yayın: analiz/power/index.html kaynaktan birebir; SIRA; yönlendirme; dış adresler
   B) Dağılımlar ve güç işlevleri (1e-9), G*Power örnekleri, beş analiz türünün çözücüsü
   C) Metin: APA paragrafı sayıları sonuçla aynı, İngilizcede Türkçe yok, post hoc uyarısı; girdi denetimi
   Çalıştır: node tests/analiz-power.js
   Arayüz (18 test × bütün analiz türleri, TR/EN, karanlık tema, 390 px) geliştirme sırasında Playwright ile koşuldu.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const kok = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(kok, p), 'utf8').replace(/\r\n/g, '\n');
let gec = 0, kal = 0;
const t = (ad, fn) => { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } };
const K = 'analiz/power/kaynak/';
const B = require(path.join(kok, K, 'birlestir.js'));
const R = JSON.parse(read('tests/fixtures/power-ref.json'));
/* motor + metin + grafik vm'de (DOM yok) */
const c = { console, Math, JSON, Array, Number, Object, Set, Map, isFinite, isNaN, Date, String, Error, RegExp, Infinity, NaN, TextEncoder, Buffer }; vm.createContext(c);
for (const f of ['../../ortak/tr-araclar.js', '../../ortak/marka.js', '../../sem/kaynak/sem-rapor.js', 'pw-dagilim.js', 'pw-motor.js', 'pw-kesin.js', 'pw-sem.js', 'pw-ek.js', 'pw-metin.js', 'pw-grafik.js']) vm.runInContext(read(K + f).replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, ''), c, { filename: f });
const J = (o) => JSON.parse(JSON.stringify(o));
const analiz = (id, tur, p) => { c.__a = [id, tur, p]; return J(vm.runInContext('PW.analiz(...__a)', c)); };
const goreli = (a, b) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-300);

/* --- A: yayın --- */
t('A1 analiz/power/index.html kaynaktan üretilmiş hâliyle birebir (değiştiysen: node analiz/power/kaynak/birlestir.js)', () => {
  assert.ok(read('analiz/power/index.html') === B.uret().replace(/\r\n/g, '\n'), 'analiz/power/index.html kaynaktan farklı');
});
t('A2 sıra: ortak dosyalar (tr-araclar, marka, SEM rapor yazıcısı) önce, sonra dağılımlar, motor, kesin testler (PW.TESTLER\'e ekler), metin, grafik, uygulama en son; klasördeki her .js listede', () => {
  assert.deepEqual(B.SIRA, ['../../ortak/tr-araclar.js', '../../ortak/marka.js', '../../sem/kaynak/sem-rapor.js', 'pw-dagilim.js', 'pw-motor.js', 'pw-kesin.js', 'pw-sem.js', 'pw-ek.js', 'pw-metin.js', 'pw-grafik.js', 'pw-app.js']);
  const js = fs.readdirSync(path.join(kok, K)).filter((f) => f.endsWith('.js') && f !== 'birlestir.js'); for (const f of js) assert.ok(B.SIRA.includes(f), f + ' SIRA dışında');
});
t('A3 yayın: /analiz/power → /analiz/power/, birleştirici yayına girmez; dış adres yalnız Google Fonts ve doi.org; ürün adı "Acadex Power"', () => {
  const v = JSON.parse(read('vercel.json')); assert.ok(v.redirects.some((r) => r.source === '/analiz/power' && r.destination === '/analiz/power/'));
  assert.match(read('.vercelignore'), /\/analiz\/power\/kaynak\/birlestir\.js/);
  const h = read('analiz/power/index.html'), url = [...h.matchAll(/https?:\/\/[^\s"'`)<]+/g)].map((m) => m[0]);
  for (const u of url) assert.ok(/^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|doi\.org)\b/.test(u) || /^https?:\/\/(schemas\.openxmlformats\.org|schemas\.microsoft\.com|purl\.org|www\.w3\.org)\//.test(u), 'beklenmeyen dış adres: ' + u);   /* XML ad alanları ağ isteği değildir */
  assert.match(h, /<title>Acadex Power/); assert.doesNotMatch(h, /<title>[^<]*G\*Power/);
  assert.doesNotMatch(h, /fetch\(|XMLHttpRequest|sendBeacon/, 'Power hiçbir şeyi sunucuya göndermez');
});

/* --- B: hesap --- */
t('B1 dağılımlar = scipy (merkezi olmayan t/χ²/F, t/χ²/normal tersleri) göreli 1e-10', () => {
  const D = R.dagilim, f = (e) => vm.runInContext(e, c); let en = 0; const y = (a, b, ad) => { const g = goreli(a, b); en = Math.max(en, g); assert.ok(g < 1e-10, `${ad}: ${a} ≠ ${b}`); };
  for (const [x, v, d, p, s] of D.nct) { y(f(`DAG.pnt(${x},${v},${d})`), p, 'pnt'); y(f(`DAG.snt(${x},${v},${d})`), s, 'snt'); }
  for (const [x, v, l, p, s] of D.ncx2) { y(f(`DAG.pnchisq(${x},${v},${l})`), p, 'pnchisq'); y(f(`DAG.snchisq(${x},${v},${l})`), s, 'snchisq'); }
  for (const [x, a, b, l, s] of D.ncf) y(f(`DAG.snf(${x},${a},${b},${l})`), s, 'snf');
  for (const [a, v, q] of D.qt) y(f(`DAG.qtUst(${a},${v})`), q, 'qtUst');
  for (const [p, q] of D.qn) y(f(`DAG.qnorm(${p})`), q, 'qnorm');
  for (const [a, v, u, l] of D.qc) { y(f(`DAG.qchisqUst(${a},${v})`), u, 'qchisqUst'); y(f(`DAG.qchisqAlt(${a},${v})`), l, 'qchisqAlt'); }
});
t('B2 55 testin güç işlevi (ofsetli koşulsuz hariç; Monte Carlo aracılık F1\'de) = bağımsız referans (287 rastgele durum; kesin testler scipy binom/fisher_exact/barnard_exact ve mpmath ₂F₁ tümlevi, lojistik/Poisson quad; F ailesinde üç tekrarlı ölçüm tanımı, ε < 1, Pillai V: α .01/.05/.10, tek/iki kuyruk, eşit olmayan gruplar, dört A.R.E.) göreli 1e-9', () => {
  const ids = new Set(); for (const v of R.vaka) { ids.add(v.id); const r = analiz(v.id, 'posthoc', v.p); assert.ok(!r.hata, v.id + ': ' + JSON.stringify(r.hata)); assert.ok(goreli(r.guc, v.guc) < 1e-9 || Math.abs(r.guc - v.guc) < 1e-12, `${v.id} ${JSON.stringify(v.p)}: ${r.guc} ≠ ${v.guc}`); }
  assert.equal(ids.size, 53, 'ofsetli koşulsuz ve Monte Carlo aracılık dışında her test referansta'); assert.equal(J(vm.runInContext('PW.TESTLER.map((x) => x.id)', c)).length, 55);
});
t('B3 G*Power yayımlanmış örnekleri birebir (kesin: korelasyon 1928, rastgele model 153/.662627, binom .411449, McNemar 5 iki yönlü değer; lojistik kritik z 3.454879, Poisson 697/655; tetrakorik ±1; F: tek yönlü ANOVA 390 ve uzlaşma .159194, özel etkiler 2283, R² .673586, R² artışı 242, iki varyans 148/295, tekrarlı ölçümler ve Pillai V; iki grup 105/105, nokta çift serili 164, eğim 262 ve .238969, iki eğim 163/256, tek katsayı .838477/.906347, bağımlı r 1663 ve 408)', () => {
  for (const g of R.gpower) { const r = analiz(g.id, g.tur, g.p), tol = g.tol || 5e-7, ad = `${g.id} (${g.kaynak})`;
    if (g.n1 !== undefined) { assert.equal(r.n1, g.n1, ad + ' n1'); assert.equal(r.n2, g.n2, ad + ' n2'); }
    if (g.N !== undefined) assert.ok(Math.abs(r.N - g.N) <= (g.Ntol || 0), `${ad} N ${r.N} ≠ ${g.N}`);
    if (g.gercekAlfa !== undefined) assert.ok(Math.abs(r.gercekAlfa - g.gercekAlfa) < (g.tol || 5e-7), `${ad} gerçek α ${r.gercekAlfa}`);
    if (g.guc !== undefined) assert.ok(Math.abs(r.guc - g.guc) < tol, `${ad} güç ${r.guc} ≠ ${g.guc}`);
    if (g.ncp !== undefined) assert.ok(Math.abs(r.ncp - g.ncp) < (g.tol ? 1e-3 : 5e-6), `${ad} δ ${r.ncp} ≠ ${g.ncp}`);
    if (g.kritik !== undefined) assert.ok(Math.abs(Math.abs(r.kritik[r.kritik.length - 1]) - g.kritik) < (g.tol || 5e-7), `${ad} kritik ${r.kritik}`);
    if (g.alfa !== undefined) assert.ok(Math.abs(r.alfa - g.alfa) < 5e-7, `${ad} α ${r.alfa} ≠ ${g.alfa}`);
    if (g.df !== undefined) assert.equal(r.df[0], g.df, ad + ' df'); }
});
t('B4 çözücü: a priori (G*Power yuvarlaması: n1 gerçel çözülür, n1 = ⌈n1*⌉, n2 = ⌈r·n1*⌉), duyarlılık 1e-8, ölçüt ve uzlaşma α 1e-9 = scipy brentq', () => {
  for (const z of R.coz) { const r = analiz(z.id, z.tur, z.p), ad = `${z.id} ${z.tur}`; assert.ok(!r.hata, ad + JSON.stringify(r.hata));
    if (z.tur === 'apriori') { if (z.n1 !== undefined) { assert.equal(r.n1, z.n1, ad); assert.equal(r.n2, z.n2, ad); } else assert.equal(r.N, z.N, ad); assert.ok(r.guc >= z.p.hedef); }
    if (z.tur === 'duyarlilik') assert.ok(Math.abs(r.etki - z.etki) < 1e-8, `${ad}: ${r.etki} ≠ ${z.etki}`);
    if (z.tur === 'olcut' || z.tur === 'uzlasma') assert.ok(goreli(r.alfa, z.alfa) < 1e-9, `${ad}: ${r.alfa} ≠ ${z.alfa}`); }
  /* tutarlılık: a priori N'den bir eksik hedefin altında kalır; duyarlılık sonucu post hoc'ta hedef gücü verir */
  const a = analiz('t_bag', 'apriori', { dz: 0.3, alfa: 0.05, hedef: 0.9, kuyruk: 2 }), b = analiz('t_bag', 'posthoc', { dz: 0.3, alfa: 0.05, kuyruk: 2, N: a.N - 1 }); assert.ok(b.guc < 0.9 && a.guc >= 0.9);
  const d = analiz('k_uyum', 'duyarlilik', { alfa: 0.05, hedef: 0.8, N: 200, sd: 3 }), e = analiz('k_uyum', 'posthoc', { alfa: 0.05, N: 200, sd: 3, w: d.etki }); assert.ok(Math.abs(e.guc - 0.8) < 1e-9);
  const u = analiz('t_bagimsiz', 'uzlasma', { d: 0.5, q: 4, kuyruk: 2, n1: 30, n2: 30 }); assert.ok(Math.abs(u.beta / u.alfa - 4) < 1e-8);
});
t('B5 girdi denetimi: etki 0, α ≥ 1, N çok küçük, olanaksız korelasyonlar, |b·σx/σy| ≥ 1 → anlaşılır hata (TR + EN)', () => {
  const H = (id, tur, p) => { const r = analiz(id, tur, p); assert.ok(r.hata && r.hata.tr && r.hata.en, `${id} hata vermedi`); return r.hata.tr; };
  assert.match(H('t_bagimsiz', 'apriori', { d: 0, alfa: 0.05, hedef: 0.8, kuyruk: 2, oran: 1 }), /0 olamaz/);
  assert.match(H('t_ort1', 'posthoc', { d: 0.5, alfa: 1.2, kuyruk: 2, N: 20 }), /α/);
  assert.match(H('t_regk', 'posthoc', { f2: 0.1, p: 5, alfa: 0.05, kuyruk: 2, N: 6 }), /en az 7/);
  assert.match(H('z_rbag', 'posthoc', { rac: 0.9, rab: -0.9, rbc: 0.9, alfa: 0.05, kuyruk: 2, N: 100 }), /pozitif tanımlı/);
  assert.match(H('t_egim1', 'posthoc', { b: 3, b0: 0, sx: 1, sy: 1, alfa: 0.05, kuyruk: 2, N: 50 }), /< 1/);
  assert.match(H('t_bagimsiz', 'duyarlilik', { alfa: 0.05, hedef: 0.01, kuyruk: 2, n1: 20, n2: 20 }), /α/);
});

/* --- C: metin ve grafik --- */
t('C1 APA paragrafı: sayılar sonuçla aynı (N, n1/n2, güç, α, etki), İngilizcede Türkçe harf yok, "G*Power" adı italik işaretine dönüşmez, post hoc uyarısı', () => {
  const r = analiz('t_bagimsiz', 'apriori', { d: 0.5, alfa: 0.05, hedef: 0.95, kuyruk: 2, oran: 1 }); c.__r = r;
  const tr = vm.runInContext("METIN.paragraf(__r, 'tr')", c), en = vm.runInContext("METIN.paragraf(__r, 'en')", c);
  for (const m of [tr, en]) { assert.match(m, /\*N\* = 210 \(\*n\*₁ = 105, \*n\*₂ = 105\)/); assert.match(m, /\*d\* = 0\.50/); assert.match(m, /α = \.05/); assert.match(m, /\.950/); assert.match(m, /G\*Power/); }
  assert.doesNotMatch(en, /[çğıöşüÇĞİÖŞÜ]/);
  assert.equal(vm.runInContext("['.954', '.950', '.05', '.046', '100', '.13'].map(METIN.ek).join(' ')", c), "'tür 'dir 'tir 'dır 'dür 'tür", 'Türkçe ek uyumu (sayı okunuşu)'); assert.equal(vm.runInContext("METIN.html(METIN.paragraf(__r, 'tr'), (s) => s)", c).includes('G*Power'), true);
  assert.doesNotMatch(vm.runInContext("METIN.html(METIN.paragraf(__r, 'tr'), (s) => s)", c), /G<i>/);
  c.__p = analiz('t_bagimsiz', 'posthoc', { d: 0.5, alfa: 0.05, kuyruk: 2, n1: 50, n2: 50 }); assert.match(vm.runInContext("METIN.uyarilar(__p, 'tr').join(' ')", c), /Hoenig ve Heisey/); assert.match(vm.runInContext("METIN.kaynaklar(__p).join(' ')", c), /10\.1198\/000313001300339897/);
  for (const v of R.vaka.slice(0, 30)) { c.__v = analiz(v.id, 'posthoc', v.p); const e = vm.runInContext("METIN.paragraf(__v, 'en') + METIN.uyarilar(__v, 'en').join(' ')", c); assert.doesNotMatch(e, /[çğıöşüÇĞİÖŞÜ]/, v.id); assert.doesNotMatch(e, /undefined|NaN/, v.id); }
});
t('C2 her test × her analiz türü varsayılan girdilerle çözülür; protokol ve iki grafik üretilir (undefined/NaN yok)', () => {
  const T = J(vm.runInContext('PW.TESTLER.map((x) => ({ id: x.id, tur: PW.turler(x), orn: x.orn }))', c));
  for (const x of T) for (const tur of x.tur) { const p = { alfa: 0.05, hedef: 0.8, q: 1 }; if (tur !== 'apriori') { if (x.orn === 'iki') Object.assign(p, { n1: 60, n2: 60 }); else if (x.orn) p.N = 300; }
    const r = analiz(x.id, tur, p); assert.ok(!r.hata, `${x.id} ${tur}: ${JSON.stringify(r.hata)}`); c.__r = r;
    const s = vm.runInContext("JSON.stringify(METIN.protokol(__r, 'tr')) + METIN.paragraf(__r, 'tr') + (__r.dag ? GRAF.dagilimSvg(__r.dag, 'tr') : '') + GRAF.egriSvg(__r, 'tr')", c);
    assert.doesNotMatch(s, /undefined|NaN/, `${x.id} ${tur}`); if (r.dag || vm.runInContext('PW.testBul(__r.test).egriNokta', c) !== 0) assert.match(s, /<svg/, `${x.id} ${tur} grafik`); }
});
t('C3 uygulama: menüde doğrulama penceresi, G*Power örnekleri tarayıcıda yeniden hesaplanır; protokol localStorage\'da, sunucu çağrısı yok', () => {
  const a = read(K + 'pw-app.js'); assert.match(a, /\['Doğrulama \(G\*Power örnekleri\)', dogrulama\]/); assert.match(a, /localStorage\.setItem\('acadexPower\.durum'/); assert.match(a, /e\.key === 'Enter'/);
  const D = [...a.matchAll(/\['(\w+)', '(\w+)', (\{[^}]+\}), '(N|guc)', ([\d.]+), '/g)]; assert.ok(D.length >= 9);
  for (const [, id, tur, p, k, bek] of D) { const r = analiz(id, tur, vm.runInContext('(' + p + ')', c)); assert.ok(k === 'N' ? r.N === +bek : Math.abs(r.guc - +bek) < 5e-7, `${id} ${tur}`); }
});

/* --- D: G*Power kapsamı (her faz sonunda tests/fixtures/power-kapsam.json güncellenir) --- */
t('D1 G*Power kapsamı: tamamlanan her maddenin kanıtı kodda (test kimliği / analiz türü / işlev); yüzde basılır', () => {
  const Kp = JSON.parse(read('tests/fixtures/power-kapsam.json')), ids = new Set(J(vm.runInContext('PW.TESTLER.map((x) => x.id)', c))), kod = read(K + 'pw-app.js') + read(K + 'pw-grafik.js') + read(K + 'pw-motor.js') + read(K + 'pw-ek.js');
  for (const m of Kp.madde) { if (!m.durum) continue; const [tur, deger] = m.kanit.split(':'); if (tur === 'test') assert.ok(ids.has(deger), m.id); else if (tur === 'tur') assert.ok(J(vm.runInContext('Object.keys(PW.TUR)', c)).includes(deger), m.id); else assert.ok(kod.includes(deger), m.id); assert.ok(m.faz <= Kp.guncel_faz || m.durum < 1, m.id + ' fazı ileride ama tamam görünüyor'); }
  for (const id of ids) assert.ok(Kp.madde.some((m) => m.kanit === 'test:' + id && m.durum === 1) || (Kp.ekler || []).some((m) => m.kanit === 'test:' + id && m.durum === 1), id + ' kapsam listesinde yok');
  const tw = Kp.madde.reduce((a, m) => a + m.agirlik, 0), dw = Kp.madde.reduce((a, m) => a + m.agirlik * m.durum, 0);
  console.log(`    G*Power kapsamı (Faz ${Kp.guncel_faz}): ağırlıklı %${(100 * dw / tw).toFixed(1)}, madde sayısı %${(100 * Kp.madde.reduce((a, m) => a + m.durum, 0) / Kp.madde.length).toFixed(1)} (${Kp.madde.length} madde)`);
});

/* --- E: Faz 4 araçları --- */
t('E1 etki büyüklüğü hesaplayıcıları = bağımsız formüller (38 yöntem/durum: d, dz, r, f, f², w, q, f²(V), Mahalanobis Δ, varyans oranı, g, OR, p, Exp(β₁), ρ²) 1e-6; Faul ve ark. (2007) Hotelling Δ = .380', () => {
  for (const b of R.belirle) { c.__b = b; const v = vm.runInContext('PWEK.belirle(__b.an, __b.y, __b.g).deger', c); assert.ok(Math.abs(v - b.deger) < 1e-6, `${b.an}/${b.y}: ${v} ≠ ${b.deger}`); }
  assert.ok(Math.abs(R.belirle.find((b) => b.an === 'D').deger - 0.380) < 5e-4); assert.equal(R.belirle.length >= 38, true);
  /* her test için hesaplayıcı ya yok ya da var olan bir anahtar; her yöntemin varsayılan girdileri sonuç verir */
  const an = J(vm.runInContext('PW.TESTLER.map((T) => PWEK.hesaplayici(T))', c)); assert.ok(an.filter(Boolean).length >= 35, 'çoğu testte hesaplayıcı');
  assert.equal(vm.runInContext("Object.entries(PWEK.BELIRLE).every(([k, Y]) => Y.every((y) => { const g = {}; y.girdi.forEach((x) => (g[x.k] = x.v)); return Number.isFinite(PWEK.belirle(k, y.id, g).deger); }))", c), true);
  assert.throws(() => vm.runInContext("PWEK.belirle('w', 'oran', { p0: '0.5, 0.5', p1: '0.7, 0.2' })", c), /toplamı 1/);
});
t('E2 X-Y grafiği: güç~N eğrisi post hoc ile, N~etki a priori ile aynı; seriler ayrı parametre değerleri; hesap makinesi = scipy (12 işlev) 1e-9', () => {
  c.__o = { y: 'guc', x: { k: 'N', bas: 20, son: 200, adim: 30 }, seri: { k: 'etki', degerler: [0.3, 0.5] } }; const X = J(vm.runInContext("PWEK.xy('t_bag', { dz: 0.5, kuyruk: 2, alfa: 0.05 }, __o)", c));
  assert.deepEqual(X.x, [20, 50, 80, 110, 140, 170, 200]); assert.equal(X.seriler.length, 2); X.x.forEach((N, i) => { assert.ok(Math.abs(X.seriler[1].y[i] - analiz('t_bag', 'posthoc', { dz: 0.5, kuyruk: 2, alfa: 0.05, N }).guc) < 1e-12); });
  c.__o = { y: 'N', x: { k: 'etki', bas: 0.3, son: 0.6, adim: 0.1 }, seri: { k: '' } }; const Y = J(vm.runInContext("PWEK.xy('t_bagimsiz', { kuyruk: 2, alfa: 0.05, hedef: 0.8, oran: 1 }, __o)", c));
  Y.x.forEach((d, i) => assert.equal(Y.seriler[0].y[i], analiz('t_bagimsiz', 'apriori', { d, kuyruk: 2, alfa: 0.05, hedef: 0.8, oran: 1 }).N));
  c.__s = Y; c.__s.o = { y: 'N', x: { k: 'etki' } }; c.__s.yAd = 'N'; c.__s.xAd = 'd'; c.__s.sAd = ''; assert.match(vm.runInContext("GRAF.xySvg(__s, 'tr')", c), /<svg[\s\S]*<path d="M/);
  for (const [d, i, x, a, bek] of R.hesap) { c.__h = [d, i, x, a]; const v = vm.runInContext('PWEK.hesapla(...__h)', c); assert.ok(Math.abs(v - bek) <= 1e-9 * Math.max(1, Math.abs(bek)), `${d}/${i}: ${v} ≠ ${bek}`); }
});
t('E3 test seçimi: her öneri var olan bir test; proje dosyası gidiş-dönüş (.acxpow) girdileri ve protokolü korur, bozuk dosyayı reddeder', () => {
  const O = J(vm.runInContext('PWEK.ONERI', c)), ids = new Set(J(vm.runInContext('PW.TESTLER.map((x) => x.id)', c))); for (const [k, l] of Object.entries(O)) for (const id of l) assert.ok(ids.has(id), k + ' → ' + id);
  assert.ok(new Set(Object.values(O).flat()).size >= 30, 'önerilerin çoğu farklı test');
  c.__S = { test: 'f_rm_ic', tur: 'apriori', dil: 'en', giris: { f_rm_ic: { f: 0.3, mod: 'spss' }, yok_test: { a: 1 } }, protokol: [{ test: 't_bag', tur: 'posthoc', girdi: { dz: 0.5 }, sonuc: { guc: 0.9 } }, { test: 'yok', tur: 'x' }] };
  const P = J(vm.runInContext('PWEK.projeOku(PWEK.projeYaz(__S))', c)); assert.equal(P.test, 'f_rm_ic'); assert.equal(P.dil, 'en'); assert.equal(P.giris.f_rm_ic.mod, 'spss'); assert.ok(!P.giris.yok_test); assert.equal(P.protokol.length, 1);
  assert.throws(() => vm.runInContext("PWEK.projeOku('{\"tur\":\"baska\"}')", c), /Acadex Power proje/); assert.throws(() => vm.runInContext("PWEK.projeOku('bozuk')", c), /JSON/);
});
t('E4 Word ve Excel: Acadex Power markası (MARKA.MOD.power B45309, kendi logosu), APA tablo + paragraf + kaynakça; geçerli ZIP; diğer modüllerin renkleri değişmedi', () => {
  assert.deepEqual(J(vm.runInContext("['stat', 'sem', 'pls', 'power'].map((m) => MARKA.MOD[m].renk)", c)), ['0E7490', '6D28D9', '4D7C0F', 'B45309']);
  assert.notEqual(vm.runInContext("Buffer.from(MARKA.logo('power')).toString('base64')", c), vm.runInContext("Buffer.from(MARKA.logo('stat')).toString('base64')", c));
  c.__r = analiz('t_bagimsiz', 'apriori', { d: 0.5, alfa: 0.05, hedef: 0.95, kuyruk: 2, oran: 1 });
  const zip = vm.runInContext(`(() => { const P = [{ tur: 'baslik', metin: 'Güç analizi raporu' }, { tur: 'altbaslik', metin: 'Test' }, { tur: 'paragraf', metin: METIN.paragraf(__r, 'tr') }, { tur: 'tablo', baslik: 'Girdi', bas: ['Parametre', 'Değer'], satirlar: METIN.protokol(__r, 'tr').girdi, not: '' }, ...METIN.kaynaklar(__r).map((k) => ({ tur: 'paragraf', metin: k, ham: true }))]; return RAPOR.docx(P, { baslik: 'Acadex Power raporu', dil: 'tr', markaMod: 'power', zaman: new Date(0) }); })()`, c);
  const b = Buffer.from(zip); assert.equal(b.readUInt32LE(0), 0x04034b50, 'ZIP imzası'); const m = b.toString('latin1'); assert.ok(m.includes('word/document.xml')); assert.ok(m.includes('Acadex Power'), 'kapakta modül adı');
  const x = Buffer.from(vm.runInContext("MARKA.xlsx('power', { baslik: 'Acadex Power protokolü', dil: 'tr', zaman: new Date(0) }, [{ baslik: '1. t', parcalar: [{ tur: 'tablo', baslik: 'Çıktı', bas: ['Çıktı', 'Değer'], satirlar: METIN.protokol(__r, 'tr').cikti, not: '' }] }])", c)); assert.equal(x.readUInt32LE(0), 0x04034b50); assert.ok(x.toString('latin1').includes('xl/worksheets/'));
  const a = read(K + 'pw-app.js'); for (const k of ['wordRapor(false)', 'wordRapor(true)', 'excelRapor', 'projeKaydet', 'projeAc', 'xyDiyalog', 'hesapDiyalog', 'secimDiyalog', 'belirleDiyalog', "markaMod: 'power'"]) assert.ok(a.includes(k), k);
});

/* --- F: Faz 5 Acadex ekleri --- */
t('F1 Monte Carlo aracılık = bağımsız numpy benzetimi (4 durum, 4000 tekrar) Monte Carlo hatası içinde (|fark| < 3,5·S.H.); aynı tohum → aynı sonuç; Fritz ve MacKinnon (2007) ortak anlamlılık örneklemlerinde güç ≈ .80', () => {
  for (const m of R.mc) { const r = analiz('mc_aracilik', 'posthoc', Object.assign({ R: 4000, tohum: 3 }, m.p)), se = Math.sqrt((m.guc * (1 - m.guc)) / 4000) * Math.SQRT2; assert.ok(Math.abs(r.guc - m.guc) < 3.5 * se, `${JSON.stringify(m.p)}: ${r.guc} ≠ ${m.guc}`); }
  const a = analiz('mc_aracilik', 'posthoc', { a: 0.26, b: 0.26, c: 0, yontem: 'mcci', R: 500, tohum: 9, N: 100, alfa: 0.05 }), b = analiz('mc_aracilik', 'posthoc', { a: 0.26, b: 0.26, c: 0, yontem: 'mcci', R: 500, tohum: 9, N: 100, alfa: 0.05 }); assert.equal(a.guc, b.guc);
  for (const [x, N] of [[0.14, 530], [0.39, 75], [0.59, 36]]) { const r = analiz('mc_aracilik', 'posthoc', { a: x, b: x, c: 0, yontem: 'ortak', R: 4000, tohum: 1, N, alfa: 0.05 }); assert.ok(r.guc > 0.77 && r.guc < 0.9, `F&M ${x}: ${r.guc}`); }
});
t('F2 SEM RMSEA gücü MacCallum ve ark. (1996) Tablo 4 ile aynı (B3); düzeltmeler: kayıp + desen etkisi (Kish), Bonferroni/Šidák α; etki büyüklüğü dönüştürücü bağımsız formüllerle', () => {
  const D1 = J(vm.runInContext("PWEK.duzelt({ N: 100 }, { kayip: 0.2, kume: 10, icc: 0.05 })", c)); assert.equal(D1.N, Math.ceil((100 * 1.45) / 0.8)); assert.ok(Math.abs(D1.DE - 1.45) < 1e-12); assert.equal(D1.kume.kumeSay, Math.ceil(D1.N / 10));
  const D2 = J(vm.runInContext("PWEK.duzelt({ n1: 105, n2: 105, N: 210 }, { kayip: 0.1 })", c)); assert.deepEqual([D2.n1, D2.n2, D2.N], [117, 117, 234]);
  assert.ok(Math.abs(vm.runInContext("PWEK.alfaDuz(0.05, 3, 'bonferroni')", c) - 0.05 / 3) < 1e-15); assert.ok(Math.abs(vm.runInContext("PWEK.alfaDuz(0.05, 3, 'sidak')", c) - (1 - Math.pow(0.95, 1 / 3))) < 1e-15);
  const o = J(vm.runInContext("PWEK.donustur('t', { t: 2.4, n1: 30, n2: 30 })", c)), d = 2.4 * Math.sqrt(1 / 30 + 1 / 30), r = d / Math.sqrt(d * d + 4); assert.ok(Math.abs(o.d - d) < 1e-12); assert.ok(Math.abs(o.r - r) < 1e-12); assert.ok(Math.abs(o.g - d * (1 - 3 / (4 * 58 - 1))) < 1e-12); assert.ok(Math.abs(o.OR - Math.exp((d * Math.PI) / Math.sqrt(3))) < 1e-9); assert.ok(Math.abs(o.f - d / 2) < 1e-12);
  const F = J(vm.runInContext("PWEK.donustur('F', { F: 5, df1: 2, df2: 60 })", c)); assert.ok(Math.abs(F.eta2 - 10 / 70) < 1e-12); assert.ok(F.d === undefined);
  const R2 = J(vm.runInContext("PWEK.donustur('r', { r: 0.3 })", c)); assert.ok(Math.abs(R2.d - 0.6 / Math.sqrt(0.91)) < 1e-12);
  /* paragraf: α düzeltmesi ve örneklem düzeltmesi cümleleri */ c.__r = Object.assign(analiz('t_bagimsiz', 'apriori', { d: 0.5, alfa: 0.05 / 3, hedef: 0.8, kuyruk: 2, oran: 1 }), { alfaDuz: { k: 3, yontem: 'bonferroni', alfa0: 0.05 } }); c.__r.ornekDuz = J(vm.runInContext('PWEK.duzelt(__r, { kayip: 0.2 })', c));
  const m = vm.runInContext("METIN.paragraf(__r, 'tr')", c); assert.match(m, /3 testte aile boyu hata/); assert.match(m, /%20 kayıp/); assert.match(m, new RegExp(`N\\* = ${c.__r.ornekDuz.N}`));
});
t('F3 Acadex ekleri arayüzde: SEM/aracılık/PLS/TOST ailesi, dönüştürücü, düzeltme alanları; paragraflarda doğru yöntem ve kaynak', () => {
  const a = read(K + 'pw-app.js'); for (const k of ['donusturDiyalog', "data-g=\"aY\"", "alan('kayip'", "alan('icc'", 'PWEK.duzelt(r', 'r.alfaDuz = alfaDuz']) assert.ok(a.includes(k), k);
  for (const [id, tur, p, re] of [['sem_rmsea', 'apriori', { ea: 0.08, e0: 0.05, df: 40, alfa: 0.05, hedef: 0.8 }, /MacCallum, Browne ve Sugawara.*yakın uyum/], ['mc_aracilik', 'posthoc', { a: 0.39, b: 0.39, c: 0, yontem: 'ortak', R: 500, tohum: 1, N: 75, alfa: 0.05 }, /Monte Carlo benzetimiyle.*ortak anlamlılık/], ['pls_kok', 'apriori', { pmin: 0.2, kuyruk: 1, alfa: 0.05, hedef: 0.8 }, /ters karekök/], ['t_tost2', 'apriori', { sinir: 0.5, d: 0, oran: 1, alfa: 0.05, hedef: 0.8 }, /Eşdeğerlik sınırları ±0\.50/]]) {
    c.__r = analiz(id, tur, p); const m = vm.runInContext("METIN.paragraf(__r, 'tr') + METIN.kaynaklar(__r).join(' ')", c), en = vm.runInContext("METIN.paragraf(__r, 'en') + METIN.uyarilar(__r, 'en').join(' ')", c); assert.match(m, re, id); assert.doesNotMatch(en, /[çğıöşüÇĞİÖŞÜ]/, id); }
});

console.log(`\n${gec} geçti, ${kal} kaldı`);
process.exitCode = kal ? 1 : 0;
