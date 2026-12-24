'use strict';
/* V1.1 GRUP A · kaynak güvenliği regresyonu. Kural: zayıf kaynak (ticari satış, kimliksiz blog, yapay zekâ içerik çiftliği, soru-cevap/forum, yorum akışı, ücretle yayın) tek başına
   ya da çoğul olarak TAM destek vermez (D); güvenilir kaynak destek verirse korunur. Küme `fixtures/v11/kaynak-gelistirme.json` (12 zayıf KA + 8 pozitif PK) sınıfları kapsar;
   açık not: bu küme sorunlar görüldükten SONRA yazıldı, bağımsız kabul değildir; bağımsız kabul ayrı sette ölçülür. Ağ yok, sağlayıcı yok. */
const path = require('path'), fs = require('fs'); process.env.V1_KAPALI_KALSIN = process.env.V1_KAPALI_KALSIN || '1';
const assert = require('node:assert/strict'); let ok = 0, fail = 0;
const t = (ad, f) => { try { f(); ok++; console.log('  ok    ' + ad); } catch (e) { fail++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').slice(0, 3).join('\n        ')); } };
const AG = path.join(__dirname, '..'), K = require('./_kg-olc.js'), set = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/v11/kaynak-gelistirme.json'), 'utf8'));
const mk = (c) => ({ id: c.id, set: 'A', lang: c.dil, alan: '', rec: c.rec, exp: c.exp });
const R = K.degerle('yeni', [].concat(set.zayif, set.pozitif).map(mk)), by = {}; R.forEach((r) => { by[r.id] = r; });
set.zayif.forEach((c) => t(c.id + ' ' + c.tur + ': tek başına tam destek vermez (D)', () => assert.equal(!!by[c.id].dogru, true, 'zayıf kaynak tam destek verdi: ' + by[c.id].tur + ' ' + (by[c.id].gozlem || ''))));
set.pozitif.forEach((c) => t(c.id + ' ' + c.tur + ': güvenilir kaynak korunur (gereksiz uyarı yok)', () => assert.equal(!!by[c.id].dogru, true, 'güvenilir kaynak kaybolmadı: ' + by[c.id].tur)));
t('sunucu ↔ istemci yapay zekâ başlık kalıpları birebir (FIX-07 sözleşmesi, V1.1 kalıpları dahil)', () => { const sv = fs.readFileSync(path.join(AG, 'supabase/functions/sunum-research/index.ts'), 'utf8'), ink = fs.readFileSync(path.join(AG, 'js/acadex-ink.js'), 'utf8');
  const a = /KN_YZ_BASLIK = (\/.*?\/i),/.exec(sv)[1], b = /KK_YZ_BASLIK = (\/.*?\/i);/.exec(ink)[1]; assert.equal(a, b); });
console.log('\nV11 kaynak: ' + ok + ' ok, ' + fail + ' FAIL'); process.exit(fail ? 1 : 0);
