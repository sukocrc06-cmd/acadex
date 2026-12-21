/* ==========================================================================
   ACADEX — IELTS üretiminde model dayanıklılığı (tests/ielts-uretim-dayanim.js), 22.12.2026
   NEDEN VAR: Tam Reading/Listening parçası ücretsiz Groq'un dakikalık 8000 jetonuna sığmıyordu:
   yanıt kesiliyor, yeniden basınca 429 geliyor, ekran "model cevap vermedi" deyip duruyordu.
   Çözüm: (1) uzun parça önce Gemini, Groq yedek; (2) Groq 429'da retry-after kadar bekleyip bir kez
   yeniden (süre yetiyorsa); (3) yönetim ekranı model yüzünden düşen parçayı 60 sn sonra bir kez
   kendisi yeniden ister (içerik hatası beklemekle düzelmez: o zaman denemez).
   Çalıştırma: node tests/ielts-uretim-dayanim.js
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { loadFromSource } = require('./_ts-extract.js');
let gec = 0, kal = 0;
function test(ad, fn) { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } }
const SUNUCU = 'supabase/functions/ielts-uret/index.ts';

test('groqBekle: yalnız 429 ve ilk denemede, en çok 30 sn, sonrasında ≥45 sn süre kalıyorsa', () => {
  const { groqBekle } = loadFromSource(SUNUCU, ['groqBekle']);
  assert.equal(groqBekle(429, '7', 0, 140000), 7500); assert.equal(groqBekle(429, null, 0, 140000), 20500, 'başlık yoksa 20 sn');
  assert.equal(groqBekle(429, '0.4', 0, 140000), 900); assert.equal(groqBekle(429, '45', 0, 140000), 0, '30 sn\'den uzun beklenmez');
  assert.equal(groqBekle(429, '5', 1, 140000), 0, 'ikinci kez beklenmez'); assert.equal(groqBekle(500, '5', 0, 140000), 0);
  assert.equal(groqBekle(429, '10', 0, 50000), 0, 'bekledikten sonra üretime süre kalmazsa beklenmez');
});
test('uzun parça önce Gemini; kısa işler (Task 1/2, Speaking, konu) Groq önde; Gemini geçici hatada sıradaki modele geçer', () => {
  const s = read(SUNUCU);
  assert.equal((s.match(/uretDenetle\(istem, 7000, isle, true\)/g) || []).length, 2, 'readingParca + listeningParca');
  assert.equal((s.match(/uretDenetle\(istem, [35]\d00, isle\)/g) || []).length, 3, 'Task 1, Task 2, Speaking eski sırada');
  assert.match(s, /const s1 = await uret\(SISTEM, istem, tok, gemOnce\)/);
  assert.match(s, /if \(uzun && sira\.includes\('gemini'\)\) sira = \['gemini'\]/);
  assert.match(s, /if \(r\.status === 404 \|\| r\.status === 429 \|\| r\.status >= 500\) continue/);
  assert.match(s, /const bekle = groqBekle\(r\.status, r\.headers\.get\('retry-after'\), deneme, kalan\(\)\)/);
  assert.match(s, /for \(let deneme = 0; deneme < 2; deneme\+\+\)/);
});
test('ekran: yalnız model kaynaklı düşmede otomatik yeniden dener (parça başına bir kez, 60 sn sonra)', () => {
  const W = { AXADM: { X: (t) => String(t), $: () => null, sb: {}, toast() {}, errMsg: (e) => String(e && e.message || e), VIEWS: {}, confirmBox: () => true } };
  W.window = W; vm.runInContext(read('js/admin-ielts.js'), vm.createContext(W)); const T = W.AXIELTS_ADMIN_TEST;
  const t = (h) => ({ hatalar: h });
  assert.ok(T.parcaModelHatasi(t(['Passage 2: model cevap vermedi (openai/gpt-oss-20b: HTTP 429)']), 'reading', 2));
  assert.ok(T.parcaModelHatasi(t(['Part 3: model cevap vermedi (openai/gpt-oss-120b: yanıt kesildi)']), 'listening', 3));
  assert.ok(!T.parcaModelHatasi(t(['Passage 2: model cevap vermedi (x)']), 'reading', 3), 'başka parçanın hatası');
  assert.ok(!T.parcaModelHatasi(t(['Passage 2: 30 kanıtı metinde birebir yok']), 'reading', 2), 'içerik hatası beklemekle düzelmez');
  assert.ok(!T.parcaModelHatasi(null, 'reading', 1));
  assert.ok(T.MODEL_HATA.test('Edge Function returned a non-2xx status code 546') && T.MODEL_HATA.test('FunctionsFetchError: Failed to send'));
  const a = read('js/admin-ielts.js');
  assert.match(a, /var YENIDEN_SN = 60;/); assert.match(a, /for \(var dene = 0; dene < 2; dene\+\+\)/); assert.match(a, /if \(dusme !== 'model' \|\| dene\) break;/);
  assert.match(a, /kendiliğinden yeniden denenecek/);
});
console.log('\n' + gec + ' test gecti' + (kal ? ', ' + kal + ' BASARISIZ' : ''));
if (kal) process.exit(1);
