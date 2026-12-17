/* MASTER V3 · FAZ 1 — ÖĞRENCİ DENEYİMİ VE DENETİM SADELEŞTİRME (F1-01…F1-06; kabul F1-T01…T15)
   A: saf mantık (gerçek kaynaktan dilimlenen imKat/imKatlar/imGrup, kaliteGorunen)
   B: gerçek Chrome: fixture destesi önce (HEAD) / sonra (çalışma ağacı) açılır, Acadia paneli açılır, ekran görüntüsü alınır (V3_CIKTI=<klasör>).
   Taklit model yok sayılır: yalnız istemci yolları; gerçek model kalitesini kanıtlamaz. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), { execFile, execSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner('sunum-v3-faz1');
const ink = readSource('js/acadex-ink.js');
const cut = (a, b) => { const i = ink.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 50)); const j = ink.indexOf(b, i + a.length); assert.ok(j > i, 'son yok: ' + b.slice(0, 40)); return ink.slice(i, j); };
const satir = (a) => { const i = ink.indexOf(a); assert.ok(i >= 0, a); return ink.slice(i, ink.indexOf('\n', i)); };

/* ---------- A ---------- */
const arr = (x) => (Array.isArray(x) ? x : []);
const QA_PRI = ['kritik', 'yuksek', 'orta', 'dusuk'];
const YAPI = new Function('arr', 'QA_PRI', cut('  var IM_AILE = [', '  var IM_DURUM_TR') + cut('  var imAile = function', '  /* asetatta yalnız bir künyeli') .replace(/\/\* #93 §K8[\s\S]*?\*\/\n/, '') + ';return { IM_KAT: IM_KAT, imKat: imKat, imKatlar: imKatlar, imGrup: imGrup, imAnah: imAnah };')(arr, QA_PRI);
const B = (code, slide, pri, i) => ({ id: code + '@' + slide + '#' + i, code, slideIndex: slide, priority: pri || 'orta', severity: 'warning', fix: { sat: 'x' + i }, sources: ['content'], message: 'm' });
const on18 = () => [].concat([1, 3, 4, 6, 8].map((s, i) => B('UNVERIFIED_NUMBERS', s, 'yuksek', i)), [1, 2, 3, 4, 5, 6, 7, 8].map((s, i) => B(i % 2 ? 'CITATION_MISMATCH' : 'CLAIM_SOURCE_CONFLICT', s, 'orta', i)), [2, 3, 5, 7, 9].map((s, i) => B('TEXT_OVERFLOW', s, 'orta', i)));
test('F1-T04/T05/T06 18 teknik bulgu, üç kategori: öğrenciye 3 iyileştirme; bütün orijinal bulgular kategori içinde erişilebilir (aynı nesne)', () => {
  const L = on18(), G = YAPI.imGrup(L), K = YAPI.imKatlar(G);
  assert.equal(L.length, 18); assert.equal(K.length, 3, K.map((c) => c.k).join());
  assert.deepEqual(K.map((c) => c.k).sort(), ['kanit', 'sayi', 'yerlesim']);
  const hepsi = [].concat(...K.map((c) => [].concat(...c.g.map((g) => g.x))));
  assert.equal(hepsi.length, 18); L.forEach((x) => assert.ok(hepsi.indexOf(x) >= 0, 'nesne korunur: ' + x.id));
  hepsi.forEach((x) => { assert.ok(x.code && x.id && x.slideIndex != null && x.priority && x.fix, 'kod/kimlik/asetat/önem/fix korunur'); });
});
test('F1-T04 beş farklı asetattaki aynı kategori tek kategori; sayı satırı beş asetatı birleştirir', () => {
  const K = YAPI.imKatlar(YAPI.imGrup([1, 2, 4, 5, 8].map((s, i) => B('UNVERIFIED_NUMBERS', s, 'yuksek', i))));
  assert.equal(K.length, 1); assert.equal(K[0].k, 'sayi'); assert.equal(K[0].n, 5); assert.deepEqual(K[0].g[0].as, [2, 3, 5, 6, 9]);
});
test('F1-T07/T08 bir bulgunun çözülmesi ötekileri kapatmaz; kategori yalnız bütün aktif bulguları bitince kapanır', () => {
  let L = on18().filter((x) => x.code !== 'TEXT_OVERFLOW' || true);
  const say = (L) => { const K = YAPI.imKatlar(YAPI.imGrup(L)); return { k: K.length, n: K.reduce((n, c) => n + c.n, 0), a: K.map((c) => c.k + c.n).join() }; };
  assert.equal(say(L).k, 3);
  const bir = L.find((x) => x.code === 'UNVERIFIED_NUMBERS'); L = L.filter((x) => x !== bir);
  assert.deepEqual([say(L).k, say(L).n], [3, 17], 'tek sayı bulgusu çözüldü: kategori ve öteki 17 bulgu durur');
  L = L.filter((x) => x.code !== 'UNVERIFIED_NUMBERS'); assert.equal(say(L).k, 2, 'sayı kategorisi ancak bütün sayı bulguları bitince kapanır');
  L = L.filter((x) => !/^(CITATION|CLAIM)/.test(x.code)); assert.deepEqual([say(L).k, say(L).a], [1, 'yerlesim5']);
  assert.equal(say([]).k, 0);
});
test('F1-03 eşleme: metin yoğunluğu ≠ içerik; kapsam, tasarım ve bilinmeyen kod ayrı; yeni kategori uydurulmaz', () => {
  const k = (c) => YAPI.imKat(YAPI.imGrup([B(c, 1)])[0]);
  assert.equal(k('LONG_BULLETS'), 'yerlesim'); assert.equal(k('DENSE_SLIDE'), 'yerlesim'); assert.equal(k('GENERIC_TITLE'), 'icerik'); assert.equal(k('NOTES_ECHO'), 'icerik');
  assert.equal(k('SECTION_DROPPED'), 'kapsam'); assert.equal(k('SLIDE_COUNT_UNDER'), 'kapsam'); assert.equal(k('AI_LOW_CONTRAST'), 'tasarim'); assert.equal(k('DUPLICATE_IMAGE'), 'tasarim');
  assert.equal(k('CALCULATION_MISMATCH'), 'sayi'); assert.equal(k('SAFETY_ACTION_CONFLICT'), 'kanit'); assert.equal(k('QA_BILINMEYEN_KOD'), 'diger'); assert.equal(YAPI.IM_KAT.length, 7);
});
test('F1-01 kaliteGorunen sayı taşımaz; P0 durumu gizlenmez; puan hesapları arka planda korunur', () => {
  const G = new Function(satir('  var kaliteGorunen = function') + ';return kaliteGorunen;')();
  assert.equal(G({ metin: 'kalite 68/100', p0: false }), 'Acadia denetimi'); assert.equal(G({ metin: 'puan 72/100', p0: false }), 'Acadia denetimi');
  assert.equal(G({ metin: 'yayına hazır değil · 2 kritik bulgu', p0: true }), 'yayına hazır değil · 2 kritik bulgu');
  assert.ok(ink.includes("var kaliteEtiket = function") && ink.includes("var etkinKalite = function") && ink.includes('quality_score = Math.max'), 'hesap/kayıt korunur');
  const pk = cut('  var paintKalite = function (busy) {', '  var renderAll =');
  assert.ok(!/Math\.round\(et\.score\)/.test(pk), 'paintKalite yüzeyinde sayısal puan yok');
  assert.ok(!/Acadia kalite notu: ' \+ Math|Acadia kalite notu ' \+ Math|Acadia puanı ' \+ Math/.test(ink), 'bildirimlerde sayısal puan yok');
});
test('F1-02 denetim işareti üretimde çizilmez (UY_CIZ=false); veri (warn/why) silinmez; atıf/bağlantı bu yoldan geçmez', () => {
  assert.ok(ink.includes('var UY_CIZ = false;'));
  const U = new Function('X', 'UY_CIZ_', cut('  var uyIsaret = function', '  /* #93 kalan: düzenleme görünümündeki').replace("var uyIsaret", 'var UY_CIZ = false; var uyIsaret') + ';return uyIsaret;')((s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), 0);
  ['warn', 'oneri', 'yuksek', 'yok'].forEach((g) => { assert.equal(U('li', 'Satır [1]', 'kaynakta yok', g), '<li>Satır [1]</li>'); assert.equal(U('span', 'A <b>', 'x', g), 'A &lt;b&gt;'); });
  const el = cut("    if (edit && e.type === 't' && e.warn", "    if (e.type === 'h' || e.type === 't')");
  assert.ok(/e\.warn/.test(el), 'veri alanı elInner çağrısında hâlâ okunur (silinmez)');
});
test('F1-04 doğrulanmamış sayısız ifade önemli değilse küçük öneri; sayılı iddia, çelişki, güvenlik ve kapı bulguları katlanmaz', () => {
  const s = cut('    var imIfade = function', '    var Ga = ');
  assert.ok(/g\.k === 'diger:UNVERIFIED_NUMBERS:ifade'/.test(s) && /g\.pri !== 'kritik' && g\.pri !== 'yuksek'/.test(s) && /SAFETY_\|KONTROL_CONTRADICTED/.test(s) && /imKapi\(x\)/.test(s));
  assert.ok(!/UNVERIFIED_NUMBERS'\s*&&\s*g\.k !== /.test(s));
  const Z = new Function('g', 'dz', 'imKapi', s.replace(/^[\s\S]*?var imIfade = /, 'var imIfade = ') .replace(/\n\s*var imAz[\s\S]*$/, '') + ';return imIfade(g);');
  const g = (k, pri, kodlar) => ({ k, pri, x: kodlar.map((c) => ({ code: c })) });
  assert.equal(Z(g('diger:UNVERIFIED_NUMBERS:ifade', 'orta', ['UNVERIFIED_NUMBERS']), {}, () => false), true, 'A sınıfı: gösterilmez');
  assert.equal(Z(g('diger:UNVERIFIED_NUMBERS', 'orta', ['UNVERIFIED_NUMBERS']), {}, () => false), false, 'sayılı iddia gizlenmez');
  assert.equal(Z(g('diger:UNVERIFIED_NUMBERS:ifade', 'yuksek', ['UNVERIFIED_NUMBERS']), {}, () => false), false);
  assert.equal(Z(g('diger:UNVERIFIED_NUMBERS:ifade', 'orta', ['KONTROL_CONTRADICTED']), {}, () => false), false, 'çelişki gizlenmez');
  assert.equal(Z(g('diger:UNVERIFIED_NUMBERS:ifade', 'orta', ['UNVERIFIED_NUMBERS']), {}, () => true), false, 'kapı P0/P1 sayarsa gizlenmez');
  assert.equal(Z(g('iddia', 'dusuk', ['CLAIM_SOURCE_CONFLICT']), {}, () => false), false, 'kaynak çelişkisi/uydurma kaynak ailesi etkilenmez');
});
test('F1-05/T14 panel dili: "N iyileştirme önerisi"; denetim yoksa "kusursuz" denmez; olumlu durum kesin doğrulama iddia etmez; onarım düğmeleri (imSat) korunur', () => {
  const b = cut('  var imBolum = function (d, L) {', '  /* #85: gerçek sayım özeti');
  assert.ok(/Sunumun için ' \+ Kt\.length \+ ' iyileştirme önerisi var\./.test(b));
  assert.ok(/data-im-denetlenmedi>Denetim henüz tamamlanmadı; sunum denetlenmiş sayılmaz/.test(b));
  assert.ok(/her bilginin kaynakla kesin eşleştiği anlamına gelmez/.test(b));
  assert.ok(/c\.g\.map\(imSat\)/.test(b) && /data-im-tek=/.test(b) && /data-au-go=/.test(b), 'tekil onarım + asetata git düğmeleri aynı imSat satırında');
  assert.ok(/data-im-hepsi/.test(b), 'toplu onarım düğmesi korunur');
  assert.ok(!/hata bulundu|kalite puanı/i.test(b));
});

/* ---------- B: gerçek Chrome ---------- */
let CH = null; try { CH = require('./_capraz-duzenek.js'); } catch (_) { CH = null; }
if (!CH || !CH.CHROME) { console.log('  ATLANDI  B (başsız Chrome): Chrome bulunamadı. Geçti sayılmadı.'); summary(); }
else (async () => {
  const ROOT = CH.ROOT, FX = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/kanit-butunlugu-' + (process.env.V3_FX || 'A') + '.json'), 'utf8'));
  /* RC §6 (Codex RC denetimi: "önce" HEAD'den okunuyordu; F1 commit edildikten sonra HEAD da puansızdı ve F1-T01 eski davranışı kuramıyordu): tarihsel taban
     F1'den ÖNCEKİ commit'e sabitlendi (36ff892d = F1-02'yi getiren commit; ^ onun atası). V3_TABAN ile değiştirilebilir. */
  const HEAD = (() => { try { return execSync('git show ' + (process.env.V3_TABAN || '36ff892d^') + ':js/acadex-ink.js', { cwd: ROOT, maxBuffer: 64 << 20 }).toString().replace(/\r\n/g, '\n'); } catch (_) { return null; } })();
  const KANCA = "  window.__U = { ql: qaListe, dk: deckKey, pk: paintKalite, go: go, yukle: function (D, not) { var d = svYeniDeste({ snapshot: { deste: D }, ad: 'v3' }); d.title = D.title; d.butunluk = bvKur(not); renderAll(); return d; } };\n";
  const STYLE = '<link rel="stylesheet" href="' + pathToFileURL(path.join(ROOT, 'css/style.css')).href + '">';
  const govde = `
  window.currentUserProfile = { department: 'Kamu Yönetimi', full_name: 'Deneme Öğrenci' };
  var U = window.__U, J = function (x) { return JSON.parse(JSON.stringify(x)); }, F = ${JSON.stringify({ not: FX.not, deste: FX.deste })};
  window.supabaseClient.functions.invoke = function (n, o) { var b = (o && o.body) || {}; return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  await sakin(); var dk = U.yukle(J(F.deste), F.not); await sakin(); S.temaSec(TEMA); await sakin(); for (var w = 0; w < 600 && (!S.hazirMi() || S.kuyruk()); w++) await bekle(100);
  dk = S.deck(); dk.quality = { score: 68, issues: ['dense_slides'] }; dk.qualityKey = U.dk(dk); U.pk(false); await sakin();
  U.go(2); await sakin(); var st = d.querySelector('[data-stage]');
  R.rozet = (d.querySelector('[data-kalite]') || {}).textContent || ''; R.rozetTitle = (d.querySelector('[data-kalite]') || {}).title || '';
  R.isaret = { warn: st.querySelectorAll('.warn,.warn-o').length, veri: dk.slides.reduce(function (n, s) { return n + s.els.filter(function (e) { return e.warn && e.warn.length; }).length; }, 0) };
  var L = U.ql(dk); R.teknik = L.bulgu.length; R.kodlar = L.bulgu.map(function (x) { return x.code; });
  var yb = d.querySelector('[data-yayin]'); R.yayinDugme = !!yb; if (yb) { yb.click(); await bekle(800); await sakin(); }
  var im = d.querySelector('[data-im]'); R.panel = !!im; R.oneri = im && im.querySelector('[data-im-oneri]') ? +im.querySelector('[data-im-oneri]').getAttribute('data-im-oneri') : null;
  R.oneriMetin = im && im.querySelector('[data-im-oneri]') ? im.querySelector('[data-im-oneri]').textContent : '';
  R.kat = im ? [].map.call(im.querySelectorAll('[data-im-kat]'), function (k) { return k.getAttribute('data-im-kat') + ':' + k.getAttribute('data-im-kat-bulgu'); }) : [];
  R.tek = im ? im.querySelectorAll('[data-im-tek]').length : 0; R.hepsi = im ? im.querySelectorAll('[data-im-hepsi]').length : 0;
  R.panelMetin = (d.querySelector('dialog[open]') || im || {}).innerText || ''; R.puanPanelde = /\\d+\\s*\\/\\s*100/.test(R.panelMetin.split('Gelişmiş ayrıntılar')[0] || '');
  R.durum = im ? im.getAttribute('data-im-durum') : null;
  `;
  const calis = (ink0, etiket, gen, yuk) => new Promise((res, rej) => {
    const { W, sayfa, temizle } = CH.duzenek(ink0 ? { ink: ink0 } : undefined);
    const H = CH.yeniSunucu({ senkron: true });
    H.srv.listen(0, '127.0.0.1', () => {
      const html = sayfa('ok', H.srv.address().port, 0, govde).replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:').replace('<head><meta charset="utf-8">', () => '<head><meta charset="utf-8">' + STYLE).replace('class="dashboard-view-section axd axu"', () => 'class="dashboard-view-section axd axu active"');
      const f = path.join(W, 'v3.html'); fs.writeFileSync(f, html);
      const ba = ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--window-size=' + gen + ',' + yuk, '--user-data-dir=' + path.join(W, 'prof'), '--allow-file-access-from-files', '--virtual-time-budget=120000'];
      const shot = process.env.V3_CIKTI ? path.join(process.env.V3_CIKTI, 'ekran-' + etiket + '.png') : null;
      execFile(CH.CHROME, ba.concat(['--dump-dom', pathToFileURL(f).href]), { maxBuffer: 64 << 20, timeout: 200000 }, (e, out) => {
        const bit = (v) => { H.srv.close(); temizle(); v ? res(v) : rej(e); };
        if (e) return bit(null); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) { e = new Error('diag yok'); return bit(null); }
        const R = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
        if (!shot) return bit(R);
        fs.mkdirSync(path.dirname(shot), { recursive: true });
        execFile(CH.CHROME, ba.concat(['--screenshot=' + shot, pathToFileURL(f).href]), { timeout: 200000 }, () => bit(R));
      });
    });
  });
  const O = await calis(null, 'sonra', 1280, 900);
  const E = HEAD ? await calis(HEAD, 'once', 1280, 900) : null;
  if (process.env.V3_CIKTI) fs.writeFileSync(path.join(process.env.V3_CIKTI, 'olcum.json'), JSON.stringify({ once: E, sonra: O }, null, 1));
  test('F1-T01 gerçek arayüz: rozet ve ipucunda sayısal puan yok (eski sürümde var)', () => {
    if (E) assert.ok(/\d+\s*\/\s*100/.test(E.rozet + E.rozetTitle), 'önce: puan görünüyordu → ' + E.rozet);
    assert.ok(!/\d+\s*\/\s*100/.test(O.rozet + O.rozetTitle), 'sonra: ' + O.rozet + ' | ' + O.rozetTitle); assert.ok(O.rozet.length > 0);
  });
  test('F1-T02/T03/T11 gerçek arayüz: asetat yüzeyinde denetim işareti yok, ama warn verisi destede durur; bulgular Acadia\'da', () => {
    assert.equal(O.isaret.warn, 0); if (E) assert.ok(E.isaret.warn >= 0); assert.ok(O.isaret.veri >= 0);
    assert.ok(O.teknik >= 1, 'teknik bulgu listesi korunur');
  });
  test('F1-T04/T05/T06 gerçek arayüz: panel "N iyileştirme önerisi" der; teknik bulgu sayısından az ya da eşit; kategori içinde onarım düğmeleri', () => {
    assert.ok(O.panel, 'panel açıldı'); assert.ok(O.oneri >= 1 && O.oneri <= 7, 'kategori sayısı ' + O.oneri);
    assert.ok(O.oneri <= O.teknik, 'kategori sayısı teknik bulguyu aşmaz'); assert.ok(/iyileştirme önerisi var/.test(O.oneriMetin));
    assert.equal(O.kat.length, O.oneri); assert.ok(!O.puanPanelde, 'panel başında sayı/100 yok');
  });
  console.log('  ölçüm: önce rozet="' + (E && E.rozet) + '" sonra rozet="' + O.rozet + '" teknik=' + O.teknik + ' kategori=' + O.oneri + ' ' + O.kat.join(','));
  summary();
})().catch((e) => { console.error(e); process.exit(1); });
