#!/usr/bin/env node
/* ==========================================================================
   ACADEX KIDS · İngilizce seslendirme Kokoro ile (kids/ses/kokoro.js), 03.12.2026
   Kokoro-82M (Apache 2.0) bilgisayarda, ücretsiz çalışır. Türkçe yönergeler
   ElevenLabs'te kalır (uret.js); bu dosya yalnız "en:" cümlelerine dokunur.
   Dosya adları uret.js → dosyaAdi ile birebir aynı: site kodu değişmez.
   liste.json → ses.en = "kokoro-<ses>-<hız>"; kids-ses.js bunu adrese ?v= diye
   eklediği için tarayıcı ve sw önbelleği eski sesi bırakır.

   Kurulum (bir kez): Python 3.12 + ffmpeg + espeak-ng, sonra
     py -3.12 -m venv kids\ses\.kokoro
     kids\ses\.kokoro\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cu128
     kids\ses\.kokoro\Scripts\python.exe -m pip install kokoro soundfile
     kids\ses\.kokoro\Scripts\python.exe -m spacy download en_core_web_sm   # Kokoro'nun İngilizce dil paketi (GitHub'dan iner)

   Kullanım (proje klasöründe):
     node kids/ses/kokoro.js dene                          # 10 örnek cümle × 4 ses × 2 hız → kids/ses/_deneme/kokoro/
     node kids/ses/kokoro.js dene bf_emma,af_heart 0.85,0.9 # yalnız bu sesler/hızlar
     node kids/ses/kokoro.js kuru --ses bf_emma --hiz 0.9   # kaç dosya üretilecek, üretmez
     node kids/ses/kokoro.js uret --ses bf_emma --hiz 0.9   # bütün İngilizceyi bu sesle üretir (yarıda kalırsa kaldığı yerden sürer)
     node kids/ses/kokoro.js uret --ses bf_emma --hiz 0.9 --hepsi  # aynı sesle de olsa baştan
     node kids/ses/kokoro.js karakter dene [rol,rol]       # her rolün adaylarını dinle → kids/ses/_deneme/karakter/
     node kids/ses/kokoro.js karakter uret [--hepsi]       # kendini tanıtan satırları ROLLER'deki seslerle üretir

   Karakter sesleri (05.12.2026): "Hi! I'm Grandma!" gibi kendini tanıtan satırlar konuşanın
   rolüyle (kids-konusan.js → rol) ayrıca kaydedilir: kids/ses/kim/<rol>/*.mp3, liste.json'da
   "en@<rol>:<metin>". Öğretmen kaydı yerinde kalır; karakter kaydı yoksa site ona düşer.
   Kokoro'da çocuk/yaşlı sesi yok: perde (yarım ton) ile yaklaşılır. ROLLER değişince yalnız o rol
   yeniden üretilir; ses.kim değişir, tarayıcı önbelleği yenisini alır.
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), { spawn, spawnSync } = require('child_process');
const katalog = require('./katalog.js');
const { dosyaAdi } = require('./uret.js');
const KOK = __dirname, LISTE = path.join(KOK, 'liste.json'), DENEME = path.join(KOK, '_deneme');
const ILERLEME = path.join(DENEME, 'kokoro-ilerleme.json');
const PY = path.join(KOK, '.kokoro', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const SESLER = ['bf_emma', 'bf_isabella', 'af_heart', 'af_bella'], HIZLAR = [0.9, 1.0];

function hazirMi() {
  if (!fs.existsSync(PY)) throw new Error('Kokoro ortamı yok: ' + path.relative(process.cwd(), PY) + '. Kurulum dosyanın başında.');
  const f = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  if (f.error || f.status !== 0) throw new Error('ffmpeg bulunamadı. winget install Gyan.FFmpeg, sonra PowerShell\'i kapatıp aç.');
}
/* karışım: "af_sky,af_nova" (aynı dil öneki; Kokoro ortalamasını alır) */
function sesKontrol(ses) { if (!/^([ab])[fm]_[a-z]+(,\1[fm]_[a-z]+)*$/.test(ses || '')) throw new Error('Ses adı a/b + f/m + _ad biçiminde olmalı (ör. bf_emma, af_heart; karışım af_sky,af_nova).'); }
const kimlik = (ses, hiz) => 'kokoro-' + ses + '-' + hiz;

/* iş dosyasını yazar, python işçisini çalıştırır; her "OK i" için tamam(i) çağrılır */
function calistir(is, tamam) {
  fs.mkdirSync(DENEME, { recursive: true });
  const dosya = path.join(DENEME, 'kokoro-is-' + process.pid + '.json');
  fs.writeFileSync(dosya, JSON.stringify(is));
  return new Promise((coz, red) => {
    const p = spawn(PY, [path.join(KOK, 'kokoro_isci.py'), dosya], { stdio: ['ignore', 'pipe', 'inherit'], env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8', PYTHONWARNINGS: 'ignore', HF_HUB_DISABLE_SYMLINKS_WARNING: '1' }) });
    let artik = '', hata = 0;
    p.stdout.on('data', (b) => {
      const satirlar = (artik + b.toString('utf8')).split(/\r?\n/); artik = satirlar.pop();
      for (const s of satirlar) {
        const m = /^(OK|HATA) (\d+) ?(.*)$/.exec(s);
        if (!m) { if (s.trim()) console.log(s); continue; }
        if (m[1] === 'OK') tamam(+m[2]); else { hata++; console.error('✗ ' + JSON.stringify(is.isler[+m[2]].metin) + ' → ' + m[3]); }
      }
    });
    p.on('error', red);
    p.on('close', (k) => { try { fs.unlinkSync(dosya); } catch (e) { } k === 0 ? coz(hata) : red(new Error('Python işçisi ' + k + ' koduyla bitti (yukarıdaki iletiye bakın).')); });
  });
}

/* dinleme denemesi: gerçek katalog cümleleri, her ses+hız için tek birleşik dosya */
async function dene(sesArg, hizArg) {
  hazirMi();
  const sesler = sesArg ? sesArg.split(',') : SESLER, hizlar = hizArg ? hizArg.split(',').map(Number) : HIZLAR;
  sesler.forEach(sesKontrol);
  const L = katalog().filter((x) => x.dil === 'en').map((x) => x.metin), var_ = (m) => L.includes(m);
  const ornek = ['red', 'Super!', 'Find the pairs!', 'What colour is it?', 'Red, red, the apple is red.', "School starts at 9 o'clock.", 'Great job! Our class words, done!'].filter(var_);
  for (const m of L) if (ornek.length < 9 && m.length > 40 && m.length < 90 && /[.!]$/.test(m) && !ornek.includes(m)) ornek.push(m);
  const say = L.find((m) => /^one, two, three, four, five, six, seven, eight, nine, ten$/.test(m)) || L.find((m) => /^one, two, three/.test(m) && m.length < 60);
  if (say) ornek.push(say);
  console.log('Örnek cümleler:\n' + ornek.map((m, i) => '  ' + (i + 1) + '. ' + m).join('\n'));
  const d = path.join(DENEME, 'kokoro');
  for (const ses of sesler) for (const hiz of hizlar) {
    const f = path.join(d, ses + '-' + hiz + '.mp3');
    process.stdout.write('→ ' + ses + ' hız ' + hiz + ' … ');
    await calistir({ ses, hiz, isler: ornek.map((metin) => ({ metin })), birlesik: f }, () => { });
    console.log('hazır');
  }
  console.log('\nDinle: ' + path.relative(process.cwd(), d) + '  (her dosyada aynı ' + ornek.length + ' cümle art arda; _deneme yayına gitmez)');
}

function listeOku() { return JSON.parse(fs.readFileSync(LISTE, 'utf8')); }

async function uret(ses, hiz, hepsi, kuru) {
  sesKontrol(ses); if (!(hiz >= 0.5 && hiz <= 2)) throw new Error('--hiz 0.5–2 arası olmalı (ör. 0.9).');
  const id = kimlik(ses, hiz), liste = listeOku(), L = katalog().filter((x) => x.dil === 'en');
  /* kaldığı yer: aynı kimlikle yarım kalan koşu */
  let ilerleme = { id, bitti: {} };
  try { const j = JSON.parse(fs.readFileSync(ILERLEME, 'utf8')); if (j.id === id && !hepsi) ilerleme = j; } catch (e) { }
  const ayni = (liste.ses || {}).en === id && !hepsi;
  const is = [], hazir = {};
  for (const x of L) {
    const ad = dosyaAdi('en', x.metin), var_ = fs.existsSync(path.join(KOK, ad));
    if (var_ && (ayni || ilerleme.bitti[ad])) hazir['en:' + x.metin] = ad; else is.push({ metin: x.metin, ad });
  }
  console.log(L.length + ' İngilizce cümle; ses ' + id + '; üretilecek ' + is.length + ', hazır ' + Object.keys(hazir).length + '.');
  if (kuru || !is.length) { if (!is.length && !kuru) bitir(liste, id, hazir); return; }
  hazirMi();
  let n = 0;
  const kaydet = () => fs.writeFileSync(ILERLEME, JSON.stringify(ilerleme));
  const t0 = Date.now();
  const hata = await calistir({ ses, hiz, isler: is.map((i) => ({ metin: i.metin, cikti: path.join(KOK, i.ad) })) }, (i) => {
    const x = is[i]; ilerleme.bitti[x.ad] = 1; hazir['en:' + x.metin] = x.ad; n++;
    if (n % 100 === 0) { kaydet(); console.log('  ' + n + '/' + is.length + ' (' + Math.round((Date.now() - t0) / 1000) + ' sn)'); }
  });
  kaydet();
  if (hata) return console.log('Bitti: ' + n + ' dosya, ' + hata + ' hata. liste.json DEĞİŞMEDİ (site eski sesle kalır). Yeniden çalıştırınca yalnız kalanlar üretilir.');
  bitir(liste, id, hazir);
}

/* liste.json: yalnız "en:" kayıtları ve ses.en değişir; Türkçe ve efektler yerinde kalır */
function bitir(liste, id, hazir) {
  const sesler = {};
  for (const k of Object.keys(liste.sesler || {})) if (!k.startsWith('en:')) sesler[k] = liste.sesler[k];
  Object.assign(sesler, hazir);
  liste.ses = Object.assign({}, liste.ses, { en: id }); liste.sesler = sesler; liste.uretildi = new Date().toISOString();
  fs.writeFileSync(LISTE, JSON.stringify(liste, null, 1));
  try { fs.unlinkSync(ILERLEME); } catch (e) { }
  console.log('Bitti. liste.json: ses.en = ' + id + ', ' + Object.keys(hazir).length + ' İngilizce kayıt. Sıradaki: dinle, testler, GitHub Desktop.');
}

/* ---------- karakter sesleri ----------
   ROLLER: üretimde kullanılan ses (ADAY'ın dinlenip seçileni). perde yarım ton, hiz Kokoro hızı.
   Rol adları kids-konusan.js → rol ve kids-ses.js → ROL_PERDE ile aynı olmalı. */
/* 05.12.2026 dinlenip seçildi. hayvan/minik/oglan: ilk turdaki adayların hiçbiri beğenilmedi
   (hayvan puck+3/jessica+3, minik sky+6/nicole+6, oglan puck+4/echo+4/liam+5); ikinci turdan oglan nova+2, hayvan isabella+3, minik nova+7 seçildi. */
const ROLLER = {
  kadin: { ses: 'af_sarah', hiz: 0.9, perde: 0 }, erkek: { ses: 'bm_lewis', hiz: 0.9, perde: 0 },
  nine: { ses: 'af_kore', hiz: 0.8, perde: -1 }, dede: { ses: 'am_onyx', hiz: 0.8, perde: -1 },
  kiz: { ses: 'af_bella', hiz: 0.92, perde: 1, perde2: 2 }, oglan: { ses: 'af_nova', hiz: 0.95, perde: 2 }, bebek: { ses: 'af_sky,af_bella', hiz: 0.85, perde: 2, perde2: 4 },
  esya: { ses: 'af_bella', hiz: 0.9, perde: 3 },
  hayvan: { ses: 'am_puck', hiz: 0.9, perde: 0 }, hayvankiz: { ses: 'bf_emma', hiz: 0.9, perde: 0 }, iri: { ses: 'am_fenrir,am_onyx', hiz: 0.8, perde: -1 }
};
const ADAY = {
  /* dördüncü tur (05.12.2026): çocuk ve minik rolü kalktı (kız/oğlan ve hayvan sesine geçti, kids-konusan rol).
     Hayvan sesi (isabella+3) öğretmen sesine (af_heart) çok benzedi; karışım sesler "elektronik" bulundu:
     adaylar tek ses, öğretmenden belirgin ayrı (erkek/çizgi film tınısı), perde az. */
  hayvan: [ROLLER.hayvan, { ses: 'bm_fable', hiz: 0.9, perde: 0 }, { ses: 'am_echo', hiz: 0.9, perde: 0, perde2: 1 }, { ses: 'am_liam', hiz: 0.9, perde: 0, perde2: 2 }]
};
const rolImza = (c) => c.ses + '-' + c.hiz + '-' + c.perde + (c.perde2 ? '+' + c.perde2 : '');

async function karakterDene(rolArg) {
  hazirMi();
  const L = katalog.karakterler(), roller = rolArg ? rolArg.split(',') : Object.keys(ADAY), d = path.join(DENEME, 'karakter');
  for (const rol of roller) {
    if (!ADAY[rol]) throw new Error('Bilinmeyen rol: ' + rol + ' (roller: ' + Object.keys(ADAY).join(', ') + ')');
    const ornek = L.filter((x) => x.kim === rol).map((x) => x.metin).slice(0, 4);
    for (const [i, c] of ADAY[rol].entries()) {
      sesKontrol(c.ses); process.stdout.write('→ ' + rol + ' ' + (i + 1) + ' (' + rolImza(c) + ') … ');
      await calistir({ ses: c.ses, hiz: c.hiz, perde: c.perde, perde2: c.perde2 || 0, isler: ornek.map((metin) => ({ metin })), birlesik: path.join(d, rol + '-' + (i + 1) + '-' + rolImza(c) + '.mp3') }, () => { });
      console.log('hazır  [' + ornek.join(' · ') + ']');
    }
  }
  console.log('\nDinle: ' + path.relative(process.cwd(), d) + '  (dosya adı: rol-sıra-ses-hız-perde)');
}

async function karakterUret(hepsi) {
  const liste = listeOku(), L = katalog.karakterler(), eskiRol = hepsi ? {} : (liste.roller || {});
  const hazir = {}, isler = {};
  for (const x of L) {
    const c = ROLLER[x.kim]; if (!c) throw new Error('ROLLER\'de yok: ' + x.kim);
    const ad = dosyaAdi('kim/' + x.kim, x.metin), k = 'en@' + x.kim + ':' + x.metin;
    if (eskiRol[x.kim] === rolImza(c) && fs.existsSync(path.join(KOK, ad))) hazir[k] = ad;
    else (isler[x.kim] = isler[x.kim] || []).push({ metin: x.metin, ad, k });
  }
  const say = Object.values(isler).reduce((t, a) => t + a.length, 0);
  console.log(L.length + ' karakter satırı; üretilecek ' + say + ' (' + Object.keys(isler).map((r) => r + ' ' + isler[r].length).join(', ') + ').');
  if (say) hazirMi();
  let hata = 0;
  for (const rol of Object.keys(isler)) {
    const c = ROLLER[rol], is = isler[rol];
    sesKontrol(c.ses); process.stdout.write('→ ' + rol + ' (' + rolImza(c) + ') ' + is.length + ' satır … ');
    hata += await calistir({ ses: c.ses, hiz: c.hiz, perde: c.perde, perde2: c.perde2 || 0, isler: is.map((i) => ({ metin: i.metin, cikti: path.join(KOK, i.ad) })) }, (i) => { hazir[is[i].k] = is[i].ad; });
    console.log('hazır');
  }
  if (hata) return console.log(hata + ' hata. liste.json DEĞİŞMEDİ; yeniden çalıştırınca yalnız eksikler üretilir.');
  /* liste.json: eski karakter kayıtları silinir, yenileri yazılır; öğretmen kayıtları ve efektler yerinde */
  const sesler = {};
  for (const k of Object.keys(liste.sesler || {})) if (!/^[a-z]+@/.test(k)) sesler[k] = liste.sesler[k];
  Object.assign(sesler, hazir);
  const roller = {}; for (const r of Object.keys(ROLLER)) roller[r] = rolImza(ROLLER[r]);
  liste.sesler = sesler; liste.roller = roller;
  liste.ses = Object.assign({}, liste.ses, { kim: 'k-' + require('crypto').createHash('sha1').update(JSON.stringify(roller)).digest('hex').slice(0, 10) });
  fs.writeFileSync(LISTE, JSON.stringify(liste, null, 1));
  /* artık listede olmayan karakter dosyaları (rol değişti, satır silindi) diskte kalmasın */
  const kullanilan = new Set(Object.values(hazir)); let silinen = 0;
  const kimKok = path.join(KOK, 'kim');
  if (fs.existsSync(kimKok)) for (const r of fs.readdirSync(kimKok)) for (const f of fs.readdirSync(path.join(kimKok, r))) if (!kullanilan.has('kim/' + r + '/' + f)) { fs.unlinkSync(path.join(kimKok, r, f)); silinen++; }
  console.log('Bitti. ' + Object.keys(hazir).length + ' karakter kaydı, ses.kim = ' + liste.ses.kim + (silinen ? ', ' + silinen + ' eski dosya silindi' : '') + '.');
}

const arg = (ad) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : ''; };
const [, , komut, a1, a2] = process.argv;
(async () => {
  if (komut === 'karakter' && a1 === 'dene') return karakterDene(a2 && !a2.startsWith('--') ? a2 : '');
  if (komut === 'karakter' && a1 === 'uret') return karakterUret(process.argv.includes('--hepsi'));
  if (komut === 'dene') return dene(a1 && !a1.startsWith('--') ? a1 : '', a2 || '');
  if (komut === 'kuru' || komut === 'uret') return uret(arg('--ses'), Number(arg('--hiz') || 0.9), process.argv.includes('--hepsi'), komut === 'kuru');
  console.log('Komutlar: dene [sesler] [hızlar] · kuru --ses <ad> --hiz <h> · uret --ses <ad> --hiz <h> [--hepsi]   (ayrıntı dosyanın başında)');
})().catch((e) => { console.error(e.message); process.exit(1); });
