/* ==========================================================================
   ACADEX — #90 §9 ACADIA GERÇEK DÜZELTME BAŞARISI (tests/sunum-90-acadia.js)

   NEDEN VAR (05.12.2026): canlıda Rönesans 15 bulgunun 4'ü, Medical 20'nin 2'si "çözüldü" görünürken sunucu toplu_onar 7 önerinin
   6'sını kabul etmişti. Zincir uçtan uca ölçüldü (fixture → gerçek üretim hattı Chrome'da → imOtoBasla → elle "tümünü iyileştir";
   toplu_onar: taklit Gemini → GERÇEK sunucu topluOnar/onDogrula → istemci onSema/onDenetle → imUygula → yeniden denetim → imOzet).
   Kök nedenler (sayılar düzenekle ölçüldü, düzeltme öncesi → sonrası; taklit model, canlı değil):
     1. imOtoBasla yeni destede HİÇ çalışmıyordu: fotoğraf yerleşimi kendi geri al adımını yazıyor, imDokunulmadi bunu kullanıcı
        düzenlemesi sayıyordu (imBas.n 1, undoS 2). Otomatik geçiş 0 iş → Rönesans 4, Medical 7 iş.
     2. Acadia'nın yazdığı koç notu ("Süre (tahmini): 01:15") NOTES_UNSUPPORTED_CLAIM doğuruyordu: Medical uyarı 4 → 10 (Acadia
        desteyi KÖTÜLEŞTİRİYORDU). Süre biçimi yalnız tek başına süre etiketi satırında atlanır (ND_SURE); not işi yeni not bulgusu doğurursa geri.
     3. Temkin eki ("(kaynaklarla doğrulanmadı)") taşıyan satır yine yüksek önemli UNVERIFIED_NUMBERS üretiyordu: model önerisi kabul
        edildi, uygulandı, imHala "çözülmedi" deyip geri aldı. Temkinli satır artık yalnız bilgi (SOURCE_MATCH_UNCERTAIN) kalır.
     4. Birleşik bulguda yanlış satır/öğe hedefleniyordu (öğenin ilk sayılı satırı; bölünmüş çiftte "Evidence requirement" etiketi).
     5. Metin işi yeni uyarı doğurduğunda (taşma, temkin ekini düşüren kısaltma) iş yine "çözüldü" sayılıyordu; kısmi azalma da
        "çözüldü"ydü. Şimdi: taşma önce sığdırılır, olmazsa geri; kısmi ayrı sayılır; özet bilgi notlarını "elle" saymaz.
   Ölçüm (taklit model, aynı fixture): Rönesans uyarı 3 → 0 (önce 3 → 3), Medical 4 → 0 (önce 4 → 10).
   Taklit model kalitesini kanıtlamaz; canlı Gemini ile doğrulanmadı.
   ========================================================================== */
'use strict';
/* RELEASE SCOPE FREEZE: bu dosya DONMUŞ modelli dalı sınar (asetat_uret / toplu_onar / icerik_onar / sohbet_duzenle). Sürümde `ACADIA_SURUM_KAPSAMI.model = false` iken bu dal kapalıdır; dal silinmedi, kapı açılınca (window.ACADIA_MODEL_ACIK) aynen çalışır — bu test o geri açılabilirliği kanıtlar. Kapalı davranışı `tests/surum-kapsami.js` sınar. */
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';

const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), { execFile } = require('child_process'), { pathToFileURL } = require('url');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { TESLIM } = require('./_teslim-guncel.js');      /* #96-E2E: güncel sunucunun sürüm/derleme/teslim kapısı */
const { test, summary } = makeRunner();
const { CHROME, read, duzenek, yeniSunucu } = require('./_capraz-duzenek.js');

const INK = read('js/acadex-ink.js');
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };

/* ---------- A: saf kurallar ---------- */
const satir = (re) => { const m = INK.match(re); assert.ok(m, 'kaynakta yok: ' + re); return m[1]; };
test('A1 not denetimi: mm:ss yalnız tek başına süre etiketi satırında atlanır (koç notu); olgu cümlesindeki süre ve olay saati yine sayıdır', () => {
  const [SAAT, SURE] = new Function('return [' + satir(/  var ND_SAAT = (\/.*?\/g);/) + ', ' + satir(/  var ND_SURE = (\/.*?\/iu);/) + '];')();
  const kes = (c) => (SURE.test(c) ? c.replace(SAAT, '$1 ') : c);
  assert.ok(!/01:15/.test(kes('Süre (tahmini): 01:15')), 'TR koç süresi');
  assert.ok(!/02:30/.test(kes('Time (estimate): 02:30')), 'EN koç süresi');
  assert.ok(/10:45/.test(kes("Saldırı saat 10:45'te başladı.")), 'olay saati denetimde kalır');
  assert.ok(/10:45/.test(kes('The meeting began at 10:45.')), 'EN olay saati denetimde kalır');
  assert.ok(/1\.250/.test(kes('Süre boyunca 1.250 hasta izlendi.')), 'süre sözcüğü sayıyı silmez');
  /* onarım: süre sözcüğü geçen olgu cümlesi denetimden çıkmaz (önceki sözcük listesi bunları atlatıyordu) */
  assert.ok(/0:52/.test(kes('Median door-to-needle time fell to 0:52 after the protocol.')), 'EN olgu süresi (time) denetlenir');
  assert.ok(/0:52/.test(kes('Median door-to-needle duration fell to 0:52 after the protocol.')), 'EN olgu süresi (duration) denetlenir');
  assert.ok(/1:45/.test(kes('Ortalama bekleme süresi 1:45 iken 0:38 oldu.')) && /0:38/.test(kes('Ortalama bekleme süresi 1:45 iken 0:38 oldu.')), 'TR olgu süresi denetlenir');
  assert.ok(/12:30/.test(kes('Tahmini süre: 12:30 ama hasta 12:30da geldi.')), 'etiket satırı değilse atlanmaz');
});
test('A2 temkin eki sayımı: eki düşüren öneri reddedilir (onEkSay), ek yalnız parantezli biçimiyle sayılır', () => {
  const on = satir(/(  var ON_EK = \{[\s\S]*?\};\n)/), f = satir(/(  var onEkSay = function[^\n]*\n)/);
  const onEkSay = new Function(on + f + 'return onEkSay;')();
  assert.equal(onEkSay('Değer 40 (kaynaklarla doğrulanmadı) [2]'), 1);
  assert.equal(onEkSay('Value 40 (unverified against sources)\nOther 12 (unverified against sources)'), 2);
  assert.equal(onEkSay('Kaynaklarda 40 geçiyor'), 0, 'parantezsiz "kaynaklarda" ek değildir');
  assert.ok(/if \(onEkSay\(y\) < onEkSay\(eski\)\) return 'temkin';/.test(INK), 'onDenetle temkin reddi');
});
test('A3 sözleşme: fotoğraf yerleşimi sistem adımı; otomatik onarım bekleyen görsel işini bekler; metin işleri yeni uyarıda geri; özet bilgi notunu ayırır', () => {
  assert.ok(INK.includes("if (!geri) { push(); geri = true; if (typeof imSistem === 'function') imSistem(deck); }"));
  assert.ok(/fqIsVar\(d\) && Date\.now\(\) - t0 < IM_BEKLE_MAX/.test(INK));
  assert.ok(/var IM_NOT_IS = \{ notbos: 1, notkoc: 1, not: 1, model: 1, kisa: 1, atifduz: 1, gorref: 1, atif: 1, akduz: 1 \};/.test(INK));
  assert.ok(INK.includes("z.severity !== 'info'"), 'yalnız bilgi düzeyi yeni bulgu sayılmaz');
  assert.ok(INK.includes('data-bilgi="') && INK.includes("'{#} bilgi notu (isteğe bağlı)'"), 'özet: bilgi notu ayrı, EN karşılığı var');
  assert.ok(INK.includes("'{#} kısmen iyileşti, sorun sürüyor'"), 'kısmi ayrı sayılır');
});

/* ---------- B: uçtan uca (Chrome) ---------- */
const SRV = ts.transpileModule(readSource('supabase/functions/sunum-research/index.ts'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
/* Taklit Gemini toplu_onar yanıtı (canlıya benzer davranış: bulgu notunun söylediği satıra temkin eki, uzun maddeyi 12+ sözcükte kesme;
   kesme temkin ekini düşürebilir). KALİTE KANITI DEĞİLDİR. */
const EK = { temkin: ['(kaynaklarla doğrulanmadı)', '(unverified against sources)'] };
const SON = /\s*\[\d+(?:,\s*\d+)*\]\s*$/;
const ekle = (l, ek) => { const m = l.match(SON); const g = l.replace(SON, '').replace(/[\s.]+$/, ''); return g + ' ' + ek + (m ? m[0] : ''); };
const kisalt = (l) => { const m = l.match(SON), g = l.replace(SON, '').replace(/[\s.]+$/, ''), w = g.split(/\s+/); if (w.length <= 18) return l;
  let son = -1; w.forEach((x, i) => { if (/\d/.test(x)) son = i; }); const n = Math.max(12, son + 1); if (n >= w.length - 1) return l;
  return w.slice(0, n).join(' ').replace(/[,;:]$/, '') + '.' + (m ? m[0] : ''); };
const sayilar = (t) => (String(t).replace(/\[\d+(?:,\s*\d+)*\]/g, ' ').match(/\d+(?:[.,]\d+)*/g) || []);
const onar = (j, dil) => {
  const L = dil === 'en' ? 1 : 0, c = j.issue.code, t = j.targets[0], ls = t.text.split('\n');
  const cik = (tur, yeni) => ({ issue_code: c, proposal_type: tur, targets: yeni == null ? [] : [{ element_id: t.element_id, expected_text_hash: t.hash, replacement_text: yeni }], evidence: [], preserved_facts: sayilar(t.text).slice(0, 12), added_facts: [], reason: L ? 'Short repair.' : 'Kısa onarım.', limitations: [] });
  if (c === 'LONG_BULLETS') { const y = ls.map(kisalt).join('\n'); return y === t.text ? cik('insufficient_evidence', null) : cik('wording_only', y); }
  if (c === 'UNVERIFIED_NUMBERS') {
    const not = String(j.issue.note || ''); let hit = ls.map((l) => not && l.length > 12 && not.indexOf(l.replace(SON, '').slice(0, 40)) >= 0);
    const rakam = (l) => /\d/.test(String(l).replace(/\[\d+(?:,\s*\d+)*\]/g, ' '));
    if (!hit.some(Boolean)) hit = ls.map(rakam);
    const y = ls.map((l, i) => (hit[i] && (rakam(l) || not) && l.indexOf(EK.temkin[L]) < 0 ? ekle(l, EK.temkin[L]) : l)).join('\n'); return y === t.text ? cik('insufficient_evidence', null) : cik('wording_only', y); }
  return cik('insufficient_evidence', null);
};
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
let say = 0;
const sunucu = async (govde) => {      /* gerçek topluOnar + onDogrula, taklit Gemini */
  const ENV = { GROQ_API_KEY: 'x', TAVILY_API_KEY: 'x', SUPABASE_SERVICE_ROLE_KEY: 'x', GEMINI_API_KEY: 'x', SUNUM_GROQ_TPM: '30000' };
  const f = async (url, init) => { if (/generativelanguage/.test(String(url))) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''); return gm(JSON.stringify({ repairs: JSON.parse(us).jobs.map((j) => onar(j, govde.dil)) })); }
    return { ok: false, status: 404, text: async () => '{}', json: async () => ({}), headers: { get: () => null } }; };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-' + (say++), is_anonymous: false } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn; console.log = () => {}; console.warn = () => {};
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(govde) })); return await x.json(); } finally { console.log = lg; console.warn = w; }
};
const fixture = (ad) => { const F = JSON.parse(read('tests/fixtures/sunum-90-' + ad + '.json'));
  /* canlıya benzer anlam denetimi uyarıları: sayı taşıyan her madde + sayısız asetatta ilk madde (tanım) */
  F.sunucu.slides.forEach((x) => { const b = x.bullets || []; x.warn = []; x.why = {};
    b.forEach((t, i) => { if (/\d/.test(String(t).replace(/\[\d+(?:,\s*\d+)*\]/g, ''))) { x.warn.push(i); x.why[i] = F.dil === 'en' ? 'The value is not stated in the cited passage.' : 'Bu değer atıf yapılan parçada geçmiyor.'; } });
    if (!x.warn.length && b.length) { x.warn.push(0); x.why[0] = F.dil === 'en' ? 'The passage does not support this definition.' : 'Parça bu tanımı desteklemiyor.'; } });
  return F; };
const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const SAR = `(function () {
  var bul = function (L) { return L.map(function (x) { return { id: x.id, code: x.code, sev: x.severity, sid: x.slideIndex != null && deck.slides[x.slideIndex] ? deck.slides[x.slideIndex].id : null, olc: ((x.sources || []).length && (x.sources || []).every(function (q) { return q === 'visual'; })) || /^[a-z0-9_]+$/.test(x.code) ? 1 : 0 }; }); };
  window.__bul = bul;
  var o1 = imOtoBasla; imOtoBasla = function (d) { window.__qa0 = bul(qaListe(d).bulgu); return o1(d); };
  var o2 = imUygula; imUygula = function (P, d) { var once0 = bul(qaListe(d).bulgu); var r = o2(P, d); (window.__uy = window.__uy || []).push({ once: once0, iz: { yap: r.izYap || [], dg: r.izDg || [] }, model: P.model.map(function (m) { return { id: m.x.id, red: m.red || null, P: !!m.P }; }),
    r: { yap: r.yapilan, geri: r.geriAlinan, cozulmedi: r.cozulmedi, kismi: r.kismi, dg: r.dogrulanamadi }, ozet: (function () { var m = /data-top="(\\d+)" data-coz="(\\d+)" data-onay="(\\d+)" data-veri="(\\d+)" data-kal="(\\d+)" data-bilgi="(\\d+)"/.exec(imOzet(P, r)); return m ? m.slice(1).map(Number) : null; })(), qa: bul(qaListe(d).bulgu) }); return r; };
  var o6 = imPlan; imPlan = function (d, L, oto) { if (oto) window.__plan = (window.__plan || 0) + 1; return o6(d, L, oto); };      /* #93 §K7: otomatik geçişin planlamaya ulaştığının işareti (iş çıkmasa da) */
  var o5 = imHala; imHala = function (d, is, h0) { var r = o5(d, is, h0); if (h0 !== undefined) (window.__hala = window.__hala || []).push({ id: is.x.code + '@' + (is.sid || (is.T && is.T.slId) || ''), r: r }); return r; };
  return 1; })()`;
const ELLE = `(function () { var P = imPlan(deck, qaListe(deck).bulgu, false); P.oto.forEach(function (p) { if (p.onay) p.secildi = true; });
  return imModel(P, deck).then(function (m) { P.model.forEach(function (x) { if (x.onay) x.secildi = true; }); imUygula(P, deck); return m.durum; }); })()`;
const METIN = 'deck.slides.map(function (s) { return { id: s.id, notes: s.notes || "", els: s.els.filter(function (e) { return /^(h|ul|t)$/.test(e.type); }).map(function (e) { return { id: e.id, text: e.text }; }) }; })';
const kos = (F, CEV, ink, ek) => new Promise((res, rej) => {
  const { W, sayfa } = duzenek(ink ? { ink } : undefined); const H = yeniSunucu({ senkron: true });
  H.srv.listen(0, '127.0.0.1', () => {
    const govde = `
  window.currentUserProfile = { department: 'Kamu Yönetimi', full_name: 'Deneme' }; window.print = function () {};
  var F = ${JSON.stringify(F)}, CEV = ${JSON.stringify(CEV)}, GID = []; var Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); };
  var foto = function (i, k, q) { return { id: 'f' + i + k, alt: q + ' photo ' + k, w: 1200, h: 800, thumb: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', large: 'https://img.test/' + i + '-' + k + '.jpg', photographer: 'T', page: 'https://commons.wikimedia.org/wiki/File:' + i + '-' + k, source: 'Wikimedia Commons', source_url: 'https://commons.wikimedia.org', license: 'CC BY', license_url: '', title: q, skor: 0.8 - k * 0.1, i: i }; };
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {};
    if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { var sv = JSON.parse(JSON.stringify(F.sunucu));
      /* #95-R4 B02-B: gerçek sunucu her üretimde ek çağrı bileti (engine.ek) döndürür; otomatik toplu onarım ancak biletle gider. Bu taklit toplu_onar bileti sınamaz. */
      sv.engine = Object.assign({}, sv.engine, ${JSON.stringify(TESLIM)}, { ek: (sv.engine && sv.engine.ek) || { p: '{"v":1,"taklit":1}', sig: '0'.repeat(64) } }); r({ data: sv, error: null }); }, 300); });
    if (name === 'sunum-research' && b.action === 'illustrate') { var c = []; b.slides.forEach(function (s) { [0, 1, 2].forEach(function (k) { c.push(foto(s.i, k, s.entity || s.q || s.title)); }); }); return Promise.resolve({ data: { photos: [], cands: c, sayim: {} }, error: null }); }
    if (name === 'sunum-research' && b.action === 'toplu_onar') { GID.push(b); var y = null; b.isler.forEach(function (j, i) { var k = j.kod + '|' + j.hedefler[0].hash; if (CEV[k]) { y = y || { v: 1, durum: 'tamam', saglayici: 'gemini', oneriler: [] }; var o = JSON.parse(JSON.stringify(CEV[k])); o.i = i; if (o.oneri) o.oneri.targets.forEach(function (t) { t.element_id = j.hedefler[0].element_id; }); y.oneriler.push(o); } });
      return Promise.resolve({ data: y || { v: 1, durum: 'hata', oneriler: [] }, error: null }); }
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  await sakin(); var X = window.__X; X.ic(${JSON.stringify(SAR)}); S.temaSec(TEMA); await sakin();
  await window.axSunumPlot({ topic: F.konu, n: F.n || 12 }); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
  if (F.dil === 'en') { var ls = Qp('input[name=pl-lang][value=en]'); if (ls) { ls.checked = true; ls.dispatchEvent(new Event('change', { bubbles: true })); } }
  Qp('[data-pl-go]').click(); await bekle(1500); var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(4000); await dur(3000); await bekle(3000);
  R.qa0 = window.__qa0 || null; R.oto = (window.__uy || []).slice(); window.__uy = []; R.plan = window.__plan || 0; R.gidOto = GID.length; R.qa1 = X.ic('__bul(qaListe(deck).bulgu)'); R.metin1 = X.ic(${JSON.stringify(METIN)}); R.hala1 = (window.__hala || []).slice(); window.__hala = [];
  R.elleDurum = await X.ic(${JSON.stringify(ELLE)}); R.elle = (window.__uy || []).slice(); R.hala2 = window.__hala || [];
  R.qa2 = X.ic('__bul(qaListe(deck).bulgu)'); R.metin2 = X.ic(${JSON.stringify(METIN)}); R.GID = GID;
  ${ek || ''}`;
    const f = path.join(W, 'a90.html'); fs.writeFileSync(f, sayfa('ok', H.srv.address().port, 0, govde).replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:'));
    execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,900', '--user-data-dir=' + path.join(W, 'prof'), '--allow-file-access-from-files', '--virtual-time-budget=400000', '--dump-dom', pathToFileURL(f).href], { maxBuffer: 64 << 20, timeout: 400000 }, (e, out) => {
      H.srv.close(); try { fs.rmSync(W, { recursive: true, force: true }); } catch (_) {}
      if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error('diag yok'));
      const R = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&')); if (R.hata) return rej(new Error(R.hata)); res(R);
    });
  });
});
/* model yanıtları: önce işler toplanır, her iş GERÇEK sunucudan geçer (önbellek: kod + metin karması), sonra aynı deste yeniden koşar */
const ONB = {};
const uctan = async (ad, ink, ek) => { const F = fixture(ad), CEV = ONB[ad] = ONB[ad] || {}; let R = null; const sv = { is: 0, kabul: 0 };
  for (let tur = 0; tur < 4; tur++) { R = await kos(F, CEV, ink, ek); let yeni = 0;
    for (const g of R.GID) for (const j of g.isler) { const k = j.kod + '|' + j.hedefler[0].hash; if (CEV[k]) continue; yeni++;
      const y = await sunucu({ action: 'toplu_onar', v: 1, dil: g.dil, isler: [j] }); const o = (y.oneriler || [])[0] || {}; CEV[k] = o.oneri ? { oneri: o.oneri } : { hata: o.hata || y.durum || 'yok' }; sv.is++; if (o.oneri) sv.kabul++; }
    if (!yeni) break; }
  R.sv = sv; return R; };
const uyari = (L) => (L || []).filter((x) => x.sev !== 'info');
const anah = (x) => x.code + '@' + x.sid;
const TEMKIN = /\((?:kaynaklarla doğrulanmadı|unverified against sources)\)/;

if (!CHROME) console.log('  ATLANDI  B1–B6 (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.');
else {
  const SONUC = {};
  for (const ad of ['ronesans', 'medical']) {
    test('B1 ' + ad + ': otomatik onarım yeni destede ÇALIŞIR (fotoğraf yerleşimi kullanıcı düzenlemesi sayılmaz) ve yeni uyarı doğurmaz', async () => {
      const R = SONUC[ad] = await uctan(ad);
      assert.ok(R.qa0 && uyari(R.qa0).length >= 3, 'fixture uyarı üretmeli: ' + JSON.stringify(R.qa0));
      /* #93 §K7 (bilinçli davranış değişikliği, beklenti güncellendi): doğrulanmamış sayı otomatik akışta artık modele GİTMEZ (kanıtsız sayıda kabul edilir
         tek model önerisi sayıyı çıkarmaktır ve onay ister; temkin etiketi düzeltme değildir, sunucu 'etkisiz' diye reddeder). Rönesans düzeneğinde
         otomatik geçişin bütün işleri UNVERIFIED_NUMBERS idi: geçiş yine planlamaya ULAŞIR (R.plan; fotoğraf yerleşimi kullanıcı düzenlemesi
         sayılmaz, B5 bunu mutasyonla sınar) ama uygulanacak iş ve model isteği yoktur. Medical'da uzun madde işleri sürer: geçiş bir kez uygular.
         Önceki beklenti: iki düzenekte de oto.length 1, yap + cozulmedi ≥ 3, sunucu her öneriyi kabul eder. */
      assert.ok(R.plan >= 1, 'otomatik geçiş planlamaya ulaşır: ' + R.plan);
      if (ad === 'ronesans') { assert.equal(R.oto.length, 0, 'yalnız doğrulanmamış sayı: otomatik uygulanacak iş yok: ' + R.oto.length); assert.equal(R.gidOto, 0, 'otomatik geçiş doğrulanmamış sayı için model isteği göndermez'); }
      else {
        /* PIPELINE CLOSURE §5 (17.12, bilinçli davranış değişikliği, beklenti güncellendi): teslim öncesi küçük biçim işleri (IM_OTO_KUCUK: uzun madde, dolgu,
           başlık, taşma, not, düzen, kontrast) modele GİTMEZ; öğrencinin 2 ek onarım hakkından birini harcıyordu (canlı mimari: tek LONG_BULLETS işi 1 hak).
           Yerel güvenli kısaltma (imSonraki) onaysızsa uygulanır, değilse iş öğrenciye kalır. Bu düzenekteki uzun maddeler güvenli sınırda kısalamıyor:
           otomatik geçiş planlamaya ulaşır ama uygulayacak iş ve model isteği yoktur. Önceki beklenti: oto.length 1, uyarısız öğedeki LONG_BULLETS işleri
           modele gider. D02 uyarı taşıma sözleşmesi (5 ve 7 uyarılı kalır) aynen sınanır. */
        const ns = (id) => String(id).split('@')[1], unv = new Set(uyari(R.qa0).filter((x) => x.code === 'UNVERIFIED_NUMBERS').map((x) => ns(x.id)));
        assert.ok(['5', '7'].every((n) => unv.has(n)), 'D02 çeşit değişimi uyarıyı düşürmez (taşımasız sürümde 5 ve 7 uyarısız kalıyordu): ' + [...unv]);
        assert.ok((R.qa0 || []).some((x) => x.code === 'LONG_BULLETS'), 'düzenekte küçük biçim işi var');
        assert.equal(R.gidOto, 0, 'teslim öncesi küçük biçim işi modele gitmez (öğrenci ek hakkı harcanmaz)');
        assert.ok(R.oto.every((o) => o.model.length === 0), 'otomatik geçişte model işi yok: ' + JSON.stringify(R.oto.map((o) => o.model))); }
      const CEV = ONB[ad], red = Object.keys(CEV).filter((k) => !CEV[k].oneri);      /* #92 §8: Rönesans düzeneğinde 4 işten biri rahat sığan (yazısı küçülmemiş, ≤28 sözcük) uzun maddeydi; artık bulgu değil, modele gitmez (ölçüldü: kural kapalıyken 4, açıkken 3) */
      /* Student First (SF-05): sayı ailesinde temkin önerisi artık hiç üretilmez, o işler sunucuya gitmez; önceki eşik (is ≥ 3) reddedilen temkin işlerini sayıyordu */
      assert.ok(R.sv.is >= 1 && red.every((k) => k.startsWith('UNVERIFIED_NUMBERS|') && CEV[k].hata === 'etkisiz') && R.sv.kabul === R.sv.is - red.length, 'sunucu yalnız temkin etiketi önerilerini reddeder: ' + JSON.stringify(R.sv) + ' ' + JSON.stringify(red.map((k) => CEV[k].hata)));
      const k0 = new Set(uyari(R.qa0).map(anah)), k1 = uyari(R.qa1).map(anah);
      assert.ok(k1.length <= k0.size, 'uyarılar artmamalı');
      assert.deepEqual(k1.filter((k) => k.startsWith('UNVERIFIED_NUMBERS@')).sort(),
        [...k0].filter((k) => k.startsWith('UNVERIFIED_NUMBERS@')).sort(), 'etiket önerisi kanıt açığını çözmez');
      assert.deepEqual(k1.filter((k) => !k0.has(k)), [], 'otomatik geçiş yeni uyarı doğurmaz');
    });
    test('B2 ' + ad + ': "çözüldü" yalnız yeniden denetimde bulgu kalkınca; kısmi iyileşme ayrı; özet sayımı imHala ile birebir', async () => {
      const R = SONUC[ad]; assert.ok(R, 'B1 koşmadı');
      const yok = (L, id) => !L.some((x) => anah(x) === id);
      R.hala1.filter((h) => h.r === false).forEach((h) => assert.ok(yok(R.qa1, h.id), 'çözüldü denen bulgu duruyor: ' + h.id));
      R.hala1.filter((h) => h.r === 'kismi').forEach((h) => assert.ok(!yok(R.qa1, h.id), 'kısmi denen bulgu kalkmış: ' + h.id));
      /* #93 §B6 (bilerek değişti): beklenen "çözüldü" = uygulanan iş sayısı − doğrulanamayan − kısmi idi (plan anı aritmetiği). O sayım iki yerde listeden
         ayrılıyordu: boş konuşmacı notu yazma işi (bulgu değil) "çözüldü" sayılıyor, başka işin yan etkisiyle kalkan bulgu ise sayılmıyordu. Artık sonuç
         kartı uygulamadan SONRAKİ denetim listesinden sayar; test aynı sayıyı önce/sonra listesinden bağımsız hesaplar: çözüldü = önce listede olup
         sonra olmayan bulgu (kod@asetat kimliği), doğrulanamayan işin bulgusu ve işi uygulanmadan ölçümü eskiyen bulgu (görsel denetim / puan) hariç.
         Üstteki iki satır (imHala "çözüldü" ↔ bulgu kalktı, "kısmi" ↔ bulgu duruyor) aynen durur. */
      R.oto.concat(R.elle).forEach((u) => { const coz = u.ozet[1], k = (x) => x.code + '@' + (x.sid == null ? 'd' : x.sid), sonra = new Set(u.qa.map(k)), dg = new Set(u.iz.dg), yap = new Set(u.iz.yap);
        const cozH = u.once.filter((x) => !sonra.has(k(x)) && !dg.has(k(x)) && (!x.olc || yap.has(k(x)))).length;
        assert.equal(coz, cozH, JSON.stringify(u.r)); assert.ok(coz <= u.once.length); });
      const el = R.elle[0]; assert.ok(el && el.ozet, 'elle geçiş');
      assert.ok(el.ozet[5] >= 1 || ad === 'ronesans', 'kaynak niteliği bilgi notları "elle düzeltilmeli" sayılmaz: ' + JSON.stringify(el.ozet));
    });
    test('B3 ' + ad + ': Acadia notları (boş not → koç notu) NOTES_UNSUPPORTED_CLAIM doğurmaz; elle geçiş uyarıyı artırmaz', async () => {
      const R = SONUC[ad]; assert.ok(R, 'B1 koşmadı');
      assert.ok(R.metin2.filter((s) => /Süre \(tahmini\)|Time \(estimate\)/.test(s.notes)).length >= 3, 'koç notları yazıldı');
      assert.deepEqual(R.qa2.filter((x) => /^NOTES_/.test(x.code)).map(anah), []);
      assert.ok(uyari(R.qa2).length <= uyari(R.qa1).length, uyari(R.qa1).length + ' → ' + uyari(R.qa2).length);
    });
  }
  test('B4 medical: Acadia temkin etiketini kanıt onarımı olarak uygulamaz', async () => {
    const R = SONUC.medical; assert.ok(R, 'B1 koşmadı');
    /* #93 §K7 (beklenti güncellendi): önce etiket uygulanıp imHala ile geri alınıyordu (cozulmedi > 0). Artık öneri desteye hiç ulaşmaz: gerçek sunucu
       doğrulayıcısı (onDogrula) temkin etiketli öneriyi 'etkisiz' diye reddeder; elle geçişte de iş "red"dir. Kural aynı, daha erken uygulanır. */
    const CEV = ONB.medical, et = Object.keys(CEV).filter((k) => k.startsWith('UNVERIFIED_NUMBERS|') && CEV[k].hata === 'etkisiz');
    /* FINAL AF-02 (beklenti güncellendi): kanıt parçası ve çıkarılabilir sayı listesi olmayan UNVERIFIED_NUMBERS işi artık sunucuya HİÇ gitmez (çağrı ve hak yok); eskiden gidip
       'etkisiz' diye reddediliyordu. İki yol da "etiket desteye girmez" demektir; aşağıdaki üç denetim (model işi red, metinde etiket yok) aynen kalır. */
    const gitti = Object.keys(CEV).some((k) => k.startsWith('UNVERIFIED_NUMBERS|'));
    assert.ok(et.length > 0 || !gitti, 'sunucu temkin etiketini reddetti ya da kanıtsız iş hiç gönderilmedi: ' + JSON.stringify(Object.keys(CEV).map((k) => CEV[k].hata || 'ok')));
    assert.ok(R.elle[0].model.filter((m) => /^UNVERIFIED_NUMBERS@/.test(m.id)).every((m) => m.red && !m.P), JSON.stringify(R.elle[0].model));
    assert.ok(R.metin1.every((s) => s.els.every((e) => !TEMKIN.test(e.text))));
    /* FINAL AF-02 (beklenti güncellendi): kanıt parçası olmayan sayı bulgusu modele gitmeden FIX-04'ün ONAYLI temkin seçeneğini alır (eskiden yalnız model "kanıt yetersiz" deyince
       çıkıyordu; bu fixture'da model 'etkisiz' dediği için hiç çıkmıyordu). ELLE geçişi bütün onaylı işleri seçer. Etiket yazılabilir AMA kanıt onarımı sayılmaz:
       her etiket bir 'kismi' sonuca karşılık gelmeli (çözüldü değil). Otomatik geçişte (metin1) etiket hiç yok: yukarıdaki satır aynen. */
    const etk = R.metin2.reduce((n, s) => n + s.els.filter((e) => TEMKIN.test(e.text)).length, 0), ks = R.elle.reduce((n, u) => n + ((u.r && u.r.kismi) || 0), 0);
    assert.ok(etk === 0 || ks >= etk, 'elle geçişte temkin etiketi yalnız onaylı ve kısmi sayılan işle: etiket ' + etk + ', kısmi ' + ks);
  });
  test('B5 mutasyon: fotoğraf yerleşimi sistem adımı sayılmazsa otomatik onarım hiç koşmaz (kök neden 1)', async () => {
    const m = degis(INK, " if (typeof imSistem === 'function') imSistem(deck);", '');
    const R = await uctan('ronesans', m); assert.equal(R.oto.length, 0, 'mutasyon etkisiz'); assert.equal(R.plan, 0, 'mutasyon etkisiz: otomatik geçiş planlamaya ulaştı');      /* #93 §K7: B1 ronesans artık R.plan ≥ 1 ister; mutasyonda 0 */
  });
  /* #90 denetim (06.12): kök neden 5'in düzeltmesi (imSigdir: temkin ekinin doğurduğu taşmayı puntoyla sığdırma) davranışla korunur; kutu, özgün metin sığar,
     ekli metin onarılabilir biçimde taşar olacak kadar daraltılır (gerçek Chrome yerleşimi) */
  const SIG = `(function () {
  var d = deck, out = { deneme: 0, aday: 0, kurulan: 0 }, sl = function (s) { return imNotBulgu(d, s); }, hedge = function (t) { return ON_EK.temkin.some(function (m) { return String(t).indexOf(m) >= 0; }); };
  var bul0 = function () { return qaListe(d).bulgu.filter(function (x) { return x.code === "UNVERIFIED_NUMBERS"; }); };
  /* #91: aday tek öğeyle sınırlı değil. Senaryo yerleşime bağlı (kutu daraltılınca özgün metin sığmalı, ekli metin ONARILABİLİR taşmalı); #91 semantik
     planlayıcısı fixture'ın düzenini değiştirince ilk sayılı satırın öğesi artık bu koşulu sağlamıyordu. Sınanan davranış (imSigdir) ve doğrulamalar aynı:
     yalnız kurulum, koşulu sağlayan ilk öğeyi bulana kadar adayları sırayla dener (tutmayan adayın uyarısı geri alınır). */
  var AD = []; if (!bul0().length) d.slides.forEach(function (s) { if (sl(s).indexOf("TEXT_OVERFLOW") >= 0) return; s.els.forEach(function (e) { if (!/^(ul|t)$/.test(e.type)) return;
    var l = String(e.text || "").split("\\n").filter(function (z) { return /\\d/.test(z.replace(/\\[\\d+(?:,\\s*\\d+)*\\]/g, "")) && !hedge(z) && z.length > 25; })[0]; if (l) AD.push({ e: e, l: l }); }); });
  if (!AD.length) AD.push(null);
  for (var ai = 0; ai < AD.length; ai++) { var A0 = AD[ai];
  if (A0) { A0.e.warn = [A0.l]; A0.e.why = {}; A0.e.why[A0.l] = d.lang === "en" ? "The value is not stated in the cited passage." : "Bu değer atıf yapılan parçada geçmiyor."; out.kurulan = 1; }
  var L = bul0();
  for (var i = 0; i < L.length; i++) {
    var x = L[i], T = onHedef(x, d); if (!T || T.yok) continue;
    var P = onYerel(T, d).filter(function (p) { return p.secenek === "temkinli"; })[0]; if (!P || !P.hedefler || !P.hedefler[0]) continue;
    var s = d.slides[T.as], e = s.els.filter(function (z) { return String(z.id) === T.elId; })[0]; if (!e || sl(s).indexOf("TEXT_OVERFLOW") >= 0) continue; out.aday++;
    var eski = e.text, yeni = P.hedefler[0].replacement_text, h0 = e.h, bul = null;
    for (var h = h0; h > 8; h -= 1) { e.h = h; if (sl(s).indexOf("TEXT_OVERFLOW") >= 0) break; e.text = yeni;
      var rep = qaListe(d).bulgu.some(function (z) { return z.code === "TEXT_OVERFLOW" && z.repairable && d.slides[z.slideIndex] === s && qaPlan(z).ok; }); e.text = eski; if (rep) { bul = h; break; } }
    if (bul == null) { e.h = h0; continue; }
    e.h = bul; out.h0 = h0; out.h = bul;
    var r = imUygula({ oto: [], model: [{ tur: "model", x: x, T: T, P: P, onay: 1, secildi: true }], elle: [] }, d);
    out.yap = r.yapilan.length; out.geri = r.geriAlinan; out.yeniBulgu = r.yeniBulgu || 0; out.ek = hedge(e.text); out.tasma = sl(s).indexOf("TEXT_OVERFLOW") >= 0; out.deneme = 1;
    return out; }
  if (A0) { delete A0.e.warn; delete A0.e.why; } }
  return out; })()`;
  test('B8 dar kutu: teknik bir ek bulguyu çözmediğinde toplu işlem geri alınır', async () => {
    const R = await uctan('ronesans', null, 'R.sig = X.ic(' + JSON.stringify(SIG) + ');');
    /* Student First (SF-05): sayı ailesinde (UNVERIFIED_NUMBERS) temkin eki artık önerilmez; bu senaryonun adayı kalmadı. imSigdir yalnız öteki
       temkin kodlarında (KONTROL_CONTRADICTED) çalışır, onun Chrome düzeneği yok (raporda kapsam açığı). Burada değişmezlik sınanır: aday yok, deste değişmez. */
    assert.equal(R.sig.aday, 0, 'sayı ailesinde temkin önerisi yok: ' + JSON.stringify(R.sig)); assert.equal(R.sig.deneme, 0);
  });
  test('B7 önizleme: yerel (atıf ekleyen) işte mevcut → önerilen metin farkı gösterilir', async () => {
    const R = await uctan('ronesans', null, `R.pv = X.ic('(function () { var L = qaListe(deck).bulgu, x = L.filter(function (z) { return z.code === "REPEATED_LAYOUT" || z.code === "SOURCE_MATCH_UNCERTAIN"; })[0] || L[0]; var s = deck.slides[x.slideIndex], e = s.els.filter(function (z) { return z.type === "ul" || (z.type === "t" && z.text.length > 30); })[0];' +
      ' imS = { durum: "pv", P: { oto: [{ tur: "yerel", x: x, T: { as: x.slideIndex, elId: String(e.id) }, P: { secenek: "atifdz", hedefler: [{ element_id: String(e.id), replacement_text: e.text + " [9]" }], eklenen: ["[9]"] }, onay: 1, ac: "atıf eklenir" }], model: [], elle: [], top: 1 } }; return imOnizle(deck); })()');`);
    assert.ok(/data-im-etiket="fark"/.test(R.pv) && /<ins>[^<]*\[9\]/.test(R.pv), String(R.pv).slice(0, 600));
  });
}
summary();
