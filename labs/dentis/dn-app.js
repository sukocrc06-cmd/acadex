/* ==========================================================================
   ACADEX DENTİS LAB · çekirdek (labs/dentis/dn-app.js), 04.12.2026
   Sekmeler, seviye (dt: diş hekimliği öğrencisi / as: asistan), ortak yardımcılar,
   Mine maskotu, karne, ilerleme kaydı ve MedLab köprüsü (sitenin Acadia'sı).
   Modüller kendini DN.st'ye kaydeder: { init(el), show(alt), hide, ctx, seviye }.
   İlerleme: localStorage 'acadex.dentis.*' (ilerleme = { modül: { anahtar: puan } }).
   ========================================================================== */
(function () {
  'use strict';
  var D = document, W = window, V = W.AXDENTIS;
  var $ = function (s, r) { return (r || D).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ls = {
    get: function (k, d) { try { var v = localStorage.getItem('acadex.dentis.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('acadex.dentis.' + k, JSON.stringify(v)); } catch (e) { } }
  };
  var toast = function (t) { var el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('on'); }, 2800); };
  var live = function (t) { $('#live').textContent = t; };
  var RM = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var harf = function (i) { return 'ABCDE'[i] || String(i + 1); };

  /* karne: puan yüzdesi, başlık, maddeler [ok, metin], not */
  var karne = function (pct, title, items, note) {
    var c = pct >= 85 ? 'var(--ok)' : pct >= 60 ? 'var(--warn)' : 'var(--bad)';
    var lbl = pct >= 85 ? 'ÇOK İYİ' : pct >= 60 ? 'GELİŞİYOR' : 'TEKRAR';
    return '<div class="karne"><div class="stamp" style="color:' + c + '"><b>%' + Math.round(pct) + '</b><small>' + lbl + '</small></div>' +
      '<h3>' + X(title) + '</h3><ul>' + (items || []).map(function (it) { return '<li class="' + (it[0] ? 'ok' : 'no') + '">' + it[1] + '</li>'; }).join('') + '</ul>' +
      (note ? '<p class="not">' + note + '</p>' : '') + '</div>';
  };

  /* Mine: gülümseyen azı dişi maskot. o.salla: el sallar, o.ayna: elinde diş aynası */
  var mine = function (sz, o) {
    o = o || {};
    var h = Math.round((sz || 64) * 1.12);
    return '<svg class="mine' + (o.salla ? ' salla' : '') + '" width="' + (sz || 64) + '" height="' + h + '" viewBox="0 0 80 90" aria-hidden="true">' +
      '<ellipse cx="40" cy="87" rx="20" ry="3" fill="#0D1838" opacity=".12"/>' +
      (o.salla ? '<g class="el"><path d="M64 40 q10 -8 12 -18" stroke="#0D1838" stroke-width="3.2" fill="none" stroke-linecap="round"/><circle cx="76" cy="20" r="4.4" fill="#FFFDF7" stroke="#0D1838" stroke-width="2.4"/></g>' : '<path d="M64 42 q8 4 10 12" stroke="#0D1838" stroke-width="3.2" fill="none" stroke-linecap="round"/>') +
      (o.ayna ? '<g><path d="M14 44 l-8 12" stroke="#8796A6" stroke-width="3" stroke-linecap="round"/><circle cx="5" cy="58" r="5" fill="#CFE3F7" stroke="#0D1838" stroke-width="2"/></g>' : '<path d="M16 42 q-8 4 -10 12" stroke="#0D1838" stroke-width="3.2" fill="none" stroke-linecap="round"/>') +
      '<path d="M14 24 C14 9 28 6 40 12 C52 6 66 9 66 24 C66 38 62 46 60 57 C58 71 56 84 50 84 C44 84 46 65 40 65 C34 65 36 84 30 84 C24 84 22 71 20 57 C18 46 14 38 14 24 Z" fill="#FFFDF7" stroke="#0D1838" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M22 18 C24 12 30 11 34 13" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".9"/>' +
      '<g class="goz" fill="#0D1838"><ellipse cx="31" cy="33" rx="3.6" ry="4.6"/><ellipse cx="49" cy="33" rx="3.6" ry="4.6"/></g>' +
      '<g fill="#fff"><circle cx="32.3" cy="31.4" r="1.4"/><circle cx="50.3" cy="31.4" r="1.4"/></g>' +
      '<g fill="#F28B8B" opacity=".75"><ellipse cx="24" cy="42" rx="5" ry="3"/><ellipse cx="56" cy="42" rx="5" ry="3"/></g>' +
      '<path d="M33 43 q7 7 14 0" stroke="#0D1838" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M60 10 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 z" fill="#F7C948"/>' +
      '</svg>';
  };
  var mineDer = function (metin, o) { return '<div class="mine-baloncuk">' + mine(56, o || { salla: true }) + '<div class="ball">' + metin + '</div></div>'; };

  /* ilerleme: modül → { anahtar: puan(0-100) } */
  var ilerleme = function () { return ls.get('ilerleme', {}); };
  var kaydet = function (modul, anahtar, puan) {
    var t = ilerleme(); t[modul] = t[modul] || {};
    var eski = t[modul][anahtar] || 0; t[modul][anahtar] = Math.max(eski, Math.round(puan));
    ls.set('ilerleme', t); if (DN.st.klinik && DN.st.klinik.tazele) DN.st.klinik.tazele();
    return t[modul][anahtar];
  };
  var modulYuzde = function (modul, toplam) {
    var m = ilerleme()[modul] || {}, s = 0; Object.keys(m).forEach(function (k) { s += m[k]; });
    return Math.min(100, Math.round(s / Math.max(1, toplam)));
  };

  var DN = W.DN = W.DN || {};
  DN.st = DN.st || {};
  var seviye = ls.get('seviye', 'dt');
  DN.core = { V: V, $: $, $$: $$, X: X, ls: ls, toast: toast, live: live, RM: RM, karne: karne, mine: mine, mineDer: mineDer, shuffle: shuffle, harf: harf, kaydet: kaydet, ilerleme: ilerleme, modulYuzde: modulYuzde, seviye: function () { return seviye; } };

  /* ---------------- sekmeler ---------------- */
  var TABS = ['klinik', 'anatomi', 'asistan', 'vaka', 'tedavi', 'beceri', 'radyo', 'dus', 'kutuphane'];
  var NAMES = { klinik: 'Klinik odası', anatomi: 'Diş anatomisi ve odontogram', asistan: 'Asistan istasyonu', vaka: 'Vaka ve prosedür', tedavi: '3B tedavi ve Klinik günü', beceri: 'Beceri istasyonu (oklüzyon, çürük filmi, anestezi, detartraj, ortodonti)', radyo: 'Radyoloji', dus: 'DUS ve sınav', kutuphane: 'Kütüphane' };
  var tab = null, inited = {};
  /* alt: modül içi bölüm (ör. 'asistan:steril'); hash ile derin bağlantı (#asistan/steril) */
  var setTab = function (k, alt) {
    if (k && k.indexOf(':') > 0) { alt = k.split(':')[1]; k = k.split(':')[0]; }
    if (TABS.indexOf(k) < 0) k = 'klinik';
    if (tab && tab !== k && DN.st[tab] && DN.st[tab].hide) DN.st[tab].hide();
    tab = k;
    $$('.dn-tabs [data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === k)); });
    $$('.dn-view').forEach(function (v) { v.classList.toggle('on', v.id === k); });
    var st = DN.st[k], el = D.getElementById(k);
    if (st && !inited[k] && st.init) { inited[k] = true; st.init(el); }
    if (st && st.show) st.show(alt);
    ls.set('tab', k);
    /* '#!' öneki: bölüm id'leriyle aynı adda çapa olmasın (Chrome yüklemede çapaya kaydırıyordu) */
    try { history.replaceState(null, '', '#!' + k + (alt ? '/' + alt : '')); } catch (e) { }
    if (!RM) W.scrollTo({ top: 0, behavior: 'smooth' }); else W.scrollTo(0, 0);
    bridgeSend();
  };
  DN.core.setTab = setTab; DN.core.tab = function () { return tab; };
  $$('.dn-tabs [data-tab]').forEach(function (b) {
    b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); });
    b.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var i = TABS.indexOf(b.getAttribute('data-tab')), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
      e.preventDefault(); setTab(n); var nb = $('.dn-tabs [data-tab="' + n + '"]'); if (nb) nb.focus();
    });
  });
  D.addEventListener('click', function (e) {
    var g = e.target.closest && e.target.closest('[data-tab-git]'); if (!g) return;
    e.preventDefault(); setTab(g.getAttribute('data-tab-git'));
  });

  /* ---------------- seviye ---------------- */
  var seviyeBoya = function () { $$('.dn-lvl [data-lvl]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lvl') === seviye)); }); D.documentElement.setAttribute('data-seviye', seviye); };
  $$('.dn-lvl [data-lvl]').forEach(function (b) {
    b.addEventListener('click', function () {
      var s = b.getAttribute('data-lvl'); if (s === seviye) return;
      seviye = s; ls.set('seviye', s); seviyeBoya();
      Object.keys(DN.st).forEach(function (k) { if (inited[k] && DN.st[k].seviye) DN.st[k].seviye(s); });
      toast(s === 'as' ? 'Asistan seviyesi: klinik yardımcılığı ve hasta güvenliği öne çıkar.' : 'Diş hekimliği seviyesi: DUÇEP ve DUS derinliği.');
      bridgeSend();
    });
  });
  seviyeBoya();
  var mk = $('[data-mine-kucuk]'); if (mk) mk.innerHTML = mine(40);

  /* ---------------- MedLab köprüsü ---------------- */
  var EMB = W.parent !== W && /(?:\?|&)medlab=1(?:&|$)/.test(location.search), ORG = location.origin;
  var post = function (m) { if (!EMB) return; m.src = 'axlab'; m.lab = 'dentis'; try { W.parent.postMessage(m, ORG); } catch (e) { } };
  var ctx = function () {
    var o = { type: 'ctx', mode: tab, spot: false, sel: null, chips: [] };
    var st = DN.st[tab], c = st && st.ctx ? st.ctx() : null;
    if (c) { o.sel = c.sel; o.chips = c.chips || []; }
    if (!o.sel) o.sel = { key: 'dentis.' + tab, title: NAMES[tab] || 'Dentis Lab', la: 'Dentis Lab', rows: [], about: 'öğrenci (' + (seviye === 'as' ? 'diş hekimi asistanı' : 'diş hekimliği öğrencisi') + ') Dentis Lab\'de ' + (NAMES[tab] || '') + ' bölümünde çalışıyor.' };
    return o;
  };
  var bridgeSend = DN.bridgeSend = function () { if (!EMB) return; clearTimeout(bridgeSend.t); bridgeSend.t = setTimeout(function () { post(ctx()); }, 40); };
  if (EMB) {
    W.addEventListener('message', function (e) {
      if (e.origin !== ORG || e.source !== W.parent) return;
      var d = e.data; if (!d || d.src !== 'axhost') return;
      if (d.type === 'hello') { bridgeSend(); return; }
      if (d.type === 'ask') post({ type: 'reply', id: d.id, miss: true });
    });
  }

  /* ---------------- 3B yükleyici: ağız verisi (415 KB) ve three.js yalnız gerektiğinde ---------------- */
  var ucSoz = null;
  DN.uc = function () {
    if (ucSoz) return ucSoz;
    ucSoz = new Promise(function (ok, red) {
      var veri = function () { return W.AXDENTIS_AGIZ ? Promise.resolve() : new Promise(function (o2, r2) { var s = D.createElement('script'); s.src = 'data/dn-agiz.js'; s.onload = o2; s.onerror = function () { r2(new Error('ağız verisi yüklenemedi')); }; D.head.appendChild(s); }); };
      veri().then(function () { return W.DN3D ? W.DN3D : import('./dn-3d.js').then(function () { return W.DN3D; }); }).then(function (d) { if (!d) throw new Error('3B modülü yok'); ok(d); }).catch(function (e) { ucSoz = null; red(e); });
    });
    return ucSoz;
  };
  DN.webgl = function () { try { var c = D.createElement('canvas'); return !!(W.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } };

  /* ---------------- başlat (index.html sonunda) ---------------- */
  DN.core.start = function () {
    var h = (location.hash || '').replace(/^#!?/, '').split('/');
    var t0 = new URLSearchParams(location.search).get('tab') || (TABS.indexOf(h[0]) >= 0 ? h[0] : null) || ls.get('tab', 'klinik');
    setTab(t0, h[0] === t0 ? h[1] : undefined);
  };
})();
