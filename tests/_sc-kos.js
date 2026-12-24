'use strict';
/* SECTION COVERAGE · TOPLU KOŞU (çevrimdışı): vaka kümesi → sunucu hattı → gerçek Chromium QA → karar tablosu.
   Kullanım: node tests/_sc-kos.js --kume <vaka.js|json> --cikti <klasör> [--agac <kök>] [--etiket x] [--grup 6]
   --agac: ürünün çalışacağı ağaç (varsayılan: bu depo); sunucu (B96) ve istemci (acadex-ink.js) o ağaçtan okunur. Sağlayıcı/ağ yok. */
const fs = require('node:fs'), path = require('node:path'), { spawnSync } = require('node:child_process');
const O = require('./_sc-olc.js');
const arg = process.argv.slice(2), a = (n, v) => (arg.indexOf(n) >= 0 ? arg[arg.indexOf(n) + 1] : v);
const kume = a('--kume'), cikti = a('--cikti'), agac = path.resolve(a('--agac', O.KOK)), etiket = a('--etiket', 'x'), grup = a('--grup', '6');
if (!kume || !cikti) { console.error('kullanım: --kume <dosya> --cikti <klasör> [--agac <kök>] [--etiket x] [--grup n]'); process.exit(2); }
fs.mkdirSync(cikti, { recursive: true });
const K = kume.endsWith('.json') ? JSON.parse(fs.readFileSync(kume, 'utf8')) : require(path.resolve(kume));
const B96 = O.sunucu(agac), hedef = a('--sen', '').split(',').filter(Boolean), V = K.filter((c) => !hedef.length || hedef.indexOf(c.id) >= 0);
const sen = [], hat = {};
V.forEach((c) => { const sh = O.sunucuHatti(B96, c); hat[c.id] = sh; sen.push({ id: c.id, deste: O.deste(c, sh), adimlar: c.adimlar }); });
const sy = path.join(cikti, etiket + '-senaryo.json'); fs.writeFileSync(sy, JSON.stringify(sen));
const surucu = path.join(agac, 'tests', '_sc-chrome.js'); if (!fs.existsSync(surucu)) fs.copyFileSync(path.join(O.KOK, 'tests', '_sc-chrome.js'), surucu);
const r = spawnSync('node', [surucu, '--senaryo', sy, '--cikti', cikti, '--etiket', etiket, '--ink', path.join(agac, 'js/acadex-ink.js'), '--grup', grup], { cwd: agac, env: process.env, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 3600000 });
fs.writeFileSync(path.join(cikti, etiket + '-surucu.log'), (r.stdout || '') + '\n--STDERR--\n' + (r.stderr || ''));
const rapor = []; let teknik = 0;
V.forEach((c) => { const f = path.join(cikti, etiket + '-' + c.id + '.json'); if (!fs.existsSync(f)) { teknik++; rapor.push({ id: c.id, teknik: 'çıktı yok' }); return; }
  const v = JSON.parse(fs.readFileSync(f, 'utf8')).o.v[0]; if (!v.qa0) { teknik++; rapor.push({ id: c.id, teknik: 'qa yok' }); return; }
  const k = O.kararla(v.qa0.bulgu, c); rapor.push({ id: c.id, kategori: c.kategori, dil: c.dil, sunucu: { bilesen: hat[c.id].bilesen, eksik: hat[c.id].eks, belirsiz: hat[c.id].belirsiz }, bulgular: v.qa0.bulgu.filter((b) => /SECTION|IDENTITY|DIMENSION|SOURCE_GAP|LANGUAGE|REQUESTED_VISUAL/.test(b.code)).map((b) => ({ code: b.code, sev: b.sev, eksikAd: b.eksikAd, why: (b.why || b.msg || '').slice(0, 160) })),
    sonuc: k.sonuc.map((x) => ({ gereksinim: x.r.gereksinim, tur: x.r.tur, beklenen: x.r.karar, beklenenSiddet: x.r.siddet, karar: x.karar, siddet: x.siddet })), yetimP0: k.yetim.map((b) => ({ code: b.code, eksikAd: b.eksikAd, why: (b.why || '').slice(0, 120) })), yayin: v.yayin0 }); });
fs.writeFileSync(path.join(cikti, etiket + '-sonuc.json'), JSON.stringify(rapor, null, 1));
const P = require('./_sc-puan.js'); const TOP = P.puanla(rapor); fs.writeFileSync(path.join(cikti, etiket + '-puan.json'), JSON.stringify(TOP, null, 1));
module.exports = { rapor, teknik, puan: TOP };
if (require.main === module) { if (arg.indexOf('--ayrinti') >= 0) rapor.forEach((x) => { if (x.teknik) return console.log(x.id, 'TEKNİK', x.teknik);
  console.log(x.id.padEnd(8), x.sonuc.map((s) => (s.beklenen + '→' + s.karar + (s.siddet !== 'yok' ? '/' + s.siddet : '')) + (P.dogruMu(s.beklenen, s.karar, s.siddet) ? '' : ' ✗')).join(' | '), x.yetimP0.length ? ' YETİM-P0:' + x.yetimP0.map((b) => (b.eksikAd || []).join('+') || b.why).join(';') : ''); });
  P.yaz(TOP, etiket); if (TOP.yanlis.length && arg.indexOf('--yanlis') >= 0) console.log(TOP.yanlis.join('\n')); }
