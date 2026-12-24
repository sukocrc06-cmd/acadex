/* ==========================================================================
   ACADEX — TEST YARDIMCISI: edge function'lardan fonksiyon cikarimi
   (tests/_ts-extract.js)

   Edge function'lar Deno dosyalari: tepe seviyede uzak import ve serve()
   cagrisi var, bu yuzden Node icinde butun halde yuklenemezler. Bu yardimci
   dosyayi TypeScript ile JS'e cevirip SADECE istenen tepe-seviye bildirimleri
   dengeli tarama ile kesip izole bir kapsamda degerlendirir.

   Neden kopyalamak yerine cikarim: prompt/fonksiyon kaynak dosyada
   degistiginde test ya yeni davranisi olcer ya ACIK HATA verir — sessizce
   eski bir kopyayi test etmeye devam etmez.

   Kullanim:
     const { loadFromSource } = require('./_ts-extract.js');
     const fns = loadFromSource('supabase/functions/x/index.ts', ['foo','BAR']);
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');

let ts;
try {
  ts = require('typescript');
} catch (_e) {
  console.error(
    '\nBu test `typescript` paketine ihtiyac duyuyor (edge function u JS ye cevirmek icin).\n' +
    'Repo kokunde bir kez:\n\n' +
    '  npm init -y\n' +
    '  npm install --save-dev typescript\n' +
    '  echo "node_modules/" >> .gitignore\n\n' +
    'Bonus: ayni paket edge function larini tip kontrolunden gecirmeyi de saglar:\n' +
    '  npx tsc --noEmit --skipLibCheck --target es2022 --module esnext \\\n' +
    '      --moduleResolution bundler supabase/functions/summarize-document/index.ts\n'
  );
  process.exit(1);
}

/**
 * Kaynak tarayici: string/yorum iceriklerini atlayarak ilerler ve her konumda
 * parantez/brace/bracket derinligini bildirir. Bir `function f(a)` bildiriminde
 * parametre parantezi kapandiginda toplam derinlik sifira doner — gövde daha
 * baslamamistir — bu yuzden sayaclar TURE GORE ayri tutulur.
 */
// Bir '/' karakterinden ONCE gelen bu isaretlerden biri varsa, o '/' bolme
// degil REGEX LITERAL baslatiyor demektir. Gerekli: js/dashboard.js icindeki
// escapeHtml gibi fonksiyonlar `/"/g` ve `/'/g` regexleri tasiyor; naif bir
// tarayici o tirnagi string baslangici sanip parantez sayimini kaybediyor
// (gercekten oldu — bu testler ilk kosusta tam burada patladi).
const REGEX_PRECEDERS = new Set([
  '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';',
  '+', '-', '*', '%', '~', '^', '<', '>', null
]);
const REGEX_PRECEDING_KEYWORDS = /\b(return|typeof|instanceof|in|of|new|delete|void|do|else|case|yield|await)$/;

function scanFrom(js, start, onChar) {
  let i = start;
  let paren = 0, brace = 0, bracket = 0;
  let inStr = null, inLineComment = false, inBlockComment = false;
  let prevSignificant = null;   // son anlamli karakter (bosluk/yorum harici)

  while (i < js.length) {
    const c = js[i], n = js[i + 1];

    if (inLineComment) { if (c === '\n') inLineComment = false; i++; continue; }
    if (inBlockComment) { if (c === '*' && n === '/') { inBlockComment = false; i += 2; continue; } i++; continue; }
    if (inStr) {
      if (c === '\\') { i += 2; continue; }
      if (c === inStr) { inStr = null; prevSignificant = c; }
      i++; continue;
    }

    if (c === '/' && n === '/') { inLineComment = true; i += 2; continue; }
    if (c === '/' && n === '*') { inBlockComment = true; i += 2; continue; }

    if (c === '"' || c === "'" || c === '`') { inStr = c; prevSignificant = c; i++; continue; }

    // Regex literal mi?
    if (c === '/') {
      const before = js.slice(Math.max(0, i - 12), i).replace(/\s+$/, '');
      const isRegex = REGEX_PRECEDERS.has(prevSignificant) || REGEX_PRECEDING_KEYWORDS.test(before);
      if (isRegex) {
        i++;                                   // acilis '/' gecildi
        let inClass = false;
        while (i < js.length) {
          const r = js[i];
          if (r === '\\') { i += 2; continue; }
          if (r === '[') inClass = true;
          else if (r === ']') inClass = false;
          else if (r === '/' && !inClass) { i++; break; }
          else if (r === '\n') break;          // kapanmamis regex — vazgec
          i++;
        }
        while (i < js.length && /[a-z]/.test(js[i])) i++;   // bayraklar (g, i, u, ...)
        prevSignificant = '/';
        continue;
      }
    }

    if (c === '(') paren++; else if (c === ')') paren--;
    else if (c === '{') brace++; else if (c === '}') brace--;
    else if (c === '[') bracket++; else if (c === ']') bracket--;

    if (!/\s/.test(c)) prevSignificant = c;

    const stop = onChar(c, i, { paren, brace, bracket });
    if (stop !== undefined) return stop;
    i++;
  }
  return -1;
}

/** `function NAME(...) {...}` veya `const NAME = ...;` bildiriminin tamamini keser. */
function sliceDeclaration(js, name) {
  // `async` DAHIL edilir. Eski hali sadece `function NAME(` ariyordu, yani
  // bir `async function` keserken `async` kelimesini disarida birakiyor ve
  // govdedeki `await` "SyntaxError: await is only valid in async functions"
  // veriyordu — fonksiyonda hicbir sorun yokken. (06.10.2026,
  // serverErrorMessage.)
  const fnM = js.match(new RegExp(`(async\\s+)?function\\s+${name}\\s*\\(`));
  const constM = js.match(new RegExp(`const\\s+${name}\\s*=`));

  if (fnM) {
    const bodyStart = scanFrom(js, fnM.index, (c, i, d) =>
      (c === '{' && d.paren === 0 && d.brace === 1) ? i : undefined);
    if (bodyStart === -1) throw new Error(`'${name}': fonksiyon gövdesi bulunamadi.`);
    const end = scanFrom(js, bodyStart, (c, i, d) =>
      (c === '}' && d.brace === 0) ? i + 1 : undefined);
    if (end === -1) throw new Error(`'${name}': fonksiyon gövdesi kapanmadi.`);
    return js.slice(fnM.index, end);
  }

  if (constM) {
    const end = scanFrom(js, constM.index, (c, i, d) =>
      (c === ';' && d.paren === 0 && d.brace === 0 && d.bracket === 0) ? i + 1 : undefined);
    if (end === -1) throw new Error(`'${name}': const bildirimi ';' ile bitmiyor.`);
    return js.slice(constM.index, end);
  }

  throw new Error(
    `'${name}' bildirimi bulunamadi.\n` +
    `Yeniden adlandirilmis veya tasinmis olabilir — bu test guncellenmeli.`
  );
}

/* KAYNAK OKUMA — SATIR SONU NORMALIZE EDILIR (18.10.2026).

   Bu dosyadaki testlerin cogu kaynagin SEKLINE bakiyor: "su talimat prompt'ta
   duruyor mu", "clampCompletion once lane sonra tavan mi aliyor". Bu
   kontroller cok satirli dize ve regex ile yazili, yani `\n` varsayiyor.

   Edge function'lar GitHub web arayuzunden Windows'tan yuklendigi icin repo
   blob'u CRLF tasiyor (.gitattributes'taki `* text=auto` web yuklemesine
   islemiyor: blob API ile dogrudan yaziliyor). Sonuc: `/NOT yours to\nrewrite/`
   gibi her kontrol, kaynak DOGRU oldugu halde dusuyor — summary-quality.js'te
   dokuz, chat-retrieval.js'te bir basarisizlik tam buydu. Hepsi "kod bozuk"
   gibi gorunup aslinda satir sonundan geliyordu.

   Repoyu bir kez LF'ye cevirmek bunu kalici cozmez: bir sonraki web yuklemesi
   CRLF'i geri getirir. Bu yuzden normalize okuma tarafinda yapiliyor — test
   ne okudugunu kontrol ediyorsa, satir sonu bicimini degil ICERIGI kontrol
   etmeli. */
/* ...VE OKUMANIN TAMAMI ICIN GECERLI. Testlerin cogu kaynagi readSource ile
   degil, kendi `fs.readFileSync(..., 'utf8')` cagrisiyla okuyor
   (summary-quality, chat-retrieval, model-registry, scope-check). Her birini
   tek tek degistirmek yerine okuma burada normalize ediliyor: bu dosya her
   test tarafindan zaten require ediliyor, yani yama testler dosyalara
   bakmadan once yerine oturuyor — yeni yazilan testler de bedava korunuyor.

   Yama SADECE metin okumalarini (encoding verilmis, string donen cagrilari)
   sariyor; Buffer donen cagrilar dokunulmadan geciyor. */
const CR = String.fromCharCode(13);
const LF = String.fromCharCode(10);
const _origReadFileSync = fs.readFileSync;
/* V1 RELEASE SAFETY FREEZE (24.12.2026): V1 kapsam sabitleri YAYIN dosyalarında KAPALI/KESİN-DEĞİL durumdadır (sunucu V1_MODEL_DUZENLEME_ACIK=false, istemci BOLUM_ADI_KESIN=false). Mevcut testlerin çoğu model destekli
   düzenleme yollarını ve sözcüksel bölüm-kaybı P0'ını sınar (ürün kodu silinmedi, tek sabitle geri açılır): bu testler yüklenen KOPYADA sabitleri açık okur; YAYIN dosyası değişmez. V1 davranışını sınayan testler
   `V1_KAPALI_KALSIN=1` ile çalışır ve gerçek (kapalı) kaynağı okur (tests/v1-guvenlik-kilit.js, tests/_v1-*.js). */
const V1_ACIK = [['supabase/functions/sunum-research/index.ts', 'const V1_MODEL_DUZENLEME_ACIK = false', 'const V1_MODEL_DUZENLEME_ACIK = true'], ['js/acadex-ink.js', 'var BOLUM_ADI_KESIN = false;', 'var BOLUM_ADI_KESIN = true;'], ['js/acadex-ink.js', 'var MATEMATIK_V1_KISIT = true;', 'var MATEMATIK_V1_KISIT = false;']];
fs.readFileSync = function (file, options) {
  let out = _origReadFileSync.call(fs, file, options);
  if (typeof out !== 'string') return out;
  out = out.split(CR + LF).join(LF);
  if (process.env.V1_KAPALI_KALSIN !== '1') {      /* '1' = hepsi kapalı kalır; 'model,bolum,mat' listesi = yalnız o politikalar kapalı kalır (test kategorilemesi), ötekiler eski davranışı okur */
    const kal = String(process.env.V1_KAPALI_KALSIN || '').split(','), f = String(file).split('\\').join('/');
    V1_ACIK.forEach(([yol, a0, b0], i) => { if (kal.indexOf(['model', 'bolum', 'mat'][i]) < 0 && f.endsWith(yol) && out.indexOf(a0) >= 0) out = out.split(a0).join(b0); }); }
  return out;
};

function readSource(relativePath) {
  const abs = path.isAbsolute(relativePath)
    ? relativePath
    : path.join(__dirname, '..', relativePath);
  return fs.readFileSync(abs, 'utf8');
}

/** Verilen .ts dosyasindan adi gecen bildirimleri cikarip bir nesne olarak doner. */
function loadFromSource(relativePath, names) {
  const abs = path.isAbsolute(relativePath)
    ? relativePath
    : path.join(__dirname, '..', relativePath);
  if (!fs.existsSync(abs)) throw new Error(`Kaynak bulunamadi: ${abs}`);
  const js = ts.transpileModule(readSource(abs), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
  }).outputText;
  const body = names.map(n => sliceDeclaration(js, n)).join('\n\n');
  return new Function(`${body}\nreturn { ${names.join(', ')} };`)();
}

/** Kucuk test kosucusu — iki test dosyasi da bunu paylasiyor. */
// ASYNC TESTLER (2026-10-04 bulgusu):
// Eski hali `fn()` diyip donen degeri atiyordu. Bir test `async` ise fn()
// aninda bir Promise donuyor, hicbir assert henuz calismamis oluyor ve test
// "ok" sayiliyordu. Yani async testler HER ZAMAN yesildi — icindeki assert
// patlasa bile. Tam da bu yuzden, per-model pacer refactor'unde model
// argumani eksik kalan uc acquire testi hata vermeden gecti.
//
// Artik thenable donen testler bekleniyor ve summary() onlari topluyor.
// Senkron testlerin ciktisi eskisi gibi aninda basiliyor; async olanlarin
// sonucu en sona dusuyor (siralama degisir, dogruluk degismez).
//
// ASYNC TESTLER SIRAYLA KOSAR (2026-10-05 bulgusu):
// Ilk hali butun async testleri hemen baslatip summary() de Promise.all ile
// bekliyordu. Pacer testleri ise sureyi DUVAR SAATIYLE olcuyor:
//
//     let t0 = Date.now();
//     await p.acquire(1000, M_A);
//     assert.ok(Date.now() - t0 < 100, 'bos butcede beklememeliydi');
//
// `await` olay dongusunu birakiyor, bu arada dosyanin geri kalanindaki
// SENKRON testler calisiyor, ve onlarin suresi acquire in beklemesi olarak
// olculuyor. Cloze sizma testleri eklenince (92ms senkron is) uc pacer testi
// bu yuzden dustu — pacer da, yeni testler de dogruydu, olcum aletinde
// kusur vardi. Tek is parcacikli bir dongude "hizli dondu mu" sorusu ancak
// baska hicbir sey calismiyorken sorulabilir.
//
// Bu yuzden async testler CAGRILMADAN once kuyruga alinir ve senkron
// testlerin tamami bittikten sonra, teker teker, summary() icinde kosar.
// Tespit fn.constructor.name ile yapilir; `async` ilan edilmemis ama yine de
// Promise donen bir test eski yoldan (hemen baslayarak) islenir.
function makeRunner() {
  const state = { passed: 0, skipped: 0 };
  // #94 F-06: test gövdesi "ATLANDI" satırı yazıp dönerse o test GEÇTİ sayılmaz.
  // Önce `ok` + "N test gecti" içinde sayılıyordu (sunum-inceleme-yonlendirme C1:
  // 1 atlanan, 20 gecti). Sıra korunur: senkron ve async (sırayla koşan) testlerde
  // satır o testin içinde yazılır; async ilan edilmemiş thenable'lar eşzamanlı
  // koştuğu için ayrıştırılamaz ve eskisi gibi sayılır.
  let atla = null;
  const log0 = console.log;
  console.log = function () {
    if (atla && /^\s*(?:·\s*)?ATLANDI\b/.test(String(arguments[0]))) atla.v = true;
    return log0.apply(console, arguments);
  };
  const deferred = [];   // async test thunk'lari — henuz CAGRILMADI
  const started = [];    // async ilan edilmemis ama thenable donenler

  const pass = (name, sk) => {
    if (sk && sk.v) { state.skipped++; log0(`  atla  ${name}  (ATLANDI — gecti sayilmadi)`); return; }
    state.passed++; log0(`  ok    ${name}`);
  };
  const fail = (name, e) => {
    console.error(`  FAIL  ${name}\n        ${e && e.message ? e.message : e}`);
    process.exitCode = 1;
  };

  function test(name, fn) {
    if (fn && fn.constructor && fn.constructor.name === 'AsyncFunction') {
      deferred.push({ name, fn });
      return;
    }
    let result;
    const sk = atla = { v: false };
    try {
      result = fn();
    } catch (e) {
      atla = null;
      fail(name, e);
      return;
    }
    atla = null;
    if (result && typeof result.then === 'function') {
      started.push(result.then(() => pass(name), (e) => fail(name, e)));
      return;
    }
    pass(name, sk);
  }

  async function summary() {
    if (started.length) await Promise.all(started);
    if (deferred.length) {
      console.log(`\n  (${deferred.length} async test sirayla kosuyor)\n`);
      for (const { name, fn } of deferred) {
        const sk = atla = { v: false };
        try {
          await fn();
          atla = null;
          pass(name, sk);
        } catch (e) {
          atla = null;
          fail(name, e);
        }
      }
    }
    log0(`\n${state.passed} test gecti${state.skipped ? `, ${state.skipped} atlandi` : ''}${process.exitCode ? ' (BASARISIZ olanlar var)' : ''}\n`);
  }

  return { test, summary, state };
}

module.exports = { loadFromSource, readSource, sliceDeclaration, scanFrom, makeRunner };
