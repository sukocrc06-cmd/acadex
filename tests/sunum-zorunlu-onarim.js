'use strict';
/* v1.0 zorunlu yayın engelleri · Paket A/B: onaylı onarımın hedef güvenliği ve sonuç dürüstlüğü.
   Akış: GERÇEK imTikla (data-im-secim → data-im-uygula) → imUygula → kos → imBoyutUygula; işlev doğrudan çağrılmaz. İstemci kodu kaynaktan vm içinde çalışır.
   Gerçek kayıt: tests/fixtures/sunum-zorunlu-gercek-deste.json (13.12 ML kabul destesi). Genellik: aynı sözleşme kurgusal İngilizce deste ve başka bileşenle de sınanır.
   Kaynak cümleleri sentetik/etiketli; bu testler gerçek akademik onarım BAŞARISI sayılmaz. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { makeRunner } = require('./_ts-extract.js'); const { test, summary } = makeRunner();
const ink = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const get = (ad, sonra) => { const i = ink.indexOf('  var ' + ad + ' ='); assert.ok(i >= 0, ad); const j = ink.indexOf(sonra, i + 5); assert.ok(j > i, sonra); return ink.slice(i, j); };
const GERCEK = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/sunum-zorunlu-gercek-deste.json'), 'utf8'));
const KOD = [get('kyHash', '\n'), get('slaytMaddeleri', '  /* #70 (K6)'), get('syDusen', '  var syDusenMetin'), get('BOYUT_ISARET', '\n'), get('imBoyutKur', '  /* sayım eksik'), get('imTurDene', '  /* istenen görsel'), get('imKritik', '\n'), get('imUygula', '\n  };\n') + '\n  };', get('imTikla', '  var imTikla2')].join('\n');
const n = () => {}, satirlar = (s) => s.els.flatMap((e) => String(e.text || '').split('\n'));
const GEREK = (ad) => ({ id: 'SECTION_DROPPED@0', code: 'SECTION_DROPPED', severity: 'error', slideIndex: null, eksikAd: [ad] });
const kos = (deste, ad, kaynakCumle, mod, o, KODX) => {
  o = o || {}; const d = structuredClone(deste); if (kaynakCumle) d.kaynaklar[0].parca.unshift({ metin: kaynakCumle });
  const hedef = d.slides.find((s) => o.baslik.test(s.els.find((e) => e.type === 'h').text)); assert.ok(hedef, 'hedef asetat'); const hedefId = hedef.id, orijinal = structuredClone(hedef), sorun = GEREK(ad);
  const env = { deck: d, console, arr: (x) => (Array.isArray(x) ? x : []), titleOf: (s) => s && s.els.find((e) => e.type === 'h') && s.els.find((e) => e.type === 'h').text, onDil: () => (d.lang === 'en' ? 1 : 0), pqT: (a, b) => a, yaziFit: n, imTasar: () => false, imNotTazele: n,
    imAtifKume: (s) => Object.fromEntries([...satirlar(s).join('\n').matchAll(/\[(\d+(?:, \d+)*)\]/g)].flatMap((m) => m[1].split(', ').map((k) => [k, 1]))), imImza: () => null, imSonraki: () => null, onOrtam: () => ({}),
    imSid: (dd, id) => dd.slides.find((s) => s.id === id), onYedek: () => { const ilk = structuredClone(d.slides); return () => { d.slides = ilk; }; }, qaListe: () => ({ bulgu: env.gerekEksikAd(d).includes(ad) ? [sorun] : [] }), snap: () => ({}), undoS: [], redoS: [], paintHist: n, renderAll: n, dirty: n, paintKalite: n, say: n,
    imS: null, imBasarisiz: {}, IM_ATIF_IS: {}, IM_NOT_IS: {}, undo: n, LAY: { list: { f: (t, b) => [{ type: 'h', text: t }, { type: 'ul', text: b.join('\n') }] } }, yaziHazirMi: () => true, yaziKuyruk: [], elMetni: (e) => (/^\s*\d{1,2}\s*$/.test(e.text || '') ? '' : e.text || ''), duzSay: (t) => Array.from(t.replace(/\[[^\]]+\]/g, '').matchAll(/\d+(?:[.,]\d+)?/g), (x) => ({ k: x[0] })), atifKoru: n,
    imHala: () => true };
  vm.createContext(env); vm.runInContext(KODX || KOD, env);
  const is = env.imBoyut(d, sorun); if (!is) return { is: null }; const oncekiMetinler = hedef.els.filter((e) => e.type === 't' || e.type === 'ul').flatMap((e) => String(e.text).split('\n'));
  const degis = { sira: () => { d.slides.splice(d.slides.indexOf(hedef), 1); d.slides.unshift(hedef); }, ayniBaslik: () => { const k = structuredClone(orijinal); k.id = 'baska-asetat'; d.slides.splice(d.slides.indexOf(hedef), 0, k); },
    silindi: () => { const k = structuredClone(orijinal); k.id = 'baska-asetat'; d.slides.splice(d.slides.indexOf(hedef), 1, k); }, metin: () => { hedef.els.push({ id: 'yeni', type: 't', text: 'Onaydan sonra kullanıcının eklediği satır.' }); },
    kaynak: () => { d.kaynaklar[0].parca[0].metin += ' Eklenen yeni kaynak cümlesi onaydan sonra.'; }, baskaSunum: () => { d.id = 'baska-sunum'; } }[mod];
  if (degis) degis(); const durum0 = JSON.stringify(d.slides);
  env.imS = { P: { oto: [is], model: [], liste: [{ id: sorun.id, k: 'SECTION_DROPPED@d' }] } };
  const tikla = (a, v) => env.imTikla({ hasAttribute: (k) => k === a, getAttribute: () => v }, n);
  if (mod !== 'onaysiz') tikla('data-im-secim', 'o0'); tikla('data-im-uygula'); if (mod === 'tekrar') { const r1 = env.imS.r; env.imS = { P: { oto: [is], model: [], liste: [{ id: sorun.id, k: 'SECTION_DROPPED@d' }] } }; tikla('data-im-secim', 'o0'); tikla('data-im-uygula'); env.ilk = r1; }
  const r = env.imS.r, degisen = d.slides.filter((s) => s.id !== hedefId && satirlar(s).some((l) => l.includes(kaynakCumle || '\u0000'))), hedefSon = d.slides.find((s) => s.id === hedefId);
  return { is, r, degisen: degisen.map((s) => s.id), hedefDegisti: !!hedefSon && JSON.stringify(hedefSon) !== JSON.stringify(orijinal), hedefKaynakli: !!hedefSon && satirlar(hedefSon).some((l) => l.includes((kaynakCumle || '\u0000').slice(0, 30))), eskiSatirlar: hedefSon ? oncekiMetinler.every((m) => satirlar(hedefSon).includes(m)) : null, durumDegismedi: JSON.stringify(d.slides) === durum0, sayi: hedefSon ? satirlar(hedefSon).filter((l) => l.includes((kaynakCumle || '\u0000').slice(0, 30))).length : 0 };
};
const YENI = 'Lojistik regresyon, hastalık olasılığını tahmin etmek için tıbbi tanıda yaygın biçimde kullanılır.';
const G = (mod, c, K) => kos(GERCEK, 'Lojistik regresyon', c === undefined ? YENI : c, mod, { baslik: /Lojistik/ }, K);
/* genellik: tamamen başka konu, dil ve bileşen (kurgusal İngilizce deste) */
const EN = { id: 'sunum-en', lang: 'en', title: 'T', kaynaklar: [{ n: 1, sid: 'k1', parca: [{ metin: 'Placeholder passage without relevant content for this dimension at all.' }] }], yol: { dusen: [{ t: 'Photosynthesis', neden: 'desteksiz', gerek: 1, boyut: ['dezavantaj'] }] },
  slides: [{ id: 'e1', lay: 'list', plan: { id: 'p1', neden: 'uret' }, els: [{ id: 'h1', type: 'h', text: 'Photosynthesis in Plants' }, { id: 'u1', type: 'ul', text: 'Photosynthesis converts light energy into chemical energy in chloroplasts.\nIt produces oxygen and glucose from carbon dioxide and water.' }] }, { id: 'e2', lay: 'list', els: [{ id: 'h2', type: 'h', text: 'Other topic' }, { id: 'u2', type: 'ul', text: 'Unrelated line one is here.\nUnrelated line two is here.' }] }] };
const EN_C = 'A major limitation of photosynthesis is its dependence on light intensity and water availability in arid regions.';
const E = (mod) => kos(EN, 'Photosynthesis', EN_C, mod, { baslik: /Photosynthesis/ });

test('ZO-1 ÖNCE/SONRA gerçek kayıt: normal onaylı onarım hedefte uygulanır, eski satırlar korunur, başka asetat değişmez', () => {
  const x = G('normal'); assert.ok(x.is && x.is.imz, 'iş sözleşmesi (imz) yok'); assert.equal(x.hedefKaynakli, true); assert.equal(x.eskiSatirlar, true); assert.deepEqual(x.degisen, []); assert.equal(x.r.bayat, 0);
});
test('ZO-2 onay yok → hiçbir şey değişmez, bekliyor', () => { const x = G('onaysiz'); assert.equal(x.r.bekleyen, 1); assert.equal(x.hedefDegisti, false); assert.equal(x.r.yapilan.length, 0); });
test('ZO-3 aynı başlıklı BAŞKA asetat öne eklendi → onarım yine kendi asetat kimliğine gider, ikizi değişmez', () => { const x = G('ayniBaslik'); assert.equal(x.hedefKaynakli, true); assert.deepEqual(x.degisen, []); assert.equal(x.r.yapilanIz[0].sid, x.is.sid); });
test('ZO-4 yalnız SIRA değişti (kimlik ve içerik aynı) → yanlış hedef yok, onarım hedefte uygulanır', () => { const x = G('sira'); assert.equal(x.hedefKaynakli, true); assert.deepEqual(x.degisen, []); assert.equal(x.r.bayat, 0); });
[['silindi', 'onaylanan asetat silindi (yerine aynı başlıklı başka asetat)'], ['metin', 'kullanıcı onaydan sonra metni değiştirdi'], ['kaynak', 'kaynak pasajı değişti'], ['baskaSunum', 'başka sunuma ait iş']].forEach(([mod, ad], i) => test('ZO-' + (5 + i) + ' BAYAT: ' + ad + ' → reddedilir, hiçbir asetat değişmez, başarı sayılmaz', () => {
  const x = G(mod); assert.equal(x.r.bayat, 1, 'bayat sayılmadı'); assert.equal(x.r.yapilan.length, 0, 'başarı raporlandı'); assert.deepEqual(x.degisen, []); assert.equal(x.durumDegismedi, true, 'içerik değişti'); }));
test('ZO-9 aynı işin tekrar uygulanması: ikinci uygulama bayat, metin ikinci kez eklenmez', () => {
  const x = G('tekrar'); assert.equal(x.r.yapilan.length, 0, 'ikinci uygulama başarı sayıldı'); assert.ok(x.hedefKaynakli); assert.equal(x.sayi, 1, 'cümle ikinci kez eklendi');
});
test('ZO-12 SONUÇ DÜRÜSTLÜĞÜ: uygulanan onarım "çözüldü" sayılmaz; akademik katkı doğrulanamadı olarak ayrılır (gerçek kayıt + kurgusal EN)', () => {
  const x = G('normal'); assert.equal(x.r.yapilan.length, 1); assert.equal(x.r.dogrulanamadi, 1); assert.match(x.r.yapilan[0], /doğrulanmadı/);
  const e = E('normal'); assert.equal(e.r.dogrulanamadi, 1);
});
test('ZO-13 ANLAMCA EŞDEĞER KARŞI ÖRNEK (farklı sözcüklerle aynı bilgi): yeni sözcük sayısı akademik katkı sayılmaz → uygulansa bile "doğrulanamadı", çözüldü/tam karşılandı denmez; başarı sayısı sıfır', () => {
  const x = G('normal', 'Lojistik regresyon iki kategorili tasnif görevlerine uygulanır ve bu amaçla kullanılır.');
  if (x.is) { assert.equal(x.r.dogrulanamadi, 1, 'doğrulanamadı olarak ayrılmalı'); assert.equal(x.r.yapilan.length - x.r.dogrulanamadi - x.r.kismi, 0, 'çözüldü sayılmamalı'); } else assert.equal(x.is, null);
});
test('ZO-10 GENELLİK: tamamen başka konu/dil/bileşende (kurgusal EN) aynı sözleşme: normal, sıra, ikiz, silme, metin, kaynak, başka sunum', () => {
  const n0 = E('normal'); assert.equal(n0.hedefKaynakli, true); assert.equal(n0.eskiSatirlar, true);
  assert.equal(E('sira').hedefKaynakli, true); assert.equal(E('ayniBaslik').hedefKaynakli, true); assert.deepEqual(E('ayniBaslik').degisen, []);
  ['silindi', 'metin', 'kaynak', 'baskaSunum'].forEach((m) => { const x = E(m); assert.equal(x.r.bayat, 1, m); assert.equal(x.r.yapilan.length, 0, m); assert.equal(x.durumDegismedi, true, m); });
});
test('ZO-11 MUTASYON: sid kısıtı + imza denetimi kaldırılırsa (eski davranış) silinen/ikiz asetat durumunda yanlış asetat değişir → testin hassasiyeti', () => {
  const KODm = KOD.replace('var B = imBoyutKur(d, is.ad, Z.sid); if (!B) return bayat();', 'var B = imBoyutKur(d, is.ad); if (!B) return bayat();').replace('if (B.sl.id !== Z.sid || imSlImza(B.sl) !== Z.ic ||', 'if (false &&'); assert.notEqual(KODm, KOD);
  const x = G('silindi', undefined, KODm); assert.ok(x.degisen.length > 0 || x.r.yapilan.length > 0, 'mutasyonda yanlış hedef beklenir');
});
summary();
