'use strict';
/* V1 RELEASE SAFETY FREEZE · SUNUCU KAPSAM + İSTEMCİ/SUNUCU UYUMLULUK MATRİSİ (çevrimdışı; gerçek sağlayıcı/üretim yok).
   Gerçek yerel sunum-research işleyicisi (eski = BASELINE kaynak, yeni = bu ağaç) × yapılandırma durumu × eylem. Sağlayıcı fetch'i taklittir ve sayılır; veritabanı/RPC taklittir ve sayılır.
   Kullanım: V1_KAPALI_KALSIN=1 node tests/_v1-uyumluluk.js --eski <baseline-agac> --yeni <yeni-agac> --cikti <json> */
process.env.V1_KAPALI_KALSIN = '1';
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
const a = process.argv.slice(2), arg = (n) => a[a.indexOf(n) + 1];
const ANA = require.main === module;      /* dışarıdan require edilince yalnız işlevler dışa verilir (kabul adaptörü E grubu) */
const ESKI = ANA && arg('--eski'), YENI = ANA && arg('--yeni'), CIKTI = ANA && arg('--cikti');
const oku = (ag, yol) => fs.readFileSync(path.join(ag, yol), 'utf8').replace(/\r\n/g, '\n');
const derle = (src) => ts.transpileModule(src.replace(/EK_ORNEK = crypto\.randomUUID\(\)\.replace\(\/-\/g, ""\)\.slice\(0, 16\);/, 'EK_ORNEK = "a0a0a0a0a0a0a0a0";'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SUR = ANA ? { eski: derle(oku(ESKI, 'supabase/functions/sunum-research/index.ts')), yeni: derle(oku(YENI, 'supabase/functions/sunum-research/index.ts')) } : {};
const DURUM = {
  'S1-acik-kapali': { env: { SUNUM_TEK_ASETAT: 'kapali', SUNUM_TOPLU_ONARIM: 'kapali' }, ayar: { icerik_onarim: { acik: false }, akilli_editor: { acik: false } } },
  'S2-tanimsiz': { env: {}, ayar: {} },
  'S3-okunamiyor': { env: {}, ayar: 'HATA' },
  'S4-yapilandirma-eksik': { env: {}, ayar: 'ATIL' },
  'S5-uretim-benzeri-acik': { env: {}, ayar: { icerik_onarim: { acik: true }, akilli_editor: { acik: true } } },
};
const EYLEM = {
  asetat_uret: { action: 'asetat_uret', v: 1, s: 2, mod: 'yeniden', bilet: 'x', plan: { id: 'p2', baslik: 'Sınırlılıklar' }, dil: 'tr' },
  toplu_onar: { action: 'toplu_onar', v: 1, isler: [{ action: 'icerik_onar', v: 1, hedef: 1, parca: 1, ozet: 'x', metin: 'Revenue grew 12%.', kod: 'FILLER_TEXT', dil: 'en' }] },
  icerik_onar: { action: 'icerik_onar', v: 1, hedef: 1, parca: 1, metin: 'Revenue grew 12%.', kod: 'FILLER_TEXT', dil: 'en' },
  sohbet_duzenle: { action: 'sohbet_duzenle', v: 1, istek: 'kısalt', dil: 'tr', hedefler: [] },
  research: require('./fixtures/benchmark-v1-413.json')['21'].govde,
  iddia_dogrula: { action: 'iddia_dogrula', v: 1, iddialar: [] },
  ek_yenile: { action: 'ek_yenile', sunum: '00000000-0000-4000-8000-000000000000' },
};
const KAPALI = ['asetat_uret', 'toplu_onar', 'icerik_onar', 'sohbet_duzenle'];
const calistir = async (kaynak, durum, govde) => {
  const sayac = { saglayici: 0, rpc: 0, ayarOku: 0, tavily: 0 };
  const ENV = Object.assign({ GROQ_API_KEY: 'test', TAVILY_API_KEY: 'test', SUPABASE_SERVICE_ROLE_KEY: 'test', GEMINI_API_KEY: 'test' }, durum.env);
  const f = async (url) => { url = String(url); if (/tavily/.test(url)) { sayac.tavily++; return { ok: true, status: 200, json: async () => ({ results: [] }) }; } sayac.saglayici++; return { ok: false, status: 503, text: async () => '{}', json: async () => ({}), headers: { get: () => null } }; };
  const zincir = (veri, hata) => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (r) => r({ data: veri, error: hata || null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: veri, error: hata || null }) : () => q) }); return q; };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  const sb = { auth: { getUser: async () => ({ data: { user: { id: 'u-test', is_anonymous: false } }, error: null }) },
    from: (tablo) => { if (tablo === 'site_settings') { sayac.ayarOku++; if (durum.ayar === 'ATIL') throw new Error('tablo yok'); if (durum.ayar === 'HATA') return zincir(null, { message: 'okunamadı' }); const anahtar = { cur: null }; const q = new Proxy(function () {}, { get: (t, p) => (p === 'eq' ? (k, v) => { anahtar.cur = v; return q; } : p === 'then' ? (r) => r({ data: durum.ayar[anahtar.cur] ? { value: durum.ayar[anahtar.cur] } : null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: durum.ayar[anahtar.cur] ? { value: durum.ayar[anahtar.cur] } : null, error: null }) : () => q) }); return q; } return zincir(null); },
    rpc: () => { sayac.rpc++; return zincir(null); } };
  new Function('createClient', 'Deno', 'fetch', kaynak)(() => sb, Deno, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  try { const r = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(govde) })); let j = null; try { j = await r.json(); } catch (x) { j = null; } return { status: r.status, durum: j && j.durum, hata: j && j.error ? String(j.error).slice(0, 60) : '', sayac }; }
  finally { console.log = lg; console.warn = w; console.error = e; }
};
if (!ANA) module.exports = { calistir, DURUM, derle };
else (async () => {
  const sonuc = [];
  for (const sv of ['eski', 'yeni']) for (const d of Object.keys(DURUM)) for (const ey of Object.keys(EYLEM)) {
    const r = await calistir(SUR[sv], DURUM[d], EYLEM[ey]);
    const kapali = r.status === 403 && r.durum === 'kapali';
    sonuc.push({ sunucu: sv, durum: d, eylem: ey, kapali_eylem_mi: KAPALI.includes(ey), status: r.status, sunucu_durum: r.durum || '', saglayici: r.sayac.saglayici, tavily: r.sayac.tavily, rpc_hak: r.sayac.rpc, ayar_okuma: r.sayac.ayarOku, kapıda_kapandı: kapali, hata: r.hata });
  }
  fs.writeFileSync(CIKTI, JSON.stringify(sonuc, null, 1));
  const ozet = {}; sonuc.forEach((x) => { if (!x.kapali_eylem_mi) return; const k = x.sunucu + ' ' + x.durum; ozet[k] = ozet[k] || { kapali: 0, toplam: 0, saglayici: 0, rpc: 0 }; ozet[k].toplam++; if (x.kapıda_kapandı) ozet[k].kapali++; ozet[k].saglayici += x.saglayici; ozet[k].rpc += x.rpc_hak; });
  console.table(ozet);
  const ilk = {}; sonuc.filter((x) => !x.kapali_eylem_mi).forEach((x) => { const k = x.sunucu + ' ' + x.eylem; ilk[k] = ilk[k] || new Set(); ilk[k].add(x.status + '/' + x.sunucu_durum); }); Object.keys(ilk).forEach((k) => console.log('ACIK-YOL', k, [...ilk[k]].join(' | ')));
})().catch((e) => { console.error(e); process.exit(1); });
