/* ==========================================================================
   ACADIA · yerel içerik üretimi çekirdeği (tools/acadia/cekirdek.js), 22.12.2026
   Bulut (Gemini/Groq) yerine PC'deki Ollama ile çalışır; ücret yok, veri bilgisayardan çıkmaz
   (yalnız Wikipedia/kamu malı sayfa okunur ve taslak Supabase'e yazılır).

   Neden ayrı bir üretici yazılmadı: IELTS istemleri, desenler, düzeltme ve denetim kuralları
   supabase/functions/ielts-uret/index.ts'te. Bu dosya o kaynağı TypeScript ile çevirip (serve ve
   import satırları atılır) aynı fonksiyonları çağırır; yalnız MODEL ÇAĞRISI (`uret`), süre bütçesi (T0)
   ve kaynak okuma (`kaynakGetir`: + Wikipedia) değiştirilir. Bulutta bir kural değişirse Acadia da
   aynı kuralla üretir.

   Modeller (Ollama): hızlı `ACADIA_MODEL` (vars. qwen3:8b, 8 GB kartta tamamen GPU'da),
   güçlü `ACADIA_GUCLU` (vars. gpt-oss:20b, yavaş; gece modu ve "güçlü" seçeneği).
   Ortam: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (ASLA dosyaya yazılmaz), OLLAMA_URL (vars. http://127.0.0.1:11434).
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path');
const KOK = path.join(__dirname, '..', '..');
const KAYNAK = path.join(KOK, 'supabase', 'functions', 'ielts-uret', 'index.ts');
const AYAR = {
  ollama: (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/+$/, ''),
  hizli: process.env.ACADIA_MODEL || 'qwen3:8b',
  guclu: process.env.ACADIA_GUCLU || 'gpt-oss:20b',
  baglam: Number(process.env.ACADIA_BAGLAM || 16384),
  bekleme: Number(process.env.ACADIA_ZAMAN || 30 * 60 * 1000)   /* tek model çağrısı en çok 30 dk (gpt-oss yavaş) */
};

/* ---------- ielts-uret kaynağını yükle ---------- */
const DISA = ['parcaCalis', 'tekCalis', 'konuOner', 'konuDenetle', 'jsonCoz', 'kaynakGetir', 'R_PLAN', 'L_PLAN', 'KAYNAK_ALAN', 'kopyaKontrol', 'KOPYA_N'];
function ieltsYukle(kaynak) {
  let ts; try { ts = require('typescript'); } catch (e) { throw new Error('typescript paketi yok: proje kökünde bir kez "npm install" çalıştır'); }
  let src = kaynak != null ? kaynak : fs.readFileSync(KAYNAK, 'utf8');
  src = src.replace(/\r\n/g, '\n');
  const sv = src.search(/^serve\(/m); if (sv < 0) throw new Error('ielts-uret/index.ts beklenen biçimde değil (serve yok)');
  src = src.slice(0, sv).replace(/^import .*$/gm, '');
  let js = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  js = js.replace(/^"use strict";?/m, '').replace(/^export \{\};?$/m, '');
  const kuyruk = '\nreturn { ' + DISA.map((n) => n + ': ' + n).join(', ') +
    ', ayarla: { uret: (f) => { uret = f }, kaynakGetir: (f) => { kaynakGetir = f }, sure: (ms) => { T0 = Date.now() - 140000 + ms }, hata: (h) => { SON_HATA = h }, sonHata: () => SON_HATA } };';
  const Deno = { env: { get: (k) => process.env[k] } };
  return new Function('Deno', js + kuyruk)(Deno);
}

/* ---------- Ollama ---------- */
async function ollamaDurum() {
  try {
    const r = await fetch(AYAR.ollama + '/api/tags', { signal: AbortSignal.timeout(3000) });
    if (!r.ok) return { calisiyor: false, modeller: [] };
    const d = await r.json(); return { calisiyor: true, modeller: (d.models || []).map((m) => m.name) };
  } catch (e) { return { calisiyor: false, modeller: [] }; }
}
/* model adı → Ollama isteği: Qwen3'te düşünme kapalı (hız; JSON doğrudan), gpt-oss'ta düşük düşünme */
function ollamaGovde(model, sistem, istem, tok) {
  const oss = /gpt-oss/i.test(model);
  const g = { model, stream: true, messages: [{ role: 'system', content: sistem }, { role: 'user', content: istem }],
    options: { temperature: 0.7, num_ctx: AYAR.baglam, num_predict: Math.round(Math.max(tok, 2000) * (oss ? 2 : 1.4)) } };
  if (oss) g.think = 'low'; else { g.think = false; g.format = 'json'; }
  return g;
}
/* akış (NDJSON): tek parça yanıtta Node 5 dakikada bağlantıyı keser; yavaş model bunu aşar */
async function akisOku(r) {
  const c = new TextDecoder(); let artik = '', metin = '', neden = '', hata = '';
  const satir = (x) => { if (!x.trim()) return; const d = JSON.parse(x); if (d.error) hata = String(d.error).slice(0, 120); if (d.message && d.message.content) metin += d.message.content; if (d.done) neden = d.done_reason || 'stop'; };
  for await (const p of r.body) { artik += c.decode(p, { stream: true }); const l = artik.split('\n'); artik = l.pop(); l.forEach(satir); }
  satir(artik + c.decode());
  return { metin, neden, hata: hata || (neden ? '' : 'yanıt yarıda kaldı') };
}
function saglayici(api, model) {
  return async function (sistem, istem, tok) {
    try {
      const r = await fetch(AYAR.ollama + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ollamaGovde(model, sistem, istem, tok)), signal: AbortSignal.timeout(AYAR.bekleme) });
      if (!r.ok) { api.ayarla.hata('ollama ' + model + ': HTTP ' + r.status + (r.status === 404 ? ' (model indirilmemiş: ollama pull ' + model + ')' : '')); return null; }
      const d = await akisOku(r);
      if (d.hata) { api.ayarla.hata('ollama ' + model + ': ' + d.hata); return null; }
      if (d.neden === 'length') { api.ayarla.hata('ollama ' + model + ': yanıt kesildi'); return null; }
      return { veri: api.jsonCoz(d.metin), model: 'acadia/' + model };
    } catch (e) {
      api.ayarla.hata('ollama ' + model + ': ' + (e && e.name === 'TimeoutError' ? 'zaman aşımı' : /ECONNREFUSED|fetch failed/i.test(String(e && (e.cause && e.cause.code || e.message))) ? 'Ollama çalışmıyor' : 'okunamadı (' + String(e && e.message || e).slice(0, 80) + ')'));
      return null;
    }
  };
}

/* ---------- araştırma: Wikipedia (ücretsiz API) ---------- */
const WIKI = 'https://en.wikipedia.org';
const UA = { 'User-Agent': 'AcadexAcadia/1.0 (https://acadex.com.tr; egitim icerigi arastirmasi)', Accept: 'application/json' };
/* "How mosses survive drought — Mosses can…" → arama sorgusu: başlık kısmı */
function aramaSorgusu(konu) { return String(konu || '').split(/\s+[—–-]\s+|: /)[0].replace(/[^\p{L}\p{N}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120); }
async function wikiAra(konu, getir) {
  getir = getir || fetch;
  const q = aramaSorgusu(konu); if (!q) return null;
  try {
    const a = await getir(WIKI + '/w/api.php?action=query&list=search&format=json&srlimit=4&srsearch=' + encodeURIComponent(q), { headers: UA, signal: AbortSignal.timeout(10000) });
    if (!a.ok) return null;
    const ad = ((await a.json()).query || {}).search || [];
    for (const s of ad) {
      const k = await wikiSayfa(s.title, getir);
      if (k && k.metin.length >= 1500) return k;
    }
  } catch (e) { /* ağ yok: kaynaksız üretim */ }
  return null;
}
async function wikiSayfa(baslik, getir) {
  getir = getir || fetch;
  const r = await getir(WIKI + '/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&titles=' + encodeURIComponent(baslik), { headers: UA, signal: AbortSignal.timeout(10000) });
  if (!r.ok) return null;
  const sayfa = Object.values(((await r.json()).query || {}).pages || {})[0];
  if (!sayfa || sayfa.missing !== undefined || !sayfa.extract) return null;
  /* başlık satırları, kaynakça ve sonrası atılır; en çok 8000 harf (8 GB kartta bağlam payı) */
  let m = sayfa.extract.split(/\n==\s*(See also|References|Notes|Further reading|External links|Bibliography)\s*==/)[0];
  m = m.replace(/\n=+[^=\n]+=+\n/g, '\n').replace(/\n{2,}/g, '\n').trim().slice(0, 8000);
  return { url: WIKI + '/wiki/' + encodeURIComponent(sayfa.title.replace(/ /g, '_')), baslik: 'Wikipedia: ' + sayfa.title, metin: m, lisans: 'CC BY-SA reference (facts only)' };
}
const wikiUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === 'en.wikipedia.org' && /^\/wiki\/[^/]+$/.test(x.pathname) ? decodeURIComponent(x.pathname.slice(6)).replace(/_/g, ' ') : null; } catch (e) { return null; } };
/* hangi parçalar araştırılır: Reading hepsi; Listening 3–4 (akademik), 1–2 gündelik ve kurgusal */
const arastirilir = (bolum, n) => bolum === 'reading' || (bolum === 'listening' && n >= 3);

/* ---------- Supabase (PostgREST; yalnız gereken zincirler, servis anahtarıyla) ---------- */
function veritabani(url, anahtar, getir) {
  getir = getir || fetch;
  url = String(url || '').replace(/\/+$/, '');
  if (!url || !anahtar) throw new Error('SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY ortam değişkenleri gerekli');
  const bas = { apikey: anahtar, Authorization: 'Bearer ' + anahtar, 'Content-Type': 'application/json' };
  function sorgu(tablo) {
    const q = { tablo, yontem: 'GET', govde: null, f: [], sec: null, tek: null, sinir: null };
    const o = {
      select(c) { q.sec = c; return o; }, eq(k, v) { q.f.push(k + '=eq.' + encodeURIComponent(v)); return o; },
      in(k, l) { q.f.push(k + '=in.(' + l.map((x) => encodeURIComponent('"' + x + '"')).join(',') + ')'); return o; },
      limit(n) { q.sinir = n; return o; }, insert(g) { q.yontem = 'POST'; q.govde = g; return o; }, update(g) { q.yontem = 'PATCH'; q.govde = g; return o; },
      single() { q.tek = 'tek'; return o; }, maybeSingle() { q.tek = 'belki'; return o; },
      then(ok, ko) { return calis().then(ok, ko); }
    };
    async function calis() {
      const p = [].concat(q.sec ? ['select=' + encodeURIComponent(q.sec)] : [], q.f, q.sinir ? ['limit=' + q.sinir] : []);
      const h = Object.assign({}, bas); if (q.yontem !== 'GET') h.Prefer = 'return=representation';
      try {
        const r = await getir(url + '/rest/v1/' + q.tablo + (p.length ? '?' + p.join('&') : ''), { method: q.yontem, headers: h, body: q.govde ? JSON.stringify(q.govde) : undefined });
        const d = await r.json().catch(() => null);
        if (!r.ok) return { data: null, error: { message: (d && (d.message || d.error)) || 'HTTP ' + r.status, code: d && d.code } };
        const l = Array.isArray(d) ? d : d == null ? [] : [d];
        if (q.tek === 'tek') return l.length ? { data: l[0], error: null } : { data: null, error: { message: 'satır yok' } };
        if (q.tek === 'belki') return { data: l[0] || null, error: null };
        return { data: l, error: null };
      } catch (e) { return { data: null, error: { message: 'Supabase\'e ulaşılamadı: ' + (e && e.message || e) } }; }
    }
    return o;
  }
  return {
    from: sorgu,
    /* panelden gelen kullanıcı belirteci yönetici mi (bulut fonksiyonundaki denetimin aynısı) */
    async yonetici(jwt) {
      try {
        const r = await getir(url + '/auth/v1/user', { headers: { apikey: anahtar, Authorization: 'Bearer ' + jwt } });
        if (!r.ok) return null;
        const u = await r.json(); if (!u || !u.id) return null;
        const p = await sorgu('profiles').select('is_admin').eq('id', u.id).maybeSingle();
        return p.data && p.data.is_admin ? u.id : null;
      } catch (e) { return null; }
    }
  };
}

/* ---------- işler (bulut fonksiyonunun sunucu bölümüyle aynı akış) ---------- */
function acadia(o) {
  o = o || {};
  const api = o.api || ieltsYukle();
  const db = o.db || veritabani(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const asilKaynak = api.kaynakGetir, getir = o.getir || fetch;
  /* kaynak: Wikipedia adresi Wikipedia API'siyle, öteki (kamu malı ABD kurum siteleri) bulut kuralıyla */
  api.ayarla.kaynakGetir(async function (u) {
    const t = wikiUrl(u);
    if (!t) return asilKaynak(u);
    const k = await wikiSayfa(t, getir).catch(() => null);
    return k && k.metin.length >= 1200 ? k : { hata: 'Wikipedia sayfası okunamadı ya da kısa: ' + t };
  });
  const model = (guclu) => (guclu ? AYAR.guclu : AYAR.hizli);
  function hazirla(guclu) { api.ayarla.uret(saglayici(api, model(guclu))); api.ayarla.sure(AYAR.bekleme * 3); api.ayarla.hata(''); }

  async function kacinListe() {
    const { data } = await db.from('ielts_icerik').select('bolum,baslik,veri').in('bolum', ['reading', 'listening']);
    return (data || []).flatMap((r) => ((r.veri && r.veri.metinler) || []).map((m) => m.baslik)).slice(0, 60);
  }
  async function konu(b, guclu) {
    hazirla(guclu);
    const kacin = await kacinListe();
    const { data: tsl } = await db.from('ielts_taslak').select('konu,konular:veri->konular').eq('bolum', b.bolum).limit(60);
    const mevcut = kacin.concat((tsl || []).flatMap((t) => [t.konu].concat(Object.values(t.konular || {})))).filter((x) => typeof x === 'string' && x.trim());
    const r = await api.konuOner(b.bolum, mevcut);
    if (r.hata) throw Object.assign(new Error(r.hata), { durum: 502 });
    return { konu: r.liste, model: r.model };
  }
  /* bir parça: araştırma (kaynak verilmediyse) → bulutla aynı parcaCalis; gece modunda denetimden geçmeyen parça güçlü modelle bir kez daha */
  async function parca(b, uid, secenek) {
    secenek = secenek || {};
    const n = Number(b.parca), max = b.bolum === 'reading' ? 3 : 4;
    if (!(n >= 1 && n <= max)) throw Object.assign(new Error('parça numarası geçersiz'), { durum: 400 });
    const konuMetni = String(b.parcaKonu || b.konu || '').slice(0, 160);
    const engel = [b.konu, b.parcaKonu].filter(Boolean).flatMap((k) => api.konuDenetle(k, b.bolum, n, []).engel);
    if (engel.length) throw Object.assign(new Error('konu uygun değil: ' + engel[0]), { durum: 400 });
    const g = Object.assign({}, b, { konu: String(b.konu || '').slice(0, 160) });
    if (!g.kaynak && arastirilir(b.bolum, n) && konuMetni && secenek.arastir !== false) {
      const k = await wikiAra(konuMetni, getir); if (k) g.kaynak = k.url;
    }
    const kacin = await kacinListe();
    hazirla(b.motor === 'guclu');
    let { taslak } = await api.parcaCalis(db, uid, g, kacin);
    const etiket = (b.bolum === 'reading' ? 'Passage ' : 'Part ') + n + ':';
    if (secenek.gece && b.motor !== 'guclu' && (taslak.hatalar || []).some((h) => String(h).indexOf(etiket) === 0)) {
      hazirla(true);
      taslak = (await api.parcaCalis(db, uid, Object.assign({}, g, { taslak_id: taslak.id }), kacin)).taslak;
    }
    return { taslak };
  }
  async function tek(b, uid) {
    hazirla(b.motor === 'guclu');
    const r = await api.tekCalis(b.bolum, String(b.tur || ''), String(b.konu || '').slice(0, 160));
    if (r.hata) throw Object.assign(new Error(r.hata), { durum: 502 });
    const { data, error } = await db.from('ielts_taslak').insert({ bolum: b.bolum, baslik: r.baslik, konu: String(b.konu || '').slice(0, 160), veri: r.veri, anahtar: null, durum: r.hatalar.length ? 'hatali' : 'hazir', hatalar: r.hatalar, model: r.model, olusturan: uid }).select('*').single();
    if (error) throw new Error(error.message);
    return { taslak: data };
  }
  /* panel/komut isteği: bulut fonksiyonunun gövdesiyle aynı ({islem, bolum, parca, …}) + motor:'guclu' */
  async function istek(b, uid, secenek) {
    if (b.islem === 'konu' && (b.bolum === 'reading' || b.bolum === 'listening')) return konu(b, b.motor === 'guclu');
    if (b.islem === 'parca' && (b.bolum === 'reading' || b.bolum === 'listening')) return parca(b, uid, secenek);
    if (b.islem === 'tek' && ['task1', 'task2', 'speaking'].includes(b.bolum)) return tek(b, uid);
    throw Object.assign(new Error('geçersiz istek'), { durum: 400 });
  }
  /* tam deneme (komut / gece): konu öner → her parçaya ilk uygun öneri → parçalar sırayla */
  async function tamDeneme(bolum, uid, secenek) {
    secenek = secenek || {};
    const max = bolum === 'reading' ? 3 : 4;
    let oneri = []; try { oneri = (await konu({ bolum })).konu; } catch (e) { (secenek.gunluk || console.log)('konu önerisi alınamadı: ' + e.message + ' (konusuz devam)'); }
    let id = null, t = null;
    for (let n = 1; n <= max; n++) {
      const p = oneri.find((x) => x.n === n), c = p && p.secenekler.find((s) => !s.uyari.length) || (p && p.secenekler[0]);
      (secenek.gunluk || console.log)((bolum === 'reading' ? 'Passage ' : 'Part ') + n + ': ' + (c ? c.baslik : 'serbest konu') + ' …');
      t = (await parca({ islem: 'parca', bolum, parca: n, taslak_id: id, parcaKonu: c ? c.konu : undefined }, uid, secenek)).taslak; id = t.id;
    }
    return t;
  }
  return { istek, konu, parca, tek, tamDeneme, db, api };
}

module.exports = { AYAR, ieltsYukle, ollamaDurum, ollamaGovde, saglayici, aramaSorgusu, wikiAra, wikiSayfa, wikiUrl, arastirilir, veritabani, acadia };
