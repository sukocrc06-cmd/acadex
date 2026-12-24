/* güvenlik kapanışı: vaka kümesi → gerçek Chromium senaryo dosyası (tam QA hattı için). node tests/_ms-senaryo.js <kume.json> <senaryo.json> */
const fs = require('node:fs'); const [, , kume, cikti] = process.argv; if (!kume || !cikti) { console.log('kullanım: node tests/_ms-senaryo.js <kume.json> <senaryo.json>'); process.exit(2); }
const V = JSON.parse(fs.readFileSync(kume, 'utf8')), yanlis = (v) => v.beklenen_karar === 'VERIFIED_INCORRECT';
const S = V.map((c) => { const els = [{ type: 'h', text: 'Analiz' }]; if (c.satirlar && c.satirlar.length) els.push({ type: 'ul', text: c.satirlar.join('\n') }); if (c.tablo) els.push({ type: 'table', table: { headers: c.tablo.headers, rows: c.tablo.rows } });
  const v = { ad: yanlis(c) ? 'yanlis' : (c.beklenen_karar === 'VERIFIED_CORRECT' ? 'dogru' : 'belirsiz'), dogru: !yanlis(c), slides: [{ lay: 'list', els }] }; if (yanlis(c)) v.beklenen = String(c.beklenen_sonuc && c.beklenen_sonuc.deger); if (!yanlis(c) && c.beklenen_karar !== 'VERIFIED_CORRECT') v.desteklenmez = true;
  return { id: c.id, ad: c.id, lang: c.dil, varyantlar: [v], ilgili: {}, not: '' }; });
fs.writeFileSync(cikti, JSON.stringify(S, null, 1)); console.log(S.length + ' senaryo');
