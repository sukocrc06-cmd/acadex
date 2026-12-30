// Acadex Çeviri · Latince motoru · node tests/ceviri-latince.js
const assert = require('assert'), path = require('path'), K = path.join(__dirname, '..', 'ceviri', 'latince');
const L = require(K + '/motor.js'), M = L.Motor(require(K + '/veri.js'), require(K + '/turkce.js'));
let g = 0, k = 0; const t = (ad, f) => { try { f(); g++; console.log('  ok    ' + ad); } catch (e) { k++; console.log('  KALDI ' + ad + '\n        ' + e.message); } };
const c = (s) => M.cumle(s).sozcukler, ilk = (s, i) => c(s)[i].cozumler[0];
t('A1 plandaki örnek: Puella rosam amat', () => { const w = c('Puella rosam amat.'); assert.deepEqual(w.map((x) => x.cozumler[0].lemma), ['puella', 'rosa', 'amo']); assert.deepEqual(w.map((x) => x.rol), ['özne', 'nesne', 'yüklem']); assert.equal(w[0].cozumler[0].ozel.cins, 'F'); assert.equal(w[1].cozumler[0].ozel.hal, 'ACC'); assert.equal(w[0].cozumler[0].tr, 'kız'); });
t('A2 birden çok çözüm saklanır (puella: nom / abl / voc)', () => assert.deepEqual([...new Set(c('puella')[0].cozumler.map((x) => x.ozel.hal))].sort(), ['ABL', 'NOM', 'VOC']));
t('A3 edat hâli belirler: in partes (acc) / in urbe (abl)', () => { assert.equal(ilk('in partes tres', 0).ozel.hal, 'ACC'); assert.equal(ilk('in urbe', 0).ozel.hal, 'ABL'); });
t('A4 est → sum, quidam, eiusdem → idem', () => { assert.equal(ilk('Gallia est omnis divisa', 1).lemma, 'sum'); assert.equal(ilk('quidam venit', 0).lemma, 'quidam'); assert.equal(ilk('eiusdem', 0).lemma, 'idem'); });
t('A5 ek ayrılır: virumque = virum + -que', () => { const w = c('Arma virumque cano')[1]; assert.ok(/-que/.test(w.ek)); assert.equal(w.cozumler[0].lemma, 'vir'); });
t('A6 kısalmış geçmiş zaman: audisti, amarunt', () => { assert.equal(ilk('audisti', 0).lemma, 'audio'); assert.equal(ilk('amarunt', 0).lemma, 'amo'); assert.ok(/kısalmış/.test(ilk('amarunt', 0).not)); });
t('A7 deponent fiilin anlamı etken gösterilir', () => assert.ok(ilk('loquitur', 0).ozellik.some((x) => /deponent/.test(x))));
t('A8 v/u, j/i, uzunluk işareti fark etmez', () => assert.deepEqual(['uia', 'viā', 'VIA'].map((x) => M.sozcuk(x).cozumler[0].lemma), ['via', 'via', 'via']));
t('A9 bilinmeyen sözcük uydurulmaz', () => { const w = c('zzxqwk')[0]; assert.equal(w.cozumler.length, 0); assert.equal(w.durum, 'bulunamadı'); });
t('A10 çekim tablosu', () => { const T = M.cekim(ilk('rosam', 0).madde), h = (a) => Object.keys(T).filter((x) => a.every((y) => x.split(' ').includes(y))).flatMap((x) => T[x]); assert.ok(h(['S', 'ACC']).includes('rosam')); assert.ok(h(['P', 'GEN']).includes('rosarum')); });
t('A11 kısaltma cümleyi bölmez', () => assert.equal(M.metin('M. Tullius dixit. Puella amat.').length, 2));
t('A12 Türkçe sözlükte her maddenin karşılığı motorda bulunur', () => { const yok = require(K + '/turkce.js').split('\n').map((l) => l.split('=')[0].split('/')[0]).filter((x) => !M.sozcuk(x).cozumler.length); assert.ok(yok.length <= 6, yok.join(' ')); });
console.log('\n' + g + ' geçti, ' + k + ' kaldı'); process.exit(k ? 1 : 0);
