/* ==========================================================================
   ACADEX ANALİZ · Acadex Nitel tek dosya üretici (analiz/nitel/kaynak/birlestir.js), 29.12.2026
   sayfa.html şablonuna style.css'i ve betikleri SIRAYLA gömer → analiz/nitel/index.html (ELLE DÜZENLENMEZ)
   Çalıştırma:  node analiz/nitel/kaynak/birlestir.js     Test: node tests/analiz-nitel.js
   Ortak: belge ve PDF okuma, Word ve Excel yazma ../../convert/kaynak; motorlar ../convert/motor (yalnız gerekince iner); kelime ve ağ ../../stat/kaynak/karar.js
   Convert ya da karar.js değişince bu betik de çalıştırılır (test D1).
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), A = __dirname, C = '../../convert/kaynak/';
const SIRA = [C + 'fflate.js', '../../ortak/kurulum.js', '../../stat/kaynak/io.js', '../../stat/kaynak/karar.js', C + 'cv-belge.js', C + 'cv-duzen.js', C + 'cv-pdf.js', C + 'cv-dil.js', C + 'cv-veri.js', 'nt-motor.js', 'nt-refi.js', 'nt-ornek.js', 'nt-gorsel.js', 'nt-app.js'];
const oku = (f) => fs.readFileSync(path.join(A, f), 'utf8').replace(/\r\n/g, '\n');
const uret = () => {
  let js = SIRA.map(oku).join('\n').replace(/^if \(typeof module !== 'undefined'\) module\.exports = \w+;$/gm, '');
  const kok = "new URL('motor/',"; if (js.split(kok).length !== 2) throw new Error('motor yolu bulunamadı'); js = js.replace(kok, "new URL('../convert/motor/',");
  if (/<\/script/i.test(js)) throw new Error('betik içinde </script> var');
  const sayfa = require('../../../tools/analiz-tanit.js').uygula('nitel', oku('sayfa.html'));
  if (!sayfa.includes('/*CSS*/') || !sayfa.includes('/*JS*/')) throw new Error('şablon işareti eksik');
  return sayfa.replace('/*CSS*/', () => oku('style.css')).replace('/*JS*/', () => js);
};
if (require.main === module) { const html = uret(); fs.writeFileSync(path.join(A, '..', 'index.html'), html); console.log('analiz/nitel/index.html', Math.round(html.length / 1024) + ' KB'); }
module.exports = { SIRA, uret };
