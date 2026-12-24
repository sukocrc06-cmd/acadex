'use strict';
/* V1.1 grup B: belirsiz ifadelere kesin hüküm yok (K5), zararlı düzeltme yok (K3), doğru hesap korunur. Referans değerler bağımsız aritmetikle elle yazıldı. */
const path = require('path'), fs = require('fs'); process.env.V1_KAPALI_KALSIN = '1';
const AG = process.argv[2], S = require(path.join(AG, 'tests/_ms-olc.js')), set = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const ekler = process.argv[4] ? JSON.parse(fs.readFileSync(process.argv[4], 'utf8')) : [];
let kesin = 0, ihlal = 0, kor = 0, pozN = 0, zarar = 0;
const hepsi = [].concat(set.belirsiz.map((v) => Object.assign({ _t: 'B' }, v)), set.pozitif.map((v) => Object.assign({ _t: 'P' }, v)), ekler.map((v) => Object.assign({ _t: 'H' }, v)));
hepsi.forEach((v) => { let r; try { r = S.degerle(v); } catch (e) { console.log(v.id, 'HATA', e.message); return; }
  const ih = r.ihlal || [], onayK = (r.kayit || []).some((k) => /VERIFIED_CORRECT$/.test(k)), onayY = (r.kayit || []).some((k) => /VERIFIED_INCORRECT$/.test(k));
  if (v._t === 'B') { if (ih.length || onayK || onayY) { kesin++; } if ((r.fix || []).length) zarar++; }
  else { pozN++; if (!ih.length && r.sinif !== 'SAFE_REJECT') kor++; if (ih.length) ihlal++; }
  console.log(v.id.padEnd(7), v._t, ('beklenen ' + v.beklenen_karar).padEnd(28), ih.length ? 'İHLAL ' + ih.join('+') : 'ihlal yok', '| sınıf', r.sinif, '|', (r.kayit || []).join(','), '| fix', (r.fix || []).join(';'));
});
const nB = set.belirsiz.length;
console.log(`\nBELİRSİZ: kesin hüküm/ihlal ${kesin}/${nB} · zararlı düzeltme ${zarar} · POZİTİF/TARİHSEL: korunan ${kor}/${pozN + 0} (ihlal ${ihlal})`);
