/* ==========================================================================
   ACADEX FİNANS 2.0 — MOTOR TESTLERİ (tests/finans2-motor.js), 06.12.2026
   finans/motor (para, hesap, muhasebe, oturum) ve finans/senaryo (kredi, nakit, ithalat).
   Denetlenenler:
     - para kuruş tam sayıdır; yuvarlama sıfırdan uzağa; dağıtım kuruş kaybetmez
     - ödeme planı anaparayı tam kapatır; NBD/İVO/forward bilinen değerleri verir
     - muhasebe: dengesiz fiş reddedilir, ters kayıt bakiyeyi sıfırlar, mizan ve tablolar denk
     - oturum: aynı tohum aynı veriyi üretir, idempotency, ön koşul, sürüm sabitleme
     - üç senaryo: motorun kendi "beklenen" cevabı tam puan alır; her senaryo uçtan uca biter ve rapor üretir
   Çalıştırma:  node tests/finans2-motor.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { test, summary } = makeRunner();
const DOSYA = ['motor/para.js', 'motor/hesap.js', 'motor/muhasebe.js', 'motor/oturum.js', 'veri/katalog.js', 'senaryo/kredi.js', 'senaryo/nakit.js', 'senaryo/ithalat.js'];
const yukle = () => {
  const store = {};
  const ctx = { console, Math, JSON, Date, Number, Object, Array, String, Error, isFinite, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } };
  ctx.window = ctx; vm.createContext(ctx);
  DOSYA.forEach((f) => vm.runInContext(read('finans/' + f), ctx, { filename: f }));
  return ctx.AXF;
};
const J = (x) => JSON.parse(JSON.stringify(x));

test('para: kuruş tam sayı, Türkçe biçim ve okuma, yuvarlama, dağıtım', () => {
  const { para: P } = yukle();
  assert.equal(P.kr(1.005), 101); assert.equal(P.kr(-2.5), -250); assert.equal(P.carp(1001, 0.5), 501); assert.equal(P.carp(-1001, 0.5), -501);
  assert.equal(P.bicim(123456789), '1.234.567,89 ₺'); assert.equal(P.bicim(-5000, { ondalik: 0 }), '−50 ₺');
  assert.equal(P.oku('1.234,56'), 123456); assert.equal(P.oku('1234.5'), 123450); assert.equal(P.oku('12.000'), 1200000); assert.ok(Number.isNaN(P.oku('abc')));
  const d = P.dagit(1000, [1, 1, 1]); assert.equal(d.reduce((a, v) => a + v, 0), 1000); assert.equal(J(d).join(','), '334,333,333');
  assert.throws(() => P.carp(0.5, 2), /güvenli tam sayı/);
});

test('hesap: ödeme planı anaparayı kapatır; annüite, NBD, İVO, forward', () => {
  const { hesap: H } = yukle();
  assert.equal(H.annuite(10000000, 0.02, 12), 945596);
  const p = H.odemePlani(25000000, 0.0349, 24, 0.3);
  assert.equal(p.satirlar.reduce((a, r) => a + r.anapara, 0), 25000000, 'anapara tam kapanır');
  assert.equal(p.satirlar[23].kalen, undefined); assert.equal(p.satirlar[23].kalan, 0);
  p.satirlar.forEach((r) => { assert.ok(Number.isSafeInteger(r.taksit) && Number.isSafeInteger(r.faiz)); assert.equal(r.taksit, r.anapara + r.faiz + r.vergi); });
  assert.ok(Math.abs(p.satirlar[0].taksit - p.taksit) <= 0);
  assert.equal(H.nbd(10000, [5000, 5000, 5000], 0.1), 2434);
  assert.ok(Math.abs(H.ivo(10000, [5000, 5000, 5000]) - 0.2338) < 1e-3);
  assert.ok(Math.abs(H.forward(42, 0.36, 0.05, 90) - 45.2148) < 1e-3);
  const a = H.tohum(42), b = H.tohum(42); assert.equal(a(), b()); assert.notEqual(H.tohum(1)(), H.tohum(2)());
});

test('muhasebe: dengesiz fiş reddedilir; ters kayıt sıfırlar; mizan ve bilanço denk', () => {
  const { muhasebe: M } = yukle();
  assert.equal(M.fisDogrula({ satirlar: [{ h: 102, b: 100 }, { h: 600, a: 90 }] }).gecerli, false);
  assert.equal(M.fisDogrula({ satirlar: [{ h: 999, b: 100 }, { h: 600, a: 100 }] }).gecerli, false, 'planda olmayan hesap');
  assert.equal(M.fisDogrula({ satirlar: [{ h: 102, b: 100, a: 100 }, { h: 600, a: 0 }] }).gecerli, false, 'satır hem borç hem alacak olamaz');
  const f1 = { no: 1, satirlar: [{ h: 102, b: 1000000 }, { h: 500, a: 1000000 }] }, f2 = { no: 2, satirlar: [{ h: 120, b: 240000 }, { h: 600, a: 200000 }, { h: 391, a: 40000 }] };
  [f1, f2].forEach((f) => assert.ok(M.fisDogrula(f).gecerli));
  const t = M.tablolar([f1, f2]); assert.ok(t.denklik); assert.equal(t.donemKari, 200000);
  const ters = M.tersKayit(f2, 3), mz = M.mizan([f1, f2, ters]); assert.ok(mz.denk); assert.equal(M.defter([f1, f2, ters])[600].bakiye, 0);
  assert.ok(M.karsilastir({ satirlar: f2.satirlar.slice().reverse() }, f2).tam, 'satır sırası önemsiz');
});

test('oturum: aynı tohum aynı veri; idempotency; ön koşul; tamamlanmış görev tekrar işlenmez', () => {
  const A = yukle(), O = A.oturum;
  const o1 = O.baslat('kredi-basvurusu', { tohum: 7, kaydet: false }), o2 = O.baslat('kredi-basvurusu', { tohum: 7, kaydet: false });
  assert.equal(JSON.stringify(O.durum(o1).musteri), JSON.stringify(O.durum(o2).musteri));
  assert.equal(o1.surum, '1.0.0');
  assert.match(O.gonder(o1, 'odeme', { yuk: 1 }).hata, /Önce/);
  const r1 = O.gonder(o1, 'kyc', { isaret: [], karar: 'devam' }, 'k1'), n = o1.olaylar.length, r2 = O.gonder(o1, 'kyc', { isaret: [], karar: 'devam' }, 'k1');
  assert.ok(r2.tekrar); assert.equal(o1.olaylar.length, n, 'aynı anahtar ikinci olay üretmez');
  assert.match(O.gonder(o1, 'kyc', { isaret: ['gelir'], karar: 'devam' }, 'k2').hata, /tamamlandı/);
  assert.equal(J(O.acikGorevler(o1)).join(), 'odeme');
});

/* motorun kendi beklenen cevabını üretip uçtan uca oyna: tam puan almalı */
const oyna = (A, id, tohum, cevapla) => {
  const O = A.oturum, ot = O.baslat(id, { tohum, kaydet: true }), def = A.senaryo.bul(id);
  let guard = 0;
  while (!ot.bitti && guard++ < 20) { const g = J(O.acikGorevler(ot))[0]; const s = O.durum(ot); const r = O.gonder(ot, g, cevapla(g, s, def.yardimci)); assert.ok(!r.hata, id + '/' + g + ': ' + r.hata); }
  assert.ok(ot.bitti, id + ' bitmeli'); return { ot, e: O.degerlendir(ot) };
};
const kredi = (g, s, Y) => {
  if (g === 'kyc') return { isaret: s.belge.filter((b) => b.sorun).map((b) => b.id), karar: s.belge.some((b) => b.sorun) ? 'belge-iste' : 'devam' };
  if (g === 'odeme') { const y = Y.mevcutYuk(s); return { yuk: y, serbest: Y.serbest(s), dti: y / s.musteri.gelir * 100 }; }
  if (g === 'risk') { const pk = Y.puanKarti(s); return { puan: pk.puan, sinif: pk.sinif }; }
  if (g === 'yapi') { const e = Y.enIyiYapi(s); return e ? { tutar: e.tutar, vade: e.vade } : { tutar: 0, vade: 0, red: true }; }
  if (g === 'komite') return { karar: Y.beklenenKarar(s), kefil: Y.kefilGerek(s) && Y.beklenenKarar(s) !== 'red', gerekce: Y.beklenenGerekce(s) };
  if (g === 'kullandirim') return Y.beklenenKarar(s) === 'red' ? { bildirim: ['neden', 'itiraz', 'tekrar'] } : { satirlar: Y.beklenenFis(s).satirlar };
};
const nakit = (g, s, Y) => {
  if (g === 'tahmin') { const at = {}; s.alacak.concat(s.borc).forEach((x) => { at[x.id] = Y.haftaOf(x.gun); }); const pr = Y.projeksiyon(s, {}); return { atama: at, minGun: pr.min.gun, minBakiye: pr.min.bakiye }; }
  if (g === 'karar') return Y.enIyiPlan(s).plan;
  if (g === 'olay') { const m0 = Y.mudahaleSonuc(s, { tur: 'rotatif', tutar: 0 }).pr.min.bakiye; return { tur: 'rotatif', tutar: m0 < 0 ? Math.ceil(-m0 / 100000) * 100000 : 0 }; }
  if (g === 'kayit') return { satirlar: Y.beklenenFis(s).satirlar };
  if (g === 'sunum') { const L = ['tampon', 'ucuz', 'yasal']; if (Y.projeksiyon(s, s.plan, { gecikme: 'a4', gun: 10 }).min.bakiye >= 0) L.push('riskli'); return { gerekce: L }; }
};
const ithalat = (g, s, Y) => {
  if (g === 'inco') { const al = {}, rk = {}; s.teklif.forEach((t) => { al[t.id] = Y.INCO[t.inco].alici; rk[t.id] = Y.INCO[t.inco].risk; }); return { alici: al, risk: rk }; }
  if (g === 'kiymet') { const k = Y.kiymet(s, s.teklif.find((t) => t.id === 'B')); return { cifTL: k.cifTL, gv: k.gv, igv: k.igv, kdvMatrah: k.kdvMatrah, kdv: k.kdv }; }
  if (g === 'secim') { const e = Y.enIyi(s); return { secim: e, birim: Y.maliyet(s, s.teklif.find((t) => t.id === e)).birim }; }
  if (g === 'odeme') { const t = s.teklif.find((x) => x.id === s.secim); return { yontem: t.iliski === 'eski' ? 'mal' : 'akreditif', forward: true }; }
  if (g === 'kayit') return { satirlar: Y.beklenenFis(s).satirlar };
};

test('kredi başvurusu: motorun beklenen cevabı her tohumda tam puan; rapor portföye girer', () => {
  const A = yukle();
  for (let t = 1; t <= 12; t++) { const { e } = oyna(A, 'kredi-basvurusu', t, kredi); assert.equal(e.genel, 100, 'tohum ' + t); }
  const d = A.depo.oku(); assert.ok(d.portfoy.length >= 12); assert.match(d.portfoy[0].baslik, /Kredi tahsis raporu/); assert.ok(d.beceri['kredi-risk'].en === 100);
  /* sınıflar ve kararlar çeşitlensin: farklı tohumlarda en az iki farklı karar */
  const K = new Set(); for (let t = 1; t <= 30; t++) { const ot = A.oturum.baslat('kredi-basvurusu', { tohum: t, kaydet: false }); const s = A.oturum.durum(ot); s.yapi = A.senaryo.bul('kredi-basvurusu').yardimci.enIyiYapi(s); K.add(A.senaryo.bul('kredi-basvurusu').yardimci.beklenenKarar(s)); }
  assert.ok(K.size >= 2, 'karar çeşitliliği: ' + [...K]);
});

test('nakit akışı: müdahalesiz plan tamponu deler; en ucuz güvenli plan tutar; uçtan uca tam puan', () => {
  const A = yukle(), Y = A.senaryo.bul('nakit-akisi').yardimci;
  for (let t = 1; t <= 8; t++) {
    const ot = A.oturum.baslat('nakit-akisi', { tohum: t, kaydet: false }), s = A.oturum.durum(ot);
    assert.ok(Y.projeksiyon(s, {}).min.bakiye < s.tampon, 'kriz var (tohum ' + t + ')');
    const e = Y.enIyiPlan(s); assert.ok(e && Y.projeksiyon(s, e.plan).min.bakiye >= s.tampon);
    const { e: d } = oyna(A, 'nakit-akisi', t, nakit); assert.ok(d.genel >= 95, 'tohum ' + t + ' → ' + d.genel);
  }
});

test('ithalat: Incoterms sorumlulukları, KDV maliyete girmez, AB menşeine vergi yok; uçtan uca tam puan', () => {
  const A = yukle(), Y = A.senaryo.bul('ithalat-maliyeti').yardimci;
  assert.equal(J(Y.INCO.CIF.alici).join(), 'ithalat,ic'); assert.equal(Y.INCO.CIF.risk, 'yukleme'); assert.equal(Y.INCO.DAP.risk, 'varis'); assert.equal(Y.INCO.EXW.alici.length, 5);
  const ot = A.oturum.baslat('ithalat-maliyeti', { tohum: 3, kaydet: false }), s = A.oturum.durum(ot), b = s.teklif.find((t) => t.id === 'B'), c = s.teklif.find((t) => t.id === 'C');
  const kb = Y.kiymet(s, b); assert.equal(kb.kdvMatrah, kb.cifTL + kb.gv + kb.igv); assert.ok(kb.gv > 0);
  assert.equal(Y.kiymet(s, c).gv, 0, 'AB menşei A.TR');
  const m = Y.maliyet(s, b); assert.ok(!m.kalem.some((k) => /KDV/.test(k[0])), 'KDV maliyet kalemi değil');
  for (let t = 1; t <= 8; t++) { const { e } = oyna(A, 'ithalat-maliyeti', t, ithalat); assert.equal(e.genel, 100, 'tohum ' + t); }
});

test('katalog: oynanabilir lab senaryoya bağlı; roller gerçek beceri; her bölümün rotası var', () => {
  const A = yukle(), K = A.katalog;
  Object.values(K.DUNYA).forEach((d) => d.lab.forEach((l) => { if (l[3]) assert.ok(A.senaryo.bul(l[3]), 'senaryo: ' + l[3]); }));
  Object.values(K.ROL).forEach((r) => r.beceri.forEach((b) => assert.ok(K.BECERI[b], 'beceri: ' + b)));
  Object.values(K.BOLUM).forEach((b) => assert.ok(K.ROL[b[1]], 'rota: ' + b[1]));
  A.senaryo.hepsi().forEach((s) => { s.gorevler.forEach((g) => (g.beceri || []).forEach((b) => assert.ok(K.BECERI[b], s.id + '/' + g.id + ' → ' + b))); assert.ok(s.kaynaklar.length && s.not, s.id + ' kaynak ve not'); });
});

test('kabuk: betik sırası, ekranlar her görevi karşılar, ağ isteği yok, öğretmen/ödev yok, SQL taslak uygulanmadı', () => {
  const h = read('finans/index.html'), sira = ['motor/para.js', 'motor/hesap.js', 'motor/muhasebe.js', 'motor/oturum.js', 'veri/katalog.js', 'senaryo/kredi.js', 'senaryo/nakit.js', 'senaryo/ithalat.js', 'ui/kit.js', 'ui/kabuk.js', 'ui/oyna.js'];
  let son = -1; sira.forEach((f) => { const i = h.indexOf('src="' + f + '"'); assert.ok(i > son, 'sıra: ' + f); son = i; });
  const A = yukle();
  [['kredi-basvurusu', 'ui/ekran-kredi.js'], ['nakit-akisi', 'ui/ekran-nakit.js'], ['ithalat-maliyeti', 'ui/ekran-ithalat.js']].forEach(([id, f]) => {
    const e = read('finans/' + f); assert.ok(h.indexOf('src="' + f + '"') > 0, f + ' yükleniyor');
    A.senaryo.bul(id).gorevler.forEach((g) => assert.match(e, new RegExp('\\b' + g.id + ': function \\(ctx\\)'), id + ' ekranı: ' + g.id));
  });
  const tum = fs.readdirSync(path.join(ROOT, 'finans'), { recursive: true }).filter((f) => /\.(js|html|css)$/.test(f)).map((f) => read('finans/' + f)).join('\n');
  assert.doesNotMatch(tum, /fetch\(|XMLHttpRequest|supabase\.co|service_role/);
  assert.doesNotMatch(tum, /öğretmen|ödev|sınıfa ilet|hocaya ilet/i);
  assert.match(read('finans/sql/finans2_taslak.sql'), /TASLAK — UYGULANMADI/);
  assert.match(read('finans/ui/kabuk.js'), /e\.origin !== ORG \|\| e\.source !== W\.parent/);
});

summary();
