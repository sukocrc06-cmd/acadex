/* ==========================================================================
   ACADEX — IELTS konu önerisi + uygunluk denetimi (tests/ielts-konu.js), 22.12.2026
   NEDEN VAR: Yönetim › IELTS içerik › "Konu öner" ve canlı konu denetimi. Taksonomi ve
   yasak listesi iki yerde (js/admin-ielts.js istemci, supabase/functions/ielts-uret sunucu):
   ikisi ayrışırsa ekran "uygun" der, sunucu reddeder. Bu test ikisini birebir karşılaştırır,
   öneri ayıklamayı (engelli atılır, parça başına en çok 3, aynı başlık bir kez) ve sunucunun
   engelli konuyla Reading/Listening üretmediğini denetler (Writing Task 2 serbest: suç vb. orada olağan).
   Çalıştırma: node tests/ielts-konu.js
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { loadFromSource } = require('./_ts-extract.js');
let gec = 0, kal = 0;
function test(ad, fn) { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } }

const SUNUCU = 'supabase/functions/ielts-uret/index.ts';
const F = loadFromSource(SUNUCU, ['KONU_ALAN', 'KONU_YASAK', 'KONU_UYUM', 'konuKelime', 'konuDenetle', 'karistirKonu', 'konuIstek', 'KONU_YER', 'konuAyikla']);
function istemci() {
  const W = { AXADM: { X: (t) => String(t), $: () => null, sb: {}, toast() {}, errMsg: (e) => String(e && e.message || e), VIEWS: {}, confirmBox: () => true } };
  W.window = W; vm.runInContext(read('js/admin-ielts.js'), vm.createContext(W)); return W.AXIELTS_ADMIN_TEST;
}
const I = istemci();
const J = (x) => JSON.stringify(x);

test('istemci ve sunucu aynı taksonomi, yasak listesi ve uyum sözcükleri', () => {
  assert.equal(J(I.KONU_ALAN), J(F.KONU_ALAN)); assert.equal(J(I.KONU_YASAK), J(F.KONU_YASAK)); assert.equal(J(I.KONU_UYUM), J(F.KONU_UYUM));
  assert.equal(Object.keys(F.KONU_ALAN.reading).join(), '1,2,3'); assert.equal(Object.keys(F.KONU_ALAN.listening).join(), '1,2,3,4');
  Object.values(F.KONU_ALAN).forEach((b) => Object.values(b).forEach((l) => { assert.ok(l.length >= 6, 'parça başına en az 6 alan'); l.forEach((a) => assert.ok(a[0] && a[1])); }));
});
test('konuDenetle iki tarafta aynı sonucu verir: engel, uyum, gerçek kişi, benzerlik, genel konu', () => {
  const mv = ['Bees choose new home sites', 'Academic Reading · The salt road'];
  const ornek = [['urban farming', 'reading', 1], ['the history of warfare', 'reading', 1], ['savaş sonrası şehirler', 'reading', 2], ['Marie Curie and radium', 'reading', 1], ['Urban Farming', 'reading', 1],
    ['cognitive theory of memory', 'listening', 1], ['booking a hotel room', 'listening', 4], ['how bees choose a new home', 'reading', 1], ['art', 'reading', 3], ['', 'reading', 1], ['a gym membership enquiry', 'listening', 1]];
  ornek.forEach(([k, b, n]) => assert.equal(J(I.konuDenetle(k, b, n, mv)), J(F.konuDenetle(k, b, n, mv)), k));
  const d = (k, b, n) => F.konuDenetle(k, b, n, mv);
  assert.equal(d('urban farming', 'reading', 1).engel.length + d('urban farming', 'reading', 1).uyari.length, 0);
  assert.match(d('the history of warfare', 'reading', 1).engel[0], /warfare/); assert.match(d('savaş sonrası şehirler', 'reading', 2).engel[0], /savaş/);
  assert.equal(d('swarming behaviour', 'reading', 1).engel.length, 0, '"war" kökü alt dizgede yakalanmaz (sözcük bazlı)');
  assert.match(d('Marie Curie and radium', 'reading', 1).uyari.join(), /gerçek kişi/); assert.equal(d('Urban Farming', 'reading', 1).uyari.length, 0, 'baş harfleri büyük başlık kişi sayılmaz');
  assert.match(d('cognitive theory of memory', 'listening', 1).uyari.join(), /Part 1 gündelik/); assert.match(d('booking a hotel room', 'listening', 4).uyari.join(), /Part 4 akademik/);
  assert.equal(d('booking a hotel room', 'listening', 1).uyari.length, 0);
  assert.match(d('how bees choose a new home', 'reading', 1).uyari.join(), /çok benziyor/); assert.match(d('art', 'reading', 3).uyari.join(), /çok genel/);
});
test('konuIstek: parça başına 3 alan, alanlar parçalar arasında yinelenmez, parçanın kendi listesinden', () => {
  for (let i = 0; i < 20; i++) ['reading', 'listening'].forEach((b) => {
    const q = F.konuIstek(b); assert.equal(q.length, b === 'reading' ? 3 : 4);
    const hepsi = q.flatMap((x) => x.alanlar.map((a) => a[0])); assert.equal(new Set(hepsi).size, hepsi.length);
    q.forEach((x) => { assert.equal(x.alanlar.length, 3); x.alanlar.forEach((a) => assert.ok(F.KONU_ALAN[b][x.n].some((y) => y[0] === a[0]))); });
  });
  assert.equal(F.KONU_YER.reading.length, 3); assert.equal(F.KONU_YER.listening.length, 4);
});
test('konuAyikla: engelli öneri atılır, parça başına en çok 3, aynı başlık bir kez, alan Türkçeye çevrilir, konu ≤160', () => {
  const istek = [{ n: 1, alanlar: [] }, { n: 2, alanlar: [] }, { n: 3, alanlar: [] }];
  const uzun = 'x'.repeat(300);
  const ham = { oneriler: [
    { n: 1, alan: 'plant science and botany', baslik: 'How mosses survive drought', aci: 'Mosses can dry out completely and revive within hours.', tr: 'Yosunların kuraklığa dayanımı.' },
    { n: 1, alan: 'archaeology and ancient everyday life', baslik: 'Weapons of the bronze age', aci: 'x' },
    { n: 1, baslik: 'How mosses survive drought', aci: 'yinelenen' },
    { n: 1, baslik: 'Salt roads of the Sahara', aci: uzun }, { n: 1, baslik: 'Fourth one', aci: 'a' }, { n: 1, baslik: 'Fifth one', aci: 'b' },
    { part: 2, title: 'Why cities plant street trees', angle: 'Trees cool streets and reduce flooding.' },
    { n: 7, baslik: 'olmayan parça' }, { n: 3, baslik: '' }
  ] };
  const l = F.konuAyikla(ham, istek, 'reading', ['Why cities plant street trees']);
  assert.equal(l.length, 3); assert.equal(l[0].secenekler.length, 3); assert.equal(l[0].secenekler.map((c) => c.baslik).join('|'), 'How mosses survive drought|Salt roads of the Sahara|Fourth one');
  assert.equal(l[0].secenekler[0].alan, 'bitki bilimi'); assert.equal(l[0].secenekler[0].konu, 'How mosses survive drought — Mosses can dry out completely and revive within hours.');
  assert.ok(l[0].secenekler[1].konu.length <= 160);
  assert.equal(l[1].secenekler[0].baslik, 'Why cities plant street trees', 'İngilizce anahtar adları da okunur'); assert.match(l[1].secenekler[0].uyari.join(), /çok benziyor/);
  assert.equal(l[2].secenekler.length, 0);
  assert.equal(J(F.konuAyikla([], istek, 'reading', [])), J(istek.map((x) => ({ n: x.n, secenekler: [] }))));
});
test('sunucu: islem "konu" yalnız öneri döner (taslak yazmaz); engelli konuyla Reading/Listening üretilmez, Task 2 serbest', () => {
  const s = read(SUNUCU), h = s.slice(s.indexOf("if (b.islem === 'konu'"), s.indexOf("if (b.islem === 'parca'"));
  assert.ok(h.length > 100); assert.doesNotMatch(h, /insert|update\(/); assert.match(h, /return json\(\{ konu: r\.liste, model: r\.model \}\)/);
  assert.match(h, /\(b\.bolum !== 'reading' && b\.bolum !== 'listening'\) \? \[\] :/); assert.match(h, /b\.parcaKonu/); assert.match(h, /json\(\{ error: 'konu uygun değil: ' \+ engel\[0\] \}, 400\)/);
  assert.ok(s.indexOf("if (b.islem === 'konu'") > s.indexOf('if (!pr?.is_admin)'), 'konu önerisi de yalnız yöneticiye');
  assert.match(s, /no war, religion, politics, death, crime, drugs, tragic illness or sex/);
});
test('yönetim ekranı: Konu öner düğmesi, parça konuları, canlı uygunluk, engelde üretim durur, parça konusu sunucuya gider', () => {
  const a = read('js/admin-ielts.js');
  assert.match(a, /data-ai-oner/); assert.match(a, /cagirHam\(\{ islem: 'konu', bolum: bl \}\)/); assert.match(a, /data-ai-pk="' \+ n \+ '"/); assert.match(a, /data-ai-sec="' \+ p\.n \+ ':' \+ j \+ '"/);
  assert.match(a, /if \(pk && pk\[nolar\[i\]\]\) g\.parcaKonu = pk\[nolar\[i\]\];/); assert.match(a, /toast\('Konu uygun değil: ' \+ engel\[0\]\[0\], true\); uyGuncel\(\); return;/);
});

console.log('\n' + gec + ' test gecti' + (kal ? ', ' + kal + ' BASARISIZ' : ''));
if (kal) process.exit(1);
