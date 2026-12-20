/* ==========================================================================
   Acadex PLS · model tuvali (pls-tuval.js), Faz 1–3 · 19.12.2026
   SVG; IR'den her değişiklikte yeniden çizilir. Yapı = kapsül (yansıtıcı düz kenar, biçimlendirici çift kenar),
   gösterge = küçük kutu; göstergeler yapının çevresine kendiliğinden dizilir (yon: oto/sol/sağ/üst/alt).
   Yansıtıcıda oklar yapıdan göstergeye, biçimlendiricide göstergeden yapıya gider.
   Araçlar: sec (V) · yapi (L) · yol (A) · sil (X). Boş alanı sürüklemek kaydırır; tekerlek yakınlaştırır.
   Değişken listesinden bırakma: yapının üstüne → gösterge; boş alana → o göstergelerle yeni yapı.
   Sonuç kipinde yollarda β (Faz 2'den sonra p de), yapının içinde R², gösterge bağlarında yük (A) / ağırlık (B) yazar.
   ========================================================================== */
const TV = (() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  let svg = null, kok = null, tas = null;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f3 = (v) => (v === null || v === undefined || !isFinite(v) ? '' : v.toFixed(3)).replace(/^(-?)0\./, '$1.');
  const metinG = (s) => Math.max(1, String(s).length) * 7.6;
  const GW = (g) => Math.max(54, metinG(g) + 16), GH = 24;
  const boy = (y) => ({ w: Math.max(104, metinG(y.ad) + 44), h: 54 });
  /* kapsül sınırı: (tx, ty) yönünde */
  function sinir(y, tx, ty) { const b = boy(y), vx = tx - y.x, vy = ty - y.y, rx = b.w / 2, ry = b.h / 2; const t = 1 / Math.sqrt((vx / rx) ** 2 + (vy / ry) ** 2 || 1); return { x: y.x + vx * Math.min(t, 1e6), y: y.y + vy * Math.min(t, 1e6) }; }
  function kutuSinir(c, w, h, tx, ty) { const vx = tx - c.x, vy = ty - c.y, t = Math.min(w / 2 / Math.abs(vx || 1e-9), h / 2 / Math.abs(vy || 1e-9)); return { x: c.x + vx * t, y: c.y + vy * t }; }
  /* göstergelerin konumu */
  function gYer(ir, y) { if (y.tur) return []; const yon = PM.yonu(ir, y), n = y.gostergeler.length, b = boy(y), out = [];
    if (yon === 'sol' || yon === 'sag') { const ara = 32, x = y.x + (yon === 'sol' ? -1 : 1) * (b.w / 2 + 92); y.gostergeler.forEach((g, i) => out.push({ g, x, y: y.y + (i - (n - 1) / 2) * ara, w: GW(g), h: GH })); }
    else { const wTop = y.gostergeler.reduce((s, g) => s + GW(g) + 8, -8); let x = y.x - wTop / 2; const yy = y.y + (yon === 'ust' ? -1 : 1) * (b.h / 2 + 70); y.gostergeler.forEach((g) => { const w = GW(g); out.push({ g, x: x + w / 2, y: yy, w, h: GH }); x += w + 8; }); }
    return out; }

  function kur(el) {
    el.innerHTML = `<svg xmlns="${NS}" id="tsvg"><defs>
      <marker id="ok" viewBox="0 0 10 10" refX="9.2" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="context-stroke"/></marker>
      <marker id="okS" viewBox="0 0 10 10" refX="9.2" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="var(--acc)"/></marker>
    </defs><g id="tkok"></g></svg>`;
    svg = el.querySelector('svg'); kok = svg.querySelector('#tkok'); olaylar(el); ciz(); }
  const modele = (cx, cy) => { const r = svg.getBoundingClientRect(), g = S.gor; return { x: (cx - r.left - g.x) / g.z, y: (cy - r.top - g.y) / g.z }; };

  /* ---------- çizim ---------- */
  function baslikSvg() { const b = S.ir.baslik; if (!b || !b.metin || !S.ir.yapilar.length) return { svg: '', boy: 0, sag: 0 }; const k = kutu(), satir = String(b.metin).split('\n'); return { svg: `<g class="d-baslik">${satir.map((t, i) => `<text x="${k.x1 + 10}" y="${k.y2 + 8 + i * 18}">${esc(t)}</text>`).join('')}</g>`, boy: satir.length * 18 + 10, sag: k.x1 + Math.max(...satir.map((t) => t.length)) * 7.6 }; }
  function ciz() {
    if (!svg) return; const ir = S.ir, g = S.gor, son = S.sonuc && !S.sonuc.bayat ? S.sonuc : null, mod = son ? S.mod : 'girdi', r = son && mod === 'sonuc' ? son.r : null;
    kok.setAttribute('transform', `translate(${g.x},${g.y}) scale(${g.z})`);
    const secY = new Set(S.coklu); if (S.sec && S.sec.tur === 'y') secY.add(S.sec.id); const secP = S.sec && S.sec.tur === 'p' ? S.sec.id : null, secG = S.sec && S.sec.tur === 'g' ? S.sec : null;
    const sorunlu = new Set((S.denetim || []).filter((b) => b.duzey === 'hata' && b.id).map((b) => b.id));
    const etiket = (x, y, t, cls) => { if (t === '' || t === null || t === undefined) return ''; const w = String(t).length * 6.6 + 9; return `<g class="et ${cls || ''}"><rect x="${x - w / 2}" y="${y - 8.5}" width="${w}" height="17" rx="5"/><text x="${x}" y="${y}">${esc(t)}</text></g>`; };
    let h = '';
    /* yapısal yollar */
    for (const p of ir.yollar) { const a = PM.yapi(ir, p.k), b = PM.yapi(ir, p.h); if (!a || !b) continue; const p1 = sinir(a, b.x, b.y), p2 = sinir(b, a.x, a.y), mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2, sec = p.id === secP ? ' sec' : '';
      let t = ''; if (r) { const y = r.yollar.find((q) => q.k === a.ad && q.h === b.ad); if (y) { t = f3(y.b); const bt = son.boot && son.boot.yol && son.boot.yol[a.ad + '→' + b.ad]; if (bt && bt.p !== null) t += bt.p < 0.001 ? '***' : bt.p < 0.01 ? '**' : bt.p < 0.05 ? '*' : ''; } }
      const kal = r ? Math.min(5, 1.2 + 6 * Math.abs((r.yollar.find((q) => q.k === a.ad && q.h === b.ad) || {}).b || 0)) : null;
      h += `<g class="d-yol${sec}" data-p="${p.id}"><path class="vur" d="M${p1.x},${p1.y}L${p2.x},${p2.y}"/><path d="M${p1.x},${p1.y}L${p2.x},${p2.y}" marker-end="url(#${sec ? 'okS' : 'ok'})"${kal ? ` style="stroke-width:${kal.toFixed(2)}"` : ''}/>${etiket(mx, my, t, 'tah')}</g>`; }
    /* üst düzey yapı bağları (yansıtıcı: üst → alt, biçimlendirici: alt → üst) ve etkileşim bağları (kesikli, oksuz) */
    for (const u of ir.yapilar.filter((y) => y.tur === 'ust')) for (const aid of u.altlar) { const a = PM.yapi(ir, aid); if (!a) continue; const B = u.mod === 'B', p1 = B ? sinir(a, u.x, u.y) : sinir(u, a.x, a.y), p2 = B ? sinir(u, a.x, a.y) : sinir(a, u.x, u.y);
      let t = ''; if (r) { const s0 = r.satir.find((q) => q.yapi === u.ad && q.gosterge === a.ad); if (s0) t = f3(B ? s0.agirlik : s0.yuk); }
      h += `<g class="d-ust${B ? ' b' : ''}"><path d="M${p1.x},${p1.y}L${p2.x},${p2.y}" marker-end="url(#ok)"/>${etiket((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, t, B ? 'tah b' : 'tah')}</g>`; }
    for (const e of ir.yapilar.filter((y) => y.tur === 'etkilesim')) for (const k of new Set([e.xId, e.mId])) { const a = PM.yapi(ir, k); if (!a) continue; const p1 = sinir(a, e.x, e.y), p2 = sinir(e, a.x, a.y); h += `<path class="d-etk" d="M${p1.x},${p1.y}L${p2.x},${p2.y}"/>`; }
    /* göstergeler ve ölçüm bağları */
    for (const y of ir.yapilar) { const yer = gYer(ir, y), B = y.mod === 'B';
      for (const o of yer) { const kp = sinir(y, o.x, o.y), gp = kutuSinir(o, o.w, o.h, y.x, y.y), [p1, p2] = B ? [gp, kp] : [kp, gp], sec = secG && secG.id === y.id && secG.g === o.g ? ' sec' : '';
        let t = ''; if (r) { const s = r.satir.find((q) => q.yapi === y.ad && q.gosterge === o.g); if (s) t = f3(B ? s.agirlik : s.yuk); }
        const bagsiz = S.veri && !S.veri.vars.some((v) => v.name === o.g);
        h += `<g class="d-olc${B ? ' b' : ''}"><path d="M${p1.x},${p1.y}L${p2.x},${p2.y}" marker-end="url(#ok)"/>${etiket(p1.x * 0.45 + p2.x * 0.55, p1.y * 0.45 + p2.y * 0.55, t, B ? 'tah b' : 'tah')}</g><g class="d-gos${sec}${bagsiz ? ' bagsiz' : ''}" data-g="${esc(o.g)}" data-y="${y.id}"><rect x="${o.x - o.w / 2}" y="${o.y - o.h / 2}" width="${o.w}" height="${o.h}" rx="5"/><text x="${o.x}" y="${o.y}">${esc(o.g)}</text></g>`; } }
    /* yapılar */
    for (const y of ir.yapilar) { const b = boy(y), cls = `d-yapi${y.tur === 'etkilesim' ? ' etk' : y.tur === 'ust' ? ' ust' : ''}${y.mod === 'B' && y.tur !== 'etkilesim' ? ' b' : ''}${secY.has(y.id) ? ' sec' : ''}${S.hedef === y.id ? ' hedef' : ''}${sorunlu.has(y.id) ? ' sorun' : ''}${PM.icsel(ir, y.id) ? ' icsel' : ''}`;
      let sek = `<rect x="${y.x - b.w / 2}" y="${y.y - b.h / 2}" width="${b.w}" height="${b.h}" rx="${b.h / 2}"/>`; if (y.mod === 'B') sek += `<rect class="ic" x="${y.x - b.w / 2 + 4}" y="${y.y - b.h / 2 + 4}" width="${b.w - 8}" height="${b.h - 8}" rx="${b.h / 2 - 4}"/>`;
      let r2 = ''; if (r) { const j = r.yapilar.indexOf(y.ad); if (j >= 0 && r.r2[j] !== null) r2 = 'R² ' + f3(r.r2[j]); }
      sek += `<text x="${y.x}" y="${y.y - (r2 ? 7 : 0)}">${esc(y.ad)}</text>${r2 ? `<text class="r2" x="${y.x}" y="${y.y + 11}">${r2}</text>` : ''}`;
      h += `<g class="${cls}" data-y="${y.id}">${sek}</g>`; }
    if (tas && tas.taslak) h += `<path class="d-taslak" d="M${tas.taslak.x1},${tas.taslak.y1}L${tas.taslak.x2},${tas.taslak.y2}"/>`;
    if (tas && tas.kutu) { const k = tas.kutu; h += `<rect class="d-kutu" x="${Math.min(k.x1, k.x2)}" y="${Math.min(k.y1, k.y2)}" width="${Math.abs(k.x2 - k.x1)}" height="${Math.abs(k.y2 - k.y1)}"/>`; }
    h += baslikSvg().svg; kok.innerHTML = h;
    const z = document.getElementById('zumYuzde'); if (z) z.textContent = Math.round(g.z * 100) + '%'; }

  /* ---------- etkileşim ---------- */
  const hedefOf = (el) => { if (!el || !el.closest) return null; const g = el.closest('[data-g]'); if (g) return { tur: 'g', id: g.dataset.y, g: g.dataset.g }; const y = el.closest('[data-y]'); if (y) return { tur: 'y', id: y.dataset.y }; const p = el.closest('[data-p]'); if (p) return { tur: 'p', id: p.dataset.p }; return null; };
  function olaylar(el) {
    svg.addEventListener('pointerdown', (ev) => {
      if (ev.button === 1 || (ev.button === 0 && APP.bosluk)) { ev.preventDefault(); tas = { kaydir: true, sx: ev.clientX, sy: ev.clientY, gx: S.gor.x, gy: S.gor.y }; el.classList.add('tut'); svg.setPointerCapture(ev.pointerId); return; }
      if (ev.button !== 0) return; const t = hedefOf(ev.target), p = modele(ev.clientX, ev.clientY), a = S.arac;
      if (a === 'sil') { if (t) APP.sil(t); return; }
      if (a === 'yapi') { if (!t) APP.yapiYeni(p.x, p.y); else if (t.tur === 'y') APP.sec(t); return; }
      if (a === 'yol') { if (t && t.tur === 'y') { const y = PM.yapi(S.ir, t.id); tas = { k: t.id, taslak: { x1: y.x, y1: y.y, x2: p.x, y2: p.y } }; svg.setPointerCapture(ev.pointerId); } return; }
      if (t && t.tur === 'y') { if (ev.shiftKey) { APP.cokluTersle(t.id); return; } if (!S.coklu.has(t.id)) APP.sec(t); const ids = S.coklu.size && S.coklu.has(t.id) ? [...S.coklu] : [t.id]; tas = { surukle: true, sx: p.x, sy: p.y, ilk: ids.map((id) => { const y = PM.yapi(S.ir, id); return { y, x: y.x, y0: y.y }; }), oynadi: false, once: JSON.stringify(S.ir) }; svg.setPointerCapture(ev.pointerId); return; }
      if (t) { APP.sec(t); return; }
      if (ev.shiftKey) { tas = { kutu: { x1: p.x, y1: p.y, x2: p.x, y2: p.y } }; svg.setPointerCapture(ev.pointerId); return; }
      APP.sec(null); tas = { kaydir: true, sx: ev.clientX, sy: ev.clientY, gx: S.gor.x, gy: S.gor.y }; el.classList.add('tut'); svg.setPointerCapture(ev.pointerId); });
    svg.addEventListener('pointermove', (ev) => { if (!tas) { const t = hedefOf(ev.target), yeni = S.arac === 'yol' && t && t.tur === 'y' ? t.id : null; if (yeni !== S.hedef) { S.hedef = yeni; ciz(); } return; }
      const p = modele(ev.clientX, ev.clientY);
      if (tas.kaydir) { S.gor.x = tas.gx + ev.clientX - tas.sx; S.gor.y = tas.gy + ev.clientY - tas.sy; ciz(); return; }
      if (tas.surukle) { const dx = p.x - tas.sx, dy = p.y - tas.sy; if (Math.abs(dx) + Math.abs(dy) > 1) tas.oynadi = true; const iz = ev.ctrlKey ? (v) => Math.round(v / 10) * 10 : (v) => v; for (const o of tas.ilk) { o.y.x = iz(o.x + dx); o.y.y = iz(o.y0 + dy); } ciz(); return; }
      if (tas.taslak) { const t = hedefOf(document.elementFromPoint(ev.clientX, ev.clientY)); tas.taslak.x2 = p.x; tas.taslak.y2 = p.y; S.hedef = t && t.tur === 'y' && t.id !== tas.k ? t.id : null; ciz(); return; }
      if (tas.kutu) { tas.kutu.x2 = p.x; tas.kutu.y2 = p.y; ciz(); } });
    const bitir = () => { if (!tas) return; const t = tas; tas = null; el.classList.remove('tut');
      if (t.surukle && t.oynadi) APP.islem(() => {}, 'Taşındı', t.once);
      if (t.taslak) { const hh = S.hedef; S.hedef = null; if (hh && hh !== t.k) APP.islem(() => { try { const y = PM.yolEkle(S.ir, t.k, hh); APP.sec({ tur: 'p', id: y.id }); } catch (e) { APP.toast(e.message); } }, 'Yol eklendi'); }
      if (t.kutu) { const k = t.kutu, x1 = Math.min(k.x1, k.x2), x2 = Math.max(k.x1, k.x2), y1 = Math.min(k.y1, k.y2), y2 = Math.max(k.y1, k.y2); S.coklu = new Set(S.ir.yapilar.filter((y) => y.x >= x1 && y.x <= x2 && y.y >= y1 && y.y <= y2).map((y) => y.id)); S.sec = null; APP.panel(); }
      ciz(); };
    svg.addEventListener('pointerup', bitir); svg.addEventListener('pointercancel', bitir);
    svg.addEventListener('dblclick', (ev) => { const t = hedefOf(ev.target); if (t && t.tur === 'y') APP.yenidenAdlandir(t.id); else if (!t) yerlestir(); });
    svg.addEventListener('wheel', (ev) => { ev.preventDefault(); const r = svg.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, z0 = S.gor.z, z1 = Math.min(3, Math.max(0.2, z0 * Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0015)))); S.gor.x = mx - (mx - S.gor.x) * z1 / z0; S.gor.y = my - (my - S.gor.y) * z1 / z0; S.gor.z = z1; ciz(); }, { passive: false }); }
  /* modelin kapladığı alan (göstergeler dahil) */
  function kutu() { const ir = S.ir, xs = [], ys = []; for (const y of ir.yapilar) { const b = boy(y); xs.push(y.x - b.w / 2, y.x + b.w / 2); ys.push(y.y - b.h / 2, y.y + b.h / 2); for (const o of gYer(ir, y)) { xs.push(o.x - o.w / 2, o.x + o.w / 2); ys.push(o.y - o.h / 2, o.y + o.h / 2); } } return xs.length ? { x1: Math.min(...xs) - 20, x2: Math.max(...xs) + 20, y1: Math.min(...ys) - 20, y2: Math.max(...ys) + 20 } : { x1: 0, x2: 1, y1: 0, y2: 1 }; }
  function yerlestir() { if (!S.ir.yapilar.length || !svg) { S.gor = { x: 0, y: 0, z: 1 }; return ciz(); } const k = kutu(), r = svg.getBoundingClientRect(), z = Math.min(1.5, Math.max(0.25, Math.min(r.width / (k.x2 - k.x1), (r.height - 60) / (k.y2 - k.y1)))); S.gor = { z, x: (r.width - (k.x2 - k.x1) * z) / 2 - k.x1 * z, y: (r.height - (k.y2 - k.y1) * z) / 2 - k.y1 * z + 16 }; ciz(); }
  function zum(k) { const r = svg.getBoundingClientRect(), mx = r.width / 2, my = r.height / 2, z0 = S.gor.z, z1 = Math.min(3, Math.max(0.2, z0 * k)); S.gor.x = mx - (mx - S.gor.x) * z1 / z0; S.gor.y = my - (my - S.gor.y) * z1 / z0; S.gor.z = z1; ciz(); }
  /* değişken listesinden bırakma: adlar dizisi */
  function birak(cx, cy, adlar) { if (!svg) return false; const r = svg.getBoundingClientRect(); if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return false; const t = hedefOf(document.elementFromPoint(cx, cy)), p = modele(cx, cy);
    if (t && (t.tur === 'y' || t.tur === 'g')) { const hy = PM.yapi(S.ir, t.id); if (hy && hy.tur) { APP.toast(hy.tur === 'etkilesim' ? 'Etkileşim teriminin göstergeleri kendiliğinden üretilir; değişken bırakılamaz.' : 'Üst düzey yapı alt yapılardan oluşur; değişkeni bir alt yapıya bırakın.'); return true; } APP.islem(() => { let n = 0; adlar.forEach((a) => { if (PM.gostergeEkle(S.ir, t.id, a)) n++; }); if (!n) APP.toast('Bu göstergeler zaten bu yapıda.'); APP.sec({ tur: 'y', id: t.id }); }, 'Gösterge eklendi'); return true; }
    APP.yapiYeni(p.x, p.y, adlar); return true; }
  /* dışa aktarma için bağımsız SVG */
  /* o.apa: siyah-beyaz yayın paleti (APA 7 şekil: renk anlam taşımaz); o.saydam: zemin dikdörtgeni yok */
  const APA_RENK = { ink: '#000000', acc: '#000000', yapi: '#ffffff', panel: '#ffffff', line2: '#000000', faint: '#555555', bg: '#ffffff', mod: '#000000', mute: '#333333' };
  function svgMetni(o = {}) { if (!S.ir.yapilar.length || !kok) return null; const k = kutu(), bs = baslikSvg(), x1 = k.x1, y1 = k.y1, x2 = Math.max(k.x2, bs.sag + 20), y2 = k.y2 + bs.boy;
    const cs = getComputedStyle(document.documentElement), v = (n) => (o.apa && APA_RENK[n.replace(/^--/, '')]) || cs.getPropertyValue(n).trim(), ic = kok.innerHTML.replace(/var\(--([a-z0-9]+)\)/g, (_, n) => v('--' + n));
    const stil = `.d-baslik text{fill:${v('--ink')};font:600 13px Manrope,Arial,sans-serif}.d-yapi rect{fill:${v('--yapi')};stroke:${v('--acc')};stroke-width:1.8}.d-yapi rect.ic{fill:none;stroke-width:1.1}.d-yapi text{fill:${v('--ink')};font:800 13.5px Manrope,Arial,sans-serif;text-anchor:middle;dominant-baseline:central}.d-yapi .r2{font:600 10.5px 'JetBrains Mono',monospace;fill:${v('--acc')}}.d-gos rect{fill:${v('--panel')};stroke:${v('--line2')};stroke-width:1.2}.d-gos text{fill:${v('--ink')};font:600 11px 'JetBrains Mono',monospace;text-anchor:middle;dominant-baseline:central}.d-yol path,.d-olc path{fill:none;stroke:${v('--ink')};stroke-width:1.5}.d-olc path{stroke:${v('--faint')};stroke-width:1.1}.d-yol .vur{stroke:none}.et rect{fill:${v('--bg')}}.et text{font:600 10.5px 'JetBrains Mono',monospace;fill:${v('--ink')};text-anchor:middle;dominant-baseline:central}.et.tah text{fill:${v('--acc')}}.d-yapi.etk rect{stroke-dasharray:6 4}.d-yapi.ust rect{stroke-width:3.2}.d-etk{fill:none;stroke:${v('--faint')};stroke-dasharray:3 4}.d-ust path{fill:none;stroke:${v('--ink')};stroke-dasharray:7 4}`;
    return `<svg xmlns="${NS}" viewBox="${x1} ${y1} ${x2 - x1} ${y2 - y1}" width="${x2 - x1}" height="${y2 - y1}"><defs><marker id="ok" viewBox="0 0 10 10" refX="9.2" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="${v('--ink')}"/></marker><marker id="okS" viewBox="0 0 10 10" refX="9.2" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="${v('--ink')}"/></marker><style>${stil}</style></defs>${o.saydam ? '' : `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" fill="${v('--panel')}"/>`}${ic.replace(/ sec"/g, '"')}</svg>`; }
  return { kur, ciz, yerlestir, zum, birak, svgMetni, kutu, gYer, boy };
})();
