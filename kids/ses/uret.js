#!/usr/bin/env node
/* ==========================================================================
   ACADEX KIDS · seslendirme üretici (kids/ses/uret.js), 10.11.2026
   ElevenLabs ile sitenin bütün cümlelerini bir kez MP3'e çevirir:
     kids/ses/en/*.mp3  · İngilizce kelimeler, oyun cümleleri, şarkılar (İngilizce kadın öğretmen sesi)
     kids/ses/tr/*.mp3  · Türkçe yönergeler (Türk kadın öğretmen sesi)
     kids/ses/liste.json · "dil:metin" → dosya eşlemesi (site bunu okur)
     kids/ses/kayit-metni.csv · stüdyo seslendirmeni için kayıt listesi (aynı dosya adları)
   Stüdyo kaydı gelince MP3'ler AYNI ADLA değiştirilir; kod değişmez.

   API anahtarı yalnız ortam değişkeninden okunur, hiçbir dosyaya yazılmaz.

   Kullanım (proje klasöründe, PowerShell):
     $env:ELEVENLABS_API_KEY = "anahtarın"
     node kids/ses/uret.js sesler                 # hesabındaki sesleri listeler (ad, id, aksan, yaş)
     node kids/ses/uret.js dene <ses_id> en       # kids/ses/_deneme/ altına dinlemek için örnek üretir (tr da olur)
     $env:ELEVEN_SES_EN = "<İngilizce ses id>"; $env:ELEVEN_SES_TR = "<Türkçe ses id>"
     node kids/ses/uret.js kuru                   # kaç cümle / karakter üretileceğini gösterir, API'ye gitmez
     node kids/ses/uret.js uret                   # eksik dosyaları üretir (ses id değişen dili baştan üretir)
     node kids/ses/uret.js uret --hepsi           # hepsini baştan üretir
     node kids/ses/uret.js uret --dil en          # yalnız İngilizceyi üretir (Türkçe yönergeler cihaz sesiyle kalır)
     node kids/ses/uret.js efekt kuru             # çizgi film hayvan seslerinden kaçı eksik, gösterir
     node kids/ses/uret.js efekt                  # eksik efektleri üretir (kids/ses/fx/*.mp3, liste.json'a fx:<id>)
     node kids/ses/uret.js efekt --hepsi          # efektleri baştan üretir (metinler: kids/ses/efektler.js)
   İsteğe bağlı: $env:ELEVEN_MODEL (varsayılan eleven_multilingual_v2)
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const katalog = require('./katalog.js');
const KOK = __dirname, LISTE = path.join(KOK, 'liste.json'), API = 'https://api.elevenlabs.io';
const ANAHTAR = process.env.ELEVENLABS_API_KEY || '';
const MODEL = process.env.ELEVEN_MODEL || 'eleven_multilingual_v2';
const BICIM = 'mp3_44100_64';
/* çocuklar için: biraz yavaş, sıcak, tutarlı */
/* tr (12.11.2026): yönerge sesi "rap yapar gibi" bulundu. Asıl sebep hız değil
   style 0.3'tü (abartılı anlatım). 0'da ses durgunlaştığı için 0.15'te
   dengelendi: canlı ama zıpır değil. Hız 0.95 → 0.8 → 0.75 (ElevenLabs tabanı
   0.7); stability 0.65 tonu doğal tutar. en'e dokunulmadı: kelimeleri öğreten
   ses odur. */
const AYAR = { en: { stability: 0.55, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 0.9 }, tr: { stability: 0.65, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true, speed: 0.75 } };

const KATLA = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a' };
function dosyaAdi(dil, metin) {
  const slug = metin.toLowerCase().replace(/[çğıİöşüâ]/g, (c) => KATLA[c] || c).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'ses';
  return dil + '/' + slug + '-' + crypto.createHash('sha1').update(dil + ':' + metin).digest('hex').slice(0, 6) + '.mp3';
}
function listeOku() { try { return JSON.parse(fs.readFileSync(LISTE, 'utf8')); } catch (e) { return { surum: 1, ses: {}, model: '', sesler: {} }; } }
function anahtarGerek() {
  if (ANAHTAR && !/^sk_/.test(ANAHTAR)) { console.error('Bu bir API anahtarı değil (sk_ ile başlamalı). Listede görünen "key ID" değil, anahtar oluşturulurken bir kez gösterilen sk_... değeri gerekir.'); process.exit(1); }
  if (!ANAHTAR) { console.error('ELEVENLABS_API_KEY ortam değişkeni yok. PowerShell: $env:ELEVENLABS_API_KEY = "anahtarın"'); process.exit(1); } }
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

async function seslendir(ses, metin, dil) {
  for (let deneme = 1; deneme <= 5; deneme++) {
    const r = await fetch(API + '/v1/text-to-speech/' + encodeURIComponent(ses) + '?output_format=' + BICIM, {
      method: 'POST', headers: { 'xi-api-key': ANAHTAR, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text: metin, model_id: MODEL, voice_settings: AYAR[dil], seed: 2026 })
    });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    const govde = await r.text();
    if (r.status === 429 || r.status >= 500) { await bekle(1500 * deneme); continue; }
    throw new Error('ElevenLabs ' + r.status + ': ' + govde.slice(0, 300));
  }
  throw new Error('ElevenLabs yanıt vermedi (5 deneme).');
}

/* çizgi film ses efektleri: ElevenLabs "sound generation" (metinden efekt). Sesli okumadan ayrı kredi harcar. */
async function efektUret(hepsi, kuru) {
  const E = require('./efektler.js'), L = listeOku(); L.sesler = L.sesler || {};
  const is = E.filter((x) => hepsi || !fs.existsSync(path.join(KOK, 'fx', x.id + '.mp3')));
  console.log(E.length + ' efekt; üretilecek ' + is.length + ' dosya, toplam ' + is.reduce((t, x) => t + x.sure, 0).toFixed(1) + ' saniye.');
  for (const x of E) if (fs.existsSync(path.join(KOK, 'fx', x.id + '.mp3'))) L.sesler['fx:' + x.id] = 'fx/' + x.id + '.mp3';
  if (kuru) return;
  if (is.length) anahtarGerek();
  fs.mkdirSync(path.join(KOK, 'fx'), { recursive: true });
  let n = 0, kredi = 0;
  for (const x of is) {
    try {
      const r = await fetch(API + '/v1/sound-generation?output_format=' + BICIM, { method: 'POST', headers: { 'xi-api-key': ANAHTAR, 'content-type': 'application/json', accept: 'audio/mpeg' }, body: JSON.stringify({ text: x.metin, duration_seconds: x.sure, prompt_influence: 0.5 }) });
      if (!r.ok) throw new Error('ElevenLabs ' + r.status + ': ' + (await r.text()).slice(0, 300));
      kredi += +(r.headers.get('character-cost') || 0);
      fs.writeFileSync(path.join(KOK, 'fx', x.id + '.mp3'), Buffer.from(await r.arrayBuffer())); L.sesler['fx:' + x.id] = 'fx/' + x.id + '.mp3'; n++; console.log('  ✓ ' + x.id);
    } catch (err) { console.error('✗ ' + x.id + ' → ' + err.message); if (/401|403|quota|credits|payment_required/i.test(err.message)) break; }
    await bekle(400);
  }
  fs.writeFileSync(LISTE, JSON.stringify(L, null, 1));
  console.log('Bitti: ' + n + ' efekt üretildi' + (kredi ? ' (' + kredi + ' kredi)' : '') + '. Dinle: kids/ses/fx/. Beğenmediğin sesin metnini efektler.js\'te değiştir, dosyasını sil, yeniden çalıştır.');
}

async function sesler() {
  anahtarGerek();
  const r = await fetch(API + '/v1/voices', { headers: { 'xi-api-key': ANAHTAR } });
  if (!r.ok) throw new Error('ElevenLabs ' + r.status + ': ' + (await r.text()).slice(0, 300));
  const j = await r.json();
  /* kendi tasarladığın/klonladığın sesler ücretsiz planda API'de kullanılabilir; kütüphaneden eklenenler ücretli plan ister */
  const TUR = { generated: 'KENDİ SESİN (tasarım)', cloned: 'KENDİ SESİN (klon)', premade: 'hazır', professional: 'kütüphane · ücretli plan', famous: 'kütüphane · ücretli plan' };
  const vs = (j.voices || []).slice().sort((a, b) => (a.category === 'generated' || a.category === 'cloned' ? -1 : 0) - (b.category === 'generated' || b.category === 'cloned' ? -1 : 0));
  for (const v of vs) {
    const l = v.labels || {};
    console.log(v.voice_id.padEnd(24) + ' ' + String(v.name).padEnd(28) + ' [' + (TUR[v.category] || v.category || '?') + '] ' + [l.gender, l.accent, l.language, l.age, l.descriptive || l.description, l.use_case].filter(Boolean).join(' · '));
  }
  console.log('\nKadın, sıcak, "narrative/educational" etiketli sesleri `dene` ile dinleyin. Ses Kütüphanesi\'nden (Voice Library) eklediğiniz sesler de burada çıkar.');
}

async function dene(ses, dil) {
  anahtarGerek();
  if (!ses) throw new Error('Kullanım: node kids/ses/uret.js dene <ses_id> en|tr');
  dil = dil === 'tr' ? 'tr' : 'en';
  const ornek = dil === 'tr' ? 'Merhaba! Ben öğretmenin. Gizli iki resmine sırayla dokun. Hadi birlikte şarkı söyleyelim!' : 'Hello! Let\'s learn colours. Red. It\'s red! Pop the yellow balloon! Well done!';
  const d = path.join(KOK, '_deneme'); fs.mkdirSync(d, { recursive: true });
  const f = path.join(d, ses + '-' + dil + '.mp3'); fs.writeFileSync(f, await seslendir(ses, ornek, dil));
  console.log('Dinle: ' + path.relative(process.cwd(), f) + '   (_deneme klasörü yayına gitmez; .gitignore\'da)');
}

async function uret(hepsi, kuru, dil) {
  const L = katalog().filter((x) => !dil || x.dil === dil), eski = listeOku(), ses = { en: process.env.ELEVEN_SES_EN || '', tr: process.env.ELEVEN_SES_TR || '' };
  const yeni = { surum: 1, uretildi: new Date().toISOString(), model: MODEL, ses: { en: ses.en || (eski.ses || {}).en || '', tr: ses.tr || (eski.ses || {}).tr || '' }, sesler: {} };
  /* ses efektleri (fx:<id>) sesli okumadan bağımsızdır; listede kalır */
  for (const k of Object.keys(eski.sesler || {})) if ((k.startsWith('fx:') || /^[a-z]+@/.test(k)) && fs.existsSync(path.join(KOK, eski.sesler[k]))) yeni.sesler[k] = eski.sesler[k];
  /* karakter sesleri (en@<rol>:…, kokoro.js karakter) ElevenLabs'e gitmez; kimlikleri de kalır */
  if ((eski.ses || {}).kim) yeni.ses.kim = eski.ses.kim;
  if (eski.roller) yeni.roller = eski.roller;
  const is = [];
  for (const x of L) {
    const ad = dosyaAdi(x.dil, x.metin), tam = path.join(KOK, ad), anahtar = x.dil + ':' + x.metin;
    const sesDegisti = ses[x.dil] && (eski.ses || {})[x.dil] && eski.ses[x.dil] !== ses[x.dil];
    if (hepsi || sesDegisti || !fs.existsSync(tam)) is.push({ x, ad, tam, anahtar }); else yeni.sesler[anahtar] = ad;
  }
  const kar = is.reduce((t, i) => t + i.x.metin.length, 0);
  console.log(L.length + ' cümle; üretilecek ' + is.length + ' dosya, ' + kar + ' karakter (en ' + is.filter((i) => i.x.dil === 'en').length + ', tr ' + is.filter((i) => i.x.dil === 'tr').length + ').');
  /* başka dilin önceden üretilmiş dosyaları listede kalsın */
  if (dil) for (const k of Object.keys(eski.sesler || {})) if (!k.startsWith(dil + ':') && fs.existsSync(path.join(KOK, eski.sesler[k]))) yeni.sesler[k] = eski.sesler[k];
  if (!dil) fs.writeFileSync(path.join(KOK, 'kayit-metni.csv'), '﻿dosya;dil;metin;nerede\n' + L.map((x) => [dosyaAdi(x.dil, x.metin), x.dil, '"' + x.metin.replace(/"/g, '""') + '"', x.not].join(';')).join('\n') + '\n');
  if (kuru) return;
  if (!is.length) { fs.writeFileSync(LISTE, JSON.stringify(yeni, null, 1)); return console.log('Hepsi hazır. liste.json güncellendi.'); }
  anahtarGerek();
  for (const d of ['en', 'tr']) if (is.some((i) => i.x.dil === d) && !yeni.ses[d]) throw new Error((d === 'en' ? 'ELEVEN_SES_EN' : 'ELEVEN_SES_TR') + ' ortam değişkeni yok (ses id). Önce: node kids/ses/uret.js sesler');
  fs.mkdirSync(path.join(KOK, 'en'), { recursive: true }); fs.mkdirSync(path.join(KOK, 'tr'), { recursive: true });
  let n = 0, hata = 0; const hataDil = {};
  const isci = async () => {
    for (let i = is.shift(); i; i = is.shift()) {
      try { fs.writeFileSync(i.tam, await seslendir(yeni.ses[i.x.dil], i.x.metin, i.x.dil)); yeni.sesler[i.anahtar] = i.ad; n++; }
      catch (e) { hata++; hataDil[i.x.dil] = 1; if (fs.existsSync(i.tam)) yeni.sesler[i.anahtar] = i.ad; console.error('✗ ' + i.anahtar + ' → ' + e.message); if (/401|403|quota|credits|invalid_api_key|authentication_error|api_key_id_used|payment_required|paid_plan_required/i.test(e.message)) { if (is.length) console.error('Anahtar/kredi sorunu: kalan işler durduruldu. Mesajı okuyup düzeltin, sonra yeniden çalıştırın.'); is.length = 0; } }
      if (n % 20 === 0 && n) process.stdout.write('  ' + n + ' dosya\n');
    }
  };
  await Promise.all([isci(), isci(), isci()]);
  /* yeni ses kullanılamadıysa eski kayıtlar ve eski ses kimliği yerinde kalır (site sessiz kalmaz) */
  for (const d of Object.keys(hataDil)) if ((eski.ses || {})[d]) { yeni.ses[d] = eski.ses[d]; for (const k of Object.keys(eski.sesler || {})) if (k.startsWith(d + ':') && !yeni.sesler[k] && fs.existsSync(path.join(KOK, eski.sesler[k]))) yeni.sesler[k] = eski.sesler[k]; }
  fs.writeFileSync(LISTE, JSON.stringify(yeni, null, 1));
  console.log('Bitti: ' + n + ' dosya üretildi' + (hata ? ', ' + hata + ' hata (yeniden çalıştırınca yalnız eksikler üretilir)' : '') + '. liste.json güncellendi.');
  console.log('Sıradaki adım: GitHub Desktop ile commit + push. (Ses değiştiyse site yenisini kendiliğinden alır.)');
}

const [, , komut, a1, a2] = process.argv;
if (require.main === module) (async () => {
  if (komut === 'sesler') return sesler();
  if (komut === 'dene') return dene(a1, a2);
  if (komut === 'kuru') return uret(false, true, '');
  if (komut === 'efekt') return efektUret(process.argv.includes('--hepsi'), a1 === 'kuru');
  const di = process.argv.indexOf('--dil'), dil = di > 0 ? process.argv[di + 1] : '';
  if (dil && dil !== 'en' && dil !== 'tr') throw new Error('--dil en ya da tr olmalı');
  if (komut === 'uret') return uret(process.argv.includes('--hepsi'), false, dil);
  console.log('Komutlar: sesler · dene <ses_id> en|tr · kuru · uret [--hepsi] · efekt [kuru|--hepsi]   (ayrıntı dosyanın başında)');
})().catch((e) => { console.error(e.message); process.exit(1); });

module.exports = { dosyaAdi };
