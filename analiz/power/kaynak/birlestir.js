/* ==========================================================================
   ACADEX ANALİZ · Acadex Power tek dosya üretici (analiz/power/kaynak/birlestir.js), 20.12.2026
   sayfa.html şablonuna style.css'i ve betikleri SIRAYLA gömer → analiz/power/index.html
   Çalıştırma (Windows/macOS aynı):  node analiz/power/kaynak/birlestir.js
   analiz/power/index.html ELLE DÜZENLENMEZ. Test: node tests/analiz-power.js
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), A = __dirname;
/* Faz 4: Word/Excel için Acadex ortak dosyaları (Stat/SEM/PLS ile aynı): tr-araclar (Word biçim ayarı), marka (kapak, Excel), SEM'in rapor yazıcısı.
   ortak/marka.js ya da sem/kaynak/sem-rapor.js değişirse Power'ı da yeniden üret. */
const SIRA = ['../../ortak/tr-araclar.js', '../../ortak/marka.js', '../../ortak/kaynakca.js', '../../ortak/kurulum.js', '../../ortak/bilgi.js', '../../sem/kaynak/sem-rapor.js', 'pw-dagilim.js', 'pw-motor.js', 'pw-kesin.js', 'pw-sem.js', 'pw-ek.js', 'pw-metin.js', 'pw-grafik.js', 'pw-bilgi.js', 'pw-app.js'];
const oku = (f) => fs.readFileSync(path.join(A, f), 'utf8').replace(/\r\n/g, '\n');
const uret = () => {
  const temiz = (t) => t.replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, '');
  const js = temiz(SIRA.map(oku).join('\n'));
  if (/<\/script/i.test(js)) throw new Error('betik içinde </script> var');
  const sayfa = require('../../../tools/analiz-tanit.js').uygula('power', oku('sayfa.html')); /* 26.12.2026: arama başlığı, paylaşım kartı, #tanit metni */
  if (!sayfa.includes('/*CSS*/') || !sayfa.includes('/*JS*/')) throw new Error('şablon işareti eksik');
  return sayfa.replace('/*CSS*/', () => oku('style.css')).replace('/*JS*/', () => js);
};
if (require.main === module) {
  const html = uret();
  fs.writeFileSync(path.join(A, '..', 'index.html'), html);
  console.log('analiz/power/index.html', Math.round(html.length / 1024) + ' KB');
}
module.exports = { SIRA, uret };
