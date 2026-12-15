/* ==========================================================================
   ACADEX — #95 İş paketi A: satır içi atıf ↔ kaynak kimliği ↔ kaynakça bütünlüğü (tests/sunum-95-kaynak.js)  (08.12.2026)

   Canlı v94 Rönesans: 7 web kaynağı okundu, kaynakçada 6; asetat 4/6/7'de karşılıksız [7].
   Kök neden (kod yolu kanıtlandı, canlı ham yanıt YOK): model satır içi [n]'yi sunucu KAYNAK KİMLİĞİYLE yazar
   ("[${s.id}] başlık" ile beslenir); kaynakça yalnız s.src'den kurulur (sunucu `used`, istemci budaması); istemci cite()
   satır içi numarayı ham bırakıyordu. s.src'de olmayan kimlik kaynakçadan düşüyor, metindeki [7] yetim kalıyordu.
   Codex karşı örneği: altı kaynak, s.src=[1], "İddia [1, 7]." → "İddia [1, 7]. [1]".

   K1–K3 sunucu atifUzlastir (saf dilim), K4–K8 istemci atifSrcKat + budama + cite (saf dilim), M mutasyonlar.
   Fixture'lar canlı olaydan YENİDEN KURULMUŞ karşı örneklerdir; canlı replay değildir.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const ink = readSource('js/acadex-ink.js');
const SRV = readSource('supabase/functions/sunum-research/index.ts');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const arr = (x) => (Array.isArray(x) ? x : []);

const srvKur = (src) => { const d = cut(src, '/* #95 A1: satır içi atıf kümesi', 'const cleanCite = ');
  const js = ts.transpileModule(d, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  return new Function(js + '\nreturn atifUzlastir;')(); };
const istKur = (src) => { const d = cut(src, '  /* #95 A1 (canlı Rönesans [7])', '  /* araştırma hatasının türü');
  const satir1 = (a) => { const i = src.indexOf(a); assert.ok(i >= 0, 'satır yok: ' + a); return src.slice(i, src.indexOf('\n', i)); }, bv = satir1('  var bvK = ') + '\n' + satir1('  var bvKat = ');      /* v1.0 içerik korunumu: ekKur nesne metnini katlar */
  return new Function('arr', 'curLang', bv + '\n' + d + '\nreturn { atifSrcKat: atifSrcKat, cite: cite };')(arr, () => 'tr'); };
const uz = srvKur(SRV), I = istKur(ink);
const kaynak = (ids) => ids.map((id) => ({ id, title: 'K' + id, url: 'https://ornek.org/' + id }));
/* fromResearch zinciri: atifSrcKat → (kaynakça budaması, 20177. satırın kopyası) → cite */
const zincir = (I0, out, srcs, ust) => { I0.atifSrcKat(out, srcs, ust); const kul = {}; out.forEach((s) => arr(s.src).forEach((id) => { kul[id] = 1; }));
  const s2 = srcs.filter((x) => kul[x.id]); const say = I0.cite(out, s2, ust); return { srcs: s2, say }; };

/* ---------- sunucu ---------- */
test('K1 sunucu: s.src dışındaki geçerli satır içi kimlik s.src\'ye katılır, metin değişmez (Rönesans [7])', () => {
  const sl = [{ bullets: ['Ortaçağ teosentrizminden uzaklaşıldı [1, 7].'], notes: 'Hümanizm [2].', src: [1] }];
  const r = uz(sl, [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(sl[0].src.sort(), [1, 2, 7]); assert.equal(sl[0].bullets[0], 'Ortaçağ teosentrizminden uzaklaşıldı [1, 7].'); assert.equal(r.bag, 2); assert.equal(r.yetim, 0);
  const used = new Set(); sl.forEach((s) => s.src.forEach((x) => used.add(x))); assert.ok(used.has(7), 'kaynakça 7\'yi içerir');
});
test('K2 sunucu: modelin görmediği kimlik (budanmış 5) kümeden çıkar; tek başınaysa küme silinir', () => {
  const sl = [{ bullets: ['Vasari 1550 [1, 5].', 'Kuzey etkisi [5].'], notes: '', table: { rows: [['Floransa [5]', '1400']] }, src: [1] }];
  const r = uz(sl, [1, 2, 3, 4, 6, 7]);
  assert.equal(sl[0].bullets[0], 'Vasari 1550 [1].'); assert.equal(sl[0].bullets[1], 'Kuzey etkisi.'); assert.equal(sl[0].table.rows[0][0], 'Floransa'); assert.equal(r.yetim, 3);
});
test('K3 sunucu: aralık dışı köşeli ayraç atıf sayılmaz ([0, 1] aralığı, [1, 10] ust 7) ve değişmeyen metin normalize edilmez', () => {
  const sl = [{ bullets: ['Olasılık [0, 1] aralığındadır.', 'Ölçek [1, 10] arası .'], src: [] }];
  const r = uz(sl, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(sl[0].bullets[0], 'Olasılık [0, 1] aralığındadır.'); assert.equal(sl[0].bullets[1], 'Ölçek [1, 10] arası .'); assert.equal(r.bag + r.yetim, 0); assert.deepEqual(sl[0].src, []);
});

/* ---------- istemci ---------- */
test('K4 istemci (Codex karşı örneği): altı kaynak, s.src=[1], "İddia [1, 7]." → "İddia. [1]" (karşılıksız 7 yok, çift etiket yok)', () => {
  const out = [{ k: 'list', t: 'A', b: ['İddia [1, 7].'], src: [1] }];
  const z = zincir(I, out, kaynak([1, 2, 3, 4, 5, 6]), 7);
  assert.equal(out[0].b[0], 'İddia. [1]', 'alt küme etiketi #88-T kuralıyla tek etikete katılır'); assert.equal(z.say.yetim, 1);
  assert.ok(!/\[7\]|\[1, 7\]/.test(out[0].b.join(' ')));
});
test('K5 istemci: kimlikler ardışık değil (5 budanmış) → satır içi kimlik basım numarasına çevrilir; s.src\'de olmayan geçerli kimlik kaynakçadan düşmez', () => {
  const out = [{ k: 'list', t: 'A', b: ['Vasari 1550 yılında yazdı [7].', 'Floransa merkezdi [1].'], src: [1] }, { k: 'list', t: 'B', b: ['Venedik [6].'], src: [6] }];
  const z = zincir(I, out, kaynak([1, 2, 3, 4, 6, 7]), 7);
  assert.deepEqual(z.srcs.map((x) => x.id), [1, 6, 7], '7 kaynakçada kalır');
  assert.match(out[0].b[0], /^Vasari 1550 yılında yazdı\. \[1, 3\]$/); assert.equal(out[1].b[0], 'Venedik. [2]');
  const yazilan = out.flatMap((s) => s.b).join(' ').match(/\[(\d+(?:, \d+)*)\]/g).flatMap((m) => m.slice(1, -1).split(', ').map(Number));
  assert.ok(yazilan.every((n) => n >= 1 && n <= z.srcs.length), 'her görünür numaranın kaynakçada karşılığı var: ' + yazilan.join(','));
});
test('K6 istemci: not ve tablo hücresi atıfları da eşlenir', () => {
  const out = [{ k: 'table', t: 'T', b: ['Özet'], data: { headers: ['Şehir', 'Yıl'], rows: [['Floransa [7]', '1400']] }, notes: 'Bkz. [7] ve [9].', src: [] }];
  zincir(I, out, kaynak([1, 7]), 9);
  assert.equal(out[0].data.rows[0][0], 'Floransa [1]', 'budamadan sonra tek kaynak: 7 → 1'); assert.equal(out[0].notes, 'Bkz. [1] ve.');
});
test('K7 istemci: önceki doğru davranış korunur: maddenin sonundaki alt küme etiketi tek etikete katılır (#88-T)', () => {
  const out = [{ k: 'list', t: 'A', b: ['Kurulu güç 19,6 GW [1, 2].'], src: [1, 2] }];
  zincir(I, out, kaynak([1, 2]), 2);
  assert.equal(out[0].b[0], 'Kurulu güç 19,6 GW. [1, 2]');
});
test('K8 istemci: aralık dışı ayraç ([0, 1]) ve kaynakça asetatı değişmez', () => {
  const out = [{ k: 'list', t: 'A', b: ['Olasılık [0, 1] aralığında.'], src: [] }, { k: 'refs', t: 'Kaynakça', b: ['[1] K1'] }];
  zincir(I, out, kaynak([1]), 1);
  assert.equal(out[0].b[0], 'Olasılık [0, 1] aralığında.'); assert.equal(out[1].b[0], '[1] K1');
});
/* #96-K (gerçek makale kabulü 12.12.2026): belge yolunda kaynakça yok (sources: []); modelin tablo asetatına yazdığı ek maddeler ne asetatta ne notta kalıyordu */
test('K8b (#96-K) atıfsız tablo asetatında da ek yorum kaybolmaz: tek açıklama satırı asetatta, uyarısız öteki maddeler konuşmacı notunda; uyarılı madde nota taşınmaz; atıflı tabloda eski #85 davranışı aynı; liste asetatı değişmez', () => {
  const tablo = (ek) => Object.assign({ t: 'Design choices', k: 'table', b: ['Measurement tool bias: tests reported higher effects.', 'Sample size balance: medium samples yielded the highest estimates.', 'Optimal duration window: medium-term interventions outperformed.'], notes: 'Methodological characteristics shape reported effect sizes.', data: { headers: ['a'], rows: [['1']] }, src: [], warnI: [], pv: [[], [], []] }, ek || {});
  const liste = { t: 'L', k: 'list', b: ['bir', 'iki', 'üç'], notes: 'n', src: [] };
  { const out = [tablo(), liste]; I.cite(out, [], 0);
    /* v1.0 içerik korunumu: nesnenin söylemediği doğrulanmış maddeler artık görünür ek maddedir (s.data.ek), nota gitmez */
    assert.deepEqual(out[0].b, ['Measurement tool bias: tests reported higher effects.']); assert.deepEqual(out[0].data.ek, ['Sample size balance: medium samples yielded the highest estimates.', 'Optimal duration window: medium-term interventions outperformed.']); assert.equal(out[0].notes, 'Methodological characteristics shape reported effect sizes.');
    assert.deepEqual(out[1].b, ['bir', 'iki', 'üç']); assert.equal(out[1].notes, 'n'); }
  { const out = [tablo({ warnI: [1] })]; I.cite(out, [], 0); assert.ok(!/Sample size balance/.test(out[0].notes) && !/Sample size balance/.test(JSON.stringify(out[0].data.ek)), 'uyarılı madde ne nota ne görünür alana taşınır'); assert.deepEqual(out[0].data.ek, ['Optimal duration window: medium-term interventions outperformed.']); }
  { const out = [tablo({ src: [1] })]; I.cite(out, kaynak([1]), 1); assert.deepEqual(out[0].b, ['Measurement tool bias: tests reported higher effects.']); assert.deepEqual(out[0].data.ek, ['Sample size balance: medium samples yielded the highest estimates.', 'Optimal duration window: medium-term interventions outperformed. [1]'], 'tek atıf bloğun son satırında'); assert.equal(out[0].notes, 'Methodological characteristics shape reported effect sizes.'); }
  const m = istKur(degis(ink, "if (!ns.length) tabloEkNota(s);", "")), eo = [tablo()]; m.cite(eo, [], 0); assert.ok(ink.includes("if (!srcs.length) out.forEach(tabloEkNota);"), 'kaynak listesi boşken (belge yolu) üretim hattı aynı işlevi çağırır'); assert.ok(!/Sample size balance/.test(eo[0].notes) && eo[0].b.length === 3, 'eski davranış: ek maddeler notta yok, düzen yalnız ilkini basar');
});
test('K9 üretim hattı: fromResearch atifSrcKat\'ı budamadan önce, cite\'ı ust ile çağırır; sunucu uzlaştırması parcaKur\'dan önce', () => {
  const i = ink.indexOf('atifSrcKat(out, srcs,'), j = ink.indexOf('var srcs2 = srcs.filter', i), k = ink.indexOf('cite(out, srcs, (+en1.web');
  assert.ok(i > 0 && j > i && k > j, 'sıra: atifSrcKat → budama → cite');
  const a = SRV.indexOf('const az = atifUzlastir(slides, srcs.map'), b = SRV.indexOf('const kp = parcaKur(slides, srcs);'), c = SRV.indexOf('const used = new Set<number>(); slides.forEach');
  assert.ok(a > 0 && b > a && c > b, 'sıra: atifUzlastir → parcaKur → used');
});

/* ---------- mutasyonlar ---------- */
test('M1 sunucu: s.src katılımı kaldırılırsa K1 düşer', () => {
  const m = srvKur(degis(SRV, 'iyi.forEach((n) => { if (!s.src.includes(n)) { s.src.push(n); bag++; } });', ''));
  const sl = [{ bullets: ['X [1, 7].'], src: [1] }]; m(sl, [1, 2, 3, 4, 5, 6, 7]); assert.ok(!sl[0].src.includes(7));
});
test('M2 istemci: satır içi eşleme kaldırılırsa (eski ham davranış) karşılıksız numara kalır', () => {
  const m = istKur(degis(ink, "      if (Array.isArray(s.b)) s.b = s.b.map(function (x) { return atifEsle(x, num, ust, s, say); });\n", ''));
  const out = [{ k: 'list', t: 'A', b: ['İddia [1, 7].'], src: [1] }];
  zincir(m, out, kaynak([1, 2, 3, 4, 5, 6]), 7); assert.match(out[0].b[0], /\[1, 7\]/);
});
test('M3 istemci: budamadan önceki katılım kaldırılırsa K5\'te kaynak 7 kaynakçadan düşer', () => {
  const m = istKur(degis(ink, "if (ok[n] && arr(s.src).indexOf(n) < 0) s.src = arr(s.src).concat([n]);", ''));
  const out = [{ k: 'list', t: 'A', b: ['Vasari [7].'], src: [1] }];
  const z = zincir(m, out, kaynak([1, 2, 3, 4, 6, 7]), 7); assert.ok(!z.srcs.some((x) => x.id === 7));
});

summary();
