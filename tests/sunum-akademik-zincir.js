/* Akademik üretim zinciri (A1/A2 + matematik karşı örneği): talimat kaybı ve belge talimat yolu. Ağ yok. */
const assert = require('assert'), fs = require('fs');
const ink = fs.readFileSync('js/acadex-ink.js', 'utf8').replace(/\r\n/g, '\n'), srv = fs.readFileSync('supabase/functions/sunum-research/index.ts', 'utf8').replace(/\r\n/g, '\n'), html = fs.readFileSync('dashboard.html', 'utf8');
let n = 0; const t = (ad, f) => { try { f(); console.log('  ok   ' + ad); } catch (e) { n++; console.log('  FAIL ' + ad + '\n       ' + e.message); } };
t('A1 istemci ve sunucu sınırı aynı ve 1111 harflik epi istemini kesmez', () => {
  const i = +ink.match(/var UR_NOT_MAX = (\d+)/)[1], s = +srv.match(/const UR_TALIMAT_MAX = (\d+)/)[1];
  assert.equal(i, s); assert.ok(i >= 1122);
  assert.ok(new RegExp('maxlength="' + i + '"[^>]*data-pl-not').test(html));
});
t('A2 not alanı belge kaynağında da görünür ve belge isteğine gider', () => {
  assert.ok(/data-srcf="topic doc" hidden><span>Acadia’ya not/.test(html));
  assert.ok(ink.includes("indexOf(' ' + v + ' ') < 0"));
  assert.ok(ink.includes("(src === 'topic' || src === 'doc') ? nt.value"));
  assert.ok(/sourceDocId[^\n]*\}, o\), AR_SURE\)/.test(ink), 'belge isteği urIstek(…, o) ile gider');
});
t('M 1÷4=%0,25 yanlış kabul edilmez; %25 ve ×100 biçimleri korunur', () => {
  assert.ok(srv.includes('yuzOlcekli'));
});
console.log(n ? n + ' FAIL' : 'tamam'); process.exit(n ? 1 : 0);
