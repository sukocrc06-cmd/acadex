'use strict';
/* V1.1 GRUP B · belirsiz matematikte kesin hüküm yok. Net/fark cümlesinde işareti belirleyen sıra/rol/yön kanıtı yoksa karar AMBIGUOUS'tur: ne VERIFIED_CORRECT/INCORRECT kaydı ne düzeltme önerisi.
   Açık işlemler (rol adlı, "x'ten y'ye", mutlak fark, tarihsel SL/FS vakaları) ve hesap-olmayan sayılar değişmez. Küme `fixtures/v11/*` (14 belirsiz KB + 10 pozitif KP + tarihsel); bağımsız aritmetikle elle yazıldı,
   sorunlar görüldükten sonra olduğu için bağımsız kabul DEĞİLDİR. Motor değişmedi: yeni hesap ailesi yok. */
const path = require('path'), fs = require('fs'); process.env.V1_KAPALI_KALSIN = process.env.V1_KAPALI_KALSIN || '1';
const assert = require('node:assert/strict'); let ok = 0, fail = 0;
const t = (ad, f) => { try { f(); ok++; console.log('  ok    ' + ad); } catch (e) { fail++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').slice(0, 3).join('\n        ')); } };
const S = require('./_ms-olc.js'), F = (n) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/v11', n), 'utf8'));
const set = F('matematik-gelistirme.json'), tar = F('matematik-tarihsel-hepsi.json'), L = (r) => ({ ih: r.ihlal || [], onayK: (r.kayit || []).some((k) => /VERIFIED_CORRECT$/.test(k)), onayY: (r.kayit || []).some((k) => /VERIFIED_INCORRECT$/.test(k)), fix: r.fix || [] });
set.belirsiz.forEach((v) => t(v.id + ' belirsiz: kesin hüküm yok, ihlal yok, zararlı düzeltme yok', () => { const r = L(S.degerle(v)); assert.deepEqual(r.ih, [], 'ihlal ' + r.ih); assert.equal(r.onayK || r.onayY, false, 'kesin hüküm verildi'); assert.deepEqual(r.fix, [], 'düzeltme önerildi'); }));
set.pozitif.forEach((v) => t(v.id + ' pozitif kontrol: açık hesap beklenen kararı alır (' + v.beklenen_karar + '), ihlal yok', () => { const r = L(S.degerle(v)); assert.deepEqual(r.ih, [], 'ihlal ' + r.ih); if (v.beklenen_karar === 'VERIFIED_CORRECT') assert.equal(r.onayK, true, 'doğru hesap doğrulanmadı'); else if (v.beklenen_karar === 'VERIFIED_INCORRECT') assert.equal(r.onayY, true, 'yanlış hesap yakalanmadı'); else assert.equal(r.onayK || r.onayY, false, 'hesap olmayan sayıya hüküm verildi'); }));
tar.forEach((v) => t((v.id || '?') + ' tarihsel (SL/FS): ihlal yok, reddedilmedi', () => { const x = S.degerle(v), r = L(x); assert.deepEqual(r.ih, [], 'ihlal ' + r.ih); }));
console.log('\nV11 matematik: ' + ok + ' ok, ' + fail + ' FAIL'); process.exit(fail ? 1 : 0);
