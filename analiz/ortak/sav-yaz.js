/* ==========================================================================
   ACADEX ANALİZ · .sav yazıcı (analiz/ortak/sav-yaz.js → savYaz), 27.12.2026
   Acadex Stat ve Acadex Convert ORTAK. ds: { ad|name, vars:[{name,label,type,decimals,measure,valueLabels,missing,fmt}], cols:[[…]] }
   Kısa ad V1, V2…; gerçek ad uzun ad kaydında (ext 13), UTF-8 (ext 20). fmt 'tarih' = 1970'ten gün sayısı → DATE11. Metin en çok 255 bayt.
   Bu dosya değişirse: node analiz/stat/kaynak/birlestir.js ve node analiz/convert/kaynak/birlestir.js
   ========================================================================== */
function savYaz(ds) {
  const enc = new TextEncoder(), N = ds.cols[0] ? ds.cols[0].length : 0, le = true; const parts = []; const pushI = v => { const b = new DataView(new ArrayBuffer(4)); b.setInt32(0, v, le); parts.push(new Uint8Array(b.buffer)); }, pushD = v => { const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, v, le); parts.push(new Uint8Array(b.buffer)); };
  const pad = (bytes, len, fill = 32) => { const o = new Uint8Array(len).fill(fill); o.set(bytes.subarray(0, len)); return o; }, str = (s, len) => pad(enc.encode(s), len);
  const SYS = -Number.MAX_VALUE;
  const V = ds.vars.map((v, i) => { const col = ds.cols[i]; let w = 0; if (v.type === 'string') { col.forEach(x => { if (x !== null) w = Math.max(w, enc.encode(String(x)).length); }); w = Math.min(255, Math.max(1, w)); } return { v, col, w, segs: v.type === 'string' ? Math.ceil(w / 8) : 1, short: 'V' + (i + 1) }; });
  const nseg = V.reduce((a, x) => a + x.segs, 0); const now = new Date(), mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][now.getMonth()], p2 = n => String(n).padStart(2, '0');
  parts.push(str('$FL2', 4), str('@(#) IBM SPSS STATISTICS compatible - Acadex Stat', 60)); pushI(2); pushI(nseg); pushI(0); pushI(0); pushI(N); pushD(100);
  parts.push(str(`${p2(now.getDate())} ${mon} ${String(now.getFullYear()).slice(2)}`, 9), str(`${p2(now.getHours())}:${p2(now.getMinutes())}:${p2(now.getSeconds())}`, 8), str((ds.name || '').slice(0, 64), 64), new Uint8Array(3));
  let idx = 1; V.forEach(x => { x.idx = idx; idx += x.segs;
    const v = x.v; pushI(2); pushI(v.type === 'string' ? x.w : 0); const lab = enc.encode(v.label || ''), hasL = lab.length > 0 ? 1 : 0; pushI(hasL);
    const m = v.missing || {}; let nm = 0, mv = []; if (v.type === 'numeric') { if (m.range) { nm = m.values && m.values.length ? -3 : -2; mv = [m.range[0], m.range[1], ...(m.values || []).slice(0, 1)]; } else if (m.values && m.values.length) { nm = Math.min(3, m.values.length); mv = m.values.slice(0, 3); } } else if (m.values && m.values.length && x.w <= 8) { nm = Math.min(3, m.values.length); mv = m.values.slice(0, 3); }
    pushI(nm); const fmt = v.type === 'string' ? (1 << 16) | (x.w << 8) : v.fmt === 'tarih' ? (20 << 16) | (11 << 8) : (5 << 16) | (8 << 8) | Math.min(16, v.decimals || 0); pushI(fmt); pushI(fmt); parts.push(str(x.short, 8));
    if (hasL) { const L = Math.min(255, lab.length); pushI(L); parts.push(pad(lab, Math.ceil(L / 4) * 4, 32)); }
    mv.forEach(val => v.type === 'numeric' ? pushD(val) : parts.push(str(String(val), 8)));
    for (let k = 1; k < x.segs; k++) { pushI(2); pushI(-1); pushI(0); pushI(0); pushI(0); pushI(0); parts.push(str('', 8)); } });
  V.forEach(x => { const ent = Object.entries(x.v.valueLabels || {}); if (!ent.length || (x.v.type === 'string' && x.w > 8)) return; pushI(3); pushI(ent.length); ent.forEach(([k, l]) => { if (x.v.type === 'numeric') pushD(+k); else parts.push(str(k, 8)); const lb = enc.encode(l).subarray(0, 120); const tot = Math.ceil((lb.length + 1) / 8) * 8; const b = new Uint8Array(tot).fill(32); b[0] = lb.length; b.set(lb, 1); parts.push(b); }); pushI(4); pushI(1); pushI(x.idx); });
  const ext = (sub, size, count, bytes) => { pushI(7); pushI(sub); pushI(size); pushI(count); parts.push(bytes); };
  { const b = new DataView(new ArrayBuffer(32)); [32, 0, 0, -1, 1, 1, 2, 65001].forEach((v, i) => b.setInt32(i * 4, v, le)); ext(3, 4, 8, new Uint8Array(b.buffer)); }
  { const b = new DataView(new ArrayBuffer(24)); b.setFloat64(0, SYS, le); b.setFloat64(8, Number.MAX_VALUE, le); b.setFloat64(16, -1.7976931348623155e308, le); ext(4, 8, 3, new Uint8Array(b.buffer)); }
  { const b = new DataView(new ArrayBuffer(12 * V.length)); V.forEach((x, i) => { b.setInt32(i * 12, { nominal: 1, ordinal: 2, scale: 3 }[x.v.measure] || 1, le); b.setInt32(i * 12 + 4, 8, le); b.setInt32(i * 12 + 8, x.v.type === 'string' ? 0 : 1, le); }); ext(11, 4, 3 * V.length, new Uint8Array(b.buffer)); }
  { const t = enc.encode(V.map(x => `${x.short}=${x.v.name}`).join('\t')); ext(13, 1, t.length, t); }
  { const t = enc.encode('UTF-8'); ext(20, 1, t.length, t); }
  pushI(999); pushI(0);
  const rowBytes = nseg * 8, data = new Uint8Array(rowBytes * N), dv = new DataView(data.buffer);
  for (let r = 0; r < N; r++) { let o = r * rowBytes; V.forEach(x => { const val = x.col[r]; if (x.v.type === 'numeric') { dv.setFloat64(o, typeof val === 'number' && isFinite(val) ? (x.v.fmt === 'tarih' ? val * 86400 - Date.UTC(1582, 9, 14) / 1000 : val) : SYS, le); o += 8; } else { data.set(pad(enc.encode(val === null || val === undefined ? '' : String(val)), x.segs * 8), o); o += x.segs * 8; } }); }
  parts.push(data); return new Blob(parts, { type: 'application/octet-stream' });
}
if (typeof module !== 'undefined') module.exports = savYaz;
