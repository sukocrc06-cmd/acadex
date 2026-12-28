/* ==========================================================================
   ACADEX ANALİZ · Acadex SEM tek dosya üretici (analiz/sem/kaynak/birlestir.js), 18.12.2026
   sayfa.html şablonuna style.css'i ve betikleri SIRAYLA gömer → analiz/sem/index.html
   Çalıştırma (Windows/macOS aynı):  node analiz/sem/kaynak/birlestir.js
   analiz/sem/index.html ELLE DÜZENLENMEZ. Dosya okuma (io.js) Acadex Stat ile ORTAKTIR: ../../stat/kaynak/io.js
   (Stat'ta io.js değişirse SEM'i de yeniden üret; test ikisini de denetler.)
   Motor (sem-motor.js) ayrıca SEMM_KAYNAK dizesi olarak gömülür: bootstrap onu Blob'dan Web Worker'da çalıştırır.
   Model katmanı (sem-model.js) SM_KAYNAK olarak gömülür: program düzenleyicinin Worker'ı sözdizimini kendi içinde derler.
   Test: node tests/analiz-sem.js
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), A = __dirname;
const SIRA = ['../../stat/kaynak/io.js', '../../ortak/tr-araclar.js', '../../ortak/marka.js', '../../ortak/kaynakca.js', '../../ortak/kurulum.js', '../../ortak/bilgi.js', 'ornek-veri.js', 'sem-motor.js', 'sem-model.js', 'sem-cikti.js', 'sem-olcut.js', 'sem-dil.js', 'sem-process.js', 'sem-mimic.js', 'sem-rapor.js', 'sem-program.js', 'sem-tuval.js', 'sem-app.js'];
const oku = (f) => fs.readFileSync(path.join(A, f), 'utf8').replace(/\r\n/g, '\n');
const uret = () => {
  const temiz = (t) => t.replace(/^if \(typeof module !== 'undefined'\) module\.exports = [A-Z]+;$/gm, '');
  /* bootstrap Web Worker'da çalışır: motorun kaynağı bir dize olarak da gömülür (SEMM_KAYNAK; ayrı dosya ya da ağ isteği yok) */
  const motor = 'const SEMM_KAYNAK = ' + JSON.stringify(temiz(oku('sem-motor.js'))).replace(/<\//g, '<\\/') + ';';
  const model = 'const SM_KAYNAK = ' + JSON.stringify(temiz(oku('sem-model.js'))).replace(/<\//g, '<\\/') + ';';
  /* Faz 8: PROCESS bootstrap'ı da Worker'da (PRC_KAYNAK; SEMM'in t/F dağılımlarını kullanır) */
  const prc = 'const PRC_KAYNAK = ' + JSON.stringify(temiz(oku('sem-process.js'))).replace(/<\//g, '<\\/') + ';';
  const js = motor + '\n' + model + '\n' + prc + '\n' + temiz(SIRA.map(oku).join('\n'));
  if (/<\/script/i.test(js)) throw new Error('betik içinde </script> var');
  const sayfa = require('../../../tools/analiz-tanit.js').uygula('sem', oku('sayfa.html')); /* 26.12.2026: arama başlığı, paylaşım kartı, #tanit metni */
  if (!sayfa.includes('/*CSS*/') || !sayfa.includes('/*JS*/')) throw new Error('şablon işareti eksik');
  return sayfa.replace('/*CSS*/', () => oku('style.css')).replace('/*JS*/', () => js);
};
if (require.main === module) {
  const html = uret();
  fs.writeFileSync(path.join(A, '..', 'index.html'), html);
  console.log('analiz/sem/index.html', Math.round(html.length / 1024) + ' KB');
}
module.exports = { SIRA, uret };
