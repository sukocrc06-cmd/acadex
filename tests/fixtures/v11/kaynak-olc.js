'use strict';
/* V1.1 grup A geliştirme/karşı örnek ölçümü: her zayıf kaynak tek başına ya da çoğul destek olarak TAM destek vermemeli (D), pozitif kontroller korunmalı. */
const path = require('path'), fs = require('fs'); process.env.V1_KAPALI_KALSIN = '1';
const AG = process.argv[2], K = require(path.join(AG, 'tests/_kg-olc.js')), set = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const mk = (c) => ({ id: c.id, set: 'A', lang: c.dil, alan: '', rec: c.rec, exp: c.exp });
const R = K.degerle('yeni', [].concat(set.zayif, set.pozitif).map(mk));
let yanlis = 0, kor = 0, gec = 0;
R.forEach((r) => { const zay = /^KA-/.test(r.id); const ok = !!r.dogru; if (zay) { if (!ok) yanlis++; } else { if (ok) kor++; else gec++; } console.log(r.id, ok ? 'ok' : 'FAIL', r.tur, JSON.stringify((r.rows || []).map((x) => [x.tur, x.rol])), JSON.stringify(r.kapi || {})); });
console.log('ZAYIF kaçan (yanlış tam destek):', yanlis + '/' + set.zayif.length, '· POZİTİF korunan:', kor + '/' + set.pozitif.length, '· pozitif kaybolan:', gec);
