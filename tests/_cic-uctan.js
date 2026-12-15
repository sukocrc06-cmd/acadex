/* #93 T6 — UÇTAN UCA SENARYOLAR D01–D08 · ÜÇ BENCHMARK DESTESİ (07.12.2026)

   NEDEN VAR: #93 sözleşmesinin §15 D maddeleri tek tek işlevleri değil BÜTÜN hattın aynı deste durumunda tutarlı kalmasını ister: üretim →
   teslim öncesi otomatik onarım (imOtoBasla; gerekirse son QA / kanıt sonrası adım) → Acadia İyileştirme Merkezi ("Acadia ile tümünü iyileştir":
   imPlan → imAra → imModel (toplu_onar) → imUygula) → yeniden QA → dışa aktarma (PDF yazdırma kutusu + gerçek PPTX). Parçalar başka dosyalarda
   sınanıyor; bu dosya eksik kalan D maddelerini üç geri kurulmuş benchmark destesinde (Rönesans TR, Güneş TR, Medical EN; 12'şer asetat) ekler.

   D → TEST EŞLEMESİ
     D01 editör, PDF ve PPTX aynı güncel içerik ...... bu dosya: D01 (otomatik onarım / toplu iyileştirme sonrası, S0'a geri alınmış hâl, S0'dan toplu koşu; asetat
                                                       satırı + tablo hücresi + konuşmacı notu; onarımın değiştirdiği satırın eski hâli çıktıda yok,
                                                       geri alınınca eski hâl döner, yenisi gider)
     D02 iç işaret/kod sunuma sızmaz ................. sunum-93-bayat.js: D02 + D02-pptx (otomatik onarımdan sonra; asetat, not, PDF, PPTX);
                                                       bu dosya: D02-toplu (toplu iyileştirme ve ikinci turdan sonra; D08'in hizmet hatalı desteleri)
     D03 atıf numaraları = kaynakça ................... bu dosya: D03 (her aşamada; kayıt eşlemesi n ↔ adres; atıf bulgusu yok)
     D04 onarımdan sonra gündem güncel ............... sunum-93-bayat.js: D04 (onarım başlığı değiştirir → gündem + kapak notu izler; geri al üçünü
                                                       birlikte döndürür); bu dosya: D04-esit (her aşamada gündem = güncel başlıklar, editör/PDF/PPTX)
     D05 üç deste her aşamada tam 12 asetat .......... bu dosya: D05 (sunum-93-bayat.js SIZ1 yalnız otomatik onarım sonrasını sayar)
     D06 onarımdan sonra yeni P0/P1 yok ............... bu dosya: D06
     D07 otomatik ↔ toplu akış tutarlı ............... bu dosya: D07 (aynı durumdan: aynı işler, aynı sonuç metni, koşu başına tek geri al adımı);
                                                       sunum-93-onarim.js C16 (çağrı sayıları), sunum-93-bayat.js C11 (temiz desteye ikinci koşu)
     D08 model/arama hizmeti yok ≠ içerik kararı ..... bu dosya: D08 (üç destede üç hata biçimi: anahtar yok, HTTP 503, zaman aşımı);
                                                       sunum-93-onarim.js C01/C02/C05/S-C05 (sentetik destelerde biçim/hizmet hataları)
     D09 #92 gerilemeleri ............................. tam regresyon koşusu (bu dosya değil)

   NE SINAR (taklit olan yalnız sağlayıcı yanıtıdır; üretim hattı, plan, uygulama, denetim, pencere, PDF kutusu ve PPTX gerçek uygulama yoludur):
     A bölümü — karşılaştırıcıların kendi sınaması (ağ/tarayıcı yok): D01 satır eşleyicisi, D03 atıf denetleyicisi, D06 yeni kritik bulgu
                hesabı yanlışı yakalar, doğruya ses çıkarmaz (karşılaştırıcı hiçbir şey yakalamıyorsa testler boşuna geçerdi).
     U bölümü — GERÇEK Chrome, üç fixture AYNI sayfada art arda; taklit model sunum-93-bayat.js'nin KES'i (uzun maddeyi son yan cümle sınırından
                keser). Aşamalar: S0 (üretim, onarımdan önce: teslim öncesi onarımın planladığı an) → A (otomatik onarım bitti) → AB (tümünü
                iyileştir; model onayı verilir, onay isteyen hiçbir seçenek işaretlenmez) → C (ikinci tur = yeniden QA + yeniden iyileştir) →
                S0'a geri al → B (S0'dan tek toplu koşu) → bir geri al. Bu fixture'larda otomatik onarım uygulanabilen her şeyi zaten yapar; AB ve
                C'de kalan model önerileri "yeterli kanıt yok" döner, uygula kapalı kalır. "Toplu onarımdan sonra" sınamaları bu yüzden B'yi de kapsar.
                Fotoğraf sunucusu da sağlayıcıdır: taklit adres (img.test) sayfa içinde 1×1 PNG döner (pptx() açıklaması: sanal saat yarışı).
                Yönetmen puanlaması (critique) deste düzeyinde ve eşzamansızdır: S0'dan sonra gelebilir, geri al onu geri almaz (D07 ayırır).
     H bölümü — GERÇEK Chrome, D08: toplu_onar / kanit_ara / final_qa (ve Güneş'te puanlama, fotoğraf araması) kullanılamaz.
                #93 kalan (K5-2): arama adayı aynı zamanda model işiyse arama hizmeti hatası artık sessiz kalmaz: önizleme ve sonuç kartı
                `[data-im-arahata="<durum>"]` "web araması yapılamadı" der; sayım ("yeniden denenebilir") ve içerik kararı değişmez, "çözüldü"
                sayılmaz. Düğüm düzeyinde tests/sunum-93-durum.js K5-2 sınar; bu dosyanın D08 iddiaları değişmedi.
     Önce/sonra tablosu: B93_ONCESONRA=<dosya> verilirse aynı koşudan yazılır (D-TABLO).

   NE SINAMAZ: canlı Gemini/Groq/Tavily çağrısı YOK; taklit model kalite kanıtı değildir; fixture'lar canlı v92 destelerinin PPTX'inden geri
   kurulmuş SENTETİK pasajlı yanıtlardır (yerel kanıt, canlı başarı değildir). PDF için Chrome'un yazdırma çıktısı değil yazdırma KUTUSUNUN metni
   okunur. Chrome yoksa U/H bölümleri, pptxgenjs paketi yoksa PPTX karşılaştırmaları ATLANDI yazar ve GEÇTİ sayılmaz. */
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { pathToFileURL } = require('url');
const { makeRunner } = require('./_ts-extract.js');
const { TESLIM } = require('./_teslim-guncel.js');      /* #96-E2E: güncel sunucunun sürüm/derleme/teslim kapısı */
const { test, summary } = makeRunner();
const { CHROME, read, duzenek, yeniSunucu } = require('./_capraz-duzenek.js');

const BUNDLE = [process.env.PPTXGEN_BUNDLE, path.join(__dirname, '..', 'node_modules/pptxgenjs/dist/pptxgen.bundle.js')].filter(Boolean).find((p) => fs.existsSync(p)) || null;
const cut = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return s.slice(i, j); };

/* sunum-93-bayat.js'nin D02 tarayıcısı, pencere okuyucusu (ORTAK), taklit model (KES) ve ZIP okuyucusu YENİDEN YAZILMAZ: o dosyanın kaynağından
   dilimlenir (tek tanım; tarayıcının kendi sınaması orada A3). Dilim sınırı değişirse burada "bulunamadı" diye düşer. */
const BAYAT = read('tests/sunum-93-bayat.js');
const unzip = new Function('zlib', 'assert', 'return (' + cut(BAYAT, 'const unzip = ', '\n};\n').slice('const unzip = '.length) + '\n});')(zlib, assert);
const xmlMetin = new Function('return (' + cut(BAYAT, 'const xmlMetin = ', ';\n').slice('const xmlMetin = '.length) + ');')();
const icIz = new Function('return (' + cut(BAYAT, 'const icIz = ', '\n};\n').slice('const icIz = '.length) + '\n});')();
const ORTAK_SRC = cut(BAYAT, 'const ORTAK = ', '\n/* taklit model').slice('const ORTAK = '.length).replace(/;\s*$/, '');
const KES_SRC = cut(BAYAT, 'const KES = ', '\n\n/* ====').slice('const KES = '.length).replace(/;\s*$/, '');

/* ================= ortak yardımcılar (Node tarafı) ================= */
const N = (s) => String(s == null ? '' : s).replace(/\s+/g, '');
/* görünür satırlar: öğe metninin satırları + tablo hücreleri (sayfada tablo JSON'u kendi satırında gelir) */
const satirlar = (yazi) => { const out = [];
  String(yazi || '').split('\n').forEach((l) => { l = l.trim(); if (!l) return;
    if (/^\{"headers"/.test(l)) { let t = null; try { t = JSON.parse(l); } catch (e) { t = null; }
      if (t) { [].concat(t.headers || [], ...(t.rows || [])).forEach((c) => { c = String(c == null ? '' : c).trim(); if (c) out.push(c); }); return; } }
    out.push(l); });
  return out; };
const eksikler = (L, metin) => { const M = N(metin); return L.filter((l) => M.indexOf(N(l)) < 0); };
const pptxAc = (b64) => { const z = unzip(Buffer.from(b64, 'base64')); return { z, sl: Object.keys(z).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).length,
  s: (i) => (z['ppt/slides/slide' + (i + 1) + '.xml'] ? xmlMetin(z['ppt/slides/slide' + (i + 1) + '.xml']) : null), n: (i) => (z['ppt/notesSlides/notesSlide' + (i + 1) + '.xml'] ? xmlMetin(z['ppt/notesSlides/notesSlide' + (i + 1) + '.xml']) : '') }; };
/* D01: her asetatın görünür satırları PDF kutusunda ve PPTX asetatında, not satırları PPTX notunda (boşluk farkı yok sayılır) */
const ciktiEksik = (metin, pdf, px) => { const bul = [];
  metin.forEach((s, i) => { const L = satirlar(s.yazi), nl = String(s.notes || '').split('\n').map((x) => x.trim()).filter(Boolean);
    if (pdf) eksikler(L, pdf[i]).forEach((l) => bul.push('pdf ' + (i + 1) + ': ' + l.slice(0, 80)));
    if (px) { const xs = px.s(i); if (xs == null) bul.push('pptx ' + (i + 1) + ': asetat yok'); else eksikler(L, xs).forEach((l) => bul.push('pptx ' + (i + 1) + ': ' + l.slice(0, 80)));
      eksikler(nl, px.n(i)).forEach((l) => bul.push('pptx-not ' + (i + 1) + ': ' + l.slice(0, 80))); } });
  return bul; };
/* iki durum arasında değişen görünür satırlar (asetat kimliğiyle): eski = önceki durumda olup yenisinde hiçbir satırın içinde geçmeyen */
const degisen = (M0, M1) => { const o = [];
  M1.forEach((s1, i) => { const j = M0.findIndex((x) => x.id === s1.id); if (j < 0) return; const L0 = satirlar(M0[j].yazi), L1 = satirlar(s1.yazi), N0 = L0.map(N), N1 = L1.map(N);
    const eski = L0.filter((l) => !N1.some((m) => m.indexOf(N(l)) >= 0)), yeni = L1.filter((l) => !N0.some((m) => m.indexOf(N(l)) >= 0));
    if (eski.length || yeni.length) o.push({ i0: j, i1: i, id: s1.id, eski, yeni }); });
  return o; };
/* D03: [n], [n, m], [n–m] */
const atiflar = (t) => { const o = []; (String(t || '').match(/\[\d{1,2}(?:\s*[,–-]\s*\d{1,2})*\]/g) || []).forEach((m) => m.slice(1, -1).split(/\s*,\s*/).forEach((p) => { const a = p.split(/\s*[–-]\s*/).map(Number); if (a.length === 2) { for (let k = a[0]; k <= a[1]; k++) o.push(k); } else o.push(a[0]); })); return o; };
const cozUrl = (a) => { try { return decodeURI(a); } catch (e) { return a; } };      /* kaynakça satırı adresi okunur biçimde (%C3%BC → ü) yazar */
const ATIF_KOD = /^(CITATION_REF_MISSING|CITE_UNMAPPED|CITATION_NOT_IN_SOURCES|CITATION_PLACEHOLDER)$/;
const atifDenetle = (D) => { const h = [], refs = D.metin.filter((s) => s.lay === 'refs'); if (refs.length !== 1) return ['kaynakça asetatı sayısı ' + refs.length];
  const sat = refs[0].madde, no = sat.map((m) => +((/^\[(\d{1,2})\]\s/.exec(m) || [0, 0])[1]));
  if (!no.length) h.push('kaynakça boş'); no.forEach((n, i) => { if (n !== i + 1) h.push('kaynakça sırası ' + (i + 1) + ' → [' + n + ']'); });
  const at = {}; D.metin.forEach((s, i) => { if (s.lay === 'refs') return; atiflar(s.yazi).concat(atiflar(s.notes)).forEach((n) => { (at[n] = at[n] || []).push(i + 1); }); });
  Object.keys(at).forEach((n) => { if (no.indexOf(+n) < 0) h.push('kaynakçada olmayan atıf [' + n + '] asetat ' + at[n].join(',')); });
  no.forEach((n) => { if (!at[n]) h.push('hiçbir yerde atfı olmayan kaynakça satırı [' + n + ']'); });
  no.forEach((n, i) => { const k = D.kaynak.filter((x) => x.n === n); if (k.length !== 1) h.push('kayıtta n=' + n + ' olan kaynak ' + k.length); else if (k[0].url && [k[0].url, cozUrl(k[0].url)].every((a) => N(sat[i]).indexOf(N(a)) < 0)) h.push('[' + n + '] satırı kayıttaki adresi taşımıyor'); });
  D.qa.filter((x) => ATIF_KOD.test(x.code)).forEach((x) => h.push('atıf bulgusu ' + x.k));
  return h; };
/* D06: önce (d0) → sonra (d1). Kapı kodu (P0 = QA_KRITIK/error, P1 = YK_P1/sayılı doğrulanmamış), kapı sayısı ve tek tek bulgu (error ya da
   öncelik kritik/yüksek; anahtar kod@asetat KİMLİĞİ + düzey) */
const yuksek = (q) => q.filter((x) => x.sev === 'error' || x.pri === 'kritik' || x.pri === 'yuksek').map((x) => x.k + ':' + (x.pri === 'kritik' ? 'kritik' : x.sev === 'error' ? 'error' : x.pri));
const yeniKritik = (d0, d1) => { const o = [];
  d1.yk.kod0.filter((c) => d0.yk.kod0.indexOf(c) < 0).forEach((c) => o.push('yeni P0 kodu ' + c));
  d1.yk.kod1.filter((c) => d0.yk.kod0.indexOf(c) < 0 && d0.yk.kod1.indexOf(c) < 0).forEach((c) => o.push('yeni P1 kodu ' + c));
  if (d1.yk.p0 > d0.yk.p0) o.push('P0 sayısı ' + d0.yk.p0 + ' → ' + d1.yk.p0); if (d1.yk.p1 > d0.yk.p1) o.push('P1 sayısı ' + d0.yk.p1 + ' → ' + d1.yk.p1);
  const Y0 = yuksek(d0.qa); yuksek(d1.qa).filter((k) => Y0.indexOf(k) < 0).forEach((k) => o.push('yeni kritik/yüksek bulgu ' + k));
  return o; };
const kodu = (k) => String(k || '').split('@')[0];

/* ================= A: karşılaştırıcıların kendi sınaması ================= */
test('A1 D01 satır eşleyicisi: boşluk/satır bölünmesi farkını yok sayar, eksik ya da bayat satırı yakalar; tablo hücreleri ayrı satırdır; değişen satır eski/yeni diye ayrılır', () => {
  const M = [{ id: 'a', yazi: 'Başlık\nBirinci madde [1]\n{"headers":["","Var"],"rows":[["Test +","Gerçek pozitif"]]}', notes: 'Not cümlesi.\nAyrıntı: ikinci satır.' }];
  assert.deepEqual(satirlar(M[0].yazi), ['Başlık', 'Birinci madde [1]', 'Var', 'Test +', 'Gerçek pozitif']);
  const px = { s: () => 'Başlık Birinci  madde [ 1]  Var Test + Gerçek pozitif', n: () => 'Not cümlesi. Ayrıntı: ikinci satır.' };
  assert.deepEqual(ciktiEksik(M, ['BaşlıkBirinci madde [1]VarTest +Gerçek pozitif'], px), [], 'bölünmüş koşu ve boşluk farkı sorun değil');
  assert.deepEqual(ciktiEksik(M, ['Başlık Birinci madde [1] Var Test +'], px), ['pdf 1: Gerçek pozitif'], 'eksik tablo hücresi');
  assert.deepEqual(ciktiEksik(M, null, { s: px.s, n: () => 'Not cümlesi.' }), ['pptx-not 1: Ayrıntı: ikinci satır.'], 'eksik not satırı');
  assert.deepEqual(ciktiEksik(M, null, { s: () => null, n: px.n }), ['pptx 1: asetat yok']);
  const d = degisen([{ id: 'a', yazi: 'Uzun madde, kuyruğu var.\nAynı' }], [{ id: 'a', yazi: 'Uzun madde.\nAynı' }]);
  assert.deepEqual(d, [{ i0: 0, i1: 0, id: 'a', eski: ['Uzun madde, kuyruğu var.'], yeni: ['Uzun madde.'] }]);
  assert.deepEqual(degisen([{ id: 'a', yazi: 'X' }], [{ id: 'a', yazi: 'X' }]), []);
});
test('A2 D03 atıf denetleyicisi: kaynakçada olmayan atıf, atlanan numara, atıfsız kaynakça satırı, kayıtta olmayan numara ve atıf bulgusu yakalanır; tutarlı deste temiz', () => {
  const D = (over) => Object.assign({ metin: [{ lay: 'cover', yazi: 'K', notes: '' }, { lay: 'list', yazi: 'A [1]\nB [2, 3]', notes: '' }, { lay: 'two', yazi: 'C [1–3]', notes: 'not [2]' },
    { lay: 'refs', yazi: '', notes: '', madde: ['[1] a.org. (2024). A. https://a.org/1', '[2] b.org. (t.y.). B. https://b.org/2', '[3] c.org. (2020). C. https://c.org/3'] }],
    kaynak: [{ sid: 'w1', n: 1, url: 'https://a.org/1' }, { sid: 'w2', n: 2, url: 'https://b.org/2' }, { sid: 'w3', n: 3, url: 'https://c.org/3' }], qa: [] }, over || {});
  assert.deepEqual(atifDenetle(D()), []);
  assert.deepEqual(atiflar('x [3, 5, 6] y [1–3] z [2024] [12]'), [3, 5, 6, 1, 2, 3, 12], 'yıl atıf değildir');
  const d1 = D(); d1.metin[1].yazi += '\nD [4]'; assert.deepEqual(atifDenetle(d1), ['kaynakçada olmayan atıf [4] asetat 2']);
  const d2 = D(); d2.metin[3].madde = [d2.metin[3].madde[0], d2.metin[3].madde[2]]; assert.ok(atifDenetle(d2).some((x) => /kaynakça sırası 2 → \[3\]/.test(x)) && atifDenetle(d2).some((x) => /kaynakçada olmayan atıf \[2\]/.test(x)));
  const d3 = D(); d3.metin[1].yazi = 'A [1]'; d3.metin[2].yazi = 'C [1]'; d3.metin[2].notes = ''; assert.deepEqual(atifDenetle(d3), ['hiçbir yerde atfı olmayan kaynakça satırı [2]', 'hiçbir yerde atfı olmayan kaynakça satırı [3]']);
  const d4 = D(); d4.kaynak[1] = { sid: 'w2', n: 7, url: 'https://b.org/2' }; assert.deepEqual(atifDenetle(d4), ['kayıtta n=2 olan kaynak 0']);
  const d5 = D(); d5.kaynak[2] = { sid: 'w3', n: 3, url: 'https://baska.org/9' }; assert.deepEqual(atifDenetle(d5), ['[3] satırı kayıttaki adresi taşımıyor']);
  const d6 = D({ qa: [{ k: 'CITATION_REF_MISSING@x', code: 'CITATION_REF_MISSING' }] }); assert.deepEqual(atifDenetle(d6), ['atıf bulgusu CITATION_REF_MISSING@x']);
});
test('A3 D06 hesabı: yeni P0/P1 kodu, artan kapı sayısı, yeni ya da düzeyi yükselen kritik/yüksek bulgu yakalanır; azalan ya da aynı kalan liste temiz', () => {
  const d0 = { yk: { p0: 1, p1: 2, kod0: ['SECTION_DROPPED'], kod1: ['UNVERIFIED_NUMBERS'] }, qa: [{ k: 'SECTION_DROPPED@d', pri: 'kritik', sev: 'error' }, { k: 'UNVERIFIED_NUMBERS@s5', pri: 'orta', sev: 'warning' }, { k: 'LONG_BULLETS@s4', pri: 'dusuk', sev: 'info' }] };
  assert.deepEqual(yeniKritik(d0, d0), []);
  assert.deepEqual(yeniKritik(d0, { yk: { p0: 0, p1: 1, kod0: [], kod1: ['UNVERIFIED_NUMBERS'] }, qa: [d0.qa[1]] }), [], 'azalan liste');
  assert.deepEqual(yeniKritik(d0, { yk: { p0: 1, p1: 2, kod0: ['SECTION_DROPPED'], kod1: ['UNVERIFIED_NUMBERS', 'CITATION_MISMATCH'] }, qa: d0.qa }), ['yeni P1 kodu CITATION_MISMATCH']);
  assert.deepEqual(yeniKritik(d0, { yk: { p0: 2, p1: 2, kod0: ['SECTION_DROPPED'], kod1: ['UNVERIFIED_NUMBERS'] }, qa: d0.qa }), ['P0 sayısı 1 → 2']);
  assert.deepEqual(yeniKritik(d0, { yk: d0.yk, qa: d0.qa.concat([{ k: 'TEXT_OVERFLOW@s7', pri: 'yuksek', sev: 'error' }]) }), ['yeni kritik/yüksek bulgu TEXT_OVERFLOW@s7:error']);
  assert.deepEqual(yeniKritik(d0, { yk: d0.yk, qa: [d0.qa[0], { k: 'UNVERIFIED_NUMBERS@s5', pri: 'yuksek', sev: 'error' }] }), ['yeni kritik/yüksek bulgu UNVERIFIED_NUMBERS@s5:error'], 'düzeyi yükselen');
});
test('A4 dilimlenen ortak parçalar (sunum-93-bayat.js): D02 tarayıcısı, ZIP okuyucu, pencere okuyucu ve taklit model çalışır biçimde alındı', () => {
  assert.deepEqual(icIz('Bu satır UNVERIFIED_NUMBERS taşıyor.'), ['kod:UNVERIFIED_NUMBERS']); assert.deepEqual(icIz('PPV = TP ÷ (TP + FP) [3]'), []);
  assert.equal(typeof unzip, 'function'); assert.equal(xmlMetin(Buffer.from('<a:t>A &amp; B</a:t><a:t>C</a:t>')), 'A & B C');
  const kes = new Function('return (' + KES_SRC + ');')(); const uzun = 'Bir iki üç dört beş altı yedi sekiz dokuz on on bir on iki, on üç on dört on beş on altı on yedi on sekiz on dokuz [2]';
  assert.equal(kes(uzun), 'Bir iki üç dört beş altı yedi sekiz dokuz on on bir on iki. [2]'); assert.equal(kes('Kısa madde [1]'), 'Kısa madde [1]');
  assert.match(ORTAK_SRC, /^function \(d, bekle, X\) \{/); assert.match(ORTAK_SRC, /return \{ dlg: dlg, tx: tx, ac: ac, kapat: kapat, oku: oku, qaL: qaL, kos: kos \};\n\}$/);
});

/* ================= Chrome düzeneği ================= */
const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n", CAPA = '  window.__S = { set:';
/* sayfaya ölçüm kancası: imPlan / imModel / imUygula SARILIR (davranış değişmez; yalnız kaydedilir). S0 = teslim öncesi otomatik onarımın plan
   kurduğu an (imOtoBasla içinde imPlan(d, L, true), imOtoIs === d): üretilmiş, henüz onarılmamış deste. */
const OLCUM = `(function () {
  if (window.__K) return 1;
  var oP = imPlan, oU = imUygula, oM = imModel;
  window.__K = []; window.__M = []; window.__S0 = null; window.__kip = 'oto'; window.__ENGEL = IM_ENGEL_TR; window.__MDURUM = IM_MDURUM_TR;
  window.__planOzet = function (P) { var an = function (is) { var si = is && (is.sid || (is.T && is.T.slId)); return is && is.x ? is.x.code + '@' + (si || 'd') : null; };      /* imUygula'nın izYap anahtarıyla aynı biçim: kod@asetat kimliği */
    return arr(P.oto).concat(arr(P.model)).map(function (is) { var c = is.x ? is.x.code : ''; return { k: an(is), tur: is.tur, code: c, onay: is.onay ? 1 : 0, secildi: is.secildi ? 1 : 0, red: is.red || null, redNeden: is.redNeden || null, servis: is.servis || null, oneri: is.P ? 1 : 0, ozel: is.I && is.I.ozel ? 1 : 0, sayi: ON_SAYI[c] ? 1 : 0, uyum: ON_UYUM[c] ? 1 : 0 }; }); };
  window.__durum = function (dd) { dd = dd || deck; var L = qaListe(dd).bulgu, y = yayinKarar(dd, teknikTazeSonuc(dd));
    return { n: dd.slides.length, undo: undoS.length, tk: !!teknikTazeSonuc(dd), kalite: dd.quality ? arr(dd.quality.issues).slice() : null, govde: JSON.stringify(dd.slides), kaynak: arr(dd.kaynaklar).map(function (k) { return { sid: k.sid, n: k.n, url: k.url || '' }; }),
      qa: L.map(function (x) { var s = x.slideIndex != null ? dd.slides[x.slideIndex] : null; return { k: x.code + '@' + (s ? s.id : 'd'), no: s ? x.slideIndex + 1 : 0, code: x.code, pri: x.priority, sev: x.severity, why: String(x.why || '').slice(0, 400), eksikAd: x.eksikAd ? x.eksikAd.slice(0, 8) : undefined }; }),
      yk: { durum: y.durum, p0: y.p0, p1: y.p1, p2: y.p2, kod0: y.kod.p0.slice(), kod1: y.kod.p1.slice(), eksik: y.eksik.slice() },
      metin: dd.slides.map(function (s) { return { id: s.id, lay: s.lay, v: s.v, t: titleOf(s) || '', notes: s.notes || '', madde: slaytMaddeleri(s), yazi: arr(s.els).filter(function (e) { return e && !e.muted; }).map(function (e) { return (typeof e.text === 'string' ? e.text : '') + (e.table ? '\\n' + JSON.stringify(e.table) : ''); }).join('\\n') }; }),
      gundem: { asetat: dd.slides[1] ? slaytMaddeleri(dd.slides[1]) : [], baslik: gundemBasliklar(dd.slides), oto: !!(dd.slides[1] && Array.isArray(dd.slides[1].gundem)) } }; };
  imPlan = function (dd, L, oz) { var P = oP.apply(this, arguments);
    if (oz === true && arguments.length < 4 && imOtoIs === dd && !window.__S0) { window.__S0 = window.__durum(dd); window.__S0.plan = window.__planOzet(P); window.__S0.engel = Object.keys(P.engel || {}).map(function (id) { return [id, P.engel[id]]; }); }
    return P; };
  imModel = function (P, dd, c) { var k = window.__kip, n = arr(P.model).length; return oM.apply(this, arguments).then(function (m) { window.__M.push({ kip: k, durum: m && m.durum, is: n, neden: m && m.neden || '' }); return m; }); };
  imUygula = function (P, dd) { var u0 = undoS.length, kip = window.__kip, plan = window.__planOzet(P), r = oU.apply(this, arguments);
    window.__K.push({ kip: kip, plan: plan, engel: Object.keys(P.engel || {}).map(function (id) { return [id, P.engel[id]]; }), elle: arr(P.elle).map(function (x) { return [x.id, x.code, x.severity]; }),
      yap: r && r.yapilan ? r.yapilan.slice() : [], iz: r && r.izYap ? r.izYap.slice() : [], servis: r && r.servis || 0, red: r && r.red || 0, bekleyen: r && r.bekleyen || 0, geri: r && r.geriAlinan || 0, cozulmedi: r && r.cozulmedi || 0, baska: r && r.baskaCozdu || 0, u: [u0, undoS.length], adim: !!(r && r.before) });
    return r; };
  return 1; })()`;
const fx = (ad, hata) => { const y93 = 'tests/fixtures/sunum-93-' + ad + '.json', F = JSON.parse(read(fs.existsSync(path.join(__dirname, '..', y93)) ? y93 : 'tests/fixtures/sunum-95r2-' + ad + '.json'));      /* #95-R2 §11: çıktı kipinde sentetik finans/ml/belge */
  if (/^(ronesans|gunes|medical)$/.test(ad)) assert.equal(F.n, 12); else assert.ok(F.n >= 3 && F.n <= 15, ad + ' n'); return { ad, konu: F.konu, dil: F.dil, n: F.n, istek: F.istek || null, sunucu: F.sunucu, hata: hata || null }; };
const sayfaKur = (Z, port, govdeF, G, pptx) => { let h = Z.sayfa('ok', port, 0, 'await (' + govdeF.toString() + ')(S, R, d, bekle, sakin, dur, TEMA, ' + JSON.stringify(G).replace(/</g, '\\u003c') + ');');
  assert.equal(h.split(CAPA).length, 2, 'kanca yeri'); h = h.replace(CAPA, () => KANCA + CAPA);
  if (pptx && BUNDLE) h = h.replace('<pre id="diag"></pre>', () => '<script src="' + pathToFileURL(BUNDLE).href + '"></script>\n<pre id="diag"></pre>');
  return h; };

/* sayfa gövdesi (U ve H ortak). G.tam: U aşamaları (AB, C, S0'a geri, B); değilse yalnız A + tek toplu koşu (H) */
const GOVDE = async function (S, R, d, bekle, sakin, dur, TEMA, G) {
  window.currentUserProfile = { department: 'Kamu Yönetimi', full_name: 'Deneme' }; window.print = function () {};
  var F = null, GID = [], X = window.__X, O = (0, eval)('(' + G.ortak + ')')(d, bekle, X), kes = (0, eval)('(' + G.kes + ')'), Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); };
  var foto = function (i, k, q) { return { id: 'f' + i + k, alt: q + ' photo ' + k, w: 1200, h: 800, thumb: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', large: 'https://img.test/' + i + '-' + k + '.jpg', photographer: 'T', page: 'https://commons.wikimedia.org/wiki/File:' + i + '-' + k, source: 'Wikimedia Commons', source_url: 'https://commons.wikimedia.org', license: 'CC BY', license_url: '', title: q, skor: 0.8 - k * 0.1, i: i }; };
  var http = function (st) { var e = new Error('Edge Function returned a non-2xx status code'); e.name = 'FunctionsHttpError'; e.context = { status: st }; return Promise.resolve({ data: null, error: e }); };
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}, h = (F && F.hata) || {}; GID.push(name + ':' + (b.action || ''));
    if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { var sv = JSON.parse(JSON.stringify(F.sunucu));
      /* #95-R4 B02-B: gerçek sunucu her üretimde ek çağrı bileti (engine.ek) döndürür; teslim öncesi otomatik toplu onarım ancak biletle gider. Taklit toplu_onar bileti sınamaz. */
      /* #CIC-HK: gerçek sunucu yanıtı (engine.kapi, gereksinim, CIC nesneleri, kalite kararları) DEĞİŞTİRİLMEZ. Taklit edilen yalnız teknik alanlardır ve her biri
         burada adıyla kaydedilir: (1) engine.surum/derleme/kapi — YALNIZ kaydı eski sunucuda alınmış fixture'da (sunum-95r2-cico*) yok; (2) engine.ek bileti (imza sırrı yok). */
      var e0 = sv.engine || {}, tk = []; if (!(e0.kapi && e0.derleme && e0.surum)) { sv.engine = Object.assign({}, e0, G.teslim); tk.push('surum', 'derleme', 'kapi(taklit: eski sunucu kaydında yok)'); } if (!(sv.engine && sv.engine.ek)) { sv.engine = Object.assign({}, sv.engine, { ek: { p: '{"v":1,"taklit":1}', sig: '0'.repeat(64) } }); tk.push('ek'); }
      window.__ISTEK = { topic: b.topic, slideCount: b.slideCount, language: b.language, instructions: b.instructions, taklit: tk }; r({ data: sv, error: null }); }, 300); });
    if (name === 'sunum-research' && b.action === 'illustrate') { if (h.foto) return http(503); var c = []; b.slides.forEach(function (s) { [0, 1, 2].forEach(function (k) { c.push(foto(s.i, k, s.entity || s.q || s.title)); }); }); return Promise.resolve({ data: { photos: [], cands: c, sayim: {} }, error: null }); }
    if (name === 'sunum-research' && b.action === 'toplu_onar') {
      if (h.toplu === 'anahtar') return Promise.resolve({ data: { v: 1, durum: 'hata', rid: 'r93', oneriler: [], deneme: [], neden: 'gemini_anahtar_yok+groq_anahtar_yok' }, error: null });      /* sunucu zarfı: iki sağlayıcının da anahtarı yok */
      if (h.toplu === '503') return http(503);
      if (h.toplu === 'zaman') return new Promise(function () {});      /* yanıt hiç gelmez: istemcinin IM_MS sınırı */
      return Promise.resolve({ data: { v: 1, durum: 'tamam', saglayici: 'gemini', yedek: false, oneriler: b.isler.map(function (j, i) { var t = j.hedefler[0], y = t.metin.split('\n').map(kes).join('\n');
        return { i: i, oneri: { issue_code: j.kod, proposal_type: y === t.metin ? 'insufficient_evidence' : 'wording_only', targets: y === t.metin ? [] : [{ element_id: t.element_id, expected_text_hash: t.hash, replacement_text: y }], evidence: [], preserved_facts: [], added_facts: [], reason: 'Kısa gerekçe.', limitations: [] } }; }) }, error: null }); }
    if (name === 'sunum-research' && b.action === 'kanit_ara') return Promise.resolve({ data: { v: 1, durum: h.ara ? 'anahtar' : 'tamam', adaylar: [] }, error: null });
    if (name === 'sunum-research' && b.action === 'final_qa') return h.fq === 'anahtar' ? Promise.resolve({ data: { v: 2, durum: 'yapilandirilmadi' }, error: null }) : h.fq ? http(503) : Promise.resolve({ data: {}, error: null });
    if (b.action === 'critique') return h.puan ? http(503) : Promise.resolve({ data: { version: 11, quality: { score: 81, issues: ['weak_grounding'], pass: true } } });
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  /* fotoğraf sunucusu da sağlayıcıdır: taklit adresler (img.test) gerçek bir PNG döndürür. Yoksa PPTX aktarımı fotoğrafı düşürüp kayda
     EXPORT_IMG_DROPPED (error) yazar; o bulgu onarımla değil düzenekle ilgilidir ve D06/D07 karşılaştırmasını bozar. */
  var fetch0 = window.fetch, PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  window.fetch = function (u, o) { var a = String(u && u.url || u || ''); if (a.indexOf('https://img.test/') === 0) { var b = atob(PNG), x = new Uint8Array(b.length); for (var q = 0; q < b.length; q++) x[q] = b.charCodeAt(q);
      return Promise.resolve(new Response(new Blob([x], { type: 'image/png' }), { status: 200, headers: { 'content-type': 'image/png' } })); } return fetch0.apply(this, arguments); };
  if (window.PptxGenJS) { window.__pptx = []; window.PptxGenJS.prototype.writeFile = function (o) { return this.write({ outputType: 'base64' }).then(function (b) { window.__pptx.push(b); return o && o.fileName; }); }; }
  await sakin(); S.temaSec(TEMA); await sakin(); X.ic(G.olcum);
  /* durgun = otomatik onarım, son denetim, kanıt işi ve puanlama bitti, geri al yığını iki ölçümde aynı. Son sütun (pencere durumu imS) yalnız
     tanı içindir: önizlemede bırakılmış pencere durumu arka plan işi değildir. */
  var IZ = 'JSON.stringify([imOtoIs ? 1 : 0, fqKos ? 1 : 0, typeof fqIsVar === "function" && fqIsVar(deck) ? 1 : 0, kaliteBusy ? 1 : 0, undoS.length, imS ? 1 : 0])';
  var stabil = async function () { var once = null; for (var k = 0; k < 120; k++) { var a = X.ic(IZ); if (a === once && /^\[0,0,0,0,\d+,[01]\]$/.test(a)) return k; once = a; await bekle(2500); } return 'durulmadı ' + once; };
  var pdf = async function () { var b = d.querySelector('[data-pdf]'); if (!b) return null; b.click(); await bekle(700); var pb = d.querySelector('[data-print]'), o = pb ? [].slice.call(pb.children).map(function (c) { return c.textContent.replace(/\s+/g, ' ').trim(); }) : null;
    if (G.pdfHtml && pb) { R.pdfHtml = R.pdfHtml || []; R.pdfHtml.push({ i: R.u.length, css: [].map.call(d.querySelectorAll('style'), function (s) { return s.textContent; }).join('\n'), link: [].map.call(d.querySelectorAll('link[rel=stylesheet]'), function (l) { return l.href; }), html: pb.outerHTML }); }      /* #95-R1 §10: B93_PDF ile gerçek yazdırma kutusu (DOM + CSS) dışarı alınır; test sonucu değişmez */
    window.dispatchEvent(new Event('afterprint')); d.body.classList.remove('axu-print'); await bekle(100); return o; };
  /* gorselVeri fotoğrafı FileReader ile okur ve 12 sn zaman sınırı koyar; sanal saatte (--virtual-time-budget) okuma sürerken saat o sınıra
     atlayabiliyor ve aktarım bütün fotoğrafları düşürüp EXPORT_IMG_DROPPED yazıyor (aynı deste, aynı adres, önceki aktarımda sorunsuz). Bu
     düzenek kaynaklıdır: ürünün kendi önerisi gibi ("yeniden dışa aktar") en çok iki kez yeniden aktarılır ve sayılır (R.pptxTekrar). Fotoğraf
     her denemede düşerse bulgu kalır ve D06/D07 düşer. */
  var dustu = 'qaListe(deck).bulgu.some(function (x) { return x.code === "EXPORT_IMG_DROPPED"; })';
  var pptx = async function () { if (!window.PptxGenJS) return null; var n0 = window.__pptx.length;
    try { for (var t = 0; t < 3; t++) { var n1 = window.__pptx.length; await X.ic('exportPptx(null)'); if (window.__pptx.length === n1) await X.ic('exportPptx(null)'); if (!X.ic(dustu)) break; if (t < 2) R.pptxTekrar = (R.pptxTekrar || 0) + 1; } }
    catch (e) { return { hata: String(e && e.message || e) }; } return window.__pptx.length > n0 ? window.__pptx[window.__pptx.length - 1] : null; };
  var durum = function () { return X.ic('window.__durum()'); };
  /* "Acadia ile tümünü iyileştir": model onayı verilir (onay kutusu "onayla ve öneri al"), onay isteyen HİÇBİR seçenek işaretlenmez, uygula */
  var toplu = async function (kip) { X.ic('window.__kip = ' + JSON.stringify(kip) + '; 1'); var k0 = X.ic('window.__K.length'), m0 = X.ic('window.__M.length'), u0 = X.ic('undoS.length'), g0 = GID.length;
    var g = await O.ac(), b = g && g.querySelector('[data-im-hepsi]'), o = { kip: kip };
    if (!b) { o.yok = 1; o.p = O.oku(); await O.kapat(); return o; }
    b.click(); await bekle(150); o.plan = X.ic('imS && imS.P ? window.__planOzet(imS.P) : null'); o.on = O.oku();
    var gn = g.querySelector('[data-im-gonder]'); if (gn) { gn.click(); for (var k = 0; k < 4400 && X.ic('imS && imS.durum') !== 'pv'; k++) await bekle(25); await bekle(100); }
    o.pv = O.oku(); o.pvMetin = O.tx(g.querySelector('[data-im-pv]')) || ''; o.pvYeniden = !!g.querySelector('[data-im-pv] [data-im-yeniden]');
    o.planPv = X.ic('imS && imS.P ? window.__planOzet(imS.P) : null'); o.engel = X.ic('imS && imS.P ? Object.keys(imS.P.engel || {}).map(function (id) { return [id, imS.P.engel[id]]; }) : []');
    o.elle = X.ic('imS && imS.P ? arr(imS.P.elle).map(function (x) { return [x.id, x.code, x.severity]; }) : []'); o.mdurum = X.ic('imS ? imS.mdurum || null : null');
    o.servisSatir = [].slice.call(g.querySelectorAll('[data-im-servis]')).map(function (e) { return [e.getAttribute('data-im-red'), e.getAttribute('data-im-servis'), O.tx(e)]; });
    var u = g.querySelector('[data-im-uygula]'); o.uyguDis = !u || u.disabled; if (u && !u.disabled) { u.click(); await bekle(400); }
    o.son = O.oku(); o.sonMetin = O.tx(g.querySelector('[data-im-sonuc]')) || ''; o.yeniden = !!g.querySelector('[data-im-sonuc] [data-im-yeniden]'); o.pencere = O.tx(g) || '';
    await O.kapat(); await bekle(800);
    o.K = X.ic('window.__K').slice(k0); o.M = X.ic('window.__M').slice(m0); o.undo = X.ic('undoS.length') - u0; o.gid = GID.slice(g0); o.d = durum(); return o; };
  var cikti = async function (o) { o.pdf = await pdf(); if (G.pptx) o.pptx = await pptx(); o.lay = X.ic('deck.slides.map(function (s) { var h = arr(s.els).filter(function (e) { return e.type === "h" && !e.muted; })[0], k = null; if (h) { fitKutu(s); fitBox.innerHTML = elHTML(h, false); var nn = fitBox.firstChild; if (nn) { nn.style.height = "auto"; k = sozBolunuyorN(nn, h.w); } fitBox.innerHTML = ""; } return [s.lay, s.v == null ? "" : s.v, arr(s.els).map(function (e) { return e.type; }).join(","), h ? [h.size, h.w, k, String(h.text).slice(0, 30)] : null]; })'); return o; };
  var uret = async function (i) { F = G.fx[i]; X.ic('window.__S0 = null; window.__kip = "oto"; 1'); var g0 = GID.length, k0 = X.ic('window.__K.length'), m0 = X.ic('window.__M.length');
    await window.axSunumPlot({ topic: (F.istek && F.istek.topic) || F.konu, n: (F.istek && +F.istek.slideCount) || F.n || 12 }); var nt0 = Qp('[data-pl-not]'); if (nt0 && F.istek && F.istek.instructions) { nt0.value = F.istek.instructions; nt0.dispatchEvent(new Event('input', { bubbles: true })); } var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
    var ls = Qp('input[name=pl-lang][value=' + (((F.istek && F.istek.language) || F.dil) === 'en' ? 'en' : 'tr') + ']'); if (ls) { ls.checked = true; ls.dispatchEvent(new Event('change', { bubbles: true })); }
    Qp('[data-pl-go]').click(); await bekle(1500); var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(300);
    var pr = Qp('[data-pl-print]'); if (X.ic('deck.slides.length') > 0 && pr && pr.offsetParent !== null) pr.click();      /* dolu destede "yerine koy": AYNI deste nesnesi */
    await bekle(4000); await dur(3000); await bekle(6000);
    if (G.operator) { await stabil(); await O.ac(); window.__OPERATOR_HAZIR = 1; document.title = 'ACADEX-OPERATOR-HAZIR'; if (G.operator === 'dogrula') { var dlg0 = O.dlg(), tek = [].slice.call(dlg0.querySelectorAll('[data-im-tek]')).filter(function (b) { var k = b.closest ? b.closest('li, div, tr') : null; return k && /2\.323,50|Coşar/.test(k.textContent); })[0], onizleme = null, tikladi = 0;
      if (tek) { tek.click(); tikladi = 1; for (var q = 0; q < 160; q++) { await bekle(50); } onizleme = O.tx(O.dlg()) || ''; }      /* yalnız önizlemeye KADAR: uygula/onay/vazgeç düğmelerine dokunulmaz */
      R.operator = { tek: tikladi, onizleme: onizleme, hazir: 1, pencere: O.tx(O.dlg()) || '', oneri: X.ic('imS && imS.P ? window.__planOzet(imS.P) : null'), onaySayisi: X.ic('imS && imS.P ? arr(imS.P.oto).concat(arr(imS.P.model)).filter(function (x) { return x.onay; }).length : 0'), uygulanan: X.ic('undoS.length') }; return { ad: F.ad }; } return await new Promise(function () {}); }      /* v1 CIC onarım güvenliği: gerçek operatör durağı — Acadia penceresi açık, HİÇBİR onay/uygula tıklanmaz, sayfa açık kalır */
    var u = { ad: F.ad, hata: F.hata, st: [await stabil()] };
    await O.ac(); u.p0 = O.oku(); u.pencere0 = O.tx(O.dlg()) || ''; await O.kapat(); u.st.push(await stabil());      /* pencere açılınca kendiliğinden koşan işler (kanıt kontrolü) de bitsin */
    u.S0 = X.ic('window.__S0'); u.A = durum(); u.gidA = GID.slice(g0); u.KA = X.ic('window.__K').slice(k0); u.MA = X.ic('window.__M').slice(m0);
    u.istekGonderilen = X.ic('window.__ISTEK || null'); u.probe = G.probe ? (function () { try { return X.ic(G.probe); } catch (e) { return 'HATA ' + e.message; } })() : null; u.rapor = X.ic('(function () { var o = imRaporGor(deck); return { sat: o.sat.slice(), kosu: o.kosu, not: o.not || "" }; })()'); u.kara = X.ic('Object.keys(imBasarisiz)');
    u.puan = X.ic('deck.quality && typeof deck.quality.score === "number" ? deck.quality.score : null'); u.rozet = O.tx(d.querySelector('[data-kalite]'));
    u.fq = X.ic('(function () { var c = fqIz && fqIz.get(deck); return c && c.sonuc ? { durum: c.sonuc.durum, bulgu: (c.sonuc.bulgu || []).length } : null; })()'); u.sonqa = X.ic('deck.sonqa ? 1 : 0');
    u.fqMetin = O.tx(d.querySelector('[data-fq-durum]')) || O.tx(d.querySelector('[data-fq-son]')) || ''; u.fqAttr = (d.querySelector('[data-fq-durum]') || d.querySelector('[data-fq-son]') || { getAttribute: function () { return null; } }).getAttribute('data-fq-durum') || null;
    if (G.tam || G.cikti) await cikti(u.A);
    u.AB = await toplu('toplu'); if (G.tam) await cikti(u.AB.d); else if (G.cikti && u.AB.d) await cikti(u.AB.d);
    if (!G.tam) return u;
    u.C = await toplu('toplu2');
    /* S0'a geri al: otomatik + iki toplu koşunun bütün adımları; sonra S0'dan TEK toplu koşu (B) ve tek geri al */
    var adim = X.ic('undoS.length') - u.S0.undo; u.geriAdim = adim; for (var j = 0; j < adim; j++) { X.ic('undo(); 1'); await bekle(250); } await bekle(1000);
    u.G0 = await cikti(durum());
    u.B = await toplu('toplu-s0'); await cikti(u.B.d);
    if (u.B.undo > 0) { X.ic('undo(); 1'); await bekle(1000); } u.BG = durum();      /* B bir şey uygulamadıysa geri alınacak adımı da yoktur (S0'dan önceki adıma inilmez) */
    return u; };
  R.engel = X.ic('window.__ENGEL'); R.mdurum = X.ic('window.__MDURUM'); R.u = [];
  for (var i = 0; i < G.fx.length; i++) R.u.push(await uret(i));
  R.gid = GID.slice(); R.kalan = X.ic('[imOtoIs ? 1 : 0, fqKos ? 1 : 0]');
};

const dok = (ad, r) => { if (process.env.B93_DOK) fs.writeFileSync(path.join(process.env.B93_DOK, ad + '.json'), JSON.stringify(r, null, 1)); return r; };
const sayfaKos = async (ad, G, butce) => { const Z = duzenek({ ink: read('js/acadex-ink.js') }), H = yeniSunucu({ senkron: true }); await new Promise((r) => H.srv.listen(0, '127.0.0.1', r));
  try { return dok(ad, await Z.kos(ad + '.html', ad, sayfaKur(Z, H.srv.address().port, GOVDE, Object.assign({ ortak: ORTAK_SRC, kes: KES_SRC, olcum: OLCUM, teslim: TESLIM }, G), G.pptx), ['--window-size=1280,900', '--virtual-time-budget=' + (butce || 600000)])); }
  finally { H.srv.close(); Z.temizle(); } };
const tembel = (f) => { let p = null; return () => p || (p = f()); };
const hatasiz = (r) => { if (r.hata) throw new Error(r.hata); assert.ok(Array.isArray(r.u), 'sayfa sonucu yok'); return r; };
const ADLAR = ['ronesans', 'gunes', 'medical'];
/* D08 hata biçimleri: Rönesans = iki sağlayıcının da anahtarı yok (sunucu zarfı "hata") + son denetim yapılandırılmadı; Güneş = HTTP 503 (toplu onarım,
   son denetim, puanlama, fotoğraf araması); Medical = yanıt hiç gelmez (istemci süre sınırı) + son denetim 503. Üçünde de web kanıt araması anahtarsız. */
const HATA = { ronesans: { toplu: 'anahtar', fq: 'anahtar', ara: 1 }, gunes: { toplu: '503', fq: 1, ara: 1, puan: 1, foto: 1 }, medical: { toplu: 'zaman', fq: 1, ara: 1 } };
const MDURUM_BEK = { anahtar: 'hata', 503: 'hata', zaman: 'zaman' };
const asamalar = (u) => [['S0', u.S0], ['A', u.A], ['AB', u.AB && u.AB.d], ['C', u.C && u.C.d], ['S0-geri', u.G0], ['B', u.B && u.B.d], ['B-geri', u.BG]].filter((x) => x[1]);
const uyg = (p) => (p.tur === 'model' ? !p.sayi && !p.uyum : !p.onay && p.tur !== 'notbos');      /* imOtoBasla süzgeci (onay ve not yazımı yok; sayı/kaynağa uydurma modele gitmez) */
const anahtarlar = (K) => K.reduce((a, k) => a.concat(k.iz), []);
const metinIz = (K) => { const o = {}; K.forEach((k) => k.iz.forEach((z, i) => { if (z) o[z] = k.yap[i]; })); return o; };
const asetatGor = (D, id) => { const s = D.metin.find((x) => x.id === id); return s ? { t: s.t, yazi: s.yazi, notes: s.notes } : null; };

const bitir = () => summary();
/* #95-R2 §11 çıktı kipi: B95_CIKTI=<klasör> [B95_ADLAR=ronesans,gunes,medical,finans,ml,belge] → her deste için teslim (otomatik onarım sonrası, A) ve
   toplu iyileştirme sonrası (AB) yazdırma kutusu (DOM+CSS) ve PPTX dışarı yazılır; testler koşmaz. PDF'e çevirme düzenek dışında (Chrome --print-to-pdf). */
if (CHROME && process.env.B95_CIKTI) {
  const dir = process.env.B95_CIKTI, adlar = (process.env.B95_ADLAR || 'ronesans,gunes,medical,finans,ml,belge').split(',');
  sayfaKos('c95', { fx: adlar.map((a) => fx(a)), tam: false, cikti: true, pptx: !!BUNDLE, pdfHtml: true, probe: process.env.CIC_PROBE || '' }, 1800000).then((r) => {
    if (r.hata) throw new Error(r.hata);
    fs.writeFileSync(path.join(dir, 'pdf-kutu.json'), JSON.stringify(r.pdfHtml || []));
    r.u.forEach((u) => { [['teslim', u.A], ['acadia', u.AB && u.AB.d]].forEach(([k, D]) => { if (D && typeof D.pptx === 'string') fs.writeFileSync(path.join(dir, u.ad + '-' + k + '.pptx'), Buffer.from(D.pptx, 'base64')); });
      fs.writeFileSync(path.join(dir, u.ad + '-durum.json'), JSON.stringify({ ad: u.ad, n: u.A && u.A.n, rozet: u.rozet, puan: u.puan, st: u.st, qaA: u.A && u.A.qa, lay: u.A && u.A.lay, qaAB: u.AB && u.AB.d && u.AB.d.qa, rapor: u.rapor, istekGonderilen: u.istekGonderilen, probe: u.probe, pencere0: u.pencere0, fq: u.fq }, null, 1)); });
    console.log('çıktı yazıldı: ' + dir + ' (' + r.u.map((u) => u.ad + ' ' + (u.A && u.A.n)).join(', ') + ')');
  }).catch((e) => { console.error('ÇIKTI HATASI ' + (e && e.stack || e)); process.exitCode = 1; });
}
else if (CHROME && process.env.CIC_OPERATOR) {
  /* v1 CIC onarım güvenliği — GERÇEK OPERATÖR KİPİ (testler koşmaz). CIC_OPERATOR=eoq|ml (cicneoq / cicnml kayıtlı sunucu yanıtı), isteğe bağlı CIC_PORT (varsayılan 8765).
     Düzenek: yerel durumlu sahte hesap sunucusu (http://127.0.0.1:PORT; Supabase REST/auth/RPC taklidi) + dashboard.html'in sunum bölümü ve js/acadex-ink.js (gerçek arayüz kodu) görünür bir Chrome penceresinde file:// sayfası olarak.
     TAKLİT: Supabase hesabı/oturumu (u-capraz), yetkilendirme, edge function sağlayıcıları (research = kayıtlı GERÇEK sunucu yanıtı, toplu_onar/final_qa/kanit_ara/critique/illustrate = taklit), fotoğraf sunucusu, yazı tipi ağı.
     TAKLİT OLMAYAN: istemci kodu (QA, imPlan, Acadia İyileştirme Merkezi, önizleme/uygula/geri al), kayıtlı sunucu çıktısı (engine.kapi/cic). Onay KODLA VERİLMEZ: sayfa Acadia penceresi açıkken durur.
     CIC_OPERATOR_DOGRULA=1: aynı sayfa başsız çalıştırılır, pencere/öneri durumu yazdırılır, Chrome kapanır. */
  const ad = 'cicn' + process.env.CIC_OPERATOR, port = +(process.env.CIC_PORT || 8765), dogrula = !!process.env.CIC_OPERATOR_DOGRULA;
  (async () => { const Z = duzenek({ ink: read('js/acadex-ink.js') }), H = yeniSunucu({ senkron: !dogrula }); await new Promise((r, j) => { H.srv.once('error', j); H.srv.listen(dogrula ? 0 : port, '127.0.0.1', r); }); const p = H.srv.address().port;
    const G = Object.assign({ ortak: ORTAK_SRC, kes: KES_SRC, olcum: OLCUM, teslim: TESLIM }, { fx: [fx(ad)], tam: false, cikti: false, pptx: false, operator: dogrula ? 'dogrula' : true });
    const html = sayfaKur(Z, p, GOVDE, G, false);
    if (dogrula) { const r = await Z.kos('op.html', 'op', html, ['--window-size=1280,900', '--virtual-time-budget=600000']); H.srv.close(); console.log(JSON.stringify({ adres: 'http://127.0.0.1:' + p, ad, operator: r.operator, hata: r.hata || null, ag: r.ag }, null, 1)); Z.temizle(); return; }
    const dosya = path.join(Z.W, 'operator-' + ad + '.html'); fs.writeFileSync(dosya, html);
    console.log('Yerel sahte hesap sunucusu: http://127.0.0.1:' + p + '\nSayfa: ' + pathToFileURL(dosya).href + '\nChrome açılıyor (görünür pencere). Kapatmak için pencereyi kapatın; sunucu pencereyle birlikte kapanır. Ctrl+C ile de durdurulur.');
    const ch = require('node:child_process').spawn(CHROME, ['--no-first-run', '--user-data-dir=' + path.join(Z.W, 'prof-operator'), '--allow-file-access-from-files', '--window-size=1280,900', pathToFileURL(dosya).href], { stdio: 'ignore' });
    ch.on('exit', () => { H.srv.close(); Z.temizle(); process.exit(0); }); })().catch((e) => { console.error('OPERATÖR HATASI ' + (e && e.stack || e)); process.exit(1); });
}
else if (!CHROME) { console.log('  ATLANDI  D01, D02-toplu, D03, D04-esit, D05, D06, D07, D08, D-TABLO (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.'); bitir(); }
else {
  const U = tembel(() => sayfaKos('u93', { fx: ADLAR.map((a) => fx(a)), tam: true, pptx: !!BUNDLE, pdfHtml: !!process.env.B93_PDF }).then(hatasiz).then((r) => { if (process.env.B93_PDF && r.pdfHtml) fs.writeFileSync(path.join(process.env.B93_PDF, 'pdf-kutu.json'), JSON.stringify(r.pdfHtml)); return r; }));
  const H = tembel(() => sayfaKos('h93', { fx: ADLAR.map((a) => fx(a, HATA[a])), tam: false, pptx: false }, 900000).then(hatasiz));

  test('D05 üç deste her aşamada tam 12 asetat: üretim (onarımdan önce), teslim öncesi otomatik onarım, toplu iyileştirme, ikinci tur (yeniden QA), S0\'a geri alınmış hâl, S0\'dan toplu koşu; PDF kutusu ve PPTX de 12; sayfa sayısı bulgusu hiçbir aşamada yok (hizmet hatalı destelerde de)', async () => {
    const r = await U(), h = await H(); assert.deepEqual(r.u.map((u) => u.ad), ADLAR); assert.deepEqual(h.u.map((u) => u.ad), ADLAR);
    r.u.concat(h.u).forEach((u) => { assert.ok(u.S0, u.ad + ': teslim öncesi onarım plan kurmadı (S0 yakalanmadı) ' + JSON.stringify(u.st));
      assert.ok(u.st.every((x) => typeof x === 'number' && x >= 0), u.ad + ': otomatik işler durulmadı [imOtoIs, fqKos, fqIsVar, kaliteBusy, undo, imS] ' + JSON.stringify(u.st));
      asamalar(u).forEach(([ad, D]) => { assert.equal(D.n, 12, u.ad + ' ' + ad + ' asetat sayısı'); assert.deepEqual(D.qa.filter((x) => /^SLIDE_COUNT_/.test(x.code)).map((x) => x.k), [], u.ad + ' ' + ad + ' sayfa sayısı bulgusu'); }); });
    if (r.pptxTekrar) console.log('  not: PPTX aktarımı ' + r.pptxTekrar + ' kez yeniden denendi (sanal saatte fotoğraf okuma zaman sınırına takıldı; düzenek kaynaklı, bkz. pptx()).');
    r.u.forEach((u) => [['A', u.A], ['AB', u.AB.d], ['S0-geri', u.G0], ['B', u.B.d]].forEach(([ad, D]) => { assert.ok(Array.isArray(D.pdf) && D.pdf.length === 12, u.ad + ' ' + ad + ' PDF kutusu ' + (D.pdf && D.pdf.length));
      if (BUNDLE) { assert.equal(typeof D.pptx, 'string', u.ad + ' ' + ad + ' PPTX üretilmedi ' + JSON.stringify(D.pptx && D.pptx.hata || null)); assert.equal(pptxAc(D.pptx).sl, 12, u.ad + ' ' + ad + ' PPTX asetat sayısı'); } }));
  });

  test('D01 editör, PDF ve PPTX aynı güncel içeriği taşır: otomatik onarımdan sonra, toplu iyileştirmeden sonra, S0\'a geri alınmış hâlde ve S0\'dan tek toplu koşudan sonra her asetatın görünür satırı + tablo hücresi PDF kutusunda ve PPTX asetatında, her not satırı PPTX notunda; onarımın değiştirdiği satırın eski hâli onarılmış çıktıda yok, geri alınmış çıktıda var (yenisi yok)', async () => {
    const r = await U(), bul = []; let degisim = 0;
    r.u.forEach((u) => { [['A', u.A], ['AB', u.AB.d], ['S0-geri', u.G0], ['B', u.B.d]].forEach(([ad, D]) => { const px = BUNDLE ? pptxAc(D.pptx) : null; ciktiEksik(D.metin, D.pdf, px).forEach((x) => bul.push(u.ad + ' ' + ad + ' ' + x)); });
      /* bayat çıktı: S0 → AB arasında değişen satırlar (otomatik + toplu onarım) */
      degisen(u.G0.metin, u.AB.d.metin).forEach((c) => { degisim++;
        const pxAB = BUNDLE ? pptxAc(u.AB.d.pptx) : null, px0 = BUNDLE ? pptxAc(u.G0.pptx) : null;
        c.eski.forEach((l) => { if (N(u.AB.d.pdf[c.i1]).indexOf(N(l)) >= 0) bul.push(u.ad + ' AB pdf ' + (c.i1 + 1) + ' eski satır duruyor: ' + l.slice(0, 70)); if (pxAB && N(pxAB.s(c.i1)).indexOf(N(l)) >= 0) bul.push(u.ad + ' AB pptx ' + (c.i1 + 1) + ' eski satır duruyor: ' + l.slice(0, 70)); });
        c.yeni.forEach((l) => { if (N(u.G0.pdf[c.i0]).indexOf(N(l)) >= 0) bul.push(u.ad + ' S0-geri pdf ' + (c.i0 + 1) + ' onarılmış satır duruyor: ' + l.slice(0, 70)); if (px0 && N(px0.s(c.i0)).indexOf(N(l)) >= 0) bul.push(u.ad + ' S0-geri pptx ' + (c.i0 + 1) + ' onarılmış satır duruyor: ' + l.slice(0, 70)); }); }); });
    assert.deepEqual(bul, []); assert.ok(degisim >= 2, 'onarım en az iki asetatta görünür satırı değiştirmeli (yoksa bayat çıktı sınanmış sayılmaz): ' + degisim);
    if (!BUNDLE) console.log('  ATLANDI  D01 PPTX kısmı: pptxgenjs paketi yok (PPTXGEN_BUNDLE) — yalnız editör ↔ PDF karşılaştırıldı, PPTX GEÇTİ sayılmadı.');
  });

  test('D02-toplu iç işaret ve QA kodu sunuma sızmaz (sunum-93-bayat.js D02 tarayıcısı): toplu iyileştirmeden (otomatik onarımın üstüne ve S0\'dan tek koşu) ve ikinci turdan sonra asetat + not, toplu iyileştirme sonrası PDF kutusu ve PPTX (asetat + not sayfası); hizmet hatalı (D08) destelerde asetat + not', async () => {
    const r = await U(), h = await H(), bul = [];
    const tara = (u, ad, D) => D.metin.forEach((s, i) => { icIz(s.yazi).forEach((k) => bul.push(u.ad + ' ' + ad + ' asetat ' + (i + 1) + ' ' + k)); icIz(s.notes).forEach((k) => bul.push(u.ad + ' ' + ad + ' not ' + (i + 1) + ' ' + k)); });
    const cik = (u, ad, D) => { D.pdf.forEach((t, i) => icIz(t).forEach((k) => bul.push(u.ad + ' ' + ad + ' pdf ' + (i + 1) + ' ' + k)));
      if (BUNDLE) { const p = pptxAc(D.pptx); let notHarf = 0; for (let i = 0; i < 12; i++) { icIz(p.s(i)).forEach((k) => bul.push(u.ad + ' ' + ad + ' pptx ' + (i + 1) + ' ' + k)); const n = p.n(i); notHarf += n.length; icIz(n).forEach((k) => bul.push(u.ad + ' ' + ad + ' pptx-not ' + (i + 1) + ' ' + k)); } assert.ok(notHarf > 200, u.ad + ' ' + ad + ': PPTX notları boş'); } };
    r.u.forEach((u) => { tara(u, 'AB', u.AB.d); tara(u, 'C', u.C.d); tara(u, 'B', u.B.d); cik(u, 'AB', u.AB.d); cik(u, 'B', u.B.d); });
    h.u.forEach((u) => { tara(u, 'A', u.A); tara(u, 'AB', u.AB.d); });
    assert.ok(r.u.some((u) => u.AB.K.concat(u.B.K).some((k) => k.yap.length)), 'toplu koşu en az bir destede bir şey değiştirmeli (yoksa "onarımdan sonra" sınanmış sayılmaz)');
    assert.deepEqual(bul, []);
  });

  test('D03 atıf numaraları kaynakçayla eşleşir: her aşamada kaynakça 1…R ardışık, asetat/tablo/nottaki her [n] kaynakçada, kaynakçadaki her satır bir yerde atıflı, her n kayıttaki (deck.kaynaklar) tek kaynağa ve onun adresine bağlı; atıf bulgusu (CITATION_REF_MISSING, CITE_UNMAPPED, CITATION_NOT_IN_SOURCES, CITATION_PLACEHOLDER) yok; PDF ve PPTX kaynakça satırları editördekiyle aynı (D01)', async () => {
    const r = await U(), h = await H(), bul = [];
    r.u.concat(h.u).forEach((u) => asamalar(u).forEach(([ad, D]) => atifDenetle(D).forEach((x) => bul.push(u.ad + ' ' + ad + ': ' + x))));
    assert.deepEqual(bul, []);
    r.u.forEach((u) => { const rf = u.AB.d.metin.findIndex((s) => s.lay === 'refs'); assert.ok(rf > 0 && u.AB.d.metin[rf].madde.length >= 5, u.ad + ': kaynakça satırı'); assert.deepEqual(eksikler(u.AB.d.metin[rf].madde, u.AB.d.pdf[rf]), [], u.ad + ': PDF kaynakçası');
      if (BUNDLE) assert.deepEqual(eksikler(u.AB.d.metin[rf].madde, pptxAc(u.AB.d.pptx).s(rf)), [], u.ad + ': PPTX kaynakçası'); });
  });

  test('D04-esit gündem her aşamada güncel başlıkları taşır (gündem asetatı maddeleri = gundemBasliklar(güncel asetatlar)); gündem kendiliğinden kurulmuştur (sl.gundem) ve PDF/PPTX gündem asetatı da aynı maddeleri taşır. Onarımın başlığı değiştirdiği durum: sunum-93-bayat.js D04', async () => {
    const r = await U(), h = await H(), bul = [];
    r.u.concat(h.u).forEach((u) => asamalar(u).forEach(([ad, D]) => { assert.equal(D.gundem.oto, true, u.ad + ' ' + ad + ': gündem kendiliğinden kurulmuş olmalı');
      if (JSON.stringify(D.gundem.asetat) !== JSON.stringify(D.gundem.baslik)) bul.push(u.ad + ' ' + ad + ': gündem ' + JSON.stringify(D.gundem.asetat) + ' ≠ başlıklar ' + JSON.stringify(D.gundem.baslik)); }));
    r.u.forEach((u) => [['A', u.A], ['AB', u.AB.d]].forEach(([ad, D]) => { assert.equal(D.gundem.asetat.length, 8, u.ad + ' ' + ad + ': sekiz içerik başlığı'); eksikler(D.gundem.asetat, D.pdf[1]).forEach((l) => bul.push(u.ad + ' ' + ad + ' pdf gündem: ' + l));
      if (BUNDLE) eksikler(D.gundem.asetat, pptxAc(D.pptx).s(1)).forEach((l) => bul.push(u.ad + ' ' + ad + ' pptx gündem: ' + l)); }));
    assert.deepEqual(bul, []);
  });

  test('D06 onarımdan sonra yeni kritik (P0/error) ya da yüksek (P1) bulgu yok: S0 → otomatik onarım → toplu iyileştirme → ikinci tur ve S0 → tek toplu koşu; yayın kapısının P0/P1 kodları ve sayıları artmaz, kritik/yüksek/error düzeyinde yeni bulgu (kod@asetat kimliği) doğmaz; hizmet hatalı destelerde de', async () => {
    const r = await U(), h = await H(), bul = [];
    r.u.forEach((u) => { assert.equal(u.S0.tk, true, u.ad + ': S0 teknik denetimi güncel olmalı (yoksa teknik kodlar karşılaştırılamaz)');
      [['A', u.A], ['AB', u.AB.d], ['C', u.C.d], ['B', u.B.d]].forEach(([ad, D]) => yeniKritik(u.S0, D).forEach((x) => bul.push(u.ad + ' ' + ad + ': ' + x))); });
    h.u.forEach((u) => [['A', u.A], ['AB', u.AB.d]].forEach(([ad, D]) => yeniKritik(u.S0, D).forEach((x) => bul.push('D08 ' + u.ad + ' ' + ad + ': ' + x))));
    assert.deepEqual(bul, []);
    assert.ok(r.u.some((u) => u.S0.yk.p1 > 0 || u.S0.yk.p0 > 0), 'en az bir destede başlangıçta P0/P1 olmalı (yoksa D06 boş sınanır)');
  });

  test('D07 teslim öncesi otomatik onarım ile toplu iyileştirme aynı durumda tutarlı: (1) S0\'da otomatik akışın onaysız planı = toplu akış planının otomatik akışa uygun kısmı (aynı işler); (2) otomatik uygulananların hepsi S0\'dan tek toplu koşuda da uygulanır, aynı sonuç satırı ve aynı asetat metni/notuyla; toplu koşunun fazladan uyguladığı yalnız otomatik akışın bilerek dışarıda bıraktığı işlerdir (sayı/kaynağa uydurma model işi, onaylı iş, boş not); (3) her koşu tek geri al adımıdır, geri alınca deste S0\'ın kendisine döner', async () => {
    const r = await U(); let ortak = 0;
    r.u.forEach((u) => { const KO = u.KA.filter((k) => k.kip === 'oto'), Bk = u.B.K.filter((k) => k.kip === 'toplu-s0');
      /* (3) tek adım: uygulanan her koşu +1, uygulanmayan 0; S0'a geri alınan deste ve B'nin tek geri alınışı S0'ın kendisi */
      u.KA.concat(u.AB.K, u.C.K, u.B.K).forEach((k) => assert.equal(k.u[1] - k.u[0], k.adim ? 1 : 0, u.ad + ' ' + k.kip + ': koşu başına geri al adımı ' + JSON.stringify(k.u)));
      /* puanlama (yönetmen "critique") deste düzeyindedir ve eşzamansız gelir: S0 ondan önce alınmış olabilir; geri al onu geri almaz (asetat içeriği
         değil). Bu yüzden onun kodları (deck.quality.issues) S0 karşılaştırmasından ayrılır ve A ile aynı kaldığı ayrıca sınanır. */
      const pk = [].concat(u.S0.kalite || [], u.G0.kalite || []), sade = (D) => D.qa.filter((x) => pk.indexOf(x.code) < 0);
      assert.equal(u.G0.govde, u.S0.govde, u.ad + ': bütün adımlar geri alınınca deste S0'); assert.deepEqual(sade(u.G0), sade(u.S0), u.ad + ': S0 bulguları geri geldi'); assert.deepEqual(u.G0.kalite, u.A.kalite, u.ad + ': puanlama geri alınmaz');
      assert.equal(Bk.length, u.B.uyguDis ? 0 : 1, u.ad + ': S0\'dan tek toplu koşu'); assert.equal(u.B.undo, Bk.length && Bk[0].adim ? 1 : 0, u.ad + ': B tek adım'); assert.equal(u.BG.govde, u.S0.govde, u.ad + ': B\'nin tek geri alınışı S0');
      if (!Bk.length) { assert.deepEqual(anahtarlar(KO), [], u.ad + ': toplu akışın uygulayacak işi yoksa otomatik akış da bir şey uygulamamış olmalı'); assert.equal(u.B.d.govde, u.S0.govde); }
      assert.equal(u.B.gid.filter((g) => g === 'sunum-research:toplu_onar').length, u.B.plan.some((p) => p.tur === 'model') ? 1 : 0, u.ad + ': B tek toplu_onar');
      /* (1) aynı işler */
      const oto = u.S0.plan.filter(uyg).map((p) => p.tur + ':' + p.k).sort(), top = u.B.plan.filter(uyg).filter((p) => !p.ozel).map((p) => p.tur + ':' + p.k).sort();
      assert.deepEqual(top, oto, u.ad + ': S0\'daki onaysız işler iki akışta aynı');
      /* (2) aynı sonuç */
      const ao = metinIz(KO), bo = metinIz(Bk), aK = Object.keys(ao), bK = Object.keys(bo);
      aK.forEach((k) => { assert.ok(bK.indexOf(k) >= 0, u.ad + ': otomatik uygulanan ' + k + ' toplu koşuda yok ' + JSON.stringify(bK)); assert.equal(bo[k], ao[k], u.ad + ': aynı sonuç satırı ' + k); ortak++; });
      bK.filter((k) => aK.indexOf(k) < 0).forEach((k) => { const p = (Bk[0] || { plan: [] }).plan.filter((x) => x.k === k); assert.ok(p.length && p.every((x) => !uyg(x) || x.ozel), u.ad + ': yalnız toplu koşunun uyguladığı ' + k + ' otomatik akışa uygun bir işti ' + JSON.stringify(p)); });
      const sid = (k) => String(k).split('@')[1]; aK.map(sid).filter((s, i, a) => a.indexOf(s) === i).forEach((s) => { if (bK.some((k) => sid(k) === s && aK.indexOf(k) < 0)) return;
        assert.deepEqual(asetatGor(u.B.d, s), asetatGor(u.A, s), u.ad + ': asetat ' + s + ' iki akışta aynı metin/not'); }); });
    assert.ok(ortak >= 2, 'iki akışın ortak uyguladığı en az iki iş olmalı (yoksa "aynı sonuç" sınanmış sayılmaz): ' + ortak);
  });

  test('D08 model ve arama hizmeti yokken durum doğru söylenir, içerik kararı verilmez: (anahtar yok / HTTP 503 / zaman aşımı) teslim öncesi onarımda tek toplu_onar isteği, kendiliğinden yeniden deneme yok; model işinin asetatı değişmez (yerel iş yoksa deste birebir aynı), bulgusu listede kalır, kara listeye girmez; not gerçek nedeni söyler; pencerede "güvenlik denetimi" denmez, iş "yeniden denenebilir" sayılır ve "yeniden dene" sunulur, "çözüldü" yalnız yerel işler; kanıt araması kaynak eklemez; son denetim ve puan hatası bulgu ya da puan uydurmaz', async () => {
    const h = await H(), r = await U();
    h.u.forEach((u) => { const tur = u.hata.toplu, bek = MDURUM_BEK[tur], neden = h.mdurum[bek];
      /* otomatik akış */
      assert.equal(u.gidA.filter((g) => g === 'sunum-research:toplu_onar').length, 1, u.ad + ' (' + tur + '): teslim öncesi tek istek, yeniden deneme yok ' + JSON.stringify(u.gidA));
      assert.deepEqual(u.MA.filter((m) => m.kip === 'oto').map((m) => m.durum), [bek], u.ad + ': hizmet durumu ' + JSON.stringify(u.MA));
      const KO = u.KA.filter((k) => k.kip === 'oto'), ilk = KO[0]; assert.ok(ilk, u.ad + ': otomatik koşu imUygula\'ya ulaşmalı');
      const model = ilk.plan.filter((p) => p.tur === 'model'); assert.ok(model.length >= 1, u.ad + ': S0\'da model işi olmalı (yoksa hizmet hatası sınanmaz) ' + JSON.stringify(ilk.plan));
      model.forEach((p) => { assert.ok(p.red === 'servis' || (p.red === 'yerel' && p.redNeden === 'servis'), u.ad + ': model işi hizmet hatası diye işaretli ' + JSON.stringify(p)); if (p.red === 'servis') assert.equal(p.servis, bek); });
      assert.equal(ilk.servis, model.filter((p) => p.red === 'servis').length, u.ad + ': sonuç "servis" sayar (içerik reddi değil)');
      const yerelSid = anahtarlar(KO).map((k) => String(k).split('@')[1]);
      model.filter((p) => p.red === 'servis').forEach((p) => { const s = String(p.k).split('@')[1]; assert.ok(u.A.qa.some((x) => x.k === p.k), u.ad + ': bulgu çözülmüş sayılmadı, listede ' + p.k);
        if (yerelSid.indexOf(s) < 0) assert.deepEqual(asetatGor(u.A, s), asetatGor(u.S0, s), u.ad + ': model işinin asetatı değişmedi ' + s); });
      if (!anahtarlar(KO).length) assert.equal(u.A.govde, u.S0.govde, u.ad + ': yerel iş yok → deste birebir aynı');
      assert.deepEqual(u.kara.filter((k) => /\|model$/.test(k)), [], u.ad + ': hizmet hatası model stratejisini kara listeye almaz');
      assert.equal(u.rapor.not, 'Acadia önerisi alınamadı · ' + neden + ' · ' + (anahtarlar(KO).length ? 'yalnız güvenli yerel düzeltmeler yapıldı.' : 'sunum değişmedi.'), u.ad + ': teslim öncesi not gerçek nedeni söyler');
      assert.ok(u.pencere0.indexOf('Acadia önerisi alınamadı · ' + neden) >= 0, u.ad + ': pencere hizmet notunu gösterir'); assert.doesNotMatch(u.pencere0, /güvenlik denetimi/i, u.ad + ': pencerede "güvenlik denetimi" denmez');
      /* toplu akış (model onayı verilir) */
      const t = u.AB; assert.equal(t.gid.filter((g) => g === 'sunum-research:toplu_onar').length, 1, u.ad + ': toplu koşu tek istek'); assert.ok(t.gid.filter((g) => g === 'sunum-research:kanit_ara').length <= 2, u.ad + ': kanıt araması ≤ 2');
      assert.equal(t.mdurum, bek, u.ad + ': toplu koşu hizmet durumu'); assert.ok(t.pvMetin.indexOf('Acadia önerisi alınamadı · ' + neden) >= 0, u.ad + ': önizleme gerçek nedeni söyler: ' + t.pvMetin.slice(0, 200));
      assert.ok(t.servisSatir.length >= 1 && t.servisSatir.every((x) => /içerik değerlendirilmedi, yeniden denenebilir|yerine güvenli yerel düzeltme/.test(x[2])), u.ad + ': satır "yeniden denenebilir" ' + JSON.stringify(t.servisSatir));
      assert.doesNotMatch(t.pencere, /güvenlik denetimi/i, u.ad + ': toplu pencerede "güvenlik denetimi" denmez');
      assert.ok(t.pv.ozet && t.pv.ozet.tekrar >= 1, u.ad + ': özet hizmet hatalı işi "yeniden denenebilir" sayar ' + JSON.stringify(t.pv.ozet)); assert.equal(t.pv.ozet.coz, 0, u.ad + ': önizlemede hiçbir iş "çözüldü" sayılmaz');
      assert.equal(t.pvYeniden, true, u.ad + ': önizlemede "yeniden dene" sunulur');
      const tk = t.K.filter((k) => k.kip === 'toplu'); assert.equal(tk.length, t.uyguDis ? 0 : 1);
      if (tk.length) { const k = tk[0], mo = k.plan.filter((p) => p.tur === 'model' && p.red === 'servis'); assert.ok(mo.length >= 1, u.ad + ': toplu planda hizmet hatalı model işi');
        assert.ok(t.son.ozet && t.son.ozet.tekrar >= 1, u.ad + ': sonuçta "yeniden denenebilir" ' + JSON.stringify(t.son.ozet)); assert.ok(t.son.ozet.coz <= k.yap.length + k.baska, u.ad + ': "çözüldü" yalnız uygulanan yerel işler');
        assert.equal(t.yeniden, true, u.ad + ': "yeniden dene" sunulur'); const ys = k.iz.map((z) => String(z).split('@')[1]);
        mo.forEach((p) => { const s = String(p.k).split('@')[1]; assert.ok(t.d.qa.some((x) => x.k === p.k), u.ad + ': toplu sonrası bulgu duruyor ' + p.k); if (ys.indexOf(s) < 0) assert.deepEqual(asetatGor(t.d, s), asetatGor(u.A, s), u.ad + ': toplu koşu model asetatını değiştirmedi ' + s); }); }
      else assert.equal(t.d.govde, u.A.govde, u.ad + ': uygulanacak yerel iş yoksa deste aynı');
      assert.deepEqual(t.d.kaynak, u.A.kaynak, u.ad + ': kanıt araması yapılamadı → kaynak eklenmedi');
      /* son denetim + puan */
      assert.ok(u.fq && u.fq.durum !== 'tamam', u.ad + ': son denetim başarı sayılmadı ' + JSON.stringify(u.fq)); assert.equal(u.fq.bulgu, 0); assert.equal(u.sonqa, 0, u.ad + ': başarısız son denetimin özeti kaydedilmez');
      assert.deepEqual(u.A.qa.filter((x) => /^AI_/.test(x.code)).map((x) => x.k), [], u.ad + ': son denetim bulgusu uydurulmadı');
      if (u.hata.fq === 'anahtar') assert.equal(u.fq.durum, 'yapilandirilmadi');
      if (u.hata.puan) { assert.equal(u.puan, null, u.ad + ': puanlama yokken puan yok'); assert.equal(u.rozet, 'kaliteyi ölç', u.ad + ': rozet puan uydurmaz'); }
      else assert.equal(u.puan, 81); });
    /* karşı örnek: hizmet çalışırken aynı desteler model önerisi alır */
    r.u.forEach((u) => assert.deepEqual(u.MA.filter((m) => m.kip === 'oto').map((m) => m.durum).filter((x) => x !== 'tamam' && x !== 'bos'), [], u.ad + ': taklit hizmet çalışırken durum tamam'));
    assert.ok(r.u.some((u) => anahtarlar(u.KA).length > 0), 'karşı örnekte otomatik onarım bir şey uygular');
  });

  test('D-TABLO önce/sonra tablosu tutarlı (B93_ONCESONRA verilirse yazılır): asetat 12 → 12; uygulanan onarım kodları S0\'da gerçekten olan bulgu kodları; onay bekleyen işler uygulanmadı; engel satırları yol tablosundaki gerekçeyi taşır; sonraki P0/P1 S0\'dan fazla değil', async () => {
    const r = await U(), tablo = [];
    r.u.forEach((u) => { const son = u.C.d, K = u.KA.concat(u.AB.K, u.C.K), W = u.C.yok ? null : u.C;      /* W: ikinci turun (yeniden QA) pencere planı = kalan işler */
      const say = (D) => ({ P0: D.yk.p0, P1: D.yk.p1, P2: D.yk.p2, codes: D.qa.map((x) => x.code + '@' + x.no + ':' + (x.pri || '')) });
      const uygulanan = anahtarlar(K).map(kodu), plan = W && W.planPv || [];
      const no = (k) => { const s = String(k).split('@')[1], i = son.metin.findIndex((x) => x.id === s); return i >= 0 ? i + 1 : +s || 0; };
      const bekleyen = plan.filter((p) => p.onay && !p.secildi).map((p) => ({ code: p.code, slide: no(p.k) }));
      const engel = W ? W.engel.map(([id, ne]) => ({ code: kodu(id), slide: no(id), reason: ne + ': ' + (r.engel[ne] || '') })) : [];
      const red = plan.filter((p) => p.tur === 'model' && !p.oneri && p.red).map((p) => ({ code: p.code, slide: no(p.k), reason: 'model önerisi uygulanmadı: ' + p.red + (p.red === 'servis' ? ' (' + p.servis + ')' : p.redNeden ? ' (' + p.redNeden + ')' : '') }));
      const elle = W ? W.elle.filter((x) => !W.engel.some(([id]) => id === x[0])).map((x) => ({ code: x[1], slide: no(x[0]), reason: x[2] === 'info' ? 'bilgi notu: otomatik iş yok (isteğe bağlı)' : 'otomatik yol yok: elle düzeltilir' })) : [];
      const S0kod = u.S0.qa.map((x) => x.code);
      uygulanan.forEach((c) => assert.ok(S0kod.indexOf(c) >= 0, u.ad + ': uygulanan ' + c + ' S0 bulgusu değil'));
      bekleyen.forEach((b) => assert.ok(K.every((k) => k.iz.every((z) => kodu(z) !== b.code || no(z) !== b.slide)), u.ad + ': onay bekleyen iş uygulanmadı ' + JSON.stringify(b)));
      engel.forEach((e) => assert.ok(r.engel[e.reason.split(':')[0]], u.ad + ': engel gerekçesi yol tablosunda ' + JSON.stringify(e)));
      assert.ok(son.yk.p0 <= u.S0.yk.p0 && son.yk.p1 <= u.S0.yk.p1, u.ad + ': sonraki P0/P1 S0\'dan fazla değil');
      tablo.push({ deck: u.ad, slides_before: u.S0.n, slides_after: son.n, findings_before: say(u.S0), findings_after: say(son),
        yayin_before: u.S0.yk.durum, yayin_after: son.yk.durum, yayin_eksik_before: u.S0.yk.eksik, yayin_eksik_after: son.yk.eksik,
        repairs_applied: uygulanan, repairs_pending_approval: bekleyen.map((b) => b.code), blocked: engel.concat(red, elle),
        ayrinti: { otomatik: anahtarlar(u.KA).map(kodu), toplu: anahtarlar(u.AB.K).map(kodu), ikinciTur: anahtarlar(u.C.K).map(kodu), satir: K.reduce((a, k) => a.concat(k.yap), []), bekleyen,
          modelDurum: u.MA.concat(u.AB.M, u.C.M).map((m) => m.kip + ':' + m.durum), uygulaKapali: { toplu: !!u.AB.uyguDis, ikinciTur: !!u.C.uyguDis }, puanlamaS0: u.S0.kalite, puanlamaSonra: son.kalite } });
      assert.equal(u.S0.n, 12); assert.equal(son.n, 12); });
    const kaynak = 'tests/sunum-93-uctan.js (07.12.2026): geri kurulmuş fixture (tests/fixtures/sunum-93-*.json, SENTETİK pasajlar; canlı değil) → gerçek Chrome üretim hattı → teslim öncesi otomatik onarım (deterministik yerel düzeltme + taklit model) → "Acadia ile tümünü iyileştir" (model onayı verildi, onay isteyen hiçbir seçenek işaretlenmedi) → ikinci tur (yeniden QA + yeniden iyileştir). Taklit model = sunum-93-bayat.js KES (uzun maddeyi son yan cümle sınırından keser, kuyruğunda rakam varsa öneri vermez); canlı Gemini/Groq/Tavily yok. before = S0 (teslim öncesi onarımın plan kurduğu an; yönetmen puanlaması o anda henüz gelmemiş olabilir → yayin_before not_checked/eksik:puan), after = ikinci turdan sonra (C). P0/P1/P2 = yayinKarar; codes = qaListe (kod@asetat numarası:öncelik); blocked = ikinci turun pencere planında engel (IM_ENGEL_TR gerekçesi), uygulanmayan model işi ve otomatik yolu olmayan bulgu.';
    if (process.env.B93_ONCESONRA) fs.writeFileSync(process.env.B93_ONCESONRA, JSON.stringify({ kaynak, desteler: tablo }, null, 1));
    assert.equal(tablo.length, 3);
  });
  bitir();
}
