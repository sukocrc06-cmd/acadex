/* ==========================================================================
   ACADEX DENTİS LAB · kütüphane (labs/dentis/dn-kutuphane.js), 04.12.2026
   Ücretsiz ve açık lisanslı kaynakların rafı. Lab hiçbir kitabın metnini kopyalamaz:
   yalnız künye, lisans, ne işe yaradığı ve resmî adresine bağlantı verir.
   İlerleme anahtarı: kutuphane.<kitap k> (kitabın sayfasını açınca 100)
   ========================================================================== */
(function () {
  'use strict';
  var DN = window.DN, C = DN.core, V = C.V, X = C.X;
  var el = null, filtre = 'hepsi', acik = null;

  /* kitap → ilgili lab bölümü (sekme:alt) */
  var ILGI = { ducep: ['dus', 'DUS ve sınav'], etik: ['asistan:kabul', 'Hasta kabulü'], terim: ['anatomi', 'Diş anatomisi'], sks: ['asistan:steril', 'Sterilizasyon'], csgb: ['asistan:steril', 'Sterilizasyon'], dentanat: ['anatomi', 'Odontogram'], humanteeth: ['anatomi:surme', 'Sürme takvimi'], histembr: ['anatomi:kesit', 'Kesit ve çürük'], oralent: ['anatomi', 'Diş anatomisi'], oralfacial: ['anatomi:kesit', 'Kesit ve çürük'], crse: ['asistan:materyal', 'Materyal karıştırma'], who: ['vaka', 'Vakalar'], tomes: ['anatomi', 'Diş anatomisi'] };
  var ROTA = {
    dt: [['ducep', 'Önce müfredatı tanı: 5 yılda neyi hangi düzeyde öğreneceksin.'], ['terim', 'Terimleri otur: sözlük sınıfta ve klinikte hızlandırır.'], ['humanteeth', 'Numaralama ve morfoloji: odontogramla birlikte çalış.'], ['histembr', 'Doku gelişimi: kesit gezginiyle eşleştir.'], ['who', 'Toplum ağız sağlığı ölçümleri: halk sağlığı ve DUS için.']],
    as: [['terim', 'Terimler: hekimin dilini anlamak işin yarısı.'], ['sks', 'Kalite standartları: sterilizasyon, kayıt ve hasta güvenliği.'], ['csgb', 'Çalışma güvenliği: iğne yaralanması, radyasyon, kimyasal.'], ['etik', 'Etik ve gizlilik: hastayla iletişimde sınırlar.'], ['oralfacial', 'Dental yardımcılar için yazılmış anatomi kitabı.']]
  };

  var CSS = '' +
    '.kt-g{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(300px,1fr);gap:18px;align-items:start}@media(max-width:980px){.kt-g{grid-template-columns:1fr}}' +
    '.kt-raf{position:relative;padding:22px 18px 0;border-radius:22px;background:linear-gradient(180deg,#8A5A3B,#6B4329);border:2px solid var(--ink);box-shadow:inset 0 3px 0 rgba(255,255,255,.15),0 22px 40px -28px rgba(13,24,56,.9);margin-bottom:18px}' +
    '.kt-raf h3{position:absolute;top:-14px;left:18px;margin:0;padding:4px 12px;border-radius:999px;background:var(--paper);border:1.5px solid var(--ink);font-size:13px;box-shadow:2px 2px 0 var(--ink)}' +
    '.kt-dizi{display:flex;align-items:flex-end;gap:6px;min-height:200px;padding:0 4px;overflow-x:auto}' +
    '.kt-zemin{height:16px;margin:0 -18px;border-radius:0 0 20px 20px;background:linear-gradient(180deg,#B07A52,#8A5A3B);border-top:2px solid #4A2D1A}' +
    '.kt-sirt{position:relative;flex:none;width:46px;border-radius:6px 6px 3px 3px;border:2px solid var(--ink);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:10px 0;transform-origin:50% 100%;transition:transform .25s var(--spring),box-shadow .25s}' +
    '.kt-sirt span{writing-mode:vertical-rl;transform:rotate(180deg);font-family:"Bricolage Grotesque",sans-serif;font-weight:700;font-size:12.5px;line-height:1.1;max-height:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.kt-sirt::before,.kt-sirt::after{content:"";position:absolute;left:4px;right:4px;height:3px;border-radius:2px;background:rgba(255,255,255,.55)}.kt-sirt::before{top:10px}.kt-sirt::after{bottom:10px}' +
    '.kt-sirt:hover{transform:translateY(-10px) rotate(-2deg)}.kt-sirt:focus-visible{outline:3px solid #F7C948;outline-offset:2px}' +
    '.kt-sirt.on{transform:translateY(-18px);box-shadow:0 10px 0 -4px rgba(0,0,0,.25)}' +
    '.kt-sirt .ok{position:absolute;top:-10px;right:-8px;width:20px;height:20px;border-radius:50%;background:var(--ok);border:2px solid var(--ink);display:grid;place-items:center;font-size:11px;writing-mode:horizontal-tb}' +
    '.kt-kapak{perspective:1200px}.kt-kitap{position:relative;border-radius:8px 18px 18px 8px;padding:22px 22px 20px 34px;color:#fff;border:2px solid var(--ink);box-shadow:6px 6px 0 var(--ink);transform-origin:0 50%}' +
    '@media (prefers-reduced-motion:no-preference){.kt-kitap{animation:kt-ac .7s var(--ease) both}@keyframes kt-ac{from{transform:rotateY(-70deg);opacity:0}}}' +
    '.kt-kitap::before{content:"";position:absolute;left:10px;top:0;bottom:0;width:6px;background:rgba(0,0,0,.18)}' +
    '.kt-kitap h2{color:#fff;margin:6px 0 8px;font-size:22px;line-height:1.2}.kt-kitap .kim{opacity:.9;font-size:14px}' +
    '.kt-etiket{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.kt-etiket span{padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.45);font-size:12px;font-weight:700}' +
    '.kt-rota{display:grid;gap:8px}.kt-rota button{display:flex;gap:10px;align-items:flex-start;text-align:left;padding:10px 12px;border-radius:12px;border:1.5px solid var(--line-2);background:#fff;font-size:13.5px;line-height:1.4}' +
    '.kt-rota button b{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--teal-s);color:var(--teal-d);font-family:"JetBrains Mono",monospace;font-size:12px}.kt-rota button.ok b{background:var(--ok);color:#fff}';

  var kitap = function (k) { return V.KITAP.filter(function (b) { return b.k === k; })[0]; };
  var okundu = function () { return C.ilerleme().kutuphane || {}; };
  var kisa = function (ad) { return ad.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/^(Mezuniyet Öncesi Diş Hekimliği Ulusal Çekirdek Eğitim Programı)/, 'DUÇEP-2024').trim(); };

  var boya = function () {
    var ok = okundu(), as = C.seviye() === 'as', rafs = Object.keys(V.RAF);
    var raflar = rafs.map(function (r) {
      var liste = V.KITAP.filter(function (b) { return b.raf === r && (filtre === 'hepsi' || filtre === b.dil || filtre === b.raf); });
      if (!liste.length) return '';
      return '<div class="kt-raf"><h3>' + X(V.RAF[r]) + '</h3><div class="kt-dizi">' + liste.map(function (b, i) {
        var h = 150 + (b.k.length * 7 + i * 13) % 50;
        return '<button type="button" class="kt-sirt' + (acik === b.k ? ' on' : '') + '" data-kitap="' + b.k + '" style="height:' + h + 'px;background:' + b.renk + '" aria-label="' + X(b.ad) + '"><span>' + X(kisa(b.ad)) + '</span>' + (ok[b.k] ? '<i class="ok" aria-hidden="true">✓</i>' : '') + '</button>';
      }).join('') + '</div><div class="kt-zemin"></div></div>';
    }).join('');
    var b = acik && kitap(acik), detay;
    if (b) {
      var ig = ILGI[b.k];
      detay = '<div class="kt-kapak"><div class="kt-kitap" style="background:' + b.renk + '"><span class="k" style="color:rgba(255,255,255,.85)">' + X(V.RAF[b.raf]) + '</span><h2>' + X(b.ad) + '</h2><div class="kim">' + X(b.kim) + '</div>' +
        '<div class="kt-etiket"><span>' + (b.dil === 'TR' ? 'Türkçe' : 'İngilizce') + '</span><span>' + X(b.lisans) + '</span></div>' +
        '<p style="margin:0 0 14px;line-height:1.5">' + X(b.ne) + '</p>' + (b.not ? '<p style="margin:0 0 14px;font-size:12.5px;opacity:.85">' + X(b.not) + '</p>' : '') +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn" style="background:#fff;color:var(--ink)" href="' + X(b.url) + '" target="_blank" rel="noopener noreferrer" data-oku="' + b.k + '">Kaynağı aç ↗</a>' + (ig ? '<button type="button" class="btn g" style="background:transparent;color:#fff;border-color:#fff" data-git="' + ig[0] + '">Lab’da çalış: ' + X(ig[1]) + '</button>' : '') + '</div></div></div>' +
        '<p class="sub" style="font-size:12.5px;margin-top:12px">Bağlantı yayıncının ya da kurumun kendi sayfasına gider. Kaynağın lisans koşulları geçerlidir; Dentis Lab metnini kopyalamaz.</p>';
    } else detay = '<div class="card">' + C.mineDer('Bir kitabın sırtına dokun: ne işe yaradığını, lisansını ve hangi lab bölümüyle birlikte çalışılacağını göstereyim.', { ayna: true }) + '</div>';
    var rota = ROTA[as ? 'as' : 'dt'];
    el.querySelector('[data-kt]').innerHTML = '<div class="seg" style="margin-bottom:22px">' + [['hepsi', 'Hepsi'], ['TR', 'Türkçe'], ['EN', 'İngilizce'], ['ulusal', 'Ulusal ve resmi'], ['acik', 'Açık lisanslı']].map(function (f) { return '<button type="button" class="chip" data-filtre="' + f[0] + '" aria-pressed="' + (filtre === f[0]) + '">' + f[1] + '</button>'; }).join('') + '<span class="chip">' + Object.keys(ok).length + '/' + V.KITAP.length + ' açıldı</span></div>' +
      '<div class="kt-g"><div>' + raflar + '</div><div>' + detay +
      '<div class="card" style="margin-top:16px"><span class="k">okuma rotası · ' + (as ? 'asistan' : 'diş hekimliği öğrencisi') + '</span><div class="kt-rota">' + rota.map(function (r, i) { var bb = kitap(r[0]); return bb ? '<button type="button" class="' + (ok[r[0]] ? 'ok' : '') + '" data-kitap="' + r[0] + '"><b>' + (ok[r[0]] ? '✓' : i + 1) + '</b><span><strong>' + X(kisa(bb.ad)) + '</strong><br>' + X(r[1]) + '</span></button>' : ''; }).join('') + '</div></div></div></div>';
  };
  var tikla = function (e) {
    var t = e.target, a;
    if ((a = t.closest('[data-filtre]'))) { filtre = a.getAttribute('data-filtre'); boya(); return; }
    if ((a = t.closest('[data-oku]'))) { C.kaydet('kutuphane', a.getAttribute('data-oku'), 100); setTimeout(boya, 50); return; }
    if ((a = t.closest('[data-git]'))) { C.setTab(a.getAttribute('data-git')); return; }
    if ((a = t.closest('[data-kitap]'))) { acik = a.getAttribute('data-kitap'); boya(); DN.bridgeSend(); }
  };

  DN.st.kutuphane = {
    init: function (e) { el = e; var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); el.innerHTML = '<div data-kt></div>'; el.addEventListener('click', tikla); boya(); },
    show: function (a) { if (a && kitap(a)) { acik = a; boya(); } },
    seviye: function () { boya(); },
    ctx: function () { var b = acik && kitap(acik); return { sel: { key: 'dentis.kutuphane' + (b ? '.' + b.k : ''), title: b ? b.ad : 'Dentis kütüphanesi', la: 'Dentis Lab', rows: [], about: b ? 'öğrenci kütüphanede şu kaynağa bakıyor: ' + b.ad + ' (' + b.kim + ', ' + b.lisans + ').' : 'öğrenci ücretsiz/açık lisanslı diş hekimliği kaynakları rafında.' }, chips: [] }; }
  };
})();
