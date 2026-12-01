/* ==========================================================================
   ACADEX — ATÖLYE TANITIM BÖLÜMÜ TESTLERİ (tests/atolye-tanitim.js), 02.12.2026

   NEDEN VAR:
     - Ana sayfaya (index.html #atolye) "temelden çatıya" bölümü eklendi: pafta sabitlenir,
       kaydırdıkça stüdyo binası kesitte kat kat kurulur (js/acadex-atolye-tanitim.js,
       css/acadex-atolye-tanitim.css). Kat ve oda adları uygulamanın kendi binasıyla
       (cad/atolye/index.html → ODA) aynı olmalı; biri değişirse tanıtım yanlış oda gösterir.
     - Her katın üç evresi var: duvar eskizi (--cz) → vinç döşemeyi indirir (--in) → odalar (--ic).
       Altındaki katlar hep bitmiş, üstündekiler hep boş olmalı; sonda vinç çekilir, ruhsat basılır.
     - Hareket azaltılınca sahne sabitlenmez, bina bitmiş çizilir (Formulo ile aynı kural).
     - Site rehberi (js/acadia-rehber.js) bu bölümde kenara çekilir (sakla: true).

   Calistirma:  node tests/atolye-tanitim.js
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

const html = read('index.html');
const js = read('js/acadex-atolye-tanitim.js');
const css = read('css/acadex-atolye-tanitim.css');

/* ---------- küçük DOM taklidi: betiği gerçek kur() yolundan geçirir ---------- */
function sahne(opts) {
  const W = { innerHeight: 900, scrollY: 0, dinle: {} };
  const yeni = () => {
    const cls = new Set();
    return {
      dataset: {}, attrs: {}, vars: {}, textContent: '', innerHTML: '', offsetWidth: 0,
      style: { setProperty(k, v) { this[k] = v; } },
      classList: { toggle(c, on) { if (on === undefined) on = !cls.has(c); on ? cls.add(c) : cls.delete(c); }, add(c) { cls.add(c); }, remove(c) { cls.delete(c); }, has: (c) => cls.has(c) },
      setAttribute(k, v) { this.attrs[k] = v; }, addEventListener() { }
    };
  };
  const el = yeni(), cizim = yeni(), track = yeni(), not = yeni(), mob = yeni(), kablo = yeni(), no = yeni();
  const katlar = [0, 1, 2, 3, 4].map(yeni);
  const plan = [0, 1, 2, 3, 4].map(() => { const li = yeni(), b = yeni(), p = yeni(); p.innerHTML = '<strong>oda</strong>metin'; li.querySelector = (s) => s === 'button' ? b : s === 'p' ? p : null; li.btn = b; return li; });
  track.offsetHeight = 900 + 4000; track.top = 0; track.getBoundingClientRect = () => ({ top: track.top });
  cizim.querySelectorAll = (s) => s === '.atn-kat' ? katlar : [];
  cizim.querySelector = (s) => s === '[data-atn-kablo]' ? kablo : s === '[data-atn-no]' ? no : null;
  el.querySelector = (s) => ({ '[data-atn-svg]': cizim, '.atn-track': track, '[data-atn-not]': not, '[data-atn-mob]': mob })[s] || null;
  el.querySelectorAll = (s) => s === '.atn-plan li' ? plan : [];
  const D = { readyState: 'complete', querySelector: (s) => s === '[data-atn]' ? el : null, addEventListener() { } };
  Object.assign(W, {
    document: D, matchMedia: () => ({ matches: !!opts.sakin }), requestAnimationFrame: (f) => f(),
    addEventListener(t, f) { W.dinle[t] = f; }, scrollTo() { }
  });
  vm.runInNewContext(js, { window: W, document: D, Math, JSON });
  const git = (p) => { track.top = -p * (track.offsetHeight - W.innerHeight); W.dinle.scroll && W.dinle.scroll(); };
  const v = (k) => ({ cz: +katlar[k].style['--cz'], in: +katlar[k].style['--in'], ic: +katlar[k].style['--ic'] });
  return { W, el, cizim, katlar, plan, kablo, no, not, mob, git, v };
}

test('index.html: bölüm Formulo ile MedLab arasında, stil ve betik bağlı', () => {
  const i = html.indexOf('id="atolye"');
  assert.ok(i > 0, '#atolye yok');
  assert.ok(html.indexOf('id="formulo"') < i && i < html.indexOf('id="medlab"'), 'sıra: formulo → atolye → medlab');
  assert.match(html, /<link rel="stylesheet" href="css\/acadex-atolye-tanitim\.css">/);
  assert.match(html, /<script src="js\/acadex-atolye-tanitim\.js"><\/script>/);
  assert.match(html, /<a class="atn-btn" href="cad\/atolye\/">/, 'düğme Atölye\'ye gitmeli');
  assert.match(html, /<a href="formulo\/" [^>]+>Formulo<\/a>\n<a href="cad\/atolye\/" style="color: #B4C0DA; text-decoration: none">Atölye<\/a>/, 'alt bilgide bağlantı');
});

test('kat listesi: beş kat, sırası zemin → çatı, pafta ekran okuyucudan gizli', () => {
  const sec = html.slice(html.indexOf('id="atolye"'), html.indexOf('id="medlab"'));
  const katlar = [...sec.matchAll(/<li style="--c:#[0-9A-F]{6}"><button type="button"><b>.<\/b><span>([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(katlar, ['Zemin kat', '1. kat', '2. kat', '3. kat', 'Çatı']);
  assert.match(sec, /<div class="atn-pafta" aria-hidden="true">/);
  assert.match(sec, /<p class="atn-mob" data-atn-mob aria-hidden="true">/);
});

test('oda adları uygulamanın binasıyla (cad/atolye ODA) aynı katta', () => {
  const at = read('cad/atolye/index.html');
  const oda = [...at.matchAll(/\{ id: '(\w+)', kat: (\d), x: \d+, w: \d+, ad: '([^']+)'/g)].map((m) => ({ kat: +m[2], ad: m[3] }));
  const ODA = vm.runInNewContext('(' + /var ODA = (\[\[[^\n]+\]\]);/.exec(js)[1] + ')');
  ODA.forEach((cift, k) => cift.forEach((ad) => {
    const o = oda.find((q) => q.ad === ad);
    assert.ok(o, ad + ' uygulamada yok');
    assert.equal(o.kat, k, ad + ' uygulamada ' + o.kat + '. katta');
  }));
  assert.ok(oda.some((q) => q.kat === 4 && q.ad === 'Çatı terası'));
});

test('çizim: dört kat + çatı, sayısal hata yok', () => {
  const s = sahne({});
  const m = s.cizim.innerHTML;
  assert.equal((m.match(/class="atn-kat[ "]/g) || []).length, 5);
  assert.ok(!/NaN|undefined/.test(m), 'çizimde NaN/undefined');
  assert.match(m, /class="atn-muhur"/); assert.match(m, /data-atn-kablo/); assert.match(m, /data-atn-no>01\/05</);
  ['Maket atölyesi', 'Kütüphane', 'Çizim salonu', 'Hesap ofisi', 'Jüri odası', 'İklim laboratuvarı', 'Program masası', 'CAD stüdyosu', 'eskizden yapıya'].forEach((t) => assert.ok(m.includes(t), t));
});

test('kaydırma: alttaki katlar bitmiş, üsttekiler boş, etkin katta evreler sırayla', () => {
  const s = sahne({});
  s.git(0);
  assert.equal(s.el.dataset.a, 0); assert.deepEqual(s.v(0), { cz: 0, in: 0, ic: 0 });
  s.git(0.5);   /* a = 2, q = .5: duvarlar bitti, döşeme iniyor, odalar henüz yok */
  assert.equal(s.el.dataset.a, 2);
  assert.deepEqual(s.v(0), { cz: 1, in: 1, ic: 1 }); assert.deepEqual(s.v(1), { cz: 1, in: 1, ic: 1 });
  const k2 = s.v(2); assert.equal(k2.cz, 1); assert.ok(k2.in > 0 && k2.in < 1, 'döşeme iniyor'); assert.equal(k2.ic, 0);
  assert.deepEqual(s.v(3), { cz: 0, in: 0, ic: 0 }); assert.deepEqual(s.v(4), { cz: 0, in: 0, ic: 0 });
  const y2 = +s.kablo.attrs.y2; assert.ok(y2 > 58 && y2 < 214 - 48, 'kanca etkin kata iniyor: ' + y2);
  assert.equal(s.no.textContent, '03/05');
  assert.equal(s.plan[2].btn.attrs['aria-current'], 'step'); assert.equal(s.plan[1].btn.attrs['aria-current'], 'false');
  assert.ok(s.plan[1].classList.has('atn-gecti') && s.plan[2].classList.has('atn-su'));
  assert.ok(!s.el.classList.has('atn-bitti'), 'vinç henüz çekilmez');
});

test('son: vinç çekilir, ışıklar yanar, ruhsat basılır', () => {
  const s = sahne({});
  s.git(0.999);
  assert.equal(s.el.dataset.a, 4); assert.deepEqual(s.v(4), { cz: 1, in: 1, ic: 1 });
  assert.ok(s.el.classList.has('atn-bitti') && s.el.classList.has('atn-ruhsat'));
  assert.equal(+s.el.style['--isik'], 1); assert.equal(s.no.textContent, '05/05');
  assert.equal(+s.kablo.attrs.y2, 58, 'kanca yukarıda');
});

test('hareket azaltılınca: kaydırma dinlenmez, bina bitmiş çizilir', () => {
  const s = sahne({ sakin: true });
  assert.equal(s.W.dinle.scroll, undefined);
  [0, 1, 2, 3, 4].forEach((k) => assert.deepEqual(s.v(k), { cz: 1, in: 1, ic: 1 }));
  assert.ok(s.el.classList.has('atn-ruhsat'));
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\n  \.atn-track\{height:auto\}\n  \.atn-stage\{position:relative;height:auto;min-height:0\}/);
});

test('telefonda: etkin katın metni listenin altına yazılır', () => {
  const s = sahne({});
  s.git(0.3);
  assert.equal(s.mob.innerHTML, '<strong>oda</strong>metin');
  assert.match(css, /@media \(max-width:900px\)\{[\s\S]*\.atn-mob\{display:block/);
});

test('site rehberi Atölye\'de kenara çekilir', () => {
  const r = read('js/acadia-rehber.js');
  assert.match(r, /\{ q: '#atolye', [^}]*sakla: true/);
  assert.ok(r.indexOf("q: '#formulo'") < r.indexOf("q: '#atolye'") && r.indexOf("q: '#atolye'") < r.indexOf("q: '#medlab'"), 'durak sırası sayfa sırasıyla aynı');
});

summary();
