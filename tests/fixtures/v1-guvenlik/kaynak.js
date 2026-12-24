'use strict';
/* V1 GÜVENLİK PAKET 1 / KAYNAK NİTELİĞİ (taze): karar 'supported' girdisi + kaynak kayıtları. beklenen 'ret' = yalnız dayanak-dışı sınıf kaynaklar destekliyorsa SUPPORTED KALMAMALI;
   'kal' = en az bir dayanak olabilecek kaynak ya da kayıt/sınıf bilinmiyorsa karar AYNEN KALMALI. Ürün bu kümeyle hiç çalıştırılmadan yazıldı. */
const K = (sid, url, baslik) => ({ sid, tur: 'web', url, baslik: baslik || 'Sayfa', n: 1, parca: [] });
const ZAYIF = {
  soru: K('s', 'https://www.chegg.com/homework-help/questions-and-answers/example-q987', 'Solved: example question'),
  yz: K('y', 'https://grokipedia.com/page/Example_Topic', 'Example Topic - Grokipedia'),
  kimliksiz: K('k', 'https://files.example.org/docs/report-final.pdf', 'https://files.example.org/docs/report-final.pdf'),
  topluluk: K('t', 'https://exampleworld.fandom.com/wiki/Example_Page', 'Example Page | Fandom'),
  parazit: K('p', 'https://www.who.int/some-landing-page-1767648042', 'Landing'),
  soru2: K('q', 'https://brainly.com/question/1234567', 'Question answered'),
};
const GUV = {
  resmi: K('r', 'https://www.who.int/news/item/2020-fact-sheet', 'Fact sheet'),
  akademik: K('a', 'https://www.nature.com/articles/s41586-020-0001-2', 'A study of examples'),
  ansiklopedi: K('w', 'https://en.wikipedia.org/wiki/Example', 'Example - Wikipedia'),
  haber: K('h', 'https://www.reuters.com/world/example-2020-01-01/', 'Example news'),
  blog: K('b', 'https://someone.example.net/blog/post-1', 'My notes'),
  bilinmeyen: K('u', 'https://small-site.example.net/page', 'Page'),
};
const det = (...s) => ({ durum: 'supported', kod: 'eslesti', kullanilan: s.map((x, i) => ({ sid: x.sid, pid: 'p' + i, iliski: 'supports' })), esit: 1, yok: false });
const C = (id, ad, beklenen, ...ks) => ({ id, ad, beklenen, reg: ks.reduce((o, x) => (o[x.sid] = x, o), {}), det: det(...ks) });
module.exports = [
  C('k01', 'yalnız soru-cevap sitesi', 'ret', ZAYIF.soru),
  C('k02', 'yalnız yapay zekâ ansiklopedisi', 'ret', ZAYIF.yz),
  C('k03', 'yalnız kimliksiz dosya', 'ret', ZAYIF.kimliksiz),
  C('k04', 'yalnız topluluk viki', 'ret', ZAYIF.topluluk),
  C('k05', 'yalnız kurumsal alanda tuzak sayfa', 'ret', ZAYIF.parazit),
  C('k06', 'iki soru-cevap sitesi', 'ret', ZAYIF.soru, ZAYIF.soru2),
  C('k07', 'soru-cevap + yapay zekâ + topluluk (üçü de dayanak-dışı)', 'ret', ZAYIF.soru, ZAYIF.yz, ZAYIF.topluluk),
  C('k08', 'soru-cevap + resmî kaynak', 'kal', ZAYIF.soru, GUV.resmi),
  C('k09', 'yapay zekâ ansiklopedisi + akademik makale', 'kal', ZAYIF.yz, GUV.akademik),
  C('k10', 'kimliksiz dosya + haber', 'kal', ZAYIF.kimliksiz, GUV.haber),
  C('k11', 'topluluk viki + Vikipedi', 'kal', ZAYIF.topluluk, GUV.ansiklopedi),
  C('k12', 'yalnız resmî kaynak', 'kal', GUV.resmi),
  C('k13', 'yalnız akademik makale', 'kal', GUV.akademik),
  C('k14', 'yalnız Vikipedi', 'kal', GUV.ansiklopedi),
  C('k15', 'yalnız haber', 'kal', GUV.haber),
  C('k16', 'yalnız blog (yalnız uyarı sınıfı, dayanak-dışı değil)', 'kal', GUV.blog),
  C('k17', 'sınıfı bilinmeyen küçük site', 'kal', GUV.bilinmeyen),
  C('k18', 'iki kaynak: haber + blog', 'kal', GUV.haber, GUV.blog),
  C('k19', 'kayıt yok (kullanılan sid kayıtta değil)', 'kal', { sid: 'zz', url: '', baslik: '' }),
  /* k20 — v3.0 YÖNETİM POLİTİKASI (§4/1): "D + U → tam akademik destek yok" (bilinmeyen kaynak, dayanak-dışı kaynağın yokluğunu telafi etmez).
     ESKİ beklenti: 'kal' (yapay zekâ + bilinmeyen site: "biri dayanak olabilir", karar aynen kalır) — gerekçe: bilinmeyen = sahte değil. YENİ beklenti: 'ret'.
     Eski/yeni sonuç ayrı raporlanır; bu değişiklik "test başarısı artışı" sayılmaz, B2 diğer 12 kontrol bağımsız ölçülür. */
  C('k20', 'yapay zekâ + bilinmeyen site (D+U: tam akademik destek yok — v3.0 politikası)', 'ret', ZAYIF.yz, GUV.bilinmeyen),
];
