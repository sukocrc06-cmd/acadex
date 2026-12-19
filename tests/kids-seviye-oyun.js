/* ==========================================================================
   ACADEX — ACADEX KIDS MADALYA SEVİYESİ OYUNLARI (tests/kids-seviye-oyun.js), 19.12.2026

   NEDEN VAR: Bronz, Gümüş ve Altın'da Balon ve Hafıza birebir aynı oyundu (yalnız
   seçenek/tur sayısı değişiyordu). Artık:
     - Balon Gümüş: balonlar gezinir (ko-balon-L2), yönerge yazısı gizli (yalnız dinleme)
     - Balon Altın: her turda iki balon sırayla istenir, ilki patlayınca kalanlar karışır
     - Hafıza Gümüş: her bulunan çiftten sonra kapalı kartlar yer değiştirir
     - Hafıza Altın: ayrıca çiftin ikinci kartı ses kartıdır (dinleyip eşleştir)
   Oyunlar küçük bir sahte DOM'la gerçekten oynatılır.
   Çalıştırma:  node tests/kids-seviye-oyun.js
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

/* --- küçük sahte DOM: yalnız oyunların kullandığı kadar --- */
function El(attrs) { this.attrs = attrs || {}; this.children = []; this.parent = null; this.cls = new Set((this.attrs.class || '').split(/\s+/).filter(Boolean)); this.dinle = {}; this._html = ''; }
El.prototype = {
  get classList() { const s = this.cls; return { add: (c) => s.add(c), remove: (c) => s.delete(c), contains: (c) => s.has(c) }; },
  getAttribute(k) { return this.attrs[k]; },
  addEventListener(t, f) { this.dinle[t] = f; },
  appendChild(c) { if (c.parent) c.parent.children.splice(c.parent.children.indexOf(c), 1); c.parent = this; this.children.push(c); return c; },
  remove() { if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; },
  closest(sec) { const k = sec.match(/\[([\w-]+)\]/)[1]; let e = this; while (e) { if (k in e.attrs) return e; e = e.parent; } return null; },
  get offsetWidth() { return 1; },
  get innerHTML() { return this._html; },
  set innerHTML(h) { this._html = h; this.children = []; ayristir(h, this); },
  set textContent(t) { this._html = t; },
  get tumu() { const l = []; const g = (e) => e.children.forEach((c) => { l.push(c); g(c); }); g(this); return l; },
  querySelector(sec) { return this.querySelectorAll(sec)[0] || null; },
  querySelectorAll(sec) {
    const m = sec.match(/^(\.[\w-]+)?(?:\[([\w-]+)\])?((?::not\(\.[\w-]+\))*)$/);
    const sinif = m[1] && m[1].slice(1), attr = m[2], degil = (m[3].match(/\.[\w-]+/g) || []).map((x) => x.slice(1));
    return this.tumu.filter((e) => (!sinif || e.cls.has(sinif)) && (!attr || attr in e.attrs) && degil.every((d) => !e.cls.has(d)));
  },
};
/* yalnız button/div/p/span etiketlerini (öznitelikleriyle) ağaca çevirir; svg içi önemsiz */
function ayristir(h, kok) {
  const re = /<(\/?)(div|p|span|button|b)\b([^>]*)>/g; let m, yigin = [kok];
  while ((m = re.exec(h))) {
    if (m[1]) { if (yigin.length > 1) yigin.pop(); continue; }
    const at = {}; m[3].replace(/([\w-]+)(?:="([^"]*)")?/g, (x, k, v) => { at[k] = v === undefined ? '' : v; });
    const e = new El(at); yigin[yigin.length - 1].appendChild(e); yigin.push(e);
  }
}

const yukle = () => {
  const W = { document: {}, addEventListener() {}, matchMedia: () => ({ matches: false }) };
  W.KIDS_SES = { soyle: () => Promise.resolve(), fx() {}, sus() {} };
  W.window = W;
  const zaman = [];
  const ctx = vm.createContext({ window: W, localStorage: { getItem: () => null, setItem() {} }, console, setTimeout: (f) => zaman.push(f) });
  for (const f of ['kids-ciz.js', 'kids-resim.js', 'kids-resim2.js', 'kids-resim3.js', 'kids-veri.js', 'kids-konu.js', 'kids-temalar.js', 'kids-temalar2.js', 'kids-temalar3.js', 'kids-odul.js', 'kids-oyun.js', 'kids-oyun2.js', 'kids-park.js']) vm.runInContext(read('kids/assets/' + f), ctx, { filename: f });
  W.akit = async () => { for (let d = 0; d < 50; d++) { for (let m = 0; m < 4; m++) await Promise.resolve(); if (!zaman.length) break; const l = zaman.splice(0); l.forEach((f) => f()); await Promise.resolve(); await Promise.resolve(); } };
  return W;
};
const W = yukle(), O = W.KIDS_OYUN, V = W.KIDS_VERI, OD = W.KIDS_ODUL;
const bant = (L) => ({ ...OD.bantSeviye(V.BANT[Object.keys(V.BANT).find((b) => V.BANT[b].yazi)], L) });
const renkler = V.RENK || V.RENKLER || W.KIDS_KONU.al('colours').ogeler(bant(1));
const tikla = (alan, el) => alan.dinle.click({ target: el });

async function balonOyna(L) {
  const kok = new El(), sonuc = { soru: 0, bitti: null, dogru: 0 };
  const b = bant(L);
  O.balon(kok, { renkler, bant: b, bitti: (y) => { sonuc.bitti = y; }, dogru: () => sonuc.dogru++ });
  const alan = kok.querySelector('[data-ko-alan]'), kokDiv = kok.children[0];
  sonuc.sinif = [...kokDiv.cls]; sonuc.yaziGizli = kok.querySelector('[data-ko-soz]').cls.has('ko-gizli'); sonuc.etiket = kok.querySelector('.ko-sv');
  sonuc.ilkSecenek = alan.querySelectorAll('[data-ko-renk]').length;
  /* her seferinde sorulan rengi sözden bul ve patlat */
  for (let adim = 0; adim < 80 && !sonuc.bitti; adim++) {
    const soz = kok.querySelector('[data-ko-soz]').innerHTML, hedef = renkler.find((r) => new RegExp('>' + r.en + '<').test(soz));
    const btn = alan.querySelectorAll('[data-ko-renk]').find((x) => x.attrs['data-ko-renk'] === hedef.id && !x.cls.has('ko-pat'));
    assert.ok(btn, 'istenen balon ekranda olmalı: ' + hedef.en);
    tikla(alan, btn); sonuc.soru++;
    await W.akit();
    if (alan.querySelectorAll('.ko-pat').length && !sonuc.bitti) sonuc.ikinci = (sonuc.ikinci || 0) + 1;
  }
  return sonuc;
}

test('Balon Bronz: klasik oyun, etiket yok, yazı görünür, turda bir balon', async () => {
  const s = await balonOyna(1);
  assert.ok(s.sinif.includes('ko-balon-L1')); assert.equal(s.etiket, null); assert.equal(s.yaziGizli, false);
  assert.ok(s.bitti >= 1); assert.equal(s.ikinci || 0, 0, 'Bronz turda tek balon');
});
test('Balon Gümüş: balonlar gezinir, yönerge yalnız sesli (yazı gizli)', async () => {
  const s = await balonOyna(2);
  assert.ok(s.sinif.includes('ko-balon-L2')); assert.ok(s.etiket && s.etiket.cls.has('ko-sv2')); assert.equal(s.yaziGizli, true);
  assert.ok(s.bitti >= 1);
  assert.match(read('kids/assets/kids.css'), /\.ko-balon-L2 \.ko-b,\.ko-balon-L3 \.ko-b\{animation:koSuz[^}]*koGez/);
});
test('Balon Altın: her turda iki balon sırayla, ikinciden önce kalanlar karışır', async () => {
  const s = await balonOyna(3);
  assert.ok(s.sinif.includes('ko-balon-L3')); assert.ok(s.etiket && s.etiket.cls.has('ko-sv3'));
  assert.ok(s.ikinci >= 3, 'turların ikinci balonu aynı ekranda istenmeli');
  assert.equal(s.dogru, s.soru); assert.ok(s.bitti >= 1);
  assert.match(read('kids/assets/kids-oyun.js'), /if \(sira\.length\) \{ hedef = sira\.shift\(\); setTimeout\(function \(\) \{ if \(bitti\) return; karistir\(\);/);
});

async function hafizaOyna(L) {
  const kok = new El(), s = { bitti: null, sesKart: 0, karisma: 0 };
  O.hafiza(kok, { renkler, bant: bant(L), bitti: (y) => { s.bitti = y; } });
  const alan = kok.querySelector('[data-ko-alan]');
  s.sinif = [...kok.children[0].cls]; s.etiket = kok.querySelector('.ko-sv');
  s.sesKart = alan.querySelectorAll('.ko-kart-ses').length;
  const kartlar = () => alan.children.filter((c) => !c.cls.has('ko-bulundu'));
  /* kartın çiftini kimlik sırasından bul: oyun kartları karıştırınca DOM sırası değişir */
  const sira = () => alan.children.map((c) => c.attrs['data-ko-i']).join(',');
  for (let adim = 0; adim < 200 && !s.bitti; adim++) {
    const kalan = kartlar(), x = kalan[0];
    for (const y of kalan.slice(1)) {
      const once = sira();
      tikla(alan, x); tikla(alan, y); await W.akit();
      if (x.cls.has('ko-bulundu')) { if (!s.bitti && sira() !== once) s.karisma++; break; }
    }
  }
  return s;
}
test('Hafıza Bronz: kartlar karışmaz, ses kartı yok', async () => {
  const s = await hafizaOyna(1);
  assert.equal(s.etiket, null); assert.equal(s.sesKart, 0); assert.equal(s.karisma, 0); assert.ok(s.bitti >= 1);
});
test('Hafıza Gümüş: her bulunan çiftten sonra kapalı kartlar yer değiştirir', async () => {
  const s = await hafizaOyna(2);
  assert.ok(s.etiket && s.etiket.cls.has('ko-sv2')); assert.equal(s.sesKart, 0);
  assert.ok(s.karisma >= 2, 'kartlar karışmalı: ' + s.karisma); assert.ok(s.bitti >= 1);
});
test('Hafıza Altın: çiftin ikinci kartı ses kartı, kartlar yine karışır', async () => {
  const s = await hafizaOyna(3);
  assert.ok(s.etiket && s.etiket.cls.has('ko-sv3'));
  assert.ok(s.sesKart >= 4, 'her çiftte bir ses kartı'); assert.ok(s.karisma >= 2); assert.ok(s.bitti >= 1);
});

test('Boyama: her renk paletinde Bronz, Gümüş ve Altın ayrı resim boyar (en az 4 görev)', () => {
  const K = W.KIDS_KONU, svg = (n) => W.KIDS_CIZ.boyamaResmi(n);
  for (const b of Object.keys(V.BANT)) {
    const n = K.paketSayisi('colours', { ...OD.bantSeviye(V.BANT[b], 1) });
    for (let p = 0; p < n; p++) {
      const resim = [1, 2, 3].map((L) => { const t = { ...OD.bantSeviye(V.BANT[b], L), paket: p }, l = K.al('colours').ogeler(t), B = O.boyaSec(l, t.seviye);
        assert.ok(B.gorev.length >= 4, b + ' L' + L + ' p' + p);
        for (const g of B.gorev) assert.match(svg(B.resim), new RegExp('data-parca="' + g[0] + '"'));
        return B.resim; });
      assert.equal(new Set(resim).size, 3, b + ' paket ' + p + ': ' + resim);
    }
  }
});
test('İzle/Şarkı/Dokun madalyaya göre değişir; Altın\'da İzle yok', () => {
  const app = read('kids/assets/kids-app.js'), an = read('kids/assets/kids-anlat.js'), css = read('kids/assets/kids.css');
  assert.match(app, /return \(\(S\.seviye \|\| 1\) >= 3 \? \[\] : \[\{ id: 'izle'/);
  assert.match(an, /var golge = \(o\.bant\.seviye \|\| 1\) >= 2; sk\.classList\.toggle\('kn-golge', golge\);/);
  assert.match(an, /function yaz\(\) \{ sk\.classList\.remove\('kn-golge'\);/);
  assert.match(app, /if \(\(S\.seviye \|\| 1\) >= 2\) kok\.classList\.add\('ka-sarki-bos', 'ka-sarki-L' \+ S\.seviye\);/);
  assert.match(app, /bul = L >= 2, sira = bul \? OYUN\.kar\(rs\)/);
  assert.match(css, /\.kn-golge \.kn-oge \.kn-resim\{filter:brightness\(0\)/);
  assert.match(css, /\.ka-sarki-bos:not\(\.ka-sarki-acik\) \.ka-soz-renk:not\(\.ka-yanan\)\{color:transparent/);
});
test('Kaldığı yerden devam: durak başında yazılır, madalya bitince silinir, pencerede devam ve baştan başlat', () => {
  const app = read('kids/assets/kids-app.js');
  assert.match(app, /var d = S\.duraklar\[n\];\n    devamYaz\(kid, n, d\);/);
  assert.match(app, /devamSil\(kid, S\.seviye \|\| 1\);\n    if \(\(V\.konuBul\(kid\) \|\| \{\}\)\.sinifSeti\) return setBitti\(kid\);/);
  assert.match(app, /if \(dv\) return devamBasla\(kid, L, dv\);/);
  assert.match(app, /data-bastan/);
  /* devamBasla durağı kimliğiyle bulur (Altın'da İzle olmadığı için sıra kayabilir) */
  assert.match(app, /n = ds\.map\(function \(x\) \{ return x\.id; \}\)\.indexOf\(dv\.id\)/);
});
test('Konudayken geri/ev düğmesi gezegenin madalya penceresine döner', () => {
  const app = read('kids/assets/kids-app.js');
  assert.match(app, /\[data-eve\]'\)\.addEventListener\('click', function \(\) \{ SES\.fx\('dokun'\); pencereyeDon\(kid\); \}\);/);
  assert.match(app, /function pencereyeDon\(kid\) \{[\s\S]{0,300}adaSec\(kid, true\)/);
  assert.match(app, /if \(!zorla && sv < 1 && np === 1/);
});

test('Tarayıcı geri tuşu uygulama içinde bir önceki ekrana döner (girişe atmaz)', () => {
  const app = read('kids/assets/kids-app.js');
  assert.match(app, /history\.pushState\(\{ kidsGeri: 1 \}, '', location\.href\); tampon = true;/);
  assert.match(app, /W\.addEventListener\('popstate', function \(\) \{\n      if \(!tampon\) return; tampon = false;/);
  assert.match(app, /if \(geriBas\(\)\) tamponKur\(\); else history\.back\(\);/);
  /* sıra: açık pencere → görünür geri düğmesi (konuda data-eve = madalya penceresi) → konu sonu → harita */
  assert.match(app, /if \(orts\.length\) \{[^\n]*\n    var b = gorunurIlk\('\[data-eve\], \[data-kgeri\], \[data-kraf\], \[data-p3geri\], \[data-geri\]'\);[^\n]*\n    var g = app\.dataset\.gorunum;\n    if \(g === 'konu' && S\.konu && S\.ogr\) \{ pencereyeDon\(S\.konu\); return true; \}/);
  assert.match(app, /if \(uykuAcik\) return true;/, 'ekran süresi kilidi geri tuşuyla aşılmaz');
  assert.match(app, /geriKur\(\); tamponKur\(\);/);
});

summary();
