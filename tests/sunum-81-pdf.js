/* ==========================================================================
   ACADEX — #81-R1 PDF YAZDIRMA KENAR BOŞLUĞU (tests/sunum-81-pdf.js)

   NEDEN VAR (04.12.2026, #81-R1 §4): yerel örnek PDF'lerde (T05/T06/T10) kapaktan sonra boş sayfa vardı (12/10/15 sayfa, deste 11/9/14).
   Kök neden: yazdırma bloğu @page 960×540 margin 0 verir ama body kenar boşluğunu sıfırlamaz; tarayıcının varsayılan 8 px'i ilk asetatı
   sayfadan taşırır. Üründe css/style.css `* {margin:0}` bunu örtüyordu (style.css'li ürün akışı 11 sayfa; style.css'siz 12). Yazdırma artık
   başka bir stil dosyasına bağlı değil: body.axu-print + #axu-layer/.axu-l kenar boşluğu ve dolgusu 0.
   Çalıştırma:  node tests/sunum-81-pdf.js   (gerçek Chrome yoksa C bölümü ATLANDI — geçti sayılmaz)
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), cp = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME } = require('./_capraz-duzenek.js');
const ROOT = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(ROOT, 'css/acadex-ink.css'), 'utf8').replace(/\r\n/g, '\n');
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde'); return src.replace(a, b); };
const YAMA = ' body.axu-print{margin:0!important;padding:0!important}\n body.axu-print #axu-layer,body.axu-print #axu-layer .axu-l{margin:0!important;padding:0!important}\n';
const sayfa = (cssYol, n) => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${pathToFileURL(cssYol).href}"><style>@page{size:960px 540px;margin:0}</style></head>
<body class="axu-print"><div id="x">gizli</div><div id="axu-layer"><div class="axu-l"><div class="toast">t</div><div class="sx-slide" aria-hidden="true">ölçü</div><div class="sx-print">${Array.from({ length: n }, (_, i) => '<div class="sx-slide bg-navy"><div class="sx-el" style="position:absolute;left:70px;top:150px;width:820px;height:150px">Asetat ' + (i + 1) + '</div></div>').join('')}</div></div></div></body></html>`;
const pdfSayfa = (cssMetin, n) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'p81-')), c = path.join(d, 'a.css'), h = path.join(d, 'a.html'), p = path.join(d, 'a.pdf');
  fs.writeFileSync(c, cssMetin); fs.writeFileSync(h, sayfa(c, n));
  try { cp.execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(d, 'prof'), '--allow-file-access-from-files', '--no-pdf-header-footer', '--print-to-pdf=' + p, pathToFileURL(h).href], { stdio: 'ignore', timeout: 120000 });
    return (fs.readFileSync(p, 'latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length; } finally { fs.rmSync(d, { recursive: true, force: true }); } };

test('A1 yazdırma bloğu body ve katmanın kenar boşluğunu sıfırlar (style.css\'e bağımlı değil)', () => {
  assert.ok(css.includes('@media print{\n' + YAMA + ' body.axu-print > *:not(#axu-layer){display:none!important}'));
});
if (!CHROME) console.log('  ATLANDI  C1–C2 (gerçek Chrome PDF): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.');
else {
  test('C1 gerçek Chrome PDF: 3 asetat → 3 sayfa (ölçü kutusu ve tost yazdırılmaz)', () => { assert.equal(pdfSayfa(css, 3), 3); });
  test('C2 mutasyon: sıfırlama kaldırılınca kapaktan sonra boş sayfa (3 → 4)', () => { assert.equal(pdfSayfa(degis(css, YAMA, ''), 3), 4); });
}
summary();
