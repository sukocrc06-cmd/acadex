/* ==========================================================================
   ACADEX — #81-R2 SON YEREL HAZIRLIK (tests/sunum-81-r2.js)

   NEDEN VAR (04.12.2026, #81-R2 §A):
   (A3) T03 asetat 4 TEXT_OVERFLOW: yazı tipi vermeyen şablonda (Uncover; tema.hf/bf boş) fontYukle sözü hemen çözülüyordu.
        Açılış sığdırması sayfanın temel yazısı (Instrument Sans, yerel @font-face) yüklenmeden yedek yazıyla ölçüp 26 pt'yi
        "sığıyor" diye işaretliyor, yazı yüklenince madde listesi 393 px > 340 px taşıyor ve yeniden sığdırma olmuyordu (fitTaban son = 26).
        PPTX indirme bu yüzden taşma onayı istiyordu. Onay zorla geçilmez; düzeltme ölçümün kendisinde (tabanFont).
   (A4) P0/P1 bulgusu yayın kapısını gerçekten etkiler: P0 olan deste READY/READY_WARN olamaz, pass false; P1 → needs_review.
   (A2) Üretim istemi #81-R2 bütünlük satırı: istenen bölüm içerikle, plan gerçekleşmiş değil, kaynak–metrik/nüfus/birim/dönem/yer
        eşleşmesi, farklı paydalı oranlar karşılaştırılmaz. Satır token-nötrdür (yinelenen atıf kuralı birleştirildi): benchmark-onarim 1.3 değişmeden geçer.
   Çalıştırma:  node tests/sunum-81-r2.js   (gerçek Chrome yoksa C bölümü ATLANDI — geçti sayılmaz)
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const ROOT = path.join(__dirname, '..');
const ink = read('js/acadex-ink.js'), srv = read('supabase/functions/sunum-research/index.ts');
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 60)); return src.replace(a, b); };
const KODLAR = ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10'];
const deste = (k) => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/b80', k + '.deck.json'), 'utf8'));

test('A2 istem: bütünlük satırı yazım isteminde, tek satır; eski akademik atıf kuralı parantez kuralıyla birleşti (yasak kaybolmadı)', () => {
  const m = srv.match(/\n- INTEGRITY: ([^\n]*)/); assert.ok(m, 'INTEGRITY satırı yok');
  ['requested section shows its content', 'Plans and assumed costs stay planned', 'metric, population, unit, period and place', 'different denominators'].forEach((p) => assert.ok(m[1].includes(p), p));
  assert.ok(m[1].length < 300, 'satır kısa kalmalı (token bütçesi)');
  assert.ok(srv.includes('"(Yılmaz et al., 2023)"; naming the reporting institution is fine)'), 'akademik atıf yasağı parantez kuralında');
  assert.ok(!srv.includes('- Do not write academic citations such as'), 'yinelenen satır geri gelmedi');
});
test('A3 kaynak: yazı tipsiz şablonda fontYukle temel yazıyı bekler (tabanFont, FONT_SURE sınırlı)', () => {
  assert.ok(ink.includes('if (!fs.length) return fontSure(tabanFont()).then(function () { return { ok: true, aileler: [], hata: [] }; });'));
  assert.ok(/var tabanFont = function \(\) \{[\s\S]{0,900}document\.fonts\.load\(w \+ ' 16px "' \+ f \+ '"', FONT_ORNEK\)/.test(ink));
});

const son = '  if (me()) boot();\n\n  })();';
const kanca = "  window.__X = { yukle: function (D) { deck = D; renderAll(); }, hz: function () { return yaziHazirSoz(); }, " +
  "durum: function () { var d = deck, tq = teknikQA(d, 'deste'), y = yayinKarar(d, tq), et = etkinKalite(d.quality, tq), r = teknikRapor(d, tq); " +
  "var t = []; d.slides.forEach(function (s, i) { s.els.forEach(function (e) { if ((e.type === 'ul' || e.type === 't' || e.type === 'h') && e.text && !e.muted && overflows(e, s)) t.push((i + 1) + ':' + e.id + '@' + e.size); }); }); " +
  "return { tasma: t, tq: (tq.issues || []).filter(function (z) { return z.code === 'TEXT_OVERFLOW'; }).length, y: { durum: y.durum, p0: y.p0, p1: y.p1, kod: y.kod }, izin: yayinIzin(et, y), pass: r ? r.pass : null, " +
  "zorla: (function () { var ic = qaIcerik(d); var e0 = (ic && ic.bulgu || []).filter(function (z) { return z.severity === 'error'; }).length; return { icErr: e0 }; })() }; } };\n";
const sayfaKos = async (Z, ad, govde) => Z.kos(ad + '.html', ad, Z.sayfa('ok', 1, 0, govde), ['--virtual-time-budget=60000']);

if (!CHROME) console.log('  ATLANDI  C1–C4 (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.');
else {
  const ac = (src, D) => { const Z = duzenek({ ink: src.replace(son, kanca + son) });
    return sayfaKos(Z, 'r2' + Math.random().toString(36).slice(2, 7), `await sakin(); var X = window.__X; X.yukle(${JSON.stringify(D)}); await X.hz(); await bekle(800); R.o = X.durum();`).finally(() => Z.temizle()); };
  test('C1 T03 açılış (Uncover, yazı tipsiz şablon): asetat 4 madde listesi küçülür, hiçbir öğe taşmaz, teknik denetimde TEXT_OVERFLOW yok', async () => {
    const r = await ac(ink, deste('T03')); assert.ok(r.o, JSON.stringify(r).slice(0, 300));
    assert.deepEqual(r.o.tasma, []); assert.equal(r.o.tq, 0);
  });
  test('C2 mutasyon: temel yazı beklenmezse (eski davranış) T03 asetat 4 yine taşar — test gerçek yarışı yakalıyor', async () => {
    const m = degis(ink, 'if (!fs.length) return fontSure(tabanFont()).then(function () { return { ok: true, aileler: [], hata: [] }; });', 'if (!fs.length) return Promise.resolve({ ok: true, aileler: [], hata: [] });');
    const r = await ac(m, deste('T03')); assert.ok(r.o.tasma.some((x) => /^4:/.test(x)), JSON.stringify(r.o.tasma)); assert.ok(r.o.tq >= 1);
  });
  test('C3 10 deste (T01–T10) açılış: TEXT_OVERFLOW yok; P0 varsa durum not_ready, yayın izni ve pass false; P1 varsa ready olamaz', async () => {
    const sat = [];
    for (const k of KODLAR) {
      const r = await ac(ink, deste(k)); const o = r.o; assert.ok(o, k + ' ' + JSON.stringify(r).slice(0, 200));
      sat.push(k + ' ' + o.y.durum + ' p0=' + o.y.p0 + ' p1=' + o.y.p1 + ' taşma=' + o.tq);
      assert.equal(o.tq, 0, k + ' taşma ' + JSON.stringify(o.tasma));
      if (o.y.p0 > 0) { assert.equal(o.y.durum, 'not_ready', k); assert.equal(o.izin, false, k); assert.equal(o.pass, false, k); }
      else if (o.y.p1 > 0) { assert.equal(o.y.durum, 'needs_review', k); assert.equal(o.izin, false, k); }
      if (o.zorla.icErr > 0) assert.equal(o.y.durum, 'not_ready', k + ' içerik error bulgusu var ama kapı açık');
    }
    if (process.env.RAPOR) console.log(sat.map((x) => '        ' + x).join('\n'));
  });
  test('C4 mutasyon: P0 sınıflaması gevşetilirse (error → P2) P0\'lı deste hazır görünür; asıl kod not_ready der', async () => {
    const m = degis(ink, "if (onem === 'error') return src === 'visual' ? 1 : 0;", "if (onem === 'error') return 2;");
    let yakalandi = 0;
    for (const k of KODLAR) { const a = await ac(ink, deste(k)), b = await ac(m, deste(k));
      if (a.o.y.p0 > 0 && a.o.y.kod.p0.some((c) => !/^(DECK_|EXPORT_|PDF_PAGE|QA_UNREADABLE)/.test(c))) { assert.equal(a.o.y.durum, 'not_ready'); if (b.o.y.durum !== 'not_ready') yakalandi++; }
      if (yakalandi) break; }
    assert.ok(yakalandi >= 1, 'mutasyon hiçbir destede fark yaratmadı');
  });
}
summary();
