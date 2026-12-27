/* ==========================================================================
   ACADEX ANALİZ · kaynakça biçimi (analiz/ortak/kaynakca.js → KAYNAKCA), 27.12.2026
   Stat, SEM, PLS ve Power ortak: kaynakça listesi ve metin içi atıflar APA 7, MLA 9 ya da ISO 690 (yazar-tarih) biçiminde yazılır.
   Kaynaklar programlarda APA 7 cümlesi olarak durur (tek doğruluk kaynağı); coz() bu cümleyi alanlarına ayırır, yaz() seçilen
   biçimde yeniden kurar. Çözülemeyen kaynak olduğu gibi kalır: eksik ya da uydurma künye üretilmez.
   Seçim localStorage'da (acadex.analiz.kaynakca); dört program aynı ayarı okur. Tablolar her biçimde APA 7 düzeninde kalır.
   DOM'suz; tests/analiz-kaynakca.js Node'da koşar.
   ========================================================================== */
const KAYNAKCA = (() => {
  'use strict';
  const KEY = 'acadex.analiz.kaynakca';
  const BICIM = { apa: 'APA 7', mla: 'MLA 9', iso: 'ISO 690' };
  let bellek = null;
  const bicim = () => { let v = bellek; try { v = localStorage.getItem(KEY) || v; } catch (e) { /* depolama kapalı */ } return BICIM[v] ? v : 'apa'; };
  const sec = (v) => { bellek = BICIM[v] ? v : 'apa'; try { localStorage.setItem(KEY, bellek); } catch (e) { /* oturumda geçerli */ } return bellek; };

  /* APA cümlesi → alanlar; tanınmayan biçimde null */
  function coz(ham) {
    const s = String(ham).trim(); let m = s.match(/^(.+?) \((\d{4}[a-z]?)\)\. (.+)$/); if (!m) return null;
    const r = { ham: s, yazar: [], yil: m[2] }; let g = m[3];
    const ys = m[1].replace(/,? & /g, ', ').replace(/ ve /g, ', ').replace(/\.$/, '.');
    const re = /([^,]+), ((?:\p{Lu}\p{Ll}?\.(?:-\p{Lu}\.)*\s?)+)(?:, |$)/gu; let y, son = 0;
    while ((y = re.exec(ys))) { r.yazar.push({ soy: y[1].trim(), ad: y[2].trim() }); son = re.lastIndex; }
    if (!r.yazar.length) r.yazar.push({ kurum: ys.replace(/\.$/, '') }); else if (son < ys.length) return null;
    const url = g.match(/\s(https?:\/\/\S+)$/); if (url) { r.url = url[1]; g = g.slice(0, url.index); }
    if ((m = g.match(/^(.+?) \((?:Sürüm|Version) ([^)]+)\) \[[^\]]+\]\.$/))) return Object.assign(r, { tur: 'yazilim', baslik: m[1], surum: m[2] });
    if ((m = g.match(/^(.+?) \[(?:Doktora tezi|Doctoral dissertation), ([^\]]+)\]\.$/))) return Object.assign(r, { tur: 'tez', baslik: m[1], kurulus: m[2] });
    if ((m = g.match(/^(.+?[.?!]) (?:In )?((?:\p{Lu}\. )+[\p{L}-]+(?:,? (?:ve|&) (?:\p{Lu}\. )+[\p{L}-]+)*) \(Eds?\.\), (.+?)(?: içinde)? \((?:s|pp)\. ([\d–]+)\)\. (.+)\.$/u))) return Object.assign(r, { tur: 'bolum', baslik: m[1], editor: m[2].split(/,? (?:ve|&) /), kitap: m[3], sayfa: m[4], yayinevi: m[5] });
    if ((m = g.match(/^(.+?[.?!]) (?:In )?(.+?)(?: içinde)? \((?:s|pp)\. ([\d–]+)\)\. (.+)\.$/))) return Object.assign(r, { tur: 'bolum', baslik: m[1], kitap: m[2], sayfa: m[3], yayinevi: m[4] });
    if ((m = g.match(/^(.+[.?!]) ([^.]+?), (\d+)(?:\(([^)]+)\))?, ([\d–]+)\.?$/))) return Object.assign(r, { tur: 'makale', baslik: m[1], dergi: m[2], cilt: m[3], sayi: m[4] || '', sayfa: m[5] });
    if ((m = g.match(/^(.+?)(?: \((\d+)(?:\. baskı|(?:st|nd|rd|th) ed\.)\))?\. ([^.]+)\.$/))) return Object.assign(r, { tur: 'kitap', baslik: m[1], baski: m[2] || '', yayinevi: m[3] });
    return null;
  }

  const KUCUK = new Set('a an the and but or nor for so yet as at by from in into of off on onto over per to up via with is versus vs'.split(' '));
  /* MLA başlığı: İngilizce eser adında başlık düzeni; kısaltma ve sembollere dokunulmaz */
  const baslikDuzeni = (t) => { const w = t.split(' '); return w.map((k, i) => { const c = k.replace(/[^\p{L}]/gu, ''); if (!c || c !== c.toLowerCase()) return k; const on = i ? w[i - 1] : ':'; if (i && i < w.length - 1 && KUCUK.has(c) && !/[:?.]$/.test(on)) return k; return k.replace(/\p{L}/u, (h) => h.toUpperCase()); }).join(' '); };
  const kes = (t) => t.replace(/\.$/, '');
  const sira = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const bul = (r) => (r.url && r.url.replace(/^https:\/\/doi\.org\//, 'https://doi.org/')) || '';

  function apa(r, tr, i) {
    const A = r.yazar.map((y) => y.kurum || `${y.soy}, ${y.ad}`), n = A.length;
    const Y = n === 1 ? A[0] : tr ? A.slice(0, -1).join(', ') + ' ve ' + A[n - 1] : A.slice(0, -1).join(', ') + ', & ' + A[n - 1];
    const son = (x) => `${/\.$/.test(Y) || !r.yazar[0].kurum ? Y : Y + '.'} (${r.yil}). ${x}${r.url ? ' ' + bul(r) : ''}`;
    if (r.tur === 'makale') return son(`${r.baslik} ${i(r.dergi + ', ' + r.cilt)}${r.sayi ? `(${r.sayi})` : ''}, ${r.sayfa}.`);
    if (r.tur === 'bolum') return tr ? son(`${r.baslik} ${r.editor ? r.editor.join(' ve ') + ' (Ed.), ' : ''}${i(r.kitap)} içinde (s. ${r.sayfa}). ${r.yayinevi}.`) : son(`${r.baslik} In ${r.editor ? r.editor.join(' & ') + (r.editor.length > 1 ? ' (Eds.), ' : ' (Ed.), ') : ''}${i(r.kitap)} (pp. ${r.sayfa}). ${r.yayinevi}.`);
    if (r.tur === 'tez') return son(`${i(r.baslik)} [${tr ? 'Doktora tezi' : 'Doctoral dissertation'}, ${kurulus(r, tr)}].`);
    if (r.tur === 'yazilim') return son(`${i(r.baslik)} (${tr ? 'Sürüm' : 'Version'} ${r.surum}) [${tr ? 'Bilgisayar yazılımı' : 'Computer software'}].`);
    return son(`${i(r.baslik)}${r.baski ? (tr ? ` (${r.baski}. baskı)` : ` (${sira(+r.baski)} ed.)`) : ''}. ${r.yayinevi}.`);
  }
  const kurulus = (r, tr) => (tr ? r.kurulus.replace(/^(\S+) University$/, '$1 Üniversitesi') : r.kurulus.replace(/^(.+) Üniversitesi$/, '$1 University'));

  function mla(r, tr, i) {
    const Y = r.yazar.map((y) => y.kurum || `${y.soy}, ${y.ad}`), d = r.yazar.map((y) => y.kurum || `${y.ad} ${y.soy}`);
    const ya = kes(Y.length === 1 ? Y[0] : Y.length === 2 ? `${Y[0]}, ${tr ? 've' : 'and'} ${d[1]}` : `${Y[0]}, ${tr ? 'vd.' : 'et al.'}`) + '.';
    const t = (x) => baslikDuzeni(x), tir = (x) => (/[?!]$/.test(x) ? `“${t(x)}”` : `“${t(kes(x))}.”`), u = r.url ? ', ' + bul(r).replace(/^https?:\/\/(?!doi)/, '') : '';
    const c = tr ? 'cilt' : 'vol.', no = tr ? 'sayı' : 'no.', ss = tr ? 'ss.' : 'pp.';
    if (r.tur === 'makale') return `${ya} ${tir(r.baslik)} ${i(r.dergi)}, ${c} ${r.cilt}${r.sayi ? `, ${no} ${r.sayi}` : ''}, ${r.yil}, ${/–/.test(r.sayfa) ? ss : tr ? 's.' : 'p.'} ${r.sayfa}${u}.`;
    if (r.tur === 'bolum') return `${ya} ${tir(r.baslik)} ${i(t(r.kitap))}${r.editor ? `, ${tr ? 'editör' : 'edited by'} ${r.editor.join(tr ? ' ve ' : ' and ')}` : ''}, ${r.yayinevi}, ${r.yil}, ${ss} ${r.sayfa}.`;
    if (r.tur === 'tez') return `${ya} ${i(t(r.baslik))}. ${r.yil}. ${kurulus(r, tr)}, ${tr ? 'doktora tezi' : 'PhD dissertation'}.`;
    if (r.tur === 'yazilim') return `${i(r.baslik)}. ${tr ? 'Sürüm' : 'Version'} ${r.surum}, ${r.yazar[0].kurum || kes(ya)}, ${r.yil}${u}.`;
    return `${ya} ${i(t(r.baslik))}. ${r.baski ? (tr ? `${r.baski}. baskı, ` : `${sira(+r.baski)} ed., `) : ''}${r.yayinevi}, ${r.yil}${u}.`;
  }

  function iso(r, tr, i) {
    const B = (x) => x.toLocaleUpperCase('en'), A = r.yazar.map((y) => (y.kurum ? B(y.kurum) : `${B(y.soy)}, ${y.ad}`)), n = A.length;
    const Y = n === 1 ? A[0] : `${A.slice(0, -1).join(', ')} ${tr ? 've' : 'and'} ${A[n - 1]}`, bas = `${Y}, ${r.yil}. `, nok = (x) => (/[.?!]$/.test(x) ? x : x + '.');
    const u = r.url ? (/doi\.org/.test(r.url) ? ` DOI ${bul(r).replace('https://doi.org/', '')}.` : ` ${tr ? 'Erişim' : 'Available from'}: ${r.url}`) : '';
    const c = tr ? 'Cilt' : 'Vol.', no = tr ? 'sayı' : 'no.', ss = tr ? 'ss.' : 'pp.';
    if (r.tur === 'makale') return `${bas}${nok(r.baslik)} ${i(r.dergi)}. ${c} ${r.cilt}${r.sayi ? `, ${no} ${r.sayi}` : ''}, ${/–/.test(r.sayfa) ? ss : tr ? 's.' : 'p.'} ${r.sayfa}.${u}`;
    if (r.tur === 'bolum') return `${bas}${nok(r.baslik)} In: ${r.editor ? r.editor.map((e) => { const p = e.match(/^((?:\p{Lu}\.\s?)+)(.+)$/u); return p ? `${B(p[2])}, ${p[1].trim()}` : B(e); }).join(tr ? ' ve ' : ' and ') + (tr ? ' (ed.). ' : r.editor.length > 1 ? ' (eds.). ' : ' (ed.). ') : ''}${i(r.kitap)}. ${r.yayinevi}, ${ss} ${r.sayfa}.`;
    if (r.tur === 'tez') return `${bas}${i(r.baslik)}. ${tr ? 'Doktora tezi' : 'Doctoral dissertation'}. ${kurulus(r, tr)}.`;
    if (r.tur === 'yazilim') return `${bas}${i(r.baslik)}. ${tr ? 'Sürüm' : 'Version'} ${r.surum}. [${tr ? 'yazılım' : 'software'}].${u}`;
    return `${bas}${i(r.baslik)}. ${r.baski ? (tr ? `${r.baski}. baskı. ` : `${sira(+r.baski)} ed. `) : ''}${r.yayinevi}.${u}`;
  }

  /* kaynak cümlesi → seçilen biçim. o: { bicim, dil: 'tr'|'en', egik: [aç, kapa] (yoksa düz metin) } */
  function yaz(ham, o = {}) {
    const r = coz(ham), b = o.bicim || bicim(), tr = o.dil !== 'en', e = o.egik; if (!r) return String(ham);
    const i = (x) => (e ? e[0] + x + e[1] : x);
    return (b === 'mla' ? mla : b === 'iso' ? iso : apa)(r, tr, i);
  }
  const duzSira = (t) => t.replace(/<[^>]+>|\*/g, '').toLocaleLowerCase('en');
  const liste = (L, o) => L.map((k) => yaz(k, o)).sort((a, b) => duzSira(a).localeCompare(duzSira(b), o && o.dil === 'en' ? 'en' : 'tr'));

  /* metin içi atıf: (Levene, 1960) → ISO (Levene 1960) → MLA (Levene). "Hayes (2022)" anlatı atfı ISO'da aynı, MLA'da yılsız.
     Yalnız bilinen soyadlarla başlayan atıflar değişir (bilinen: coz() ile çıkarılmış soyadlar); sayılar ve istatistikler değişmez. */
  function atif(metin, L, b = bicim()) {
    if (b === 'apa' || !metin) return metin; const soy = new Set(); (L || []).forEach((k) => { const r = coz(k); if (r) r.yazar.forEach((y) => soy.add(y.kurum || y.soy)); });
    const bilinen = (t) => [...soy].some((s) => t.startsWith(s));
    return String(metin).replace(/\(([^()]*\d{4}[a-z]?[^()]*)\)/g, (tum, ic) => {
      const yalniz = ic.match(/^(\d{4}[a-z]?)$/); if (yalniz) return tum;
      const p = ic.split('; ').map((x) => { const m = x.match(/^(.+?), (\d{4}[a-z]?)$/); return m && bilinen(m[1]) ? (b === 'mla' ? m[1] : `${m[1]} ${m[2]}`).replace(/,? & /g, ' and ') : x; });
      return `(${p.join('; ')})`; }).replace(/(\p{Lu}[\p{L}'’-]+(?:(?: ve | and |, )\p{Lu}[\p{L}-]+)*(?: vd\.| ve ark\.| et al\.)?(?:'[a-zığüşöç]+)?) \((\d{4}[a-z]?)\)/gu, (tum, ad, y) => (b === 'mla' && bilinen(ad.replace(/^.*(?:^| )(?=\p{Lu})/u, (x) => x)) ? ad : tum));
  }
  const secHTML = (id) => `<label class="f">Kaynakça biçimi<select id="${id}">${Object.entries(BICIM).map(([k, v]) => `<option value="${k}"${k === bicim() ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`;
  return { BICIM, bicim, sec, coz, yaz, liste, atif, secHTML, KEY };
})();
if (typeof module !== 'undefined') module.exports = KAYNAKCA;
