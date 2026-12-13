#!/usr/bin/env node
/* ==========================================================================
   ACADEX KIDS · Google Cloud TTS (Chirp 3 HD) ses üretimi (kids/ses/google.js), 12.12.2026
   Kokoro yerine. uret: en/ ya da tr/ + liste.json; karakter uret: kim/<rol>/ + liste.json.
   Sesler 12.12.2026 dinlenip seçildi (en/tr Leda, roller K_SECIM / K_GEMINI).

   KOTA: ücretsiz Chirp 3 HD kotası ayda 900.000 karakter (sahip kararı, aşılmaz).
   Bu araç gönderdiği her metni UTF-8 bayt olarak sayar (Türkçe harf 2 bayt: karakterden
   fazla sayar, güvenli taraf) ve kids/ses/_deneme/google-kullanim.json'a ay ay yazar.
   Sayaç + istek > SINIR ise istek GÖNDERİLMEZ. Sayaç yalnız bu aracı görür: aynı
   Google projesinde başka kullanım varsa Cloud Console'daki sayıya da bakın.
   Ses listesi (sesler) kotadan yemez.

   Kimlik: ADC (gcloud auth application-default login; kota projesi ADC'deki quota_project_id)
   ya da $env:GOOGLE_TTS_KEY. Hiçbiri dosyaya yazılmaz.
   Kullanım (proje klasöründe, PowerShell):
     node kids/ses/google.js sesler tr-TR       # o dildeki Chirp 3 HD sesleri (ücretsiz)
     node kids/ses/google.js kullanim           # bu ay ne kadar harcandı
     node kids/ses/google.js uret --dil en --ses en-GB-Chirp3-HD-Aoede --kuru   # ne kadar yiyecek
     node kids/ses/google.js uret --dil en --ses en-GB-Chirp3-HD-Aoede          # kalıcı üretim → en/*.mp3 + liste.json
     node kids/ses/google.js uret --dil tr --ses tr-TR-Chirp3-HD-Leda [--hepsi]
     node kids/ses/google.js karakter uret [rol,rol] [--kuru] [--hepsi]         # kalıcı: kim/<rol>/ + liste.json (çocuklar Gemini: $env:GEMINI_TTS_KEY)
   Kalıcı üretimde de sınır geçerli: iş başlamadan bütün bayt hesaplanır.
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path');
const KOK = __dirname, DENEME = path.join(KOK, '_deneme');
const SAYAC = path.join(DENEME, 'google-kullanim.json');
const API = 'https://texttospeech.googleapis.com/v1';
const ANAHTAR = process.env.GOOGLE_TTS_KEY || '';
const SINIR = 900000;
/* hız: Google önizlemesi 1.0 (12.12.2026: 0.9 "önizlemeden farklı" bulundu). --hiz ile değişir.
   Kalite: Google'ın MP3'ü 24 kHz / 32 kbps (düşük); sıkıştırmasız LINEAR16 alınır, ffmpeg 64 kbps MP3 yapar. */
const HIZ = (() => { const i = process.argv.indexOf('--hiz'), h = i > 0 ? Number(process.argv[i + 1]) : 1; if (!(h >= 0.5 && h <= 2)) throw new Error('--hiz 0.5–2 arası olmalı.'); return h; })();
const MP3_KBPS = '64k';
function mp3Yap(wav) {
  const p = require('child_process').spawnSync('ffmpeg', ['-loglevel', 'error', '-i', 'pipe:0', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', MP3_KBPS, '-f', 'mp3', 'pipe:1'], { input: wav, maxBuffer: 64 * 1024 * 1024 });
  if (p.error || p.status !== 0 || !p.stdout.length) throw new Error('ffmpeg mp3: ' + String(p.stderr || p.error).slice(0, 200) + ' (ffmpeg kurulu mu?)');
  return p.stdout;
}

const ay = () => new Date().toISOString().slice(0, 7);
const bayt = (s) => Buffer.byteLength(s, 'utf8');
function sayacOku() {
  try { const j = JSON.parse(fs.readFileSync(SAYAC, 'utf8')); if (j.ay === ay()) return j; } catch (e) { /* yok */ }
  return { ay: ay(), bayt: 0, istek: 0 };
}
function sayacYaz(j) { fs.mkdirSync(DENEME, { recursive: true }); fs.writeFileSync(SAYAC, JSON.stringify(j, null, 1)); }
/* kimlik: GOOGLE_TTS_KEY varsa API anahtarı, yoksa ADC (gcloud auth application-default login).
   ADC dosyası okunur, belirteç bellekte kalır, hiçbir yere yazılmaz. */
function adcYol() {
  const os = require('os');
  return process.env.GOOGLE_APPLICATION_CREDENTIALS || (process.platform === 'win32'
    ? path.join(process.env.APPDATA || '', 'gcloud', 'application_default_credentials.json')
    : path.join(os.homedir(), '.config', 'gcloud', 'application_default_credentials.json'));
}
let ADC = null;
async function basliklar() {
  if (ANAHTAR) return { 'X-Goog-Api-Key': ANAHTAR };
  if (!ADC || ADC.bitis < Date.now() + 60000) {
    let c; try { c = JSON.parse(fs.readFileSync(adcYol(), 'utf8')); } catch (e) { throw new Error('Kimlik yok: GOOGLE_TTS_KEY ya da ADC (gcloud auth application-default login) gerekli.'); }
    if (c.type !== 'authorized_user') throw new Error('ADC türü desteklenmiyor: ' + c.type + ' (yalnız authorized_user).');
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', client_id: c.client_id, client_secret: c.client_secret, refresh_token: c.refresh_token }) });
    const j = await r.json();
    if (!r.ok || !j.access_token) throw new Error('ADC belirteci alınamadı: ' + (j.error_description || j.error || r.status) + ' (gcloud auth application-default login ile yenileyin).');
    ADC = { belirtec: j.access_token, proje: c.quota_project_id || '', bitis: Date.now() + (j.expires_in || 3000) * 1000 };
  }
  return Object.assign({ Authorization: 'Bearer ' + ADC.belirtec }, ADC.proje ? { 'x-goog-user-project': ADC.proje } : {});
}
function anahtarVar() { if (!ANAHTAR && !fs.existsSync(adcYol())) throw new Error('Kimlik yok: $env:GOOGLE_TTS_KEY ya da ADC (gcloud auth application-default login). Anahtarı dosyaya yazma.'); }
const dilOf = (ses) => ses.split('-').slice(0, 2).join('-');

async function istek(yol, govde) {
  let r;
  for (let d = 0; ; d++) {
    try { r = await fetch(API + yol, { method: govde ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, await basliklar()), body: govde ? JSON.stringify(govde) : undefined }); break; }
    catch (e) { if (d >= 5) throw e; await new Promise((z) => setTimeout(z, 5000 * (d + 1))); }   /* ağ kesintisi: bekle, yeniden */
  }
  const t = await r.text();
  if (!r.ok) { const e = new Error('HTTP ' + r.status + ': ' + t.slice(0, 300)); e.durum = r.status; throw e; }
  return JSON.parse(t);
}

async function sesler(dil) {
  anahtarVar();
  const j = await istek('/voices' + (dil ? '?languageCode=' + encodeURIComponent(dil) : ''));
  return (j.voices || []).filter((v) => /Chirp3-HD/.test(v.name)).map((v) => ({ ad: v.name, cins: v.ssmlGender }));
}

/* paralel isteklerde: yoldaki baytlar ayrılır (bekleyen), sayaç yanıt gelince taze okunup yazılır */
let bekleyen = 0;
async function sentezle(ses, metin) {
  const n = bayt(metin), b0 = sayacOku().bayt;
  if (b0 + bekleyen + n > SINIR) throw new Error('Aylık sınır: ' + (b0 + bekleyen) + ' + ' + n + ' > ' + SINIR + '. İstek gönderilmedi.');
  bekleyen += n;
  const govde = (hiz) => ({ input: { text: metin }, voice: { languageCode: dilOf(ses), name: ses }, audioConfig: Object.assign({ audioEncoding: 'LINEAR16', sampleRateHertz: 24000 }, hiz && hiz !== 1 ? { speakingRate: hiz } : {}) });
  let r;
  try {
    try { r = await istek('/text:synthesize', govde(HIZ)); }
    catch (e) { if (e.durum !== 400 || !/speak|rate/i.test(e.message)) throw e; r = await istek('/text:synthesize', govde(0)); }   /* başarısız istek ücretlenmez */
  } finally { bekleyen -= n; }
  const j = sayacOku(); j.bayt += n; j.istek++; sayacYaz(j);
  return mp3Yap(Buffer.from(r.audioContent, 'base64'));
}

/* ---------- kalıcı üretim (kokoro.js → uret ile aynı sözleşme) ----------
   Dosya adları uret.js → dosyaAdi ile birebir: site kodu değişmez. liste.json'da yalnız o dilin
   "<dil>:" kayıtları ve ses.<dil> değişir; öteki dil, karakterler (en@), efektler yerinde kalır.
   ses.<dil> = "g-<bölge>-<ad>-<hız>" (kids-ses.js sürümü 24 harfte keser: kısa tutulur).
   Başlamadan bütün işin baytı hesaplanır: sayaç + iş > SINIR ise HİÇ başlamaz.
   Yarıda kalırsa ilerleme dosyasından sürer; hata varsa liste.json değişmez. */
const kimlik = (ses, hiz) => 'g-' + dilOf(ses) + '-' + ses.split('-').pop() + '-' + hiz;
async function uret(dil, ses, hepsi, kuru) {
  if (!/^(en|tr)$/.test(dil)) throw new Error('--dil en ya da tr olmalı.');
  if (!ses || ses.slice(0, 2) !== dil || !/Chirp3-HD-[A-Za-z]+$/.test(ses)) throw new Error('--ses o dilin Chirp 3 HD sesi olmalı (ör. ' + (dil === 'en' ? 'en-GB-Chirp3-HD-Aoede' : 'tr-TR-Chirp3-HD-Leda') + ').');
  const katalog = require('./katalog.js'), { dosyaAdi } = require('./uret.js'), LISTE = path.join(KOK, 'liste.json');
  const id = kimlik(ses, HIZ), ILER = path.join(DENEME, 'google-ilerleme-' + dil + '.json');
  const liste = JSON.parse(fs.readFileSync(LISTE, 'utf8')), L = katalog().filter((x) => x.dil === dil);
  let ilerleme = { id, bitti: {} };
  try { const j = JSON.parse(fs.readFileSync(ILER, 'utf8')); if (j.id === id && !hepsi) ilerleme = j; } catch (e) { /* yok */ }
  const ayni = (liste.ses || {})[dil] === id && !hepsi, is = [], hazir = {};
  for (const x of L) {
    const ad = dosyaAdi(dil, x.metin), var_ = fs.existsSync(path.join(KOK, ad));
    if (var_ && (ayni || ilerleme.bitti[ad])) hazir[dil + ':' + x.metin] = ad; else is.push({ metin: x.metin, ad });
  }
  const top = is.reduce((a, x) => a + bayt(x.metin), 0), s0 = sayacOku();
  console.log(L.length + ' ' + dil + ' cümle; ses ' + id + '; üretilecek ' + is.length + ' (' + top + ' bayt), hazır ' + Object.keys(hazir).length + '. Bu ay: ' + s0.bayt + ' / ' + SINIR + '.');
  if (s0.bayt + top > SINIR) throw new Error('Aylık sınır aşılır (' + (s0.bayt + top) + ' > ' + SINIR + '). Hiç istek gönderilmedi.');
  if (kuru) return;
  if (is.length) {
    anahtarVar();
    if (!(await sesler(dilOf(ses))).some((v) => v.ad === ses)) throw new Error(ses + ' bulunamadı (node kids/ses/google.js sesler ' + dilOf(ses) + ').');
    const kaydet = () => { fs.mkdirSync(DENEME, { recursive: true }); fs.writeFileSync(ILER, JSON.stringify(ilerleme)); };
    let sira = 0, n = 0, hata = 0, dur = 0; const t0 = Date.now();
    const isci = async () => {
      while (sira < is.length) {
        if (dur > Date.now()) await new Promise((r) => setTimeout(r, dur - Date.now()));
        const x = is[sira++];
        for (let deneme = 0; ; deneme++) {
          try {
            const mp3 = await sentezle(ses, x.metin);
            fs.mkdirSync(path.dirname(path.join(KOK, x.ad)), { recursive: true });
            fs.writeFileSync(path.join(KOK, x.ad), mp3);
            ilerleme.bitti[x.ad] = 1; hazir[dil + ':' + x.metin] = x.ad; n++;
            if (n % 100 === 0) { kaydet(); console.log('  ' + n + '/' + is.length + ' (' + Math.round((Date.now() - t0) / 1000) + ' sn)'); }
            break;
          } catch (e) {
            if (/Aylık sınır/.test(e.message)) { sira = is.length; hata++; console.error('✗ ' + e.message); break; }
            /* 429 = dakikalık istek kotası: bütün işçiler birlikte bekler (dakika penceresi dolsun) */
            if (e.durum === 429 && deneme < 6) { if (Date.now() > dur) { dur = Date.now() + 20000; console.log('  … dakikalık istek sınırı, 20 sn bekleniyor'); } await new Promise((r) => setTimeout(r, Math.max(1000, dur - Date.now()))); continue; }
            if (e.durum >= 500 && deneme < 4) { await new Promise((r) => setTimeout(r, 2000 * (deneme + 1))); continue; }
            hata++; console.error('✗ ' + JSON.stringify(x.metin.slice(0, 60)) + ' → ' + e.message); break;
          }
        }
      }
    };
    await Promise.all([isci(), isci(), isci(), isci()]);
    kaydet();
    if (hata) return console.log('Bitti: ' + n + ' dosya, ' + hata + ' hata. liste.json DEĞİŞMEDİ. Yeniden çalıştırınca yalnız kalanlar üretilir.');
  }
  Object.assign(liste, JSON.parse(fs.readFileSync(LISTE, 'utf8')));   /* arada karakter üretimi yazmış olabilir: taze oku */
  const yeni = {};
  for (const k of Object.keys(liste.sesler || {})) if (!k.startsWith(dil + ':')) yeni[k] = liste.sesler[k];
  Object.assign(yeni, hazir);
  liste.ses = Object.assign({}, liste.ses, { [dil]: id }); liste.sesler = yeni; liste.uretildi = new Date().toISOString();
  fs.writeFileSync(LISTE, JSON.stringify(liste, null, 1));
  try { fs.unlinkSync(ILER); } catch (e) { /* yok */ }
  const s = sayacOku();
  console.log('Bitti. liste.json: ses.' + dil + ' = ' + id + ', ' + Object.keys(hazir).length + ' kayıt. Bu ay: ' + s.bayt + ' / ' + SINIR + ' bayt.');
}

/* 12.12.2026 dinlenip SEÇİLDİ (en-US, perdesiz): kadin Kore, erkek Charon, nine Gacrux, dede Algenib,
   esya Sulafat. Çocuk rollerinde perde kaydırma "çok kötü" bulundu: adaylar perdesiz, doğal genç tınılı sesler. */
const K_SECIM = { kadin: ['Kore', 0], erkek: ['Charon', 0], nine: ['Gacrux', 0], dede: ['Algenib', 0], esya: ['Sulafat', 0],
  iri: ['Alnilam', 0], hayvan: ['Puck', 0], hayvankiz: ['Callirrhoe', 0] };   /* kiz/oglan/bebek: Gemini sesiyle denenecek */
/* ---------- karakter sesleri: kalıcı üretim (kokoro.js → karakterUret sözleşmesi) ----------
   8 rol Chirp 3 HD (K_SECIM, en-US, bayt kotasından), çocuk rolleri Gemini TTS (K_GEMINI, AI Studio
   anahtarı $env:GEMINI_TTS_KEY, ücretsiz günlük istek kotası; Chirp baytını yemez).
   Dosya adı uret.js → dosyaAdi('kim/<rol>', metin), liste.json "en@<rol>:<metin>".
   Rol İMZASI (liste.roller[rol]) "g-<ses>[-hız]" / "gm-<ses>"; bir rolün bütün satırları hazır olunca
   o rolün kayıtları değişir, yarım kalan rol eski (Kokoro) kayıtlarıyla kalır. ses.kim = roller özeti.
   Gemini günlük sınıra gelirse durur; ertesi gün aynı komut kaldığı yerden sürer. */
const K_GEMINI = {
  kiz: ['Zephyr', 'Say cheerfully, like a happy 7-year-old girl:'],
  oglan: ['Pulcherrima', 'Say excitedly, like a playful 7-year-old boy:'],
  bebek: ['Leda', 'Say softly and sweetly, like a 2-year-old toddler:']
};
const GEMINI_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts';
const GUNLUK = new Error('Gemini günlük kotası doldu');
async function geminiSentezle(ses, talimat, metin) {
  const key = process.env.GEMINI_TTS_KEY || '';
  if (!key) throw new Error('GEMINI_TTS_KEY yok: aynı PowerShell penceresinde $env:GEMINI_TTS_KEY = "..." sonra komutu çalıştırın.');
  for (let deneme = 0; ; deneme++) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODEL + ':generateContent', {
      method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: talimat + ' ' + metin }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: ses } } } } })
    });
    const t = await r.text();
    if (r.status === 429) {
      if (/PerDay|per day|daily/i.test(t)) throw GUNLUK;
      if (deneme < 6) { process.stdout.write('(dakika sınırı, 60 sn) '); await new Promise((z) => setTimeout(z, 60000)); continue; }
    }
    if (r.status >= 500 && deneme < 3) { await new Promise((z) => setTimeout(z, 5000)); continue; }
    if (!r.ok) throw new Error('Gemini HTTP ' + r.status + ': ' + t.slice(0, 200));
    const j = JSON.parse(t), p = (((j.candidates || [])[0] || {}).content || {}).parts || [], d = p.find((x) => x.inlineData);
    if (!d) throw new Error('Gemini ses döndürmedi: ' + t.slice(0, 160));
    const pr = require('child_process').spawnSync('ffmpeg', ['-loglevel', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', MP3_KBPS, '-f', 'mp3', 'pipe:1'], { input: Buffer.from(d.inlineData.data, 'base64'), maxBuffer: 64 * 1024 * 1024 });
    if (pr.error || pr.status !== 0) throw new Error('ffmpeg: ' + String(pr.stderr || pr.error).slice(0, 160));
    return pr.stdout;
  }
}
const kImza = (rol) => K_GEMINI[rol] ? 'gm-' + K_GEMINI[rol][0] : 'g-' + K_SECIM[rol][0] + (HIZ !== 1 ? '-' + HIZ : '');
async function karakterUret(sadece, hepsi, kuru) {
  const katalog = require('./katalog.js'), { dosyaAdi } = require('./uret.js'), LISTE = path.join(KOK, 'liste.json');
  const ILER = path.join(DENEME, 'google-karakter-ilerleme.json'), liste = JSON.parse(fs.readFileSync(LISTE, 'utf8'));
  const tum = Object.keys(K_SECIM).concat(Object.keys(K_GEMINI)), roller = sadece ? sadece.split(',') : tum;
  roller.forEach((r) => { if (!tum.includes(r)) throw new Error('Bilinmeyen rol: ' + r + ' (' + tum.join(', ') + ')'); });
  let iler = {}; try { iler = JSON.parse(fs.readFileSync(ILER, 'utf8')); } catch (e) { /* yok */ }
  const L = katalog.karakterler(), plan = {};
  for (const rol of roller) {
    const im = kImza(rol); if (!iler[rol] || iler[rol].imza !== im || hepsi) iler[rol] = { imza: im, bitti: {} };
    const ayni = (liste.roller || {})[rol] === im && !hepsi;
    plan[rol] = L.filter((x) => x.kim === rol).map((x) => { const ad = dosyaAdi('kim/' + rol, x.metin); return { metin: x.metin, ad, k: 'en@' + rol + ':' + x.metin, hazir: fs.existsSync(path.join(KOK, ad)) && (ayni || !!iler[rol].bitti[ad]) }; });
  }
  const eksik = (rol) => plan[rol].filter((x) => !x.hazir);
  const chirpBayt = roller.filter((r) => !K_GEMINI[r]).reduce((a, r) => a + eksik(r).reduce((b, x) => b + bayt(x.metin), 0), 0);
  const gemIstek = roller.filter((r) => K_GEMINI[r]).reduce((a, r) => a + eksik(r).length, 0), s0 = sayacOku();
  roller.forEach((r) => console.log('  ' + r + ' (' + kImza(r) + '): ' + plan[r].length + ' satır, ' + eksik(r).length + ' üretilecek'));
  console.log('Chirp: ' + chirpBayt + ' bayt (bu ay ' + s0.bayt + ' / ' + SINIR + ') · Gemini: ' + gemIstek + ' istek (ücretsiz günlük kota).');
  if (s0.bayt + chirpBayt > SINIR) throw new Error('Aylık sınır aşılır. Hiç istek gönderilmedi.');
  if (kuru) return;
  const kaydet = () => { fs.mkdirSync(DENEME, { recursive: true }); fs.writeFileSync(ILER, JSON.stringify(iler)); };
  let gunluk = false;
  for (const rol of roller) {
    const is = eksik(rol); if (!is.length) continue;
    if (K_GEMINI[rol] && gunluk) continue;
    process.stdout.write('→ ' + rol + ' ' + is.length + ' satır ');
    for (const x of is) {
      try {
        let mp3;
        if (K_GEMINI[rol]) mp3 = await geminiSentezle(K_GEMINI[rol][0], K_GEMINI[rol][1], x.metin);
        else for (let d = 0; ; d++) { try { mp3 = await sentezle('en-US-Chirp3-HD-' + K_SECIM[rol][0], x.metin); break; } catch (e) { if (e.durum === 429 && d < 8) { await new Promise((z) => setTimeout(z, 20000)); continue; } throw e; } }
        fs.mkdirSync(path.dirname(path.join(KOK, x.ad)), { recursive: true });
        fs.writeFileSync(path.join(KOK, x.ad), mp3); x.hazir = true; iler[rol].bitti[x.ad] = 1; kaydet(); process.stdout.write('.');
      } catch (e) {
        if (e === GUNLUK) { gunluk = true; console.log(' günlük Gemini kotası doldu, yarın aynı komutla sürer'); break; }
        console.log(' ✗ ' + JSON.stringify(x.metin) + ' → ' + e.message.slice(0, 160)); if (/Aylık sınır|GEMINI_TTS_KEY/.test(e.message)) break;
      }
    }
    console.log('');
  }
  /* yalnız bütün satırları hazır roller liste.json'a geçer */
  const biten = roller.filter((r) => !eksik(r).length);
  if (biten.length) {
    Object.assign(liste, JSON.parse(fs.readFileSync(LISTE, 'utf8')));   /* başka koşu yazmış olabilir: taze oku */
    const sesler = {};
    for (const k of Object.keys(liste.sesler || {})) if (!biten.some((r) => k.startsWith('en@' + r + ':'))) sesler[k] = liste.sesler[k];
    biten.forEach((r) => plan[r].forEach((x) => { sesler[x.k] = x.ad; }));
    liste.sesler = sesler; liste.roller = Object.assign({}, liste.roller, Object.fromEntries(biten.map((r) => [r, kImza(r)])));
    liste.ses = Object.assign({}, liste.ses, { kim: 'k-' + require('crypto').createHash('sha1').update(JSON.stringify(liste.roller)).digest('hex').slice(0, 10) });
    fs.writeFileSync(LISTE, JSON.stringify(liste, null, 1));
    /* biten rolün klasöründe artık listede olmayan dosyalar (satır başka role geçti/silindi) */
    let silinen = 0;
    biten.forEach((r) => { const kl = path.join(KOK, 'kim', r), tut = new Set(plan[r].map((x) => path.basename(x.ad))); if (fs.existsSync(kl)) fs.readdirSync(kl).forEach((d) => { if (d.endsWith('.mp3') && !tut.has(d)) { fs.unlinkSync(path.join(kl, d)); silinen++; } }); });
    if (silinen) console.log(silinen + ' eski dosya silindi.');
  }
  const kalan = roller.filter((r) => eksik(r).length), s = sayacOku();
  console.log('Biten roller: ' + (biten.join(', ') || 'yok') + (kalan.length ? ' · kalan: ' + kalan.join(', ') : '') + '. Chirp bu ay: ' + s.bayt + ' / ' + SINIR + ' bayt.');
}

if (require.main === module) {
  const [, , komut, a1] = process.argv, kuru = process.argv.includes('--kuru');
  const arg = a1 && !a1.startsWith('--') ? a1 : '';
  const bayrak = (ad) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] || '' : ''; };
  (async () => {
    if (komut === 'sesler') { (await sesler(arg)).forEach((v) => console.log(v.ad + '  ' + v.cins)); return; }
    if (komut === 'karakter' && a1 === 'uret') { const r = process.argv[4]; return karakterUret(r && !r.startsWith('--') ? r : '', process.argv.includes('--hepsi'), kuru); }
    if (komut === 'uret') return uret(bayrak('--dil'), bayrak('--ses'), process.argv.includes('--hepsi'), kuru);
    if (komut === 'kullanim') { const j = sayacOku(); console.log(j.ay + ': ' + j.bayt + ' / ' + SINIR + ' bayt, ' + j.istek + ' istek'); return; }
    console.log('Komutlar: sesler [dil] · uret --dil en|tr --ses <ad> [--kuru] [--hepsi] · karakter uret [rol] [--kuru] · kullanim   (ayrıntı dosyanın başında)');
  })().catch((e) => { console.error('Hata: ' + e.message); process.exit(1); });
}
module.exports = { bayt, SINIR };
