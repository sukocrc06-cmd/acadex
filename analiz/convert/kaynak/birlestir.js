/* ==========================================================================
   ACADEX ANALİZ · Acadex Convert tek dosya üretici (analiz/convert/kaynak/birlestir.js), 27.12.2026
   sayfa.html şablonuna style.css'i ve betikleri SIRAYLA gömer → analiz/convert/index.html (ELLE DÜZENLENMEZ)
   Çalıştırma:  node analiz/convert/kaynak/birlestir.js     Test: node tests/analiz-convert.js
   Ortak: .sav/CSV okuma ../../stat/kaynak/io.js, .sav yazma ../../ortak/sav-yaz.js. Büyük motorlar ../motor/ klasöründe ayrı durur.
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), A = __dirname;
const SIRA = ['fflate.js', 'fzstd.js', '../../ortak/kurulum.js', '../../stat/kaynak/io.js', '../../ortak/sav-yaz.js', 'cv-belge.js', 'cv-duzen.js', 'cv-pdf.js', 'cv-dil.js', 'cv-ofis.js', 'cv-ocr.js', 'cv-kaynak.js', 'cv-veri.js', 'cv-cevir.js', 'cv-app.js'];
const oku = (f) => fs.readFileSync(path.join(A, f), 'utf8').replace(/\r\n/g, '\n');
const uret = () => {
  const js = SIRA.map(oku).join('\n').replace(/^if \(typeof module !== 'undefined'\) module\.exports = \w+;$/gm, '');
  if (/<\/script/i.test(js)) throw new Error('betik içinde </script> var');
  const sayfa = require('../../../tools/analiz-tanit.js').uygula('convert', oku('sayfa.html'));
  if (!sayfa.includes('/*CSS*/') || !sayfa.includes('/*JS*/')) throw new Error('şablon işareti eksik');
  return sayfa.replace('/*CSS*/', () => oku('style.css')).replace('/*JS*/', () => js);
};
if (require.main === module) {
  const html = uret();
  fs.writeFileSync(path.join(A, '..', 'index.html'), html);
  console.log('analiz/convert/index.html', Math.round(html.length / 1024) + ' KB');
}
module.exports = { SIRA, uret };
