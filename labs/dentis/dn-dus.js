/* ==========================================================================
   ACADEX DENTİS LAB · DUS ve sınav (labs/dentis/dn-dus.js), 04.12.2026
   Alt bölümler (#!dus/<alt>):
     dersler · 16 DUS dersi + asistan bankası; ders seç, soru soru çöz, anında açıklama
     deneme  · karma, süreli mini deneme (DUS oranı: 1 temel / 2 klinik; net = doğru − yanlış ÷ 4)
     defter  · yanlış yaptığın sorular (localStorage acadex.dentis.yanlis), doğru çözünce defterden çıkar
   Sorular Acadex'in özgün sorularıdır; ÖSYM sorusu değildir.
   İlerleme anahtarları: dus.<ders> (en iyi doğru oranı), dus.deneme
   ========================================================================== */
(function () {
  'use strict';
  var DN = window.DN, C = DN.core, V = C.V, X = C.X;
  var el = null, alt = 'dersler', Q = null, DE = null;

  var CSS = '' +
    '.ds-alt{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}' +
    '.ds-g{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(300px,1fr);gap:18px;align-items:start}@media(max-width:980px){.ds-g{grid-template-columns:1fr}}' +
    '.ds-ders{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}' +
    '.ds-ders button{position:relative;text-align:left;padding:13px 14px 12px;border-radius:16px;border:1.5px solid var(--line-2);background:#fff;display:flex;flex-direction:column;gap:6px;min-height:96px;overflow:hidden;transition:transform .2s var(--spring),box-shadow .2s,border-color .2s}' +
    '.ds-ders button:hover{transform:translateY(-3px);border-color:var(--ink);box-shadow:4px 4px 0 var(--ink)}' +
    '.ds-ders button b{font-size:15px;line-height:1.25}.ds-ders button small{color:var(--muted);font-size:12px}' +
    '.ds-ders button .hal{position:absolute;right:10px;top:10px;width:34px;height:34px}' +
    '.ds-ders button.temel{background:linear-gradient(160deg,#fff 60%,#EAF2FC)}.ds-ders button.klinik{background:linear-gradient(160deg,#fff 60%,#E7F7F4)}.ds-ders button.asistan{background:linear-gradient(160deg,#fff 60%,#FDE7E6)}' +
    '.ds-grp{grid-column:1/-1;font-family:"JetBrains Mono",monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--teal-d);margin:8px 2px 0}' +
    '.ds-soru{font-size:18px;line-height:1.5;font-weight:600;margin:8px 0 14px}' +
    '.ds-ust{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}' +
    '.ds-saat{font-family:"JetBrains Mono",monospace;font-size:20px;font-weight:600;padding:6px 12px;border-radius:12px;background:var(--ink);color:#fff}.ds-saat.az{background:var(--bad)}' +
    '.ds-nokta{display:flex;flex-wrap:wrap;gap:5px;margin:10px 0}.ds-nokta span{width:22px;height:22px;border-radius:7px;background:var(--line);display:grid;place-items:center;font-size:10.5px;font-weight:700;font-family:"JetBrains Mono",monospace;color:var(--muted)}' +
    '.ds-nokta span.on{outline:2px solid var(--ink)}.ds-nokta span.d{background:var(--ok);color:#fff}.ds-nokta span.y{background:var(--bad);color:#fff}.ds-nokta span.b{background:var(--warn-s);color:var(--sun-d)}' +
    '.ds-acik{margin-top:12px;padding:12px 14px;border-radius:14px;background:var(--teal-s);border:1.5px solid var(--teal);font-size:14.5px;line-height:1.5;animation:vin .3s var(--ease)}' +
    '.ds-sonuc svg{display:block;width:100%;height:auto}' +
    '.ds-net{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}.ds-net div{padding:10px;border-radius:14px;background:#fff;border:1.5px solid var(--line-2);text-align:center}.ds-net b{display:block;font-family:"Bricolage Grotesque",sans-serif;font-size:24px}.ds-net small{font-size:11.5px;font-weight:700;color:var(--muted)}';

  var dersSoru = function (d) { var o = []; V.SORU.forEach(function (s, i) { if (s[0] === d) o.push(i); }); return o; };
  var yanlislar = function () { return C.ls.get('yanlis', []); };
  var yanlisYaz = function (i, yanlis) { var y = yanlislar().filter(function (x) { return x !== i; }); if (yanlis) y.unshift(i); C.ls.set('yanlis', y.slice(0, 120)); };
  var halka = function (p) { var r = 14, c = 2 * Math.PI * r; return '<svg class="hal" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="' + r + '" fill="none" stroke="#E2ECEA" stroke-width="4"/><circle cx="17" cy="17" r="' + r + '" fill="none" stroke="' + (p >= 85 ? '#23895A' : p >= 50 ? '#E8B04A' : '#1F9E92') + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 17 17)"/><text x="17" y="21" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700" fill="#0D1838">' + (p ? Math.round(p) : '') + '</text></svg>'; };

  /* ---------- ders listesi ---------- */
  var dersBoya = function () {
    var IL = C.ilerleme().dus || {}, as = C.seviye() === 'as';
    var gruplar = as ? [['asistan', 'Asistan ve klinik yardımcılığı'], ['temel', 'Temel bilimler (DUS)'], ['klinik', 'Klinik bilimler (DUS)']] : [['temel', 'Temel bilimler · DUS’ta 40 soru'], ['klinik', 'Klinik bilimler · DUS’ta 80 soru'], ['asistan', 'Asistan ve klinik yardımcılığı']];
    return '<div class="ds-g"><div><div class="ds-ders">' + gruplar.map(function (g) {
      return '<div class="ds-grp">' + X(g[1]) + '</div>' + Object.keys(V.DERS).filter(function (k) { return V.DERS[k].g === g[0]; }).map(function (k) {
        var n = dersSoru(k).length, p = IL[k] || 0;
        return '<button type="button" class="' + g[0] + '" data-ders="' + k + '">' + halka(p) + '<b>' + X(V.DERS[k].ad) + '</b><small>' + n + ' soru</small></button>';
      }).join('');
    }).join('') + '</div></div>' +
      '<div class="card"><span class="k">sınavı tanı</span><h3>' + (as ? 'Asistan bankası' : 'DUS nasıl bir sınav?') + '</h3>' +
      (as ? '<p class="sub">Asistan soruları klinik akış, enfeksiyon kontrolü, materyal ve hasta güvenliği üzerine. İstersen diş hekimliği derslerine de göz at.</p>' :
        '<ul class="sub" style="padding-left:18px"><li>Temel bilimler testi 40, klinik bilimler testi 80 soru; her soru beş seçenekli.</li><li>Klinik bilimlerin 8 dalından eşit sayıda soru gelir.</li><li>Netlerde dört yanlış bir doğruyu götürür.</li><li>Güncel kılavuz ve tarih için ÖSYM duyurularına bak.</li></ul>') +
      C.mineDer('Her doğru cevabın altında açıklama var. Yanlış yaptığın sorular <b>Yanlış defterine</b> gider; doğru çözünce defterden çıkar.', { salla: false }) +
      '<p class="sub" style="font-size:12.5px;margin-top:10px">Sorular Acadex ekibinin özgün eğitim sorularıdır; ÖSYM’nin çıkmış soruları değildir.</p></div></div>';
  };

  /* ---------- soru çözme (ders ve defter ortak) ---------- */
  var baslat = function (liste, ad, tur) { Q = { liste: C.shuffle(liste), i: 0, cev: {}, ad: ad, tur: tur, sira: {} }; boya(); };
  var soruHTML = function (qi, secilen, goster) {
    var s = V.SORU[qi], sira = Q && Q.sira[qi] || (Q ? (Q.sira[qi] = C.shuffle([0, 1, 2, 3, 4])) : [0, 1, 2, 3, 4]);
    return '<div class="ds-soru">' + X(s[1]) + '</div><div class="opts">' + sira.map(function (j, n) {
      var cl = goster ? (j === s[3] ? ' dogru' : j === secilen ? ' yanlis' : '') : (j === secilen ? ' sec' : '');
      return '<button type="button" class="opt' + cl + '" data-cev="' + j + '"' + (goster ? ' disabled' : '') + '><b>' + C.harf(n) + '</b>' + X(s[2][j]) + '</button>';
    }).join('') + '</div>' + (goster ? '<div class="ds-acik"><b>' + (secilen === s[3] ? '✓ Doğru.' : '✕ Doğru cevap: ' + X(s[2][s[3]]) + '.') + '</b> ' + X(s[4]) + '</div>' : '');
  };
  var calismaBoya = function () {
    var qi = Q.liste[Q.i], c = Q.cev[qi], bitti = Q.i >= Q.liste.length;
    if (bitti) {
      var d = 0; Q.liste.forEach(function (x) { if (Q.cev[x] === V.SORU[x][3]) d++; });
      var pct = d / Q.liste.length * 100;
      return '<div class="ds-g"><div class="card">' + C.karne(pct, Q.ad, [[d === Q.liste.length, d + '/' + Q.liste.length + ' doğru']], Q.tur === 'defter' ? 'Doğru çözdüğün sorular defterden çıktı.' : 'Açıklamaları okumak, soruyu doğru yapmaktan çok daha kalıcıdır.') +
        '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button type="button" class="btn t" data-yeniden>Yeniden çöz</button><button type="button" class="btn g" data-ds-geri>Derslere dön</button></div></div><div></div></div>';
    }
    var s = V.SORU[qi], ders = V.DERS[s[0]];
    return '<div class="ds-g"><div class="card"><div class="ds-ust"><span class="k" style="margin:0">' + X(Q.ad) + ' · ' + (Q.i + 1) + '/' + Q.liste.length + '</span><button type="button" class="btn g s" data-ds-geri>← Dersler</button></div>' +
      '<div class="ds-nokta">' + Q.liste.map(function (x, n) { var cc = Q.cev[x]; return '<span class="' + (n === Q.i ? 'on ' : '') + (cc == null ? '' : cc === V.SORU[x][3] ? 'd' : 'y') + '">' + (n + 1) + '</span>'; }).join('') + '</div>' +
      soruHTML(qi, c, c != null) + (c != null ? '<button type="button" class="btn t" style="margin-top:12px" data-sonraki>' + (Q.i < Q.liste.length - 1 ? 'Sonraki soru →' : 'Sonucu gör') + '</button>' : '') + '</div>' +
      '<div class="card"><span class="k">' + X(ders.ad) + '</span>' + C.mineDer(c == null ? 'Önce kendi cevabını seç; açıklama sonra gelir.' : c === s[3] ? 'Harika! Açıklamaya da bir göz at: benzer soru farklı köşeden gelebilir.' : 'Bu soru Yanlış defterine eklendi. Açıklamayı okuyup sonra tekrar dene.', { salla: c === s[3] }) + '</div></div>';
  };
  var calismaCevap = function (j) {
    var qi = Q.liste[Q.i]; if (Q.cev[qi] != null) return;
    Q.cev[qi] = j; var ok = j === V.SORU[qi][3]; yanlisYaz(qi, !ok);
    C.live(ok ? 'Doğru.' : 'Yanlış.');
    if (Q.tur === 'ders') {
      var dd = V.SORU[qi][0], hepsi = Q.liste.every(function (x) { return Q.cev[x] != null; });
      if (hepsi) { var d = 0; Q.liste.forEach(function (x) { if (Q.cev[x] === V.SORU[x][3]) d++; }); C.kaydet('dus', dd, d / Q.liste.length * 100); }
    }
    boya();
  };

  /* ---------- deneme ---------- */
  var denemeKur = function () {
    var as = C.seviye() === 'as', temel = [], klinik = [], asis = [];
    V.SORU.forEach(function (s, i) { var g = V.DERS[s[0]].g; (g === 'temel' ? temel : g === 'klinik' ? klinik : asis).push(i); });
    var liste = as ? C.shuffle(asis).slice(0, 10).concat(C.shuffle(klinik).slice(0, 5)) : C.shuffle(temel).slice(0, 7).concat(C.shuffle(klinik).slice(0, 14));
    DE = { liste: liste, i: 0, cev: {}, sira: {}, kalan: liste.length * 75, bitti: false, t: null };
    DE.t = setInterval(function () {
      if (!DE || DE.bitti) return; DE.kalan--;
      var s = el.querySelector('[data-saat]'); if (s) { s.textContent = sure(DE.kalan); s.classList.toggle('az', DE.kalan < 60); }
      if (DE.kalan <= 0) denemeBitir();
    }, 1000);
    boya();
  };
  var sure = function (s) { s = Math.max(0, s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
  var denemeBitir = function () {
    if (!DE || DE.bitti) return; DE.bitti = true; clearInterval(DE.t);
    var d = 0, y = 0; DE.liste.forEach(function (qi) { var c = DE.cev[qi]; if (c == null) return; if (c === V.SORU[qi][3]) d++; else { y++; } yanlisYaz(qi, c !== V.SORU[qi][3]); });
    DE.d = d; DE.y = y; DE.net = d - y / 4;
    C.kaydet('dus', 'deneme', Math.max(0, DE.net / DE.liste.length * 100));
    boya();
  };
  var denemeBoya = function () {
    if (!DE) {
      var as = C.seviye() === 'as';
      return '<div class="ds-g"><div class="card"><span class="k">mini deneme</span><h2>' + (as ? '15 soruluk asistan denemesi' : '21 soruluk karma deneme') + '</h2><p class="sub">' + (as ? '10 asistan + 5 klinik soru.' : '7 temel + 14 klinik soru: DUS’taki 1’e 2 oranı.') + ' Soru başına 75 saniye; süre bitince sınav kendiliğinden kapanır. Net = doğru − yanlış ÷ 4; boş bırakmak net düşürmez.</p>' +
        '<button type="button" class="btn t" data-deneme-bas>Denemeye başla</button></div><div class="card">' + C.mineDer('Bilmediğin soruyu boş bırak; sallamak netini düşürebilir.', { ayna: true }) + '</div></div>';
    }
    if (DE.bitti) {
      var per = {}; DE.liste.forEach(function (qi) { var k = V.SORU[qi][0], c = DE.cev[qi]; per[k] = per[k] || { d: 0, y: 0, b: 0 }; if (c == null) per[k].b++; else if (c === V.SORU[qi][3]) per[k].d++; else per[k].y++; });
      var ks = Object.keys(per), bw = 520, rh = 26;
      var graf = '<svg viewBox="0 0 ' + (bw + 214) + ' ' + (ks.length * rh + 10) + '" role="img" aria-label="Ders bazında sonuç">' + ks.map(function (k, i) {
        var p = per[k], n = p.d + p.y + p.b, x = 214, y = 6 + i * rh, wd = p.d / n * bw, wy = p.y / n * bw;
        return '<text x="206" y="' + (y + 15) + '" text-anchor="end" font-family="Inter,sans-serif" font-size="12.5" font-weight="600" fill="#0D1838">' + X(V.DERS[k].ad) + '</text><rect x="' + x + '" y="' + y + '" width="' + bw + '" height="18" rx="5" fill="#EEF3F2"/>' +
          (wd ? '<rect x="' + x + '" y="' + y + '" width="' + wd.toFixed(1) + '" height="18" rx="5" fill="#23895A"/>' : '') + (wy ? '<rect x="' + (x + wd).toFixed(1) + '" y="' + y + '" width="' + wy.toFixed(1) + '" height="18" rx="5" fill="#E05A4E"/>' : '');
      }).join('') + '</svg>';
      return '<div class="ds-g"><div class="card ds-sonuc"><span class="k">deneme sonucu</span><div class="ds-net"><div><b class="ok">' + DE.d + '</b><small>doğru</small></div><div><b class="bad">' + DE.y + '</b><small>yanlış</small></div><div><b>' + (DE.liste.length - DE.d - DE.y) + '</b><small>boş</small></div><div><b>' + DE.net.toFixed(2).replace('.', ',') + '</b><small>net</small></div></div>' + graf +
        '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button type="button" class="btn t" data-deneme-yeni>Yeni deneme</button><button type="button" class="btn g" data-ds-alt="defter">Yanlış defterine git</button></div></div>' +
        '<div class="card"><h3>Cevap anahtarı</h3><div class="opts">' + DE.liste.map(function (qi, n) { var s = V.SORU[qi], c = DE.cev[qi]; return '<div class="opt" style="cursor:default;' + (c == null ? '' : c === s[3] ? 'border-color:var(--ok)' : 'border-color:var(--bad)') + '"><b>' + (n + 1) + '</b><span><small>' + X(V.DERS[s[0]].ad) + '</small><br>' + X(s[2][s[3]]) + '</span></div>'; }).join('') + '</div></div></div>';
    }
    var qi = DE.liste[DE.i], c = DE.cev[qi];
    if (!DE.sira[qi]) DE.sira[qi] = C.shuffle([0, 1, 2, 3, 4]);
    var s = V.SORU[qi];
    return '<div class="ds-g"><div class="card"><div class="ds-ust"><span class="k" style="margin:0">' + X(V.DERS[s[0]].ad) + ' · ' + (DE.i + 1) + '/' + DE.liste.length + '</span><span class="ds-saat' + (DE.kalan < 60 ? ' az' : '') + '" data-saat>' + sure(DE.kalan) + '</span></div>' +
      '<div class="ds-nokta">' + DE.liste.map(function (x, n) { return '<span class="' + (n === DE.i ? 'on ' : '') + (DE.cev[x] != null ? 'b' : '') + '" data-git="' + n + '" style="cursor:pointer">' + (n + 1) + '</span>'; }).join('') + '</div>' +
      '<div class="ds-soru">' + X(s[1]) + '</div><div class="opts">' + DE.sira[qi].map(function (j, n) { return '<button type="button" class="opt' + (c === j ? ' sec' : '') + '" data-dc="' + j + '"><b>' + C.harf(n) + '</b>' + X(s[2][j]) + '</button>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button type="button" class="btn g" data-dgit="-1"' + (DE.i ? '' : ' disabled') + '>← Önceki</button>' + (c != null ? '<button type="button" class="btn g" data-dbos>Cevabı sil</button>' : '') + '<button type="button" class="btn g" data-dgit="1"' + (DE.i < DE.liste.length - 1 ? '' : ' disabled') + '>Sonraki →</button><button type="button" class="btn t" data-dbitir>Sınavı bitir</button></div></div>' +
      '<div class="card">' + C.mineDer('Deneme sırasında açıklama gösterilmez. Bitirince cevap anahtarı ve ders bazında sonuç gelir.', { salla: false }) + '</div></div>';
  };

  /* ---------- defter ---------- */
  var defterBoya = function () {
    var y = yanlislar().filter(function (i) { return V.SORU[i]; });
    if (!y.length) return '<div class="ds-g"><div class="card"><h2>Yanlış defterin boş</h2><p class="sub">Derslerde ya da denemede yanlış yaptığın sorular burada birikir.</p><button type="button" class="btn t" data-ds-alt="dersler">Derslere git</button></div><div class="card">' + C.mineDer('Boş defter, temiz ağız gibidir. ✨', { salla: true }) + '</div></div>';
    var per = {}; y.forEach(function (i) { var k = V.SORU[i][0]; per[k] = (per[k] || 0) + 1; });
    return '<div class="ds-g"><div class="card"><span class="k">yanlış defteri · ' + y.length + ' soru</span><h2>Tekrar zamanı</h2><div class="seg" style="margin:10px 0">' + Object.keys(per).map(function (k) { return '<span class="chip">' + X(V.DERS[k].ad) + ' · ' + per[k] + '</span>'; }).join('') + '</div>' +
      '<button type="button" class="btn t" data-defter-bas>Defterdeki ' + Math.min(y.length, 15) + ' soruyu çöz</button></div><div class="card"><h3>Defterdeki sorular</h3><div class="opts">' + y.slice(0, 12).map(function (i) { return '<div class="opt" style="cursor:default"><b>•</b><span><small>' + X(V.DERS[V.SORU[i][0]].ad) + '</small><br>' + X(V.SORU[i][1]) + '</span></div>'; }).join('') + '</div></div></div>';
  };

  /* ---------- çatı ---------- */
  var ALT = [['dersler', 'Dersler'], ['deneme', 'Mini deneme'], ['defter', 'Yanlış defteri']];
  var boya = function () {
    var h = '<div class="ds-alt seg">' + ALT.map(function (a) { return '<button type="button" class="chip" data-ds-alt="' + a[0] + '" aria-pressed="' + (alt === a[0]) + '">' + a[1] + (a[0] === 'defter' && yanlislar().length ? ' (' + yanlislar().length + ')' : '') + '</button>'; }).join('') + '</div>';
    h += alt === 'deneme' ? denemeBoya() : Q && alt === Q.alt ? calismaBoya() : alt === 'defter' ? defterBoya() : dersBoya();
    el.querySelector('[data-ds]').innerHTML = h;
  };
  var tikla = function (e) {
    var t = e.target, a;
    if ((a = t.closest('[data-ds-alt]'))) { alt = a.getAttribute('data-ds-alt'); Q = null; boya(); DN.bridgeSend(); return; }
    if ((a = t.closest('[data-ders]'))) { var k = a.getAttribute('data-ders'); baslat(dersSoru(k), V.DERS[k].ad, 'ders'); Q.alt = 'dersler'; boya(); DN.bridgeSend(); return; }
    if (t.closest('[data-ds-geri]')) { Q = null; boya(); return; }
    if ((a = t.closest('[data-cev]')) && Q) { calismaCevap(+a.getAttribute('data-cev')); return; }
    if (t.closest('[data-sonraki]')) { Q.i++; boya(); return; }
    if (t.closest('[data-yeniden]')) { var l = Q.liste, ad = Q.ad, tur = Q.tur, al = Q.alt; baslat(l, ad, tur); Q.alt = al; boya(); return; }
    if (t.closest('[data-defter-bas]')) { baslat(yanlislar().filter(function (i) { return V.SORU[i]; }).slice(0, 15), 'Yanlış defteri', 'defter'); Q.alt = 'defter'; boya(); return; }
    if (t.closest('[data-deneme-bas]') || t.closest('[data-deneme-yeni]')) { if (DE) clearInterval(DE.t); DE = null; denemeKur(); return; }
    if (DE && !DE.bitti) {
      if ((a = t.closest('[data-dc]'))) { DE.cev[DE.liste[DE.i]] = +a.getAttribute('data-dc'); if (DE.i < DE.liste.length - 1) { DE.i++; } boya(); return; }
      if ((a = t.closest('[data-dgit]'))) { DE.i = Math.max(0, Math.min(DE.liste.length - 1, DE.i + +a.getAttribute('data-dgit'))); boya(); return; }
      if ((a = t.closest('[data-git]'))) { DE.i = +a.getAttribute('data-git'); boya(); return; }
      if (t.closest('[data-dbos]')) { delete DE.cev[DE.liste[DE.i]]; boya(); return; }
      if (t.closest('[data-dbitir]')) { var bos = DE.liste.length - Object.keys(DE.cev).length; if (bos && !t.closest('[data-dbitir]').dataset.onay) { var b = t.closest('[data-dbitir]'); b.dataset.onay = 1; b.textContent = bos + ' boş var, yine de bitir'; return; } denemeBitir(); }
    }
  };

  DN.st.dus = {
    init: function (e) {
      el = e; var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      el.innerHTML = '<div data-ds></div>'; el.addEventListener('click', tikla); boya();
    },
    show: function (a) { if (a && ALT.some(function (x) { return x[0] === a; })) { alt = a; Q = null; boya(); } else if (a && V.DERS[a]) { baslat(dersSoru(a), V.DERS[a].ad, 'ders'); Q.alt = alt = 'dersler'; boya(); } },
    seviye: function () { if (!DE || DE.bitti) { DE = null; } boya(); },
    ctx: function () {
      /* sınav sürerken Acadia'ya soru metni verme: kopya olmasın */
      if (alt === 'deneme' && DE && !DE.bitti) return { sel: { key: 'dentis.dus.deneme', title: 'DUS mini deneme', la: 'Dentis Lab', rows: [], about: 'öğrenci süreli bir deneme çözüyor; soruların cevabını verme, yalnız sınav stratejisi konuş.' }, chips: [] };
      if (Q && Q.i < Q.liste.length) { var s = V.SORU[Q.liste[Q.i]], cvp = Q.cev[Q.liste[Q.i]] != null; return { sel: { key: 'dentis.dus.' + s[0], title: V.DERS[s[0]].ad, la: 'Dentis Lab', rows: [], about: 'öğrenci şu soruyu çözüyor: ' + s[1] + (cvp ? ' (cevapladı; doğru cevap: ' + s[2][s[3]] + ').' : ' (henüz cevaplamadı: cevabı söyleme, ipucu ver).') }, chips: cvp ? ['Bunu daha basit anlat'] : ['İpucu ver'] }; }
      return { sel: { key: 'dentis.dus', title: 'DUS ve sınav', la: 'Dentis Lab', rows: [], about: 'öğrenci DUS hazırlık bölümünde.' }, chips: ['DUS’ta net nasıl hesaplanır?'] };
    }
  };
})();
