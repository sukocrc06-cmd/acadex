/* ==========================================================================
   Acadex Stat · Türkiye araçları arayüzü (ek12.js), 20.12.2026
   Çekirdek ortak dosyada: analiz/ortak/tr-araclar.js (TRA; SEM ve PLS de kullanır).
   Veri ▸ KVKK anonimleştirme · Dönüştür ▸ Anket dosyasını dönüştür · Analiz ▸ Evrene göre örneklem, Harman tek faktör.
   Veri yalnız kullanıcının "Uygula / Dönüştür" tıklamasıyla değişir; Geri al çalışır (GERI.kaydet).
   ========================================================================== */
AN.evren = {
  title: 'Evrene Göre Örneklem Büyüklüğü', group: G6.pw, icon: 'n/N', keys: 'evren örneklem büyüklüğü sample size population yazıcıoğlu erdoğan krejcie morgan hata payı güven düzeyi tez',
  help: '<p><b>Ne zaman?</b> Betimsel bir ankette, evren büyüklüğü (N) bilinen ya da bilinmeyen bir topluluktan kaç kişiye ulaşmanız gerektiğini hesaplamak için. Türkiye\'deki tezlerde yaygın kullanılan formül ve tablodur (Yazıcıoğlu ve Erdoğan, 2004; Krejcie ve Morgan, 1970).</p><p><b>Not:</b> Regresyon, SEM gibi modele dayalı analizlerde ayrıca güç analizi yapın (Analiz › Güç analizi).</p>',
  fields: [], noData: true,
  opts: [{ key: 'N', label: 'Evren büyüklüğü (N; bilinmiyorsa boş)', type: 'text', def: '' }, { key: 'd', label: 'Hata payı', type: 'select', def: '0.05', choices: [['0.03', '±%3'], ['0.05', '±%5'], ['0.1', '±%10']] }, { key: 'g', label: 'Güven düzeyi', type: 'select', def: '0.95', choices: [['0.9', '%90'], ['0.95', '%95'], ['0.99', '%99']] }, { key: 'p', label: 'Beklenen oran (p)', type: 'text', def: '0.5' }],
  run(sp) { const o = sp.o, N = parseNum(o.N, NaN), p = parseNum(o.p, 0.5), d = +o.d || 0.05, g = +o.g || 0.95; if (!(p > 0 && p < 1)) return [{ t: 'note', text: 'p 0 ile 1 arasında olmalı.' }];
    const ok = isFinite(N) && N > 0, n = TRA.evrenOrneklem(ok ? N : Infinity, { p, d, guven: g }), T = TRA.evrenTablo({ p, guven: g }), f = (x) => (x >= 1e8 ? '∞' : x.toLocaleString('tr-TR'));
    return [{ t: 'table', title: 'Gerekli örneklem büyüklüğü', head: [['Evren (N)', 'Hata payı', 'Güven', 'p', 'En az n']], rows: [[cell(ok ? f(N) : 'bilinmiyor (∞)', 'rh'), '±%' + String(100 * d).replace('.', ','), '%' + Math.round(100 * g), String(p), cell(String(n), 'sig')]] },
      { t: 'table', title: DL`Hazır tablo (%${Math.round(100 * g)} güven, p = ${p})`, head: [['N', '±%3', '±%5', '±%10']], rows: T.map((r) => [cell(f(r.N), 'rh'), ...r.n.map(String)]) },
      { t: 'note', text: 'n = N·z²·p·q / (d²·(N − 1) + z²·p·q). p = q = .5 en büyük (temkinli) n\'yi verir; sonuç yayımlanmış tablolarla aynı biçimde yuvarlanır. Bu formül betimsel ankette oran kestirimi içindir.' },
      { t: 'apa', text: DL`Evren büyüklüğü ${ok ? f(N) : 'bilinmeyen (sonsuz)'} olmak üzere %${Math.round(100 * g)} güven düzeyi, ±%${String(100 * d).replace('.', ',')} hata payı ve p = ${p} için gerekli en az örneklem büyüklüğü ${n} olarak hesaplanmıştır (Yazıcıoğlu ve Erdoğan, 2004).` }]; }
};
AN.harman = {
  title: 'Ortak Yöntem Varyansı (Harman Tek Faktör)', group: 'Ölçek ve Boyut İndirgeme', icon: 'CMV', keys: 'harman tek faktör ortak yöntem varyansı common method bias cmb cmv podsakoff yanlılık',
  help: '<p><b>Ne zaman?</b> Bağımlı ve bağımsız değişkenler aynı kişiden, aynı anketle toplandıysa hakemler ortak yöntem yanlılığını sorar. Harman testi bütün maddeleri tek bir döndürülmemiş faktörde toplar; ilk faktör toplam varyansın %50\'sinden fazlasını açıklıyorsa yanlılık şüphesi doğar (Podsakoff ve ark., 2003).</p><p><b>Dikkat:</b> Asgari bir denetimdir; PLS-SEM\'de tam eşdoğrusallık VIF\'ini de raporlayın (Acadex PLS).</p>',
  fields: [{ key: 'vars', label: 'Bütün ölçek maddeleri', multi: true, min: 2, numeric: true }], opts: [],
  run(sp) { const it = sp.f.vars.map((n) => DS.get(n)).filter(Boolean); if (it.length < 2) return [];
    const rows = allRows(), cols = it.map((x) => rows.map((r) => (validNum(x, r) ? x.col[r] : null))); let h; try { h = TRA.harman(cols); } catch (e) { return [{ t: 'note', text: e.message }]; }
    const y = (v) => (100 * v).toFixed(2), kum = h.ozdeger.slice(0, Math.min(10, h.p)).reduce((a, v, i) => (a.push((i ? a[i - 1] : 0) + v / h.p), a), []);
    return [{ t: 'table', title: 'Harman tek faktör testi', head: [['', 'Değer']], rows: [[cell('Madde sayısı (p)', 'rh'), String(h.p)], [cell('N (liste bazında tam vaka)', 'rh'), String(h.N)], [cell('İlk faktörün açıkladığı varyans', 'rh'), cell('%' + y(h.ilk), h.sorun ? 'lb' : 'sig')], [cell('Özdeğeri 1\'den büyük bileşen', 'rh'), String(h.kaiser)]] },
      { t: 'table', title: 'Döndürülmemiş bileşenler (ilk 10)', head: [['Bileşen', 'Özdeğer', 'Varyans %', 'Birikimli %']], rows: kum.map((k, i) => [cell(String(i + 1), 'rh'), fmtN(h.ozdeger[i]), y(h.ozdeger[i] / h.p), y(k)]) },
      { t: 'note', text: h.sorun ? 'İlk faktör %50 eşiğini aşıyor: ortak yöntem yanlılığı bir sorun olabilir. Ölçüm araçlarını, yanıt düzenini ve gizil yöntem faktörü (SEM) gibi daha güçlü denetimleri değerlendirin.' : 'İlk faktör %50 eşiğinin altında. Test zayıf bir denetimdir; tek başına yanlılığın olmadığını kanıtlamaz.' },
      { t: 'apa', text: DL`Ortak yöntem varyansı Harman tek faktör testiyle incelenmiştir (Podsakoff ve ark., 2003). Döndürülmemiş tek faktör toplam varyansın %${y(h.ilk).replace('.', ',')}'ini açıklamış${h.sorun ? '; bu değer %50 eşiğini aştığından ortak yöntem yanlılığı bir sorun olabilir' : ' ve %50 eşiğinin altında kalmıştır; ortak yöntem yanlılığının ciddi bir sorun olmadığı söylenebilir'}.` }]; }
};
AN.kvkkbeyan = {
  title: 'KVKK ve Etik Beyanı', group: 'Rapor', icon: 'KVKK', keys: 'kvkk etik beyan kişisel veri anonimleştirme 6698 yöntem',
  help: '<p>Veri ▸ KVKK ile oluşturulan yöntem bölümü metni. Etik kurul adı, tarih ve sayısını kendiniz ekleyin.</p>', fields: [], noData: true,
  opts: [{ key: 'metin', label: 'Metin', type: 'text', def: '' }],
  run(sp) { return sp.o.metin ? [{ t: 'apa', text: CH.esc(sp.o.metin) }, { t: 'note', text: 'Metni kendi çalışmanıza göre düzenleyin; etik kurul onayı (kurul adı, tarih, sayı) bilgisini ekleyin.' }] : [{ t: 'note', text: 'Beyan metni yok. Veri ▸ KVKK: kişisel verileri anonimleştir.' }]; }
};
/* TRA diyaloglarının Stat'taki karşılığı */
const statTra = {
  dialog: (b, g, t, o) => dialog(b, g, t, o, true), toast: (m, ms) => APP.toast(m, ms), ds: () => S.ds,
  veriDegistir(vars, cols) { S.ds = Object.assign({}, S.ds, { vars, cols, filter: null, split: null, weight: null }); DS.setActive(null); DS._cache.clear(); S.cur = { r: 0, c: 0 }; logCmd('* Veri Türkiye araçlarıyla dönüştürüldü (KVKK / anket).'); GERI.kaydet(); persist(); },
  kart(id, baslik, govde) { if (id !== 'kvkk') return; const m = govde.match(/<span class="lbl">[^<]*<\/span>([\s\S]*?)<\/div>/), metin = m ? m[1].replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : '';
    const o = { id: 'o' + Date.now() + '_kvkk', aid: 'kvkkbeyan', sp: { f: {}, o: { metin } }, ts: Date.now() }; runOut(o); S.outputs.push(o); S.view = 'output'; persist(); }
};
function dlgKvkk() { TRA.kvkkDiyalog(statTra, 'Acadex Stat'); }
function dlgAnket() { TRA.anketDiyalog(statTra); }
