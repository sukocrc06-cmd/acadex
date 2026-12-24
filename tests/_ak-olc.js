'use strict';
/* ACADEMIC ACCURACY ölçüm yardımcısı: ürünü KAYNAKTAN yükler (tests/_ai-olc.js), ağ yok. urun = 'yeni' (çalışma ağacı) | 'once' (AI_ONCE dizinindeki ürün kopyası).
   Her öğe {id, lang, iddia, pasajlar:[{k,t}]} → karar {durum, kod, kapsam}. Beş sınıf: S supported · P partially_supported · C contradicted · U unverified/diğer · N not_applicable. */
const path = require('path'), O = require(path.join(__dirname, '_ai-olc.js'));
const sinif = (k) => !k ? 'U' : k.durum === 'supported' ? 'S' : k.durum === 'partially_supported' ? 'P' : k.durum === 'contradicted' ? 'C' : k.durum === 'not_applicable' ? 'N' : 'U';
const karar = (I, it) => { let k; try { k = I.idKarar(it.iddia, O.sec(I, it.pasajlar)); } catch (e) { return { s: 'U', durum: 'HATA', kod: String(e && e.message || e).slice(0, 80) }; }
  return { s: sinif(k), durum: k.durum, kod: k.kod, kapsam: k.kapsam || null }; };
const kos = (urun, items) => { const I = O.fab(urun); return items.map((it) => Object.assign({ id: it.id, set: it.set, lang: it.lang, beklenen: it.beklenen, iddia: it.iddia }, karar(I, it))); };
/* karar sınıflandırması: beklenen → doğru mu (yalnız S/ret/destek/bayrak/temiz; ayrıntılı kural çağıranda) */
module.exports = { O, sinif, karar, kos };
