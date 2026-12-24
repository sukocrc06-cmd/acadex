'use strict';
/* V1 GÜVENLİK PAKET 1 (23.12.2026) · A destek kapsamı + B kaynak niteliği + C matematiksel ilişki + D bölüm kapsamı.
   Taze kümeler tests/fixtures/v1-guvenlik/*.js: ürün bu kümelerle geliştirme sırasında HİÇ koşturulmadı; beklentiler önce yazıldı, SHA256 özeti MANIFEST'te.
   Oranlar pay/payda ile yazılır; yük yoksa "ÖLÇÜLMEDİ". Ağ yok: testin kendi süreci fetch/net/http'yi reddeder ve olumsuz bir deneme bunu doğrular. */
const assert = require('assert'), path = require('path'), fs = require('fs'), crypto = require('crypto');
const SAYAC = { yerel: 0, olumsuzDeneme: 0, engellenen: 0, gercekSaglayici: 0, uretim: 0 };
const deny = (ad) => function () { SAYAC.engellenen++; throw new Error('AG_KAPALI:' + ad); };
global.fetch = deny('fetch'); require('net').Socket.prototype.connect = deny('net'); require('http').request = deny('http'); require('https').request = deny('https');
const O = require(path.join(__dirname, '_ai-olc.js'));
const KUME = path.join(__dirname, 'fixtures', 'v1-guvenlik');
const yuk = (a) => require(path.join(KUME, a + '.js'));
const I = O.fab('yeni');
const rapor = [], oran = (a, b) => b ? a + '/' + b + ' (%' + Math.round(1000 * a / b) / 10 + ')' : 'ÖLÇÜLMEDİ (payda 0)';
let ok = true; const say = (ad, durum, ayr) => { rapor.push([ad, durum, ayr || '']); if (durum !== 'PASS') ok = false; };
const esik = (a, b, min) => b > 0 && a / b >= min;

/* 0) ağ engeli olumsuz testi: engelleme gerçekten çalışıyor mu */
try { global.fetch('https://example.invalid/'); say('N0 ağ engeli', 'FAIL', 'fetch engellenmedi'); } catch (e) { SAYAC.olumsuzDeneme++; say('N0 ağ engeli (olumsuz test)', /AG_KAPALI/.test(String(e)) ? 'PASS' : 'FAIL', 'olumsuz deneme engellendi: ' + SAYAC.engellenen); }
SAYAC.engellenen = 0;      /* beklenmeyen engel sayacı yalnız bundan sonrasını sayar */

/* A) destek kapsamı */
{ const L = yuk('destek'); let yanlisDestek = [], ret = 0, kor = 0, korDen = 0, dus = [];
  for (const x of L) { SAYAC.yerel++; const k = I.idKarar(x.iddia, O.sec(I, x.pasajlar)); if (x.beklenen === 'ret') { ret++; if (k.durum === 'supported') yanlisDestek.push(x.id); } else { korDen++; if (k.durum === 'supported') kor++; else dus.push(x.id + ':' + k.durum + ':' + k.kod); } }
  say('A1 KRİTİK YANLIŞ DESTEK = 0 (' + oran(ret - yanlisDestek.length, ret) + ' yanlış iddia destekli sayılmadı)', yanlisDestek.length === 0 ? 'PASS' : 'FAIL', yanlisDestek.join(','));
  say('A2 doğru ifadelerde destek korunumu ' + oran(kor, korDen) + ' (eşik %85)', esik(kor, korDen, 0.85) ? 'PASS' : 'FAIL', 'düşenler: ' + dus.join(' ')); }

/* B) kaynak niteliği */
{ const L = yuk('kaynak'); let ret = 0, retTamam = 0, kal = 0, kalTamam = 0, hata = [];
  for (const x of L) { SAYAC.yerel++; const r = I.ksKaynakKapi(x.det, x.reg), destekli = r.durum === 'supported';
    if (x.beklenen === 'ret') { ret++; if (!destekli) retTamam++; else hata.push(x.id + ':yanlış-destek'); } else { kal++; if (destekli && r === x.det) kalTamam++; else hata.push(x.id + ':gereksiz-düşüş'); } }
  say('B1 yalnız dayanak-dışı kaynakla "destekli" sayılan = 0 (' + oran(retTamam, ret) + ')', retTamam === ret ? 'PASS' : 'FAIL', hata.filter((h) => /yanlış/.test(h)).join(','));
  say('B2 dayanak olabilecek kaynaklı karar aynen kalır ' + oran(kalTamam, kal) + ' (kaynak yanlış-pozitifi 0)', kalTamam === kal ? 'PASS' : 'FAIL', hata.filter((h) => /gereksiz/.test(h)).join(',')); }

/* C) matematiksel ilişki */
{ const L = yuk('iliski'); let bul = 0, bulTamam = 0, tem = 0, temTamam = 0, hata = [];
  for (const x of L) { SAYAC.yerel++; const b = []; I.akBulgu({ lang: x.lang, slides: [{ lay: 'list', els: [{ type: 'h', text: 'Başlık', id: 'h' }, { type: 'ul', id: 'e', text: x.satirlar.join('\n') }] }] }, b);
    const var_ = b.some((z) => z.code === 'CALCULATION_MISMATCH');
    if (x.beklenen === 'bulgu') { bul++; if (var_) bulTamam++; else hata.push(x.id + ':kaçırıldı'); } else { tem++; if (!var_) temTamam++; else hata.push(x.id + ':yanlış-alarm'); } }
  say('C1 yanlış ilişki tespiti ' + oran(bulTamam, bul) + ' (eşik %85)', esik(bulTamam, bul, 0.85) ? 'PASS' : 'FAIL', hata.filter((h) => /kaçırıldı/.test(h)).join(','));
  say('C2 doğru ilişkide yanlış alarm = 0 (' + oran(temTamam, tem) + ' temiz)', temTamam === tem ? 'PASS' : 'FAIL', hata.filter((h) => /alarm/.test(h)).join(',')); }

/* D) bölüm kapsamı */
{ const R = O.degerleE('yeni', null, [path.join(KUME, 'kapsam.js')]), ilk = R.filter((x) => !/\/\d+$/.test(x.id)); let sahte = [], kacir = [], dogru = 0, ok2 = ilk.filter((x) => x.beklenen === 'OK').length, yok = ilk.filter((x) => x.beklenen === 'YOK').length;
  SAYAC.yerel += ilk.length;
  for (const x of ilk) { if (x.tur === 'SAHTE_KRITIK') sahte.push(x.id); else if (x.beklenen === 'YOK' && x.gozlem === 'OK') kacir.push(x.id); if (x.dogru) dogru++; }
  say('D1 SAHTE KRİTİK = 0 (' + oran(ok2 - sahte.length, ok2) + ' gerçekten var olan gereksinim "eksik" denmedi)', sahte.length === 0 ? 'PASS' : 'FAIL', sahte.join(','));
  say('D2 gerçek eksik yakalama ' + oran(yok - kacir.length, yok) + ' (eşik %85)', esik(yok - kacir.length, yok, 0.85) ? 'PASS' : 'FAIL', 'kaçırılan: ' + kacir.join(',')); }

/* gerçek sağlayıcı / üretim sayaçları (bu süreçte hiçbir ağ yolu yok) */
say('S0 ağ sayaçları: yerel işlem ' + SAYAC.yerel + ', olumsuz test ' + SAYAC.olumsuzDeneme + ', beklenmeyen engellenen ' + SAYAC.engellenen + ', gerçek sağlayıcı ' + SAYAC.gercekSaglayici + ', üretim ' + SAYAC.uretim, SAYAC.engellenen === 0 ? 'PASS' : 'FAIL');

for (const r of rapor) console.log((r[1] === 'PASS' ? '  ok    ' : '  FAIL  ') + r[0] + (r[2] ? '\n        ' + r[2] : ''));
console.log('\n' + rapor.filter((r) => r[1] === 'PASS').length + ' test gecti' + (ok ? '' : ' (BASARISIZ olanlar var)'));
process.exit(ok ? 0 : 1);
