/* ==========================================================================
   ACADEX — #90 DENETİM PANELİ · HATA İLETİLERİ TR/EN · KAYNAK TARİHİ (tests/sunum-90-panel.js)

   NEDEN VAR (05.12.2026): #90 çelişkili iddiayı (güncel #50 kontrolü "contradicted") yayın kapısına P1 olarak ekledi, ama
   KONTROL_CONTRADICTED qaListe'de satır üretmez: çelişkili destede İyileştirme Merkezi üstte "Paylaşmadan önce gözden geçirmen
   gereken noktalar var" derken listede "Düzeltilecek bir sorun bulunmadı" yazıyordu. Kapının saydığı ama listede satırı olmayan
   kod artık dostça ayrı satırla söylenir; kapıda P0/P1 sayılan bulgu önem tablosundan bağımsız olarak "küçük öneriler" altına
   katlanmaz. Araştırma hata kutusu (413/429/zaman aşımı/kaynak yok) ve toplu onarım durumu EN arayüzde Türkçe kalıyordu.
   Kaynak tarihi: sayfadaki erişim tarihi ve yalın "tarih(i)" sözcüğü yayın yılı sayılıyordu; Vikipedi (#90'dan beri tarihsiz)
   her sayılı iddiada SOURCE_WIKI'nin yanında bir de SOURCE_UNDATED alıyordu.
   Bu testler kaynak dilimlerini taklit bağımlılıklarla çalıştırır; canlı model/arama kalitesini kanıtlamaz.
   Çalıştırma:  node tests/sunum-90-panel.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const ink = readSource('js/acadex-ink.js');
const SRV = readSource('supabase/functions/sunum-research/index.ts');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const X = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => String(x == null ? '' : x).trim();

/* ---------- A: İyileştirme Merkezi (imBolum) — kapı ↔ liste tutarlılığı ---------- */
const AILE = cut(ink, '  var IM_AILE = [', '  /* asetatta yalnız bir künyeli');
const YK = cut(ink, '  var YK_P1 = {', '  var ykIz = ');
const QK = cut(ink, '  var QA_KRITIK = {', '  var QA_PRI = ');
const DUG = ink.match(/  var imDug = function[^\n]+/)[0];
const IMB0 = cut(ink, '  var imBolum = function (d, L) {', '  /* #85: gerçek sayım özeti.');
const panel = (IMB) => new Function('Y', 'X', 'qaOneri',
  "var QA_PRI = ['kritik', 'yuksek', 'orta', 'dusuk']; var qaOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };" + QK + YK + AILE + DUG + '\n' +
  'var yayinKarar = function () { return Y.y; }, teknikTazeSonuc = function () { return null; }, imPlan = function () { return { oto: [], model: [], elle: [] }; }, imRapor = null, fqTaze = null, undoS = [], imS = null, imOnizle = function () { return ""; };' +
  'var imKanit = function () { return { destek: 0, kismen: 0, dogrulanamadi: 0, celiski: Y.celiski || 0, bakilmadi: 0 }; };\n' + IMB + '; return { imBolum: imBolum, IM_KAPI_TR: IM_KAPI_TR };');
const Y = {};
const P = panel(IMB0)(Y, X, () => 'öneri');
const deste = { slides: [{ id: 's1' }, { id: 's2' }, { id: 's3' }] };
const bul = (code, severity, sl, src) => ({ id: code + '@' + sl, source: src || 'content', sources: [src || 'content'], code, severity, slideIndex: sl == null ? null : sl - 1, message: 'mesaj ' + code, priority: severity === 'error' ? 'yuksek' : severity === 'info' ? 'dusuk' : 'orta', els: [], why: [] });
const yk = (durum, p0, p1) => ({ durum, p0: p0.length, p1: p1.length, p2: 0, kod: { p0, p1 }, eksik: [] });
const detay = (h) => { const i = h.indexOf('<details class="im-az"'); return i < 0 ? '' : h.slice(i, h.indexOf('</details>', i)); };

test('A1 çelişkili iddia (yalnız kapıda, listede satırı yok): üst satır "gözden geçir" iken liste "sorun yok" DEMEZ; dostça satır + kaynakları aç, ham kod yalnız öznitelikte', () => {
  Y.y = yk('needs_review', [], ['KONTROL_CONTRADICTED']); Y.celiski = 1;
  const h = P.imBolum(deste, []);
  assert.match(h, /data-im-durum="needs_review"/);
  assert.doesNotMatch(h, /data-im-yok|data-im-onemsiz/, 'liste "sorun yok" diyor');
  assert.match(h, /<li data-im-kapi="KONTROL_CONTRADICTED" class="p-orta"><b>Kanıt kontrolü bazı iddialarda kaynakla çelişki buldu/);
  assert.match(h, /data-im-kapi="KONTROL_CONTRADICTED"[^]*data-im-kaynak/, 'kaynakları aç düğmesi');
  assert.doesNotMatch(h.replace(/data-im-kapi="[A-Z_]+"/g, ''), /KONTROL_CONTRADICTED/, 'ham kod metinde görünmez');
});
test('A2 içerik denetimi çökünce (QA_UNREADABLE, P0): kritik satır; ready destede satır yok ve "Düzeltilecek bir sorun bulunmadı"', () => {
  Y.y = yk('not_ready', ['QA_UNREADABLE'], []); Y.celiski = 0;
  const h = P.imBolum(deste, []);
  assert.match(h, /<li data-im-kapi="QA_UNREADABLE" class="p-kritik"><b>İçerik denetimi çalışamadı; sunum hazır sayılmaz/);
  Y.y = yk('ready', [], []);
  const h2 = P.imBolum(deste, []);
  assert.match(h2, /data-im-yok>Düzeltilecek bir sorun bulunmadı/); assert.doesNotMatch(h2, /data-im-kapi/);
});
test('A3 kapı kodu listede zaten varsa ikinci satır yok; bilinmeyen kapı kodu genel dostça satırla', () => {
  Y.y = yk('needs_review', [], ['CITATION_MISMATCH', 'YENI_KOD_X']);
  const h = P.imBolum(deste, [bul('CITATION_MISMATCH', 'warning', 2)]);
  assert.doesNotMatch(h, /data-im-kapi="CITATION_MISMATCH"/);
  assert.match(h, /data-im-kapi="YENI_KOD_X" class="p-orta"><b>Yayın kapısı bir sorun saydı/);
});
test('A4 katlama: yalnız bilgi + eylemsiz aile katlanır; kapıda P1 sayılan kod (önemi info gelse de) ASLA katlanmaz', () => {
  Y.y = yk('ready_warn', [], []);
  const h = P.imBolum(deste, [bul('SOURCE_UNDATED', 'info', 2), bul('REPEATED_LAYOUT', 'info', 3)]);
  assert.match(h, /data-im-onemsiz/); assert.match(detay(h), /data-im-aile="iddia"/); assert.match(detay(h), /data-im-aile="gorunum"/);
  Y.y = yk('needs_review', [], ['NOTES_SLIDE_MISMATCH']);
  const h2 = P.imBolum(deste, [bul('NOTES_SLIDE_MISMATCH', 'info', 2)]);      /* önemi info'ya inse bile kapı P1 sayar */
  assert.doesNotMatch(detay(h2), /data-im-aile="not"/, 'P1 bulgu katlandı'); assert.match(h2, /data-im-aile="not"/);
  assert.doesNotMatch(h2, /data-im-onemsiz/);
});
test('A5 mutasyon: kapı satırı kaldırılınca A1 yakalar (eski davranış: needs_review + "Düzeltilecek bir sorun bulunmadı")', () => {
  const M = IMB0.replace('var kapi = [].concat(y.kod.p0, y.kod.p1)', 'var kapi = [].concat([])'); assert.notEqual(M, IMB0);
  const Pm = panel(M)(Y, X, () => 'öneri'); Y.y = yk('needs_review', [], ['KONTROL_CONTRADICTED']);
  assert.match(Pm.imBolum(deste, []), /data-im-yok>Düzeltilecek bir sorun bulunmadı/);
  const M2 = IMB0.split(' || imKapi(x); });').join('; });'); assert.notEqual(M2, IMB0);      /* MASTER V3 F1-04: imIfade de aynı korumayı taşır; ikisi birden kaldırılır */
  Y.y = yk('needs_review', [], ['NOTES_SLIDE_MISMATCH']);
  assert.match(detay(panel(M2)(Y, X, () => 'öneri').imBolum(deste, [bul('NOTES_SLIDE_MISMATCH', 'info', 2)])), /data-im-aile="not"/, 'koruma kalkınca P1 katlanır');
});

/* ---------- B: EN arayüz — araştırma hata kutusu, toplu onarım durumu, sürüm bildirimi ---------- */
/* acadex-i18n look() kurallarının alt kümesi: birebir, sayı → {#}, sondaki noktalama, " · " parçaları. ({*} anahtarı geç eklenince görülmez: PAT yüklemede kurulur.) */
const look = (T, k) => {
  k = k.replace(/\s+/g, ' ').trim(); if (T[k] != null) return T[k];
  const nums = []; const tk = k.replace(/\d+(?:[.,:]\d+)*/g, (m) => { nums.push(m); return '{#}'; }); if (nums.length && T[tk] != null) { let i = 0; return T[tk].replace(/\{#\}/g, () => nums[i++]); }
  if (k.indexOf(' · ') > 0) { const ps = k.split(' · ').map((p) => look(T, p)); if (ps.every((p) => p != null)) return ps.join(' · '); }
  const mm = k.match(/^(.*?)(\s*[:…!?.]+)$/); if (mm && mm[1] && T[mm[1]] != null) return T[mm[1]] + mm[2];
  return null;
};
const dugumler = (h) => h.replace(/<[^>]+>/g, '\u0000').split('\u0000').map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s));
const TRH = /[çğıöşüÇĞİÖŞÜ]/;
const HT = cut(ink, '  var HATA_TR = ', '\n  /* ÖNERİ PANELİ YAŞAM DÖNGÜSÜ');
const AR = new Function('window', HT + '; return { HATA_TR: HATA_TR, HATA_EN: HATA_EN, arSozluk: arSozluk };');
const HG = cut(ink, '    var hataGoster = function (neden, ek) {', '    Promise.resolve(p).then(function (o) {');

test('B1 HATA_TR ↔ HATA_EN anahtarları birebir; EN metinde Türkçe harf yok; 413/429 kodu korunur', () => {
  const W = { AX_EN: { t: {} } }, A = AR(W);
  assert.deepEqual(Object.keys(A.HATA_EN).sort(), Object.keys(A.HATA_TR).sort());
  Object.keys(A.HATA_EN).forEach((k) => { assert.ok(!TRH.test(A.HATA_EN[k]), k); ['413', '429'].forEach((c) => assert.equal(A.HATA_TR[k].includes(c), A.HATA_EN[k].includes(c), k + ' ' + c)); });
  A.arSozluk(); Object.keys(A.HATA_TR).forEach((k) => assert.equal(W.AX_EN.t[A.HATA_TR[k]], A.HATA_EN[k], k));
  const W2 = { AX_EN: { t: { 'tekrar dene': 'retry' } } }; AR(W2).arSozluk(); assert.equal(W2.AX_EN.t['tekrar dene'], 'retry', 'var olan çeviri ezilmez');
});
test('B2 hata kutusu: neden, bekleme süresi, devam notu ve sabit cümle ayrı öğede → EN arayüzde her metin düğümü çevrilir; TR içerik aynı', () => {
  const W = { AX_EN: { t: {} } }, A = AR(W), help = { hidden: true, innerHTML: '' }, th = { hidden: false };
  const hataGoster = new Function('th', 'help', 'X', 'arSozluk', HG + '; return hataGoster;')(th, help, X, A.arSozluk);
  hataGoster(A.HATA_TR.kota, ['(yaklaşık 42 sn sonra)', 'Bulunan kaynaklar saklandı; “tekrar dene” aramayı yinelemeden yalnız yazımı dener.']);
  assert.equal(help.hidden, false); assert.equal(th.hidden, true);
  assert.match(help.innerHTML, /<span data-ar-neden>arama ve yazım servisinin dakikalık kotası doldu \(429\); bir dakika bekleyip tekrar dene<\/span>\./);
  const D = dugumler(help.innerHTML); assert.ok(D.length >= 6, D.join(' | '));
  D.forEach((s) => { const r = look(W.AX_EN.t, s); assert.ok(r != null, 'çevrilmedi: ' + s); assert.ok(!TRH.test(r), 'EN içinde Türkçe: ' + r); });
  assert.equal(look(W.AX_EN.t, '(yaklaşık 42 sn sonra)'), '(in about 42 s)');
  hataGoster(A.HATA_TR.zaman); assert.ok(dugumler(help.innerHTML).every((s) => look(W.AX_EN.t, s) != null), 'ek yokken de');
  /* çağrı yeri: #83 sabit dizesi korunur, ekler dizi olarak geçer */
  assert.ok(ink.includes("HATA_TR[o.hata === 'boyut' && (o.yazim === 0 || o.yazim === 1) ? 'boyut' + o.yazim : o.hata]"));
  assert.match(ink, /\[o\.hata === 'kota' && o\.bekle \? '\(yaklaşık ' \+ o\.bekle \+ ' sn sonra\)' : '', o\.devam \? '[^']+' : ''\]\.filter\(Boolean\)\);/);
});
test('B3 toplu onarım durumu ve kapı satırları EN sözlükte; önizleme ve kayıt notu parça parça çevrilir (ham durum kodu yok)', () => {
  const MD = cut(ink, '  var IM_MDURUM_TR = ', '  var imPaint = null;');
  const SZ = cut(ink, '  var imSozluk = function () {', '\n  };\n') + '\n  };\n';
  const W = { AX_EN: { t: {} } };
  const R = new Function('window', AILE + MD + SZ + '; imSozluk(); return { IM_MDURUM_TR: IM_MDURUM_TR, IM_KAPI_TR: IM_KAPI_TR, imMDurum: imMDurum };')(W);
  Object.keys(R.IM_MDURUM_TR).forEach((k) => { const e = W.AX_EN.t[R.IM_MDURUM_TR[k]]; assert.ok(e && !TRH.test(e), k); });
  Object.keys(R.IM_KAPI_TR).forEach((k) => { const e = W.AX_EN.t[R.IM_KAPI_TR[k]]; assert.ok(e && !TRH.test(e), k); });
  const not = 'Acadia önerisi alınamadı · ' + R.imMDurum('sinir') + ' · yalnız güvenli yerel düzeltmeler yapıldı.';
  assert.ok(ink.includes("'Acadia önerisi alınamadı · ' + imMDurum(m.durum) + ' · yalnız güvenli yerel düzeltmeler yapıldı.'"));
  assert.equal(look(W.AX_EN.t, not), 'Could not get Acadia proposals · too many requests in a short time, try again in a few minutes · only safe local fixes were made.');
  assert.ok(ink.includes("'<span data-im-mdurum>Acadia önerisi alınamadı · ' + X(imMDurum(S.mdurum)) + '</span>; ' : '') + '<span>sayı, kaynak ya da atıf eklenmez; tek adımda geri alınabilir</span>)</small></p>"));
  assert.ok(look(W.AX_EN.t, 'Acadia önerisi alınamadı · ' + R.imMDurum('kota')) != null);
  assert.ok(look(W.AX_EN.t, 'sayı, kaynak ya da atıf eklenmez; tek adımda geri alınabilir') != null);
});
test('B4 sürüm bildirimi: ileti ve düğme ikisi de arayüz dilinde (gqDil), deste dilinde (curLang) değil', () => {
  const s = ink.match(/  var arSurum = function[\s\S]*?\n  \};/)[0];
  assert.match(s, /gqDil\(\) === 'en' \? 'Acadex was updated/); assert.match(s, /gqDil\(\) === 'en' \? 'reload →' : 'yenile →'/); assert.doesNotMatch(s, /curLang\(\)/);
});

/* ---------- C: kaynak tarihi ve kaynakça güvencesi ---------- */
const findYear = new Function(cut(SRV, 'const AY = ', 'const findYear') + cut(SRV, 'const findYear', '\n};\n').replace('const findYear = (text: string, url: string): string =>', 'const findYear = (text, url) =>').replace(/\(y: number\)/g, '(y)') + '\n};\n; return findYear;')();
test('C1 sunucu findYear: erişim tarihi yayın yılı değildir; yalın "tarih(i)" sözcüğü değil yalnız "Tarih:" etiketi; eski davranış korunur', () => {
  assert.equal(findYear('Kaynakça listesi. Erişim tarihi: 05.12.2026', 'https://ornek.org/a'), '');
  assert.equal(findYear('Accessed on 3 March 2026. Report body', 'https://ornek.org/a'), '');
  assert.equal(findYear('Retrieved 2025-11-02 from the archive', 'https://ornek.org/a'), '');
  assert.equal(findYear('Erişim tarihi: 05.12.2026 · Yayın tarihi: 14 Mart 2021', 'https://ornek.org/a'), '2021', 'erişim öbeği çıkar, yayın tarihi kalır');
  assert.equal(findYear('Türkiye güneş enerjisi tarihi 2005 yılında başlayan teşvikle hızlandı.', 'https://ornek.org/a'), '', 'tarih = history');
  assert.equal(findYear('Tarih: 12.03.2023 — Haber', 'https://ornek.org/a'), '2023');
  /* doğrulayıcı bulgusu: erişim öbeği yalnız tarih biçimini yutar; "Açık/Hızlı Erişim", "Erişim sayısı" ardındaki yayın tarihi kalır */
  const DP = 'https://dergipark.org.tr/tr/pub/x/issue/1/2';
  assert.equal(findYear('Açık Erişim · Yayın tarihi: 14 Mart 2021 · Makale', DP), '2021');
  assert.equal(findYear('Hızlı Erişim Yayın Tarihi: 12.03.2021', DP), '2021');
  assert.equal(findYear('Açık erişim dergisi, yayın: 2020', DP), '2020');
  assert.equal(findYear('Erişim sayısı 1.245 · Published 2022', DP), '2022');
  assert.equal(findYear('Açık Erişim · 14 Mart 2021', DP), '2021');
  /* TDK yazımı "yayım-" da yayın etiketidir */
  assert.equal(findYear('Yayımlanma Tarihi Haziran 2021', DP), '2021');
  assert.equal(findYear('Open Access. Erişim Bilgisi\nYayımlanma tarihi 2019', DP), '2019');
  assert.equal(findYear('Erişim: 05.12.2026 Yayımlanma tarihi 2019', DP), '2019');
  assert.equal(findYear('Yayımlandı 2018', DP), '2018');
  /* erişim tarihi biçimleri yine yutulur */
  for (const t of ['Erişim tarihi: 5 Aralık 2026', 'Erişim tarihi: 5 Aralık, 2026', 'Erişim tarihi: Aralık 2025', 'ERİŞİM TARİHİ: 05.12.2026', 'Accessed March 3, 2023', 'Accessed: Dec. 5, 2026', 'Accessed 12/05/2025']) assert.equal(findYear(t, DP), '', t);
  assert.equal(findYear('Published March 3, 2023', 'https://example.org/report'), '2023');
  assert.equal(findYear('Updated December 2026. © 2026', 'https://blogs.bcm.edu/2024/06/18/how-to-think/'), '2024');
  assert.equal(findYear('', 'https://www.mdpi.com/1996-1073/19/3/604'), '');
});
const KB = cut(ink, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
const IB = cut(ink, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
const K52 = cut(ink, '  /* ---------- #52 (Phase 8.3)', '  /* ---------- #52 son ---------- */');
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const C = new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'dirty', 'gqDil', 'X', 'window', 'ICERIK', KB + IB + K52 + ';return { kyHash: kyHash, kkGruplar: kkGruplar, kkBulgu: kkBulgu, kkKalite: kkKalite };')(
  arr, txt, () => '', {}, () => null, { slides: [] }, () => Promise.reject(new Error('ağ yok')), () => {}, () => 'tr', X, {}, ICERIK);
const kay = (url, ps, o) => { o = o || {}; const sid = (/wikipedia\.org/.test(url) ? 'k' : 'w') + C.kyHash(url); return { sid, n: null, tur: /wikipedia\.org/.test(url) ? 'wiki' : 'web', url, baslik: o.baslik || 'Başlık ' + sid, site: new URL(url).hostname, tarih: o.tarih == null ? '2024' : o.tarih, erisim: '2026', apa: 'APA', ref: null, kalite: { guvenilir: null, sendika: null }, parca: ps.map((m) => ({ pid: 'p' + C.kyHash(sid + '|' + m), metin: m, yer: null, tur: 'pasaj' })) }; };
const qa = (ks, text) => { const reg = {}; ks.forEach((k, i) => { k.n = i + 1; reg[k.sid] = k; }); const r = { cid: 'c1', text, h: 'h', tur: 'sayi', durum: 'unverified', kanit: [].concat(...ks.map((k) => k.parca.map((p) => ({ sid: k.sid, pid: p.pid, rol: 'aday' })))) };
  const out = []; C.kkBulgu({ src: ks.map((k) => k.sid), els: [{ id: 'e1', type: 'ul', text, iddia: [r] }] }, 1, out, { reg, G: C.kkGruplar(reg) }); return out.map((z) => z.code).sort(); };
test('C2 kaynak yayın tarihi eksikliği tek başına bulgu değildir; Vikipedi niteliği korunur, zaman duyarlı dönem denetimi ayrıdır', () => {
  const w = kay('https://tr.wikipedia.org/wiki/Gunes', ['Kurulu güç 2023 yılında 12 GW oldu.'], { tarih: '' });
  assert.equal(C.kkKalite(w).durum, 'wiki');
  assert.deepEqual(qa([w], 'Kurulu güç 2023 yılında 12 GW oldu.'), ['SOURCE_WIKI']);
  const b = kay('https://www.ornekveri.com/a', ['Kurulu güç 2023 yılında 12 GW oldu.'], { tarih: '' });
  assert.deepEqual(qa([b], 'Kurulu güç 2023 yılında 12 GW oldu.'), [], 'yalnız kaynak metadata tarihi yok diye ölçüm uyarısı üretme');
});
test('C3 SOURCE_TITLE_MISSING gerçekten çalışır: kayıt alanı baslik (title alanı kayıtta yok; #90 öncesi kural hiç tetiklenmiyordu)', () => {
  const d = kay('https://www.ornekveri.com/b', ['x'], { baslik: 'projelerimiz_20260427142016.pdf' });
  assert.ok(qa([d], 'Metin').includes('SOURCE_TITLE_MISSING'));
  assert.ok(!qa([kay('https://www.ornekveri.com/c', ['x'], { baslik: 'Güneş enerjisi raporu' })], 'Metin').includes('SOURCE_TITLE_MISSING'));
});
test('C4 kaynakça notları (tam, kısmi kurgusal, iki basım yolu) "her bilgi bu kaynaklardan" güvencesi vermez', () => {
  const K = Function(cut(ink, '  var BV_REFS_KISMI = {', '\n  };\n') + '\n  };\nreturn BV_REFS_KISMI;')();
  [K.tr, K.en].forEach((t) => assert.doesNotMatch(t, /bilgiler bu kaynaklardan gelir|information comes from these sources|bütün|tüm|every|all /i));
  /* #93 §B9 (bilerek değişti): not "doğrulanmadı diye işaretli bir değeri…" diyordu; bu, düzenleme görünümündeki sarı işarete (motorun iç işareti)
     göndermedir ve PPTX/PDF konuşmacı notuyla dışarı çıkıyordu. Uyarının kendisi DURUR, konuşmacının görebildiği şeyle söylenir: atıf numarası. */
  assert.match(K.tr, /atıf numarası taşımayan bir değeri kaynaklı gibi sunma/); assert.match(K.en, /carries no citation number should not be presented as sourced/);
  assert.doesNotMatch(K.tr, /doğrulanmadı diye işaretli/); assert.doesNotMatch(K.en, /marked as unverified/);
  assert.doesNotMatch(ink, /bütün verilerin bu kaynaklardan geldiğini|every figure in the deck comes from these sources|Sunumdaki her bilgi ve rakamın bu kaynaklardan/);
});

summary();
