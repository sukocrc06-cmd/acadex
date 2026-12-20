/* ==========================================================================
   Acadex SEM · rapor çıktıları (sem-rapor.js), Faz 6 · 18.12.2026
   - Word (.docx): kendi OOXML yazıcımız + sıkıştırmasız (STORE) ZIP; dış kütüphane yok, ağ isteği yok.
     Tablolar APA 7 biçiminde (üst/alt ve başlık altı çizgisi, dikey çizgi yok), diyagram PNG olarak gömülür.
   - Excel (.xlsx): SheetJS (veri okumada zaten tembel yüklenen kütüphane) ile her kart bir sayfa; sayılar sayı olarak yazılır.
   - Kart HTML'i → yapı: başlıklar, tablolar (başlık/sütun/satır), dipnot ve APA paragrafları (kartParcala; DOM gerekir).
   DOM dışı kısımlar (zip, crc, docx XML) Node'da da çalışır (testler vm ile yükler).
   ========================================================================== */
const RAPOR = (() => {
  'use strict';
  let RDIL = 'tr', RVRG = false, RBOL = '';   /* 20.12.2026 Türkçe tez biçimi: meta.ondalik === ',' → ondalık virgül (yalnız sayılarda), meta.bolum → YÖK numarası (Tablo 4.1, Şekil 4.1) */
  const vrg = (s) => (RVRG ? String(s ?? '').split(/(\s+)/).map((t) => (/https?:|doi|www\.|^10\.\d{4,}|\bv\d/i.test(t) ? t : t.replace(/(^|[^\w.,])(-?\d*)\.(\d)/g, (m, a, b, c) => `${a}${b},${c}`))).join('') : s);
  const noYaz = (no) => (RBOL ? `${RBOL}.${no}` : String(no));   /* Faz 7: docx() çağrısının dili (Tablo/Table, Şekil/Figure, Not./Note., w:lang) */
  /* ---------- ZIP (STORE) ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const utf8 = (s) => new TextEncoder().encode(s);
  /* dosyalar: [{ ad, veri: string | Uint8Array }] → Uint8Array (zip) */
  function zip(dosyalar) {
    const parca = [], merkez = []; let ofs = 0;
    const u16 = (v) => [v & 0xff, (v >>> 8) & 0xff], u32 = (v) => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];
    for (const d of dosyalar) {
      const ad = utf8(d.ad), b = typeof d.veri === 'string' ? utf8(d.veri) : d.veri, c = crc32(b);
      const yerel = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(b.length), ...u32(b.length), ...u16(ad.length), ...u16(0)]);
      parca.push(yerel, ad, b);
      merkez.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(b.length), ...u32(b.length), ...u16(ad.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(ofs)]), ad);
      ofs += yerel.length + ad.length + b.length;
    }
    const mBoy = merkez.reduce((s, x) => s + x.length, 0), son = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(dosyalar.length), ...u16(dosyalar.length), ...u32(mBoy), ...u32(ofs), ...u16(0)]);
    const hepsi = [...parca, ...merkez, son], out = new Uint8Array(hepsi.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of hepsi) { out.set(x, p); p += x.length; } return out;
  }
  /* ---------- Word (.docx) ---------- */
  const x = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const kosu = (metin, o = {}) => `<w:r><w:rPr>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : ''}</w:rPr><w:t xml:space="preserve">${x(metin)}</w:t></w:r>`;
  /* *eğik* ve **kalın** işaretli basit metin → koşular */
  const zengin = (metin, o = {}) => String(metin).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map((p) => (p.startsWith('**') ? kosu(p.slice(2, -2), Object.assign({}, o, { b: true })) : p.startsWith('*') ? kosu(p.slice(1, -1), Object.assign({}, o, { i: true })) : kosu(p, o))).join('');
  const para = (icerik, o = {}) => `<w:p><w:pPr>${o.stil ? `<w:pStyle w:val="${o.stil}"/>` : ''}${o.hizala ? `<w:jc w:val="${o.hizala}"/>` : ''}<w:spacing w:before="${o.once ?? 0}" w:after="${o.sonra ?? 120}"/>${o.sayfaSonu ? '<w:pageBreakBefore/>' : ''}</w:pPr>${icerik}</w:p>`;
  function tabloXml(t, no) {
    const kol = Math.max(...[t.bas, ...t.satirlar].map((r) => r.length)), cizgi = (ust, alt) => `<w:tcBorders>${ust ? '<w:top w:val="single" w:sz="8" w:space="0" w:color="000000"/>' : ''}${alt ? '<w:bottom w:val="single" w:sz="8" w:space="0" w:color="000000"/>' : ''}</w:tcBorders>`;
    const hucre = (v, i, ust, alt, kalin) => `<w:tc><w:tcPr>${cizgi(ust, alt)}</w:tcPr><w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:jc w:val="${i === 0 ? 'left' : 'right'}"/></w:pPr>${kosu(i === 0 || kalin ? v : vrg(v), { b: kalin, sz: 18 })}</w:p></w:tc>`;
    const satir = (r, ust, alt, kalin) => `<w:tr>${Array.from({ length: kol }, (_, i) => hucre(r[i] ?? '', i, ust, alt, kalin)).join('')}</w:tr>`;
    const n = t.satirlar.length;
    return para(kosu(`${RDIL === 'en' ? 'Table' : 'Tablo'} ${noYaz(no)}`, { b: true }), { once: 240, sonra: 0 }) + para(kosu(t.baslik, { i: true }), { sonra: 60 })
      + `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblLook w:val="0000"/></w:tblPr>${t.bas.length ? satir(t.bas, true, true, false) : ''}${t.satirlar.map((r, i) => satir(r, !t.bas.length && i === 0, i === n - 1, false)).join('')}</w:tbl>`
      + (t.not ? para(zengin((RDIL === 'en' ? '*Note.* ' : '*Not.* ') + vrg(t.not), { sz: 18 }), { once: 60 }) : '');
  }
  function resimXml(r, no) {
    const emu = 9525, cx = Math.round(r.gen * emu), cy = Math.round(r.yuk * emu);
    return para(kosu(`${RDIL === 'en' ? 'Figure' : 'Şekil'} ${noYaz(no)}`, { b: true }), { once: 240, sonra: 0 }) + para(kosu(r.baslik, { i: true }), { sonra: 60 })
      + para(`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${no}" name="Şekil ${no}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${no}" name="sekil${no}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdResim${no}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`, { hizala: 'center' })
      + (r.not ? para(zengin((RDIL === 'en' ? '*Note.* ' : '*Not.* ') + r.not, { sz: 18 })) : '');
  }
  /* parcalar: [{tur:'baslik'|'altbaslik'|'paragraf'|'not'|'tablo'|'resim', ...}] → Uint8Array (.docx) */
  function docx(parcalar, meta = {}) {
    RDIL = meta.dil === 'en' ? 'en' : 'tr'; RVRG = meta.ondalik === ','; RBOL = /^\d{1,2}$/.test(String(meta.bolum || '')) ? String(meta.bolum) : '';
    let tNo = 0, rNo = 0; const resimler = [];
    const govde = parcalar.map((p) => {
      if (p.tur === 'baslik') return para(kosu(p.metin, { b: true, sz: 32 }), { stil: 'Heading1', sonra: 200 });
      if (p.tur === 'altbaslik') return para(kosu(p.metin, { b: true, sz: 26 }), { stil: 'Heading2', once: 360, sonra: 120, sayfaSonu: !!p.sayfaSonu });
      if (p.tur === 'paragraf') return para(zengin(p.ham ? p.metin : vrg(p.metin)), { sonra: 160 });
      if (p.tur === 'not') return para(zengin(p.ham ? p.metin : vrg(p.metin), { sz: 18 }), { sonra: 120 });
      if (p.tur === 'tablo') return tabloXml(p, ++tNo);
      if (p.tur === 'resim') { rNo++; resimler.push({ no: rNo, veri: p.png }); return resimXml(p, rNo); }
      return '';
    }).join('');
    const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
    const belge = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${ns}><w:body>${govde}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const stil = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="${meta.dil === 'en' ? 'en-US' : 'tr-TR'}"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:outlineLvl w:val="1"/></w:pPr></w:style></w:styles>`;
    const tur = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
    const kok = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;
    const iliski = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStil" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${resimler.map((r) => `<Relationship Id="rIdResim${r.no}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/sekil${r.no}.png"/>`).join('')}</Relationships>`;
    const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${x(meta.baslik || 'Acadex SEM raporu')}</dc:title><dc:creator>${x(meta.uygulama || 'Acadex SEM')}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date(meta.zaman || Date.now()).toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>`;
    return zip([{ ad: '[Content_Types].xml', veri: tur }, { ad: '_rels/.rels', veri: kok }, { ad: 'docProps/core.xml', veri: core }, { ad: 'word/document.xml', veri: belge }, { ad: 'word/styles.xml', veri: stil }, { ad: 'word/_rels/document.xml.rels', veri: iliski }, ...resimler.map((r) => ({ ad: `word/media/sekil${r.no}.png`, veri: r.veri }))]);
  }
  /* ---------- kart HTML'i → yapı (tarayıcıda; DOMParser) ---------- */
  const temiz = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  function kartParcala(html) {
    const d = new DOMParser().parseFromString(`<div id="k">${html}</div>`, 'text/html').getElementById('k'), out = [];
    d.querySelectorAll('button,svg,input,select,details').forEach((e) => e.remove());
    const gez = (el) => { for (const c of el.children) {
      if (c.tagName === 'TABLE') { let onc = c.previousElementSibling, kap = c.parentElement; if (!onc && kap && kap !== d) onc = kap.previousElementSibling; const baslik = onc && onc.classList.contains('blk-title') ? temiz(onc.textContent) : ''; const bas = [...c.querySelectorAll('thead tr')].map((r) => [...r.cells].map((h) => temiz(h.textContent)))[0] || [], satirlar = [...c.querySelectorAll('tbody tr')].map((r) => [...r.cells].map((h) => temiz(h.textContent))); let not = ''; const s = (kap && kap !== d && kap.classList.contains('tkay') ? kap : c).nextElementSibling; if (s && s.classList.contains('fn')) { not = temiz(s.textContent); s.dataset.kullanildi = '1'; } out.push({ tur: 'tablo', baslik, bas, satirlar, not }); continue; }
      if (c.classList.contains('blk-title')) continue;
      if (c.classList.contains('apa')) { const l = c.querySelector('.lbl'); if (l) l.remove(); out.push({ tur: 'paragraf', metin: temiz(c.innerHTML.replace(/<i>([^<]*)<\/i>/g, '*$1*').replace(/<[^>]+>/g, '')).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>') }); continue; }
      if ((c.classList.contains('fn') || c.classList.contains('note')) && !c.dataset.kullanildi) { const t = temiz(c.textContent); if (t) out.push({ tur: 'not', metin: t }); continue; }
      if (c.classList.contains('ozet-ust')) { out.push({ tur: 'tablo', baslik: 'Özet göstergeler', bas: ['Ölçü', 'Değer', ''], satirlar: [...c.children].map((k) => [temiz((k.querySelector('span') || {}).textContent), temiz((k.querySelector('b') || {}).textContent), temiz((k.querySelector('small') || {}).textContent)]), not: '' }); continue; }
      if (c.tagName === 'PRE') { out.push({ tur: 'not', metin: c.textContent }); continue; }
      gez(c); } };
    gez(d); return out;
  }
  /* metin hücresi → sayı (Excel): "0.123", "-1.5", ".05" → sayı; "***", "[a, b]" metin kalır */
  const sayiMi = (s) => /^[−-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(String(s).trim());
  const sayiya = (s) => (sayiMi(s) ? +String(s).trim().replace('−', '-') : s);
  /* SheetJS çalışma kitabı: her kart bir sayfa (ad ≤ 31, yinelenmez) */
  function xlsxKitap(XLSX, kartlar) {
    const wb = XLSX.utils.book_new(), adlar = new Set();
    for (const k of kartlar) { const aoa = [[k.baslik], []]; for (const p of k.parcalar) { if (p.tur === 'tablo') { if (p.baslik) aoa.push([p.baslik]); if (p.bas.length) aoa.push(p.bas); for (const r of p.satirlar) aoa.push(r.map(sayiya)); if (p.not) aoa.push(['Not: ' + p.not]); aoa.push([]); } else aoa.push([p.metin], []); }
      let ad = k.baslik.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28).trim() || 'Sayfa', n = 2; while (adlar.has(ad.toLowerCase())) ad = ad.slice(0, 26) + ' ' + n++; adlar.add(ad.toLowerCase());
      const ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = [{ wch: 42 }, ...Array.from({ length: 12 }, () => ({ wch: 13 }))]; XLSX.utils.book_append_sheet(wb, ws, ad); }
    return wb;
  }
  /* ---------- şekil başlığı: AMOS metin makroları ---------- */
  const MAKRO = { cmin: 'χ²', df: 'sd', p: 'p', cmindf: 'χ²/sd', cfi: 'CFI', tli: 'TLI', nfi: 'NFI', rmsea: 'RMSEA', srmr: 'SRMR', gfi: 'GFI', agfi: 'AGFI', aic: 'AIC', bic: 'BIC', n: 'N', grup: 'grup', model: 'model', yontem: 'yöntem', tarih: 'tarih' };
  function makroDoldur(metin, u, ek = {}) {
    const f = (v, d = 3) => (v === null || v === undefined || !isFinite(v) ? '—' : (+v).toFixed(d).replace(/^(-?)0\./, '$1.'));
    const deger = { cmin: u && u.chi2 != null ? (+u.chi2).toFixed(2) : '—', df: u && u.df != null ? String(u.df) : '—', p: u && u.p != null ? (u.p < 0.001 ? '< .001' : f(u.p)) : '—', cmindf: u ? f(u.cmindf, 2) : '—', cfi: u ? f(u.cfi) : '—', tli: u ? f(u.tli) : '—', nfi: u ? f(u.nfi) : '—', rmsea: u ? f(u.rmsea) : '—', srmr: u ? f(u.srmr) : '—', gfi: u ? f(u.gfi) : '—', agfi: u ? f(u.agfi) : '—', aic: u && u.aic != null ? (+u.aic).toFixed(2) : '—', bic: u && u.bicLL != null ? (+u.bicLL).toFixed(2) : '—', n: u && u.N != null ? String(u.N) : '—', grup: ek.grup || '', model: ek.model || '', yontem: ek.yontem || '', tarih: new Date().toLocaleDateString('tr-TR') };
    return String(metin).replace(/\\([a-z]+)/gi, (m, k) => (Object.prototype.hasOwnProperty.call(deger, k.toLowerCase()) ? deger[k.toLowerCase()] : m));
  }
  return { zip, crc32, docx, kartParcala, xlsxKitap, makroDoldur, MAKRO, sayiya };
})();
if (typeof module !== 'undefined') module.exports = RAPOR;
