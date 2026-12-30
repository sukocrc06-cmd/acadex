/* ACADEX ÇEVİRİ · yer eşleme (YER): cümle → sayfa + satır kutuları. Düzen çözücü yer bilgisini taşımadığı için metinden bulunur. DOM'suz. */
const YER = (() => {
  'use strict';
  const sade = (t) => String(t).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
  /* iki sütunlu sayfada önce sol, sonra sağ sütun: sözcüklerin en az kestiği dikey boşluk aranır */
  function sirala(s) { const K = s.kel.filter((k) => k.m.trim()), L = (q) => DUZEN.satirlar(q).flatMap((l) => l.kel); let en = null; for (let p = 38; p <= 62; p++) { const x = p / 100 * s.W, kes = K.filter((k) => k.x < x - 1 && k.x + k.w > x + 1).length; if (!en || kes < en.kes) en = { x, kes }; } const sol = K.filter((k) => k.x + k.w <= en.x + 1), sag = K.filter((k) => k.x >= en.x - 1); if (en.kes > K.length * .18 || sol.length < K.length * .2 || sag.length < K.length * .2) return L(K); const orta = K.filter((k) => !sol.includes(k) && !sag.includes(k)); return [...L(orta), ...L(sol), ...L(sag)]; }
  function dizin(S) { return S.map((s) => { let m = ''; const ix = [], K = sirala(s); K.forEach((k, i) => { const H = [...k.m], n = H.length; H.forEach((h, j) => { const q = sade(h); for (let z = 0; z < q.length; z++) { ix.push([i, j / n, (j + 1) / n]); m += q[z]; } }); }); return { m, ix, K, W: s.W, H: s.H }; }); }
  function kutular(d, a, b) { const L = []; for (let i = a; i < b; i++) { const [n, p, q] = d.ix[i], k = d.K[n], x0 = k.x + k.w * p, x1 = k.x + k.w * q, y0 = k.y - k.b * .82, y1 = k.y + k.b * .24, s = L[L.length - 1]; if (s && Math.abs(s.y - k.y) < k.b * .6 && x0 > s.x0 - 1 && x0 - s.x1 < k.b * 2) { s.x1 = Math.max(s.x1, x1); s.y0 = Math.min(s.y0, y0); s.y1 = Math.max(s.y1, y1); } else L.push({ x0, x1, y0, y1, y: k.y }); } return L.map((r) => [r.x0 / d.W, r.y0 / d.H, (r.x1 - r.x0) / d.W, (r.y1 - r.y0) / d.H].map((v) => Math.round(v * 1e4) / 1e4)); }
  /* L: cümle metinleri (okuma sırasında). Döner: [{ s: sayfa, r: [[x,y,w,h]…] } | null] ; iki sütunlu sayfada sıra bozulabildiği için baş + son parça ayrı aranır */
  function esle(L, S) {
    const D = dizin(S); let sf = 0; const imlec = D.map(() => 0);
    return L.map((t) => { const q = sade(t); if (q.length < 3) return null; const n = Math.min(24, q.length), bas = q.slice(0, n);
      const bak = (i) => { const d = D[i]; if (!d) return null; let a = d.m.indexOf(bas, imlec[i]); if (a < 0) a = d.m.indexOf(bas); if (a < 0 && n > 14) { a = d.m.indexOf(q.slice(0, 13), imlec[i]); } if (a < 0) return null; const tam = d.m.startsWith(q, a); let b = tam ? a + q.length : -1; const r = [];
        if (tam) r.push(...kutular(d, a, b)); else { let k = 0, p = a; while (k < q.length && d.m[p] === q[k]) { k++; p++; } r.push(...kutular(d, a, p)); let kal = q.slice(k); b = p; let g = 0; while (kal.length > 5 && g++ < 60) { const u = Math.min(12, kal.length), y = [d.m.indexOf(kal.slice(0, u), a), d.m.indexOf(kal.slice(0, u))].find((v) => v >= 0); if (y === undefined) break; let w = 0; while (w < kal.length && d.m[y + w] === kal[w]) w++; r.push(...kutular(d, y, y + w)); b = y + w; kal = kal.slice(w); } }
        imlec[i] = q.length > 20 ? b : imlec[i]; return { s: i, r }; };
      for (const i of [sf, sf + 1, ...D.keys()]) { const v = bak(i); if (v) { if (q.length > 20) sf = i; return v; } } return null; });
  }
  return { esle, sade };
})();
if (typeof module !== 'undefined') module.exports = YER;
