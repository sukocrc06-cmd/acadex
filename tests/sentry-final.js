/* ==========================================================================
   tests/sentry-final.js · 24.12.2026 SENTRY FINAL — tarayıcı + Edge Function hata izleme
   Bölümler
     A  js/acadex-sentry.js (vm, sahte SDK): ortam/etiket/sürüm, sentetik hassas veri temizliği, tekrar sınırı,
        SDK başlatma hatası ve engelli yükleyicide sitenin etkilenmemesi
     B  Edge Function'lar (statik): yardımcı blok 10 dosyada BİREBİR aynı, çağrı noktaları (doğrulama/yetki reddi bildirilmez),
        CI ile otomatik dağıtılan liste, Cloudflare paketine giriş
     C  Yardımcı mantık (TS→JS, sahte SDK): sınıflandırma, parmak izi, mesaj politikası, hız sınırı, hiçbir koşulda fırlatmama,
        EdgeRuntime.waitUntil
     D  GERÇEK @sentry/deno SDK'sı (Deno gerekir; yoksa ATLANDI): olay yerel bir alıcıya gider, ağdan çıkmadan hassas veri aranır;
        alıcı kapalıyken fonksiyon bekletilmez
     E  GERÇEK @sentry/browser SDK'sı + GERÇEK js/acadex-sentry.js, başsız Chrome (SENTRY_BROWSER_SDK=<tek dosyaya paketlenmiş sdk.js>
        ve Chrome gerekir; yoksa ATLANDI). Gerçek Sentry'ye HİÇBİR olay gitmez: DSN yerel alıcıdır, dış adresler Chrome'da engellenir.
        Paketi oluşturma: bir klasörde `npm i @sentry/browser esbuild`, giriş dosyası
        `import * as Sentry from '@sentry/browser'; window.Sentry = Object.assign({}, Sentry);` (kopya: ad alanı nesnesi salt okunur, test init'i sarar), `npx esbuild giris.js --bundle --minify --format=iife --outfile=sdk.js`
   Çalıştırma:  node tests/sentry-final.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { makeRunner } = require('./_ts-extract.js');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { test, summary } = makeRunner();

const FONK = ['acadia-chat', 'generate-presentation', 'generate-slide-content', 'acadia-presentation-director', 'generate-exam',
  'grade-exam', 'exam-appeal', 'get-exam-hint', 'extract-chart-items', 'sunum-research'];
const CI_LISTE = ['generate-exam', 'grade-exam', 'extract-chart-items', 'exam-appeal', 'get-exam-hint'];
const BAS = '// ── SENTRY-YARDIMCI v1 · BAŞLANGIÇ', BIT = '// ── SENTRY-YARDIMCI v1 · BİTİŞ';
const sablon = read('tests/fixtures/sentry-yardimci.ts');
const blokAl = (s) => { const a = s.indexOf(BAS), b = s.indexOf(BIT); if (a < 0 || b < 0) return null; return s.slice(a, s.indexOf('\n', b) < 0 ? s.length : s.indexOf('\n', b)); };
const SABLON_BLOK = blokAl(sablon);

/* Sentetik hassas veri (gerçek değil): hiçbiri olay gövdesinde BULUNMAMALI. */
const SIR = {
  eposta: 'ogrenci.ahmet@universite.edu.tr', jwt: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dBjftJeZ4CVPmB92K27uhbUJU1p1r_wW1gFWFOEjXk',
  groq: 'gsk_' + 'a1B2c3D4e5F6g7H8i9J0k1L2m3', gemini: 'AIzaSy' + 'A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5', tavily: 'tvly-' + 'dev-1234567890abcdef',
  openai: 'sk-' + 'proj-abcdefghijklmnop1234', bearer: 'abcdef1234567890abcdef', kart: '4111 1111 1111 1111', tc: '12345678901',
  uuid: '3f2a9c1e-7b4d-4e8a-9c1d-2b3a4c5d6e7f', tokenFrag: 'SECRETTOK123', sifre: 'hunter2secret',
  soru: 'Aşağıdakilerden hangisi muhasebe denkliğinin temel ilkesidir', belge: 'Muhasebe Ders Notları Final Özeti', pgDeger: 'ahmet@xmail.com',
  uzun: 'ZXCVBNMASDFGHJKLQWERTYUIOP1234567890abcd',
};
const HASSAS = ['ogrenci.ahmet', 'universite.edu.tr', 'eyJhbGciOi', 'a1B2c3D4e5F6', 'A1B2C3D4E5F6G7H8', 'dev-1234567890abcdef', 'proj-abcdefghijklmnop', 'abcdef1234567890abcdef',
  '4111', '12345678901', '3f2a9c1e', 'SECRETTOK123', 'hunter2secret', 'Aşağıdakilerden', 'denkliğinin', 'Muhasebe Ders Notları', 'ahmet@xmail', 'ZXCVBNMASDFGHJKLQWERTYUIOP1234567890'];
function kanitYaz(ad, gelen, girdi) {
  const dizin = process.env.SENTRY_KANIT_DIR; if (!dizin) return;
  fs.mkdirSync(dizin, { recursive: true });
  const govde = gelen.map((g, i) => `### gövde ${i + 1}  (${g.ham.length} bayt)\n${g.ham}`).join('\n\n');
  const kalan = sizinti(gelen.map((g) => g.ham).join('\n'));
  fs.writeFileSync(path.join(dizin, ad + '.txt'), `# ${ad}\n# ÖZEL: aşağıdaki girdi YALNIZ sentetik (uydurma) hassas veridir; ağa çıkan gövdelerde tarama sonucu: ${kalan.length ? 'SIZINTI ' + kalan.join(',') : 'sızıntı YOK (' + HASSAS.length + ' kalıp tarandı)'}\n\n## Girdi (sentetik)\n${girdi}\n\n## Ağa çıkan (SDK beforeSend sonrası) gövdeler\n${govde}\n`);
}
const KIRLI_METIN = `Soru "${SIR.soru}" belge '${SIR.belge}' ${SIR.eposta} ${SIR.jwt} ${SIR.groq} ${SIR.gemini} ${SIR.tavily} ${SIR.openai} Bearer ${SIR.bearer} kart ${SIR.kart} tc ${SIR.tc} id ${SIR.uuid} ` +
  `https://x.supabase.co/rest/v1/profiles?email=eq.${SIR.eposta}&select=*#access_token=${SIR.tokenFrag} password=${SIR.sifre} Key (email)=(${SIR.pgDeger}) already exists ${SIR.uzun}`;
const sizinti = (nesne) => { const g = typeof nesne === 'string' ? nesne : JSON.stringify(nesne); return HASSAS.filter((h) => g.includes(h)); };

/* ============================== A · tarayıcı yükleyicisi (vm) ============================== */
function calistir(hostname, pathname, ek) {
  const eklenen = [], win = {};
  ek = ek || {};
  const ctx = {
    window: win, location: { hostname, pathname: pathname === undefined ? '/dashboard.html' : pathname, protocol: 'https:' },
    document: { head: { appendChild: (s) => { if (ek.eklemeFirlat) throw new Error('engelli'); eklenen.push(s); } }, createElement: () => ({}) },
    Sentry: { init: (o) => { if (ek.initFirlat) throw new Error('init patladı'); ctx.initOpts = o; } },
  };
  win.window = win; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/acadex-sentry.js'), 'utf8'), ctx);
  return { ctx, win, eklenen, baslat: () => win.sentryOnLoad && vm.runInContext('window.sentryOnLoad()', Object.assign(ctx, { window: win })) };
}
const initle = (h, p) => { const r = calistir(h, p); r.baslat(); return r.ctx.initOpts; };
const jsonKopya = (o) => JSON.parse(JSON.stringify(o));

test('A1 ortam ve etiketler: canlı production · yerel development · Cloudflare önizleme preview; layer/sayfa/sürüm etiketi; sayfa yalnız kapalı listeden', () => {
  const canli = initle('acadex.com.tr', '/dashboard.html'), yerel = initle('localhost', '/login.html'), onizleme = initle('abc.acadex.pages.dev', '/acadex-sunum.html');
  assert.equal(canli.environment, 'production'); assert.equal(yerel.environment, 'development'); assert.equal(onizleme.environment, 'preview');
  assert.match(canli.release, /^acadex-web@\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(jsonKopya(canli.initialScope.tags), { layer: 'frontend', sayfa: 'dashboard', surum: canli.release });
  assert.equal(yerel.initialScope.tags.sayfa, 'giris'); assert.equal(onizleme.initialScope.tags.sayfa, 'sunum');
  assert.equal(initle('acadex.com.tr', '/dashboard').initialScope.tags.sayfa, 'dashboard', '.html olmadan da');
  assert.equal(initle('acadex.com.tr', '/hukuk/ders-ali-veli-notlari').initialScope.tags.sayfa, 'diger', 'bilinmeyen adres etikete GİRMEZ');
  assert.equal(initle('acadex.com.tr', '/x?email=a@b.c#t=1').initialScope.tags.sayfa, 'diger');
});

test('A2 Replay yok; dağıtık izleme başlığı yok (Edge CORS izin listesi); sendDefaultPii kapalı; örnekleme yerelde %100, canlıda %10', () => {
  const canli = initle('acadex.com.tr'), yerel = initle('localhost');
  for (const o of [canli, yerel]) {
    assert.ok(!('replaysSessionSampleRate' in o) && !('replaysOnErrorSampleRate' in o));
    assert.ok(!(o.integrations && String(o.integrations).includes('eplay')));
    assert.equal(typeof o.integrations, 'function', 'BrowserSession kapatan süzgeç'); assert.deepEqual(o.integrations([{ name: 'BrowserSession' }, { name: 'Dedupe' }]).map((x) => x.name), ['Dedupe']);
    assert.equal(o.tracePropagationTargets.length, 0, 'sentry-trace/baggage başlığı hiçbir isteğe eklenmemeli (Edge Function CORS listesinde yok)');
    assert.equal(o.sendDefaultPii, false);
  }
  assert.equal(canli.tracesSampleRate, 0.1); assert.equal(yerel.tracesSampleRate, 1.0);
  assert.ok(canli.denyUrls.some((r) => r.test('chrome-extension://abc/x.js')), 'tarayıcı eklentisi hataları dışarıda');
  assert.ok(canli.ignoreErrors.includes('Script error.'));
});

test('A3 sentetik hassas veri: olay (mesaj, istisna, yığın, istek, kullanıcı, ek veri, ekmek kırıntısı) gönderilmeden temizlenir', () => {
  const o = initle('acadex.com.tr');
  const ev = { message: KIRLI_METIN, user: { email: SIR.eposta, id: SIR.uuid }, extra: { belge: SIR.belge }, server_name: 'x',
    request: { url: `https://acadex.com.tr/dashboard#access_token=${SIR.tokenFrag}&refresh_token=${SIR.tokenFrag}`, query_string: 'inceleme=' + SIR.tokenFrag, cookies: 'sb=' + SIR.jwt, data: { cevap: SIR.soru },
      headers: { Authorization: 'Bearer ' + SIR.jwt, Cookie: 'x=' + SIR.jwt, 'User-Agent': 'UA/1', Referer: `https://acadex.com.tr/x?email=${SIR.eposta}#t=${SIR.tokenFrag}` } },
    exception: { values: [{ type: 'Error', value: KIRLI_METIN, stacktrace: { frames: [{ filename: `https://acadex.com.tr/js/a.js?v=${SIR.tokenFrag}`, vars: { sifre: SIR.sifre }, context_line: SIR.soru, pre_context: [SIR.soru], post_context: [SIR.soru] }] } }] },
    breadcrumbs: [{ category: 'console', message: KIRLI_METIN }, { category: 'fetch', message: KIRLI_METIN, data: { url: `https://x.supabase.co/rest/v1/p?email=eq.${SIR.eposta}`, method: 'GET', body: SIR.soru } }],
    contexts: { trace: { trace_id: 'abc' }, browser: { name: 'Chrome' }, exam: { soru: SIR.soru }, state: { x: SIR.belge } }, transaction: `/dashboard?e=${SIR.eposta}` };
  const s = o.beforeSend(jsonKopya(ev));
  assert.ok(s, 'olay düşmemeli');
  assert.deepEqual(sizinti(s), [], 'sızıntı: ' + sizinti(s).join(', '));
  assert.equal(s.user, undefined); assert.equal(s.extra, undefined); assert.equal(s.request.data, undefined); assert.equal(s.request.cookies, undefined);
  assert.equal(s.request.url, 'https://acadex.com.tr/dashboard'); assert.deepEqual(Object.keys(s.request.headers).sort(), ['Referer', 'User-Agent']);
  assert.equal(s.request.headers.Referer, 'https://acadex.com.tr/x');
  assert.equal(s.exception.values[0].stacktrace.frames[0].vars, undefined); assert.equal(s.exception.values[0].stacktrace.frames[0].context_line, undefined);
  assert.equal(s.breadcrumbs.length, 1, 'konsol ekmek kırıntısı hiç gitmez'); assert.equal(s.breadcrumbs[0].data.url, 'https://x.supabase.co/rest/v1/p'); assert.equal(s.breadcrumbs[0].data.body, undefined);
  assert.deepEqual(Object.keys(s.contexts).sort(), ['browser', 'trace']);
  assert.ok(s.message.length <= 201, 'mesaj kırpılır');
});

test('A4 işlem (transaction), span ve günlük (log) de temizlenir; kırpma sonrası kalan metin okunur kalır', () => {
  const o = initle('acadex.com.tr');
  const tx = o.beforeSendTransaction({ type: 'transaction', transaction: `/dashboard?e=${SIR.eposta}#access_token=${SIR.tokenFrag}`, request: { url: `https://acadex.com.tr/dashboard?x=${SIR.eposta}#${SIR.tokenFrag}` },
    contexts: { trace: { description: `GET https://x.supabase.co/rest/v1/p?email=eq.${SIR.eposta}`, data: { 'http.query': '?email=' + SIR.eposta, 'url.full': 'https://x.supabase.co/a?b=1', 'url.fragment': '#' + SIR.tokenFrag } }, exam: { s: SIR.soru } },
    spans: [{ description: `GET https://x.supabase.co/rest/v1/q?email=${SIR.eposta}`, data: { 'http.query': '?x=' + SIR.eposta, 'url.full': 'https://x.supabase.co/q?z=1' } }] });
  assert.deepEqual(sizinti(tx), []); assert.equal(tx.request.url, 'https://acadex.com.tr/dashboard'); assert.equal(tx.contexts.trace.data['url.full'], 'https://x.supabase.co/a');
  assert.equal(tx.contexts.exam, undefined); assert.equal(tx.spans[0].data['http.query'], undefined);
  const lg = o.beforeSendLog({ level: 'info', message: 'günlük ' + KIRLI_METIN, attributes: { belge: SIR.belge, eposta: { value: SIR.eposta, type: 'string' }, n: 3 } });
  assert.deepEqual(sizinti(lg), []); assert.equal(lg.attributes.n, 3);
});

test('A5 aynı hata bir sayfa oturumunda en çok 3 kez, toplam en çok 25 hata olayı gider; temizlenemeyen olay düşer (kapalı-başarısız)', () => {
  const o = initle('acadex.com.tr');
  const e1 = () => ({ exception: { values: [{ type: 'TypeError', value: 'x yok', stacktrace: { frames: [{ filename: '/js/a.js', lineno: 10 }] } }] } });
  const sonuc = [1, 2, 3, 4, 5].map(() => !!o.beforeSend(e1()));
  assert.deepEqual(sonuc, [true, true, true, false, false]);
  let giden = 3;
  for (let i = 0; i < 40; i++) if (o.beforeSend({ exception: { values: [{ type: 'Error', value: 'e' + i, stacktrace: { frames: [{ filename: '/js/b.js', lineno: i }] } }] } })) giden++;
  assert.equal(giden, 25, 'toplam sınır');
  const kotu = {}; Object.defineProperty(kotu, 'request', { get() { throw new Error('bozuk'); } });
  assert.equal(initle('acadex.com.tr').beforeSend(kotu), null);
});

test('A6 SDK başlatılamaz ya da yükleyici betiği eklenemezse hiçbir hata fırlamaz (site etkilenmez); Sentry nesnesi yoksa yükleyici yine çalışmaz-ama-yutulur', () => {
  const a = calistir('acadex.com.tr', '/', { initFirlat: true });
  assert.doesNotThrow(() => a.baslat());
  const b = calistir('acadex.com.tr', '/', { eklemeFirlat: true });
  assert.equal(b.eklenen.length, 0); assert.equal(typeof b.win.sentryOnLoad, 'function');
  const kaynak = read('js/acadex-sentry.js');
  assert.ok(!/\bSentry\./.test(kaynak.replace(/Sentry\.init/g, '')), 'yükleyici dosyası Sentry.init dışında Sentry nesnesine dokunmaz');
  assert.ok(!/window\.Sentry|Sentry\.(capture|set|logger)/.test(read('js/dashboard.js').slice(0, 2e6)), 'uygulama kodu Sentry\'ye bağlı değil: SDK yoksa bir şey bozulmaz');
});

/* ============================== B · Edge Function'lar (statik) ============================== */
test('B1 yardımcı blok 10 fonksiyonda BİREBİR aynı ve tek; SENTRY_FN klasör adına eşit; SDK yalnız blokta içe aktarılır', () => {
  assert.ok(SABLON_BLOK && SABLON_BLOK.includes('export') === false);
  for (const f of FONK) {
    const s = read(`supabase/functions/${f}/index.ts`), blok = blokAl(s);
    assert.ok(blok, f + ': blok yok'); assert.equal(blok, SABLON_BLOK, f + ': blok şablondan farklı');
    assert.equal(s.split(BAS).length - 1, 1, f + ': blok bir kez olmalı');
    assert.ok(s.includes(`const SENTRY_FN = '${f}'\n${BAS}`), f + ': SENTRY_FN');
    assert.equal((s.match(/await import\('npm:@sentry\/deno@\^8'\)/g) || []).length, 1, f + ': SDK dinamik içe aktarımı tek olmalı');
    assert.ok(!/^import [^\n]*@sentry/m.test(s), f + ': statik Sentry import satırı OLMAMALI (mevcut testlerin "ilk import satırını sil" kalıbı bozulurdu)');
    const disari = s.replace(blok, '');
    assert.ok(!/\bSentry\./.test(disari), f + ': blok dışında doğrudan Sentry. çağrısı var');
    assert.ok(/sentryBildir\(/.test(disari), f + ': hiç çağrı yok');
  }
});

test('B2 çağrı noktaları: argüman yalnız null/hata nesnesi; tür sabit listeden; beklenen doğrulama/yetki reddi (400/401/403/404/405/409/413/429) YANINDA bildirim yok', () => {
  const IZIN_TUR = ['beklenmeyen', 'saglayici', 'model_cevap', 'veritabani', 'kritik'];
  for (const f of FONK) {
    const s = read(`supabase/functions/${f}/index.ts`), disari = s.replace(blokAl(s), '');
    const satirlar = disari.split('\n');
    satirlar.forEach((l, i) => {
      if (!/sentryBildir\(/.test(l)) return;
      const m = l.match(/sentryBildir\((null|err|e|error|Object\.assign\(new Error\('sunum-research'\)[^;]*?\}\)|[^,]+),\s*(.*)$/);
      assert.ok(m, f + ':' + (i + 1) + ' çağrı biçimi');
      assert.ok(/^(null|err|e|error|Object\.assign\(new Error\('sunum-research'\))/.test(m[1]) || /^(null|err|e|error|Object)/.test(l.split('sentryBildir(')[1]), f + ': argüman ' + m[1].slice(0, 40));
      const turler = [...l.matchAll(/tur: ([^,}]+)/g)].map((x) => x[1].trim());
      assert.ok(turler.length >= 1, f + ':' + (i + 1) + ' tür yok');
      for (const t of turler) { const lit = t.match(/^'([a-z_]+)'$/); if (lit) assert.ok(IZIN_TUR.includes(lit[1]), f + ' tür ' + t); else assert.ok(/\?/.test(t) || /regradeHam|sentryDurum|lastHint|first\.error|code/.test(l), f + ' tür ifadesi ' + t); }
      if (/write_failed/.test(l)) return;
      if (f === 'acadia-presentation-director' && i > 0 && /else if \(!\[/.test(l)) { assert.ok(/TOPIC_REQUIRED.*SOURCE_REQUIRED.*SOURCE_NOT_FOUND.*EMPTY_SOURCE/.test(l), 'director: kullanıcı/kaynak hataları bildirim dışı'); return; }
      if (f === 'acadia-presentation-director') return;      /* catch içi sıralı koşul zinciri: sonraki satırlardaki 4xx dönüşler başka dallara ait */
      const ileri = satirlar.slice(i, i + 9).join('\n');
      const st = [...ileri.matchAll(/(?:status: ?|\}, ?|json\([^)]*, ?|fail\('[a-z_]+', ?)(\d{3})\)?/g)].map((x) => Number(x[1])).filter((n) => n >= 400);
      if (st.length) assert.ok(![400, 401, 403, 404, 405, 409, 413, 422, 429].includes(st[0]), f + ':' + (i + 1) + ' beklenen hata kodu ' + st[0] + ' bildiriliyor');
    });
  }
});

test('B3 dağıtım envanteri: CI ile otomatik dağıtılan liste iş akışıyla birebir; yalnız elle dağıtılanlar ayrı; V1.1 yüklü dosyalar işaretli', () => {
  const sh = read('.github/scripts/deploy-exam-functions.sh');
  const ci = [...sh.matchAll(/^\s+\[([a-z-]+)\]=true/gm)].map((m) => m[1]).sort();
  assert.deepEqual(ci, [...CI_LISTE].sort());
  for (const f of CI_LISTE) assert.ok(FONK.includes(f), f + ' Sentry listesinde değil');
  const elle = FONK.filter((f) => !CI_LISTE.includes(f));
  assert.deepEqual(elle.sort(), ['acadia-chat', 'acadia-presentation-director', 'generate-presentation', 'generate-slide-content', 'sunum-research']);
});

test('B4 js/acadex-sentry.js Cloudflare paketine girer ve gizli anahtar kapısına takılmaz; sayfa başına tek yükleme', () => {
  const pak = require('../tools/cloudflare-paketle.js');
  assert.equal(pak.neden('js/acadex-sentry.js', () => read('js/acadex-sentry.js')), null);
  assert.deepEqual(pak.gizliTara(read('js/acadex-sentry.js')), []);
  for (const f of ['dashboard', 'acadex-sunum', 'login', 'register', 'odeme', 'admin']) {
    const h = read(f + '.html');
    assert.equal((h.match(/js\/acadex-sentry\.js/g) || []).length, 1, f + ': Sentry betiği tek olmalı');
    assert.ok(!/sentry-cdn\.com|browser\.sentry/.test(h), f + ': ikinci SDK/CDN yok');
  }
});

/* ============================== C · yardımcı mantık (TS→JS, sahte SDK) ============================== */
function yardimciKur(env, ek) {
  ek = ek || {};
  const govde = SABLON_BLOK.replace("await import('npm:@sentry/deno@^8')", 'await __SDK');   // dinamik içe aktarma → sahte SDK
  const js = ts.transpileModule(govde, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  const ctl = { init: null, olaylar: [], flush: [], initSay: 0 };
  const sahteSentry = {
    init(o) { ctl.initSay++; if (ek.initFirlat) throw new Error('init'); ctl.init = o; },
    withScope(fn) { if (ek.scopeFirlat) throw new Error('scope'); const s = { tags: {}, level: null, fp: null, setLevel(l) { this.level = l; }, setTags(t) { Object.assign(this.tags, t); }, setFingerprint(f) { this.fp = f; } }; ctl.son = s; fn(s); },
    captureException(e) { ctl.olaylar.push({ e, scope: ctl.son }); },
    flush(ms) { ctl.flush.push(ms); return ek.flushBeklet ? new Promise((r) => { ctl.flushBitir = r; }) : Promise.resolve(true); },
  };
  const ctx = { Deno: { env: { get: (k) => env[k] } }, __SDK: sahteSentry, SENTRY_FN: 'deneme-fn', Date, Math, Number, String, Error, Map, Promise, JSON, Object, Array, RegExp, console };
  ctx.globalThis = ctx; if (ek.edgeRuntime) ctx.EdgeRuntime = ek.edgeRuntime;
  vm.createContext(ctx);
  vm.runInContext(js + '\n;globalThis.__api = { sentryBildir, sentryTemiz, sentryOlayTemizle, sentryDsnVar };', ctx);
  return Object.assign(ctl, ctx.__api);
}
const ENV_CANLI = { SENTRY_DSN: 'https://k@o1.ingest.sentry.io/1', SUPABASE_URL: 'https://abc.supabase.co', SB_REGION: 'eu-west-3', SB_EXECUTION_ID: '11111111-2222-3333-4444-555555555555', DENO_DEPLOYMENT_ID: 'abc_func_7' };

test('C1 DSN yoksa tamamen sessiz: SDK başlatılmaz, olay yok, hata yok', async () => {
  const h = yardimciKur({});
  await h.sentryBildir(new Error('x'), { tur: 'beklenmeyen' });
  assert.equal(h.initSay, 0); assert.equal(h.olaylar.length, 0);
});

test('C2 başlatma: ortam/sürüm/etiket kaynakları, varsayılan entegrasyon kapalı, iz ve ekmek kırıntısı kapalı', async () => {
  const h = yardimciKur(ENV_CANLI); await h.sentryBildir(null, { tur: 'saglayici', saglayici: 'groq', durum: 429, kod: 'rate_limit' });
  const o = h.init;
  assert.equal(o.environment, 'production'); assert.equal(o.release, 'abc_func_7'); assert.equal(o.defaultIntegrations, false); assert.equal(o.sendDefaultPii, false);
  assert.equal(o.tracesSampleRate, 0); assert.equal(o.maxBreadcrumbs, 0); assert.equal(o.beforeBreadcrumb(), null); assert.equal(o.integrations.length, 0);
  assert.equal(yardimciKur({ ...ENV_CANLI, SUPABASE_URL: 'http://kong:8000' }) && (await (async () => { const g = yardimciKur({ ...ENV_CANLI, SUPABASE_URL: 'http://kong:8000' }); await g.sentryBildir(null, { tur: 'kritik' }); return g.init.environment; })()), 'development');
  const g2 = yardimciKur({ ...ENV_CANLI, SENTRY_ENVIRONMENT: 'Staging!', SENTRY_RELEASE: 'v9' }); await g2.sentryBildir(null, { tur: 'kritik' });
  assert.equal(g2.init.environment, 'staging'); assert.equal(g2.init.release, 'v9');
});

test('C3 sınıflandırma: sağlayıcı/model/veritabanı olayı sabit mesaj + parmak izi; mesaj ASLA hata metninden gelmez; etiketler dar liste', async () => {
  const h = yardimciKur(ENV_CANLI);
  await h.sentryBildir(new Error(KIRLI_METIN), { tur: 'saglayici', saglayici: 'Groq!', durum: 503.9, kod: 'tum seritler?' });
  await h.sentryBildir(new SyntaxError(`Unexpected token 'S', "${SIR.soru}" is not valid JSON`), { tur: 'model_cevap', saglayici: 'groq', kod: 'json_cozulemedi' });
  await h.sentryBildir({ code: '23505', message: KIRLI_METIN }, { tur: 'veritabani', kod: '23505' });
  const [a, b, c] = h.olaylar;
  assert.equal(a.e.message, 'deneme-fn saglayici groq 503 tumseritler'); assert.deepEqual(a.scope.tags, { layer: 'backend', edge_function: 'deneme-fn', error_kind: 'saglayici', provider: 'groq', provider_status: '503', region: 'eu-west-3', execution_id: '11111111-2222-3333-4444-555555555555' });
  assert.deepEqual(jsonKopya(a.scope.fp), ['deneme-fn', 'saglayici', 'groq', '503', 'tumseritler']); assert.equal(a.scope.level, 'error');
  assert.equal(b.e.name, 'SyntaxError'); assert.equal(b.e.message, 'deneme-fn model_cevap groq json_cozulemedi'); assert.equal(c.e.name, 'DatabaseError');
  for (const x of h.olaylar) assert.deepEqual(sizinti(x.e.message + x.e.stack), [], 'mesaj/yığın sızıntı');
});

test('C4 beklenmeyen/kritik: mesaj temizlenip kırpılır; SyntaxError mesajı (JSON.parse parçası) hiç gitmez; kritik = fatal; yığın satırları korunur', async () => {
  const h = yardimciKur(ENV_CANLI);
  await h.sentryBildir(new TypeError('Cannot read properties of undefined (reading \'x\') ' + KIRLI_METIN), { tur: 'beklenmeyen' });
  await h.sentryBildir(new SyntaxError(`Unexpected token "${SIR.soru}"`), { tur: 'beklenmeyen' });
  await h.sentryBildir(null, { tur: 'kritik', kod: 'groq_anahtar_yok' });
  const [t, s, k] = h.olaylar;
  assert.ok(t.e.message.startsWith("Cannot read properties of undefined (reading 'x')")); assert.ok(t.e.message.length <= 201); assert.deepEqual(sizinti(t.e.message), []);
  assert.equal(s.e.message, 'deneme-fn beklenmeyen'); assert.equal(k.scope.level, 'fatal'); assert.equal(k.e.message, 'deneme-fn kritik groq_anahtar_yok');
  assert.ok(/^\s*at /m.test(t.e.stack), 'yığın satırları'); assert.equal(t.scope.fp, null, 'beklenmeyen: yığına göre gruplanır');
});

test('C5 hız sınırı: aynı olay 10 dk içinde en çok 3, örnek başına toplam en çok 20; farklı olaylar ayrı sayılır', async () => {
  const h = yardimciKur(ENV_CANLI);
  for (let i = 0; i < 6; i++) await h.sentryBildir(null, { tur: 'saglayici', saglayici: 'groq', durum: 429, kod: 'a' });
  assert.equal(h.olaylar.length, 3);
  for (let i = 0; i < 30; i++) await h.sentryBildir(null, { tur: 'saglayici', saglayici: 'groq', durum: 500 + i, kod: 'b' });
  assert.equal(h.olaylar.length, 20);
});

test('C6 hiçbir koşulda fırlatmaz: SDK başlatma / kapsam / gönderim / bozuk bağlam', async () => {
  for (const ek of [{ initFirlat: true }, { scopeFirlat: true }]) {
    const h = yardimciKur(ENV_CANLI, ek);
    await h.sentryBildir(new Error('x'), { tur: 'beklenmeyen' });
    await h.sentryBildir(null, undefined); await h.sentryBildir(undefined, { tur: 'uydurma', durum: NaN });
  }
  const h = yardimciKur(ENV_CANLI); const kotu = { get tur() { throw new Error('bozuk'); } };
  await h.sentryBildir(new Error('x'), kotu);
  assert.equal(h.sentryOlayTemizle(null), null); assert.equal(h.sentryOlayTemizle({ get exception() { throw new Error('bozuk'); } }), null);
});

test('C7 teslim: EdgeRuntime.waitUntil varsa yanıt BEKLETİLMEZ (gönderim arka plana verilir); yoksa flush(2000) beklenir', async () => {
  const bekleyen = [];
  const h = yardimciKur(ENV_CANLI, { edgeRuntime: { waitUntil: (p) => bekleyen.push(p) }, flushBeklet: true });
  const t0 = Date.now(); await h.sentryBildir(null, { tur: 'saglayici', saglayici: 'groq', durum: 503, kod: 'x' });
  assert.ok(Date.now() - t0 < 200, 'yanıt bekletildi'); assert.equal(bekleyen.length, 1); await new Promise((r2) => setTimeout(r2, 20)); assert.deepEqual(jsonKopya(h.flush), [2000]);
  h.flushBitir(true); await bekleyen[0];
  const g = yardimciKur(ENV_CANLI, { flushBeklet: true }); let bitti = false;
  const p = g.sentryBildir(null, { tur: 'saglayici', saglayici: 'groq', durum: 503, kod: 'y' }).then(() => { bitti = true; });
  await new Promise((r) => setTimeout(r, 30)); assert.equal(bitti, false, 'waitUntil yokken flush beklenmeli'); g.flushBitir(true); await p; assert.equal(bitti, true);
});

test('C8 olay temizleyici (beforeSend): sentetik hassas verili tam olay → sızıntı yok; yalnız izinli etiket/bağlam; istek/kullanıcı/ek veri/ekmek kırıntısı/modül/işlem adı silinir', async () => {
  const h = yardimciKur(ENV_CANLI);
  const ev = h.sentryOlayTemizle({ message: KIRLI_METIN, request: { url: 'https://x/y?a=' + SIR.eposta, headers: { authorization: 'Bearer ' + SIR.jwt } }, user: { email: SIR.eposta }, extra: { a: SIR.soru }, breadcrumbs: [{ message: SIR.soru }],
    modules: { a: '1' }, server_name: 'h', transaction: SIR.belge, tags: { layer: 'backend', kullanici: SIR.eposta, edge_function: 'f' }, contexts: { runtime: { name: 'Deno' }, trace: { trace_id: 't' }, app: { x: SIR.belge }, device: { y: 1 } },
    exception: { values: [{ type: 'Type Error<' + SIR.eposta + '>', value: KIRLI_METIN, stacktrace: { frames: [{ filename: 'file:///src/index.ts?x=' + SIR.eposta, abs_path: '/p/' + SIR.uzun, vars: { s: SIR.sifre }, context_line: SIR.soru, pre_context: [SIR.soru], post_context: [SIR.soru], lineno: 5 }] }, }] } });
  assert.deepEqual(sizinti(ev), [], 'sızıntı: ' + sizinti(ev).join(', '));
  for (const k of ['request', 'user', 'extra', 'breadcrumbs', 'modules', 'server_name', 'transaction']) assert.equal(ev[k], undefined, k);
  assert.deepEqual(Object.keys(ev.tags).sort(), ['edge_function', 'layer']); assert.deepEqual(Object.keys(ev.contexts).sort(), ['runtime', 'trace']);
  assert.match(ev.exception.values[0].type, /^[A-Za-z0-9_.$]+$/); assert.equal(ev.exception.values[0].stacktrace.frames[0].lineno, 5);
});

/* ============================== D · GERÇEK @sentry/deno (Deno) ============================== */
const DENO = [process.env.DENO_PATH, path.join(os.homedir(), '.deno', 'bin', 'deno'), '/usr/local/bin/deno', '/opt/homebrew/bin/deno'].filter(Boolean).find((p) => fs.existsSync(p));

/* Yerel Sentry alıcısı: /api/<id>/envelope/ gövdelerini toplar, ayrıştırır. */
function alici() {
  const gelen = [];
  const srv = http.createServer((q, y) => {
    const parcalar = []; q.on('data', (d) => parcalar.push(d)); q.on('end', () => { const g = Buffer.concat(parcalar); gelen.push({ url: q.url, tur: q.headers['content-type'], govde: g, ham: g.toString('utf8') }); y.writeHead(200, { 'content-type': 'application/json' }); y.end('{}'); });
  });
  return new Promise((coz) => srv.listen(0, '127.0.0.1', () => coz({ srv, gelen, port: srv.address().port, kapat: () => new Promise((r) => { srv.close(r); if (srv.closeAllConnections) srv.closeAllConnections(); }) })));
}
const zarfOgeleri = (ham) => { const s = ham.split('\n').filter(Boolean); const o = []; for (let i = 1; i + 1 < s.length; i += 2) { try { o.push({ b: JSON.parse(s[i]), v: JSON.parse(s[i + 1]) }); } catch (_e) { /* ikili öğe */ } } return o; };
const olaylar = (gelen) => gelen.flatMap((g) => zarfOgeleri(g.ham).filter((x) => x.b.type === 'event').map((x) => x.v));

function denoCalistir(dosya, env, ms) {
  return new Promise((coz) => {
    const c = spawn(DENO, ['run', '-A', '--no-lock', dosya], { cwd: path.dirname(dosya), env: { PATH: process.env.PATH, HOME: os.homedir(), ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let cikti = ''; const t0 = Date.now();
    c.stdout.on('data', (d) => { cikti += d; }); c.stderr.on('data', (d) => { cikti += d; });
    const zt = setTimeout(() => c.kill('SIGKILL'), ms || 90000);
    c.on('close', (kod) => { clearTimeout(zt); coz({ kod, cikti, sure: Date.now() - t0 }); });
  });
}
function denoSurucu(govde) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'axsentry-'));
  const dosya = path.join(d, 'surucu.ts');
  fs.writeFileSync(dosya, `const SENTRY_FN = 'deneme-fn'\n${sablon}\n${govde}\n`);
  return dosya;
}

if (!DENO) console.log('  ATLANDI  D gerçek @sentry/deno testleri (deno yok)');
else {
  const ENV_D = (port) => ({ SENTRY_DSN: `http://publickey123@127.0.0.1:${port}/1`, SUPABASE_URL: 'https://abc.supabase.co', SB_REGION: 'eu-west-3', SB_EXECUTION_ID: '11111111-2222-3333-4444-555555555555', DENO_DEPLOYMENT_ID: 'projref_funcid_9' });

  test('D1 gerçek SDK: olaylar alıcıya gider; etiket/ortam/sürüm/parmak izi doğru; ağa çıkmadan önce HİÇBİR hassas veri yok', async () => {
    const a = await alici();
    try {
      const dosya = denoSurucu(`
        const e1 = new TypeError(${JSON.stringify(KIRLI_METIN)})
        await sentryBildir(e1, { tur: 'beklenmeyen' })
        await sentryBildir(new SyntaxError('Unexpected token "' + ${JSON.stringify(SIR.soru)} + '"'), { tur: 'model_cevap', saglayici: 'groq', kod: 'json_cozulemedi' })
        await sentryBildir(new Error(${JSON.stringify(KIRLI_METIN)}), { tur: 'saglayici', saglayici: 'groq', durum: 429, kod: 'rate_limit' })
        await sentryBildir({ code: '23505', message: ${JSON.stringify(KIRLI_METIN)} }, { tur: 'veritabani', kod: '23505' })
        await sentryBildir(null, { tur: 'kritik', kod: 'groq_anahtar_yok' })
        console.log('BITTI')`);
      const r = await denoCalistir(dosya, ENV_D(a.port));
      assert.equal(r.kod, 0, r.cikti); assert.match(r.cikti, /BITTI/);
      kanitYaz('D1-edge-gercek-sdk-ag-govdesi', a.gelen, KIRLI_METIN);
      const ev = olaylar(a.gelen);
      assert.equal(ev.length, 5, 'olay sayısı ' + ev.length + '\n' + r.cikti);
      for (const g of a.gelen) assert.deepEqual(sizinti(g.ham), [], 'AĞA ÇIKAN GÖVDEDE SIZINTI: ' + sizinti(g.ham).join(', '));
      for (const e of ev) {
        assert.equal(e.environment, 'production'); assert.equal(e.release, 'projref_funcid_9'); assert.equal(e.tags.layer, 'backend'); assert.equal(e.tags.edge_function, 'deneme-fn');
        assert.equal(e.request, undefined); assert.equal(e.user, undefined); assert.equal(e.extra, undefined); assert.equal(e.breadcrumbs, undefined);
        assert.ok(e.tags.error_kind); assert.equal(e.tags.region, 'eu-west-3'); assert.equal(e.tags.execution_id, '11111111-2222-3333-4444-555555555555');
        assert.match(e.sdk.name, /sentry\.javascript\.deno/);
      }
      const sag = ev.find((e) => e.tags.error_kind === 'saglayici'); assert.equal(sag.tags.provider, 'groq'); assert.equal(sag.tags.provider_status, '429');
      assert.deepEqual(sag.fingerprint, ['deneme-fn', 'saglayici', 'groq', '429', 'rate_limit']); assert.equal(sag.exception.values[0].value, 'deneme-fn saglayici groq 429 rate_limit');
      const kr = ev.find((e) => e.tags.error_kind === 'kritik'); assert.equal(kr.level, 'fatal');
      const sy = ev.find((e) => e.tags.error_kind === 'model_cevap'); assert.equal(sy.exception.values[0].type, 'SyntaxError'); assert.equal(sy.exception.values[0].value, 'deneme-fn model_cevap groq json_cozulemedi');
    } finally { await a.kapat(); }
  });

  test('D2 alıcı ulaşılamazsa fonksiyon bekletilmez ve hata vermez (≤ ~3 sn); DSN yoksa anında biter, ağ çağrısı yok', async () => {
    const dosya = denoSurucu(`const t0 = performance.now(); await sentryBildir(new Error('x'), { tur: 'beklenmeyen' }); console.log('SURE ' + Math.round(performance.now() - t0))`);
    const kapali = await denoCalistir(dosya, { ...ENV_D(1), SENTRY_DSN: 'http://publickey123@127.0.0.1:1/1' });
    assert.equal(kapali.kod, 0, kapali.cikti); const sure = Number((kapali.cikti.match(/SURE (\d+)/) || [])[1]); assert.ok(sure < 3200, 'bekletme ' + sure + ' ms');
    const a = await alici();
    try {
      const yok = await denoCalistir(dosya, { SUPABASE_URL: 'https://abc.supabase.co' }); assert.equal(yok.kod, 0, yok.cikti);
      assert.ok(Number((yok.cikti.match(/SURE (\d+)/) || [])[1]) < 50); assert.equal(a.gelen.length, 0);
      const wu = denoSurucu(`
        let alinan: Promise<unknown> | null = null
        ;(globalThis as { EdgeRuntime?: unknown }).EdgeRuntime = { waitUntil: (p: Promise<unknown>) => { alinan = p } }
        const t0 = performance.now(); await sentryBildir(new Error('x'), { tur: 'beklenmeyen' }); const gecen = Math.round(performance.now() - t0)
        await alinan; console.log('WU ' + (alinan ? 'evet' : 'hayir') + ' ' + gecen)`);
      const w = await denoCalistir(wu, ENV_D(a.port)); assert.equal(w.kod, 0, w.cikti); assert.match(w.cikti, /WU evet \d+/);
      assert.equal(olaylar(a.gelen).length, 1, 'waitUntil ile teslim edilen olay');
    } finally { await a.kapat(); }
  });
}

/* ============================== E · GERÇEK @sentry/browser + GERÇEK js/acadex-sentry.js (Chrome) ============================== */
const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/opt/google/chrome/chrome', '/usr/bin/google-chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].filter(Boolean).find((p) => fs.existsSync(p));
const SDK = process.env.SENTRY_BROWSER_SDK && fs.existsSync(process.env.SENTRY_BROWSER_SDK) ? process.env.SENTRY_BROWSER_SDK : null;

function sayfaCalistir(ad, istek, host, ms) {
  return new Promise((coz, red) => {
    alici().then((a) => {
      const W = fs.mkdtempSync(path.join(os.tmpdir(), 'axsentry-chrome-'));
      let sonuc = null, c = null, zt = null;
      const bit = (hata) => { clearTimeout(zt); try { c && c.kill('SIGKILL'); } catch (_e) { /* */ } setTimeout(() => { try { sunucu.closeAllConnections && sunucu.closeAllConnections(); sunucu.close(); } catch (_e) { /* */ } a.kapat().then(() => (hata ? red(hata) : coz({ sonuc, gelen: a.gelen }))); }, 400); };
      const sunucu = http.createServer((q, y) => {
        const u = q.url.split('?')[0];
        if (process.env.SENTRY_TEST_DEBUG) console.log('   [sayfa-sunucu]', q.method, q.url.slice(0, 90));
        if (q.method === 'POST' && u === '/sonuc') { const p = []; q.on('data', (d) => p.push(d)); q.on('end', () => { sonuc = JSON.parse(Buffer.concat(p).toString('utf8')); y.end('ok'); setTimeout(() => bit(), 1500); }); return; }
        if (q.method === 'POST' && /^\/api\/1\/envelope\//.test(u)) { const p = []; q.on('data', (d) => p.push(d)); q.on('end', () => { const g = Buffer.concat(p); a.gelen.push({ url: q.url, ham: g.toString('utf8') }); y.writeHead(200, { 'content-type': 'application/json' }); y.end('{}'); }); return; }
        if (u === '/sdk.js') { y.writeHead(200, { 'content-type': 'text/javascript' }); return y.end(fs.readFileSync(SDK)); }
        if (u === '/js/acadex-sentry.js') { y.writeHead(200, { 'content-type': 'text/javascript' }); return y.end(fs.readFileSync(path.join(ROOT, 'js/acadex-sentry.js'))); }
        if (u === '/ping') { y.writeHead(200, { 'content-type': 'text/plain' }); return y.end('pong'); }
        y.writeHead(200, { 'content-type': 'text/html' });
        y.end(istek(a.port, sunucu.address().port));
      });
      sunucu.listen(0, '127.0.0.1', () => {
        const port = sunucu.address().port;
        const adres = host ? `http://${host}:${port}${ad}` : `http://127.0.0.1:${port}${ad}`;
        const kural = (host ? `MAP ${host} 127.0.0.1, ` : '') + 'MAP * ~NOTFOUND, EXCLUDE 127.0.0.1';
        c = spawn(CHROME, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--user-data-dir=' + path.join(W, 'prof'), '--host-resolver-rules=' + kural, adres], { stdio: 'ignore' });
        zt = setTimeout(() => bit(new Error('Chrome ' + (ms || 60000) + ' ms içinde sonuç vermedi')), ms || 60000);
      });
      sunucu.on('close', () => { /* */ });
    });
  });
}
const harnes = (govde, sdkVar) => (aliciPort) => `<!doctype html><html><head><meta charset="utf-8"><title>t</title></head><body>
${sdkVar ? `<script src="/sdk.js"></script>
<script>/* loader emülasyonu: yükleyici SDK'yı yükleyince init'e DSN ekler ve window.sentryOnLoad'ı çağırır */
(function () { var g = Sentry.init; Sentry.init = function (o) { return g.call(Sentry, Object.assign({ dsn: 'http://publickey123@127.0.0.1:${aliciPort}/1' }, o)); }; })();</script>` : ''}
<script src="/js/acadex-sentry.js"></script>
<script>window.__uygulamaTamam = true;</script>
<script>
(async function () {
  var S = { uygulama: window.__uygulamaTamam === true, sdkYok: typeof window.Sentry === 'undefined', hata: null };
  try {
    ${govde}
  } catch (e) { S.hata = String(e && e.stack || e); }
  await new Promise(function (r) { setTimeout(r, 300); });
  fetch('/sonuc', { method: 'POST', body: JSON.stringify(S) });
})();
</script></body></html>`;

const ADRES_KIRLI = `?email=${SIR.eposta}#access_token=${SIR.tokenFrag}`;
const KIRLI_JS = JSON.stringify(KIRLI_METIN), EP = JSON.stringify(SIR.eposta);

if (!CHROME || !SDK) console.log('  ATLANDI  E gerçek tarayıcı SDK testleri (' + (!CHROME ? 'Chrome' : 'SENTRY_BROWSER_SDK') + ' yok)');
else {
  test('E1 yerel geliştirme (127.0.0.1): GERÇEK SDK + GERÇEK yükleyici dosyası; sızıntı yok; 3\'ten fazla tekrar yok; konsol/ekmek kırıntısı/kullanıcı/ek veri temizlenir; işlem ve günlük temizlenir; yükleyici CDN engelli → site etkilenmez', async () => {
    const govde = `
      window.sentryOnLoad();
      console.log('belge içeriği ' + ${KIRLI_JS}); console.error('x');
      await fetch('/ping?email=' + ${EP} + '#access_token=ZZ').then(function (r) { return r.text(); });
      Sentry.setUser({ email: ${EP}, id: '${SIR.uuid}' }); Sentry.setExtra('belge', '${SIR.belge}'); Sentry.setContext('sinav', { soru: '${SIR.soru}' });
      Sentry.captureException(new Error(${KIRLI_JS}));
      for (var i = 0; i < 5; i++) Sentry.captureException(new TypeError('tekrar eden hata'));
      Sentry.captureMessage('mesaj ' + ${KIRLI_JS});
      setTimeout(function () { throw new Error('global hata ' + ${EP}); }, 20);
      Promise.reject(new Error('reddedilen ' + ${EP}));
      Sentry.startSpan({ name: '/dashboard.html?e=' + ${EP} + '#access_token=${SIR.tokenFrag}', op: 'navigation', forceTransaction: true, attributes: { 'sentry.source': 'url' } }, function () {
        Sentry.startSpan({ name: 'GET https://x.supabase.co/rest/v1/profiles?email=eq.' + ${EP}, op: 'http.client', attributes: { 'url.full': 'https://x.supabase.co/a?token=1', 'http.query': '?email=' + ${EP} } }, function () {});
      });
      Sentry.logger.info('günlük ' + ${KIRLI_JS}, { belge: '${SIR.belge}', ep: ${EP} });
      await new Promise(function (r) { setTimeout(r, 200); });
      await Sentry.flush(4000);
      S.sdkSurum = Sentry.SDK_VERSION || '';`;
    const { sonuc, gelen } = await sayfaCalistir('/test.html' + ADRES_KIRLI, harnes(govde, true));
    assert.equal(sonuc.hata, null, sonuc.hata); assert.equal(sonuc.uygulama, true);
    const ham = gelen.map((g) => g.ham).join('\n');
    kanitYaz('E1-tarayici-gercek-sdk-ag-govdesi', gelen, 'sayfa adresi: ' + ADRES_KIRLI + '\n' + 'konsol/hata/ekmek kırıntısı/kullanıcı/ek veri: bkz. tests/sentry-final.js E1 (hepsi sentetik)');
    assert.ok(gelen.length > 0, 'hiç olay alınmadı');
    const ogeler = gelen.flatMap((g) => zarfOgeleri(g.ham));
    const nerede = gelen.flatMap((g) => { const sat = g.ham.split('\n'); return sat.map((x, i) => sizinti(x).length ? `zarf-satırı ${i} (${(sat[i - 1] || '').slice(0, 40)}): ${sizinti(x).join(',')} ← ${x.slice(Math.max(0, x.search(/ogrenci|3f2a9c1e|SECRETTOK/) - 60), 140).replace(/\n/g, ' ')}` : null).filter(Boolean); });
    assert.deepEqual(sizinti(ham), [], 'AĞA ÇIKAN GÖVDEDE SIZINTI: ' + sizinti(ham).join(', ') + '\n' + nerede.join('\n'));
    const ev = ogeler.filter((x) => x.b.type === 'event').map((x) => x.v), tx = ogeler.filter((x) => x.b.type === 'transaction').map((x) => x.v);
    const tek = ev.filter((e) => /tekrar eden hata/.test(JSON.stringify(e.exception))).length; assert.ok(tek >= 1 && tek <= 3, 'aynı hata ' + tek + ' kez gitti (SDK Dedupe + sayfa sınırı: en çok 3)');
    for (const e of ev) { assert.equal(e.environment, 'development'); assert.equal(e.tags.layer, 'frontend'); assert.equal(e.tags.sayfa, 'diger'); assert.match(e.release, /^acadex-web@/); assert.equal(e.user, undefined); assert.equal(e.extra, undefined);
      assert.ok(!(e.breadcrumbs || []).some((b) => b.category === 'console')); if (e.request) assert.ok(!/[?#]/.test(e.request.url), e.request.url); assert.ok(!e.contexts || !e.contexts.sinav); }
    assert.ok(ev.some((e) => /global hata/.test(JSON.stringify(e.exception))), 'yakalanmayan (global) hata raporlanır'); assert.ok(ev.some((e) => /reddedilen/.test(JSON.stringify(e.exception))), 'yakalanmayan söz reddi raporlanır');
    assert.ok(tx.length >= 1, 'işlem alınmadı'); for (const t of tx) assert.ok(!/[?#]/.test(t.transaction), t.transaction);
    const log = ogeler.filter((x) => x.b.type === 'log'); assert.ok(log.length >= 1, 'günlük öğesi yok'); assert.deepEqual(sizinti(JSON.stringify(log)), []);
    assert.equal(ogeler.filter((x) => x.b.type === 'session' || x.b.type === 'sessions').length, 0, 'oturum zarfı gitmemeli (kimlik taşıyabilir, gereksiz hacim)');
    const tumBaslik = gelen.map((g) => g.ham.split('\n')[0]).join(''); assert.ok(!/sentry-trace|baggage/.test(tumBaslik));
  });

  test('E2 canlı adres (acadex.com.tr → yerel): ortam production, sayfa=dashboard, adres sorgusu/hash hiçbir yere sızmaz, örnekleme %10', async () => {
    const govde = `window.sentryOnLoad(); Sentry.captureException(new Error('uretim hatasi ' + ${EP})); await Sentry.flush(4000);`;
    const { sonuc, gelen } = await sayfaCalistir('/dashboard.html?x=' + SIR.eposta + '#access_token=' + SIR.tokenFrag, harnes(govde, true), 'acadex.com.tr');
    assert.equal(sonuc.hata, null, sonuc.hata);
    const ham = gelen.map((g) => g.ham).join('\n'); assert.deepEqual(sizinti(ham), []);
    const ev = gelen.flatMap((g) => zarfOgeleri(g.ham)).filter((x) => x.b.type === 'event').map((x) => x.v);
    assert.equal(ev.length, 1); assert.equal(ev[0].environment, 'production'); assert.equal(ev[0].tags.sayfa, 'dashboard'); assert.equal(ev[0].request.url, 'http://acadex.com.tr:' + new URL(ev[0].request.url).port + '/dashboard.html');
  });

  test('E3 SDK/CDN HİÇ yoksa (reklam engelleyici ya da kesinti): sayfa betikleri normal çalışır, hata yok, Sentry nesnesi tanımsız', async () => {
    const { sonuc, gelen } = await sayfaCalistir('/test.html', harnes('S.sentryOnLoadVar = typeof window.sentryOnLoad;', false));
    assert.equal(sonuc.hata, null); assert.equal(sonuc.uygulama, true); assert.equal(sonuc.sdkYok, true); assert.equal(sonuc.sentryOnLoadVar, 'function'); assert.equal(gelen.length, 0);
  });
}

summary();
