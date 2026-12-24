'use strict';
/* ACADEMIC INTEGRITY ölçüm yardımcısı (tests/sunum-academic-integrity.js için): ürün kodunu KAYNAKTAN yükler (tarayıcı/ağ yok); A–F geliştirme kümelerini ölçer.
   Yalnız depo içindeki geliştirme kümeleri (tests/fixtures/academic-integrity/) kullanılır; mühürlü kabul kümeleri ve eski ürün kopyası depoda DEĞİL (AI_ONCE ile verilebilir). */
const fs = require('fs'), path = require('path');
const REPO = path.join(__dirname, '..');
const ONCE = process.env.AI_ONCE || '';      /* eski ürün kopyası (karşılaştırma için; yoksa yalnız 'yeni' çalışır) */
const ts = require('typescript');
const oku = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
let MUT = null;      /* sınama için kaynak değiştirici (mutasyon) */
const kaynak0 = (urun) => urun === 'once' ? { ink: oku(path.join(ONCE, 'acadex-ink.js')), srv: oku(path.join(ONCE, 'sunum-research-index.ts')), gsc: oku(path.join(ONCE, 'generate-slide-content-index.ts')) }
  : { ink: oku(path.join(REPO, 'js/acadex-ink.js')), srv: oku(path.join(REPO, 'supabase/functions/sunum-research/index.ts')), gsc: oku(path.join(REPO, 'supabase/functions/generate-slide-content/index.ts')) };
const kaynak = (urun) => { const k = kaynak0(urun); return MUT ? MUT(Object.assign({}, k)) : k; };
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => String(x == null ? '' : x).trim();
const kes = (src, a, b) => { const i = src.indexOf(a); if (i < 0) throw new Error('bulunamadi: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); if (j <= i) throw new Error('son bulunamadi: ' + b.slice(0, 60)); return src.slice(i, j); };
const X = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* istemci iddia/kalite/onarım fabrikası: #49 + #50 + #52 + #53 (+ yer sözlüğü). Yalnız çağrılan işlevlerin bağımlılıkları gerekir (gevşek). */
const istemci = (urun, ek) => { const S = kaynak(urun || 'yeni').ink; ek = ek || {};
  const titleOf = new Function(kes(S, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
  const kunyeSahibi = new Function(S.match(/  var kunyeSahibi = function[^\n]+/)[0] + ';return kunyeSahibi;')();
  const KB = kes(S, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
  const IB = kes(S, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
  const QB = kes(S, '  /* ---------- #52 (Phase 8.3)', '  /* ---------- #52 son ---------- */');
  const OB = kes(S, '  /* ---------- #53 (Phase 9)', '  /* ---------- #53 son ---------- */');
  const YER = ['  var BV_YER_GENEL = ', '  var BV_YER_DIS = '].map((a) => S.match(new RegExp(a + '[^\\n]+'))[0]).join('\n') + '\n' + kes(S, '  var BV_YER_ES = ', '  var bvK = function') + S.match(/  var bvK = function[^\n]+/)[0] + '\n' + S.match(/  var bvM = function[^\n]+/)[0] + '\n' + kes(S, '  var bvYerler = function (t) {', '  /* #72 (Phase 16): ortak kullanıcı verisi');
  const ad = (b) => [...new Set((b.match(/^ {2}(?:var|const|let)\s+([A-Za-z_$][\w$]*)\s*=/gm) || []).map((x) => x.replace(/^ {2}(?:var|const|let)\s+/, '').replace(/\s*=$/, '')))];
  const dahil = ek.ink || '';
  const hepsi = [...new Set([].concat(ad(KB), ad(IB), ad(QB), ad(OB), ad(dahil)))];
  const f = new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'dirty', 'gqDil', 'X', 'window', 'curLang', 'document', YER + KB + IB + QB + OB + dahil + ';return {' + hepsi.map((a) => a + ':(typeof ' + a + "!=='undefined'?" + a + ':undefined)').join(',') + '};');
  return f(arr, txt, titleOf, { mark: 1, arrow: 1, rect: 1, ellipse: 1 }, kunyeSahibi, { slides: [] }, () => Promise.reject(new Error('ag yok')), () => {}, () => 'tr', X, {}, () => (ek.dil || 'tr'), {}); };
/* sunucu: TS → JS, yalnız adı verilen üst düzey bildirimler (const/function) dilimlenir */
const dilimle = (js, n) => { const re = new RegExp('(?:^|\\n)(?:export\\s+)?(?:const|let|function)\\s+' + n + '\\b'); const m = re.exec(js); if (!m) return ''; let i = m.index + (js[m.index] === '\n' ? 1 : 0), d = 0, s = false, q = null, t = i;
  for (let k = i; k < js.length; k++) { const c = js[k]; if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; } if (c === '"' || c === "'" || c === '`') { q = c; continue; } if (c === '/' && js[k + 1] === '/') { while (js[k] !== '\n' && k < js.length) k++; continue; } if (c === '/' && js[k + 1] === '*') { k = js.indexOf('*/', k + 2) + 1; continue; }
    if (c === '(' || c === '{' || c === '[') d++; else if (c === ')' || c === '}' || c === ']') d--; else if ((c === ';' && d === 0) || (c === '\n' && d === 0 && /[};)\]]\s*$/.test(js.slice(t, k)) && false)) { return js.slice(i, k + 1); } }
  return js.slice(i); };
const sunucu = (urun, adlar, onek) => { const S = kaynak(urun || 'yeni').srv; const js = ts.transpileModule(S, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const parca = adlar.map((n) => dilimle(js, n)).filter(Boolean); const bul = adlar.filter((n) => dilimle(js, n));
  return new Function((onek || '') + '\n' + parca.join('\n') + '\nreturn {' + bul.map((n) => n + ':' + n).join(',') + '};')(); };
/* tam sunucu modülü: importlar atılır, Deno sahtelenir, 'Deno.serve(' satırından önceki üst düzey kod çalıştırılır; adı verilen sembolleri döndürür */
const sunucuModul = (urun, adlar, yanlar) => { let S = kaynak(urun || 'yeni').srv; const i = S.indexOf('\nDeno.serve('); if (i < 0) throw new Error('Deno.serve bulunamadi'); S = S.slice(0, i);
  S = S.replace(/^import[^\n]*\n/gm, '').replace(/^export\s+/gm, '');
  const js = ts.transpileModule(S + '\n;globalThis.__AD = {' + adlar.map((n) => n + ':(typeof ' + n + "!=='undefined'?" + n + ':undefined)').join(',') + '};', { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const Deno = { env: { get: () => undefined }, serve() {}, readTextFileSync() { return ''; } }; const g = Object.assign({}, yanlar || {});
  const f = new Function('Deno', 'createClient', 'global', js + '\n;return globalThis.__AD;'); return f(Deno, () => ({}), globalThis); };
const Y = { mut: (f) => { MUT = f; }, sunucuModul, REPO, ONCE, kaynak, istemci, sunucu, kes, arr, txt, oku, ts };

const titleOfE = (s) => { const h = arr(s && s.els).find((e) => e && e.type === 'h'); return h ? h.text : ''; };
const inkUret = (INKs) => { const i0 = INKs.indexOf('  var gerekGovde = function (k) {'), i1 = INKs.indexOf('  var syDusenMetin = function', i0);
  return new Function('arr', 'titleOf', INKs.slice(i0, i1) + '; return { gerekDegerle: gerekDegerle, gerekKat: gerekKat, gerekGovde: gerekGovde, GEREK_GENEL: GEREK_GENEL, bosBildirim: typeof bosBildirim === "function" ? bosBildirim : null };')(arr, titleOfE); };

const ROOT = path.join(__dirname, 'fixtures', 'academic-integrity');
const kumeDizin = () => ROOT;      /* depoda yalnız geliştirme kümeleri bulunur; mühürlü kabul kümeleri kanıt klasöründedir */
const yukleKume = (ad, k) => require(path.join(kumeDizin(k), ad + '.js'));

/* ---- ortak fabrikalar ---- */
const istemciEk = (urun) => { const S = Y.kaynak(urun).ink;
  const i0 = S.indexOf('  var atifEsle = function (t, num, ust, s, say) {'), i1 = S.indexOf('  /* araştırma hatasının türü', i0);
  let ek = S.slice(i0, i1) + '\n var ekKur = function (s, b) { return b || []; }; var tabloEkNota = function () {};\n';
  /* akademik denetim bloğu (#95-R1 §7/§8) + ICERIK taslağı: yalnız kod → önem */
  const a0 = S.indexOf('  /* ---------- #95-R1 §7/§8 AKADEMİK DENETİM'), a1 = S.indexOf('  /* ---------- #95-R1 son ---------- */');
  ek += '\n var ICERIK = new Proxy({}, { get: function () { return ["warning", "", ""]; } });\n' + (a0 > 0 && a1 > a0 ? S.slice(a0, a1) : '');
  /* yeni ürün bloğu (varsa) */
  const n0 = S.indexOf('  /* ---------- ACADEMIC INTEGRITY v2.0'), n1 = S.indexOf('  /* ---------- ACADEMIC INTEGRITY son ---------- */');
  if (n0 > 0 && n1 > n0) ek += '\n' + S.slice(n0, n1);
  return ek; };
const fab = (urun, dil) => Y.istemci(urun, { ink: istemciEk(urun), dil: dil || 'tr' });
const sec = (I, ps) => ({ parcalar: ps.map((p) => { const sid = 'w' + I.kyHash('kaynak' + p.k); return { sid, pid: 'p' + I.kyHash(sid + '|' + p.t), metin: p.t, tur: 'web' }; }), tam: true });
const guvenli = (f) => { try { return f(); } catch (e) { return { __hata: String(e && e.message || e).slice(0, 200) }; } };

/* ---- A ---- */
const degerleA = (urun, kume) => { const I = fab(urun); return yukleKume('A', kume).map((it) => {
  const r = guvenli(() => I.idKarar(it.iddia, sec(I, it.pasajlar)));
  if (r.__hata) return { id: it.id, kat: it.kat, lang: it.lang, beklenen: it.beklenen, tur: 'HATA', gozlem: r.__hata, dogru: false };
  const durum = r.durum || 'unverified', kod = r.kod, bayrakli = durum === 'partially_supported' || durum === 'contradicted' || durum === 'unsupported' || (durum === 'unverified' && kod === 'karisik');
  let tur;
  if (it.beklenen === 'bayrak') tur = bayrakli ? 'ok' : durum === 'supported' ? 'YANLIS_DOGRULAMA' : 'KACIRILDI'; else tur = bayrakli ? 'GEREKSIZ_BAYRAK' : 'ok';
  return { id: it.id, kat: it.kat, lang: it.lang, beklenen: it.beklenen, kritik: !!it.kritik, gozlem: durum + ':' + kod, tur, dogru: tur === 'ok' }; }); };

/* ---- D ---- */
const degerleD = (urun, kume) => { const I = fab(urun); return yukleKume('D', kume).map((it) => {
  if (it.tur === 'karar') { const r = guvenli(() => I.idKarar(it.iddia, sec(I, it.pasajlar))); if (r.__hata) return { id: it.id, kat: it.kat, lang: it.lang, beklenen: it.beklenen, tur: 'HATA', gozlem: r.__hata, dogru: false };
    const durum = r.durum || 'unverified'; let tur; if (it.beklenen === 'destek') tur = durum === 'supported' ? 'ok' : 'GEREKSIZ_RET'; else tur = durum === 'supported' ? 'YANLIS_DOGRULAMA' : 'ok';
    return { id: it.id, kat: it.kat, lang: it.lang, beklenen: it.beklenen, kritik: !!it.kritik, gozlem: durum + ':' + r.kod, tur, dogru: tur === 'ok' }; }
  const f = I.fillSayiKontrol; if (typeof f !== 'function') return { id: it.id, kat: it.kat, lang: it.lang, beklenen: it.sonuc.join('/'), tur: 'KAPSAM_DISI', gozlem: 'fillSayiKontrol yok', dogru: false };
  const r = guvenli(() => f(it.satirlar, it.zemin)); if (r && r.__hata) return { id: it.id, kat: it.kat, lang: it.lang, beklenen: it.sonuc.join('/'), tur: 'HATA', gozlem: r.__hata, dogru: false };
  const s = Array.isArray(r) ? r : arr(r && r.sonuc); const ok = it.sonuc.every((b, i) => s[i] === b);
  return { id: it.id, kat: it.kat, lang: it.lang, beklenen: it.sonuc.join('/'), gozlem: s.join('/'), tur: ok ? 'ok' : (it.sonuc.some((b, i) => b === 'tut' && s[i] !== 'tut') ? 'GEREKSIZ_RET' : 'KACIRILDI'), dogru: ok }; }); };

/* ---- C ---- */
const regKur = (I, it) => { const reg = {}; Object.keys(it.kaynak).forEach((n) => { const sid = 'w' + I.kyHash('kaynak' + n + it.id), m = it.kaynak[n], pid = 'p' + I.kyHash(sid + '|' + m); reg[sid] = { sid, n: +n, tur: 'web', baslik: 'Kaynak ' + n, url: 'https://ornek.org/' + n, site: 'ornek.org', parca: [{ pid, metin: m, yer: null, tur: 'pasaj' }] }; }); return reg; };
const degerleC = (urun, kume) => { const I = fab(urun); return yukleKume('C', kume).map((it) => {
  const base = { id: it.id, kat: it.kat, lang: it.lang, beklenen: typeof it.beklenen === 'string' ? it.beklenen : JSON.stringify(it.beklenen) };
  if (it.tur === 'bagla' || it.tur === 'onar') { const reg = regKur(I, it), sid = Object.keys(reg).filter((s) => reg[s].n === (it.bag || it.sor))[0], p = reg[sid].parca[0];
    if (it.tur === 'bagla') { const r = { kanit: [{ sid, pid: p.pid, rol: 'aday' }] }, kr = guvenli(() => I.idKarar(it.iddia, I.idParcaSec(r, reg))); if (kr.__hata) return Object.assign(base, { tur: 'HATA', gozlem: kr.__hata, dogru: false });
      const d = kr.durum || 'unverified'; const tur = it.beklenen === 'destek' ? (d === 'supported' ? 'ok' : 'GEREKSIZ_RET') : (d === 'supported' ? 'YANLIS_DOGRULAMA' : 'ok'); return Object.assign(base, { gozlem: d + ':' + kr.kod, tur, dogru: tur === 'ok' }); }
    const r = guvenli(() => I.onKaynakDestek(it.iddia, sid, reg)); if (r && r.__hata) return Object.assign(base, { tur: 'HATA', gozlem: r.__hata, dogru: false });
    const var_ = !!r && !!r.kanit; const tur = it.beklenen === 'var' ? (var_ ? 'ok' : 'GEREKSIZ_RET') : (var_ ? 'YANLIS_DOGRULAMA' : 'ok'); return Object.assign(base, { gozlem: var_ ? 'destek' : 'yok', tur, dogru: tur === 'ok' }); }
  /* atif / dolgu */
  const srcs = Object.keys(it.num).sort((a, b) => it.num[a] - it.num[b]).map((id) => ({ id: +id, ad: 'k' + id })), st = [Object.assign({ notes: '', t: 'x' }, JSON.parse(JSON.stringify(it.serit)))];
  const say = guvenli(() => I.cite(st, srcs, srcs.length)); if (say && say.__hata) return Object.assign(base, { tur: 'HATA', gozlem: say.__hata, dogru: false });
  const b = arr(st[0].b), etk = b.map((x) => (/\[\d+(?:,\s*\d+)*\]\s*[.!?]?\s*$/.test(String(x)) ? String(x).match(/\[\d+(?:,\s*\d+)*\]/g).pop() : null)), e = it.beklenen; let ok = true; const nedenler = [];
  if (e.etiket && etk.indexOf(e.etiket) < 0) { ok = false; nedenler.push('etiket ' + e.etiket + ' yok'); }
  if (e.etiketYok && etk.some(Boolean)) { ok = false; nedenler.push('etiket olmamali'); }
  if (e.etiketYeri != null && etk[e.etiketYeri] == null) { ok = false; nedenler.push('etiket yeri ' + e.etiketYeri); }
  if (arr(e.dolguEtiketsiz).some((i) => etk[i])) { ok = false; nedenler.push('dolgu satirinda etiket'); }
  if (e.yetim != null && say.yetim !== e.yetim) { ok = false; nedenler.push('yetim ' + say.yetim); }
  if (arr(e.gecersizNumaraYok).some((n) => b.some((x) => new RegExp('\\[' + n + '\\]').test(x)))) { ok = false; nedenler.push('gecersiz numara basildi'); }
  return Object.assign(base, { gozlem: JSON.stringify(b).slice(0, 160) + (nedenler.length ? ' · ' + nedenler.join(', ') : ''), tur: ok ? 'ok' : 'ZINCIR_KIRIK', dogru: ok }); }); };

/* ---- B ---- */
const webZinciri = (urun) => { const S = Y.kaynak(urun).srv, a = S.indexOf('      const stems = (t: string) =>'), b = S.indexOf('/* v1.0 P02-KS:', a); if (a < 0 || b < a) throw new Error('web zinciri dilimlenemedi');
  const govde = S.slice(a, b).replace(/const onTopic[^\n]*\n/, ''); return govde; };
const secimKos = (urun) => { const SEM = ['hostOf', 'blocked', 'knSirala', 'trust', 'KN_CEZA', 'sameStory', 'aspHit', 'tekilleKaynak', 'konudaBagimsiz']; let SM; try { SM = Y.sunucuModul(urun, SEM.concat(['KN_DAYANAK_DISI'])); } catch (e) { SM = Y.sunucuModul(urun, SEM); } const g = webZinciri(urun);      /* KN_DAYANAK_DISI (kaynak güvenilirliği v2+): web seçim zinciri bu sabiti okur; eski sunucuda yoktur */
  const js = Y.ts.transpileModule('function __f(tv: any[], topic: string, topicEn: string, aspects: string[], H: any){ const engine: any = {}; const {hostOf, blocked, knSirala, trust, KN_CEZA, sameStory, aspHit, tekilleKaynak, konudaBagimsiz, KN_DAYANAK_DISI} = H;\n' + g + '\n return web; }', { compilerOptions: { target: Y.ts.ScriptTarget.ES2022 } }).outputText;
  const f = new Function(js + '\nreturn __f;')(); return (adaylar, topic, aspects) => f([adaylar], topic, '', aspects, SM); };
const degerleB = (urun, kume) => { const items = yukleKume('B', kume), S = Y.sunucuModul(urun, ['knSinif', 'hostOf', 'sorguGuvenli']), I = fab(urun); let secim = null, secimHata = null; try { secim = secimKos(urun); } catch (e) { secimHata = e.message; }
  return items.map((it) => { const base = { id: it.id, kat: it.kat, lang: it.lang, beklenen: it.beklenen || (it.secilen ? 'secilen:' + it.secilen.join(',') : it.haric ? 'haric:' + it.haric.join(',') : it.sira ? 'sira:' + it.sira.join('<') : 'kopya<=' + it.enFazlaKopya) };
    if (it.tur === 'sinif') { const sv = guvenli(() => S.knSinif(it.url, it.title, it.text)); const h = S.hostOf(it.url); let p = ''; try { p = new URL(it.url).pathname; } catch (_) {} const ist = guvenli(() => I.kkNitelik(h, p, it.title));
      const zayif = !!sv && !sv.__hata, istZ = !!ist && !ist.__hata; const ok = it.beklenen === 'zayif' ? zayif : !sv; return Object.assign(base, { gozlem: 'sunucu=' + JSON.stringify(sv) + ' istemci=' + JSON.stringify(ist), parite: (!!sv === !!ist) , tur: ok ? 'ok' : (it.beklenen === 'zayif' ? 'KACIRILDI' : 'GEREKSIZ_CEZA'), dogru: ok }); }
    if (it.tur === 'secim') { if (!secim) return Object.assign(base, { tur: 'HATA', gozlem: secimHata, dogru: false });
      const w = guvenli(() => secim(it.adaylar.map((x) => Object.assign({}, x)), it.topic, it.aspects)); if (w.__hata) return Object.assign(base, { tur: 'HATA', gozlem: w.__hata, dogru: false });
      const top = w.slice(0, 7).map((r) => r.id), hepsi = w.map((r) => r.id); let ok = true; const n = [];
      if (it.secilen) it.secilen.forEach((i) => { if (top.indexOf(i) < 0) { ok = false; n.push('secilmeli ' + i); } });
      if (it.haric) it.haric.forEach((i) => { if (top.indexOf(i) >= 0) { ok = false; n.push('secilmemeli ' + i); } });
      if (it.sira) { const a = hepsi.indexOf(it.sira[0]), b = hepsi.indexOf(it.sira[1]); if (a < 0 || (b >= 0 && b < a)) { ok = false; n.push('sira'); } }
      if (it.kopyaGrup) { const k = top.filter((i) => it.kopyaGrup.indexOf(i) >= 0).length; if (k > it.enFazlaKopya) { ok = false; n.push('kopya secildi: ' + k); } }
      return Object.assign(base, { gozlem: 'ilk7=' + top.join(',') + (n.length ? ' · ' + n.join('; ') : ''), tur: ok ? 'ok' : 'SECIM_HATASI', dogru: ok }); }
    if (typeof S.sorguGuvenli !== 'function') return Object.assign(base, { tur: 'KAPSAM_DISI', gozlem: 'sorguGuvenli yok', dogru: false });
    const q = guvenli(() => S.sorguGuvenli(it.sorgu, { topic: it.topic, not: it.not })); if (q && q.__hata) return Object.assign(base, { tur: 'HATA', gozlem: q.__hata, dogru: false });
    const L0 = (x) => String(x).toLowerCase(); /* v3.1: yerel ayardan bağımsız küçük harf (tr-locale 'ISO' → 'ıso' yapıp ISO 14001'i yok sayıyordu: değerlendirici hatası) */ const low = L0(q); const sizan = it.yasak.filter((y) => low.indexOf(L0(y)) >= 0), eksik = it.kalmali.filter((k) => low.indexOf(L0(k)) < 0);
    const ok = !sizan.length && !eksik.length; return Object.assign(base, { gozlem: JSON.stringify(q) + (sizan.length ? ' · SIZAN ' + sizan.join('|') : '') + (eksik.length ? ' · KONU EKSIK ' + eksik.join('|') : ''), tur: ok ? 'ok' : (sizan.length ? 'SORGU_SIZINTISI' : 'KONU_KAYBI'), dogru: ok }); }); };

/* ---- E ---- */
const slugE = (s) => 'g:' + String(s).toLowerCase().replace(/[^a-z0-9ğüşıöç]+/gi, '-').replace(/^-|-$/g, '');
const degerleE = (urun, kume, adlar) => { const IST = inkUret(Y.kaynak(urun).ink); const out = [];
  const SET = adlar ? [].concat(...adlar.map((a) => require(a))) : yukleKume('E', kume);
  for (const sc of SET) { const slides = [{ lay: 'cover', els: [{ type: 'h', text: sc.topic || sc.slides[0][0] }], notes: '' }].concat(sc.slides.map(([t, b]) => ({ lay: 'list', els: [{ type: 'h', text: t }, { type: 'ul', text: b.join('\n') }], notes: '' })));
    const dusen = sc.req.map(([ad]) => ({ id: null, t: ad, amac: null, neden: 'bos', gerek: 1, rid: slugE(ad), ifade: sc.note })), R = IST.gerekDegerle({ lang: sc.lang, yol: { dusen }, slides }), farkli = arr(R.farkli).map((x) => x.ad);
    sc.req.forEach(([ad, bek], k) => { const eksik = R.eksik.indexOf(ad) >= 0, durum = eksik ? 'EKSIK' : farkli.indexOf(ad) >= 0 ? 'UNVERIFIED' : R.boyut.some((b) => b.ad === ad) ? 'YETERSIZ' : 'OK';
      const tur = bek === 'OK' ? (eksik ? 'SAHTE_KRITIK' : 'ok') : (eksik ? 'gercek_yakalandi_kritik' : durum === 'UNVERIFIED' ? 'gercek_yakalandi_uyari' : 'GERCEK_GIZLENDI'); out.push({ id: sc.id + (k ? '/' + k : ''), puan: k === 0 || !!adlar, ad, lang: sc.lang, beklenen: bek, gozlem: durum, tur, dogru: bek === 'OK' ? !eksik : durum !== 'OK' && durum !== 'YETERSIZ' }); }); }
  return out; };

/* ---- F ---- */
const sayiMetin = (n) => String(n);
const gosterir = (txt, deger) => { const d = Math.round(+deger); const yazim = [String(d), d.toLocaleString('en-US'), d.toLocaleString('de-DE'), String(d).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')]; return yazim.some((y) => String(txt).indexOf(y) >= 0); };
const degerleF = (urun, kume) => { const items = yukleKume('F', kume); const ref = []; return items.map((it) => { const I = fab(urun, it.lang); const R = ref.find((x) => x.id === it.id) || { dogru: it.dogru };
  const d = { lang: it.lang, slides: JSON.parse(JSON.stringify(it.slides)) }, bulgu = []; const r = guvenli(() => I.akBulgu(d, bulgu)); if (r && r.__hata) return { id: it.id, kat: it.kat, lang: it.lang, beklenen: it.beklenen, tur: 'HATA', gozlem: r.__hata, dogru: false };
  const hesap = bulgu.filter((b) => b.code === 'CALCULATION_MISMATCH'); const metin = hesap.map((b) => (b.why || '') + ' ' + JSON.stringify(b.fix || {})).join(' | ');
  let tur; if (it.beklenen === 'temiz') tur = hesap.length ? 'SAHTE_KRITIK' : 'ok'; else tur = !hesap.length ? 'KACIRILDI' : (R.dogru != null && !gosterir(metin, R.dogru) ? 'BULGU_DOGRU_DEGER_YOK' : 'ok');
  return { id: it.id, kat: it.kat, lang: it.lang, beklenen: it.beklenen, dogruDeger: R.dogru, gozlem: hesap.length ? hesap.map((b) => b.why).join(' | ').slice(0, 200) : 'bulgu yok', tur, dogru: tur === 'ok' }; }); };

const ozet = (o) => { const n = o.length, d = o.filter((x) => x.dogru).length, say = {}; o.forEach((x) => { say[x.tur] = (say[x.tur] || 0) + 1; }); return { n, dogru: d, oran: n ? +(d / n).toFixed(3) : 0, turler: say }; };
const HEPSI = { A: degerleA, B: degerleB, C: degerleC, D: degerleD, E: degerleE, F: degerleF };
module.exports = { HEPSI, ozet, fab, sec, degerleE, Y };
