/* Acadex Çeviri · tarayıcıda çeviri işçisi (Web Worker). Metin cihazdan ÇIKMAZ.
   Motor: Bergamot (MPL-2.0) · modeller: Mozilla Firefox Translations (MPL-2.0), değiştirilmeden. */
'use strict';
var DEPO = 'acadex-ceviri-model-1', servis = null, modeller = {}, kur = null;
/* sıkıştırılmış boylar (gerçek inen bayt) */
var DOSYA = {
  'en-tr': { ad: ['model.gz.bin', 'lex.gz.bin', 'vocab.gz.bin'], boy: [13150692, 1513197, 394002] },
  'tr-en': { ad: ['model.gz.bin', 'lex.gz.bin', 'vocab.gz.bin'], boy: [12359071, 2376694, 409851] }
}, WASM_BOY = 1822309;
var YEDEK = { int8_prepare_a: 'int8PrepareAFallback', int8_prepare_b: 'int8PrepareBFallback', int8_prepare_b_from_transposed: 'int8PrepareBFromTransposedFallback', int8_prepare_b_from_quantized_transposed: 'int8PrepareBFromQuantizedTransposedFallback', int8_prepare_bias: 'int8PrepareBiasFallback', int8_multiply_and_add_bias: 'int8MultiplyAndAddBiasFallback', int8_select_columns_of_b: 'int8SelectColumnsOfBFallback' };

/* gerçek inen bayt sayılır; dosya cihazda saklanır, sonraki açılışta internet istemez */
async function indir(yol, say) {
  var u = new URL(yol, self.location).href, d = null, r = null;
  try { d = await caches.open(DEPO); r = await d.match(u); } catch (e) { /* özel pencere: saklamadan sür */ }
  if (!r) { r = await fetch(u); if (!r.ok) throw new Error('indirilemedi: ' + yol.split('/').pop() + ' (' + r.status + ')'); }
  else d = null;
  var o = r.body.getReader(), P = [], n = 0, x; while (!(x = await o.read()).done) { P.push(x.value); n += x.value.length; say(x.value.length); }
  var b = new Uint8Array(n), k = 0; P.forEach(function (p) { b.set(p, k); k += p.length; });
  if (d) try { await d.put(u, new Response(b.slice(), { headers: { 'Content-Type': 'application/octet-stream' } })); } catch (e) { /* yer yok */ }
  return ac(b);
}
/* dosyalar .gz.bin olarak durur; açma tarayıcının kendi açıcısıyla */
async function ac(b) {
  if (typeof DecompressionStream === 'undefined') throw new Error('eski-tarayici');
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
function kurulum(say) {
  return kur || (kur = new Promise(function (tamam, hata) {
    indir('bergamot-wasm.gz.bin', say).then(function (b) {
      self.Module = { instantiateWasm: function (info, al) {
        var g = {}; Object.keys(YEDEK).forEach(function (k) { g[k] = function () { return self.Module.asm[YEDEK[k]].apply(null, arguments); }; });
        WebAssembly.instantiate(b, Object.assign({}, info, { wasm_gemm: g })).then(function (r) { al(r.instance); }, hata); return {};
      }, onRuntimeInitialized: function () { servis = new self.Module.BlockingService({ cacheSize: 0 }); tamam(); } };
      importScripts('bergamot.js');
    }).catch(function (e) { kur = null; hata(e); });
  }));
}
function bellek(b, hiza) { var m = new self.Module.AlignedMemory(b.byteLength, hiza); m.getByteArrayView().set(b); return m; }
async function yukle(yon) {
  if (modeller[yon]) return;
  var T = DOSYA[yon], top = T.boy.reduce(function (a, b) { return a + b; }, servis ? 0 : WASM_BOY), inen = 0, son = 0;
  var say = function (n) { inen += n; var t = Date.now(); if (t - son > 80 || inen >= top) { son = t; postMessage({ tur: 'iner', inen: inen, top: top }); } };
  var S = await Promise.all([kurulum(say)].concat(T.ad.map(function (a) { return indir('../model/' + yon + '/' + a, say); })));
  var L = new self.Module.AlignedMemoryList(); L.push_back(bellek(S[3], 64));
  Object.keys(modeller).forEach(function (k) { modeller[k].delete(); delete modeller[k]; });   /* tek model bellekte: telefon */
  modeller[yon] = new self.Module.TranslationModel(['beam-size: 1', 'normalize: 1.0', 'word-penalty: 0', 'cpu-threads: 0', 'gemm-precision: int8shiftAlphaAll', 'skip-cost: true', 'alignment: soft', 'quiet: true', 'quiet-translation: true', 'max-length-break: 128', 'mini-batch-words: 1024', 'workspace: 128', 'max-length-factor: 2.0'].join('\n'), bellek(S[1], 256), bellek(S[2], 64), L, null);
}
function cevir(yon, metinler) {
  var M = self.Module, g = new M.VectorString(), o = new M.VectorResponseOptions();
  metinler.forEach(function (t) { g.push_back(t); o.push_back({ alignment: false, html: true, qualityScores: false }); });
  var r = servis.translate(modeller[yon], g, o), s = metinler.map(function (_, i) { return r.get(i).getTranslatedText(); });
  r.delete(); g.delete(); o.delete(); return s;
}
self.onmessage = function (e) {
  var d = e.data;
  Promise.resolve().then(function () { return yukle(d.yon); }).then(function () { return d.is === 'cevir' ? cevir(d.yon, d.metinler) : true; })
    .then(function (s) { postMessage({ id: d.id, sonuc: s }); }, function (x) { postMessage({ id: d.id, hata: String(x && x.message || x) }); });
};
