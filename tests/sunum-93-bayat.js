/* #93 T4 — BAYAT DENETİM · SAYIM TUTARLILIĞI · KULLANICIYA GÖRÜNEN ÖZET (07.12.2026)

   NEDEN VAR: canlı v92'de (a) "Acadia teslimden önce şunları düzeltti" listesi aynı sayfada basılan SONRAKİ destede de görünüyordu (önceki destenin
   satırları, eski asetat numaralarıyla, yinelenerek); (b) gövdesi yeniden yazılan destede puan ve sorun etiketleri "güncel" kalıyordu (deckKey yalnız
   başlık + not uzunluğu), hesaptan açılan bayat puan yeniden "taze" damgalanıyordu; (c) yayın kapısı önbelleği görsel denetim sonucunu görmüyordu;
   (d) plan/vaat/guvW çizilmediği hâlde görsel anahtarı bayatlatıyor, vaat/guvW desteyle saklanmıyordu; (e) son QA sonrası adım süzülmeden planlıyor,
   boş nota kendiliğinden koç notu yazıyordu; (f) özet, gelişmiş liste ve sonuç kartı aynı deste durumunu üç ayrı birimle sayıyordu; (g) elle
   düzenlemeden ve geri al/yinele'den sonra rozet ve pencere eski sonucu gösteriyordu; (h) metinde artık olmayan satırın uyarısı (hayalet) asetatı
   "uyarılı" saydırıyordu; (i) kaynakça notu izleyiciye iç işaret dili ("doğrulanmadı diye işaretli") söyletiyordu.

   NE SINAR (taklit olan yalnız sağlayıcı yanıtıdır; plan, uygulama, denetim, pencere, PDF kutusu ve PPTX gerçek uygulama yoludur):
     A bölümü — kaynak dilimleri (ağ/tarayıcı yok): gövdeye duyarlı tazelik + mutasyon, kapiAlan temizliği, D02 tarayıcısının kendi sınaması,
                yeni görünür metinlerin EN karşılıkları, iç işaret dilinin metin sabitlerinde kalmadığı.
     P bölümü — GERÇEK Chrome, #93 fixture'ları (Rönesans → Güneş → Medical AYNI sayfada, gerçek üretim hattı): desteler arası sızıntı, D02 (asetat +
                not + PDF kutusu + gerçek PPTX ZIP), C12 (geri al/yinele sonrası pencere), sayım tutarlılığı, D04 (gündem + kapak notu başlığı izler).
     Q bölümü — GERÇEK Chrome, sentetik deste (gerçek pencere, gerçek tıklama): C10, C11, C12b, kapı önbelleği, görsel anahtarı, son QA süzgeci,
                hayalet uyarı, elle düzenleme sonrası rozet; hepsinin mutasyonu (M2).
     K bölümü — GERÇEK Chrome, üç temiz profil + durumlu sahte hesap: puan tazeliği ve vaat/guvW hesaba gidip geri gelir; bayat puan bayat açılır.

   NE SINAMAZ: canlı Gemini/Groq/Tavily çağrısı YOK; taklit model yalnız uzun maddeyi yan cümle sınırından keser (öneri kalitesi ölçülmez, taklit
   başarı canlı başarı değildir). Fixture başarısı gerçek üretim başarısı değildir. PDF için Chrome'un yazdırma çıktısı değil yazdırma KUTUSUNUN
   metni okunur. Chrome yoksa P/Q/K bölümleri, pptxgenjs paketi yoksa D02'nin PPTX kısmı ATLANDI yazar ve GEÇTİ sayılmaz. */
/* RELEASE SCOPE FREEZE: bu dosya DONMUŞ modelli dalı sınar (asetat_uret / toplu_onar / icerik_onar / sohbet_duzenle). Sürümde `ACADIA_SURUM_KAPSAMI.model = false` iken bu dal kapalıdır; dal silinmedi, kapı açılınca (window.ACADIA_MODEL_ACIK) aynen çalışır — bu test o geri açılabilirliği kanıtlar. Kapalı davranışı `tests/surum-kapsami.js` sınar. */
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';

const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { pathToFileURL } = require('url');
const { makeRunner } = require('./_ts-extract.js');
const { TESLIM } = require('./_teslim-guncel.js');      /* #96-E2E: güncel sunucunun sürüm/derleme/teslim kapısı */
const { test, summary } = makeRunner();
const { CHROME, read, duzenek, yeniSunucu } = require('./_capraz-duzenek.js');

const ink = read('js/acadex-ink.js');
const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const satir = (ad) => { const m = ink.match(new RegExp('\\n  var ' + ad + ' = [^\\n]+')); assert.ok(m, 'bulunamadı: ' + ad); return m[0]; };
const cut = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return s.slice(i, j); };
const unzip = (buf) => {
  const out = {}; let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; assert.ok(e >= 0, 'ZIP sonu yok');
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) {
    const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), fl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), kl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const ad = buf.toString('utf8', p + 46, p + 46 + fl), lf = buf.readUInt16LE(lo + 26), lx = buf.readUInt16LE(lo + 28), d = buf.subarray(lo + 30 + lf + lx, lo + 30 + lf + lx + cs);
    out[ad] = m === 8 ? zlib.inflateRawSync(d) : Buffer.from(d); p += 46 + fl + xl + kl;
  }
  return out;
};
const xmlMetin = (b) => (b.toString('utf8').match(/<a:t>[^<]*<\/a:t>/g) || []).map((t) => t.slice(5, -6)).join(' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");

/* ================= D02 TARAYICISI =================
   İÇ (izleyiciye/sunucuya görünmemeli): denetim kodu (BÜYÜK_HARF_ALTÇİZGİ), "(sarı)"/"(yellow)" işaret adı, "doğrulanmadı diye işaretli" /
   "marked as unverified" motor dili, cümle ORTASINDA "Ayrıntı:"/"Detail:" (nota taşınan kuyruk cümleye yapışmış), "sözcük…," biçiminde kesik kök.
   MEŞRU (sunucu metni): "— Koç notu —" bloğu, cümle/satır BAŞINDA "Ayrıntı:"/"Detail:", tırnak içindeki örnek soru, görünür "örnek/varsayımsal
   değer" etiketi, kısaltmalar (PPV, GES), yıl ve birimler. */
const icIz = (metin) => {
  const t = String(metin || ''), out = [];
  (t.match(/(?<![\p{L}\p{N}_])[A-Z][A-Z0-9]{1,}(?:_[A-Z0-9]+)+(?![\p{L}\p{N}_])/gu) || []).forEach((k) => out.push('kod:' + k));
  if (/\((?:sarı|yellow)\)/i.test(t)) out.push('isaret:sarı');
  if (/doğrulanmadı diye işaretli|marked as unverified/i.test(t)) out.push('motor:doğrulanmadı diye işaretli');
  const re = /(Ayrıntı|Detail):/g; let m;
  while ((m = re.exec(t))) { const once = t.slice(0, m.index).replace(/[ \t]+$/, ''), c = once.slice(-1); if (once && !/[.!?…:\n”"’')\]—–-]/.test(c)) out.push('ayrinti-ortada:' + t.slice(Math.max(0, m.index - 24), m.index + 12).replace(/\s+/g, ' ')); }
  (t.match(/\p{L}{2,}…\s*[,;]/gu) || []).forEach((k) => out.push('kesik:' + k));
  return out;
};

/* ================= A: kaynak dilimleri ================= */
const kyHash = new Function(satir('kyHash') + '; return kyHash;')();
const TAZE = (src) => new Function('kyHash', 'var arr = function (x) { return Array.isArray(x) ? x : []; }, titleOf = function (s) { var h = arr(s.els).filter(function (e) { return e.type === "h"; })[0]; return h ? h.text : ""; };\n' +
  cut(src, '\n  var deckKey = function (d) {', '\n  /* #93 §B2 GÖVDEYE') + cut(src, '\n  var kaliteGovde = function (d) {', '\n  /* #93 §B7') + '\n return { deckKey: deckKey, kaliteGovde: kaliteGovde, kaliteAnahtar: kaliteAnahtar, kaliteTaze: kaliteTaze };')(kyHash);
const minik = () => ({ slides: [{ id: 'a', lay: 'cover', notes: 'Açılış notu.', els: [{ id: 'a1', type: 'h', text: 'Kent ulaşımı' }] },
  { id: 'b', lay: 'list', notes: 'İkinci not burada.', els: [{ id: 'b1', type: 'h', text: 'Filo' }, { id: 'b2', type: 'ul', text: 'Otobüsler yenilendi\nMetro hattı uzadı' }, { id: 'b3', type: 't', text: 'gizli', muted: true }] }] });

test('A1 gövdeye duyarlı tazelik: aynı boyda gövde ya da not değişikliği puanı bayatlatır (deckKey aynı kalır); kimlik/konum/susturulmuş öğe girmez; geri dönen metin yine tazedir; karmasız eski anahtar eskisi gibi davranır; anahtarsız puan taze sayılmaz', () => {
  const T = TAZE(ink), d = minik(); d.qualityKey = T.kaliteAnahtar(d); assert.equal(T.kaliteTaze(d), true);
  assert.match(d.qualityKey, /#[0-9a-z]+$/i, 'anahtar = deckKey + # + karma'); assert.ok(d.qualityKey.indexOf('Otobüs') < 0, 'gövde metni anahtara açık yazılmaz');
  const k0 = T.deckKey(d), e = d.slides[1].els[1], t0 = e.text;
  e.text = 'Otobüsler eskitildi\nMetro hattı uzadı'; assert.equal(e.text.length, t0.length); assert.equal(T.deckKey(d), k0, 'deckKey gövdeyi görmez (kök neden)'); assert.equal(T.kaliteTaze(d), false, 'gövde değişti → bayat');
  e.text = t0; assert.equal(T.kaliteTaze(d), true, 'ölçülen metne dönünce yine taze');
  const n0 = d.slides[1].notes; d.slides[1].notes = n0.split('').reverse().join(''); assert.equal(T.deckKey(d), k0); assert.equal(T.kaliteTaze(d), false, 'aynı boyda not → bayat'); d.slides[1].notes = n0;
  d.slides[1].id = 'başka'; e.id = 'x9'; e.x = 400; e.size = 31; d.slides[1].els[2].text = 'başka gizli'; assert.equal(T.kaliteTaze(d), true, 'kimlik, konum, punto ve susturulmuş öğe ölçüme girmez');
  d.qualityKey = T.deckKey(d); assert.equal(T.kaliteTaze(d), true, 'karmasız eski anahtar: yalnız deckKey ile'); e.text = 'tamamen başka'; assert.equal(T.kaliteTaze(d), true, 'eski kayıt gövdeyi bilmez (yeniden ölçülünce yeni anahtarı alır)');
  d.qualityKey = ''; assert.equal(T.kaliteTaze(d), false); d.qualityKey = 'bayat#abc'; assert.equal(T.kaliteTaze(d), false, 'hesaptan bayat gelen puan');
  /* mutasyon: gövde karması atılırsa aynı boydaki yeniden yazım yine "taze" görünür */
  const M = TAZE(degis(ink, "return k === a || k === a + '#' + kaliteGovde(d); };", "return k === a || k.indexOf(a + '#') === 0; };")), d2 = minik(); d2.qualityKey = M.kaliteAnahtar(d2);
  d2.slides[1].els[1].text = 'Otobüsler eskitildi\nMetro hattı uzadı'; assert.equal(M.kaliteTaze(d2), true, 'mutasyon: bayat puan taze görünür (test ısırıyor)');
});
test('A2 kapiAlan: vaat ve güvenlik uyarısı kayda yalnız temiz biçimde girer (2–10 arası sayı; ≤ 8 satır; yer not|tablo; metin ≤ 300, neden ≤ 90; fazladan alan yok); çizilmeyen alanlar görsel anahtarında yok', () => {
  const kapiAlan = new Function(cut(ink, '\n  var kapiAlan = function (s) {', '\n  var kaliciJSON') + '\n return kapiAlan;')();
  assert.deepEqual(kapiAlan(null), {}); assert.deepEqual(kapiAlan({ vaat: { istenen: 99 }, guvW: 'x' }), {}); assert.deepEqual(kapiAlan({ vaat: { istenen: 4, sizinti: 'metin' } }), { vaat: { istenen: 4 } });
  const g = kapiAlan({ guvW: Array.from({ length: 12 }, (_, i) => ({ yer: i === 1 ? 'tablo' : i === 2 ? 'başka' : 'not', metin: 'm'.repeat(500), why: 'w'.repeat(200), ek: 1 })) }).guvW;
  assert.ok(g.length <= 8 && g.length >= 1); g.forEach((x) => { assert.deepEqual(Object.keys(x).sort(), ['metin', 'why', 'yer']); assert.ok(x.yer === 'not' || x.yer === 'tablo'); assert.ok(x.metin.length <= 300 && x.why.length <= 90); });
  assert.match(ink, /var GA_CIZILMEZ = \{ notes: 1, iddia: 1, warn: 1, why: 1, gorsel: 1, imgq: 1, gundem: 1, plan: 1, vaat: 1, guvW: 1 \};/);
  assert.match(ink, /typeof kapiAlan === 'function' \? kapiAlan\(sl\) : \{\}/, 'hesaba giden asetat içeriğinde'); assert.match(ink, /if \(typeof kapiAlan === 'function'\) Object\.assign\(rs, kapiAlan\(ct\)\);/, 'hesaptan açılışta');
});
test('A3 D02 tarayıcısı: iç işareti yakalar, meşru sunucu metnini yakalamaz (tarayıcının kendi sınaması)', () => {
  ['Bu satır UNVERIFIED_NUMBERS bulgusu taşıyor.', 'CITATION_MISMATCH', 'Rakamı (sarı) söylerken dikkat et.', 'Doğrulanmadı diye işaretli rakamı kaynak göstererek söyleme.', 'Figures marked as unverified should be skipped.',
    'Ekip her hafta toplanır Ayrıntı: kararlar panoya yazılır.', 'The team meets weekly, Detail: decisions go on the board.', 'Kısaca: depolama…, şebeke…, maliyet….'].forEach((t) => assert.ok(icIz(t).length, 'yakalanmalı: ' + t));
  ['Kısa cümle. Ayrıntı: kararlar panoya yazılır.', 'Ayrıntı: ilk satırda.', '— Koç notu —\nGeçiş: önceki asetattan buraya bağla.', 'PPV = (TP) ÷ (TP + FP); GES kapasitesi 500 MWh [3]', 'Ask: “the question I hear most often is…”',
    'Atıf numarası taşımayan bir değeri kaynaklı gibi sunma.', 'Notes:\nDetail: the second half of the sentence.', 'SARS-CoV-2 ve COVID-19; ISO 9001'].forEach((t) => assert.deepEqual(icIz(t), [], 'meşru: ' + t));
});
test('A4 görünür metin: iç işaret dili metin sabitlerinde kalmadı; yeni görünür metinlerin EN karşılığı var; denetim penceresinin sabit cümlesi otomatik onarımı inkâr etmiyor', () => {
  const sabit = ink.split('\n').map((l) => l.replace(/\/\*.*?\*\//g, '').replace(/\/\*.*$/, '')).join('\n');
  assert.doesNotMatch(sabit, /'[^'\n]*doğrulanmadı diye işaretli[^'\n]*'/); assert.doesNotMatch(sabit, /'[^'\n]*marked as unverified[^'\n]*'/);
  const soz = cut(ink, '\n  var imSozluk = function () {', '\n  };\n');
  ['son düzeltmeleri geri al', 've {#} düzeltme daha', '{#} bulgu', '{#} küçük öneri', '{#} başka düzeltmeyle birlikte çözülür', 'Denetim listesinde şimdi {#} bulgu var.'].forEach((k) => assert.ok(soz.indexOf("'" + k + "'") >= 0, 'EN karşılığı yok: ' + k));
  assert.match(soz, /bulgunun denetimi eskidi/); assert.match(soz, /boş konuşmacı notu yazılabilir/); assert.match(soz, /boş konuşmacı notu yazıldı/);
  assert.doesNotMatch(sabit, /hiçbir düzeltme kendiliğinden yapılmaz/i); assert.match(ink, /Acadia güvenli düzeltmeleri teslimden önce kendiliğinden yapar ve yukarıda geri al seçeneğiyle listeler/);
  assert.match(ink, /Acadia makes safe fixes on its own before delivery and lists them above with an undo option/);
});

/* ================= ortak Chrome düzeneği ================= */
const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n", CAPA = '  window.__S = { set:';
/* #93 T5 sonrası: canlı Medical'daki "Calculating and Interpreting …" başlıkları artık DARALTILMIYOR (etkinlik çifti kavram çifti değil; hesap vaadi basımda
   görünür formülle yerine getiriliyor). SAY1 ve D04'ün sınadığı şey (onarımın değiştirdiği başlığı gündem + kapak notu izler; sonuç kartı güncel listeden sayar)
   aynı kalsın diye Medical kopyasının 1. içerik başlığına (kapak notunun akış cümlesi ilk dört başlığı sayar) TUTULMAYAN gerçek bir kavram vaadi konur:
   asetat "prevention"ı işler, "Protection"ı ne asetat ne not işler
   → PROMISED_TERM_MISSING + onaylı başlık daraltma (vtEksik'in değişmeyen kuralı). Fixture dosyası değişmez; beklentiler gevşetilmedi. */
const VAAT_BASLIK = 'Prevention and Protection Through Medical Screening';
const fx = (ad) => { const F = JSON.parse(read('tests/fixtures/sunum-93-' + ad + '.json')); if (ad === 'medical') { assert.equal(F.sunucu.slides[0].title, 'Medical Screening and the Need for Accurate Interpretation'); F.sunucu.slides[0].title = VAAT_BASLIK; }
  return { ad, konu: F.konu, dil: F.dil, n: F.n, sunucu: F.sunucu }; };
const sayfaKur = (Z, port, govdeF, G, pptx) => { let h = Z.sayfa('ok', port, 0, 'await (' + govdeF.toString() + ')(S, R, d, bekle, sakin, dur, TEMA, ' + JSON.stringify(G).replace(/</g, '\\u003c') + ');');
  assert.equal(h.split(CAPA).length, 2, 'kanca yeri'); h = h.replace(CAPA, () => KANCA + CAPA);
  if (pptx && BUNDLE) h = h.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
  return h; };
/* pencere okuyucusu ve tıklama yardımcıları: GERÇEK <dialog>, GERÇEK düğme tıklaması (sayfa gövdelerine metin olarak eklenir) */
const ORTAK = function (d, bekle, X) {
  var dlg = function () { return d.querySelector('dialog[aria-labelledby="axau-t"]'); }, tx = function (e) { return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
  var ac = async function () { var g = dlg(); if (!g || !g.open) { d.querySelector('[data-audit]').click(); await bekle(400); } return dlg(); };
  var kapat = async function () { var g = dlg(); if (g && g.open) { g.querySelector('[data-au-x]').click(); await bekle(100); } };
  var oku = function () { var g = dlg(); if (!g || !g.open) return null; var q = function (s) { return g.querySelector(s); }, qa = function (s) { return [].slice.call(g.querySelectorAll(s)); }, oz = q('[data-im-ozet]'), sum = q('.au-sum span'), cip = {}, ozet = null;
    qa('[data-qa-say]').forEach(function (c) { cip[c.getAttribute('data-qa-say')] = +(c.textContent.match(/(\d+)\s*$/) || [0, 0])[1]; });
    if (oz) { ozet = {}; [].slice.call(oz.attributes).forEach(function (a) { if (/^data-/.test(a.name) && a.name !== 'data-im-ozet') ozet[a.name.slice(5)] = +a.value; });
      ['olcum', 'dg', 'kismi'].forEach(function (k) { var s = oz.querySelector('[data-im-' + k + ']'); ozet[k] = s ? +(s.textContent.match(/\d+/) || [0])[0] : 0; }); ozet.metin = tx(oz); }
    return { durum: q('[data-im]') ? q('[data-im]').getAttribute('data-im-durum') : null, oto: qa('[data-im-oto] li').map(tx), otoGeri: tx(q('[data-im-otogeri]')), otoKutu: !!q('[data-im-oto]'),
      aile: qa('[data-im-aile]').map(function (li) { return [li.getAttribute('data-im-aile'), li.querySelector('[data-im-tek]') ? 1 : 0, li.closest('[data-im-az]') ? 1 : 0]; }),
      az: q('[data-im-az]') ? +q('[data-im-az]').getAttribute('data-im-az-bulgu') : 0, azMetin: tx(q('[data-im-az] summary')), bulgu: sum ? +(sum.textContent.match(/(\d+) bulgu/) || [0, -1])[1] : -1, cip: cip,
      hepsi: !!q('[data-im-hepsi]'), sub: tx(q('.sxd-sub')), ozet: ozet, sonuc: !!q('[data-im-geri]'), isler: qa('[data-im-is]').map(function (li) { return li.getAttribute('data-im-is'); }), ims: X.ic('imS ? imS.durum : null') }; };
  var qaL = function () { return X.ic('qaListe(deck).bulgu.map(function (x) { return x.id + ":" + x.priority; })'); };
  /* "Acadia ile tümünü iyileştir" → (model onayı) → (onay isteyen seçenekler) → uygula */
  var kos = async function () { var g = await ac(), b = g.querySelector('[data-im-hepsi]'); if (!b) return { yok: 1, p: oku() }; b.click(); await bekle(120); var o = { on: oku() };
    var gn = g.querySelector('[data-im-gonder]'); if (gn) { gn.click(); for (var k = 0; k < 600 && X.ic('imS && imS.durum') !== 'pv'; k++) await bekle(25); await bekle(80); }
    var sec = [].slice.call(g.querySelectorAll('[data-im-secim]')).map(function (c) { return c.getAttribute('data-im-secim'); });
    for (var i = 0; i < sec.length; i++) { var c = g.querySelector('[data-im-secim="' + sec[i] + '"]'); if (c && c.getAttribute('aria-pressed') !== 'true') { c.click(); await bekle(40); } }
    o.sec = sec; o.pv = oku(); var u = g.querySelector('[data-im-uygula]'); if (u) { u.click(); await bekle(200); } o.son = oku(); return o; };
  return { dlg: dlg, tx: tx, ac: ac, kapat: kapat, oku: oku, qaL: qaL, kos: kos };
};
/* taklit model: 18 sözcükten uzun maddeyi, kuyruğunda rakam/atıf yoksa, son yan cümle sınırından keser (kalite kanıtı değildir) */
const KES = function (l) { var m = l.match(/\s*\[\d+(?:,\s*\d+)*\]\s*$/), g = l.replace(/\s*\[\d+(?:,\s*\d+)*\]\s*$/, ''), w = g.split(/\s+/); if (w.length <= 18) return l;
  var k = Math.max(g.lastIndexOf(', '), g.lastIndexOf('; ')); if (k < 0) return l; var bas = g.slice(0, k), kuy = g.slice(k); if (/\d/.test(kuy) || bas.split(/\s+/).length < 8) return l; return bas.replace(/[,;:]$/, '') + '.' + (m ? m[0] : ''); };

/* ================= P: gerçek üretim hattı, üç fixture aynı sayfada ================= */
const P_GOVDE = async function (S, R, d, bekle, sakin, dur, TEMA, G) {
  window.currentUserProfile = { department: 'Kamu Yönetimi', full_name: 'Deneme' }; window.print = function () {};
  var F = null, GID = [], X = window.__X, O = (0, eval)('(' + G.ortak + ')')(d, bekle, X), kes = (0, eval)('(' + G.kes + ')'), Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); };
  var foto = function (i, k, q) { return { id: 'f' + i + k, alt: q + ' photo ' + k, w: 1200, h: 800, thumb: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', large: 'https://img.test/' + i + '-' + k + '.jpg', photographer: 'T', page: 'https://commons.wikimedia.org/wiki/File:' + i + '-' + k, source: 'Wikimedia Commons', source_url: 'https://commons.wikimedia.org', license: 'CC BY', license_url: '', title: q, skor: 0.8 - k * 0.1, i: i }; };
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; GID.push(name + ':' + (b.action || ''));
    if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { var sv = JSON.parse(JSON.stringify(F.sunucu).replace('Hümanist Felsefe: Antik dönem anlayışı ve doğaya sadakat, kilisenin tek tip dogmatik dilini kırarak sanata zengin bir konu yelpazesi kazandırmıştır.', 'Hümanist Felsefe: Antik dönem anlayışı sanata yeni bir dil getirdi; kilisenin tek tip dogmatik dilini kırarak sanata zengin bir konu yelpazesi kazandırmıştır.')); /* PIPELINE CLOSURE §5: teslim öncesi küçük iş artık modele gitmez (öğrenci hakkı harcanmaz); sızıntı sınaması için bir madde YEREL kısaltılabilir (";" sınırı, tzKisa) yazılır, içerik aynı */ /* #95-R4 B02-B: gerçek sunucu her üretimde ek çağrı bileti (engine.ek) döndürür; otomatik toplu onarım ancak biletle gider. Taklit toplu_onar bileti sınamaz. */ sv.engine = Object.assign({}, sv.engine, G.teslim, { ek: (sv.engine && sv.engine.ek) || { p: '{"v":1,"taklit":1}', sig: '0'.repeat(64) } }); r({ data: sv, error: null }); }, 300); });
    if (name === 'sunum-research' && b.action === 'illustrate') { var c = []; b.slides.forEach(function (s) { [0, 1, 2].forEach(function (k) { c.push(foto(s.i, k, s.entity || s.q || s.title)); }); }); return Promise.resolve({ data: { photos: [], cands: c, sayim: {} }, error: null }); }
    if (name === 'sunum-research' && b.action === 'toplu_onar') return Promise.resolve({ data: { v: 1, durum: 'tamam', saglayici: 'gemini', yedek: false, oneriler: b.isler.map(function (j, i) { var t = j.hedefler[0], y = t.metin.split('\n').map(kes).join('\n');
      return { i: i, oneri: { issue_code: j.kod, proposal_type: y === t.metin ? 'insufficient_evidence' : 'wording_only', targets: y === t.metin ? [] : [{ element_id: t.element_id, expected_text_hash: t.hash, replacement_text: y }], evidence: [], preserved_facts: [], added_facts: [], reason: 'Kısa gerekçe.', limitations: [] } }; }) }, error: null });
    if (b.action === 'critique') return Promise.resolve({ data: { version: 11, quality: { score: 81, issues: ['weak_grounding'], pass: true } } });
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  if (window.PptxGenJS) { window.__pptx = []; window.PptxGenJS.prototype.writeFile = function (o) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return o && o.fileName; }); }; }
  await sakin(); S.temaSec(TEMA); await sakin();
  var asetat = function () { return X.ic('deck.slides.map(function (s) { return { id: s.id, lay: s.lay, t: titleOf(s), notes: s.notes || "", madde: slaytMaddeleri(s), yazi: s.els.filter(function (e) { return e && !e.muted; }).map(function (e) { return (typeof e.text === "string" ? e.text : "") + (e.table ? " " + JSON.stringify(e.table) : ""); }).join("\\n") }; })'); };
  var pdf = async function () { var b = d.querySelector('[data-pdf]'); if (!b) return null; b.click(); await bekle(700); var pb = d.querySelector('[data-print]'), o = pb ? [].slice.call(pb.children).map(function (c) { return c.textContent.replace(/\s+/g, ' ').trim(); }) : null;
    window.dispatchEvent(new Event('afterprint')); d.body.classList.remove('axu-print'); await bekle(100); return o; };
  var pptx = async function () { if (!window.PptxGenJS) return null; var n0 = window.__pptx.length; try { await X.ic('exportPptx(null)'); if (window.__pptx.length === n0) await X.ic('exportPptx(null)'); } catch (e) { return { hata: String(e && e.message || e) }; } return window.__pptx.length > n0 ? window.__pptx[window.__pptx.length - 1] : null; };
  var uret = async function (i) { F = G.fx[i]; var g0 = GID.length;
    await window.axSunumPlot({ topic: F.konu, n: F.n || 12 }); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
    var ls = Qp('input[name=pl-lang][value=' + (F.dil === 'en' ? 'en' : 'tr') + ']'); if (ls) { ls.checked = true; ls.dispatchEvent(new Event('change', { bubbles: true })); }
    Qp('[data-pl-go]').click(); await bekle(1500); var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(300);
    var pr = Qp('[data-pl-print]'); if (X.ic('deck.slides.length') > 0 && pr && pr.offsetParent !== null) pr.click();      /* dolu destede "yerine koy": AYNI deste nesnesi */
    await bekle(4000); await dur(3000); await bekle(6000);
    var u = { ad: F.ad, n: X.ic('deck.slides.length'), baslik: X.ic('deck.title'), dil: X.ic('deck.lang'), gid: GID.slice(g0), qa: O.qaL(), undo: X.ic('undoS.length'),
      ham: X.ic('(function () { var r = imRapor.get(deck); return r ? { yap: r.yapilan.slice(), kosu: (r.kosu || []).length } : null; })()'), asetat: asetat(), pdf: await pdf(), pptx: G.pptx ? await pptx() : null };
    await O.ac(); u.p = O.oku(); await O.kapat(); return u; };
  R.u = []; for (var i = 0; i < G.fx.length; i++) R.u.push(await uret(i));
  if (!G.tam) return;
  /* ---- son deste (Medical) üzerinde: aile düğmesi ↔ iş, C12, sayım, D04 ---- */
  await O.ac(); var p0 = O.oku();
  R.aileIs = p0.aile.filter(function (a) { return a[1]; }).map(function (a) { return [a[0], X.ic('(function () { var L = qaListe(deck).bulgu, P = imPlan(deck, L, false); imAileSuz(P, L, ' + JSON.stringify(a[0]) + '); return P.oto.length + P.model.length + (P.ara || []).length; })()')]; });
  /* C12: gerçek geri al / yinele, pencere AÇIKKEN */
  R.c12 = { once: { p: p0, qa: O.qaL(), asetat: asetat() } };
  X.ic('undo(); 1'); await bekle(1000); R.c12.geri = { p: O.oku(), qa: O.qaL(), asetat: asetat(), rozet: O.tx(d.querySelector('[data-kalite]')) };
  X.ic('redo(); 1'); await bekle(1000); R.c12.yine = { p: O.oku(), qa: O.qaL(), asetat: asetat() };
  /* sayım + D04: tümünü iyileştir (onaylı seçenekler seçilir: başlık daraltma dahil) */
  var q0 = O.qaL(), a0 = asetat(), un0 = X.ic('undoS.length');
  R.say = await O.kos(); R.say.qa0 = q0; R.say.qa1 = O.qaL(); R.say.a0 = a0; R.say.a1 = asetat(); R.say.undo = X.ic('undoS.length') - un0;
  R.say.iz = X.ic('imS && imS.r ? { yap: imS.r.yapilan, sonra: imS.r.sonra.length, izDg: imS.r.izDg, izYap: imS.r.izYap, not: imS.r.notYazildi || 0 } : null');
  var kr0 = GID.filter(function (g) { return /critique/.test(g); }).length, qk0 = X.ic('deck.qualityKey');
  await O.kapat(); await bekle(600); R.say.olcum = GID.filter(function (g) { return /critique/.test(g); }).length - kr0; R.say.taze = X.ic('kaliteTaze(deck)'); R.say.qk1 = X.ic('deck.qualityKey') !== qk0;      /* #95-R1 §9: pencere kapanınca uygulanan revizyon BİR KEZ ölçülür */
  await O.ac(); R.say.yeniden = O.oku(); R.say.qa2 = O.qaL();
  X.ic('undo(); 1'); await bekle(1000); R.d04geri = { asetat: asetat(), p: O.oku(), qa: O.qaL() }; await O.kapat();
};

/* ================= Q: sentetik deste, gerçek pencere ================= */
const kay = (url, ps, n) => { const sid = 'w' + kyHash(url); return { sid, n, tur: 'web', url, baslik: 'Başlık ' + sid, site: new URL(url).hostname, tarih: '2024', erisim: '2026', apa: 'APA ' + sid, ref: null, kalite: { guvenilir: null, sendika: null }, parca: ps.map((m) => ({ pid: 'p' + kyHash(sid + '|' + m), metin: m, yer: null, tur: 'pasaj' })) }; };
const as = (id, t, b) => ({ id, lay: 'list', v: 0, notes: 'Not ' + id + ' içeriği anlatır ve dinleyiciye bağlamı verir; konunun neden önemli olduğunu açıklar.', els: [{ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 42 }, { id: id + 'u', type: 'ul', text: b.join('\n'), x: 70, y: 150, w: 820, h: 340, size: 22 }] });
const UZM1 = 'Ekip her hafta düzenli olarak toplanıp bekleyen işlerin önceliğini sırayla konuşuyor ve alınan kararları ortak panoya yazıyor, sonraki hafta da aynı panodan ilerlemeyi birlikte gözden geçirip eksik kalan işleri yeniden sıraya alıyor';
const UZM2 = 'Kullanıcılardan gelen yorumlar her sürümden sonra tek bir yerde toplanıyor ve benzer olanlar birlikte gruplanıyor, en sık yinelenen konular da bir sonraki planlama toplantısının ilk gündem maddesi olarak bütün ekibe ayrıca sunuluyor';
const OTO = 'Kentte 2023 yılında 412 yeni otobüs hizmete girdi', OTO_SIZ = 'Kentte 2023 yılında yeni otobüsler hizmete girdi', AG2 = 'Toplu taşıma ağı kent merkezini çevre ilçelere bağlıyor.';
const qDeste = () => { const d = { id: 'dk93b', title: 'Kent ulaşımı', lang: 'tr', cur: 0,
  kaynaklar: [kay('https://a.org/1', ['Belediye toplu taşıma filosunu yeniliyor ve yeni otobüsler hizmete giriyor.'], 1), kay('https://b.org/2', ['Metro hattı kent merkezinden çevre ilçelere doğru uzatılıyor.'], 2)],
  slides: [{ id: 'k', lay: 'cover', notes: '', els: [{ id: 'kh', type: 'h', text: 'Kent ulaşımı', x: 70, y: 200, w: 820, h: 90, size: 54 }] },
    as('q1', 'Planlama süreci nasıl işliyor', [UZM1, UZM2, 'Kararlar ortak panoya yazılıyor.']), as('q2', 'Filo yenileme adımları', [OTO, AG2, 'Bakım ekibi araçları her hafta denetliyor.']),
    as('q3', 'Sonuç ve öneriler', ['Planlama toplantıları düzenli sürmeli.', 'Yorumlar tek yerde toplanmalı.', 'Bakım takvimi herkese açık olmalı.'])] };
  const e = d.slides[2].els[1]; e.warn = [OTO]; e.why = { [OTO]: 'Bu değer atıf yapılan parçada geçmiyor.' }; return d; };
const Q_GOVDE = async function (S, R, d, bekle, sakin, dur, TEMA, G) {
  await sakin(); var X = window.__X, O = (0, eval)('(' + G.ortak + ')')(d, bekle, X), kes = (0, eval)('(' + G.kes + ')'), C = []; window.print = function () {};
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; C.push(b.action || name);
    if (b.action === 'toplu_onar') return Promise.resolve({ data: { v: 1, durum: 'tamam', saglayici: 'gemini', yedek: false, oneriler: b.isler.map(function (j, i) { var t = j.hedefler[0], y = j.kod === 'UNVERIFIED_NUMBERS' ? t.metin.replace(' 412 yeni otobüs', ' yeni otobüsler') : t.metin.split('\n').map(kes).join('\n');
      return { i: i, oneri: { issue_code: j.kod, proposal_type: y === t.metin ? 'insufficient_evidence' : 'wording_only', targets: y === t.metin ? [] : [{ element_id: t.element_id, expected_text_hash: t.hash, replacement_text: y }], evidence: [], preserved_facts: [], added_facts: [], reason: 'Kısa gerekçe.', limitations: [] } }; }) }, error: null });
    if (b.action === 'kanit_ara') return Promise.resolve({ data: { v: 1, durum: 'tamam', adaylar: [] }, error: null });
    return Promise.reject(new Error('test: ağ yok')); };
  var say = function (a) { return C.filter(function (x) { return x === a; }).length; };
  var yukle = async function () { X.ic('deck = ' + G.deste + '; undoS = []; redoS = []; imS = null; imBasarisiz = {}; imKapaliT = 0; onKapali = false; 1'); X.ic('renderAll(); 1'); await X.ic('yaziHazirSoz()'); await bekle(300);
    X.ic('deck.quality = { score: 84, issues: [], pass: true }; deck.qualityKey = kaliteAnahtar(deck); paintKalite(); 1'); };
  var rozet = function () { return O.tx(d.querySelector('[data-kalite]')); }, taze = function () { return X.ic('kaliteTaze(deck)'); }, govde = function () { return X.ic('JSON.stringify(deck.slides)'); };
  var kapi = function () { return X.ic('(function () { var y = yayinKarar(deck, { issues: [] }); return { durum: y.durum, p0: y.kod.p0.slice(), p1: y.kod.p1.slice(), n: [y.p0, y.p1, y.p2] }; })()'); };
  await yukle(); R.q0 = { taze: taze(), rozet: rozet(), qa: O.qaL() };
  /* B3: kapı önbelleği görsel denetim sonucunu görür */
  R.b3 = { y1: kapi() }; X.ic('gorselIz.set(deck, { anahtar: gorselAnahtar(deck), sonuc: { status: "ok", errors: 1, warnings: 0, skippedSlides: 0, issues: [{ code: "VQ_BROKEN", severity: "error", slide: 2, why: "" }] } }); 1');
  R.b3.gq = X.ic('(function () { var g = qaGorsel(deck); return { durum: g.durum, kod: g.bulgu.map(function (z) { return z.code; }) }; })()'); R.b3.y2 = kapi(); X.ic('gorselIz.delete(deck); 1'); R.b3.y3 = kapi();
  /* B4: çizilmeyen alanlar görsel anahtarını değiştirmez */
  R.b4 = { a: X.ic('gorselAnahtar(deck)') }; X.ic('deck.slides[2].plan = { id: "p2", amac: "x" }; deck.slides[2].vaat = { istenen: 3 }; deck.slides[2].guvW = [{ yer: "not", metin: "m", why: "w" }]; 1');
  R.b4.b = X.ic('gorselAnahtar(deck)'); X.ic('delete deck.slides[2].plan; delete deck.slides[2].vaat; delete deck.slides[2].guvW; deck.slides[2].els[1].text += " ek"; 1'); R.b4.c = X.ic('gorselAnahtar(deck)');
  await yukle();
  /* B8: hayalet uyarı (metinde artık olmayan satır) asetatı uyarılı saydırmaz; gerçek uyarı saydırır */
  R.b8 = { gercek: X.ic('imUyarili(deck.slides[2])'), hayalet: X.ic('(function () { var s = deck.slides[3], e = s.els[1]; e.warn = ["Artık metinde olmayan satır 55 birim"]; e.why = {}; e.why[e.warn[0]] = "Bu değer atıf yapılan parçada geçmiyor."; var r = imUyarili(s); e.warn = null; e.why = null; return r; })()'), temiz: X.ic('imUyarili(deck.slides[1])') };
  /* B5: son QA sonrası adım süzgeçli: boş nota kendiliğinden not yazmaz, yeni tur başlatmaz */
  R.b5 = X.ic('(function () { deck.slides[3].notes = ""; imBas = { d: deck, n: undoS.length, top: undoS[undoS.length - 1] }; var o = { dokunulmadi: imDokunulmadi(deck), acik: imPlan(deck, [], true).oto.filter(function (p) { return p.tur === "notbos"; }).length, kismi: imPlan(deck, [], true, true).oto.filter(function (p) { return p.tur === "notbos"; }).length, u0: undoS.length }; o.r = imSonQa(deck, { durum: "tamam" }, 2); o.not = deck.slides[3].notes; o.u1 = undoS.length; return o; })()');
  await bekle(300); await yukle();
  /* B7: elle düzenleme (yalnız dirty()) → rozet gezinmeden yeniden boyanır */
  R.b7 = { once: rozet() }; X.ic('(function () { var e = deck.slides[3].els[1]; e.text = e.text.replace("düzenli sürmeli", "sürmeli düzenli"); dirty(); })(); 1'); R.b7.hemen = rozet(); await bekle(1000); R.b7.sonra = rozet(); R.b7.taze = taze();
  await yukle();
  /* C10: başarılı onarım (gerçek pencere) */
  var q0 = O.qaL(), g0 = govde(), c0 = say('toplu_onar');
  R.c10 = await O.kos(); R.c10.qa0 = q0; R.c10.qa1 = O.qaL(); R.c10.cagri = say('toplu_onar') - c0; R.c10.undo = X.ic('undoS.length');
  R.c10.metin = X.ic('deck.slides.map(function (s) { return s.els[1] ? s.els[1].text : ""; })'); R.c10.warn = X.ic('deck.slides.map(function (s) { var e = s.els[1]; return e ? { warn: e.warn || null, why: e.why || null, uy: uySatir(e, s).map(function (q) { return q.l; }), uyarili: imUyarili(s) } : null; })');
  await bekle(1000); R.c10.taze = taze(); R.c10.rozet = rozet(); R.c10.kapi = kapi();
  /* C11: temiz destede ikinci koşu hiçbir şeyi değiştirmez, model çağrılmaz (pencere + üç otomatik giriş) */
  var cq = say('critique'); await O.kapat(); await bekle(600); R.c10.olcum = say('critique') - cq; R.c10.tazeSonra = taze();      /* #95-R1 §9: pencere kapanınca bir kez ölçülür */
  var g1 = govde(), c1 = C.length, u1 = X.ic('undoS.length');
  R.c11 = { el: await O.kos() }; R.c11.elAyni = govde() === g1; R.c11.elCagri = C.slice(c1); R.c11.elUndo = X.ic('undoS.length') - u1; await O.kapat();
  X.ic('imBas = { d: deck, n: undoS.length, top: undoS[undoS.length - 1] }; 1'); R.c11.dokunulmadi = X.ic('imDokunulmadi(deck)');
  R.c11.sonqa = X.ic('imSonQa(deck, { durum: "tamam" }, 2)'); R.c11.kanit = X.ic('imKanitSonra(deck)'); X.ic('imOtoBasla(deck); 1'); await bekle(1500);
  R.c11.otoAyni = govde() === g1; R.c11.otoCagri = C.slice(c1); R.c11.otoUndo = X.ic('undoS.length') - u1; R.c11.qa = O.qaL();
  /* C12b: geri al → bulgular, pencere ve puan tazeliği ölçülen duruma döner */
  await O.ac(); R.c12 = { once: O.oku() }; var adim = X.ic('undoS.length'); for (var i = 0; i < adim; i++) X.ic('undo(); 1'); await bekle(1000);
  R.c12.geri = { p: O.oku(), qa: O.qaL(), ayni: govde() === g0, taze: taze(), rozet: rozet() }; await O.kapat(); R.cagri = C.slice();
};

/* ================= K: hesap gidiş-dönüşü (üç temiz profil) ================= */
const K_ONCU = async function (S, R, d, bekle, sakin, dur, TEMA, G) {
  window.__inv = []; var X = window.__X, O = (0, eval)('(' + G.ortak + ')')(d, bekle, X); window.print = function () {};
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; window.__inv.push(b.action || 'research');
    if (b.action === 'critique') return Promise.resolve({ data: { version: 11, quality: { score: 84, issues: [], pass: true } } });
    if (b.action === 'plan') return Promise.resolve({ data: { plan: null, durum: 'kapali', rid: 'r' } });
    return Promise.resolve({ data: {} }); };
  var durumu = function () { var D = S.deck(); return { n: D.slides.length, var: !!D.quality, puan: D.quality && D.quality.score, puanIzKopya: !!(D.quality && 'puanIz' in D.quality), taze: X.ic('kaliteTaze(deck)'), anahtar: String(D.qualityKey || '').replace(/^.*#/, '#'), bayatOnek: /^bayat#/.test(String(D.qualityKey || '')),
    rozet: O.tx(d.querySelector('[data-kalite]')), vaat: D.slides.map(function (s) { return s.vaat || null; }), guvW: D.slides.map(function (s) { return s.guvW || null; }), inv: window.__inv.slice() }; };
  await sakin();
  if (G.adim === 'A') {
    d.querySelector('[data-newdeck]').click(); S.temaSec(TEMA); S.set(G.TR, G.PM); S.bas('new'); await sakin(); await bekle(3000); await dur(1500); await bekle(3000);
    var D = S.deck(); D.slides[1].vaat = { istenen: 3, sizinti: 'GIZLI-METIN' }; D.slides[2].guvW = [{ yer: 'not', metin: 'Yangında asansör kullanılmaz.', why: 'kaynakta yok', sizinti: 'GIZLI-METIN' }];
    R.once = durumu(); S.dirty(); await bekle(800); S.saveNow(); await bekle(3500); await dur(1500); R.son = durumu();
  } else {
    await dur(4000); await bekle(2500); await dur(500); R.acilis = durumu();
    if (G.adim === 'B') { var D2 = S.deck(), e = D2.slides[1].els.filter(function (x) { return x.type === 'ul'; })[0], t0 = e.text; e.text = t0.replace('Dünya nüfusunun', 'nüfusunun Dünya'); R.boy = [t0.length, e.text.length];
      S.dirty(); await bekle(1000); R.duzenleme = durumu(); S.saveNow(); await bekle(3500); await dur(1500); R.son = durumu(); }
  }
};
const K_TR = [{ k: 'cover', t: 'Sürdürülebilir şehirler', b: [] },
  { k: 'list', t: 'Şehirler neden kilit?', b: ['Dünya nüfusunun yarısından fazlası şehirlerde yaşıyor', 'Enerji tüketiminin yaklaşık üçte ikisi kentlerden', 'İklim uyumu kararları yerel yönetimlerde veriliyor'] },
  { k: 'list', t: 'Kentsel ısı adası', b: ['Asfalt ve beton gündüz ısıyı depolayıp gece salıyor', 'Şehir merkezi kırsala göre daha sıcak olabiliyor', 'En çok etkilenenler yaşlılar ve dış mekân çalışanları'] },
  { k: 'list', t: 'Sonuç ve öneriler', b: ['Isı haritası olmadan yatırım önceliklendirilmemeli', 'Gölge ve su çözümleri birlikte planlanmalı', 'Her proje ölçümle izlenmeli'] },
  { k: 'end', t: 'Teşekkürler', b: [] }];
const K_PM = { title: 'Bayat93', sub: 't', lang: 'tr', source: 'topic', sourceId: null, yol: { k: 'research', yedek: 0 }, sources: [], istek: 5 };

const G0 = () => ({ ortak: ORTAK.toString(), kes: KES.toString(), teslim: TESLIM });
const dok = (ad, r) => { if (process.env.B93_DOK) fs.writeFileSync(path.join(process.env.B93_DOK, ad + '.json'), JSON.stringify(r, null, 1)); return r; };
const pKos = async (kaynak, ad, adlar, tam, pptx) => { const Z = duzenek({ ink: kaynak }), H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { return dok(ad, await Z.kos(ad + '.html', ad, sayfaKur(Z, H.srv.address().port, P_GOVDE, Object.assign(G0(), { fx: adlar.map(fx), tam: !!tam, pptx: !!pptx }), pptx), ['--window-size=1280,900', '--virtual-time-budget=600000'])); } finally { H.srv.close(); Z.temizle(); } };
const qKos = async (kaynak, ad) => { const Z = duzenek({ ink: kaynak }); try { return dok(ad, await Z.kos(ad + '.html', ad, sayfaKur(Z, 1, Q_GOVDE, Object.assign(G0(), { deste: JSON.stringify(qDeste()) })), ['--window-size=1280,900', '--virtual-time-budget=600000'])); } finally { Z.temizle(); } };
const kKos = async () => { const Z = duzenek({ ink }), H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r)); const T = {};
  try { const port = H.srv.address().port, kopya = () => JSON.parse(JSON.stringify({ p: H.DB.presentations.map((p) => p.quality_report || null), s: H.DB.presentation_slides.slice().sort((a, b) => a.order_index - b.order_index).map((r) => r.content || null) }));
    for (const adim of ['A', 'B', 'C']) { T[adim] = await Z.kos('k-' + adim + '.html', 'k-' + adim, sayfaKur(Z, port, K_ONCU, Object.assign(G0(), { adim, TR: K_TR, PM: K_PM })), ['--window-size=1280,900', '--virtual-time-budget=240000']); T['db' + adim] = kopya(); }
  } finally { H.srv.close(); Z.temizle(); } return dok('k', T); };
const tembel = (f) => { let p = null; return () => p || (p = f()); };
const hatasiz = (r) => { if (r.hata) throw new Error(r.hata); return r; };
const kodlar = (L) => L.map((x) => x.split(':')[0]);

const bitir = () => summary();
if (!CHROME) { console.log('  ATLANDI  SIZ1, D02, C12, SAY1, D04, C10, C11, C12b, B3–B8, K1–K3, M1, M2 (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.'); bitir(); }
else {
  const P = tembel(() => pKos(ink, 'p93', ['ronesans', 'gunes', 'medical'], true, true).then(hatasiz));
  const Q = tembel(() => qKos(ink, 'q93').then(hatasiz));
  const K = tembel(() => kKos());

  test('SIZ1 desteler arası sızıntı yok: aynı sayfada art arda üç üretim; "Acadia teslimden önce şunları düzeltti" yalnız O destenin O üretiminin satırlarını taşır, satır yinelenmez, asetat numarası güncel destede vardır', async () => {
    const r = await P(); assert.equal(r.u.length, 3); assert.deepEqual(r.u.map((u) => u.ad), ['ronesans', 'gunes', 'medical']);
    r.u.forEach((u) => { assert.equal(u.n, 12, u.ad + ' asetat sayısı'); assert.ok(u.gid.filter((g) => g === 'sunum-research:toplu_onar').length <= 1, u.ad + ': üretim başına en çok bir toplu onarım isteği');      /* PIPELINE CLOSURE §5: küçük biçim işleri teslim öncesi modele gitmez (öğrenci hakkı harcanmaz); istek yalnız içerik işi varsa */
      const kendi = u.ham ? u.ham.yap : []; assert.deepEqual(u.p.oto, kendi, u.ad + ': liste = bu üretimin kendi satırları'); assert.equal(new Set(u.p.oto).size, u.p.oto.length, u.ad + ': yinelenen satır');
      u.p.oto.forEach((t) => { const m = /^(?:Asetat|Slide) (\d+)/.exec(t); if (m) assert.ok(+m[1] >= 1 && +m[1] <= u.n, u.ad + ': ' + t); });
      if (u.p.oto.length) assert.equal(u.p.otoGeri, 'hepsini geri al', u.ad + ': tek koşu → "hepsini geri al"'); else assert.equal(u.p.otoKutu, false, u.ad + ': düzeltme yoksa kutu yok'); });
    assert.ok(r.u[0].p.oto.length >= 1, 'Rönesans üretiminde en az bir otomatik düzeltme olmalı (yoksa sızıntı sınanamaz): ' + JSON.stringify(r.u[0].ham));
    assert.ok(r.u[0].p.oto.some((t) => r.u[1].p.oto.indexOf(t) < 0), 'ikinci destede birincinin satırı yok');
  });
  test('D02 izleyiciye/sunucuya iç işaret sızmaz: üç destenin asetat metni, konuşmacı notu ve PDF yazdırma kutusunda denetim kodu, "(sarı)", "doğrulanmadı diye işaretli", cümle ortasında "Ayrıntı:" ve kesik kök yok', async () => {
    const r = await P(), bul = [];
    r.u.forEach((u) => { u.asetat.forEach((s, i) => { icIz(s.yazi).forEach((k) => bul.push(u.ad + ' asetat ' + (i + 1) + ' ' + k)); icIz(s.notes).forEach((k) => bul.push(u.ad + ' not ' + (i + 1) + ' ' + k)); });
      assert.ok(Array.isArray(u.pdf) && u.pdf.length === u.n, u.ad + ': PDF kutusu ' + (u.pdf && u.pdf.length)); u.pdf.forEach((t, i) => icIz(t).forEach((k) => bul.push(u.ad + ' pdf ' + (i + 1) + ' ' + k)));
      assert.ok(u.asetat.some((s) => s.notes.length > 40), u.ad + ': not üretilmiş olmalı (boş not taranmış sayılmaz)'); });
    assert.deepEqual(bul, []);
  });
  if (!BUNDLE) console.log('  ATLANDI  D02-pptx (gerçek PPTX ZIP: asetat + not sayfaları): pptxgenjs paketi yok — PPTXGEN_BUNDLE ile pptxgen.bundle.js yolunu verin. Bu test GEÇTİ sayılmadı.');
  else test('D02-pptx gerçek PPTX ZIP: asetat XML\'i ve not sayfaları (notesSlides) iç işaret taşımaz; notlar gerçekten yazılmıştır', async () => {
    const r = await P(), bul = [];
    r.u.forEach((u) => { assert.ok(typeof u.pptx === 'string' && u.pptx.length > 1000, u.ad + ': PPTX üretilmedi ' + JSON.stringify(u.pptx && u.pptx.hata || null)); const z = unzip(Buffer.from(u.pptx, 'base64'));
      const sl = Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)), nt = Object.keys(z).filter((k) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(k));
      assert.equal(sl.length, u.n, u.ad + ': PPTX asetat sayısı'); assert.ok(nt.length >= 1, u.ad + ': not sayfası yok'); let notHarf = 0;
      sl.forEach((k) => icIz(xmlMetin(z[k])).forEach((x) => bul.push(u.ad + ' ' + k + ' ' + x))); nt.forEach((k) => { const t = xmlMetin(z[k]); notHarf += t.length; icIz(t).forEach((x) => bul.push(u.ad + ' ' + k + ' ' + x)); });
      assert.ok(notHarf > 200, u.ad + ': PPTX notları boş'); });
    assert.deepEqual(bul, []);
  });
  test('C12 geri al bulguları geri getirir, pencere ve özet GERİ GELEN durumu gösterir, teslim öncesi liste kalkar; yinele listeyi geri getirmez ama sayılar yine güncel listedendir', async () => {
    const r = await P(), c = r.c12; assert.ok(c.once.p.oto.length >= 1, 'önce: liste var'); assert.equal(c.once.p.bulgu, c.once.qa.length, 'önce: pencere = liste');
    assert.equal(c.geri.p.otoKutu, false, 'geri alınca teslim öncesi liste kalkar'); assert.equal(c.geri.p.bulgu, c.geri.qa.length, 'geri: pencere geri gelen listeyi sayar');
    assert.notDeepEqual(c.geri.qa, c.once.qa, 'geri al bulgu listesini değiştirdi'); const geriGelen = c.geri.qa.filter((x) => c.once.qa.indexOf(x) < 0); assert.ok(geriGelen.length >= 1, 'onarımın kaldırdığı bulgu geri geldi: ' + JSON.stringify(c.geri.qa));
    assert.notDeepEqual(c.geri.asetat.map((s) => s.yazi), c.once.asetat.map((s) => s.yazi), 'metin geri döndü');
    const cipTop = (p) => Object.keys(p.cip).reduce((n, k) => n + p.cip[k], 0); assert.equal(cipTop(c.geri.p), c.geri.qa.length, 'önem çipleri = liste'); assert.equal(c.geri.p.ims, null, 'açık önizleme/sonuç kartı düşer');
    assert.deepEqual(c.yine.qa, c.once.qa, 'yinele: onarım sonrası liste'); assert.deepEqual(c.yine.asetat.map((s) => s.yazi), c.once.asetat.map((s) => s.yazi)); assert.equal(c.yine.p.bulgu, c.yine.qa.length);
    assert.equal(c.yine.p.otoKutu, false, 'yinelenen adım için liste yeniden kurulmaz (koşu kaydı geri alınınca düşer)');
  });
  test('SAY1 tek deste durumu → tek sayım: özet, gelişmiş liste ve sonuç kartı aynı listeden sayar; akıbetler toplamı N eder; "Acadia ile düzelt" yalnız iş çıkan ailede; katlanan satır BULGU sayar', async () => {
    const r = await P(), s = r.say; assert.ok(!s.yok, 'tümünü iyileştir düğmesi yok: ' + JSON.stringify(s.p));
    assert.ok(r.aileIs.length >= 1); r.aileIs.forEach((a) => assert.ok(a[1] >= 1, 'düğmesi olan aileden iş çıkmıyor: ' + a[0]));
    const N = s.qa0.length, say = (p, ad) => { const o = p.ozet; assert.ok(o, ad + ': özet yok'); assert.equal(o.top, N, ad + ': N = denetim listesi'); assert.equal(o.onemli + o.kucuk, N, ad + ': önemli + küçük = N'); return o; };
    assert.equal(s.on.ozet, null, 'model onayı beklenirken özet yok (sayı önizlemede)'); const cip = s.pv.cip, on = say(s.pv, 'önizleme'); assert.equal(s.pv.bulgu, N, 'gelişmiş liste "N bulgu"'); assert.deepEqual(s.on.cip, cip); assert.equal(on.onemli, (cip.kritik || 0) + (cip.yuksek || 0) + (cip.orta || 0), 'önemli sorun = Kritik + Yüksek + Orta çipleri'); assert.equal(on.kucuk, cip.dusuk || 0, 'küçük öneri = Düşük çipi');
    assert.equal(s.qa0.filter((x) => /:dusuk$/.test(x)).length, on.kucuk);
    assert.equal(on.coz + on.onay + on.veri + on.kal + on.bilgi + on.tekrar + on.ara + on.bagli, on.top, 'akıbetler toplamı N: ' + JSON.stringify(on));
    if (s.on.az) { const katli = s.on.aile.filter((a) => a[2]); assert.match(s.on.azMetin, new RegExp('^' + s.on.az + ' küçük öneri')); assert.ok(s.on.az >= katli.length, 'katlanan satır aile değil bulgu sayar'); assert.ok(s.on.az <= on.kucuk, 'katlananlar Düşük çipinin alt kümesi'); katli.forEach((a) => assert.equal(a[1], 0, 'katlanan ailede Acadia düğmesi olmaz')); }
    /* sonuç kartı: uygulamadan SONRAKİ liste */
    const son = say(s.son, 'sonuç'), giden = s.qa0.filter((x) => s.qa1.indexOf(x) < 0); assert.equal(s.son.sonuc, true, 'sonuç kartı'); assert.equal(son.simdi, s.qa1.length, '"şimdi N bulgu" = güncel liste'); assert.equal(s.son.bulgu, s.qa1.length, 'gelişmiş liste de güncel'); assert.equal(s.yeniden.bulgu, s.qa2.length, 'pencere yeniden açılınca güncel liste');
    /* #95-R1 §9 (bilinçli sözleşme değişikliği): pencere kapanınca yeni revizyon bir kez ölçülür; kartın "şimdi"sinden farkı yalnız yeniden ölçülen ölçüm bulgularıdır */
    assert.equal(s.olcum, 1, 'tek otomatik ölçüm'); assert.equal(s.taze, true, 'yeni revizyonun puanı taze'); assert.equal(s.qk1, true); assert.deepEqual(s.qa2.filter((x) => s.qa1.indexOf(x) < 0).filter((x) => !/^[a-z0-9_]+@/.test(x)), [], 'fark yalnız ölçüm bulgusu: ' + JSON.stringify(s.qa2));
    assert.equal(son.coz + son.olcum + son.dg, giden.length, 'çözüldü + ölçümü eskiyen + son QA bekleyen = listeden düşen bulgu (' + JSON.stringify(giden) + ') ' + JSON.stringify(son));
    /* yalnız ÖLÇÜMDEN gelen bulgu (Acadia puanı etiketi, son dışa aktarımın kaydı) deste değişince listeden düşer: "çözüldü" sayılmaz, ayrı söylenir */
    const olcum = giden.filter((x) => /^(EXPORT_|[a-z0-9_]+@)/.test(x)); assert.equal(son.olcum, olcum.length, 'ölçümü eskiyen: ' + JSON.stringify(olcum)); assert.equal(son.coz, giden.length - olcum.length - son.dg, 'çözüldü = yeniden denetlenip bulunmayan');
    assert.match(son.metin, /çözüldü \(yeniden denetlendi\)/); if (son.olcum) assert.match(son.metin, new RegExp(son.olcum + ' bulgunun denetimi eskidi')); assert.match(son.metin, new RegExp('Denetim listesinde şimdi ' + s.qa1.length + ' bulgu var\\.'));
    assert.ok(son.coz >= 1, 'en az bir bulgu çözüldü'); assert.equal(s.undo, 1, 'tek geri al adımı');
    assert.equal(son.coz + son.olcum + son.dg + son.kismi + son.onay + son.veri + son.kal + son.bilgi + son.tekrar + son.ara, son.top, 'sonuç akıbetleri toplamı N: ' + JSON.stringify(son));
    assert.match(s.on.sub, /Acadia güvenli düzeltmeleri teslimden önce kendiliğinden yapar/);
  });
  test('D04 onarımın değiştirdiği başlığı gündem ve kapak notundaki akış cümlesi izler; geri alınca üçü birlikte döner', async () => {
    const r = await P(), s = r.say, i = s.a0.findIndex((x, k) => s.a1[k] && x.t !== s.a1[k].t); assert.ok(i >= 2, 'onarım bir içerik başlığını değiştirmeli: ' + JSON.stringify(s.iz && s.iz.yap));
    const eski = s.a0[i].t, yeni = s.a1[i].t, g0 = s.a0[1].madde, g1 = s.a1[1].madde; assert.ok(g0.includes(eski), 'gündemde eski başlık: ' + JSON.stringify(g0)); assert.ok(g1.includes(yeni), 'gündem yeni başlığı izler: ' + JSON.stringify(g1)); assert.ok(!g1.includes(eski));
    assert.ok(s.a0[0].notes.includes(eski), 'kapak notunun akış cümlesi eski başlığı sayıyordu'); assert.ok(s.a1[0].notes.includes(yeni), 'kapak notu yeni başlığı izler: ' + s.a1[0].notes); assert.ok(!s.a1[0].notes.includes(eski + ','), 'eski başlık akışta kalmadı');
    const g = r.d04geri.asetat; assert.equal(g[i].t, eski, 'geri al: başlık'); assert.ok(g[1].madde.includes(eski), 'geri al: gündem'); assert.equal(g[0].notes, s.a0[0].notes, 'geri al: kapak notu'); assert.equal(r.d04geri.p.bulgu, r.d04geri.qa.length); assert.deepEqual(r.d04geri.qa, s.qa0, 'geri al: bulgu listesi');
    assert.equal(r.d04geri.p.ims, null, 'geri alınan koşunun sonuç kartı düşer');
  });

  test('C10 başarılı onarım (gerçek pencere): eski bulgular kalkar; yeniden yazılan satır eski "sayı doğrulanmadı" uyarısını taşımaz, hayalet uyarı kalmaz; puan artık güncel gösterilmez (rozet "bayat", kapı "hazır" demez)', async () => {
    const r = await Q(), c = r.c10; assert.equal(r.q0.taze, true); assert.doesNotMatch(r.q0.rozet, /bayat/); assert.ok(!c.yok, 'düğme yok');
    assert.ok(kodlar(c.qa0).includes('LONG_BULLETS@2') && kodlar(c.qa0).includes('UNVERIFIED_NUMBERS@3'), JSON.stringify(c.qa0)); assert.equal(c.cagri, 1, 'tek toplu onarım isteği');
    assert.ok(!kodlar(c.qa1).includes('LONG_BULLETS@2'), 'uzun madde bulgusu kalktı: ' + JSON.stringify(c.qa1)); assert.ok(!kodlar(c.qa1).includes('UNVERIFIED_NUMBERS@3'), 'doğrulanmamış sayı bulgusu kalktı');
    assert.equal(c.metin[2].split('\n')[0], OTO_SIZ, 'sayı çıkarıldı (onayla)'); assert.ok(c.sec.length >= 1, 'sayı çıkaran öneri onay ister');
    assert.equal(c.warn[2].warn, null, 'eski uyarı yeni satıra taşınmadı'); assert.deepEqual(c.warn[2].uy, []); assert.equal(c.warn[2].uyarili, false); c.warn.filter(Boolean).forEach((w) => assert.deepEqual(w.uy.filter((l) => c.metin.join('\n').split('\n').indexOf(l) < 0), [], 'hayalet uyarı'));
    assert.equal(c.undo, 1); assert.equal(c.son.ozet.simdi, c.qa1.length); assert.ok(c.son.ozet.coz >= 2);
    assert.equal(c.taze, false, 'gövde değişti: puan bayat'); assert.match(c.rozet, /bayat/, 'rozet: ' + c.rozet); assert.notEqual(c.kapi.durum, 'ready', 'kapı bayat puanla "hazır" demez: ' + JSON.stringify(c.kapi));
  });
  test('C11 temiz destede ikinci onarım koşusu hiçbir şeyi değiştirmez: deste birebir aynı, model çağrısı yok, geri al adımı yok (pencere + son QA sonrası + kanıt sonrası + teslim öncesi otomatik giriş)', async () => {
    const r = await Q(), c = r.c11;
    assert.equal(r.c10.olcum, 1, '#95-R1 §9: C10 onarımından sonra pencere kapanınca tek ölçüm isteği (bu düzenekte ağ yok: puan bayat kalır, döngü yok)'); assert.equal(r.c10.tazeSonra, false);
 assert.equal(c.elAyni, true, 'pencere koşusu desteyi değiştirdi'); assert.deepEqual(c.elCagri, [], 'pencere koşusu ağ kullandı'); assert.equal(c.elUndo, 0);
    assert.equal(c.dokunulmadi, true, 'otomatik girişlerin ön koşulu sağlandı (yoksa sınanmış sayılmaz)'); assert.equal(c.sonqa, false); assert.equal(c.kanit, false);
    assert.equal(c.otoAyni, true, 'otomatik giriş desteyi değiştirdi'); assert.deepEqual(c.otoCagri.filter((x) => x === 'toplu_onar' || x === 'kanit_ara'), [], 'otomatik giriş model çağırdı: ' + JSON.stringify(c.otoCagri)); assert.equal(c.otoUndo, 0);
    assert.deepEqual(c.qa, r.c10.qa1, 'bulgu listesi aynı');
  });
  test('C12b geri al: bulgular ve metin ölçülen duruma döner; sonuç kartı düşer; ölçülen duruma dönen destede puan yeniden tazedir', async () => {
    const r = await Q(), c = r.c12; assert.equal(c.geri.ayni, true, 'deste birebir geri döndü'); assert.deepEqual(c.geri.qa, r.c10.qa0); assert.equal(c.geri.p.bulgu, c.geri.qa.length); assert.equal(c.geri.p.ims, null); assert.equal(c.geri.p.sonuc, false);
    assert.equal(c.geri.taze, true); assert.doesNotMatch(c.geri.rozet, /bayat/, c.geri.rozet);
  });
  test('B3 yayın kapısı önbelleği görsel denetim sonucunu görür: aynı destede görsel bulgu gelince karar yeniden hesaplanır, gidince geri döner', async () => {
    const r = await Q(), b = r.b3; assert.deepEqual(b.gq.kod, ['VQ_BROKEN'], 'görsel bulgu denetimde'); assert.ok(b.y2.p0.concat(b.y2.p1).includes('VQ_BROKEN'), 'kapı görsel bulguyu görmeli: ' + JSON.stringify(b.y2));
    assert.notDeepEqual(b.y2.n, b.y1.n, 'sayım değişti'); assert.ok(!b.y1.p0.concat(b.y1.p1).includes('VQ_BROKEN')); assert.deepEqual(b.y3, b.y1, 'bulgu gidince karar geri döner');
  });
  test('B4/B5/B7/B8 çizilmeyen alan görsel anahtarını bayatlatmaz; son QA sonrası adım boş nota kendiliğinden not yazmaz; elle düzenlemeden sonra rozet gezinmeden yenilenir; hayalet uyarı asetatı uyarılı saydırmaz', async () => {
    const r = await Q(); assert.equal(r.b4.b, r.b4.a, 'plan/vaat/guvW anahtara girmez'); assert.notEqual(r.b4.c, r.b4.a, 'çizilen metin anahtarı değiştirir (anahtar gerçekten içerik taşıyor)');
    assert.equal(r.b5.dokunulmadi, true); assert.ok(r.b5.acik >= 1, 'süzgeçsiz planda not işi var (test ısırıyor)'); assert.equal(r.b5.kismi, 0, 'süzgeçli planda not işi yok'); assert.equal(r.b5.r, false); assert.equal(r.b5.not, '', 'not kendiliğinden yazılmadı'); assert.equal(r.b5.u1, r.b5.u0);
    assert.doesNotMatch(r.b7.once, /bayat/); assert.doesNotMatch(r.b7.hemen, /bayat/, 'boyama ertelenir (her tuşta ölçüm yok)'); assert.match(r.b7.sonra, /bayat/, 'yazma durunca rozet yenilenir: ' + r.b7.sonra); assert.equal(r.b7.taze, false);
    assert.equal(r.b8.gercek, true); assert.equal(r.b8.hayalet, false, 'metinde olmayan satırın uyarısı sayılmaz'); assert.equal(r.b8.temiz, false);
  });

  test('K1 A cihazı: ölçülen puanın anahtarı hesaba yalnız KARMA olarak gider (puanIz); vaat ve güvenlik uyarısı asetat içeriğiyle temizlenmiş biçimde saklanır', async () => {
    const T = await K(), a = hatasiz(T.A); assert.equal(a.son.var, true, 'puan ölçüldü: ' + JSON.stringify(a.son.inv)); assert.equal(a.son.taze, true);
    const q = T.dbA.p.filter(Boolean); assert.equal(q.length, 1); assert.match(String(q[0].puanIz), /^[0-9a-z]{4,16}$/i, 'puanIz: ' + q[0].puanIz); assert.ok(JSON.stringify(q[0]).indexOf('Şehirler') < 0, 'kalite kaydına deste metni girmez');
    const ic = T.dbA.s; assert.deepEqual(ic[1].vaat, { istenen: 3 }); assert.deepEqual(ic[2].guvW, [{ yer: 'not', metin: 'Yangında asansör kullanılmaz.', why: 'kaynakta yok' }]); assert.ok(JSON.stringify(ic).indexOf('GIZLI-METIN') < 0, 'fazladan alan kayda girmez');
  });
  test('K2 B cihazı (temiz profil, hesaptan açılış): taze puan taze açılır ve yeniden ölçülmez; vaat/guvW geri gelir; aynı boyda gövde düzenlemesi rozeti gezinmeden "bayat" yapar', async () => {
    const T = await K(), b = hatasiz(T.B), o = b.acilis; assert.equal(o.n, 5); assert.equal(o.var, true); assert.equal(o.puan, 84); assert.equal(o.taze, true, 'taze puan taze açılır: ' + o.anahtar); assert.doesNotMatch(o.rozet, /bayat/); assert.equal(o.puanIzKopya, false, 'puanIz içerik kopyasına girmez');
    assert.ok(o.inv.indexOf('critique') < 0, 'açılışta yeniden ölçülmez: ' + JSON.stringify(o.inv)); assert.deepEqual(o.vaat[1], { istenen: 3 }); assert.deepEqual(o.guvW[2], [{ yer: 'not', metin: 'Yangında asansör kullanılmaz.', why: 'kaynakta yok' }]);
    assert.equal(b.boy[0], b.boy[1], 'düzenleme boyu değiştirmez (deckKey aynı kalır)'); assert.equal(b.duzenleme.taze, false); assert.match(b.duzenleme.rozet, /bayat/, 'rozet: ' + b.duzenleme.rozet);
  });
  test('K3 C cihazı: bayat kaydedilen puan hesaptan açılınca YENİDEN TAZE damgalanmaz (puan durur, "bayat" görünür)', async () => {
    const T = await K(), c = hatasiz(T.C), o = c.acilis; assert.equal(o.var, true, 'puan silinmez'); assert.equal(o.taze, false, 'bayat puan taze açıldı: ' + o.anahtar); assert.equal(o.bayatOnek, true); assert.match(o.rozet, /bayat/, 'rozet: ' + o.rozet);
    assert.deepEqual(o.vaat[1], { istenen: 3 }, 'ikinci gidiş-dönüşte de korunur'); assert.equal(T.dbB.p.filter(Boolean)[0].puanIz, T.dbA.p.filter(Boolean)[0].puanIz, 'iz ÖLÇÜLEN gövdenin izidir: düzenleme onu yenilemez (yenileseydi bayat puan taze açılırdı)');
    assert.equal(hatasiz(T.B).son.taze, false, 'B kaydederken puan bayattı');
  });

  /* ---- mutasyonlar: düzeltme geri alınınca ilgili sınama düşmeli ---- */
  test('M1 mutasyon (yeni üretim önceki koşu kaydını silmezse): ikinci destenin kaydı birinci destenin "teslimden önce düzeltti" satırlarını taşır', async () => {
    const r = hatasiz(await pKos(degis(ink, '    if (imRapor) imRapor.delete(d);', ''), 'p93-m1', ['ronesans', 'gunes'], false, false)), u = r.u[1];
    /* iki bağımsız koruma var: (1) yeni üretim kaydı siler, (2) satır asetat KİMLİĞİYLE güncel destede aranır. (1) kalkınca kayıt önceki destenin satırlarını
       taşır (SIZ1'in "liste = bu üretimin kendi satırları" eşitliği düşer); pencere (2) sayesinde yine göstermez. */
    assert.ok(r.u[0].p.oto.length >= 1); assert.deepEqual(u.ham && u.ham.yap, r.u[0].p.oto, 'mutasyonda kayıt önceki destenin satırlarını taşır'); assert.notDeepEqual(u.p.oto, u.ham.yap, 'SIZ1 eşitliği bu mutasyonda düşer'); assert.deepEqual(u.p.oto, [], 'asetat kimliği koruması pencereyi yine temiz tutar');
  });
  test('M2 mutasyon (altı düzeltme birlikte geri alınır): son QA süzgeci, kapı önbelleğinin görsel imzası, hayalet uyarı süzgeci, gövde karması, elle düzenleme sonrası boyama, çizilmeyen alanlar', async () => {
    let m = degis(ink, "}), true, true); P.model = []; P.ara = [];\n    P.oto = P.oto.filter(function (p) { return !p.onay && p.tur !== 'notbos'; });", '}), true); P.model = []; P.ara = [];');
    m = degis(m, "key = teknikAnahtar(d) + '|' + gqIm + '|' + JSON.stringify(", "key = teknikAnahtar(d) + '|' + JSON.stringify(");
    m = degis(m, "if (typeof uySatir !== 'function') return true; return uySatir(e, s).some(", 'return true; return uySatir(e, s).some(');
    m = degis(m, "return k === a || k === a + '#' + kaliteGovde(d); };", "return k === a || k.indexOf(a + '#') === 0; };");
    m = degis(m, "if (typeof kalitePlanla === 'function') kalitePlanla();", '');
    m = degis(m, 'gundem: 1, plan: 1, vaat: 1, guvW: 1 };', 'gundem: 1 };');
    const r = await qKos(m, 'q93-m2'); assert.ok(r.b7, 'sayfa B7 adımına ulaşmalı: ' + String(r.hata || '').slice(0, 300));
    assert.notEqual(r.b5.not, '', 'son QA adımı boş nota not yazar'); assert.equal(r.b5.r, true);
    assert.ok(!r.b3.y2.p0.concat(r.b3.y2.p1).includes('VQ_BROKEN'), 'kapı önbellekten eski kararı verir'); assert.deepEqual(r.b3.y2, r.b3.y1); assert.equal(r.b8.hayalet, true, 'hayalet uyarı sayılır');
    assert.notEqual(r.b4.b, r.b4.a, 'plan/vaat/guvW görsel anahtarını bayatlatır'); assert.doesNotMatch(String(r.b7.sonra), /bayat/, 'rozet yenilenmez'); assert.equal(r.b7.taze, true, 'aynı boyda gövde düzenlemesi "taze" kalır');
  });
  bitir();
}
