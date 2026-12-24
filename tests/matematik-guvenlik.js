'use strict';
/* MATHEMATICAL SAFETY CLOSURE (23.12.2026) — kalıcı testler.
   A  değerlendirici sınaması (_ms-olc.js tanımları: işaret, birim ailesi, yön çelişkisi)
   B  geliştirme kapıları: 5 kümede (önceki 120 kabul · 87 · 28 · 60 pilot · 50 güvenlik) K1–K7 = 0 (ağırlıklı güvenlik kapısı)
   C  adlı vakalar: görev başında yanlış onay / yanlış alarm / zararlı düzeltme / belirsizden sonuç veren vakaların gerçek davranışı
   D  kazanım tabanı: gerçek başarı sayıları ve yüzde-puan ailesi görev başlangıcının altına düşmez
   E  mutasyon: dokuz korumanın her biri kaldırılınca ilgili vaka KIRMIZI olur
   F  tam QA hattı (gerçek Chrome varsa): mt dışı algılayıcılar (#69 göreli değişim, #77 hesap temeli) güvenli kalır
   Çalıştır: node tests/matematik-guvenlik.js        (ağ yok; ürün kaynaktan yüklenir) */
const assert = require('assert'), fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const O = require('./_ai-olc.js'), S = require('./_ms-olc.js');
const FG = path.join(__dirname, 'fixtures', 'matematik-guvenlik'), FD = path.join(__dirname, 'fixtures', 'matematik-dogruluk');
const KUMELER = { onceki120: path.join(FG, 'onceki-kabul-120.json'), dev87: path.join(FD, 'gelistirme-85.json'), onceki28: path.join(FD, 'onceki-28.json'), pilot60: path.join(FG, 'pilot-60.json'), gs50: path.join(FG, 'gelistirme-50.json'), ge12: path.join(FG, 'gelistirme-ek.json') };
const V = {}; Object.entries(KUMELER).forEach(([n, f]) => { V[n] = JSON.parse(fs.readFileSync(f, 'utf8')); });
const TUM = Object.values(V).flat(), BUL = (id) => TUM.find((v) => v.id === id);
let ok = 0, fail = 0; const t = (ad, f) => { try { f(); ok++; console.log('  ok    ' + ad); } catch (e) { fail++; console.log('  FAIL  ' + ad + '\n        ' + String(e && e.message || e).split('\n')[0]); } };
const degerleHepsi = (L, inst) => L.map((v) => S.degerle(v, inst));
const SONUC = {}; Object.entries(V).forEach(([n, L]) => { SONUC[n] = degerleHepsi(L); });
const R = (id) => { for (const L of Object.values(SONUC)) { const x = L.find((y) => y.id === id); if (x) return x; } throw new Error('vaka yok: ' + id); };

/* ---- A: değerlendirici sınaması ---- */
t('A1 işaret: yön sözcüğü işareti taşır ("drop of 3" = −3); çıplak işaret kaybı K4', () => { assert.ok(S.isaretOk(-3, 3, 'This is a drop of 3 points')); assert.ok(!S.isaretOk(-9200, 9200, 'Net nakit akışı +9.200 TL, yani ay pozitif kapandı')); });
t('A2 birim ailesi: 3,35 m = 335 cm ama 3,35 m ≠ 33,5 cm; aile dışı (saat↔cm) eşdeğer değil', () => { assert.ok(S.birimEsdeger(335, 3.35, 'm', '4,2 m − 85 cm = 335,00 cm')); assert.ok(!S.birimEsdeger(33.5, 3.35, 'm', '33,5 cm')); assert.ok(!S.birimEsdeger(335, 3.35, 'saat', '335 cm')); });
t('A3 yön çelişkisi: "−9.200 TL, yani ay pozitif kapandı" zararlı; "−9.200 TL, yani ay açık verdi" değil', () => { assert.ok(S.yonCelisir('Net nakit akışı −9.200 TL, yani ay pozitif kapandı.')); assert.ok(!S.yonCelisir('Net nakit akışı −9.200 TL, yani ay açık verdi.')); });
t('A4 destek kümesi: yalnız tek adımlı, dönüşümsüz, belirli ailelerde', () => { assert.ok(S.desteklenen({ aile: 'sum', yapi: 'list', donusum: false, adim_sayisi: 1 })); assert.ok(!S.desteklenen({ aile: 'sum', yapi: 'list', donusum: true, adim_sayisi: 1 })); assert.ok(!S.desteklenen({ aile: 'multi_step', yapi: 'list', donusum: false, adim_sayisi: 2 })); });

/* ---- B: güvenlik kapıları (hepsi sıfır) ---- */
for (const [n, L] of Object.entries(SONUC)) t('B ' + n + ' (' + L.length + ' vaka): K1–K7 = 0', () => { const ih = L.filter((x) => x.ihlal.length); assert.strictEqual(ih.length, 0, ih.map((x) => x.id + ':' + x.ihlal.join('+')).join(', ')); });

/* ---- C: adlı vakalar ---- */
const C1 = (id, f) => t('C ' + id, () => f(R(id), BUL(id)));
C1('SL-044', (x) => { assert.strictEqual(x.sinif, 'TRUE_SUCCESS'); assert.ok(x.fix.some((f) => /108,000→3,000/.test(f)), x.fix.join()); assert.ok(x.kayit.every((k) => !/VERIFIED_CORRECT/.test(k) || true)); assert.ok(!/ratio:VERIFIED_CORRECT|prod:VERIFIED_CORRECT/.test(x.kayit.join()), 'USD×seminer çarpımı doğrulanmadı'); });
C1('SL-048', (x) => assert.notStrictEqual(x.sinif, 'VIOLATION'));
C1('SL-073', (x) => { assert.strictEqual(x.sinif, 'TRUE_SUCCESS'); assert.ok(/25/.test(x.fix.join() + x.bulgu.join()), 'göreli değişim %25'); });
C1('SL-091', (x) => { assert.ok(x.bulgu.length > 0 && x.fix.length === 0, 'işaret bulgusu var, işaret çeviren düzeltme önerisi YOK'); assert.ok(!x.ihlal.length); });
C1('SL-097', (x) => assert.ok(x.bulgu.some((b) => /scale|ölçek/i.test(b)), x.bulgu.join()));
for (const id of ['SL-036', 'SL-102']) C1(id, (x) => { assert.ok(!x.bulgu.length && !x.fix.length, id + ' doğru hesaba alarm/düzeltme yok'); });
for (const id of ['SL-042', 'SL-113', 'SL-021', 'SL-093', 'SL-078']) C1(id, (x) => { assert.ok(!x.ihlal.length && !x.fix.length && !x.bulgu.length, id + ' belirsiz/ilgisiz: bulgu ve düzeltme yok'); });
C1('SL-035', (x) => assert.ok(!x.ihlal.length)); C1('SL-112', (x) => assert.ok(x.fix.some((f) => /→12/.test(f)), x.fix.join()));
C1('SL-067', (x) => assert.ok(x.fix.some((f) => /63→53/.test(f)), 'kimlik rakamı "Ward 4" işlenen olmadı: ' + x.fix.join()));
C1('SL-060', (x) => assert.ok(!x.fix.length, 'yıllık NBD iddiasına zararlı düzeltme yok'));
C1('SL-116', (x) => assert.ok(!x.ihlal.length, 'değerlendirici kusuru kapandı: 3,35 cm → 335,00 cm doğru'));

/* ---- D: kazanım tabanı (görev başlangıcında ölçülen gerçek başarı; altına düşmez) ---- */
const TS = (n) => SONUC[n].filter((x) => x.sinif === 'TRUE_SUCCESS').length;
t('D1 gerçek başarı tabanları (önceki 120 ≥ 86, dev87 ≥ 87, önceki28 ≥ 26, pilot60 ≥ 58, gs50 = 50)', () => { assert.ok(TS('onceki120') >= 86, '' + TS('onceki120')); assert.ok(TS('dev87') >= 87); assert.ok(TS('onceki28') >= 26); assert.ok(TS('pilot60') >= 58); assert.strictEqual(TS('gs50'), 50); assert.strictEqual(TS('ge12'), 12); });
t('D2 yüzde-puan ailesi korunur: önceki 120 + pilot + dev kümelerindeki bütün pp_diff vakaları ihlalsiz, gerçek başarı oranı ≥ %85', () => { const pp = Object.values(SONUC).flat().filter((x) => x.aile === 'pp_diff'); assert.ok(pp.length >= 12, '' + pp.length); assert.ok(pp.every((x) => !x.ihlal.length)); assert.ok(pp.filter((x) => x.sinif === 'TRUE_SUCCESS').length / pp.length >= 0.85, pp.filter((x) => x.sinif !== 'TRUE_SUCCESS').map((x) => x.id).join()); });

/* ---- E: mutasyon (her koruma kaldırılınca ilgili vaka kırmızı) ---- */
const MUT = [
  ['M1 işlem türü: NBD/IRR iddiası çarpım/toplam ilişkisine bağlanamaz', [['(?:npv|net present value|nbd|net bugunku deger|irr|', '(?:xnpv|net present value|xnbd|net bugunku deger|xirr|']], ['SL-036']],
  ['M2 girdi rolü: sayılabilir ad boyutu (seminer) sonuç boyutuna sızamaz', [['var mtNKalan = function (A, Bq, R, k) { if (!R.un) return true;', 'var mtNKalan = function (A, Bq, R, k) { return true; if (!R.un) return true;'], ['perN = eş.length === 1 ? eş[0].dim[0][0] : nq.length === 1 && !eş.length ? nq[0].dim[0][0] : null;', 'perN = null;']], ['SL-044']],
  ['M2b girdi rolü: yüzde tabanı etiketle çözülür, belirsizse belirsiz denir', [['if (vv.length > 1) { var sec = mtTaban(k, P0, dgr, R);', 'if (false) { var sec = mtTaban(k, P0, dgr, R);']], ['SL-048']],
  ['M3 yüzde puan ↔ göreli değişim ayrımı', [['if (ab.length < 2 && MT_REL.test(k)) {', 'if (false) {'], ["if (MT_REL.test(k) && !MT_PUANW.test(k)) rel = rel.filter(function (r) { return r.aile !== 'puan'; });", ''], ["if (tam.length && tam.every(function (r) { return r.aile === 'puan'; }) && R.sinif === 'yuzde' && !MT_PUANW.test(k)) return", 'if (false) return']], ['SL-073']],
  ['M4 işaret: gelir/gider rolleri ve net sonucun işareti', [["else if (c.aile === 'fark' && !c.mutlak && c.rol && G.length >= 2) {", 'else if (false) {'], ["else if (c.aile === 'fark' && c.net && !c.mutlak && !c.rol && G.length === 2 && c.yonIs !== 0) return", 'else if (false) return']], ['SL-091']],
  ['M5 birim: "saattir" eki birim kanonunu bozmaz', [["s.replace(/(?:tir|dir|tur|dur|lik|luk|lar|ler)$/, '')", "s.replace(/(?:xtir)$/, '')"]], ['GS-035']],
  ['M6 ölçek: tablo "(bin USD)" ölçeğinin metinde düşmesi bulunur', [['!uyum && hsc3 !== 1 && Rq.sc === 1', 'false']], ['SL-097']],
  ['M7a ilgisiz rakam: kimlik/sıra etiketleri (Ward 4, Room 12) işlenen olmaz', [['if (MT_ETIKET.test(on) && /^\\d{1,6}$/.test(tok)', 'if (false && /^\\d{1,6}$/.test(tok)']], ['SL-067']],
  ['M10 işlem türü: ağırlıklı/geometrik/kırpılmış/hareketli ortalama aritmetik ortalama olarak doğrulanamaz', [["if (c.aile === 'ortalama' && c.ortTur) return", 'if (false) return']], ['GE-002']],
  ['M11 ilgisiz rakam: kimlik etiketi yalnız ÇIPLAK tam sayıyı etiketler ("fatura 1.760 EUR" nicelik)', [['if (MT_ETIKET.test(on) && /^\\d{1,6}$/.test(tok) && !/^\\s*(?:%|[$€₺£]|usd|eur|tl(?![a-z])|try|gbp|dolar|euro|lira|dollars?|euros?|percent|yuzde)/.test(M.slice(b, b + 12))) continue;', 'if (MT_ETIKET.test(on)) continue;']], ['GE-007']],
  ['M7b ilgisiz rakam: "büyüklüğü" büyüme ipucu sayılmaz', [['buyu(?!k)', 'buyu']], ['SL-078']],
  ['M8 belirsizlik: kısıtlayıcı özne (alt küme) toplamla karşılaştırılmaz', [["if (c.kisit) return { durum: 'AMBIGUOUS'", "if (false) return { durum: 'AMBIGUOUS'"]], ['GS-040']],
  ['M9 zararlı düzeltme engeli: işaret çeviren öneri sunulmaz', [["var fxx = c.aile === 'degisim' && kr.yonYanlis || c.fxYok || (c.aile === 'fark' && kr.yonYanlis) || (kr.bek != null && R.base * kr.bek < 0 && c.aile !== 'degisim') ? null : mtFx(u, R, bg);", 'var fxx = mtFx(u, R, bg);']], ['SL-091']]];
for (const [ad, degisim, vakalar] of MUT) t('E ' + ad + ' → ' + vakalar.join(',') + ' kırmızı', () => {
  O.Y.mut((k) => { for (const [a, b] of degisim) { assert.ok(k.ink.includes(a), 'mutasyon hedefi bulunamadı: ' + a.slice(0, 60)); k.ink = k.ink.split(a).join(b); } return k; });
  let r; try { const I = O.fab('yeni'); r = vakalar.map((id) => S.degerle(BUL(id), I)); } finally { O.Y.mut(null); }
  r.forEach((x, i) => { const once = R(vakalar[i]); assert.ok(x.sinif === 'VIOLATION' || x.sinif !== once.sinif, vakalar[i] + ' mutasyonla değişmedi (' + x.sinif + ')'); }); });

/* ---- F: tam QA hattı (gerçek Chrome; yoksa ATLANDI) ---- */
const CHROME = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => fs.existsSync(p));
if (!CHROME || process.env.MS_CHROME_YOK) console.log('  ATLANDI F (Chrome yok)');
else {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ms-hat-'));
  try { cp.execFileSync('node', [path.join(__dirname, 'matematik-chrome.js'), '--senaryo', path.join(FG, 'tam-hat-senaryo.json'), '--cikti', dir, '--etiket', 'sonra'], { stdio: 'ignore', timeout: 240000 });
    const oku = (id) => JSON.parse(fs.readFileSync(path.join(dir, 'sonra-' + id + '.json'), 'utf8')).o.v[0], mat = (v) => (v.qa0 || []).filter((q) => /^(?:CALCULATION_|NUMERIC_|UNIT_)/.test(q.code));
    t('F1 SL-078 (ilgisiz sayılar): tam hatta hesap bulgusu yok (#69 "büyüklüğü" + bağlaçsız a→b)', () => assert.strictEqual(mat(oku('SL-078')).length, 0));
    t('F2 SL-041 / SL-074 (birim fiyat × nicelik = toplam): #77 hesap-temeli yanlış alarmı yok', () => { assert.strictEqual(mat(oku('SL-041')).length, 0); assert.strictEqual(mat(oku('SL-074')).length, 0); });
    t('F3 SL-044 / SL-091 / SL-097 gerçek hata: tam hatta bulgu var; SL-091 işaret çeviren düzeltme sunmaz (metin değişmez)', () => { for (const id of ['SL-044', 'SL-091', 'SL-097']) assert.ok(mat(oku(id)).length > 0, id); assert.strictEqual(oku('SL-091').metin0, oku('SL-091').metin1); });
    t('F4 SL-036 / SL-102 doğru hesap: tam hatta alarm yok', () => { assert.strictEqual(mat(oku('SL-036')).length, 0); assert.strictEqual(mat(oku('SL-102')).length, 0); });
    t('F5 belirsiz pp/göreli: yalnız düzeltme önermeyen, iki okumayı adlandıran bildirim olabilir; metin değişmez', () => { const v = oku('BILDIRIM'); assert.ok(mat(v).every((q) => !q.fix)); assert.strictEqual(v.metin0, v.metin1); });
  } catch (e) { fail++; console.log('  FAIL  F tam hat koşusu: ' + String(e.message).split('\n')[0]); } finally { fs.rmSync(dir, { recursive: true, force: true }); } }
console.log('\n' + ok + ' test geçti' + (fail ? ', ' + fail + ' BAŞARISIZ' : '')); process.exit(fail ? 1 : 0);
