/* güvenlik kapanışı: serbest karşı-örnek yoklaması. node tests/_ms-prob.js probes.json  ([{d:'en'|'tr', s:[...]}]) */
const fs = require('node:fs'), path = require('node:path'), M = require('./_ma-olc.js');
const AGAC = process.env.MA_AGAC ? path.resolve(process.env.MA_AGAC) : path.join(__dirname, '..'), O = require(path.join(AGAC, 'tests', '_ai-olc.js')), I = O.fab('yeni');
for (const p of JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))) { const r = M.kos(I, { id: 'p', dil: p.d, satirlar: p.s, beklenen_karar: 'VERIFIED_CORRECT' });
  console.log((p.n || '') + ' | ' + p.s.join(' / ')); console.log('   ' + (r.hata ? 'HATA ' + r.hata : '') + r.kayit.map((k) => k.islem + ':' + k.durum + '[' + (k.neden || '').slice(0, 30) + ']').join(' ; ') + (r.bulgu.length ? '  BULGU: ' + r.bulgu.map((z) => z.why.slice(0, 90) + (z.fix ? ' ⟹ ' + z.fix.eski + '→' + z.fix.yeni : '')).join(' || ') : '')); }
