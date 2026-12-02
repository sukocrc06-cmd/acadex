/* ==========================================================================
   ACADEX — #80 L-33 SEYREK / YOĞUN ASETAT: PDF KUTU GÖLGESİ VE DAR SÜTUN (tests/sunum-80-duzen.js)

   NEDEN VAR (02.12.2026, #80 §5):
     #78 benchmark incelemesinde iki genel düzen kusuru ölçüldü (konuya özel değil):
       A  "golge" kutu biçimi (ör. ax-pitch): kartın bulanık dış gölgesi Chrome PDF'inde yumuşak maskeli (SMask) bitmap
          olur; macOS Önizleme/Quartz bunu kartların çevresinde opak gri dikdörtgen çizer (S07 A2). Poppler temiz
          gösterdiği için önceki turda görülmedi. PDF yazdırma kutusunda bulanık dış gölge yerine bulanıksız 1 px çerçeve
          (pdfGolgeSade), inset üst şerit aynen kalır. Ekran, küçük resim, VQA yakalaması ve PPTX değişmez.
       B  fotoğraf 'yan' yuvası çok sütunlu çeşidin gövdesini sıkıştırıyordu: üç sütun 159 px'e inip 20 pt metin satırda
          2–3 sözcük, 8 satır oluyordu (S02 A3). yuvaDene: fotoğraf yüzünden DARALAN ve ≥4 satır tutan gövde SATIR_EM (9)
          puntodan darsa yuva kapanır; kısa etiket ve düzenin kendi dar sütunu kurala girmez. Fotoğrafsız düzen aynen kalır.
     Kasıtlı minimalist düzen (kısa zaman çizelgesi, az maddeli asetat) bulgu sayılmaz; bu test yalnız bu iki kusuru tutar.
     Ölçülen etki (sunum-gorsel-yuva G9 fixture'ı): fotoğraflı içerik asetatı 19 → 18 (%29,2 → %27,7).

   Bölümler:
     A  pdfGolgeSade saf davranış (bulanık dış gölge → çerçeve; inset korunur; bulanıksız/inset-only/none dokunulmaz)
     B  bağ: PDF düğmesi yazdırma kutusunu doldurduktan hemen sonra pdfGolge çağırır; elHTML (ekran) gölgesi değişmedi
     C  gerçek Chrome PDF: bulanık gölge SMask bitmap üretir, sadeleşmiş gölge üretmez (Chrome yoksa ATLANDI)
     D  dar sütun kuralı yuvaDene'de, eşik sabiti tek yerde
     M  mutasyonlar

   Çalıştırma:  node tests/sunum-80-duzen.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const { makeRunner } = require('./_ts-extract.js');
const { CHROME } = require('./_gorsel-duzenek.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const { test, summary } = makeRunner();
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return src.slice(i, j); };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, b); }); return src; };

const GOLGE_BLOK = (src) => cut(src, "  var PDF_CERCEVE = '", '  var pdfGolge = function');
const yukle = (src) => new Function(GOLGE_BLOK(src) + ';return { sade: pdfGolgeSade, CERCEVE: PDF_CERCEVE };')();
const G = yukle(ink);
const EKRAN = "0 4px 20px rgba(15,23,42,.06),inset 0 4px 0 #4F46E5";      /* elHTML kutuGolge çıktısı, TM.acc örnek */

test('A1 bulanık dış gölge → bulanıksız 1 px çerçeve; inset üst şerit aynen kalır', () => {
  const y = G.sade(EKRAN);
  assert.equal(y, G.CERCEVE + ', inset 0 4px 0 #4F46E5');
  assert.ok(!/\b\d+px\s+\d+px\s+[1-9]\d*px/.test(y.replace(G.CERCEVE, '')), 'bulanık gölge kaldı');
});

test('A2 dokunulmayanlar: yalnız inset, bulanıksız dış gölge, none, boş → null (öğe değişmez)', () => {
  assert.equal(G.sade('inset 0 0 0 2px #4F46E5'), null);
  assert.equal(G.sade('0 0 0 1px rgba(0,0,0,.1)'), null);
  assert.equal(G.sade('none'), null);
  assert.equal(G.sade(''), null);
  assert.equal(G.sade(undefined), null);
});

test('A3 rgb()/rgba() içindeki virgüller gölge ayırıcı sayılmaz; tarayıcının yeniden yazdığı biçim (renk önde) de çözülür', () => {
  assert.equal(G.sade('rgba(15, 23, 42, 0.06) 0px 4px 20px 0px, rgb(79, 70, 229) 0px 4px 0px 0px inset'), G.CERCEVE + ', rgb(79, 70, 229) 0px 4px 0px 0px inset');
  assert.equal(G.sade('rgb(1, 2, 3) 0px 0px 0px 1px'), null);
});

test('B1 PDF düğmesi yazdırma kutusunu doldurduktan hemen sonra sadeleştirir; ekran çizimi (elHTML) aynı gölgeyi kullanır', () => {
  assert.match(ink, /commitEdit\(\); printBox\.innerHTML = deck\.slides\.map\(slideHTML\)\.join\(''\); pdfGolge\(printBox\);\n/);
  assert.match(ink, /kutuGolge\(e\) \? ';background:#FFFFFF;box-shadow:0 4px 20px rgba\(15,23,42,\.06\),inset 0 4px 0 ' \+ TM\.acc : ''/, 'ekran gölgesi değişti');
  assert.match(ink, /var pdfGolge = function \(kok\) \{ QA\('\.sx-el', kok\)\.forEach/);
});

const smask = (golge) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ax80g-')), h = path.join(d, 'a.html'), p = path.join(d, 'a.pdf');
  fs.writeFileSync(h, '<html><style>@page{size:960px 540px;margin:0}body{margin:0;background:#F8F9FB;print-color-adjust:exact;-webkit-print-color-adjust:exact}div{position:absolute;left:70px;top:160px;width:516px;height:158px;background:#fff;border-radius:14px;box-shadow:' + golge + '}</style><div></div></html>');
  try { cp.execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(d, 'prof'), '--no-pdf-header-footer', '--print-to-pdf=' + p, h], { stdio: 'ignore', timeout: 120000 }); return (fs.readFileSync(p, 'latin1').match(/SMask/g) || []).length; }
  finally { fs.rmSync(d, { recursive: true, force: true }); }
};
if (!CHROME) console.log('  ATLANDI  C1 (gerçek Chrome PDF): Chrome bulunamadı — CHROME_BIN ile yol verin. Bu test GEÇTİ sayılmadı.');
else test('C1 gerçek Chrome PDF: ekran gölgesi yumuşak maskeli bitmap üretir (Quartz gri kutu), sadeleşmiş gölge üretmez', () => {
  assert.ok(smask(EKRAN) > 0, 'kusur yeniden üretilemedi: düzeltmenin dayanağı değişti');
  assert.equal(smask(G.sade(EKRAN)), 0, 'PDF gölgesi hâlâ bitmap');
});

test('D1 dar sütun: fotoğraf yüzünden daralan ≥4 satırlık gövde 9 puntodan darsa yuva kapanır; eşik tek yerde', () => {
  const y = cut(ink, '  var yuvaDene = function', '  /* Bildirilen biçimleri');
  assert.match(y, /once = \{\}, onceW = \{\};\n    fitAktar\(sl\.els, d\.els\); d\.els\.forEach\(function \(e\) \{ once\[e\.id\] = e\.size; onceW\[e\.id\] = e\.w; \}\);/, 'genişlik yerleşimden önce alınmıyor');
  assert.match(y, /if \(e\.w < \(onceW\[e\.id\] \|\| e\.w\) && e\.w < SATIR_EM \* e\.size && hd > 3 \* 1\.25 \* e\.size\) return null;/);
  assert.equal((ink.match(/SATIR_EM = \d+/g) || []).length, 1);
  assert.match(ink, /GOVDE_MIN = 18, DUSUS_MAX = 4, ALAKA_MIN = 0\.35, BUTCE_ORAN = 0\.4, SATIR_EM = 9;/);
  /* #78 S02 A3 ölçüleri: 20 pt, 159 px, 214 px yükseklik → kural kapatır; aynı sütun 200 px'te ya da 2 satırlık etikette kapatmaz */
  const kapar = (w, once, size, hd) => w < once && w < 9 * size && hd > 3 * 1.25 * size;
  assert.equal(kapar(159, 240, 20, 214), true);
  assert.equal(kapar(200, 240, 20, 214), false);
  assert.equal(kapar(159, 240, 24, 60), false, 'kısa etiket');
  assert.equal(kapar(159, 159, 20, 214), false, 'düzenin kendi dar sütunu');
});

test('M1 mutasyon: inset bırakılırsa, bulanık gölge korunursa ya da çağrı kalkarsa yakalanır', () => {
  const m1 = yukle(degis(ink, [["if (/\\binset\\b/.test(p)) { ic.push(p); return; }", "if (/\\binset\\b/.test(p)) return;"]]));
  assert.notEqual(m1.sade(EKRAN), G.CERCEVE + ', inset 0 4px 0 #4F46E5');
  const m2 = yukle(degis(ink, [["if (n[2] > 0) bulanik = 1; else ic.unshift(p);", "ic.unshift(p);"]]));
  assert.equal(m2.sade(EKRAN), null, 'bulanık gölge PDF\'te kalır');
  const m3 = degis(ink, [["join(''); pdfGolge(printBox);\n", "join('');\n"]]);
  assert.doesNotMatch(m3, /join\(''\); pdfGolge\(printBox\);\n/);
});

summary();
