/* ==========================================================================
   ACADEX — Dentis Lab 3B ağız verisi üretici (tools/dentis-agiz.js), 04.12.2026
   Anatomi Lab'ın Z-Anatomy paketlerinden (labs/anatomi/data/ax-iskelet.js, ax-organ.js; CC BY-SA 4.0)
   yalnız ağız parçalarını çıkarır: 28 diş, maksilla, mandibula, diş eti, dil.
   Meshopt sıkıştırması Anatomi Lab'daki satır içi çözücüyle açılır; çıktı sıkıştırmasız 16 bit nicelenmiş:
     labs/dentis/data/dn-agiz.js → window.AXDENTIS_AGIZ = { lisans, parca: [{ n, t, fdi?, mn, ex, v (b64 Uint16 xyz), i (b64 Uint16) }] }
   Çalıştırma: node tools/dentis-agiz.js   (anatomi verisi değişirse yeniden üret)
   ========================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'labs/anatomi/index.html'), 'utf8').split(/\r?\n/);
const bas = html.findIndex((l) => l.startsWith('var MeshoptDecoder = (function () {'));
let son = bas + 1; while (!/^\}\)\(\);/.test(html[son])) son++;
const ctx = vm.createContext({ WebAssembly, console, Uint8Array, Promise });
vm.runInContext(html.slice(bas, son + 1).join('\n') + '\nthis.MD = MeshoptDecoder;', ctx);
const MD = ctx.MD;

/* FDI: Z-Anatomy adı → numara (.r = hastanın sağı → çeyrek 1/4, .l → 2/3) */
const DIS = { 'medial incisor': 1, 'lateral incisor': 2, 'canine': 3, 'first premolar': 4, 'second premolar': 5, 'first molar tooth': 6, 'second molar tooth': 7 };
const fdiOf = (n) => { const m = /^(Upper|Lower) (.+)\.(r|l)$/.exec(n); if (!m || !DIS[m[2]]) return null; const q = m[1] === 'Upper' ? (m[3] === 'r' ? 1 : 2) : (m[3] === 'r' ? 4 : 3); return q * 10 + DIS[m[2]]; };
const ISTE = { iskelet: (n) => /^(Maxilla\.[rl]|Mandible)$/.test(n) || fdiOf(n), organ: (n) => /^(Gingiva|Tongue)$/.test(n) };

(async () => {
  await MD.ready;
  const parca = [];
  for (const k of ['iskelet', 'organ']) {
    const s = fs.readFileSync(path.join(ROOT, 'labs/anatomi/data/ax-' + k + '.js'), 'utf8');
    const buf = new Uint8Array(Buffer.from(s.slice(s.indexOf('"') + 1, s.lastIndexOf('"')), 'base64'));
    const jl = new DataView(buf.buffer).getUint32(0, true), items = JSON.parse(Buffer.from(buf.subarray(4, 4 + jl)).toString());
    const base = 4 + jl + ((4 - (4 + jl) % 4) % 4);
    for (const it of items) {
      if (!ISTE[k](it.n)) continue;
      const Qv = new Uint16Array(it.nv * 4); MD.decodeVertexBuffer(new Uint8Array(Qv.buffer), it.nv, 8, buf.subarray(base + it.vo, base + it.vo + it.vl));
      const I = new Uint32Array(it.ni); MD.decodeIndexBuffer(new Uint8Array(I.buffer), it.ni, 4, buf.subarray(base + it.io, base + it.io + it.il));
      const v = new Uint16Array(it.nv * 3); for (let i = 0; i < it.nv; i++) for (let j = 0; j < 3; j++) v[i * 3 + j] = Qv[i * 4 + j];
      const fdi = fdiOf(it.n), t = fdi ? 'dis' : /Gingiva/.test(it.n) ? 'diseti' : /Tongue/.test(it.n) ? 'dil' : 'kemik';
      parca.push({ n: it.n, t, fdi: fdi || undefined, mn: it.mn, ex: it.ex, v: Buffer.from(v.buffer).toString('base64'), i: Buffer.from(new Uint16Array(I).buffer).toString('base64') });
    }
  }
  parca.sort((a, b) => (a.fdi || 0) - (b.fdi || 0));
  const veri = { lisans: 'Z-Anatomy (github.com/Z-Anatomy/Models-of-human-anatomy) · BodyParts3D (DBCLS) · CC BY-SA 4.0. tools/dentis-agiz.js ile üretildi.', parca };
  const out = '/* Üretilmiş dosya: elle düzenleme. node tools/dentis-agiz.js · ' + veri.lisans + ' */\nwindow.AXDENTIS_AGIZ = ' + JSON.stringify(veri) + ';\n';
  fs.writeFileSync(path.join(ROOT, 'labs/dentis/data/dn-agiz.js'), out);
  console.log('parça', parca.length, 'diş', parca.filter((p) => p.fdi).length, 'boyut', (out.length / 1024).toFixed(0) + ' KB');
})();
