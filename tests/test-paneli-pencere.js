/* ==========================================================================
   tests/test-paneli-pencere.js · 06.12.2026 Test Paneli "Bildir" penceresi ezilmesin
   NEDEN VAR (Şevval, tablette): pencere açılınca yalnız başlık, tür düğmelerinin bir şeridi ve Kapat/Gönder
   görünüyordu, form gövdesi yoktu. 05.12'deki düzeltme yalnız --vh'yi hedefledi, sorun sürdü.
   Kök neden: .bd "flex:1" (esas 0%) idi. Yüksekliği içeriğe göre belirlenen (height:fit-content) sütun kutusunda
   WebKit (iPad Safari) 0% esası 0 sayar: kutu başlık + gövde dolgusu + alt şerit kadar olur, form görünmez.
   Chromium bunu içerik sayar, o yüzden masaüstü Chrome'da görülmüyordu. Ek olarak klavyeden kalan eski --vh
   pencereyi küçültebiliyordu.
   Bu dosya şunları korur:
     1. .bd esası auto (0 / 0% değil), küçülebilir (min-height:0)
     2. gorunen(): pencerede yazı alanı odakta değilse --vh / --vb her zaman silinir (eski değer kalmaz)
     3. yazı alanı odaktayken ve klavye açıkken --vh tutulur (telefon / tablet klavye uyumu bozulmadı)
   Çalıştırma:  node tests/test-paneli-pencere.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'acadex-test.js'), 'utf8');
let gecti = 0, kaldi = 0;
function test(ad, fn) { try { fn(); gecti++; console.log('  ok    ' + ad); } catch (e) { kaldi++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n')[0]); } }

function kural(sec) { const m = SRC.match(new RegExp("'" + sec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "\\{([^}]*)\\}")); assert.ok(m, sec + ' kuralı bulunamadı'); return m[1]; }

test('1 .bd esası auto: WebKit içerik boyutlu sütun kutusunda gövdeyi 0 saymaz', () => {
  const bd = kural('#axt .bd');
  const f = bd.match(/(?:^|;)flex:([^;]+)/); assert.ok(f, 'flex yok');
  const p = f[1].trim().split(/\s+/);
  assert.ok(!(p.length === 1 && /^\d/.test(p[0])), 'flex:' + f[1] + ' esası 0% yapar (Safari\'de gövde ezilir)');
  if (p.length === 3) assert.ok(!/^0(%|px)?$/.test(p[2]), 'flex esası ' + p[2] + ' olmamalı');
  assert.match(bd, /min-height:0/, 'gövde küçülebilmeli (kaydırma için)');
});

function ortam(odak, vv) {
  const stil = {}, box = { style: { setProperty: (k, v) => { stil[k] = v; }, removeProperty: (k) => { delete stil[k]; } }, contains: (el) => el === odak };
  const ctx = { root: { querySelector: () => box }, window: { visualViewport: vv }, document: { activeElement: odak }, innerHeight: 1024, Math };
  const yazi = SRC.match(/function yaziOdakta\([\s\S]*?\n/), gor = SRC.match(/function gorunen\(\)[\s\S]*?\n/);
  assert.ok(gor, 'gorunen() yok');
  vm.createContext(ctx); vm.runInContext((yazi ? yazi[0] : '') + gor[0] + 'gorunen();', ctx);
  return stil;
}
const KLAVYE = { height: 600, offsetTop: 0, scale: 1 };

test('2 yazı alanı odakta değilken eski --vh / --vb kalmaz (klavye kapandı, resize gelmedi)', () => {
  const s = ortam({ tagName: 'BUTTON' }, KLAVYE);
  assert.equal(s['--vh'], undefined, 'düğme odaktayken --vh=' + s['--vh'] + ' yazıldı');
  assert.equal(s['--vb'], undefined);
  assert.equal(ortam(null, KLAVYE)['--vh'], undefined, 'odak yokken --vh yazıldı');
});

test('3 yazı alanı odakta + klavye açık: --vh görünen alana eşit (klavye uyumu korunur)', () => {
  const s = ortam({ tagName: 'TEXTAREA' }, KLAVYE);
  assert.equal(s['--vh'], '600px'); assert.equal(s['--vb'], '424px');
  assert.equal(ortam({ tagName: 'INPUT', type: 'text' }, KLAVYE)['--vh'], '600px');
  assert.equal(ortam({ tagName: 'INPUT', type: 'checkbox' }, KLAVYE)['--vh'], undefined, 'onay kutusu klavye açmaz');
});

console.log('\n' + gecti + ' test gecti' + (kaldi ? ' (' + kaldi + ' BASARISIZ)' : ''));
if (kaldi) process.exitCode = 1;
