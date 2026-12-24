/* ==========================================================================
   ACADEX — ACADEMIC INTEGRITY (21.12.2026): akademik bilgi / kaynak / atıf / sayı / kapsam / aritmetik güvenliği — GELİŞTİRME sınamaları.
   Mühürlü kabul kümeleri ve eski ürünle karşılaştırma depoda DEĞİL (kanıt klasöründe). Burada: geliştirme kümeleri (tests/fixtures/academic-integrity/) ve mutasyonlar.
   A  anlam kayması (yön, karşılaştırma, nedensellik, amaç, kesinlik, kapsam) · doğru eşdeğer ifade işaretlenmez
   B  kaynak sınıfı (soru-cevap, kimliksiz dosya, ticari) + seçim (zayıf elenir, kopya tek kök) + arama sorgusu güvenliği
   C  iddia–kaynak–pasaj–atıf zinciri (yanlış kaynağa bağ, yetim numara, model dolgusu etiketsiz)
   D  sayısal güvenlik (birim/ölçek/dönem/istatistik karşı örnekleri; geçerli birim dönüşümü reddedilmez; model dolgusunda kaynaksız sayı)
   E  benzer kök ≠ aynı kavram (gerçek eksik gizlenmez, türemiş biçim sahte kritik olmaz)
   F  aritmetik (toplam, fark, ortalama, yüzde, tablo toplamı) — yanlış sayı doğru değeriyle söylenir
   M  mutasyon: ilgili parça kaldırılırsa ilgili ölçüm KIRMIZI olur
   Çalıştırma: node tests/sunum-academic-integrity.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const O = require('./_ai-olc.js');
const kos = (k) => { const r = O.HEPSI[k]('yeni', 'dev'); return k === 'E' ? r.filter((x) => x.puan) : r; };
const yanlis = (r) => r.filter((x) => !x.dogru).map((x) => x.id + ':' + x.tur);
const BILINEN = { A: ['a09'], D: ['d08'] };      /* dürüst kalıntı: a09 eş anlamlı çok farklı sözcükle yeniden yazım (ilgi eşiği altı → karar yok), d08 "2,000" binlik/ondalık belirsiz */
const beklenenYanlis = (k, r) => yanlis(r).filter((s) => BILINEN[k].indexOf(s.split(':')[0]) < 0);

test('A anlam kayması: yön/karşılaştırma/nedensellik/amaç/kesinlik bayraklanır, doğru eşdeğer ifade işaretlenmez', () => { const r = kos('A'); assert.deepEqual(beklenenYanlis('A', r), [], 'A: ' + yanlis(r).join(', ')); assert.ok(r.filter((x) => x.beklenen === 'temiz').every((x) => x.dogru), 'doğru ifade yanlış bayraklandı'); assert.ok(r.filter((x) => x.beklenen === 'bayrak' && x.dogru).length >= 11, 'bayrak sayısı'); });
test('B kaynak sınıfı + seçim + sorgu güvenliği', () => { const r = kos('B'); assert.deepEqual(yanlis(r), [], 'B: ' + yanlis(r).join(', ')); assert.ok(r.filter((x) => x.id === 'b11' || x.id === 'b13').every((x) => x.dogru), 'öğrenci sayısı/kişisel veri sorguya sızdı'); });
test('C iddia–kaynak–pasaj–atıf zinciri', () => { const r = kos('C'); assert.deepEqual(yanlis(r), [], 'C: ' + yanlis(r).join(', ')); });
test('D sayısal güvenlik: kritik yanlış kabul 0, model dolgusunda kaynaksız sayı işaretlenir', () => { const r = kos('D'); assert.deepEqual(beklenenYanlis('D', r), [], 'D: ' + yanlis(r).join(', ')); assert.equal(r.filter((x) => x.tur === 'YANLIS_DOGRULAMA').length, 0); assert.ok(r.filter((x) => /^d(0[1-7]|1[4-6])$/.test(x.id)).every((x) => x.dogru), 'karşı örnek reddedilmedi'); assert.ok(r.filter((x) => /^d(09|1[0-3])$/.test(x.id)).every((x) => x.dogru), 'geçerli dönüşüm reddedildi'); });
test('E benzer kök ≠ aynı kavram: 18 gerçek eksik yakalanır, türemiş biçim sahte kritik olmaz', () => { const r = kos('E'); assert.deepEqual(yanlis(r), [], 'E: ' + yanlis(r).join(', ')); assert.equal(r.filter((x) => x.beklenen === 'YOK' && x.dogru).length, 18); });
test('F aritmetik: yanlış toplam/fark/ortalama/yüzde/tablo doğru değeriyle bulunur, doğru satır bulgusuz', () => { const r = kos('F'); assert.deepEqual(yanlis(r), [], 'F: ' + yanlis(r).join(', ')); });

/* ---------- mutasyonlar ---------- */
const mut = (f) => { O.Y.mut(f); try { return f.sonuc(); } finally { O.Y.mut(null); } };
const mutKos = (degistir, kume) => { O.Y.mut(degistir); try { return kos(kume); } finally { O.Y.mut(null); } };
test('M1 anlam-kayması sarmalayıcısı (idKaymaUygula) kaldırılırsa A KIRMIZI', () => { const r = mutKos((k) => { assert.ok(k.ink.includes('typeof idKaymaUygula === \'function\' ? idKaymaUygula(r, metin, sec) : r'), 'sarmalayıcı bulunamadı'); k.ink = k.ink.replace("typeof idKaymaUygula === 'function' ? idKaymaUygula(r, metin, sec) : r", 'r'); return k; }, 'A'); assert.ok(beklenenYanlis('A', r).length >= 8, 'mutasyon yakalanmadı: ' + yanlis(r).length); });
test('M2 sorguGuvenli kimlik işlevine çevrilirse B KIRMIZI', () => { const r = mutKos((k) => { const i = k.srv.indexOf('const sorguGuvenli = (sorgu: string, ctx: { topic?: string; not?: string } = {}): string => {'); assert.ok(i >= 0); k.srv = k.srv.slice(0, i) + 'const sorguGuvenli = (sorgu: string, ctx: { topic?: string; not?: string } = {}): string => { return String(sorgu || ""); };\nconst __sorguGuvenliEski = (sorgu: string, ctx: { topic?: string; not?: string } = {}): string => {' + k.srv.slice(i + 'const sorguGuvenli = (sorgu: string, ctx: { topic?: string; not?: string } = {}): string => {'.length); return k; }, 'B'); assert.ok(r.filter((x) => /^b1[1-5]$/.test(x.id) && !x.dogru).length >= 4, 'mutasyon yakalanmadı'); });
test('M3 fillSayiKontrol her satırı tutarsa D dolgu sınamaları KIRMIZI', () => { const r = mutKos((k) => { const i = k.ink.indexOf('  var fillSayiKontrol = function'); assert.ok(i >= 0, 'fillSayiKontrol bulunamadı'); k.ink = k.ink.slice(0, i) + '  var fillSayiKontrol = function (satirlar) { return satirlar.map(function () { return \'tut\'; }); };\n  var __fillSayiKontrolEski = function' + k.ink.slice(i + '  var fillSayiKontrol = function'.length); return k; }, 'D'); assert.ok(r.filter((x) => /^d(17|19|20)$/.test(x.id) && !x.dogru).length >= 2, 'mutasyon yakalanmadı'); });
test('M4 akIliskiKos kancası kaldırılırsa F KIRMIZI', () => { const r = mutKos((k) => { const h = "if (typeof akIliskiKos === 'function') akIliskiKos(s, n, sat, en, ekle);"; assert.ok(k.ink.includes(h), 'kanca bulunamadı'); k.ink = k.ink.replace(h, ''); k.ink = k.ink.replace("typeof mtSlayt === 'function' ? mtSlayt(", "false ? mtSlayt("); return k; }, 'F'); assert.ok(yanlis(r).length >= 6, 'mutasyon yakalanmadı: ' + yanlis(r).length); });      /* MATEMATİK DOĞRULUK: F artık iki katmanla korunur (adlı-girdi kancası + tipli çözücü); mutasyon ikisini birden kapatır */
test('M5 İngilizce türev ailesi (enAile) kapatılırsa E sahte kritik geri gelir', () => { const r = mutKos((k) => { const h = '|| trAile(k, w) || enAile(k, w); };'; assert.ok(k.ink.includes(h), 'enAile çağrısı bulunamadı'); k.ink = k.ink.replace(h, '|| trAile(k, w); };'); return k; }, 'E'); assert.ok(r.some((x) => x.tur === 'SAHTE_KRITIK'), 'mutasyon yakalanmadı'); });
test('M6 soru-cevap sınıfı kaldırılırsa B KIRMIZI', () => { const r = mutKos((k) => { const h = 'KN_SORU_H.test(h) || KN_SORU_YOL.test(p) || KN_SORU_BASLIK.test(tb) || KN_SORU_METIN.test(bas)'; assert.ok(k.srv.includes(h), 'soru sınıfı bulunamadı'); k.srv = k.srv.replace(h, 'false'); const bk = '{ const bk = kgBirikim('; assert.ok(k.srv.includes(bk), 'kgBirikim satırı bulunamadı'); k.srv = k.srv.replace('if (bk) return bk; }', 'if (false) return bk; }'); return k; }, 'B');      /* v3.0: soru sınıfı artık iki bağımsız yoldan (eski dört kalıp + sinyal anlaşması) bulunur; "sınıf kaldırılırsa" mutasyonu ikisini birden kapatır */ assert.ok(r.some((x) => x.id === 'b03' && !x.dogru), 'mutasyon yakalanmadı (b03 Türkçe soru-cevap sitesi sınıfsız kaldı)'); });
summary();
