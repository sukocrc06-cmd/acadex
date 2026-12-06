/* ==========================================================================
   ACADEX MEDLAB — DENTİS LAB (tests/dentis-lab.js), 04.12.2026
   Diş hekimliği lab'ı (labs/dentis/). Denetlenenler:
     - veri bütünlüğü: FDI numarası, tepsi/Spaulding/vaka anahtarları gerçek alete ve tepsiye gider,
       soru biçimi (5 şık, doğru sırası), her DUS dersinde en az 6 soru
     - sentetik radyografi: her filmin her bulgusunun film üstünde bir sıcak noktası var (bul oyunu çözülebilir)
     - ürün kuralları: öğretmen/ödev yok; kütüphane yalnız bağlantı verir (https, noopener), kitap metni yok
     - MedLab bağlantısı: lab kaydı, kart, Acadia adı, test paneli sayfası
     - (Chrome varsa) her sekme ve alt bölüm hatasız açılır, temel akışlar puan yazar
   Calistirma:  node tests/dentis-lab.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const cp = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();
const D = (f) => 'labs/dentis/' + f;

/* veri: dn-veri.js + dn-soru2.js (tarayıcıdaki sırayla) */
const V = require(path.join(ROOT, D('dn-veri.js')));
vm.runInNewContext(read(D('dn-soru2.js')), { window: { AXDENTIS: V } });

/* modüller DOM'a yüklemede dokunmaz: saf yardımcılar için küçük bir sahte DN yeter */
const yukle = () => {
  const X = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const win = { AXDENTIS: V, DN: { st: {}, core: { V, X, RM: true, shuffle: (a) => a.slice(), seviye: () => 'dt', ilerleme: () => ({}), kaydet: () => 0 } } };
  const ctx = vm.createContext({ window: win, performance: { now: () => 0 }, requestAnimationFrame: () => 0 });
  ['dn-anatomi.js', 'dn-vaka.js'].forEach((f) => vm.runInContext(read(D(f)), ctx));
  return win.DN;
};

test('FDI: 32 daimi + 20 süt numarası çözülür, ad ve yan doğru', () => {
  let n = 0;
  for (const q of [1, 2, 3, 4]) for (let d = 1; d <= 8; d++) { const f = V.fdi(+(q + '' + d)); assert.ok(f && !f.sut && V.TIP[f.k], 'daimi ' + q + d); n++; }
  for (const q of [5, 6, 7, 8]) for (let d = 1; d <= 5; d++) { const f = V.fdi(+(q + '' + d)); assert.ok(f && f.sut && V.SUT[f.k], 'süt ' + q + d); n++; }
  assert.equal(n, 52);
  assert.equal(V.fdi(19), null); assert.equal(V.fdi(56), null); assert.equal(V.fdi(90), null);
  assert.equal(V.fdi(36).yan, 'sol'); assert.equal(V.fdi(46).yan, 'sağ'); assert.equal(V.fdi(11).yan, 'sağ');
  assert.match(V.disAd(36), /alt birinci molar/i); assert.match(V.disAd(13), /üst kanin/i);
  for (const k of Object.keys(V.TIP)) assert.ok(V.SURME_YAS[k] > 0, 'sürme yaşı ' + k);
  for (const k of Object.keys(V.SUT)) { const y = V.SUT_YAS[k]; assert.ok(y && y[0] < y[1], 'süt yaşı ' + k); }
});

test('asistan verisi: tepsi, Spaulding, dört el ve hasta anahtarları gerçek kayda gider', () => {
  const alet = new Set(V.ALET.map((a) => a.k)); assert.equal(alet.size, V.ALET.length, 'alet anahtarı tekil');
  for (const t of V.TEPSI) for (const g of ['g', 'u', 'y']) for (const k of t[g]) assert.ok(alet.has(k), t.k + '.' + g + ' → ' + k);
  for (const t of V.TEPSI) assert.ok(t.g.length >= 3, t.k + ' tepsisi zayıf');
  for (const s of V.SPAULDING) for (const k of s.ornek) assert.ok(alet.has(k), 'Spaulding ' + s.k + ' → ' + k);
  for (const y of ['sag', 'sol']) { const Z = V.DORTEL[y]; for (const b of ['operator', 'statik', 'asistan', 'transfer']) assert.ok(Array.isArray(Z[b]) && Z[b].length === 2, y + '.' + b); }
  const anam = new Set(V.ANAMNEZ.map((a) => a.k));
  for (const h of V.HASTA) { assert.ok(h.dogru.length, h.ad); for (const k of h.dogru) assert.ok(anam.has(k), h.ad + ' → ' + k); }
  for (const a of V.ANAMNEZ) assert.ok(V.ANAMNEZ_IS[a.is], 'anamnez işi ' + a.k);
  for (const m of V.MATERYAL) assert.ok(m.t.k < m.t.c && m.t.c < m.t.s, m.k + ' zaman sırası');
  assert.match(V.UYARI, /örnek/);
});

test('vakalar: tek doğru tanı ve tedavi, tepsi anahtarı geçerli, testlerin durumu bilinen', () => {
  assert.ok(V.VAKA.length >= 8);
  const tepsi = new Set(V.TEPSI.map((t) => t.k));
  for (const v of V.VAKA) {
    assert.equal(v.tani.filter((t) => t[1]).length, 1, v.k + ' tek doğru tanı');
    assert.equal(v.tedavi.filter((t) => t[1]).length, 1, v.k + ' tek doğru tedavi');
    assert.ok(v.soru.length >= 2, v.k + ' en az iki soru');
    for (const t of v.test) assert.ok(['ok', 'orta', 'kotu'].includes(t[2]), v.k + ' test durumu');
    assert.ok(v.asistan === null || tepsi.has(v.asistan), v.k + ' asistan tepsisi');
    assert.ok(v.dis === 0 || V.fdi(v.dis), v.k + ' diş numarası');
  }
  for (const p of V.PROSEDUR) assert.ok(p.adim.length >= 5, p.k + ' adım');
});

test('DUS bankası: biçim doğru, her ders en az 6 soru, sorular tekrarsız', () => {
  const ders = Object.keys(V.DERS), say = {}, gor = new Set();
  for (const s of V.SORU) {
    assert.ok(V.DERS[s[0]], 'ders yok: ' + s[0]);
    assert.equal(s[2].length, 5, s[1] + ' beş şık');
    assert.ok(Number.isInteger(s[3]) && s[3] >= 0 && s[3] < 5, s[1] + ' doğru sırası');
    assert.ok(s[4] && s[4].length > 20, s[1] + ' açıklama');
    assert.equal(new Set(s[2]).size, 5, s[1] + ' şıklar farklı');
    assert.ok(!gor.has(s[1]), 'yinelenen soru: ' + s[1]); gor.add(s[1]);
    say[s[0]] = (say[s[0]] || 0) + 1;
  }
  for (const k of ders) assert.ok((say[k] || 0) >= 6, k + ' dersinde ' + (say[k] || 0) + ' soru');
  assert.equal(ders.filter((k) => V.DERS[k].g === 'temel').length, 8);
  assert.equal(ders.filter((k) => V.DERS[k].g === 'klinik').length, 8);
  /* deneme net kuralı: dört yanlış bir doğruyu götürür */
  assert.match(read(D('dn-dus.js')), /DE\.net = d - y \/ 4/);
});

test('radyografi: her filmin her bulgusu film üstünde bulunabilir', () => {
  const DN = yukle();
  const src = read(D('dn-radyo.js')), m = /var MAP = (\{[^\n]+\});/.exec(src);
  assert.ok(m, 'MAP bulunamadı');
  const MAP = vm.runInNewContext('(' + m[1] + ')');
  for (const f of V.RADYO_FILM) {
    assert.ok(MAP[f.k], 'eşleme yok: ' + f.k);
    const r = DN.rx.sahne(f.tur, f.bul.map((b) => MAP[f.k][b[0]]));
    assert.match(r.svg, /<rect/); const vb = r.vb.split(' ').map(Number);
    for (const b of f.bul) {
      const key = MAP[f.k][b[0]].split('@')[0], y = r.yer[key] || r.yer[b[0]];
      assert.ok(y, f.k + ': sıcak nokta yok → ' + b[0]);
      assert.ok(y[0] > 0 && y[0] < vb[2] && y[1] > 0 && y[1] < vb[3] && y[2] > 5, f.k + '.' + b[0] + ' film dışında: ' + y);
    }
  }
  /* vaka radyografileri de çizilir */
  for (const v of V.VAKA) if (v.rx.tur !== 'yok') assert.ok(DN.rx.sahne(v.rx.tur, v.rx.bulgu).svg.length > 500, v.k);
});

test('kütüphane: yalnız bağlantı, https, yeni sekme ve noopener; lisans ve kim dolu', () => {
  const k = read(D('dn-kutuphane.js'));
  assert.match(k, /target="_blank" rel="noopener noreferrer"/);
  for (const b of V.KITAP) {
    assert.match(b.url, /^https:\/\//, b.k + ' https değil');
    for (const a of ['ad', 'kim', 'lisans', 'ne']) assert.ok(String(b[a]).length > 3, b.k + '.' + a);
    assert.ok(V.RAF[b.raf], b.k + ' rafı');
  }
  assert.match(k, /metnini kopyalamaz/);
});

test('ürün kuralı: öğretmen, ödev ya da "öğretmene ilet" yok', () => {
  const tum = fs.readdirSync(path.join(ROOT, 'labs/dentis')).filter((f) => /\.(js|html)$/.test(f)).map((f) => read(D(f))).join('\n');
  assert.ok(!/öğretmen|ödev|sınıfa ilet|hocaya ilet/i.test(tum), 'öğretmen/ödev özelliği yok');
});

test('MedLab: lab kaydı, kapak kartı, Acadia adı ve test paneli sayfası', () => {
  assert.match(read('js/acadex-medlab.js'), /dentis: \{ t: 'Dentis Lab', src: 'labs\/dentis\/index\.html' \}/);
  const d = read('dashboard.html'); assert.match(d, /data-medlab-open="dentis"/); assert.match(d, /axm-cover-dns/);
  assert.match(read('css/acadex-medlab.css'), /\.axm-cover-dns\{/);
  assert.match(read('js/acadex-medlab-acadia.js'), /dentis: 'Dentis Lab'/);
  assert.match(read('js/acadex-test.js'), /dentis: 'Dentis Lab'/);
  assert.match(read('panel.html'), /'Dentis Lab'/);
  const h = read(D('index.html'));
  const sira = ['dn-veri.js', 'dn-soru2.js', 'dn-app.js', 'dn-klinik.js', 'dn-anatomi.js', 'dn-asistan.js', 'dn-vaka.js', 'dn-radyo.js', 'dn-dus.js', 'dn-kutuphane.js'].map((f) => h.indexOf('src="' + f + '"'));
  assert.ok(sira.every((x, i) => x > 0 && (i === 0 || x > sira[i - 1])), 'betik sırası: ' + sira);
  assert.match(h, /axm-embed/);
});

test('3B ağız verisi: 28 diş tekil FDI, dört çeyrek, çene/diş eti/dil; Z-Anatomy künyesi', () => {
  const w = {}; vm.runInNewContext(read(D('data/dn-agiz.js')), { window: w });
  const A = w.AXDENTIS_AGIZ; assert.match(A.lisans, /Z-Anatomy.*CC BY-SA 4\.0/);
  const fdi = A.parca.filter((p) => p.fdi).map((p) => p.fdi);
  assert.equal(fdi.length, 28); assert.equal(new Set(fdi).size, 28);
  for (const q of [1, 2, 3, 4]) for (let d = 1; d <= 7; d++) assert.ok(fdi.includes(q * 10 + d), 'eksik diş ' + q + d);
  for (const t of ['kemik', 'diseti', 'dil']) assert.ok(A.parca.some((p) => p.t === t), t);
  assert.match(read('tools/dentis-agiz.js'), /labs\/dentis\/data\/dn-agiz\.js/);
});

test('voksel motoru: katmanlar, kanallar, ekskavatör yalnız çürük, kompozit zarfta, ışık 2 mm, eğe taşması, yüzey', () => {
  const w = {}; vm.runInNewContext(read(D('data/dn-agiz.js')), { window: w });
  const VX = require(path.join(ROOT, D('dn-voksel.js')));
  const p36 = w.AXDENTIS_AGIZ.parca.find((p) => p.fdi === 36);
  const T = VX.disKur(p36, { curuk: 'okluzal', derin: 0.6 });
  const c = T.ilk; assert.ok(c[1] > 3000 && c[2] > 10000 && c[3] > 1000 && c[4] > 300, 'katman sayıları ' + JSON.stringify(c));
  assert.ok(c[2] > c[3], 'dentin pulpadan çok'); assert.ok(T.kanallar.length >= 2, 'en az iki kök kanalı');
  for (const k of T.kanallar) assert.ok(k.boy > 3 && k.apeks[1] < T.cej - 4, 'kanal kökte ve uzun');
  /* çürük pulpaya ulaşmıyorsa arada dentin kalır (pulpaya:false) */
  const kom = [1, -1, T.nx, -T.nx, T.nx * T.ny, -T.nx * T.ny];
  for (let i = 0; i < T.mat.length; i++) if (T.mat[i] === 4) for (const k of kom) assert.notEqual(T.mat[i + k], 3, 'çürük pulpaya değiyor');
  /* ekskavatör sağlam dokuya dokunmaz */
  const once = VX.sayim(T); const m = [(T.mn[0] + T.mx[0]) / 2, T.top - 1, (T.mn[2] + T.mx[2]) / 2];
  for (let i = 0; i < 30; i++) VX.kes(T, m, 2.5, 'ekskavator', 0.5);
  const sonra = VX.sayim(T); assert.equal(sonra[1], once[1], 'mine değişmedi'); assert.equal(sonra[2], once[2], 'dentin değişmedi'); assert.ok(sonra[4] < once[4], 'çürük azaldı');
  /* aeratör mineyi keser, olay kaydı */
  let mi = -1; for (let i = 0; i < T.mat.length; i++) if (T.mat[i] === 1 && T.dens[i] === 1) { mi = i; break; } VX.kes(T, VX.merkez(T, mi), 1.2, 'aerator', 3); assert.ok(VX.sayim(T)[1] < once[1], 'aeratör mineyi keser');
  /* kompozit yalnız orijinal diş zarfının içine */
  const disari = [m[0], T.top + 3, m[2]]; assert.equal(VX.ekle(T, disari, 1, VX.KOMP, 5), 0, 'zarf dışına kompozit yok');
  for (let i = 0; i < 40; i++) VX.ekle(T, [m[0], T.top - 1.5, m[2]], 1.6, VX.KOMP, 0.5);
  const r = VX.isikla(T, m, 20); assert.ok(r.sertlesen > 0);
  /* kalın tabaka: 2 mm'den derin kısım sertleşmez */
  const K = VX.disKur(p36, { curuk: 'okluzal', derin: 0.8 }); const m2 = [(K.mn[0] + K.mx[0]) / 2, K.top - 1, (K.mn[2] + K.mx[2]) / 2];
  for (let i = 0; i < K.mat.length; i++) { const q = VX.merkez(K, i); if (K.orij[i] && K.mat[i] !== 3 && q[1] > K.top - 4.5 && Math.hypot(q[0] - m2[0], q[2] - m2[2]) < 2) { K.mat[i] = VX.KOMP; K.dens[i] = 1; } }
  const r2 = VX.isikla(K, m2, 20); assert.ok(r2.kalin > 0, 'kalın tabaka algılandı'); assert.ok(VX.olc(K).kalinTabaka > 0);
  /* eğe: kanal boyunu aşınca taşma */
  const k0 = T.kanallar[0]; assert.ok(VX.ege(T, 0, k0.boy - 0.3, 0.3) > 0); VX.ege(T, 0, k0.boy + 1, 0.3); assert.ok(VX.olc(T).tasma >= 0.8);
  assert.ok(VX.gutaperka(T, 0) > 0);
  const Y = VX.yuzey(T); assert.ok(Y.I.length > 30000 && Y.P.length === Y.C.length);
  for (let i = 0; i < Y.I.length; i++) assert.ok(Y.I[i] < Y.P.length / 3);
});

test('çürük türleri ve kaplama: dört tür doğru yüzde, pulpaya değmez; asit/bond kaplaması ve pulpaya uzaklık', () => {
  const w = {}; vm.runInNewContext(read(D('data/dn-agiz.js')), { window: w });
  const VX = require(path.join(ROOT, D('dn-voksel.js')));
  const p36 = w.AXDENTIS_AGIZ.parca.find((p) => p.fdi === 36);
  const ort = (T) => { const s = [0, 0, 0]; let n = 0; for (let i = 0; i < T.mat.length; i++) if (T.mat[i] === 4) { const q = VX.merkez(T, i); s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; n++; } return { n, c: s.map((v) => v / Math.max(1, n)) }; };
  const kom = (T) => [1, -1, T.nx, -T.nx, T.nx * T.ny, -T.nx * T.ny];
  const sonuc = {};
  for (const tur of ['okluzal', 'okluzal-distal', 'okluzal-mezial', 'bukkal']) {
    for (const ayna of [false, true]) {
      const T = VX.disKur(p36, { curuk: tur, derin: 0.85, ayna }); const o = ort(T); assert.ok(o.n > 150, tur + ' çürük var (' + o.n + ')');
      for (let i = 0; i < T.mat.length; i++) if (T.mat[i] === 4) for (const k of kom(T)) assert.notEqual(T.mat[i + k], 3, tur + ' çürük pulpaya değiyor');
      sonuc[tur + (ayna ? '-a' : '')] = { c: o.c, cx: (T.mn[0] + T.mx[0]) / 2, cz: (T.mn[2] + T.mx[2]) / 2, top: T.top, cej: T.cej };
    }
  }
  /* distal = -z, mezial = +z; bukkal 36'da +x, aynalı 46'da -x ve boyuna yakın */
  assert.ok(sonuc['okluzal-distal'].c[2] < sonuc.okluzal.c[2] - 0.3, 'distal çürük arkada');
  assert.ok(sonuc['okluzal-mezial'].c[2] > sonuc.okluzal.c[2] + 0.3, 'mezial çürük önde');
  assert.ok(sonuc.bukkal.c[0] > sonuc.bukkal.cx + 1, 'bukkal çürük 36\'da +x');
  assert.ok(sonuc['bukkal-a'].c[0] < sonuc['bukkal-a'].cx - 1, 'bukkal çürük 46\'da -x');
  assert.ok(sonuc.bukkal.c[1] < sonuc.okluzal.c[1] - 1.5, 'bukkal çürük boyunda');
  /* kaplama: kavite açılmadan yalnızKavite hiçbir şey kaplamaz; açılınca asit → yıkama → bond */
  const T = VX.disKur(p36, { curuk: 'okluzal', derin: 0.5 }), m = [(T.mn[0] + T.mx[0]) / 2, T.top - 1, (T.mn[2] + T.mx[2]) / 2];
  assert.equal(VX.kapla(T, m, 2, 1, true), 0, 'kesilmemiş dişte kavite duvarı yok');
  for (let i = 0; i < T.mat.length; i++) if (T.mat[i] === 4) VX.kes(T, VX.merkez(T, i), 0.6, 'mikromotor', 1);
  const dv = VX.kaviteDuvar(T); assert.ok(dv > 50, 'kavite duvarı ' + dv);
  for (let i = 0; i < T.mat.length; i++) if (T.mat[i] && T.dens[i] > 0.5) VX.kapla(T, VX.merkez(T, i), 0.2, 1, true);
  const asit = VX.kaplaSay(T, 1); assert.ok(asit >= dv * 0.9 && asit <= dv, 'asit duvarı kaplar ' + asit + '/' + dv);
  VX.kaplaDegis(T, 1, 2); assert.equal(VX.kaplaSay(T, 1), 0); assert.equal(VX.kaplaSay(T, 2), asit, 'yıkama: asit → pürüzlü');
  const Y = VX.yuzey(T); assert.ok(Y.C.length === Y.P.length);
  /* pulpaya uzaklık: pulpa içinde ~0, dış mine yüzeyinde uzak */
  let pi = -1; for (let i = 0; i < T.mat.length; i++) if (T.mat[i] === 3) { pi = i; break; }
  assert.ok(VX.pulpaYakin(T, VX.merkez(T, pi)) < 0.5, 'pulpada uzaklık 0'); assert.ok(VX.pulpaYakin(T, [m[0], T.top - 0.2, m[2]]) > 2, 'tüberkülde uzak');
  assert.equal(VX.pulpaYakin(T, [999, 999, 999]), 99);
});

test('anatomi 3B: diş çıkar + kesit + sinematik tur; üst diş ters kurulur; otomatik tamamla yarım puan', () => {
  const d = read(D('dn-3d.js')), a = read(D('dn-anatomi.js')), t = read(D('dn-tedavi.js'));
  ['incele', 'kesit', 'yerine', 'tur: turBaslat', 'turBitir', 'durum:'].forEach((k) => assert.ok(d.indexOf(k) > 0, 'anatomi API ' + k));
  const tur = d.match(/const TUR = \[([\s\S]*?)\n  \];/)[1]; assert.ok((tur.match(/\{ y: '/g) || []).length >= 6, 'turda en az 6 durak'); assert.match(tur, /incele: 36/); assert.match(tur, /kesit: true/);
  ["'Mine'", "'Dentin'", "'Pulpa odası'", "'Kök kanalı'"].forEach((k) => assert.ok(d.indexOf(k) > 0, 'kesit etiketi ' + k));
  assert.match(d, /localClippingEnabled = true/); assert.match(d, /S\.controls\.addEventListener\('start'/, 'sürükleyince tur duraklar');
  ['tur', 'cikar', 'kesit', 'yerine', 'turbitir'].forEach((k) => assert.ok(a.indexOf("'" + k + "'") > 0 || a.indexOf('"' + k + '"') > 0, 'düğme ' + k));
  /* görünüm: tepe renkleri doğrusal uzayda, diş eti bölgeleri, ünit ışığı */
  assert.match(d, /const lin = /); assert.match(d, /x\.renk = C; x\.bolge = B;/); assert.match(d, /SpotLight\(0xfff2df/); assert.match(d, /PointLight\(0xff9c8e/);
  /* üst diş: y çevrilerek kurulur, kron yukarıda; üç kanal */
  const w = {}; vm.runInNewContext(read(D('data/dn-agiz.js')), { window: w });
  const VX = require(path.join(ROOT, D('dn-voksel.js'))), U = VX.disKur(w.AXDENTIS_AGIZ.parca.find((p) => p.fdi === 26), { curuk: 'yok', ters: true });
  assert.ok(U.top > U.cej && U.ilk[1] > 3000 && U.ilk[3] > 500, 'üst molar katmanları'); assert.ok(U.kanallar.length >= 2, 'üst molar kanalları ' + U.kanallar.length);
  /* otomatik tamamla: düğme, tamamlanmamış adımda görünür; adım değeri 100/n, otomatik yarısı */
  assert.match(t, /data-tv-oto/); assert.match(t, /tamam\(P\.adim\) \? '' :/); assert.match(t, /var deger = 100 \/ ADIM\[P\.p\]\.length/); assert.match(t, /puan -= deger \/ 2/);
  assert.match(t, /Otomatik yapıldı \(yarım puan\)/); assert.match(d, /oto: \(a, L, ms, bitti\)/);
});

test('klinik günleri: 10 gün × 3 = 30 kurgusal hasta, tekil ad, geçerli tedavi; serbest gezinme ve eksik adım cezası', () => {
  const t = read(D('dn-tedavi.js'));
  const H = vm.runInNewContext('(' + t.match(/var HASTA = (\[[\s\S]*?\n  \]);/)[1] + ')');
  assert.equal(H.length, 30); assert.equal(new Set(H.map((h) => h[0])).size, 30, 'adlar tekil');
  for (const h of H) {
    assert.ok(['dolgu', 'kanal', 'cekim'].includes(h[2]), h[0]); assert.ok(h[1] >= 16 && h[1] <= 90, h[0] + ' yaş');
    assert.ok([0, 1, 2].includes(h[6]), h[0] + ' kaygı'); assert.ok(h[7].length > 10, h[0] + ' şikâyet');
    if (h[2] === 'cekim') assert.ok([16, 26, 36, 46].includes(h[3]), h[0] + ' çekim dişi'); else { assert.ok([36, 46].includes(h[3]), h[0] + ' voksel diş'); assert.ok(['okluzal', 'okluzal-distal', 'okluzal-mezial', 'bukkal'].includes(h[4]), h[0] + ' çürük'); }
    if (h[2] === 'kanal') assert.notEqual(h[4], 'bukkal', 'kanal vakası oklüzal kökenli');
  }
  for (let g = 0; g < 10; g++) assert.equal(new Set(H.slice(g * 3, g * 3 + 3).map((h) => h[2])).size >= 2, true, 'gün ' + (g + 1) + ' tek tür değil');
  assert.match(t, /GUN_SAY = 10/); assert.match(t, /sonsuz mod/);
  /* serbest gezinme: her adım düğme; ileri atlamada uyarı; bitirmede eksik liste + ceza */
  assert.match(t, /data-tv-git="' \+ i \+ '"/); assert.match(t, /data-tv-bitirsor/); assert.match(t, /data-tv-bitiron/);
  assert.match(t, /tamamlanmadı: geri dönmezsen puandan düşer/); assert.match(t, /'Eksik adım: '/);
  assert.match(t, /Bond sürülmeden dolgu/); assert.match(t, /kaplaDegis\(P\.D, 1, 2\)/); assert.match(t, /pulpaYakin/);
  assert.ok(!/öğretmen/i.test(t));
});

test('aletler: her alet ayrı model; sahnede çağrılan her ad tanımlı; ISO renkleri; derinlik gölgesi telefonda kapalı', () => {
  const a = read(D('dn-alet3d.js')), d = read(D('dn-3d.js')), t = read(D('dn-tedavi.js'));
  const yap = a.match(/const YAP = \{([^\n]*)\};/)[1], adlar = yap.match(/\b([a-z]+)(?=:|,|\s\})/g).filter((x, i, A) => A.indexOf(x) === i);
  ['aerator', 'mikromotor', 'ekskavator', 'asit', 'kompozit', 'sirinte', 'firca', 'isik', 'ege', 'guta', 'kagit', 'ayna', 'enjektor', 'elevator', 'davye'].forEach((k) => assert.ok(adlar.includes(k), 'alet tanımlı: ' + k));
  (d.match(/alet\('([a-z]+)'/g) || []).forEach((m) => assert.ok(adlar.includes(m.slice(6, -1)), 'çağrılan alet tanımlı: ' + m));
  /* araç çubuğundaki her etkin alet sahnede de etkin (AKT) ve modeli var */
  const akt = d.match(/const AKT = \{([^}]*)\}/)[1];
  const cubuk = t.match(/AD2 = \{([^}]*\}?[^;]*)\};/)[0].match(/(\w+): \[/g).map((x) => x.slice(0, -3));
  cubuk.forEach((k) => { assert.ok(new RegExp('\\b' + k + ':').test(akt), 'AKT ' + k); assert.ok(k === 'bond' || adlar.includes(k), 'model ' + k); });
  assert.match(a, /ISO = \{ 15: 0xffffff, 20: 0xf7c948, 25: 0xe0453c, 30: 0x2e64b8 \}/);
  assert.match(d, /pointer: coarse/); assert.match(d, /innerWidth >= 760/); assert.match(d, /GTAOPass/);
  assert.match(d, /lastik: \(on\) => \{ lastikAcik = on;/); assert.ok(!/agizA\.grup\.visible = !on/.test(d), 'örtü takılınca ağız kaybolmaz');
});

test('3B entegrasyon: importmap yalnız güvenli yerel yol, tembel yükleyici, sekme, vaka düğmesi, kart', () => {
  const h = read(D('index.html'));
  assert.match(h, /type='importmap'/); assert.match(h, /three@0\.160\.0/);
  assert.match(h, /indexOf\('\.\.'\)<0/, 't3 parametresi .. içeremez');
  assert.ok(h.indexOf('dn-voksel.js') > 0 && h.indexOf('dn-tedavi.js') > h.indexOf('dn-vaka.js'));
  assert.match(h, /data-tab="tedavi"/); assert.match(h, /id="tedavi"/);
  assert.match(read(D('dn-app.js')), /DN\.uc = function/); assert.match(read(D('dn-app.js')), /import\('\.\/dn-3d\.js'\)/);
  assert.match(read(D('dn-vaka.js')), /data-uc3/); assert.match(read(D('dn-klinik.js')), /git: 'tedavi'/);
  const a = read(D('dn-anatomi.js')); assert.match(a, /alt = '3b'/); assert.match(a, /'2B şema'/);
  assert.match(read(D('dn-3d.js')), /Z-Anatomy/);
  /* importmap regex: dış adres ve .. reddedilir */
  const re = new RegExp(h.match(/b=y&&(\/.*?\/)\.test\(y\)/)[1].slice(1, -1)); assert.ok(re.test('/_t3/')); assert.ok(!re.test('//kotu.example/')); assert.ok(!re.test('https://kotu.example/'));
});

test('beceri istasyonu: sekme, 3B sahneler, yeni aletler, sefalometri ve Angle hesapları', () => {
  const h = read(D('index.html')), app = read(D('dn-app.js')), b = read(D('dn-beceri.js')), s = read(D('dn-sinema.js')), a = read(D('dn-alet3d.js')), d = read(D('dn-3d.js'));
  assert.match(h, /data-tab="beceri"/); assert.match(h, /id="beceri"/); assert.ok(h.indexOf('dn-beceri.js') > h.indexOf('dn-app.js') && h.indexOf('dn-beceri.js') < h.indexOf('DN.core.start()'));
  assert.match(app, /'tedavi', 'beceri', 'radyo'/); assert.match(app, /beceri: 'Beceri/);
  assert.match(d, /ortak: \{ sahneKur, agiz, fantom, tween, odak, isin, doku, MAL, alet, yerlestir, lin/);
  assert.match(s, /window\.DNSIN = \{ okluzyon, curukFilm, anestezi, detartraj, EVRE, TEKNIK, GOREV \}/);
  assert.match(b, /import\('\.\/dn-sinema\.js'\)/); assert.match(b, /DN\.st\.beceri = /);
  ['okluzyon', 'curuk', 'anestezi', 'detartraj', 'orto'].forEach((k) => assert.match(b, new RegExp("\\['" + k + "', ")));
  const yap = a.match(/const YAP = \{([^\n]*)\};/)[1];
  ['kurete', 'ultrasonik', 'sond'].forEach((k) => assert.match(yap, new RegExp('\\b' + k + '\\b'), 'alet: ' + k));
  (s.match(/alet\('([a-z]+)'\)/g) || []).forEach((m) => assert.match(yap, new RegExp('\\b' + m.slice(6, -2) + '\\b'), 'sahnede çağrılan alet tanımlı: ' + m));
  /* anestezi görevleri yalnız tanımlı tekniklere gider; 10 çürük evresi */
  const tek = [...s.matchAll(/\{ k: '([a-z]+)', ad:/g)].map((m) => m[1]);
  assert.ok(tek.length >= 18, 'teknik + evre sayısı');
  [...s.matchAll(/dogru: \[([^\]]+)\]/g)].forEach((m) => m[1].match(/'([a-z]+)'/g).forEach((q) => assert.ok(tek.includes(q.slice(1, -1)), 'görev tekniği: ' + q)));
  assert.equal((s.match(/\{ k: '(saglam|plak|asit|beyaz|kavite|dentin|rev|irr|nekroz|tedavi)', ad:/g) || []).length, 10);
  /* sefalometri: şemadaki doğru noktalar Sınıf I verir; Angle eşikleri */
  const sb = new Function(b.match(/var SEFALO = [\s\S]*?var angleSinif = [^\n]*\n/)[0] + 'var t = {}; SEFALO.forEach(function (p) { t[p.id] = p; }); return { o: sefaloOlc(t), a: [angleSinif(-1), angleSinif(0), angleSinif(1)] };')();
  assert.equal(sb.o.iskelet, 'I'); assert.ok(sb.o.SNA > 76 && sb.o.SNA < 90, 'SNA ' + sb.o.SNA); assert.deepEqual(sb.a, ['II', 'I', 'III']);
});

/* ---------- gerçek Chrome: her sekme ve alt bölüm ---------- */
const CHROME = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean).find((p) => { try { return fs.statSync(p).isFile(); } catch (e) { return false; } });
const ADIMLAR = `(async () => {
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms)), q = (s) => document.querySelector(s), out = {};
  const gez = { klinik: [''], anatomi: ['odontogram', 'kesit', 'surme', 'bul'], asistan: ['tepsi', 'dortel', 'steril', 'materyal', 'kabul'], vaka: ['vakalar', 'prosedur', 'p-kanal', 'p-cekim', 'p-implant', 'apse'], tedavi: [''], beceri: ['orto'], radyo: ['film', 'opak', 'teknik'], dus: ['dersler', 'deneme', 'defter', 'endo'], kutuphane: ['', 'ducep'] };
  for (const t in gez) for (const a of gez[t]) { DN.core.setTab(t + (a ? ':' + a : '')); await bekle(60); out[t + ':' + a] = (document.getElementById(t).textContent || '').length; }
  ['dt', 'as'].forEach((s) => { const b = q('[data-lvl="' + s + '"]'); if (b) b.click(); });
  /* tepsi: kompozit temel set */
  DN.core.setTab('asistan:tepsi'); await bekle(50);
  V_TEPSI = AXDENTIS.TEPSI.filter((t) => t.k === 'kompozit')[0];
  V_TEPSI.g.forEach((k) => q('[data-alet="' + k + '"]').click()); q('[data-tepsi-kontrol]').click();
  /* vaka: dt seviyesi, doğru tanı ve tedaviyle bitir */
  q('[data-lvl="dt"]').click(); DN.core.setTab('vaka:reversibl'); await bekle(50);
  const v = AXDENTIS.VAKA.filter((x) => x.k === 'reversibl')[0];
  q('[data-sor="0"]').click(); q('[data-sor="1"]').click(); q('[data-ileri]').click();
  v.test.forEach((t, i) => q('[data-test="' + i + '"]').click()); q('[data-ileri]').click();
  if (q('[data-rx-ac]')) q('[data-rx-ac]').click(); q('[data-ileri]').click();
  q('[data-sec="' + v.tani.findIndex((x) => x[1]) + '"]').click(); q('[data-ileri]').click();
  q('[data-sec="' + v.tedavi.findIndex((x) => x[1]) + '"]').click(); q('[data-ileri]').click();
  /* radyoloji: ilk filmin ilk bulgusuna dokun */
  DN.core.setTab('radyo:film'); await bekle(80);
  out.ilerleme = JSON.parse(localStorage.getItem('acadex.dentis.ilerleme') || '{}');
  out.hash = location.hash;
  return JSON.stringify(out);
})()`;

test('Chrome: her sekme ve alt bölüm hatasız açılır; tepsi ve vaka puan yazar', async () => {
  if (!CHROME) { console.log('  ATLANDI  Chrome yok'); return; }
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'acx-dentis-')), port = 9700 + Math.floor(Math.random() * 250);
  const ch = cp.spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(W, 'p'), '--allow-file-access-from-files', '--remote-debugging-port=' + port, 'about:blank'], { stdio: 'ignore' });
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    let tgt = null;
    for (let k = 0; k < 60 && !tgt; k++) { await bekle(200); try { tgt = (await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).find((x) => x.type === 'page'); } catch (e) {} }
    assert.ok(tgt, 'CDP hedefi yok');
    const ws = new WebSocket(tgt.webSocketDebuggerUrl); let id = 0; const pend = {}, hatalar = [];
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend[m.id]) { pend[m.id](m.result || m); delete pend[m.id]; } if (m.method === 'Runtime.exceptionThrown') hatalar.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text); };
    const send = (method, params) => new Promise((r) => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
    await new Promise((r) => { ws.onopen = r; });
    await send('Runtime.enable');
    await send('Page.navigate', { url: pathToFileURL(path.join(ROOT, D('index.html'))).href });
    await bekle(1500);
    const r = await send('Runtime.evaluate', { expression: ADIMLAR, awaitPromise: true, returnByValue: true });
    ws.close();
    assert.ok(!r.exceptionDetails, 'adımlar: ' + JSON.stringify(r.exceptionDetails && (r.exceptionDetails.exception || r.exceptionDetails).description));
    assert.deepEqual(hatalar, [], 'sayfa hataları');
    const o = JSON.parse(r.result.value);
    for (const k of Object.keys(o)) if (k.indexOf(':') > 0) assert.ok(o[k] > 80, k + ' boş görünüyor (' + o[k] + ')');
    assert.equal(o.ilerleme.asistan.tepsi, 100, 'tepsi tam puan');
    assert.ok(o.ilerleme.vaka.reversibl >= 90, 'vaka puanı ' + o.ilerleme.vaka.reversibl);
    assert.match(o.hash, /^#!radyo\/film$/);
  } finally { try { ch.kill(); } catch (e) {} setTimeout(() => { try { fs.rmSync(W, { recursive: true, force: true }); } catch (e) {} }, 500); }
});

/* ---------- gerçek Chrome + WebGL: üç 3B tedavinin uçtan uca akışı (yerel three.js gerekir) ---------- */
const T3 = [process.env.DENTIS_T3, path.join(ROOT, 'node_modules/three'), '/home/claude/vendor/t3'].filter(Boolean).find((d) => { try { return fs.statSync(path.join(d, 'build/three.module.js')).isFile(); } catch (e) { return false; } });
const AKIS = `(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s),T=DN.st.tedavi,log={};
const bekle=async f=>{for(let i=0;i<80;i++){if(f())return true;await w(250)}return false};
DN.core.setTab('anatomi'); log.anatomi3b=await bekle(()=>document.querySelector('[data-an3] canvas')); DN.core.setTab('tedavi'); await w(200);
q('[data-tv-serbest^="dolgu|36"]').click(); log.dolguSahne=await bekle(()=>T.sahne());
q('[data-tv-anestezi="1"]').click(); q('[data-tv-lastik]').click();
let P=T.durum(),D=P.D; for(let i=0;i<D.mat.length;i++) if(D.mat[i]===4){DNVOX.kes(D,DNVOX.merkez(D,i),0.5,'ekskavator',1);} T.sahne().yenile(); await w(1300);
q('[data-tv-ileri]').click(); P.asitOk=P.yikaOk=P.bondOk=P.bondIsik=true; q('[data-tv-git="4"]').click(); log.atlamaUyari=!!(P.atlandi&&P.atlandi[3]); await w(200);
for(let i=0;i<D.mat.length;i++) if(D.orij[i]&&!D.mat[i]){const p=DNVOX.merkez(D,i); if(p[1]>D.cej-1){D.mat[i]=6;D.dens[i]=1;}} T.sahne().yenile(); await w(1300);
q('[data-tv-ileri]').click(); await w(200); q('[data-tv-cila]').click(); await w(300); log.dolgu=T.durum().puan;
q('[data-tv-menu]').click(); await w(200); q('[data-tv-serbest^="kanal|46"]').click(); await bekle(()=>T.sahne());
q('[data-tv-anestezi="1"]').click(); q('[data-tv-lastik]').click(); P=T.durum(); D=P.D; const cx=(D.mn[0]+D.mx[0])/2,cz=(D.mn[2]+D.mx[2])/2;
for(let i=0;i<D.mat.length;i++){const p=DNVOX.merkez(D,i); if(D.orij[i]&&D.mat[i]!==3&&p[1]>D.cej-1.5&&Math.hypot(p[0]-cx,p[2]-cz)<3.2){D.mat[i]=0;D.dens[i]=0;}}
T.sahne().yenile(); await w(1300); q('[data-tv-ileri]').click(); await w(200);
for(let k=0;k<D.kanallar.length;k++){q('[data-tv-kanal="'+k+'"]').click(); const r=q('[data-tv-ege]'); r.value=Math.round(D.kanallar[k].boy*10-3); r.dispatchEvent(new Event('input',{bubbles:true})); for(let n=0;n<2;n++){q('[data-tv-yika]').click(); q('[data-tv-egebuyut]').click();}}
await w(200); q('[data-tv-ileri]').click(); q('[data-tv-kurut]').click(); q('[data-tv-guta]').click(); await w(200);
for(let i=0;i<D.mat.length;i++) if(D.orij[i]&&!D.mat[i]){const p=DNVOX.merkez(D,i); if(p[1]>D.cej-1.5){D.mat[i]=6;D.dens[i]=1;}} T.sahne().yenile(); await w(1300); log.kanalEksik=T.eksik().join(','); q('[data-tv-ileri]').click(); await w(200); log.kanal=T.durum().puan; log.dol=T.durum().doluluk;
q('[data-tv-menu]').click(); await w(200); q('[data-tv-serbest^="cekim|46"]').click(); await bekle(()=>T.sahne());
P=T.durum(); P.anestezi=true;P.uyusuk=true; await w(1200); q('[data-tv-ileri]').click(); P.ayir=100;P.adim=2; T.sahne().elevator(); P.gev=55;P.gevOk=true; await w(1200);
q('[data-tv-ileri]').click(); await w(200); q('[data-tv-davye="ustmolar"]').click(); log.yanlisDavye=!!P.yanlisDavye; q('[data-tv-davye="altmolar"]').click(); P.gev=100;P.gevOk=true; await w(1200); q('[data-tv-ileri]').click(); await w(200);
q('[data-tv-cikar]').click(); await w(2000); log.cikti=!!P.cikti;
q('[data-tv-menu]').click(); await w(200); q('[data-tv-serbest^="dolgu|46|okluzal-mezial"]').click(); await bekle(()=>T.sahne()); q('[data-tv-git="4"]').click(); log.atla=T.durum().adim; log.atlandi=Object.keys(T.durum().atlandi||{}).length; q('[data-tv-bitirsor]').click(); log.sor=!!q('[data-tv-bitiron]'); q('[data-tv-bitiron]').click(); log.atlaPuan=T.durum().puan; log.eksikMetin=/Eksik adım/.test(document.getElementById('tedavi').textContent);
q('[data-tv-menu]').click(); await w(200); q('[data-tv-serbest^="dolgu|36|bukkal"]').click(); await bekle(()=>T.sahne()); for(let k=0;k<6&&!T.durum().bitti;k++){const b=q('[data-tv-oto]'); if(!b)break; b.click(); await bekle(()=>!T.durum().otoCal);} log.otoBitti=!!T.durum().bitti; log.otoPuan=T.durum().puan; log.otoKalan=DNVOX.olc(T.durum().D).curukKalan;
DN.core.setTab('anatomi:3b'); await bekle(()=>DN.st.anatomi.sahne()); const A3=DN.st.anatomi.sahne(); q('button[data-an3-is="cikar"]').click(); await bekle(()=>A3.durum()&&!q('button[data-an3-is="kesit"]').disabled); A3.kesit(true); await bekle(()=>A3.durum().kesik); log.kesit=A3.durum(); log.lbl=document.querySelectorAll('.dn3-lbl').length; A3.tur(); await w(600); log.tur=A3.turDurum(); A3.turBitir(); await w(300); log.turSon=A3.turDurum();
return JSON.stringify(log);})()`;
test('Chrome + WebGL: 3B ağız açılır; dolgu, kanal ve çekim uçtan uca puan üretir', async () => {
  if (!CHROME || !T3) { console.log('  ATLANDI  ' + (!CHROME ? 'Chrome yok' : 'yerel three.js yok (DENTIS_T3=…/three)')); return; }
  const http = require('node:http');
  const tip = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const srv = http.createServer((rq, rs) => {
    let u = decodeURIComponent(rq.url.split('?')[0]), f = u.startsWith('/_t3/') ? path.join(T3, u.slice(5)) : path.join(ROOT, u);
    if (!f.startsWith(ROOT) && !f.startsWith(T3)) { rs.writeHead(403); return rs.end(); }
    fs.readFile(f, (e, b) => { if (e) { rs.writeHead(404); return rs.end(); } rs.writeHead(200, { 'Content-Type': tip[path.extname(f)] || 'application/octet-stream' }); rs.end(b); });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const W = fs.mkdtempSync(path.join(os.tmpdir(), 'acx-dentis3-')), port = 9450 + Math.floor(Math.random() * 200);
  const ch = cp.spawn(CHROME, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-first-run', '--user-data-dir=' + path.join(W, 'p'), '--remote-debugging-port=' + port, 'about:blank'], { stdio: 'ignore' });
  const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    let tgt = null;
    for (let k = 0; k < 60 && !tgt; k++) { await bekle(200); try { tgt = (await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).find((x) => x.type === 'page'); } catch (e) {} }
    assert.ok(tgt, 'CDP hedefi yok');
    const ws = new WebSocket(tgt.webSocketDebuggerUrl); let id = 0; const pend = {}, hatalar = [];
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend[m.id]) { pend[m.id](m.result || m); delete pend[m.id]; } if (m.method === 'Runtime.exceptionThrown') hatalar.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text); };
    const send = (method, params) => new Promise((r) => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
    await new Promise((r) => { ws.onopen = r; });
    await send('Runtime.enable');
    await send('Page.navigate', { url: 'http://127.0.0.1:' + srv.address().port + '/labs/dentis/index.html?t3=/_t3/#!tedavi' });
    await bekle(2000);
    const r = await send('Runtime.evaluate', { expression: AKIS, awaitPromise: true, returnByValue: true });
    ws.close();
    assert.ok(!r.exceptionDetails, 'akış: ' + JSON.stringify(r.exceptionDetails && (r.exceptionDetails.exception || r.exceptionDetails).description));
    assert.deepEqual(hatalar, [], 'sayfa hataları');
    const o = JSON.parse(r.result.value);
    assert.ok(o.anatomi3b, '3B ağız tuvali'); assert.ok(o.dolguSahne);
    assert.ok(o.dolgu >= 80, 'dolgu puanı ' + o.dolgu); assert.ok(o.kanal >= 70 && o.dol > 0.8, 'kanal ' + o.kanal + ' / ' + o.dol + ' eksik: ' + o.kanalEksik);
    assert.ok(o.yanlisDavye, 'yanlış davye kaydedildi'); assert.ok(o.cikti, 'diş çıktı');
    assert.equal(o.atlamaUyari, false, 'tamam adımdan geçiş uyarı yazmaz'); assert.equal(o.atla, 4, 'serbest gezinme adıma gider'); assert.equal(o.atlandi, 1);
    assert.ok(o.sor, 'eksik adımda onay'); assert.ok(o.atlaPuan < 40, 'atlanan adımlar puan düşürür: ' + o.atlaPuan); assert.ok(o.eksikMetin);
    assert.ok(o.otoBitti, 'bütün adımlar otomatik tamamlanır'); assert.ok(o.otoPuan >= 40 && o.otoPuan <= 52, 'hepsi otomatik ≈ yarım puan: ' + o.otoPuan); assert.ok(o.otoKalan < 0.02, 'otomatik kavite çürüğü temizler');
    assert.ok(o.kesit && o.kesit.kesik, 'diş kesiti açıldı'); assert.ok(o.kesit.et.indexOf('Mine') >= 0 && o.kesit.et.indexOf('Pulpa odası') >= 0, 'etiketler ' + JSON.stringify(o.kesit.et)); assert.equal(o.lbl, o.kesit.et.length);
    assert.ok(o.tur && o.tur.i === 0 && o.tur.n >= 6, 'tur başladı'); assert.equal(o.turSon, null, 'tur kapandı');
  } finally { try { ch.kill(); } catch (e) {} srv.close(); setTimeout(() => { try { fs.rmSync(W, { recursive: true, force: true }); } catch (e) {} }, 500); }
});

summary();
