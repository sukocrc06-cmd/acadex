/* ==========================================================================
   ACADEX — ANATOMİ ZİLLİSİ TESTLERİ (tests/anatomi-zilli.js), 24.12.2026
   Havuz ↔ atlas ↔ iğne bütünlüğü, Latince değerlendirici, sınav kurucu, karne, MedLab bağlantıları.
   Çalıştırma:  node tests/anatomi-zilli.js
   ========================================================================== */
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
let n = 0, kotu = 0; const test = (ad, f) => { try { f(); n++; console.log('  ok    ' + ad); } catch (e) { kotu++; console.log('  FAIL  ' + ad + '\n        ' + e.message); } };
const W = {}; W.window = W; vm.createContext(W); for (const f of ['zl-banka.js', 'data/zl-igne.js', 'data/zl-kart.js', 'zl-sinav.js']) vm.runInContext(read('labs/zilli/' + f), W);
const Z = W.AXZILLI, Q = W.ZSINAV, la = (t) => Z.LISTE.find((x) => x.la === t), D = (t, c, k) => Q.degerlendir(la(t), c, k);

test('havuz: her yapının iğnesi var, parçaları atlasta ve kendi preparatında; kimlikler tekil', () => {
  const A = {}; A.window = A; vm.createContext(A); for (const f of ['iskelet', 'kas', 'organ', 'sinir', 'damar', 'tubes']) vm.runInContext(read('labs/anatomi/data/ax-' + f + '.js'), A);
  const taban = (s) => s.replace(/\.(l|r)$/, ''), B = new Set(); for (const f of ['iskelet', 'kas', 'organ', 'sinir', 'damar']) { const b = Buffer.from(A.AXD[f], 'base64'); JSON.parse(b.slice(4, 4 + b.readUInt32LE(0))).forEach((x) => B.add(taban(x.n))); } JSON.parse(Buffer.from(A.AXD.tubes, 'base64')).forEach((x) => B.add(taban(x.n)));
  assert.ok(Z.LISTE.length >= 440, 'havuz ' + Z.LISTE.length); assert.equal(new Set(Z.LISTE.map((x) => x.id)).size, Z.LISTE.length); assert.equal(Object.keys(Z.IGNE).length, Z.LISTE.length, 'igne.js + paket.js yeniden çalıştırılmalı');
  Z.LISTE.forEach((o) => { const g = Z.IGNE[o.id]; assert.ok(g && g[0].length === 3 && g[3] > 0, 'iğne ' + o.id); o.parca.forEach((p) => { assert.ok(B.has(p), 'atlasta yok: ' + p); if (o.grup) assert.match(p, new RegExp('^(?:' + Z.GRUP[o.grup].s + ')$')); }); assert.ok(!g[6].some((x) => o.parca.includes(x)), 'hedef kaldırılmış ' + o.id); });
});
test('Latince: her yapı kendi adıyla ve kabul edilen eş adlarıyla tam puan; hiçbiri başka yapının adını kabul etmez', () => {
  Z.LISTE.forEach((o) => [o.la, ...o.es].forEach((c) => assert.equal(Q.degerlendir(o, c).durum, 'tam', o.la + ' < ' + c)));
  Z.LISTE.forEach((o) => Z.LISTE.forEach((b) => { if (b.la !== o.la && !o.es.includes(b.la)) assert.equal(Q.degerlendir(o, b.la).oran, 0, o.la + ' yerine ' + b.la + ' kabul edildi'); }));
});
test('değerlendirici: kısaltma, yazım, sıra, Türkçe, iki cevap, boş, karıştırma', () => {
  assert.equal(D('M. gluteus medius', 'gluteus medius').durum, 'kisaltma'); assert.equal(D('M. gluteus medius', 'Musculus gluteus medius').durum, 'tam'); assert.equal(D('M. gluteus medius', 'm. gluteus medyus').durum, 'yazim'); assert.equal(D('M. gluteus medius', 'm. gluteus medyus', 'kati').oran, 0);
  assert.equal(D('M. obliquus externus abdominis', 'm. obliquus abdominis externus').durum, 'tam'); assert.equal(D('M. gluteus medius', 'orta kalça kası').durum, 'turkce'); assert.equal(D('M. teres minor', 'm. teres minor / m. teres major').durum, 'iki'); assert.equal(D('M. teres minor', '  ').durum, 'bos');
  const k = D('M. gluteus medius', 'm. gluteus minimus'); assert.equal(k.durum, 'yanlis'); assert.equal(k.karisan, 'm-gluteus-minimus'); assert.equal(D('A. tibialis anterior', 'n. tibialis anterior').oran, 0); assert.equal(D('N. fibularis communis', 'n. peroneus communis').durum, 'tam');
});
test('sınav: sayı, düşünme masası, bölge süzgeci, tekrar, günün zillisi tarihe bağlı ve herkese aynı', () => {
  const s = Q.kur({ n: 25, dusunme: 2, zorluk: 3 }, 'a'); assert.equal(s.ist.filter((x) => x.dusunme).length, 2); assert.equal(new Set(s.ist.filter((x) => !x.dusunme).map((x) => x.id)).size, 25); assert.ok(!s.ist[s.ist.length - 1].dusunme);
  Q.kur({ n: 12, bolge: ['noro'] }, 'b').ist.forEach((x) => assert.equal(Z.ILE[x.id].bolge, 'noro')); assert.ok(Q.kur({ n: 10 }, 'c', { hepar: 2 }).ist.some((x) => x.id === 'hepar'));
  assert.deepEqual(JSON.stringify(Q.gunluk('2026-12-24')), JSON.stringify(Q.gunluk('2026-12-24'))); assert.notEqual(JSON.stringify(Q.gunluk('2026-12-24')), JSON.stringify(Q.gunluk('2026-12-25')));
});
test('ikinci soru: dört ayrı şık, doğrusu içinde, cevap yapının adını ele vermez', () => { let say = 0; Z.LISTE.forEach((o) => { const q = Q.ikinci(o, Q.tohumla(o.id)); if (!q) return; say++; assert.equal(new Set(q.sec).size, 4, o.la); assert.ok(q.sec.includes(q.dogru)); assert.ok(!q.sec.some((x) => x.length > 135)); }); assert.ok(say > 340, String(say)); });
test('karne ve kayıt: tam kâğıt 100, boş kâğıt 0; bilinen yapı yanlış listesinden düşer; seri', () => {
  const s = Q.kur({ n: 10, zorluk: 2 }, 'k'), dolu = {}, bos = {}; s.ist.forEach((x, i) => { dolu[i] = { ad: Z.ILE[x.id].la, ikinci: x.ikinci && x.ikinci.dogru, taraf: x.taraf }; }); const k = Q.karne(s, dolu); assert.equal(k.not, 100); assert.equal(k.tam, 10); assert.equal(Q.karne(s, bos).not, 0);
  const m = {}, depo = { al: (a, d) => (a in m ? m[a] : d), yaz: (a, v) => { m[a] = v; } }; Q.kaydet(depo, s, Q.karne(s, bos), '2026-12-24'); assert.equal(Object.keys(m.yanlis).length, 10); Q.kaydet(depo, s, k, '2026-12-24'); Q.kaydet(depo, s, k, '2026-12-24'); assert.equal(Object.keys(m.yanlis).length, 0); assert.equal(Object.keys(m.bildi).length, 10);
  assert.equal(Q.seri({ '2026-12-24': 1, '2026-12-23': 1, '2026-12-21': 1 }, new Date(2026, 11, 24)), 2);
});
test('MedLab bağlantısı: katalog, kart, kampüs bandı, paketler, Acadia adı, XP, kaynak satırı', () => {
  assert.match(read('js/acadex-medlab.js'), /zilli: \{ t: 'Anatomi Zillisi', src: 'labs\/zilli\/index\.html' \}/); const d = read('dashboard.html'); assert.equal((d.match(/data-medlab-open="zilli"/g) || []).length, 2); assert.ok(fs.existsSync(path.join(ROOT, 'assets/medlab/zilli-kapak.jpg')));
  assert.equal((read('js/acadex-paketler.js').match(/'zilli'/g) || []).length, 2); assert.match(read('js/acadex-medlab-acadia.js'), /zilli: 'Anatomi Zillisi'/);
  const P = { localStorage: { getItem: () => null, setItem() {} } }; P.window = P; vm.createContext(P); vm.runInContext(read('js/acadex-medlab-profil.js'), P); assert.equal(P.AXPROFIL.labXP({ 'acadex.zilli.bildi': { a: 1, b: 2 }, 'acadex.zilli.gunler': { x: 80 }, 'acadex.zilli.gecmis': [1, 2] }).zilli, 26); assert.equal(P.AXPROFIL.LAB_AD.zilli, 'Anatomi Zillisi');
  const h = read('labs/zilli/index.html'); assert.match(h, /Z-Anatomy · BodyParts3D \(DBCLS\) · CC BY-SA 4\.0/); assert.match(h, /three@0\.160\.0/); assert.match(read('labs/zilli/zl-app.js'), /'acadex\.zilli\.' \+ k/);
});
test('5 saniye: önce bak sonra yaz, ek soru yok; kendi zillini kurda da 10 saniye ve altı aynı kipe girer', () => {
  const s = Q.kur({ mod: 'simsek', n: 10, sure: 5, zorluk: 3, ikinci: false, taraf: false }, 's'); assert.equal(s.ist.length, 10); s.ist.forEach((x) => { assert.ok(!x.ikinci && !x.taraf); assert.equal(Q.puanla(x, { ad: Z.ILE[x.id].la }).puan, 10); });
  const a = read('labs/zilli/zl-app.js'); assert.match(a, /FLAS = \(a\) => a\.sure > 0 && a\.sure <= 10/); assert.match(a, /mod === 'simsek'\) return Q\.kur\(\{ mod, n: 10, sure: 5, zorluk: 3, ikinci: false, taraf: false/); assert.match(a, /FLAS\(kurAyar\) \? \{ ikinci: false, taraf: false \}/); assert.match(a, /st\.alt === 'bak' \? kapat\(\) : gec\(true\)/);
});
test('akıcılık: oto kademe var ve kaydediliyor, bulanık cam (backdrop-filter) yok, hareket azaltma girişi ve alkışı kapatır', () => {
  const s = read('labs/zilli/zl-sahne.js'), a = read('labs/zilli/zl-app.js'); assert.equal((/export const KADEME = \[(.*?)\];/.exec(s)[1].match(/\{ d:/g) || []).length, 5); assert.match(a, /ayar\.oto = kayit/); assert.match(a, /kademe: ayar\.oto/); assert.ok(!/backdrop-filter/.test(read('labs/zilli/zilli.css')));
  assert.match(s, /giris\(sure = 3\.8\) \{ return new Promise\(\(coz\) => \{ if \(sakin\) return coz\(\)/); assert.match(s, /not >= 50 && !sakin/); assert.match(s, /from '\.\/zl-efekt\.js'/); assert.ok(fs.existsSync(path.join(ROOT, 'labs/zilli/zl-efekt.js')));
});
console.log('\n' + n + ' test gecti' + (kotu ? ' (BASARISIZ olanlar var)' : '')); process.exit(kotu ? 1 : 0);
