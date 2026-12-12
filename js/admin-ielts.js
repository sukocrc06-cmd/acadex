/* ==========================================================================
   Acadex · Yönetim paneli · IELTS İÇERİK (js/admin-ielts.js), 14.12.2026
   Çok kullanıcı için içerik havuzu: yapay zekâ taslak üretir, yönetici okur, yayınlar.
   Öğrenci isteğiyle üretim yok; yayınlanmayan taslak öğrenciye görünmez.
   Üretim: supabase/functions/ielts-uret (Groq; çok parçalı Reading 3, Listening 4 çağrı,
   her çağrı bir metin/bölüm; çıktı biçim denetiminden geçer, hata varsa yayınlanamaz,
   o parça yeniden üretilir). Veri: 20261214_ielts_uretim.sql
     ielts_taslak_liste / ielts_taslak_yayinla / ielts_taslak_sil (yalnız yönetici)
     ielts_icerik_yonet / ielts_icerik_aktif (yayındakini gizle/aç)
   Doğal ses: depo 'ielts-ses' (tools/ielts-ses.js ile PC'de üretilip yüklenir); burada yalnız durum.
   ========================================================================== */
(function () {
  'use strict';
  var A = window.AXADM; if (!A) return;
  var X = A.X, $ = A.$, sb = A.sb, toast = A.toast, errMsg = A.errMsg;
  var Z = { taslak: [], yayin: [], ses: {}, calisiyor: false, acik: {}, mesaj: '' };

  /* ---------- saf yardımcılar (tests/ielts.js da kullanır) ---------- */
  var BOLUM = {
    reading: { ad: 'Reading (tam deneme)', parca: 3, parcaAd: 'Passage' },
    listening: { ad: 'Listening (tam deneme)', parca: 4, parcaAd: 'Part' },
    task1: { ad: 'Writing Task 1', tur: [['', 'karışık'], ['cizgi', 'çizgi grafik'], ['sutun', 'sütun grafik'], ['pasta', 'pasta grafik'], ['tablo', 'tablo'], ['surec', 'süreç']] },
    task2: { ad: 'Writing Task 2', tur: [['', 'karışık'], ['gorus', 'görüş'], ['tartisma', 'tartışma'], ['avantaj', 'avantaj/dezavantaj'], ['sorun', 'sorun/çözüm'], ['ikili', 'iki soruluk']] },
    speaking: { ad: 'Speaking kartları' }
  };
  /* sunucudaki KAYNAK_ALAN ile aynı (supabase/functions/ielts-uret; test denetler) */
  var KAYNAK_ALAN = ['nasa.gov', 'noaa.gov', 'weather.gov', 'usgs.gov', 'nps.gov', 'nih.gov', 'cdc.gov', 'epa.gov', 'energy.gov', 'fws.gov', 'usda.gov', 'fs.usda.gov'];
  var kaynakSatir = function (t) { return String(t || '').split(/\r?\n/).map(function (x) { return x.trim(); }); };
  var DURUM = { uretiliyor: ['sürüyor', 'mavi'], hazir: ['yayına hazır', 'yesil'], hatali: ['denetimden geçmedi', 'kirmizi'] };
  /* çok parçalı taslakta eksik ya da hatalı parça numaraları */
  var eksikParcalar = function (t) {
    var b = BOLUM[t.bolum]; if (!b || !b.parca) return [];
    var var_ = ((t.veri && t.veri.metinler) || []).map(function (m) { return m.no; }), out = [];
    for (var n = 1; n <= b.parca; n++) {
      var et = b.parcaAd + ' ' + n + ':';
      if (var_.indexOf(n) < 0 || (t.hatalar || []).some(function (h) { return String(h).indexOf(et) === 0; })) out.push(n);
    }
    return out;
  };
  var hataAd = function (e) {
    var m = errMsg(e);
    if (/ielts_taslak|ielts_icerik_yonet|does not exist|PGRST20|42P01|42883/i.test(m)) return 'Önce Supabase SQL Editor\'de 20261214_ielts_uretim.sql çalıştırılmalı.';
    if (/Failed to send|FunctionsFetchError|404/i.test(m)) return 'ielts-uret fonksiyonu yayında değil (Supabase panelinden deploy; adres …/functions/v1/ielts-uret olmalı).';
    if (/546|504|timeout|WORKER_LIMIT|non-2xx/i.test(m)) return 'Üretim zaman sınırına takıldı: taslaktaki "… üret" düğmesiyle o parçayı yeniden üret.';
    return m;
  };

  /* ---------- veri ---------- */
  var yukle = async function () {
    var a = await sb.rpc('ielts_taslak_liste'); if (a.error) throw a.error;
    var b = await sb.rpc('ielts_icerik_yonet'); if (b.error) throw b.error;
    Z.taslak = a.data || []; Z.yayin = b.data || [];
    var c = await sb.rpc('ielts_kuyruk_liste');   /* 20261215 çalıştırılmadıysa kuyruk kartı kurulum notu gösterir */
    Z.kuyruk = c.error ? { yok: errMsg(c.error) } : c.data;
  };
  var sesDurum = async function () {
    var l = Z.yayin.filter(function (r) { return r.bolum === 'listening'; });
    await Promise.all(l.map(async function (r) {
      try { var x = await sb.storage.from('ielts-ses').list(r.id, { limit: 1000 }); Z.ses[r.id] = x.error ? null : (x.data || []).filter(function (f) { return /\.mp3$/.test(f.name); }).length; }
      catch (e) { Z.ses[r.id] = null; }
    }));
  };
  var cagir = async function (govde) {
    var r = await sb.functions.invoke('ielts-uret', { body: govde });
    if (r.error) {
      var ic = null; try { ic = r.error.context && (await r.error.context.json()); } catch (e) { /* yok */ }
      throw new Error((ic && ic.error) || r.error.message);
    }
    return r.data && r.data.taslak;
  };

  /* ---------- önizleme ---------- */
  /* taslak denetimden geçmemiş olabilir: cevap dizi, metin, nesne ya da boş gelebilir; önizleme hiçbirinde çökmez */
  var cevapYaz = function (c) {
    if (c == null) return '—';
    if (Array.isArray(c)) return c.map(metinYaz).join(' / ');
    if (typeof c === 'object') return Array.isArray(c.set) ? c.set.join(', ') : metinYaz(c);
    return String(c);
  };
  var metinYaz = function (x) { return x == null ? '' : typeof x === 'object' ? (x.s || x.metin || JSON.stringify(x)) : String(x); };
  var onizle = function (t) {
    var v = t.veri || {}, an = t.anahtar || {};
    if (t.bolum === 'reading' || t.bolum === 'listening') {
      return (v.metinler || []).map(function (m) {
        var govde = m.paragraflar ? m.paragraflar.map(function (p, i) { return '<p>' + (m.harfli ? '<b>' + String.fromCharCode(65 + i) + '</b> ' : '') + X(p) + '</p>'; }).join('')
          : (m.senaryo || []).map(function (z) { return z.bekle ? '<p class="sub">⏸ ' + z.bekle + ' sn · ' + X(z.n || '') + '</p>' : '<p><b>' + X(((v.roller || {})[z.k] || {}).ad || z.k) + ':</b> ' + X(z.t) + '</p>'; }).join('');
        var sorular = (m.gruplar || []).map(function (g) {
          var nolar = (g.nolar || []).slice(); if (!nolar.length && g.ilk > 0 && g.son >= g.ilk && g.son - g.ilk < 60) for (var i = g.ilk; i <= g.son; i++) nolar.push(i);
          return '<li><b>' + X(g.tip) + '</b> ' + X(nolar.length ? nolar[0] + '–' + nolar[nolar.length - 1] : '?') + ' · ' + X(g.yonerge || g.soru || '') +
            '<ul>' + nolar.map(function (n) {
              var mad = (g.maddeler || []).find(function (x) { return x.no === n; }), c = (an.cevap || {})[n];
              return '<li>' + n + '. ' + X(mad ? (mad.m || mad.soru || '') : '') + ' → <b>' + X(cevapYaz(c)) + '</b> <span class="sub">' + X(metinYaz((an.aciklama || {})[n])) + '</span></li>';
            }).join('') + '</ul></li>';
        }).join('');
        var kay = m.kaynak ? '<p class="sub">Bilgi kaynağı (kamu malı): <a href="' + X(m.kaynak.url) + '" target="_blank" rel="noopener noreferrer">' + X(m.kaynak.baslik || m.kaynak.url) + '</a></p>' : '';
        return '<details class="ai-m"><summary>' + X(BOLUM[t.bolum].parcaAd + ' ' + m.no + ' · ' + m.baslik) + (m.kaynak ? ' · kaynaklı' : '') + '</summary>' + kay + '<div class="ai-metin">' + govde + '</div><ol class="ai-soru">' + sorular + '</ol></details>';
      }).join('') || '<p class="sub">Henüz parça yok.</p>';
    }
    if (t.bolum === 'task1' || t.bolum === 'task2') {
      return '<p><b>' + X(v.soru || '') + '</b></p>' + (v.model || []).map(function (p) { return '<p>' + X(p.map(function (c) { return c.c; }).join(' ')) + '</p>'; }).join('');
    }
    return (v.part2 || []).map(function (c) { return '<p><b>' + X(c.baslik) + '</b> · ' + X(c.madde.join(' / ')) + '</p>'; }).join('') + (v.part1 || []).map(function (p) { return '<p class="sub">' + X(p.konu) + ': ' + X(p.sorular.join(' ')) + '</p>'; }).join('');
  };

  /* ---------- üretim kuyruğu (20261215_ielts_kuyruk.sql; zamanlayıcı 2 dk'da bir tek adım) ---------- */
  var KQ_DURUM = { bekliyor: ['sırada', ''], calisiyor: ['sürüyor', 'mavi'], bitti: ['taslak hazır', 'yesil'], elle: ['elle bakılmalı', 'kirmizi'] };
  var kqMax = function (b) { return b === 'reading' ? 3 : b === 'listening' ? 4 : 1; };
  var kqOzet = function (isler) {
    var o = { toplam: isler.length, bitti: 0, elle: 0, kalan: 0, adim: 0, kalanAdim: 0 };
    isler.forEach(function (k) {
      var mx = kqMax(k.bolum); o.adim += mx;
      if (k.durum === 'bitti') o.bitti++; else if (k.durum === 'elle') o.elle++; else { o.kalan++; o.kalanAdim += Math.max(0, mx - (mx > 1 ? k.parca - 1 : 0)); }
    });
    return o;
  };
  var kqKonu = function (k) {
    var l = (k.konular || []), ad = k.bolum === 'reading' ? 'P' : 'Part ';
    if (kqMax(k.bolum) === 1) return X(l[0] || 'serbest');
    return l.map(function (x, i) { return '<span class="kq-p' + (k.durum !== 'bitti' && i + 1 === k.parca ? ' kq-simdi' : i + 1 < k.parca ? ' kq-tamam' : '') + '">' + X(ad + (i + 1)) + ': ' + X(x || 'serbest') + '</span>'; }).join('');
  };
  var kuyrukHtml = function () {
    var q = Z.kuyruk;
    if (!q) return '';
    if (q.yok) return '<div class="card"><h2>Üretim kuyruğu</h2><p class="sub">Kurulmadı: Supabase SQL Editor\'de <code>20261215_ielts_kuyruk.sql</code> çalıştır. (' + X(q.yok) + ')</p></div>';
    var ay = q.ayar || {}, o = kqOzet(q.isler || []), yuzde = o.toplam ? Math.round(100 * (o.bitti + o.elle) / o.toplam) : 0;
    var bekle = ay.bekle_kadar && new Date(ay.bekle_kadar) > new Date() ? ' · ' + new Date(ay.bekle_kadar).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + '\'e kadar bekliyor' : '';
    return '<div class="card" id="kq"><div class="ai-ust" style="justify-content:space-between"><h2 style="margin:0">Üretim kuyruğu</h2><span class="ai-d ' + (ay.acik ? 'yesil' : '') + '">' + (ay.acik ? 'çalışıyor' : 'duraklatıldı') + '</span></div>' +
      '<p class="sub">Sunucu 2 dakikada bir sıradaki adımı üretir (panel kapalıyken de). Sonuç taslaktır: aşağıda okuyup yayınlarsın. Denetimden geçmeyen adım 3 kez denenir, sonra "elle bakılmalı" olur ve sıradakine geçilir; kota dolarsa 10 dk bekler.</p>' +
      '<div class="kq-bar" role="progressbar" aria-valuenow="' + yuzde + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + yuzde + '%"></i></div>' +
      '<p class="kq-durum"><b>' + o.bitti + '/' + o.toplam + '</b> iş hazır · ' + o.elle + ' elle bakılmalı · ' + o.kalan + ' sırada (~' + o.kalanAdim + ' adım ≈ ' + Math.ceil(o.kalanAdim * 2.5) + ' dk)' + X(bekle) + '<br><span class="sub">Son: ' + X(ay.son_mesaj || '—') + (ay.son_adim ? ' · ' + X(A.AGO ? A.AGO(ay.son_adim) : ay.son_adim) : '') + '</span></p>' +
      '<div class="tools"><button type="button" class="btn ' + (ay.acik ? 'ghost' : 'blue') + ' sm" data-kq-ac="' + (ay.acik ? '0' : '1') + '">' + (ay.acik ? 'duraklat' : 'başlat') + '</button>' +
        '<button type="button" class="btn ghost sm" data-kq-adim>şimdi bir adım</button></div>' +
      '<details class="kq-liste"' + (Z.kqAcik ? ' open' : '') + '><summary>İşler (' + o.toplam + ')</summary><div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Bölüm</th><th>Konu</th><th>Durum</th><th></th></tr></thead><tbody>' +
        (q.isler || []).map(function (k) {
          var d = KQ_DURUM[k.durum] || [k.durum, ''], mx = kqMax(k.bolum);
          var ilerle = mx > 1 && k.durum !== 'bitti' && k.durum !== 'elle' ? ' · ' + Math.min(k.parca - 1, mx) + '/' + mx : '';
          return '<tr><td>' + k.sira + '</td><td>' + X((BOLUM[k.bolum] || {}).ad ? BOLUM[k.bolum].ad.split(' (')[0] : k.bolum) + (k.tur ? ' <span class="sub">' + X(((BOLUM[k.bolum] && BOLUM[k.bolum].tur || []).find(function (x) { return x[0] === k.tur; }) || [0, k.tur])[1]) + '</span>' : '') + '</td><td class="kq-konu">' + kqKonu(k) +
            (k.hata ? '<div class="ai-hata">' + X(k.hata) + '</div>' : '') + (k.deneme ? '<div class="sub">deneme ' + k.deneme + '/3</div>' : '') + '</td><td><span class="ai-d ' + d[1] + '">' + X(d[0] + ilerle) + '</span></td><td><div class="tools" style="flex-wrap:nowrap">' +
            (k.taslak_id ? '<button type="button" class="btn ghost sm" data-kq-taslak="' + X(k.taslak_id) + '">taslak</button>' : '') +
            (k.durum === 'elle' ? '<button type="button" class="btn sm" data-kq-yeniden="' + k.id + '">yeniden dene</button>' : '') +
            (k.durum !== 'calisiyor' ? '<button type="button" class="btn ghost sm" data-kq-sil="' + k.id + '">çıkar</button>' : '') + '</div></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<form id="kq-form" class="tools" novalidate style="margin-top:10px"><label class="fld">Bölüm<select class="in" id="kq-b">' + Object.keys(BOLUM).map(function (k) { return '<option value="' + k + '">' + X(BOLUM[k].ad.split(' (')[0]) + '</option>'; }).join('') + '</select></label>' +
        '<label class="fld" id="kq-tur-k" hidden>Tür<select class="in" id="kq-tur"></select></label>' +
        '<label class="fld grow">Konu(lar) · Reading 3, Listening 4 satır; boş satır = serbest<textarea class="in" id="kq-konu" rows="3" maxlength="700"></textarea></label>' +
        '<button type="submit" class="btn sm">kuyruğa ekle</button></form></details></div>';
  };
  var taslakHtml = function (t) {
    var d = DURUM[t.durum] || [t.durum, ''], eksik = eksikParcalar(t), b = BOLUM[t.bolum] || { ad: t.bolum };
    return '<div class="ai-t" data-t="' + X(t.id) + '"><div class="ai-ust"><span class="ai-d ' + d[1] + '">' + X(d[0]) + '</span><b>' + X(t.baslik) + '</b><span class="sub">' + X(b.ad) + (t.konu ? ' · konu: ' + X(t.konu) : '') + ' · ' + X(t.model || '—') + ' · ' + X(A.AGO ? A.AGO(t.created_at) : t.created_at) + '</span></div>' +
      ((t.hatalar || []).length ? '<ul class="ai-hata">' + t.hatalar.slice(0, 12).map(function (h) { return '<li>' + X(h) + '</li>'; }).join('') + ((t.hatalar.length > 12) ? '<li>… +' + (t.hatalar.length - 12) + '</li>' : '') + '</ul>' : '') +
      '<div class="tools">' +
        '<button type="button" class="btn ghost sm" data-ai-on="' + X(t.id) + '">' + (Z.acik[t.id] ? 'önizlemeyi kapat' : 'önizle') + '</button>' +
        (t.durum === 'hazir' ? '<button type="button" class="btn blue sm" data-ai-yayin="' + X(t.id) + '">yayınla</button>' : '') +
        eksik.map(function (n) { return '<button type="button" class="btn sm" data-ai-parca="' + X(t.id) + '" data-n="' + n + '">' + X(b.parcaAd + ' ' + n) + ' üret</button>'; }).join('') +
        '<button type="button" class="btn ghost sm" data-ai-sil="' + X(t.id) + '">sil</button>' +
      '</div>' + (Z.acik[t.id] ? '<div class="ai-on">' + onizle(t) + '</div>' : '') + '</div>';
  };

  /* tıklamalar kapsayıcıya BİR KEZ bağlanır (ciz her çağrıda innerHTML'i yeniler) */
  var bagla = function (m) {
    var prog = function (t) { Z.mesaj = t; var p = $('#ai-prog', m); if (p) p.textContent = t; };

    var parcaUret = async function (bolum, nolar, id, konu, kaynaklar) {
      var b = BOLUM[bolum], t = null;
      for (var i = 0; i < nolar.length; i++) {
        prog(b.parcaAd + ' ' + nolar[i] + ' yazılıyor… (' + (i + 1) + '/' + nolar.length + ')');
        var g = { islem: 'parca', bolum: bolum, parca: nolar[i], taslak_id: id || (t && t.id) || null, konu: konu }; if (kaynaklar && kaynaklar[nolar[i] - 1]) g.kaynak = kaynaklar[nolar[i] - 1];
        /* bir parça ağ/zaman sınırına takılırsa öteki parçalar yine üretilir; eksik parça taslakta "… üret" düğmesiyle tamamlanır */
        try { t = await cagir(g); id = t.id; }
        catch (er) {
          if (!id) {   /* taslak ilk çağrıda oluşur: kimliği bilmiyorsak sunucudaki son taslağı al */
            await yukle().catch(function () {});
            var son = Z.taslak.find(function (x) { return x.bolum === bolum && x.durum === 'uretiliyor'; });
            if (!son) throw er;
            id = son.id; t = son;
          }
          toast(b.parcaAd + ' ' + nolar[i] + ': ' + hataAd(er), true);
        }
      }
      return t;
    };
    var bitir = async function (t) {
      Z.calisiyor = false;
      prog(t ? (t.durum === 'hazir' ? 'Taslak hazır: önizle, beğenirsen yayınla.' : t.durum === 'hatali' ? 'Taslak denetimden geçmedi: hatalı parçayı yeniden üret ya da sil.' : 'Taslak kaydedildi.') : '');
      await yukle(); ciz(m); if (t) { Z.acik[t.id] = true; ciz(m); }
    };

    m.addEventListener('click', async function (e) {
      var b;
      if ((b = e.target.closest('[data-ai-on]'))) { var id = b.getAttribute('data-ai-on'); Z.acik[id] = !Z.acik[id]; ciz(m); return; }
      if ((b = e.target.closest('[data-ai-parca]'))) {
        if (Z.calisiyor) return; Z.calisiyor = true; b.disabled = true;
        var tid = b.getAttribute('data-ai-parca'), t = Z.taslak.find(function (x) { return x.id === tid; });
        try { await bitir(await parcaUret(t.bolum, [+b.getAttribute('data-n')], tid, t.konu)); }
        catch (er) { toast(hataAd(er), true); prog(''); Z.calisiyor = false; b.disabled = false; }
        return;
      }
      if ((b = e.target.closest('[data-ai-yayin]'))) {
        if (!A.confirmBox('Bu taslak yayınlansın mı? IELTS paketi olan bütün öğrenciler görür.')) return;
        try { var r = await sb.rpc('ielts_taslak_yayinla', { p_id: b.getAttribute('data-ai-yayin') }); if (r.error) throw r.error; toast('Yayınlandı: ' + r.data); await yukle(); await sesDurum(); ciz(m); }
        catch (er) { toast(hataAd(er), true); }
        return;
      }
      if ((b = e.target.closest('[data-ai-sil]'))) {
        if (!A.confirmBox('Taslak silinsin mi?')) return;
        try { var r2 = await sb.rpc('ielts_taslak_sil', { p_id: b.getAttribute('data-ai-sil') }); if (r2.error) throw r2.error; await yukle(); ciz(m); }
        catch (er) { toast(hataAd(er), true); }
        return;
      }
      if ((b = e.target.closest('[data-kq-ac]'))) {
        try { var r4 = await sb.rpc('ielts_kuyruk_ac', { p_acik: b.getAttribute('data-kq-ac') === '1' }); if (r4.error) throw r4.error; await yukle(); ciz(m); }
        catch (er) { toast(hataAd(er), true); }
        return;
      }
      if ((b = e.target.closest('[data-kq-adim]'))) {
        if (Z.calisiyor) return; Z.calisiyor = true; b.disabled = true; prog('Kuyruktan bir adım üretiliyor… (20–90 sn)');
        try { var r5 = await sb.functions.invoke('ielts-uret', { body: { islem: 'kuyruk', zorla: true } }); if (r5.error) throw r5.error; var kq = (r5.data || {}).kuyruk || {};
          toast(kq.mesaj || ({ mesgul: 'Şu an başka bir adım çalışıyor.', bos: 'Kuyrukta iş kalmadı.' })[kq.durum] || 'Tamam.'); }
        catch (er) { toast(hataAd(er), true); }
        Z.calisiyor = false; prog(''); await yukle().catch(function () {}); ciz(m);
        return;
      }
      if ((b = e.target.closest('[data-kq-yeniden]'))) {
        try { var r6 = await sb.rpc('ielts_kuyruk_yeniden', { p_id: +b.getAttribute('data-kq-yeniden') }); if (r6.error) throw r6.error; await yukle(); ciz(m); }
        catch (er) { toast(hataAd(er), true); }
        return;
      }
      if ((b = e.target.closest('[data-kq-sil]'))) {
        if (!A.confirmBox('Bu iş kuyruktan çıkarılsın mı? (Oluşmuş taslak silinmez.)')) return;
        try { var r7 = await sb.rpc('ielts_kuyruk_sil', { p_id: +b.getAttribute('data-kq-sil') }); if (r7.error) throw r7.error; await yukle(); ciz(m); }
        catch (er) { toast(hataAd(er), true); }
        return;
      }
      if ((b = e.target.closest('[data-kq-taslak]'))) {
        var tid2 = b.getAttribute('data-kq-taslak'); Z.acik[tid2] = true; ciz(m);
        var el = m.querySelector('[data-t="' + tid2 + '"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); else toast('Taslak listede yok (yayınlanmış ya da silinmiş olabilir).');
        return;
      }
      if ((b = e.target.closest('[data-ai-hepsi]'))) {
        var hazir = Z.taslak.filter(function (t) { return t.durum === 'hazir'; });
        if (!hazir.length || !A.confirmBox(hazir.length + ' hazır taslak yayınlansın mı? IELTS paketi olan bütün öğrenciler görür.')) return;
        var ok = 0; b.disabled = true;
        for (var hi = 0; hi < hazir.length; hi++) { var r8 = await sb.rpc('ielts_taslak_yayinla', { p_id: hazir[hi].id }); if (!r8.error) ok++; }
        toast(ok + '/' + hazir.length + ' taslak yayınlandı.', ok < hazir.length); await yukle(); await sesDurum(); ciz(m);
        return;
      }
      if ((b = e.target.closest('[data-ai-aktif]'))) {
        try { var r3 = await sb.rpc('ielts_icerik_aktif', { p_id: b.getAttribute('data-ai-aktif'), p_aktif: b.getAttribute('data-v') === '1' }); if (r3.error) throw r3.error; await yukle(); ciz(m); }
        catch (er) { toast(hataAd(er), true); }
      }
    });
    return { parcaUret: parcaUret, bitir: bitir, prog: prog };
  };
  var IS = null;

  var ciz = function (m) {
    var say = {}; Z.yayin.forEach(function (r) { if (r.aktif) say[r.bolum] = (say[r.bolum] || 0) + 1; });
    m.innerHTML =
      '<style>.ai-t{border:1px solid var(--line,#e5e5e5);border-radius:12px;padding:12px;margin:10px 0}.ai-ust{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline}.ai-d{font-size:12px;padding:2px 8px;border-radius:99px;background:#eef}.ai-d.yesil{background:#e3f6e8;color:#126b34}.ai-d.kirmizi{background:#fde7e7;color:#a12020}.ai-hata{margin:8px 0;color:#a12020;font-size:13px}.ai-on{margin-top:10px;max-height:520px;overflow:auto;font-size:14px;line-height:1.5}.ai-m summary{cursor:pointer;font-weight:600;margin:6px 0}.ai-metin{background:#fafafa;padding:8px 12px;border-radius:8px}.ai-soru li{margin:4px 0}.ai-prog{font-size:14px;margin-top:8px}.kq-bar{height:8px;border-radius:99px;background:#eee;overflow:hidden;margin:8px 0}.kq-bar i{display:block;height:100%;background:#2b7a4b}.kq-durum{margin:6px 0 10px}.kq-konu span{display:block;font-size:13px}.kq-konu .kq-tamam{color:#2b7a4b}.kq-konu .kq-simdi{font-weight:600}.kq-liste summary{cursor:pointer;font-weight:600;margin-top:8px}</style>' +
      '<div class="kpis">' + ['reading', 'listening', 'task1', 'task2', 'speaking'].map(function (k) { return '<div class="kpi"><div class="k" lang="en">' + X(BOLUM[k].ad.split(' (')[0]) + '</div><div class="v">' + (say[k] || 0) + '</div><div class="s">yayında</div></div>'; }).join('') + '</div>' +
      kuyrukHtml() +
      '<div class="card"><h2>Yeni içerik üret</h2><p class="sub">Yapay zekâ özgün bir taslak yazar (kitaplardan metin alınmaz, veriler kurgusal). Taslak denetimden geçerse "yayına hazır" olur; sen okuyup yayınlayınca IELTS paketi olan herkese açılır. Tam Reading 3, Listening 4 ayrı çağrıdır (her biri ~20–60 sn).</p>' +
        '<form id="ai-form" class="tools" novalidate><label class="fld">Bölüm<select class="in" id="ai-b">' + Object.keys(BOLUM).map(function (k) { return '<option value="' + k + '">' + X(BOLUM[k].ad) + '</option>'; }).join('') + '</select></label>' +
        '<label class="fld" id="ai-tur-k" hidden>Tür<select class="in" id="ai-tur"></select></label>' +
        '<label class="fld grow">Konu (isteğe bağlı)<input class="in" id="ai-konu" maxlength="160" placeholder="ör. urban farming, sleep research"></label>' +
        '<label class="fld grow" id="ai-kay-k" style="flex-basis:100%">Kaynak adresleri (isteğe bağlı, her satır bir parça)<textarea class="in" id="ai-kay" rows="3" spellcheck="false" placeholder="https://science.nasa.gov/…  (1. satır Passage/Part 1, 2. satır 2 …; boş satır = serbest konu)"></textarea><small class="sub">Yalnız kamu malı ABD kurum siteleri: ' + X(KAYNAK_ALAN.join(', ')) + '. Metin sayfadaki bilgilerden kendi cümleleriyle yazılır; 8 kelimelik birebir parça varsa taslak denetimden geçmez.</small></label>' +
        '<button type="submit" class="btn blue" id="ai-uret">Üret</button></form><div class="ai-prog" id="ai-prog" aria-live="polite">' + X(Z.mesaj || '') + '</div></div>' +
      '<div class="card"><div class="ai-ust" style="justify-content:space-between"><h2 style="margin:0">Taslaklar</h2>' + (Z.taslak.some(function (t) { return t.durum === 'hazir'; }) ? '<button type="button" class="btn blue sm" data-ai-hepsi>hazır olanların hepsini yayınla (' + Z.taslak.filter(function (t) { return t.durum === 'hazir'; }).length + ')</button>' : '') + '</div>' + (Z.taslak.length ? Z.taslak.map(taslakHtml).join('') : '<p class="sub">Taslak yok.</p>') + '</div>' +
      '<div class="card"><h2>Yayındaki içerik</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bölüm</th><th>Başlık</th><th>Kimlik</th><th>Doğal ses</th><th>Durum</th></tr></thead><tbody>' +
        Z.yayin.map(function (r) {
          var s = r.bolum !== 'listening' ? '—' : Z.ses[r.id] == null ? '…' : Z.ses[r.id] ? '✓ ' + Z.ses[r.id] + ' dosya' : 'yok (tarayıcı sesi)';
          return '<tr><td>' + X(r.bolum) + '</td><td>' + X(r.baslik) + '</td><td class="mono">' + X(r.id) + '</td><td>' + X(s) + '</td><td><button type="button" class="btn ' + (r.aktif ? 'ghost' : '') + ' sm" data-ai-aktif="' + X(r.id) + '" data-v="' + (r.aktif ? '0' : '1') + '">' + (r.aktif ? 'yayında · gizle' : 'gizli · aç') + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="sub">Doğal ses (Kokoro) PC\'de üretilir: <code>node tools/ielts-ses.js uret --db</code> sonra <code>node tools/ielts-ses.js yukle</code>. Ses yoksa öğrenci tarayıcı sesini duyar.</p></div>';

    var turGuncel = function () {
      var b = BOLUM[$('#ai-b', m).value], k = $('#ai-tur-k', m);
      $('#ai-kay-k', m).hidden = !b.parca;
      k.hidden = !b.tur; if (b.tur) $('#ai-tur', m).innerHTML = b.tur.map(function (x) { return '<option value="' + x[0] + '">' + X(x[1]) + '</option>'; }).join('');
    };
    $('#ai-b', m).addEventListener('change', turGuncel); turGuncel();
    $('#ai-form', m).addEventListener('submit', async function (e) {
      e.preventDefault(); if (Z.calisiyor) return;
      var bolum = $('#ai-b', m).value, konu = $('#ai-konu', m).value.trim(), tur = $('#ai-tur', m).value, btn = $('#ai-uret', m), kay = kaynakSatir($('#ai-kay', m).value);
      Z.calisiyor = true; btn.disabled = true;
      try {
        var t = BOLUM[bolum].parca ? await IS.parcaUret(bolum, Array.from({ length: BOLUM[bolum].parca }, function (_, i) { return i + 1; }), null, konu, kay)
          : (IS.prog('Yazılıyor…'), await cagir({ islem: 'tek', bolum: bolum, tur: tur, konu: konu }));
        await IS.bitir(t);
      } catch (er) { toast(hataAd(er), true); IS.prog(''); Z.calisiyor = false; btn.disabled = false; await yukle().catch(function () {}); }
    });
    var kf = $('#kq-form', m);
    if (kf) {
      var kqTur = function () { var bb = BOLUM[$('#kq-b', m).value], kk = $('#kq-tur-k', m); kk.hidden = !bb.tur; if (bb.tur) $('#kq-tur', m).innerHTML = bb.tur.filter(function (x) { return x[0]; }).map(function (x) { return '<option value="' + x[0] + '">' + X(x[1]) + '</option>'; }).join(''); };
      $('#kq-b', m).addEventListener('change', kqTur); kqTur();
      $('.kq-liste', m).addEventListener('toggle', function (e) { Z.kqAcik = e.target.open; });
      kf.addEventListener('submit', async function (e) {
        e.preventDefault();
        var bolum = $('#kq-b', m).value, mx = kqMax(bolum), l = $('#kq-konu', m).value.split(/\r?\n/).map(function (x) { return x.trim(); });
        l = mx === 1 ? [l.filter(Boolean)[0] || ''] : l.slice(0, mx); while (l.length < mx) l.push('');
        try { var r = await sb.rpc('ielts_kuyruk_ekle', { p_bolum: bolum, p_konular: l, p_tur: BOLUM[bolum].tur ? $('#kq-tur', m).value : '' }); if (r.error) throw r.error; toast('Kuyruğa eklendi.'); Z.kqAcik = true; await yukle(); ciz(m); }
        catch (er) { toast(hataAd(er), true); }
      });
    }

  };

  A.VIEWS.ielts = async function (m) {
    try { await yukle(); }
    catch (e) {
      m.innerHTML = '<div class="card"><h2>IELTS içerik üretimi henüz kurulmadı</h2><p class="sub">' + X(hataAd(e)) + '</p></div>';
      return;
    }
    /* #adm-main bütün görünümlerde ortak: dinleyici kendi kabımıza bağlanır, başka sayfaya taşmaz */
    m.innerHTML = '<div data-ai-kok></div>'; var k = m.firstChild;
    IS = bagla(k); ciz(k);
    sesDurum().then(function () { if (k.isConnected && !Z.calisiyor) ciz(k); });
    /* kuyruk açıkken 30 sn'de bir tazele (yazı yazılırken ve üretim sürerken dokunmaz; sayfadan çıkınca durur) */
    var zam = setInterval(async function () {
      if (!k.isConnected) { clearInterval(zam); return; }
      if (Z.calisiyor || !Z.kuyruk || !Z.kuyruk.ayar || !Z.kuyruk.ayar.acik) return;
      var odak = document.activeElement; if (odak && k.contains(odak) && /INPUT|TEXTAREA|SELECT/.test(odak.tagName)) return;
      try { await yukle(); if (k.isConnected) ciz(k); } catch (e) { /* sonraki tur */ }
    }, 30000);
  };
  window.AXIELTS_ADMIN_TEST = { kqOzet: kqOzet, kuyrukHtml: function (q) { Z.kuyruk = q; return kuyrukHtml(); }, eksikParcalar: eksikParcalar, BOLUM: BOLUM, hataAd: hataAd, onizle: onizle, KAYNAK_ALAN: KAYNAK_ALAN, kaynakSatir: kaynakSatir };
})();
