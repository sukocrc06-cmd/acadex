/* ==========================================================================
   ACADEX — #95 İş paketi H: QA durum göstergeleri (tests/sunum-95-durum.js)  (08.12.2026)

   Canlı v94 (ekran 13/33/36: "0 · 0 · 0 · 24 bakılmadı" kanıt kontrolü sürerken; 05/06: "web araması yapılamadı" nedensiz;
   38/39: Acadia düzeltmesinden sonra içerik puanı "bayat · rozete bas"). Saf dilim testi: ağ, model ve Chrome yok.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const INK = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const SRV = fs.readFileSync(path.join(__dirname, '..', 'supabase/functions/sunum-research/index.ts'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b, s = INK) => { const i = s.indexOf(a); assert.ok(i >= 0, a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b.slice(0, 50)); return s.slice(i, j); };

/* idSurec: kapalı > sürüyor > sırada > '' */
const surec = (o) => new Function('o', 'var idKapali = o.kapali, idOtoKos = o.oto, idKos = o.elle, idOtoSira = o.sira;' + INK.match(/  var idSurec = function[^\n]+/)[0] + ';return idSurec(o.d);')(o);
test('H1 kanıt kontrolü süreç durumu: kapalı / sürüyor (otomatik ya da elle) / sırada (basımdan sonra bekliyor) / boş', () => {
  const d = {}, e = {};
  assert.equal(surec({ kapali: true, oto: {}, d }), 'kapali');
  assert.equal(surec({ oto: {}, d }), 'surer'); assert.equal(surec({ elle: {}, d }), 'surer');
  assert.equal(surec({ sira: d, d }), 'sirada'); assert.equal(surec({ sira: e, d }), '', 'başka destenin sırası bu desteyi etkilemez');
  assert.equal(surec({ d }), '');
});
test('H2 panel sayacı: bakılmayan iddia sayısı süreç durumuyla yazılır ("kontrol ediliyor…"), bitince "bakılmadı"; EN karşılıkları var', () => {
  const s = cut("    if (top + kz.bakilmadi) h += (kz.celiski", "    if (Pt.oto.length");      /* MASTER V3 F2-D03: satır "Kanıt ayrıntıları" altına taşındı; içerik aynı */
  assert.match(s, /data-im-surec="' \+ idSurec\(d\)/);
  ['kontrol ediliyor…', 'kontrol sırada', 'bakılmadı (kanıt kontrolü kapalı)'].forEach((k) => { assert.ok(s.includes(k), k); assert.ok(INK.includes("'{#} " + k + "': '{#} "), 'EN: ' + k); });
  assert.match(cut('  var iddiaOtomatik = function', '  var idOtoBekle = '), /idOtoKos = iddiaKontrol[\s\S]*if \(D === deck && typeof imPaint === 'function'\) try \{ imPaint\(\); \}[\s\S]*return idOtoKos;/, 'başlarken ve bitince panel yeniden boyanır');
  assert.match(cut('  var idOtoBekle = ', '  var ID_KOD = '), /idOtoSira = d;[\s\S]*if \(idOtoSira === d\) idOtoSira = null;/, 'sıra işareti temizlenir');
});
test('H3 web araması hatası nedeni görünür (tür adı, sağlayıcı/ayrıntı yok); bilinmeyen kod genel "hizmete ulaşılamadı"', () => {
  const N = new Function(cut('  var IM_ARA_NEDEN = ', '  var imDug = function').replace(/  \/\* #95 H \(canlı[\s\S]*?\*\/\n/, '') + ';return imAraNeden;')();
  assert.equal(N('zaman'), 'zaman aşımı'); assert.equal(N('kota'), 'arama hizmeti yoğun ya da kotası doldu'); assert.equal(N('anahtar'), 'arama bu sunucuda kapalı');
  assert.equal(N('__proto__'), 'hizmete ulaşılamadı'); assert.equal(N(undefined), 'hizmete ulaşılamadı');
  ['zaman aşımı', 'arama hizmeti yoğun ya da kotası doldu', 'hizmete ulaşılamadı'].forEach((k) => assert.ok(INK.includes("ek['" + k + "'] = '"), 'EN: ' + k));
  assert.equal((INK.match(/web araması yapılamadı \(' \+ imAraNeden\(/g) || []).length, 2, 'önizleme ve sonuç kartı');
});
test('H4 onarımdan sonra bayat puan: sonuç kartında "yeniden ölç" düğmesi (yalnız önceden ölçülmüş VE bayat destede; otomatik ölçüm başarısızsa yedek yol); uygula kendisi ölçmez (#95-R1: ölçüm pencere kapanınca, R1-Q1)', () => {
  const g = (q, taze) => new Function('deck', 'kaliteOlc', 'kaliteTaze', 'deckKey', cut('  var imOlcGerek = function', '  var imDug = function') + ';return imOlcGerek(deck);')(q, () => {}, () => taze, () => 'k');
  assert.equal(g({ quality: { score: 80 } }, false), true, 'bayat → düğme'); assert.equal(g({ quality: { score: 80 } }, true), false, 'taze → yok'); assert.equal(g({ quality: null }, false), false, 'hiç ölçülmemiş → yok');
  assert.match(INK, /\(imOlcGerek\(deck\) \? imDug\('data-im-olc', 'sunumu yeniden denetle'\) : ''\)/, 'sonuç kartında');
  assert.match(INK, /if \(a\('data-im-olc'\)\) \{ if \(imOlcGerek\(deck\)\) \{ deck\.quality = null; deck\.qualityKey = null; kaliteOlc\(deck, true\); \}/, 'rozet tıkıyla aynı iş');
  assert.ok(!/imUygula\(Pz, deck\)[^\n]*kaliteOlc/.test(INK), 'uygula kendiliğinden ölçmez'); assert.ok(INK.includes("ek['sunumu yeniden denetle'] = '"), 'EN');
});
test('H5 "uygula" hazır öneri yokken kapalı (önceden vardı, #95 doğruladı)', () => {
  assert.match(INK, /imDug\('data-im-uygula', 'uygula', true, !uyg\)/);
  assert.match(INK, /var uyg = P\.oto\.filter\(function \(p\) \{ return !p\.onay \|\| p\.secildi; \}\)\.length \+ P\.model\.filter/);
});

/* ---------- #95-R1 §9: ölçüm arşivi, revizyon başına tek ölçüm, geç yanıt ---------- */
const arsivKur = () => {
  const S = { deck: null, n: 0, olc: [] };
  const src = cut('  var kaliteArsiv = ', '  var kaliteTaze = function') + INK.match(/  var kaliteTaze = function[^\n]+/)[0] + '\n';
  const F = new Function('S', 'var deck = null, KALITE_BEKLE_MS = 0, KALITE_ARALIK_MS = 1; var deckKey = function (d) { return d.rev; }, kaliteGovde = function (d) { return "g" + d.rev; }, paintKalite = function () {}, kaliteOlc = function (d) { S.olc.push(d.rev); };' +
    src + ';return { set deck(v) { deck = v; }, kaliteArsivle: kaliteArsivle, kaliteGeriYukle: kaliteGeriYukle, kaliteIstendi: kaliteIstendi, kaliteYeniden: kaliteYeniden, kaliteTaze: kaliteTaze, get iste() { return kaliteIste; } };');
  return { F: F(S), S };
};
test('R1-Q1 ölçüm arşivi: uygulamadan önceki geçerli ölçüm saklanır; geri al (içerik eski revizyona) ölçümü de geri getirir; yeni revizyon BİR KEZ ölçülür, aynı revizyon ikinci kez ölçülmez; arşivde varsa ağ yok', async () => {
  const { F, S } = arsivKur(), d = { rev: 'A', quality: { score: 70 }, qualityKey: 'A#gA' }; F.deck = d; assert.equal(F.kaliteTaze(d), true);
  F.kaliteIstendi(d); d.rev = 'B'; assert.equal(F.kaliteTaze(d), false, 'uygulamadan sonra bayat');
  F.kaliteYeniden(d); await new Promise((r) => setTimeout(r, 20)); assert.deepEqual(S.olc, ['B'], 'yeni revizyon bir kez ölçülür'); assert.equal(F.iste, null, 'tek atımlık');
  F.kaliteYeniden(d); await new Promise((r) => setTimeout(r, 20)); assert.deepEqual(S.olc, ['B'], 'istenmeden ikinci ölçüm yok');
  F.kaliteArsivle(d, { score: 85 }, 'B#gB'); d.quality = { score: 85 }; d.qualityKey = 'B#gB';      /* ölçüm geldi (kaliteOlc yazar) */
  d.rev = 'A'; assert.equal(F.kaliteGeriYukle(d), true, 'geri al: A revizyonunun ölçümü döner'); assert.equal(d.quality.score, 70); assert.equal(d.qualityKey, 'A#gA');
  d.rev = 'B'; assert.equal(F.kaliteGeriYukle(d), true, 'yinele: B ölçümü döner'); assert.equal(d.quality.score, 85);
  d.rev = 'C'; assert.equal(F.kaliteGeriYukle(d), false, 'hiç ölçülmemiş revizyon için uydurma yok'); assert.equal(d.quality.score, 85, 'bayat puan yerinde kalır (rozet "bayat")');
  F.kaliteIstendi(d); d.rev = 'A'; F.kaliteYeniden(d); await new Promise((r) => setTimeout(r, 20)); assert.deepEqual(S.olc, ['B'], 'arşivde olan revizyon için ağ yok'); assert.equal(d.quality.score, 70);
});
test('R1-Q2 geç yanıt yanlış revizyona yazılmaz: kaliteOlc yanıtı kendi anahtarıyla arşive girer; güncel revizyonun taze puanı varsa ezilmez; restore() geri yüklenen revizyonun ölçümünü getirir; uygulama yolları ölçüm ister', () => {
  const s = cut("        var q = r && r.quality; if (!q || typeof q.score !== 'number' || d !== deck)", "        /* Puan tek başına yetmez");
  assert.match(s, /kaliteArsivle\(d, q, k1\);[\s\S]*if \(typeof kaliteArsivle === 'function' && kaliteTaze\(d\) && d\.qualityKey !== k1\) \{ paintKalite\(\); return; \}/);
  assert.match(cut('  var restore = function', '  var undo = function'), /kaliteGeriYukle\(deck\)/);
  assert.match(INK, /kaliteIstendi\(d\);      \/\* #95-R1 §9 \*\/\n    return \{ before: before, kalan: onKalan/, 'onUygula'); assert.match(INK, /sonuc\.before = before; if \(typeof kaliteIstendi === 'function'\) kaliteIstendi\(d\);/);
  assert.match(INK, /data-au-x'\)\) \{ auDlg\.close\(\); if \(typeof kaliteYeniden === 'function'\) kaliteYeniden\(deck\);/); assert.match(INK, /auDlg\.addEventListener\('close', function \(\) \{ if \(typeof kaliteYeniden === 'function'\) kaliteYeniden\(deck\); \}\)/);
  /* davranış: taze B puanı varken gelen A yanıtı */
  const { F } = arsivKur(), d = { rev: 'B', quality: { score: 85 }, qualityKey: 'B#gB' }; F.deck = d; F.kaliteArsivle(d, { score: 60 }, 'A#gA');
  assert.equal(d.quality.score, 85, 'güncel puan yerinde'); d.rev = 'A'; assert.equal(F.kaliteGeriYukle(d), true); assert.equal(d.quality.score, 60, 'geç yanıt kendi revizyonunda kullanılır');
});

/* ---------- #95-R2 §9 UX ---------- */
test('R2-9a kanıt "eskidi" ayrı: kontrolü olan ama güncel olmayan iddia "bakılmadı" sayılmaz; panelde ayrı yazılır (EN karşılığı)', () => {
  const kur = (guncel) => new Function('kyKayit', 'idGuncel', 'idK', 'idSinif', 'idSemantik', 'arr', cut('  var imKanit = function', '  /* #90: toplu onarım durumu') + ';return imKanit;')(() => ({}), () => guncel, () => ({ durum: 'supported' }), () => null, () => null, (x) => (Array.isArray(x) ? x : []));
  const d = { slides: [{ els: [{ iddia: [{ kontrol: { durum: 'supported' } }, {}] }] }] };
  let o = kur(false)(d); assert.deepEqual([o.eski, o.bakilmadi, o.destek], [1, 1, 0]);
  o = kur(true)(d); assert.deepEqual([o.eski, o.destek], [0, 2]);
  const s = cut("    var kz = imKanit(d), top", "    if (Pt.oto.length"); assert.match(s, /kz\.eski/); assert.ok(INK.includes("'{#} eskidi (metin ya da kaynak değişti, yeniden kontrol gerekir)': '{#} stale"));
});
test('R2-9b kapsam ve ölçüt görünür: son QA "sorun bulunmadı" kapsamını söyler; plan sayı denetimi "doğrulandı" demez; kalabalık uyarısı ölçütü söyler; kısalan başlık tam metniyle; bulgu satırı sorunlu cümleyi gösterir', () => {
  assert.equal((INK.match(/'<span>sorun bulunmadı<\/span>'\) \+ FQ_KAPSAM/g) || []).length, 2, 'iki "sorun bulunmadı" da kapsamlı');
  assert.match(INK, /var FQ_KAPSAM = '<span data-fq-kapsam>kapsam: görünüm, okunabilirlik ve istek kapsamı · kaynak doğruluğu bu denetimde ölçülmez<\/span>'/);
  assert.ok(!INK.includes("', hepsi kaynakta var'"), 'sayı eşleşmesi "hepsi kaynakta var" demez'); assert.ok(INK.includes('yalnız sayı eşleşmesi; atıf ve anlam desteği ayrıca denetlenir'));
  assert.match(INK, /'\. asetat kalabalık \(' \+ b\.length \+ ' madde, ' \+ len \+ ' harf; sınır: 5’ten fazla madde ya da 560 harf\)/);
  assert.match(INK, /maxlength="80" value="' \+ X\(s\.t\) \+ '" title="' \+ X\(s\.t\) \+ '" data-st-t=""/);
  assert.match(cut('    var imSat = function (g) {', "    /* MASTER V3 F1-03/F1-05"), /data-im-cumle title="' \+ X\(cm\) \+ '"/);
  const EN = fs.readFileSync(path.join(__dirname, '..', 'js/i18n-en.js'), 'utf8'); assert.ok(EN.includes('"{#}. asetat kalabalık ({#} madde, {#} harf; sınır:'));
  assert.match(cut('  var imOnizle = function', '  /* #93 §B5/§B6'), /imDug\('data-im-uygula', 'uygula', true, !uyg\)/, 'uygulanacak öneri yoksa uygula kapalı');
});

test('R2-9c rozet puanın neyi ölçtüğünü söyler; açık inceleme bulgusuyla 100/100 "kalite" değil "puan" + "yayına hazır demek değil"; bo yoksa eski bileşen sırası aynı', () => {
  const YE = (y) => ({ ready: 'Yayına hazır', needs_review: 'İnceleme gerekli', not_ready: 'Hazır değil' }[y.durum] || '');
  const KE = new Function('yayinEtiket', 'boyutParca', cut('  var kaliteEtiket = function', '  var paintKalite') + ';return kaliteEtiket;')(YE, () => ['kanıt: ölçülmedi']);
  const nr = { durum: 'needs_review', p0: 0, p1: 3 }, rd = { durum: 'ready', p0: 0, p1: 0 };
  let k = KE({ score: 100 }, { score: 100 }, { summary: { errors: 0, warnings: 0 } }, nr, { kanit: { toplam: 0 } });
  assert.equal(k.metin, 'puan 100/100');
  assert.ok(k.bilesen.includes('puanın ölçtüğü: biçim, yoğunluk, yapı ve istek kapsamı kuralları; anlam ve kaynak doğruluğu değil'));
  assert.ok(k.bilesen.includes('yüksek puan yayına hazır demek değil: açık inceleme bulgusu var'));
  k = KE({ score: 100 }, { score: 100 }, { summary: { errors: 0, warnings: 0 } }, rd, { kanit: { toplam: 0 } });
  assert.equal(k.metin, 'kalite 100/100'); assert.ok(!k.bilesen.some((x) => /yayına hazır demek değil/.test(x)), 'karşı örnek: hazır destede uyarı yok');
  k = KE({ score: 100 }, { score: 100 }, null, nr);
  assert.ok(!k.bilesen.some((x) => /puanın ölçtüğü|yayına hazır demek/.test(x)), 'bo yoksa yeni bileşen yok (#87 sırası)');
  assert.match(INK, /': biçim ve içerik kurallarında sorun bulunmadı \(kaynak doğruluğu ayrıca denetlenir\)\.'/);
});

test('R2-12 teşhis (teshisKur): sürüm/yol/ilk-son plan/düşen/tamamlanan/ek çağrı/ret kodu/onarım (uygulanan ≠ kapanan)/QA ve dışa aktarım revizyonu; metin, not, kaynak içeriği yok', () => {
  const src = cut('  var teshisKur = function', '  var disaIz = ');
  const disaIz = new WeakMap();
  const d = { title: 'GİZLİ BAŞLIK', qualityKey: '3|list:A:10', yol: { k: 'arastirma', dusen: [{ id: 'p4' }], ekCagri: 1, tekRed: 'kanit_yok' },
    slides: [{ plan: { id: 'p1' }, notes: 'GİZLİ NOT' }, { plan: { id: 'p4', neden: 'tek_asetat' }, els: [{ text: 'GİZLİ METİN' }] }, { plan: { id: 'p9' } }] };
  const imRapor = new WeakMap([[d, { yapilan: ['a', 'b', 'c'], kapanan: 1 }]]);
  disaIz.set(d, { k: '3|x', tur: 'pdf' });
  const T = new Function('arr', 'imRapor', 'plotMeta', 'ISTEMCI_SURUM', 'deckKey', 'disaIz', src + ';return teshisKur;')((x) => (Array.isArray(x) ? x : []), imRapor, { surum: { istemci: 95, sunucu: 95 } }, 95, () => '3|list:A:10', disaIz);
  const o = T(d);
  assert.deepEqual([o.surum, o.yol, o.plan, o.dusen, o.tamamlanan, o.ekCagri, o.tekRed, o.onarim, o.disaTur], [{ istemci: 95, sunucu: 95 }, 'arastirma', { ilk: 'p1', son: 'p9', n: 3 }, 1, 1, 1, 'kanit_yok', { uygulanan: 3, kapanan: 1 }, 'pdf']);
  assert.equal(o.qaRev, o.guncel, 'QA güncel revizyonda'); assert.notEqual(o.disaRev, o.guncel, 'dışa aktarım eski revizyonda: ayrı görünür');
  assert.ok(!/GİZLİ/.test(JSON.stringify(o)), 'metin/not/başlık sızmaz');
  assert.deepEqual(o.derleme, { istemci: null, sunucu: null }, 'derleme kimliği yoksa uydurulmaz');
  /* #95-R3 §13: derleme kimliği (sürümden ayrı) istemci ve sunucudan */
  const T2 = new Function('arr', 'imRapor', 'plotMeta', 'ISTEMCI_SURUM', 'ISTEMCI_DERLEME', 'deckKey', 'disaIz', src + ';return teshisKur;')((x) => (Array.isArray(x) ? x : []), imRapor, { surum: { istemci: 95, sunucu: 95, derleme: '95-r3' } }, 95, '95-r3', () => '3|list:A:10', disaIz);
  assert.deepEqual(T2(d).derleme, { istemci: '95-r3', sunucu: '95-r3' });
  /* #95-R3-FINAL: final derleme ara çıktıdan (95-r3) ayrı; istemci ve sunucu aynı kimliği taşır (sürüm 95 ve ?v= önbellek sözleşmesi değişmez) */
  const di = (INK.match(/var ISTEMCI_DERLEME = '([^']+)';/) || [])[1], ds = (SRV.match(/const SUNUM_DERLEME = "([^"]+)";/) || [])[1];
  assert.equal(di, '96-ac23');      /* RC-06 (17.12): RC sözleşmesi (celis/celisG, paket sırası) yeni derleme */      /* MASTER V3 FINAL FIX: yeni sunucu "dogrulanmadi" nedeni gönderir; eski sekme derleme farkıyla "uyumsuz" sayılmalı */ assert.equal(ds, di, 'istemci ve sunucu derlemesi eşit'); assert.match(SRV, /surum: SUNUM_SURUM, derleme: SUNUM_DERLEME, motor,/);
  assert.match(INK, /derleme: r && r\.engine && typeof r\.engine\.derleme === 'string' \? r\.engine\.derleme\.slice\(0, 24\) : null/);
  assert.match(INK, /if \(r\.yol && typeof teshisKur === 'function'\) r\.teshis = teshisKur\(d\);/);
  assert.match(INK, /disaIz\.set\(d, \{ k: deckKey\(d\), tur: tur \}\)/, 'PDF/PPTX dışa aktarımı revizyonu işaretler (deste nesnesine yazmadan)');
  assert.match(INK, /imRapor\.get\(deck\)\.kapanan = sy\.coz;/);
});

summary();
