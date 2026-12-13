/* ==========================================================================
   tests/cad-juri-zor.js — Atölye jürisi: seviye, güçlü çeldirici, hesap, plan kritiği, sert jüri (12.12.2026)
   NEDEN VAR: "jüri soruları çok kolay" geri bildirimi. Eski jüride doğru cevap uzun ve projeye özgü, yanlışlar kısa
   ve genel olduğu için cevap okumadan bulunuyordu. Bu test, ölçülebilir kolaylık işaretlerini (doğru cevabın tek başına
   en uzun olması, kendi program adıyla başlaması) ve hesap/plan sorularının doğruluğunu denetler.
   A) Pure: cad/atolye/juri-proje.js + cad/atolye/juri-zor.js taklit ATL ile vm'de (48 üretilmiş proje)
   B) Statik: yükleme sırası, bulut birleştirme kuralı, 3B vitrin bağlantıları
   Çalıştır: node tests/cad-juri-zor.js
   ========================================================================== */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const kok = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(kok, p), 'utf8').replace(/\r\n/g, '\n');
let gec = 0, kal = 0;
const t = (ad, fn) => { try { fn(); gec++; console.log('  ok    ' + ad); } catch (e) { kal++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').join('\n        ')); } };

/* --- taklit Atölye: çekirdekteki 10 elle yazılmış proje yok, 48 üretilmiş proje var --- */
const yukle = (ZOR) => {
  const ls = {};
  const A = { $: () => null, $$: () => [], X: (s) => String(s), K: { juri: {} }, U: { css() {} }, JURI: [], EKRAN: {}, juriAc() {}, ls: { get: (k, v) => (k in ls ? ls[k] : v), set: (k, v) => { ls[k] = v; } }, kisi: () => '' };
  const win = { ATL: A, console, Math, document: { createElement: () => ({}), head: { appendChild() {} } } };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(read('cad/atolye/juri-proje.js'), win);
  vm.runInContext(ZOR || read('cad/atolye/juri-zor.js'), win);
  return A;
};
const A = yukle(), Z = A.juriZor, P = A.JURI;
const sayi = (s) => +String(s).replace(/\./g, '').replace(',', '.');

t('A0 modül yüklendi; 48 üretilmiş proje, her birinin briefi okunuyor', () => {
  assert.ok(Z && Z.zorla && Z.HESAP && Z.KRITIK);
  assert.equal(P.length, 48);
  P.forEach((p) => { const b = Z.brief(p); assert.ok(b.a > 0 && b.t > 0 && b.k > 0 && b.kat >= 1 && b.pr > 0, p.id + ' brief ' + JSON.stringify(b)); });
  const b = Z.brief(P.find((p) => /Bağ evi/.test(p.ad)));
  assert.deepEqual([b.a, b.t, b.k, b.kat, b.pr], [900, .1, .15, 1, 90]);
});

/* kolaylık ölçüsü: doğru cevap tek başına en uzun seçenek mi? */
const enUzun = (c, dogru) => { const L = c.map((x) => x[0].length), m = Math.max(...L); return L.filter((x) => x === m).length === 1 && c[dogru][0].length === m; };
t('A1 eski jüride doğru cevap çoğunlukla tek başına en uzundu; normal ve sert jüride bu ipucu yarıdan aza iner', () => {
  let eski = 0, yeni = 0, n = 0;
  P.forEach((p) => p.s.forEach((q) => {
    n++; if (enUzun(q.c, 0)) eski++;
    const z = Z.zorla(p, q, 'normal'); if (enUzun(z.c, z.c.findIndex((x) => x[3] === 'dogru'))) yeni++;
  }));
  assert.ok(eski / n > .8, 'eski oran ' + (eski / n).toFixed(2));
  assert.ok(yeni / n < .5, 'yeni oran ' + (yeni / n).toFixed(2) + ' (eski ' + (eski / n).toFixed(2) + ')');
});
t('A2 her metin sorusu 4 seçenek, tek doğru (3 puan), seçenekler birbirinden farklı', () => {
  P.forEach((p) => p.s.forEach((q) => ['normal', 'sert'].forEach((sev) => {
    const z = Z.zorla(p, q, sev);
    assert.equal(z.c.length, 4, p.id + ' ' + q.olc);
    assert.equal(z.c.filter((x) => x[1] === 3).length, 1);
    assert.equal(new Set(z.c.map((x) => x[0])).size, 4, p.id + ' ' + q.olc + ' yinelenen seçenek');
    z.c.forEach((x) => assert.ok(x[0].length > 10 && x[2] && x[2].length > 10, 'geri bildirim eksik: ' + x[0]));
  })));
});
t('A3 program adı cevabı ele vermez: doğru seçenek kendi yapı adıyla başlamaz ("Proje, …")', () => {
  P.forEach((p) => p.s.forEach((q) => {
    const z = Z.zorla(p, q, 'normal'), ilk = (s) => s.split(',')[0];
    z.c.filter((x) => x[3] === 'dogru').forEach((x) => {
      const bas = ilk(x[0]).toLocaleLowerCase('tr');
      if (bas.split(' ').length <= 3 && x[0].indexOf(',') > 0) assert.ok(!(p.ad.toLocaleLowerCase('tr').indexOf(bas.slice(0, 4)) >= 0 && bas !== 'proje'), p.id + ': ' + x[0]);
    });
  }));
  /* içerik öznesi korunur */
  const q = { kim: 1, olc: 'struktur', soru: 's', c: [['Betonarme çerçeve, aks 6,0 m; düşey dolaşım için iki asansör.', 3, 'iyi'], ['orta', 1, 'o'], ['zayif', 0, 'z']] };
  assert.match(Z.zorla(P[0], q, 'normal').c[0][0], /^Betonarme çerçeve, aks 6,0 m/);
});
t('A4 yakın ama hatalı cevap tek olguyu bozar: yön, kapı yönü, eşik, oran, aks', () => {
  assert.deepEqual(Z.boz('Kuzey cephe tam cam, güney cephe kapalı.')[0], 'Güney cephe tam cam, kuzey cephe kapalı.');
  assert.equal(Z.boz('Batı cephesine düşey kanat.')[0], 'Doğu cephesine düşey kanat.');
  assert.equal(Z.boz('Derslik kapıları dışa açılır; engelsiz.')[0], 'Derslik kapıları içe açılır; engelsiz.');
  assert.equal(Z.boz('Giriş eşiksiz.')[0], 'Giriş tek basamaklı.');
  assert.equal(Z.boz('Kiriş yüksekliği açıklığın 1/12’si.')[0], 'Kiriş yüksekliği açıklığın 1/36’si.');
  assert.equal(Z.boz('Betonarme çerçeve, aks 6,0 m.')[0], 'Betonarme çerçeve, aks 15,6 m.');
  assert.equal(Z.boz('Asansörle düşey dolaşım.'), null, 'gölgeleme dışı yatay/düşey bozulmaz');
});
t('A5 yakın ama hatalı: normalde 1 puan, sertte 0', () => {
  const q = { kim: 2, olc: 'baglam', soru: 's', c: [['Proje, güney cephesinde derin saçakla yaz güneşini kesiyor ve kışın ışığı alıyor.', 3, 'iyi'], ['orta cevap', 1, 'o'], ['zayıf', 0, 'z']] };
  const p = P.find((x) => x.sv === 2);
  assert.equal(Z.zorla(p, q, 'normal').c.find((x) => x[3] === 'yakin')[1], 1);
  assert.equal(Z.zorla(p, q, 'sert').c.find((x) => x[3] === 'yakin')[1], 0);
});
t('A6 tuzak önce aynı yapı ailesinden gelir ve kaynağını geri bildirimde söyler', () => {
  const p = P.find((x) => /^eğitim/.test(x.tur)), q = p.s[0];
  let ayni = 0;
  for (let i = 0; i < 30; i++) { const z = Z.tuzak(p, q, q.c[0][0].length); const kaynak = P.find((o) => z[1].indexOf('(' + o.ad + ')') >= 0); assert.ok(kaynak && kaynak !== p); if (/^eğitim/.test(kaynak.tur)) ayni++; }
  assert.equal(ayni, 30);
});

t('A7 hesap: TAKS/KAKS doğru sayılar, tek doğru, farklı seçenekler (her proje)', () => {
  P.forEach((p) => {
    const b = Z.brief(p), q = Z.HESAP.taks(p, b), d = q.c.find((x) => x[1] === 3)[0];
    assert.equal(q.c.filter((x) => x[1] === 3).length, 1); assert.equal(new Set(q.c.map((x) => x[0])).size, 4, p.id + ' dört farklı seçenek');
    const m = /Taban ([\d.]+) m², toplam ([\d.]+) m²/.exec(d);
    assert.equal(sayi(m[1]), Math.round(b.a * b.t)); assert.equal(sayi(m[2]), Math.round(b.a * b.k));
  });
});
t('A8 hesap: emsal kat sayısı = KAKS ÷ TAKS yukarı yuvarlanır; otopark yukarı yuvarlanır', () => {
  P.forEach((p) => {
    const b = Z.brief(p), q = Z.HESAP.emsal(p, b), d = q.c.find((x) => x[1] === 3)[0];
    assert.equal(parseInt(d, 10), Math.max(1, Math.ceil(b.k / b.t - 1e-9)), p.id);
    assert.equal(new Set(q.c.map((x) => x[0])).size, q.c.length);
    const o = Z.HESAP.otopark(p, b); assert.equal(o.c.filter((x) => x[1] === 3).length, 1); assert.equal(new Set(o.c.map((x) => x[0])).size, 4, p.id + ' otopark');
    Z.hesaplar(p, b).forEach((h) => assert.equal(new Set(h.c.map((x) => x[0])).size, 4, p.id + ' ' + h.id + ' dört farklı seçenek'));
  });
});
t('A9 hesap: merdivende 2r + b = 63 tutar, yanlış seçeneklerin b değeri doğrudan en az 1 cm uzak (200 deneme)', () => {
  for (let i = 0; i < 200; i++) {
    const q = Z.HESAP.merdiven(), m = /Kat yüksekliği (\d+) cm, (\d+) rıht/.exec(q.soru), H = +m[1], n = +m[2];
    const d = q.c.find((x) => x[1] === 3)[0], r = sayi(/r ≈ ([\d,]+)/.exec(d)[1]), bb = sayi(/b ≈ ([\d,]+)/.exec(d)[1]);
    assert.ok(Math.abs(r - H / n) < .06); assert.ok(Math.abs(2 * r + bb - 63) < .2, d);
    assert.ok(r >= 16 && r <= 19, 'rıht konfor aralığında: ' + r);
    q.c.filter((x) => x[1] !== 3).forEach((x) => { const b2 = sayi(/b ≈ ([\d,]+)/.exec(x[0])[1]), r2 = sayi(/r ≈ ([\d,]+)/.exec(x[0])[1]); assert.ok(Math.abs(b2 - bb) >= 1 || Math.abs(r2 - r) >= .5, 'çok yakın: ' + x[0] + ' / ' + d); });
  }
});
t('A10 hesap: kaçış ve gabari doğru; varsayım soru metninde yazılı (yasal değer iddiası yok)', () => {
  for (let i = 0; i < 200; i++) {
    const k = Z.HESAP.kacis(), m = /kapısına (\d+) m, .* merdivene (\d+) m/.exec(k.soru), top = +m[1] + +m[2], d = k.c.find((x) => x[1] === 3)[0];
    assert.match(k.soru, /Bu soru için varsayım/); assert.ok(d.indexOf(String(top)) >= 0); assert.equal(/Uygun değil/.test(d), top > 30);
    const g = Z.HESAP.gabari(), w = +/Yol (\d+) m/.exec(g.soru)[1], hk = sayi(/kat yüksekliği ([\d,]+) m/.exec(g.soru)[1]);
    assert.match(g.soru, /Bu soru için plan notu/); assert.equal(parseInt(g.c.find((x) => x[1] === 3)[0], 10), Math.floor((1.5 * w + 5) / hk + 1e-9));
    assert.equal(new Set(g.c.map((x) => x[0])).size, g.c.length);
  }
});
t('A11 plan kritiği: her senaryoda hata çizilir, temiz planda yoktur; hata bölgesi çizim alanının içinde', () => {
  const ISARET = { kapi60: />60</, pencere: null, kolon: /pk-kol/, dar: /4,80 × 2,10/, ice: null, koridor: /0,90 m/, ewc: /1,20 × 1,50/, tek: null, girisIce: null };
  const temel = { konut: Z.planCiz({ tip: 'konut', id: '-', h: [0, 0, 1, 1] }), kamu: Z.planCiz({ tip: 'kamu', id: '-', h: [0, 0, 1, 1] }) };
  Z.KRITIK.forEach((k) => {
    const s = Z.planCiz(k); assert.notEqual(s, temel[k.tip].replace('<rect x="0" y="0" width="1" height="1"', ''), k.id);
    if (ISARET[k.id]) { assert.match(s, ISARET[k.id], k.id); assert.doesNotMatch(temel[k.tip], ISARET[k.id], 'temiz planda ' + k.id + ' işareti var'); }
    assert.ok(k.h[0] >= 0 && k.h[1] >= 0 && k.h[0] + k.h[2] <= 660 && k.h[1] + k.h[3] <= 420, k.id + ' bölge');
    assert.ok(k.n.length > 40, k.id + ' açıklama');
  });
  const say = (s, re) => (s.match(re) || []).length;
  assert.equal(say(Z.planCiz(Z.KRITIK.find((k) => k.id === 'pencere')), /pk-pb/g), say(temel.konut, /pk-pb/g) - 1, 'penceresiz oda');
  assert.equal(say(Z.planCiz(Z.KRITIK.find((k) => k.id === 'tek')), /pk-bos/g), say(temel.kamu, /pk-bos/g) - 1, 'tek çıkış');
  assert.notEqual(Z.planCiz(Z.KRITIK.find((k) => k.id === 'ice')), temel.kamu, 'içe açılan kapı');
});
t('A12 soru seti: 8 soru (kavram, işlev, hesap, strüktür, plan, bağlam, hesap, yönetmelik); ağırlıklar 100', () => {
  P.forEach((p) => {
    const s = Z.soruSeti(p, 'normal');
    assert.equal(JSON.stringify(s.map((q) => q.olc)), JSON.stringify(['kavram', 'fonksiyon', 'hesap', 'struktur', 'kritik', 'baglam', 'hesap', 'yonetmelik']), p.id);
    assert.notEqual(s[2].id, s[6].id, 'iki hesap farklı türde');
  });
  assert.equal(Z.OLC.reduce((a, o) => a + o[2], 0), 100);
  assert.equal(Z.SEV.normal.gec + '/' + Z.SEV.sert.gec, '70/80');
  assert.ok(Z.SEV.sert.sure.metin < Z.SEV.normal.sure.metin && Z.SEV.sert.sure.hesap < Z.SEV.normal.sure.hesap && Z.SEV.sert.sure.kritik < Z.SEV.normal.sure.kritik);
});
t('A13 sert jüri takip sorusu: tek doğru 2 puan, ötekiler 0; metin ve hesap için', () => {
  const p = P[5];
  Z.soruSeti(p, 'sert').filter((q) => q.tur !== 'kritik').forEach((q) => {
    const tq = Z.takip(p, q);
    assert.equal(tq.c.filter((x) => x[1] === 2).length, 1); assert.ok(tq.c.length >= 3, q.olc + ' ' + tq.c.length); assert.ok(tq.c.every((x) => x[1] === 2 || x[1] === 0));
  });
});

/* --- B: statik --- */
t('B1 atolye/index.html juri-zor.js\'i juri-proje.js\'ten sonra yükler', () => {
  const h = read('cad/atolye/index.html'), a = h.indexOf('juri-proje.js'), b = h.indexOf('juri-zor.js');
  assert.ok(a > 0 && b > a);
});
t('B2 sert jüri sonucu bulutta birleşir (en iyisi), kampanya sayımına karışmaz', () => {
  assert.match(read('cad/atolye/atolye-bulut.js'), /juriSert: maksAnah/);
  const z = read('cad/atolye/juri-zor.js');
  assert.match(z, /A\.ls\.set\('juriSert'/); assert.doesNotMatch(z, /K\.juri\[p\.id \+/, 'sert puanı K.juri içine ikinci anahtar olarak yazılmaz');
});
t('B3 3B vitrin: üç örnek proje CAD\'de ?ornek=…&3b=1 ile açılır, CAD bu adları tanır', () => {
  const z = read('cad/atolye/juri-zor.js'), c = read('cad/cad-3b.js');
  ['studyo', 'konut', 'kutuphane'].forEach((o) => { assert.ok(z.indexOf('../index.html?ornek=' + o + '&amp;3b=1') > 0, o); assert.match(c, new RegExp("\\b" + o + ": \\{ ad: 'Örnek proje")); });
});
t('B4 seçenek düğmeleri data-git kullanmaz (Atölye gezinmesiyle çakışır)', () => {
  assert.doesNotMatch(read('cad/atolye/juri-zor.js'), /data-git[ >"]/);
});

console.log('\n' + gec + ' geçti, ' + kal + ' kaldı');
if (kal) process.exitCode = 1;
