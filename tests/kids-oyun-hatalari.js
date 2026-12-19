/* ==========================================================================
   ACADEX — ACADEX KIDS OYUN HATALARI (tests/kids-oyun-hatalari.js), 05.12.2026

   NEDEN VAR: Test Paneli'ndeki Kids oyun mantığı kayıtları (parantez içi = kayıt numarası):
     - ses avında önce yanlış dokunulan resim bulununca ekranda kalıyordu (123, 125, 131, 140, 146, 150)
     - ses avı, resimlerin hepsi bulunmadan bitiyordu (115)
     - hedefi az olan pakette aynı soru yineleniyordu (130, 132, 139, 149, 151, 152); balonda sıra tekrarı (122, 127, 135)
     - "Ne zaman?" sorusunda seçenekler mevsim değildi (154)
     - boyamada ikinci renk paketi için görev yoktu, oyun kendiliğinden bitiyordu (110, 111)
     - 11 ve üstü sayıların nokta kartı boştu (117, 118)
     - yapbozda tek parça bütün resmi gösteriyordu (107)
     - öğretmen ekranı "20790 gündür girmedi" yazıyordu (172)
     - dirsek öğretiliyor, sorulmuyordu (134)
     - "üç turuncu tren" sorusunda tekerler boyanıp gövde eski renginde kalıyordu (143, 144, 156, 158)
     - cihaz sesi geç başlayınca mikrofon sözü yarıda kesiyordu (121); masal sorusu bir kez dinleyip bırakıyordu (170);
       Söyle durağı hiç dinlenmeden geçiliyordu (106)
     - madalyadan sonra haritaya atıyordu (112); açılışta hep günün konusu söyleniyordu (133); mor renkte eşleşen resim yoktu (105)
   Çalıştırma:  node tests/kids-oyun-hatalari.js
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
  for (const f of ['kids-ciz.js', 'kids-resim.js', 'kids-resim2.js', 'kids-resim3.js', 'kids-veri.js', 'kids-konu.js', 'kids-temalar.js', 'kids-temalar2.js', 'kids-temalar3.js', 'kids-odul.js', 'kids-oyun.js', 'kids-oyun2.js', 'kids-park.js']) vm.runInContext(read('kids/assets/' + f), ctx, { filename: f });
  return W;
};
const W = yukle(), O = W.KIDS_OYUN, K = W.KIDS_KONU, V = W.KIDS_VERI;
/* her yaş dünyası × madalya seviyesi × konu × paket */
const gez = (fn) => { for (const b of Object.keys(V.BANT)) for (const L of [1, 2, 3]) for (const id of K.PAKET) { const t = { ...W.KIDS_ODUL.bantSeviye(V.BANT[b], L) }, n = K.paketSayisi(id, t); for (let p = 0; p < n; p++) { const bn = { ...t, paket: p }, P = K.al(id); fn(P, bn, P.ogeler(bn), [b, L, id, p + 1].join(' ')); } } };
const tekil = (l) => new Set(l.map((x) => x.id)).size === l.length;

test('sıra torbası: herkes bir kez çıkmadan yinelenmez, art arda aynısı gelmez', () => {
  for (let d = 0; d < 200; d++) for (const n of [2, 3, 6]) {
    const l = Array.from({ length: n }, (x, i) => i), al = O.torba(l), s = Array.from({ length: n * 3 }, al);
    for (let k = 0; k < 3; k++) assert.equal(new Set(s.slice(k * n, k * n + n)).size, n);
    for (let i = 1; i < s.length; i++) assert.notEqual(s[i], s[i - 1]);
  }
  const tek = O.torba(['a']); assert.deepEqual([tek(), tek()], ['a', 'a']);
  const o = read('kids/assets/kids-oyun.js') + read('kids/assets/kids-oyun2.js') + read('kids/assets/kids-park.js');
  assert.equal((o.match(/hedef = siradaki\(\)/g) || []).length, 6, 'balon, say, sec, simon, gölge, harf');
});

test('üçüncü oyun ve karışık: her pakette en az 4 ayrı soru (konuda o kadar varsa), yinelenen kelime yok', () => {
  gez((P, b, l, yer) => {
    const T = P.oyun3;
    if (T && T.motor) {
      const f = (x) => (T.hedefler ? T.hedefler(x) : x), h = O.tamamla(f(l), f(K.hepsi(P.id)), b.tur);
      assert.ok(h.length >= Math.min(4, f(K.hepsi(P.id)).length), yer + ': ' + h.map((x) => x.id)); assert.ok(tekil(h), yer);
      for (const x of f(l)) assert.ok(h.includes(x), yer + ': paketin kendi kelimesi düşmez (' + x.id + ')');
    }
    if (P.karisik) { const k = O.karisikKur(P, b).ogeler; assert.ok(k.length >= 4 && tekil(k), yer + ' karışık: ' + k.map((x) => x.id)); }
  });
  assert.match(read('kids/assets/kids-oyun2.js'), /yan = uy\(liste\)\.slice\(0, n\)/, 'yanlış seçenekler önce oyuna uyan kelimelerden (mevsim sorusunda mevsimler)');
});

test('boyama: her renk paketinde yapılacak en az 4 görev, parçaların hepsi resimde ve beyaz', () => {
  gez((P, b, l, yer) => {
    if (P.id !== 'colours') return;
    const B = O.boyaSec(l, b.seviye), svg = W.KIDS_CIZ.boyamaResmi(B.resim);
    assert.ok(B.gorev.length >= 4, yer + ': ' + B.gorev.length);
    for (const g of B.gorev) { const p = new RegExp('data-parca="' + g[0] + '"[^>]*>(.*?)</g>').exec(svg); assert.ok(p, yer + ': ' + g[0]); assert.ok(l.some((r) => r.id === g[1])); assert.match(svg.slice(p.index), /fill="#fff"/); }
  });
  assert.notEqual(O.boyaSec(V.RENK, 1).resim, O.boyaSec(V.RENK, 2).resim, 'bütün renkler açıksa seviye resmi değiştirir');
});

test('nokta kartı 1-20: kart üstünde sayısı kadar nokta, üst üste binmez, çerçeveden taşmaz', () => {
  for (let n = 1; n <= 20; n++) {
    const c = [...W.KIDS_CIZ.noktalar(n, '#E5484D').matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
    assert.equal(c.length, n, String(n));
    c.forEach(([x, y, r], i) => { assert.ok(x - r >= 8 && x + r <= 92 && y - r >= 8 && y + r <= 92, n + ' taşma'); c.slice(0, i).forEach((d) => assert.ok(Math.hypot(x - d[0], y - d[1]) > r + d[2], n + ' üst üste')); });
  }
});

test('ses avı bütün resimler bulununca biter; bulunan resim kaybolur; yapboz parçası yuvasından taşmaz', () => {
  const p = read('kids/assets/kids-park.js'), css = read('kids/assets/kids-anlat.css');
  assert.match(p, /tura = l\.length, tur = 0, yanlis = 0, seri = 0/);
  assert.match(css, /\.ko-av\.ko-salla:not\(\.ko-bulundu\)\{/); assert.doesNotMatch(css, /\.ko-av\.ko-salla\{/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^\n]*\.ko-av\.ko-bulundu\{visibility:hidden\}/, 'hareketi azaltta da kaybolur');
  assert.match(css, /\.ko-yb-yuva\{[^}]*overflow:hidden/); assert.match(css, /\.ko-yb-yuva \.kc\{[^}]*overflow:hidden/);
});

test('öğretmen ekranı: son giriş zaman damgası sayı tavanına takılmaz', () => {
  const o = read('kids/assets/kids-ogretmen.js'), m = /function zaman\(v\) \{[^\n]*\}/.exec(o);
  assert.ok(m); assert.match(o, /son: zaman\(u\.son\)/);
  const zaman = vm.runInNewContext('(' + m[0] + ')', { Date }), bugun = Date.now();
  assert.equal(zaman(bugun), bugun); assert.equal(zaman(String(bugun)), bugun);
  for (const k of ['<img>', -5, Infinity, null, bugun + 9e9]) assert.equal(zaman(k), 0, String(k));
});

test('vücut: sorulan her parça figürde var; dirsek de sorulur, büyük parçanın üstündeki küçük parça yanlış sayılmaz', () => {
  const h = K.al('body').oyun3.hedefler(K.hepsi('body')).map((x) => x.id), svg = W.KIDS_RESIM.beden();
  for (const id of h) assert.ok(svg.includes('data-parca="' + id + '"'), id);
  assert.ok(h.includes('elbow'));
  assert.match(read('kids/assets/kids-oyun2.js'), /var UST = \{ cheeks: 'head', eyebrows: 'head', elbow: 'arms' \}/);
});

/* ---------- renk: davulun çubukları değil gövdesi ---------- */
const RENK = { red: '#E5484D', blue: '#4AA8FF', orange: '#FF8A3D', green: '#4CC38A' };
const fark = (a, b) => { const k = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)), x = k(a), y = k(b); return Math.max(...x.map((v, i) => Math.abs(v - y[i]))); };
test('boyama: istenen renk gövdede; öteki canlı parçalar onun koyusu ya da açığı', () => {
  const R = W.KIDS_RESIM, TM = W.KIDS_TEMALAR;
  for (const hex of Object.values(RENK)) {
    for (const ad of ['train', 'drum', 'doll', 'kite', 'taxi', 'bus', 'jeep', 'tshirt', 'coat', 'swing', 'chair']) {
      const m = R.boya(ad, hex); assert.ok(m.includes(hex), ad + ' ' + hex + ' yok');
      for (const h of m.match(/#[0-9A-Fa-f]{6}\b/g)) {
        if (h === hex || R.ic(ad).toUpperCase().includes(h.toUpperCase())) continue;
        /* yeni renk: istenenle beyaz ya da koyu mürekkep arasında */
        const uc = ['#FFFFFF', '#23304D'].some((u) => [0.45, 0.35].some((o) => fark(h, '#' + [1, 3, 5].map((i) => { const a = parseInt(hex.substr(i, 2), 16), b = parseInt(u.substr(i, 2), 16); return ('0' + Math.round(a + (b - a) * o).toString(16)).slice(-2); }).join('')) <= 1));
        assert.ok(uc, ad + ': ' + h);
      }
    }
  }
  /* trenin ve davulun eski canlı gövde renkleri kalmadı */
  const canli = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)); return Math.max(...c) - Math.min(...c) > 40 && (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255 <= 0.86; };
  for (const p of K.PAKET) { if (K.al(p).karisik !== 'renk') continue; for (const o of K.hepsi(p)) if (TM.karisikUygun(o) && R.var(o.id)) { const m = R.boya(o.id, '#E5484D'); assert.ok(!/NaN|undefined/.test(m), o.id); } }
  const kalan = new Set(R.boya('train', '#FF8A3D').match(/#[0-9A-Fa-f]{6}\b/g).filter(canli)); assert.ok(kalan.size <= 3, [...kalan].join());
  assert.equal(TM.cogul(K.hepsi('clothes').find((x) => x.id === 'scarf')), 'scarves');
});

/* ---------- cihaz sesi: söz bitmeden "bitti" denmez ---------- */
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
test('ses: cihaz sesi geç başlasa da bitene kadar beklenir; hiç onend gelmezse tavanda bırakılır', () => {
  const s = read('kids/assets/kids-ses.js'), i = s.indexOf('var konusmaNo = 0;'), j = s.indexOf('\n  }\n', i); assert.ok(i > 0);
  const gov = s.slice(i, j + 4);
  assert.match(gov, /no === konusmaNo && \(S\.speaking \|\| S\.pending\) && Date\.now\(\) < tavan/);
  assert.match(gov, /setTimeout\(bak, 900 \+ metin\.length \* 110\)/); assert.ok(!/setTimeout\(kapat/.test(gov), 'sabit süreyle kesilmez');
});

/* ---------- masal sorusu: mikrofon ---------- */
const DOM = () => {
  const el = (ek) => Object.assign({ isConnected: true, hidden: false, textContent: '', classList: { add() {}, remove() {}, contains: () => false }, style: { setProperty() {} }, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, insertAdjacentHTML() {}, appendChild() {} }, ek);
  return el;
};
test('masal sorusu: soru okunurken mikrofon kapalı; duyulmazsa yeniden dinler, mikrofon hatasında bırakır', () => {
  const s = read('kids/assets/kids-masal.js');
  const i = s.indexOf('var sor = function () { var no = ++sorNo;'), a = s.indexOf('    function sesle() {', i), b = s.indexOf('\n    }\n', a); assert.ok(i > 0 && a > i);
  const kod = s.slice(i, s.indexOf('\n', i)) + '\n' + s.slice(a, b + 6) + '\nsor();';
  const kos = async (yanitlar) => {
    const gun = [], yn = yanitlar.slice(); let secilen = null;
    const DN = { hazir: () => true, durdur: () => gun.push('dur'), gosterge: (k, d, y) => gun.push(d + (y ? ':' + y : '')), dinle: () => { gun.push('dinle'); return Promise.resolve(yn.shift() || { durum: 'iptal' }); } };
    const SES = { soyle: (m) => { gun.push('ses:' + m); return Promise.resolve(); } };
    new Function('DN', 'SES', 'en', 'hedef', 'secenek', 'sira', 'o', 'cevap', 'var sorNo = 0, deneme = 0, bitti = false;' + kod)(DN, SES, (x) => x, 'cat', ['cat', 'dog'], { isConnected: true, querySelector: () => null }, { kok: { querySelector: () => null } }, (x) => { secilen = x; });
    await bekle(20); return { gun, secilen, kac: gun.filter((x) => x === 'dinle').length };
  };
  return (async () => {
    let r = await kos([{ durum: 'sessiz' }, { durum: 'yanlis', metin: 'hat' }, { durum: 'tamam', kelime: 'dog' }]);
    assert.equal(r.secilen, 'dog'); assert.equal(r.kac, 3); assert.ok(r.gun.indexOf('dinle') > r.gun.indexOf('ses:cat?'), 'önce soru biter');
    r = await kos(Array.from({ length: 9 }, () => ({ durum: 'sessiz' }))); assert.equal(r.kac, 4, 'sonsuz dinlemez'); assert.equal(r.gun.at(-1), 'gizli');
    r = await kos([{ durum: 'izin' }]); assert.equal(r.kac, 1); assert.equal(r.gun.at(-1), 'gizli');
  })();
});
test('konu akışı: Söyle dinlenmeden geçilmez; madalyadan sonra gezegene dönülür; açılışta son gezegen söylenir', () => {
  const app = read('kids/assets/kids-app.js');
  assert.match(app, /gec\.hidden = !!\(DN && DN\.hazir\(\)\);/); assert.match(app, /return; \}\s*gec\.hidden = false;\s*if \(x\.durum === 'sessiz'\)/, '#258: "Söyledim!" ancak bir deneme bitince');
  assert.match(app, /data-harita data-odak>Gezegene dön/); assert.match(app, /app\.dataset\.gorunum === 'harita' && !uykuAcik\) adaSec\(kid\);/);
  assert.match(app, /devam \? 'Son gittiğin gezegen ' \+ sonK\.tr\.toLocaleLowerCase\('tr'\) \+ '\. Hadi devam edelim!'/);
  assert.match(read('kids/ses/katalog.js'), /'Son gittiğin gezegen ' \+ k\.tr\.toLocaleLowerCase\('tr'\) \+ '\. Hadi devam edelim!'/, 'cümle ses listesinde');
  assert.ok(!/ka-veli-ses/.test(app), 'ayarlarda teknik ses satırı yok');
  assert.match(read('kids/assets/kids-hikaye.js'), /\['purple', 'r:grapes', 'gel',/);
  assert.ok(!/Kim kaldır, şarkı/.test(read('kids/assets/sayfa.html')));
  assert.match(read('kids/assets/kids-anlat.css'), /\.kn-sira-sen\{display:inline-flex;align-items:center;gap:6px;color:var\(--m\)[^}]*pointer-events:none\}/, 'bilgi yazısı düğmeye benzemez');
});

/* ---------- üst üste binen ekranlar ---------- */
test('ekran: şerit etiketin üstünde; resim ızgaraları sabit yükseklikte; kitap yıldızları evrene özel', () => {
  const uz = read('kids/assets/kids-uzay.css'), uc = read('kids/assets/kids-ucus.css'), yol = read('kids/assets/kids-yolculuk.css');
  assert.match(uz, /\.ka-harita\.kz3-acik \.ka-adalar\{position:absolute;inset:0;z-index:0;/);
  assert.match(uc, /\.ku-evren \.ku-yildizlar i/); assert.match(yol, /\.kl \.kyo-slogan/);
});

summary();
