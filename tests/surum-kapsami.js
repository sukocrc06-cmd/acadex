/* ==========================================================================
   tests/surum-kapsami.js — RELEASE SCOPE FREEZE (21.12.2026): kararlı sürümde model destekli DÜZENLEME yolları kapalı; ilk üretim/araştırma/denetim açık.
   Kanıt biçimi: (A) kaynak sözleşmesi (kapı çağrı düzeyinde, eylem listesi sınıflı), (B) gerçek Chrome: kapalı kapı BAŞKA GİRİŞLERDEN de model çağırmaz
   (sohbet, "Acadia ile düzelt" penceresi, doğrudan işlevler, tek bulgu penceresi, toplu onarım) ve aynı girişler kapı AÇIKKEN çağırır (kablolama bozuk değil,
   kapı tutuyor: mutasyon kanıtı), (C) ilk üretim eylemleri kapalıyken geçer. Sağlayıcı yok: sürücünün functions.invoke taklidi yalnız çağrı kaydeder.
   Çalıştırma: node tests/surum-kapsami.js   (Chrome yoksa B/C ATLANDI, geçti sayılmaz)
   ========================================================================== */
'use strict';
/* Bu test SÜRÜMDEKİ (kapalı) durumu sınar: dışarıdan gelen ACADIA_MODEL_ACIK ortam bayrağı kapalı koşuları bozmasın. Açık varyant testte kaynak mutasyonuyla (model: true) kurulur. */
delete process.env.ACADIA_MODEL_ACIK;

const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, calistir, INK } = require('./_ac5-surucu.js');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const KAPALI_EYLEM = ['asetat_uret', 'toplu_onar', 'icerik_onar', 'sohbet_duzenle'];
/* v3.1: 'anlam_dogrula' (hibrit anlam doğrulama) DOĞRULAMA eylemidir, düzenleme değil: kapalı dört model-düzenleme eyleminin dışında; sunucuda kendi kapısı (site_settings.anlam_dogrulama, satır yoksa KAPALI), istemcide HB_ETKIN=false ve canlı arayüze bağlı değil (tests/sunum-v31-hibrit.js). */
const ACIK_EYLEM = ['research', 'fill', 'notes', 'illustrate', 'images', 'plan', 'plan_sonuc', 'coach', 'iddia_dogrula', 'anlam_dogrula', 'final_qa', 'gorsel_qa', 'kanit_ara', 'ek_yenile', 'ek_onayla', 'ek_bagla', 'ek_vazgec',
  'generate', 'enrich', 'shorten', 'question', 'critique', 'check', 'start', 'finish', 'info', 'track'];
const ACIK_INK = INK.replace('var ACADIA_SURUM_KAPSAMI = { model: false };', 'var ACADIA_SURUM_KAPSAMI = { model: true };');
const MODELA = /(?:^|:)(asetat_uret|toplu_onar|icerik_onar|sohbet_duzenle)$/;
const modelN = (o) => (o.sonInv || []).slice((o.inv0 || []).length).filter((n) => MODELA.test(n)).length;

/* ---------------- A: kaynak sözleşmesi ---------------- */
test('A1 kapı varsayılan KAPALI; yayın dosyasında çalışma zamanı açma bayrağı YOK (P1-01: konsoldan/eski sekmeden açılamaz); açma yalnız kaynak sabiti', () => {
  assert.match(SRC, /var ACADIA_SURUM_KAPSAMI = \{ model: false \};/);
  assert.match(SRC, /var kapsamDisi = function \(\) \{ return !ACADIA_SURUM_KAPSAMI\.model; \};/);
  const kapi = SRC.slice(SRC.indexOf('var ACADIA_SURUM_KAPSAMI'), SRC.indexOf('var fn = function (name, body, ms, ac)')); assert.doesNotMatch(kapi, /localStorage|getItem|location\.|window\./, 'kapıyı öğrenci açamaz (window/localStorage/adres okunmaz)');
  assert.doesNotMatch(SRC, /ACADIA_MODEL_ACIK/, 'yayın dosyasında test bayrağı adı bile yok'); });
test('A1b test düzeneği kapıyı yalnız KENDİ kaynak kopyasında açar; yayın dosyası değişmez (sahte başarı üretmez)', () => {
  const dz = fs.readFileSync(path.join(__dirname, '_capraz-duzenek.js'), 'utf8');
  assert.match(dz, /const kapsamAc = \(ink\) => \{[\s\S]*?ACADIA_MODEL_ACIK !== '1'\) return ink;[\s\S]*?model: true/, 'düzenek kaynak kopyasında sabiti çevirir');
  assert.match(dz, /throw new Error\('düzenek: ACADIA_SURUM_KAPSAMI sabiti bulunamadı/, 'sabit yoksa sessizce kapalı koşmaz');
  assert.doesNotMatch(dz, /window\.ACADIA_MODEL_ACIK\s*=/, 'sayfaya çalışma zamanı bayrağı enjekte edilmez');
  const before = fs.readFileSync(path.join(__dirname, '..', 'js', 'acadex-ink.js'), 'utf8'); assert.match(before, /var ACADIA_SURUM_KAPSAMI = \{ model: false \};/, 'yayın dosyası kapalı'); });
test('A2 istemcinin gönderdiği her sunum-research eylemi SINIFLI: kapalı dört eylem ya da açık liste; yeni eylem eklenirse bu test kırılır (sınıflandırmaya zorlar)', () => {
  const g = new Set(); for (const m of SRC.matchAll(/action: *'([a-z_]+)'/g)) g.add(m[1]);
  const bilinen = new Set(KAPALI_EYLEM.concat(ACIK_EYLEM)); const yeni = [...g].filter((a) => !bilinen.has(a)); assert.deepEqual(yeni, [], 'sınıflanmamış eylem: ' + yeni);
  KAPALI_EYLEM.forEach((a) => assert.ok(g.has(a), a + ' istemcide hâlâ var (kod silinmedi, kapıyla kapalı)')); });
test('A3 merkezî koruma fn() içinde ve ağ çağrısından ÖNCE; dört eylem tek düzenli ifadede', () => {
  const i = SRC.indexOf('var fn = function (name, body, ms, ac)'), j = SRC.indexOf("var c = sbc();", i); assert.ok(i > 0 && j > i);
  assert.match(SRC.slice(i, j), /name === 'sunum-research' && body && typeof kapsamEylem === 'function' && kapsamEylem\(body\.action\)\) return Promise\.reject/);
  assert.match(SRC, /var kapsamEylem = function \(a\) \{ return kapsamDisi\(\) && \/\^\(\?:asetat_uret\|toplu_onar\|icerik_onar\|sohbet_duzenle\)\$\/\.test\(String\(a \|\| ''\)\); \};/); });
test('A4 çağrı düzeyi kapıları: her modelli giriş noktasının İLK satırında', () => {
  const ilk = (a) => { const i = SRC.indexOf(a); assert.ok(i > 0, a); return SRC.slice(i, i + 520); };
  assert.match(ilk('var imTekAsetat = function (d, o) {'), /kapsamDisi\(\)\) return Promise\.resolve\(\{ red: 'kapsam' \}\)/);
  assert.match(ilk('var imModel = function (P, d, cagir, oto) {'), /kapsamDisi\(\) && P\.model\.length/);
  assert.match(ilk('var onModel = function (T, d, cagir) {'), /kapsamDisi\(\)\) return Promise\.resolve\(\{ durum: 'kapsam' \}\)/);
  assert.match(ilk('var sdModel = function (A, I, d, cagir) {'), /kapsamDisi\(\)\) return Promise\.resolve\(\{ durum: 'kapsam' \}\)/);
  assert.match(SRC.slice(SRC.indexOf('var ac5Rota = function'), SRC.indexOf('var ac5Rota = function') + 2200), /if \(mod && typeof kapsamDisi === 'function' && kapsamDisi\(\)\) \{ kapsamIst = true; mod = ''; \}/);
  assert.match(SRC, /if \(kapsamIst\) \{ sdBilgi\(sdKapsamIleti\(/);
  assert.match(ilk('var hkKomut = function (is, a, b) {'), /kapsamDisi\(\)\) return false/);
  assert.match(ilk('var imEkAday = function (d) {'), /kapsamDisi\(\)\) return \[\]/);
  { const i = SRC.indexOf('imKapaliMi = function'); assert.ok(i > 0); assert.match(SRC.slice(i, i + 200), /kapsamDisi\(\)\) \|\|/); }
  assert.match(ilk('var imYoUygun = function (d, s) {'), /return 'kapsam'/); assert.match(SRC, /IM_YO_YEREL_NED = \/\^\(\?:bilet\|butce\|sure\|surum\|plan\|kayit\|ornek\|yuva\|kapsam\)\$\/;/, 'kapsam nedeni yerel operatörleri engellemez'); });
test('A5 K3: Kısalt/Zenginleştir/Not/Soru düğmeleri (generate-slide-content) kapalı dört eyleme ULAŞMAZ', () => {
  const i = SRC.indexOf('var REMOTE = '); assert.ok(i > 0); const blok = SRC.slice(i, i + 4000); assert.match(blok, /generate-slide-content/);
  KAPALI_EYLEM.forEach((a) => assert.ok(blok.indexOf(a) < 0, 'REMOTE bloğunda ' + a + ' yok')); });
test('A6 arayüz dürüstlüğü yalnız kapalıyken: eski etiket/hak satırı açık kipte aynen (geri açılabilirlik)', () => {
  assert.match(SRC, /ksp \? pqT\('Acadia ile düzelt', 'Fix with Acadia'\) : pqT\('Acadia ile yeniden oluştur', 'Rebuild with Acadia'\)/); assert.match(SRC, /var hak = ksp \? '' : '<p class="sxd-sub" data-yo-hak=/);
  assert.match(SRC, /IM_YO_ORNEK_YEREL = \[4, 5\]/); assert.match(SRC, /ksp && IM_YO_ORNEK_YEREL\.indexOf\(i\) < 0 \? ''/); });

/* ---------------- B: gerçek Chrome ---------------- */
const SL1 = { id: 's1', lay: 'list', notes: '', plan: { id: 'p1', amac: 'evidence' }, src: ['w1'], els: [
  { id: 'e1', type: 'h', x: 70, y: 46, w: 820, h: 74, text: 'Karar süreçleri', size: 34, color: '#0D1838', align: 'left' },
  { id: 'e2', type: 'ul', x: 70, y: 150, w: 820, h: 300, text: 'Birinci madde kısa bir cümledir.\nBu ikinci madde bilerek çok uzun tutulmuştur ve tek bir cümlenin içinde pek çok farklı fikri art arda sıralayarak okuyucunun dikkatini dağıtmakta, sonuçta kaynakta geçen terimlerle desteklenmeyen genel ifadelere dönüşmektedir [1].\nÜçüncü madde de kısadır.', size: 20, color: '#0D1838', align: 'left' }] };
const deste = () => ({ id: 'd-sk', title: 'SK', lang: 'tr', slides: [JSON.parse(JSON.stringify(SL1))], kaynaklar: [], yol: { k: 'research', tam: 1, ekCagri: 0, ekBilet: { p: JSON.stringify({ id: 'b-sk', exp: Date.now() + 36e5 }), sig: 'x' } } });
const kos = async (ad, adimlar, ink) => { const R = await calistir({ deste: deste(), slayt: 0, adimlar, bilet: true, kayit: false, geri: false, sure: 150000, ink }, ad); assert.equal(R.hata, undefined, ad + ' sayfa hatası: ' + String(R.hata).slice(0, 300)); assert.ok(R.o, ad + ': sonuç yok'); assert.equal((R.o.hata || []).filter((h) => !/Failed to load resource|favicon|net::/i.test(h)).length, 0, ad + ' konsol hatası: ' + JSON.stringify(R.o.hata).slice(0, 300)); return R.o; };
const SOHBET = [{ m: 'rewrite this slide from scratch using the sources', ms: 600 }, { m: 'kaynaklara göre netleştir', ms: 600 }, { m: 'bu slaytı daha akademik yap', ms: 600 }, { m: 'bu maddeyi hedef kitleye uyarla', ms: 600 }];
test('B1 SOHBET: serbest yeniden yazım / kaynaklı onarım / akademik / hedef kitle istekleri — KAPALI: model 0, onay kartı yok, asetat aynı, dürüst ileti; AÇIK: aynı istek model kartı sunar (mutasyon)', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const k = await kos('sk-b1k', SOHBET); assert.equal(modelN(k), 0, 'kapalıyken sunucuya model eylemi gitmedi: ' + (k.sonInv || []).join(',')); assert.equal(k.once, k.sonra, 'asetat değişmedi');
  (k.adim || []).forEach((a, i) => { assert.equal(a.onay, false, SOHBET[i].m + ': model onay kartı yok'); assert.equal((a.yoSon || {}).durum === 'onay', false, SOHBET[i].m + ': yeniden oluştur onay kartı yok'); });
  const son = JSON.stringify((k.adim[0] || {}).son || []); assert.match(son, /yeniden yazmıyor|yapamıyorum|bu sürümde/i, 'dürüst ileti: ' + son.slice(0, 300));
  assert.ok(!/(?:hak|ek yapay zekâ işlemi)\b[^"]{0,40}\d\s*\/\s*2/.test(JSON.stringify(k.adim)), 'kapalıyken hak göstergesi yok');
  const a = await kos('sk-b1a', SOHBET.slice(0, 1), ACIK_INK); const a0 = (a.adim[0] || {}); assert.ok(a0.yoKart || a0.onay, 'kapı AÇIKKEN model seçeneği sunulur (kablolama sağlam): ' + JSON.stringify(a0.kart)); });
test('B2 "ACADIA İLE DÜZELT" penceresi: etiket, başlık, hak satırı, çipler; hak gösterilmez, yeniden oluştur düğmesi yok; sağlayıcı 0 — açıkken eski arayüz', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const PENCERE = "(function () { var b = document.querySelector('[data-yo-ac]'); b.click(); var g = document.querySelector('[data-yo]'); var r = JSON.stringify({ etiket: b.textContent, baslik: (g.querySelector('h3') || {}).textContent, hak: !!g.querySelector('[data-yo-hak]'), ornek: g.querySelectorAll('[data-yo-ornek]').length, git: !!g.querySelector('[data-yo-git]'), ist: !!g.querySelector('[data-yo-ist]'), metin: g.textContent.replace(/\\s+/g, ' ').slice(0, 700) }); var x = g.querySelector('[data-yo-x]'); if (x) x.click(); return r; })()";
  const k = await kos('sk-b2k', [{ eval: PENCERE }]); const P = JSON.parse(k.adim[0].v); assert.equal(modelN(k), 0);
  assert.match(P.etiket, /Acadia ile düzelt/); assert.doesNotMatch(P.etiket, /yeniden oluştur/); assert.match(P.baslik, /Acadia ile düzelt/); assert.equal(P.hak, false, 'hak satırı yok'); assert.equal(P.git, false, 'çalışmayan "yeniden oluştur" düğmesi yok');
  assert.match(P.metin, /Bu sürümde/); assert.doesNotMatch(P.metin, /Kalan ek yapay zekâ|Yapay zekâ ile yeniden oluşturma/);
  const a = await kos('sk-b2a', [{ eval: PENCERE }], ACIK_INK); const Q = JSON.parse(a.adim[0].v); assert.match(Q.etiket, /yeniden oluştur/); assert.equal(Q.hak, true); assert.equal(Q.git, true); assert.ok(Q.ornek >= 7, 'açıkken yedi çip'); });
const DOGRUDAN = `(function () { window.__r = {}; var d = deck, s = d.slides[0], r = window.__r;
  var kaydet = function (k) { return function (v) { r[k] = v && v.red || v && v.durum || v && v.message || 'cozuldu'; }; }, red = function (k) { return function (e) { r[k] = 'RED:' + String(e && e.message || e); }; };
  var dene = function (k, f) { try { f().then(kaydet(k), red(k)); } catch (e) { r[k] = 'ATTI:' + String(e && e.message || e).slice(0, 80); } };
  dene('tek', function () { return imTekAsetat(d, { t: 'x', id: 'p1', amac: 'evidence', mod: 'yeniden', sid: s.id, istek: 'x' }); });
  dene('model', function () { return imModel({ model: [{ x: { code: 'LONG_BULLETS' }, I: { govde: { action: 'icerik_onar' } } }], elle: [], ara: [], sema: [], oto: [], top: 1 }, d, null, false); });
  dene('on', function () { return onModel({ kod: 'LONG_BULLETS', as: 0 }, d); });
  dene('sd', function () { return sdModel({ is: 'netlestir' }, { sigar: true, govde: { action: 'sohbet_duzenle' } }, d); });
  ${KAPALI_EYLEM.map((a) => `dene('fn_${a}', function () { return fn('sunum-research', { action: '${a}' }); });`).join('\n  ')}
  ${ACIK_EYLEM.filter((a) => !/^ek_|^track$/.test(a)).map((a) => `dene('ok_${a}', function () { return fn('sunum-research', { action: '${a}' }); });`).join('\n  ')}
  r.kapali = kapsamDisi(); r.ekAday = imEkAday(d).length; r.kapaliMi = imKapaliMi(); r.uygun = imYoUygun(d, s); return 1; })()`;
test('B3 DOĞRUDAN GİRİŞLER: imTekAsetat / imModel / onModel / sdModel / fn(dört eylem) kapalıyken sağlayıcıya GİTMEZ; ilk üretim, denetim, kanıt ara, not/görsel üretimi eylemleri geçer — açıkken hepsi gider', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const adim = [{ eval: DOGRUDAN }, { bekle: 600 }, { eval: 'JSON.stringify(window.__r)' }];
  const k = await kos('sk-b3k', adim); const R = JSON.parse(k.adim[2].v); const gonderilen = (k.sonInv || []).map((n) => n.replace(/^sunum-research:/, ''));
  assert.equal(R.kapali, true); assert.equal(R.uygun, 'kapsam'); assert.equal(R.ekAday, 0, 'eksik bölüm / yeniden oluştur satır düğmesi adayı yok'); assert.equal(R.kapaliMi, true, 'toplu/otomatik model işi planlanmaz');
  assert.equal(R.tek, 'kapsam'); assert.equal(R.model, 'bos', 'toplu_onar gönderilmedi'); assert.equal(R.on, 'kapsam'); assert.equal(R.sd, 'kapsam');
  KAPALI_EYLEM.forEach((a) => { assert.match(R['fn_' + a], /^RED:kapsam dışı/, a + ' fn() içinde reddedildi'); assert.ok(gonderilen.indexOf(a) < 0, a + ' sağlayıcıya gitmedi'); });
  ACIK_EYLEM.filter((a) => !/^ek_|^track$/.test(a)).forEach((a) => { assert.ok(!/^RED:/.test(R['ok_' + a] || 'x'), a + ' kapalı kapıdan etkilenmez: ' + R['ok_' + a]); assert.ok(gonderilen.indexOf(a) >= 0, a + ' sağlayıcıya iletildi'); });
  const a = await kos('sk-b3a', adim, ACIK_INK); const Q = JSON.parse(a.adim[2].v), g2 = (a.sonInv || []).map((n) => n.replace(/^sunum-research:/, ''));
  KAPALI_EYLEM.forEach((e) => { assert.ok(!/^RED:/.test(Q['fn_' + e]), e + ' açıkken geçer'); assert.ok(g2.indexOf(e) >= 0, e + ' açıkken iletilir (kapı tutuyor)'); }); assert.notEqual(Q.tek, 'kapsam'); });
test('B4 TEK BULGU PENCERESİ (Kalite › bulgu › "Düzeltme önerisi oluştur"): kapalıyken onay/gönderim kartı HİÇ açılmaz, yerel öneri sunulur; açıkken onay kartı açılır', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const BASLA = "(function () { var d = deck, s = d.slides[0], x = { id: 'qa1', code: 'LONG_BULLETS', sources: ['text'], slideIndex: 0, els: ['e2'], why: ['uzun madde'], cids: [] }; onBasla(x); return JSON.stringify({ durum: onS && onS.durum, ozel: !!(onS && onS.I) }); })()";
  const k = await kos('sk-b4k', [{ eval: BASLA }]); const R = JSON.parse(k.adim[0].v); assert.notEqual(R.durum, 'confirming', 'kapalıyken model onay kartı yok: ' + R.durum); assert.equal(R.ozel, false, 'gönderim paketi hazırlanmadı'); assert.equal(modelN(k), 0);
  const a = await kos('sk-b4a', [{ eval: BASLA }], ACIK_INK); assert.equal(JSON.parse(a.adim[0].v).durum, 'confirming', 'açıkken onay kartı (kablolama)'); });
test('B5 SOHBET YEREL YETENEKLER KORUNUR: kapalıyken yerel işler (sil/sırala/yineleme/hesap) hâlâ önizleme sunar, sağlayıcı 0', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const k = await kos('sk-b5', [{ m: '2. maddeyi sil', ms: 500 }]); assert.equal(modelN(k), 0); const a0 = k.adim[0]; assert.ok(a0.plan || a0.uygula || /plan|yo/.test(String(a0.kart || '')), 'yerel öneri kartı: ' + String(a0.kart)); assert.equal(k.once, k.sonra, 'önizleme: uygulanmadan değişmez'); });
test('B6 HEDEF KİTLE: "profile göre uyarla" bölümü ve komutu kapalıyken yok; profil kaydı (koç/denetim kullanımı) çalışır', async () => {
  if (!CHROME) { console.log('  ATLANDI: Chrome yok'); return; }
  const k = await kos('sk-b6', [{ eval: "JSON.stringify({ ok: hkKomut('uyarla', 1, 1), html: pqHk().indexOf('data-hk-is') }); " + "" }]);
  const R = JSON.parse(k.adim[0].v); assert.equal(R.ok, false, 'hkKomut kapalı'); assert.equal(R.html, -1, 'uyarla düğmeleri çizilmez'); assert.equal(modelN(k), 0);
  const a = await kos('sk-b6a', [{ eval: "JSON.stringify({ html: pqHk().indexOf('data-hk-is') })" }], ACIK_INK); assert.ok(JSON.parse(a.adim[0].v).html > 0, 'açıkken düğmeler var'); });
summary();
