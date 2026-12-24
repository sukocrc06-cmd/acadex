/* ==========================================================================
   tests/sentry-kurulum.js · 24.12.2026 Sentry hata izleme (tarayıcı: js/acadex-sentry.js)
     - yükleyici doğru anahtarla, async eklenir; Session Replay hiç açılmaz (öğrenci içeriği)
     - canlıda iz örnekleme %10, yerelde %100; sendDefaultPii kapalı
     - olay/ekmek/span adreslerinden hash (#access_token…, #inceleme=…) ve sorgu temizlenir
     - sayfalarda ilk betik olarak yüklenir; dashboard.html'de belirteç alan betikten SONRA (#65 değişmezi)
   Çalıştırma:  node tests/sentry-kurulum.js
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
const kaynak = read('js/acadex-sentry.js');

function calistir(hostname, protocol) {
  const eklenen = [];
  const win = {};
  const ctx = {
    window: win,
    location: { hostname, protocol: protocol || 'https:' },
    document: {
      head: { appendChild: (s) => eklenen.push(s) },
      createElement: () => ({})
    },
    Sentry: { init: (o) => { ctx.initOpts = o; } }
  };
  ctx.window = win; win.window = win;
  vm.createContext(ctx);
  vm.runInContext(kaynak, ctx);
  win.sentryOnLoad && vm.runInContext('window.sentryOnLoad()', Object.assign(ctx, { window: win }));
  return { ctx, win, eklenen };
}

test('A1 yükleyici frontend projesinin anahtarıyla, async ve crossorigin ile eklenir', () => {
  const r = calistir('acadex.com.tr');
  assert.equal(r.eklenen.length, 1);
  assert.equal(r.eklenen[0].src, 'https://js.sentry-cdn.com/ff380e82b60e10860043340db014e830.min.js');
  assert.equal(r.eklenen[0].async, true);
  assert.equal(r.eklenen[0].crossOrigin, 'anonymous');
  assert.equal(typeof r.win.sentryOnLoad, 'function');
});

test('A2 Session Replay yok; örnekleme canlıda %10, yerelde %100; kişisel veri kapalı', () => {
  const canli = calistir('acadex.com.tr').ctx.initOpts;
  const yerel = calistir('localhost').ctx.initOpts;
  for (const o of [canli, yerel]) {
    assert.ok(!('replaysSessionSampleRate' in o) && !('replaysOnErrorSampleRate' in o), 'Replay örneklemesi var');
    assert.ok(!(o.integrations && String(o.integrations).includes('eplay')), 'Replay entegrasyonu var');   // integrations artık süzgeç işlevi (BrowserSession kapalı): işlev metni Replay anmaz
    assert.equal(o.sendDefaultPii, false);
    assert.equal(o.enableLogs, true);
  }
  assert.equal(canli.environment, 'production'); assert.equal(canli.tracesSampleRate, 0.1);
  assert.equal(yerel.environment, 'development'); assert.equal(yerel.tracesSampleRate, 1.0);
  assert.equal(calistir('', 'file:').ctx.initOpts.environment, 'development');
});

test('A3 olay adresinden hash ve sorgu silinir (oturum belirteci, inceleme bağlantısı, e-posta süzgeci)', () => {
  const o = calistir('acadex.com.tr').ctx.initOpts;
  const ev = o.beforeSend({ request: { url: 'https://acadex.com.tr/dashboard#access_token=GIZLI&refresh_token=X', query_string: 'inceleme=GIZLI', cookies: 'a=b', headers: { Referer: 'https://acadex.com.tr/x?email=eq.a@b.c#inceleme=GIZLI' } } });
  assert.equal(ev.request.url, 'https://acadex.com.tr/dashboard');
  assert.equal(ev.request.query_string, undefined);
  assert.equal(ev.request.cookies, undefined);
  assert.equal(ev.request.headers.Referer, 'https://acadex.com.tr/x');
  assert.deepEqual(o.beforeSend({ message: 'istek yok' }), { message: 'istek yok' });
});

test('A4 ekmek kırıntısı ve span adreslerinden sorgu/hash silinir', () => {
  const o = calistir('acadex.com.tr').ctx.initOpts;
  const b = o.beforeBreadcrumb({ category: 'fetch', data: { url: 'https://x.supabase.co/rest/v1/profiles?email=eq.a@b.c', method: 'GET' } });
  assert.equal(b.data.url, 'https://x.supabase.co/rest/v1/profiles');
  const n = o.beforeBreadcrumb({ category: 'navigation', data: { from: '/a#x', to: '/b?token=1' } });
  assert.equal(n.data.from, '/a'); assert.equal(n.data.to, '/b');
  const s = o.beforeSendSpan({ name: 'GET https://x.supabase.co/rest/v1/profiles?email=eq.a@b.c', attributes: { 'http.query': '?email=eq.a@b.c', 'url.fragment': '#x', 'url.full': 'https://x.supabase.co/a?b=1', 'http.method': 'GET' } });
  assert.equal(s.name, 'GET https://x.supabase.co/rest/v1/profiles');
  assert.deepEqual(Object.keys(s.attributes).sort(), ['http.method', 'url.full']);
  assert.equal(s.attributes['url.full'], 'https://x.supabase.co/a');
});

test('B1 çekirdek sayfalara ilk betik olarak eklenmiş; dashboard.html belirteç betiğinden SONRA, ikinci betik', () => {
  for (const f of ['acadex-sunum.html', 'login.html', 'register.html', 'odeme.html', 'admin.html']) {
    const h = read(f), bas = h.slice(0, h.indexOf('</head>'));
    assert.ok(bas.includes('<script src="js/acadex-sentry.js"></script>'), f + ' Sentry yok');
    assert.equal(bas.indexOf('<script'), bas.indexOf('<script src="js/acadex-sentry.js"></script>'), f + ': Sentry ilk betik değil');
  }
  const d = read('dashboard.html'), bas = d.slice(0, d.indexOf('</head>'));
  const ilk = bas.indexOf('<script'), ikinci = bas.indexOf('<script', ilk + 1);
  assert.ok(bas.indexOf('window.axIncelemeParca = function') > ilk && bas.indexOf('window.axIncelemeParca = function') < ikinci, 'belirteç betiği ilk değil');
  assert.equal(ikinci, bas.indexOf('<script src="js/acadex-sentry.js"></script>'), 'dashboard: Sentry ikinci betik değil');
});

test('B2 dosya Cloudflare paketine girer: Node betiği sayılmaz (process.env / require yok)', () => {
  assert.ok(!/process\.env|require\(|child_process/.test(kaynak));
  assert.ok(!/ingest\.us\.sentry\.io|[0-9a-f]{32}:[0-9a-f]{32}/.test(kaynak), 'DSN gizli kısmı ya da tam DSN dosyaya girmemeli');
});

summary();
