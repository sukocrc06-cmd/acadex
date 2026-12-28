/* ==========================================================================
   ACADEX ANALİZ · Acadex Ekonometri tek dosya üretici (analiz/ekonometri/kaynak/birlestir.js), 28.12.2026
   Stat kabuğu (analiz/stat/kaynak/*) + ekonometri motoru ve analizleri → analiz/ekonometri/index.html (ELLE DÜZENLENMEZ)
   Çalıştırma:  node analiz/ekonometri/kaynak/birlestir.js     Test: node tests/analiz-ekonometri.js
   Stat'ın kaynağı (app.js, ek*.js, stats*.js …) değişirse BU BETİK DE çalıştırılır.
   Kabuktaki marka, adres ve depolama anahtarları aşağıdaki DEGIS listesiyle çevrilir; beklenen metin yoksa derleme durur.
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), A = __dirname, SK = path.join(A, '../../stat/kaynak');
const STAT = require('../../stat/kaynak/birlestir.js'), VER = 'Acadex Ekonometri 1.0 · Faz 1';
const MOTOR = ['eko-tablo.js', 'eko-motor.js', 'eko-panel.js', 'eko-analiz.js', 'eko-panel-analiz.js'], SIRA = STAT.SIRA.filter((f) => f !== 'libsvm.js').flatMap((f) => (f === 'stat-dil.js' ? [f, 'eko:eko-dil.js'] : f === 'analyses13.js' ? [f, ...MOTOR.map((m) => 'eko:' + m)] : [f]));
const oku = (f) => (f.startsWith('eko:') ? fs.readFileSync(path.join(A, f.slice(4)), 'utf8') : fs.readFileSync(path.join(SK, f), 'utf8')).replace(/\r\n/g, '\n');
const cevir = (s, L) => { L.forEach(([a, b, enaz]) => { const n = s.split(a).length - 1; if (n < enaz) throw new Error('birlestir: kabukta beklenen metin yok: ' + a); s = s.split(a).join(b); }); return s; };
const uret = () => {
  let js = SIRA.map(oku).join('\n').replace(/^if \(typeof module !== 'undefined'\) module\.exports = \w+;$/gm, '');
  const son = js.lastIndexOf('\ninit();'); if (son < 0) throw new Error('birlestir: init() bulunamadı');
  js = cevir(js, [["const VERSION = 'Acadex Stat ", "const VERSION_STAT = 'Acadex Stat ", 1], ['paletSuz(items, inp.value)', 'paletSuz(items.filter(ekoPalet), inp.value)', 1]]);
  const i0 = js.lastIndexOf('\ninit();'); js = js.slice(0, i0) + '\n' + oku('eko:eko-modul.js') + js.slice(i0);
  js = cevir(js, [['Acadex Stat', 'Acadex Ekonometri', 40], ['acadexStat', 'acadexEkonometri', 5], ['acadex.stat.', 'acadex.ekonometri.', 1], ['analiz/stat/', 'analiz/ekonometri/', 3], ['acadex_stat', 'acadex_ekonometri', 3], ['tests/analiz-stat.js', 'tests/analiz-ekonometri.js', 1]]).replace('const VERSION_STAT = ', `const VERSION = '${VER}'; const VERSION_STAT = `);
  if (/<\/script/i.test(js)) throw new Error('betik içinde </script> var');
  const sayfa = require('../../../tools/analiz-tanit.js').uygula('ekonometri', oku('eko:sayfa.html'));
  if (!sayfa.includes('/*CSS*/') || !sayfa.includes('/*JS*/')) throw new Error('şablon işareti eksik');
  return sayfa.replace('/*CSS*/', () => oku('style.css')).replace('/*JS*/', () => js);
};
if (require.main === module) { const html = uret(); fs.writeFileSync(path.join(A, '..', 'index.html'), html); console.log('analiz/ekonometri/index.html', Math.round(html.length / 1024) + ' KB'); }
module.exports = { SIRA, MOTOR, VER, uret };
