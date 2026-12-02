/* ===================== ACADEX CAD · ACADIA ÇÖZÜM (4. aşama, 06.12.2026) =====================
   1) Proje sağlık taraması (YEREL, model yok): Inspector (C.dogrula) + yönetmelik ön kontrolü (C.yonetmelikDenetle) + anlatım
      kontrolleri → 0–100 puan, kategoriler, her maddede Göster / Düzelt (Inspector'ın önizlemeli düzeltmesi) / Acadia'ya sor.
   2) Önizlemeli düzeltme: bulut cevabındaki TİPLİ öneriler (kapi_genislik, pencere_genislik, duvar_kalinlik, mahal_ad, katman_tasi,
      bulgu) burada CAD işlemine çevrilir; C.dene (izin listesi + nesne denetimi + geçici kopya + yeniden doğrulama) ile tuvalde
      hayalet olarak gösterilir; öğrenci onaylarsa C.islem ile TEK ADIMDA geri alınabilir biçimde uygulanır. Yeni kritik bulgu
      oluşturan öneri engellenir.
   3) Adım rehberi (action:'rehber'): "kesiti nasıl çizerim?" → projeye özel adımlar; her adımın koşulu çizimde sınanır ve çizim
      değiştikçe kendiliğinden işaretlenir (KOSUL beyaz listesi; sunucu da süzer).
   4) Jüri provası (action:'juri_baslat' / 'juri_degerlendir'): 5 eksen sorusu; öğrenci sohbet kutusuna cevap yazar, her cevap 0–100
      puanlanır, sonunda eksen eksen özet. Not değildir; çalışma provasıdır.
   Ajan bağlantısı: ACADIA_AJAN.ic (oturum, istek, izin, hafıza, görüntü, göster) · ACADIA_AJAN.sonra → ACADIA_COZUM.sonra. */
(function () {
'use strict';
var C = window.CAD, U = window.CUI, K = window.CKOM, A = window.CAPP, Y = window.CACADIA, D = document, W = window;
var AJ = W.ACADIA_AJAN; if (!C || !U || !Y || !AJ || !AJ.ic) return;
var I = AJ.ic, G = C.G, X = U.esc;
var tr = function (s) { return String(s || '').toLocaleLowerCase('tr'); };
var sohbet = function () { return D.getElementById('cd-sohbet'); };
var balon = function (kim, html) { var l = sohbet(); if (!l) return null; var p = D.createElement('div'); p.className = 'cd-m ' + kim; p.innerHTML = html; l.appendChild(p); l.scrollTop = l.scrollHeight; return p; };
var pencereAc = function () { if (W.CACW && CACW.ac) CACW.ac(false); };
var SV_RENK = { kritik: '#E5484D', uyari: '#F5A524', bilgi: '#3B82F6' }, SV_AD = { kritik: 'Kritik', uyari: 'Uyarı', bilgi: 'Bilgi' };

/* ================= 1) PROJE SAĞLIK TARAMASI ================= */
var saglikTara = function () {
  var d = U.d, V = I.gorunur(d), L = [];
  var ins = []; try { ins = C.dogrula(d) || []; } catch (e) { ins = []; }
  ins.forEach(function (b, i) { L.push({ kat: 'Çizim', seviye: b.seviye, metin: b.baslik, ids: b.nesneler || [], konum: b.konum, bulgu: i, duzelt: !!(b.duzelt && b.duzelt.length) }); });
  var yon = []; try { yon = C.yonetmelikDenetle ? C.yonetmelikDenetle(d) : []; } catch (e) { yon = []; }
  yon.forEach(function (b) { if (/aykırılık bulunmadı/.test(b.metin)) return; L.push({ kat: 'Yönetmelik (taslak)', seviye: b.seviye, metin: b.metin, ids: b.ids || [], konum: b.konum }); });
  /* anlatım: ölçü, ölçek, yazı (yalnız belirgin eksikler) */
  var say = function (f) { return V.filter(f).length; };
  if (V.length > 8 && !say(function (v) { return v.tip === 'dim'; })) L.push({ kat: 'Anlatım', seviye: 'uyari', metin: 'Çizimde hiç ölçü yok; plan ölçüsüz okunamaz (DIMLIN ile aks ve toplam ölçüleri ver).', ids: [] });
  if (V.length > 8 && !say(function (v) { return (v.tip === 'text' || v.tip === 'mtext') && /1\s*[\/:]\s*\d+|ölçek/i.test(v.m || ''); }) && !(d.paftalar || []).length) L.push({ kat: 'Anlatım', seviye: 'bilgi', metin: 'Ölçek belirtilmemiş: paftaya ya da çizime ölçek yazısı ekle (ör. 1/100) ya da PAFTA ile çıktı düzeni kur.', ids: [] });
  if (V.length > 15 && !say(function (v) { return v.tip === 'text' || v.tip === 'mtext' || v.tip === 'mahal'; })) L.push({ kat: 'Anlatım', seviye: 'bilgi', metin: 'Çizimde açıklama yok: mahal adları ve kısa notlar okunurluğu artırır.', ids: [] });
  var n = { kritik: 0, uyari: 0, bilgi: 0 }; L.forEach(function (x) { n[x.seviye] = (n[x.seviye] || 0) + 1; });
  var puan = Math.max(0, Math.min(100, Math.round(100 - n.kritik * 12 - n.uyari * 5 - n.bilgi * 1)));
  L.sort(function (a, b) { var s = { kritik: 0, uyari: 1, bilgi: 2 }; return s[a.seviye] - s[b.seviye]; });
  return { puan: puan, sayi: n, liste: L, ins: ins, nesne: V.length };
};
var saglikKart = function () {
  pencereAc();
  var r = saglikTara(); A.bulgular = r.ins; A.kontrolEdildi = true; if (A.bulguCiz) try { A.bulguCiz(); } catch (e) { }
  var renk = r.puan >= 85 ? '#2E9E62' : r.puan >= 60 ? '#F5A524' : '#E5484D', C2 = 2 * Math.PI * 22;
  var kat = {}; r.liste.forEach(function (x) { (kat[x.kat] = kat[x.kat] || []).push(x); });
  var p = balon('a cd-ac-saglik', '<div class="sg-u"><span class="sg-h"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="22" class="z"/><circle cx="26" cy="26" r="22" class="d" style="stroke:' + renk + '" stroke-dasharray="' + C2.toFixed(1) + '" stroke-dashoffset="' + (C2 * (1 - r.puan / 100)).toFixed(1) + '"/></svg><b>' + r.puan + '</b></span><div><b>🩺 Proje sağlığı</b><small>' + r.sayi.kritik + ' kritik · ' + r.sayi.uyari + ' uyarı · ' + r.sayi.bilgi + ' bilgi · ' + r.nesne + ' nesne tarandı</small></div></div>' +
    (r.liste.length ? Object.keys(kat).map(function (k) { return '<h5>' + X(k) + ' <small>' + kat[k].length + '</small></h5><ul>' + kat[k].slice(0, 8).map(function (x) { var i = r.liste.indexOf(x); return '<li><i style="background:' + SV_RENK[x.seviye] + '" title="' + SV_AD[x.seviye] + '"></i><span>' + X(x.metin) + '</span><span class="sg-b">' + (x.ids.length || x.konum ? '<button type="button" data-sg="goster" data-i="' + i + '">Göster</button>' : '') + (x.duzelt ? '<button type="button" data-sg="duzelt" data-i="' + i + '">Düzelt</button>' : '') + '<button type="button" data-sg="sor" data-i="' + i + '">Sor</button></span></li>'; }).join('') + (kat[k].length > 8 ? '<li class="sg-fazla">+' + (kat[k].length - 8) + ' madde daha (AI Inspector sekmesinde)</li>' : '') + '</ul>'; }).join('')
      : '<p>Etkin kurallar bir sorun bulmadı. Bu, projenin mimari olarak doğru olduğu anlamına gelmez; jüri provasıyla tasarım tarafını da sına.</p>') +
    '<div class="cd-ac-tak">' + (r.liste.length && I.oturum() ? '<button type="button" data-sg="oncelik">Acadia önceliklendirsin</button>' : '') + '<button type="button" data-sg="yenile">Yeniden tara</button></div><p class="cd-not">Tarama yerel çalışır (çizimin cihazdan çıkmaz). Yönetmelik eşikleri taslaktır; güncel metinle doğrula.</p>');
  if (!p) return;
  p.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sg]'); if (!b) return; var t = b.getAttribute('data-sg'), x = r.liste[+b.getAttribute('data-i')];
    if (t === 'yenile') { saglikKart(); return; }
    if (t === 'oncelik') { var oz = r.liste.slice(0, 10).map(function (y) { return '[' + SV_AD[y.seviye] + '] ' + y.metin; }).join('; '); Y.gonder('Proje sağlık taramamı yorumla ve neyi önce düzeltmem gerektiğini sırala: ' + oz.slice(0, 600)); return; }
    if (!x) return;
    if (t === 'goster') { U.vurgu = x.ids; U.isaret = x.konum || null; if (x.ids.length) I.goster(x.ids); else if (x.konum) { var w = C.cmBirim(U.d, 400); U.yakinlas([x.konum[0] - w, x.konum[1] - w, x.konum[0] + w, x.konum[1] + w]); } }
    else if (t === 'duzelt') { A.bulgular = r.ins; A.kontrolEdildi = true; if (A.sekmeAc) A.sekmeAc('denetle'); A.bulguSec(x.bulgu); K.logCb('Düzeltme önizlemesi AI Inspector sekmesinde: önce/sonra görünümünü incele, onaylarsan uygula (Ctrl+Z ile geri alınır).', 'bilgi'); }
    else if (t === 'sor') { if (x.ids.length) { U.sec = x.ids.slice(0, 8); if (A.secimDegisti) A.secimDegisti(); } Y.gonder('Bu sorunu açıkla ve nasıl düzelteceğimi söyle: ' + x.metin); }
  });
};

/* ================= 2) ÖNİZLEMELİ DÜZELTME ================= */
var cm = function (v) { return C.cmBirim(U.d, v); };
var opsKur = function (z) {
  var d = U.d;
  switch (z.tur) {
    case 'kapi_genislik': case 'pencere_genislik': return [{ op: 'guncelle', id: z.id, alan: { gen: cm(z.cm) } }];
    case 'duvar_kalinlik': return [{ op: 'guncelle', id: z.id, alan: { t: cm(z.cm) } }];
    case 'mahal_ad': return [{ op: 'guncelle', id: z.id, alan: { ad: String(z.ad).slice(0, 40) } }];
    case 'katman_tasi': return (C.katman(d, z.katman) ? [] : [{ op: 'katmanEkle', ad: z.katman }]).concat([{ op: 'katman', ids: z.ids, katman: z.katman }]);
    case 'bulgu': { var B = C.dogrula(d) || [], b = B.filter(function (x) { return x.kural === z.kural && (x.nesneler || []).indexOf(z.id) >= 0 && x.duzelt && x.duzelt.length; })[0]; return b ? b.duzelt[0].ops : null; }
  }
  return null;
};
var bekleyen = null;   /* { z, ops, r, kart } */
var hayaletKur = function (r, ops) {
  var d = U.d, dokun = {}; ops.forEach(function (o) { (Array.isArray(o.ids) ? o.ids : o.id ? [o.id] : []).forEach(function (id) { dokun[id] = 1; }); });
  (r.yeni || []).forEach(function (id) { dokun[id] = 1; });
  U.hayalet = { sil: d.v.filter(function (v) { return dokun[v.id]; }), yeni: r.d.v.filter(function (v) { return dokun[v.id]; }) };
};
var onizle = function (z, kart) {
  vazgec();
  var ops = opsKur(z), sonuc = kart.querySelector('.dz-s');
  if (!ops) { sonuc.innerHTML = '<p class="dz-red">Bu öneri artık uygulanamıyor (bulgu çözülmüş ya da nesne değişmiş olabilir).</p>'; return; }
  var r = C.dene(U.d, ops);
  if (!r.ok) { sonuc.innerHTML = '<p class="dz-red"><b>Güvenlik denetiminden geçmedi; uygulanmadı.</b><br>' + X(r.hata.slice(0, 3).join(' · ')) + '</p>'; return; }
  var kritik = r.yeniBulgu.some(function (x) { return x.seviye === 'kritik'; }), azalan = r.once.length - r.sonra.length;
  /* yönetmelik ön kontrolü farkı (taslak eşikler): uyarı/aykırılık sayısı önce → sonra */
  var yonSay = function (dd) { try { return (C.yonetmelikDenetle(dd) || []).filter(function (x) { return x.seviye !== 'bilgi'; }).length; } catch (e) { return 0; } };
  var y0 = yonSay(U.d), y1 = yonSay(r.d);
  hayaletKur(r, ops); bekleyen = { z: z, ops: ops, r: r, kart: kart }; U.ciz();
  var ids = ops.reduce(function (a, o) { return a.concat(Array.isArray(o.ids) ? o.ids : o.id ? [o.id] : []); }, []); if (ids.length) I.goster(ids);
  sonuc.innerHTML = '<ul class="dz-etki"><li>Tuvalde kırmızı: şimdiki hâl · yeşil: düzeltme sonrası</li><li>' + (azalan > 0 ? '✓ ' + azalan + ' çizim bulgusu azalıyor' : azalan < 0 ? '⚠ ' + (-azalan) + ' çizim bulgusu artıyor' : 'Çizim bulgusu sayısı değişmiyor') + '</li>' +
    (y0 !== y1 ? '<li' + (y1 > y0 ? ' class="kotu"' : '') + '>' + (y1 < y0 ? '✓ Yönetmelik ön kontrolünde ' + (y0 - y1) + ' uyarı çözülüyor' : '⚠ Yönetmelik ön kontrolünde ' + (y1 - y0) + ' yeni uyarı') + ' (taslak eşikler)</li>' : '') +
    (r.yeniBulgu.length ? '<li class="kotu">⚠ Yeni bulgu: ' + X(r.yeniBulgu.slice(0, 2).map(function (x) { return x.baslik; }).join('; ')) + '</li>' : '<li>✓ Yeni bulgu oluşmuyor</li>') + '<li>İzinli komut ve nesne denetimi geçti</li></ul>' +
    '<div class="cd-ac-tak"><button type="button" data-dz="uygula"' + (kritik ? ' disabled title="Yeni kritik bulgu oluşturduğu için engellendi"' : '') + '>' + (kritik ? 'Engellendi' : 'Onayla ve uygula') + '</button><button type="button" data-dz="vazgec">Vazgeç</button></div>';
};
var uygula = function () {
  var b = bekleyen; if (!b) return;
  var h = C.denetle(U.d, b.ops); if (h.length) { K.logCb('Uygulama reddedildi: ' + h[0], 'hata'); vazgec(); return; }
  C.islem(U.d, 'Acadia düzeltmesi: ' + b.z.baslik, function (dd) { C.uygula(dd, b.ops); });
  var kayit = { t: Date.now(), bulgu: 'Acadia önerisi', kural: b.z.tur, duzeltme: b.z.baslik, risk: 'dusuk', ops: b.ops.map(function (x) { return x.op; }) };
  if (A.cozulen) { A.cozulen.push(kayit); var pr = C.projeAktif(); if (pr) pr.cozulen = A.cozulen; }
  U.hayalet = null; bekleyen = null;
  if (A.kontrolEdildi) A.bulgular = C.dogrula(U.d);
  if (A.otoKaydet) A.otoKaydet(); if (A.yenile) A.yenile(); if (A.bulguCiz) A.bulguCiz(); U.ciz();
  b.kart.querySelector('.dz-s').innerHTML = '<p class="dz-ok">✓ Uygulandı. Tek adımda geri alabilirsin (Ctrl+Z).</p>';
  K.logCb('Acadia düzeltmesi uygulandı: ' + b.z.baslik + '. Ctrl+Z ile geri alınır.', 'ok');
};
var vazgec = function () { if (bekleyen) { U.hayalet = null; var k = bekleyen.kart.querySelector('.dz-s'); if (k && /data-dz="uygula"/.test(k.innerHTML)) k.innerHTML = ''; bekleyen = null; U.ciz(); } };
var DZ_AD = { kapi_genislik: 'Kapı genişliği', pencere_genislik: 'Pencere genişliği', duvar_kalinlik: 'Duvar kalınlığı', mahal_ad: 'Mahal adı', katman_tasi: 'Katman', bulgu: 'Inspector düzeltmesi' };
var sonra = function (el, r) {
  if (!el || !r) return;
  ogrenmeSonra(el, r);   /* 5. aşama: önbellek etiketi + 👍/👎 */
  if (!Array.isArray(r.duzeltmeler) || !r.duzeltmeler.length) return;
  var w = D.createElement('div'); w.className = 'cd-ac-duz';
  w.innerHTML = '<b>Önerilen düzeltmeler</b>' + r.duzeltmeler.map(function (z, i) { return '<div class="dz" data-dzi="' + i + '"><div class="dz-u"><span>' + X(DZ_AD[z.tur] || z.tur) + '</span><b>' + X(z.baslik) + '</b>' + (z.cm ? '<em>' + X(String(z.cm).replace('.', ',')) + ' cm</em>' : '') + '<button type="button" data-dz="onizle">Önizle</button></div><div class="dz-s"></div></div>'; }).join('') + '<p class="cd-not">Hiçbir şey sen onaylamadan değişmez; her düzeltme tek adımda geri alınır.</p>';
  w.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dz]'); if (!b) return; var kart = b.closest('.dz'), z = r.duzeltmeler[+kart.getAttribute('data-dzi')], t = b.getAttribute('data-dz');
    if (t === 'onizle') onizle(z, kart); else if (t === 'uygula') uygula(); else if (t === 'vazgec') vazgec();
  });
  el.appendChild(w);
};
D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && bekleyen) vazgec(); });

/* ================= 3) ADIM REHBERİ ================= */
var RH_A = 'acadex.cad.acadia.rehber';
var rehber = null;   /* { pid, baslik, adimlar[], tamam{}, kart } */
var kosulSina = function (k) {
  var d = U.d, V = I.gorunur(d);
  switch (k.tur) {
    case 'nesne_var': return V.filter(function (v) { return v.tip === k.tip; }).length >= (k.en_az || 1);
    case 'katman_var': return d.katman.some(function (x) { return tr(x.ad) === tr(k.ad); });
    case 'mahal_var': return V.filter(function (v) { return v.tip === 'mahal' && (!k.ad || tr(v.ad).indexOf(tr(k.ad)) >= 0); }).length >= (k.en_az || 1);
    case 'olcu_var': return V.filter(function (v) { return v.tip === 'dim'; }).length >= (k.en_az || 1);
    case 'yazi_var': return V.some(function (v) { return (v.tip === 'text' || v.tip === 'mtext') && tr(v.m).indexOf(tr(k.metin)) >= 0; });
  }
  return null;   /* manuel */
};
var rehberKaydet = function () { if (!rehber) return; try { localStorage.setItem(RH_A, JSON.stringify({ pid: rehber.pid, baslik: rehber.baslik, adimlar: rehber.adimlar, tamam: rehber.tamam })); } catch (e) { } };
var rehberCiz = function () {
  if (!rehber || !rehber.kart || !rehber.kart.isConnected) return;
  var ilk = -1;
  rehber.adimlar.forEach(function (a, i) { var s = kosulSina(a.kosul); if (s === true) rehber.tamam[i] = true; if (ilk < 0 && !rehber.tamam[i]) ilk = i; });
  var n = rehber.adimlar.filter(function (a, i) { return rehber.tamam[i]; }).length;
  rehber.kart.innerHTML = '<div class="rh-u"><b>🧭 ' + X(rehber.baslik) + '</b><small>' + n + ' / ' + rehber.adimlar.length + '</small></div><i class="rh-c" style="--p:' + Math.round(n / rehber.adimlar.length * 100) + '%"></i><ol>' + rehber.adimlar.map(function (a, i) {
    var ok = !!rehber.tamam[i], man = a.kosul.tur === 'manuel';
    return '<li class="' + (ok ? 'ok' : i === ilk ? 'simdi' : '') + '"><span>' + X(a.metin) + '</span><span class="rh-b">' + (a.komut && K.TANIM[a.komut] && !ok ? '<button type="button" data-rh="komut" data-i="' + i + '">' + X(a.komut) + '</button>' : '') + (man && !ok ? '<button type="button" data-rh="tamam" data-i="' + i + '">Yaptım</button>' : '') + (ok ? '<em>✓</em>' : man ? '' : '<em class="bek">otomatik sınanır</em>') + '</span></li>';
  }).join('') + '</ol>' + (n === rehber.adimlar.length ? '<p class="rh-bitti">🎉 Bütün adımlar tamam. İstersen “projemi tara” ile kontrol et.</p>' : '') + '<div class="cd-ac-tak"><button type="button" data-rh="kapat">Rehberi kapat</button></div>';
  rehberKaydet();
};
var rehberGoster = function (rh) {
  pencereAc();
  rehber = { pid: C.depo && C.depo.aktif, baslik: rh.baslik, adimlar: rh.adimlar, tamam: rh.tamam || {}, kart: null };
  var p = balon('a cd-ac-rehber', ''); if (!p) return; rehber.kart = p;
  p.addEventListener('click', function (e) {
    var b = e.target.closest('[data-rh]'); if (!b || !rehber) return; var t = b.getAttribute('data-rh'), a = rehber.adimlar[+b.getAttribute('data-i')];
    if (t === 'komut' && a) { K.basla(a.komut); var g = D.getElementById('cd-girdi'); if (g) g.focus(); }
    else if (t === 'tamam') { rehber.tamam[+b.getAttribute('data-i')] = true; rehberCiz(); }
    else if (t === 'kapat') { rehber = null; try { localStorage.removeItem(RH_A); } catch (er) { } p.querySelector('.cd-ac-tak').innerHTML = '<span class="cd-not">Rehber kapatıldı.</span>'; }
  });
  rehberCiz();
};
var rehberIste = function (soru) {
  var dus = balon('a yaziyor', '<span class="cd-dus"><i></i><i></i><i></i></span> Acadia bu projeye özel adımları hazırlıyor…');
  I.hafizaYukle(function (h) {
    var proje = null; try { proje = AJ.projeModeli(); } catch (e) { proje = null; }
    I.istek({ action: 'rehber', soru: soru, proje: proje, hafiza: h ? { kunye: h.kunye, ozet: h.ozet } : null }, function (x) {
      if (dus) dus.remove();
      if (!x.ok || !x.j || x.j.tur !== 'rehber') { balon('a', X((x.j && x.j.error) || 'Rehber şu an hazırlanamadı.') + ' Soruyu yeniden sorarsan genel cevap verebilirim.'); return; }
      rehberGoster(x.j);
    });
  });
};
var rehberSorusu = function (t) { return /nasıl (çiz|yap|oluştur|hazırla|kur|yerleştir)\w*|adım adım|rehber(lik)? (et|ol)|bana (göster|öğret)/.test(tr(t)); };
/* çizim değişince rehberi yeniden sına */
var dg0 = C.degisti; C.degisti = function () { var r = dg0 ? dg0.apply(this, arguments) : undefined; if (rehber) setTimeout(rehberCiz, 0); return r; };
var ga0 = A.geriAl; if (ga0) A.geriAl = function () { var r = ga0.apply(this, arguments); if (rehber) setTimeout(rehberCiz, 0); return r; };

/* ================= 4) JÜRİ PROVASI ================= */
var juri = null;   /* { sorular[], i, puanlar[], aktif } */
var EKSEN_AD = { kavram: 'Kavram', fonksiyon: 'Fonksiyon', 'strüktür': 'Strüktür', 'bağlam': 'Bağlam', 'yönetmelik': 'Yönetmelik' };
var juriSoru = function () {
  var s = juri.sorular[juri.i];
  balon('a cd-ac-juri', '<span class="jr-e">🎓 Jüri · ' + (juri.i + 1) + ' / ' + juri.sorular.length + ' · ' + X(EKSEN_AD[s.eksen] || s.eksen) + '</span><p class="jr-s">' + X(s.soru) + '</p><p class="cd-not">Cevabını aşağıdaki kutuya yaz. <button type="button" class="jr-bitir" data-jr="bitir">Provayı bitir</button></p>');
  var i = D.getElementById('cd-sor'); if (i) { i.placeholder = 'Jüriye cevabın…'; setTimeout(function () { i.focus(); }, 30); }
};
var juriBitir = function (erken) {
  if (!juri) return; var j = juri; juri = null;
  var i = D.getElementById('cd-sor'); if (i) i.placeholder = 'Acadia\'ya yaz…';
  if (!j.puanlar.length) { balon('a', 'Jüri provası bitti. İstediğin zaman “Jüri provası” ile yeniden başlayabilirsin.'); return; }
  var ort = Math.round(j.puanlar.reduce(function (s, p) { return s + p.puan; }, 0) / j.puanlar.length), zayif = j.puanlar.slice().sort(function (a, b) { return a.puan - b.puan; })[0];
  balon('a cd-ac-juri son', '<span class="jr-e">🎓 Jüri provası özeti' + (erken ? ' (erken bitti)' : '') + '</span><div class="jr-ort"><b>' + ort + '</b><small>/ 100 ortalama</small></div><ul class="jr-l">' + j.puanlar.map(function (p) { return '<li><span>' + X(EKSEN_AD[p.eksen] || p.eksen) + '</span><i style="--p:' + p.puan + '%"></i><b>' + p.puan + '</b></li>'; }).join('') + '</ul><p><b>En çok çalışman gereken eksen: ' + X(EKSEN_AD[zayif.eksen] || zayif.eksen) + '.</b> ' + X(zayif.gelistir) + '</p><p class="cd-not">Bu bir çalışma provasıdır, not değildir.</p><div class="cd-ac-tak"><button type="button" data-jr="tekrar">Yeni prova</button></div>');
  try { var em = {}; j.puanlar.forEach(function (p) { em[p.eksen] = p.puan; }); localStorage.setItem(JURI_A, JSON.stringify({ t: Date.now(), ort: ort, zayif: EKSEN_AD[zayif.eksen] || zayif.eksen, eksen: em })); } catch (e) { }
  profilSenkron();
  I.hafizaEkle('Jüri provası yaptım.', 'Jüri provası: ortalama ' + ort + '/100; en zayıf eksen ' + (EKSEN_AD[zayif.eksen] || zayif.eksen) + ' — ' + zayif.gelistir);
};
var juriCevap = function (t) {
  var s = juri.sorular[juri.i], proje = null; try { proje = AJ.projeModeli(); } catch (e) { proje = null; }
  balon('o', X(t));
  var dus = balon('a yaziyor', '<span class="cd-dus"><i></i><i></i><i></i></span> Jüri değerlendiriyor…');
  I.istek({ action: 'juri_degerlendir', soru: s.soru, eksen: s.eksen, cevap: t, proje: proje }, function (x) {
    if (dus) dus.remove(); if (!juri) return;
    if (!x.ok || !x.j || x.j.tur !== 'juri_puan') { balon('a', X((x.j && x.j.error) || 'Değerlendirilemedi.') + ' Cevabını biraz daha açarak yeniden yazar mısın?'); return; }
    var p = x.j; juri.puanlar.push({ eksen: s.eksen, puan: p.puan, gelistir: p.gelistir });
    var renk = p.puan >= 75 ? '#2E9E62' : p.puan >= 50 ? '#F5A524' : '#E5484D';
    balon('a cd-ac-juri puan', '<span class="jr-p" style="background:' + renk + '">' + p.puan + '</span><p><b>Güçlü:</b> ' + X(p.guclu) + '</p><p><b>Geliştir:</b> ' + X(p.gelistir) + '</p>' + (p.ornek ? '<details><summary>Daha güçlü bir cevap nasıl başlardı?</summary><p>' + X(p.ornek) + '</p></details>' : ''));
    juri.i++; if (juri.i >= juri.sorular.length) juriBitir(false); else juriSoru();
  });
};
var juriBaslat = function () {
  pencereAc();
  if (!I.oturum()) { balon('a', 'Jüri provası için Acadex hesabınla giriş yapmalısın.'); return; }
  var basla = function () {
    var dus = balon('a yaziyor', '<span class="cd-dus"><i></i><i></i><i></i></span> Jüri projeni inceliyor…');
    I.hafizaYukle(function (h) {
      var proje = null, gorsel = null; try { proje = AJ.projeModeli(); } catch (e) { proje = null; } try { gorsel = I.goruntuAl(); } catch (e) { gorsel = null; }
      I.istek({ action: 'juri_baslat', proje: proje, hafiza: h ? { kunye: h.kunye, ozet: h.ozet } : null, gorsel: gorsel }, function (x) {
        if (dus) dus.remove();
        if (!x.ok || !x.j || x.j.tur !== 'juri' || !x.j.sorular || !x.j.sorular.length) { balon('a', X((x.j && x.j.error) || 'Jüri şu an toplanamadı.')); return; }
        juri = { sorular: x.j.sorular, i: 0, puanlar: [], aktif: true };
        balon('a', '🎓 <b>Jüri provası başlıyor.</b> ' + juri.sorular.length + ' soru soracağım: kavram, fonksiyon, strüktür, bağlam ve yönetmelik. Gerçek jürideki gibi kısa ama gerekçeli cevap ver.');
        juriSoru();
      });
    });
  };
  if (!I.izinVar()) I.izinSor(function (ok) { if (ok) basla(); else balon('a', 'Jüri projeni görmeden soru soramaz; istediğinde yeniden başlatabilirsin.'); }); else basla();
};
D.addEventListener('click', function (e) { var b = e.target.closest('#cd-sohbet [data-jr]'); if (!b) return; var t = b.getAttribute('data-jr'); if (t === 'bitir') juriBitir(true); else if (t === 'tekrar') juriBaslat(); });

/* ================= 5) ÖĞRENME: geri bildirim, kişisel profil, anonim istatistik ================= */
var sbc = function () { return typeof supabaseClient !== 'undefined' ? supabaseClient : null; };
var JURI_A = 'acadex.cad.acadia.juri', PAYLAS_A = 'acadex.cad.acadia.paylas';
var atla = false;   /* bir sonraki soruda önbelleği atla (beğenilmeyen önbellek cevabından sonra) */
var ogrenmeSonra = function (el, r) {
  if (r.onbellek && r.onbellek.benzerlik) {
    var kay = el.querySelector('.cd-ac-kay.bulut'); if (kay) { kay.textContent = 'Acadia · hafızadan'; kay.title = 'Daha önce doğrulanmış benzer bir sorunun cevabı (%' + r.onbellek.benzerlik + ' benzer). Model çağrılmadı, hakkından düşmedi.'; }
    var n = D.createElement('p'); n.className = 'cd-not'; n.textContent = '♻ Benzer bir soruya verilmiş, doğrulanmış cevap (%' + r.onbellek.benzerlik + ' benzer). İşine yaramadıysa 👎 de; yeniden düşünürüm.'; el.appendChild(n);
  }
  if (!r.iz_id || !sbc()) return;
  var w = D.createElement('div'); w.className = 'cd-ac-oy';
  w.innerHTML = '<span>Bu cevap işine yaradı mı?</span><button type="button" data-oy="1" aria-label="Evet, işime yaradı">👍</button><button type="button" data-oy="-1" aria-label="Hayır, yaramadı">👎</button>';
  w.addEventListener('click', function (e) {
    var b = e.target.closest('[data-oy]'); if (!b) return; var dg = +b.getAttribute('data-oy');
    [].forEach.call(w.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b); });
    sbc().rpc('acadia_oy_ver', { p_iz: r.iz_id, p_deger: dg }).then(function (x) {
      var s = w.querySelector('span'); if (x.error || !(x.data && x.data.ok)) { s.textContent = 'Geri bildirim kaydedilemedi.'; return; }
      s.textContent = dg > 0 ? 'Teşekkürler; benzer sorularda bunu hatırlayacağım.' : 'Teşekkürler; bu cevabı bir daha benzer sorularda önermeyeceğim.';
      /* önbellek cevabı beğenilmediyse: aynı soruyu önbelleği atlayarak modele sor */
      if (dg < 0 && r.onbellek && r.soru && !w.querySelector('[data-yeniden]')) {
        var y = D.createElement('button'); y.type = 'button'; y.setAttribute('data-yeniden', '1'); y.textContent = 'Yeniden düşün'; y.style.marginLeft = '6px';
        /* doğrudan bulut yolu: Y.gonder yerel bilgiyle yeniden cevaplayıp modele hiç gitmeyebilirdi */
        y.onclick = function () { y.remove(); var hb = Y.hibrit; if (!hb || !hb.bulutCevap) return; atla = true; hb.mesaj('o', X(r.soru) + ' <small>(yeniden düşün)</small>'); hb.bulutCevap(r.soru, [], true); }; w.appendChild(y);
      }
    });
  });
  el.appendChild(w);
};
/* kişisel hata profili: Inspector kural sayıları (C.depo.ogrenme.hata, kontrol başına artar) + son jüri provası */
var profilOzet = function () {
  var h = (C.depo && C.depo.ogrenme && C.depo.ogrenme.hata) || {}, k = Object.keys(h).filter(function (x) { return h[x] > 0; }).sort(function (a, b) { return h[b] - h[a]; }).slice(0, 5);
  var j = null; try { j = JSON.parse(localStorage.getItem(JURI_A) || 'null'); } catch (e) { j = null; }
  if (!k.length && !j) return null;
  return { sik_hatalar: k.map(function (x) { return { kural: x, ad: (C.KURAL && C.KURAL[x] && C.KURAL[x].ad) || x, sayi: h[x] }; }), juri: j ? { ortalama: j.ort, zayif: j.zayif, eksenler: j.eksen } : null };
};
var profilZ = 0;
var profilSenkron = function () {
  clearTimeout(profilZ); profilZ = setTimeout(function () {
    var s = sbc(), o = I.oturum(); if (!s || !o || o.misafir || !I.izinVar()) return;
    var h = (C.depo && C.depo.ogrenme && C.depo.ogrenme.hata) || {}, j = null; try { j = JSON.parse(localStorage.getItem(JURI_A) || 'null'); } catch (e) { j = null; }
    var temiz = {}; Object.keys(h).slice(0, 60).forEach(function (k) { if (/^[a-zA-Z0-9_]{2,40}$/.test(k) && typeof h[k] === 'number') temiz[k] = Math.min(100000, h[k]); });
    s.from('acadia_profil').upsert({ hata: temiz, juri: j ? { ort: j.ort, zayif: j.zayif, eksen: j.eksen, t: j.t } : {}, paylas: paylasVar() }, { onConflict: 'user_id' }).then(function (x) { if (x.error && W.console) console.warn('[acadia profil]', x.error.message); });
  }, 1500);
};
var paylasVar = function () { try { return localStorage.getItem(PAYLAS_A) === '1'; } catch (e) { return false; } };
var istatistik = null;
var istatistikAl = function (cb) {
  if (istatistik) { cb(istatistik); return; }
  try { var c = JSON.parse(sessionStorage.getItem('acadex.cad.acadia.ist') || 'null'); if (c && Date.now() - c.t < 36e5) { istatistik = c.v; cb(istatistik); return; } } catch (e) { }
  var s = sbc(); if (!s || !I.oturum()) { cb(null); return; }
  s.rpc('acadia_istatistik').then(function (x) { istatistik = x.error ? null : x.data; try { sessionStorage.setItem('acadex.cad.acadia.ist', JSON.stringify({ t: Date.now(), v: istatistik })); } catch (e) { } cb(istatistik); }, function () { cb(null); });
};
var profilKart = function () {
  pencereAc();
  var p = profilOzet(), acik = Y.acikla || function () { return null; };
  var kart = balon('a cd-ac-profil', '<b>👤 Kişisel hata profilin</b><p class="cd-not">Çizim kontrollerinde en sık karşılaşılan hatalar ve son jüri provan. Acadia ipuçlarını buna göre kişiselleştirir (yalnız çizim izni verdiysen).</p>' +
    (p && p.sik_hatalar.length ? '<ol>' + p.sik_hatalar.map(function (x) { var a = acik({ kural: x.kural }); return '<li><b>' + X(x.ad) + '</b> <small>' + x.sayi + ' kez</small><span class="pf-g" data-kural="' + X(x.kural) + '"></span>' + (a ? '<p>' + X(a.onle) + '</p>' : '') + '</li>'; }).join('') + '</ol>' : '<p>Henüz kayıtlı tekrar eden hata yok. “Çizimimi kontrol et” ya da “projemi tara” kullandıkça profil oluşur.</p>') +
    (p && p.juri ? '<p><b>Son jüri provası:</b> ortalama ' + p.juri.ortalama + '/100, en zayıf eksen <b>' + X(p.juri.zayif) + '</b>.</p>' : '') +
    '<label class="pf-p"><input type="checkbox" data-pf="paylas"' + (paylasVar() ? ' checked' : '') + '> Anonim istatistiğe katıl <small>(yalnız hata kuralı sayıları; adın, çizimin ve sohbetin gitmez; en az 20 kişilik toplamlar gösterilir)</small></label><p class="pf-s cd-not"></p>');
  if (!kart) return;
  kart.querySelector('[data-pf="paylas"]').addEventListener('change', function () { try { localStorage.setItem(PAYLAS_A, this.checked ? '1' : '0'); } catch (e) { } profilSenkron(); K.logCb('Anonim istatistik katılımı ' + (this.checked ? 'açıldı.' : 'kapatıldı.'), 'bilgi'); });
  istatistikAl(function (s) {
    if (!s || !kart.isConnected) return; var m = {}; (s.hata || []).forEach(function (x) { m[x.kural] = x.oran; });
    [].forEach.call(kart.querySelectorAll('.pf-g'), function (g) { var o = m[g.getAttribute('data-kural')]; if (o != null) g.textContent = ' · öğrencilerin %' + o + '\'inde de görülüyor'; });
    var y = s.son30 || {}, top = (y.bulut || 0) + (y.onbellek || 0);
    if (top) kart.querySelector('.pf-s').textContent = 'Son 30 günde Acadia sorularının %' + Math.round(100 * (y.onbellek || 0) / top) + '\'i doğrulanmış önbellekten, modelsiz cevaplandı.';
  });
};
/* kontrol sonrası profil senkronu; jüri özeti kaydı */
var kontrol0 = A.kontrol; if (kontrol0) A.kontrol = function () { var r = kontrol0.apply(this, arguments); profilSenkron(); return r; };

/* ================= yönlendirme: jüri cevabı, rehber, tara ================= */
var g0 = Y.gonder;
Y.gonder = function (t) {
  var s = String(t || '').trim(); if (!s) return g0.apply(Y, arguments);
  if (juri && juri.aktif && !Y.bekleyen) { juriCevap(s); return; }
  var low = tr(s);
  if (/^(projemi |çizimimi )?(tara|sağlık|saglik)( taraması)?$|projemi tara|proje sağlığı|sağlık taraması/.test(low)) { balon('o', X(s)); saglikKart(); return; }
  if (/jüri provası|jüri gibi sor|beni jüriye|jüriye hazırla/.test(low)) { balon('o', X(s)); juriBaslat(); return; }
  var o = I.oturum();
  if (o && !o.misafir && I.izinVar() && rehberSorusu(s) && !Y.bekleyen) { balon('o', X(s)); rehberIste(s); return; }
  return g0.apply(Y, arguments);
};
var oz0 = K.ozel;
K.ozel = function (t) {
  var u = tr(t).replace(/[^a-zçğıöşü]/g, '');
  if (u === 'saglik' || u === 'sağlık' || u === 'tara') { saglikKart(); return true; }
  if (u === 'juri' || u === 'jüri') { juriBaslat(); return true; }
  if (u === 'profil' || u === 'hataprofili') { profilKart(); return true; }
  if (u === 'rehber') { try { var o = JSON.parse(localStorage.getItem(RH_A) || 'null'); if (o && o.pid === (C.depo && C.depo.aktif)) rehberGoster(o); else K.logCb('Bu proje için kayıtlı rehber yok. Acadia\'ya “… nasıl çizilir?” diye sor.', 'bilgi'); } catch (e) { } return true; }
  return oz0 ? oz0.apply(this, arguments) : false;
};

/* stil */
var css = D.createElement('style');
css.textContent = [
  '.cd-ac-saglik .sg-u{display:flex;gap:12px;align-items:center;margin-bottom:6px}.cd-ac-saglik .sg-h{position:relative;width:52px;height:52px;flex:none}.cd-ac-saglik .sg-h svg{width:52px;height:52px;transform:rotate(-90deg)}',
  '.cd-ac-saglik circle{fill:none;stroke-width:6}.cd-ac-saglik .z{stroke:rgba(127,127,127,.2)}.cd-ac-saglik .d{stroke-linecap:round}.cd-ac-saglik .sg-h b{position:absolute;inset:0;display:grid;place-items:center;font:800 15px "JetBrains Mono",monospace}',
  '.cd-ac-saglik .sg-u small{display:block;opacity:.75;font-size:12px}.cd-ac-saglik h5{margin:10px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;opacity:.75}',
  '.cd-ac-saglik ul{list-style:none;margin:0;padding:0;display:grid;gap:4px}.cd-ac-saglik li{display:grid;grid-template-columns:9px 1fr auto;gap:8px;align-items:start;font-size:12.5px}.cd-ac-saglik li>i{width:9px;height:9px;border-radius:50%;margin-top:4px}',
  '.cd-ac-saglik .sg-b{display:flex;gap:4px}.cd-ac-saglik .sg-b button,.cd-ac-duz button,.cd-ac-rehber button{border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;border-radius:6px;padding:2px 7px;font:600 11.5px "Instrument Sans",sans-serif;cursor:pointer}',
  '.cd-ac-saglik .sg-fazla{display:block;opacity:.7}',
  '.cd-ac-duz{margin-top:10px;padding-top:8px;border-top:1px dashed rgba(127,127,127,.35)}.cd-ac-duz .dz{margin-top:6px;padding:7px 9px;border-radius:9px;background:rgba(127,127,127,.08)}',
  '.cd-ac-duz .dz-u{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12.5px}.cd-ac-duz .dz-u span{font-size:11px;opacity:.7}.cd-ac-duz .dz-u em{font:700 12px "JetBrains Mono",monospace;font-style:normal}.cd-ac-duz .dz-u button{margin-left:auto}',
  '.cd-ac-duz .dz-etki{margin:6px 0;padding-left:16px;font-size:12px}.cd-ac-duz .kotu,.dz-red{color:#C93A3A}.dz-ok{color:#1F9D63;font-weight:600;margin:6px 0 0}.cd-ac-duz [data-dz="uygula"]:not(:disabled){background:#2E9E62;border-color:#2E9E62;color:#fff}',
  '.cd-ac-rehber .rh-u{display:flex;justify-content:space-between;align-items:center}.cd-ac-rehber .rh-c{display:block;height:5px;border-radius:5px;background:rgba(127,127,127,.2);margin:6px 0;position:relative;overflow:hidden}',
  '.cd-ac-rehber .rh-c::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--p);background:#2E9E62;transition:width .5s}.cd-ac-rehber ol{margin:6px 0;padding-left:20px;display:grid;gap:6px;font-size:12.5px}',
  '.cd-ac-rehber li{padding:3px 0}.cd-ac-rehber li>span{display:block}.cd-ac-rehber .rh-b{display:flex;gap:6px;align-items:center;margin-top:3px}.cd-ac-rehber li.ok{opacity:.6}.cd-ac-rehber li.ok>span:first-child{text-decoration:line-through}',
  '.cd-ac-rehber li.simdi{font-weight:600}.cd-ac-rehber em{font-style:normal;color:#1F9D63;font-weight:700}.cd-ac-rehber em.bek{color:inherit;opacity:.55;font-weight:500;font-size:11px}.cd-ac-rehber .rh-bitti{font-weight:600;color:#1F9D63}',
  '.cd-ac-juri .jr-e{display:inline-block;font:700 11px "Instrument Sans",sans-serif;letter-spacing:.04em;text-transform:uppercase;opacity:.8}.cd-ac-juri .jr-s{font-size:14px;font-weight:600;margin:6px 0}',
  '.cd-ac-juri .jr-bitir{border:0;background:none;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;padding:0}.cd-ac-juri .jr-p{float:right;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;color:#fff;font:800 14px "JetBrains Mono",monospace;margin-left:8px}',
  '.cd-ac-juri .jr-ort{display:flex;align-items:baseline;gap:6px;margin:6px 0}.cd-ac-juri .jr-ort b{font:800 30px "JetBrains Mono",monospace}.cd-ac-juri .jr-l{list-style:none;margin:6px 0;padding:0;display:grid;gap:4px}',
  '.cd-ac-juri .jr-l li{display:grid;grid-template-columns:90px 1fr 30px;gap:8px;align-items:center;font-size:12.5px}.cd-ac-juri .jr-l i{display:block;height:7px;border-radius:7px;background:rgba(127,127,127,.2);position:relative;overflow:hidden}',
  '.cd-ac-juri .jr-l i::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--p);background:#3B82F6}',
  '.cd-ac-oy{display:flex;gap:6px;align-items:center;margin-top:8px;font-size:12px;opacity:.9}.cd-ac-oy button{border:1px solid rgba(127,127,127,.35);background:transparent;border-radius:999px;padding:1px 8px;cursor:pointer;font-size:13px}.cd-ac-oy button[aria-pressed="true"]{background:rgba(59,130,246,.18);border-color:#3B82F6}',
  '.cd-ac-profil ol{margin:6px 0;padding-left:18px;display:grid;gap:6px;font-size:12.5px}.cd-ac-profil li p{margin:2px 0 0;opacity:.85}.cd-ac-profil .pf-g{opacity:.75;font-size:11.5px}.cd-ac-profil .pf-p{display:flex;gap:6px;align-items:flex-start;font-size:12.5px;margin-top:8px}.cd-ac-profil .pf-p small{display:block;opacity:.7}'
].join('');
D.head.appendChild(css);

W.ACADIA_COZUM = {
  saglikTara: saglikTara, saglikKart: saglikKart, sonra: sonra, opsKur: opsKur, onizle: onizle, uygula: uygula, vazgec: vazgec,
  rehberGoster: rehberGoster, kosulSina: kosulSina, rehber: function () { return rehber; }, juriBaslat: juriBaslat, juri: function () { return juri; },
  profilOzet: profilOzet, profilKart: profilKart, profilSenkron: profilSenkron, atlaAl: function () { var a = atla; atla = false; return a; },
  odakDugme: function () { return '<button type="button" data-od="tara" title="Projeyi yerel olarak tara (model kullanmaz)">🩺 Projemi tara</button><button type="button" data-od="juri" title="Acadia jüri gibi projeni sorgular">🎓 Jüri provası</button>'; },
  odakTik: function (t) { if (t === 'tara') saglikKart(); else if (t === 'juri') juriBaslat(); }
};
setTimeout(function () { if (I.odakCiz) I.odakCiz(); }, 0);
})();
