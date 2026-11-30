/* ==========================================================================
   ACADEX — SON QA KALICI ÖZET: GERÇEK KAYIT / YÜKLEME (tests/sunum-sonqa-kalici.js)

   NEDEN VAR (#74-R1, 30.11.2026):
     Son QA'nın (Gemini) kısa özeti mevcut quality_report JSON'una (.sonqa) mevcut kayıt yoluyla yazılır; göç yok.
     "Kalıcı" demek için birim testi yetmez: bu dosya başsız Chrome + durumlu sahte hesapla (tests/_capraz-duzenek.js)
     gerçek store.push / fetchDeck yolunu koşar.
       K1  A cihazı: tamam koşu → d.sonqa (temiz alanlar), yerel kayıt + hesaba yazım saveNow olmadan; kayıtta
           açıklama/kanıt/görüntü yok; teknik/icerik/yayin yanında durur; geçersiz kod / error / asetat dışı bulgu atılır
       K2  kayıttan önceki yayın kapısı = hesaptaki quality_report.yayin = B cihazında yeniden hesaplanan kapı
       K3  B cihazı (başka profil): özet yüklenir, girdi özeti (h) eşleşir, açılışta model çağrısı yok, pencere "kayıtlı"
       K4  B'de başarısız yeni koşu (kota) kayıtlı özeti ve kapıyı değiştirmez
       K5  deste değişince özet kullanılmaz, sonraki kayıtta .sonqa yazılmaz; kapı AI bulgusuz hesaplanır
     Hiçbir testte canlı model çağrısı yok (final_qa sahte). Chrome yoksa AÇIKÇA atlanır (geçti sayılmaz).
   Çalıştırma:  node tests/sunum-sonqa-kalici.js
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner } = require('./_ts-extract.js');
const { CHROME, yeniSunucu, duzenek } = require('./_capraz-duzenek.js');

const ROOT = path.join(__dirname, '..');
const { test, summary } = makeRunner();

if (!CHROME) {
  console.log('  ATLANDI  K1–K5 (başsız Chrome): Chrome bulunamadı — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.');
  summary();
} else (async () => {
  const { W, sayfa, temizle } = duzenek();
  const H2C = pathToFileURL(path.join(ROOT, 'node_modules/html2canvas/dist/html2canvas.min.js')).href;
  const KANCA_FQ = `  window.__FQ = { sonQa: sonQa, taze: fqTaze, kayitli: fqKayitli, anahtar: fqAnahtar, bulgu: sonQaBulgu, kos: function () { return fqKos; }, yayin: function (d) { var r = teknikRapor(d, teknikOzet(d)); return r && r.yayin; } };\n`;
  const fqSayfa = (port, govde) => {
    let h = sayfa('ok', port, 0, govde); const r = (a, b) => { assert.equal(h.split(a).length, 2, 'sayfa: ' + a.slice(0, 50)); h = h.replace(a, () => b); };
    r('  window.__S = { set:', KANCA_FQ + '  window.__S = { set:');
    r('<script>window.currentUser =', '<script src="' + H2C + '"></script>\n<script>window.currentUser =');
    return h;
  };
  const kos = (dosya, prof, icerik) => new Promise((res, rej) => {
    fs.writeFileSync(path.join(W, dosya), icerik);
    execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(W, 'prof-' + prof), '--allow-file-access-from-files', '--virtual-time-budget=240000', '--dump-dom', pathToFileURL(path.join(W, dosya)).href], { maxBuffer: 64 << 20, timeout: 300000 }, (e, out) => {
      if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error(dosya + ': diag yok'));
      res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&')));
    });
  });
  const TR = [{ k: 'cover', t: 'Sürdürülebilir şehirler', b: [] },
    { k: 'list', t: 'Şehirler neden kilit?', b: ['Dünya nüfusunun yarısından fazlası şehirlerde yaşıyor', 'Enerji tüketiminin yaklaşık üçte ikisi kentlerden', 'İklim uyumu kararları yerel yönetimlerde veriliyor'] },
    { k: 'list', t: 'Kentsel ısı adası', b: ['Asfalt ve beton gündüz ısıyı depolayıp gece salıyor', 'Şehir merkezi kırsala göre 3–5 °C daha sıcak olabiliyor', 'En çok etkilenenler yaşlılar ve dış mekân çalışanları'] },
    { k: 'two', t: 'Ağaç mı beyaz çatı mı?', b: ['Gölge yaratır', 'Nemi artırır', 'Hızlı uygulanır', 'Ucuzdur'], heads: ['Ağaç', 'Beyaz çatı'], split: 2 },
    { k: 'list', t: 'Sonuç ve öneriler', b: ['Isı haritası olmadan yatırım önceliklendirilmemeli', 'Gölge ve su çözümleri birlikte planlanmalı', 'Her proje ölçümle izlenmeli'] },
    { k: 'end', t: 'Teşekkürler', b: [] }];
  const PM = { title: 'SonQA', sub: 't', lang: 'tr', source: 'topic', sourceId: null, yol: { k: 'research', yedek: 0 }, sources: [], istek: 6 };
  const KALITE = { version: 11, quality: { score: 84, issues: [], pass: true } };
  const KAYNAK = [{ sid: 's-ab12', n: 1, url: 'https://example.org/isi', title: 'Kentsel ısı raporu', parca: [{ pid: 'p1', metin: 'Şehir merkezi kırsala göre 3–5 °C daha sıcak', rol: 'aday' }] }];
  const SURUM = 'gemini-3.5-flash-lite-preview-11-2026';
  /* sahte final_qa: iki geçerli bulgu + istemcinin atması gereken üç (bilinmeyen kod, error önemi, asetat dışı) */
  const FQ_YANIT = {
    tamam: `return Promise.resolve({ data: { durum: 'tamam', rid: 'r', model: 'gemini-3.5-flash-lite', surum: '${SURUM}', ms: 2100, tok: { gir: 2400, cik: 310, dusun: 0, top: 2710 },
      son_qa: { v: 1, saglayici: 'gemini', profil: null, kapsam: [], bulgular: [
        { code: 'AI_TITLE_MISMATCH', severity: 'warning', slide: 3, evidence: 'KANIT-GIZLI', confidence: 0.8, explanation: 'ACIKLAMA-GIZLI', action: 'EYLEM-GIZLI' },
        { code: 'AI_CLAIM_UNSUPPORTED', severity: 'info', slide: 3, sid: 's-ab12', evidence: '3–5 °C', confidence: 0.6, explanation: 'ACIKLAMA-2' },
        { code: 'AI_FOO', severity: 'warning', slide: 2 }, { code: 'AI_OVERLAP', severity: 'error', slide: 2 }, { code: 'AI_OVERLAP', severity: 'warning', slide: 99 } ] } } });`,
    kota: "return Promise.resolve({ data: { durum: 'kota', rid: 'r', model: 'gemini-3.5-flash-lite' } });",
  };
  const ONCU = (sen) => `
    window.__inv = []; window.__fqGovde = null; window.__hata = []; window.__say = { saveLocal: 0, push: 0 }; var FQ = window.__FQ;
    var ce = console.error; console.error = function () { window.__hata.push(Array.prototype.slice.call(arguments).map(String).join(' ').slice(0, 200)); return ce.apply(console, arguments); };
    window.addEventListener('error', function (e) { window.__hata.push('onerror ' + (e.message || '')); });
    window.addEventListener('unhandledrejection', function (e) { window.__hata.push('unhandled ' + String(e.reason && e.reason.message || e.reason)); });
    window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; window.__inv.push(name + ':' + (b.action || 'research'));
      if (b.action === 'critique') return Promise.resolve({ data: JSON.parse(${JSON.stringify(JSON.stringify(KALITE))}) });
      if (b.action === 'plan') return Promise.resolve({ data: { plan: null, durum: 'kapali', rid: 'r' } });
      if (b.action === 'gorsel_qa') return Promise.resolve({ data: { gorsel: null, durum: 'kapali', rid: 'r' } });
      if (b.action === 'final_qa') { window.__fqGovde = { k: Object.keys(b).sort(), h: b.h, kaynak: b.kaynaklar, n: b.asetatlar.length }; ${FQ_YANIT[sen]} }
      return Promise.resolve({ data: {} }); };
    var bitir = async function () { for (var k = 0; k < 1800 && FQ.kos(); k++) await bekle(100); await bekle(200); };
    var s0 = S.store.saveLocal, p0 = S.store.push;
    S.store.saveLocal = function () { window.__say.saveLocal++; return s0.apply(this, arguments); }; S.store.push = function () { window.__say.push++; return p0.apply(this, arguments); };
    var pencere = async function () { d.querySelector('[data-audit]').click(); await bekle(300); var f = d.querySelector('[data-fq]'), o = f ? { kayitli: !!f.querySelector('[data-fq-durum="kayitli"]'), son: (f.querySelector('[data-fq-son]') || { getAttribute: function () { return null; } }).getAttribute('data-fq-son'),
      model: (f.querySelector('[data-fq-model]') || {}).textContent || null, metin: f.textContent.replace(/\\s+/g, ' ').trim() } : null; d.querySelector('[data-au-x]') && d.querySelector('[data-au-x]').click(); await bekle(100); return o; };
    await sakin();
  `;
  /* A: bas → kaynak kaydı ekle ve kaydet → elle son QA (tamam) → sonQa'nın kendi kaydı hesaba gider (saveNow yok) */
  const A = ONCU('tamam') + `d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(${JSON.stringify(TR)}, ${JSON.stringify(PM)}); S.bas('new'); await sakin(); await bekle(3000); await dur(1500);
    var D = S.deck(); await bitir();
    D.kaynaklar = JSON.parse(${JSON.stringify(JSON.stringify(KAYNAK))}); S.dirty(); await bekle(800); S.saveNow(); await bekle(3500); await dur(1500);
    R.yayinOnce = FQ.yayin(D); R.oto = window.__inv.filter(function (x) { return x === 'sunum-research:final_qa'; }).length;
    var say0 = JSON.parse(JSON.stringify(window.__say)), inv0 = window.__inv.length;
    await FQ.sonQa(true); await bitir();
    R.sonqa = D.sonqa; R.h = FQ.anahtar(D); R.kalici = (FQ.taze(D) || {}).kalici; R.bulgu = FQ.bulgu(D).map(function (z) { return z.code + '@' + z.slide + '@' + z.severity; }).sort();
    R.yayin = FQ.yayin(D); R.govde = window.__fqGovde; R.fqCagri = window.__inv.slice(inv0).filter(function (x) { return x === 'sunum-research:final_qa'; }).length;
    await bekle(2500); await dur(1500);
    R.say = { saveLocal: window.__say.saveLocal - say0.saveLocal, push: window.__say.push - say0.push };
    var yerel = null; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i), v = localStorage.getItem(k); if (/\\.d\\./.test(k) && v && v.indexOf('"sonqa"') >= 0) yerel = JSON.parse(v).sonqa; }
    R.yerel = yerel; R.ui = await pencere(); R.hata = window.__hata;
  `;
  /* B: aynı hesap, temiz profil — hesaptan açılır; çağrı yok; kapı aynı; başarısız koşu kapıyı değiştirmez; düzenleme özeti bayatlatır */
  const B = ONCU('kota') + `await dur(4000); await bekle(2500); await dur(500); var D = S.deck();
    R.yuklu = D && D.sonqa || null; R.h = FQ.anahtar(D); R.kayitli = !!FQ.kayitli(D); R.taze = FQ.taze(D);
    R.bulgu = FQ.bulgu(D).map(function (z) { return z.code + '@' + z.slide + '@' + z.severity; }).sort(); R.yayin = FQ.yayin(D); R.ui = await pencere();
    R.acilisCagri = window.__inv.filter(function (x) { return x === 'sunum-research:final_qa'; }).length; R.kaynak = D.kaynaklar;
    var s1 = JSON.stringify(D.sonqa); await FQ.sonQa(true); await bitir();
    R.kota = { durum: (FQ.taze(D) || {}).durum, ayni: s1 === JSON.stringify(D.sonqa), bulgu: FQ.bulgu(D).map(function (z) { return z.code + '@' + z.slide + '@' + z.severity; }).sort(), yayin: FQ.yayin(D), ui: await pencere(),
      cagri: window.__inv.filter(function (x) { return x === 'sunum-research:final_qa'; }).length };
    var h = D.slides[2].els.filter(function (e) { return e.type === 'h'; })[0]; h.text = h.text + ' (yeni)'; S.dirty(); await bekle(800); S.saveNow(); await bekle(3500); await dur(1500);
    R.bayat = { kayitli: !!FQ.kayitli(D), bulgu: FQ.bulgu(D), yayin: FQ.yayin(D), ui: await pencere() }; R.hata = window.__hata;
  `;
  const H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  const T = {};
  try {
    const port = H.srv.address().port;
    T.A = await kos('fq-A.html', 'fq-A', fqSayfa(port, A));
    T.dbA = JSON.parse(JSON.stringify(H.DB.presentations.map((p) => p.quality_report || null)));
    T.B = await kos('fq-B.html', 'fq-B', fqSayfa(port, B));
    T.dbB = JSON.parse(JSON.stringify(H.DB.presentations.map((p) => p.quality_report || null)));
  } finally { H.srv.close(); temizle(); }
  const qrA = () => { const s = T.dbA.filter((q) => q && q.sonqa); assert.equal(s.length, 1, 'hesapta .sonqa: ' + JSON.stringify(T.dbA.map((q) => q && Object.keys(q)))); return s[0]; };

  test('K1 A cihazı: tamam koşu temiz özeti yazar; yerel kayıt + hesaba yazım sonQa\'nın kendi kaydıyla (saveNow yok); açıklama/kanıt/görüntü kayda girmez; geçersiz bulgular atılır', () => {
    const a = T.A; assert.ok(!a.hata || !a.hata.length, JSON.stringify(a.hata));
    assert.equal(a.fqCagri, 1, 'elle koşu tek çağrı'); assert.ok(a.oto <= 1, 'yeni basımın otomatik koşusu en çok bir');
    assert.equal(a.govde.h, a.h, 'gönderilen h = istemci girdi özeti'); assert.deepEqual(a.govde.kaynak, [{ sid: 's-ab12', parca: ['Şehir merkezi kırsala göre 3–5 °C daha sıcak'] }]);
    assert.deepEqual(Object.keys(a.sonqa).sort(), ['bulgu', 'durum', 'gk', 'h', 'kapsam', 'kip', 'metinYalniz', 'model', 'profil', 'saglayici', 'soz', 'surum', 't', 'tok', 'v']);      /* #74-R5 (R5-05): sözleşme sürümü, kip, görsel kapsam sayıları */
    assert.ok(Number.isInteger(a.sonqa.soz) && a.sonqa.soz >= 3, 'soz: ' + a.sonqa.soz); assert.ok(['kor', 'butunlesik'].includes(a.sonqa.kip), 'kip: ' + a.sonqa.kip);
    assert.ok(a.sonqa.gk === null || (typeof a.sonqa.gk === 'object' && Object.values(a.sonqa.gk).every((x) => typeof x === 'number')), 'gk yalnız sayı: ' + JSON.stringify(a.sonqa.gk));
    assert.equal(a.sonqa.model, 'gemini-3.5-flash-lite'); assert.equal(a.sonqa.surum, SURUM); assert.equal(a.sonqa.h, a.h);
    assert.deepEqual(a.sonqa.bulgu, [[3, 'AI_TITLE_MISMATCH', 'warning', null], [3, 'AI_CLAIM_UNSUPPORTED', 'info', 's-ab12']]);
    assert.deepEqual(a.bulgu, ['AI_CLAIM_UNSUPPORTED@3@info', 'AI_TITLE_MISMATCH@3@warning']);
    assert.equal(a.kalici, true, 'kaydedildi bayrağı'); assert.ok(a.say.saveLocal === 0 && a.say.push >= 1, 'saveCur + queueCloud yolu: ' + JSON.stringify(a.say));
    assert.deepEqual(a.yerel, a.sonqa, 'yerel kopyada aynı özet');
    const qr = qrA(); assert.deepEqual(qr.sonqa, a.sonqa, 'hesaptaki özet = bellekteki');
    assert.ok(qr.teknik && qr.teknik.v === 1 && qr.icerik && qr.yayin && typeof qr.score === 'number', 'diğer alanlar yerinde: ' + Object.keys(qr));
    const j = JSON.stringify(qr.sonqa); assert.ok(!/GIZLI|ACIKLAMA|3–5|base64|data:image|AIza/.test(j), j);
    assert.ok(a.ui && /kaydedildi/.test(a.ui.metin), 'pencere "kaydedildi" der');
  });
  test('K2 yayın kapısı: kayıttan önce (A) = hesaptaki quality_report.yayin = B\'de yeniden hesaplanan; AI bulgusu P0 yaratmaz', () => {
    const qr = qrA(); assert.deepEqual(qr.yayin, T.A.yayin, 'kayıt öncesi = hesap'); assert.deepEqual(T.B.yayin, qr.yayin, 'yükleme sonrası = hesap');
    const o = T.A.yayinOnce, y = T.A.yayin; assert.ok(y.kod.p1.includes('AI_TITLE_MISMATCH'), 'AI uyarısı P1: ' + JSON.stringify(y));
    assert.equal(y.p0, o.p0, 'P0 sayısını AI değiştirmez'); assert.deepEqual(y.kod.p0, o.kod.p0); assert.ok(!y.kod.p0.some((c) => /^AI_/.test(c)), 'AI kodu P0 olamaz');
  });
  test('K3 B cihazı: özet hesaptan yüklenir, girdi özeti eşleşir, açılışta son QA çağrısı yok, pencere kayıtlı özeti model · sürümle gösterir', () => {
    const b = T.B; assert.ok(!b.hata || !b.hata.length, JSON.stringify(b.hata));
    assert.deepEqual(b.yuklu, T.A.sonqa, 'yüklenen özet'); assert.equal(b.h, T.A.h, 'aynı deste aynı girdi özeti'); assert.equal(b.kayitli, true); assert.equal(b.taze, null, 'yeni oturumda tam sonuç yok');
    assert.deepEqual(b.bulgu, T.A.bulgu); assert.equal(b.acilisCagri, 0, 'açılışta model çağrısı');
    assert.ok(b.ui && b.ui.kayitli, 'pencere kayıtlı: ' + JSON.stringify(b.ui)); assert.ok(b.ui.model && b.ui.model.includes(SURUM), 'model · sürüm');
  });
  test('K4 B\'de başarısız yeni koşu (kota): kayıtlı özet, bulgular ve kapı değişmez; pencere başarısızlığı da söyler', () => {
    const k = T.B.kota; assert.equal(k.durum, 'kota'); assert.equal(k.cagri, 1, 'tek çağrı, yeniden deneme yok'); assert.ok(k.ayni, 'özet silinmedi/değişmedi');
    assert.deepEqual(k.bulgu, T.A.bulgu); assert.deepEqual(k.yayin, qrA().yayin); assert.ok(k.ui.kayitli && k.ui.son === 'kota', JSON.stringify(k.ui));
  });
  test('K5 deste değişince özet kullanılmaz; sonraki kayıtta .sonqa yazılmaz, diğer alanlar kalır; kapı AI bulgusuz', () => {
    const z = T.B.bayat; assert.equal(z.kayitli, false); assert.deepEqual(z.bulgu, []); assert.ok(z.ui && !z.ui.kayitli);
    const son = T.dbB.filter(Boolean); assert.equal(son.length, 1); assert.equal(son[0].sonqa, undefined, 'bayat özet hesaba yeniden yazıldı');
    assert.ok(son[0].teknik && son[0].icerik && son[0].yayin); assert.deepEqual(son[0].yayin, z.yayin, 'hesaptaki kapı = bellekteki');
  });

  summary();
})().catch((e) => { console.error(e); process.exit(1); });
