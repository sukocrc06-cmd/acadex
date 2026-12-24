'use strict';
/* V1.1 GRUP C · bölüm kapsamı + yayın kapısı tutarlılığı (D03 türü). Gerçek Chromium + ürünün kendi QA hattı (`_sc-kos.js`), ağ ve sağlayıcı yok.
   Sözleşme: (1) açıkça istenen YAPISAL görsel (tablo/grafik) yoksa görünür kritik bulgu kalır (kayıt + kapı aynı kanıtta), içerik iki sütunlu madde ya da yalnız konuşmacı notu olsa da;
   (2) SEÇMELİ istek ("istersen/optionally") zorunlu sayılmaz, yoksa bulgu YOK; (3) var olan tabloda sahte bulgu yok; (4) bağımsız gerçek eksik (grafik) tablo eklenince kapanmaz;
   (5) yaşam döngüsü: ekle → kapanır, sil → döner, geri al → döner, yinele → kapanır, kaydet-aç → kalır. Beklenen imzalar `fixtures/v11/yapi-beklenen.json` (gözle doğrulanmış sonuçlar), yapı `yapi-senaryo.json`.
   Chrome yoksa ATLANDI. Sorunlar görüldükten sonra yazılan karakterizasyon testidir; bağımsız kabul DEĞİLDİR. */
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), cp = require('node:child_process'), assert = require('node:assert/strict');
const AG = path.join(__dirname, '..'); let ok = 0, fail = 0;
const t = (ad, f) => { try { f(); ok++; console.log('  ok    ' + ad); } catch (e) { fail++; console.log('  FAIL  ' + ad + '\n        ' + String(e.message).split('\n').slice(0, 4).join('\n        ')); } };
const F = (n) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/v11', n), 'utf8'));
const SEN = F('yapi-senaryo.json'), BEK = F('yapi-beklenen.json'), W = fs.mkdtempSync(path.join(os.tmpdir(), 'v11-bolum-'));
const vaka = SEN.map((c) => { const m = c.machine; return { id: c.id, kategori: 'D', aile: m.aile || 'x', dil: m.dil, istek: m.istek, deste: m.deste, adimlar: m.adimlar || [], beklenen: m.beklenen.map((b) => ({ gereksinim: b.gereksinim, span: b.span || b.gereksinim, tur: b.structural ? 'miktar' : 'zorunlu_bolum', karar: b.present_in_deck ? 'SATISFIED' : 'MISSING', siddet: b.present_in_deck ? 'yok' : 'P0', gerekce: '' })) }; });
const kf = path.join(W, 'kume.json'); fs.writeFileSync(kf, JSON.stringify(vaka));
const r = cp.spawnSync('node', [path.join(__dirname, '_sc-kos.js'), '--kume', kf, '--cikti', W, '--agac', AG, '--etiket', 'd', '--grup', '5'], { cwd: AG, env: Object.assign({}, process.env, { V1_KAPALI_KALSIN: '1' }), encoding: 'utf8', maxBuffer: 1 << 28, timeout: 900000 });
const K = { REQUIREMENT_IDENTITY_UNVERIFIED: 'IDENT', SECTION_DROPPED: 'DROP', REQUESTED_VISUAL_MISSING: 'VIS', REQUIRED_DIMENSION_MISSING: 'DIM' };
const tok = (qa) => (qa.bulgu || []).filter((z) => /SECTION|IDENTITY|DIMENSION|REQUESTED_VISUAL/.test(z.code)).map((z) => { const w = String(z.why || ''), n = /talimatta ([^,(]+)/.exec(w); return (K[z.code] || z.code) + '[' + (n ? n[1].trim() : w.replace(/^.*?:\s*/, '').slice(0, 20)) + ']'; }).sort();
if (!SEN.some((c) => fs.existsSync(path.join(W, 'd-' + c.id + '.json')))) { console.log('  ATLANDI  Chromium/sürücü çıktısı yok (' + String(r.stderr || '').slice(0, 120).replace(/\n/g, ' ') + ')'); console.log('\nV11 bölüm: 0 ok, 0 FAIL (ATLANDI)'); process.exit(0); }
SEN.forEach((c) => { const f = path.join(W, 'd-' + c.id + '.json'); t(c.id + ' ' + (c.machine.ad || '') + ': başlangıç ve adım imzaları beklenenle birebir', () => {
  assert.ok(fs.existsSync(f), 'çıktı yok'); const v = JSON.parse(fs.readFileSync(f, 'utf8')).o.v[0], e = BEK[c.id];
  assert.deepEqual(tok(v.qa0), e.basla, 'başlangıç'); (v.adimlar || []).filter((a) => a.qa).forEach((a) => assert.deepEqual(tok(a.qa), e.adim[a.ad], 'adım ' + a.ad)); }); });
t('anlamsal: seçmeli istek (ST-04) ve dolu tablo (ST-02) bulgu üretmez; tablo eklenince kapanır, silinince döner (ST-08/09)', () => { assert.deepEqual(BEK['ST-04'].basla, []); assert.deepEqual(BEK['ST-02'].basla, []); assert.deepEqual(BEK['ST-08'].adim.ekle, []); assert.ok(BEK['ST-09'].adim.sil.some((x) => /^DROP/.test(x))); });
t('anlamsal: tablo yalnız iki sütunlu metinde ya da konuşmacı notunda ise kritik bulgu kalır (ST-06/07)', () => { assert.ok(BEK['ST-06'].basla.some((x) => /^DROP\[tablo/.test(x))); assert.ok(BEK['ST-07'].basla.some((x) => /^DROP\[tablo/.test(x))); });
t('anlamsal: bağımsız gerçek eksik (grafik) tablo eklenince kapanmaz (ST-12/13)', () => { assert.ok(BEK['ST-12'].basla.some((x) => /^DROP\[grafik/.test(x))); assert.ok(BEK['ST-13'].adim.ekle.some((x) => /^DROP\[grafik/.test(x))); });
console.log('\nV11 bölüm: ' + ok + ' ok, ' + fail + ' FAIL'); process.exit(fail ? 1 : 0);
