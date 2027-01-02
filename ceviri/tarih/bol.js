/* ==========================================================================
   ACADEX ÇEVİRİ · Osmanlıca satır çözücü (bol.js): okuma modelinin harf olasılıkları + sözlük + ek düzeni → sözcükler
   Matbu nesihte sözcük arası çoğu zaman yoktur; bu yüzden boşluk "bilinen" değil "aranan" bir şeydir. Satırın tamamı için en ucuz
   sözcük dizisi ışın aramasıyla bulunur: harf uyuşmazlığı + sözcük seyrekliği + ek sayısı + boşluk izi. Sözlükte olmayan sözcük uydurulmaz, okunduğu gibi kalır (g: 0).
   ========================================================================== */
(function (k, f) { if (typeof module === 'object' && module.exports) module.exports = f; else k.OSB = f; })(typeof self !== 'undefined' ? self : this, function (OSM, M, V, AY) {
  'use strict';
  const { SOZ, TAM, OBEK, BILGI, EK, sik } = M._, norm = (x) => (x === 'ئ' ? 'ى' : OSM.norm(x)), HRF = /[\u0621-\u063A\u0641-\u064A\u0671-\u06D3\u06D5]/;
  const A = Object.assign({ harf: 4.9, tavan: 43, ekle: 20.4, atla: 20.4, bos: 1.6, taban: 0.08, ek: 3.654, bil: 4, bilH: 0.9, sz: 0.549, kok: 3, tek: 3, fiil: 1.5, yaz: 2.2, uzun: 2, tar: 4.074, acB: .08, vavB: .2, acT: .9, isin: 90, genis: 20, gov: V.eski ? .3 : .55, yab: 0 }, AY);
  /* aynı gövdeyi paylaşan, yalnız noktası ayrılan harfler */
  const GOV = {}; ['بپتثنى', 'جچحخ', 'دذ', 'رزژ', 'سش', 'صض', 'طظ', 'عغ', 'فق', 'اآ'].forEach((g, i) => [...g].forEach((c) => { GOV[c] = i + 1; }));
  const YAKIN = new Set(['كل', 'رد', 'رو', 'دو', 'قو', 'فو', 'هم', 'هد', 'فع', 'غف', 'عم', 'مه', 'لا', 'نر', 'ىر', 'زن', 'نز', 'ذن', 'غق', 'قغ'].flatMap((x) => [x, x[1] + x[0]]));
  const kar = (l, o) => (l === o ? 0 : (l === 'آ' && o === 'ا') || (l === 'ا' && o === 'آ') ? .7 : GOV[l] && GOV[l] === GOV[o] ? A.tavan * A.gov : YAKIN.has(l + o) ? A.tavan * .8 : A.tavan);
  /* ---------- ağaç: kökler ve ekler ---------- */
  let NO = 0; const dug = () => ({ n: NO++, c: new Map(), s: null }), ekleT = (kok, a, v) => { let d = kok; for (const c of a) { let e = d.c.get(c); if (!e) d.c.set(c, e = dug()); d = e; } if (!d.s) d.s = []; const x = d.s.find((y) => y.d === v.d); if (!x) d.s.push(v); else if (v.u < x.u) x.u = v.u; };
  const KOK = dug(), EKA = {}; const nk = (s) => norm(s).replace(/[\s\u200c]+/g, '');
  const koy = (a, u, d) => { if (a && /^[\u0621-\u06D3]+$/.test(a)) ekleT(KOK, a, { u: A.kok + u * A.sz + (a.length === 1 && a !== 'و' ? A.tek : 0), d }); };
  for (const [a, L] of SOZ) { let u = 99; for (const m of L) { const l = OSM.KUC(m.la); if (/[\s-]/.test(l)) continue; const c = Math.min(sik(l), m.t ? A.tar : 14) - (V.eski && m.e ? A.yab : 0); u = Math.min(u, c); if (/m[ae]k$/.test(l) && /م[كق]$/.test(a) && l.length > 3) { koy(a.slice(0, -2), Math.min(c, 9.5) + A.fiil, 'F'); if (/تم[كق]$/.test(a)) koy(a.slice(0, -3) + 'د', Math.min(c, 9.5) + A.fiil + 1, 'F'); } } if (u < 99) { koy(a, u, 'I'); if (/ق$/.test(a)) koy(a.slice(0, -1) + 'غ', u + .5, 'V'); } }
  /* bitişik dizgi: همان ile جمع baskıda هان ve حمع gibi görünür (م öteki harfin içine girer, nokta düşer); okunan biçim bu sözcüklere bağlanır */
  const BITISIK = [['هان', 'همان'], ['حمع', 'جمع']]; for (const [g, a] of BITISIK) { const x = SOZ.get(a) || TAM.get(a); if (x) koy(g, Math.min(6, Math.max(0, sik(OSM.KUC(x[0].la)))), 'I'); }
  for (const [a, L] of TAM) koy(a, Math.max(0, Math.min(5, sik(OSM.KUC(L[0].la)))), 'I');
  for (const [, L] of OBEK) for (const m of L) for (const p of m.ar.split(/[\s\u200c]+/)) koy(nk(p), 12.5, 'I');
  /* yazımı sözlükte olmayan yaygın sözcükler: yazım kuraldan üretilir, biraz pahalıdır */
  if (V.derlem) for (const s of V.derlem.split('\n')) { const i = s.lastIndexOf('='); if (i > 0) koy(s.slice(0, i), +s.slice(i + 1), 'I'); }
  /* V.turev: derle.js önceden üretir (tarayıcıda 20 sn sürüyordu); yoksa burada hesaplanır */
  const TUREV = []; if (V.turev) for (const x of V.turev.split('\n')) { const i = x.lastIndexOf('='); TUREV.push([x.slice(0, i), +x.slice(i + 1, -1) / 10, x.slice(-1)]); } else for (const [d, L] of BILGI) { const x = L.find((y) => !y.b.includes('S')); if (!x || x.c > 12 || d.length < 3) continue; const a = nk(M.yaz(x.fiil ? x.la + (/[aıou][^aeıioöuü]*$/.test(x.la) ? 'mak' : 'mek') : x.la).ar); if (x.fiil) { if (/م[كق]$/.test(a)) TUREV.push([a.slice(0, -2), x.c, 'F']); } else TUREV.push([a, x.c, 'I']); }
  for (const [a, c, d] of TUREV) koy(a, d === 'F' ? Math.min(c, 9.5) + A.fiil + A.yaz * .5 : c + A.yaz, d);
  for (const [a, la, on, so] of EK) for (const d of on) { if (!EKA[d]) EKA[d] = dug(); const hh = a.length === 1 ? .9 : 0; ekleT(EKA[d], a.replace(/^ه(?=[جمر])/, 'ه'), { u: A.ek + hh, d: so }); }
  /* dalın en ucuz sözcüğü baştan ödenir: yarım sözcükler ışını doldurup biteni düşürmesin */
  const ode = (d) => { let m = d.s ? Math.min(...d.s.map((x) => x.u)) : 99; for (const e of d.c.values()) m = Math.min(m, ode(e)); return (d.m = m); }; ode(KOK); Object.values(EKA).forEach(ode);
  /* bilinmeyen sözcük: harf düzeni olasılığı (üçlü), Osmanlıca yazımlardan */
  const N3 = new Map(), N2 = new Map(), N1 = new Map(); let NT = 0; const art = (m, k, v) => m.set(k, (m.get(k) || 0) + v); const oge = (a, w) => { const t = '^^' + a + '$'; for (let i = 2; i < t.length; i++) { const x = t.slice(i - 2, i); art(N3, x + t[i], w); art(N3, x, w); art(N2, x[1] + t[i], w); art(N2, x[1], w); art(N1, t[i], w); NT += w; } }; for (const a of SOZ.keys()) oge(a, 1); if (V.derlem) for (const s of V.derlem.split('\n')) { const i = s.lastIndexOf('='); if (i > 0) oge(s.slice(0, i), 1); }
  const lp = (x, y, c) => { const a = N3.get(x + y) || 0, b = N2.get(y) || 0, u = (N1.get(c) || .5) / NT, p2 = ((N2.get(y + c) || 0) + 4 * u) / (b + 4); return -Math.log(((N3.get(x + y + c) || 0) + 6 * p2) / (a + 6)); };
  const SONLU = (d) => d !== 'V' && d !== 'F';

  let sonC = 0; /* son çözümün maliyeti */
  /* bir harf dizisi (iz) → sözcükler */
  function coz(Z) { const n = Z.length; if (!n) return [];
    /* her konum için harf maliyetleri */
    const H = Z.map((z) => { const m = new Map(); for (const [c0, p] of z.s) { const c = norm(c0); if (!HRF.test(c)) continue; const q = -Math.log(Math.min(1, p)) * A.harf; if (!(m.get(c) <= q)) m.set(c, q); } return m; }), AR = Z.map((z) => { const m = new Map(); for (const [c0, p] of z.ar || []) { const c = norm(c0); if (HRF.test(c)) m.set(c, Math.min(A.ekle, .6 - Math.log(Math.min(1, p)) * A.harf)); } return m; });
    const EN = H.map((m) => { let b = ['ا', 99]; for (const x of m) if (x[1] < b[1]) b = x; return b; }), hb = new Map();
    const harf = (i, c) => { const k = i * 4096 + (c.charCodeAt(0) & 4095); let v = hb.get(k); if (v === undefined) { v = A.tavan; for (const [o, q] of H[i]) { const t = q + kar(c, o); if (t < v) v = t; } hb.set(k, v); } return v; };
    /* ا د ذ ر ز ژ و soluna bağlanmaz: arkasındaki küçük aralık ne "boşluk var" ne "yok" demektir; "ve" çoğu baskıda sonraki sözcüğe yapışıktır */
    const BV = Z.map((z, i) => { const o = i ? EN[i - 1][0] : '', ac = o && 'اآدذرزژو'.includes(o), p = ac ? Math.min(A.acT, Math.max(o === 'و' ? A.vavB : A.acB, A.taban, z.bos)) : Math.min(.97, Math.max(A.taban, z.bos)); return [-Math.log(p) * A.bos, -Math.log(1 - p) * A.bos]; });
    /* durum: i konumu, düğüm (null = sözcük başı), kök/ek sınıfı */
    const K = Array.from({ length: n + 1 }, () => new Map()); const it = (i, k, s) => { const m = K[i], v = m.get(k); if (!v || v.c > s.c) m.set(k, s); };
    it(0, 'B', { t: 'B', c: 0, o: null });
    for (let i = 0; i <= n; i++) { const m = K[i], kuy = [...m.entries()].map(([k, s]) => ({ k, s })); let bas = Infinity; for (const x of kuy) if (x.s.c < bas) bas = x.s.c;
      /* aynı konumda ilerleyen adımlar (ek başlat, sözcük bitir, atlanan harf) maliyet sırasıyla */
      const islen = new Set(); let say = 0; for (;;) { let e = null, ek = null; for (const [k, s] of m) if (!islen.has(k) && (!e || s.c < e.c)) { e = s; ek = k; } if (!e || say++ > A.isin) break; if (e.c < bas) bas = e.c; if (e.c > bas + A.genis) break; islen.add(ek);
        if (e.t === 'B') { if (i >= n) continue; const b = i ? BV[i][0] : 0; /* yeni sözcük */ const s0 = { t: 'D', d: KOK, c: e.c + b + KOK.m, o: e, y: '', e: 0 }; adim(s0, i, true); const c1 = EN[i][0], u = { t: 'U', c: e.c + b + A.bil + A.bilH * lp('^', '^', c1) + EN[i][1], o: e, i0: i, x: '^', z: c1 }; it(i + 1, 'U^', u); continue; }
        if (e.t === 'U') { bitir({ ...e, c: e.c + A.bilH * lp(e.x, e.z, '$') }, i); if (i < n) { const c1 = EN[i][0]; it(i + 1, 'U' + e.z, { t: 'U', c: e.c + (i - e.i0 >= 8 ? A.uzun : 0) + A.bilH * lp(e.x, e.z, c1) + EN[i][1] + BV[i][1], o: e.o, i0: e.i0, x: e.z, z: c1 }); } continue; }
        adim(e, i, false); }
      function bitir(e, j) { it(j, 'B', { t: 'B', c: e.c, o: e, }); }
      function adim(e, j, ilk) { const d = e.d; if (d.s && !e.taze) for (const s of d.s) { const c = e.c + s.u - d.m; if (SONLU(s.d) || (s.d === 'F' && !e.e)) bitir({ ...e, c: c + (s.d === 'F' ? 2.5 : 0), sn: s.d }, j); const E = EKA[s.d]; if (E && j < n && e.e < 5) it(j, 'E' + s.d + (e.e ? 'x' : ''), { t: 'D', d: E, c: c + E.m, o: e.o, y: e.y + '|', e: e.e + 1, taze: true, i0: e.i0 ?? j }); }
        if (j < n) { const ic = ilk ? 0 : e.taze && /ه\|$/.test(e.y) ? Math.min(BV[j][1], .35) : BV[j][1]; for (const [c, e2] of d.c) { const q = harf(j, c); if (q < A.tavan) it(j + 1, e2.n + (e.taze || e.e ? 'e' : ''), { t: 'D', d: e2, c: e.c + q + ic + e2.m - d.m, o: e.o, y: e.y + c, e: e.e, i0: e.i0 ?? j }); /* model harfi atlamış */ if (!ilk) { const r = AR[j].get(c) ?? A.ekle; const c2 = e.c + r + e2.m - d.m; if (c2 < bas + A.genis) it(j, e2.n + (e.taze || e.e ? 'e' : ''), { t: 'D', d: e2, c: c2, o: e.o, y: e.y + c, e: e.e, i0: e.i0 ?? j }); } }
          /* modelin fazladan yazdığı harf */ if (!ilk && !e.taze) it(j + 1, d.n + 'a' + (e.e ? 'e' : ''), { ...e, c: e.c + (Z[j].yok ? Math.min(A.atla, .8 - Math.log(Z[j].yok) * A.harf * 1.5) : A.atla) }); } else if (!ilk) for (const [c, e2] of d.c) { const c2 = e.c + A.ekle + e2.m - d.m; if (c2 < bas + A.genis) it(j, e2.n + (e.taze || e.e ? 'e' : ''), { t: 'D', d: e2, c: c2, o: e.o, y: e.y + c, e: e.e, i0: e.i0 }); } } }
    let s = K[n].get('B'); sonC = s ? s.c : 6 * n; if (!s) return [{ y: EN.map((x) => x[0]).join(''), g: 0, i0: 0, i1: n }]; const R = []; let son = n; while (s && s.o) { const e = s.o; if (e.t === 'U') R.unshift({ y: EN.slice(e.i0, son).map((x) => x[0]).join(''), g: 0, i0: e.i0, i1: son }); else R.unshift({ y: e.y.replace(/\|/g, ''), p: e.y, g: 1, i0: e.i0, i1: son, ham: EN.slice(e.i0, son).map((x) => x[0]).join('') }); son = R[0].i0; s = e.o; } for (const w of R) for (const [g, a] of BITISIK) if (w.p && w.p.split('|')[0] === g) { w.p = a + w.p.slice(g.length); w.y = w.p.replace(/\|/g, ''); } return R; }
  /* satır: noktalama ve rakam sözcük dizisini böler. Dönen sözcükte x0–x1: satırın sağından başlayan yer (0–1) */
  function satir(iz) { const O = []; let B = [], top = 0, hs = 0; const bit = () => { if (B.length) { hs += B.length; const S = coz(B); top += sonC; for (const w of S) { w.x0 = B[w.i0].x; w.x1 = B[Math.max(w.i0, w.i1 - 1)].x; O.push(w); } } B = []; };
    iz.forEach((z) => { const c = z.s[0] ? z.s[0][0] : ''; if (HRF.test(c)) return B.push(z); const h = z.s.find((x) => HRF.test(x[0])); /* silik nokta/leke: sözcüğü bölmez */ if (z.s[0] && z.s[0][1] < .75 && !/[0-9٠-٩۰-۹]/.test(c)) return h && h[1] > .15 && B.push({ ...z, s: z.s.filter((x) => HRF.test(x[0])) }); bit(); const s = O[O.length - 1], rk = (x) => /^[0-9٠-٩۰-۹]+$/.test(x); if (s && s.n && rk(c) && rk(s.y)) s.y = c + s.y; else O.push({ y: c, g: 2, n: true, x0: z.x, x1: z.x }); }); bit(); O.c = top / Math.max(1, hs); return O; }
  /* aynı satırın birkaç okunuşunu harf harf hizalayıp olasılıklarını ortalar: bir okumada silik kalan nokta ötekinde seçilir */
  function birles(ZZ) { const R = ZZ.length, T = ZZ[0], top = (z) => (z.s[0] ? norm(z.s[0][0]) : ''), O = T.map((z) => ({ x: z.x, bos: z.bos / R, yok: 0, s: new Map(z.s.map(([c, p]) => [c, p / R])), ar: new Map((z.ar || []).map(([c, p]) => [c, p / R])) }));
    for (const Z of ZZ.slice(1)) { const n = T.length, m = Z.length, D = Array.from({ length: n + 1 }, () => new Float32Array(m + 1)); for (let i = 0; i <= n; i++) D[i][0] = i; for (let j = 0; j <= m; j++) D[0][j] = j; const f = (a, b) => (top(a) === top(b) ? 0 : b.s.some((x) => norm(x[0]) === top(a)) || GOV[top(a)] && GOV[top(a)] === GOV[top(b)] ? .6 : 1.1) + Math.min(.8, Math.abs(a.x - b.x) * 12); for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j - 1] + f(T[i - 1], Z[j - 1]), D[i - 1][j] + 1, D[i][j - 1] + 1);
      let i = n, j = m; const kt = (M, c, p) => M.set(c, (M.get(c) || 0) + p / R); while (i || j) { if (i && j && Math.abs(D[i][j] - D[i - 1][j - 1] - f(T[i - 1], Z[j - 1])) < 1e-4) { const o = O[i - 1], z = Z[j - 1]; z.s.forEach(([c, p]) => kt(o.s, c, p)); (z.ar || []).forEach(([c, p]) => kt(o.ar, c, p)); o.bos += z.bos / R; i--; j--; } else if (i && Math.abs(D[i][j] - D[i - 1][j] - 1) < 1e-4) { O[i - 1].yok += 1 / R; O[i - 1].bos += T[i - 1].bos / R; i--; } else { if (i < n) { const z = Z[j - 1]; z.s.forEach(([c, p]) => { if (p > .3) kt(O[i].ar, c, p); }); } j--; } } }
    return O.map((o) => ({ x: o.x, bos: o.bos, yok: o.yok, s: [...o.s].sort((a, b) => b[1] - a[1]), ar: [...o.ar] })); }
  /* aynı satırın birkaç okunuşundan en tutarlısı */
  const sec = (Z) => { let e = null; for (const iz of Z.length > 1 ? [birles(Z), ...Z] : Z) { const w = satir(iz); if (!e || w.c < e.c) e = w; } return e || []; };
  /* gösterilecek yazım: ه'den sonraki ek yarım boşlukla ayrılır (ایده‌جك) */
  const guzel = (w) => (w.n ? w.y : (w.p || w.y).replace(/ه\|(?=[^|])/g, 'ه\u200c').replace(/\|/g, '').replace(/ه(?=(رق|رك|جق|جك|جغ)[^ه]{0,6}$)/, 'ه\u200c').replace(/ى/g, 'ی'));
  const metin = (L) => L.map(guzel).join(' ').replace(/ ([،؛؟.:!)])/g, '$1');
  /* baskıdaki boşluklara ne kadar güvenilir? Kararsız aralık oranı sıkışık/bulanık sayfada ~.16, temiz sayfada .05–.11 (23 sayfada ölçüldü). Temizse baskı boşluğu esas alınır. */
  function ayarla(IZ) { let n = 0, k = 0; for (const iz of IZ) for (const z of iz) { n++; if (z.bos > .03 && z.bos < .9) k++; } const u = Math.max(0, Math.min(1, (k / Math.max(1, n) - .11) / .04)), ara = (a, b) => a + (b - a) * u; A.bos = ara(3.5, 1.6); A.taban = ara(.01, .08); A.bil = ara(3.9, 5.2); /* 02.01.2027: yeni okuma modeliyle Cevdet'te VE başka kitaplarda birlikte ölçüldü; yalnız birine göre ayarlama, ötekini bozar (boşluk güvenini artırmak Cevdet'i %13'ten %22'ye çıkardı) */ A.bilH = ara(.741, .9); return u; }
  return { ayarla, coz, satir, sec, birles, guzel, metin, A, TUREV };
});
