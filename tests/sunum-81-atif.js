/* ==========================================================================
   ACADEX — #81 "src N" SIZINTISI (tests/sunum-81-atif.js)

   NEDEN VAR (03.12.2026, #81 §8, #80 T07):
     Model iç kaynak kimliğini "(Okulda Deprem Anı Uygulaması – src 1)", "(CDC – src 4). [1, 4]" biçiminde yazdı. Sunucu cleanCite
     yalnız "(src 1)" / "[src 1]" biçimini siliyordu (ayraçta etiket + tire olunca kaçtı); istemci YA_DUZ yalnız "(kaynak N)"/"(source N)"
     arıyordu, QA bulgu vermedi. Sözleşme: sunucu bu biçimleri siler (atıf s.src → [n]); istemci kalan sızıntıyı CITATION_PLACEHOLDER
     (P1) diye söyler. Olağan ayraç ("(SRC-1 gene)", "(2020 – 2024)") dokunulmaz.
   C (#80 T10): MDPI adresi ".../1996-1073/19/3/604"teki ISSN'in ilk yarısı yayın yılı diye okundu → kaynakçada "(1996)", nitelikte yil 1996.
     Sözleşme: sunucu findYear ISSN'i yıl saymaz; istemci kaliteKur yalnız-yıl tarihi adresteki ISSN'e eşitse yılsız sayar (KK_SURUM 3).
   Çalıştırma:  node tests/sunum-81-atif.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const R = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const ink = R('js/acadex-ink.js'), srv = R('supabase/functions/sunum-research/index.ts');
const cut = (a, b, s) => { const i = s.indexOf(a); assert.ok(i >= 0, a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b.slice(0, 50)); return s.slice(i, j); };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 60)); src = src.replace(a, b); }); return src; };
const arr = (x) => (Array.isArray(x) ? x : []);
const CC0 = cut('const cleanCite = (t: string) =>', '\n/* Üç "sayı"', srv);
const cc = (src = CC0) => new Function(src.replace('const cleanCite = (t: string) =>', 'return (t) =>'))();
const ICERIK = Function('return ' + cut('  var ICERIK = {', '\n  };\n', ink).replace('  var ICERIK = ', '') + '\n}')();
const YA0 = cut('  var YA_KAYNAK = ', '  /* §4B ölçüm kimliği', ink);
const atif = (ya = YA0) => new Function('arr', 'ICERIK', ya + ';return ykAtif;')(arr, ICERIK);
const T07 = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/T07.deck.json'), 'utf8'));
const bul = (d, f = atif()) => { const b = []; f(d, b); return b; };
const SIZ = ['Öğretmen anons yapar (Okulda Deprem Anı Uygulaması – src 1).', 'Talimatı bekler (CDC – src 4). [1, 4]', 'Talimatı bekler – src 2.', 'Su içer (src 3)', 'Su içer [src 3; src 5]'];
const TEMIZ = ['Asthma inhaler (SRC-1 gene) study', 'Ders (2020 – 2024)', 'Kaynak dosyası src klasöründe', 'Talimatı bekler [1, 4]'];

test('A1 sunucu cleanCite: etiketli/tireli/ayraçsız "src N" silinir, [n] atfı korunur', () => {
  const c = cc();
  assert.deepEqual(SIZ.map(c), ['Öğretmen anons yapar.', 'Talimatı bekler. [1, 4]', 'Talimatı bekler.', 'Su içer', 'Su içer']);
  SIZ.map(c).forEach((x) => assert.doesNotMatch(x, /\bsrc\s*\d/i));
});
test('A2 negatif: olağan ayraç ve "src" sözcüğü dokunulmaz', () => { const c = cc(); TEMIZ.forEach((x) => assert.equal(c(x), x)); });
test('B1 gerçek #80 T07: istemci QA 2–6. asetatlarda (her biri bir kez) "src" sızıntısını CITATION_PLACEHOLDER (P1) diye söyler', () => {
  const b = bul(T07()).filter((z) => z.code === 'CITATION_PLACEHOLDER');
  assert.deepEqual(b.map((z) => z.slide), [2, 3, 4, 5, 6]); b.forEach((z) => assert.match(z.why, /src \d/)); assert.equal(ICERIK.CITATION_PLACEHOLDER[0], 'warning');
});
test('B2 temizlenmiş T07 (sunucu cleanCite yolu) bulgu vermez; olağan ayraç bulgu vermez', () => {
  const d = T07(), c = cc(); d.slides.forEach((s) => arr(s.els).forEach((e) => { if (typeof e.text === 'string') e.text = e.text.split('\n').map(c).join('\n'); }));
  assert.deepEqual(bul(d).filter((z) => z.code === 'CITATION_PLACEHOLDER'), []);
  const d2 = T07(); d2.slides[1].els.forEach((e) => { if (typeof e.text === 'string') e.text = TEMIZ.join('\n'); }); assert.deepEqual(bul(d2).filter((z) => z.code === 'CITATION_PLACEHOLDER' && z.slide === 2), []);
});
test('M1 eski cleanCite (yalnız "(src N)") T07 biçimini kaçırır → A1 düşer', () => {
  const eski = cc(CC0.replace(/\n  \.replace\(\/\\s\*\[\(\\\[\]\[\^[\s\S]*?\.trim\(\);[^\n]*/, '.trim();'));
  assert.notEqual(eski(SIZ[0]), 'Öğretmen anons yapar.'); assert.equal(eski(SIZ[3]), 'Su içer');
});
test('M2 eski YA_DUZ T07 sızıntısını görmez → B1 düşer', () => {
  const f = atif(degis(YA0, [['|[(\\[][^()\\[\\]\\n]{0,80}?(?:^|[\\s(\\[–—-])src\\s*\\d{1,3}(?:\\s*(?:,|;|ve|and|&)\\s*(?:src\\s*)?\\d{1,3})*\\s*[)\\]]/i;', '/i;']]));
  assert.deepEqual(bul(T07(), f).filter((z) => z.code === 'CITATION_PLACEHOLDER'), []);
});

/* C — ISSN yıl değildir */
const FY0 = cut('const AY = ', '\nconst hostOf', srv);
const findYear = (src = FY0) => new Function(src.replace('const findYear = (text: string, url: string): string =>', 'const findYear = (text, url) =>').replace(/\(y: number\)/g, '(y)') + ';return findYear;')();
const KK = (() => { const txt = (x) => String(x == null ? '' : x).trim(), X = (t) => String(t);
  const c = (a, b) => cut(a, b, ink), A = ['kaliteKur', 'kkKalite', 'kkIssn'];
  return new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'dirty', 'gqDil', 'X', 'window', 'ICERIK', ink.match(/  var kaynakSatir = function[^\n]+/)[0] + c('  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */') +
    c('  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */') + c('  /* ---------- #52 (Phase 8.3)', '  /* ---------- #52 son ---------- */') + ';return {' + A.map((a) => a + ':' + a).join(',') + '};')(
    arr, txt, () => '', {}, () => null, { slides: [] }, () => Promise.reject(new Error('ağ yok')), () => {}, () => 'tr', X, {}, ICERIK); })();
const T10 = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/b80/T10.deck.json'), 'utf8'));
test('C1 sunucu findYear: MDPI ISSN adresi yılsız; adresteki gerçek yıl ve metindeki tarih yine okunur', () => {
  const f = findYear();
  assert.equal(f('', 'https://www.mdpi.com/1996-1073/19/3/604'), ''); assert.equal(f('', 'https://www.mdpi.com/2071-1050/16/2/700'), '');
  assert.equal(f('', 'https://ornek.org/haber/2023/05/yazi'), '2023'); assert.equal(f('Published: 12 March 2024', 'https://www.mdpi.com/1996-1073/19/3/604'), '2024');
  assert.equal(f('', 'https://x.org/rapor-2019-ozet'), '2019');
});
test('C2 istemci: gerçek T10 MDPI kaydı (kayıtlı surum 2, yil 1996) yeniden hesaplanır → yılsız; başka kaynak etkilenmez', () => {
  const ks = T10().kaynaklar, m = ks.find((k) => /mdpi/.test(k.url)); assert.equal(m.kalite.yil, 1996);
  const q = KK.kkKalite(m); assert.equal(q.yil, null); assert.equal(q.tarih, 'cozulemedi'); assert.deepEqual(KK.kkIssn(m.url), ['1996']);
  ks.filter((k) => k !== m && k.tarih && /^\d{4}$/.test(k.tarih)).forEach((k) => assert.equal(KK.kkKalite(k).yil, +k.tarih, k.url));
  assert.equal(KK.kaliteKur({ tur: 'web', url: 'https://www.mdpi.com/1996-1073/19/3/604', tarih: '2026-02-01', baslik: 'x', site: 'mdpi.com' }).yil, 2026, 'tam tarih ISSN yüzünden silinmez');
});
test('M3 eski findYear (ISSN istisnası yok) MDPI adresinden 1996 döndürür → C1 düşer', () => {
  assert.equal(FY0.split('(?!\\d{3}[\\dX](?![\\dX]))/i').length, 2, 'mutasyon tek yerde');
  assert.equal(findYear(FY0.replace('(?!\\d{3}[\\dX](?![\\dX]))/i', '/'))('', 'https://www.mdpi.com/1996-1073/19/3/604'), '1996');
});
summary();
