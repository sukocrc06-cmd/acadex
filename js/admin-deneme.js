/* ==========================================================================
   Acadex · Yönetim paneli · DENEME HESAPLARI (js/admin-deneme.js) — 23.12.2026
   Panelleri denesin diye birine süreli hesap: aç, uzat, şimdi kapat, şifre yenile, panelleri değiştir,
   kalıcı hesaba çevir. Süre ilk girişte başlar; dolunca sunucu kapatır (pg_cron, deneme_tara).
   Yetki veritabanında (admin_deneme_*), hesap açma supabase/functions/deneme-hesap'ta.
   Geçici şifre yalnız açıldığı anda ekranda durur; saklanmaz.
   ========================================================================== */
(function () {
  'use strict';
  var A = window.AXADM; if (!A) return;
  var X = A.X, $ = A.$, $$ = A.$$, rpc = A.rpc, toast = A.toast, sb = A.sb;
  /* menü: Kullanıcılar'ın altına */
  var i = A.NAV.findIndex(function (n) { return n.k === 'users'; });
  A.NAV.splice(i + 1, 0, { k: 'deneme', t: 'Deneme hesapları' });
  A.TITLES.deneme = 'Deneme hesapları';
  A.IC.deneme = '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.6 1.8M9.5 2.5h5M12 2.5V6"/>';
  if (A.ACTION) Object.assign(A.ACTION, { deneme_ac: 'Deneme hesabı açıldı', deneme_kapat: 'Deneme hesabı kapatıldı', deneme_bitti: 'Deneme süresi doldu', deneme_uzat: 'Deneme süresi uzatıldı', deneme_yeniden: 'Deneme hesabı yeniden açıldı', deneme_panel: 'Deneme panelleri değişti', deneme_kalici: 'Deneme kalıcı hesaba çevrildi', deneme_sifre: 'Deneme şifresi yenilendi' });

  /* ---------- saf ---------- */
  var SURE = [[1440, '1 gün'], [4320, '3 gün'], [10080, '7 gün'], [20160, '14 gün'], [43200, '30 gün']];
  var sureYaz = function (dk) { var g = Math.floor(dk / 1440), s = Math.floor(dk % 1440 / 60); return (g ? g + ' gün' : '') + (g && s ? ' ' : '') + (s ? s + ' saat' : '') || dk + ' dakika'; };
  var kalan = function (bitis, simdi) { var dk = (new Date(bitis).getTime() - (simdi || Date.now())) / 60000; if (dk <= 0) return 'kapanıyor'; if (dk < 60) return Math.ceil(dk) + ' dakika kaldı'; if (dk < 2880) { return Math.floor(dk / 60) + ' saat kaldı'; } return Math.floor(dk / 1440) + ' gün kaldı'; };
  var NEDEN = { sure: 'süresi doldu', girmedi: 'hiç girmedi', yonetici: 'biz kapattık' };
  var mesaj = function (o) {
    return 'Merhaba ' + o.ad + ',\n\nAcadex\'i denemen için sana özel bir hesap açtık.\n\nGiriş: ' + o.adres + '\nE-posta: ' + o.email + '\nGeçici şifre: ' + o.password +
      '\nSüre: ' + sureYaz(o.dakika) + ' (ilk girişinde başlar)\n\nHesabı 14 gün içinde ilk kez açman gerekiyor. Görüşlerini duymak bizi çok mutlu eder.\n\nAcadex ekibi';
  };
  window.AXDENEME_ADMIN_TEST = { sureYaz: sureYaz, kalan: kalan, mesaj: mesaj };

  var Z = { l: [], kat: [], f: '', q: '', sonuc: null };
  var kur = function (e) { return /admin_deneme|deneme_hesap|PGRST20|42P01|42883/i.test(String((e && (e.message || e.code)) || '')); };
  var sunucu = async function (b) {
    var r = await sb.functions.invoke('deneme-hesap', { body: b });
    if (r.error) {
      var m = ''; try { m = (await r.error.context.json()).error; } catch (e) { /* gövde yok */ }
      if (!m && /404|not found|Failed to send/i.test(String(r.error.message) + (r.error.context && r.error.context.status))) m = 'Sunucu fonksiyonu bulunamadı: deneme-hesap henüz dağıtılmamış.';
      throw new Error(m || r.error.message);
    }
    return r.data;
  };
  var yukle = async function () {
    if (!Z.kat.length) { var k = await sb.from('package_catalog').select('code,name,kind,sort,active').order('sort'); if (k.error) throw k.error; Z.kat = (k.data || []).filter(function (x) { return x.active !== false && x.kind !== 'set'; }); }
    Z.l = await rpc('admin_deneme_liste') || [];
  };
  var adOf = function (c) { var k = Z.kat.filter(function (x) { return x.code === c; })[0]; return k ? k.name : c; };
  var panelSec = function (on, hepsi, sec) {
    return '<fieldset class="dn-pan"><legend>Göreceği paneller</legend><label class="dn-c"><input type="checkbox" name="hepsi"' + (hepsi ? ' checked' : '') + '><span>Hepsi</span></label>' +
      Z.kat.map(function (k) { return '<label class="dn-c"><input type="checkbox" name="pk" value="' + X(k.code) + '"' + (sec.indexOf(k.code) >= 0 ? ' checked' : '') + (hepsi ? ' disabled' : '') + '><span>' + X(k.name) + '</span></label>'; }).join('') +
      '<small>Ortak çalışma araçları (belgeler, kartlar, sınav, planlayıcı) her hesapta açıktır.</small></fieldset>';
  };
  var panelBagla = function (f) { f.hepsi.addEventListener('change', function () { var h = this.checked; $$('[name=pk]', f).forEach(function (x) { x.disabled = h; }); }); };
  var panelOku = function (f) { return { hepsi: f.hepsi.checked, paketler: f.hepsi.checked ? [] : $$('[name=pk]:checked', f).map(function (x) { return x.value; }) }; };
  var sureSec = function () { return '<label class="fld">Süre<select class="in" name="sure">' + SURE.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === 10080 ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '<option value="ozel">özel…</option></select></label><span class="dn-ozel" hidden><label class="fld">Kaç<input class="in" name="kac" type="number" min="1" max="366" value="10"></label><label class="fld">Birim<select class="in" name="birim"><option value="1440">gün</option><option value="60">saat</option></select></label></span>'; };
  var sureBagla = function (f) { f.sure.addEventListener('change', function () { $('.dn-ozel', f).hidden = this.value !== 'ozel'; }); };
  var sureOku = function (f) { return f.sure.value === 'ozel' ? Math.round(+f.kac.value * +f.birim.value) : +f.sure.value; };

  var CSS = '.dn-form{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;align-items:end}.dn-form .g2{grid-column:span 2}.dn-form .tam{grid-column:1/-1}.dn-ozel{display:flex;gap:10px}.dn-ozel[hidden]{display:none}' +
    '.dn-pan{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;border:0}.dn-pan legend{margin-bottom:6px;font-size:13px;font-weight:700}.dn-pan small{flex-basis:100%;color:var(--muted);font-size:12.5px}' +
    '.dn-c{cursor:pointer}.dn-c input{position:absolute;opacity:0;width:1px;height:1px}.dn-c span{display:inline-flex;align-items:center;min-height:34px;padding:0 13px;border:1.5px solid var(--line2);border-radius:999px;font-size:13.5px;font-weight:600}.dn-c input:checked+span{background:var(--blue);border-color:var(--blue);color:#fff}.dn-c input:focus-visible+span{outline:3px solid var(--blue);outline-offset:2px}.dn-c input:disabled+span{opacity:.45}' +
    '.dn-son{margin:0 0 14px;border-color:var(--green)!important}.dn-son pre{margin:10px 0 12px;padding:14px;border:1.5px solid var(--line2);border-radius:10px;white-space:pre-wrap;word-break:break-word;font:500 14px/1.55 inherit;font-family:inherit}' +
    '.dn-l{display:grid;gap:10px}#dn-form{margin-top:6px}#dn-sonuc+.card{margin-bottom:16px}.dn-l .item p{white-space:normal}.dn-bar{height:6px;margin:8px 0 10px;border-radius:9px;background:var(--line2);overflow:hidden}.dn-bar i{display:block;height:100%;background:var(--green)}.dn-bar.az i{background:var(--red)}.dn-ac{margin:12px 0 0;padding:12px 0 0;border-top:1px dashed var(--line2);display:flex;flex-wrap:wrap;gap:12px;align-items:end}' +
    '@media (max-width:760px){.dn-form{grid-template-columns:1fr}.dn-form>*{grid-column:1/-1!important}}';
  if (!document.getElementById('dn-css')) { var st = document.createElement('style'); st.id = 'dn-css'; st.textContent = CSS; document.head.appendChild(st); }

  var satir = function (h) {
    var acik = h.durum !== 'kapali', top = h.basladi ? new Date(h.bitis) - new Date(h.basladi) : 0, o = h.durum === 'aktif' ? Math.max(0, Math.min(1, (new Date(h.bitis) - Date.now()) / top)) : 0;
    return '<div class="item" data-dn="' + X(h.user_id) + '"><div class="item-h"><span class="pill ' + (h.durum === 'aktif' ? 'ok' : h.durum === 'bekliyor' ? 'blue' : 'bad') + '">' + (h.durum === 'aktif' ? 'açık' : h.durum === 'bekliyor' ? 'ilk girişi bekliyor' : 'kapalı') + '</span><b>' + X(h.ad || h.eposta) + '</b><span class="muted" style="font-size:13px">' + X(h.eposta) + '</span><span class="t">' + X(A.AGO(h.olusturma)) + (h.acan ? ' · ' + X(h.acan) : '') + '</span></div>' +
      '<p style="font-size:13.5px">' + (h.durum === 'aktif' ? '<b>' + X(kalan(h.bitis)) + '</b> · ' + X(A.DT(h.bitis, true)) + ' kapanacak' : h.durum === 'bekliyor' ? '<b>' + X(sureYaz(h.dakika)) + '</b> · ilk girişte başlar, son giriş hakkı ' + X(A.DT(h.son_giris_hakki)) : '<b>' + X(NEDEN[h.kapanma] || 'kapalı') + '</b> · ' + X(A.DT(h.kapandi, true))) +
      ' · ' + (h.son_giris ? 'son giriş ' + X(A.AGO(h.son_giris)) : 'hiç girmedi') + ' · ' + (h.belge || 0) + ' belge' + (h.aciklama ? '<br><span class="muted">' + X(h.aciklama) + '</span>' : '') + '</p>' +
      (h.durum === 'aktif' ? '<div class="dn-bar' + (new Date(h.bitis) - Date.now() < 864e5 ? ' az' : '') + '"><i style="width:' + Math.round(o * 100) + '%"></i></div>' : '') +
      '<p>' + (h.hepsi ? '<span class="pill">bütün paneller</span>' : h.paketler.length ? h.paketler.map(function (c) { return '<span class="pill">' + X(adOf(c)) + '</span>'; }).join(' ') : '<span class="pill">yalnız ortak araçlar</span>') + '</p>' +
      '<div class="acts">' + (acik ? '<button type="button" class="btn red sm" data-is="kapat">Şimdi kapat</button>' : '') + '<button type="button" class="btn ' + (acik ? 'ghost' : 'blue') + ' sm" data-is="uzat" aria-expanded="false">' + (acik ? 'Süreyi uzat' : 'Yeniden aç') + '</button><button type="button" class="btn ghost sm" data-is="panel" aria-expanded="false">Panelleri değiştir</button><button type="button" class="btn ghost sm" data-is="sifre">Yeni şifre</button><button type="button" class="btn ghost sm" data-is="kalici">Kalıcı hesap yap</button><button type="button" class="btn ghost sm" data-is="detay">Kullanıcı kartı</button></div><form class="dn-ac" hidden></form></div>';
  };
  var listeCiz = function (m) {
    var q = Z.q.toLocaleLowerCase('tr').trim(), l = Z.l.filter(function (h) { return (!Z.f || h.durum === Z.f) && (!q || ((h.ad || '') + ' ' + h.eposta + ' ' + h.aciklama).toLocaleLowerCase('tr').indexOf(q) >= 0); });
    $('#dn-liste', m).innerHTML = l.length ? l.map(satir).join('') : '<div class="card empty">' + (Z.l.length ? 'Bu süzgece uyan hesap yok.' : 'Henüz deneme hesabı yok. İlkini yukarıdaki formdan aç.') + '</div>';
  };
  var sonucCiz = function (m) {
    var s = Z.sonuc, k = $('#dn-sonuc', m); if (!s) { k.innerHTML = ''; return; }
    k.innerHTML = '<div class="card dn-son"><h2>' + X(s.baslik) + '</h2><p class="muted" style="margin:4px 0 0">Şifre yalnız şimdi görünür. Mesajı kopyalayıp kişiye gönder.</p><pre>' + X(s.metin) + '</pre><div class="acts"><button type="button" class="btn blue sm" id="dn-kop">Mesajı kopyala</button><button type="button" class="btn ghost sm" id="dn-gizle">Gizle</button></div></div>';
    $('#dn-kop', k).addEventListener('click', function () { var b = this; navigator.clipboard.writeText(s.metin).then(function () { b.textContent = 'Kopyalandı ✓'; }, function () { var r = document.createRange(); r.selectNodeContents($('pre', k)); var g = getSelection(); g.removeAllRanges(); g.addRange(r); toast('Kopyalanamadı; metin seçildi, elle kopyala.', true); }); });
    $('#dn-gizle', k).addEventListener('click', function () { Z.sonuc = null; sonucCiz(m); });
    k.scrollIntoView({ block: 'nearest' });
  };
  var adres = function () { return location.origin + '/login.html'; };
  var bolumler = function () { return '<option value="Other">belirtilmedi</option>' + (window.AX_BOLUM && window.AX_BOLUM.options ? window.AX_BOLUM.options('', '').replace(/<option value=""[^>]*>[^<]*<\/option>/, '') : ''); };

  var ciz = function (m) {
    var say = function (d) { return Z.l.filter(function (h) { return h.durum === d; }).length; };
    m.innerHTML = '<div id="dn-sonuc"></div><div class="card"><h2>Süreli hesap aç</h2><p class="sub">Süre kişinin ilk girişinde başlar, dolunca hesap kendiliğinden kapanır. Verisi silinmez.</p><form id="dn-form" class="dn-form" novalidate>' +
      '<label class="fld">Ad soyad<input class="in" name="ad" maxlength="80" required autocomplete="off"></label><label class="fld">E-posta<input class="in" name="email" type="email" maxlength="254" required autocomplete="off" spellcheck="false"></label>' + sureSec() +
      '<label class="fld">Bölüm<select class="in" name="bolum">' + bolumler() + '</select></label><label class="fld tam">Not <small>(yalnız yönetim görür)</small><input class="in" name="aciklama" maxlength="160" placeholder="örn. Instagram\'dan yazdığımız fizyoterapist"></label><div class="tam">' + panelSec('ac', false, []) + '</div><div class="tam"><button type="submit" class="btn blue">Hesabı aç</button></div></form></div>' +
      '<div class="tools"><label class="fld grow">Ara<input class="in" id="dn-q" placeholder="ad, e-posta ya da not" value="' + X(Z.q) + '"></label><label class="fld">Durum<select class="in" id="dn-f">' + [['', 'hepsi (' + Z.l.length + ')'], ['aktif', 'açık (' + say('aktif') + ')'], ['bekliyor', 'ilk girişi bekliyor (' + say('bekliyor') + ')'], ['kapali', 'kapalı (' + say('kapali') + ')']].map(function (o) { return '<option value="' + o[0] + '"' + (Z.f === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div><div id="dn-liste" class="dn-l"></div>';
    var f = $('#dn-form', m); panelBagla(f); sureBagla(f); listeCiz(m); sonucCiz(m);
    $('#dn-q', m).addEventListener('input', function () { Z.q = this.value; listeCiz(m); });
    $('#dn-f', m).addEventListener('change', function () { Z.f = this.value; listeCiz(m); });
    f.addEventListener('submit', async function (e) {
      e.preventDefault(); var b = $('button[type=submit]', f), p = panelOku(f), dk = sureOku(f), ad = f.ad.value.trim(), mail = f.email.value.trim().toLowerCase();
      if (!ad) { toast('Kişinin adını yaz.', true); f.ad.focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { toast('Geçerli bir e-posta yaz.', true); f.email.focus(); return; }
      if (!(dk >= 60 && dk <= 527040)) { toast('Süre 1 saat ile 366 gün arasında olmalı.', true); f.kac.focus(); return; }
      if (!p.hepsi && !p.paketler.length && !A.confirmBox('Hiç panel seçmedin; kişi yalnız ortak çalışma araçlarını görecek. Devam edilsin mi?')) return;
      b.disabled = true; b.textContent = 'açılıyor…';
      try {
        var r = await sunucu({ islem: 'ac', email: mail, ad: ad, bolum: f.bolum.value, aciklama: f.aciklama.value.trim(), dakika: dk, hepsi: p.hepsi, paketler: p.paketler });
        Z.sonuc = { baslik: ad + ' için hesap hazır', metin: mesaj({ ad: ad, email: r.email, password: r.password, dakika: dk, adres: adres() }) };
        toast('Deneme hesabı açıldı.'); try { await yukle(); } catch (x) { /* liste sonra yenilenir */ } ciz(m);
      } catch (er) { toast(er.message, true); b.disabled = false; b.textContent = 'Hesabı aç'; }
    });
    $('#dn-liste', m).addEventListener('click', async function (e) {
      var b = e.target.closest('[data-is]'); if (!b) return;
      var kutu = b.closest('[data-dn]'), id = kutu.getAttribute('data-dn'), h = Z.l.filter(function (x) { return x.user_id === id; })[0], is = b.getAttribute('data-is'), ad = h.ad || h.eposta;
      if (is === 'detay') { A.userDetail(id); return; }
      if (is === 'uzat' || is === 'panel') {
        var g = $('.dn-ac', kutu), ayni = !g.hidden && g.getAttribute('data-is') === is; $$('[aria-expanded]', kutu).forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
        if (ayni) { g.hidden = true; return; }
        g.hidden = false; b.setAttribute('aria-expanded', 'true'); g.setAttribute('data-is', is);
        g.innerHTML = (is === 'uzat' ? sureSec() : panelSec('dg', h.hepsi, h.paketler)) + '<button type="submit" class="btn blue sm">' + (is === 'panel' ? 'Panelleri kaydet' : h.durum === 'kapali' ? 'Yeniden aç' : 'Süreye ekle') + '</button>';
        if (is === 'uzat') sureBagla(g); else panelBagla(g);
        g.onsubmit = async function (ev) {
          ev.preventDefault(); var kb = $('button', g); kb.disabled = true;
          try {
            if (is === 'uzat') { var dk = sureOku(g); await rpc('admin_deneme_uzat', { p_id: id, p_dakika: dk }); toast(ad + (h.durum === 'kapali' ? ' hesabı yeniden açıldı.' : ' hesabına ' + sureYaz(dk) + ' eklendi.')); }
            else { var p = panelOku(g); await rpc('admin_deneme_panel', { p_id: id, p_hepsi: p.hepsi, p_paketler: p.paketler }); toast('Paneller güncellendi; kişi sayfayı yenileyince görür.'); }
            await yukle(); ciz(m);
          } catch (er) { toast(A.errMsg(er), true); kb.disabled = false; }
        };
        return;
      }
      var soru = { kapat: ad + ' hesabı şimdi kapatılsın mı? Kişi çıkarılır ve yeniden giremez. Verisi silinmez.', kalici: ad + ' hesabı süresiz normal hesaba çevrilsin mi?', sifre: ad + ' için yeni şifre üretilsin mi? Eski şifre çalışmaz.' }[is];
      if (!A.confirmBox(soru)) return;
      b.disabled = true;
      try {
        if (is === 'kapat') { await rpc('admin_deneme_kapat', { p_id: id }); toast(ad + ' hesabı kapatıldı.'); }
        if (is === 'kalici') { await rpc('admin_deneme_kalici', { p_id: id }); toast(ad + ' artık normal bir hesap.'); }
        if (is === 'sifre') { var r = await sunucu({ islem: 'sifre', user_id: id }); Z.sonuc = { baslik: ad + ' için yeni şifre', metin: 'Giriş: ' + adres() + '\nE-posta: ' + r.email + '\nYeni şifre: ' + r.password }; }
        await yukle(); ciz(m);
      } catch (er) { toast(A.errMsg(er), true); b.disabled = false; }
    });
  };
  A.VIEWS.deneme = async function (m) {
    try { await yukle(); }
    catch (e) { if (kur(e)) { m.innerHTML = '<div class="card"><h2>Deneme hesapları henüz kurulmadı</h2><p class="sub">Supabase → SQL Editor\'de <b>20261223_deneme_hesaplari.sql</b> dosyasını çalıştır, sonra <b>deneme-hesap</b> fonksiyonunu dağıt; bu sayfa kendiliğinden dolar.</p></div>'; return; } throw e; }
    ciz(m);
  };
})();
