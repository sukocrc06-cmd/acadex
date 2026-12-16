/* ===== Acadex Stat — veri içe aktarma: .sav, CSV, Excel ===== */
const IO = (() => {
  'use strict';
  const SPSS_EPOCH = Date.UTC(1582, 9, 14) / 1000; // saniye
  const DATE_FMT = new Set([20, 22, 23, 24, 25, 26, 27, 28, 29, 30, 38, 39]);

  function decoderFor(enc) {
    try { return new TextDecoder(enc || 'utf-8'); } catch { return new TextDecoder('windows-1254'); }
  }

  function readSav(buf) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf);
    const magic = String.fromCharCode(...u8.slice(0, 4));
    if (magic === '$FL3') throw new Error('Sıkıştırılmış .zsav dosyaları şimdilik desteklenmiyor. SPSS\'te "Kaydet → sıkıştırmasız" seçeneğiyle kaydedip tekrar deneyin.');
    if (magic !== '$FL2') throw new Error('Bu dosya geçerli bir SPSS .sav dosyası değil.');
    let le = true; const lc = dv.getInt32(64, true); if (lc !== 2 && lc !== 3) le = false;
    const i32 = o => dv.getInt32(o, le), f64 = o => dv.getFloat64(o, le);
    const compression = i32(72), ncasesHdr = i32(80), bias = f64(84);
    let pos = 176;
    const raw = []; // sözlük girdileri (8 baytlık segmentler)
    const vlSets = []; const ext = {}; let rawBytesDict = [];
    const bytes = (o, n) => u8.subarray(o, o + n);
    while (true) {
      const rt = i32(pos); pos += 4;
      if (rt === 2) {
        const type = i32(pos), hasLabel = i32(pos + 4), nMiss = i32(pos + 8), print = i32(pos + 12);
        const nameB = bytes(pos + 20, 8); pos += 28;
        let labelB = null;
        if (hasLabel) { const len = i32(pos); pos += 4; labelB = bytes(pos, len); pos += Math.ceil(len / 4) * 4; }
        const miss = [];
        for (let k = 0; k < Math.abs(nMiss); k++) { miss.push(type === 0 ? f64(pos) : bytes(pos, 8)); pos += 8; }
        raw.push({ type, nameB, labelB, nMiss, miss, print });
      } else if (rt === 3) {
        const cnt = i32(pos); pos += 4; const labels = [];
        for (let k = 0; k < cnt; k++) {
          const valB = bytes(pos, 8), valN = f64(pos); pos += 8;
          const len = u8[pos]; const labB = bytes(pos + 1, len); pos += Math.ceil((len + 1) / 8) * 8;
          labels.push({ valB, valN, labB });
        }
        const rt4 = i32(pos); pos += 4; if (rt4 !== 4) throw new Error('Değer etiketi kaydı bozuk.');
        const nv = i32(pos); pos += 4; const idx = [];
        for (let k = 0; k < nv; k++) { idx.push(i32(pos)); pos += 4; }
        vlSets.push({ labels, idx });
      } else if (rt === 6) {
        const n = i32(pos); pos += 4 + n * 80;
      } else if (rt === 7) {
        const sub = i32(pos), size = i32(pos + 4), count = i32(pos + 8); pos += 12;
        ext[sub] = { off: pos, size, count, b: bytes(pos, size * count) }; pos += size * count;
      } else if (rt === 999) { pos += 4; break; }
      else throw new Error('Tanınmayan .sav kayıt türü: ' + rt);
    }
    // kodlama
    let enc = 'windows-1254';
    if (ext[20]) enc = new TextDecoder('ascii').decode(ext[20].b).trim();
    else if (ext[3]) { const cp = new DataView(ext[3].b.buffer, ext[3].b.byteOffset).getInt32(28, le); if (cp === 65001) enc = 'utf-8'; else if (cp > 0) enc = 'windows-' + cp; }
    const dec = decoderFor(enc);
    const str = b => dec.decode(b).replace(/[\s\0]+$/, '');

    // değişkenleri kur
    const vars = []; const segOf = []; // her sözlük indeksi (1 tabanlı) → değişken
    raw.forEach((r, i) => {
      if (r.type === -1) { segOf[i + 1] = segOf[i]; return; }
      const fmtType = (r.print >> 16) & 0xff, dec_ = r.print & 0xff;
      const v = {
        short: str(r.nameB), name: str(r.nameB), label: r.labelB ? str(r.labelB) : '',
        type: r.type === 0 ? 'numeric' : 'string', width: r.type, decimals: r.type === 0 ? dec_ : 0,
        isDate: r.type === 0 && DATE_FMT.has(fmtType), valueLabels: {}, missing: { values: [], range: null }, measure: null, rawIndex: i + 1, segs: r.type > 0 ? Math.ceil(r.type / 8) : 1
      };
      if (r.type === 0) {
        if (r.nMiss > 0) v.missing.values = r.miss.slice();
        else if (r.nMiss < 0) { v.missing.range = [r.miss[0], r.miss[1]]; if (r.nMiss === -3) v.missing.values = [r.miss[2]]; }
      } else if (r.nMiss > 0) v.missing.values = r.miss.map(b => str(b));
      vars.push(v); segOf[i + 1] = v;
    });
    // ölçüm düzeyi
    if (ext[11]) {
      const d = new DataView(ext[11].b.buffer, ext[11].b.byteOffset, ext[11].b.byteLength);
      const per = ext[11].count / vars.length;
      vars.forEach((v, k) => { const m = d.getInt32(k * per * 4, le); v.measure = m === 1 ? 'nominal' : m === 2 ? 'ordinal' : m === 3 ? 'scale' : null; });
    }
    // uzun adlar
    if (ext[13]) str(ext[13].b).split('\t').forEach(p => { const [s, l] = p.split('='); const v = vars.find(x => x.short === s); if (v && l) v.name = l; });
    // çok uzun dizgeler
    const vls = {};
    if (ext[14]) str(ext[14].b).split(/\0?\t/).forEach(p => { const [s, w] = p.split('='); if (s && w) vls[s] = parseInt(w); });
    // değer etiketleri
    vlSets.forEach(set => set.idx.forEach(ix => {
      const v = segOf[ix]; if (!v) return;
      set.labels.forEach(l => { const key = v.type === 'numeric' ? String(l.valN) : str(l.valB); v.valueLabels[key] = str(l.labB); });
    }));

    // veri
    const nSeg = raw.length; const cols = vars.map(() => []);
    const segMap = []; // her segment → [değişken indeksi, segment sırası]
    { let vi = -1; raw.forEach((r) => { if (r.type !== -1) vi++; segMap.push(vi); }); }
    const sysmisRaw = -Number.MAX_VALUE;
    let p = pos; const end = u8.length;
    const caseBuf = new Array(nSeg);
    const flushCase = () => {
      let k = 0;
      vars.forEach((v, vi) => {
        if (v.type === 'numeric') { const x = caseBuf[k]; cols[vi].push(x === null || x === sysmisRaw || Number.isNaN(x) ? null : x); k++; }
        else { const parts = []; for (let s = 0; s < v.segs; s++) parts.push(caseBuf[k + s]); k += v.segs; cols[vi].push(parts); }
      });
    };
    if (compression === 0) {
      while (p + nSeg * 8 <= end && (ncasesHdr < 0 || cols[0].length < ncasesHdr)) {
        for (let s = 0; s < nSeg; s++) { const v = vars[segMap[s]]; caseBuf[s] = v.type === 'numeric' ? f64(p) : bytes(p, 8); p += 8; }
        flushCase();
      }
    } else if (compression === 1) {
      let s = 0, done = false;
      while (!done && p + 8 <= end) {
        const cmds = bytes(p, 8); p += 8;
        for (let c = 0; c < 8; c++) {
          const code = cmds[c]; if (code === 0) continue;
          if (code === 252) { done = true; break; }
          const v = vars[segMap[s]]; let val;
          if (code === 253) { val = v.type === 'numeric' ? f64(p) : bytes(p, 8); p += 8; }
          else if (code === 254) val = v.type === 'numeric' ? null : new Uint8Array(8).fill(32);
          else if (code === 255) val = null;
          else val = v.type === 'numeric' ? code - bias : new Uint8Array(8).fill(32);
          caseBuf[s++] = val;
          if (s === nSeg) { flushCase(); s = 0; }
        }
      }
    } else throw new Error('Bu .sav sıkıştırma türü desteklenmiyor (zlib).');

    // dizgeleri birleştir, çok uzun dizgeleri tek değişkene indir
    const outVars = [], outCols = [];
    for (let vi = 0; vi < vars.length; vi++) {
      const v = vars[vi];
      if (v.type === 'string') {
        let width = v.width, groupEnd = vi;
        if (vls[v.short]) { width = vls[v.short]; let total = 0; while (groupEnd < vars.length && total < width) { total += 252; groupEnd++; } groupEnd--; }
        const col = cols[vi].map((parts, ci) => {
          let bytesAll = [];
          for (let g = vi; g <= groupEnd; g++) {
            const pp = g === vi ? parts : cols[g][ci];
            const flat = new Uint8Array(pp.length * 8); pp.forEach((b, k) => flat.set(b || new Uint8Array(8).fill(32), k * 8));
            bytesAll.push(flat.subarray(0, g === groupEnd ? flat.length : 255));
          }
          const len = bytesAll.reduce((a, b) => a + b.length, 0), merged = new Uint8Array(len); let o = 0; bytesAll.forEach(b => { merged.set(b, o); o += b.length; });
          const s = str(merged); return s === '' ? null : s;
        });
        v.width = width; outVars.push(v); outCols.push(col); vi = groupEnd;
      } else if (v.isDate) {
        /* Faz 10: tarih biçimli değişkenler 1970'ten gün sayısı + fmt 'tarih' olarak okunur (saat bilgisi atılır) */
        outCols.push(cols[vi].map(x => x === null || !isFinite(x) ? null : Math.floor((x + SPSS_EPOCH) / 86400)));
        v.fmt = 'tarih'; v.decimals = 0; v.measure = 'scale'; outVars.push(v);
      } else { outVars.push(v); outCols.push(cols[vi]); }
    }
    return { vars: outVars.map(clean), cols: outCols, meta: { encoding: enc, compression, cases: outCols[0] ? outCols[0].length : 0 } };
  }
  function clean(v) {
    const vl = {}; Object.keys(v.valueLabels).forEach(k => { vl[k] = v.valueLabels[k]; });
    return Object.assign({ name: v.name, label: v.label, type: v.type, decimals: v.type === 'numeric' ? v.decimals : 0, measure: v.measure, valueLabels: vl, missing: v.missing, width: v.width || 8 }, v.fmt ? { fmt: v.fmt } : {});
  }

  // ---------- CSV ----------
  function sniffDelim(text) {
    const line = text.split(/\r?\n/).slice(0, 5).join('\n');
    const cands = [',', ';', '\t', '|']; let best = ',', bc = -1;
    for (const c of cands) { const n = line.split(c).length; if (n > bc) { bc = n; best = c; } }
    return best;
  }
  function parseCSV(text, delim) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    delim = delim || sniffDelim(text);
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === delim) { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    while (rows.length && rows[rows.length - 1].every(c => c === '')) rows.pop();
    return { rows, delim };
  }
  // 2B diziyi (başlık satırı + veri) veri setine çevir
  function fromMatrix(rows, opts = {}) {
    const header = rows[0].map((h, i) => String(h ?? '').trim() || ('V' + (i + 1)));
    const used = new Set();
    const names = header.map(h => { let n = h.replace(/\s+/g, '_').replace(/[^\p{L}\p{N}_.]/gu, ''); if (!/^[\p{L}]/u.test(n)) n = 'V_' + n; let b = n, k = 2; while (used.has(n.toLowerCase())) n = b + '_' + k++; used.add(n.toLowerCase()); return n; });
    const body = rows.slice(1);
    const decComma = opts.delim === ';';
    const vars = [], cols = [];
    names.forEach((name, j) => {
      const rawCol = body.map(r => r[j]);
      const parsed = rawCol.map(v => {
        if (v === null || v === undefined) return null;
        if (typeof v === 'number') return v;
        if (v instanceof Date) return v;
        let s = String(v).trim(); if (s === '' || s === '.' ) return null;
        if (decComma || /^-?\d+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
        const n = Number(s); return isFinite(n) && /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? n : String(v).trim();
      });
      const nonNull = parsed.filter(v => v !== null);
      const isNum = nonNull.length > 0 && nonNull.every(v => typeof v === 'number');
      const col = isNum ? parsed : parsed.map(v => v === null ? null : (v instanceof Date ? v.toISOString().slice(0, 10) : String(v)));
      let decimals = 0;
      if (isNum) for (const v of nonNull) { const s = String(v); const d = s.includes('.') ? s.split('.')[1].length : 0; if (d > decimals) decimals = Math.min(d, 4); }
      vars.push({ name, label: header[j] !== name ? header[j] : '', type: isNum ? 'numeric' : 'string', decimals, measure: null, valueLabels: {}, missing: { values: [], range: null }, width: 8 });
      cols.push(col);
    });
    return { vars, cols };
  }
  function guessMeasure(v, col) {
    if (v.measure) return v.measure;
    if (v.type === 'string') return 'nominal';
    const vals = col.filter(x => x !== null);
    const uniq = new Set(vals); const allInt = vals.every(x => Number.isInteger(x));
    if (Object.keys(v.valueLabels).length) return uniq.size <= 2 ? 'nominal' : (allInt && uniq.size <= 7 ? 'ordinal' : 'nominal');
    if (allInt && uniq.size <= 2) return 'nominal';
    if (allInt && uniq.size <= 7) return 'ordinal';
    return 'scale';
  }
  return { readSav, parseCSV, fromMatrix, guessMeasure };
})();
if (typeof module !== 'undefined') module.exports = IO;
