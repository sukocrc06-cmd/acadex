/* ===================== CAD AKADEMİ · SIFIRDAN ZİRVEYE YOL (01.12.2026) =====================
   10 seviye × 12 modül = 120 modül. Seviye 6, 2+1 dairenin animasyonlu proje modülleridir (cad-akademi.js).
   Diğer seviyelerde her modül mini CAD tuvalinde (cad-motor.js) anlatım + otomatik oynayan örnek + görev + kontrol.
   Seviye açılır: önceki seviyenin sınavı %70+ ya da önceki seviyede en az 8 modül %70+. Hepsi geçilince sertifika.
   Kayıt: K.cad[modül id], K.cad['sinav' + no]. */
(function () {
'use strict';
var A = window.ATL, U = A.U, $ = A.$, $$ = A.$$, X = A.X, K = A.K, MC = A.MC;

U.css(`
.zy{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:20px;align-items:start}
.zy-yol{position:relative;display:grid;gap:12px;padding-left:34px}
.zy-yol::before{content:'';position:absolute;left:14px;top:10px;bottom:10px;width:4px;border-radius:4px;background:linear-gradient(0deg,#E8EEF7,#FF6B5F 15%,#C08CFF 30%,#2E8A5A 45%,#FF9F43 60%,#F2C26B 72%,#6E9BFF 84%,#5AD1E6 92%,#41D98C)}
.zy-sv{position:relative;border-radius:18px;background:var(--kart);border:1.5px solid var(--line);overflow:hidden;transition:box-shadow .25s}
.zy-sv::before{content:'';position:absolute;left:-28px;top:22px;width:16px;height:16px;border-radius:50%;background:var(--sr);border:3px solid var(--bg);box-shadow:0 0 0 2px var(--sr)}
.zy-sv.acik{box-shadow:0 14px 34px rgba(14,33,64,.14);border-color:var(--sr)}
.zy-sv.kilit{opacity:.72}
.zy-bas{width:100%;display:grid;grid-template-columns:56px 1fr auto;gap:14px;align-items:center;padding:14px 16px;border:0;background:none;text-align:left;color:var(--ink)}
.zy-no{display:grid;place-items:center;width:56px;height:56px;border-radius:16px;background:#0F1724;color:var(--sr);font:800 22px var(--mono)}
.zy-bas b{display:block;font:800 18px var(--bas);color:var(--lac)}.zy-bas small{color:var(--muted);font-size:13px}
.zy-bas .et{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}.zy-bas .et span{font:600 10.5px var(--mono);padding:2px 8px;border-radius:999px;background:var(--kag2);color:var(--muted)}
.zy-bas .et span.ok{background:#E4F3EA;color:var(--yes)}.zy-bas .et span.kl{background:#FBE6E0;color:var(--kir)}
.zy-ic{padding:0 16px 16px}
.zy-m{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
.zy-m button{position:relative;display:grid;grid-template-columns:34px 1fr;gap:8px;align-items:center;text-align:left;padding:9px 10px;border-radius:12px;border:1.5px solid var(--line);background:#fff;transition:transform .2s var(--spring),border-color .2s}
.zy-m button:hover{transform:translateY(-2px);border-color:var(--sr)}
.zy-m i{display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:#0F1724;color:#41D98C;font:700 11px var(--mono);font-style:normal}
.zy-m .ok i{background:var(--yes);color:#fff}
.zy-m b{font-size:13px;line-height:1.25}.zy-m small{display:block;font:600 10.5px var(--mono);color:#1F4FD1;margin-top:2px}
.zy-m em{position:absolute;top:6px;right:8px;font:700 10.5px var(--mono);font-style:normal;color:var(--yes)}
.zy-sinav{display:flex;align-items:center;gap:12px;margin-top:12px;padding:12px 14px;border-radius:14px;background:#0F1724;color:#C9D6E8}
.zy-sinav b{color:#fff}.zy-sinav .at-btn{margin-left:auto;background:#41D98C;border-color:#41D98C;color:#0F1724}
.zy-yan{display:grid;gap:14px;position:sticky;top:12px}
.zy-zirve{padding:18px;border-radius:20px;background:linear-gradient(160deg,#0F1724,#1A2638);color:#C9D6E8;text-align:center}
.zy-zirve svg{width:100%;max-height:150px}
.zy-zirve b{display:block;font:800 20px var(--bas);color:#fff;margin:6px 0 2px}
.mcm{display:grid;grid-template-columns:minmax(0,1fr) 370px;gap:16px;max-width:1440px;margin:0 auto;align-items:start}
.mcm-sag{display:grid;gap:12px}
.mcm-k{padding:14px 16px;border-radius:16px;background:var(--kart);border:1px solid var(--line)}
.mcm-k h4{margin:0 0 6px}.mcm-k p{margin:0 0 8px;font-size:14.5px}
.mcm-k ol{margin:6px 0 0;padding-left:20px;font-size:13.5px}.mcm-k li{margin:3px 0}
.mcm-k code{font:600 12px var(--mono);background:#EAF0FF;color:#1F4FD1;padding:1px 6px;border-radius:5px}
.mcm-gorev{border:2px solid #41D98C;background:#F1FBF5}
.mcm-gorev b{font-size:15px}
.mcm-not{list-style:none;padding:0;margin:8px 0 0;font-size:13.5px}.mcm-not li{margin:3px 0}.mcm-not li::before{content:'✓ ';color:var(--yes);font-weight:800}.mcm-not li.no::before{content:'✗ ';color:var(--kir)}
.mcm-ust{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center}
.mcm-ust .at-btn.oy{background:#0F1724;border-color:#0F1724;color:#41D98C}
.mcm-mod{font:700 11px var(--mono);padding:4px 10px;border-radius:999px;background:#0F1724;color:#41D98C}
.mcm-kom{display:grid;gap:6px}.mcm-kom div{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;padding:7px 10px;border-radius:10px;background:#F4F6FA;border:1px solid #E1E6EF;font-size:12.5px}
.mcm-kom code{grid-row:span 2;align-self:center;font:700 12px var(--mono);color:#fff;background:#1F4FD1;padding:4px 8px;border-radius:7px}
.snv-q{padding:10px 12px;border-radius:12px;background:#F4F6FA;border:1px solid #E1E6EF;margin-bottom:8px}
.snv-q p{margin:0 0 6px;font-weight:600;font-size:14px}
.snv-q button{display:block;width:100%;text-align:left;margin:3px 0;padding:6px 10px;border-radius:9px;border:1.5px solid #E1E6EF;background:#fff;font-size:13px}
.snv-q button[aria-pressed=true]{border-color:#2F6BFF;background:#EAF0FF}.snv-q button.iyi{border-color:#1F9D63;background:#E8F6EE}.snv-q button.zay{border-color:#D9443B;background:#FCEDEA}
@media (max-width:1100px){.zy,.mcm{grid-template-columns:1fr}.zy-yan{position:static}}
`);

/* ---------------- hoca: her modülde konuşan, anlatan hoca ---------------- */
var HOCA = [
  { ad: 'Prof. Selin Akar', uzm: 'çizim temelleri', cins: 'K', ten: '#EBC29E', sac: '#3A2A22', sacTip: 'topuz', gozluk: true, kiyafet: '#2E4A6B' },
  { ad: 'Doç. Kerem Tunalı', uzm: 'düzenleme ve geometri', cins: 'E', ten: '#D9A57C', sac: '#2A2A2A', sakal: true, kiyafet: '#6B4A2E' },
  { ad: 'Dr. Defne Arıkan', uzm: 'mimari elemanlar', cins: 'K', ten: '#F0C8A4', sac: '#7A4A2A', kiyafet: '#A0452E' },
  { ad: 'Prof. Orhan Ilgaz', uzm: 'ölçü, pafta ve standart', cins: 'E', ten: '#E2B48C', sac: '#A8A8A8', gozluk: true, kiyafet: '#3A3A3A' },
  { ad: 'Doç. Nil Erdem', uzm: 'kesit ve detay', cins: 'K', ten: '#D49A6A', sac: '#1E1A18', sacTip: 'topuz', kiyafet: '#2F5A46' },
  { ad: 'Öğr. Gör. Berkay Özkan', uzm: 'hız ve büro pratiği', cins: 'E', ten: '#D49A6A', sac: '#2A2A2A', kiyafet: '#16325C' }
];
U.css(`
.hk{display:grid;grid-template-columns:78px 1fr;gap:10px;align-items:end;padding:12px 14px;border-radius:16px;background:linear-gradient(135deg,#0F1724,#1A2638);color:#E8EEF7}
.hk svg{width:78px;height:auto;overflow:visible}
.hk b{display:block;font:800 14px var(--bas);color:#fff}.hk small{display:block;color:#9FB2CC;font-size:11.5px;margin-bottom:6px}
.hk-t{position:relative;margin:0;padding:9px 12px;border-radius:12px 12px 12px 3px;background:#F4F0E4;color:#1B2433;font-size:13.5px;line-height:1.5;min-height:62px}
.hk-d{display:flex;gap:5px;margin-top:7px}.hk-d button{border:1px solid #2C4D7A;background:#1E2C40;color:#E8EEF7;border-radius:8px;padding:4px 10px;font:600 12px var(--mono)}.hk-d button.on{background:#41D98C;color:#0F1724;border-color:#41D98C}
.hk-n{margin-left:auto;font:600 11px var(--mono);color:#9FB2CC;align-self:center}
`);
A.hocaKart = function (kap, no, satirlar, ad) {
  if (!kap) return; var h = HOCA[(no - 1) % HOCA.length], i = 0, zam = null, yaz = null, oto = false;
  kap.innerHTML = '<div class="hk"><svg viewBox="-60 -330 120 340" aria-hidden="true"><g class="lxk talk">' + A.kisi(Object.assign({ x: 0, y: 0, olcek: .95, ifade: 'rahat', kol: 'isaret' }, h)) + '</g></svg><div><b>' + X(h.ad) + '</b><small>' + X(h.uzm) + ' hocası</small><p class="hk-t" aria-live="polite"></p><div class="hk-d"><button type="button" data-hg title="önceki">‹</button><button type="button" data-hd>▶ Hocayı dinle</button><button type="button" data-hi title="sonraki">›</button><span class="hk-n"></span></div></div></div>';
  var t = $('.hk-t', kap), n = $('.hk-n', kap), bt = $('[data-hd]', kap), sv = $('.lxk', kap);
  var dur = function () { clearTimeout(zam); clearInterval(yaz); oto = false; bt.classList.remove('on'); bt.textContent = '▶ Hocayı dinle'; };
  var goster = function (j) {
    i = Math.max(0, Math.min(satirlar.length - 1, j)); clearInterval(yaz); clearTimeout(zam); var s = satirlar[i], k = 0; n.textContent = (i + 1) + '/' + satirlar.length;
    if (A.RM) { t.textContent = s; sv.classList.remove('talk'); } else { sv.classList.add('talk'); t.textContent = ''; yaz = setInterval(function () { if (!kap.isConnected) { clearInterval(yaz); return; } k += 2; t.textContent = s.slice(0, k); if (k >= s.length) { clearInterval(yaz); sv.classList.remove('talk'); } }, 28); }
    if (oto) zam = setTimeout(function () { if (!kap.isConnected) return; if (i < satirlar.length - 1) goster(i + 1); else dur(); }, Math.max(3800, s.length * 62));
  };
  bt.onclick = function () { if (oto) { dur(); return; } oto = true; bt.classList.add('on'); bt.textContent = '❚❚ Dur'; goster(i >= satirlar.length - 1 ? 0 : i); };
  $('[data-hi]', kap).onclick = function () { goster(i + 1); }; $('[data-hg]', kap).onclick = function () { goster(i - 1); };
  goster(0); return { dur: dur, oynat: function () { oto = true; bt.classList.add('on'); bt.textContent = '❚❚ Dur'; goster(0); } };
};
A.hocaSatirlar = function (m, ad, hocaAd) {
  var c = (m.a || '').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+/g) || [m.a || ''], L = ['Merhaba, ben ' + hocaAd + '. Bugün “' + m.ad + '” modülündeyiz.'];
  c.slice(0, 4).forEach(function (x) { L.push(x.trim()); });
  (m.nasil || []).slice(0, 4).forEach(function (x, j) { L.push('Adım ' + (j + 1) + ': ' + x + '.'); });
  if (m.gorev) L.push('Şimdi sıra sende. Görev: ' + m.gorev);
  L.push('Takılırsan örneği yeniden oynat; hazır olunca Kontrol et de. Bol şans!'); return L;
};
A.HOCALAR = HOCA;

var SV = (window.ATL_CAD_SV || []).slice();
var ESKI = A.CAD_ESKI || [];
SV.splice(5, 0, { no: 6, ad: '2+1 daire projesi', alt: 'bir projeyi baştan sona: aks → pafta', renk: '#F2C26B', eski: true, m: ESKI,
  sinav: { gorev: 'Stüdyo daire: 20 cm duvarla ekseni 0,0 · 600,0 · 600,500 · 0,500 olan kapalı duvar; içine bir kapı (yay), bir pencere ve ODA mahal etiketi.', alan: [-150, -150, 750, 650], k: function (E, S, M, Kk) { return [[Kk.dik(E, -10, -10, 610, 510) && Kk.dik(E, 10, 10, 590, 490), 'duvar'], [Kk.say(E, 'A') >= 1, 'kapı'], [Kk.say(E, 'L', 'KAPI-PENCERE') >= 4, 'pencere'], [Kk.metin(E, 'ODA'), 'mahal']]; } } });
A.CAD_SV = SV;
var tumModul = function () { var o = []; SV.forEach(function (s, si) { s.m.forEach(function (m, mi) { o.push({ s: s, si: si, m: m, mi: mi }); }); }); return o; };
var gecti = function (id) { return K.cad[id] >= 70; };
var svBitti = function (s) { return s.m.filter(function (m) { return gecti(m.id); }).length; };
var svAcik = function (si) { if (si === 0) return true; var o = SV[si - 1]; return gecti('sinav' + o.no) || svBitti(o) >= 8; };
var sertifika = function () { return SV.every(function (s) { return gecti('sinav' + s.no); }); };

/* ---------------- ana ekran ---------------- */
var acikSv = null;
A.EKRAN.cadakademi = function (Mn) {
  var TM = tumModul(), bit = TM.filter(function (x) { return gecti(x.m.id); }).length, snv = SV.filter(function (s) { return gecti('sinav' + s.no); }).length;
  if (acikSv == null) { acikSv = SV.findIndex(function (s, si) { return svAcik(si) && svBitti(s) < 12; }); if (acikSv < 0) acikSv = 0; }
  var sonraki = TM.filter(function (x) { return svAcik(x.si) && !gecti(x.m.id); })[0];
  Mn.innerHTML = '<div class="at-sayfa" style="max-width:1320px">' + U.hero('cad', { k: 'üçüncü kat · CAD stüdyosu', h1: 'CAD Akademi: <em>sıfırdan zirveye</em>.', p: '120 modül, 10 seviye. İlk çizgiden sertifika projesine kadar her komutu kendi elinle, gerçek komut satırlı bir CAD tuvalinde çiz. Her modülde örnek kendi kendine oynar, sonra sıra sende: görevi çiz, sistem kontrol etsin.', renk: ['#0F1724', '#060B12', '#41D98C'], stat: [[bit + '/' + TM.length, 'modül'], [snv + '/10', 'seviye sınavı'], [sertifika() ? '✓' : '–', 'sertifika']], btn: (sonraki ? '<button type="button" class="at-btn pri" data-dv>' + (bit ? 'Devam et: ' : 'Başla: ') + X(sonraki.m.ad) + ' →</button>' : '') + '<a class="at-btn" href="../index.html" target="_blank" rel="noopener">Acadex CAD’i aç ↗</a>' }) +
    '<div class="zy"><div class="zy-yol">' + SV.map(function (s) { var si = SV.indexOf(s), ac = svAcik(si), n = svBitti(s), sp = K.cad['sinav' + s.no]; return '<section class="zy-sv' + (si === acikSv ? ' acik' : '') + (ac ? '' : ' kilit') + '" style="--sr:' + s.renk + '"><button type="button" class="zy-bas" data-sv="' + si + '"><span class="zy-no">' + s.no + '</span><span><b>' + X(s.ad) + '</b><small>' + X(s.alt) + '</small><span class="et"><span class="' + (n >= 12 ? 'ok' : '') + '">' + n + ' / ' + s.m.length + ' modül</span><span class="' + (sp >= 70 ? 'ok' : '') + '">sınav ' + (sp != null ? '%' + sp : '–') + '</span>' + (ac ? '' : '<span class="kl">🔒 kilitli</span>') + '</span></span>' + U.halka(n / s.m.length, 50, s.renk === '#E8EEF7' ? '#16325C' : s.renk) + '</button>' +
      (si === acikSv ? '<div class="zy-ic">' + (ac ? '' : '<p class="at-not" style="margin:0 0 10px">Bu seviye kilitli. Açmak için ' + SV[si - 1].no + '. seviyede 8 modülü %70 ile bitir ya da o seviyenin sınavını geç. Yine de göz atabilirsin.</p>') + '<div class="zy-m">' + s.m.map(function (m, mi) { var p = K.cad[m.id]; return '<button type="button" class="' + (p >= 70 ? 'ok' : '') + '" data-md="' + si + ':' + mi + '"><i>' + (p >= 70 ? '✓' : s.no + '.' + (mi + 1)) + '</i><span><b>' + X(m.ad) + '</b><small>' + X((m.kom || []).slice(0, 3).map(function (k) { return Array.isArray(k) ? k[0] : k; }).join(' · ')) + '</small></span>' + (p != null ? '<em>%' + p + '</em>' : '') + '</button>'; }).join('') + '</div><div class="zy-sinav"><span>🏁</span><span><b>' + s.no + '. seviye sınavı</b><br><small>8 soru + tuvalde uygulama' + (sp != null ? ' · en iyi %' + sp : '') + '</small></span><button type="button" class="at-btn" data-snv="' + si + '">Sınava gir</button></div></div>' : '') + '</section>'; }).join('') + '</div>' +
    '<aside class="zy-yan"><div class="zy-zirve">' + zirveSVG(snv) + '<b>' + (sertifika() ? 'Zirvedesin!' : 'Zirve: Acadex CAD sertifikası') + '</b><small>' + (sertifika() ? 'Bütün seviye sınavlarını geçtin.' : snv + ' / 10 seviye sınavı geçildi') + '</small><div class="at-row" style="justify-content:center"><button type="button" class="at-btn pri" data-srt' + (sertifika() ? '' : ' disabled') + '>Sertifikayı görüntüle</button></div></div>' +
    '<div class="cd-kutu"><span class="k">nasıl çalışılır</span><ol><li>Modülü aç, anlatımı oku.</li><li>“Örneği oynat” ile komutların yazılışını izle.</li><li>“Görevi başlat” de; komut satırına yaz, tıkla, çiz.</li><li>“Kontrol et”: %70 ve üstü modülü tamamlar.</li><li>Seviye sonunda sınav, en sonda sertifika.</li></ol></div>' +
    '<div class="cd-kutu"><span class="k">komut satırı ipuçları</span><ol><li><code>x,y</code> mutlak · <code>@dx,dy</code> göreli · <code>@500&lt;90</code> kutupsal</li><li>Enter / boşluk onaylar, Esc iptal, boş Enter son komutu tekrarlar.</li><li>F8 ORTHO · F3 nesne yakalama · Ctrl+Z geri al</li><li>Tekerlek yakınlaştırır, sağ tuşla sürükle kaydırır.</li></ol></div></aside></div></div>';
  $$('[data-sv]', Mn).forEach(function (b) { b.onclick = function () { var i = +b.getAttribute('data-sv'); acikSv = acikSv === i ? -1 : i; A.EKRAN.cadakademi(Mn); }; });
  $$('[data-md]', Mn).forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-md').split(':'); modulAc(+v[0], +v[1]); }; });
  $$('[data-snv]', Mn).forEach(function (b) { b.onclick = function () { sinavAc(+b.getAttribute('data-snv')); }; });
  var dv = $('[data-dv]', Mn); if (dv) dv.onclick = function () { modulAc(sonraki.si, sonraki.mi); };
  var sr = $('[data-srt]', Mn); if (sr) sr.onclick = sertifikaGoster;
};
var zirveSVG = function (n) {
  var s = '<svg viewBox="0 0 300 150" aria-hidden="true"><path d="M0 150L70 70 110 100 170 20 230 90 260 70 300 150Z" fill="#1E2C40" stroke="#2C4D7A"/><path d="M170 20l-14 18 8-2 6 10 6-10 8 2z" fill="#E8EEF7"/>';
  for (var i = 0; i < 10; i++) { var t = i / 9, x = 20 + t * 150, y = 140 - t * 118 + Math.sin(i * 1.7) * 6; s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (i < n ? 6 : 4) + '" fill="' + (i < n ? '#41D98C' : '#3A4A63') + '"/>'; }
  return s + '<path d="M170 20V2l18 6-18 6" fill="#FF6B5F" stroke="#E8EEF7"/></svg>';
};

/* ---------------- modül sayfası (mini CAD) ---------------- */
var modulAc = function (si, mi) {
  var s = SV[si], m = s.m[mi];
  if (s.eski) { var oi = ESKI.indexOf(m); A.cadModulAc(oi); return; }
  var g = A.simAc('CAD Akademi · ' + s.no + '.' + (mi + 1) + ' ' + m.ad, s.ad + ' · ' + s.alt, '#0F1724'), dur = null;
  A.puanYaz(K.cad[m.id] != null ? '%' + K.cad[m.id] : '');
  var komKart = (m.kom || []).map(function (k) { var d = MC.KOMUT[k]; return d ? '<div><code>' + X(k) + '</code><b>' + X(d.tr) + '</b><small>kısayol: ' + X(d.kisa.slice(0, 3).join(', ') || '—') + '</small></div>' : ''; }).join('');
  g.innerHTML = '<div class="mcm"><div><div class="mcm-ust"><span class="mcm-mod">' + s.no + '.' + (mi + 1) + ' / ' + s.m.length + '</span><button type="button" class="at-btn oy" data-oy>▶ Örneği oynat</button><button type="button" class="at-btn pri" data-gb>Görevi başlat</button>' + (m.coz ? '<button type="button" class="at-btn ince" data-cz title="Görevin çözümünü kendi kendine çizer">Çözümü oynat</button>' : '') + '<button type="button" class="at-btn" data-kt>✓ Kontrol et</button><span style="margin-left:auto"></span>' + (mi > 0 ? '<button type="button" class="at-btn ince" data-gt="' + (mi - 1) + '">‹ önceki</button>' : '') + (mi < s.m.length - 1 ? '<button type="button" class="at-btn ince" data-gt="' + (mi + 1) + '">sonraki ›</button>' : '') + '</div><div class="mcm-tuval"></div></div>' +
    '<div class="mcm-sag"><div class="hk-yer"></div><div class="mcm-k mcm-gorev"><span class="k">görev</span><p><b>' + X(m.gorev) + '</b></p><div class="mcm-sonuc"></div></div><div class="mcm-k"><h4>Anlatım</h4><p>' + X(m.a) + '</p>' + (m.nasil ? '<h4 style="margin-top:10px">Nasıl yapılır</h4><ol>' + m.nasil.map(function (x) { return '<li>' + X(x) + '</li>'; }).join('') + '</ol>' : '') + '</div>' + (komKart ? '<div class="mcm-k"><h4>Komutlar</h4><div class="mcm-kom">' + komKart + '</div></div>' : '') + (m.ip ? '<div class="mcm-k"><h4>Usta ipucu</h4><p style="margin:0">' + X(m.ip) + '</p></div>' : '') + '<a class="at-btn ince" href="../index.html" target="_blank" rel="noopener">Aynısını Acadex CAD’de dene ↗</a></div></div>';
  var hk = A.hocaKart($('.hk-yer', g), s.no, A.hocaSatirlar(m, s.ad, HOCA[(s.no - 1) % HOCA.length].ad));
  A.simDurAyarla(function () { if (hk) hk.dur(); });
  var cad = MC.olustur($('.mcm-tuval', g), { alan: m.alan });
  cad.arac(m.kom);
  var gorevBas = function () { if (dur) { dur(); dur = null; } cad.yukle({ E: (m.bas && m.bas.E) || [], KT: (m.bas && m.bas.KT) || undefined, BL: (m.bas && m.bas.BL) || {}, alan: m.alan }); cad.yaz('Görev: ' + m.gorev, 'o'); cad.odak(); };
  var oynat = function () { if (dur) dur(); cad.yukle({ E: (m.bas && m.bas.E) || [], KT: (m.bas && m.bas.KT) || undefined, BL: (m.bas && m.bas.BL) || {}, alan: m.alan }); cad.yaz('Örnek oynatılıyor… (Görevi başlat ile kendi çizimine geç)', 'o'); cad.demoBitti = function () { cad.yaz('Örnek bitti. Şimdi “Görevi başlat” ile sıra sende.', 'o'); }; dur = cad.oynat(m.demo || [], 1); };
  A.simDurAyarla(function () { if (dur) dur(); if (hk) hk.dur(); });
  $('[data-oy]', g).onclick = oynat; $('[data-gb]', g).onclick = gorevBas;
  var cz = $('[data-cz]', g); if (cz) cz.onclick = function () { if (dur) dur(); cad.yukle({ E: (m.bas && m.bas.E) || [], KT: (m.bas && m.bas.KT) || undefined, BL: (m.bas && m.bas.BL) || {}, alan: m.alan }); cad.yaz('Çözüm oynatılıyor… (bitince Kontrol et ile %100 alırsın; ama asıl öğrenme kendi yazdığında)', 'o'); cad.demoBitti = function () { cad.yaz('Çözüm bitti. Şimdi “Görevi başlat” ile kendin dene.', 'o'); }; dur = cad.oynat(m.coz, 1.6); };
  $('[data-kt]', g).onclick = function () {
    var r = MC.K.puan(m.k(cad.E(), cad.S, cad, MC.K)), eski = K.cad[m.id];
    if (!(eski >= r.puan)) K.cad[m.id] = r.puan; A.kaydet(); A.ustCiz(); A.puanYaz('%' + r.puan);
    var son = mi < s.m.length - 1;
    $('.mcm-sonuc', g).innerHTML = '<div style="display:flex;gap:12px;align-items:center;margin-top:8px">' + U.halka(r.puan / 100, 60, r.puan >= 70 ? '#2E8A5A' : '#C8573A') + '<div><b>%' + r.puan + '</b> ' + (r.puan >= 70 ? 'Modül tamam!' : 'Biraz daha: eksikleri düzelt, yeniden kontrol et.') + '<ul class="mcm-not">' + r.notlar.map(function (n) { return '<li class="' + (n[0] ? '' : 'no') + '">' + X(n[1]) + '</li>'; }).join('') + '</ul></div></div>' + (r.puan >= 70 ? '<div class="at-row">' + (son ? '<button type="button" class="at-btn pri" data-sn>Sonraki modül →</button>' : '<button type="button" class="at-btn pri" data-snv2>Seviye sınavına gir →</button>') + '</div>' : '');
    if (r.puan >= 70 && !(eski >= 70)) A.damga(s.no + '.' + (mi + 1) + ' tamam');
    var b1 = $('[data-sn]', g); if (b1) b1.onclick = function () { modulAc(si, mi + 1); };
    var b2 = $('[data-snv2]', g); if (b2) b2.onclick = function () { sinavAc(si); };
  };
  $$('[data-gt]', g).forEach(function (b) { b.onclick = function () { modulAc(si, +b.getAttribute('data-gt')); }; });
  if (K.cad[m.id] == null) oynat(); else gorevBas();
};
A.cadYolModul = modulAc;

/* ---------------- seviye sınavı ---------------- */
var sorular = function (s) {
  var L = [], kd = {};
  s.m.forEach(function (m) { (m.kom || []).forEach(function (k) { if (typeof k === 'string' && MC.KOMUT[k] && MC.KOMUT[k].kisa.length) kd[k] = MC.KOMUT[k]; }); });
  if (s.eski) s.m.forEach(function (m) { m.gorev.forEach(function (q) { if (q.o) L.push([q.s, q.o.slice(), q.d]); else L.push([q.s, null, q.c]); }); });
  var adlar = Object.keys(kd), tum = Object.keys(MC.KOMUT);
  adlar.forEach(function (k) { var yan = A.karistir(tum.filter(function (x) { return x !== k && MC.KOMUT[x].kisa.length; })).slice(0, 3).map(function (x) { return MC.KOMUT[x].kisa[0]; }); L.push([k + ' (' + kd[k].tr + ') komutunun kısayolu hangisi?', [kd[k].kisa[0]].concat(yan), 0]); L.push(['“' + kd[k].tr + '” işi için hangi komut kullanılır?', [k].concat(A.karistir(tum.filter(function (x) { return x !== k; })).slice(0, 3)), 0]); });
  s.m.forEach(function (m) { if (m.ip && !s.eski) { var yan = A.karistir(s.m.filter(function (x) { return x !== m && x.ip; })).slice(0, 3).map(function (x) { return x.ad; }); if (yan.length === 3) L.push(['Bu usta ipucu hangi konuya ait? “' + m.ip + '”', [m.ad].concat(yan), 0]); } });
  return A.karistir(L).filter(function (q) { return q[1]; }).slice(0, 8).map(function (q) { var o = q[1].map(function (x, i) { return i; }), k = A.karistir(o); return [q[0], k.map(function (i) { return q[1][i]; }), k.indexOf(q[2])]; });
};
var sinavAc = function (si) {
  var s = SV[si], sv = s.sinav, Q = sorular(s), cev = {};
  var g = A.simAc('Seviye ' + s.no + ' sınavı · ' + s.ad, '8 soru + tuvalde uygulama · %70 ile geçilir', '#0F1724');
  g.innerHTML = '<div class="mcm"><div><div class="mcm-ust"><span class="mcm-mod">uygulama</span><button type="button" class="at-btn pri" data-gb>Uygulamayı yeniden başlat</button></div><div class="mcm-tuval"></div></div><div class="mcm-sag"><div class="mcm-k mcm-gorev"><span class="k">uygulama görevi</span><p><b>' + X(sv.gorev) + '</b></p></div><div class="mcm-k"><h4>Sorular</h4>' + Q.map(function (q, i) { return '<div class="snv-q" data-q="' + i + '"><p>' + (i + 1) + '. ' + X(q[0]) + '</p>' + q[1].map(function (o, j) { return '<button type="button" data-o="' + j + '" aria-pressed="false">' + X(o) + '</button>'; }).join('') + '</div>'; }).join('') + '</div><button type="button" class="at-btn pri" data-bit>Sınavı bitir</button><div class="mcm-k mcm-sonuc" hidden></div></div></div>';
  var cad = MC.olustur($('.mcm-tuval', g), { alan: sv.alan });
  cad.arac(Object.keys(MC.KOMUT).filter(function (k) { return ['LINE', 'PLINE', 'RECT', 'CIRCLE', 'OFFSET', 'TRIM', 'MOVE', 'COPY', 'DUVAR', 'AKS', 'KOLON', 'KAPI', 'PENCERE', 'DIMLIN', 'TEXT', 'MAHAL', 'HATCH', 'LAYER', 'BLOCK', 'INSERT', 'ARRAYRECT', 'CHAMFER', 'KOT'].indexOf(k) >= 0; }));
  var bas = function () { cad.yukle({ E: (sv.bas && sv.bas.E) || [], KT: (sv.bas && sv.bas.KT) || undefined, BL: (sv.bas && sv.bas.BL) || {}, alan: sv.alan }); cad.yaz('Sınav uygulaması: ' + sv.gorev, 'o'); };
  bas(); $('[data-gb]', g).onclick = bas;
  $$('[data-q]', g).forEach(function (el) { var i = +el.getAttribute('data-q'); $$('[data-o]', el).forEach(function (b) { b.onclick = function () { if (el.classList.contains('kilit')) return; $$('[data-o]', el).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); cev[i] = +b.getAttribute('data-o'); }; }); });
  $('[data-bit]', g).onclick = function () {
    var d = 0; $$('[data-q]', g).forEach(function (el) { var i = +el.getAttribute('data-q'); el.classList.add('kilit'); $$('[data-o]', el).forEach(function (b, j) { if (j === Q[i][2]) b.classList.add('iyi'); else if (j === cev[i]) b.classList.add('zay'); }); if (cev[i] === Q[i][2]) d++; });
    var r = MC.K.puan(sv.k(cad.E(), cad.S, cad, MC.K)), mc = Q.length ? Math.round(d / Q.length * 100) : 100, p = Math.round((mc + r.puan) / 2), id = 'sinav' + s.no, eski = K.cad[id];
    if (!(eski >= p)) K.cad[id] = p; A.kaydet(); A.ustCiz(); A.puanYaz('%' + p); this.disabled = true;
    var k = $('.mcm-sonuc', g); k.hidden = false;
    k.innerHTML = '<div style="display:flex;gap:12px;align-items:center">' + U.halka(p / 100, 70, p >= 70 ? '#2E8A5A' : '#C8573A') + '<div><b>Sınav: %' + p + '</b><br><small>sorular %' + mc + ' · uygulama %' + r.puan + '</small></div></div><ul class="mcm-not">' + r.notlar.map(function (n) { return '<li class="' + (n[0] ? '' : 'no') + '">' + X(n[1]) + '</li>'; }).join('') + '</ul><p>' + (p >= 70 ? (si < SV.length - 1 ? 'Geçtin! ' + SV[si + 1].no + '. seviye açıldı.' : 'Son seviyeyi de geçtin.') : 'Geçmek için %70 gerekli. Eksik modülleri tekrar et.') + '</p><div class="at-row"><button type="button" class="at-btn" data-yine>Sınavı yeniden dene</button>' + (p >= 70 && si < SV.length - 1 ? '<button type="button" class="at-btn pri" data-sonsv>' + SV[si + 1].no + '. seviyeye geç →</button>' : '') + (sertifika() ? '<button type="button" class="at-btn pri" data-srt2>Sertifika 🎓</button>' : '') + '</div>';
    if (p >= 70 && !(eski >= 70)) A.damga('Seviye ' + s.no);
    $('[data-yine]', k).onclick = function () { sinavAc(si); };
    var n2 = $('[data-sonsv]', k); if (n2) n2.onclick = function () { acikSv = si + 1; modulAc(si + 1, 0); };
    var s2 = $('[data-srt2]', k); if (s2) s2.onclick = sertifikaGoster;
  };
};
A.cadSinavAc = sinavAc;

/* ---------------- sertifika ---------------- */
var sertifikaSVG = function () {
  var p = A.xp(), ort = Math.round(SV.reduce(function (t, s) { return t + (K.cad['sinav' + s.no] || 0); }, 0) / SV.length), tarih = new Date().toLocaleDateString('tr-TR');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 842 595" style="width:100%;height:auto;display:block"><rect width="842" height="595" fill="#0F1724"/><rect x="24" y="24" width="794" height="547" fill="none" stroke="#41D98C" stroke-width="2"/><rect x="34" y="34" width="774" height="527" fill="none" stroke="#2C4D7A"/>' +
    '<g stroke="#1A2638">' + Array.apply(null, { length: 40 }).map(function (x, i) { return '<line x1="' + (34 + i * 20) + '" y1="34" x2="' + (34 + i * 20) + '" y2="561"/>'; }).join('') + '</g>' +
    '<text x="421" y="120" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="16" fill="#41D98C" letter-spacing="6">ACADEX ATÖLYE · CAD AKADEMİ</text><text x="421" y="200" text-anchor="middle" font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="54" fill="#FFFFFF">CAD Yetkinlik Sertifikası</text>' +
    '<text x="421" y="262" text-anchor="middle" font-family="Instrument Sans,sans-serif" font-size="18" fill="#C9D6E8">10 seviye · 120 modül · sıfırdan zirveye</text><text x="421" y="330" text-anchor="middle" font-family="Architects Daughter,cursive" font-size="34" fill="#F2C26B">' + X(p.ad) + '</text>' +
    '<text x="421" y="380" text-anchor="middle" font-family="Instrument Sans,sans-serif" font-size="15" fill="#C9D6E8">Seviye sınavları ortalaması %' + ort + ' · ' + p.xp + ' XP · ' + X(tarih) + '</text>' +
    '<g transform="translate(700 470)"><circle r="56" fill="none" stroke="#41D98C" stroke-width="4"/><circle r="46" fill="none" stroke="#41D98C"/><text y="-4" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="12" font-weight="700" fill="#41D98C">ZİRVE</text><text y="14" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="10" fill="#41D98C">ACADEX CAD</text></g>' +
    '<text x="80" y="520" font-family="JetBrains Mono,monospace" font-size="11" fill="#5E7DA8">Eğitim amaçlı tamamlama belgesidir; resmî bir yeterlilik yerine geçmez.</text></svg>';
};
var sertifikaGoster = function () {
  var w = A.modal('<span class="k">zirve</span><h2>Tebrikler!</h2>' + sertifikaSVG() + '<div class="at-row"><button type="button" class="at-btn pri" data-ind>SVG olarak indir</button></div>');
  w.querySelector('.at-mk').style.width = 'min(900px,100%)';
  $('[data-ind]', w).onclick = function () { var b = new Blob([sertifikaSVG()], { type: 'image/svg+xml' }), u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'acadex-cad-sertifika.svg'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); };
};
})();
