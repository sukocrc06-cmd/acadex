/* ==========================================================================
   ACADEX ANALİZ · Acadex Karar tek dosya üretici (analiz/karar/kaynak/birlestir.js), 28.12.2026
   Stat kabuğu (analiz/stat/kaynak/*) + karar motoru ve analizleri → analiz/karar/index.html (ELLE DÜZENLENMEZ)
   Çalıştırma:  node analiz/karar/kaynak/birlestir.js     Test: node tests/analiz-karar.js
   Stat'ın kaynağı değişirse BU BETİK DE çalıştırılır (Ekonometri'ninki gibi). Beklenen metin kabukta yoksa derleme durur.
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), A = __dirname, SK = path.join(A, '../../stat/kaynak');
const STAT = require('../../stat/kaynak/birlestir.js'), VER = 'Acadex Karar 1.0 · Faz 1';
const MOTOR = ['krr-motor.js', 'krr-analiz.js', 'krr-yoneylem.js'], SIRA = STAT.SIRA.flatMap((f) => (f === 'stat-dil.js' ? [f, 'krr:krr-dil.js'] : f === 'ek13.js' ? [f, ...MOTOR.map((m) => 'krr:' + m)] : [f]));
const oku = (f) => (f.startsWith('krr:') ? fs.readFileSync(path.join(A, f.slice(4)), 'utf8') : fs.readFileSync(path.join(SK, f), 'utf8')).replace(/\r\n/g, '\n');
const cevir = (s, L) => { L.forEach(([a, b, enaz]) => { const n = s.split(a).length - 1; if (n < enaz) throw new Error('birlestir: kabukta beklenen metin yok: ' + a); s = s.split(a).join(b); }); return s; };
const uret = () => {
  let js = SIRA.map(oku).join('\n').replace(/^if \(typeof module !== 'undefined'\) module\.exports = \w+;$/gm, '');
  js = cevir(js, [["const VERSION = 'Acadex Stat ", "const VERSION_STAT = 'Acadex Stat ", 1], ['paletSuz(items, inp.value)', 'paletSuz(items.filter(krPalet), inp.value)', 1],
    ["op.type === 'text' ? `<label", "op.type === 'alan' ? krAlan(op, o) : op.type === 'text' ? `<label", 1], ["if (inp.type === 'text') inp.oninput = f;", "if (inp.type === 'text' || inp.type === 'textarea') inp.oninput = f;", 1], ['<div class="vpick"><div', '<div class="vpick"${def.fields.length ? \'\' : \' style="display:none"\'}><div', 1], ["fn: () => needDS() && wizard() }", 'fn: () => wizard() }', 1], ['Test seçici', 'Yöntem seçici', 1]]);
  const i0 = js.lastIndexOf('\ninit();'); if (i0 < 0) throw new Error('birlestir: init() bulunamadı'); js = js.slice(0, i0) + '\n' + oku('krr:krr-modul.js') + js.slice(i0);
  js = cevir(js, [['Acadex Stat', 'Acadex Karar', 40], ['acadexStat', 'acadexKarar', 5], ['acadex.stat.', 'acadex.karar.', 1], ['analiz/stat/', 'analiz/karar/', 3], ['acadex_stat', 'acadex_karar', 3], ['tests/analiz-stat.js', 'tests/analiz-karar.js', 1]]).replace('const VERSION_STAT = ', `const VERSION = '${VER}'; const VERSION_STAT = `);
  if (/<\/script/i.test(js)) throw new Error('betik içinde </script> var');
  const sayfa = require('../../../tools/analiz-tanit.js').uygula('karar', oku('krr:sayfa.html'));
  if (!sayfa.includes('/*CSS*/') || !sayfa.includes('/*JS*/')) throw new Error('şablon işareti eksik');
  const css = oku('style.css') + '\n/* Acadex Karar: karşılama örnekleri */\n.kr-o{font:inherit;text-align:left;display:flex;flex-direction:column;justify-content:flex-start;cursor:pointer;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;font-size:.82rem;line-height:1.45}.kr-o b{display:block;color:var(--ink);font-size:.9rem;margin-bottom:3px}.kr-o:hover,.kr-o:focus-visible{border-color:var(--acc)}\n.mbtn{white-space:nowrap}@media (max-width:1420px){.mbtn{padding-left:7px;padding-right:7px}}\n@media (min-width:901px) and (max-width:1290px){.search-btn span,.search-btn kbd{display:none}.search-btn{min-width:0;width:auto}}@media (min-width:901px) and (max-width:1120px){.mbtn{padding-left:4px;padding-right:4px;font-size:.82rem}}\ntextarea[data-o]{background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font:500 .82rem/1.55 "JetBrains Mono",monospace}textarea[data-o]:focus-visible{outline:2px solid var(--acc);outline-offset:1px}\n';
  return sayfa.replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
};
if (require.main === module) { const html = uret(); fs.writeFileSync(path.join(A, '..', 'index.html'), html); console.log('analiz/karar/index.html', Math.round(html.length / 1024) + ' KB'); }
module.exports = { SIRA, MOTOR, VER, uret };
