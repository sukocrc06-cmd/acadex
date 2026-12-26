/* ==========================================================================
   ACADEX — ACADINGO YDS PANELİ (tests/yds.js), 16.12.2026

   NEDEN VAR: ingilizce/yds.html (YDS paketi, "optik form atölyesi") içeriği sayfada değil,
   Supabase'de (yds_icerik, 20261217_yds.sql). Kaynak supabase/yds/*.js → node tools/yds-veri.js
   → 20261217b SQL.
     - Paketsiz hesap içerik satırı göremez (RLS), cevap anahtarını kimse sütundan seçemez;
       anahtar yalnız yds_anahtar(id) ile, paket denetimli. Denemede anahtar sınav bitince istenir.
     - İçerik özgün: yüklenen yayınevi/kurs PDF'leri yalnız şablon (dağılım, süre, puanlama, kart yapısı).
     - Deneme ÖSYM 2026 düzeni: 1–6 kelime, 7–16 dil bilgisi, 17–26 cloze, 27–36 tamamlama,
       37–42 çeviri, 43–62 okuma, 63–67 diyalog, 68–71 anlamca yakın, 72–75 paragraf, 76–80 bozan.
     - Puan = doğru × 1,25; yanlış götürmez.
   Tarayıcı ucu (sahte Supabase: tanıtım, form, lab, eleme, deneme → teslim → sonuç → inceleme,
   kelime kartı/test/eşleştirme, dil bilgisi, tanı, karne; masaüstü + telefon) scratchpad e2e ile denendi.
   Calistirma:  node tests/yds.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();

const DOSYALAR = ['yd-cekirdek', 'yd-soru', 'yd-form', 'yd-tani', 'yd-lab', 'yd-deneme', 'yd-kelime', 'yd-karne', 'yd-tanitim'];
function yukle(sb) {
  const ls = {};
  const doc = { readyState: 'complete', getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], documentElement: { classList: { contains: () => false } }, addEventListener() {}, removeEventListener() {}, body: { classList: { add() {}, remove() {} } } };
  const W = { document: doc, addEventListener() {}, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, matchMedia: () => ({ matches: false }), console, location: { hash: '' },
    ACX: { esc: (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), ls: { al: (k, v) => (k in ls ? JSON.parse(ls[k]) : v), yaz: (k, v) => { ls[k] = JSON.stringify(v); } } } };
  W.window = W; if (sb) W.supabaseClient = sb; W._ls = ls; const ctx = vm.createContext(W);
  for (const f of DOSYALAR) vm.runInContext(read(`ingilizce/assets/${f}.js`), ctx, { filename: f });
  return W.YD;
}
const V = require(path.join(ROOT, 'tools/yds-veri.js'));
const SATIR = V.satirlar();
const D1 = SATIR.find((r) => r.id === 'deneme-1');
function yerlestir(YD) { YD.icerik = SATIR.map((r) => ({ id: r.id, bolum: r.bolum, baslik: r.baslik, sira: r.sira, veri: JSON.parse(JSON.stringify(r.veri)) })); YD.yuklendi = true; }

test('içerik geçerli: deneme 80 soru ÖSYM düzeninde, 10 laboratuvar, 8 deste × 10 kelime, 30 phrasal, 8 dil bilgisi konusu', () => {
  assert.deepEqual(V.denetle(SATIR), []);
  assert.equal(D1.veri.sorular.length, 80);
  D1.veri.sorular.forEach((q) => assert.equal(q.tip.replace(/-(et|te)$/, ''), V.duzenTip(q.no).replace(/-(et|te)$/, '').replace('ceviri-et', 'ceviri'), 'soru ' + q.no));
  assert.equal(SATIR.filter((r) => r.bolum === 'lab').map((r) => r.veri.tip).join(), 'kelime,dilbilgisi,cloze,tamamlama,ceviri,okuma,diyalog,anlam,paragraf,bozan');
  const k = SATIR.find((r) => r.id === 'kelime-1').veri; assert.equal(k.desteler.length, 8); assert.ok(k.desteler.every((d) => d.kelimeler.length === 10)); assert.equal(k.phrasal.length, 30);
  assert.equal(SATIR.find((r) => r.id === 'dilbilgisi-1').veri.konular.length, 8);
  /* cevap harfleri dengeli: hiçbir harf %30'u geçmez */
  const say = {}; Object.values(SATIR.find((r) => r.id === 'deneme-1').anahtar.cevap).forEach((h) => { say[h] = (say[h] || 0) + 1; });
  Object.values(say).forEach((n) => assert.ok(n <= 24, JSON.stringify(say)));
});

test('üretilmiş SQL kaynakla eşit (node tools/yds-veri.js yeniden çalıştırılmış)', () => {
  const G = V.grupla(SATIR.filter((r) => !(r.bolum === 'kelime' && r.parti)));
  assert.equal(read('supabase/migrations/20261217b_yds_icerik_veri.sql'), V.sql(G.ana));
  assert.equal(read('supabase/migrations/20261221_yds_kelime.sql'), V.kelimeSql(SATIR.filter((r) => r.bolum === 'kelime' && r.parti)), 'kelime hazinesi SQL güncel');
  assert.ok(!/"kelime-(temel|akademik|ileri|uzman|phrasal)-/.test(read('supabase/migrations/20261217b_yds_icerik_veri.sql')), 'parti satırları 17b\'ye girmez');
  Object.keys(G.gruplar).forEach((ad) => assert.equal(read('supabase/migrations/' + ad), V.sql(G.gruplar[ad], '-- YDS denemeleri ' + G.gruplar[ad].map((x) => x.veri.meta.no).join(', ') + ' (20261217b_yds_icerik_veri.sql\'den sonra)\n'), ad));
});

/* 18.12.2026: 30 deneme hedefi (partiler hâlinde). Her deneme ÖSYM düzeninde, künyeli, dengeli, birbirinden farklı. */
test('denemeler: sıralı numara, künye (zorluk + tema), ÖSYM düzeni, cevap dengesi, denemeler arası yineleme yok', () => {
  const D = SATIR.filter((r) => r.bolum === 'deneme');
  assert.ok(D.length >= 5, 'en az 5 deneme: ' + D.length);
  D.forEach((d, i) => {
    assert.equal(d.id, 'deneme-' + (i + 1)); assert.equal(d.veri.meta.no, i + 1);
    const z = i + 1 <= 10 ? 'orta' : i + 1 <= 22 ? 'sinav' : 'zor';
    if (i < 30) assert.equal(d.veri.meta.zorluk, z, d.id + ' zorluk'); else assert.ok(['orta', 'sinav', 'zor'].includes(d.veri.meta.zorluk), d.id);
    assert.equal(d.veri.sorular.length, 80);
    d.veri.sorular.forEach((q) => assert.equal(q.tip.replace(/-(et|te)$/, ''), V.duzenTip(q.no).replace(/-(et|te)$/, ''), d.id + ' #' + q.no));
    const say = {}; Object.values(d.anahtar.cevap).forEach((h) => { say[h] = (say[h] || 0) + 1; });
    ['A', 'B', 'C', 'D', 'E'].forEach((h) => assert.ok(say[h] >= 10 && say[h] <= 22, d.id + ' ' + JSON.stringify(say)));
  });
  /* aynı soru iki denemede çıkmaz */
  const g = new Set(); D.forEach((d) => d.veri.sorular.forEach((q) => { if (q.tip === 'cloze' || q.tip === 'okuma') return; assert.ok(!g.has(q.govde), 'yinelenen: ' + q.govde.slice(0, 50)); g.add(q.govde); }));
  /* deneme verisinde anahtar/açıklama yok, künye var */
  D.forEach((d) => { assert.doesNotMatch(JSON.stringify(d.veri), /"cevap"|"aciklama"|"dogruIlk"/); assert.ok(d.veri.meta.temalar.length >= 4); });
});

/* 25.12.2026: hedef zarf başına 25; eski kimlikler ve puanlar korunur, numara zarf içi sıradır */
test('zarf numarası: Orta/Sınav ayarı/Zor 1\'den başlar, kimlik değişmez; zarfta en çok 25', () => {
  const YD = yukle(); yerlestir(YD);
  YD.icerik.forEach((r) => { if (r.bolum === 'deneme') { r.meta = r.veri.meta; delete r.veri; } });
  assert.equal(YD.denemeAd(YD.bul('deneme-1')), 'Orta 1'); assert.equal(YD.denemeAd(YD.bul('deneme-11')), 'Sınav ayarı 1'); assert.equal(YD.denemeAd(YD.bul('deneme-23')), 'Zor 1');
  assert.equal(YD.denemeAd(YD.bul('deneme-31')), 'Orta 11'); assert.equal(YD.denemeAd(YD.bul('deneme-32')), 'Sınav ayarı 13'); assert.equal(YD.denemeAd(YD.bul('deneme-33')), 'Zor 9');
  ['orta', 'sinav', 'zor'].forEach((z) => assert.ok(YD.bolum('deneme').filter((d) => d.meta.zorluk === z).length <= 25, z));
  const d = read('ingilizce/assets/yd-deneme.js');
  assert.doesNotMatch(d, /esc\(d\.baslik\)|esc\(oneri\.baslik\)/, 'ekranda zarf adı'); assert.match(d, /delete g\.cevap/, 'eski turların işaretleri tutulmaz (1 MB sınırı)');
});

test('uzunluk ipucu yok: "hep en uzun şıkkı seç" taktiği hiçbir denemede 30 puanı geçmez, doğru şık tek bir uzunluk sırasında yığılmaz', () => {
  SATIR.filter((r) => r.bolum === 'deneme').forEach((d) => {
    const u = V.uzunlukIpucu(d.veri.sorular.map((q) => ({ tip: q.tip, secenekler: q.secenekler, cevap: d.anahtar.cevap[q.no] })));
    assert.ok(u.puan <= 30, d.id + ' ' + u.puan); const n = u.sira.reduce((a, b) => a + b, 0); assert.ok(Math.max(...u.sira) / n <= 0.55, d.id + ' ' + u.sira);
  });
  /* mutasyon: doğru şıkları uzatınca ölçüm yakalar */
  const d = SATIR.find((r) => r.id === 'deneme-12'), bozuk = d.veri.sorular.map((q) => ({ tip: q.tip, cevap: d.anahtar.cevap[q.no], secenekler: q.secenekler.map((x, i) => 'ABCDE'[i] === d.anahtar.cevap[q.no] ? x + ' '.repeat(60) : x) }));
  assert.ok(V.uzunlukIpucu(bozuk).puan > 60);
});

test('"so + sıfat ----" tamamlamasında ikinci doğru yok: devrik olmayan gövdede çeldirici "because" ile başlamaz (o da geçerli cümle kurar)', () => {
  SATIR.filter((r) => r.bolum === 'deneme').forEach((d) => d.veri.sorular.filter((q) => q.tip === 'tamamlama').forEach((q) => {
    const c = d.anahtar.cevap[q.no], dogru = q.secenekler['ABCDE'.indexOf(c)];
    if (!/^that /.test(dogru) || !/\b(so|such)\b[^.]*----/i.test(q.govde) || /^(so|such)\b/i.test(q.govde)) return;
    q.secenekler.forEach((x) => assert.doesNotMatch(x, /^because\b/, d.id + ' #' + q.no + ' ' + x));
  }));
});

test('denemeler istemcide tembel: lobi yalnız künye, sorular açılınca; üç zarf', () => {
  const c = read('ingilizce/assets/yd-cekirdek.js'), d = read('ingilizce/assets/yd-deneme.js');
  assert.match(c, /\.neq\('bolum', 'deneme'\)/); assert.match(c, /select\('id,bolum,baslik,sira,meta:veri->meta'\)\.eq\('aktif', true\)\.in\('bolum', \['deneme', 'kelime'\]\)\.neq\('id', 'kelime-1'\)/);
  assert.match(c, /\.or\('bolum\.neq\.kelime,id\.eq\.kelime-1'\)/, 'kelime hazinesi satırları açılışta inmez'); assert.match(c, /YD\.kelimeVeri = YD\.denemeVeri/);
  assert.match(c, /YD\.denemeVeri = async function \(id\)/); assert.match(d, /YD\.denemeVeri\(id\)\.then/);
  /* lobi iki katlı: üç mühürlü zarf (orta · sinav · zor) → açılınca kompakt kartlar; geçiş hareket azaltmaya uyar */
  assert.match(d, /var KATLAR = \['orta', 'sinav', 'zor'\]/); assert.match(d, /data-yn-zarf="' \+ kt/); assert.match(d, /data-yn-katlar/); assert.match(d, /YD\.denemeKat/);
  assert.match(d, /if \(YD\.sakin\(\)\) \{ lobi\(kok, 'ac'\); return; \}/); assert.doesNotMatch(d, /denemeSuz|data-yn-suz/);
  const css = read('ingilizce/assets/yds.css');
  assert.match(css, /@keyframes ynYelpaze/); assert.match(css, /\[data-zorluk="orta"\]\{--zc:/); assert.match(css, /prefers-reduced-motion:reduce\)\{\.yn-zarflar \.yn-zarf/);
});

test('şema: RLS paket kapısı, anahtar sütunu seçilemez, anahtar RPC paket denetimli, yazma politikası yok, ilerleme yalnız RPC', () => {
  const q = read('supabase/migrations/20261217_yds.sql');
  assert.match(q, /alter table public\.yds_icerik enable row level security;/);
  assert.match(q, /create policy yds_icerik_oku on public\.yds_icerik for select to authenticated\n  using \(aktif and public\.acadex_paket_var\('yds'\)\);/);
  assert.match(q, /revoke all on public\.yds_icerik from anon, authenticated;\ngrant select \(id, bolum, baslik, sira, veri, aktif, updated_at\) on public\.yds_icerik to authenticated;/);
  assert.doesNotMatch(q, /on public\.yds_icerik for (insert|update|delete|all)/);
  assert.match(q, /if not public\.acadex_paket_var\('yds'\) then raise exception 'YDS paketi gerekli'/);
  assert.match(q, /grant execute on function public\.yds_anahtar\(text\) to authenticated;/);
  assert.match(q, /octet_length\(p_veri::text\) > 1000000/);
  assert.doesNotMatch(q, /on public\.yds_ilerleme for (insert|update|delete|all)/);
  assert.doesNotMatch(q, /create or replace function public\.acadex_paket_var/, 'paket denetimi IELTS migration\'ında tanımlı, yeniden yazılmaz');
});

test('içerik sayfa dosyalarında yok: soru, parça ve cevaplar yalnız Supabase\'den', () => {
  const sayfa = read('ingilizce/yds.html') + DOSYALAR.map((f) => read(`ingilizce/assets/${f}.js`)).join('');
  for (const parca of ['Octopuses are among the most intelligent', 'Imagery and metaphor', 'The researchers had to ---- their original hypothesis', 'Kentlerde yaşayan insan sayısı arttıkça', 'Mount Tambora']) assert.ok(!sayfa.includes(parca), parca);
  assert.match(read('ingilizce/assets/yd-cekirdek.js'), /\.from\('yds_icerik'\)\.select\('id,bolum,baslik,sira,veri'\)/, 'anahtar sütunu istenmez');
  assert.match(read('ingilizce/assets/yd-cekirdek.js'), /sb\.rpc\('yds_anahtar', \{ p_id: id \}\)/);
  /* denemede anahtar yalnız bitir/sonuç/incele yollarında */
  const d = read('ingilizce/assets/yd-deneme.js'), sinav = d.slice(d.indexOf('function sinav('), d.indexOf('async function bitir('));
  assert.doesNotMatch(sinav, /YD\.anahtar\(/, 'sınav sürerken anahtar istenmez');
});

test('telif: kaynak PDF\'lerden metin yok; künye ve uyarı yerinde', () => {
  const k = ['icerik.js', 'icerik-lab.js', 'icerik-kelime.js'].map((f) => read('supabase/yds/' + f)).join('');
  for (const yasak of ['remzihoca.com', 'zaferhoca', 'Deakin University', 'Tristan', 'Imagery and metaphor', 'Although the ground we walk on']) assert.ok(!k.slice(800).includes(yasak), yasak);
  assert.match(read('supabase/yds/icerik.js'), /İÇERİK ÖZGÜNDÜR/);
  assert.match(read('ingilizce/yds.html'), /içerik özgündür, ÖSYM materyali değildir/);
});

test('puanlama: doğru × 1,25, yanlış götürmez; tip dökümü; ceviri-et/te tek tip', () => {
  const YD = yukle();
  assert.equal(YD.puan(80), 100); assert.equal(YD.puan(56), 70); assert.equal(YD.puan(57), 71.25); assert.equal(YD.puanYaz(71.25), '71,25'); assert.equal(YD.puanYaz(70), '70');
  const an = SATIR.find((r) => r.id === 'deneme-1').anahtar, s = D1.veri.sorular;
  const hepsi = {}; s.forEach((q) => { hepsi[q.no] = an.cevap[q.no]; });
  let p = YD.puanla(s, an, hepsi); assert.equal(p.dogru, 80); assert.equal(p.puan, 100); assert.equal(p.tip.ceviri.n, 6); assert.equal(p.tip.okuma.n, 20);
  const yarim = {}; s.slice(0, 40).forEach((q) => { yarim[q.no] = an.cevap[q.no]; }); s.slice(40, 60).forEach((q) => { yarim[q.no] = an.cevap[q.no] === 'A' ? 'B' : 'A'; });
  p = YD.puanla(s, an, yarim); assert.equal(p.dogru, 40); assert.equal(p.yanlis, 20); assert.equal(p.bos, 20); assert.equal(p.puan, 50, 'yanlış puan düşürmez');
  assert.equal(YD.noTip(1), 'kelime'); assert.equal(YD.noTip(42), 'ceviri'); assert.equal(YD.noTip(80), 'bozan'); assert.equal(YD.tipSay('okuma'), 20);
  assert.equal(YD.SIRA.reduce((t, x) => t + YD.tipSay(x), 0), 80);
});

test('isabet + tahmin: 5 tipten az veriyle tahmin yok; son deneme varsa o; lab "baştan çöz" turları sayılır', () => {
  const YD = yukle(), st = YD.durum();
  assert.equal(YD.tahmin(st).puan, null);
  ['kelime', 'dilbilgisi', 'cloze', 'tamamlama'].forEach((t) => { st.lab['lab-' + t] = { cozum: { 1: { s: 'A', ok: true, tip: t }, 2: { s: 'A', ok: true, tip: t }, 3: { s: 'A', ok: false, tip: t } }, gecmis: [] }; });
  assert.equal(YD.tahmin(st).puan, null, '4 tip yetmez');
  st.lab['lab-ceviri'] = { cozum: { 1: { s: 'A', ok: true, tip: 'ceviri-et' }, 2: { s: 'A', ok: true, tip: 'ceviri-te' }, 3: { s: 'B', ok: false, tip: 'ceviri-te' } }, gecmis: [{ t: 1, d: 3, n: 3 }] };
  const t = YD.tahmin(st); assert.equal(t.kaynak, 'tip'); assert.equal(t.isabet.ceviri.n, 6); assert.equal(t.isabet.ceviri.d, 5);
  assert.ok(t.puan > 60 && t.puan < 75, String(t.puan));
  st.deneme['deneme-1'] = { gecmis: [{ t: 5, puan: 47.5, d: 38, y: 30, b: 12, tip: {} }] };
  assert.equal(YD.tahmin(st).puan, 47.5); assert.equal(YD.tahmin(st).kaynak, 'deneme');
});

test('seri ve kalan gün', () => {
  const YD = yukle(), s = YD.durum(), g = (d) => { const x = new Date('2026-12-16T12:00:00'); x.setDate(x.getDate() - d); return YD.gunAnahtar(x); };
  s.gunluk[g(1)] = 4; s.gunluk[g(2)] = 1; s.gunluk[g(4)] = 9;
  assert.equal(YD.seri(s, '2026-12-16T12:00:00'), 2, 'bugün çalışılmadıysa dünden sayar');
  s.gunluk[g(0)] = 3; assert.equal(YD.seri(s, '2026-12-16T12:00:00'), 3);
  assert.equal(YD.kalanGun('2026-12-26', '2026-12-16T12:00:00'), 10); assert.equal(YD.kalanGun(null), null);
});

test('optik form: 80 satır × 5 balon, tip etiketleri, ilerleme isabete göre dolar, sınav/sonuç kipleri', () => {
  const YD = yukle();
  let h = YD.form.html({ kip: 'ilerleme', isabet: {} });
  assert.equal((h.match(/class="yf-s[ "]/g) || []).length, 80); assert.equal((h.match(/<i class="yf-b/g) || []).length, 400);
  assert.equal((h.match(/class="yf-etk"/g) || []).length, 10); assert.equal((h.match(/yf-b dol/g) || []).length, 0);
  const is = {}; YD.SIRA.forEach((t) => { is[t] = { oran: null }; }); is.okuma = { oran: .5 }; is.kelime = { oran: 1 };
  h = YD.form.html({ kip: 'ilerleme', isabet: is });
  assert.equal((h.match(/yf-b dol/g) || []).length, 16, '20 okumanın 10\'u + 6 kelime');
  assert.match(h, /href="#lab\/okuma" data-tip="okuma"/);
  h = YD.form.html({ kip: 'sinav', dolu: { 3: 'C' }, aktif: 3, bayrak: { 7: 1 } });
  assert.match(h, /class="yf-s aktif" data-yf-no="3"[^>]*aria-label="3\. soru, işaretli: C"/); assert.match(h, /yf-s ilk bayrak" data-yf-no="7"/);
  h = YD.form.html({ kip: 'sonuc', sonuc: { 1: { ver: 'B', dogru: 'D', r: 'y' }, 2: { ver: 'A', dogru: 'A', r: 'd' } }, adres: '#x/' });
  assert.match(h, /<i class="yf-b dol yan">B<\/i>/); assert.match(h, /<i class="yf-b halka">D<\/i>/); assert.match(h, /<i class="yf-b dol ok">A<\/i>/);
});

test('soru kartı: boşluk, cloze numarası, diyalog balonu, bozan cümle şeridi, eleme ve sonuç sınıfları', () => {
  const YD = yukle(), s = D1.veri.sorular;
  let h = YD.soru.html(s[0], { no: 1, elenen: ['A'], secim: 'D' });
  assert.match(h, /<span class="ys-bos"/); assert.match(h, /class="ys-s ele" data-h="A"/); assert.match(h, /class="ys-s sec" data-h="D"/); assert.match(h, /data-yd-ele="B"/);
  h = YD.soru.html(s[18], { no: 19, parca: D1.veri.parcalar.c1 });
  assert.match(h, /<mark class="ys-cz on" data-cz="19">/); assert.match(h, /<mark class="ys-cz" data-cz="17">/);
  h = YD.soru.html(s[62], { no: 63 }); assert.equal((h.match(/class="ys-konus k/g) || []).length, 3);
  h = YD.soru.html(s[75], { no: 76 }); assert.equal((h.match(/<li data-r="(I|II|III|IV|V)"/g) || []).length, 5);
  h = YD.soru.html(s[0], { no: 1, secim: 'A', sonuc: { dogru: 'D', aciklama: 'x' } });
  assert.match(h, /class="ys-s sec yanlis"/); assert.match(h, /class="ys-s dogru"/); assert.match(h, /Doğrusu D\./); assert.doesNotMatch(h, /data-yd-ele/, 'sonuçta eleme yok');
  h = YD.soru.html(s[36], { no: 37 }); assert.match(h, /<span class="ys-dil">EN<\/span>/); assert.match(h, /en yakın <b>Türkçe<\/b>/);
});

test('günün planı ve haftalık plan: zayıf tip önce, tekrar kartları, yarım deneme', () => {
  const YD = yukle(), st = YD.durum();
  let p = YD.gunPlan(st, 0); assert.equal(p[0].git, 'lab/okuma', 'hiç çalışılmamışsa en çok sorulu tip'); assert.equal(p[1].git, 'kelime'); assert.equal(p[2].git, 'deneme');
  YD.SIRA.forEach((t) => { st.lab['lab-' + t] = { cozum: { 1: { s: 'A', ok: t !== 'anlam', tip: t } } }; });
  st.deneme['deneme-1'] = { taslak: { bitis: Date.now() + 1e6 } };
  p = YD.gunPlan(st, 7); assert.equal(p[0].git, 'lab/anlam'); assert.equal(p[1].git, 'kelime/tekrar'); assert.match(p[1].ad, /^7 kelime/); assert.equal(p[2].git, 'deneme/deneme-1/sinav');
  const h = YD.haftalik(st); assert.equal(h.length, 7); assert.equal(h[6].is[0].git, 'deneme'); assert.equal(h[0].is[0].git, 'lab/anlam');
});

test('kelime: Leitner (bilinen kutu atlar, bilinmeyen 1. kutuya), vakti gelenler, test üretimi, boşluk', () => {
  const YD = yukle(); yerlestir(YD); const K = YD.kelime, st = YD.durum();
  let x = K.notla(st, 'decline', true); assert.equal(x.k, 1); x = K.notla(st, 'decline', true); assert.equal(x.k, 2);
  x = K.notla(st, 'decline', false); assert.equal(x.k, 1); x = K.notla(st, 'decline', false, true); assert.equal(x.k, 1, 'zordu en az 1');
  st.kelime.kutu.decline.son = Date.now() - 2 * 864e5; st.kelime.kutu.expand = { k: 3, son: Date.now() };
  assert.equal(K.tekrarListe(st).map((w) => w.w).join(), 'decline');
  assert.equal(K.bosalt('Birth rates have declined steadily.', 'decline'), 'Birth rates have ---- steadily.');
  assert.equal(K.bosalt('Many of the conflicts stem from a lack of communication.', 'stem'), 'Many of the conflicts ---- from a lack of communication.');
  const liste = YD.bul('kelime-1').veri.desteler[0].kelimeler, t = K.testUret(liste, 42);
  assert.equal(t.length, 10); t.forEach((q) => { assert.equal(q.secenekler.length, 5); assert.equal(new Set(q.secenekler).size, 5); assert.ok(q.dogru >= 0); });
  assert.ok(t.some((q) => q.tur === 'bosluk') && t.some((q) => q.tur === 'anlam'));
  YD.bul('kelime-1').veri.desteler.forEach((d) => d.kelimeler.forEach((w) => assert.ok(K.bosalt(w.en, w.w), 'örnekte boşluk açılamadı: ' + w.w)));
});

test('süre bütçesi 180 dakikaya sığar, kontrol payı kalır', () => {
  const YD = yukle(), b = YD.sureButce();
  assert.ok(b.toplam < 165 && b.pay > 15, JSON.stringify([b.toplam, b.pay]));
  assert.equal(b.satir.length, 10);
});

test('yds.html: iki kapı (beta + paket), betik sırası, noindex; hub ve paket listesi panele götürür', () => {
  const h = read('ingilizce/yds.html');
  assert.match(h, /^<!doctype html>\n<html lang="tr" class="kapi pkapi" data-paket="yds">/);
  assert.match(h, /<meta name="robots" content="noindex">/);
  assert.match(h, /html\.pkapi body>\*:not\(#pkilit\):not\(#kilit\)\{visibility:hidden\}/);
  const sira = ['../js/supabase-config.js', '../js/acadex-erisim.js', 'assets/kapi.js', 'assets/paket-kapi.js', 'assets/ing.js'].concat(DOSYALAR.map((f) => 'assets/' + f + '.js')).map((x) => h.indexOf('src="' + x + (/^assets\/yd-/.test(x) ? '?v=' : '"')));
  assert.equal(new Set((h.match(/\?v=\d{8}/g) || [])).size, 1, 'yds.css ve yd-*.js aynı sürüm parametresiyle (önbellek: eski CSS + yeni JS karışmasın)');
  assert.ok(sira.every((x, i) => x > 0 && (i === 0 || x > sira[i - 1])), 'betik sırası: ' + sira);
  assert.match(h, /<main id="yd" aria-live="polite"><\/main>/);
  assert.equal((h.match(/data-yd-git="(form|tani|lab|deneme|kelime|dilbilgisi|karne)"/g) || []).length, 7);
  const d = read('ingilizce/assets/dosya.js'), p = read('ingilizce/assets/paket.js');
  assert.match(d, /adim: 1\.25, yol: 'yds\.html'/); assert.match(d, /git: 'lab\/kelime'/); assert.match(d, /\(b\.git \|\| b\.ad\.toLowerCase\(\)\)/);
  assert.match(p, /sinav: 'yds', yol: 'yds\.html' \}/);
  assert.ok(fs.existsSync(path.join(ROOT, 'ingilizce/assets/yds.css')));
});

test('erişilebilirlik ve hareket: optik form grubu, sayaç rolü, tanıtım diyaloğu, hareket azaltma kuralları', () => {
  const c = read('ingilizce/assets/yds.css'), t = read('ingilizce/assets/yd-tanitim.js'), d = read('ingilizce/assets/yd-deneme.js');
  assert.match(c, /@media \(prefers-reduced-motion:reduce\)\{/);
  assert.match(t, /setAttribute\('aria-modal', 'true'\)/); assert.match(t, /e\.key === 'Escape'/);
  assert.match(d, /role="timer"/); assert.match(d, /setAttribute\('role', 'dialog'\)/);
  assert.doesNotMatch(d + t, /window\.(alert|confirm|prompt)\(|[^.\w](alert|confirm)\(/, 'tarayıcı diyaloğu yok');
  assert.doesNotMatch(c, /(^|[^-\w])\.(on|ust|sec|dol)\b(?![-\w])\s*[{,]/m, 'çakışan çıplak sınıf yok');
});

/* --- 21.12.2026: laboratuvar genişletmesi (partiler, setler, konu, karışık pratik, tekrar kutusu) --- */
const LABS = SATIR.filter((r) => r.bolum === 'lab');
test('lab partileri: eski sorular yerinde (ilerleme numaraya bağlı), her parti zorluk taşır, dil bilgisi/tamamlama konulu, parça başına 5/4 soru, harf dengesi, SQL güncel', () => {
  const eski = { 'lab-kelime': 8, 'lab-dilbilgisi': 8, 'lab-cloze': 5, 'lab-tamamlama': 6, 'lab-ceviri': 6, 'lab-okuma': 4, 'lab-diyalog': 5, 'lab-anlam': 5, 'lab-paragraf': 5, 'lab-bozan': 5 };
  const kaynak = require(path.join(ROOT, 'supabase/yds/icerik-lab.js')).lab;
  assert.equal(kaynak.find((l) => l.id === 'lab-kelime').sorular[0].govde, 'The new law is intended to ---- discrimination against workers with disabilities.');
  for (const l of kaynak) { assert.ok(l.sorular.length > eski[l.id], l.id + ' büyümedi'); l.sorular.slice(eski[l.id]).forEach((q, i) => { assert.ok(['orta', 'sinav', 'zor'].includes(q.z), l.id + ' #' + (eski[l.id] + i + 1)); assert.ok(q.parti >= 1); }); }
  for (const r of LABS) { if (['dilbilgisi', 'tamamlama'].includes(r.veri.tip)) assert.ok(r.veri.sorular.every((q) => q.konu), r.id + ' konusuz soru'); assert.ok(!/"cevap"|"aciklama"/.test(JSON.stringify(r.veri))); }
  assert.equal(V.denetle(SATIR).length, 0, V.denetle(SATIR).join('\n'));
  const sql = read('supabase/migrations/20261221_yds_lab.sql'); assert.equal(sql, V.sql(LABS, sql.split('\n')[0] + '\n'), '20261221_yds_lab.sql eski: node tools/yds-veri.js');
  assert.equal((sql.match(/^insert into public\.yds_icerik/gm) || []).length, 10); assert.match(sql, /on conflict \(id\) do update/);
});
test('setler: en çok 10 soru, aynı parçanın soruları bölünmez, zorluk çoğunluktan; konu listesi; setBul', () => {
  const YD = yukle(); yerlestir(YD);
  for (const r of LABS) { const S = YD.lab.setler(r.veri); assert.equal(S.reduce((t, x) => t + x.nolar.length, 0), r.veri.sorular.length);
    S.forEach((x) => { assert.ok(x.nolar.length <= 10 && x.nolar.length > 0); assert.ok(['orta', 'sinav', 'zor'].includes(x.z)); });
    const parcaSet = {}; S.forEach((x) => x.nolar.forEach((n) => { const p = r.veri.sorular[n - 1].parca; if (p) { if (parcaSet[p] !== undefined) assert.equal(parcaSet[p], x.i, r.id + ' parça bölündü ' + p); parcaSet[p] = x.i; } })); }
  const v = { sorular: [{ parca: 'a' }, { parca: 'a' }, { parca: 'a' }, { parca: 'a' }, { parca: 'b', z: 'zor' }, { parca: 'b', z: 'zor' }, { parca: 'b', z: 'zor' }, { parca: 'b', z: 'zor' }, { parca: 'c' }, { parca: 'c' }, { parca: 'c' }, { parca: 'c' }] };
  const S = YD.lab.setler(v); assert.deepEqual(JSON.parse(JSON.stringify(S.map((x) => x.nolar.length))), [8, 4]); assert.equal(YD.lab.setBul(v, 9).set.i, 2); assert.equal(YD.lab.setBul(v, 1).sonraki.i, 2);
  const K = YD.lab.konular(LABS.find((r) => r.id === 'lab-dilbilgisi').veri); assert.ok(K.zaman.length >= 2 && K.devrik.length >= 1); Object.keys(K).forEach((k) => assert.ok(YD.lab.KONU[k], k));
});
test('tekrar kutusu: yanlış → ertesi gün; doğru → 3 gün, 7 gün, sonra öğrenildi; yanlış başa döndürür; deneme yanlışları (boşlar değil) bir kez aktarılır', () => {
  const YD = yukle(), st = YD.durum(), G = 864e5, t0 = new Date(2026, 11, 21, 15, 0).getTime(), gb = new Date(2026, 11, 21).getTime();
  YD.tekrar.ekle(st, 'lab-kelime#3', 'kelime', t0); assert.equal(st.tekrar.kutu['lab-kelime#3'].v, gb + G); assert.equal(YD.tekrar.vadeli(st, t0).length, 0);
  assert.equal(YD.tekrar.vadeli(st, gb + G).join(), 'lab-kelime#3');
  YD.tekrar.sonuc(st, 'lab-kelime#3', true, gb + G); assert.equal(st.tekrar.kutu['lab-kelime#3'].v, gb + G + 3 * G);
  YD.tekrar.sonuc(st, 'lab-kelime#3', false, gb + 4 * G); assert.equal(st.tekrar.kutu['lab-kelime#3'].k, 0); assert.equal(st.tekrar.kutu['lab-kelime#3'].v, gb + 5 * G);
  ['a', 'b', 'c'].forEach(() => YD.tekrar.sonuc(st, 'lab-kelime#3', true, gb + 9 * G)); assert.equal(st.tekrar.kutu['lab-kelime#3'], undefined); assert.equal(st.tekrar.ogrenildi, 1);
  const n = YD.tekrar.denemeAktar(st, 'deneme-4', { 1: { r: 'd', tip: 'kelime' }, 2: { r: 'y', tip: 'kelime' }, 44: { r: 'b', tip: 'okuma' }, 45: { r: 'y', tip: 'okuma' } }, 100, t0);
  assert.equal(n, 2); assert.ok(st.tekrar.kutu['deneme-4#2'] && st.tekrar.kutu['deneme-4#45'] && !st.tekrar.kutu['deneme-4#44']); assert.equal(st.tekrar.kutu['deneme-4#45'].t, 'okuma');
  assert.equal(YD.tekrar.denemeAktar(st, 'deneme-4', { 3: { r: 'y', tip: 'kelime' } }, 100, t0), 0, 'aynı teslim ikinci kez aktarılmaz');
  assert.match(read('ingilizce/assets/yd-deneme.js'), /YD\.tekrar\.denemeAktar\(s, id, p\.soru/);
  Object.values(st.tekrar.kutu).forEach((x) => { x.v = 0; }); const pl = YD.gunPlan(st, 0); assert.equal(pl[0].git, 'lab/tekrar'); assert.match(pl[0].ad, /^2 soru tekrar/); assert.equal(pl[1].git.indexOf('lab/'), 0);
});
test('karışık pratik: 20 soru, ÖSYM ağırlığında (okuma 3, dil bilgisi 3 …), önce çözülmemiş sorular; lobi bağlantıları ve rotalar', () => {
  const YD = yukle(); yerlestir(YD); const st = YD.durum();
  st.lab['lab-kelime'] = { cozum: {}, gecmis: [] }; for (let i = 1; i <= 18; i++) st.lab['lab-kelime'].cozum[i] = { s: 'A', ok: true, tip: 'kelime' };
  let x = 1; const k = YD.lab.karisikKur(st, () => ((x = (x * 9301 + 49297) % 233280) / 233280));
  assert.equal(k.liste.length, 20); const say = {}; k.liste.forEach((q) => { say[q.id] = (say[q.id] || 0) + 1; });
  Object.keys(YD.lab.KARISIK).forEach((t) => assert.equal(say['lab-' + t], YD.lab.KARISIK[t], t));
  assert.equal(k.liste.filter((q) => q.id === 'lab-kelime').map((q) => q.n).sort((a, b) => a - b).join(), '19,20', 'önce çözülmemiş');
  const kok = { innerHTML: '', setAttribute() {}, querySelector: () => null, querySelectorAll: () => [] };
  YD.sayfa.lab(kok, []); assert.match(kok.innerHTML, /href="#lab\/karisik"/); assert.match(kok.innerHTML, /href="#lab\/tekrar"/); assert.match(kok.innerHTML, /set<\/span>/);
  YD.sayfa.lab(kok, ['dilbilgisi']); assert.match(kok.innerHTML, /class="kagit yl-set/); assert.match(kok.innerHTML, /href="#lab\/dilbilgisi\/\d+\/zaman"/);
  YD.sayfa.lab(kok, ['karisik']); assert.match(kok.innerHTML, /#lab\/karisik\/yeni/); YD.sayfa.lab(kok, ['tekrar']); assert.match(kok.innerHTML, /Tekrar kutusu/);
});
/* 21.12.2026: kelime hazinesi (hedef 3.000 sözcük + 300 phrasal, partiler hâlinde) */
test('kelime hazinesi: seviye satırları künyeli, desteler 20 kart, sözcük yinelenmez, kelime-1 korunur; SQL ayrı', () => {
  const kel = SATIR.filter((r) => r.bolum === 'kelime');
  assert.equal(kel[0].id, 'kelime-1'); assert.equal(kel[0].veri.desteler.length, 8, 'eski 80 sözcük yerinde (ilerleme sözcüğe bağlı)');
  const P = kel.filter((r) => r.parti); assert.ok(P.length >= 2);
  P.forEach((r) => { assert.match(r.id, /^kelime-(temel|akademik|ileri|uzman|phrasal)-\d{2}$/); const m = r.veri.meta; assert.ok(m && m.seviye); assert.equal(m.desteler.length, r.veri.desteler.length); m.desteler.forEach((d, i) => { assert.equal(d.n, 20); assert.equal(d.ilk.join(), r.veri.desteler[i].kelimeler.slice(0, 3).map((w) => w.w).join()); }); });
  const tum = []; kel.forEach((r) => r.veri.desteler.forEach((d) => d.kelimeler.forEach((w) => tum.push(w.w))));
  assert.equal(new Set(tum).size, tum.length, 'sözcük iki kez yok'); assert.ok(tum.length >= 280);
  const s = read('supabase/migrations/20261221_yds_kelime.sql'); assert.match(s, /^-- YDS kelime hazinesi: \d+ satır, \d+ sözcük/); assert.ok(!/"cevap"/.test(s));
});
test('kelime stüdyosu: seviye sekmeleri, künyeden desteler, karma test (anlam · boşluk · eşanlam · kalıp), günlük hedef, zayıf sözcükler', async () => {
  const YD = yukle(); yerlestir(YD); const K = YD.kelime, st = YD.durum();
  /* açılışta kelime-1 dışındaki satırlar yalnız künye: veri yok, meta var */
  YD.icerik.forEach((r) => { if (r.bolum === 'kelime' && r.id !== 'kelime-1') { r.meta = r.veri.meta; r._v = r.veri; delete r.veri; } });
  let istek = []; YD.kelimeVeri = async (id) => { istek.push(id); const r = YD.bul(id); r.veri = r._v; return r.veri; };
  assert.equal(K.SEVIYE.map((s) => s.id).join(), 'temel,akademik,ileri,uzman,phrasal');
  assert.equal(K.desteler('temel').length, 5); assert.ok(K.desteler('akademik').length >= 8); assert.equal(K.desteler('akademik')[0].id, 'kelime-1:0');
  assert.equal(K.desteler('phrasal').map((d) => d.n).join(), '20,10'); assert.equal(istek.length, 0, 'künye için kart inmez');
  const l = await K.desteKart('kelime-temel-01:2'); assert.equal(l.length, 20); assert.deepEqual(istek, ['kelime-temel-01']); assert.equal(l[0].r, 'kelime-temel-01');
  assert.equal((await K.desteKart('3')).length, 10, 'eski #kelime/deste/3 bağlantısı'); assert.equal((await K.desteKart('phrasal')).length, 20);
  const t = K.testUret(l, 42); assert.equal(t.length, 10);
  t.forEach((q) => { assert.equal(q.secenekler.length, 5); assert.equal(new Set(q.secenekler).size, 5); assert.ok(q.dogru >= 0); if (q.tur === 'bosluk' || q.tur === 'kalip') assert.match(q.govde, /----/); });
  const turler = new Set(t.map((q) => q.tur)); ['anlam', 'bosluk', 'esanlam', 'kalip'].forEach((x) => assert.ok(turler.has(x), x));
  assert.equal(K.kalipBosalt({ w: 'comply', kalip: ['comply with'] }), '---- with'); assert.equal(K.kalipBosalt({ w: 'rate', kalip: ['rate'] }), null);
  /* günlük hedef + zayıf */
  assert.equal(K.hedef(st), 20); st.kelime.hedef = 30; assert.equal(K.hedef(st), 30); st.kelime.hedef = 7; assert.equal(K.hedef(st), 20, 'geçersiz hedef');
  K.notla(st, 'amount', false, false, 'kelime-temel-01'); K.notla(st, 'average', true); assert.equal(K.bugunYeni(st), 2); assert.equal(st.kelime.kutu.amount.r, 'kelime-temel-01');
  assert.equal(K.zayifSozcuk(st).length, 0); K.notla(st, 'amount', false); assert.equal(K.zayifSozcuk(st).join(), 'amount'); assert.equal(K.bugunYeni(st), 2, 'aynı sözcük ikinci kez yeni sayılmaz');
  const b = await K.bugununListesi(st, 'temel', 5); assert.equal(b.length, 5); assert.ok(b.every((w) => !st.kelime.kutu[w.w]));
  /* lobi: sekmeler, hedef, arama, eski ve yeni rotalar */
  const kok = { innerHTML: '', setAttribute() {}, querySelector: () => null, querySelectorAll: () => [] };
  YD.sayfa.kelime(kok, ['s', 'ileri']); assert.equal(YD.durum().kelime.seviye, 'ileri');
  assert.equal((kok.innerHTML.match(/role="tab"/g) || []).length, 5); assert.match(kok.innerHTML, /aria-selected="true" style="--t:#8A5CF6"/); assert.match(kok.innerHTML, /data-yk-ara/);
  assert.match(kok.innerHTML, /href="#kelime\/deste\/kelime-ileri-01:0"/); assert.match(kok.innerHTML, /href="#kelime\/bugun"/); assert.match(kok.innerHTML, /href="#kelime\/zayif"/);
  assert.equal((kok.innerHTML.match(/data-yk-hedef=/g) || []).length, 4);
  YD.sayfa.kelime(kok, ['s', 'uzman']); assert.match(kok.innerHTML, /hazırlanıyor/);
  const css = read('ingilizce/assets/yds.css'); ['.yk-sev', '.yk-pano', '.yk-hedef', '.yk-ara', '.yk-pd'].forEach((c) => assert.ok(css.indexOf(c) >= 0, c));
});

summary();
