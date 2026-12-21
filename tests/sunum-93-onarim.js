/* #93 T3b — ONARIM YÖNLENDİRİCİSİ · HİZMET HATASI · KRİTİK BULGU YOLU (06–07.12.2026)

   NEDEN VAR: canlı v92'de "Acadia ile tümünü iyileştir" (a) yapay zekâ hizmeti yanıt vermediğinde ya da yanıt okunamadığında bulguyu "güvenlik
   denetiminden geçmedi" diye gösteriyor, "elle düzeltilmeli" sayıyor ve o metin için kara listeye alıyordu (geçici hata kalıcı ret oluyordu);
   (b) 18 kritik kodun 16'sı, 35 inceleme kodunun 29'u için hiçbir yol yoktu, satır yalnız genel "otomatik düzeltme yok" diyordu; (c) sunucu
   önerileri işlerle DİZİ SIRASIYLA eşliyordu, modelin atladığı tek iş sonrakilerin hepsini düşürüyordu; (d) istemci 60 sn'de vazgeçiyor, sunucunun
   Groq yedeği (45 + 25 sn) yanıt veremiyordu.

   NE SINAR (her biri gerçek uygulama yolundan; taklit olan yalnız sağlayıcı yanıtıdır):
     S bölümü  — GERÇEK Deno.serve + taklit Gemini/Groq: C01 (okunamayan JSON), C02 (eksik alan / yanlış zarf / atlanan iş), C04 (Gemini → Groq),
                 C05-s (iki sağlayıcı da hata), C16-s (istek başına ≤ 2 sağlayıcı çağrısı), kaynağa uydurma kuralları, icerik_onar JSON onarımı.
     B bölümü  — kaynak dilimleri (ağ yok): C14 (QA_KRITIK ∪ YK_P1 kodlarının hepsi uygulanmış stratejiye ya da açık engele çıkar), C16 sabitleri,
                 birim düzeltme metni, özet sayımı.
     C bölümü  — GERÇEK Chrome (imPlan → imAra → imModel → imUygula → imOzet/imOnizle, tıklama işleyicisi imTikla2): C01, C02, C03, C05, C07, C08, C13,
                 C15, C16, A04-fix, kaynağa uydurma onayı; iki mutasyon.

   NE SINAMAZ: canlı Gemini/Groq/Tavily çağrısı YOK (öneri kalitesi ölçülmez; taklit yanıt canlı başarı değildir). A04-fix düzeneği gerçek hatanın
   biçimini (kaynak "500 MWh", deste "500 MW") taşıyan SENTETİK cümledir. Chrome yoksa C bölümü ATLANDI yazar ve GEÇTİ sayılmaz. */
/* RELEASE SCOPE FREEZE: bu dosya DONMUŞ modelli dalı sınar (asetat_uret / toplu_onar / icerik_onar / sohbet_duzenle). Sürümde `ACADIA_SURUM_KAPSAMI.model = false` iken bu dal kapalıdır; dal silinmedi, kapı açılınca (window.ACADIA_MODEL_ACIK) aynen çalışır — bu test o geri açılabilirliği kanıtlar. Kapalı davranışı `tests/surum-kapsami.js` sınar. */
process.env.ACADIA_MODEL_ACIK = process.env.ACADIA_MODEL_ACIK || '1';

const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');

const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV = derle(SRV_K);
const ink = read('js/acadex-ink.js');
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const cut = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 60)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, 'son bulunamadı: ' + b.slice(0, 60)); return s.slice(i, j); };
const TRH = /[çğıöşüÇĞİÖŞÜ]/;

/* ================= S: gerçek Deno.serve + taklit sağlayıcılar ================= */
const zincir = (ayar) => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: ayar ? { value: ayar } : null, error: null }) : () => q) }); return q; };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }], usage: { total_tokens: 10 } }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
/* o.gemini(isler, sys, ham) / o.groq(isler, sys, ham) → yanıt. say: sağlayıcı çağrı sayıları (C16) */
const kos = async (govde, o) => {
  o = o || {}; const say = { gemini: 0, groq: 0, diger: 0 }, gid = [];
  const ENV = Object.assign({ GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini' }, o.env || {});
  const isler = (us) => { try { const j = JSON.parse(us); return j.jobs || j; } catch (e) { return null; } };
  const f = async (url, init) => { url = String(url);
    if (/generativelanguage/.test(url)) { say.gemini++; const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || ''; gid.push({ p: 'gemini', us, sys }); return o.gemini ? o.gemini(isler(us), sys, us) : hataY(503); }
    if (/api\.groq\.com/.test(url)) { say.groq++; const g = JSON.parse(init.body), sys = g.messages[0].content, us = g.messages[1].content; gid.push({ p: 'groq', us, sys }); return o.groq ? o.groq(isler(us), sys, us) : hataY(500); }
    say.diger++; return hataY(404); };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', o.kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok', is_anonymous: !!o.anonim } }, error: null }) }, from: () => zincir(o.ayar), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error, log = []; console.log = (...a) => log.push(a.join(' ')); console.error = () => {}; console.warn = () => {};
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(govde) }));
    return { status: x.status, j: await x.json(), say, gid, log }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const idHashF = new Function(SRV_K.match(/const idHash = [^\n]+/)[0].replace(/: string/g, '').replace('const idHash =', 'return'))();
const M1 = 'Bu madde aslında gereğinden uzun yazılmış bir açıklama cümlesidir ve kısaltılabilir.', M2 = 'Ekip süreci haftalık toplantılarla izler ve kararları panoya yazar.', M3 = 'Geri bildirimler her sürümden sonra toplanır ve gruplanır.';
const IS = (metin, kod, id, ek) => Object.assign({ kod: kod || 'LONG_BULLETS', neden: 'uzun', baslik: 'Başlık', hedefler: [{ element_id: id, hash: idHashF(metin), metin }], baglam: [], parcalar: [] }, ek || {});
const ONR = (j, yeni, ek) => Object.assign({ issue_code: j.issue.code, proposal_type: 'wording_only', targets: [{ element_id: j.targets[0].element_id, expected_text_hash: j.targets[0].hash, replacement_text: yeni }], evidence: [], preserved_facts: [], added_facts: [], reason: 'Kısa gerekçe.', limitations: [] }, ek || {});
const KISA = { [M1]: 'Bu madde gereğinden uzun yazılmış bir açıklama cümlesidir.', [M2]: 'Ekip süreci haftalık toplantılarla izler.', [M3]: 'Geri bildirimler her sürümden sonra toplanır.' };
const iyi = (J, numarali) => J.map((j, i) => ONR(j, KISA[j.targets[0].text], numarali ? { job: j.job } : {}));
const UC = () => [IS(M1, 'LONG_BULLETS', 'e1'), IS(M2, 'LONG_BULLETS', 'e2'), IS(M3, 'LONG_BULLETS', 'e3')];
const TOPLU = (isler) => ({ action: 'toplu_onar', v: 1, dil: 'tr', isler });

test('S-C01 okunamayan model JSON\'u: Gemini bozuk yanıt verirse TEK Groq yedeği denenir ve hangi sağlayıcının neden cevapladığı yazılır; onarılabilir biçim (kod çiti, sondaki virgül) yedeğe düşmeden okunur; ikisi de okunamazsa durum "yanit" (içerik reddi değil)', async () => {
  let r = await kos(TOPLU(UC()), { gemini: () => gm('{{{ bu json değil'), groq: (J) => gq(JSON.stringify({ repairs: iyi(J, true) })) });
  assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j)); assert.equal(r.j.saglayici, 'groq'); assert.equal(r.j.yedek, true); assert.equal(r.j.neden, 'gemini_json');
  assert.deepEqual(r.j.deneme.map((d) => [d.saglayici, d.durum]), [['gemini', 'json'], ['groq', 'tamam']]); assert.deepEqual(r.say, { gemini: 1, groq: 1, diger: 0 });
  assert.equal(r.j.oneriler.filter((x) => x.oneri).length, 3);
  r = await kos(TOPLU(UC()), { gemini: (J) => gm('```json\n' + JSON.stringify({ repairs: iyi(J, true) }).replace(/\]\}$/, ',]}') + '\n```'), groq: () => { throw new Error('Groq çağrılmamalıydı'); } });
  assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j)); assert.equal(r.j.saglayici, 'gemini'); assert.equal(r.j.yedek, false); assert.ok(!('neden' in r.j)); assert.deepEqual(r.say, { gemini: 1, groq: 0, diger: 0 });
  r = await kos(TOPLU(UC()), { gemini: () => gm('{{{'), groq: () => gq('<html>hata</html>') });
  assert.equal(r.j.durum, 'yanit', JSON.stringify(r.j)); assert.equal(r.j.neden, 'gemini_json+groq_json'); assert.deepEqual(r.j.oneriler, [], 'öneri yok; hiçbir iş "reddedildi" sayılmaz'); assert.deepEqual(r.say, { gemini: 1, groq: 1, diger: 0 });
  const satir = r.log.filter((l) => /"toplu_onar"/.test(l))[0]; assert.ok(satir && !/açıklama cümlesi|haftalık toplantı/.test(r.log.join('\n')), 'günlükte asetat metni yok'); assert.match(satir, /"neden":"gemini_json\+groq_json"/);
});
test('S-C01b tek öneri yolu (icerik_onar): kod çitli ve sondaki virgüllü yanıt artık okunur (önce çıplak JSON.parse → "yanıt geçersiz"); mutasyon: onarım kaldırılırsa aynı yanıt reddedilir', async () => {
  const is = IS(M1, 'LONG_BULLETS', 'e1'), g = Object.assign({ action: 'icerik_onar', v: 1, dil: 'tr' }, is);
  const cevap = (J, sys, us) => { const j = JSON.parse(us); return gq('```json\n' + JSON.stringify(ONR({ issue: { code: 'LONG_BULLETS' }, targets: [{ element_id: 'e1', hash: is.hedefler[0].hash }] }, KISA[M1])).replace(/\}$/, ',}') + '\n```'); };
  const o = { ayar: { acik: true }, gemini: () => hataY(503), groq: cevap };
  const r = await kos(g, o); assert.equal(r.status, 200); assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j)); assert.equal(r.j.oneri.targets[0].replacement_text, KISA[M1]);
  const m = degis(SRV_K, 'catch { j = typeof jsonCoz === "function" ? jsonCoz(ham) : null; if (j == null) return { hata: "json" }; }', 'catch { return { hata: "json" }; }');
  const r2 = await kos(g, Object.assign({ kaynak: derle(m) }, o)); assert.notEqual(r2.j.durum, 'tamam', 'mutasyon yakalanmadı: ' + JSON.stringify(r2.j));
});
test('S-C02 eksik alan / yanlış zarf / atlanan iş: eksik alanlı öneri yalnız KENDİSİ "alan" diye düşer; model bir işi atlarsa öneriler yankılanan "job" numarasıyla doğru işe bağlanır (sıra değişse de), atlanan iş "eksik"; çıplak dizi okunur; tanınmayan zarf Groq yedeğine düşer; mutasyon: sıra ile eşleme atlanan işten sonrakileri düşürür', async () => {
  let r = await kos(TOPLU(UC()), { gemini: (J) => { const R = iyi(J, true); delete R[1].reason; return gm(JSON.stringify({ repairs: R })); } });
  assert.equal(r.j.durum, 'tamam'); assert.deepEqual(r.j.oneriler.map((x) => (x.oneri ? 'ok' : x.hata)), ['ok', 'alan', 'ok']);
  const atla = (J) => { const R = iyi(J, true); return gm(JSON.stringify({ repairs: [R[2], R[0]] })); };      /* iş 1 atlandı, sıra ters */
  r = await kos(TOPLU(UC()), { gemini: atla }); assert.equal(r.j.durum, 'tamam', JSON.stringify(r.j));
  assert.deepEqual(r.j.oneriler.map((x) => (x.oneri ? x.oneri.targets[0].element_id : x.hata)), ['e1', 'eksik', 'e3']); assert.deepEqual(r.j.oneriler.map((x) => x.i), [0, 1, 2]);
  assert.match(r.gid[0].us, /"job":0/); assert.match(r.gid[0].sys, /"job"/, 'istem iş numarasının yankılanmasını ister');
  assert.match(r.log.filter((l) => /"toplu_onar"/.test(l))[0], /"eksik":1/);
  /* numarasız ama kod + öğe kimliği tek işe uyuyor → yine doğru iş */
  r = await kos(TOPLU(UC()), { gemini: (J) => { const R = iyi(J, false); return gm(JSON.stringify({ repairs: [R[2], R[0]] })); } });
  assert.deepEqual(r.j.oneriler.map((x) => (x.oneri ? x.oneri.targets[0].element_id : x.hata)), ['e1', 'eksik', 'e3']);
  r = await kos(TOPLU(UC()), { gemini: (J) => gm(JSON.stringify(iyi(J, true))) }); assert.equal(r.j.durum, 'tamam'); assert.equal(r.j.oneriler.filter((x) => x.oneri).length, 3, 'çıplak dizi');
  r = await kos(TOPLU(UC()), { gemini: (J) => gm(JSON.stringify({ sonuc: iyi(J, true) })), groq: (J) => gq(JSON.stringify({ repairs: iyi(J, true) })) });
  assert.equal(r.j.saglayici, 'groq'); assert.equal(r.j.neden, 'gemini_zarf'); assert.deepEqual(r.say, { gemini: 1, groq: 1, diger: 0 });
  const m = degis(SRV_K, 'const E = toEsle(R, tmG);', 'const E = tmG.map((_t: any, i: number) => R[i] ?? null);');      /* FINAL AF-02: modele giden iş listesi tmG (kanıtsız işler çıkarıldı); mutasyon aynı: iş numarası yerine sıra */
  const rm = await kos(TOPLU(UC()), { kaynak: derle(m), gemini: atla });
  assert.notDeepEqual(rm.j.oneriler.map((x) => (x.oneri ? x.oneri.targets[0].element_id : x.hata)), ['e1', 'eksik', 'e3'], 'mutasyon yakalanmadı');
  assert.ok(rm.j.oneriler.filter((x) => x.oneri).length < 2, 'sıra ile eşlemede atlanan iş öteki önerileri de düşürür: ' + JSON.stringify(rm.j.oneriler));
});
test('S-C04 Gemini hatası → Groq yedeği cevaplar: 503 / 429 / zaman dışı her durumda TEK Groq isteği, yanıt "yedek: true" ve neden kodunu taşır; Groq yükü boy kuralını aşarsa yedek gönderilmez', async () => {
  for (const [st, neden] of [[503, 'gemini_sunucu'], [429, 'gemini_kota'], [404, 'gemini_model']]) {
    const r = await kos(TOPLU(UC()), { gemini: () => hataY(st), groq: (J) => gq(JSON.stringify({ repairs: iyi(J, true) })) });
    assert.equal(r.j.durum, 'tamam', st + ' ' + JSON.stringify(r.j)); assert.equal(r.j.saglayici, 'groq'); assert.equal(r.j.yedek, true); assert.equal(r.j.neden, neden); assert.deepEqual(r.say, { gemini: 1, groq: 1, diger: 0 });
    assert.equal(r.j.oneriler.filter((x) => x.oneri).length, 3);
  }
  const dolgu = (n, i) => ('Uzun bir madde metni ' + i + ' ').repeat(40).slice(0, n).trim();
  const buyuk = Array.from({ length: 8 }, (_, i) => IS(dolgu(1190, i), 'LONG_BULLETS', 'b' + i, { baglam: [dolgu(290, 'a' + i), dolgu(290, 'b' + i), dolgu(290, 'c' + i)] }));
  const r = await kos(TOPLU(buyuk), { gemini: () => hataY(503), groq: () => { throw new Error('boy kuralı: Groq çağrılmamalıydı'); } });
  assert.equal(r.j.durum, 'hata', JSON.stringify(r.j).slice(0, 300)); assert.equal(r.j.neden, 'gemini_sunucu+groq_boyut'); assert.deepEqual(r.say, { gemini: 1, groq: 0, diger: 0 });
});
test('S-C05 iki sağlayıcı da başarısız: durum hizmet hatasıdır (hata / kota), öneri listesi yoktur, yeniden deneme yoktur; kapalı kapı ve misafir oturum hiç çağrı yapmaz', async () => {
  let r = await kos(TOPLU(UC()), { gemini: () => hataY(503), groq: () => hataY(500) });
  assert.equal(r.j.durum, 'hata'); assert.equal(r.j.neden, 'gemini_sunucu+groq_sunucu'); assert.deepEqual(r.j.oneriler, []); assert.deepEqual(r.say, { gemini: 1, groq: 1, diger: 0 });
  r = await kos(TOPLU(UC()), { gemini: () => hataY(503), groq: () => hataY(429) }); assert.equal(r.j.durum, 'kota'); assert.deepEqual(r.say, { gemini: 1, groq: 1, diger: 0 });
  r = await kos(TOPLU(UC()), { env: { SUNUM_TOPLU_ONARIM: 'kapali' } }); assert.equal(r.j.durum, 'kapali'); assert.deepEqual(r.say, { gemini: 0, groq: 0, diger: 0 });
  r = await kos(TOPLU(UC()), { anonim: true }); assert.equal(r.status, 403); assert.deepEqual(r.say, { gemini: 0, groq: 0, diger: 0 });
});
test('S-C16 sunucu çağrı sınırı tek yerde: TO_SAGLAYICI_MAX = 2; yukarıdaki bütün senaryolarda istek başına sağlayıcı çağrısı ≤ 2 (Gemini ≤ 1, Groq ≤ 1); mutasyon: Gemini iki kez denenirse sayım yakalar', async () => {
  assert.match(SRV_K, /\nconst TO_SAGLAYICI_MAX = 2;/);
  for (const o of [{ gemini: () => hataY(503), groq: () => hataY(500) }, { gemini: () => gm('{{{'), groq: () => gq('{{{') }, { gemini: () => hataY(429), groq: () => hataY(429) }, { gemini: (J) => gm(JSON.stringify({ repairs: iyi(J, true) })) }]) {
    const r = await kos(TOPLU(UC()), o); assert.ok(r.say.gemini <= 1 && r.say.groq <= 1 && r.say.gemini + r.say.groq <= 2, JSON.stringify(r.say)); assert.ok(r.j.deneme.length <= 2);
  }
  const m = degis(SRV_K, 'if (r.durum === "tamam") { const q = oku(r.metin); R = q.R; gNeden = q.neden; if (R) { saglayici = "gemini"; model = r.model; } } else gNeden = r.durum;',
    'if (r.durum === "tamam") { const q = oku(r.metin); R = q.R; gNeden = q.neden; if (R) { saglayici = "gemini"; model = r.model; } } else { gNeden = r.durum; await gmCagir(po, gk, m, sistem, [{ text: user }], { maxTok: 8000, zamanMs: TO_ZAMAN }); }');
  const rm = await kos(TOPLU(UC()), { kaynak: derle(m), gemini: () => hataY(503), groq: () => hataY(500) }); assert.equal(rm.say.gemini, 2, 'mutasyon: ikinci Gemini çağrısı sayıldı (gerçek kodda 1)');
});
test('S-UYUM kaynağa uydurma (sunucu): yalnız kanıtlı fact_revision kabul edilir; wording_only "tur", sayıyı değiştiren ya da parçadaki sayıyı ekleyen öneri "sayi"; mutasyon: sayı kuralı kalkarsa parçadaki sayıyı ekleyen öneri geçer', async () => {
  const MT = 'Şirketin kurulu gücü 120 MW olarak hedefleniyor.', PM = 'Şirketin kurulu gücü 2024 sonunda 120 MW olarak gerçekleşti.';
  const is = () => [IS(MT, 'VALUE_STATUS_CHANGED', 'e1', { neden: 'gerçekleşen değer hedef diye yazılmış', parcalar: [{ sid: 'w1abcd', pid: 'p' + idHashF('w1abcd|' + PM), metin: PM }] })];
  const dene = async (ek, yeni, kaynak) => (await kos(TOPLU(is()), { kaynak, gemini: (J) => gm(JSON.stringify({ repairs: [ONR(J[0], yeni, Object.assign({ job: 0 }, ek))] })) })).j;
  const KN = { proposal_type: 'fact_revision', evidence: [{ sid: 'w1abcd', pid: 'p' + idHashF('w1abcd|' + PM) }] };
  let j = await dene(KN, 'Şirketin kurulu gücü 120 MW olarak gerçekleşti.'); assert.equal(j.durum, 'tamam', JSON.stringify(j)); assert.ok(j.oneriler[0].oneri, JSON.stringify(j.oneriler[0])); assert.equal(j.oneriler[0].oneri.proposal_type, 'fact_revision');
  j = await dene({}, 'Şirketin kurulu gücü 120 MW olarak gerçekleşti.'); assert.equal(j.oneriler[0].hata, 'tur', 'wording_only kabul edilmez');
  j = await dene(KN, 'Şirketin kurulu gücü 125 MW olarak gerçekleşti.'); assert.equal(j.oneriler[0].hata, 'sayi');
  j = await dene(KN, 'Şirketin kurulu gücü 2024 sonunda 120 MW olarak gerçekleşti.'); assert.equal(j.oneriler[0].hata, 'sayi', 'parçadaki sayı (2024) da eklenemez');
  const m = degis(SRV_K, 'if (sA !== sB) return { hata: "sayi" }; }', 'if (false) return { hata: "sayi" }; }');
  j = await dene(KN, 'Şirketin kurulu gücü 2024 sonunda 120 MW olarak gerçekleşti.', derle(m)); assert.notEqual(j.oneriler[0].hata, 'sayi', 'mutasyon yakalanmadı');
  /* istemci ve sunucu listesi birebir */
  const srvU = new Function('return ' + SRV_K.match(/\nconst ON_UYUM = (\[[^\]]+\]);/)[1])(), cliU = Object.keys(new Function('return ' + ink.match(/\n  var ON_UYUM = (\{[^}]+\});/)[1])());
  assert.deepEqual(srvU.slice().sort(), cliU.slice().sort()); const kod = SRV_K.match(/\nconst ON_KOD = \[[\s\S]*?\];/)[0]; srvU.forEach((k) => assert.ok(kod.includes('"' + k + '"'), 'ON_KOD ' + k));
});

/* ================= B: kaynak dilimleri ================= */
const obj = (ad) => new Function('return ' + cut(ink, '\n  var ' + ad + ' = {', '};').replace('\n  var ' + ad + ' = ', '') + '}')();
const YOL = (() => new Function(cut(ink, '  var IM_YOL = {', '  var imEngel = ') + '; return { IM_YOL: IM_YOL, TR: IM_ENGEL_TR, EN: IM_ENGEL_EN };')())();
const STR = new Function('return ' + ink.match(/\n  var IM_STR = (\{[^\n]+\});/)[1])();
test('C14 yol tablosu: QA_KRITIK ve YK_P1\'in HER kodu sıralı strateji listesine çıkar; her strateji uygulanmış bir işleve (IM_STR) ya da TR + EN metni olan açık engele karşılık gelir; kritik kodda onaysız yol yalnız kanıt denetimli stratejidir', () => {
  const KR = Object.keys(obj('QA_KRITIK')), P1 = Object.keys(obj('YK_P1')); assert.equal(KR.length, 18); assert.equal(P1.length, 40);      /* STUDENT FIRST P0-02: +NUMERIC_CHECK_INCOMPLETE (kullanıcının sayıları bağımsız hesapla doğrulanamadı; yol engel:hesap, yeni sayı üretilmez). #95-LIVE: +EVIDENCE_CHECK_INCOMPLETE / EVIDENCE_SUPPORT_UNCONFIRMED (yol engel:denetim); v1.0 akademik: +REQUIRED_DIMENSION_MISSING / REQUEST_LANGUAGE_UNVERIFIED (yol engel:bolum) */
  const UY = Object.keys(obj('ON_UYUM'));
  KR.concat(P1).forEach((k) => { const y = YOL.IM_YOL[k]; assert.ok(Array.isArray(y) && y.length, 'yol yok: ' + k);
    y.forEach((s, i) => { if (s.indexOf('engel:') === 0) { const n = s.slice(6); assert.equal(i, y.length - 1, k + ': engel son çaredir'); assert.ok(YOL.TR[n] && YOL.EN[n], k + ' engel metni: ' + n); } else assert.ok(STR[s], k + ': uygulanmamış strateji ' + s); });
    assert.ok(y[y.length - 1].indexOf('engel:') === 0, k + ': yol bitince açık engel');
    if (y.indexOf('uyum') >= 0) assert.ok(UY.indexOf(k) >= 0, k + ' ON_UYUM\'da'); });
  UY.forEach((k) => assert.ok(YOL.IM_YOL[k].indexOf('uyum') >= 0, k));
  /* strateji adlarının işlevi kaynakta gerçekten var */
  Object.keys(STR).forEach((s) => assert.ok(new RegExp('\\n  var ' + STR[s] + ' = function').test(ink), s + ' → ' + STR[s]));
  /* engel metinleri: iki cümle (neden + tek eylem), EN'de Türkçe harf yok, TR ≠ EN */
  Object.keys(YOL.TR).forEach((n) => { assert.ok(YOL.EN[n], n); assert.ok(!TRH.test(YOL.EN[n]), 'EN içinde Türkçe: ' + n); assert.ok(YOL.TR[n].split('. ').length >= 2, n); });
  /* kritik (P0) kodda onaysız uygulanabilen stratejiler: yalnız kanıt denetimli olanlar. 'birim' → imBirimDestek (idKarar), 'kaynak' → onMevcutKanit tekKaynak,
     'atifduz' → onKaynakDestek; 'uyum' → fact_revision (onay), 'kaldir'/'notkoc'/'atif' → onay: 1 sabit; 'ara' → onay kutusu + onay: 1 */
  const ONAYLI = { uyum: 1, kaldir: 1, notkoc: 1, atif: 1, ara: 1 }, KANITLI = { birim: 1, kaynak: 1, atifduz: 1 };
  KR.forEach((k) => YOL.IM_YOL[k].forEach((s) => { if (s.indexOf('engel:') !== 0) assert.ok(ONAYLI[s] || KANITLI[s], k + ': ' + s + ' kritik kodda ne onaylı ne kanıt denetimli'); }));
  assert.match(ink, /return \{ tur: 'yerel', x: x, T: T, P: Pk, onay: 1, ac: pqT\('kaynaklarda desteği bulunamayan madde/); assert.match(ink, /\? \{ tur: 'atif', onay: 1, x: x, sid: s\.id \} : null; \};/);
  assert.match(ink, /onay: imBirimDestek\(d, y\.yeni, fx\) \? 0 : 1,/); assert.match(ink, /if \(!is\.secildi && !imBirimDestek\(d, by\.yeni, is\.fx\)\) \{ is\.onay = 1; return 'bekle'; \}/, 'uygulama anında kanıt yeniden sınanır');
  assert.match(ink, /P\.model = P\.model\.filter\(function \(m\) \{ return !ON_SAYI\[m\.x\.code\] && !ON_UYUM\[m\.x\.code\]; \}\);/, 'otomatik akış: kaynağa uydurma modele gitmez');
  /* engel satırı panelde: genel "otomatik düzeltme yok" yerine neden + eylem; EN sözlükte */
  assert.match(ink, /data-im-engel="' \+ X\(en\) \+ '"/); assert.match(ink, /ek\['Teslim engeli:'\] = 'Delivery blocked:'/); assert.match(ink, /Object\.keys\(IM_ENGEL_TR\)\.forEach\(function \(k\) \{ if \(IM_ENGEL_EN\[k\]\) ek\[IM_ENGEL_TR\[k\]\] = IM_ENGEL_EN\[k\]; \}\);/);
});
test('C16-sabit çağrı ve süre sınırları tek yerde ve iki yanda tutarlı: istemci IM_SINIR {toplu 1, ara 2, saglayici 2}, IM_MS sunucunun en kötü süresinden (TO_ZAMAN + ID_ZAMAN_MS) büyük', () => {
  const S = new Function('return ' + ink.match(/\n  var IM_SINIR = (\{[^}]+\});/)[1])(), IM_MS = +ink.match(/var IM_MAX_IS = 8, IM_MS = (\d+),/)[1];
  assert.deepEqual(S, { toplu: 1, ara: 2, saglayici: 2, sunucuMs: 70000 });
  const TO = +SRV_K.match(/TO_ZAMAN = (\d+)/)[1], ID = +SRV_K.match(/ID_ZAMAN_MS = (\d{4,})/)[1], MAX = +SRV_K.match(/\nconst TO_SAGLAYICI_MAX = (\d+);/)[1];
  assert.equal(MAX, S.saglayici); assert.equal(TO + ID, S.sunucuMs, 'sunucu en kötü süre'); assert.ok(IM_MS > S.sunucuMs, 'istemci Groq yedeği yanıt veremeden vazgeçmez: ' + IM_MS + ' > ' + S.sunucuMs);
  assert.match(ink, /if \(\(P\.istek \|\| 0\) >= IM_SINIR\.toplu\) return Promise\.resolve\(\{ durum: 'sinir' \}\);/); assert.match(ink, /if \(deck !== d \|\| P\.araIstek >= IM_SINIR\.ara\) \{ a\.sonuc = 'bayat'; return; \}/);
  assert.match(SRV_K, /else if \(deneme\.length >= TO_SAGLAYICI_MAX\) qNeden = "sinir";/);
});
test('B1 birim düzeltme metni (imBirimMetin): yalnız değerin hemen ardındaki simge birim değişir; yazıyla birim, ekli biçim, birden çok eşleşme ya da zaten doğru birim → iş yok; sayı aynı kalır', () => {
  const f = new Function(cut(ink, '  var imBirimMetin = function', '  var imBirimDestek') + ';return imBirimMetin;')(), fx = { ham: '500', eski: 'MW', yeni: 'MWh' };
  const y = f('Tesis 500 MW ile açılacak [1]\nİkinci hat 1.500 MW taşıyor', fx); assert.equal(y.yeni, 'Tesis 500 MWh ile açılacak [1]'); assert.equal(y.metin.split('\n')[1], 'İkinci hat 1.500 MW taşıyor', '1.500 başka sayıdır'); assert.equal(y.sat, 0);
  assert.equal(f('Tesis 500 megavatlık olacak', fx), null); assert.equal(f("Tesis 500 MW'lık olacak", fx), null); assert.equal(f('Biri 500 MW, öteki de 500 MW', fx), null); assert.equal(f('Tesis 500 MWh ile açılacak', fx), null);
  assert.equal(f('Tesis 500 MW ile açılacak', { ham: '500', eski: 'MW', yeni: 'MW' }), null); assert.equal(f('Tesis 500 MW ile açılacak', { ham: '500', eski: 'MW', yeni: 'x<y' }), null);
});
test('C13-özet sayım dürüst: hizmet/biçim hatası yüzünden önerisi olmayan iş "çözüldü" ya da "elle düzeltilmeli" sayılmaz, ayrı "yeniden denenebilir" sayılır; doğrulama reddi "çözülemedi"de kalır', () => {
  const arr = (x) => (Array.isArray(x) ? x : []), imOzet = new Function('arr', cut(ink, '  var imOzet = function (P, r) {', '  var IM_IS_TR = ') + ';return imOzet;')(arr);
  const n = (h, k) => +new RegExp('data-' + k + '="(\\d+)"').exec(h)[1];
  const x = (c) => ({ code: c, severity: 'warning' }), P = { top: 6, oto: [{ tur: 'kisa', x: x('LONG_BULLETS') }], elle: [x('SECTION_DROPPED')], ara: [], model: [{ x: x('A'), red: 'servis', servis: 'hata' }, { x: x('B'), red: 'eksik' }, { x: x('C'), red: 'sayi' }, { x: x('D'), red: 'kanit' }] };
  let h = imOzet(P, null); assert.equal(n(h, 'tekrar'), 2); assert.equal(n(h, 'coz'), 1, 'hazır: yalnız yerel iş'); assert.equal(n(h, 'veri'), 1); assert.equal(n(h, 'kal'), 2, 'elle + doğrulama reddi'); assert.match(h, /data-im-tekrar>2 için öneri alınamadı \(yeniden denenebilir\)/);
  h = imOzet(P, { yapilan: ['x'], bekleyen: 0, dogrulanamadi: 0, kismi: 0, baskaCozdu: 0 }); assert.equal(n(h, 'coz'), 1); assert.equal(n(h, 'tekrar'), 2); assert.equal(n(h, 'kal'), 2);
  h = imOzet({ top: 2, oto: [], elle: [], model: [], ara: [{ x: x('UNVERIFIED_NUMBERS') }, { x: x('UNVERIFIED_NUMBERS') }] }, null); assert.equal(n(h, 'ara'), 2); assert.equal(n(h, 'kal'), 0); assert.match(h, /data-im-ara>2 için web’de kanıt aranabilir \(onayınla\)/);
  h = imOzet({ top: 1, oto: [{ tur: 'kisa', x: x('LONG_BULLETS') }], elle: [], model: [] }, null); assert.ok(!/data-im-tekrar>/.test(h) && !/data-im-ara>/.test(h), 'sıfırken ek satır yok (eski görünüm aynı)');
  /* gerçek neden metinleri ve EN karşılıkları */
  ['misafir', 'yanit', 'bayat'].forEach((k) => assert.match(ink, new RegExp("var md93 = \\{[^\\n]*" + k + ": '")));
  const RED = new Function('return ' + ink.match(/\n  var IM_RED_TR = (\{[\s\S]*?\});\n/)[1])(); assert.deepEqual(Object.keys(RED).sort(), ['alan', 'bos', 'eksik', 'json', 'yanit']);
  Object.keys(RED).forEach((k) => { assert.ok(!/güvenlik denetimi/.test(RED[k]), k + ': hizmet hatası "güvenlik denetimi" demez'); assert.match(RED[k], /içerik değerlendirilmedi/); assert.match(ink, new RegExp("var rd93 = \\{[\\s\\S]*?" + k + ": '")); });
});

/* ================= C: gerçek Chrome ================= */
const SON = '  if (me()) boot();\n\n  })();', KANCA = "  window.__K = { ic: function (src) { return eval(src); } };\n";
const H = new Function(ink.match(/  var kyHash = function[^\n]+/)[0] + '; return kyHash;')();
const kay = (url, ps) => { const sid = 'w' + H(url); return { sid, n: null, tur: 'web', url, baslik: 'Başlık ' + sid, site: new URL(url).hostname, tarih: '2024', erisim: '2026', apa: 'APA ' + sid, ref: null, kalite: { guvenilir: null, sendika: null }, parca: ps.map((m) => ({ pid: 'p' + H(sid + '|' + m), metin: m, yer: null, tur: 'pasaj' })) }; };
const as = (id, t, b) => ({ id, lay: 'list', v: 0, notes: 'Not ' + id + ' içeriği anlatır ve dinleyiciye bağlamı verir; konunun neden önemli olduğunu açıklar.', els: [{ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 42 }, { id: id + 'u', type: 'ul', text: b.join('\n'), x: 70, y: 150, w: 820, h: 340, size: 22 }] });
const kapak = (id, t, lay) => ({ id, lay, notes: '', els: [{ id: id + 'h', type: 'h', text: t, x: 70, y: 200, w: 820, h: 90, size: 54 }] });
const C_NUF = 'Türkiye nüfusu 2023 yılında 85,3 milyon kişi oldu', C_OTO = 'Kentte 2023 yılında 412 yeni otobüs hizmete girdi', C_MET = 'Metro hattı 2023 yılında 18 kilometre uzadı', C_TRM = 'Tramvay ağı 2022 yılında 27 yeni durak kazandı';
/* uzun maddeler: model önerisi (KISALT) de, deterministik kısaltma (tzKisa: ";" sınırında, ekranda kalan baş tam önerme) de çözebilir; ikisi de sayı/atıf taşımaz */
const UZ1 = 'Planlama döngüsü: ekip haftalık toplantılarda işlerin önceliğini sırayla konuşuyor; hangi işlerin sonraya kaldığını ayrıntılı biçimde ve açık bir dille ele alıyor, alınan bütün kararları ortak panoya yazıyor ve bir sonraki hafta aynı panodan izliyor, eksik kalan işleri de yeniden gündeme alıyor';
const UZ2 = 'Geri bildirim: her sürümden sonra kullanıcı yorumları toplanıyor; benzer yorumlar gruplanır ve en sık yinelenen konular ayrıca kayda geçirilir ve bir sonraki planlama toplantısının ilk gündem maddesi olarak ekibe sunulur';
const U_GUC = 'Depolama kapasitesi 250 MWh düzeyine ulaştı', P_GUC = 'Hane başına depolama kapasitesi 250 MWh düzeyine ulaştı.', U_GUC2 = 'Hane başına depolama kapasitesi 250 MWh düzeyine ulaştı';
/* asetat sırası (0 = kapak): 1 birim/kanıtlı · 2 birim/kanıtsız bağlam · 3 yanlış atıf + doğrulanmamış sayı (tek kök) · 4 desteksiz sayı · 5 uzun paragraf · 6, 7 desteksiz sayı · 8 kaynağa uydurma hedefi (kaynakta "hane başına", destede payda yok → gerçek METRIC_SOURCE_MISMATCH) */
/* ikinci deste: ince asetat (z2) + istenen sayıdan fazla asetat (yol) → birleştirme onaysız seçenek; zincir (model → birleştirme) burada sınanır */
const deste2 = () => ({ id: 'dk93z', title: 'Bakım planı', lang: 'tr', cur: 0, kaynaklar: [], yol: { tam: 1, istek: 2, uret: ['z1', 'z2', 'z3'] }, slides: [kapak('k', 'Bakım planı', 'cover'),
  as('z1', 'Bakım takvimi', ['Bakım ekibi her hafta sahayı dolaşır ve eksikleri not eder.', 'Arızalar aynı gün içinde kayda geçirilir ve sıraya alınır.', 'Aylık rapor yönetim toplantısında birlikte gözden geçirilir.']),
  as('z2', 'Ekip', ['Ekip hazır.', 'Plan onaylandı.']),
  as('z3', 'Malzeme', ['Yedek parçalar depoda türlerine göre ayrı raflarda tutulur.', 'Eksilen malzeme haftalık sayımda listeye eklenir ve sipariş edilir.', 'Kullanılan her parça bakım kaydına ayrıca işlenir.']), kapak('son', 'Teşekkürler', 'end')] });
/* üçüncü deste (C07 a): o1 = yoğun OLMAYAN asetatta taşma + en küçük punto (dar kutu); o2 = YOĞUN asetatta taşma (çok metin, alçak kutu) */
const deste3 = () => { const u = (id, b, kutu) => { const s = as(id, id === 'o1' ? 'Açılış notları' : id === 'o2' ? 'Haftalık plan' : 'Kapanış özeti', b); Object.assign(s.els[1], kutu || {}); return s; };
  return { id: 'dk93t', title: 'Taşma denemesi', lang: 'tr', cur: 0, kaynaklar: [], slides: [kapak('k', 'Taşma denemesi', 'cover'),
    u('o1', Array.from({ length: 9 }, (_, i) => 'Taşan madde ' + (i + 1) + ' biraz uzun bir satır olarak yazıldı'), { w: 420, h: 140, size: 28 }),
    u('o2', Array.from({ length: 8 }, (_, i) => 'Yoğun asetatın ' + (i + 1) + '. maddesi ekibin haftalık işleri nasıl planladığını ve hangi adımları izlediğini uzun uzun anlatıyor'), { h: 110 }),
    u('o3', ['Ekip planı haftalık olarak gözden geçirir.', 'Kararlar ortak panoya yazılır.', 'Eksikler bir sonraki hafta ele alınır.']), kapak('son', 'Teşekkürler', 'end')] }; };
const deste2b = () => { const d = deste2(); delete d.yol; d.id = 'dk93y'; return d; };
const deste2c = () => { const d = deste2b(); d.id = 'dk93c'; d.slides[3].v = 1; return d; };      /* düzen tekrarı da yok → tek iş model işi, onaysız yerel seçenek yok */      /* istenen sayı bilinmiyor → birleştirme yalnız onayla */
const deste = () => { const ks = [kay('https://www.enerji.gov.tr/depolama', ['Tesis 500 MWh ile açılacak.']), kay('https://www.haber.com/goc', ['Göç hareketleri bölgeler arasında farklılaşıyor.']), kay('https://www.tuik.gov.tr/nufus', [C_NUF + '.']),
    kay('https://www.bolge.org/proje', ['Bölgedeki başka bir depolama projesi geçen yıl 40 MWh kapasiteye ulaştı.']), kay('https://www.sirket.com.tr/rapor', [P_GUC])]; ks.forEach((k, i) => { k.n = i + 1; });
  const D = { id: 'dk93o', title: 'Kent verileri', lang: 'tr', cur: 0, kaynaklar: ks, slides: [kapak('k', 'Kent verileri', 'cover'),
    as('b1', 'Depolama tesisi', ['Tesis 500 MW ile açılacak [1]', 'Yatırım kararı bakanlıkça onaylandı.', 'İnşaat üç etapta ilerleyecek.']),
    as('b2', 'Gölgelik projesi', ['Kent meydanındaki gölgelik 40 MW taşıyor', 'Proje belediye tarafından yürütülüyor.', 'Bakım ekibi haftalık kontrol yapıyor.']),
    as('b3', 'Nüfus ve göç', [C_NUF + ' [2]', 'Göç hareketleri bölgeler arasında farklılaşıyor [2]', 'Kentleşme hızı bölgeden bölgeye değişiyor.']),
    as('b4', 'Otobüs filosu', [C_OTO, 'Filonun yenilenmesi sürüyor.', 'Duraklar erişilebilir hâle getiriliyor.']),
    as('b5', 'Planlama', [UZ1, UZ2]),
    as('b6', 'Metro ağı', [C_MET, 'Metro ağı çevre ilçelere ulaşıyor.', 'Aktarma merkezleri yenileniyor.']),
    as('b7', 'Tramvay ağı', [C_TRM, 'Tramvay hatları kıyıyı izliyor.', 'Yeni araçlar sessiz çalışıyor.']),
    as('b8', 'Depolama kapasitesi', [U_GUC + ' [5]', 'Yeni sahalar için izin süreci sürüyor.', 'Bakım planı yıllık olarak yenileniyor.']), kapak('son', 'Teşekkürler', 'end')] };
  const uy = (i, l) => { const e = D.slides[i].els[1]; e.warn = [l]; e.why = { [l]: 'Bu değer atıf yapılan parçada geçmiyor.' }; };
  uy(3, C_NUF + ' [2]'); uy(4, C_OTO); uy(6, C_MET); uy(7, C_TRM);
  D.slides[8].els[1].iddia = [{ cid: 'cg1', tur: 'madde', kanit: [{ sid: ks[4].sid, pid: ks[4].parca[0].pid }] }]; return D; };
const C_GOVDE = (ENV) => `await sakin(); var K = window.__K, DJ = ${JSON.stringify(JSON.stringify(deste()))}, DJ2 = ${JSON.stringify(JSON.stringify(deste2()))}, DJ2B = ${JSON.stringify(JSON.stringify(deste2b()))}, DJ2C = ${JSON.stringify(JSON.stringify(deste2c()))}, DJ3 = ${JSON.stringify(JSON.stringify(deste3()))}, ENV = ${JSON.stringify(ENV)};
  window.__c = []; window.__yanit = null;
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {}; window.__c.push({ a: b.action || '', kod: (b.isler || []).map(function (j) { return j.kod; }), is: (b.isler || []).map(function (j) { return { kod: j.kod, neden: j.neden || '', parca: (j.parcalar || []).length }; }), iddia: b.iddia || null });
    var f = window.__yanit; if (!f) return Promise.reject(new Error('test: ağ yok')); var y = f(b); if (y && y.__hata) return Promise.resolve({ data: null, error: y.__hata }); if (y && y.__bekle) return y.__bekle; return Promise.resolve({ data: y, error: null }); };
  var yukle = async function (dj) { K.ic('deck = ' + (dj || DJ) + '; /* #95-R4 B02-B: araştırma destesi üretimin ek çağrı biletini taşır (otomatik toplu onarım ancak biletle) */ if (deck.yol) deck.yol.ekBilet = deck.yol.ekBilet || { p: "{}", sig: "0" }; undoS = []; redoS = []; imS = null; imBasarisiz = {}; imKapaliT = 0; onKapali = false; 1'); K.ic('renderAll(); 1'); await K.ic('yaziHazirSoz()'); await bekle(300); window.__c = []; window.__yanit = null; };
  var tik = function (a, v) { return K.ic("(function () { var b = document.createElement('button'); b.setAttribute(" + JSON.stringify(a) + ", " + JSON.stringify(v || '') + "); return imTikla2(b, function () {}); })()"); };
  var durum = function () { return K.ic("(function () { var P = imS && imS.P; return !imS ? null : { durum: imS.durum, mdurum: imS.mdurum || null, yedek: !!imS.myedek, aile: imS.aile || null, oto: P ? P.oto.map(function (p) { return [p.tur, p.x.code, p.x.slideIndex, p.onay ? 1 : 0, p.P ? p.P.secenek : null, p.yedekYol || null]; }) : null, model: P ? P.model.map(function (m) { return [m.x.code, m.x.slideIndex, m.red || null, m.redNeden || null, m.servis || null, m.P ? 1 : 0, m.onay ? 1 : 0]; }) : null, ara: P ? P.ara.length : null, araServis: P ? P.araServis || 0 : null, istek: P ? [P.istek || 0, P.araIstek || 0] : null }; })()"); };
  var ozet = function (h) { var m = /data-top="(\\d+)" data-coz="(\\d+)" data-onay="(\\d+)" data-veri="(\\d+)" data-kal="(\\d+)" data-bilgi="(\\d+)" data-onemli="(\\d+)" data-tekrar="(\\d+)" data-ara="(\\d+)"/.exec(h); return m ? { top: +m[1], coz: +m[2], onay: +m[3], veri: +m[4], kal: +m[5], bilgi: +m[6], tekrar: +m[8], ara: +m[9] } : null; };
  var pv = function () { return K.ic('imS ? imOnizle(deck) : ""'); };
  var qa = function () { return K.ic("qaListe(deck).bulgu.map(function (x) { return x.id; })"); };
  var txt = function (i) { return K.ic('deck.slides[' + i + '].els[1].text'); };
  var kara = function () { return K.ic('Object.keys(imBasarisiz).map(function (k) { return k.split("|").slice(1).join("|"); })'); };
  var kapi = function () { return K.ic("(function () { var y = yayinKarar(deck, { issues: [] }); return { durum: y.durum, p0: y.kod.p0, p1: y.kod.p1 }; })()"); };
  var bekleD = async function (d) { for (var k = 0; k < 200 && K.ic('imS && imS.durum') !== d; k++) await bekle(25); };
  var sonuc = function () { return K.ic("(function () { var r = imS && imS.r; return r ? { yap: r.yapilan.length, atl: r.atlanan, bek: r.bekleyen, geri: r.geriAlinan, coz: r.cozulmedi, servis: r.servis, bayat: r.bayat, red: r.red, baska: r.baskaCozdu, yedekYol: r.yedekYol, before: !!r.before } : null; })()"); };
  var uygula = function () { var q0 = qa(); tik('data-im-uygula'); var q1 = qa(), h = pv(); return { r: sonuc(), ozet: ozet(h), html: h.replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' '), ham: h, giden: q0.filter(function (x) { return q1.indexOf(x) < 0; }), kalan: q1 }; };
  /* taklit yanıtlar */
  var KISALT = function (t) { return t.replace(' hangi işlerin sonraya kaldığını ayrıntılı biçimde ve açık bir dille ele alıyor,', '').replace(', eksik kalan işleri de yeniden gündeme alıyor', '').replace('ayrıca kayda geçirilir ve ', ''); };
  var oneri = function (j, tur, metin, ek) { var t = j.hedefler[0]; return Object.assign({ issue_code: j.kod, proposal_type: tur, targets: tur === 'insufficient_evidence' ? [] : [{ element_id: t.element_id, expected_text_hash: t.hash, replacement_text: metin }], evidence: [], preserved_facts: [], added_facts: [], reason: 'Kısa gerekçe.', limitations: [] }, ek || {}); };
  var toplu = function (uzun) { return function (b) { return { v: 1, durum: 'tamam', saglayici: 'gemini', yedek: false, oneriler: b.isler.map(function (j, i) { return j.kod === 'LONG_BULLETS' ? uzun(j, i) : { i: i, oneri: oneri(j, 'insufficient_evidence') }; }) }; }; };
  var HB = function (t) { return t.replace('Depolama kapasitesi', 'Hane başına depolama kapasitesi'); };
  /* kaynağa uydurma işine GEÇERLİ öneri (kanıtlı fact_revision), ötekilere "kanıt yok" */
  var uyYanit = function (b) { return { v: 1, durum: 'tamam', saglayici: 'gemini', oneriler: b.isler.map(function (j, i) { return j.kod === 'METRIC_SOURCE_MISMATCH' ? { i: i, oneri: oneri(j, 'fact_revision', HB(j.hedefler[0].metin), { evidence: j.parcalar.map(function (p) { return { sid: p.sid, pid: p.pid }; }) }) } : { i: i, oneri: oneri(j, 'insufficient_evidence') }; }) }; };
  var iyiUzun = function (j, i) { return { i: i, oneri: oneri(j, 'wording_only', KISALT(j.hedefler[0].metin)) }; };
  var araBos = { v: 1, durum: 'tamam', adaylar: [] };
  var yanitKur = function (t, a) { window.__yanit = function (b) { return b.action === 'kanit_ara' ? (typeof a === 'function' ? a(b) : a || araBos) : b.action === 'toplu_onar' ? (typeof t === 'function' ? t(b) : t) : {}; }; };
  var cagri = function (a) { return window.__c.filter(function (c) { return c.a === a; }); };

  /* --- S1 plan (ağ yok) --- */
  await yukle();
  R.qa0 = K.ic("qaListe(deck).bulgu.map(function (x) { return [x.code, x.slideIndex, x.severity, x.fix ? x.fix.tur || 'atif' : null]; })");
  var planSrc = function (oto) { return "(function () { var P = imPlan(deck, qaListe(deck).bulgu, " + oto + "); return { oto: P.oto.map(function (p) { return [p.tur, p.x.code, p.x.slideIndex, p.onay ? 1 : 0]; }), model: P.model.map(function (m) { return [m.x.code, m.x.slideIndex]; }), ara: P.ara.map(function (a) { return [a.x.code, a.x.slideIndex, a.m ? 1 : 0]; }), bagli: P.bagli.map(function (b) { return [b.x.code, b.x.slideIndex]; }), elle: P.elle.map(function (x) { return [x.code, x.slideIndex]; }), engel: P.engel, top: P.top }; })()"; };
  R.plan = K.ic(planSrc(false)); R.planOto = K.ic(planSrc(true)); R.kapi0 = kapi(); R.html0 = K.ic("imBolum(deck, qaListe(deck).bulgu)"); R.c0 = window.__c.length;
  /* kapı ayrımı: tek öneri kapısı kapalıyken toplu plan aynı; toplu kapı kapalıyken model işi yok ama onKapali değişmez */
  K.ic('onKapali = true; 1'); R.planTekKapali = K.ic(planSrc(false)).model.length; K.ic('onKapali = false; imKapaliT = Date.now(); 1'); R.planTopluKapali = K.ic(planSrc(false)); R.onKapaliSonra = K.ic('onKapali'); K.ic('imKapaliT = 0; 1');
  /* engel satırı: yolu olmayan kritik bulgu (kaynakçada olmayan atıf numarası değil; düşen bölüm) panelde nedenini söyler */
  R.engelHtml = K.ic("(function () { var L = qaListe(deck).bulgu.concat([{ id: 'SECTION_DROPPED@', source: 'content', code: 'SECTION_DROPPED', severity: 'error', slideIndex: null, message: '', recommendation: '', repairable: false, sources: ['content'], els: [], why: ['risk'], priority: 'kritik' }]); var P = imPlan(deck, L, false); return { engel: P.engel['SECTION_DROPPED@'] || null, elle: P.elle.some(function (x) { return x.code === 'SECTION_DROPPED'; }), html: imBolum(deck, L), html2: imBolum(deck, [{ id: 'SECTIONS_MERGED@', source: 'content', code: 'SECTIONS_MERGED', severity: 'warning', slideIndex: null, message: '', recommendation: '', repairable: false, sources: ['content'], els: [], why: [], priority: 'orta' }].concat(L.slice(-1))) }; })()");

  /* --- S2 (C15/C16) onay kutusu → "yalnız yerel": hiç ağ yok --- */
  await yukle(); yanitKur(toplu(iyiUzun));
  tik('data-im-hepsi'); R.s2 = { d1: durum(), onay: pv(), c1: window.__c.length }; tik('data-im-yerel'); R.s2.d2 = durum(); R.s2.c2 = window.__c.length; R.s2.u = uygula(); R.s2.c3 = window.__c.length;
  R.s2.t1 = txt(1); R.s2.t3 = txt(3); R.s2.kay = K.ic('deck.kaynaklar.length');

  /* --- S3 (C15/C16/C07) onayla: ≤2 kanit_ara + TEK toplu_onar; bulunan kaynak onaylı iş; işaretlenmeden uygulanmaz; geri al kaynak kaydını da geri yükler --- */
  await yukle(); var K0 = K.ic('JSON.stringify(deck.kaynaklar)'), T4 = txt(4);
  yanitKur(toplu(iyiUzun), function (b) { return /412/.test(b.iddia) ? { v: 1, durum: 'tamam', adaylar: [{ url: 'https://www.ulasim.gov.tr/filo', baslik: 'Filo raporu', site: 'ulasim.gov.tr', tarih: '2024-01-10', parca: ${JSON.stringify(C_OTO + '.')} }] } : { v: 1, durum: 'tamam', adaylar: [{ url: 'https://www.metro.gov.tr/x', baslik: 'Metro', site: 'metro.gov.tr', tarih: '2022-05-01', parca: 'Metro hattı 2021 yılında 12 kilometre uzadı.' }] }; });
  tik('data-im-hepsi'); tik('data-im-gonder'); await bekleD('pv');
  R.s3 = { d: durum(), c: window.__c.slice(), pv: pv() };
  R.s3.u1 = uygula(); R.s3.kayAyni = K.ic('JSON.stringify(deck.kaynaklar)') === K0; R.s3.t4a = txt(4) === T4; R.s3.t3 = txt(3);
  /* aynı koşuyu yeniden kur, bu kez kaynağı işaretle */
  await yukle(); yanitKur(toplu(iyiUzun), window.__araIyi = function (b) { return /412/.test(b.iddia) ? { v: 1, durum: 'tamam', adaylar: [{ url: 'https://www.ulasim.gov.tr/filo', baslik: 'Filo raporu', site: 'ulasim.gov.tr', tarih: '2024-01-10', parca: ${JSON.stringify(C_OTO + '.')} }] } : araBos; });
  tik('data-im-hepsi'); tik('data-im-gonder'); await bekleD('pv');
  var yi = K.ic("imS.P.oto.map(function (p) { return p.P ? p.P.secenek : ''; }).indexOf('yenikaynak')"); R.s3.yi = yi; tik('data-im-secim', 'o' + yi);
  R.s3.u2 = uygula(); R.s3.kay2 = K.ic('deck.kaynaklar.length'); R.s3.t4b = txt(4); R.s3.undoTm = K.ic("undoS[undoS.length - 1].slice(0, 6)");
  K.ic('undo(); 1'); R.s3.geriKay = K.ic('JSON.stringify(deck.kaynaklar)') === K0; R.s3.geriT4 = txt(4) === T4;

  /* --- S4 (C01/C02) iş başına biçim hatası: alan / bos / eksik → içerik reddi değil --- */
  await yukle(); yanitKur(function (b) { return { v: 1, durum: 'tamam', saglayici: 'groq', yedek: true, neden: 'gemini_json', oneriler: b.isler.map(function (j, i) { return i === 0 ? { i: i, hata: 'bos' } : i === 1 ? { i: i, hata: 'alan' } : null; }).filter(Boolean) }; });
  tik('data-im-hepsi'); tik('data-im-gonder'); await bekleD('pv');
  R.s4 = { d: durum(), pv: pv(), oz: ozet(pv()) }; R.s4.u = uygula(); R.s4.kara = kara(); R.s4.t5 = txt(5);
  yanitKur(toplu(iyiUzun)); window.__c = []; tik('data-im-yeniden'); R.s4.d2 = durum(); R.s4.c2 = window.__c.length;

  /* --- S5 (C05) iki sağlayıcı da başarısız (GERÇEK sunucu zarfı): yerel işler yine uygulanır, kara liste boş, sonraki koşu yeniden dener --- */
  await yukle(); yanitKur(ENV.hata);
  tik('data-im-hepsi'); tik('data-im-gonder'); await bekleD('pv');
  R.s5 = { d: durum(), pv: pv(), oz: ozet(pv()), c: window.__c.slice() }; R.s5.u = uygula(); R.s5.kara = kara(); R.s5.t1 = txt(1); R.s5.t3 = txt(3); R.s5.t5 = txt(5);
  yanitKur(toplu(iyiUzun)); window.__c = []; tik('data-im-yeniden'); R.s5.d2 = durum(); tik('data-im-gonder'); await bekleD('pv'); R.s5.d3 = durum(); R.s5.c3 = window.__c.slice();
  /* öteki hizmet sınıfları: okunamayan yanıt, kota, kapalı, misafir (403), zaman aşımı */
  R.sinif = {};
  var sinifDene = async function (ad, y) { await yukle(); yanitKur(y); tik('data-im-hepsi'); tik('data-im-gonder'); await bekleD('pv'); var d = durum(), h = pv(); var u = uygula();
    R.sinif[ad] = { mdurum: d.mdurum, model: d.model.map(function (m) { return [m[2], m[4]]; }), html: h.replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' '), tekrar: ozet(h).tekrar, coz: u.ozet.coz, giden: u.giden.length, kara: kara().filter(function (k) { return k === 'model'; }).length, guv: /güvenlik denetiminden geçmedi/.test(u.html + h), kapali: K.ic('imKapaliMi()'), onKapali: K.ic('onKapali') }; };
  await sinifDene('yanit', ENV.yanit); await sinifDene('kota', ENV.kota); await sinifDene('kapali', ENV.kapali);
  await sinifDene('misafir', function () { return { __hata: { name: 'FunctionsHttpError', message: 'Edge Function returned a non-2xx status code', context: { status: 403 } } }; });
  await sinifDene('zaman', function () { return { __hata: new Error('zaman aşımı') }; });

  /* --- S6 (C03) boş / aynı / çok uzun öneri → deterministik seçenek ya da dürüst "çözülemedi" --- */
  R.s6 = {};
  var c03 = async function (ad, metin) { await yukle(); yanitKur(function (b) { return { v: 1, durum: 'tamam', saglayici: 'gemini', oneriler: b.isler.map(function (j, i) { return { i: i, oneri: oneri(j, 'wording_only', metin(j.hedefler[0].metin)) }; }) }; });
    tik('data-im-hepsi'); tik('data-im-gonder'); await bekleD('pv'); var d = durum(), h = pv(), u = uygula();
    R.s6[ad] = { model: d.model, oto: d.oto.filter(function (p) { return p[5]; }), pv: h.replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' '), u: u, t5: txt(5), kara: kara(), uzunKaldi: u.kalan.some(function (x) { return /^LONG_BULLETS@/.test(x); }) }; };
  await c03('ayni', function (t) { return t; }); await c03('bos', function () { return '   '; }); await c03('uzun', function (t) { return t + ' ' + new Array(400).join('ek sözcük '); });
  R.s6.sonraPlan = K.ic(planSrc(false));      /* 'uzun' koşusundan sonra: doğrulama reddi alan sayı bulguları 'model' için kara listede → sıradaki yol */

  /* --- S7 (C08) istek sürerken hedef asetat değişir → GEÇERLİ öneri bile bayattır: uygulanmaz, kara listeye girmez (karşı örnek: aynı öneri S10'da kabul edilir) --- */
  await yukle(); var coz = null, bek = new Promise(function (r) { coz = r; }); yanitKur(function (b) { window.__son = b; return { __bekle: bek }; });
  tik('data-im-hepsi'); tik('data-im-gonder'); for (var k7 = 0; k7 < 200 && !cagri('toplu_onar').length; k7++) await bekle(25);
  K.ic("deck.slides[8].els[1].text = deck.slides[8].els[1].text + ' Kullanıcı bu sırada ekledi.'; 1"); var T8 = txt(8);
  coz({ data: uyYanit(window.__son), error: null }); await bekleD('pv');
  R.s7 = { d: durum(), pv: pv().replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ') }; R.s7.u = uygula(); R.s7.t8ayni = txt(8) === T8; R.s7.kara = kara();

  /* --- S9 (A04-fix) birim düzeltmesi: kanıtlı olan onaysız, bağlamı tutmayan onayla; uygulama anında kanıt yeniden sınanır --- */
  await yukle();
  R.s9 = K.ic("(function () { var o = {}, P = imPlan(deck, qaListe(deck).bulgu, true); P.model = []; P.ara = []; P.oto = P.oto.filter(function (p) { return p.tur === 'birim'; }); o.plan = P.oto.map(function (p) { return [p.x.slideIndex, p.onay ? 1 : 0, p.fx.eski, p.fx.yeni, p.fx.sid === deck.kaynaklar[p.x.slideIndex === 1 ? 0 : 3].sid]; });" +
    " imS = { P: P, durum: 'pv' }; o.pv = imOnizle(deck); var r = imUygula(P, deck); o.r = { yap: r.yapilan, bek: r.bekleyen }; o.t1 = deck.slides[1].els[1].text; o.t2 = deck.slides[2].els[1].text; o.qa = qaListe(deck).bulgu.filter(function (x) { return x.code === 'UNIT_CHANGED'; }).map(function (x) { return x.slideIndex; }); o.undo = undoS.length;" +
    " P.oto.forEach(function (p) { if (p.onay) p.secildi = true; }); var r2 = imUygula(P, deck); o.r2 = { yap: r2.yapilan.length, bek: r2.bekleyen }; o.t2b = deck.slides[2].els[1].text; o.qa2 = qaListe(deck).bulgu.filter(function (x) { return x.code === 'UNIT_CHANGED'; }).length; var y = yayinKarar(deck, { issues: [] }); o.p0 = y.kod.p0; undo(); undo(); o.geri = [deck.slides[1].els[1].text, deck.slides[2].els[1].text]; imS = null; return o; })()");
  await yukle();
  R.s9b = K.ic("(function () { var P = imPlan(deck, qaListe(deck).bulgu, true); P.model = []; P.ara = []; P.oto = P.oto.filter(function (p) { return p.tur === 'birim' && p.x.slideIndex === 1; }); var o = { onay0: P.oto[0].onay ? 1 : 0 }; deck.kaynaklar[0].parca[0].metin = 'Tesis ileride açılacak.'; var r = imUygula(P, deck); o.yap = r.yapilan.length; o.bek = r.bekleyen; o.t1 = deck.slides[1].els[1].text; o.kara = Object.keys(imBasarisiz).length; return o; })()");

  /* --- S10 kaynağa uydurma (uyum): GERÇEK bulgu (METRIC_SOURCE_MISMATCH); model işi, hep onay; wording_only ve sayı değişikliği reddedilir --- */
  await yukle();
  var X8 = "qaListe(deck).bulgu.filter(function (x) { return x.code === 'METRIC_SOURCE_MISMATCH'; })[0]";
  R.s10 = { bulgu: K.ic("(function () { var x = " + X8 + "; return x ? [x.id, x.severity, x.els, x.why] : null; })()"), tek: K.ic("onHedef(" + X8 + ", deck).yok"),
    plan: K.ic("(function () { var P = imPlan(deck, [" + X8 + "], false); return { model: P.model.map(function (m) { return [m.x.code, m.uyum || 0, m.I.parca]; }), engel: P.engel, elle: P.elle.length }; })()") };
  var uyDene = async function (tur, metin, kanit) { yanitKur(function (b) { var j = b.isler[0]; return { v: 1, durum: 'tamam', saglayici: 'gemini', oneriler: [{ i: 0, oneri: oneri(j, tur, metin(j.hedefler[0].metin), { evidence: kanit ? j.parcalar.map(function (p) { return { sid: p.sid, pid: p.pid }; }) : [] }) }] }; });
    K.ic("window.__P = imPlan(deck, [" + X8 + "], false); 1"); await K.ic("imModel(window.__P, deck)"); return K.ic("(function () { var m = window.__P.model[0]; return { red: m.red || null, P: !!m.P, onay: m.onay ? 1 : 0 }; })()"); };
  R.s10.wording = await uyDene('wording_only', HB, false);
  R.s10.sayi = await uyDene('fact_revision', function (t) { return HB(t).replace('250 MWh', '260 MWh'); }, true);
  R.s10.kanitsiz = await uyDene('fact_revision', HB, false);
  R.s10.iyi = await uyDene('fact_revision', HB, true); R.s10.istek = cagri('toplu_onar').slice(-1)[0].is;
  R.s10.pv = K.ic("(function () { imS = { P: window.__P, durum: 'pv' }; var h = imOnizle(deck); imS = null; return h; })()");
  var uyUygula = function () { return K.ic("(function () { var r = imUygula(window.__P, deck); return { yap: r.yapilan.length, bek: r.bekleyen, atl: r.atlanan, geri: r.geriAlinan, coz: r.cozulmedi, red: r.red, yeni: r.yeniBulgu, t: deck.slides[8].els[1].text.split('\\\\n')[0], hala: qaListe(deck).bulgu.filter(function (x) { return x.code === 'METRIC_SOURCE_MISMATCH'; }).length }; })()"); };
  R.s10.onaysiz = uyUygula(); K.ic("window.__P.model[0].secildi = true; 1"); R.s10.onayli = uyUygula(); K.ic('undo(); 1'); R.s10.geri = txt(8).split('\\n')[0];

  /* --- S13 (C03 zincir) ince asetat: model önerisi reddedilince / çözmeyince / hizmet hatasında AYNI koşuda birleştirme --- */
  R.s13 = {};
  var zDene = async function (ad, y, dj) { await yukle(dj || DJ2); yanitKur(y); R.s13[ad] = { qa0: qa(), plan: K.ic(planSrc(false)) };
    tik('data-im-hepsi'); if (K.ic('imS && imS.durum') === 'onay') { tik('data-im-gonder'); await bekleD('pv'); }
    var d = durum(), h = pv(), u = uygula(); R.s13[ad].d = d; R.s13[ad].pv = h.replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' '); R.s13[ad].u = u; R.s13[ad].n = K.ic('deck.slides.length'); R.s13[ad].tum = K.ic("deck.slides.map(function (s) { return s.els.map(function (e) { return e.text || ''; }).join(' | '); }).join(' || ')"); R.s13[ad].kara = kara(); R.s13[ad].c = window.__c.map(function (c) { return c.a; }); };
  var zY = function (metin) { return function (b) { return { v: 1, durum: 'tamam', saglayici: 'gemini', oneriler: b.isler.map(function (j, i) { return j.kod === 'THIN_SLIDE' ? { i: i, oneri: oneri(j, 'wording_only', metin(j.hedefler[0].metin)) } : { i: i, oneri: oneri(j, 'insufficient_evidence') }; }) }; }; };
  await zDene('ayni', zY(function (t) { return t; }));
  await zDene('cozmez', zY(function (t) { return t.replace('Ekip hazır.', 'Ekip şimdi hazır.'); }));
  await zDene('servis', ENV.hata);

  /* --- S8 (C13) seçeneği ONAY isteyen bulgu (istenen sayı bilinmiyor → birleştirme onaylı): çözmeyen öneri geri alınır, onaylı seçenek kendiliğinden uygulanmaz --- */
  await zDene('cozmezOnay', zY(function (t) { return t.replace('Ekip hazır.', 'Ekip şimdi hazır.'); }), DJ2B); R.s13.cozmezOnay.z2 = K.ic("deck.slides[2].els[1].text"); R.s13.cozmezOnay.sonraPlan = K.ic(planSrc(false));
  /* iş başına biçim hatası (alan): içerik kararı değil → aynı koşuda birleştirme */
  await zDene('alan', function (b) { return { v: 1, durum: 'tamam', saglayici: 'gemini', oneriler: b.isler.map(function (j, i) { return { i: i, hata: 'alan' }; }) }; });

  /* --- S15 (C08 otomatik akış) RC §5: teslim öncesi akış modele istek atmaz (istek sürerken düzenleme durumu bu akışta artık oluşmaz; elle akışta s7 sınar).
     Kullanıcı akış başlamadan düzenlerse otomatik akış HİÇBİR şey uygulamaz (yerel iş de) --- */
  await yukle(DJ2); yanitKur(function (b) { window.__son = b; return { data: zY(function (t) { return t + ' Ekip sahaya çıkmaya ve plana göre çalışmaya hazır durumda bekliyor.'; })(b), error: null }; });
  K.ic('imOtoBasla(deck); 1'); K.ic("push(); deck.slides[1].els[1].text = deck.slides[1].els[1].text + ' Kullanıcı ekledi.'; 1"); var Z15 = K.ic('JSON.stringify(deck.slides)');
  for (var k15 = 0; k15 < 200 && K.ic('imOtoIs ? 1 : 0'); k15++) await bekle(25); await bekle(800);
  R.s15 = { c: window.__c.slice() }; R.s15.ayni = K.ic('JSON.stringify(deck.slides)') === Z15; R.s15.rapor = K.ic('imRapor && imRapor.get(deck) ? imRapor.get(deck).yapilan.length : 0'); R.s15.kara = kara(); R.s15.c2 = window.__c.length;
  /* --- S16 (C05/C16 otomatik akış) RC §5: sağlayıcı hata verecek olsa da teslim öncesi akış İSTEK ATMAZ; model işi ertelenir, zincirin onaysız yerel seçeneği
     (birleştirme) aynı koşuda uygulanır; hizmet notu yazılmaz (çağrı yok); kara liste boş. Hizmet hatası sözleşmesi elle akışta (s13.servis, sinif) --- */
  await yukle(DJ2); yanitKur(ENV.hata); K.ic('imOtoBasla(deck); 1');
  for (var k16 = 0; k16 < 200 && K.ic('imOtoIs ? 1 : 0'); k16++) await bekle(25); await bekle(300);
  R.s16 = { c: window.__c.slice(), rapor: K.ic('imRapor && imRapor.get(deck) ? { n: imRapor.get(deck).yapilan.length, not: imRapor.get(deck).not || "" } : null'), kara: kara(), n: K.ic('deck.slides.length'), qa: qa(), oto: K.ic('deck.yol && deck.yol.otoIs || null') };
  /* --- S17 (C05 otomatik akış, yerel iş YOK) RC §5: istek atılmaz, deste değişmez, hizmet notu yazılmaz; bulgu panelde "Acadia ile düzelt" (öğrencinin hakkı) ile açık kalır --- */
  var otoBos = async function (y) { await yukle(DJ2C); K.ic('deck.yol = { k: "research", ekBilet: { p: "{}", sig: "0" } }; 1'); yanitKur(y);      /* #95-R4: otomatik akış biletle; sayı bilgisi (tam/istek) yok → istenen sayı yine bilinmiyor */
  var Z0 = K.ic('JSON.stringify(deck.slides)'), p = K.ic(planSrc(true)); K.ic('imOtoBasla(deck); 1');
    for (var k = 0; k < 200 && K.ic('imOtoIs ? 1 : 0'); k++) await bekle(25); await bekle(400);
    var o = { plan: p, c: window.__c.map(function (c) { return c.a; }), ayni: K.ic('JSON.stringify(deck.slides)') === Z0, rapor: K.ic('imRapor && imRapor.get(deck) ? { n: imRapor.get(deck).yapilan.length, not: imRapor.get(deck).not || "" } : null'), html: K.ic("imBolum(deck, qaListe(deck).bulgu)"), kara: kara() };
    K.ic("push(); deck.slides[1].els[1].text = deck.slides[1].els[1].text + ' Ek.'; 1"); o.html2 = K.ic("imBolum(deck, qaListe(deck).bulgu)"); return o; };
  R.s17 = { hata: await otoBos(ENV.hata), tamam: await otoBos(zY(function (t) { return t; })) };

  /* --- S11 (C15) teslim öncesi otomatik akış: kanit_ara YOK, sayı/uyum işi modele gitmez → bu destede hiç istek yok --- */
  await yukle(); yanitKur(toplu(iyiUzun)); var K1 = K.ic('JSON.stringify(deck.kaynaklar)'); K.ic('imOtoBasla(deck); 1');
  for (var k11 = 0; k11 < 240 && !K.ic('imRapor && imRapor.get(deck) ? 1 : 0'); k11++) await bekle(50); await bekle(300);
  R.s11 = { c: window.__c.slice(), kayAyni: K.ic('JSON.stringify(deck.kaynaklar)') === K1, rapor: K.ic('imRapor && imRapor.get(deck) ? imRapor.get(deck).yapilan.length : 0'), t4: txt(4) === T4, t8: txt(8), qa: qa() };

  /* --- S14 (C07 a) taşma + en küçük punto TEK iş (en küçük punto bulgusu ona bağlı); yoğun asetatta taşma yoğunluk işine (bölme, onaylı) bağlı; aile düğmesi de aynı planı kurar --- */
  await yukle(DJ3); K.ic("deck.quality = { score: 64, pass: false, issues: ['dense_slides'] }; deck.qualityKey = deckKey(deck); 1");
  R.s14 = { qa: K.ic("qaListe(deck).bulgu.map(function (x) { return [x.code, x.slideIndex]; })"), plan: K.ic(planSrc(false)), aileAd: K.ic("imAnah({ code: 'TEXT_OVERFLOW' })") };
  tik('data-im-tek', R.s14.aileAd); R.s14.aile = durum(); R.s14.aileC = window.__c.length; K.ic('imS = null; 1');

  /* --- S12 (C07) aile düğmesi bütün listeyle planlar: bağlı bulgunun ailesinden tıklanınca tek atıf işi gelir, ikinci (model) iş açılmaz --- */
  await yukle(); yanitKur(toplu(iyiUzun));
  R.s12 = { aile: K.ic("imAnah({ code: 'CITATION_MISMATCH' })") }; tik('data-im-tek', R.s12.aile); R.s12.d = durum(); R.s12.c = window.__c.length; R.s12.u = uygula(); R.s12.t3 = txt(3); R.s12.warn3 = K.ic('deck.slides[3].els[1].warn');`;
const cKos = async (kaynak, ad, ENV) => { const Z = duzenek({ ink: kaynak.replace(SON, () => KANCA + SON) }); try { return await Z.kos(ad + '.html', ad, Z.sayfa('ok', 1, 0, C_GOVDE(ENV)), ['--virtual-time-budget=600000']); } finally { Z.temizle(); } };

test('AF02-T1 (FINAL) toplu onarım: kanıt gerektiren (UNVERIFIED_NUMBERS) ama kanıt parçası ve çıkarılabilir sayı listesi olmayan iş sağlayıcıya GİTMEZ ("kanit_yok"); öteki iş tek istekle gider (modele giden iş listesinde yalnız o); hepsi kanıtsızsa hiç çağrı yok ve ek hak ayrılmadan döner; mutasyon: kRed kaldırılırsa kanıtsız iş yine modele gider', async () => {
  let r = await kos(TOPLU([IS(M1, 'UNVERIFIED_NUMBERS', 'e1'), IS(M2, 'LONG_BULLETS', 'e2')]), { gemini: (J) => gm(JSON.stringify({ repairs: iyi(J, true) })) });
  assert.deepEqual(r.say, { gemini: 1, groq: 0, diger: 0 }); const J = JSON.parse(r.gid[0].us).jobs; assert.equal(J.length, 1); assert.equal(J[0].issue.code, 'LONG_BULLETS');
  const o = r.j.oneriler; assert.equal(o.find((x) => x.i === 0).hata, 'kanit_yok'); assert.ok(o.find((x) => x.i === 1).oneri, 'öteki iş önerisini alır');
  r = await kos(TOPLU([IS(M1, 'UNVERIFIED_NUMBERS', 'e1'), IS(M3, 'KONTROL_UNSUPPORTED', 'e3')]), { gemini: (J) => gm(JSON.stringify({ repairs: iyi(J, true) })) });
  assert.deepEqual(r.say, { gemini: 0, groq: 0, diger: 0 }, 'hiç sağlayıcı çağrısı yok'); assert.ok(r.j.oneriler.every((x) => x.hata === 'kanit_yok')); assert.ok(!('kalan' in r.j) || r.j.hak !== 'harcandi', 'hak harcanmaz');
  const m = degis(SRV_K, 'if (t.kanitGerek && !t.parcalar.length && !t.cikar.length) kRed.add(i);', ''); const rm = await kos(TOPLU([IS(M1, 'UNVERIFIED_NUMBERS', 'e1'), IS(M2, 'LONG_BULLETS', 'e2')]), { kaynak: derle(m), gemini: (J) => gm(JSON.stringify({ repairs: iyi(J, true) })) });
  assert.equal(JSON.parse(rm.gid[0].us).jobs.length, 2, 'mutasyon: kanıtsız iş modele gider (MIB-02 Grup C kusuru)');
});
const bitir = () => summary();
if (!CHROME) { console.log('  ATLANDI  C01, C02, C03, C05, C07, C07a, C08, C13, C15, C16, A04-fix, UYUM, M1–M5 (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.'); bitir(); }
else {
  /* GERÇEK sunucu zarfları: Chrome'daki taklit 'invoke' bunları olduğu gibi döndürür (istemci ↔ sunucu sözleşmesi uydurulmaz) */
  let ENVP = null; const env = () => ENVP || (ENVP = (async () => ({
    hata: (await kos(TOPLU(UC()), { gemini: () => hataY(503), groq: () => hataY(500) })).j, yanit: (await kos(TOPLU(UC()), { gemini: () => gm('{{{'), groq: () => gq('<html>') })).j,
    kota: (await kos(TOPLU(UC()), { gemini: () => hataY(429), groq: () => hataY(429) })).j, kapali: (await kos(TOPLU(UC()), { env: { SUNUM_TOPLU_ONARIM: 'kapali' } })).j }))());
  let CR = null; const cr = async () => { if (!CR) CR = env().then((E) => cKos(ink, 'o93', E)); const r = await CR; if (process.env.O93_DOK) require('fs').writeFileSync(process.env.O93_DOK, JSON.stringify(r)); if (r.hata) throw new Error(r.hata); return r; };
  const kodlar = (L, c) => L.filter((x) => x[1] === c || x[0] === c);
  /* C13 değişmezi: "çözüldü" sayısı, yeniden denetimde gerçekten kalkan bulgu sayısını aşamaz */
  const durust = (u, ad) => { assert.ok(u.ozet, ad + ': özet yok'); assert.ok(u.ozet.coz <= u.giden.length, ad + ': çözüldü ' + u.ozet.coz + ' > kalkan bulgu ' + u.giden.length + ' ' + JSON.stringify(u.giden)); };

  test('C07 tek kök → tek iş: aynı öğedeki yanlış atıf + doğrulanmamış sayı TEK atıf işidir (sayı bulgusu ona bağlı, ayrı model işi yok); aile düğmesi bütün listeyle planlar; uygulanınca ikisi birlikte kalkar', async () => {
    const r = await cr(); assert.equal(r.c0, 0, 'plan ağ kullanmaz');
    assert.deepEqual(r.plan.oto.filter((p) => p[2] === 3), [['atifduz', 'CITATION_MISMATCH', 3, 0]]); assert.deepEqual(r.plan.bagli, [['UNVERIFIED_NUMBERS', 3]]);
    assert.ok(!r.plan.model.some((m) => m[1] === 3) && !r.plan.ara.some((a) => a[1] === 3), 'bağlı sayı bulgusu ne modele ne aramaya gider: ' + JSON.stringify(r.plan));
    assert.equal(r.plan.top, r.qa0.length - 1, 'bağlı bulgu ayrı iş sayılmaz');
    const d = r.s12.d; assert.equal(d.durum, 'pv', 'atıf işi yereldir: onay kutusu açılmaz'); assert.deepEqual(d.oto.filter((p) => p[0] !== 'notbos').map((p) => [p[0], p[1], p[2]]), [['atifduz', 'CITATION_MISMATCH', 3]]); assert.equal(d.model.length, 0); assert.equal(r.s12.c, 0);
    assert.ok(r.s12.u.giden.indexOf('CITATION_MISMATCH@4') >= 0 && r.s12.u.giden.indexOf('UNVERIFIED_NUMBERS@4') >= 0, JSON.stringify(r.s12.u.giden)); assert.match(r.s12.t3, /85,3 milyon kişi oldu \[3\]/); assert.equal(r.s12.warn3, null, 'doğrulanan satırın uyarısı kalkar');
    durust(r.s12.u, 'C07');
  });
  test('A04-fix birim: kaynak "500 MWh", deste "500 MW" → bulgu düzeltme verisini taşır; düzeltilmiş satır AYNI kaynakta idKarar ile destekliyse onaysız uygulanır ve UNIT_CHANGED kalkar; bağlamı tutmayan (başka projenin 40 MWh\'i) onaya kalır; kanıt uygulama anında yeniden sınanır; iki adım geri alınır', async () => {
    const r = await cr(), q = r.qa0.filter((x) => x[0] === 'UNIT_CHANGED'); assert.deepEqual(q, [['UNIT_CHANGED', 1, 'error', 'birim'], ['UNIT_CHANGED', 2, 'error', 'birim']]); assert.ok(r.kapi0.p0.indexOf('UNIT_CHANGED') >= 0);
    assert.deepEqual(r.s9.plan, [[1, 0, 'MW', 'MWh', true], [2, 1, 'MW', 'MWh', true]], 'kaynak kimliği bulgudan gelir; kanıtlı olan onaysız');
    assert.match(r.s9.pv, /data-im-is="birim"/); assert.match(r.s9.pv, /Tesis 500 MWh ile açılacak\./, 'önizleme kaynak cümlesini gösterir');
    assert.equal(r.s9.r.yap.length, 1); assert.equal(r.s9.r.bek, 1); assert.match(r.s9.r.yap[0], /500 MW → 500 MWh/); assert.equal(r.s9.t1.split('\n')[0], 'Tesis 500 MWh ile açılacak [1]', 'sayı ve atıf aynı'); assert.match(r.s9.t2, /40 MW taşıyor/, 'onaysız dokunulmadı'); assert.deepEqual(r.s9.qa, [2]);
    assert.equal(r.s9.r2.yap, 1); assert.match(r.s9.t2b, /40 MWh taşıyor/); assert.equal(r.s9.qa2, 0); assert.ok(r.s9.p0.indexOf('UNIT_CHANGED') < 0, 'kapıda birim bulgusu kalmadı');
    assert.deepEqual(r.s9.geri, ['Tesis 500 MW ile açılacak [1]\nYatırım kararı bakanlıkça onaylandı.\nİnşaat üç etapta ilerleyecek.', 'Kent meydanındaki gölgelik 40 MW taşıyor\nProje belediye tarafından yürütülüyor.\nBakım ekibi haftalık kontrol yapıyor.']);
    assert.deepEqual(r.s9b, { onay0: 0, yap: 0, bek: 1, t1: 'Tesis 500 MW ile açılacak [1]\nYatırım kararı bakanlıkça onaylandı.\nİnşaat üç etapta ilerleyecek.', kara: 0 }, 'kaynak parçası plandan sonra değişti → onaysız uygulanmaz, onaya kalır');
    assert.ok(r.planOto.oto.some((p) => p[0] === 'birim' && p[2] === 1 && p[3] === 0), 'otomatik akışta da yalnız kanıtlı olan onaysız');
  });
  test('C15 kanıt araması onaya bağlı: onay kutusu kaç iddianın aranacağını söyler (≤2); "yalnız yerel düzeltmeler" hiç ağ çağrısı yapmaz; "onayla" ≤2 kanit_ara + tek toplu_onar; bulunan kaynak yalnız iddiayı destekliyorsa ONAYLI iş olur, işaretlenmeden eklenmez; geri al kaynak kaydını da geri yükler; otomatik akışta arama yok', async () => {
    const r = await cr(); assert.deepEqual(r.plan.ara, [['UNVERIFIED_NUMBERS', 4, 1], ['UNVERIFIED_NUMBERS', 6, 1]], 'üç desteksiz sayıdan en çok ikisi aday'); assert.equal(r.planOto.ara.length, 0, 'otomatik planda aday bile yok');
    assert.equal(r.s2.d1.durum, 'onay'); assert.match(r.s2.onay, /data-im-ara-say="2"/); assert.match(r.s2.onay, /2 sayısal iddianın desteği sunumun kendi kaynaklarında bulunamadı\. Onaylarsan bu iddialar web’de aranır/); assert.equal(r.s2.c1, 0, 'onaydan önce ağ yok');
    assert.equal(r.s2.c2, 0); assert.equal(r.s2.c3, 0, '"yalnız yerel": ne arama ne model'); assert.equal(r.s2.d2.ara, 0); assert.equal(r.s2.d2.model.length, 0); assert.equal(r.s2.kay, 5, 'kaynak eklenmedi');
    assert.match(r.s2.t1, /^Tesis 500 MWh ile açılacak \[1\]/); assert.match(r.s2.t3, /\[3\]/, 'yerel işler ağsız yapıldı'); durust(r.s2.u, 'C15 yerel');
    /* onayla */
    assert.deepEqual(r.s3.c.map((c) => c.a), ['kanit_ara', 'kanit_ara', 'toplu_onar']); assert.ok(/412/.test(r.s3.c[0].iddia) && /18 kilometre/.test(r.s3.c[1].iddia));
    const yk = r.s3.d.oto.filter((p) => p[4] === 'yenikaynak'); assert.deepEqual(yk, [['yerel', 'UNVERIFIED_NUMBERS', 4, 1, 'yenikaynak', null]], 'destekleyen aday onaylı iş; desteklemeyen (2021 / 12 km) aday iş olmaz');
    assert.ok(!r.s3.d.model.some((m) => m[1] === 4), 'kaynağı bulunan bulgunun model işi kalkar'); assert.ok(r.s3.d.model.some((m) => m[1] === 6), 'bulunamayanın model işi durur'); assert.deepEqual(r.s3.c[2].kod, ['UNVERIFIED_NUMBERS', 'UNVERIFIED_NUMBERS', 'METRIC_SOURCE_MISMATCH'], 'tek istek: kalan sayı işleri + kaynağa uydurma; yoğunluk bulgusu (yerel kısaltma) modele gitmez');
    assert.match(r.s3.pv, /ulasim\.gov\.tr|\[6\]/, 'önizleme yeni kaynağı gösterir');
    assert.equal(r.s3.kayAyni, true, 'işaretlenmeden kaynak eklenmez'); assert.equal(r.s3.t4a, true); assert.ok(r.s3.u1.r.bek >= 1); assert.ok(r.s3.u1.kalan.indexOf('UNVERIFIED_NUMBERS@5') >= 0); durust(r.s3.u1, 'C15 onaysız');
    assert.ok(r.s3.yi >= 0); assert.equal(r.s3.kay2, 6); assert.match(r.s3.t4b.split('\n')[0], /412 yeni otobüs hizmete girdi \[6\]$/); assert.ok(r.s3.u2.giden.indexOf('UNVERIFIED_NUMBERS@5') >= 0, JSON.stringify(r.s3.u2.giden)); durust(r.s3.u2, 'C15 onaylı');
    assert.equal(r.s3.undoTm, '{"tm":', 'geri al adımı kaynak kaydını taşır'); assert.equal(r.s3.geriKay, true, 'geri al deck.kaynaklar\'ı da geri yükler'); assert.equal(r.s3.geriT4, true);
    /* otomatik akış */
    assert.deepEqual(r.s11.c, [], 'otomatik akış: arama yok; sayı/uyum işi modele gitmez (bu destede başka model işi de yok → hiç istek yok)');
    assert.equal(r.s11.kayAyni, true); assert.equal(r.s11.t4, true); assert.equal(r.s11.rapor, 3, 'otomatik akış çalıştı: kanıtlı birim + atıf + kısaltma');
  });
  test('C16 çağrı sayıları (gerçek akış): bir toplu koşuda tam 1 toplu_onar ve ≤2 kanit_ara; hizmet hatasından sonra istemci KENDİLİĞİNDEN yeniden istemez; "yeniden dene" yeni koşudur (yine 1 istek)', async () => {
    const r = await cr(); assert.deepEqual(r.s3.d.istek, [1, 2]); assert.equal(r.s3.c.filter((c) => c.a === 'toplu_onar').length, 1); assert.equal(r.s3.c.filter((c) => c.a === 'kanit_ara').length, 2);
    assert.equal(r.s5.c.filter((c) => c.a === 'toplu_onar').length, 1, 'hata sonrası otomatik yineleme yok'); assert.ok(r.s5.c.filter((c) => c.a === 'kanit_ara').length <= 2);
    assert.equal(r.s5.c3.filter((c) => c.a === 'toplu_onar').length, 1, '"yeniden dene" + onay: bir istek daha'); assert.equal(r.s4.c2, 0, '"yeniden dene" tıklaması tek başına ağ çağırmaz (önce onay kutusu)'); assert.equal(r.s4.d2.durum, 'onay');
  });
  test('C07a taşma + en küçük punto tek kök: yoğun OLMAYAN asetatta ikisi TEK sığdırma işidir (FONT_AT_MIN ona bağlı, ayrı iş/elle satırı yok); YOĞUN asetatta taşma ayrı sığdırma işi almaz, yoğunluk işine bağlanır (bölme, onaylı); aile düğmesi aynı planı kurar ve ağ kullanmaz', async () => {
    const r = await cr(), s = r.s14, kod = (c, i) => s.qa.some((x) => x[0] === c && x[1] === i);
    assert.ok(kod('TEXT_OVERFLOW', 1) && kod('FONT_AT_MIN', 1) && kod('TEXT_OVERFLOW', 2) && kod('FONT_AT_MIN', 2) && kod('DENSE_SLIDE', 2), 'düzenek: ' + JSON.stringify(s.qa));
    assert.deepEqual(s.plan.oto.filter((p) => p[2] === 1), [['boyut', 'TEXT_OVERFLOW', 1, 0]], 'asetat 2: tek iş'); assert.deepEqual(s.plan.oto.filter((p) => p[2] === 2), [['bol', 'TEXT_OVERFLOW', 2, 1]], 'yoğun asetat: tek iş, sığdırma değil bölme (onaylı)');
    assert.deepEqual(s.plan.bagli, [['FONT_AT_MIN', 1], ['FONT_AT_MIN', 2], ['DENSE_SLIDE', 2]]); assert.ok(!s.plan.elle.some((x) => x[0] === 'FONT_AT_MIN' || x[0] === 'DENSE_SLIDE'), 'bağlı bulgu "elle" sayılmaz');
    assert.equal(s.plan.top, s.qa.length - 3, 'üç bağlı bulgu ayrı iş sayılmaz');
    assert.deepEqual(s.aile.oto.map((p) => [p[0], p[2], p[3]]), [['boyut', 1, 0], ['bol', 2, 1]], 'aile düğmesi: ' + JSON.stringify(s.aile)); assert.equal(s.aile.model.length, 0); assert.equal(s.aileC, 0);
  });
  test('C01/C02 iş başına biçim hatası (sunucu: bos / alan; satırı hiç dönmeyen iş: eksik): içerik reddi DEĞİL — "güvenlik denetimi" denmez, kara listeye girmez, "elle düzeltilmeli" değil "yeniden denenebilir" sayılır, "yeniden dene" aynı bulguları yeniden planlar; yerel seçeneği olan bulgu (ince asetat) aynı koşuda o seçeneğe düşer', async () => {
    const r = await cr(), M = r.s4.d.model;
    assert.deepEqual(M.map((m) => [m[0], m[1], m[2], m[5]]), [['UNVERIFIED_NUMBERS', 4, 'bos', 0], ['UNVERIFIED_NUMBERS', 6, 'alan', 0], ['UNVERIFIED_NUMBERS', 7, 'eksik', 0], ['METRIC_SOURCE_MISMATCH', 8, 'eksik', 0]]); assert.equal(r.s4.d.yedek, true);
    assert.match(r.s4.pv, /data-im-servis="bos"/); assert.match(r.s4.pv, /data-im-servis="alan"/); assert.match(r.s4.pv, /Yapay zekâ boş yanıt verdi; içerik değerlendirilmedi, yeniden denenebilir\./); assert.match(r.s4.pv, /Yapay zekâ yanıtında zorunlu alan eksikti; içerik değerlendirilmedi, yeniden denenebilir\./);
    assert.match(r.s4.pv, /Yapay zekâ bu madde için öneri döndürmedi/); assert.match(r.s4.pv, /data-im-yeniden/); assert.match(r.s4.pv, /data-im-yedek/); assert.match(r.s4.pv, /öneriler yedek hizmetten \(Groq\) geldi/);
    assert.ok(!/güvenlik denetiminden geçmedi/.test(r.s4.pv + r.s4.u.html), 'biçim hatası güvenlik reddi diye yazılmaz'); assert.equal(r.s4.oz.tekrar, 4); assert.equal(r.s4.oz.kal, 0, 'öneri gelmeyen iş "elle düzeltilmeli" sayılmaz'); assert.equal(r.s4.u.ozet.tekrar, 4); assert.equal(r.s4.u.ozet.kal, 0);
    assert.equal(r.s4.u.r.servis, 4); assert.equal(r.s4.u.r.red, 0); assert.deepEqual(r.s4.kara, [], 'kara liste'); assert.match(r.s4.u.html, /4 madde için yapay zekâ önerisi alınamadı; içerik değerlendirilmedi, yeniden denenebilir\./);
    /* yoğunluk bulgusu modele hiç gitmedi: deterministik kısaltma ÖNCE (strateji zincirinin ilk halkası) */
    assert.ok(r.s4.d.oto.some((p) => p[0] === 'kisa' && p[1] === 'LONG_BULLETS' && p[2] === 5 && p[3] === 0)); assert.ok(r.s4.u.giden.some((x) => /^LONG_BULLETS@/.test(x))); assert.ok(r.s4.t5.split('\n').every((l) => l.split(/\s+/).length <= 28), r.s4.t5); durust(r.s4.u, 'C01');
    assert.equal(r.s4.d2.durum, 'onay'); assert.equal(r.s4.c2, 0, '"yeniden dene" tek başına ağ çağırmaz'); assert.deepEqual(r.s4.d2.model.map((m) => m[1]), [4, 6, 7, 8], '"yeniden dene": aynı bulgular yeniden planlanır');
    /* zincir: iş başına biçim hatası → aynı koşuda yerel seçenek */
    const a = r.s13.alan; assert.deepEqual(a.d.model.map((m) => [m[0], m[2], m[3]]), [['THIN_SLIDE', 'yerel', 'alan']]); assert.ok(a.d.oto.some((p) => p[0] === 'birlestir' && p[1] === 'THIN_SLIDE' && p[5] === 'model'), JSON.stringify(a.d.oto));
    assert.match(a.pv, /Öneri alınamadı; yerine güvenli yerel düzeltme hazırlandı\./); assert.ok(a.u.giden.indexOf('THIN_SLIDE@3') >= 0); assert.equal(a.n, 4); assert.deepEqual(a.kara, []); assert.deepEqual(a.c, ['toplu_onar']); durust(a.u, 'C02 zincir');
  });
  test('C05 iki sağlayıcı da başarısız (gerçek sunucu zarfı durum "hata"): yerel işler yine uygulanır, hiçbir bulgu kara listeye girmez, durum gerçek nedenle yazılır, sonraki koşu yeniden dener ve öneri alır; yerel seçeneği olan bulgu aynı koşuda o seçenekle çözülür (elle akış); teslim öncesi otomatik akış RC §5 gereği hiç istek atmaz, yerel seçenek yine uygulanır', async () => {
    const r = await cr(), d = r.s5.d; assert.equal(d.mdurum, 'hata'); assert.deepEqual(d.model.map((m) => [m[1], m[2], m[4]]), [[4, 'servis', 'hata'], [6, 'servis', 'hata'], [7, 'servis', 'hata'], [8, 'servis', 'hata']]);
    assert.match(r.s5.pv, /Acadia önerisi alınamadı · yapay zekâ hizmeti yanıt vermedi ya da yanıt okunamadı/); assert.match(r.s5.pv, /data-im-yeniden/); assert.ok(!/güvenlik denetiminden geçmedi/.test(r.s5.pv + r.s5.u.html)); assert.equal(r.s5.oz.tekrar, 4);
    assert.equal(r.s5.u.r.yap, 3, 'birim + atıf + kısaltma: ' + JSON.stringify(r.s5.u.r)); assert.match(r.s5.t1, /^Tesis 500 MWh/); assert.match(r.s5.t3, /\[3\]/); assert.ok(r.s5.t5.split('\n').every((l) => l.split(/\s+/).length <= 28), 'uzun madde deterministik kısaldı');
    assert.deepEqual(r.s5.kara, [], 'hizmet hatası kara listeye girmez'); assert.equal(r.s5.u.r.servis, 4); assert.equal(r.s5.u.r.red, 0); assert.equal(r.s5.u.ozet.tekrar, 4); assert.equal(r.s5.u.ozet.kal, 0, 'öneri alınamayanlar "elle düzeltilmeli" sayılmaz'); durust(r.s5.u, 'C05');
    assert.match(r.s5.u.ham, /data-im-yeniden/); assert.deepEqual(r.s5.d2.model.map((m) => m[1]), [4, 6, 7, 8]); /* Student First: sayı ailesinde temkin eki onarım değildir (seçenek kaldırıldı); model "kanıt yetersiz" deyince sayı dürüstçe çözülmemiş kalır */
    assert.ok(!r.s5.d3.oto.some((p) => p[4] === 'temkinli'), 'sayıya dekoratif temkin etiketi önerilmez');
    assert.ok(r.s5.d3.model.length === 4 && r.s5.d3.model.every((m) => m[2] === 'kanit' || (m[2] === 'yerel' && m[3] === 'kanit')), 'ikinci koşuda yanıt geldi ve değerlendirildi: ' + JSON.stringify(r.s5.d3.model));
    /* zincir (elle akış): hizmet hatası → aynı koşuda birleştirme; hiçbir strateji kapanmaz */
    const z = r.s13.servis; assert.deepEqual(z.d.model.map((m) => [m[0], m[2], m[3], m[4]]), [['THIN_SLIDE', 'yerel', 'servis', 'hata']]); assert.ok(z.d.oto.some((p) => p[0] === 'birlestir' && p[5] === 'model'));
    assert.match(z.pv, /Öneri alınamadı; yerine güvenli yerel düzeltme hazırlandı\./); assert.match(z.pv, /Acadia önerisi alınamadı · yapay zekâ hizmeti yanıt vermedi ya da yanıt okunamadı/); assert.equal(z.u.r.yap, 2); assert.ok(z.u.giden.indexOf('THIN_SLIDE@3') >= 0); assert.equal(z.n, 4); assert.deepEqual(z.kara, []); assert.deepEqual(z.c, ['toplu_onar']); durust(z.u, 'C05 zincir');
    assert.ok(/Ekip hazır\./.test(z.tum) && /Plan onaylandı\./.test(z.tum), 'birleştirme içerik düşürmez: ' + z.tum);
    /* RC §5 (BİLEREK değişen sözleşme): teslim öncesi otomatik akış hiç istek atmaz (öğrencinin 2 ek onarım hakkı harcanmaz); yerel işler + zincirin onaysız yerel
       seçeneği uygulanır; çağrı olmadığı için hizmet notu yok. Hizmet hatası sözleşmesi izinli (elle) yolda yukarıda: z = s13.servis, aşağıda sinif. */
    assert.deepEqual(r.s16.c.map((c) => c.a), [], 'teslim öncesi istek yok'); assert.equal(r.s16.rapor.n, 2); assert.equal(r.s16.n, 4); assert.deepEqual(r.s16.kara, []);
    assert.equal(r.s16.rapor.not, '', 'çağrı yokken hizmet notu yazılmaz'); assert.ok(!r.s16.qa.some((x) => /^THIN_SLIDE@/.test(x)), 'yerel birleştirme bulguyu çözdü');
    /* otomatik akış, uygulanacak yerel iş yok (RC §5): istek atılmaz (sağlayıcı hata da verecek olsa, yanıt da verecek olsa), deste değişmez, hizmet notu yazılmaz;
       model işi ertelenir: panelde THIN_SLIDE satırı "Acadia ile düzelt" düğmesiyle açık (öğrencinin hakkı, kendi sözleşmesinde) */
    for (const k of ['hata', 'tamam']) { const h = r.s17[k];
      assert.deepEqual(h.plan.oto.filter((p) => !p[3]), [], 'düzenek: onaysız yerel iş yok ' + JSON.stringify(h.plan)); assert.deepEqual(h.plan.model, [['THIN_SLIDE', 2]]); assert.deepEqual(h.c, [], k + ': teslim öncesi istek yok');
      assert.equal(h.ayni, true, k); assert.deepEqual(h.kara, [], k); assert.equal(h.rapor, null, k + ': çağrı/iş yokken not yazılmaz'); assert.ok(!/data-im-oto/.test(h.html), k);
      assert.match(h.html, /data-im-aile="[^"]*"[^>]*>[\s\S]*?data-im-tek=/, k + ': ertelenen iş panelde Acadia düğmesiyle açık'); }
    /* öteki hizmet sınıfları */
    const S = r.sinif; for (const k of ['yanit', 'kota', 'kapali', 'misafir', 'zaman']) { assert.equal(S[k].mdurum, k, k); assert.ok(S[k].model.length === 4 && S[k].model.every((m) => m[0] === 'servis' && m[1] === k), k + ' ' + JSON.stringify(S[k].model)); assert.equal(S[k].kara, 0, k + ': kara liste'); assert.equal(S[k].guv, false, k + ': "güvenlik denetiminden geçmedi" yazıldı'); assert.equal(S[k].tekrar, 4, k); assert.ok(S[k].coz <= S[k].giden, k + ': çözüldü sayımı'); }
    assert.match(S.yanit.html, /yapay zekâ yanıt verdi ama yanıt okunamadı \(biçim bozuk\)/); assert.match(S.kota.html, /yapay zekâ kotası dolu/); assert.match(S.kapali.html, /Acadia önerileri şu an kapalı/); assert.match(S.misafir.html, /misafir oturumu Acadia önerisi alamaz/); assert.match(S.zaman.html, /yanıt süre sınırında gelmedi/);
    assert.equal(S.kapali.kapali, true); assert.equal(S.kapali.onKapali, false, 'toplu kapı kapalı yanıtı tek öneri kapısını kapatmaz'); assert.equal(S.kota.kapali, false);
    assert.equal(r.planTekKapali, r.plan.model.length, 'tek öneri kapısı kapalıyken toplu plan aynı'); assert.equal(r.planTopluKapali.model.length, 0); assert.equal(r.onKapaliSonra, false);
  });
  test('C03 boş / aynı / çok uzun model önerisi: doğrulama reddeder ve nedeni doğru yazar ("boş, aynı ya da çok uzun"; uzun metne "kaynak pasajı" denmez); yerel seçeneği olan bulgu (ince asetat) aynı koşuda birleştirmeyle çözülür; seçeneği olmayan bulgu dürüstçe "çözülemedi" kalır, yalnız model stratejisi kapanır ve sıradaki plan başka yola (onaylı arama / onaylı kaldırma / açık engel) geçer', async () => {
    const r = await cr();
    for (const k of ['ayni', 'bos', 'uzun']) { const s = r.s6[k];
      assert.deepEqual(s.model.map((m) => [m[0], m[1], m[2], m[5]]), [['UNVERIFIED_NUMBERS', 4, 'metin', 0], ['UNVERIFIED_NUMBERS', 6, 'metin', 0], ['UNVERIFIED_NUMBERS', 7, 'metin', 0], ['METRIC_SOURCE_MISMATCH', 8, k === 'uzun' ? 'metin' : 'tur', 0]], k + ' ' + JSON.stringify(s.model));
      assert.match(s.pv, /Önerilen metin boş, aynı ya da çok uzun\./, k); assert.ok(!/kaynak pasajını/.test(s.pv), k + ': yanlış gerekçe'); assert.deepEqual(s.oto, [], k + ': bu bulguların aynı koşuda güvenli yerel seçeneği yok (kaldırma/arama onay ister)');
      assert.equal(s.uzunKaldi, false, k + ': LONG_BULLETS yerel kısaltmayla kalktı'); assert.equal(s.u.r.red, 4, k); assert.equal(s.u.r.servis, 0, k); assert.equal(s.u.ozet.kal, 4, k + ': reddedilenler "çözülemedi"de: ' + JSON.stringify(s.u.ozet)); assert.equal(s.u.ozet.tekrar, 0, k); durust(s.u, 'C03 ' + k);
      assert.deepEqual(s.kara, ['model', 'model', 'model', 'model'], k + ': içerik reddi yalnız model stratejisini kapatır'); assert.match(s.u.html, /4 madde güvenlik denetiminden geçmediği ya da bu metne uygulanamadığı için atlandı\./, k); }
    const sp = r.s6.sonraPlan; assert.deepEqual(sp.model, [], 'aynı metin için model yeniden denenmez'); assert.deepEqual(sp.ara, [['UNVERIFIED_NUMBERS', 4, 0], ['UNVERIFIED_NUMBERS', 6, 0]], 'zincir sıradaki yola (onaylı arama adayı) geçer');
    assert.ok(sp.oto.some((p) => p[0] === 'yerel' && p[1] === 'UNVERIFIED_NUMBERS' && p[2] === 7 && p[3] === 1), 'üçüncü bulgu onaylı kaldırma seçeneğine düşer: ' + JSON.stringify(sp.oto));
    assert.ok(sp.elle.some((x) => x[0] === 'METRIC_SOURCE_MISMATCH' && x[1] === 8)); assert.equal(sp.engel['METRIC_SOURCE_MISMATCH@9'], 'kaynak', 'kaynağa uydurma kapanınca açık engel: ' + JSON.stringify(sp.engel));
    /* deterministik seçenek: ince asetat */
    const a = r.s13.ayni; assert.deepEqual(a.plan.model, [['THIN_SLIDE', 2]]); assert.deepEqual(a.d.model.map((m) => [m[0], m[2], m[3]]), [['THIN_SLIDE', 'yerel', 'metin']]); assert.ok(a.d.oto.some((p) => p[0] === 'birlestir' && p[1] === 'THIN_SLIDE' && p[3] === 0));
    assert.match(a.pv, /Öneri uygun bulunmadı; yerine güvenli yerel düzeltme hazırlandı\./); assert.equal(a.u.r.yap, 2); assert.ok(a.u.giden.indexOf('THIN_SLIDE@3') >= 0, JSON.stringify(a.u.giden)); assert.equal(a.n, 4); assert.deepEqual(a.c, ['toplu_onar']); durust(a.u, 'C03 zincir');
    assert.ok(/Ekip hazır\./.test(a.tum) && /Plan onaylandı\./.test(a.tum), 'birleştirme içerik düşürmez');
  });
  test('C08 istek sürerken hedef asetat değişirse GEÇERLİ öneri bile bayattır: uygulanmaz, kullanıcının metni aynı kalır, "sunum değişti" diye söylenir, kara listeye girmez, çözüldü sayılmaz (karşı örnek: aynı öneri değişmeyen destede kabul edilir); otomatik akışta (RC §5: istek yok) kullanıcı düzenlerse HİÇBİR iş uygulanmaz', async () => {
    const r = await cr(), M = r.s7.d.model, uy = M.filter((m) => m[1] === 8)[0]; assert.deepEqual([uy[0], uy[2], uy[5]], ['METRIC_SOURCE_MISMATCH', 'bayat', 0], JSON.stringify(M)); assert.ok(M.filter((m) => m[1] !== 8).every((m) => m[2] === 'kanit' || (m[2] === 'yerel' && m[3] === 'kanit')), 'değişmeyen asetatların önerisi değerlendirildi');      /* FIX-04: kanıt yetersiz → onaylı temkin seçeneği */
    assert.ok(r.s7.d.oto.filter((p) => p[4] === 'temkinli').every((p) => p[3] === 1), 'temkin seçeneği onaylı');
    assert.deepEqual(r.s10.iyi, { red: null, P: true, onay: 1 }, 'karşı örnek: asetat değişmeseydi aynı öneri kabul edilirdi'); assert.ok(!r.s7.d.oto.some((p) => p[2] === 8), 'bayat işe yerel seçenek de açılmaz');
    assert.match(r.s7.pv, /Asetat 9 · Asetat bu sırada değişti; öneri eskidi\./); assert.equal(r.s7.t8ayni, true); assert.equal(r.s7.u.r.bayat, 1); assert.equal(r.s7.u.r.red, 0); assert.match(r.s7.u.html, /1 madde sunum bu sırada değiştiği için atlandı\./);
    assert.deepEqual(r.s7.kara, []); assert.ok(r.s7.u.kalan.indexOf('METRIC_SOURCE_MISMATCH@9') >= 0); durust(r.s7.u, 'C08');
    assert.deepEqual(r.s15.c, [], 'RC §5: teslim öncesi istek yok'); assert.equal(r.s15.ayni, true, 'otomatik akış kullanıcının düzenlediği desteye dokunmaz'); assert.equal(r.s15.rapor, 0); assert.deepEqual(r.s15.kara, []); assert.equal(r.s15.c2, 0, 'istek yok');
  });
  test('C13 başarısız onarım çözüldü sayılmaz: hedef bulguyu kaldırmayan öneri geri alınır; onaysız yerel seçenek varsa AYNI koşuda denenir, yalnız onaylı seçenek varsa bulgu "çözülemedi" kalır ve sıradaki plan onu onayla sunar; "çözüldü" bütün senaryolarda gerçekten kalkan bulgu sayısını aşmaz', async () => {
    const r = await cr(), z = r.s13.cozmez; assert.deepEqual(z.d.model.map((m) => [m[0], m[2], m[5]]), [['THIN_SLIDE', null, 1]], 'öneri içerik denetiminden geçer (kural bozmuyor) ama bulguyu çözmez');
    assert.equal(z.u.r.coz, 1, 'hedef bulgu sürüyor → geri'); assert.equal(z.u.r.yedekYol, 1, 'aynı koşuda birleştirme denendi'); assert.ok(z.u.giden.indexOf('THIN_SLIDE@3') >= 0); assert.equal(z.n, 4); assert.ok(!/Ekip şimdi hazır/.test(z.tum) && /Ekip hazır\./.test(z.tum), 'çözmeyen öneri destede kalmadı: ' + z.tum);
    assert.deepEqual(z.kara, ['model'], 'çözmeyen model stratejisi bu metin için kapanır'); assert.deepEqual(z.c, ['toplu_onar']); durust(z.u, 'C13');
    const o = r.s13.cozmezOnay; assert.deepEqual(o.d.model.map((m) => [m[0], m[2], m[5]]), [['THIN_SLIDE', null, 1]]); assert.equal(o.u.r.coz, 1); assert.equal(o.u.r.red, 1); assert.equal(o.u.r.yedekYol, 0, 'onaylı seçenek kendiliğinden uygulanmaz'); assert.equal(o.n, 5);
    assert.equal(o.z2, 'Ekip hazır.\nPlan onaylandı.', 'öneri geri alındı'); assert.ok(o.u.kalan.indexOf('THIN_SLIDE@3') >= 0); assert.deepEqual(o.u.giden, ['REPEATED_LAYOUT@4']); assert.equal(o.u.ozet.coz, 1); assert.equal(o.u.ozet.kal, 1, JSON.stringify(o.u.ozet)); durust(o.u, 'C13 onaylı seçenek');
    assert.deepEqual(o.sonraPlan.model, []); assert.deepEqual(o.sonraPlan.oto, [['birlestir', 'THIN_SLIDE', 2, 1]], 'sıradaki plan: model değil, onaylı birleştirme');
    for (const [ad, u] of [['s2', r.s2.u], ['s3a', r.s3.u1], ['s3b', r.s3.u2], ['s4', r.s4.u], ['s5', r.s5.u], ['s6a', r.s6.ayni.u], ['s6b', r.s6.bos.u], ['s6u', r.s6.uzun.u], ['s7', r.s7.u], ['s12', r.s12.u], ['s13a', r.s13.ayni.u], ['s13s', r.s13.servis.u], ['s13l', r.s13.alan.u]]) durust(u, ad);
  });
  test('UYUM kaynağa uydurma + C14 (panel): kaynakla uyuşmayan ölçüm (GERÇEK bulgu: kaynak "hane başına", destede payda yok) kanıt parçası ve bulgunun gerekçesiyle model işidir ve HEP onay ister; wording_only "tur", sayı değişikliği "sayi", kanıtsız öneri "kanit" diye reddedilir; onaysız uygulanmaz, onayla uygulanınca bulgu kalkar, tek adımda geri alınır; tek bulgu penceresi bu kodu hedeflemez; otomatik akışta modele gitmez; yolu olmayan kritik bulgu panelde nedenini ve tek eylemi söyler', async () => {
    const r = await cr(), W = '250 MWh — kaynakta “Hane başına”; destede payda yok';
    assert.deepEqual(r.s10.bulgu, ['METRIC_SOURCE_MISMATCH@9', 'warning', ['b8u'], [W]]); assert.equal(r.s10.tek, 'kod', 'tek bulgu penceresi (#75 §9) aynı'); assert.deepEqual(r.s10.plan, { model: [['METRIC_SOURCE_MISMATCH', 1, 1]], engel: {}, elle: 0 });
    assert.deepEqual(r.s10.istek, [{ kod: 'METRIC_SOURCE_MISMATCH', neden: W, parca: 1 }], 'istek bulgunun gerekçesini ve kanıt parçasını taşır');
    assert.deepEqual(r.s10.wording, { red: 'tur', P: false, onay: 0 }); assert.deepEqual(r.s10.sayi, { red: 'sayi', P: false, onay: 0 }); assert.deepEqual(r.s10.kanitsiz, { red: 'kanit', P: false, onay: 0 }); assert.deepEqual(r.s10.iyi, { red: null, P: true, onay: 1 });
    assert.match(r.s10.pv, /data-im-is="model" data-im-onayli/); assert.match(r.s10.pv, /<del>Depolama<\/del> <ins>Hane başına depolama<\/ins> kapasitesi 250 MWh/); assert.match(r.s10.pv, /data-im-kanit>.*Hane başına depolama kapasitesi 250 MWh düzeyine ulaştı\./); assert.match(r.s10.pv, /data-im-uygula disabled/, 'işaretlenmeden uygulanamaz');
    assert.deepEqual(r.s10.onaysiz, { yap: 0, bek: 1, atl: 0, geri: 0, coz: 0, red: 0, yeni: 0, t: U_GUC + ' [5]', hala: 1 }, 'onaysız uygulanmaz');
    assert.deepEqual(r.s10.onayli, { yap: 1, bek: 0, atl: 0, geri: 0, coz: 0, red: 0, yeni: 0, t: U_GUC2 + ' [5]', hala: 0 }, 'onayla uygulanır; sayı, birim ve atıf aynı; bulgu kalkar'); assert.equal(r.s10.geri, U_GUC + ' [5]');
    assert.deepEqual(r.s11.c, [], 'otomatik akış: sayı/uyum işi modele gitmez, arama yok'); assert.equal(r.s11.t8.split('\n')[0], U_GUC + ' [5]'); assert.ok(r.s11.qa.indexOf('METRIC_SOURCE_MISMATCH@9') >= 0);
    assert.equal(r.engelHtml.engel, 'bolum'); assert.equal(r.engelHtml.elle, true); assert.match(r.engelHtml.html, /data-im-engel="bolum"><span>Teslim engeli:<\/span> <span>İstenen bölüm ya da içerik destede yok; Acadia kaynakta olmayan içeriği yazamaz\. Asetatı elle ekle; var olan bir asetata sayı, formül ya da kaynaklı madde eklenmesini sohbet editöründen isteyebilirsin \(yeni asetat eklemez\)\.<\/span>/);
    assert.match(r.engelHtml.html2, /data-im-engel="bolum"><span>Teslim engeli:<\/span>/, 'ailede ilk bulgunun engeli yoksa kritik bulgunun nedeni yazılır (genel "otomatik düzeltme yok" değil)');
    assert.ok(!/data-im-engel/.test(r.html0.match(/<li data-im-aile="[^"]*"[^>]*>(?:(?!<\/li>).)*Acadia ile düzelt(?:(?!<\/li>).)*<\/li>/g).join('')), 'işi olan satırda engel yazmaz');
  });
  test('M1–M5 mutasyon (gerçek uygulama, tek Chrome koşusu): (M1) birim düzeltmesinin kanıt denetimi kaldırılırsa bağlamı tutmayan birim de onaysız planlanır → A04-fix yakalar; (M2) hizmet hatası içerik reddi gibi işlenirse bulgular kara listeye girer → C05 yakalar; (M3) engel satırı yalnız ailenin ilk bulgusuna bakarsa kritik bulgunun nedeni yazılmaz → UYUM/C14 yakalar; (M4) uzun öneri "biçim" diye reddedilirse yanlış gerekçe yazılır → C03 yakalar; (M5) en küçük punto bulgusu sığdırma işine bağlanmazsa ayrı bulgu kalır → C07a yakalar', async () => {
    let m = degis(ink, "try { var m = onSatirAtifsiz(satir), kd = m && onKaynakDestek(m, fx.sid, kyKayit(d)); return !!(kd && kd.tam); } catch (e) { return false; } };", 'return true; };');      /* #93 denetim: kanıt koşulu artık tam kapsam (kd.tam) ister; mutasyon yine bütün koşulu kaldırır */
    m = degis(m, "if (is.red === 'servis' || IM_RED_TR[is.red]) sonuc.servis++; else if (is.red === 'bayat') sonuc.bayat++;", "if (is.red === 'bayat') sonuc.bayat++;");
    m = degis(m, "if (typeof imEngel === 'function') g.x.filter(kr).concat(g.x).some(function (z) { en = imEngel(z.code); return !!en; });", "if (typeof imEngel === 'function') en = imEngel(g.x[0].code);");
    m = degis(m, "? 'metin' : 'bicim'; return true; });", "? 'bicim' : 'bicim'; return true; });");
    m = degis(m, "if (x.code === 'FONT_AT_MIN' && boyutS[x.slideIndex]) { P.top--; P.kapsanan = (P.kapsanan || 0) + 1; P.bagli.push({ x: x }); return; }", '');
    const r = await cKos(m, 'o93m', await env()); if (r.hata) throw new Error(r.hata);
    assert.notDeepEqual(r.s9.plan, [[1, 0, 'MW', 'MWh', true], [2, 1, 'MW', 'MWh', true]], 'M1 yakalanmadı'); assert.equal(r.s9.plan[1][1], 0);
    assert.notDeepEqual(r.s5.kara, [], 'M2 yakalanmadı'); assert.equal(r.s5.kara.filter((k) => k === 'model').length, 4);
    assert.ok(!/data-im-engel="bolum"/.test(r.engelHtml.html2), 'M3 yakalanmadı'); assert.match(r.engelHtml.html, /data-im-engel="bolum"/, 'M3: tek kodlu ailede satır aynı');
    assert.match(r.s6.uzun.pv, /kaynak pasajını/, 'M4 yakalanmadı'); assert.ok(r.s6.uzun.model.every((x) => x[2] === 'bicim'));
    assert.notDeepEqual(r.s14.plan.bagli, [['FONT_AT_MIN', 1], ['FONT_AT_MIN', 2], ['DENSE_SLIDE', 2]], 'M5 yakalanmadı'); assert.ok(!r.s14.plan.bagli.some((b) => b[0] === 'FONT_AT_MIN' && b[1] === 1), JSON.stringify(r.s14.plan));
  });
  bitir();
}
