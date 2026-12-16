/* ==========================================================================
   ACADEX — SUNUM EDİTÖRÜ GÜVENİLİRLİĞİ VE GÜVENLİ DÜZENLEME (tests/sunum-editor-guvenli.js)

   NEDEN VAR (29.11.2026, #70):
     Kullanıcı bildirdi: sohbet paneli sahnenin üstüne biniyor / dar ekranda kayboluyor, "profesyonel" penceredeki
     düğmelerin bir kısmı tepki vermiyor. Acadia düğmeleri (kısalt / zenginleştir / not / soru) veri kimliğini
     (yer, ölçüm kapsamı, dönem, durum, formül, [n]) sessizce değiştirebiliyordu.
     Bu dosya #70'in sözleşmesini gerçek Chrome'da (tests/_editor-sonda.js) fixture A/B/C üstünde tutar:
       B  edFark: K1/K3/K4/K5 kayıp ve ekleme bulguları (P0 = açık onay ister)
       C  Acadia düğmeleri × model TAKLİDİ (sadik / bozuk / yok = ağ hatası): önizleme, P0 onayı, tek geri al,
          değişmeyen öneri "kısalttı" demez, notta sessiz yedek yok
       D  K8: istek sürerken / önizleme açıkken asetat değişirse uygulanmaz
       E  §8 sohbet: mesaj durumları (onay → gönderildi · yanıt bekleniyor → öneri hazır / başarısız), tek çağrı,
          veri kimliği değişen öneri ret + gerekçe, K7 fixture A sadık öneri uygulanır
       F  §8 yerleşim: 1440/1280/1024 yan panel ≈ 1/3, sahne daralır ama ≥400; ≤860 alt sayfa; katlama ok işareti CSS'te,
          dar ekranda katlanan panel ekranda kalır
       G  §9 envanter: düzen menüsü, seçim araçları, kalan düğmeler, profesyonel pencere (her tık ya uygular ve sonucu
          söyler ya da nedenini söyler; uygulayan her tık tek geri al adımı)
     Taklit model gerçek model kalitesini KANITLAMAZ; yalnız istemci yollarını (denetim, onay, geri al) sınar.
     Düzenekte bölüm -32/-36 px kenar boşluğuyla (dashboard dolgusunu iptal eder) çizilir: sahne/panel arası
     ≤12 px bindirme ve 36 px yatay taşma düzenek kalıntısıdır, ölçütler buna göre toleranslıdır.

   Çalıştırma:  node tests/sunum-editor-guvenli.js      (Chrome yoksa B–G ATLANDI)
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const en = read('js/i18n-en.js');
const { test, summary } = makeRunner();
const SONDA = (() => { try { return require('./_editor-sonda.js'); } catch (e) { return null; } })();
const yok = (ad) => console.log('  ATLANDI  ' + ad + ': Chrome bulunamadı. Bu test GEÇTİ sayılmadı.');

/* Chrome koşuları bir kez, sırayla (her kip kendi içinde paralel; toplam ≈20 sn, sanal saat) */
let KOSU = null;
const E2E = () => {
  if (!SONDA || !SONDA.CHROME) return Promise.resolve(null);
  if (!KOSU) KOSU = (async () => { const O = {}; try { for (const m of ['ed', 'ai', 'mesaj', 'veri', 'yer', 'env', 'sel', 'kalan', 'pq', 'pq2']) Object.assign(O, await SONDA.calistir(m)); } finally { SONDA.temizle(); } return O; })();
  return KOSU;
};
const hatasiz = (r, ad) => { assert.deepEqual(r.hatalar || [], [], ad + ': sayfa hatası'); };
const kodlar = (x) => (x.kod || []).join(' ');

/* ---------- A: kaynak sözleşmesi (node) ---------- */
test('A1 değişmeyen öneri "kısalttı" demez; EN karşılıkları sözlükte', () => {
  assert.match(ink, /var ED_AYNI = \{ short: '[^']+', rich: '[^']+' \}/);
  assert.match(ink, /if \(!changed\.length && work\.notes === s\.notes\) \{ say\(ED_AYNI\[k\] && !\/bulamadım\|yok\/\.test\(m\) \? ED_AYNI\[k\] : m\)/);
  ['Maddeler zaten kısa; Acadia değişiklik önermedi, asetat aynı kaldı.', 'Asetat sen beklerken değişti; öneri uygulanmadı. Yeniden dene.',
    'Başka asetata geçtin; Acadia’nın önerisi uygulanmadı. O asetata dönüp yeniden dene.', 'Veri kimliği (yer/ölçü/durum/dönem/formül) değişmiş.',
    'Nesne zaten bu renkte.', 'Nesne zaten {*}.', 'Asetat zaten {*} zeminde.'].forEach((k) => assert.ok(en.includes(JSON.stringify(k) + ':'), 'EN yok: ' + k));
});

test('A2 sohbet: veri kimliği reddi ad denetiminden sonra, gerekçe ayrıntılı; dar ekranda katlanan panel alta yapışık', () => {
  const i = ink.indexOf('  var sdDenetle = function'), j = ink.indexOf('\n  };', i); assert.ok(i > 0 && j > i);
  const B = ink.slice(i, j);
  assert.ok(B.indexOf('sdDenetle.w = \'\'') >= 0 && B.indexOf("return 'veri'") > B.indexOf('sdAd('), 'veri reddi ad denetiminden sonra');
  assert.match(ink, /veri: 'Veri kimliği \(yer\/ölçü\/durum\/dönem\/formül\) değişmiş\.'/);
  assert.match(ink, /var sdRedMetin = function \(n\)/);
  assert.match(ink, /\.sx-sh\.sh-dar\{height:auto;bottom:0\}/);
  assert.match(ink, /\.sx-sh \.sh-dz::before\{content:"▾"\}\.sx-sh\.sh-dar \.sh-dz::before\{content:"▴"\}/);
  assert.match(ink, /@media \(min-width:861px\) and \(max-width:1920px\)\{#sunum\.sunum\.sh-acik \.sx-desk\{grid-template-columns:150px minmax\(0,1fr\)\}/);
});

/* ---------- B: edFark (gerçek tarayıcıda) ---------- */
const ED_BEK = {
  'A kısalt: yer+yüzey düşer': ['!DONEM_DUSTU', '!OLCU_DUSTU', '!YER_DUSTU', '!ATIF_DUSTU'],
  'A kısalt: sadık': [],
  'A not: yüzey→hava': ['!OLCU_DEGISTI'],
  'B not: 2015–2025 toplam → 2024': ['!YIL_YENI', '!DONEM_DARALDI'],
  'B zengin: plan→gerçekleşen': ['!DURUM_DEGISTI'],
  'C not: Q4 zarar': ['!CEYREK_YENI', '!ZARAR_YENI'],
  'C not: LTV formül ters': ['!FORMUL_TERS'],
  'C zengin: ROI': ['!GETIRI_YENI'],
  'C zengin: ROI olumsuz': [],
  'D zengin: kaynaksız sayı': ['!SAYI_YENI'],      /* #77 I-11/Q-14: zenginleştirme kaynaksız sayı ekleyemez (P0, açık onay) */
  'D zengin: küçük bağlam sayısı': [],
  'q: genel sorular': [],
  'q: yanlış öncül': ['!SAYI_YENI'],
  'not sadık': [],
  'chat: Karşıyaka düşer': ['!YER_DUSTU'],
  'kısalt atıf düşer': ['!ATIF_DUSTU']
};
test('B1 edFark: K1 kayıp, K3 ekleme, K4 not, K5 soru — beklenen P0 bulguları; sadık metin ve genel soru temiz', async () => {
  const O = await E2E(); if (!O) return yok('B1'); hatasiz(O.ed, 'ed');
  const C = {}; O.ed.c.forEach((c) => { C[c.ad] = c; });
  Object.keys(ED_BEK).forEach((ad) => {
    const c = C[ad]; assert.ok(c, 'durum yok: ' + ad); const k = c.kod ? c.kod.split(' ').filter(Boolean) : [];
    if (!ED_BEK[ad].length) assert.equal(k.filter((x) => x[0] === '!').length, 0, ad + ': yanlış P0 ' + c.kod);
    ED_BEK[ad].forEach((b) => assert.ok(k.indexOf(b) >= 0, ad + ': ' + b + ' yok (' + c.kod + ')'));
    (c.F || []).forEach((f) => assert.ok(f.neden && f.neden.length > 8, ad + ': bulgu gerekçesiz'));
  });
});

/* ---------- C: Acadia düğmeleri × taklit model ---------- */
test('C1 Acadia düğmeleri: bozuk öneri P0 → açık onay (onaysız uygula kapalı); sadık temiz; her uygulama tek geri al ve geri alınca tam', async () => {
  const O = await E2E(); if (!O) return yok('C1');
  ['A', 'B', 'C', 'C3'].forEach((f) => {
    const r = O.ai[f]; hatasiz(r, 'ai ' + f);
    r.L.forEach((x) => {
      const ad = f + ' ' + x.k + '/' + x.mod;
      assert.ok(x.toast, ad + ': geri bildirim yok');
      assert.ok(x.adim === 0 || x.adim === 1, ad + ': adım ' + x.adim);
      if (x.adim === 1) assert.equal(x.geriTam, true, ad + ': geri al tam değil');
      if (x.pv && /!/.test(kodlar(x))) { assert.equal(x.onay, true, ad + ': P0 onay kutusu yok'); assert.equal(x.okKapali, true, ad + ': onaysız uygula açık'); }
      if (x.mod === 'bozuk' && x.k !== 'list' && x.adim) assert.ok(/!/.test(kodlar(x)), ad + ': bozuk öneri P0 bulgusuz uygulandı');
      if (x.mod === 'sadik' && x.pv) assert.equal(kodlar(x).indexOf('!'), -1, ad + ': sadık öneride P0 ' + kodlar(x));
      if (!x.degisti) assert.ok(!/kısalttı\.$|zenginleştirdi\.$/.test(x.toast), ad + ': değişmeyen öneri "uyguladım" dedi: ' + x.toast);
    });
  });
  const L = (f, k, m) => O.ai[f].L.find((x) => x.k === k && x.mod === m);
  assert.match(kodlar(L('A', 'note', 'bozuk')), /!OLCU_DEGISTI/);           /* K4: yüzey → hava */
  assert.match(kodlar(L('B', 'note', 'bozuk')), /!DONEM_DARALDI/);          /* K4: 2015–2025 → 2024 */
  assert.match(kodlar(L('C', 'note', 'bozuk')), /!FORMUL_TERS/);            /* K4: LTV/CAC ters */
  assert.match(kodlar(L('C', 'rich', 'bozuk')), /!GETIRI_YENI/);            /* K3: kaynaksız getiri */
  assert.match(kodlar(L('A', 'short', 'bozuk')), /!YER_DUSTU/);             /* K1: Karşıyaka düşer */
  assert.match(kodlar(L('C', 'q', 'bozuk')), /!SAYI_YENI/);                 /* K5: yanlış öncül soruda uyarı, doğrudan eklenmez */
  assert.equal(L('C', 'q', 'bozuk').pv, true);
  assert.equal(L('C', 'short', 'sadik').degisti, false); assert.match(L('C', 'short', 'sadik').toast, /zaten kısa/);
});

test('C2 ağ hatası: not önizlemede yerel taslak diye etiketli (sessiz yedek yok); zenginleştir değişmez; kısalt/soru yereli söyler', async () => {
  const O = await E2E(); if (!O) return yok('C2');
  ['A', 'B'].forEach((f) => {
    const L = (k) => O.ai[f].L.find((x) => x.k === k && x.mod === 'yok');
    assert.equal(L('note').pv, true, f + ' not önizlemesiz'); assert.equal(L('note').yerel, true); assert.match(L('note').toast, /ulaşılamadı.*yerel taslak/);
    assert.equal(L('rich').adim, 0); assert.match(L('rich').toast, /ulaşılamadı; asetat değişmedi/);
    /* MASTER V3 FIX-09 (BİLEREK değişen sözleşme, canlı Faz 4 #11): yerel yedek cümleyi yarıda "…" ile kesmez; güvenli noktalama sınırı yoksa metin değişmez ve ileti bunu söyler. */
    assert.match(L('short').toast, /ulaşılamadı; (?:maddeleri ben kısalttım|güvenle kısaltılabilecek bir yer bulamadım, metin değişmedi)/); assert.match(L('q').toast, /ulaşılamadı; genel bir soru/);
  });
});

/* ---------- D: K8 ---------- */
test('D1 K8: istek sürerken başlık/asetat değişirse ya da önizleme açıkken asetat değişirse öneri uygulanmaz, nedeni söylenir', async () => {
  const O = await E2E(); if (!O) return yok('D1');
  ['A', 'B', 'C'].forEach((f) => {
    const K = O.ai[f].K8; assert.ok(K && K.length >= 4, f + ': K8 yok');
    K.forEach((x) => { assert.equal(x.uygulanmadi, true, f + ' ' + x.ad); assert.equal(x.adim, 0, f + ' ' + x.ad); assert.match(x.toast, /uygulanmadı/, f + ' ' + x.ad); });
  });
});

/* ---------- E: sohbet mesaj durumları, veri kimliği, K7 ---------- */
test('E1 sohbet mesaj durumları: onay → gönderildi · yanıt bekleniyor → öneri hazır / başarısız; tek çağrı; sadık tek geri al', async () => {
  const O = await E2E(); if (!O) return yok('E1');
  ['sadik', 'bozuk', 'yok'].forEach((m) => {
    const r = O.mesaj[m]; hatasiz(r, 'mesaj ' + m); const A = (e) => r.adim.find((x) => x.e === e);
    assert.equal(A('enter').st, 'confirming', m); assert.ok(A('enter').ms.some((x) => /^onay=Gönderim onayı bekleniyor/.test(x)), m + ' onay iletisi');
    assert.equal(A('onay').st, 'thinking'); assert.ok(A('onay').ms.some((x) => /^bekleniyor=Gönderildi · yanıt bekleniyor/.test(x)), m + ' bekleniyor iletisi');
    assert.deepEqual(r.inv, ['sunum-research:sohbet_duzenle'], m + ': çağrı sayısı');
    const son = A('onay+1600');
    if (m === 'sadik') { assert.equal(son.st, 'proposal_ready'); assert.ok(son.ms.some((x) => /^oneri=Öneri hazır/.test(x))); assert.equal(r.uygulaVar, true); assert.equal(r.undoAdim, 1); }
    else { assert.equal(son.st, 'failed', m); assert.ok(son.ms.some((x) => /^basarisiz=Başarısız oldu/.test(x)), m); assert.equal(r.uygulaVar, false, m + ': başarısızda uygula düğmesi'); }
  });
  assert.match(O.mesaj.yok.adim.find((x) => x.e === 'onay+1600').son.metin, /ulaşılamadı/);
});

test('E2 sohbet §8/K7: yüzey→hava önerisi "veri" ile reddedilir (somut gerekçe); fixture A sadık öneri ad denetimine takılmaz', async () => {
  const O = await E2E(); if (!O) return yok('E2');
  const v = O.veri.veri; hatasiz(v, 'veri'); const s = v.adim.find((x) => x.e === 'onay+1600');
  assert.equal(s.st, 'failed'); assert.match(s.son.metin, /Veri kimliği \(yer\/ölçü\/durum\/dönem\/formül\) değişmiş\. .*yüzey.*hava/); assert.equal(v.uygulaVar, false);
  const k = O.veri.sadik; hatasiz(k, 'K7'); assert.equal(k.adim.find((x) => x.e === 'onay+1600').st, 'proposal_ready'); assert.equal(k.uygulaVar, true); assert.equal(k.undoAdim, 1);
  assert.equal(k.adim.find((x) => x.e === 'uygula').st, 'applied');
});

/* ---------- F: yerleşim ---------- */
test('F1 sohbet paneli: geniş ekranda ≈1/3 yan panel, sahne daralır (≥400) ve panelin altına girmez; ≤860 alt sayfa; kapanınca sahne geri gelir', async () => {
  const O = await E2E(); if (!O) return yok('F1');
  [1440, 1280, 1024].forEach((g) => {
    const y = O.yer[g]; hatasiz(y, 'yer ' + g); const P = y.acik.panel, S = y.acik.stage;
    assert.ok(Math.abs(P.w - Math.min(560, Math.max(320, g / 3))) <= 14, g + ': panel ' + P.w);
    assert.ok(P.r <= g && P.y >= 0 && P.b <= y.acik.vh, g + ': panel ekran dışında');
    assert.ok(S.w >= 400, g + ': sahne ' + S.w); assert.ok(S.r - P.x <= 12, g + ': sahne panelin altında ' + S.r + '>' + P.x);
    assert.ok(S.w < y.kapali.stage.w, g + ': sahne daralmadı'); assert.equal(y.kapali2.stage.w, y.kapali.stage.w, g + ': kapanınca geri gelmedi');
  });
  assert.ok(O.yer[1440].acik.stage.w >= 600, '1440 açık sahne ' + O.yer[1440].acik.stage.w);      /* önce 375/486 */
  [820, 390].forEach((g) => {
    const y = O.yer[g]; hatasiz(y, 'yer ' + g); const P = y.acik.panel;
    assert.equal(P.x, 0); assert.equal(P.w, y.acik.vw); assert.equal(P.b, y.acik.vh, g + ': alt sayfa alta yapışık değil');
    assert.ok(P.h <= y.acik.vh * 0.6, g + ': alt sayfa çok yüksek'); assert.ok(y.form.b <= y.acik.vh && y.form.y >= P.y, g + ': yazma alanı görünmüyor');
  });
});

test('F2 katlama: ok işareti CSS (çevrilecek yazı yok), aria-expanded değişir, katlanan panel her genişlikte ekranda kalır', async () => {
  const O = await E2E(); if (!O) return yok('F2');
  [1440, 1280, 1024, 820, 390].forEach((g) => {
    const y = O.yer[g];
    assert.equal(y.dz0.yazi, '', g); assert.equal(y.dz0.ok, '"▾"'); assert.equal(y.dz0.ex, 'true');
    assert.equal(y.dz1.ok, '"▴"'); assert.equal(y.dz1.ex, 'false'); assert.equal(y.dz1.log, false, g + ': katlıyken günlük görünüyor');
    assert.equal(y.dz2.ex, 'true');
    const P = y.dar.panel; assert.ok(P.y >= 0 && P.b <= y.dar.vh && P.h > 30, g + ': katlanan panel ekran dışında ' + JSON.stringify(P));
    if (g > 860) assert.equal(y.dar.stage.w, y.kapali.stage.w, g + ': katlıyken sahne tam genişliğe dönmedi');
  });
});

/* ---------- G: §9 denetim envanteri ---------- */
test('G1 düzen menüsü (A/B/C, 18 düzen): her seçim ya tek adımda uygulanır ve söyler ya da neden açılmadığını söyler', async () => {
  const O = await E2E(); if (!O) return yok('G1');
  ['A', 'B', 'C'].forEach((f) => {
    const r = O.env[f]; hatasiz(r, 'env ' + f); assert.ok(r.L.length >= 18);
    r.L.forEach((x) => {
      const ad = f + ' ' + (x.i + 1) + '. asetat → ' + x.ad;
      assert.ok(x.toast, ad + ': geri bildirim yok');
      if (x.deg) { assert.equal(x.adim, 1, ad); assert.match(x.toast, /düzenine geçti/, ad); } else { assert.equal(x.adim, 0, ad); assert.ok(!/düzenine geçti/.test(x.toast), ad); }
    });
  });
});

test('G2 seçim araçları (renk/boyut/kalın/hiza/sıra/çoğalt): her tık geri bildirim verir; etkisiz tık adım yazmaz ve nedenini söyler', async () => {
  const O = await E2E(); if (!O) return yok('G2');
  ['A', 'B', 'C'].forEach((f) => {
    const r = O.sel[f]; hatasiz(r, 'sel ' + f); assert.ok(r.L.length >= 80, f + ' ' + r.L.length);
    r.L.forEach((x) => {
      const ad = f + ' ' + x.tip + ' ' + x.c; assert.ok(x.toast, ad + ': geri bildirim yok'); assert.ok(x.adim === 0 || x.adim === 1, ad);
      if (x.adim === 0) assert.match(x.toast, /zaten|geçerli değil|en küçük|en büyük|künye/, ad + ': ' + x.toast); else assert.ok(!/zaten/.test(x.toast), ad + ': ' + x.toast);
    });
  });
});

test('G3 kalan denetimler: ekle/zemin/şablon/simge/çoğalt/sil/geri/ileri/boş asetat tek adım; dosya/görsel seçici açılır; aynı zemin adım yazmaz', async () => {
  const O = await E2E(); if (!O) return yok('G3');
  ['A', 'C'].forEach((f) => {
    const r = O.kalan[f]; hatasiz(r, 'kalan ' + f); const B = (c) => r.L.find((x) => x.c === c);
    ['h', 't', 'ul', 'rect', 'ellipse', 'arrow', 'mark'].forEach((t) => { const x = B('[data-add="' + t + '"]'); assert.equal(x.ogeFark, 1, f + ' ' + t); assert.equal(x.adim, 1); assert.equal(x.geriTam, true); });
    assert.ok(B('[data-add="img"]').dosya > 0 && B('[data-temapptx]').dosya > 0, f + ': dosya seçici açılmadı');
    assert.equal(B('[data-imgsearch]').dlg, 'görsel kütüphanesi'); assert.deepEqual(B('[data-imgsearch]').ag, ['sunum-research:images']);
    assert.equal(B('[data-bg="clear"]').adim, 0); assert.match(B('[data-bg="clear"]').toast, /zaten açık zeminde/);
    ['[data-bg="blue"]', '[data-bg="navy"]', '[data-op="dup"]', '[data-op="del"]', '[data-redo]', '[data-blank]'].forEach((c) => { assert.equal(B(c).adim, 1, f + ' ' + c); assert.equal(B(c).geriTam, true, f + ' ' + c); });
    assert.equal(B('[data-undo]').adim, -1);
    assert.equal(r.ikon0, false); assert.equal(r.ikon1, true); assert.equal(B('simge kutusu → ilk simge').adim, 1);
    r.L.filter((x) => /^şablon /.test(x.c)).forEach((x) => assert.equal(x.adim, 1, f + ' ' + x.c + ': şablon seçimi tek geri al adımı değil'));
    assert.equal(B('aynı zemin (açık) tekrar').adim, 0);
  });
});

test('G4 profesyonel pencere: 30 düğme ya çalışır ya kapalı + gerekçeli; kit kaydet/uygula/geri al, profil, koç, sürüm, inceleme', async () => {
  const O = await E2E(); if (!O) return yok('G4');
  const p = O.pq; hatasiz(p, 'pq'); assert.ok(p.L.length >= 30, 'düğme ' + p.L.length);
  p.L.forEach((x) => { assert.ok(!x.hata, x.a + ': ' + x.hata); const tepki = x.dur || x.toast || x.deg || (x.yeni && x.yeni.length) || x.dosya || x.dis || /^data-(mk-kaydet|kc-as|kc-prova-ac|mk-vazgec|kc-vazgec)/.test(x.a); assert.ok(tepki, x.a + ': tepkisiz'); });
  p.L.filter((x) => /^data-hk-is/.test(x.a)).forEach((x) => assert.equal(x.dis, true, x.a + ': profil yokken açık'));
  const B = (a) => p.L.find((x) => x.a === a);
  assert.equal(B('data-kc-uygula').adim, 1); assert.equal(B('data-sv-geri=0').adim, 1); assert.match(B('data-sv-yeni=0').dur, /önceki sunum değişmedi/);
  const S = {}; O.pq2.S.forEach((x) => { S[x.ad] = x; }); hatasiz(O.pq2, 'pq2');
  assert.equal(S['kit adı boş kaydet'].dur, 'Kit adı gerekli.'); assert.equal(S['kit adıyla kaydet'].kitSayi, 1);
  assert.equal(S['kit uygula onay'].adim, 1); assert.equal(S['kit uygula onay'].markaVar, true); assert.equal(S['kit geri al'].tam, true);
  assert.equal(S['profil kaydet'].adim, 0); assert.equal(S['profil kaydet'].uyarlaAcik, true); assert.equal(S['hedef kitleye uyarla'].sohbetAcik, true); assert.deepEqual(S['hedef kitleye uyarla'].ag, []);
  assert.match(S['özel süre 0'].dur, /1–180/); assert.match(S['özel süre 12'].dur, /12 dakika olarak ayarlandı/);      /* önce eski hata kalıyordu */
  assert.equal(S['provaya başla'].prova, true); assert.equal(S['provaya başla'].hedef, '12');
  assert.match(S['inceleme bağlantısı oluştur'].dur, /önce sürüm seç/); assert.deepEqual(S['inceleme bağlantısı oluştur'].ag, []);
  assert.equal(S['koç asetat satırı'].secili, 4);
});

(async () => { await summary(); })();
