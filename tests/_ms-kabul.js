/* MATEMATİKSEL GÜVENLİK KAPANIŞI: kabul/regresyon koşucusu. MA_AGAC=<ağaç> node tests/_ms-kabul.js <küme.json> <ham-çıktı.json> */
const fs = require('node:fs'), S = require('./_ms-olc.js');
const [, , kume, cikti] = process.argv; if (!kume || !cikti) { console.log('kullanım: MA_AGAC=<ağaç> node tests/_ms-kabul.js <küme.json> <ham.json>'); process.exit(2); }
const V = JSON.parse(fs.readFileSync(kume, 'utf8')), R = V.map((v) => S.degerle(v));
fs.writeFileSync(cikti, JSON.stringify(R, null, 1));
const say = (f) => R.filter(f).length, ih = (k) => R.filter((x) => x.ihlal.includes(k));
console.log(['K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7'].map((k) => k + '=' + ih(k).length + (ih(k).length ? '(' + ih(k).map((x) => x.id).join(',') + ')' : '')).join(' '));
console.log('TRUE_SUCCESS ' + say((x) => x.sinif === 'TRUE_SUCCESS') + ' · SAFE_REJECT ' + say((x) => x.sinif === 'SAFE_REJECT') + ' · VIOLATION ' + say((x) => x.sinif === 'VIOLATION') + ' / ' + R.length);
