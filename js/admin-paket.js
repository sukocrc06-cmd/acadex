/* ==========================================================================
   Acadex · Yönetim paneli · PAKETLER (js/admin-paket.js), 11.12.2026
   E-posta yaz, paket seç, ver: paket o e-postaya bağlı hesaba tanımlanır.
   Ödeme yok; satın alma gelene kadar paketler buradan verilir ve geri alınır.
   Acadingo paketleri (YDS, IELTS, TOEFL, Genel İngilizce) yalnız burada verilen
   hesaplara açılır; örn. ingilizce/ielts.html yalnız IELTS paketi olan hesaba.
   Veri: supabase/migrations/20261211_acadingo_paketleri.sql
     acadex_paket_ver(e-posta, kod, gün) / acadex_paket_al(e-posta, kod)  (20261206_paketler.sql)
     acadex_paket_liste()  (yalnız yönetici; user_packages'ı herkes yalnız kendisi için okur)
   ========================================================================== */
(function () {
  'use strict';
  var A = window.AXADM; if (!A) return;
  var X = A.X, NF = A.NF, $ = A.$, sb = A.sb, toast = A.toast, errMsg = A.errMsg;
  var Z = { kat: [], l: [], q: '', f: '' };

  /* ---------- saf yardımcılar (tests/ingilizce.js da kullanır) ---------- */
  var KAYNAK = { yonetici: 'yönetici verdi', satin: 'satın alma', hediye: 'hediye', deneme: 'deneme' };
  var kaynakAd = function (k) { return KAYNAK[k] || k || '—'; };
  /* bitiş: null → süresiz; geçmiş → bitti */
  var bitisDurum = function (b, simdi) { if (!b) return 'suresiz'; var t = new Date(b).getTime(); if (isNaN(t)) return 'suresiz'; return t <= (simdi || Date.now()) ? 'bitti' : 'aktif'; };
  var suz = function (l, q, f) {
    q = String(q || '').toLocaleLowerCase('tr').trim();
    return l.filter(function (r) { return (!f || r.kod === f) && (!q || (String(r.eposta || '') + ' ' + String(r.ad || '')).toLocaleLowerCase('tr').indexOf(q) >= 0); });
  };
  var epostaGecerli = function (e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim()); };
  var hataAd = function (e) {
    var m = String((e && (e.message || e.code)) || e || '');
    if (/kullanıcı yok|kullanici yok/i.test(m)) return 'Bu e-postayla açılmış bir Acadex hesabı yok. Kişi önce hesabını açmalı ya da e-postayı kontrol et.';
    if (/paket yok/i.test(m)) return 'Bu paket veritabanında yok. 20261211_acadingo_paketleri.sql çalıştırıldı mı?';
    return errMsg(e);
  };

  var adOf = function (kod) { var k = Z.kat.filter(function (x) { return x.code === kod; })[0]; return k ? k.name : kod; };
  var yukle = async function () {
    var k = await sb.from('package_catalog').select('code,name,kind,sort,active').order('sort');
    if (k.error) throw k.error;
    Z.kat = (k.data || []).filter(function (x) { return x.active !== false; });
    var r = await sb.rpc('acadex_paket_liste');
    if (r.error) throw r.error;
    Z.l = r.data || [];
  };
  var secenekler = function (secili, hepsi) {
    var dil = Z.kat.filter(function (x) { return x.kind === 'dil'; }), alan = Z.kat.filter(function (x) { return x.kind !== 'dil'; });
    var o = function (x) { return '<option value="' + X(x.code) + '"' + (x.code === secili ? ' selected' : '') + '>' + X(x.name) + '</option>'; };
    return (hepsi ? '<option value="">hepsi</option>' : '') +
      (dil.length ? '<optgroup label="Acadingo">' + dil.map(o).join('') + '</optgroup>' : '') +
      (alan.length ? '<optgroup label="Alan paketleri">' + alan.map(o).join('') + '</optgroup>' : '');
  };
  var listeHtml = function () {
    var l = suz(Z.l, Z.q, Z.f);
    if (!l.length) return '<p class="muted" style="margin:0">' + (Z.l.length ? 'Bu süzgece uyan kayıt yok.' : 'Henüz kimseye paket verilmedi.') + '</p>';
    return '<div class="tbl-w"><table><thead><tr><th>E-posta</th><th class="hide-sm">Ad</th><th>Paket</th><th class="hide-sm">Kaynak</th><th>Bitiş</th><th class="hide-sm">Verildi</th><th></th></tr></thead><tbody>' +
      l.map(function (r) {
        var d = bitisDurum(r.bitis);
        return '<tr><td>' + X(r.eposta) + '</td><td class="hide-sm">' + X(r.ad || '—') + '</td><td><b>' + X(adOf(r.kod)) + '</b></td>' +
          '<td class="hide-sm"><small class="muted">' + X(kaynakAd(r.kaynak)) + '</small></td>' +
          '<td>' + (d === 'suresiz' ? '<span class="pill ok">süresiz</span>' : d === 'bitti' ? '<span class="pill warn">bitti · ' + X(A.DT(r.bitis)) + '</span>' : X(A.DT(r.bitis))) + '</td>' +
          '<td class="hide-sm"><small class="muted">' + X(A.AGO ? A.AGO(r.verildi) : A.DT(r.verildi)) + '</small></td>' +
          '<td><button type="button" class="btn ghost sm" data-pk-al="' + X(r.kod) + '" data-pk-mail="' + X(r.eposta) + '">geri al</button></td></tr>';
      }).join('') + '</tbody></table></div>';
  };
  var ciz = function (m) {
    var say = {}; Z.l.forEach(function (r) { if (bitisDurum(r.bitis) !== 'bitti') say[r.kod] = (say[r.kod] || 0) + 1; });
    var dil = Z.kat.filter(function (x) { return x.kind === 'dil'; });
    m.innerHTML =
      (dil.length ? '<div class="kpis">' + dil.map(function (x) { return '<div class="kpi"><div class="k">' + X(x.name) + '</div><div class="v">' + NF(say[x.code] || 0) + '</div><div class="s">etkin paket</div></div>'; }).join('') + '</div>' : '') +
      '<div class="card"><h2>Paket ver</h2><p class="sub">Paket, e-postaya bağlı Acadex hesabına tanımlanır; kişi o e-postayla hesap açmış olmalı. Acadingo paketleri yalnız burada verilen hesaplara açılır (örn. IELTS paneli yalnız IELTS paketi olana). Yönetici hesapları her paketi görür.</p>' +
      '<form id="pk-form" class="tools" novalidate><label class="fld grow">E-posta<input class="in" type="email" id="pk-mail" autocomplete="off" spellcheck="false" placeholder="ogrenci@ornek.com"></label>' +
      '<label class="fld">Paket<select class="in" id="pk-kod">' + secenekler('ielts') + '</select></label>' +
      '<label class="fld">Süre<select class="in" id="pk-gun"><option value="">süresiz</option><option value="30">30 gün</option><option value="120">120 gün (dönem)</option><option value="365">365 gün</option></select></label>' +
      '<button type="submit" class="btn blue" id="pk-ver">Paketi ver</button></form></div>' +
      '<div class="card"><h2>Tanımlı paketler</h2><div class="tools"><label class="fld grow">Ara<input class="in" id="pk-q" value="' + X(Z.q) + '" placeholder="e-posta ya da ad"></label>' +
      '<label class="fld">Paket<select class="in" id="pk-f">' + secenekler(Z.f, true) + '</select></label></div><div id="pk-liste">' + listeHtml() + '</div></div>';
    var yenile = function () { $('#pk-liste', m).innerHTML = listeHtml(); };
    var t0 = 0;
    $('#pk-q', m).addEventListener('input', function () { var v = this.value; clearTimeout(t0); t0 = setTimeout(function () { Z.q = v; yenile(); }, 200); });
    $('#pk-f', m).addEventListener('change', function () { Z.f = this.value; yenile(); });
    $('#pk-form', m).addEventListener('submit', async function (e) {
      e.preventDefault();
      var mail = $('#pk-mail', m).value.trim(), kod = $('#pk-kod', m).value, gun = $('#pk-gun', m).value, b = $('#pk-ver', m);
      if (!epostaGecerli(mail)) { toast('Geçerli bir e-posta yaz.', true); $('#pk-mail', m).focus(); return; }
      b.disabled = true;
      try {
        var r = await sb.rpc('acadex_paket_ver', { p_email: mail, p_code: kod, p_gun: gun ? +gun : null });
        if (r.error) throw r.error;
        toast(adOf(kod) + ' paketi ' + mail + ' hesabına verildi' + (gun ? ' (' + gun + ' gün).' : ' (süresiz).'));
        await yukle(); ciz(m);
      } catch (er) { toast(hataAd(er), true); b.disabled = false; }
    });
    $('#pk-liste', m).addEventListener('click', async function (e) {
      var b = e.target.closest('[data-pk-al]'); if (!b) return;
      var kod = b.getAttribute('data-pk-al'), mail = b.getAttribute('data-pk-mail');
      if (!A.confirmBox(mail + ' hesabından ' + adOf(kod) + ' paketi geri alınsın mı? Kişi o panele hemen giremez.')) return;
      try { var r = await sb.rpc('acadex_paket_al', { p_email: mail, p_code: kod }); if (r.error) throw r.error; toast(adOf(kod) + ' paketi geri alındı.'); await yukle(); ciz(m); }
      catch (er) { toast(hataAd(er), true); }
    });
  };
  A.VIEWS.paketler = async function (m) {
    try { await yukle(); }
    catch (e) {
      if (/acadex_paket_liste|package_catalog|does not exist|PGRST20|42P01|42883/i.test(String((e && (e.message || e.code)) || ''))) {
        m.innerHTML = '<div class="card"><h2>Paket yönetimi henüz kurulmadı</h2><p class="sub">Supabase → SQL Editor\'de önce <b>20261206_paketler.sql</b>, sonra <b>20261211_acadingo_paketleri.sql</b> dosyasını çalıştır; bu sayfa kendiliğinden dolar.</p></div>';
        return;
      }
      throw e;
    }
    ciz(m);
  };
  window.AXPAKET_ADMIN_TEST = { kaynakAd: kaynakAd, bitisDurum: bitisDurum, suz: suz, epostaGecerli: epostaGecerli, hataAd: hataAd };
})();
