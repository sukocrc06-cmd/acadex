/* MATEMATİK DOĞRULUK: gerçek Chrome koşusunun çıktısından (matematik-chrome.js JSON dizini) PDF + PPTX üretir ve ekran metniyle sayı sayı karşılaştırır.
   kullanım: node tests/matematik-cikti.js <chrome-cikti-dizini> <hedef-dizin>   (ağ yok: yerel dosya + yerel Chrome + pdftotext) */
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process'), os = require('node:os');
const { CHROME, pptxTablo, unzip } = require('./_ac4a-surucu.js');
const [, , girdi, hedef] = process.argv; if (!girdi || !hedef) { console.log('kullanım: node tests/matematik-cikti.js <chrome-cikti-dizini> <hedef-dizin>'); process.exit(2); }
fs.mkdirSync(hedef, { recursive: true });
const sayilar = (t) => (String(t).match(/[−-]?\d[\d.,]*\d|\d/g) || []).map((x) => x.replace(/^[−-]/, '').replace(/[.,]+$/, ''));
const duz = (t) => String(t).replace(/\s+/g, ' ');
const pdfYap = (html, ad) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ma-pdf-')), h = path.join(dir, 'a.html'), pdf = path.join(hedef, ad + '.pdf');
  try { fs.writeFileSync(h, '<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file://' + path.join(__dirname, '..', 'css', 'acadex-ink.css') + '"><style>@page{size:960px 540px;margin:0}html,body{margin:0}</style></head><body class="axu-print"><div id="axu-layer"><div class="axu-l"><div class="sx-print">' + html + '</div></div></div></body></html>');
    cp.execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(dir, 'prof'), '--no-pdf-header-footer', '--print-to-pdf=' + pdf, 'file://' + h], { stdio: 'ignore', timeout: 120000 });
    return cp.execFileSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }); } finally { fs.rmSync(dir, { recursive: true, force: true }); } };
const pptxMetin = (b64) => { const z = unzip(Buffer.from(b64, 'base64')); return Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort().map((k) => [...z[k].toString('utf8').matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'")).join(' ')).join(' '); };
const sonuc = []; let toplam = 0, pdfOk = 0, pptxOk = 0, pdfN = 0, pptxN = 0;
for (const f of fs.readdirSync(girdi).filter((x) => x.endsWith('.json')).sort()) {
  const R = JSON.parse(fs.readFileSync(path.join(girdi, f), 'utf8')), o = R.o; o.id = o.id || f.replace(/^[^-]*-/, '').replace(/\.json$/, '');
  for (const v of o.v) { const ad = o.id + '-' + v.v, ekran = JSON.parse(v.metin1)[0].replace(/\u0001/g, ' '), S = [...new Set(sayilar(ekran))].filter((x) => x.length > 0);
    let pdfM = '', pptxM = '', pdfEksik = null, pptxEksik = null;
    try { pdfM = duz(pdfYap(v.html1, ad)); pdfN++; pdfEksik = S.filter((x) => pdfM.indexOf(x) < 0); } catch (e) { pdfEksik = ['PDF-HATA:' + e.message.slice(0, 80)]; }
    if (v.pptx && !String(v.pptx).startsWith('HATA')) { fs.writeFileSync(path.join(hedef, ad + '.pptx'), Buffer.from(v.pptx, 'base64')); pptxM = duz(pptxMetin(v.pptx)); pptxN++; pptxEksik = S.filter((x) => pptxM.indexOf(x) < 0); } else pptxEksik = ['PPTX-YOK'];
    toplam++; if (!pdfEksik.length) pdfOk++; if (!pptxEksik.length) pptxOk++;
    sonuc.push({ senaryo: o.id, varyant: v.v, ekranSayilari: S, pdfEksik, pptxEksik }); } }
fs.writeFileSync(path.join(hedef, 'cikti-ozet.json'), JSON.stringify({ toplam, pdfUretilen: pdfN, pdfEkranIleAyni: pdfOk, pptxUretilen: pptxN, pptxEkranIleAyni: pptxOk, sonuc }, null, 1));
console.log('varyant', toplam, '| PDF üretilen', pdfN, 'ekranla aynı', pdfOk, '| PPTX üretilen', pptxN, 'ekranla aynı', pptxOk);
sonuc.filter((s) => s.pdfEksik.length || s.pptxEksik.length).forEach((s) => console.log('  EKSİK', s.senaryo, s.varyant, 'pdf', s.pdfEksik.slice(0, 4), 'pptx', s.pptxEksik.slice(0, 4)));
