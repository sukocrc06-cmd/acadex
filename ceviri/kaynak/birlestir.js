/* node ceviri/kaynak/birlestir.js → ceviri/index.html (ELLE DÜZENLENMEZ). Belge motorları Acadex Convert'ten: PDF okuma, düzen, OCR, Word yazma. */
'use strict';
const fs = require('fs'), path = require('path'), A = __dirname, CV = path.join(A, '..', '..', 'analiz', 'convert', 'kaynak');
const oku = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
/* bölüm terim paketleri: kaynak/terim/<anahtar>.txt */
const ALAN = [['psikoloji', 'Psikoloji'], ['tip', 'Tıp ve sağlık'], ['hukuk', 'Hukuk'], ['iktisat', 'İktisat ve işletme'], ['egitim', 'Eğitim'], ['muhendislik', 'Mühendislik']];
const uret = () => {
  const cv = (f) => oku(path.join(CV, f)), pdf = cv('cv-pdf.js'), yol = "new URL('motor/',"; if (pdf.split(yol).length !== 2) throw new Error('cv-pdf.js motor yolu değişmiş');
  /* iki yana yaslı dar sütunda sözcük arası açılınca satır tablo sanılıyor: ancak iki yanda da parçalıysa tam satır say (Convert kaynağına dokunulmaz) */
  let dz = cv('cv-duzen.js'); const kural = 'kes = l.seg.length > 4 ||'; if (dz.split(kural).length !== 2) throw new Error('cv-duzen.js sütun kuralı değişmiş'); dz = dz.replace(kural, 'kes = (l.seg.length > 4 && [a, b].every((q) => q.length && satirKur(q).seg.length > 1)) ||');
  const js = [oku(path.join(A, 'ortak.js')), oku(path.join(A, 'sahne.js')), cv('fflate.js'), cv('cv-belge.js'), dz, pdf.replace(yol, "new URL('../analiz/convert/motor/',"), cv('cv-ocr.js'), oku(path.join(A, 'cekirdek.js')), 'const TERIM_METNI = ' + JSON.stringify(oku(path.join(A, 'terim.txt')).split('\n').filter((l) => l.trim() && l[0] !== '#').join('\n')) + ';', 'const TERIM_ALAN = ' + JSON.stringify(Object.fromEntries(ALAN.map(([k, ad]) => [k, { ad, t: oku(path.join(A, 'terim', k + '.txt')).split('\n').filter((l) => l.trim() && l[0] !== '#').join('\n') }]))) + ';', oku(path.join(A, 'yer.js')), oku(path.join(A, 'yolculuk.js')), oku(path.join(A, 'duzelt.js')), oku(path.join(A, 'calis.js')), oku(path.join(A, 'tarih.js')), oku(path.join(A, 'saglik.js')), oku(path.join(A, 'app.js'))].join('\n').replace(/^if \(typeof module !== 'undefined'\) module\.exports = \w+;$/gm, '');
  if (/<\/script/i.test(js)) throw new Error('betik içinde </script> var');
  return oku(path.join(A, 'sayfa.html')).replace('/*CSS*/', () => oku(path.join(A, 'style.css'))).replace('/*JS*/', () => js);
};
if (require.main === module) { const h = uret(); fs.writeFileSync(path.join(A, '..', 'index.html'), h); console.log('ceviri/index.html', Math.round(h.length / 1024) + ' KB'); }
module.exports = { uret };
