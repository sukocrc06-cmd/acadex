'use strict';
/* Section coverage geliştirme kümesi yardımcıları: vaka biçimi tests/_sc-olc.js başlığındadır. Geliştirme kümesi mühürlü kabul kümesinden AYRIDIR. */
const D = (baslik, maddeler, ek) => Object.assign({ baslik, maddeler: String(maddeler || '').split(' | ').filter(Boolean) }, ek || {});
const R = (gereksinim, span, tur, karar, siddet, gerekce) => ({ gereksinim, span, tur, karar, siddet: siddet || (karar === 'MISSING' ? 'P0' : karar === 'PARTIAL' || karar === 'UNCERTAIN' ? 'P1' : 'yok'), gerekce: gerekce || '' });
const C = (id, kategori, aile, dil, konu, talimat, deste, beklenen) => ({ id, kategori, aile, dil, istek: { konu, talimat, slayt: 10 }, deste, beklenen });
module.exports = { D, R, C };
