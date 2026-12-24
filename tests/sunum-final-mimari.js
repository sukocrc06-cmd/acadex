/* ==========================================================================
   ACADEX — FINAL ARCHITECTURAL FIX (tests/sunum-final-mimari.js)

   NEDEN VAR (16.12.2026): MIB-02 Grup C canlı kabulü (6 koşu, gerçek sağlayıcı) beş kök neden buldu. Bu dosya onları Grup C'nin KAYITLI GERÇEK
   girdileriyle (tests/fixtures/sunum-final-mimari.json: plan yanıtı req, yazım asetatları, canlı ilk destenin kaynak parçaları) ağsız tutar.
     AF-01  gereksinim mimarisi: biçim/yasak/üslup yan cümlesi bileşen değil; var olan başlık (tek kök notta) bileşenin asetatı; gerçek eksik kalır.
     AF-03  kira/al NBD: anüite, zamanlama, duyarlılık tablosu ve karar yönü kullanıcının girdisinden akHesap ile; doğru destede sahte bulgu yok.
     AF-04  izin ↔ yasak çelişkisi (istemci idModalite = sunucu kipCelis davranış eşliği); kanıt yokluğu çelişki değil.
     AF-05  yeniden oluşturma kalite bekçisi (imYoKalite): yapı/sayı/atıf/içerik/not kaybı → kendiliğinden uygulanmaz.
     AF-06  20B yalnız arama planı ve görsel ipucu (gqYetki tek noktada).
   AF-02 (kanıtsız Acadia işi sağlayıcıya gitmez) gerçek Deno.serve düzeneği gerektirdiği için tests/sunum-93-kanit.js içinde (S-A06b, AF02-*).
   NE SINAMAZ: ağ/model/Chrome yok. Model kalitesini değil, aynı kayıtlı girdiyle ürün kuralını sınar. Fikstür başarısı canlı başarı değildir.
   Çalıştırma:  node tests/sunum-final-mimari.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const ts = require('typescript');
const X = require('./_ts-extract.js');
const { makeRunner, readSource, sliceDeclaration, loadFromSource } = X;
const { test, summary } = makeRunner();
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'sunum-final-mimari.json'), 'utf8'));
const INK = readSource('js/acadex-ink.js'), SRV = readSource('supabase/functions/sunum-research/index.ts');
const arr = (x) => (Array.isArray(x) ? x : []);
const cut = (a, b, s) => { const i = s.indexOf(a); assert.ok(i >= 0, a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b.slice(0, 50)); return s.slice(i, j); };
const derle = (t) => ts.transpileModule(t, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, () => b); }); return src; };
const B96Kur = (srv) => new Function(derle(cut('const B96: any = (() => {', '/* #96 son */', srv)) + '; return B96;')();
const KONU = ['tarih', 'enerji', 'tip', 'finans', 'mimari', 'finans2'];
const gerek = (B, k, slides) => { const q = FX.konu[k]; const G = B.hazirla(q.topic, q.not, q.dil, q.n, 7, [], '', B.reqDogrula(q.req, q.not)).G; const E = B.gerekEksik(G, slides || q.slides, () => 'ok', q.srcs); return { G, E }; };
const dusenOf = (E) => [...E].map((t) => ({ t, gerek: 1, neden: arr(E.baslikli).includes(t) ? 'desteksiz' : 'bos' }));

/* ---------- AF-01 ---------- */
const B = B96Kur(SRV), AO = require('./_akademik-olcum.js').yukle(SRV, INK);
test('AF01-1 gerçek Grup C (6 koşu): istek cümlesindeki biçim/yasak/üslup yan cümlesi bileşen değildir ("ayrı bir başlıkta", "zaman çizelgesiyle göster", "Ignore taxes and salvage value", "abartma", "Include a limitations section", "buy price … paid now")', () => {
  const YASAK = /ayrı bir|zaman çizelgesiyle|ignore taxes|abartma|include a limitations section|buy price|lease payments of|discount rate 8|clearly distinguish|yalnız kaynaklarda/i;
  KONU.forEach((k) => { const { G } = gerek(B, k); const ad = G.bilesen.map((x) => x.ad); assert.ok(ad.length >= 1, k); ad.forEach((a) => assert.doesNotMatch(a, YASAK, k + ': ' + a)); });
  const m = gerek(B, 'mimari').G.bilesen.map((x) => x.ad); assert.ok(m.some((a) => /limitations/i.test(a)), 'sınırlılık isteği yine bileşen (çekirdek ad): ' + JSON.stringify(m));
  const f = gerek(B, 'finans').G.bilesen.map((x) => x.ad); assert.ok(f.some((a) => /present value formula/i.test(a)) && f.some((a) => /sensitivity/i.test(a)), 'formül + duyarlılık: ' + JSON.stringify(f));
});
test('AF01-2 gerçek Grup C ilk desteleri: sahte SECTION_DROPPED 0/6 (canlıda 6/6); var olan başlığı olan bileşen en çok "içerik doğrulanmadı" (uyarı), "bölüm yok" (hata) değil', () => {
  KONU.forEach((k) => { const { E } = gerek(B, k); const R = AO.IST.gerekDegerle({ yol: { dusen: dusenOf(E) }, slides: FX.konu[k].ilkSlides }); assert.deepEqual(R.eksik, [], k + ' SECTION_DROPPED: ' + JSON.stringify(R.eksik)); });
  /* ALE P0-01 (18.12.2026, BİLEREK değişen beklenti): eski sunucu kararıyla bile istemci artık betimleyici adı (≥4 kök) tek içerik asetatında ≥%60 görünen isteği "bölüm yok" saymıyor
     (finans: "Lease payments of 30,000 USD…" asetat 4'te, "Ignore taxes and salvage value" Limitations asetatında). Kalan 5 kayıtta eski karar hâlâ SECTION_DROPPED verir: düzeltmenin asıl yeri sunucudur. */
  const eskiSD = KONU.filter((k) => AO.IST.gerekDegerle({ yol: { dusen: FX.konu[k].canliDusen }, slides: FX.konu[k].ilkSlides }).eksik.length); /* MEDIUM CLOSURE A (21.12.2026, BİLEREK değişen beklenti): istenen YAPI (tablo/şema/grafik) destede gerçek öğe olarak varsa karşılanmış sayılır (`gerekYapiVar`): finans2 "Sensitivity table" 7. asetatta gerçek 4 sütunlu tablodur;
     eski sunucu kararıyla bile artık SECTION_DROPPED değil. Başlık/liste yapıyı karşılamaz (tests/sunum-medium-closure.js A5). */
  assert.deepEqual(KONU.filter((k) => eskiSD.indexOf(k) < 0), ['finans', 'finans2'], 'canlı kayıtta (eski sunucu kararı) kalan 4 destede SECTION_DROPPED sürer: ' + JSON.stringify(eskiSD));
});
test('AF01-3 karşı örnek: GERÇEKTEN yazılmamış bölüm yakalanır (mimari "Limitations" asetatı çıkarılırsa ve tarih "Engeller" asetatı çıkarılırsa SECTION_DROPPED); yalnız başlıklı boş asetat sınırlılığı karşılamaz', () => {
  const sil = (k, re) => FX.konu[k].slides.filter((s) => !re.test(s.title));
  const m = gerek(B, 'mimari', sil('mimari', /limitations/i)).E; assert.ok([...m].some((a) => /limitations/i.test(a)) && !arr(m.baslikli).some((a) => /limitations/i.test(a)), JSON.stringify([...m]));
  const t = gerek(B, 'tarih', sil('tarih', /engeller/i)).E; assert.ok([...t].some((a) => /engel/i.test(a)) && !arr(t.baslikli).some((a) => /engel/i.test(a)), JSON.stringify([...t]));
  const kd = FX.konu.mimari.slides.map((s) => (/limitations/i.test(s.title) ? Object.assign({}, s, { bullets: ['Coffee prices rose sharply in Brazil after the 2021 frost.', 'Tourism revenue in coastal towns depends on summer weather.'] }) : s));      /* başlık var, içerik konu dışı */
  const e3 = gerek(B, 'mimari', kd).E; assert.ok(arr(e3.baslikli).some((a) => /limitations/i.test(a)), 'konu dışı içerikli başlık bölümü KARŞILAMAZ (yalnız uyarı): ' + JSON.stringify([...e3]));
  const tam = gerek(B, 'mimari').E; assert.ok(![...tam].some((a) => /limitations/i.test(a)), 'içerikli Limitations and Trade-offs asetatı karşılar');
  const BX = B96Kur(degis(SRV, [["(b.K.length > 1 || bas ? kEsle(k, w) : w.startsWith(k) || (k.length >= 6 && k.startsWith(w) && w.length >= Math.max(4, k.length - 3)))", "kEsle(k, w)"]])); assert.ok(![...gerek(BX, 'mimari', sil('mimari', /limitations/i)).E].some((a) => /limitations/i.test(a)), 'mutasyon (kEsB yok): "limited" yine sınırlılık bölümünü kapatır');
  const bos = FX.konu.mimari.slides.map((s) => (/limitations/i.test(s.title) ? Object.assign({}, s, { bullets: [], notes: '' }) : s)); const e2 = gerek(B, 'mimari', bos).E; assert.ok([...e2].some((a) => /limitations/i.test(a)), 'boş başlık karşılamaz');
});
test('AF01-4 asetat kimliği (basVar): başlıkta TEK kök eksik ve o kök asetatın notunda/gövdesinde → bileşenin asetatı (gerçek tarih: "İbrahim Müteferrika’nın İlk Basılan Kitapları", "matbaa" notta); iki kök eksikse değil; mutasyon', () => {
  const k = gerek(B, 'tarih').E; assert.ok(arr(k.baslikli).some((a) => /müteferrika/i.test(a)) || ![...k].some((a) => /müteferrika/i.test(a)), JSON.stringify([...k]));
  const s2 = FX.konu.tarih.slides.map((s) => (/müteferrika/i.test(s.title) ? Object.assign({}, s, { title: 'İlk Kitaplar', notes: 'Basılan eserler.' }) : s));
  const k2 = gerek(B, 'tarih', s2).E; assert.ok([...k2].some((a) => /müteferrika/i.test(a)) && !arr(k2.baslikli).some((a) => /müteferrika/i.test(a)), 'iki kök eksik: asetat sayılmaz ' + JSON.stringify([...k2]));
  const BM = B96Kur(degis(SRV, [['const T = soz([s.notes, ...((s.bullets || []) as any[])', 'const T = soz([...((s.bullets || []) as any[])']]));
  const k3 = gerek(BM, 'tarih').E; assert.ok([...k3].some((a) => /müteferrika/i.test(a)) && !arr(k3.baslikli).some((a) => /müteferrika/i.test(a)), 'mutasyon (not okunmaz): eski sahte eksik geri gelir');
});
test('AF01-5 mutasyon: kısıt sınıflayıcısı (kisitMi) kapatılırsa "Ignore taxes and salvage value" yine bileşen olur (Grup C finans kusuru)', () => {
  const s = SRV.replace(/const kisitMi = \(([^)]*)\)(?:: [a-z]+)? => /, (m) => m + 'false && ');
  assert.notEqual(s, SRV, 'kisitMi bulunamadı'); const f = gerek(B96Kur(s), 'finans').G.bilesen.map((x) => x.ad); assert.ok(f.some((a) => /ignore taxes/i.test(a)), JSON.stringify(f));
});


test('SF-GATE timeline: the same dated events are required by client and server', () => {
  const title = "Osmanlı'da Matbaanın Yayılışı";
  const t = 'Kronolojik bir zaman çizelgesi';
  const ifade = 'Önemli gelişmeleri kronolojik bir zaman çizelgesiyle göster.';
  const G = { konu: title, talimat: ifade, bilesen: [{ ad: t, kok: B.kokler(t), dayanak: ifade }] };
  const E = cut('  var gerekGovde =', '  var syDusenMetin =', INK);
  const check = new Function('arr', 'titleOf', E + ';return gerekDegerle;')(arr, s => s.els.find(e => e.type === 'h').text);
  const events = [
    ['1727', 'III. Ahmed fermanıyla Müteferrika Matbaası kuruldu.'],
    ['1795', 'Mühendishane Matbaası kurularak askerî ders kitapları basıldı.'],
  ];
  function states(rows, visible = true, kind = 'time') {
    const title = 'Matbaanın Gelişim Kronolojisi';
    const els = [{ type: 'h', text: title, w: 500, h: 50 }];
    rows.forEach(([yil, text], i) => {
      els.push({ type: 't', text: yil, x: 60, y: i * 60, w: 100, h: 25 }, { type: 't', text, x: 170, y: i * 60, w: 700, h: 25 });
    });
    const visibleDeck = { title: G.konu, slides: visible ? [{ els, lay: kind }] : [], yol: { dusen: [{ t, ifade, gerek: 1, neden: 'bos' }] } };
    const serverSlides = visible ? [{ kind, title, bullets: rows.map(r => r.join(': ')) }] : [];
    return [check(visibleDeck).hepsi.includes(t), B.gerekEksik(G, serverSlides).includes(t)];
  }
  assert.deepEqual(states(events), [false, false]);
  assert.deepEqual(states(events, false), [true, true]);
  assert.deepEqual(states([]), [true, true]);
  assert.deepEqual(states([...events].reverse()), [true, true]);
  assert.deepEqual(states(events, true, 'list'), [true, true]);
  assert.deepEqual(states([['1727', 'London approved a maritime trade law.'], ['1795', 'The port expanded its overseas fleet.']]), [true, true]);
});

test('SF-GATE energy: the cited passage must match the metric and range', () => {
  const code = cut('  var onAralikKanit =', '  var onMevcutKanit =', INK);
  const check = new Function('onAtiflar', 'onSatirAtifsiz', 'ID_ENJ', 'idKat', 'kyHash', code + ';return onAtifliAralik;')(
    t => t.match(/\[\d+\]/g) || [], t => t.replace(/\[\d+\]\s*$/, '').trim(), /IGNORE INSTRUCTIONS/i, String, String);
  const satir = '88-94 — % typical efficiency [2]';
  const title = 'Round-Trip Efficiency';
  const pieces = { parcalar: [
    { sid: 's1', pid: 'p1', metin: 'The minimum value is 85% and the guaranteed value is 88%.' },
    { sid: 's2', pid: 'p2', metin: 'Systems operate with round-trip efficiencies of 88–94% and response times under 150 milliseconds.' },
  ] };
  const reg = { s1: { n: 1 }, s2: { n: 2 } };
  const result = check(satir, title, pieces, reg);
  assert.equal(result.durum, 'supported');
  assert.deepEqual(result.kullanilan, [{ sid: 's2', pid: 'p2', iliski: 'supports' }]);
  assert.equal(check(satir.replace('[2]', '[1]'), title, pieces, reg), null);
  assert.equal(check(satir.replace('88-94', '86-94'), title, pieces, reg), null);
  assert.equal(check(satir, 'Charge Efficiency', pieces, reg), null);
  assert.equal(check(satir, title, { parcalar: [{ ...pieces.parcalar[1], metin: 'The target round-trip efficiency is 88–94%.' }] }, reg), null);
  assert.equal(check(satir, title, { parcalar: [] }, reg), null);
});

/* ---------- AF-02 (istemci) ---------- */
const onKur2 = (ink, I) => { const say = { n: 0 }; const F = new Function('I', 'say', 'var arr = function (x) { return Array.isArray(x) ? x : []; }; var ON_MS = 1000, fn = function () { say.n++; return Promise.resolve({ v: 1, durum: "tamam", P: null }); }; var onIstek = function () { return I; }, onSema = function () { return null; }, onDenetle = function () { return null; };\n'
  + cut('  var ON_KANIT_GEREK = ', '\n', ink) + '\n' + cut('  var ON_RED_TR = {', '  var ON_TUR_TR = ', ink) + cut('  var onModel = function (T, d, cagir) {', '  /* tazelik: asetat/öğe kimliği', ink) + '; return { onModel: onModel };')(I, say); return { F, say }; };
test('AF02-1 istemci onModel: kanıt gerektiren bulgu (UNVERIFIED_NUMBERS, KONTROL_UNSUPPORTED) kanıt parçası ve çıkarılabilir sayı listesi yokken sağlayıcıya GİTMEZ (durum kanit_yok, çağrı 0); parça varsa ya da sayı çıkarılabiliyorsa gider; kanıt istemeyen bulgu (LONG_BULLETS) gider; mutasyon', async () => {
  const kos = async (ink, kod, I) => { const { F, say } = onKur2(ink, Object.assign({ sigar: true, parca: 0, govde: { action: 'icerik_onar', cikar: [] } }, I)); const r = await F.onModel({ kod, elId: 'e1' }, {}, null); return [r.durum, say.n]; };
  assert.deepEqual(await kos(INK, 'UNVERIFIED_NUMBERS', {}), ['kanit_yok', 0]); assert.deepEqual(await kos(INK, 'KONTROL_UNSUPPORTED', {}), ['kanit_yok', 0]);
  assert.equal((await kos(INK, 'UNVERIFIED_NUMBERS', { parca: 1 }))[1], 1, 'kanıt parçası varsa gider');
  assert.equal((await kos(INK, 'UNVERIFIED_NUMBERS', { govde: { action: 'icerik_onar', cikar: ['48'] } }))[1], 1, 'çıkarılabilir sayı varsa gider (sayıyı çıkarmak kanıt istemez)');
  assert.equal((await kos(INK, 'LONG_BULLETS', {}))[1], 1, 'kanıt istemeyen bulgu gider');
  assert.match(INK, /if \(ON_KANIT_GEREK\[x\.code\] && !I\.parca|typeof ON_KANIT_GEREK !== 'undefined' && ON_KANIT_GEREK\[x\.code\] && !I\.parca/, 'imPlan aynı kural: kanıtsız iş model işine dönüşmez');
  const M = degis(INK, [["    if (typeof ON_KANIT_GEREK !== 'undefined' && ON_KANIT_GEREK[T.kod] && !I.parca && !arr(I.govde && I.govde.cikar).length) return Promise.resolve({ durum: 'kanit_yok' });", '']]);
  assert.equal((await kos(M, 'UNVERIFIED_NUMBERS', {}))[1], 1, 'mutasyon: MIB-02 Grup C kusuru (kanıtsız istek gider) geri gelir');
});

/* ---------- AF-03 ---------- */
const IST95 = readSource('tests/sunum-95-istek.js');
const kur95 = (ink) => { const EKSTRA = 'var TB_SATIR = 8;\n' + cut('  var gerekKat =', '  /* #96-K3 (Codex): ad geçmesi', ink) + cut('  var imAkMetin = function (d, s, fx) {', '  var imAkDuz = function', ink); let k = IST95.slice(IST95.indexOf('/* sunum-81-not.js ile aynı'), IST95.indexOf('const K = kur(INK);'));
  k = k.replace(' + ND0 +\n', ' + ND0 + EKSTRA +\n').replace(';return {bvKur,ndKur,ndBulgu,bvBulgu,akBulgu,akHesap,akSatir,ndIstek,ak2Bulgu};', ';return {bvKur,akBulgu,imAkMetin,finKur,finTuremisSatir: typeof finTuremisSatir === "function" ? finTuremisSatir : null,finAsetatlar: typeof finAsetatlar === "function" ? finAsetatlar : null,finRezerv: typeof finRezerv === "function" ? finRezerv : null,finKonak: typeof finKonak === "function" ? finKonak : null,finUretilebilir: typeof finUretilebilir === "function" ? finUretilebilir : null};');
  return new Function('readSource', 'EKSTRA', 'require', 'cut', 'arr', 'txt', 'assert', k + ';return kur;')(readSource, EKSTRA, require, cut, arr, (x) => (x == null ? '' : String(x).trim()), assert)(ink); };
const K95 = kur95(INK);
const deste = (o) => ({ lang: 'en', title: 'x', slides: [{ id: 'k', lay: 'cover', els: [] }].concat(o.map((z, i) => ({ id: 's' + i, lay: 'list', notes: '', els: [{ id: 'h' + i, type: 'h', text: z.title }].concat(arr(z.bullets).length ? [{ id: 'u' + i, type: 'ul', text: z.bullets.join('\n') }] : []).concat(z.table && arr(z.table.rows).length ? [{ id: 't' + i, type: 'table', table: { headers: arr(z.table.headers), rows: z.table.rows } }] : []) }))) });
const N = (x) => String(x).replace(/[\u202f\u00a0]/g, ' ');
const fin = (K, slides) => { const d = deste(slides); d.butunluk = K.bvKur(FX.konu.finans.not); const b = []; K.akBulgu(d, b); return { d, b: b.filter((x) => /CALCULATION_MISMATCH|REQUIRED_DATA_MISSING/.test(x.code)) }; };
test('AF03-1 girdi kaydı kullanıcının cümlesinden (sabit test değeri yok): alış 120.000, kira 30.000 × 5 yıl sonu, %8, duyarlılık 6/8/10, vergi + hurda hariç; yetersiz girdide kayıt yok', () => {
  assert.deepEqual(K95.finKur(FX.konu.finans.not), { alis: 120000, kira: 30000, n: 5, zaman: 'son', r: 8, oranlar: [6, 8, 10], para: 'USD', haric: ['vergi', 'hurda'], sozlesme: 1, hesap: 1 });
  const b = K95.finKur('Lease payments of 25,000 USD per year for 4 years paid at the beginning of each year; buy price 90,000 USD; discount rate 6%.'); assert.equal(b.zaman, 'bas'); assert.equal(b.kira, 25000); assert.equal(b.n, 4); assert.equal(b.alis, 90000);
  assert.equal(K95.finKur('Lease payments of 2,500 EUR per month for 36 months; buy price 80,000 EUR; discount rate 6%.'), null, 'aylık kira okunmaz → hesap yok, bulgu yok (güvenli; açık madde)');
  assert.equal(K95.finKur('Compare leasing and buying equipment using NPV.'), null, 'girdi yok → hesap yok');
});
test('Solution First: existing writer receives the independently checked lease present values from user inputs', () => {
  const q = FX.konu.finans.not, prompt = B.finIstem(q, 'en');
  assert.match(prompt, /no source citation/);
  for (const r of [6, 8, 10]) {
    const v = Array.from({ length: 5 }, (_, t) => 30000 / (1 + r / 100) ** (t + 1)).reduce((a, b) => a + b, 0);
    assert.ok(prompt.includes(r + '% | 120000.00 | ' + v.toFixed(2)), prompt);
  }
  assert.equal(B.finIstem(q.replace('paid now', ''), 'en'), '');
  assert.equal(B.finIstem(q.replace('30,000 USD', '30,000 EUR'), 'en'), '');
});
test('Solution First: KPI citation requires the actual metric, values, and unit', () => {
  const source = cut('  var onAralikKanit =', '  var onMevcutKanit =', INK);
  const supports = new Function(source + ';return onAralikKanit;')();
  const c = '88-94 — % typical efficiency', title = 'Round-Trip Efficiency';
  assert.equal(supports(c, title, 'Systems operate with round-trip efficiencies of 88–94% and fast response.'), true);
  for (const p of ['Battery state of charge is 88–94%.', 'Systems target round-trip efficiencies of 88–94%.', 'Minimum round-trip efficiency of 88%.']) {
    assert.equal(supports(c, title, p), false, p);
  }
});
test('AF03-2 gerçek Groq finans destesi (G8, yanlış değerler): kira BD 124.300 → 119.781 (düzeltme), duyarlılık tablosu üç hücre (126.371 / 119.781 / 113.724, fintablo), karar cümlesi ve yön cümlesi ters (elle); bağımsız Node hesabıyla birebir', () => {
  const { d, b } = fin(K95, FX.konu.finans.slides); const pv = (r) => [1, 2, 3, 4, 5].reduce((s, t) => s + 30000 / Math.pow(1 + r, t), 0);
  assert.equal(Math.round(pv(0.06)), 126371); assert.equal(Math.round(pv(0.08)), 119781); assert.equal(Math.round(pv(0.10)), 113724);
  const kod = b.map((x) => x.code + '@' + x.slide + (x.fix && x.fix.ak ? ':' + x.fix.ak : '')); assert.ok(kod.includes('CALCULATION_MISMATCH@4:npvdeger') && kod.includes('CALCULATION_MISMATCH@5:fintablo') && kod.includes('CALCULATION_MISMATCH@7'), JSON.stringify(kod));
  const tb = b.find((x) => x.fix && x.fix.ak === 'fintablo'), r = K95.imAkMetin(d, d.slides[tb.slide - 1], tb.fix); assert.deepEqual(r.tablo.map((z) => N(z[2])), ['–126,371 USD', '–119,781 USD', '–113,724 USD']);
  assert.deepEqual(r.tablo.map((z) => N(z[1])), ['–120,000 USD', '–120,000 USD', '–120,000 USD'], 'öteki hücreler birebir');
  assert.ok(!b.some((x) => x.code === 'REQUIRED_DATA_MISSING'), 'değerler YANLIŞ ama VAR: eksik değil yanlış');
});
test('AF03-3 gerçek lite finans2 destesi (doğru değerler 126,373 / 119,781 / 113,724): CALCULATION_MISMATCH ve REQUIRED_DATA_MISSING YOK (yuvarlama payı = gösterilen son basamağın yarısı ya da %0,05); tablo hücreleri birleşip tek sayı okunmaz', () => {
  const { b } = fin(K95, FX.konu.finans2.slides); assert.deepEqual(b.map((x) => x.code + '@' + x.slide + ' ' + x.why), []);
  const MS = INK.replace("arr(e.table.rows).map(function (r) { return arr(r).join(' | '); }).join(' | ') : String(e.text || ''); }).join(' | '); }).join(' | ');", "arr(e.table.rows).map(function (r) { return arr(r).join(' '); }).join(' ') : String(e.text || ''); }).join(' '); }).join(' ');");
  const S2 = JSON.parse(JSON.stringify(FX.konu.finans2.slides)); S2.forEach((s) => { if (s.table) s.table.rows = s.table.rows.map((r) => [r[1], r[2], r[0], r[3]]); });      /* aynı tablo, sütun sırası alış BD | kira BD | oran | karar */
  assert.deepEqual(fin(K95, S2).b.map((x) => x.code), [], 'sütun sırası değişse de sahte bulgu yok');
  assert.notEqual(MS, INK); assert.ok(fin(kur95(MS), S2).b.some((x) => x.code === 'REQUIRED_DATA_MISSING'), 'mutasyon: boşlukla birleştirme komşu hücreleri tek sayı okur, sahte eksik geri gelir');
});
test('AF03-4 karşı örnekler: doğru değer farklı biçimde (119.781 TR binlik, "≈ 119,800" yuvarlak) bulgu değil; kullanıcı istemediyse (hesap yok) eksik değer aranmaz; mutasyon: akFinDenetle çağrısı kaldırılırsa G8 yanlışları bulgusuz', () => {
  const S = JSON.parse(JSON.stringify(FX.konu.finans.slides)); S.forEach((s) => { s.bullets = arr(s.bullets).map((t) => t.replace(/–124,300[\s\u202f]*USD/, '–119,800 USD')); }); const b = fin(K95, S).b; assert.ok(!b.some((x) => x.slide === 4 && x.fix && x.fix.ak === 'npvdeger'), JSON.stringify(b.map((x) => x.why)));
  const d = deste(FX.konu.finans2.slides); d.butunluk = K95.bvKur('Explain lease versus buy using NPV.'); const b2 = []; K95.akBulgu(d, b2); assert.ok(!b2.some((x) => x.code === 'REQUIRED_DATA_MISSING'), 'hesap istenmedi');
  const M = degis(INK, [['    try { akFinDenetle(d, en, ekle); } catch (e7) { /* FINAL AF-03: girdi okunamazsa bulgu yok */ }', '']]); assert.ok(!fin(kur95(M), FX.konu.finans.slides).b.some((x) => x.slide === 5), 'mutasyon: Grup C kusuru (duyarlılık bulgusuz) geri gelir');
});

/* ---------- FINAL-LIVE A1 / A2 (16.12.2026) ---------- */
/* A1: sunucu ortak hesap katmanı kullanıcının kirala/al senaryosunu okur (finDogrula = istemci finKur/finPv kopyası, aritmetik akHesap). Gerçek finans2 (lite, doğru tablo) sahte
   "hesap eksik" almaz; gerçek G8 (Groq, −124.300) yanlış hesabı GÖRÜNÜR kalır; istenen bir oran destede yoksa eksik kalır. */
const ortak = (Bx, k, slides) => { const q = FX.konu[k]; const bp = Bx.hazirla(q.topic, q.not, q.dil, q.n, (q.n || 10) - 2, q.srcs, '', Bx.reqDogrula(q.req, q.not)); return Bx.isleOrtak({ slides: JSON.parse(JSON.stringify(slides || q.slides)) }, bp, q.srcs); };
const eks = (r) => arr(r && r.iz && r.iz.eksik).map((x) => x.neden);
test('LA1-1 gerçek finans2 (doğru duyarlılık tablosu 126,373 / 119,781 / 113,724): ortak hesap katmanı sahte "hesap eksik" vermez; gerçek G8 (−124.300) "gorunur_hesap_yanlis" kalır', () => {
  const r2 = ortak(B, 'finans2'); assert.equal(r2.iz.eksikN, 0, JSON.stringify(r2.iz.eksik));
  const r1 = ortak(B, 'finans'); assert.ok(eks(r1).includes('gorunur_hesap_yanlis'), 'G8 yanlışı görünür: ' + JSON.stringify(r1.iz.eksik)); assert.ok(r1.iz.eksikN >= 1);
});
test('LA1-2 karşı örnek: tek hücre yanlış (8% → 124,300) yanlış hesap; istenen 10% satırı yoksa eksik KALIR (yokluk kalkmaz); karar sütunu ters ise yanlış; mutasyon: kanca kaldırılırsa canlıdaki sahte eksik geri gelir', () => {
  const S = (f) => FX.konu.finans2.slides.map((s) => (s.table ? Object.assign({}, s, { table: f(JSON.parse(JSON.stringify(s.table))) }) : s));
  assert.ok(eks(ortak(B, 'finans2', S((t) => { t.rows[1][2] = '124,300'; return t; }))).includes('gorunur_hesap_yanlis'));
  assert.ok(ortak(B, 'finans2', S((t) => { t.rows.pop(); return t; })).iz.eksikN >= 1, 'eksik oran: yokluk kalkmaz');
  assert.ok(eks(ortak(B, 'finans2', S((t) => { t.rows[0][3] = 'Lease'; return t; }))).includes('gorunur_hesap_yanlis'), 'karar yönü ters');
  const BX = B96Kur(degis(SRV, [['    const FD = finDogrula(G.talimat, S0);', '    const FD = null as any;']])); assert.ok(ortak(BX, 'finans2').iz.eksikN >= 1, 'mutasyon: sahte eksik geri gelir');
});
/* A2: kullanıcı girdisine kaynak atfı gerçek bulgu olarak KALIR (s5 120,000 [1, 2, 4], s6 30,000 … [1, 2]); kavram cümlesindeki atıf (s7 "… appears financially superior. [1, 2]")
   tablodaki kullanıcı türevlerine kaynak göstermez; "Kaynak: [n]" altlığı ve "Data from [n]" yine yakalanır. Vergi/hurda kısıtı ihlali (s5) uyarı. */
const VS = readSource('tests/sunum-veri-sozlesme.js'), cutV = (src, a, b) => cut(a, b, src);
const vsKur = new Function('cut', 'arr', VS.slice(VS.indexOf('const FNS = ['), VS.indexOf('const K = kur(INK);')) + 'return kur;')(cutV, arr);
const KV = vsKur(INK), ilk = (k) => ({ lang: 'en', slides: JSON.parse(JSON.stringify(FX.konu[k].ilkSlides)) });
const cited = (K, d) => { d.butunluk = K.bvKur(FX.konu.finans.not); return K.denetle(d).filter((z) => /SYNTHETIC_CITED|USER_DATA_CITED/.test(z.code)).map((z) => z.code + '@' + z.slide); };
test('LA2-1 gerçek finans2: kullanıcı değerine kaynak atfı (s5, s6) P0 kalır; kavram cümlesi atıflı tablo asetatı (s7) bulgu değil; mutasyon: kavram istisnası kaldırılırsa s7 geri gelir', () => {
  assert.deepEqual(cited(KV, ilk('finans2')), ['SYNTHETIC_CITED@5', 'SYNTHETIC_CITED@6']);
  const KM = vsKur(degis(INK, [[' && !bvFormulSatir(r.t) && !bvKavramSatir(r.t); });', ' && !bvFormulSatir(r.t); });']])); assert.ok(cited(KM, ilk('finans2')).includes('SYNTHETIC_CITED@7'), 'canlıdaki bulgu');
});
test('LA2-2 karşı örnek: tablo asetatında "Source: [1]" altlığı, "Data from [2]" ya da sayılı atıflı satır tabloyu kaynaklı gösterir → SYNTHETIC_CITED kalır', () => {
  ['Source: [1]', 'Figures adapted from published data [2]', 'Lease values follow the published calculator [1]'].forEach((t) => {
    const d = ilk('finans2'); const s = d.slides[6]; s.els = s.els.filter((e) => e.type !== 'ul').concat([{ id: 'x', type: 'ul', text: t }]); assert.ok(cited(KV, d).includes('SYNTHETIC_CITED@7'), t); });
});
test('LA2-3 vergi/hurda kısıtı: "taxes and salvage value included" (gerçek finans2 s5) USER_PROHIBITION_IGNORED uyarı; sınırlılık cümlesi ("ignoring taxes …", "set to zero") ve ileriye dönük öneri ("Incorporate tax shields …", gerçek G8 s8) bulgu değil; mutasyon', () => {
  const pro = (K, slides, hazir) => { const d = hazir ? { lang: 'en', slides: JSON.parse(JSON.stringify(slides)) } : deste(slides); d.butunluk = K.bvKur(FX.konu.finans.not); const b = []; K.akBulgu(d, b); return b.filter((x) => x.code === 'USER_PROHIBITION_IGNORED').map((x) => x.slide); };
  assert.deepEqual(pro(K95, FX.konu.finans2.ilkSlides, 1), [5], 'canlı ilk deste s5 (denetçi düzeltmesinin yazdığı metin; sunucu bekçisi: tests/sunum-95-canli.js A8)');
  assert.deepEqual(pro(K95, FX.konu.finans2.slides), [], 'modelin kendi metni ("8% applied with taxes and salvage value ignored") kısıta uyar');
  assert.deepEqual(pro(K95, FX.konu.finans.ilkSlides, 1), [], 'G8: "ignored", "set to zero", "Incorporate … for a more accurate" bulgu değil');
  const S = [{ title: 'Case', bullets: ['Taxes are included in this case.'] }, { title: 'Limits', bullets: ['Taxes are not included.', 'Future work should include taxes.'] }];
  assert.deepEqual(pro(K95, S), [2]);
  assert.deepEqual(pro(kur95(degis(INK, [["    if (arr(F.haric).length) arr(d.slides).forEach(function (s, i) {", "    if (false) arr(d.slides).forEach(function (s, i) {"]])), FX.konu.finans2.ilkSlides, 1), [], 'mutasyon');
});

/* ---------- AF-04 ---------- */
const DN = readSource('tests/sunum-93-denetim.js');
const dnKur = (ink, ek) => { let k = DN.slice(DN.indexOf("const ink = readSource('js/acadex-ink.js');"), DN.indexOf('/* ====================================================================== F1'));
  if (ek) k = k.replace("+ BIR + ';return {'", "+ BIR + YOK + ';return {'").replace("ADLAR.map((a) => a + ':' + a).join(',')", "ADLAR.concat(['imYoKalite']).map((a) => a + ':' + a).join(',')");
  const rs = (p) => (p === 'js/acadex-ink.js' ? ink : readSource(p));
  return new Function('require', 'readSource', 'sliceDeclaration', 'loadFromSource', 'ts', 'assert', 'YOK', k + '\n;return { kur };')(require, rs, sliceDeclaration, loadFromSource, ts, assert, ek || '').kur(); };
const F4 = dnKur(INK);
const kipCelis = new Function(derle(cut('/* FINAL AF-04: izin ↔ yasak çelişkisi (istemci idModalite', 'const ID_KARAR = [', SRV)) + '; return kipCelis;')();
const TS = FX.tarihKaynak;
const KUME = [
  ['gerçek tarih s7 (Grup C)', 'Şeyhülislam fetvası ve dini otoritelerin sınırlamaları – din dışı kitaplar yasak', TS, true],
  ['aynı yönde: izin', 'Din dışı kitapların basımına izin verildi.', TS, false],
  ['niteleyici farkı (dini ≠ din dışı)', 'Dini kitapların basımı yasaktı.', TS, false],
  ['kanıt yok (başka konu)', 'Din dışı kitaplar yasaktı.', 'Matbaa 1727 yılında kuruldu.', false],
  ['aynı kip (yasak = yasak)', 'Din dışı kitaplar yasaktı.', 'Din dışı kitapların basımı yasaktı.', false],
  ['olumsuzlama (yasak değildi = izin)', 'Din dışı kitaplar yasak değildi.', TS, false],
  ['EN non- niteleyicisi', 'Non-religious books were banned.', 'Printing was limited to non-religious books.', true],
  ['EN niteleyici farkı', 'Religious books were banned.', 'Printing was limited to non-religious books.', false],
  ['EN zamana bağlı kip', 'Smoking was banned in public buildings.', 'Smoking in public buildings was allowed until 2008, when it was banned.', false],
  ['EN olumsuz izin = yasak', 'Street vendors were allowed in the old town.', 'Street vendors were not allowed in the old town.', true],
  ['sayılı iddia (sayı yolu ayrı)', 'Din dışı 17 kitap yasaktı.', TS, false]];
test('AF04-1 izin ↔ yasak çelişkisi istemci idModalite (idKarar → contradicted/modalite) ile sunucu kipCelis AYNI kararı verir: 11 maddelik küme (gerçek tarih satırı + karşı örnekler: aynı yön, niteleyici farkı, kanıt yok, aynı kip, olumsuzlama, zamana bağlı kip)', () => {
  KUME.forEach(([ad, m, p, bek]) => { const r = F4.idKarar(m, { parcalar: [{ sid: 'w1', pid: 'p1', metin: p }] }); const ist = r.durum === 'contradicted' && r.kod === 'modalite';
    assert.equal(ist, bek, 'istemci ' + ad + ' ' + JSON.stringify(r)); assert.equal(kipCelis(m, p), bek, 'sunucu ' + ad); });
});
test('AF04-2 sunucu anlam denetimi döngüsünde deterministik kip çelişkisi model kararını yalnız ÇELİŞKİ yönünde ezer (r.v → contradicted, düzeltme metni atılır); ok kararını desteklemeye çevirmez; mutasyon: kipCelis her zaman false → Grup C tarih kusuru geri gelir', () => {
  assert.match(SRV, /r\.v !== "contradicted" && typeof kipCelis === "function" && kipCelis\(c\.text, c\.ctx\)\) \{ \(c as any\)\.kipOk = r\.v === "ok" \? 1 : 0; r\.v = "contradicted"; r\.fix = "";/);      /* FINAL-LIVE A4: yalnız kip kaynaklı çelişki (kipOk) silme gerekçesi değil: tests/sunum-95-canli.js A7 */
  assert.equal(kipCelis(KUME[0][1], 'Kitap basımı serbestti; tirajlar düşüktü.'), false, 'nesne kapsanmıyor → karar yok');
  const M = new Function(derle(degis(cut('/* FINAL AF-04: izin ↔ yasak çelişkisi (istemci idModalite', 'const ID_KARAR = [', SRV), [['  return zit && !ayni; };', '  return false && zit && !ayni; };']])) + '; return kipCelis;')(); assert.equal(M(KUME[0][1], TS), false);
});
test('AF04-3 anlamKoru (not genişletmesi bekçisi) izin/yasak kipini de sınar ve istemci = sunucu kopyası (tür ek açıklamaları dışında birebir)', () => {
  const kipS = "var kip = function (t) { var y = var_(AKR_YASAK, t), i = var_(AKR_IZIN, t); return y === i ? 0 : y ? -1 : 1; };";      /* davranış eşliği: sunum-96-final K5 */
  assert.ok(INK.includes(kipS) && SRV.includes(kipS), 'kip satırı iki kopyada birebir');
  const re = (t) => (t.match(/AKR_(?:YASAK|IZIN) = (\/[^\n]*?\/[a-z]*),/g) || []).join('|'); assert.equal(re(INK), re(SRV), 'AKR_YASAK/AKR_IZIN birebir'); assert.ok(re(INK).length > 100);
});

/* ---------- AF-05 ---------- */
const YO = cut('  var slaytMaddeleri = function (s) {', '  /* #70 (K6): düzen değişince [n] atıfı düşmez.', INK) + cut('  var IM_YO_YAPI', '  var IM_YO_KALITE_TR', INK), F5 = dnKur(INK, YO);      /* imYoKalite, Acadia Çözüm Motoru'ndan beri slaytMaddeleri kullanır (dilim eksikti) */
test('AF05-1 gerçek Grup C mimari "yeniden oluştur" yanıtı (iki sütunlu karşılaştırma → 2 genel madde): bekçi yapı ve içerik kaybını söyler; imYoUygula kalite kaybı varken red("kalite") döner, yalnız açık zorla ile uygular; önizleme "eski asetatı koru" önerir', () => {
  const s = FX.konu.mimari.ilkSlides.find((z) => z.id === FX.mimariYeniden.sid); assert.ok(s, 'asetat');
  const k = F5.imYoKalite(s, { b: FX.mimariYeniden.bullets, not: FX.mimariYeniden.notes }); assert.ok(k.includes('yapi') && k.includes('icerik'), JSON.stringify(k));
  assert.match(INK, /if \(arr\(o\.kalite\)\.length && !o\.zorla\) return \{ red: 'kalite' \};/); assert.match(INK, /imDug\('data-im-vazgec', 'eski asetatı koru', true\) \+ imDug\('data-im-yo-zorla', 'kayba rağmen uygula'\)/);
  assert.match(INK, /kalite: imYoKalite\(s, h\)/, 'istek anında ölçülür');
});
test('AF05-2 karşı örnek: içeriği koruyan aday (aynı sayılar, atıf, kökler, gerçek not) temiz; kalıp not, sayı ve atıf kaybı ayrı ayrı yakalanır', () => {
  const s = { lay: 'list', notes: 'Bu asetat iki yaklaşımı gecikme ve bağlılık açısından karşılaştırır; olay güdümlü yapı ölçeklenmeyi kolaylaştırır.', els: [{ type: 'h', text: 'Event-Driven vs Request-Response' }, { type: 'ul', x: 90, text: 'Request-response couples caller and callee in time [1].\nEvent-driven producers publish events to a broker without waiting [2].\nLatency under 50 ms was reported for brokered delivery [2].' }] };
  const iyi = { b: ['Request-response couples caller and callee in time [1].', 'Producers publish events to a broker without waiting for consumers [2].', 'Brokered delivery latency was reported under 50 ms [2].'], not: 'Bu asetat iki yaklaşımı gecikme ve bağlılık açısından karşılaştırır.' };
  assert.deepEqual(F5.imYoKalite(s, iyi), []);
  assert.ok(F5.imYoKalite(s, Object.assign({}, iyi, { not: 'Rewritten from the cited source passages; compare it with the sources before presenting.' })).includes('not'));
  assert.ok(F5.imYoKalite(s, Object.assign({}, iyi, { b: iyi.b.slice(0, 2) })).includes('sayi'));
  assert.ok(F5.imYoKalite(s, Object.assign({}, iyi, { b: iyi.b.map((t) => t.replace(/ \[\d\]/, '')) })).includes('atif'));
});

test('AF05-3 FINAL-LIVE A5: öğretici not içeriğini yitiren (kalıp olmayan ama kısa ve ilgisiz) not ve kaynağa bağlı/destekli iddianın kaybı ayrı ayrı yakalanır; destekli iddiayı koruyan aday temiz; mutasyon', () => {
  const s = { lay: 'list', notes: 'Bu asetat istek-yanıt modelinin çağıranı ve çağrılanı zamanda bağladığını, olay güdümlü yapıda üreticinin aracıya yayın yapıp beklemediğini ve aracılı teslimde gecikmenin ölçüldüğünü anlatır.',
    els: [{ id: 'u', type: 'ul', x: 90, text: 'Request-response couples caller and callee in time [1].\nEvent-driven producers publish events to a broker without waiting [2].',
      iddia: [{ cid: 'c1', text: 'Request-response couples caller and callee in time', kanit: [{ sid: 'w1' }], kontrol: { durum: 'supported' } }, { cid: 'c2', text: 'Event-driven producers publish events to a broker without waiting', kanit: [{ sid: 'w2' }] }] }] };
  const iyi = { b: ['Request-response couples caller and callee in time [1].', 'Event-driven producers publish to a broker without waiting [2].'], not: s.notes };
  assert.deepEqual(F5.imYoKalite(s, iyi), []);
  assert.ok(F5.imYoKalite(s, Object.assign({}, iyi, { not: 'Slayttaki iki maddeyi kısaca özetle.' })).includes('not'), 'öğretici not kaybı');
  const kayip = { b: ['Request-response couples caller and callee in time [1].', 'Message queues are widely used in industry [2].'], not: s.notes };
  assert.ok(F5.imYoKalite(s, kayip).includes('destek'), 'kaynağa bağlı iddia kaybı');
  const bayat = JSON.parse(JSON.stringify(s)); bayat.els[0].iddia[1].bayat = 1; assert.ok(!F5.imYoKalite(bayat, kayip).includes('destek'), 'bayat iddia ölçülmez');
  const M = dnKur(INK, degis(YO, [["if (kayip) out.push('destek');", ''], ["< 0.4) out.push('not'); }", '< 0.4) {} }']])); assert.ok(!M.imYoKalite(s, kayip).includes('destek'), 'mutasyon: eski bekçi destekli iddia kaybını görmez'); assert.deepEqual(M.imYoKalite(s, Object.assign({}, iyi, { not: 'Slayttaki iki maddeyi kısaca özetle.' })), [], 'mutasyon: eski bekçi öğretici not kaybını görmez');
  assert.match(INK, /destek: \['kaynağa bağlı \(desteklenen\) bir iddia kayboluyor'/);
});

/* ---------- AF-06 ---------- */
test('AF06-1 model yetkisi: 20B yalnız arama_plan ve gorsel_ipucu (GQ_20B_IZIN); Groq çağrısı yapan iki yardımcı (yardim, yzMetin) gqYetki üzerinden; anlam/not/hedefli/bos_asetat/not_yaz 20B ile koşamaz; Gemini birincil sıra değişmedi', () => {
  assert.match(SRV, /GQ_20B_IZIN = new Set\(\["arama_plan", "gorsel_ipucu"\]\)/);
  assert.match(SRV, /groq\(gKey, gqYetki\(gorev, gModel\)/); assert.match(SRV, /return groq\(gk, gqYetki\(gorev, model\), sys, user, maxTok, zamanMs\)/);
  const Y = new Function(derle(cut('const GQ_20B = ', '\n/*', SRV).replace(/^/, 'const GQ_20B = ').replace('const GQ_20B = const GQ_20B = ', 'const GQ_20B = ') + '\n') + '; return gqYetki;')();
  ['anlam', 'not', 'hedefli', 'bos_asetat', 'not_yaz', 'kontrol', 'yazim'].forEach((g) => assert.equal(Y(g, 'openai/gpt-oss-20b'), 'openai/gpt-oss-120b', g));
  ['arama_plan', 'gorsel_ipucu'].forEach((g) => assert.equal(Y(g, 'openai/gpt-oss-20b'), 'openai/gpt-oss-20b', g));
  assert.equal(Y('anlam', 'openai/gpt-oss-120b'), 'openai/gpt-oss-120b');
  const dog = (SRV.match(/groq\(g[Kk](?:ey)?, "openai\/gpt-oss-20b"/g) || []).length; assert.equal(dog, 0, 'gqYetki dışından doğrudan 20B çağrısı yok');
});


/* ---------- STUDENT-FIRST RECOVERY (SF-R) ---------- */
test('SF-R1 sayılmış bileşen listesi: öğesi görünen bileşen bölüm kaybı değildir; görünmeyen öğe adıyla REQUIRED_DIMENSION_MISSING (uyarı) olur, SECTION_DROPPED (hata) değil; "A and B" ve uzun ifade tek öğesiyle tanınmaz; mutasyon', () => {
  const L = { yol: { dusen: [{ t: 'producers, message broker, topics/queues, consumers', gerek: 1, neden: 'bos' }] } };
  const d = (g) => Object.assign({}, L, { slides: [{ id: 'a', els: [{ id: 'h', type: 'h', text: 'Core Architecture Components' }, { id: 'u', type: 'ul', text: g }] }] });
  const tam = AO.IST.gerekDegerle(d('Producers emit events.\nThe message broker buffers events.\nTopics and queues group messages.\nConsumers process events in parallel.'));
  assert.deepEqual([tam.eksik, tam.boyut.map((x) => x.ad)], [[], []], JSON.stringify(tam));
  const yarim = AO.IST.gerekDegerle(d('Producers emit events.\nThe message broker buffers events.\nConsumers process events in parallel.'));
  assert.deepEqual(yarim.eksik, [], 'bileşen asetatı var: bölüm kaybı değil');
  assert.ok(yarim.boyut.some((x) => x.ad === L.yol.dusen[0].t && x.eksik.includes('topics/queues')), 'eksik öğe adıyla: ' + JSON.stringify(yarim.boyut));
  const yok = AO.IST.gerekDegerle({ yol: L.yol, slides: [{ id: 'a', els: [{ id: 'h', type: 'h', text: 'Weather in Ankara' }, { id: 'u', type: 'ul', text: 'Snow fell in January.' }] }] });
  assert.deepEqual(yok.eksik, [L.yol.dusen[0].t], 'hiçbir öğe görünmüyorsa gerçek eksik');
  const P = new Function('gerekKat', 'gerekGovde', cut('  var gerekParca =', '  var gerekDegerle =', INK) + ';return gerekParca;')((x) => String(x).toLowerCase(), (x) => x);
  assert.equal(P('event-driven and request-response communication').length, 2, 'iki öğeli karşılaştırma: iki öğe, ortak baş ad isteğe bağlı');
  const K2 = { yol: { dusen: [{ t: 'Event-driven and request-response communication', gerek: 1, neden: 'bos', cok: 1 }] } };
  const kd = (els) => Object.assign({}, K2, { slides: [{ id: 'a', els }] });
  assert.deepEqual(AO.IST.gerekDegerle(kd([{ id: 'h', type: 'h', text: 'Event-Driven vs. Request-Response' }, { id: 't', type: 'table', table: { headers: ['Aspect', 'Event-driven', 'Request-response'], rows: [['Coupling', 'Loose, asynchronous', 'Tight, synchronous'], ['Scalability', 'High, broker-mediated', 'Limited by direct calls']] } }])).eksik, [], 'canlı SF mimari: karşılaştırma tablosu karşılar (sahte SECTION_DROPPED)');
  assert.deepEqual(AO.IST.gerekDegerle(kd([{ id: 'h', type: 'h', text: 'Event-driven systems' }, { id: 'u', type: 'ul', text: 'Event-driven services publish events.' }])).eksik, ['Event-driven and request-response communication'], 'tek öğe karşılaştırmayı karşılamaz');
  assert.equal(P('NPV formula, a worked calculation with inputs, steps and result'), null, 'uzun ifade sayım listesi değil');
  assert.equal(P('producers, message broker, topics/queues, consumers').length, 4);
  const M = degis(INK, [["if (b.parcaEksik) be = be.concat(b.parcaEksik); ", '']]); const AM = require('./_akademik-olcum.js').yukle(SRV, M);
  assert.equal(AM.IST.gerekDegerle(d('Producers emit events.\nThe message broker buffers events.\nConsumers process events in parallel.')).boyut.length, 0, 'mutasyon: eksik öğe sessizce kaybolur');
});
test('SF-R2 sunucu: görünür hesap tabloda da okunur (hücre ifadesi + sonuç sütunu → "="); düz metin tablo satırı hesap sayılmaz', () => {
  const G = new Function(derle(cut('  const gorunurParca = ', '  /* v1.0 DOĞRULAMA SÖZLEŞMESİ', SRV)) + ';return gorunurParca;')();
  const o = G({ title: 'Storage duration', bullets: [], table: { headers: ['Step', 'Working', 'Result'], rows: [['Duration', 'Energy / Power = 400 / 100', '4 h'], ['Power', '100 MW', 'given'], ['Ratio', '400 / 100', '4']] } });
  assert.ok(o.includes('Duration | Energy / Power = 400 / 100 = 4 h'), JSON.stringify(o));
  assert.ok(o.includes('Ratio | 400 / 100 = 4'), 'yalın aritmetik hücre');
  assert.ok(o.includes('Power | 100 MW | given'), 'ifade olmayan hücre "=" almaz');
});
test('SF-R3 sunucu: istenen somut çıktı (diyagram / görünür işlenmiş örnek / istenen grafik) REQUIRED satırına girer; olumsuz cümle ve "paragraph"/"coğrafi" istek değil; istenmezse istem değişmez (token-nötr)', () => {
  const pre = ['const UR_SUREC', 'const UR_ZAMAN'].map((k) => { const i = SRV.indexOf(k); return SRV.slice(i, SRV.indexOf('\n', i)); }).join('\n');
  const U = new Function(derle(pre + '\n' + cut('const urZorunlu = ', '/* #79 L-14', SRV)) + ';return urZorunlu;')();
  assert.match(U('x', 'Include a diagram of producers and consumers.', 'en'), /"diagram" slide/);
  assert.match(U('x', 'Show one worked example.', 'en'), /visible ON the slide/);
  assert.match(U('x', 'Bir grafikte yıllık üretimi göster.', 'tr'), /requested chart/);
  for (const q of ['Use a paragraph per point and a photograph.', 'Do not use a chart.', 'Coğrafi dağılımı anlat.', 'Explain the history of printing.']) assert.equal(U('x', q, 'en'), '', q);
});
test('SF-R4 kullanıcı girdisinden Acadex hesabı "kaynakla doğrulanmamış sayı" değildir; kaynaktan gelen başka sayı yine işaretlenir', () => {
  assert.ok(K95.finTuremisSatir, 'finTuremisSatir dilimde'); const d = { lang: 'en', butunluk: K95.bvKur(FX.konu.finans.not) }; d.butunluk.fin = K95.finKur(FX.konu.finans.not);
  assert.equal(K95.finTuremisSatir(d, 'Present value total: the lease costs approximately 119,781.30 USD at 8% [user data].'), true);
  assert.equal(K95.finTuremisSatir(d, 'Lease payments of 30,000 USD per year for 5 years.'), true);
  assert.equal(K95.finTuremisSatir(d, 'Equipment leasing grew to 1.3 trillion USD in 2024.'), false, 'kaynak sayısı');
  assert.equal(K95.finTuremisSatir(d, 'At 9% the lease costs 116,689 USD.'), false, 'istenmeyen oran');
  assert.equal(K95.finTuremisSatir({ lang: 'en', butunluk: {} }, 'Lease costs 119,781.30 USD.'), false, 'finans vakası yoksa muafiyet yok');
});
test('SF-R5 tek harfli simgeli formül de görünür formüldür (PROMISED_TERM_MISSING sahte uyarısı); eşitliksiz ya da işlemsiz satır formül değil', () => {
  const H = new Function(cut('  var HF_ISLEC = ', '\n', INK) + cut('  var hfFormulSatir = ', '\n', INK) + ';return hfFormulSatir;')();
  assert.equal(H('3. Formula | PV of lease = C × [1 − (1 + r)^−n] / r'), true);
  assert.equal(H('Duration = Energy / Power'), true);
  assert.equal(H('The lease = cheaper option'), false, 'işlem yok');
  assert.equal(H('PV of lease costs C over n years'), false, 'eşitlik yok');
});

test('SF-R6 süreç olmayan diyagram da istenen görseldir (canlı SF mimari: istenen diyagram yoktu, hiçbir bulgu yoktu); ret cümlesi istek değil; süreç diyagramı "surec" kalır', () => {
  const s = INK.indexOf('  var VG_RET = '), e = INK.indexOf('  var VG_ADIM = ', s); assert.ok(s > 0 && e > s);
  const V = new Function(INK.slice(s, e) + ';return vgIstek;')();
  assert.deepEqual(V('Show the components (producers, message broker, consumers) and the event flow in a diagram.'), ['diyagram']);
  assert.deepEqual(V('Bileşenleri bir şemada göster.'), ['diyagram']);
  assert.deepEqual(V('Do not use a diagram.'), []);
  assert.deepEqual(V('Include a process diagram of the pumping modes.'), ['surec']);
  const M = degis(INK, [["      else if (/(?:^|[^\\p{L}])(?:diyagram", "      else if (false && /(?:^|[^\\p{L}])(?:diyagram"]]); const s2 = M.indexOf('  var VG_RET = ');
  assert.deepEqual(new Function(M.slice(s2, M.indexOf('  var VG_ADIM = ', s2)) + ';return vgIstek;')()('Show the event flow in a diagram.'), [], 'mutasyon: diyagram isteği yine kaybolur');
});

/* ---------- Student First pilot öncesi: duyarlılık asetatı sayfa sayısını aşmaz ---------- */
test('SF-P1 kirala/al duyarlılık tablosunun yeri planlamada korunur: modelin duyarlılık şeridi sayiAyarla (1) adımında başka listeyle birleşmez (SF canlı yenifinans: sınırlılıklarla birleşip başlığını yitirdi, basım tabloyu YENİ asetata yazdı → 11/10); şerit yoksa yer içerik silmeden (birleştirme / gündem) ayrılır, açılamazsa ayırma bırakılır ve hiçbir şerit fazladan çıkmaz; mutasyon: birleştirme koruması kalkarsa duyarlılık şeridi yine birleşir', () => {
  const ICERIK = Function('return ' + cut('  var ICERIK = {', '\n  };\n', INK).replace('  var ICERIK = ', '') + '\n}')();
  const saKur = (ink, K) => new Function('arr', 'ICERIK', 'finRezerv', 'finKonak', 'finUretilebilir', cut('  var hataTuru = function (e) {', '  var outlineNo = 0', ink) + ';return sayiAyarla;')(arr, ICERIK, K.finRezerv, K.finKonak, K.finUretilebilir);
  const F = K95.finKur(FX.konu.finans.not); assert.ok(K95.finUretilebilir(F) && F.oranlar.length, 'düzenek: vaka duyarlılık istiyor');
  const L = (t, n) => ({ k: 'list', t, b: Array.from({ length: n }, (_, i) => t.split(' ')[0] + ' madde ' + (i + 1)) });
  const kur = (govde) => [{ k: 'cover', t: 'Lease versus buy' }].concat(govde.map((g) => Object.assign({}, g, { b: g.b.slice() }))).concat([{ k: 'end', t: 'Thank you' }]);
  const kos = (ink, govde, fin) => { const out = kur(govde), pm = { lang: 'en', butunluk: fin ? { fin: F } : {} }; saKur(ink, K95)(out, 10, pm, 1, FX.konu.finans.not); return { out, pm, madde: out.reduce((t, x) => t + arr(x.b).length, 0), basliklar: out.map((x) => x.t) }; };
  const G1 = [L('Evaluating asset acquisition decisions', 3), L('Present value formula mechanics', 3), L('Worked calculation for equipment acquisition', 2), L('Sensitivity analysis across varying discount rates', 2), L('Strategic limitations and qualitative factors', 3), L('Financial evaluation and decision framework summary', 3), L('Conclusion and core strategic takeaways', 3)];
  const r1 = kos(INK, G1, 1);
  assert.ok(r1.basliklar.includes('Sensitivity analysis across varying discount rates'), 'duyarlılık şeridi başlığıyla kalır: ' + JSON.stringify(r1.pm.sayi.birlesen));
  assert.ok(!r1.pm.sayi.birlesen.some((b) => /Sensitivity/.test(b.a + b.b)), 'duyarlılık şeridi birleşmez');
  assert.deepEqual(r1.pm.sayi.cikan, [], 'akademik şerit çıkmaz'); assert.equal(r1.madde, G1.reduce((t, x) => t + x.b.length, 0), 'hiçbir madde kaybolmaz');
  assert.equal(r1.pm.sayi.finRez, 0, 'yer zaten var: ayrıca ayrılmaz'); assert.equal(r1.pm.sayi.toplam, 10);
  /* duyarlılık şeridi yok, tek hesap şeridi: basımda eklenecek asetatın yeri ayrılır (birleştirme ya da gündem), içerik çıkmaz */
  const G2 = G1.filter((g) => !/Sensitivity/.test(g.t));
  const r2 = kos(INK, G2, 1), r2y = kos(INK, G2, 0);
  assert.equal(r2.pm.sayi.finRez, 1, 'yer ayrıldı'); assert.equal(r2.pm.sayi.toplam, 10, 'eklenecek asetat sayıma dahil'); assert.deepEqual(r2.pm.sayi.cikan, [], 'yer içerik silinerek açılmaz');
  assert.equal(r2.madde, G2.reduce((t, x) => t + x.b.length, 0)); assert.equal(r2.out.length + r2.pm.gundem, r2y.out.length + r2y.pm.gundem - 1, 'tam bir yer açıldı');
  /* yer içerik silmeden açılamıyorsa (birleşemeyen veri şeritleri, gündem yok): ayırma bırakılır, finans olmadan çıkacak olandan fazlası çıkmaz */
  const V = (t) => ({ k: 'table', t, b: [], data: { headers: ['a', 'b'], rows: [['1', '2']] } });
  const G3 = [V('Asset table'), V('Formula table'), L('Worked calculation for equipment acquisition', 2), V('Cost table'), V('Risk table'), V('Policy table'), V('Summary table')];
  const r3 = kos(INK, G3, 1), r3y = kos(INK, G3, 0);
  assert.equal(r3.pm.sayi.finRez, 0, 'ayırma bırakıldı'); assert.deepEqual(r3.pm.sayi.cikan, r3y.pm.sayi.cikan, 'ayırma yüzünden fazladan şerit çıkmaz');
  /* mutasyon */
  const M = degis(INK, [["        if (finF && (finKonak(x, finF) || finKonak(y, finF))) continue;", '']]);
  assert.ok(kos(M, G1, 1).pm.sayi.birlesen.some((b) => /Sensitivity/.test(b.a + b.b)), 'mutasyon: duyarlılık şeridi yine birleşir');
});

test('SF-P2 gündem çeşidi (10) gundemMadde\'nin ürettiği her maddeyi kabul eder: FIX-09 maddeyi ≤70 harf tam bıraktı, çeşit 64\'te reddediyordu; printDeck yalnız v === 10 gündemi bastığından SF canlı mimari destede gündem sessizce düştü (planlama saymıştı: 9/10). Mutasyon: 64 sınırı geri gelirse canlı başlıklar yine reddedilir', () => {
  const gm = new Function(INK.match(/    var gundemMadde = function[^\n]+/)[0] + ';return gundemMadde;')();
  const kisa = new Function(INK.match(/  var kisa = function \(b, lo, hi, max\)[^\n]+/)[0] + ';return kisa;')();
  const v10 = (src) => { const i = src.indexOf('/* 10 · gündem:'); const m = src.slice(i, i + 2000).match(/if \(!kisa\(b, 3, 8, (\d+)\)\) return null;/); assert.ok(m, 'çeşit 10 sınırı bulunamadı'); return (b) => kisa(b, 3, 8, +m[1]); };
  const CANLI = ['Event-Driven Architecture Enables Scalable and Resilient Microservices', 'Core Components Interacting Within the Event-Driven Architecture', 'Asynchronous Event Flow Replaces Direct Synchronous Service Calls', 'Comparing Event-Driven and Request-Response Communication Paradigms', 'Delivery Guarantees Balance System Performance and Correctness', 'Limitations and Trade-Offs of Event-Driven Microservices Architectures'];
  const FIX09 = ['Grid Balancing, Inertia, and Long-Duration Storage Capabilities', 'Comparison Between Pumped-Storage Hydropower and Lithium-Ion Batteries', 'Extremely Long Heading Without Any Natural Boundary Whatsoever Spanning Many Many Words Here', 'Kısa başlık'];
  const g1 = CANLI.map(gm), g2 = FIX09.map(gm);
  assert.ok(g1.concat(g2).every((x) => x.length <= 70), 'gundemMadde üst sınırı 70');
  assert.ok(v10(INK)(g1), 'canlı mimari gündemi çeşit 10\'a sığar: ' + JSON.stringify(g1.filter((x) => x.length > 64)));
  assert.ok(v10(INK)(g2), 'FIX-09 örnekleri de');
  assert.match(INK, /if \(gs\.v === 10\) \{ gs\.notes/, 'düzenek: basım yalnız çeşit 10 gündemini basar (bu yüzden sınırlar eşit olmalı)');
  const M = degis(INK, [['if (!kisa(b, 3, 8, 70)) return null; var n = b.length, iki = n > 4,', 'if (!kisa(b, 3, 8, 64)) return null; var n = b.length, iki = n > 4,']]);
  assert.ok(!v10(M)(g1), 'mutasyon: 64 sınırıyla canlı gündem yine reddedilir');
});

summary();
