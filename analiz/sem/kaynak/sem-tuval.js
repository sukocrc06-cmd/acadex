/* ==========================================================================
   Acadex SEM · diyagram tuvali (sem-tuval.js), Faz 1 · 18.12.2026
   SVG; model IR'den her değişiklikte yeniden çizilir (yüzlerce öğeye kadar hızlı).
   Araçlar: sec (V) · gizil (L) · gozlenen (R) · gosterge (I) · yol (A) · kov (C) · sil (X)
   Boş alanı sürüklemek tuvali kaydırır, Shift+sürükle kutu seçimi; tekerlek yakınlaştırır.
   Gizil değişken sürüklenince göstergeleri ve hataları birlikte taşınır (Alt basılıysa yalnız kendisi).
   Değişken listesinden sürükleme: boş alana → gözlenen kutu; gizile → gösterge; kutuya → veri bağlama.
   ========================================================================== */
const TV = (() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  let svg = null, kok = null, tas = null;
  const metinG = (s) => Math.max(1, String(s).length) * 7.4;
  /* düğüm boyutu */
  const boy = (d) => d.tur === 'gizil' ? { rx: Math.max(46, metinG(d.ad) / 2 + 20), ry: 28 } : d.tur === 'gozlenen' ? { w: Math.max(74, metinG(d.ad) + 24), h: 36 } : { r: 15 };
  /* (x,y) yönünde sınır noktası */
  function sinir(d, tx, ty) { const vx = tx - d.x, vy = ty - d.y, L = Math.hypot(vx, vy) || 1, b = boy(d); let t;
    if (d.tur === 'gizil') t = 1 / Math.sqrt((vx / b.rx) ** 2 + (vy / b.ry) ** 2); else if (d.tur === 'gozlenen') t = Math.min(b.w / 2 / Math.abs(vx || 1e-9), b.h / 2 / Math.abs(vy || 1e-9)); else t = b.r / L;
    return { x: d.x + vx * t, y: d.y + vy * t }; }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f2 = (v) => (v === null || v === undefined || !isFinite(v) ? '' : Math.abs(v) >= 100 ? v.toFixed(1) : v.toFixed(2)).replace(/^(-?)0\./, '$1.');

  function kur(el) {
    el.innerHTML = `<svg xmlns="${NS}" id="tsvg"><defs>
      <marker id="ok" viewBox="0 0 10 10" refX="9.2" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="context-stroke"/></marker>
      <marker id="okS" viewBox="0 0 10 10" refX="9.2" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="var(--acc)"/></marker>
    </defs><g id="tkok"></g></svg>`;
    svg = el.querySelector('svg'); kok = svg.querySelector('#tkok'); olaylar(el); ciz();
  }
  /* ekran ↔ model koordinatı */
  const modele = (cx, cy) => { const r = svg.getBoundingClientRect(), g = S.gor; return { x: (cx - r.left - g.x) / g.z, y: (cy - r.top - g.y) / g.z }; };

  /* ---------- çizim ---------- */
  /* şekil başlığı (AMOS "figure caption"): diyagramın altına, metin makroları son sonuçla doldurulur; dışa aktarımlara da girer */
  function baslikSvg() { const b = S.ir.baslik; if (!b || !b.metin || !S.ir.dugumler.length) return { svg: '', boy: 0 }; const ds = S.ir.dugumler, x1 = Math.min(...ds.map((d) => d.x)) - 90, y2 = Math.max(...ds.map((d) => d.y)) + 62, son = S.sonuc && !S.sonuc.bayat ? S.sonuc : null;
    const u = son ? (son.r && son.r.saglam && son.r.saglam.c ? Object.assign({}, son.r.uyum, { chi2: son.r.saglam.chiSB, p: son.r.saglam.p }) : son.r.uyum) : null, grup = son && son.cokMod && son.rc.G > 1 ? son.rc.gruplar[son.gsec].ad : '', yon = son && son.r && son.r.yontem ? son.r.yontem.toUpperCase() : son ? 'ML' : '';
    const satir = RAPOR.makroDoldur(b.metin, u, { grup, model: b.model || '', yontem: yon }).split('\n');
    return { svg: `<g class="d-baslik">${satir.map((t, i) => `<text x="${x1}" y="${y2 + i * 18}">${String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</text>`).join('')}</g>`, boy: satir.length * 18 + 10, sag: x1 + Math.max(...satir.map((t) => String(t).length)) * 7.6 }; }
  function ciz() {
    if (!svg) return; const ir = S.ir, g = S.gor, son = S.sonuc && !S.sonuc.bayat ? S.sonuc : null, mod = son ? S.mod : 'girdi';
    kok.setAttribute('transform', `translate(${g.x},${g.y}) scale(${g.z})`);
    const secD = new Set(S.coklu), secB = S.sec && S.sec.tur === 'b' ? S.sec.id : null; if (S.sec && S.sec.tur === 'd') secD.add(S.sec.id);
    const sorunlu = new Set((S.denetim || []).filter((b) => b.duzey === 'hata' && b.id).map((b) => b.id));
    const merkez = ir.dugumler.length ? { x: ir.dugumler.reduce((s, d) => s + d.x, 0) / ir.dugumler.length, y: ir.dugumler.reduce((s, d) => s + d.y, 0) / ir.dugumler.length } : { x: 0, y: 0 };
    const tah = (b) => (son ? son.bag.get(b) : null);
    let h = '';
    /* bağlar */
    const etiket = (x, y, t, cls) => { if (t === '' || t === null || t === undefined) return ''; const w = String(t).length * 6.6 + 8; return `<g class="et ${cls || ''}"><rect x="${x - w / 2}" y="${y - 8}" width="${w}" height="16" rx="4"/><text x="${x}" y="${y}">${esc(t)}</text></g>`; };
    const bagEt = (b, s) => { if (mod === 'girdi') return b.sabit !== null && b.sabit !== undefined ? [String(+b.sabit), 'sabit'] : b.etiket ? [b.etiket, ''] : ['', '']; if (!s) return ['', '']; return [mod === 'std' ? f2(s.std) : f2(s.deger), 'tah']; };
    for (const b of ir.baglar) { const k = SM.dug(ir, b.k), hh = SM.dug(ir, b.h); if (!k || !hh) continue; const sec = b.id === secB ? ' sec' : '';
      if (b.tur === 'yol') { const p1 = sinir(k, hh.x, hh.y), p2 = sinir(hh, k.x, k.y); /* karşılıklı yol (özyinelemesiz model): iki ok yana kaydırılır */ if (S.ir.baglar.some((x) => x.tur === 'yol' && x.k === b.h && x.h === b.k)) { const L = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1, ox = (-(p2.y - p1.y) / L) * 7, oy = ((p2.x - p1.x) / L) * 7; p1.x += ox; p1.y += oy; p2.x += ox; p2.y += oy; } const [t, c] = bagEt(b, tah(b.id)); const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
        h += `<g class="d-bag yol${sec}${b.secmeli ? ' secmeli' : ''}" data-b="${b.id}"><path class="vur" d="M${p1.x},${p1.y}L${p2.x},${p2.y}"/><path d="M${p1.x},${p1.y}L${p2.x},${p2.y}" marker-end="url(#${sec ? 'okS' : 'ok'})"/>${etiket(mx, my, t, c)}</g>`; }
      else { const mx = (k.x + hh.x) / 2, my = (k.y + hh.y) / 2, dx = hh.x - k.x, dy = hh.y - k.y, L = Math.hypot(dx, dy) || 1; let nx = -dy / L, ny = dx / L; if ((mx + nx - merkez.x) * nx + (my + ny - merkez.y) * ny < 0) { nx = -nx; ny = -ny; } const bk = Math.max(34, Math.min(140, L * 0.32)), cx = mx + nx * bk, cy = my + ny * bk;
        const p1 = sinir(k, cx, cy), p2 = sinir(hh, cx, cy), qx = 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x, qy = 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y; const [t, c] = bagEt(b, tah(b.id));
        h += `<g class="d-bag kov${sec}${b.secmeli ? ' secmeli' : ''}" data-b="${b.id}"><path class="vur" d="M${p1.x},${p1.y}Q${cx},${cy} ${p2.x},${p2.y}"/><path d="M${p1.x},${p1.y}Q${cx},${cy} ${p2.x},${p2.y}" marker-start="url(#${sec ? 'okS' : 'ok'})" marker-end="url(#${sec ? 'okS' : 'ok'})"/>${etiket(qx, qy, t, c)}</g>`; } }
    /* hata → sahip yolları (örtük, 1'e sabit) */
    for (const e of ir.dugumler.filter((d) => d.tur === 'hata')) { const s = SM.dug(ir, e.sahip); if (!s) continue; const p1 = sinir(e, s.x, s.y), p2 = sinir(s, e.x, e.y); const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2, t = mod === 'std' && son ? f2(son.hataYol.get(e.id)) : mod === 'girdi' || son ? '1' : '';
      h += `<g class="d-bag yol hy" data-h="${e.id}"><path d="M${p1.x},${p1.y}L${p2.x},${p2.y}" marker-end="url(#ok)"/>${etiket(mx, my, t, mod === 'std' ? 'tah' : 'sabit')}</g>`; }
    /* düğümler */
    for (const d of ir.dugumler) { const b = boy(d), cls = `d-dug ${d.tur}${secD.has(d.id) ? ' sec' : ''}${S.hedef === d.id ? ' hedef' : ''}${d.tur === 'gozlenen' && !d.veri ? ' bagsiz' : ''}${sorunlu.has(d.id) ? ' sorun' : ''}`;
      let sek = d.tur === 'gizil' ? `<ellipse cx="${d.x}" cy="${d.y}" rx="${b.rx}" ry="${b.ry}"/>` : d.tur === 'gozlenen' ? `<rect x="${d.x - b.w / 2}" y="${d.y - b.h / 2}" width="${b.w}" height="${b.h}" rx="3"/>` : `<circle cx="${d.x}" cy="${d.y}" r="${b.r}"/>`;
      sek += `<text x="${d.x}" y="${d.y}">${esc(d.ad)}</text>`;
      if (d.tur === 'gozlenen' && d.veri && d.veri !== d.ad) sek += `<text class="alt" x="${d.x}" y="${d.y + b.h / 2 + 10}">${esc(d.veri)}</text>`;
      /* tahmin: dışsal varyans (ham) ya da R² (std), AMOS gibi sağ üstte */
      if (son) { const a = son.dug.get(d.id); let t = ''; if (mod === 'ham' && a && a.varyans !== undefined) t = f2(a.varyans); else if (mod === 'std' && a && a.r2 !== undefined) t = f2(a.r2);
        if (t !== '') { const ox = d.tur === 'gizil' ? b.rx * 0.78 : d.tur === 'gozlenen' ? b.w / 2 - 2 : b.r + 2, oy = d.tur === 'gizil' ? -b.ry - 6 : d.tur === 'gozlenen' ? -b.h / 2 - 6 : -b.r - 4; sek += `<text class="tah" x="${d.x + ox}" y="${d.y + oy}" style="text-anchor:end">${t}</text>`; } }
      h += `<g class="${cls}" data-d="${d.id}">${sek}</g>`; }
    if (tas && tas.taslak) h += `<path class="d-taslak" d="M${tas.taslak.x1},${tas.taslak.y1}L${tas.taslak.x2},${tas.taslak.y2}"/>`;
    if (tas && tas.kutu) { const k = tas.kutu; h += `<rect class="d-kutu" x="${Math.min(k.x1, k.x2)}" y="${Math.min(k.y1, k.y2)}" width="${Math.abs(k.x2 - k.x1)}" height="${Math.abs(k.y2 - k.y1)}"/>`; }
    const bs = baslikSvg(); h += bs.svg;
    kok.innerHTML = h;
    const z = document.getElementById('zumYuzde'); if (z) z.textContent = Math.round(g.z * 100) + '%';
  }

  /* ---------- etkileşim ---------- */
  const hedefOf = (el) => { const d = el.closest && el.closest('[data-d]'); if (d) return { tur: 'd', id: d.dataset.d }; const b = el.closest && el.closest('[data-b]'); if (b) return { tur: 'b', id: b.dataset.b }; return null; };
  function olaylar(el) {
    svg.addEventListener('pointerdown', (ev) => {
      if (ev.button === 1 || (ev.button === 0 && APP.bosluk)) { ev.preventDefault(); tas = { kaydir: true, sx: ev.clientX, sy: ev.clientY, gx: S.gor.x, gy: S.gor.y }; el.classList.add('tut'); svg.setPointerCapture(ev.pointerId); return; }
      if (ev.button !== 0) return; const t = hedefOf(ev.target), p = modele(ev.clientX, ev.clientY), a = S.arac;
      if (a === 'sil') { if (t) APP.sil(t); return; }
      if (a === 'gizil' || a === 'gozlenen') { if (!t) APP.islem(() => { const d = SM.dugumEkle(S.ir, a, p.x, p.y); APP.sec({ tur: 'd', id: d.id }); }, a === 'gizil' ? 'Gizil değişken eklendi' : 'Gözlenen değişken eklendi'); return; }
      if (a === 'gosterge') { if (t && t.tur === 'd' && SM.dug(S.ir, t.id).tur === 'gizil') APP.islem(() => { SM.gostergeEkle(S.ir, t.id); APP.sec(t); }, 'Gösterge eklendi'); else if (!t) APP.islem(() => { const g = SM.dugumEkle(S.ir, 'gizil', p.x, p.y); for (let i = 0; i < 3; i++) SM.gostergeEkle(S.ir, g.id); APP.sec({ tur: 'd', id: g.id }); }, 'Üç göstergeli gizil değişken eklendi'); else APP.toast('Gösterge eklemek için bir gizil değişkene (elips) tıklayın.'); return; }
      if (a === 'yol' || a === 'kov') { if (t && t.tur === 'd') { const d = SM.dug(S.ir, t.id); if (a === 'yol' && d.tur === 'hata') return APP.toast('Hata teriminden yol çizilmez; hata zaten sahibine bağlıdır.'); tas = { bag: a, k: t.id, taslak: { x1: d.x, y1: d.y, x2: p.x, y2: p.y } }; svg.setPointerCapture(ev.pointerId); } return; }
      /* seç */
      if (t && t.tur === 'd') { if (ev.shiftKey) { APP.cokluTersle(t.id); return; } if (!S.coklu.has(t.id)) APP.sec(t); const ids = S.coklu.size && S.coklu.has(t.id) ? [...S.coklu] : [t.id]; const tasinan = tasinacak(ids, ev.altKey); tas = { surukle: true, sx: p.x, sy: p.y, ilk: tasinan.map((d) => ({ d, x: d.x, y: d.y })), oynadi: false, once: JSON.stringify(S.ir) }; svg.setPointerCapture(ev.pointerId); return; }
      if (t && t.tur === 'b') { APP.sec(t); return; }
      if (ev.shiftKey) { tas = { kutu: { x1: p.x, y1: p.y, x2: p.x, y2: p.y } }; svg.setPointerCapture(ev.pointerId); return; }
      APP.sec(null); tas = { kaydir: true, sx: ev.clientX, sy: ev.clientY, gx: S.gor.x, gy: S.gor.y }; el.classList.add('tut'); svg.setPointerCapture(ev.pointerId);
    });
    svg.addEventListener('pointermove', (ev) => { if (!tas) { const t = hedefOf(ev.target); const yeni = (S.arac === 'yol' || S.arac === 'kov' || S.arac === 'gosterge') && t && t.tur === 'd' ? t.id : null; if (yeni !== S.hedef) { S.hedef = yeni; ciz(); } return; }
      const p = modele(ev.clientX, ev.clientY);
      if (tas.kaydir) { S.gor.x = tas.gx + ev.clientX - tas.sx; S.gor.y = tas.gy + ev.clientY - tas.sy; ciz(); return; }
      if (tas.surukle) { const dx = p.x - tas.sx, dy = p.y - tas.sy; if (Math.abs(dx) + Math.abs(dy) > 1) tas.oynadi = true; const izgara = ev.ctrlKey ? (v) => Math.round(v / 10) * 10 : (v) => v; for (const o of tas.ilk) { o.d.x = izgara(o.x + dx); o.d.y = izgara(o.y + dy); } ciz(); return; }
      if (tas.taslak) { const t = hedefOf(document.elementFromPoint(ev.clientX, ev.clientY) || svg); tas.taslak.x2 = p.x; tas.taslak.y2 = p.y; S.hedef = t && t.tur === 'd' && t.id !== tas.k ? t.id : null; ciz(); return; }
      if (tas.kutu) { tas.kutu.x2 = p.x; tas.kutu.y2 = p.y; ciz(); }
    });
    const bitir = (ev) => { if (!tas) return; const t = tas; tas = null; el.classList.remove('tut');
      if (t.surukle && t.oynadi) APP.islem(() => {}, 'Taşındı', t.once);
      if (t.taslak) { const h = S.hedef; S.hedef = null; if (h && h !== t.k) APP.islem(() => { const b = SM.bagEkle(S.ir, t.bag, t.k, h); if (!b) APP.toast(t.bag === 'yol' ? 'Bu yol eklenemez (hataya yol ya da aynı değişken).' : 'Bu kovaryans eklenemez.'); else APP.sec({ tur: 'b', id: b.id }); }, t.bag === 'yol' ? 'Yol eklendi' : 'Kovaryans eklendi'); }
      if (t.kutu) { const k = t.kutu, x1 = Math.min(k.x1, k.x2), x2 = Math.max(k.x1, k.x2), y1 = Math.min(k.y1, k.y2), y2 = Math.max(k.y1, k.y2); S.coklu = new Set(S.ir.dugumler.filter((d) => d.x >= x1 && d.x <= x2 && d.y >= y1 && d.y <= y2).map((d) => d.id)); S.sec = null; APP.panel(); }
      ciz(); };
    svg.addEventListener('pointerup', bitir); svg.addEventListener('pointercancel', bitir);
    svg.addEventListener('dblclick', (ev) => { const t = hedefOf(ev.target); if (t && t.tur === 'd') APP.yenidenAdlandir(t.id); else if (!t) yerlestir(); });
    svg.addEventListener('wheel', (ev) => { ev.preventDefault(); const r = svg.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, z0 = S.gor.z, z1 = Math.min(3, Math.max(0.2, z0 * Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0015)))); S.gor.x = mx - (mx - S.gor.x) * z1 / z0; S.gor.y = my - (my - S.gor.y) * z1 / z0; S.gor.z = z1; ciz(); }, { passive: false });
  }
  /* sürüklenince birlikte gidecek düğümler: hatalar daima; gizilin göstergeleri ve onların hataları (Alt yoksa) */
  function tasinacak(ids, yalniz) { const ir = S.ir, set = new Set(ids); for (const id of ids) { const d = SM.dug(ir, id); if (!d || d.tur === 'hata') continue; if (d.tur === 'gizil' && !yalniz) for (const x of SM.gostergeler(ir, id)) if (SM.gelen(ir, x.id).length === 1) set.add(x.id); } for (const id of [...set]) { const e = SM.hataOf(ir, id); if (e) set.add(e.id); } return [...set].map((id) => SM.dug(ir, id)).filter(Boolean); }
  /* modeli ekrana sığdır */
  function yerlestir() { const ds = S.ir.dugumler; if (!ds.length || !svg) { S.gor = { x: 0, y: 0, z: 1 }; return ciz(); } const xs = ds.map((d) => d.x), ys = ds.map((d) => d.y), x1 = Math.min(...xs) - 90, x2 = Math.max(...xs) + 90, y1 = Math.min(...ys) - 70, y2 = Math.max(...ys) + 70, r = svg.getBoundingClientRect(); const z = Math.min(1.6, Math.max(0.25, Math.min(r.width / (x2 - x1), (r.height - 40) / (y2 - y1)))); S.gor = { z, x: (r.width - (x2 - x1) * z) / 2 - x1 * z, y: (r.height - (y2 - y1) * z) / 2 - y1 * z + 10 }; ciz(); }
  function zum(k) { const r = svg.getBoundingClientRect(), mx = r.width / 2, my = r.height / 2, z0 = S.gor.z, z1 = Math.min(3, Math.max(0.2, z0 * k)); S.gor.x = mx - (mx - S.gor.x) * z1 / z0; S.gor.y = my - (my - S.gor.y) * z1 / z0; S.gor.z = z1; ciz(); }
  /* değişken listesinden bırakma */
  function birak(cx, cy, veriAd) { if (!svg) return false; const r = svg.getBoundingClientRect(); if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return false; const el = document.elementFromPoint(cx, cy), t = el ? hedefOf(el) : null, p = modele(cx, cy);
    APP.islem(() => { if (t && t.tur === 'd') { const d = SM.dug(S.ir, t.id); if (d.tur === 'gizil') { const x = SM.gostergeEkle(S.ir, d.id, veriAd); APP.sec({ tur: 'd', id: x.id }); return; } if (d.tur === 'gozlenen') { const eskiOto = /^V\d+$/.test(d.ad); d.veri = veriAd; if (eskiOto && !SM.adla(S.ir, veriAd)) d.ad = veriAd; APP.sec(t); return; } }
      const d = SM.dugumEkle(S.ir, 'gozlenen', p.x, p.y, SM.adla(S.ir, veriAd) ? undefined : veriAd, veriAd); APP.sec({ tur: 'd', id: d.id }); }, 'Değişken bağlandı'); return true; }
  /* dışa aktarma için bağımsız SVG (açık tema renkleri gömülü) */
  function svgMetni() { const ds = S.ir.dugumler; if (!ds.length) return null; const xs = ds.map((d) => d.x), ys = ds.map((d) => d.y), x1 = Math.min(...xs) - 100, bs = baslikSvg(), x2 = Math.max(Math.max(...xs) + 100, bs.svg ? bs.sag + 20 : 0), y1 = Math.min(...ys) - 70, y2 = Math.max(...ys) + 70 + bs.boy;
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim(); const ic = kok.innerHTML.replace(/var\(--([a-z0-9]+)\)/g, (_, n) => v('--' + n));
    const stil = `.d-baslik text{fill:${v('--ink')};font:600 13px Manrope,Arial,sans-serif}.d-dug ellipse,.d-dug rect,.d-dug circle{fill:${v('--panel')};stroke:${v('--ink')};stroke-width:1.6}.d-dug text{fill:${v('--ink')};font:700 13px Manrope,Arial,sans-serif;text-anchor:middle;dominant-baseline:central}.d-dug.hata text{font-size:11px}.d-dug .alt{font-size:10px;font-weight:500;fill:${v('--faint')}}.d-dug .tah{font:600 10.5px 'JetBrains Mono',monospace;fill:${v('--acc')}}.d-bag path{fill:none;stroke:${v('--ink')};stroke-width:1.4}.d-bag .vur{stroke:none}.d-bag .et rect{fill:${v('--bg')}}.d-bag .et text{font:600 10.5px 'JetBrains Mono',monospace;fill:${v('--ink')};text-anchor:middle;dominant-baseline:central}.d-bag .et.tah text{fill:${v('--acc')}}.d-bag .et.sabit text{fill:${v('--faint')}}`;
    return `<svg xmlns="${NS}" viewBox="${x1} ${y1} ${x2 - x1} ${y2 - y1}" width="${x2 - x1}" height="${y2 - y1}"><defs><marker id="ok" viewBox="0 0 10 10" refX="9.2" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="${v('--ink')}"/></marker><marker id="okS" viewBox="0 0 10 10" refX="9.2" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="${v('--ink')}"/></marker><style>${stil}</style></defs><rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" fill="${v('--panel')}"/>${ic.replace(/ class="d-bag([^"]*) sec"/g, ' class="d-bag$1"').replace(/ sec"/g, '"')}</svg>`; }
  return { kur, ciz, yerlestir, zum, birak, svgMetni, boy, sinir, modele: (x, y) => modele(x, y) };
})();
