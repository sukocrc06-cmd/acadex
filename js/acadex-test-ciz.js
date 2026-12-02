/* ==========================================================================
   ACADEX TEST · görüntü üstüne çizme (js/acadex-test-ciz.js) · 08.12.2026
   Bildir penceresi ve Test Paneli ekran görüntüsünü göndermeden önce burada açar:
   ok, kutu, kalem (hatayı göster) ve karart (kişisel bilgiyi kapat).
   AXT_CIZ.ac(blob) → Promise<{ blob, type, ext } | null>   (null: vazgeçildi, görüntü değişmedi)
   Karartma düz dolgudur ve görüntünün kendisine işlenir; altındaki bilgi dosyada kalmaz.
   Yalnız istenince yüklenir. Ağ yok.
   ========================================================================== */
(function () {
  'use strict';
  if (window.AXT_CIZ) return;
  var ARAC = [['ok', 'Ok', '<path d="M5 19 19 5M9 5h10v10"/>'], ['kutu', 'Kutu', '<rect x="4" y="6" width="16" height="12" rx="1"/>'], ['kalem', 'Kalem', '<path d="M4 17c3-9 6 4 9-4s4-3 7-5"/>'], ['karart', 'Karart', '<rect x="3" y="8" width="18" height="8" fill="currentColor"/>']];
  var CSS = '.axt-ciz{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#0B1330;color:#fff;font:600 14px "Instrument Sans",system-ui,sans-serif;overflow:hidden}.axt-ciz[open]{display:flex;flex-direction:column}' +
    '.axt-ciz .ar{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;padding:8px max(10px,env(safe-area-inset-right)) 8px max(10px,env(safe-area-inset-left))}.axt-ciz .ar.ust{padding-top:max(8px,env(safe-area-inset-top))}.axt-ciz .ar.alt{justify-content:flex-end;padding-bottom:max(8px,env(safe-area-inset-bottom))}' +
    '.axt-ciz button{display:inline-flex;align-items:center;gap:7px;width:auto;min-height:44px;margin:0;padding:6px 14px;border:1.5px solid rgba(255,255,255,.28);border-radius:12px;background:rgba(255,255,255,.07);box-shadow:none;color:#fff;font:inherit;cursor:pointer}.axt-ciz button:hover{border-color:#fff}.axt-ciz button:focus-visible{outline:3px solid #7EA4FF;outline-offset:2px}.axt-ciz button[aria-pressed="true"]{background:#fff;border-color:#fff;color:#0D1838}.axt-ciz button[disabled]{opacity:.4;pointer-events:none}.axt-ciz button.tm{background:#D64545;border-color:#D64545}.axt-ciz svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}' +
    '.axt-ciz .sah{flex:1;min-height:0;display:grid;place-items:center;padding:4px 10px}.axt-ciz canvas{display:block;max-width:100%;max-height:100%;touch-action:none;cursor:crosshair;border-radius:4px}' +
    '@media (max-width:520px){.axt-ciz .ust button{padding:6px 10px;font-size:13px;gap:5px}}';

  function oku(blob) { return new Promise(function (ok, no) { var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); ok(im); }; im.onerror = function () { URL.revokeObjectURL(u); no(new Error('Görüntü açılamadı')); }; im.src = u; }); }
  function ciz(g, s, k) {
    g.save(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = k; g.strokeStyle = '#E5322D'; g.fillStyle = '#E5322D';
    var a = s.n[0], b = s.n[s.n.length - 1], x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(a.x - b.x), h = Math.abs(a.y - b.y);
    if (s.a === 'karart') { g.fillStyle = '#0B1330'; g.fillRect(x, y, w, h); }
    else if (s.a === 'kutu') g.strokeRect(x, y, w, h);
    else if (s.a === 'kalem') { g.beginPath(); s.n.forEach(function (p, i) { if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.stroke(); }
    else { var an = Math.atan2(b.y - a.y, b.x - a.x), u = k * 4.5; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x - Math.cos(an) * u * .6, b.y - Math.sin(an) * u * .6); g.stroke(); g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - u * Math.cos(an - .48), b.y - u * Math.sin(an - .48)); g.lineTo(b.x - u * Math.cos(an + .48), b.y - u * Math.sin(an + .48)); g.closePath(); g.fill(); }
    g.restore();
  }
  async function ac(blob) {
    var im = await oku(blob);
    if (!document.getElementById('axt-ciz-css')) { var s = document.createElement('style'); s.id = 'axt-ciz-css'; s.textContent = CSS; document.head.appendChild(s); }
    var d = document.createElement('dialog'), L = [], cur = null, arac = 'ok', once = document.activeElement; d.className = 'axt-ciz'; d.setAttribute('aria-label', 'Görüntü üstüne çiz');
    d.innerHTML = '<div class="ar ust" role="toolbar" aria-label="Araçlar">' + ARAC.map(function (a) { return '<button type="button" data-a="' + a[0] + '" aria-pressed="' + (a[0] === arac) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + a[2] + '</svg>' + a[1] + '</button>'; }).join('') + '</div><div class="sah"><canvas></canvas></div>' +
      '<div class="ar alt"><button type="button" data-geri disabled>Geri al</button><button type="button" data-iptal>Vazgeç</button><button type="button" class="tm" data-tamam>Tamam</button></div>';
    var c = d.querySelector('canvas'), g = c.getContext('2d'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    var kal = Math.max(3, Math.round(Math.max(c.width, c.height) / 240));
    var yenile = function () { g.drawImage(im, 0, 0); L.concat(cur ? [cur] : []).forEach(function (s) { ciz(g, s, kal); }); d.querySelector('[data-geri]').disabled = !L.length; };
    var yer = function (e) { var r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * c.width / r.width, y: (e.clientY - r.top) * c.height / r.height }; };
    c.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) {} cur = { a: arac, n: [yer(e)] }; });
    c.addEventListener('pointermove', function (e) { if (!cur) return; if (cur.a === 'kalem') cur.n.push(yer(e)); else cur.n[1] = yer(e); yenile(); });
    var bit = function () { if (!cur) return; var a = cur.n[0], b = cur.n[cur.n.length - 1]; if (cur.n.length > 1 && Math.hypot(a.x - b.x, a.y - b.y) > kal * 2 || cur.n.length > 4) L.push(cur); cur = null; yenile(); };
    c.addEventListener('pointerup', bit); c.addEventListener('pointercancel', bit);
    document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); yenile();
    return new Promise(function (ok) {
      var son = function (v) { try { d.close(); } catch (e) {} d.remove(); if (once && once.isConnected) try { once.focus({ preventScroll: true }); } catch (e) {} ok(v); };
      d.addEventListener('cancel', function (e) { e.preventDefault(); son(null); });
      d.addEventListener('keydown', function (e) { e.stopPropagation(); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && L.length) { e.preventDefault(); L.pop(); yenile(); } });
      d.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
        if (b.hasAttribute('data-a')) { arac = b.getAttribute('data-a'); Array.prototype.forEach.call(d.querySelectorAll('[data-a]'), function (x) { x.setAttribute('aria-pressed', x === b); }); }
        else if (b.hasAttribute('data-geri')) { L.pop(); yenile(); }
        else if (b.hasAttribute('data-iptal') || !L.length) son(null);
        else { var w = c.toDataURL('image/webp', .1).indexOf('data:image/webp') === 0, t = w ? 'image/webp' : 'image/jpeg'; b.disabled = true; c.toBlob(function (x) { son(x ? { blob: x, type: t, ext: w ? 'webp' : 'jpg' } : null); }, t, .88); }
      });
    });
  }
  window.AXT_CIZ = { ac: ac };
})();
