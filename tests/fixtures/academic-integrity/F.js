'use strict';
/* NOT: f01/f03/f05/f06/f07 'dogru' alanları ilk yazımda hatalıydı (slayttaki değeri / yanlış toplamı yazmışım); ürün çıktısı görüldükten sonra elle hesaplanarak düzeltildi (dev kümesi, mühürlü değil). Düzeltme ürün davranışını değiştirmez. */
/* F için UYGULAMA SONRASI doğrulama (mühürlü kabul kümesi DEĞİL). Referans değerler elle doğrulandı (aşağıdaki dogru alanı). */
const S = (id, lang, kat, beklenen, dogru, ...lines) => ({ id, lang, kat, beklenen, dogru, slides: [{ lay: 'list', els: [{ type: 'h', text: 'Deck ' + id, id: 'h1' }, { type: 'ul', id: 'u1', text: lines.join('\n') }] }] });
const T = (id, lang, kat, beklenen, dogru, headers, rows) => ({ id, lang, kat, beklenen, dogru, slides: [{ lay: 'list', els: [{ type: 'h', text: 'Deck ' + id, id: 'h1' }, { type: 'table', id: 't1', table: { headers, rows } }] }] });
module.exports = [
  S('f01', 'en', 'toplam', 'bulgu', 125000, 'Budget lines: marketing = $55,000; research = $40,000; support = $30,000.', 'The three lines sum to $135,000.'),
  S('f02', 'tr', 'toplam', 'bulgu', 118000, 'Giderler: kira = 60.000 TL; personel = 38.000 TL; enerji = 20.000 TL.', 'Toplam gider, kira, personel ve enerji toplamı olup 128.000 TL’dir.'),
  S('f03', 'en', 'fark', 'bulgu', 80000, 'Income = $210,000; expenses = $130,000.', 'Net income (income minus expenses) is $90,000.'),
  S('f04', 'tr', 'ortalama', 'bulgu', 40, 'Sınav notları 30, 40 ve 50 olduğundan ortalama 45’tir.'),
  T('f05', 'en', 'tablo', 'bulgu', 301, ['Region', 'Orders'], [['North', '120'], ['South', '95'], ['East', '86'], ['Total', '300']]),
  S('f06', 'tr', 'yuzde-payi', 'bulgu', 60000, 'Toplam kredi = 200.000 TL; bunun %30’u, yani 80.000 TL konut kredisidir.'),
  S('f07', 'en', 'yuzde-toplam', 'bulgu', 105, 'Shares: Plan A = 50%; Plan B = 30%; Plan C = 25%.', 'Together these plans account for the entire customer base, a total of 100%.'),
  S('f08', 'en', 'acik-esitlik', 'bulgu', 36500, 'Total cost = 12,000 + 15,500 + 9,000 = 38,500'),
  S('f09', 'en', 'toplam-dogru', 'temiz', 0, 'Budget lines: marketing = $55,000; research = $40,000; support = $30,000.', 'The three lines sum to $125,000.'),
  S('f10', 'tr', 'fark-dogru', 'temiz', 0, 'Gelir = 300.000 TL; gider = 210.000 TL.', 'Net sonuç, gelirden gider çıkarıldığında 90.000 TL olur.'),
  S('f11', 'en', 'ortalama-dogru', 'temiz', 0, 'Scores were 70, 80 and 90, so the average is 80.'),
  S('f12', 'en', 'belirsiz', 'temiz', 0, 'Margins were 30% in Q1 and 34% in Q2, improving by about 4 points.'),
  T('f13', 'tr', 'tablo-dogru', 'temiz', 0, ['Birim', 'Adet'], [['A', '40'], ['B', '35'], ['C', '25'], ['Toplam', '100']]),
  S('f14', 'en', 'alt-toplam', 'temiz', 0, 'Items: tools = 20; software = 15; training = 5.', 'Tools and software together cost 35, and everything costs 40.'),
];
