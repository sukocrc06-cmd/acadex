/* ==========================================================================
   ACADEX — ACADEX KIDS KONUŞAN KELİMELER, ACADIA DİYALOĞU, MİNİ HİKÂYE (tests/kids-konusan.js), 13.11.2026

   NEDEN VAR: İzle durağında kelimeler artık kendini tanıtır ("Woof, woof! I'm a dog!",
   "Hi! I'm a strawberry!"), Acadia soru sorar ve selam verir, sonra küçük bir hikâye oynar
   (top, sepet, tabak, yol…). Hayvanların sesi WebAudio ile sentezlenir. Bu dosya:
     - her konunun her kelimesinin diyaloğu var (Nerede? hariç) ve İngilizcesi düzgün
       (boş/yarım tanıtım yok, a/an doğru, çoğullar "We are")
     - bütün diyalog cümleleri ses kataloğunda (ElevenLabs'te kayıt için)
     - sesi çalınan her hayvanın sentez tarifi var; hikâye eşyalarının hepsi çizilir
     - İzle ve Dokun durakları konuşan kelimeleri kullanır
   Tarayıcı ucu (sıra, balonlar, hikâye animasyonları, mobil) Playwright ile denendi.
   Çalıştırma:  node tests/kids-konusan.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const yukle = () => {
  const W = { document: {}, addEventListener() {}, matchMedia: () => ({ matches: false }), KIDS_SES: {} };
  W.window = W;
  const ctx = vm.createContext({ window: W, localStorage: { getItem: () => null, setItem() {} }, console });
  for (const f of ['kids-ciz.js', 'kids-resim.js', 'kids-resim2.js', 'kids-resim3.js', 'kids-veri.js', 'kids-konu.js', 'kids-temalar.js', 'kids-temalar2.js', 'kids-temalar3.js', 'kids-hikaye.js', 'kids-konusan.js']) vm.runInContext(read('kids/assets/' + f), ctx);
  return W;
};

test('her kelimenin diyaloğu var ve İngilizcesi düzgün', () => {
  const W = yukle(), K = W.KIDS_KONU, KS = W.KIDS_KONUSAN;
  let n = 0;
  for (const id of K.PAKET) for (const r of K.hepsi(id)) {
    const rp = KS.replik(id, r, K.al(id));
    if (id === 'places') { assert.equal(rp, null, 'Nerede? eski akışta kalır'); continue; }
    assert.ok(rp && rp.soru && rp.ben, id + '/' + r.id); n++;
    for (const m of [rp.soru, rp.ben, rp.selam, rp.hikaye].filter(Boolean)) {
      assert.doesNotMatch(m, /\b(a|an)\s*[!?.]/, 'yarım: ' + m);
      assert.doesNotMatch(m, /\ba [aeiou]/, 'a/an: ' + m);
      assert.doesNotMatch(m, /undefined|null|\s{2}/, m);
    }
    assert.ok(rp.ben.toLowerCase().includes(String(r.en).toLowerCase()) || id === 'numbers', 'kelime tanıtımda geçmeli: ' + rp.ben);
  }
  assert.ok(n >= 490, n);
  const b = (id, en) => KS.replik(id, K.hepsi(id).find((x) => x.en === en), K.al(id));
  /* 05.12.2026: efekt kalktı; "Woof" köpeğin kendi karakter sesiyle (rol hayvan), öğretmen sesiyle değil */
  assert.equal(b('animals', 'dog').ben, 'Woof, woof! I\'m a dog!');
  assert.equal(b('transport', 'bus').ben, 'Beep, beep! I\'m a bus!');
  assert.equal(b('animals', 'elephant').ben, 'Toot, toot! I\'m an elephant!');
  assert.equal(b('animals', 'giraffe').ben, 'Hi! I\'m a giraffe!', 'bilinen sesi olmayan hayvan yalnız selam verir');
  assert.equal(b('food', 'strawberry').ben, 'Hi! I\'m a strawberry!');
  assert.equal(b('fruits', 'grapes').ben, 'Hi! We are grapes!');
  assert.equal(b('sea', 'octopus').ben, 'Hi! I\'m an octopus!');
  assert.equal(b('animals', 'dog').selam, 'Hello, dog!');
  assert.equal(b('fruits', 'orange').sahne, 'pirilti'); assert.equal(b('fruits', 'orange').grup, 'don', '26.11.2026: her meyvenin kendi hikâyesi (kids-hikaye.js)');
});

test('diyalog cümleleri ses kataloğunda', () => {
  const W = yukle(), K = W.KIDS_KONU, KS = W.KIDS_KONUSAN;
  const kat = require(path.join(ROOT, 'kids/ses/katalog.js'))(), en = new Set(kat.filter((x) => x.dil === 'en').map((x) => x.metin));
  for (const id of K.PAKET) for (const r of K.hepsi(id)) { const rp = KS.replik(id, r, K.al(id)); if (!rp) continue; for (const m of [rp.soru, rp.ben, rp.selam, rp.hikaye].filter(Boolean)) assert.ok(en.has(m), 'katalogda yok: ' + m); }
  assert.ok(read('kids/ses/kayit-metni.csv').includes('Woof, woof! I\'m a dog!'), 'kayit-metni.csv yenilenmeli (node kids/ses/uret.js kuru)');
});

test('hayvan sesleri ve hikâye eşyaları tanımlı', () => {
  const W = yukle(), K = W.KIDS_KONU, KS = W.KIDS_KONUSAN, ses = read('kids/assets/kids-ses.js');
  const tarif = new Set([...ses.matchAll(/^\s{4}([a-z]+): function \(\) \{ (?:kay|hisir|\[)/gm)].map((m) => m[1]));
  for (const id of ['animals', 'sea']) for (const r of K.hepsi(id)) { const h = KS.hayvanSesi(r); if (h) assert.ok(tarif.has(h), 'ses tarifi yok: ' + h); }
  /* 05.12.2026 hayvan efektleri kalktı: sesi olan hayvan onu tanıtımında kendi sesiyle söyler, olmayan yalnız selam verir */
  for (const id of ['animals', 'sea']) for (const r of K.hepsi(id)) assert.equal(KS.hayvanSesi(r), null, r.id + ': tanıtımdan önce efekt yok');
  const kedi = K.hepsi('animals').find((r) => r.id === 'cat'), yunus = K.hepsi('sea').find((r) => r.id === 'dolphin'), maymun = K.hepsi('animals').find((r) => r.id === 'monkey');
  assert.equal(KS.ben('animals', kedi, K.al('animals')), 'Meow, meow! I\'m a cat!');
  assert.equal(KS.ben('animals', maymun, K.al('animals')), 'Ooh, ooh! I\'m a monkey!');
  assert.equal(KS.ben('sea', yunus, K.al('sea')), 'Hi! I\'m a dolphin!');
  assert.equal(KS.rol('animals', kedi), 'hayvankiz', 'ses karakterin ağzından: öğretmen sesi değil');
  assert.equal(KS.rol('animals', { id: 'dog' }), 'hayvan'); assert.equal(KS.rol('animals', { id: 'lion' }), 'iri', 'hayvanlarda iki ses (kız/erkek) + iri');
  /* 12.12.2026 meslek sesi resimdeki kişiye uyar: uzun/topuz/kuyruk saçlı çizim kadın sesi, kısa saçlı erkek */
  ['teacher', 'nurse', 'vet', 'singer', 'artist', 'hairdresser'].forEach((id) => assert.equal(KS.rol('jobs', { id }), 'kadin', id + ' kadın çizili'));
  ['doctor', 'chef', 'pilot', 'firefighter', 'postman', 'driver'].forEach((id) => assert.equal(KS.rol('jobs', { id }), 'erkek', id + ' erkek çizili'));
  { const R = fs.readFileSync(path.join(__dirname, '..', 'kids', 'assets', 'kids-resim2.js'), 'utf8') + fs.readFileSync(path.join(__dirname, '..', 'kids', 'assets', 'kids-resim3.js'), 'utf8');
    for (const m of R.matchAll(/D\.([a-z]+) = function \(\) \{ return meslek\(\{ stil: '([a-z]+)'/g)) {
      const kadin = /^(topuz|uzun|kuyruk)$/.test(m[2]); if (m[2] === 'kivircik') continue;
      assert.equal(KS.rol('jobs', { id: m[1] }), kadin ? 'kadin' : 'erkek', m[1] + ' çizimi (' + m[2] + ') ile ses uyuşmalı');
    } }
  assert.match(ses, /function hayvan\(id\)/); assert.match(ses, /LISTE\['fx:' \+ id\]/, 'kayıtlı çizgi film efekti varsa o çalar');
  /* ElevenLabs efekt listesi: sesi olan her hayvanın bir tarifi var */
  const ef = new Set(require(path.join(ROOT, 'kids/ses/efektler.js')).map((x) => x.id));
  for (const id of ['animals', 'sea']) for (const r of K.hepsi(id)) { const h = KS.hayvanSesi(r); if (h) assert.ok(ef.has(h), 'efekt tarifi yok: ' + h); }
  for (const id of K.PAKET) for (const r of K.hepsi(id)) { const rp = KS.replik(id, r, K.al(id)); if (rp && rp.sahne) assert.match(KS.esya(rp.sahne), /<svg/, rp.sahne); }
});

test('İzle ve Dokun konuşan kelimeleri kullanır; giriş animasyonu baştan oynamaz', () => {
  const an = read('kids/assets/kids-anlat.js'), app = read('kids/assets/kids-app.js'), css = read('kids/assets/kids-anlat.css');
  assert.match(an, /KS\.replik\(o\.konu, r, P\)/); assert.match(an, /SES\.hayvan \? SES\.hayvan\(hs\)/); assert.match(an, /o\.acd\('mutlu', 'el'\)/);
  assert.match(app, /KS\.ben\(S\.konu, r, P\)/);
  assert.doesNotMatch(css, /\.kn-gir \.kn-(resim|oge)\b/, 'giriş kuralları :not(.kn-durgun) ile sınırlı olmalı');
  assert.match(read('kids/assets/kids-ciz.js'), /o\.pose === 'el'/);
  assert.ok(read('kids/assets/birlestir.js').includes('kids-konusan.js'));
  assert.ok(read('kids/index.html').includes('KIDS_KONUSAN'), 'index.html yeniden üretilmeli');
});

/* 05.12.2026 karakter sesleri: kendini tanıtan satır konuşanın sesiyle (anne kadın, dede yaşlı erkek,
   bebek tiz…). Rol üç yerde aynı olmalı: kids-konusan rol → kids-ses ROL_PERDE (yedek perde) →
   kokoro.js ROLLER (üretim). Kayıt yoksa öğretmen sesine düşülür: site hiç sessiz kalmaz. */
test('karakter sesi: her tanıtımın rolü var, roller üç yerde aynı, aile doğru', () => {
  const W = yukle(), K = W.KIDS_KONU, KS = W.KIDS_KONUSAN, roller = new Set();
  for (const id of K.PAKET) for (const r of K.hepsi(id)) { const P = K.al(id); if (KS.ben(id, r, P)) { const k = KS.rol(id, r, P); if (k) roller.add(k); } }
  const ses = read('kids/assets/kids-ses.js'), kok = read('kids/ses/kokoro.js');
  const perde = Object.keys(eval('(' + /var ROL_PERDE = (\{[^}]*\})/.exec(ses)[1] + ')'));
  const uret = [...kok.matchAll(/^\s+(\w+): \{ ses: '/gm)].map((m) => m[1]).concat([...kok.matchAll(/\}, (\w+): \{ ses: '/g)].map((m) => m[1]));
  for (const k of roller) { assert.ok(perde.includes(k), 'ROL_PERDE yok: ' + k); assert.ok(uret.includes(k), 'kokoro ROLLER yok: ' + k); }
  const f = (id) => KS.rol('family', K.hepsi('family').find((r) => r.id === id), K.al('family'));
  assert.equal(f('mum'), 'kadin'); assert.equal(f('dad'), 'erkek'); assert.equal(f('grandma'), 'nine'); assert.equal(f('grandpa'), 'dede');
  assert.equal(f('baby'), 'bebek'); assert.equal(f('girl'), 'kiz'); assert.equal(f('boy'), 'oglan'); assert.equal(f('family'), null);
  assert.equal(KS.rol('animals', { id: 'lion' }), 'iri'); assert.equal(KS.rol('animals', { id: 'mouse' }), 'hayvankiz', 'minik hayvan sesi kalktı'); assert.equal(KS.rol('sea', { id: 'anchor' }), 'esya');
  /* katalog: üretim listesi sitenin söylediği metinle birebir */
  const kat = require(path.join(ROOT, 'kids/ses/katalog.js')).karakterler();
  assert.ok(kat.length > 300 && kat.every((x) => roller.has(x.kim)));
  assert.ok(kat.some((x) => x.kim === 'dede' && x.metin === "Hi! I'm Grandpa!"));
});

test('karakter sesi: site önce en@rol kaydını, yoksa öğretmen kaydını çalar; üç çağrı rol verir', () => {
  const ses = read('kids/assets/kids-ses.js'), an = read('kids/assets/kids-anlat.js'), app = read('kids/assets/kids-app.js');
  assert.match(ses, /'@' \+ kim \+ k\.slice\(k\.indexOf\(':'\)\)/);
  assert.ok(ses.indexOf("'@' + kim") < ses.indexOf('if (LISTE && LISTE[k]) return dosyaCal'), 'karakter kaydı öğretmen kaydından önce denenmeli');
  assert.match(an, /ogeSoyle\(rp\.ben, KS\.rol && KS\.rol\(o\.konu, r, P\)\)/);
  assert.match(an, /ogeSoyle\(b, KS\.rol && KS\.rol\(o\.konu, rs\[i\], P\)\)/);
  assert.match(app, /KS\.rol\(S\.konu, r, P\); return SES\.soyle\(ben \|\| r\.en, 'en', kim \? \{ kim: kim \}/);
  /* ElevenLabs üreticisi liste.json'u baştan kurarken karakter kayıtlarını silmez */
  assert.match(read('kids/ses/uret.js'), /k\.startsWith\('fx:'\) \|\| \/\^\[a-z\]\+@\/\.test\(k\)/);
  assert.ok(read('kids/index.html').includes('ROL_PERDE'), 'index.html yeniden üretilmeli: node kids/assets/birlestir.js');
});

summary();
