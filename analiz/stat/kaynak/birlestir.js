/* ==========================================================================
   ACADEX ANALİZ · Acadex Stat tek dosya üretici (analiz/stat/kaynak/birlestir.js), 16.12.2026
   sayfa.html şablonuna style.css'i ve betikleri SIRAYLA gömer → analiz/stat/index.html
   Çalıştırma (Windows/macOS aynı):  node analiz/stat/kaynak/birlestir.js
   analiz/stat/index.html ELLE DÜZENLENMEZ; her değişiklik kaynakta yapılır, sonra bu betik.
   Sıra önemli: istatistik çekirdeği (stats*) → okuma/çizim → analizler → veri araçları → app.js
   Test: node tests/analiz-stat.js (üretilen dosya kaynakla birebir mi, sıra, hesap doğruluğu)
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), A = __dirname;
const SIRA = ['stats.js', 'stats2.js', 'io.js', '../../ortak/cikti-dili.js', 'stat-dil.js', 'charts.js', 'analyses.js', 'stats3.js', 'stats4.js', 'stats6a.js', 'stats6b.js', 'stats7.js', 'stats9.js', 'stats10.js', 'stats11.js', 'stats12.js', 'stats13.js', 'stats14.js', 'stats15.js', 'stats16.js', 'libsvm.js', 'stats17.js', 'analyses2.js', 'analyses3.js', 'analyses4.js', '../../ortak/sav-yaz.js', 'data5.js', 'analyses6.js', 'analyses7.js', 'analyses9.js', 'analyses10.js', 'analyses11.js', 'analyses12.js', 'analyses13.js', 'analyses14.js', 'analyses15.js', 'analyses16.js', 'analyses17.js', 'ek7.js', 'ek8.js', 'ek11.js', '../../ortak/tr-araclar.js', '../../ortak/kaynakca.js', '../../ortak/marka.js', '../../ortak/kurulum.js', '../../ortak/bilgi.js', 'ek12.js', 'karar.js', 'ek13.js', 'guc-kopru.js', 'app.js'];
const oku = (f) => fs.readFileSync(path.join(A, f), 'utf8').replace(/\r\n/g, '\n');
const uret = () => {
  const js = SIRA.map(oku).join('\n')
    .replace("if (typeof module !== 'undefined') module.exports = ST;", '')
    .replace("if (typeof module !== 'undefined') module.exports = IO;", '')
    .replace("if (typeof module !== 'undefined') module.exports = savYaz;", '')
    .replace("if (typeof module !== 'undefined') module.exports = TRA;", '')
    .replace("if (typeof module !== 'undefined') module.exports = KAYNAKCA;", '')
    .replace("if (typeof module !== 'undefined') module.exports = CIKTIDILI;", '')
    .replace("if (typeof module !== 'undefined') module.exports = MARKA;", '')
    .replace("if (typeof module !== 'undefined') module.exports = BILGI;", '')
    .replace("if (typeof module !== 'undefined') module.exports = KARAR;", '');
  if (/<\/script/i.test(js)) throw new Error('betik içinde </script> var');
  const sayfa = require('../../../tools/analiz-tanit.js').uygula('stat', oku('sayfa.html')); /* 26.12.2026: arama başlığı, paylaşım kartı, #tanit metni */
  if (!sayfa.includes('/*CSS*/') || !sayfa.includes('/*JS*/')) throw new Error('şablon işareti eksik');
  return sayfa.replace('/*CSS*/', () => oku('style.css')).replace('/*JS*/', () => js);
};
if (require.main === module) {
  const html = uret();
  fs.writeFileSync(path.join(A, '..', 'index.html'), html);
  console.log('analiz/stat/index.html', Math.round(html.length / 1024) + ' KB');
}
module.exports = { SIRA, uret };
