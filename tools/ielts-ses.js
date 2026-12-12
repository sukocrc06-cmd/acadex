#!/usr/bin/env node
/* ==========================================================================
   ACADEX · IELTS Listening + Speaking görevlisi doğal ses üreticisi (tools/ielts-ses.js), 14.12.2026

   Listening senaryolarını Kokoro ile seslendirir ve Supabase'in ÖZEL deposuna ('ielts-ses',
   20261214_ielts_uretim.sql) yükler. Panel (ingilizce/assets/ie-listening.js → IE.sesDosya)
   depoda <id>/liste.json bulursa satır satır bu dosyaları çalar; yoksa tarayıcı sesine düşer.
   Kids'in Kokoro kurulumunu kullanır: kids/ses/.kokoro (Python ortamı) + kids/ses/kokoro_isci.py
   (iş dosyası { ses, hiz, isler:[{metin, cikti}] }), ffmpeg gerekir.

   Kullanım (proje kökünde):
     node tools/ielts-ses.js kuru               # ne üretileceğini yazar, ses yapmaz
     node tools/ielts-ses.js uret               # yereldeki içerik (supabase/ielts/icerik*.js)
     node tools/ielts-ses.js uret --db          # veritabanındaki bütün Listening'ler (yapay zekâ ile üretilenler dahil)
     node tools/ielts-ses.js uret --id listening-3
     node tools/ielts-ses.js yukle [--id …]     # supabase/ielts/ses → depo (değişmeyen dosya yeniden gitmez)
   --db ve yukle için PowerShell'de (ANAHTARI ASLA DOSYAYA/REPOYA YAZMA):
     $env:SUPABASE_URL="https://<proje>.supabase.co"; $env:SUPABASE_SERVICE_ROLE_KEY="<service_role>"

   Rol → Kokoro sesi: veri.roller[k].kokoro varsa o; yoksa cins + aksan (Avustralya/İrlanda sesi
   Kokoro'da yok → İngiliz). Aynı denemede roller farklı ses alır. Dosya adı metin+ses+hız
   özetini taşır: metin ya da ses değişmezse yeniden üretilmez/yüklenmez.
   Çıktı supabase/ielts/ses/ (git ve yayın dışı: .gitignore, .vercelignore /supabase/).

   Speaking görevlisi (12.12.2026): dört görevlinin (IE.spk.GOREVLI: alex bm_george, sarah bf_emma,
   priya bf_isabella, daniel bm_daniel) bütün cümleleri (selam, bölüm girişleri, sorular, kart başlıkları,
   takip soruları, teşekkür) tek klasöre: speaking-gorevli/<g.id>-<ozet>-<sesözeti>.mp3, liste anahtarı
   '<g.id>-<ozet>'. Cümle listesi ve özet (FNV-1a) panelin kendi kodundan okunur (ie-speaking-ek.js +
   ie-speaking-sahne.js → IE.spk.satirlar / ozet), böylece panel ile dosya adları hep aynı kalır.
     node tools/ielts-ses.js uret --id speaking-gorevli        # yalnız Speaking görevlisi
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawn, spawnSync } = require('child_process');
const KOK = path.join(__dirname, '..');
const CIKTI = path.join(KOK, 'supabase', 'ielts', 'ses');
const SESKOK = path.join(KOK, 'kids', 'ses');
const PY = path.join(SESKOK, '.kokoro', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const DEPO = 'ielts-ses';

const SESLER = {
  'en-GB': { k: ['bf_emma', 'bf_isabella', 'bf_lily', 'bf_alice'], e: ['bm_george', 'bm_lewis', 'bm_daniel', 'bm_fable'] },
  'en-US': { k: ['af_heart', 'af_bella', 'af_nicole', 'af_sarah'], e: ['am_michael', 'am_adam', 'am_eric', 'am_liam'] }
};
const aksanOf = (a) => /us/i.test(String(a || '')) ? 'en-US' : 'en-GB';
const sesGecerli = (s) => /^[ab][fm]_[a-z]+$/.test(String(s || ''));

/* rol → { ses, hiz }; açık kokoro alanı önce, sonra aynı aksan/cinsten kullanılmamış ilk ses */
function sesAta(roller) {
  const kul = new Set(), out = {};
  const keys = Object.keys(roller || {});
  keys.forEach((k) => { const r = roller[k]; if (sesGecerli(r.kokoro)) { out[k] = r.kokoro; kul.add(r.kokoro); } });
  keys.forEach((k) => {
    if (out[k]) return;
    const r = roller[k], ak = aksanOf(r.aksan), c = r.cins === 'k' ? 'k' : 'e';
    const aday = SESLER[ak][c].concat(SESLER[ak === 'en-GB' ? 'en-US' : 'en-GB'][c]);
    const s = aday.find((x) => !kul.has(x)) || aday[0];
    out[k] = s; kul.add(s);
  });
  const sonuc = {};
  keys.forEach((k) => { const h = Number(roller[k].hiz) || 1; sonuc[k] = { ses: out[k], hiz: Math.round(Math.min(1.15, Math.max(0.8, h * 0.95)) * 100) / 100 }; });
  return sonuc;
}

/* bir Listening içeriğinden seslendirilecek satırlar: anahtar "<bölüm>-<satır>" (oynatıcı L dizisiyle aynı) */
function isler(r) {
  const v = r.veri || {}, roller = v.roller || {}, ata = sesAta(roller), out = [];
  (v.metinler || []).forEach((m) => {
    (m.senaryo || []).forEach((z, i) => {
      if (!z || z.bekle || !z.k) return;
      const metin = String(z.s || z.t || '').replace(/\s+/g, ' ').trim(); if (!metin) return;
      const a = ata[z.k] || { ses: 'bf_emma', hiz: 0.95 };
      const oz = crypto.createHash('sha1').update(a.ses + '|' + a.hiz + '|' + metin).digest('hex').slice(0, 8);
      out.push({ anahtar: m.no + '-' + i, metin, ses: a.ses, hiz: a.hiz, dosya: m.no + '-' + i + '-' + oz + '.mp3' });
    });
  });
  return out;
}

/* panelin Speaking kodu (tarayıcısız): görevliler, cümle listesi, özet */
function speakingModul() {
  const vm = require('vm');
  const W = { IE: {}, document: {}, console };
  W.window = W; const ctx = vm.createContext(W);
  for (const f of ['ie-speaking-ek.js', 'ie-speaking-sahne.js']) vm.runInContext(fs.readFileSync(path.join(KOK, 'ingilizce', 'assets', f), 'utf8'), ctx, { filename: f });
  return W.IE.spk;
}
/* bütün Speaking satırları tek banka (panelin kayit() birleştirmesiyle aynı) → speaking-gorevli işleri */
function speakingIsler(satirlar) {
  const SP = speakingModul(), v = { part1: [], part2: [] }, gor = {};
  satirlar.forEach((r) => { const x = r.veri || {}; v.part1 = v.part1.concat(x.part1 || []); (x.part2 || []).forEach((c) => { if (!gor[c.id]) { gor[c.id] = 1; v.part2.push(c); } }); });
  const out = [];
  SP.GOREVLI.forEach((g) => SP.satirlar(v, g).forEach((metin) => {
    const oz = SP.ozet(metin), hiz = 0.95, s = crypto.createHash('sha1').update(g.ses + '|' + hiz + '|' + metin).digest('hex').slice(0, 6);
    out.push({ anahtar: g.id + '-' + oz, metin, ses: g.ses, hiz, dosya: g.id + '-' + oz + '-' + s + '.mp3' });
  }));
  return out;
}
function yerelIcerik() {
  const veri = require('./ielts-veri.js'), L = veri.satirlar();
  return L.filter((r) => r.bolum === 'listening').map((r) => ({ id: r.id, veri: r.veri }))
    .concat([{ id: 'speaking-gorevli', isler: speakingIsler(L.filter((r) => r.bolum === 'speaking')) }]);
}
function ortam() {
  const url = String(process.env.SUPABASE_URL || '').replace(/\/+$/, ''), key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) || !key) throw new Error('SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY ortam değişkeni gerekli (dosyanın başına bak). Anahtarı repoya yazma.');
  return { url, h: { apikey: key, Authorization: 'Bearer ' + key } };
}
async function dbIcerik() {
  const o = ortam();
  const r = await fetch(o.url + '/rest/v1/ielts_icerik?bolum=in.(listening,speaking)&select=id,bolum,veri&order=sira', { headers: o.h });
  if (!r.ok) throw new Error('İçerik okunamadı: HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const L = await r.json();
  return L.filter((x) => x.bolum === 'listening').concat([{ id: 'speaking-gorevli', isler: speakingIsler(L.filter((x) => x.bolum === 'speaking')) }]);
}

function hazirMi() {
  if (!fs.existsSync(PY)) throw new Error('Kokoro ortamı yok: ' + path.relative(KOK, PY) + '. Kurulum kids/ses/kokoro.js dosyasının başında.');
  const f = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  if (f.error || f.status !== 0) throw new Error('ffmpeg bulunamadı (Windows: winget install Gyan.FFmpeg, sonra PowerShell\'i kapatıp aç).');
}
function calistir(is) {
  const gecici = path.join(CIKTI, '_is-' + process.pid + '.json');
  fs.writeFileSync(gecici, JSON.stringify(is));
  return new Promise((coz, red) => {
    const p = spawn(PY, [path.join(SESKOK, 'kokoro_isci.py'), gecici], { stdio: ['ignore', 'pipe', 'inherit'], env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8', PYTHONWARNINGS: 'ignore', HF_HUB_DISABLE_SYMLINKS_WARNING: '1' }) });
    let artik = '', ok = 0, hata = 0;
    p.stdout.on('data', (b) => {
      const sat = (artik + b.toString('utf8')).split(/\r?\n/); artik = sat.pop();
      for (const s of sat) { const m = /^(OK|HATA) (\d+) ?(.*)$/.exec(s); if (!m) { if (s.trim()) console.log(s); continue; } if (m[1] === 'OK') ok++; else { hata++; console.error('✗ ' + JSON.stringify(is.isler[+m[2]].metin.slice(0, 60)) + ' → ' + m[3]); } }
    });
    p.on('error', red);
    p.on('close', (k) => { try { fs.unlinkSync(gecici); } catch (e) { /* yok */ } k === 0 ? coz({ ok, hata }) : red(new Error('Python işçisi ' + k + ' koduyla bitti.')); });
  });
}

async function uret(liste, kuru) {
  if (!kuru) hazirMi();
  fs.mkdirSync(CIKTI, { recursive: true });
  let topYeni = 0, topHata = 0;
  for (const r of liste) {
    const L = r.isler || isler(r), klasor = path.join(CIKTI, r.id), eksik = L.filter((x) => !fs.existsSync(path.join(klasor, x.dosya)));
    const roller = {}; L.forEach((x) => { roller[x.ses + ' ×' + x.hiz] = (roller[x.ses + ' ×' + x.hiz] || 0) + 1; });
    console.log(r.id + ': ' + L.length + ' satır, ' + eksik.length + ' yeni · ' + Object.keys(roller).map((k) => k + ' (' + roller[k] + ')').join(', '));
    if (kuru || !L.length) continue;
    fs.mkdirSync(klasor, { recursive: true });
    const grup = {};   /* işçi tek ses + tek hız alır */
    eksik.forEach((x) => { const g = x.ses + '|' + x.hiz; (grup[g] = grup[g] || []).push(x); });
    for (const g of Object.keys(grup)) {
      const [ses, hiz] = g.split('|');
      const s = await calistir({ ses, hiz: +hiz, isler: grup[g].map((x) => ({ metin: x.metin, cikti: path.join(klasor, x.dosya) })) });
      topYeni += s.ok; topHata += s.hata;
    }
    /* liste: yalnız gerçekten var olan dosyalar (bozuk satır tarayıcı sesine düşer) */
    const dosya = {}; L.forEach((x) => { if (fs.existsSync(path.join(klasor, x.dosya))) dosya[x.anahtar] = x.dosya; });
    fs.writeFileSync(path.join(klasor, 'liste.json'), JSON.stringify({ surum: 1, uretim: new Date().toISOString(), dosya }, null, 1));
    /* artık kullanılmayan eski dosyalar */
    const tut = new Set(Object.values(dosya).concat(['liste.json']));
    fs.readdirSync(klasor).filter((f) => f.endsWith('.mp3') && !tut.has(f)).forEach((f) => fs.unlinkSync(path.join(klasor, f)));
  }
  if (!kuru) console.log('Bitti: ' + topYeni + ' yeni dosya' + (topHata ? ', ' + topHata + ' hata' : '') + '. Sonra: node tools/ielts-ses.js yukle');
}

async function yukle(idler) {
  const o = ortam();
  if (!fs.existsSync(CIKTI)) throw new Error('Önce: node tools/ielts-ses.js uret');
  const klasorler = fs.readdirSync(CIKTI).filter((d) => fs.existsSync(path.join(CIKTI, d, 'liste.json')) && (!idler.length || idler.includes(d)));
  for (const id of klasorler) {
    const k = path.join(CIKTI, id), liste = JSON.parse(fs.readFileSync(path.join(k, 'liste.json'), 'utf8'));
    const lr = await fetch(o.url + '/storage/v1/object/list/' + DEPO, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, o.h), body: JSON.stringify({ prefix: id + '/', limit: 1000 }) });
    if (!lr.ok) throw new Error('Depo okunamadı (' + lr.status + '): 20261214_ielts_uretim.sql çalıştırıldı mı? ' + (await lr.text()).slice(0, 160));
    const var_ = new Set((await lr.json()).map((x) => x.name));
    const gerek = Object.values(liste.dosya), gonder = gerek.filter((f) => !var_.has(f));
    let n = 0;
    for (const f of gonder.concat(['liste.json'])) {
      const r = await fetch(o.url + '/storage/v1/object/' + DEPO + '/' + id + '/' + f, { method: 'POST', headers: Object.assign({ 'Content-Type': f.endsWith('.json') ? 'application/json' : 'audio/mpeg', 'x-upsert': 'true', 'cache-control': f.endsWith('.json') ? 'no-cache' : '31536000' }, o.h), body: fs.readFileSync(path.join(k, f)) });
      if (!r.ok) throw new Error(id + '/' + f + ' yüklenemedi: HTTP ' + r.status + ' ' + (await r.text()).slice(0, 160));
      n++;
    }
    const sil = [...var_].filter((f) => f !== 'liste.json' && !gerek.includes(f)).map((f) => id + '/' + f);
    if (sil.length) await fetch(o.url + '/storage/v1/object/' + DEPO, { method: 'DELETE', headers: Object.assign({ 'Content-Type': 'application/json' }, o.h), body: JSON.stringify({ prefixes: sil }) });
    console.log(id + ': ' + (n - 1) + ' ses yüklendi, ' + (gerek.length - gonder.length) + ' zaten vardı' + (sil.length ? ', ' + sil.length + ' eski silindi' : ''));
  }
}

module.exports = { sesAta, isler, aksanOf, speakingIsler, speakingModul };

if (require.main === module) {
  const a = process.argv.slice(2), komut = a[0];
  const idler = []; a.forEach((x, i) => { if (x === '--id' && a[i + 1]) idler.push(a[i + 1]); });
  (async () => {
    if (komut === 'yukle') return yukle(idler);
    if (komut !== 'uret' && komut !== 'kuru') { console.log('Kullanım: node tools/ielts-ses.js kuru|uret|yukle [--db] [--id <içerik>]'); return; }
    let liste = a.includes('--db') ? await dbIcerik() : yerelIcerik();
    if (idler.length) liste = liste.filter((r) => idler.includes(r.id));
    if (!liste.length) throw new Error('Seslendirilecek içerik bulunamadı.');
    await uret(liste, komut === 'kuru');
  })().catch((e) => { console.error('Hata: ' + e.message); process.exit(1); });
}
