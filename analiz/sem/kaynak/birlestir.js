/* ==========================================================================
   ACADEX ANALİZ · Acadex SEM tek dosya üretici (analiz/sem/kaynak/birlestir.js), 18.12.2026
   sayfa.html şablonuna style.css'i ve betikleri SIRAYLA gömer → analiz/sem/index.html
   Çalıştırma (Windows/macOS aynı):  node analiz/sem/kaynak/birlestir.js
   analiz/sem/index.html ELLE DÜZENLENMEZ. Dosya okuma (io.js) Acadex Stat ile ORTAKTIR: ../../stat/kaynak/io.js
   (Stat'ta io.js değişirse SEM'i de yeniden üret; test ikisini de denetler.)
   Test: node tests/analiz-sem.js
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), A = __dirname;
const SIRA = ['../../stat/kaynak/io.js', 'ornek-veri.js', 'sem-motor.js', 'sem-model.js', 'sem-cikti.js', 'sem-tuval.js', 'sem-app.js'];
const oku = (f) => fs.readFileSync(path.join(A, f), 'utf8').replace(/\r\n/g, '\n');
const uret = () => {
  const js = SIRA.map(oku).join('\n').replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, '');
  if (/<\/script/i.test(js)) throw new Error('betik içinde </script> var');
  const sayfa = oku('sayfa.html');
  if (!sayfa.includes('/*CSS*/') || !sayfa.includes('/*JS*/')) throw new Error('şablon işareti eksik');
  return sayfa.replace('/*CSS*/', () => oku('style.css')).replace('/*JS*/', () => js);
};
if (require.main === module) {
  const html = uret();
  fs.writeFileSync(path.join(A, '..', 'index.html'), html);
  console.log('analiz/sem/index.html', Math.round(html.length / 1024) + ' KB');
}
module.exports = { SIRA, uret };
