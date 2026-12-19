/* ==========================================================================
   ACADEX ANALİZ · Acadex PLS tek dosya üretici (analiz/pls/kaynak/birlestir.js), 19.12.2026
   sayfa.html şablonuna style.css'i ve betikleri SIRAYLA gömer → analiz/pls/index.html
   Çalıştırma (Windows/macOS aynı):  node analiz/pls/kaynak/birlestir.js
   analiz/pls/index.html ELLE DÜZENLENMEZ. Dosya okuma (io.js) Acadex Stat ile ORTAKTIR: ../../stat/kaynak/io.js
   Motor (pls-motor.js) ayrıca PLSM_KAYNAK dizesi olarak gömülür: bootstrap/permütasyon (Faz 2+) onu Web Worker'da çalıştırır.
   Test: node tests/analiz-pls.js
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), A = __dirname;
const SIRA = ['../../stat/kaynak/io.js', 'ornek-veri.js', 'pls-motor.js', 'pls-model.js', 'pls-cikti.js', 'pls-tuval.js', 'pls-app.js'];
const oku = (f) => fs.readFileSync(path.join(A, f), 'utf8').replace(/\r\n/g, '\n');
const uret = () => {
  const temiz = (t) => t.replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, '');
  const motor = 'const PLSM_KAYNAK = ' + JSON.stringify(temiz(oku('pls-motor.js'))).replace(/<\//g, '<\\/') + ';';
  const js = motor + '\n' + temiz(SIRA.map(oku).join('\n'));
  if (/<\/script/i.test(js)) throw new Error('betik içinde </script> var');
  const sayfa = oku('sayfa.html');
  if (!sayfa.includes('/*CSS*/') || !sayfa.includes('/*JS*/')) throw new Error('şablon işareti eksik');
  return sayfa.replace('/*CSS*/', () => oku('style.css')).replace('/*JS*/', () => js);
};
if (require.main === module) {
  const html = uret();
  fs.writeFileSync(path.join(A, '..', 'index.html'), html);
  console.log('analiz/pls/index.html', Math.round(html.length / 1024) + ' KB');
}
module.exports = { SIRA, uret };
