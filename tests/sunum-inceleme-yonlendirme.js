/* ==========================================================================
   ACADEX SUNUM — İNCELEME BAĞLANTISI DOĞRUDAN İNİŞ (#62, #61 bulgusu B1)
   (tests/sunum-inceleme-yonlendirme.js)

   NEDEN VAR (28.11.2026): /dashboard?inceleme=… bağlantısı panonun ana
   sayfasına düşüyordu; inceleme penceresi ancak kullanıcı elle Acadex Sunum'a
   geçince açılıyordu. ibBoot yalnız boot() içinden çağrılır, boot() da görünüm
   açılınca (loadAcadexSunum) çalışır; pano ?inceleme='yi tanımıyordu.
     - dashboard.js: ?inceleme= varsa ilk görünüm 'acadexsunum' (#sekme'den sonra, en son).
     - dashboard.html axGirisAdresi + auth.js sonraHedef: oturumsuz gelen geçerli
       biçimli belirteç girişe adresle değil, sekmenin sessionStorage'ıyla taşınır;
       girişten sonra bir kez okunup silinir, panelin inceleme adresine dönülür.
     - ibBoot, RPC, RLS değişmedi (belirteç istekten önce adresten silinir).

   B bölümü gerçek dashboard.html + dashboard.js + acadex-ink.js + login.html +
   auth.js'i yerel sunucuda, her senaryo için AYRI ve boş Chrome profiliyle açar.
   Supabase istemcisi sahtedir (canlıya istek yok); yerel olmayan bütün istekler
   engellenir ve kayda geçer. Chrome yoksa B ATLANDI (geçti sayılmaz).

   Çalıştırma:  node tests/sunum-inceleme-yonlendirme.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), http = require('node:http'), cp = require('node:child_process'), vm = require('node:vm');
const { makeRunner } = require('./_ts-extract.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const dash = read('js/dashboard.js'), auth = read('js/auth.js'), html = read('dashboard.html'), ink = read('js/acadex-ink.js');
const { test, summary } = makeRunner();

/* ---------------- A: kaynak ---------------- */
test('A1 pano: ?inceleme= ilk görünümü acadexsunum yapar; #sekme ve derin bağlantılardan sonra (en son) gelir', () => {
  const i = dash.indexOf("if (deepLinkParams.get('inceleme') || (window.axIncelemeParca && window.axIncelemeParca())) currentActiveTab = 'acadexsunum';");
  assert.ok(i > 0, 'inceleme derin bağlantısı yok');
  assert.ok(i > dash.indexOf('if (hashView) currentActiveTab = hashView;'), '#sekme sonra gelirse inceleme ezilir');
  assert.ok(i < dash.indexOf('switchDashboardView(currentActiveTab);\n    axNavInstall(currentActiveTab);'), 'görünüm açılmadan önce');
});
test('A2 ibBoot: tek sefer (ibBaslatildi), belirteç RPC\'den önce adresten silinir, yalnız 48 hex', () => {
  const b = ink.slice(ink.indexOf('var ibBoot = '), ink.indexOf('var ibDlg'));
  assert.ok(/if \(ibBaslatildi\) return;[\s\S]*ibBaslatildi = true;/.test(b));
  assert.ok(b.indexOf('history.replaceState') > 0 && b.indexOf('history.replaceState') < b.indexOf("rpc('review_open'"));
  assert.ok(b.includes('/^[0-9a-f]{48}$/'));
  assert.ok(b.includes("history.replaceState(history.state, ''"), 'pano geçiş zamanlayıcısından sonra çalışır: axv silinmemeli (geri tuşu ana sayfaya düşerdi)');
  assert.ok(ink.includes("loadAcadexSunum = function () { boot(); }"), 'görünüm açılınca boot');
});
test('A3 giriş yönlendirmeleri: panonun iki oturum kapısı da axGirisAdresi kullanır; belirteç giriş adresine yazılmaz, localStorage\'a hiç', () => {
  assert.equal((html.match(/window\.location\.replace\(window\.axGirisAdresi\(\)\)/g) || []).length, 2);
  assert.ok(dash.includes("window.location.replace(window.axGirisAdresi ? window.axGirisAdresi() : 'login.html');"));
  const f = html.slice(html.indexOf('window.axGirisAdresi = function'), html.indexOf('// Route guard'));
  assert.ok(f.includes("sessionStorage.setItem('acadex.inceleme', t); return 'login.html?sonra=inceleme';"));
  assert.ok(!/localStorage/.test(f) && !/login\.html\?[^']*inceleme=/.test(f));
  assert.ok(!/localStorage[^\n]*inceleme/.test(auth), 'auth.js localStorage');
});

/* axGirisAdresi ve sonraHedef'i kaynaktan, sahte location/sessionStorage ile koştur */
const ortam = (search) => {
  const ss = new Map();
  const sessionStorage = { getItem: (k) => (ss.has(k) ? ss.get(k) : null), setItem: (k, v) => ss.set(k, String(v)), removeItem: (k) => ss.delete(k) };
  const c = { location: { search }, URLSearchParams, sessionStorage, console }; c.window = c;
  vm.createContext(c); return { c, ss };
};
const TOK = 'ab'.repeat(24);
test('A4 axGirisAdresi: yalnız 48 hex belirteç taşınır (sessionStorage), dönüş login.html?sonra=inceleme; bozuk/yoksa düz giriş', () => {
  const kod = html.slice(html.indexOf('window.axGirisAdresi = function'), html.indexOf('// Route guard'));
  for (const [q, beklenen, kayit] of [['?inceleme=' + TOK, 'login.html?sonra=inceleme', TOK], ['?x=1&inceleme=' + TOK, 'login.html?sonra=inceleme', TOK],
    ['', 'login.html', undefined], ['?inceleme=kisa', 'login.html', undefined], ['?inceleme=' + TOK.toUpperCase(), 'login.html', undefined], ['?inceleme=' + TOK + 'zz', 'login.html', undefined]]) {
    const { c, ss } = ortam(q); vm.runInContext(kod, c);
    assert.equal(c.window.axGirisAdresi(), beklenen, q); assert.equal(ss.get('acadex.inceleme'), kayit, q);
  }
});
test('A5 auth.js sonraHedef: sonra=inceleme belirteci bir kez verir ve siler; bozuk belirteç → panel (null); öteki hedefler değişmedi', () => {
  const kod = auth.slice(auth.indexOf('const SONRA_HEDEF'), auth.indexOf('async function getPostLoginDestination'));
  const kos = (search, on) => { const { c, ss } = ortam(search); for (const k in on || {}) ss.set(k, on[k]); vm.runInContext(kod + '\nwindow.sonraHedef = sonraHedef;', c); return { h: c.window.sonraHedef, ss }; };
  let r = kos('?sonra=inceleme', { 'acadex.inceleme': TOK });
  assert.equal(r.h(), 'dashboard.html#inceleme=' + TOK, '#65: girişten dönüş parçayla (HTTP isteğine girmez)'); assert.equal(r.ss.size, 0, 'iki anahtar da silinir'); assert.equal(r.h(), null, 'ikinci okuma yok');
  r = kos('?sonra=inceleme', { 'acadex.inceleme': 'x"><script>' }); assert.equal(r.h(), null); assert.equal(r.ss.size, 0);
  r = kos('?sonra=inceleme'); assert.equal(r.h(), null);
  r = kos('?sonra=ingilizce'); assert.equal(r.h(), null, 'Acadingo kaldırıldı: eski hedef kabul edilmez, panele düşer'); r = kos('?sonra=formulo'); assert.equal(r.h(), 'formulo/');
  r = kos('?sonra=https://kotu.example'); assert.equal(r.h(), null, 'açık yönlendirme yok');
  const g = auth.slice(auth.indexOf('async function getPostLoginDestination'), auth.indexOf('/* GERI TUSU'));
  assert.ok(/if \(!acc\.ok\) \{ try \{ sessionStorage\.removeItem\('acadex\.inceleme'\);/.test(g), 'erişimsiz hesapta belirteç bırakılmaz');
});

/* ---------------- #65: parça taşıması ve Referrer-Policy (kaynak) ---------------- */
const PARCA = html.slice(html.indexOf('(function () {\n      var t = null;'), html.indexOf('</script>', html.indexOf('window.axIncelemeParca = function')));
test('A6 #65 yeni bağlantı /…#inceleme=; parça betiği <head>\'in ilk betiği; ibBoot önce parçayı (bir kez) sonra eski sorguyu okur; pano ve giriş kapısı da parçayı tanır', () => {
  assert.ok(ink.includes("url: location.origin + location.pathname + '#inceleme=' + encodeURIComponent(r.data.token)"), 'yeni bağlantı parça biçiminde değil');
  assert.ok(!/'\?inceleme='/.test(ink), 'eski sorgu biçimli bağlantı üretimi kaldı');
  const bas = html.slice(0, html.indexOf('</head>'));
  assert.ok(bas.indexOf('window.axIncelemeParca = function') > 0 && bas.indexOf('window.axIncelemeParca = function') < bas.indexOf('<script', bas.indexOf('<script') + 1), 'parça betiği başka bir betikten sonra');
  assert.ok(bas.indexOf('<meta name="referrer" content="no-referrer">') > 0 && bas.indexOf('<meta name="referrer"') < bas.indexOf('<link'), 'referrer meta ilk kaynaktan önce değil');
  const b = ink.slice(ink.indexOf('var ibBoot = '), ink.indexOf('var ibDlg'));
  assert.ok(b.includes("t = (window.axIncelemeParca && window.axIncelemeParca(true)) || new URLSearchParams(location.search).get('inceleme');"));
  const f = html.slice(html.indexOf('window.axGirisAdresi = function'), html.indexOf('// Route guard'));
  assert.ok(f.includes("(window.axIncelemeParca && window.axIncelemeParca()) || new URLSearchParams(location.search).get('inceleme')"));
  assert.ok(!/localStorage/.test(PARCA), 'parça betiği localStorage kullanmaz');
});
test('A7 #65 parça betiği (vm): #inceleme= alınır ve adresten senkron silinir (sorgu/state korunur); al=true bir kez verir; öteki #görünüm parçalarına dokunmaz', () => {
  const kos = (hash, search) => {
    const L = { hash, search: search || '', pathname: '/dashboard' }, H = { state: { axv: 'x' }, cagri: [] }, olay = {};
    H.replaceState = (st, _, u) => { H.cagri.push([st, u]); L.hash = ''; };
    const c = { location: L, history: H, addEventListener: (ad, f) => { olay[ad] = f; } }; c.window = c; L.reload = () => { c.yeniden = (c.yeniden || 0) + 1; };
    vm.createContext(c); vm.runInContext(PARCA, c); return { c, H, L, olay };
  };
  let k = kos('#inceleme=' + TOK, '?x=1');
  assert.deepEqual(k.H.cagri, [[{ axv: 'x' }, '/dashboard?x=1']], 'adresten silinmedi ya da state/sorgu bozuldu');
  assert.equal(k.c.axIncelemeParca(), TOK); assert.equal(k.c.axIncelemeParca(true), TOK); assert.equal(k.c.axIncelemeParca(), null, 'ikinci kez verildi');
  for (const h of ['#acadexsunum', '#home', '', '#x-inceleme=' + TOK]) { k = kos(h); assert.equal(k.H.cagri.length, 0, h); assert.equal(k.c.axIncelemeParca(), null, h); }
  k = kos('#inceleme=kisa'); assert.equal(k.c.axIncelemeParca(), 'kisa', 'bozuk değer ibBoot\'a gider (güvenli hata), adreste kalmaz'); assert.equal(k.H.cagri.length, 1);
  k = kos('#inceleme=' + 'a'.repeat(5000)); assert.equal(k.c.axIncelemeParca().length, 200, 'sınırsız değer tutulmaz');
  k = kos(''); k.L.hash = '#inceleme=' + TOK; k.olay.hashchange(); assert.equal(k.c.yeniden, 1, 'açık panoya yapıştırılan bağlantı yeniden yüklenmeli');
  k.L.hash = '#cards'; k.olay.hashchange(); assert.equal(k.c.yeniden, 1, 'görünüm parçası yeniden yükletmez');
});
const HEADERS = read('_headers');
const kural = (yol) => { const m = new RegExp('^' + yol.replace(/[.]/g, '\\.') + '\\n((?:[ \\t]+.+\\n?)+)', 'm').exec(HEADERS); return m ? m[1] : ''; };
test('A8 #65 _headers: /dashboard ve /dashboard.html HTTP yanıtında Referrer-Policy: no-referrer; öteki başlık/önbellek kuralları yerinde; paketleyici _headers\'ı dist\'e alır', () => {
  for (const y of ['/dashboard', '/dashboard.html']) assert.match(kural(y), /^\s+Referrer-Policy: no-referrer$/m, y);
  assert.match(kural('/admin'), /X-Frame-Options: DENY/); assert.match(kural('/admin'), /Referrer-Policy: same-origin/); assert.match(kural('/panel'), /Referrer-Policy: same-origin/);
  assert.match(kural('/js/\\*'), /Cache-Control: no-cache, must-revalidate/); assert.match(kural('/sw.js'), /Service-Worker-Allowed: \//);
  assert.equal((HEADERS.match(/^\/dashboard(\.html)?$/gm) || []).length, 2, 'tek tanım');
  assert.ok(read('tools/cloudflare-paketle.js').includes("'_headers'"));
});

/* ---------------- B: gerçek sayfalar, ayrı Chrome profilleri ---------------- */
const CHROME = [process.env.CHROME_BIN, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const yok = (ad) => console.log('  ATLANDI  ' + ad + ': Chrome bulunamadı. Bu test GEÇTİ sayılmadı.');
const GECERLI = '3c'.repeat(24), GERI_ALINMIS = '9d'.repeat(24), BILINMEYEN = 'e1'.repeat(24);
const SAHIP = '11111111-1111-4111-8111-111111111111', INCELEYICI = '22222222-2222-4222-8222-222222222222', PID = '33333333-3333-4333-8333-333333333333', VID = '44444444-4444-4444-8444-444444444444';
const SNAP = { v: 1, deste: { title: 'İnceleme destesi', slides: [
  { id: 's1', els: [{ id: 'e1', type: 'h', x: 80, y: 80, w: 800, h: 90, text: 'Birinci asetat başlığı', size: 40 }] },
  { id: 's2', els: [{ id: 'e2', type: 't', x: 80, y: 200, w: 800, h: 60, text: 'İkinci asetat metni', size: 20 }] }] } };

/* sahte supabase-js: canlıya gitmez; oturum yalnız test anahtarında (__test_oturum); review_open sunucu davranışını taklit eder
   (geçerli → inceleyici sürümü, geri alınmış/bilinmeyen → 22023, sahip kendi bağlantısında → owner) */
const SAHTE = `(function () {
  var T = window.__test = { rpc: [], yazim: [], acilis: [] };
  var oturum = function () { try { var u = JSON.parse(localStorage.getItem('__test_oturum') || 'null'); return u ? { user: u, access_token: 'test', expires_at: 4102444800 } : null; } catch (e) { return null; } };
  var zincir = function (ad) { var tek = false; var p = new Proxy(function () {}, { get: function (_, k) {
    if (k === 'then') return function (a, b) { return Promise.resolve({ data: tek ? null : [], error: null, count: 0, status: 200 }).then(a, b); };
    if (typeof k === 'symbol') return undefined;
    return function () { if (k === 'single' || k === 'maybeSingle') tek = true; if (/^(insert|update|upsert|delete)$/.test(k)) T.yazim.push(ad + '.' + k); return p; }; } }); return p; };
  var OK = Promise.resolve({ data: null, error: null });
  var auth = new Proxy({
    getSession: function () { return Promise.resolve({ data: { session: oturum() }, error: null }); },
    getUser: function () { var s = oturum(); return Promise.resolve({ data: { user: s && s.user }, error: s ? null : { message: 'oturum yok' } }); },
    onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; },
    signOut: function () { try { localStorage.removeItem('__test_oturum'); } catch (e) {} return OK; }
  }, { get: function (o, k) { return k in o ? o[k] : function () { return OK; }; } });
  var istemci = new Proxy({
    auth: auth,
    from: function (t) { return zincir(t); },
    rpc: function (ad, a) {
      var s = oturum(); T.rpc.push(ad);
      if (/save|presentation_share|review_link|comment_resolve/.test(ad)) T.yazim.push('rpc.' + ad);
      if (ad !== 'review_open') return zincir('rpc.' + ad);
      T.acilis.push(s ? s.user.id : null); T.adresRpc = location.href;      /* #65: RPC anındaki adres */
      var t = a && a.p_token;
      if (t === '${GECERLI}') return Promise.resolve({ data: { presentation_id: '${PID}', role: s && s.user.id === '${SAHIP}' ? 'owner' : 'reviewer', link_role: 'reviewer', title: 'İnceleme destesi', notlar: false,
        version: { id: '${VID}', version_no: 1, name: 'Sürüm bir', snapshot: ${JSON.stringify(SNAP)} } }, error: null });
      return Promise.resolve({ data: null, error: { code: '22023', message: 'gecersiz' } });
    },
    channel: function () { return zincir('channel'); }, removeChannel: function () { return OK; }, removeAllChannels: function () { return OK; },
    storage: { from: function () { return zincir('storage'); } },
    functions: { invoke: function () { return Promise.resolve({ data: null, error: { message: 'test: ağ kapalı' } }); } }
  }, { get: function (o, k) { return k in o ? o[k] : zincir('istemci.' + String(k)); } });
  window.supabase = { createClient: function () { return istemci; } };
})();`;

const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const ISTEK = [];
/* #65: yerel sunucu _headers kurallarını Cloudflare Pages gibi uygular (tam yol ya da sonda *); canlı başlık C1'de ayrıca */
const BASLIK = HEADERS.split(/\n\s*\n/).map((b) => b.split('\n').filter((x) => x && !/^\s*#/.test(x))).filter((b) => b.length > 1 && !/^\s/.test(b[0]))
  .map((b) => ({ yol: b[0].trim(), h: b.slice(1).map((x) => { const i = x.indexOf(':'); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }) }));
const baslikFor = (yol) => { const o = {}; for (const k of BASLIK) if (k.yol === yol || (k.yol.endsWith('*') && yol.startsWith(k.yol.slice(0, -1)))) for (const [a, d] of k.h) o[a.toLowerCase()] = d; return o; };
const sunucuda = (tok) => ISTEK.filter((x) => x.url.includes(tok) || x.ref.includes(tok)).map((x) => (x.url.includes(tok) ? 'adres ' : 'referer ') + x.url.split('?')[0]);
const sunucu = () => new Promise((res) => {
  const s = http.createServer((req, rs) => {
    ISTEK.push({ url: req.url, ref: req.headers.referer || '' });      /* #65: Cloudflare erişim kaydının karşılığı */
    let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]); const hb = baslikFor(p);
    if (p === '/__bos') { rs.writeHead(200, { 'content-type': 'text/html' }); return rs.end('<!doctype html><title>bos</title>'); }
    if (p === '/' ) p = '/index.html'; if (!path.extname(p)) p += '.html';      /* Cloudflare Pages: /dashboard → dashboard.html */
    const f = path.join(ROOT, path.normalize(p)); if (!f.startsWith(ROOT)) { rs.writeHead(403); return rs.end(); }
    fs.readFile(f, (e, b) => { if (e) { rs.writeHead(404); return rs.end(); } rs.writeHead(200, Object.assign({ 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }, hb)); rs.end(b); });
  });
  s.listen(0, '127.0.0.1', () => res(s));
});

/* her senaryo: yeni ve boş profil (sahip oturumu taşınamaz) */
async function krom(KOK, ad) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'acadex-ib62-' + ad + '-'));
  const ch = cp.spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--window-size=1440,900', 'about:blank'], { stdio: 'ignore' });
  let port = null; for (let i = 0; i < 100 && !port; i++) { try { port = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (_) { await bekle(100); } }
  if (!port) { ch.kill('SIGKILL'); throw new Error('DevTools portu yok'); }
  let t = null; for (let i = 0; i < 50 && !t; i++) { try { t = (await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).find((x) => x.type === 'page'); } catch (_) { await bekle(100); } }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let id = 0; const bek = new Map(); const K = { dis: [], konsol: [], istisna: [] };
  const gonder = (method, params) => new Promise((r) => { const i = ++id; bek.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && bek.has(d.id)) { bek.get(d.id)(d.error ? { __hata: d.error } : d.result); bek.delete(d.id); return; }
    const p = d.params || {};
    if (d.method === 'Fetch.requestPaused') {
      const u = p.request.url;
      if (u.startsWith(KOK)) return gonder('Fetch.continueRequest', { requestId: p.requestId });
      if (/@supabase\/supabase-js/.test(u)) return gonder('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/javascript' }], body: Buffer.from(SAHTE).toString('base64') });
      K.dis.push({ url: u, ref: (p.request.headers || {}).Referer || (p.request.headers || {}).referer || '' });
      return gonder('Fetch.failRequest', { requestId: p.requestId, errorReason: 'BlockedByClient' });
    }
    if (d.method === 'Runtime.consoleAPICalled') K.konsol.push(p.args.map((a) => (a.value !== undefined ? String(a.value) : a.description || '')).join(' '));
    if (d.method === 'Runtime.exceptionThrown') K.istisna.push(((p.exceptionDetails.exception || {}).description || p.exceptionDetails.text || '').split('\n')[0]);
  };
  await gonder('Runtime.enable'); await gonder('Page.enable');
  await gonder('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] });
  K.git = (url) => gonder('Page.navigate', { url });
  K.ev = async (expr) => { const r = await gonder('Runtime.evaluate', { expression: '(async () => { ' + expr + ' })()', awaitPromise: true, returnByValue: true });
    if (!r || r.__hata) return { __hata: r && r.__hata }; if (r.exceptionDetails) return { __istisna: (r.exceptionDetails.exception || {}).description || r.exceptionDetails.text }; return r.result.value; };
  K.bekleKosul = async (expr, ms) => { const son = Date.now() + (ms || 20000); while (Date.now() < son) { try { if (await K.ev('return !!(' + expr + ');') === true) return true; } catch (_) { /* sayfa geçişi */ } await bekle(150); } return false; };
  K.oturum = async (uid) => { await K.git(KOK + '/__bos'); await bekle(400); await K.ev(uid ? `localStorage.setItem('__test_oturum', ${JSON.stringify(JSON.stringify({ id: uid, email: 'test-' + uid.slice(0, 4) + '@ornek.test', is_anonymous: false }))}); return 1;` : `localStorage.clear(); return 1;`); };
  K.kapat = async () => { try { ws.close(); } catch (_) {} ch.kill('SIGTERM'); await bekle(500); try { ch.kill('SIGKILL'); } catch (_) {} try { fs.rmSync(prof, { recursive: true, force: true }); } catch (_) {} };
  return K;
}

/* sayfadaki durum: görünüm, pencere, adres, depolar; belirteç hiçbir yerde olmamalı */
const DURUM = (tok) => `
  var dl = Array.prototype.filter.call(document.querySelectorAll('dialog'), function (x) { return x.querySelector('[data-ib-sahne]'); })[0] || null;
  var depo = function (s) { var o = []; try { for (var i = 0; i < s.length; i++) o.push(s.key(i) + '=' + s.getItem(s.key(i))); } catch (e) {} return o.join('\\n'); };
  var v = document.getElementById('acadexsunum-view'), toast = document.querySelector('#axu-layer [data-toast-t]');      /* panoda 10 ayrı toast var; sunumunki katmana (axu-layer) taşınır */
  return { yol: location.pathname, arama: location.search, hash: location.hash, sekme: typeof currentActiveTab !== 'undefined' ? currentActiveTab : null, axv: history.state && history.state.axv,
    gorunum: !!(v && v.offsetParent !== null), pencere: !!(dl && dl.open), metin: dl ? dl.textContent.replace(/\\s+/g, ' ').slice(0, 400) : '',
    duzenlenebilir: dl ? dl.querySelectorAll('[contenteditable="true"], [data-el], .sx-el[draggable]').length : -1, no: dl && dl.querySelector('[data-ib-no]') ? dl.querySelector('[data-ib-no]').textContent : '',
    toast: toast ? toast.textContent : '', T: window.__test ? { rpc: window.__test.rpc.slice(), adresRpc: window.__test.adresRpc || null, yazim: window.__test.yazim.slice(), acilis: window.__test.acilis.slice() } : null,
    ls: depo(localStorage).indexOf(${JSON.stringify(tok)}) >= 0, ss: depo(sessionStorage).indexOf(${JSON.stringify(tok)}) >= 0, ssInceleme: (function () { try { return sessionStorage.getItem('acadex.inceleme'); } catch (e) { return 'hata'; } })(),
    desteDb: (function () { try { return localStorage.getItem('acadex.sunum.' + ${JSON.stringify(INCELEYICI)} + '.list') || ''; } catch (e) { return ''; } })().indexOf(${JSON.stringify(PID)}) >= 0 };`;
const sizinti = (K, tok) => {
  assert.equal(K.konsol.filter((x) => x.includes(tok)).length, 0, 'konsolda belirteç');
  assert.equal(K.istisna.filter((x) => x.includes(tok)).length, 0, 'istisnada belirteç');
  assert.equal(K.dis.filter((x) => x.url.includes(tok) || x.ref.includes(tok)).length, 0, 'dış isteğin adresinde/Referer\'ında belirteç: ' + JSON.stringify(K.dis.filter((x) => x.url.includes(tok) || x.ref.includes(tok)).map((x) => x.url.split('?')[0])));
};
const PENCERE = "Array.prototype.some.call(document.querySelectorAll('dialog'), function (x) { return x.open && x.querySelector('[data-ib-sahne] .sx-slide, [data-ib-sahne] *'); })";

let SRV = null, KOK = '';
const hazirla = async () => { if (!SRV) { SRV = await sunucu(); KOK = 'http://127.0.0.1:' + SRV.address().port; } };

test('B1 oturumlu inceleyici, yeni profil, /dashboard?inceleme= (Cloudflare adresi): elle seçim olmadan Acadex Sunum + salt okunur pencere; belirteç adresten silinir; tek açılış; yazım yok', async () => {
  if (!CHROME) return yok('B1'); await hazirla(); const K = await krom(KOK, 'b1');
  try {
    await K.oturum(INCELEYICI); K.konsol.length = 0; ISTEK.length = 0;
    await K.git(KOK + '/dashboard?inceleme=' + GECERLI);
    assert.ok(await K.bekleKosul(PENCERE, 25000), 'inceleme penceresi açılmadı: ' + JSON.stringify(await K.ev(DURUM(GECERLI))));
    await bekle(1500); const r = await K.ev(DURUM(GECERLI));
    assert.equal(r.yol, '/dashboard'); assert.equal(r.arama, '', 'belirteç adreste kaldı'); assert.equal(r.sekme, 'acadexsunum'); assert.equal(r.axv, 'acadexsunum'); assert.ok(r.gorunum, 'sunum görünümü görünmüyor');
    assert.ok(r.pencere); assert.ok(/Salt okunur sürüm/.test(r.metin), r.metin); assert.ok(/İnceleme destesi/.test(r.metin)); assert.equal(r.no, '1 / 2');
    assert.equal(r.duzenlenebilir, 0, 'pencerede düzenlenebilir öğe');
    assert.deepEqual(r.T.acilis, [INCELEYICI], 'review_open tek sefer ve inceleyici oturumuyla');
    assert.deepEqual(r.T.yazim, [], 'inceleyici yazım yaptı'); assert.equal(r.desteDb, false, 'inceleyici destesi düzenleyici/sahip olarak listeye girdi');
    assert.equal(r.ls, false, 'localStorage'); assert.equal(r.ss, false, 'sessionStorage');
    /* #65: eski sorgu bağlantısı ilk belge isteğinde sunucuya (Cloudflare kaydına) gider — kaçınılmaz; no-referrer ile alt kaynaklar onu Referer'da taşımaz */
    assert.deepEqual(sunucuda(GECERLI), ['adres /dashboard'], 'eski bağlantı: belge isteği dışında sunucuya giden belirteç');
    /* görünüm değişimi ve yenileme ikinci açılış yapmaz */
    const r2 = await K.ev(`Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), function (x) { x.close(); }); switchDashboardView('home'); await new Promise(function (r) { setTimeout(r, 400); }); switchDashboardView('acadexsunum'); await new Promise(function (r) { setTimeout(r, 1500); }); ${DURUM(GECERLI)}`);
    assert.equal(r2.pencere, false, 'görünüme dönünce yeniden açıldı'); assert.equal(r2.T.acilis.length, 1);
    await K.ev('location.reload(); return 1;'); await bekle(300); await K.bekleKosul("typeof currentActiveTab !== 'undefined' && window.__axNavInstalled", 20000); await bekle(1500);
    const r3 = await K.ev(DURUM(GECERLI)); assert.equal(r3.pencere, false, 'yenileyince yeniden açıldı'); assert.equal(r3.T.acilis.length, 0, 'yenilemede review_open'); assert.equal(r3.arama, '');
    sizinti(K, GECERLI);
  } finally { await K.kapat(); }
});

test('B2 oturumsuz yeni profil: giriş sayfasına ?sonra=inceleme ile (belirteç adreste değil), girişten sonra aynı inceleme açılır; sekme deposu temizlenir', async () => {
  if (!CHROME) return yok('B2'); await hazirla(); const K = await krom(KOK, 'b2');
  try {
    await K.oturum(null);
    await K.git(KOK + '/dashboard.html?inceleme=' + GECERLI);
    assert.ok(await K.bekleKosul("/\\/login(\\.html)?$/.test(location.pathname)", 20000), 'girişe yönlenmedi');
    await bekle(800); const g = await K.ev(DURUM(GECERLI));
    assert.equal(g.arama, '?sonra=inceleme'); assert.equal(g.ssInceleme, GECERLI, 'sekme deposunda yok'); assert.equal(g.ls, false, 'localStorage');
    /* giriş (Google dönüşü ile aynı yol: oturumlu giriş sayfası getPostLoginDestination'a gider) */
    await K.ev(`localStorage.setItem('__test_oturum', ${JSON.stringify(JSON.stringify({ id: INCELEYICI, email: 'inceleyici@ornek.test', is_anonymous: false }))}); location.reload(); return 1;`);
    assert.ok(await K.bekleKosul(PENCERE, 25000), 'girişten sonra inceleme açılmadı: ' + JSON.stringify(await K.ev(DURUM(GECERLI))));
    await bekle(1500); const r = await K.ev(DURUM(GECERLI));
    assert.equal(r.yol, '/dashboard.html'); assert.equal(r.arama, ''); assert.equal(r.sekme, 'acadexsunum'); assert.ok(/Salt okunur sürüm/.test(r.metin));
    assert.deepEqual(r.T.acilis, [INCELEYICI]); assert.deepEqual(r.T.yazim, []);
    assert.equal(r.ssInceleme, null, 'sekme deposunda kaldı'); assert.equal(r.ss, false); assert.equal(r.ls, false);
    sizinti(K, GECERLI);
  } finally { await K.kapat(); }
});

for (const [ad, tok, rpcVar] of [['B3 bilinmeyen (süresi dolmuş) belirteç', BILINMEYEN, true], ['B4 geri alınmış belirteç', GERI_ALINMIS, true], ['B5 bozuk biçimli belirteç', 'kisa-belirtec', false]]) {
  test(ad + ': Acadex Sunum açılır, pencere yok, güvenli "geçersiz" iletisi; adres temizlenir; yazım yok', async () => {
    if (!CHROME) return yok(ad.slice(0, 2)); await hazirla(); const K = await krom(KOK, ad.slice(0, 2).toLowerCase());
    try {
      await K.oturum(INCELEYICI);
      await K.git(KOK + '/dashboard?inceleme=' + tok);
      assert.ok(await K.bekleKosul("/geçersiz|invalid/i.test((document.querySelector('#axu-layer [data-toast-t]') || {}).textContent || '')", 25000), 'hata iletisi yok: ' + JSON.stringify(await K.ev(DURUM(tok))));
      const r = await K.ev(DURUM(tok));
      assert.equal(r.sekme, 'acadexsunum'); assert.ok(r.gorunum); assert.equal(r.pencere, false); assert.equal(r.arama, '');
      assert.equal(r.T.acilis.length, rpcVar ? 1 : 0, 'bozuk biçim sunucuya gitmez'); assert.deepEqual(r.T.yazim, []);
      assert.equal(r.ls, false); assert.equal(r.ss, false); sizinti(K, tok);
    } finally { await K.kapat(); }
  });
}

test('B6 oturumsuz + bozuk biçim: belirteç taşınmaz (düz giriş), sekme deposu boş', async () => {
  if (!CHROME) return yok('B6'); await hazirla(); const K = await krom(KOK, 'b6');
  try {
    await K.oturum(null); await K.git(KOK + '/dashboard?inceleme=kisa-belirtec');
    assert.ok(await K.bekleKosul("/\\/login(\\.html)?$/.test(location.pathname)", 20000)); await bekle(500);
    const g = await K.ev(DURUM('kisa-belirtec')); assert.equal(g.arama, ''); assert.equal(g.ssInceleme, null); assert.equal(g.ss, false);
  } finally { await K.kapat(); }
});

test('B7 derin bağlantısız açılış değişmedi: /dashboard → ana sayfa, #acadexsunum → sunum; review_open çağrılmaz', async () => {
  if (!CHROME) return yok('B7'); await hazirla(); const K = await krom(KOK, 'b7');
  try {
    await K.oturum(INCELEYICI);
    await K.git(KOK + '/dashboard'); await K.bekleKosul('window.__axNavInstalled', 20000); await bekle(1000);
    let r = await K.ev(DURUM('-')); assert.equal(r.sekme, 'home'); assert.equal(r.T.acilis.length, 0);
    await K.git(KOK + '/dashboard#acadexsunum'); await K.bekleKosul('window.__axNavInstalled', 20000); await bekle(1000);
    r = await K.ev(DURUM('-')); assert.equal(r.sekme, 'acadexsunum'); assert.equal(r.pencere, false); assert.equal(r.T.acilis.length, 0);
  } finally { await K.kapat(); }
});

/* ---------------- #65: parça bağlantısı (/dashboard#inceleme=) ---------------- */
const temiz = (r, tok) => { assert.equal(r.arama.indexOf(tok), -1, 'belirteç sorguda'); assert.equal(r.hash.indexOf(tok), -1, 'belirteç parçada'); };
test('B8 #65 oturumlu, yeni profil, /dashboard#inceleme=: Acadex Sunum + salt okunur pencere; belirteç hiçbir HTTP isteğine (adres/Referer) girmez; parça RPC\'den önce silinir; geri/yenileme/görünüm değişimi ikinci kez açmaz', async () => {
  if (!CHROME) return yok('B8'); await hazirla(); const K = await krom(KOK, 'b8');
  try {
    await K.oturum(INCELEYICI); K.konsol.length = 0; ISTEK.length = 0;
    await K.git(KOK + '/dashboard#inceleme=' + GECERLI);
    assert.ok(await K.bekleKosul(PENCERE, 25000), 'inceleme penceresi açılmadı: ' + JSON.stringify(await K.ev(DURUM(GECERLI))));
    await bekle(1500); const r = await K.ev(DURUM(GECERLI));
    assert.equal(r.yol, '/dashboard'); assert.equal(r.arama, ''); temiz(r, GECERLI); assert.equal(r.sekme, 'acadexsunum'); assert.equal(r.axv, 'acadexsunum'); assert.ok(r.gorunum);
    assert.ok(/Salt okunur sürüm/.test(r.metin), r.metin); assert.equal(r.no, '1 / 2'); assert.equal(r.duzenlenebilir, 0);
    assert.deepEqual(r.T.acilis, [INCELEYICI]); assert.deepEqual(r.T.yazim, []); assert.equal(r.ls, false); assert.equal(r.ss, false);
    assert.ok(r.T.adresRpc && r.T.adresRpc.indexOf(GECERLI) < 0, 'review_open sırasında belirteç adres çubuğundaydı');
    assert.deepEqual(sunucuda(GECERLI), [], 'parça bağlantısı sunucuya gitti: ' + JSON.stringify(sunucuda(GECERLI)));
    /* görünüm değişimi + geri tuşu + yenileme */
    const r2 = await K.ev(`Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), function (x) { x.close(); }); switchDashboardView('home'); await new Promise(function (r) { setTimeout(r, 500); }); history.back(); await new Promise(function (r) { setTimeout(r, 1500); }); ${DURUM(GECERLI)}`);
    assert.equal(r2.sekme, 'acadexsunum', 'geri tuşu sunuma dönmedi'); assert.equal(r2.pencere, false, 'geri tuşuyla yeniden açıldı'); assert.equal(r2.T.acilis.length, 1); temiz(r2, GECERLI);
    await K.ev('location.reload(); return 1;'); await bekle(300); await K.bekleKosul("typeof currentActiveTab !== 'undefined' && window.__axNavInstalled", 20000); await bekle(1500);
    const r3 = await K.ev(DURUM(GECERLI)); assert.equal(r3.pencere, false, 'yenileyince yeniden açıldı'); assert.equal(r3.T.acilis.length, 0); temiz(r3, GECERLI);
    assert.deepEqual(sunucuda(GECERLI), []); sizinti(K, GECERLI);
  } finally { await K.kapat(); }
});

test('B9 #65 oturumsuz, yeni profil, /dashboard.html#inceleme=: giriş ?sonra=inceleme (belirteç yalnız sekme deposunda), girişten sonra aynı inceleme parçayla açılır; hiçbir HTTP isteği belirteç taşımaz', async () => {
  if (!CHROME) return yok('B9'); await hazirla(); const K = await krom(KOK, 'b9');
  try {
    await K.oturum(null); ISTEK.length = 0;
    await K.git(KOK + '/dashboard.html#inceleme=' + GECERLI);
    assert.ok(await K.bekleKosul("/\\/login(\\.html)?$/.test(location.pathname)", 20000), 'girişe yönlenmedi');
    await bekle(800); const g = await K.ev(DURUM(GECERLI));
    assert.equal(g.arama, '?sonra=inceleme'); assert.equal(g.hash, ''); assert.equal(g.ssInceleme, GECERLI); assert.equal(g.ls, false);
    await K.ev(`localStorage.setItem('__test_oturum', ${JSON.stringify(JSON.stringify({ id: INCELEYICI, email: 'inceleyici@ornek.test', is_anonymous: false }))}); location.reload(); return 1;`);
    assert.ok(await K.bekleKosul(PENCERE, 25000), 'girişten sonra inceleme açılmadı: ' + JSON.stringify(await K.ev(DURUM(GECERLI))));
    await bekle(1500); const r = await K.ev(DURUM(GECERLI));
    assert.equal(r.yol, '/dashboard.html'); assert.equal(r.arama, ''); temiz(r, GECERLI); assert.equal(r.sekme, 'acadexsunum'); assert.ok(/Salt okunur sürüm/.test(r.metin));
    assert.deepEqual(r.T.acilis, [INCELEYICI]); assert.equal(r.ssInceleme, null); assert.equal(r.ss, false); assert.equal(r.ls, false);
    assert.deepEqual(sunucuda(GECERLI), [], 'giriş öncesi ya da sonrası sunucuya giden belirteç: ' + JSON.stringify(sunucuda(GECERLI)));
    sizinti(K, GECERLI);
  } finally { await K.kapat(); }
});

test('B10 #65 parça: bozuk biçim (RPC yok) ve geri alınmış belirteç güvenli "geçersiz" iletisi; açık panoya yapıştırılan parça bağlantısı (yalnız hashchange) yeniden yükleyip açılır', async () => {
  if (!CHROME) return yok('B10'); await hazirla(); const K = await krom(KOK, 'b10');
  try {
    await K.oturum(INCELEYICI); ISTEK.length = 0;
    for (const [tok, rpc] of [['xyz-bozuk', 0], [GERI_ALINMIS, 1]]) {
      await K.git(KOK + '/__bos'); await bekle(300); await K.git(KOK + '/dashboard#inceleme=' + tok);
      assert.ok(await K.bekleKosul("/geçersiz|invalid/i.test((document.querySelector('#axu-layer [data-toast-t]') || {}).textContent || '')", 25000), tok.slice(0, 3) + ': ileti yok ' + JSON.stringify(await K.ev(DURUM(tok))));
      const r = await K.ev(DURUM(tok)); assert.equal(r.pencere, false); assert.equal(r.sekme, 'acadexsunum'); temiz(r, tok); assert.equal(r.T.acilis.length, rpc, tok.slice(0, 3) + ' rpc'); assert.deepEqual(r.T.yazim, []);
      assert.deepEqual(sunucuda(tok), []); sizinti(K, tok);
    }
    /* aynı belge açıkken parça değişir (yapıştırma): hashchange → yeniden yükleme → açılış */
    await K.git(KOK + '/__bos'); await bekle(300); await K.git(KOK + '/dashboard'); await K.bekleKosul('window.__axNavInstalled', 20000); await bekle(800);
    await K.ev(`window.__eskiBelge = 1; location.hash = '#inceleme=${GECERLI}'; return 1;`);
    assert.ok(await K.bekleKosul(PENCERE, 25000), 'yapıştırılan bağlantı açılmadı');
    await bekle(800); const e = await K.ev('return !!window.__eskiBelge;'); const r = await K.ev(DURUM(GECERLI));
    assert.equal(e, false, 'yeniden yüklenmedi'); temiz(r, GECERLI); assert.deepEqual(r.T.acilis, [INCELEYICI]);
    assert.deepEqual(sunucuda(GECERLI), []); sizinti(K, GECERLI);
  } finally { await K.kapat(); }
});

test('B11 #65 öteki derin bağlantılar değişmedi: ?tab=cards, #cards, ?tab=docs#inceleme= (inceleme en son); parça yoksa review_open yok; Referrer-Policy: no-referrer yerel başlıkta ve meta\'da', async () => {
  if (!CHROME) return yok('B11'); await hazirla(); const K = await krom(KOK, 'b11');
  try {
    await K.oturum(INCELEYICI);
    await K.git(KOK + '/dashboard?tab=cards'); await K.bekleKosul('window.__axNavInstalled', 20000); await bekle(800);
    let r = await K.ev(DURUM('-')); assert.equal(r.sekme, 'cards'); assert.equal(r.T.acilis.length, 0);
    await K.git(KOK + '/__bos'); await bekle(300); await K.git(KOK + '/dashboard#cards'); await K.bekleKosul('window.__axNavInstalled', 20000); await bekle(800);
    r = await K.ev(DURUM('-')); assert.equal(r.sekme, 'cards'); assert.equal(r.hash, '#cards'); assert.equal(r.T.acilis.length, 0);
    ISTEK.length = 0; await K.git(KOK + '/__bos'); await bekle(300); await K.git(KOK + '/dashboard?tab=docs#inceleme=' + GECERLI);
    assert.ok(await K.bekleKosul(PENCERE, 25000), 'açılmadı'); await bekle(800);
    r = await K.ev(DURUM(GECERLI)); assert.equal(r.sekme, 'acadexsunum'); temiz(r, GECERLI); assert.deepEqual(r.T.acilis, [INCELEYICI]); assert.deepEqual(sunucuda(GECERLI), []);
    const h = await K.ev(`var x = await fetch('/dashboard', { cache: 'no-store' }); return [x.headers.get('referrer-policy'), document.querySelector('meta[name=referrer]').content];`);
    assert.deepEqual(h, ['no-referrer', 'no-referrer'], 'yerel başlık/meta');
    sizinti(K, GECERLI);
  } finally { await K.kapat(); }
});

/* ---------------- C: canlı başlık (yalnız okur; yayından önce DOĞRULANMADI) ---------------- */
test('C1 #65 canlı https://acadex.com.tr/dashboard Referrer-Policy (CANLI_BASLIK=1 ile; yoksa ATLANDI)', async () => {
  if (process.env.CANLI_BASLIK !== '1') return console.log('  ATLANDI  C1: CANLI_BASLIK=1 verilmedi. Canlı başlık DOĞRULANMADI.');
  for (const y of ['/dashboard', '/dashboard.html']) {
    const x = await fetch('https://acadex.com.tr' + y, { redirect: 'manual', cache: 'no-store' });
    const v = x.headers.get('referrer-policy'); console.log('        canlı ' + y + ' → ' + x.status + ' referrer-policy: ' + v);
    if (x.status < 300) assert.equal(v, 'no-referrer', y + ' canlıda no-referrer değil (yayın bekliyor olabilir)');
  }
});

(async () => { try { await summary(); } finally { if (SRV) SRV.close(); } })();
