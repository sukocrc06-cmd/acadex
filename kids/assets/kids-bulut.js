/* ==========================================================================
   ACADEX KIDS · sunucu bağlantısı (kids/assets/kids-bulut.js), 10.11.2026
   Okulları, sınıfları ve öğrencileri Acadex yönetim paneli üretir (Supabase).
   Bu dosya acadex.com.tr/kids'in o kayıtlara bağlandığı tek yer:
     okulBul(kod) · giris(ogrenciId, [resim, resim]) · durum(anahtar) ·
     ilerlemeKoy(anahtar, veri) · cikis(anahtar) ·
     ogretmenGiris(kod, şifre) · ogretmenVeri(anahtar, baş, bit) · planKoy(...)
     14.11.2026: gunKoy · haftaKoy · setKaydet · setSil (kreşin günü) · yoneticiGiris · yoneticiVeri · yon (kreş
     yöneticisi) → supabase/migrations/20261114_kids_kres.sql
   Fonksiyonlar: supabase/migrations/20261110b_kids_giris.sql (anon çağrılır,
   yetki ve deneme sınırı sunucuda). Burada yalnız herkese açık (publishable)
   anahtar var; gizli anahtar asla bu dosyaya girmez.
   Örnek okul (ORNEK.kod) sunucuya hiç gitmez; tanıtım için tarayıcıda çalışır.
   W.KIDS_BULUT
   ========================================================================== */
(function (W) {
  'use strict';
  var URL = 'https://yrcdvcsowblzmkpbmkut.supabase.co', ANAHTAR = 'sb_publishable_W_DZnHPY-I51nioiWOTJmw_FCnyFjxm';
  var ORNEK_KOD = 'ORNEK-2026';
  var RENK = { minik: '#FFD23F', kasif: '#E5484D', yildiz: '#4AA8FF' };

  /* hata: {mesaj, tur} — tur: 'yok' (kod/öğrenci yok), 'lisans', 'kilit', 'oturum', 'ag' (bağlantı yok), 'sunucu' */
  function Hata(mesaj, tur) { this.message = mesaj; this.tur = tur; }
  /* 03.12.2026 TEST-26 (test ekibi kurumu): sunucu test kurumunda her girişte ve korumalı işlemde Acadex oturumunu
     (Supabase JWT + açık oturum + TEST-26 yetki listesi + profil sahipliği) denetler. Bu yüzden yalnız aşağıdaki dört
     çağrıya, bu tarayıcıda acadex.com.tr / Kids test girişiyle açılmış Supabase oturumunun erişim anahtarı eklenir.
     Gerçek okullarda sunucu bu başlığı yok sayar. Anahtar yalnız istek başlığına girer: adrese, günlüğe ya da yeni bir
     depoya yazılmaz; süresi geçmişse Supabase istemcisi (kids-test.js yükler) kendi deposunda yeniler. */
  var EKIP_FN = { kids_okul_bul: 1, kids_giris: 1, kids_durum: 1, kids_ilerleme_koy: 1,
    /* TEST-26 05: kurum içi öğretmen ve kurum yöneticisi de bağlı Acadex hesabıyla denetlenir (gerçek okulda sunucu yok sayar) */
    kids_ogretmen_giris: 1, kids_ogretmen_veri: 1, kids_gun_koy: 1, kids_hafta_koy: 1, kids_plan_koy: 1, kids_set_kaydet: 1, kids_set_sil: 1, kids_sinif_oturum_kapat: 1,
    kids_yonetici_giris: 1, kids_yonetici_veri: 1 };
  var OTURUM_LS = 'sb-yrcdvcsowblzmkpbmkut-auth-token';
  function lsOturum() { try { var j = JSON.parse(W.localStorage.getItem(OTURUM_LS)), s = j && (j.currentSession || j); return s && s.access_token ? s : null; } catch (e) { return null; } }
  function taze(s) { return !!(s && s.access_token && Number(s.expires_at) * 1000 > Date.now() + 30000); }
  var beklendi = false;
  function bekle(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  async function ekipYetki(fn) {
    if (!EKIP_FN[fn] && !/^kids_yon_/.test(fn)) return null;
    var s = lsOturum(); if (!s) return null;
    if (taze(s)) return 'Bearer ' + s.access_token;
    /* süresi geçmiş: yenileme yalnız Supabase istemcisiyle (kendi deposuna yazar); istemci yükleniyorsa en çok 5 sn beklenir */
    if (!beklendi) { beklendi = true; for (var i = 0; i < 20 && !(W.supabaseClient && W.supabaseClient.auth); i++) await bekle(250); }   /* sayfa başına bir kez */
    if (!(W.supabaseClient && W.supabaseClient.auth)) return null;
    try { var r = await W.supabaseClient.auth.getSession(), t = r && r.data && r.data.session; return taze(t) ? 'Bearer ' + t.access_token : null; } catch (e) { return null; }
  }
  var t26 = false;   /* kids-app: açık profil TEST-26 mı (yalnız keepalive başlığı için; yetki sunucuda) */
  async function rpc(fn, args) {
    var r, bas = { 'apikey': ANAHTAR, 'content-type': 'application/json', 'accept': 'application/json' }, y = await ekipYetki(fn);
    if (y) bas.authorization = y;
    try {
      r = await W.fetch(URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: bas, body: JSON.stringify(args || {}) });
      /* R1: geçersiz/iptal/saat kaymalı Acadex anahtarı (401) gerçek okulu bozmasın: bir kez başlıksız (eski istekle aynı) */
      if (y && r.status === 401) { var yalin = { 'apikey': ANAHTAR, 'content-type': 'application/json', 'accept': 'application/json' }; r = await W.fetch(URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers: yalin, body: JSON.stringify(args || {}) }); }
    } catch (e) { throw new Hata('İnternet bağlantısı yok gibi. Bağlanınca yeniden dene.', 'ag'); }
    var j = null; try { j = await r.json(); } catch (e) { }
    if (!r.ok) {
      var ipucu = j && j.hint, m = (j && j.message) || 'Sunucu yanıt vermedi.';
      if (ipucu === 'yok' || ipucu === 'lisans' || ipucu === 'kilit' || ipucu === 'oturum') throw new Hata(m, ipucu);
      if (j && (j.code === 'PGRST202' || j.code === '42883')) throw new Hata('Acadex Kids sunucusu henüz kurulmadı.', 'sunucu');
      throw new Hata(m, 'sunucu');
    }
    return j;
  }
  /* sunucu okulunu uygulamanın beklediği biçime çevirir: ogr = [ad, hayvan, id] */
  function okulBicim(o) {
    return { kod: o.kod, ad: o.ad, tur: o.tur || null, test: !!o.test, bulut: true, siniflar: (o.siniflar || []).map(function (s) {
      return { id: s.id, ad: s.ad, bant: s.bant, renk: RENK[s.bant] || '#4AA8FF', ogr: (s.ogr || []).map(function (g) { return [g.ad, g.hayvan, g.id, g.ilerleme || null, g.renk == null ? null : g.renk]; }), plan: s.plan || {}, gunler: s.gunler || {}, hafta: s.hafta || {} };
    }) };
  }

  /* ilerleme yazımı: oyun sırasında sık değişir; 1,5 sn bekleyip son hâli gönderir, sayfa kapanırken hemen gönderir */
  var bekleyen = null, zaman = null;
  function gonder() {
    if (!bekleyen) return Promise.resolve(); var b = bekleyen; bekleyen = null; clearTimeout(zaman);
    return rpc('kids_ilerleme_koy', { p_token: b.t, p_veri: b.v }).catch(function (er) {
      /* R1: sunucu oturumu reddetti → kids-app (yalnız TEST-26 profilinde) açık sekmeyi kapatır; gerçek okulda davranış aynı */
      if (er && er.tur === 'oturum') { try { W.dispatchEvent(new W.CustomEvent('kids:oturum', { detail: { token: b.t } })); } catch (e) { } }
      if (!bekleyen) bekleyen = b;
    });
  }
  function ilerlemeKoy(token, veri) { bekleyen = { t: token, v: veri }; clearTimeout(zaman); zaman = setTimeout(gonder, 1500); }
  /* internet geri gelince bekleyen ilerlemeyi gönder (ana ekrandan çevrimdışı oynandıysa) */
  W.addEventListener('online', function () { gonder(); });
  W.addEventListener('pagehide', function () {
    if (!bekleyen) return;
    try { var s = lsOturum(), bas = { 'apikey': ANAHTAR, 'content-type': 'application/json' }; if (t26 && taze(s)) bas.authorization = 'Bearer ' + s.access_token;   /* TEST-26: sayfa kapanırken bekleme ve yeniden deneme yok; başlık yalnız TEST-26 profilinde (gerçek okulda istek eskisiyle aynı) */
      W.fetch(URL + '/rest/v1/rpc/kids_ilerleme_koy', { method: 'POST', keepalive: true, headers: bas, body: JSON.stringify({ p_token: bekleyen.t, p_veri: bekleyen.v }) }); bekleyen = null; } catch (e) { }
  });

  W.KIDS_BULUT = {
    ORNEK_KOD: ORNEK_KOD, RENK: RENK, Hata: Hata, rpc: rpc, okulBicim: okulBicim,
    /* TEST-26: bu tarayıcıda Acadex (Supabase) oturumu var mı — yalnız varlığı; çevrimdışı yedekte kullanılır */
    acadexOturum: function () { return !!lsOturum(); },
    t26: function (v) { t26 = !!v; },   /* R1: kids-app → panel() */
    /* 20261112c: kod taramasına karşı başarısız arama HATA FIRLATMAZ, {hata,mesaj} döner
       (fırlatsa deneme sayacı işlemle birlikte geri alınırdı) */
    okulBul: function (kod) { return rpc('kids_okul_bul', { p_kod: kod }).then(function (o) { if (o && o.hata) throw new Hata(o.mesaj || 'Bu kodu bulamadım.', o.hata === 'kilit' ? 'kilit' : 'yok'); return okulBicim(o); }); },
    giris: function (id, sifre) { return rpc('kids_giris', { p_ogrenci: id, p_sifre: sifre }); },
    durum: function (t) { return rpc('kids_durum', { p_token: t }); },
    ilerlemeKoy: ilerlemeKoy, ilerlemeGonder: gonder,
    cikis: function (t) { return gonder().then(function () { return rpc('kids_cikis', { p_token: t }); }).catch(function () { }); },
    /* 20261115: tanıtım sayfasından "Kreşim için teklif al" (yönetim paneli › Kids › İstekler) */
    teklif: function (p) { return rpc('kids_basvuru_yap', { p: p }); },
    ogretmenGiris: function (kod, sifre) { return rpc('kids_ogretmen_giris', { p_kod: kod, p_sifre: sifre }); },
    ogretmenVeri: function (t, bas, bit) { return rpc('kids_ogretmen_veri', { p_token: t, p_bas: bas, p_bit: bit }).then(function (v) { var o = okulBicim({ kod: v.okul.kod, ad: v.okul.ad, siniflar: v.siniflar }); o.bugun = v.bugun; o.setler = v.setler || []; o.ogretmen = v.ogretmen || null; return o; }); },
    /* 20261114: kreşin günü (konu + etkinlik + kelime seti), haftalık şablon, kelime setleri */
    gunKoy: function (t, sinif, gun, konu, set, etkinlik) { return rpc('kids_gun_koy', { p_token: t, p_sinif: sinif, p_gun: gun, p_konu: konu || '', p_set: set || null, p_etkinlik: etkinlik || '' }); },
    haftaKoy: function (t, sinif, n, konu, set, etkinlik) { return rpc('kids_hafta_koy', { p_token: t, p_sinif: sinif, p_hafta_gunu: n, p_konu: konu || '', p_set: set || null, p_etkinlik: etkinlik || '' }); },
    setKaydet: function (t, id, ad, kelimeler) { return rpc('kids_set_kaydet', { p_token: t, p_id: id || null, p_ad: ad, p_kelimeler: kelimeler }); },
    setSil: function (t, id) { return rpc('kids_set_sil', { p_token: t, p_id: id }); },
    /* 20261114: kreş yöneticisi (müdür) */
    yoneticiGiris: function (kod, sifre) { return rpc('kids_yonetici_giris', { p_kod: kod, p_sifre: sifre }); },
    yoneticiVeri: function (t) { return rpc('kids_yonetici_veri', { p_token: t }); },
    yon: function (fn, t, args) { var a = { p_token: t }; for (var k in args || {}) a[k] = args[k]; return rpc('kids_yon_' + fn, a); },
    planKoy: function (t, sinif, gun, konu) { return rpc('kids_plan_koy', { p_token: t, p_sinif: sinif, p_gun: gun, p_konu: konu }); },
    /* 20261112d: paylaşımlı tablette açık kalan çocuk oturumlarını kapatır (yalnız o sınıf) */
    sinifOturumKapat: function (t, sinif) { return rpc('kids_sinif_oturum_kapat', { p_token: t, p_sinif: sinif }); },
    ayar: function (url, anahtar) { URL = url; ANAHTAR = anahtar; }   /* yalnız test */
  };
})(window);
