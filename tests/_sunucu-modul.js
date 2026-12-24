/* v3.1: sunum-research sunucu modülünü GERÇEK bağımlılıklarıyla yükler (Deno sahte, importlar atılır, Deno.serve'den önceki üst düzey kod çalışır) ve adı verilen sembolleri döndürür.
   Dilimleyen testlerde (regex ile kırpılmış kum havuzu) eksik kalan bağımlılıklar (yakinKopya, sameStory …) için tek, ortak yol. */
'use strict';
const ts = require('typescript');
const { readSource } = require('./_ts-extract.js');
const modul = (adlar) => {
  let S = readSource('supabase/functions/sunum-research/index.ts'); const i = S.indexOf('\nDeno.serve('); if (i < 0) throw new Error('Deno.serve bulunamadi'); S = S.slice(0, i);
  S = S.replace(/^import[^\n]*\n/gm, '').replace(/^export\s+/gm, '');
  const js = ts.transpileModule(S + '\n;globalThis.__AD = {' + adlar.map((n) => n + ':(typeof ' + n + "!=='undefined'?" + n + ':undefined)').join(',') + '};', { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const Deno = { env: { get: () => undefined }, serve() {}, readTextFileSync() { return ''; } };
  return new Function('Deno', 'createClient', 'global', js + '\n;return globalThis.__AD;')(Deno, () => ({}), globalThis);
};
module.exports = { modul };
