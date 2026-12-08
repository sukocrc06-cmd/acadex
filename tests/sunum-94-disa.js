/* ==========================================================================
   ACADEX — #94 F-05: PPTX dışa aktarma görüntü yalıtımı (tests/sunum-94-disa.js)  (08.12.2026)

   js/acadex-ink.js → exportPptx gövdesi BİREBİR dilimlenir, çevresi taklit (sahte PptxGenJS, sahte DOM, kontrol edilebilir
   görsel indirme). Görsel indirme beklerken:
   X1 başka deste (B) açılırsa dosya yazılmaz, A'ya dışa aktarma hatası kaydedilmez, kullanıcıya "yeniden indir" denir
   X2 aynı deste düzenlenirse (asetat metni) dosya yazılmaz
   X3 karşı örnek: hiçbir şey değişmezse dosya yazılır, PPTX'teki asetat sayısı ve notlar A'nınkidir
   X-M mutasyon: eski döngü (genel deck) + denetimsiz yazım B'nin asetatlarıyla dosya yazar
   Gerçek PowerPoint / Chrome E2E değildir: o ayrı (sunum-pptx-tutarlilik C, PPTXGEN_BUNDLE).
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const ink = readSource('js/acadex-ink.js');
const a = ink.indexOf('  var exportPptx = async function (btn) {'), b = ink.indexOf('  /* ---------- paylaşım bağlantısı (salt okunur, notlar gizli) ---------- */', a);
assert.ok(a > 0 && b > a, 'exportPptx dilimi');
const KITAP = (() => { const i = ink.indexOf('  var PX_REF = '), j = ink.indexOf('  var pptxLib = function', i); assert.ok(i > 0 && j > i, 'pptxKitapOnar dilimi'); return new Function('window', ink.slice(i, j) + '\nreturn pptxKitapOnar;')({}); })();
const GOVDE = ink.slice(a, b);
const degis = (src, M) => { M.forEach(([x, y]) => { assert.equal(src.split(x).length, 2, 'mutasyon tek yerde: ' + x.slice(0, 70)); src = src.replace(x, () => y); }); return src; };

const kur = (govde) => {
  const S = { deck: null, yazilan: null, mesaj: [], kayit: [], bekle: null };
  const el = () => ({ style: {}, innerHTML: '', remove() {}, querySelectorAll: () => [], appendChild() {} });
  class Pp { constructor() { this.slides = []; } addSlide() { const s = { notes: null, items: [], addText(t) { this.items.push(t); }, addImage() {}, addTable() {}, addShape() {}, addChart() {}, addNotes(n) { this.notes = n; } }; this.slides.push(s); return s; }
    async writeFile(o) { S.yazilan = { ad: o.fileName, slides: this.slides.map((s) => ({ notes: s.notes, items: s.items.length })) }; } }
  const ortam = { arr: (x) => (Array.isArray(x) ? x : []), say: (m) => S.mesaj.push(m), yaziHazirSoz: async () => {}, commitEdit: () => {}, teknikTazeSonuc: () => ({ issues: [] }), teknikQA: () => ({ issues: [] }), teknikAnahtar: () => 'k',
    document: { createElement: el }, LY: el(), pptxLib: async () => Pp, profile: () => ({}), gorselVeri: () => S.bekle, slideHTML: () => '', koyuMu: () => false, hex: () => 'FFFFFF', renkSec: () => '#000000',
    temaDekor: () => [], temaAlt: () => [], BGC: { clear: 'FFFFFF' }, denetimSil: (t) => t, teknikDisaKaydet: (d, tur, q) => S.kayit.push([d.id, tur, q]), kyHash: (t) => String(t.length) + ':' + t.slice(0, 2000),
    pptxKitapOnar: KITAP, REFS_ARA: Number((ink.match(/var REFS_ARA = ([\d.]+);/) || [])[1]),      /* #95-R3-FINAL: exportPptx'in yeni bağımlılıkları GERÇEK koddan (taklit PptxGenJS'te exportPresentation yok → kanca 0 döner, akış aynı) */
    svgPng: async () => null, kaynakSatir: () => false, kkRunlar: () => [], tasmaGit: null, latexText: () => '', temaRenk: (c) => c, BLUE: '#2244AA', kontrast: () => 5, tbPptx: () => ({ colW: [], fontSize: 12 }) };
  const ad = Object.keys(ortam);
  const f = new Function(...ad, 'S', 'var deck = null; var zeminKoyu = 0;\n' + govde + '\nreturn { ac: function (d) { deck = d; }, exportPptx: exportPptx };')(...ad.map((k) => ortam[k]), S);
  return { S, f };
};
const deste = (id, n) => ({ id, title: 'Deste ' + id, slides: Array.from({ length: n }, (_, i) => ({ id: id + i, bg: 'clear', notes: 'not ' + id + i, els: [{ id: 'h' + i, type: 'h', text: 'Başlık ' + id + i, x: 0, y: 0, w: 900, h: 80, size: 40 }, { id: 'g' + i, type: 'img', src: 'https://ornek.org/' + id + i + '.png', x: 0, y: 100, w: 300, h: 200 }] })) });
const kos = async (govde, ara) => { const { S, f } = kur(govde), A = deste('A', 3), B = deste('B', 5); f.ac(A);
  let coz; S.bekle = new Promise((r) => { coz = r; }); const is = f.exportPptx(null); await new Promise((r) => setTimeout(r, 5)); if (ara) ara(f, A, B); coz(null); await is; return { S, A, B }; };

test('X1 görsel indirme beklerken başka deste açılırsa PPTX yazılmaz; A\'ya EXPORT_FAILED kaydı yok; kullanıcıya yeniden indir denir', async () => {
  const { S } = await kos(GOVDE, (f, A, B) => f.ac(B));
  assert.equal(S.yazilan, null, 'karışık dosya yazılmadı'); assert.equal(S.kayit.length, 0, JSON.stringify(S.kayit));
  assert.ok(S.mesaj.some((m) => /PowerPoint dosyası yazılmadı/.test(m)), S.mesaj.join(' | '));
});
test('X2 dışa aktarma sürerken aynı destede metin ya da not değişirse dosya yazılmaz', async () => {
  const r1 = await kos(GOVDE, (f, A) => { A.slides[1].els[0].text = 'Değişti'; }); assert.equal(r1.S.yazilan, null);
  const r2 = await kos(GOVDE, (f, A) => { A.slides[0].notes = 'yeni not'; }); assert.equal(r2.S.yazilan, null);
});
test('X3 karşı örnek: hiçbir şey değişmezse dosya yazılır; asetat sayısı ve notlar A\'nın; dışa aktarma kaydı A\'ya', async () => {
  const { S } = await kos(GOVDE, null); assert.ok(S.yazilan, S.mesaj.join(' | ')); assert.equal(S.yazilan.ad, 'Deste A.pptx');
  assert.deepEqual(S.yazilan.slides.map((s) => s.notes), ['not A0', 'not A1', 'not A2']); assert.deepEqual(S.kayit.map((k) => k.slice(0, 2)), [['A', 'pptx']]);
});
test('X-M mutasyon: döngü yine genel deck\'i okur ve yazım öncesi denetim kalkarsa dosya B\'nin 5 asetatıyla (A\'nın adıyla) yazılır', async () => {
  const eski = degis(GOVDE, [['      for (var si = 0; si < d0.slides.length; si++) {\n        if (deck !== d0) throw new Error(DX_DEGISTI);\n        var s = d0.slides[si]', '      for (var si = 0; si < deck.slides.length; si++) {\n        var s = deck.slides[si]'],
    ['      if (deck !== d0 || dxImza() !== dx0) throw new Error(DX_DEGISTI);\n', '']]);
  const { S } = await kos(eski, (f, A, B) => f.ac(B)); assert.ok(S.yazilan); assert.equal(S.yazilan.slides.length, 5); assert.equal(S.yazilan.slides[0].notes, 'not B0');
});

summary();
