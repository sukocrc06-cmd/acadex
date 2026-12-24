/* MATEMATİKSEL GÜVENLİK KAPANIŞI: tek tek cümle denemesi. node tests/_ms-dene.js "cümle 1" "cümle 2" ... (dil: EN_DIL=1 ile en)  */
const path = require('node:path'), M = require('./_ma-olc.js');
const AGAC = process.env.MA_AGAC ? path.resolve(process.env.MA_AGAC) : path.join(__dirname, '..'), O = require(path.join(AGAC, 'tests', '_ai-olc.js'));
const I = O.fab('yeni'), v = { id: 'x', dil: process.env.EN_DIL ? 'en' : 'tr', satirlar: process.argv.slice(2), beklenen_karar: 'VERIFIED_CORRECT' };
const r = M.kos(I, v);
console.log(JSON.stringify({ bulgu: r.bulgu.map((z) => z.why + (z.fix ? '  ⟹ FIX ' + z.fix.eski + '→' + z.fix.yeni : '')), kayit: r.kayit.map((k) => [k.islem, k.durum, (k.girdiler || []).map((g) => g.v + ' ' + g.birim).join('; '), k.beklenen && k.beklenen.v, k.sunulan && k.sunulan.v, k.neden].join(' | ')), hata: r.hata }, null, 1));
