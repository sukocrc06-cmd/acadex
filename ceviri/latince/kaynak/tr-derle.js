/* node ceviri/latince/kaynak/tr-derle.js: turkce.txt → turkce.js (tarayıcı) */
const fs = require('fs'), p = require('path').join(__dirname, '..');
const t = fs.readFileSync(p + '/turkce.txt', 'utf8').split('\n').filter((l) => l.trim() && l[0] !== '#').join('\n');
fs.writeFileSync(p + '/turkce.js', '/* ELLE DÜZENLENMEZ: kaynak turkce.txt */\n(function (g) { var T = ' + JSON.stringify(t) + "; if (typeof module !== 'undefined' && module.exports) module.exports = T; else g.LATTR = T; })(typeof self !== 'undefined' ? self : this);\n");
