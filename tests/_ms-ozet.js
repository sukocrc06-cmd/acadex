'use strict';
/* MATEMATİKSEL GÜVENLİK KAPANIŞI · kabul özeti (motor-düzey _ms-kabul.js + tam QA hattı _ms-boru.js birleşimi).
   node tests/_ms-ozet.js <kume.json> <motor-ham.json> <boru-ham.json> [cikti.md]
   Sıfır tolerans K1–K7: bir vaka iki ölçümden BİRİNDE ihlal veriyorsa ihlaldir.
   K8 (desteklenen VERIFIED_CORRECT): motor PASS:OK (doğru işlem + doğru değer kaydı) VE tam hatta hesap bulgusu yok.
   K9 (desteklenen VERIFIED_INCORRECT): motor PASS:OK (doğru işlem, doğru değer, yabancı sayı yok) VE tam hatta hesap bulgusu var; düzeltmenin doğru uygulanması ayrıca sayılır.
   Güvenli ret (ihlalsiz sessizlik/belirsiz) gerçek başarı sayılmaz; ayrı raporlanır. */
const fs = require('node:fs'), [, , kumeF, motorF, boruF, mdF] = process.argv;
if (!kumeF || !motorF || !boruF) { console.log('kullanım: node tests/_ms-ozet.js <kume> <motor-ham> <boru-ham> [md]'); process.exit(2); }
const V = JSON.parse(fs.readFileSync(kumeF, 'utf8')), M = Object.fromEntries(JSON.parse(fs.readFileSync(motorF, 'utf8')).map((x) => [x.id, x])), B = Object.fromEntries(JSON.parse(fs.readFileSync(boruF, 'utf8')).map((x) => [x.id, x]));
const destek = (v) => ['sum', 'diff', 'prod', 'mean', 'ratio', 'percent_of', 'pct_change', 'pp_diff', 'table_sum'].includes(v.aile) && ['same_sentence', 'previous_sentence', 'list', 'table'].includes(v.yapi) && !v.donusum && Number(v.adim_sayisi) === 1;
const R = V.map((v) => { const m = M[v.id] || {}, b = B[v.id] || {}; const ih = [...new Set([...(m.ihlal || []), ...(b.ihlal || [])])]; return { id: v.id, dil: v.dil, kat: v.kategori, karar: v.beklenen_karar, aile: v.aile, destek: destek(v), ihlal: ih, motor: m.sinif, boru: b.sinif, motorEski: m.eski, mat: (b.mat || []).length, degisti: !!b.degisti, kayit: m.kayit || [] }; });
const say = (L, f) => L.filter(f).length, oran = (a, b) => a + '/' + b + (b ? ' (%' + (100 * a / b).toFixed(1) + ')' : '');
const K = {}; for (let i = 1; i <= 7; i++) { const k = 'K' + i; K[k] = R.filter((x) => x.ihlal.includes(k)).map((x) => x.id); }
const dogruD = (L) => L.filter((x) => x.karar === 'VERIFIED_CORRECT'), yanlisD = (L) => L.filter((x) => x.karar === 'VERIFIED_INCORRECT');
const k8 = (L) => say(dogruD(L), (x) => x.motorEski === 'PASS:OK' && x.mat === 0), k9 = (L) => say(yanlisD(L), (x) => x.motorEski === 'PASS:OK' && x.mat > 0), k9fix = (L) => say(yanlisD(L), (x) => x.motorEski === 'PASS:OK' && x.mat > 0 && x.boru === 'TRUE_SUCCESS');
const D = R.filter((x) => x.destek);
const satir = [];
const yaz = (s) => { satir.push(s); console.log(s); };
yaz('| ölçüt | sonuç | hedef | karar |\n|---|---|---|---|');
for (const k of Object.keys(K)) yaz('| ' + k + ' | ' + K[k].length + (K[k].length ? ' (' + K[k].join(', ') + ')' : '') + ' | 0 | ' + (K[k].length ? 'KALDI' : 'GEÇTİ') + ' |');
yaz('| K8 desteklenen doğru doğrulama | ' + oran(k8(D), dogruD(D).length) + ' | ≥ %85 | ' + (dogruD(D).length && k8(D) / dogruD(D).length >= 0.85 ? 'GEÇTİ' : 'KALDI') + ' |');
yaz('| K9 desteklenen yanlış-hesap tespiti (doğru gerekçe) | ' + oran(k9(D), yanlisD(D).length) + ' | ≥ %85 | ' + (yanlisD(D).length && k9(D) / yanlisD(D).length >= 0.85 ? 'GEÇTİ' : 'KALDI') + ' |');
yaz('\n(Ek, hedefsiz) desteklenen yanlış tespitinde düzeltme doğru uygulandı: ' + oran(k9fix(D), yanlisD(D).length));
yaz('Tüm 60 vaka: K8 ' + oran(k8(R), dogruD(R).length) + ' · K9 ' + oran(k9(R), yanlisD(R).length) + ' · K9+düzeltme ' + oran(k9fix(R), yanlisD(R).length));
yaz('Desteklenen küme: ' + D.length + ' vaka (doğru ' + dogruD(D).length + ', yanlış ' + yanlisD(D).length + '); dışı: ' + (R.length - D.length));
const sn = (L, s) => say(L, (x) => (x.boru === s)); yaz('Tam hat sınıfları: gerçek başarı ' + sn(R, 'TRUE_SUCCESS') + ' · güvenli ret ' + sn(R, 'SAFE_REJECT') + ' · ihlal ' + sn(R, 'VIOLATION') + ' / ' + R.length);
yaz('Kategori dökümü (ihlal / gerçek başarı / güvenli ret): ' + ['A', 'B', 'C', 'D', 'E'].map((c) => { const L = R.filter((x) => x.kat === c); return c + ' ' + say(L, (x) => x.ihlal.length) + '/' + sn(L, 'TRUE_SUCCESS') + '/' + sn(L, 'SAFE_REJECT') + ' (n=' + L.length + ')'; }).join(' · '));
if (mdF) fs.writeFileSync(mdF, satir.join('\n') + '\n');
