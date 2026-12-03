/* ==========================================================================
   ACADEX MEDLAB · FARMAKOPE (labs/farmakope/fk-app.js), 03.12.2026
   1546 kitabı açılışı → ecza dolabı (14 sistem çekmecesi) → sınıf şişeleri → ilaç sayfası
   (açık kitap: kimya PubChem'den canlı, mekanizma, PK, dikkat, hikâye, etkileşim) →
   mekanizma tiyatrosu + ADME yolculuğu (fk-mekanizma.js) → oyun masası (fk-oyun.js) →
   koleksiyon kitabı + rozetler. Anlatıcı: Havan (havan-dibek maskot).
   İlerleme cihazda saklanır (acadex.farmakope.*): ogren (mühürlenen ilaçlar), kart (Leitner),
   oyun (rekorlar), vaka (çözülen vakalar), rozet, gun (günün ilacı açılan günler), pc (PubChem önbelleği).
   ========================================================================== */
(function () {
  'use strict';
  var D = document, W = window, V = W.AXFKP, M = W.FKMEK, O = W.FKOYUN; if (!V || !M || !O) return;
  var $ = function (s, r) { return (r || D).querySelector(s); };
  var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var RM = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var ls = {
    get: function (k, d) { try { var v = localStorage.getItem('acadex.farmakope.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('acadex.farmakope.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var norm = function (t) { return String(t || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i'); };
  var kisa = function (t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  var bugun = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  var ogren = ls.get('ogren', []), kart = ls.get('kart', {}), oyun = ls.get('oyun', {}), vaka = ls.get('vaka', {}), rozet = ls.get('rozet', {}), gun = ls.get('gun', []), pcc = ls.get('pc', {});
  var S = { sis: null, sinif: null };
  var sinifOf = function (d) { return V.sinifBul(d.sinif); };
  var sisOf = function (d) { return V.sistemBul(sinifOf(d).sis); };
  var ogrendi = function (id) { return ogren.indexOf(id) >= 0; };

  /* ---------------- Havan: anlatıcı ---------------- */
  var HAVAN_SVG = '<svg viewBox="0 0 120 130" aria-hidden="true"><ellipse cx="60" cy="122" rx="40" ry="6" fill="rgba(42,28,18,.18)"/>' +
    '<g class="tokmak"><path d="M64 70 96 12" stroke="#7A3B20" stroke-width="11" stroke-linecap="round"/><circle cx="97" cy="11" r="8" fill="#8A4A2A"/></g>' +
    '<path d="M14 62h92l-10 40q-4 16-36 16T24 102z" fill="url(#hv-g)" stroke="#6E4C18" stroke-width="3"/><path d="M10 60h100" stroke="#6E4C18" stroke-width="7" stroke-linecap="round"/>' +
    '<defs><linearGradient id="hv-g" x1="0" x2="1"><stop offset="0" stop-color="#C99A45"/><stop offset=".45" stop-color="#F0D594"/><stop offset="1" stop-color="#9C7128"/></linearGradient></defs>' +
    '<g class="goz"><ellipse cx="45" cy="82" rx="5" ry="6.5" fill="#2A1C12"/><ellipse cx="75" cy="82" rx="5" ry="6.5" fill="#2A1C12"/><circle cx="47" cy="80" r="1.6" fill="#fff"/><circle cx="77" cy="80" r="1.6" fill="#fff"/></g>' +
    '<path d="M50 96q10 8 20 0" stroke="#2A1C12" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="36" cy="94" rx="5" ry="3" fill="#E5967A" opacity=".6"/><ellipse cx="84" cy="94" rx="5" ry="3" fill="#E5967A" opacity=".6"/></svg>';
  var SOZ = [
    'Ben Havan. 1546\'dan beri ilaç dövüyorum; sen de sayfaları mühürle!',
    'İpucu: -olol ile biten neredeyse her şey beta blokerdir.',
    '-pril ACE inhibitörü, -sartan ARB. İkisini birlikte kullanmayız!',
    'Rifampisin gözyaşını bile turuncuya boyar. Hastayı önceden uyar.',
    'Dar terapötik aralık: digoksin, lityum, varfarin, teofilin. Bunlarda etkileşim avla!',
    'Metotreksat romatolojide HAFTADA bir. Günlük alınırsa ölümcül olabilir.',
    'Kartların her gün birazını tekrar et: aralıklı tekrar, ezberden çok daha kalıcı.',
    'Oral alınan ilaç önce karaciğere uğrar: buna ilk geçiş etkisi denir.',
    'Bir ilacı öğrenmenin en iyi yolu: sınıfını, hedefini ve tek bir tehlikesini bilmek.',
    'Mekanizma tiyatrosunda perdeyi aç; ilacı hedefinde izle.',
    'Kitabının bütün sayfaları dolunca Cordus\'un mirasını alırsın.'
  ];
  var havanT = null;
  var havan = function (hal, soz) {
    [].forEach.call(D.querySelectorAll('.fk-havan'), function (h) { h.classList.remove('mutlu', 'uzgun'); void h.offsetWidth; if (hal) h.classList.add(hal); });
    var b = $('#fk-balon'); if (soz && b) b.textContent = soz;
    var ob = $('#fk-oy-balon'); if (ob) ob.textContent = soz || (hal === 'mutlu' ? ['Harika!', 'İşte bu!', 'Tam isabet!', 'Kitabına yaraşır!'][Math.floor(Math.random() * 4)] : hal === 'uzgun' ? ['Olsun, açıklamayı oku.', 'Bir dahakine!', 'Hata öğretir.'][Math.floor(Math.random() * 3)] : ob.textContent);
    clearTimeout(havanT);
  };

  /* ---------------- tost + rozet ---------------- */
  var muhurSvg = function (renk, harf) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4c8 0 10 6 17 8s14-2 18 5-1 12 2 19 9 10 6 18-10 7-13 14 1 13-6 17-12-1-18 2-9 9-16 9-10-6-16-9-13 2-17-5 1-12-2-19-9-10-6-18 10-7 13-14-1-13 6-17 12 1 18-2 9-9 17-9z" fill="' + renk + '"/>' +
      '<circle cx="50" cy="50" r="30" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2"/><circle cx="50" cy="50" r="25" fill="rgba(0,0,0,.12)"/>' +
      '<text x="50" y="60" text-anchor="middle" font-family="Cormorant Garamond,serif" font-weight="700" font-size="30" fill="rgba(255,240,210,.92)">' + X(harf) + '</text></svg>';
  };
  var tostT = null;
  var tost = function (svg, b, s) { var t = $('#fk-tost'); t.innerHTML = svg + '<div><b>' + X(b) + '</b><span>' + X(s) + '</span></div>'; t.classList.add('on'); clearTimeout(tostT); tostT = setTimeout(function () { t.classList.remove('on'); }, 3600); };
  var rozetKontrol = function () {
    var R = O.rozetHesap(V, { ogren: ogren, kart: kart, oyun: oyun, vaka: vaka, gun: gun }), yeni = null;
    R.forEach(function (id) { if (!rozet[id]) { rozet[id] = Date.now(); yeni = id; } });
    if (yeni) { ls.set('rozet', rozet); var z = O.ROZET.filter(function (x) { return x.id === yeni; })[0]; tost(muhurSvg(z.r, z.ad.charAt(0)), 'Yeni rozet: ' + z.ad, z.d); havan('mutlu', 'Rozet kazandın: ' + z.ad + '!'); }
    sayac();
  };

  /* ---------------- açılış ---------------- */
  var intro = function () {
    var el = $('#fk-intro'); var goruldu = false; try { goruldu = sessionStorage.getItem('acadex.farmakope.intro') === '1'; } catch (e) {}
    if (RM || goruldu || location.hash) return;
    el.hidden = false;
    var bit = function () { el.classList.add('bitti'); try { sessionStorage.setItem('acadex.farmakope.intro', '1'); } catch (e) {} setTimeout(function () { el.hidden = true; }, 650); havan('mutlu'); };
    setTimeout(function () { el.classList.add('ac'); }, 450);
    var t = setTimeout(bit, 4400);
    $('#fk-atla').addEventListener('click', function () { clearTimeout(t); bit(); });
  };

  /* ---------------- raf: kavanozlar, terazi, mum ---------------- */
  var raf = function () {
    var kv = '', renk = ['#2F5D50', '#8E2A1E', '#3B5C8C', '#B8893A', '#5A4FCF', '#2E8E5B'];
    [70, 150, 230, 770, 850, 1010, 1090].forEach(function (x, i) {
      var r = renk[i % renk.length];
      kv += '<g transform="translate(' + x + ' 0)"><path d="M-26 70q0-10 8-12h36q8 2 8 12v52q0 12-12 12h-28q-12 0-12-12z" fill="#F4EAD5" stroke="#2E1A0E" stroke-width="2"/><path d="M-26 92h52v20h-52z" fill="' + r + '"/><rect x="-20" y="48" width="40" height="12" rx="3" fill="' + r + '" stroke="#2E1A0E" stroke-width="2"/>' +
        '<text y="106" text-anchor="middle" font-family="Cormorant Garamond,serif" font-weight="700" font-size="11" fill="#F4EAD5">' + ['AQUA', 'SAL', 'OPIUM', 'CHINA', 'RHEUM', 'MEL', 'SULPH'][i] + '</text></g>';
    });
    var oran = ogren.length / V.ILAC.length, aci = Math.round((0.5 - oran) * 24);
    return '<svg viewBox="0 0 1200 150" preserveAspectRatio="xMidYMax slice"><rect y="134" width="1200" height="16" fill="#2E1A0E"/><rect y="130" width="1200" height="6" fill="#6B4128"/>' + kv +
      /* terazi */ '<g transform="translate(0 0)"><path d="M600 40v88M570 128h60" stroke="#C99A45" stroke-width="6" stroke-linecap="round"/><g class="terazi" style="transform:rotate(' + aci + 'deg)"><path d="M520 40h160" stroke="#E2C27A" stroke-width="5" stroke-linecap="round"/>' +
      '<g class="kef"><path d="M520 40l-22 52h44z" fill="none" stroke="#C99A45" stroke-width="1.5"/><path d="M494 92h52q-4 12-26 12t-26-12z" fill="#C99A45"/><circle cx="512" cy="86" r="6" fill="#8E2A1E"/><circle cx="526" cy="88" r="5" fill="#F4EAD5"/></g>' +
      '<g class="kef"><path d="M680 40l-22 52h44z" fill="none" stroke="#C99A45" stroke-width="1.5"/><path d="M654 92h52q-4 12-26 12t-26-12z" fill="#C99A45"/><rect x="666" y="80" width="12" height="10" fill="#7A6A55"/><rect x="680" y="76" width="14" height="14" fill="#7A6A55"/></g></g><circle cx="600" cy="38" r="7" fill="#E2C27A"/></g>' +
      /* havan */ '<g transform="translate(360 60)"><path d="M0 32h64l-8 34q-3 8-24 8T8 66z" fill="#C99A45" stroke="#6E4C18" stroke-width="2"/><path d="M36 34 60 -6" stroke="#7A3B20" stroke-width="8" stroke-linecap="round"/><path class="buhar" d="M20 24q-6-10 0-18t0-18" stroke="#F4EAD5" stroke-width="3" fill="none"/></g>' +
      /* mum */ '<g transform="translate(940 64)"><rect x="-8" y="20" width="16" height="50" fill="#F4EAD5"/><path d="M-14 70h28v6h-28z" fill="#C99A45"/><path class="alev" d="M0 -4q10 14 0 24q-10-10 0-24z" fill="#F7B64B"/><circle cx="0" cy="12" r="22" fill="#FFD27A" opacity=".12"/></g>' +
      /* kitap */ '<g transform="translate(450 96)"><rect width="74" height="34" rx="3" fill="#5A2A17"/><rect x="4" y="4" width="66" height="26" fill="none" stroke="#E2C27A"/><text x="37" y="22" text-anchor="middle" font-family="Cormorant Garamond,serif" font-size="10" font-weight="700" fill="#E2C27A">1546</text></g></svg>';
  };

  /* ---------------- dolap ---------------- */
  var cekmeceler = function () {
    $('#fk-cek').innerHTML = V.SISTEM.map(function (s) {
      var L = V.sistemIlac(s.id), n = L.filter(function (d) { return ogrendi(d.id); }).length;
      return '<button type="button" class="fk-c" data-sis="' + s.id + '" aria-expanded="' + (S.sis === s.id) + '" aria-controls="fk-icerik" style="--bc:' + s.renk + '"><span class="on"><i class="ser"></i><span class="lev">' + X(s.ad) + '</span><span class="kul"></span><span class="ilr">' + n + '/' + L.length + '</span><span class="bar"><i style="width:' + Math.round(n / L.length * 100) + '%"></i></span></span></button>';
    }).join('');
    $('#fk-raf').innerHTML = raf();
  };
  var siseSvg = function (renk, i) {
    var t = i % 3;
    var g = t === 0 ? '<path d="M20 4h14v14q14 8 14 26v14q0 6-6 6H12q-6 0-6-6V44q0-18 14-26z"/>' : t === 1 ? '<path d="M8 14q0-6 6-6h26q6 0 6 6v42q0 8-8 8H16q-8 0-8-8z"/><path d="M14 2h26v8H14z"/>' : '<path d="M22 4h10v18l14 30q4 12-8 12H16q-12 0-8-12l14-30z"/>';
    return '<svg viewBox="0 0 54 66" aria-hidden="true"><g fill="#FFF8EA" stroke="#5A2A17" stroke-width="2">' + g + '</g><clipPath id="sc' + i + '">' + g + '</clipPath><rect clip-path="url(#sc' + i + ')" x="0" y="36" width="54" height="30" fill="' + renk + '" opacity=".85"><animate attributeName="y" values="36;34;36" dur="3s" repeatCount="indefinite"/></rect><rect x="14" y="40" width="26" height="12" rx="2" fill="#F4EAD5" stroke="#5A2A17" stroke-width="1"/></svg>';
  };
  var icerik = function () {
    var el = $('#fk-icerik');
    if (!S.sis) { el.innerHTML = ''; return; }
    var sis = V.sistemBul(S.sis), SN = V.SINIF.filter(function (c) { return c.sis === sis.id && V.sinifIlac(c.id).length; });
    var h = '<div class="fk-ic" style="--bc:' + sis.renk + '"><div class="fk-ic-u"><h2>' + X(sis.ad) + '</h2><small>' + SN.length + ' sınıf · ' + V.sistemIlac(sis.id).length + ' ilaç · bir şişe seç</small><button type="button" class="fk-x" data-kapat-cek aria-label="Çekmeceyi kapat" style="margin-left:auto">×</button></div><div class="fk-sise">' +
      SN.map(function (c, i) { var L = V.sinifIlac(c.id), n = L.filter(function (d) { return ogrendi(d.id); }).length; return '<button type="button" class="fk-s" data-sinif="' + c.id + '" aria-pressed="' + (S.sinif === c.id) + '" style="animation-delay:' + (RM ? 0 : i * 0.04) + 's">' + siseSvg(sis.renk, i) + '<b>' + X(c.ad) + '</b><small>' + X(c.atc || '') + (c.kok ? ' · ' + X(c.kok) : '') + '</small>' + (n ? '<span class="dolu">' + n + '/' + L.length + '</span>' : '') + '</button>'; }).join('') + '</div>';
    var c = S.sinif && V.sinifBul(S.sinif);
    if (c && c.sis === sis.id) {
      h += '<div class="fk-sinif" id="fk-sinif"><div class="ust"><h3>' + X(c.ad) + '</h3><span class="fk-et">ATC ' + X(c.atc || '—') + '</span>' + (c.kok ? '<span class="fk-et">kök ' + X(c.kok) + '</span>' : '') + '<span class="fk-et">hedef: ' + X(kisa(c.hedef, 46)) + '</span></div><p>' + X(c.mek) + '</p><div class="fk-ilist">' +
        V.sinifIlac(c.id).map(function (d) { return '<button type="button" class="fk-i' + (ogrendi(d.id) ? ' og' : '') + '" data-ilac="' + d.id + '" style="--bc:' + sis.renk + '"><i>' + (ogrendi(d.id) ? '✓' : '·') + '</i><span>' + X(d.ad) + '<small>' + X(d.en) + '</small></span></button>'; }).join('') + '</div></div>';
    }
    el.innerHTML = h + '</div>';
  };

  /* ---------------- sayaç + günün ilacı ---------------- */
  var vadeSay = function () { var n = Date.now(); return Object.keys(kart).filter(function (id) { return kart[id].v <= n; }).length; };
  var sayac = function () {
    $('#fk-say').innerHTML = '<span>📖 Kitap: <b>' + ogren.length + '/' + V.ILAC.length + '</b> sayfa</span><span>🏅 Rozet: <b>' + Object.keys(rozet).length + '/' + O.ROZET.length + '</b></span><span>🗂 Kart: <b>' + Object.keys(kart).length + '</b></span><span>🩺 Vaka: <b>' + Object.keys(vaka).length + '/' + V.VAKA.length + '</b></span><span>🌿 Kök rekoru: <b>' + (oyun.kok || 0) + '</b></span>';
    var v = vadeSay(), b = $('#fk-vade'); b.hidden = !v; b.textContent = v;
  };
  var gunCiz = function () {
    var d = V.gununIlaci(), h = V.ilacHikaye(d.id)[0], s = sinifOf(d);
    $('#fk-gun').setAttribute('data-ilac', d.id);
    $('#fk-gun').innerHTML = '<span class="k">Günün ilacı · ' + new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + '</span><b>' + X(d.ad) + '</b><span>' + X(s.ad) + '</span>' + (h ? '<span>“' + X(h.baslik) + '” · ' + X(h.yil) + '</span><span style="opacity:.85">' + X(kisa(h.metin, 170)) + '</span>' : '<span style="opacity:.85">' + X(kisa(d.ipucu || d.kul, 170)) + '</span>') + '<em>keşif hikâyesini oku →</em>';
  };

  /* ---------------- PubChem: kimya ---------------- */
  var BIYO = /(mab|insulin|epoetin|alteplase|tenecteplase|grastim|heparin|enoxaparin|dalteparin|leuprorelin|lipid-emulsion|activated-charcoal|omalizumab|abciximab|bevacizumab|toxin)/;
  var kimyaCiz = function (el, d, p) {
    var kayn = '<p class="kay">Kaynak: <a href="https://pubchem.ncbi.nlm.nih.gov/compound/' + (p && p.CID ? p.CID : encodeURIComponent(d.pc)) + '" target="_blank" rel="noopener">PubChem</a> (ABD Ulusal Tıp Kütüphanesi)' + (d.pc !== d.en ? ' · kombinasyonun “' + X(d.pc) + '” bileşeni gösteriliyor' : '') + '</p>';
    if (!p) { el.innerHTML = '<div class="yapi" aria-hidden="true">' + siseSvg(sisOf(d).renk, 2) + '</div><dl><dt>Tür</dt><dd>Biyolojik ilaç ya da büyük/karışım molekül</dd><dt>Not</dt><dd>Proteinler, antikorlar, heparinler ve fiziksel ajanlar için küçük molekül formülü anlamlı değildir; yapı, amino asit dizisi ya da polimer olarak tanımlanır.</dd></dl>'; return; }
    var smi = p.SMILES || p.CanonicalSMILES || p.ConnectivitySMILES || p.IsomericSMILES || '';
    el.innerHTML = '<div class="yapi"><img src="https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/' + p.CID + '/PNG?image_size=300x300" alt="' + X(d.ad) + ' 2B kimyasal yapı" loading="lazy" width="150" height="150"></div>' +
      '<dl><dt>Formül</dt><dd class="f">' + X(p.MolecularFormula || '—').replace(/(\d+)/g, '<sub>$1</sub>') + '</dd><dt>Mol. ağ.</dt><dd>' + X(p.MolecularWeight ? (+p.MolecularWeight).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' g/mol' : '—') + '</dd>' +
      (p.XLogP != null ? '<dt>XLogP</dt><dd>' + X(p.XLogP) + ' <small style="color:var(--muted)">(yağda çözünürlük)</small></dd>' : '') +
      '<dt>IUPAC</dt><dd class="sm">' + X(p.IUPACName || '—') + '</dd>' + (smi ? '<dt>SMILES</dt><dd class="sm">' + X(smi) + '</dd>' : '') + '</dl>' + kayn;
  };
  var kimya = function (el, d) {
    if (BIYO.test(d.id) || sinifOf(d).tip === 'antikor') { kimyaCiz(el, d, null); return; }
    if (pcc[d.pc]) { kimyaCiz(el, d, pcc[d.pc]); return; }
    el.innerHTML = '<div class="yuk"><svg class="fk-tuy" viewBox="0 0 40 40" aria-hidden="true"><path d="M8 34C14 20 24 8 36 4c-2 12-12 22-26 28z" fill="#F4EAD5" stroke="#5A2A17" stroke-width="1.5"/><path d="M8 34l14-16" stroke="#5A2A17" stroke-width="1.5"/></svg>Kâtip PubChem\'den formülü yazıyor…</div>';
    var u = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/' + encodeURIComponent(d.pc) + '/property/';
    var ctl = W.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 10000);
    var al = function (prop) { return fetch(u + prop + '/JSON', ctl ? { signal: ctl.signal } : {}).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
    al('MolecularFormula,MolecularWeight,IUPACName,SMILES,XLogP')
      .catch(function () { return al('MolecularFormula,MolecularWeight,IUPACName,CanonicalSMILES,XLogP'); })
      .then(function (j) {
        clearTimeout(t); var p = j && j.PropertyTable && j.PropertyTable.Properties && j.PropertyTable.Properties[0]; if (!p) throw new Error('bos');
        pcc[d.pc] = p; ls.set('pc', pcc); if (el.isConnected) kimyaCiz(el, d, p);
      })
      .catch(function () { clearTimeout(t); if (el.isConnected) el.innerHTML = '<p class="kay" style="font-size:14px;color:var(--sep2)">Kimyasal veri şu an alınamadı (bağlantı yok ya da PubChem yanıt vermedi).</p><p class="kay"><a href="https://pubchem.ncbi.nlm.nih.gov/#query=' + encodeURIComponent(d.pc) + '" target="_blank" rel="noopener">PubChem\'de “' + X(d.pc) + '” ara</a> · <button type="button" class="fk-b" data-kimya-yeniden style="min-height:30px">Yeniden dene</button></p>'; });
  };

  /* ---------------- katman (modal) ---------------- */
  var acik = null, kapatF = null, onceki = null;
  var katman = function (bas, alt, govde, sag) {
    kapat(true); onceki = D.activeElement;
    var o = D.createElement('div'); o.className = 'fk-o'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', bas);
    o.innerHTML = '<div class="fk-k"><div class="fk-ku"><div><h2>' + X(bas) + '</h2>' + (alt ? '<small>' + X(alt) + '</small>' : '') + '</div><div class="sag">' + (sag || '') + '</div><button type="button" class="fk-x" data-kapat aria-label="Kapat">×</button></div><div class="fk-ki">' + govde + '</div></div>';
    D.body.appendChild(o); D.body.style.overflow = 'hidden'; acik = o;
    o.addEventListener('click', function (e) { if (e.target === o || e.target.closest('[data-kapat]')) kapat(); });
    setTimeout(function () { var x = o.querySelector('[data-kapat]'); if (x) x.focus(); }, 30);
    return o;
  };
  var kapat = function (sessiz) {
    if (kapatF) { kapatF(); kapatF = null; }
    if (!acik) return; acik.remove(); acik = null; D.body.style.overflow = '';
    if (!sessiz) { if (/^#(ilac|oyun|kitap|tiyatro)/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); if (onceki && onceki.focus) onceki.focus(); }
  };

  /* ---------------- ilaç sayfası: açık kitap ---------------- */
  var YOL = { o: 'Ağızdan', iv: 'Damar içi', im: 'Kas içi', sc: 'Deri altı', inh: 'İnhalasyon', sl: 'Dil altı', top: 'Topikal', 'göz': 'Göz', goz: 'Göz', td: 'Transdermal', rek: 'Rektal', in: 'Burun içi', it: 'İntratekal', vajinal: 'Vajinal' };
  var ilacAc = function (id) {
    var d = V.ilacBul(id); if (!d) return;
    var s = sinifOf(d), sis = sisOf(d), k = V.kokBul(d.ad), hik = V.ilacHikaye(d.id), etk = V.ilacEtk(d.id);
    var L = V.sinifIlac(d.sinif), i = L.indexOf(d), sira = V.ILAC.indexOf(d) + 1;
    if (gun.indexOf(bugun()) < 0 && $('#fk-gun').getAttribute('data-ilac') === d.id) { gun.push(bugun()); ls.set('gun', gun.slice(-60)); }
    var en = X(d.en.charAt(0).toUpperCase() + d.en.slice(1));
    var adH = X(d.ad);
    if (k) { var kk = k[0].replace(/-/g, ''), ad = d.ad, sd = norm(ad), p = sd.lastIndexOf(norm(kk)); if (k[0].charAt(0) !== '-') p = sd.indexOf(norm(kk)); if (p >= 0) adH = X(ad.slice(0, p)) + '<mark>' + X(ad.slice(p, p + kk.length)) + '</mark>' + X(ad.slice(p + kk.length)); }
    var pk = '<div class="fk-pk"><span><small>YOL</small>' + X(d.pk.yol.map(function (y) { return YOL[y] || y; }).join(', ') || '—') + '</span>' + (d.pk.met ? '<span><small>METABOLİZMA</small>' + X(d.pk.met) + '</span>' : '') + (d.pk.ati ? '<span><small>ATILIM</small>' + X(d.pk.ati) + '</span>' : '') + (d.pk.t12 ? '<span><small>t½</small>' + X(d.pk.t12) + '</span>' : '') + '</div>';
    var g = '<article class="fk-acik" style="--bc:' + sis.renk + '">' +
      '<div class="fk-sy"><div class="fk-bas">Caput ' + (V.SISTEM.indexOf(sis) + 1) + ' · ' + X(sis.ad) + ' · folio ' + sira + '</div><h3>' + X(d.ad) + '</h3><p class="lat">' + en + (k ? ' · <span title="INN kökü">' + adH + '</span>' : '') + '</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px"><span class="fk-et">' + X(s.ad) + '</span><span class="fk-et">ATC ' + X(s.atc || '—') + '</span>' + (k ? '<span class="fk-et">kök ' + X(k[0]) + ': ' + X(k[1]) + '</span>' : '') + '</div>' +
      '<h4>Kimyası</h4><div class="fk-kim" id="fk-kim"></div>' +
      '<h4>Nasıl etki eder</h4><p>' + X(s.mek) + '</p><div class="fk-aks"><button type="button" class="fk-b pri" data-tiyatro="' + d.id + '">🎭 Mekanizma tiyatrosu</button><button type="button" class="fk-b" data-tiyatro="' + d.id + '" data-sekme="adme">💊 ADME yolculuğu</button></div>' +
      '<h4>Farmakokinetik</h4>' + pk + '</div>' +
      '<div class="fk-sy" style="position:relative"><h4 style="margin-top:0">Ne için kullanılır</h4><p>' + X(d.kul) + '</p><h4>Yan etkiler</h4><p>' + X(d.yan) + '</p><h4>Dikkat · kontrendikasyon</h4><p class="dk">' + X(d.dik) + '</p>' +
      (d.ipucu ? '<h4>Akılda tutma</h4><p class="ip">' + X(d.ipucu) + '</p>' : '') +
      (hik.length ? '<h4>Keşif hikâyesi</h4>' + hik.map(function (h) { return '<div class="fk-hik"><small>' + X(h.yil) + '</small><b>' + X(h.baslik) + '</b><p>' + X(h.metin) + '</p></div>'; }).join('') : '') +
      (etk.length ? '<h4>Etkileşimler</h4><ul class="fk-etk">' + etk.map(function (e) { var o = V.ilacBul(e.a === d.id ? e.b : e.a); return '<li class="s' + e.siddet + '"><i title="şiddet ' + e.siddet + '/3"></i><span><button type="button" data-ilac="' + o.id + '">' + X(o.ad) + '</button>: ' + X(e.sonuc) + ' ' + X(e.ne) + '</span></li>'; }).join('') + '</ul>' : '') +
      '<div class="fk-aks"><button type="button" class="fk-b mum" data-muhurle="' + d.id + '"' + (ogrendi(d.id) ? ' disabled' : '') + '>' + (ogrendi(d.id) ? '✓ Kitabında' : '🔏 Öğrendim, mühürle') + '</button><button type="button" class="fk-b" data-kartekle="' + d.id + '"' + (kart[d.id] ? ' disabled' : '') + '>' + (kart[d.id] ? '✓ Kartlarda' : '🗂 Karta ekle') + '</button></div>' +
      '<div class="fk-muhur' + (ogrendi(d.id) ? ' dur' : '') + '" id="fk-muhur">' + muhurSvg('#8E2A1E', 'F') + '</div></div></article>' +
      '<div class="fk-gezi"><button type="button" class="fk-b" data-ilac="' + (L[i - 1] || L[L.length - 1]).id + '">‹ ' + X((L[i - 1] || L[L.length - 1]).ad) + '</button><span class="k" style="align-self:center">' + (i + 1) + '/' + L.length + ' · ' + X(s.ad) + '</span><button type="button" class="fk-b" data-ilac="' + (L[i + 1] || L[0]).id + '">' + X((L[i + 1] || L[0]).ad) + ' ›</button></div>';
    var o = katman(d.ad, s.ad + ' · ' + sis.ad, g);
    kimya($('#fk-kim', o), d);
    if (location.hash !== '#ilac/' + d.id) history.replaceState(null, '', '#ilac/' + d.id);
  };
  var muhurle = function (id, btn) {
    if (ogrendi(id)) return; ogren.push(id); ls.set('ogren', ogren);
    var m = $('#fk-muhur'); if (m) m.classList.add('on');
    if (btn) { btn.disabled = true; btn.textContent = '✓ Kitabında'; }
    havan('mutlu', ['Mühür basıldı! Kitabın ' + ogren.length + ' sayfa oldu.', 'Bir sayfa daha! Terazinin kefesi ağırlaşıyor.', 'Güzel. Bunu kartlara da eklersen unutmazsın.'][ogren.length % 3]);
    cekmeceler(); icerik(); rozetKontrol();
  };

  /* ---------------- tiyatro ---------------- */
  var tiyatroAc = function (id, sekme) {
    var d = V.ilacBul(id); if (!d) return; var s = sinifOf(d), sis = sisOf(d);
    var o = katman('Mekanizma tiyatrosu', d.ad + ' · ' + s.ad, '<div class="fk-sekme" role="tablist"><button type="button" role="tab" data-sk="tiy" aria-selected="true">🎭 Tiyatro</button><button type="button" role="tab" data-sk="adme" aria-selected="false">💊 ADME yolculuğu</button><button type="button" class="fk-b" data-ilac="' + d.id + '" style="margin-left:auto">📖 Sayfaya dön</button></div><div id="fk-sahne"></div>');
    var temiz = null;
    var goster = function (k) {
      if (temiz) { temiz(); temiz = null; }
      [].forEach.call(o.querySelectorAll('[data-sk]'), function (b) { b.setAttribute('aria-selected', b.getAttribute('data-sk') === k); });
      var el = $('#fk-sahne', o);
      if (k === 'adme') { temiz = M.adme(el, d, s, sis); return; }
      el.innerHTML = '<div class="fk-tiy" id="fk-tiy"><div class="sac"></div><div class="perde l"></div><div class="perde r"></div>' + M.tiyatro(s, d, sis.renk) + '</div><div class="fk-alt"><div><b>Doğal oyuncu</b>' + X(s.dogal) + '</div><div><b>Hedef</b>' + X(s.hedef) + '</div><div><b>Sonuç</b>' + X(s.sonuc) + '</div></div><p style="margin:12px 0 0;font-size:14.5px;line-height:1.55">' + X(s.mek) + '</p><div class="fk-aks"><button type="button" class="fk-b pri" data-tekrar>↻ Perdeyi yeniden aç</button></div>';
      var t = $('#fk-tiy', o); setTimeout(function () { t.classList.add('acik'); }, RM ? 0 : 150);
    };
    o.addEventListener('click', function (e) { var b = e.target.closest('[data-sk]'); if (b) goster(b.getAttribute('data-sk')); if (e.target.closest('[data-tekrar]')) goster('tiy'); });
    kapatF = function () { if (temiz) temiz(); };
    goster(sekme === 'adme' ? 'adme' : 'tiy');
  };

  /* ---------------- oyun masası ---------------- */
  var ctx = {
    V: V, havan: havan, rozet: rozetKontrol,
    oyun: function () { return oyun; }, oyunYaz: function (k, v) { oyun[k] = v; ls.set('oyun', oyun); sayac(); },
    kartlar: function () { return kart; }, kartYaz: function (K) { kart = K; ls.set('kart', kart); sayac(); },
    vakalar: function () { return vaka; }, vakaYaz: function (id) { vaka[id] = Date.now(); ls.set('vaka', vaka); sayac(); },
    ogrenilen: function () { return ogren.slice(); }
  };
  var oyunAc = function (id) {
    var g = '<div class="fk-oy"><div id="fk-oyalan"></div><aside class="fk-yan"><div class="fk-kart" style="display:flex;gap:10px;align-items:center"><button type="button" class="fk-havan" style="width:76px;height:84px" aria-label="Havan">' + HAVAN_SVG + '</button><p class="hand" id="fk-oy-balon" style="margin:0;font-size:20px;color:var(--yes);line-height:1.15">Hangi oyunu oynuyoruz?</p></div><div class="fk-oy-sec" id="fk-oyliste" style="grid-template-columns:1fr">' +
      O.LISTE.map(function (x) { return '<button type="button" class="fk-oy-c" data-oyun="' + x.id + '" style="--bc:var(--mum);flex-direction:row;align-items:center;padding:10px 12px"><svg viewBox="0 0 48 48" aria-hidden="true">' + x.ik + '</svg><span><b style="font-size:17px;display:block">' + X(x.ad) + '</b>' + (x.id === 'kart' && vadeSay() ? '<em>' + vadeSay() + ' kart bekliyor</em>' : '') + '</span></button>'; }).join('') + '</div></aside></div>';
    var o = katman('Oyun masası', 'Kök avı, tekrar kartları, vakalar, etkileşimler, sınav', g);
    var temiz = null, alan = $('#fk-oyalan', o);
    var sec = function (k) {
      if (temiz) { temiz(); temiz = null; }
      if (!k) { alan.innerHTML = '<div class="fk-oy-sec">' + O.LISTE.map(function (x) { return '<button type="button" class="fk-oy-c" data-oyun="' + x.id + '"><svg viewBox="0 0 48 48" aria-hidden="true">' + x.ik + '</svg><b>' + X(x.ad) + '</b><span>' + X(x.d) + '</span></button>'; }).join('') + '</div>'; return; }
      temiz = O.OYUN[k](alan, ctx); history.replaceState(null, '', '#oyun/' + k);
      [].forEach.call(o.querySelectorAll('#fk-oyliste [data-oyun]'), function (b) { b.style.borderColor = b.getAttribute('data-oyun') === k ? 'var(--mum)' : ''; });
    };
    o.addEventListener('click', function (e) { var b = e.target.closest('[data-oyun]'); if (b) sec(b.getAttribute('data-oyun')); });
    kapatF = function () { if (temiz) temiz(); };
    sec(O.OYUN[id] ? id : null);
  };

  /* ---------------- koleksiyon kitabı ---------------- */
  var kitapAc = function (sis) {
    sis = sis || V.SISTEM[0].id;
    var R = O.ROZET.map(function (z) { var var_ = !!rozet[z.id]; return '<div class="fk-rz' + (var_ ? '' : ' yok') + '">' + muhurSvg(z.r, z.ad.charAt(0)) + '<b>' + X(z.ad) + '</b><small>' + X(z.d) + (var_ ? '<br>' + new Date(rozet[z.id]).toLocaleDateString('tr-TR') : '') + '</small></div>'; }).join('');
    var o = katman('Kitabım', ogren.length + ' / ' + V.ILAC.length + ' sayfa mühürlendi', '<div class="fk-ilerle"><i style="width:' + (ogren.length / V.ILAC.length * 100).toFixed(1) + '%"></i></div><h3 class="k">Rozetler</h3><div class="fk-rozetler">' + R + '</div><h3 class="k">Bölümler</h3><nav class="fk-bolum" id="fk-bolum"></nav><div id="fk-sayfa"></div>');
    var ciz = function (id) {
      $('#fk-bolum', o).innerHTML = V.SISTEM.map(function (s) { var L = V.sistemIlac(s.id), n = L.filter(function (d) { return ogrendi(d.id); }).length; return '<button type="button" data-bol="' + s.id + '" aria-pressed="' + (s.id === id) + '" style="--bc:' + s.renk + '"><i></i>' + X(s.ad) + ' <span class="mono" style="opacity:.75">' + n + '/' + L.length + '</span></button>'; }).join('');
      $('#fk-sayfa', o).innerHTML = '<div class="fk-sayfalar">' + V.sistemIlac(id).map(function (d) { var v = ogrendi(d.id); return '<button type="button" class="fk-sf' + (v ? '' : ' bos') + '" data-ilac="' + d.id + '"><small>' + X(sinifOf(d).ad) + '</small><b>' + (v ? X(d.ad) : '? ? ?') + '</b>' + (v ? '<span class="m">' + muhurSvg('#8E2A1E', 'F') + '</span>' : '<small>' + X(d.ad.charAt(0)) + '…</small>') + '</button>'; }).join('') + '</div>';
    };
    o.addEventListener('click', function (e) { var b = e.target.closest('[data-bol]'); if (b) ciz(b.getAttribute('data-bol')); });
    ciz(sis); history.replaceState(null, '', '#kitap');
  };

  /* ---------------- arama ---------------- */
  var ara = function (q) {
    var l = $('#fk-ara-l'); q = norm(q).trim();
    if (q.length < 2) { l.innerHTML = ''; return; }
    var kokq = q.replace(/^-/, '');
    var R = V.ILAC.map(function (d) {
      var s = sinifOf(d), p = 0, a = norm(d.ad), e = norm(d.en);
      if (a.indexOf(q) === 0 || e.indexOf(q) === 0) p = 3; else if (a.indexOf(q) >= 0 || e.indexOf(q) >= 0) p = 2; else if (norm(s.ad).indexOf(q) >= 0 || (s.kok && norm(s.kok).indexOf(kokq) >= 0)) p = 1.5; else if (norm(d.kul).indexOf(q) >= 0) p = 1;
      return [p, d];
    }).filter(function (x) { return x[0]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 12);
    l.innerHTML = R.length ? R.map(function (x) { var d = x[1]; return '<li><button type="button" role="option" data-ilac="' + d.id + '" style="--bc:' + sisOf(d).renk + '"><i></i><span><b>' + X(d.ad) + '</b></span><small>' + X(kisa(sinifOf(d).ad, 34)) + (ogrendi(d.id) ? ' · ✓' : '') + '</small></button></li>'; }).join('') : '<li class="k" style="padding:10px">Sonuç yok</li>';
  };

  /* ---------------- olaylar ---------------- */
  D.addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('[data-ilac]'))) { e.preventDefault(); $('#fk-ara-l').innerHTML = ''; ilacAc(b.getAttribute('data-ilac')); return; }
    if ((b = t.closest('[data-tiyatro]'))) { tiyatroAc(b.getAttribute('data-tiyatro'), b.getAttribute('data-sekme')); return; }
    if ((b = t.closest('[data-muhurle]'))) { muhurle(b.getAttribute('data-muhurle'), b); return; }
    if ((b = t.closest('[data-kartekle]'))) { var id = b.getAttribute('data-kartekle'); kart[id] = { k: 1, v: Date.now() }; ls.set('kart', kart); b.disabled = true; b.textContent = '✓ Kartlarda'; sayac(); havan('mutlu', 'Kart desteye girdi. Oyun masasında tekrar edelim!'); return; }
    if (t.closest('[data-kimya-yeniden]')) { var dd = V.ilacBul((location.hash.match(/#ilac\/(.+)/) || [])[1]); if (dd) kimya($('#fk-kim'), dd); return; }
    if ((b = t.closest('.fk-c'))) { var s = b.getAttribute('data-sis'); S.sis = S.sis === s ? null : s; S.sinif = null; cekmeceler(); icerik(); if (S.sis) { var ic = $('#fk-icerik'); setTimeout(function () { ic.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }, 60); havan(null, 'Çekmece açıldı: ' + V.sistemBul(s).ad + '. Bir şişe seç.'); } return; }
    if (t.closest('[data-kapat-cek]')) { S.sis = null; S.sinif = null; cekmeceler(); icerik(); return; }
    if ((b = t.closest('[data-sinif]'))) { S.sinif = b.getAttribute('data-sinif'); icerik(); var si = $('#fk-sinif'); if (si) si.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'nearest' }); return; }
    if (t.closest('#fk-havan')) { havan('mutlu', SOZ[Math.floor(Math.random() * SOZ.length)]); return; }
    if (t.closest('#fk-oyunlar')) { oyunAc(); return; }
    if (t.closest('#fk-kitabim')) { kitapAc(S.sis); return; }
    if (!t.closest('.fk-ara')) $('#fk-ara-l').innerHTML = '';
  });
  $('#fk-ara').addEventListener('input', function () { ara(this.value); });
  $('#fk-ara').addEventListener('keydown', function (e) { if (e.key === 'Enter') { var f = $('#fk-ara-l button'); if (f) f.click(); } else if (e.key === 'ArrowDown') { var g = $('#fk-ara-l button'); if (g) { e.preventDefault(); g.focus(); } } });
  $('#fk-ara-l').addEventListener('keydown', function (e) { var b = e.target.closest('button'); if (!b) return; var li = b.parentNode; if (e.key === 'ArrowDown' && li.nextElementSibling) { e.preventDefault(); li.nextElementSibling.querySelector('button').focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); (li.previousElementSibling ? li.previousElementSibling.querySelector('button') : $('#fk-ara')).focus(); } });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (acik) kapat(); else $('#fk-ara-l').innerHTML = ''; } });
  var rota = function () {
    var h = location.hash, m;
    if ((m = h.match(/^#ilac\/([\w-]+)/))) ilacAc(m[1]);
    else if ((m = h.match(/^#tiyatro\/([\w-]+)/))) tiyatroAc(m[1]);
    else if ((m = h.match(/^#oyun(?:\/(\w+))?/))) oyunAc(m[1]);
    else if (/^#kitap/.test(h)) kitapAc();
  };
  W.addEventListener('hashchange', rota);
  W.addEventListener('storage', function (e) { if (e.key && e.key.indexOf('acadex.farmakope.') === 0 && !/\.pc$/.test(e.key)) { ogren = ls.get('ogren', []); kart = ls.get('kart', {}); rozet = ls.get('rozet', {}); sayac(); cekmeceler(); } });

  /* ---------------- başlat ---------------- */
  $('#fk-havan').innerHTML = HAVAN_SVG;
  $('#fk-balon').textContent = ogren.length ? 'Tekrar hoş geldin! Kitabında ' + ogren.length + ' sayfa var.' + (vadeSay() ? ' ' + vadeSay() + ' kart tekrar bekliyor.' : '') : SOZ[0];
  cekmeceler(); gunCiz(); sayac(); intro(); rota();
  W.FKAPP = { ilacAc: ilacAc, tiyatroAc: tiyatroAc, oyunAc: oyunAc, kitapAc: kitapAc, kapat: kapat };
})();
