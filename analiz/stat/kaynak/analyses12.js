/* ===== Acadex Stat — Faz 12 analizleri: hoca incelemesi, 1. tur (28.12.2026) =====
   ROC: eğri karşılaştırma (DeLong) ve kesim noktasında tanı ölçütleri · AN.tani: tanı testi doğruluk ölçütleri
   AN.uyumk: Fleiss kappa + Krippendorff alfa · Kapsam geçerliği: Aiken V · AN.pduz: Bonferroni / Holm / Benjamini-Hochberg
   ANOVA çoklu karşılaştırmalarında Holm ve Benjamini-Hochberg. Çekirdek: stats12.js; doğrulama: tests/analiz-hoca.js */
const sayiY = x => isFinite(x) ? fmtN(x) : 'hesaplanamadı';
const gaY = u => [sayiY(u.v), isFinite(u.lo) ? fmtN(u.lo) : '—', isFinite(u.hi) ? fmtN(u.hi) : '—'];
/* yaygınlık alanı: "5", "%5" ve "0,05" aynı şeydir */
const yayginlik = s => { const x = parseNum(String(s || '').replace('%', '').trim(), NaN); return !(x > 0) ? NaN : /%/.test(s) || x >= 1 ? x / 100 : x; };
function taniTablo(T, baslik) {
  const r = [['Duyarlılık (sensitivite)', T.duy], ['Özgüllük (spesifite)', T.ozg], ['Pozitif öngörü değeri (PPD)', T.ppd], ['Negatif öngörü değeri (NPD)', T.npd], ['Doğruluk', T.dogru], ['Pozitif olabilirlik oranı (LR+)', T.lrA], ['Negatif olabilirlik oranı (LR−)', T.lrE], ['Tanısal odds oranı', T.or]].map(([a, u]) => [cell(a, 'rh'), ...gaY(u)]);
  r.push([cell('Youden J', 'rh'), sayiY(T.J), '', '']);
  if (T.pi) r.push([cell(DL`PPD, yaygınlık %${+(100 * T.pi).toFixed(2)} iken`, 'rh'), sayiY(T.ppdPi), '', ''], [cell(DL`NPD, yaygınlık %${+(100 * T.pi).toFixed(2)} iken`, 'rh'), sayiY(T.npdPi), '', '']);
  return { t: 'table', title: baslik, head: [['Ölçüt', 'Değer', '%95 GA alt', '%95 GA üst']], rows: r, rh: 1, foot: ['Oranlarda Wilson (1927), olabilirlik oranları ile odds oranında logaritmik güven aralığı.', DL`Öngörü değerleri hastalığın örneklemdeki sıklığına (%${(100 * T.sik).toFixed(1)}) bağlıdır; toplumdaki yaygınlık farklıysa yaygınlık alanını doldurun.`] };
}

/* ---------- ROC ekleri ---------- */
(() => { const d = AN.roc; d.keys += ' delong iki roc karşılaştırma auc farkı ppv npv olabilirlik oranı prediktif öngörü değeri likelihood ratio';
  d.opts.push({ g: 'Karşılaştırma ve tanı ölçütleri' }, { key: 'delong', label: 'Eğrileri karşılaştır (DeLong; en az 2 test değişkeni)', def: true }, { key: 'olcut', label: 'Kesim noktasında tanı ölçütleri (PPD, NPD, LR)', def: true }, { key: 'kesim', label: 'Kesim noktası (boş = Youden)', type: 'text', def: '' }, { key: 'yay', label: 'Toplumdaki yaygınlık % (isteğe bağlı)', type: 'text', def: '' });
  d.help += '<p><b>İki eğriyi karşılaştırma:</b> Aynı kişilerde ölçülen iki ya da daha çok testi seçerseniz eğri altındaki alanlar DeLong testiyle karşılaştırılır.</p>';
  const r0 = d.run; d.run = function (sp) { const out = r0.call(this, sp), o = sp.o; if (!out.some(b => b.t === 'table')) return out;
    const St = DS.get(sp.f.state[0]), tests = sp.f.test.map(DS.get).filter(Boolean), pv = St.v.type === 'numeric' ? parseNum(o.posv, 1) : String(o.posv).trim(), sgn = o.dir === 'small' ? -1 : 1;
    const rows = allRows().filter(r => !DS.isMiss(St.v, St.col[r]) && tests.every(t => validNum(t, r))), P = rows.filter(r => St.col[r] === pv), N = rows.filter(r => St.col[r] !== pv), ek = [], apa = [];
    if (o.delong && tests.length > 1 && P.length > 1 && N.length > 1) { const D = ST.delong(tests.map(t => P.map(r => sgn * t.col[r])), tests.map(t => N.map(r => sgn * t.col[r]))), cok = D.cift.length > 1, holm = cok ? ST.pDuzelt(D.cift.map(c => isFinite(c.p) ? c.p : 1)).holm : null, ad = t => DS.title(tests[t].v);
      ek.push({ t: 'table', title: 'ROC Eğrilerinin Karşılaştırılması (DeLong)', head: [['Karşılaştırma', 'Alan farkı', 'Std. hata', 'z', 'p', ...(cok ? ['Holm p'] : []), '%95 GA alt', '%95 GA üst']], rows: D.cift.map((c, i) => [cell(`${ad(c.a)} – ${ad(c.c)}`, 'rh'), fmtN(c.d), fmtN(c.se), sayiY(c.z), isFinite(c.p) ? sigC(c.p) : '—', ...(cok ? [isFinite(c.p) ? sigC(holm[i]) : '—'] : []), fmtN(c.lo), fmtN(c.hi)]), rh: 1, foot: ['Eğriler aynı kişilerden elde edildiği için aralarındaki bağımlılık hesaba katılır (DeLong vd., 1988).'] });
      D.cift.forEach((c, i) => { if (!isFinite(c.p)) return; const p = cok ? holm[i] : c.p; apa.push(DL`${titleL(tests[c.a].v)} (AUC = ${apaR(D.auc[c.a], 3)}) ile ${titleL(tests[c.c].v)} (AUC = ${apaR(D.auc[c.c], 3)}) eğrileri arasındaki fark ${p < .05 ? 'anlamlıdır' : 'anlamlı değildir'}, <i>z</i> = ${apaN(c.z)}, ${apaP(p)}${cok ? ' (Holm düzeltmeli)' : ''}.`); }); }
    if (o.olcut) { const el = String(o.kesim || '').trim() ? parseNum(o.kesim, NaN) : NaN, pi = yayginlik(o.yay);
      tests.forEach(t => { const kes = isFinite(el) ? sgn * el : ST.roc(P.map(r => sgn * t.col[r]), N.map(r => sgn * t.col[r])).best.c, poz = r => sgn * t.col[r] >= kes, DP = P.filter(poz).length, YP = N.filter(poz).length;
        ek.push(taniTablo(ST.tani(DP, P.length - DP, YP, N.length - YP, pi), DL`Tanı Ölçütleri — ${DS.title(t.v)} (kesim ${sgn > 0 ? '≥' : '≤'} ${fmtN(sgn * kes)})`)); }); }
    const i = out.findIndex(b => b.t === 'apa'); if (apa.length) out[i] = Object.assign({}, out[i], { text: out[i].text + '<br><br>' + apa.join(' ') }); out.splice(i, 0, ...ek); return out; };
})();

/* ---------- tanı testi ölçütleri ---------- */
AN.tani = {
  title: 'Tanı Testi Doğruluk Ölçütleri', group: G7.cl, icon: 'LR', noData: true, keys: 'tanı testi duyarlılık özgüllük ppv npv ppd npd pozitif negatif öngörü değeri prediktif olabilirlik oranı likelihood ratio lr odds oranı doğruluk accuracy wilson youden 2x2 altın standart',
  help: '<p><b>Ne zaman?</b> Sonucu pozitif / negatif olan bir testi altın standartla karşılaştırırken. Duyarlılık, özgüllük, öngörü değerleri, olabilirlik oranları ve tanısal odds oranı güven aralıklarıyla verilir.</p><p><b>İki yol:</b> Test sonucu ve gerçek durum sütunlarını seçin ya da makaledeki dört hücre sayısını doğrudan yazın.</p>',
  fields: [{ key: 'test', label: 'Test sonucu (iki kategorili)', multi: false, min: 0, opt: true }, { key: 'state', label: 'Gerçek durum (altın standart)', multi: false, min: 0, opt: true }],
  opts: [{ key: 'tp', label: 'Testte pozitif kod', type: 'text', def: '1' }, { key: 'sp', label: 'Gerçek durumda pozitif kod', type: 'text', def: '1' }, { key: 'yay', label: 'Toplumdaki yaygınlık % (isteğe bağlı)', type: 'text', def: '' }, { g: 'Ya da hücre sayıları (sütun seçilmediğinde)' }, { key: 'dp', label: 'Doğru pozitif', type: 'text', def: '' }, { key: 'yn', label: 'Yanlış negatif', type: 'text', def: '' }, { key: 'yp', label: 'Yanlış pozitif', type: 'text', def: '' }, { key: 'dn', label: 'Doğru negatif', type: 'text', def: '' }],
  run(sp) {
    const o = sp.o, A = DS.get((sp.f.test || [])[0]), B = DS.get((sp.f.state || [])[0]); let H;
    if (A && B) { const kod = (it, s) => it.v.type === 'numeric' ? parseNum(s, 1) : String(s).trim(), a = kod(A, o.tp), b = kod(B, o.sp), rows = allRows().filter(r => !DS.isMiss(A.v, A.col[r]) && !DS.isMiss(B.v, B.col[r])), say = (x, y) => rows.filter(r => (A.col[r] === a) === x && (B.col[r] === b) === y).length; H = [say(true, true), say(false, true), say(true, false), say(false, false)]; }
    else if (A || B) return [{ t: 'note', text: 'Hem test sonucu hem gerçek durum sütununu seçin.' }];
    else { H = ['dp', 'yn', 'yp', 'dn'].map(k => String(o[k] ?? '').trim() === '' ? NaN : parseNum(o[k], NaN)); if (H.every(x => !isFinite(x))) return [{ t: 'hint', text: 'Test sonucu ile gerçek durum sütunlarını seçin ya da dört hücre sayısını yazın.' }]; if (H.some(x => !(x >= 0) || Math.round(x) !== x)) return [{ t: 'note', text: 'Dört hücre de sıfır ya da pozitif tam sayı olmalı.' }]; }
    const [DP, YN, YP, DN] = H; if (!(DP + YN) || !(YP + DN)) return [{ t: 'note', text: 'Gerçek durumda hem pozitif hem negatif kişi bulunmalı; pozitif kodu kontrol edin.' }];
    const T = ST.tani(DP, YN, YP, DN, yayginlik(o.yay)), ga = u => DL`%95 GA [${apaR(u.lo, 3)}, ${apaR(u.hi, 3)}]`;
    return [{ t: 'table', title: 'Test Sonucu × Gerçek Durum', head: [['', 'Durum pozitif', 'Durum negatif', 'Toplam']], rows: [[cell('Test pozitif', 'rh'), DP, YP, DP + YP], [cell('Test negatif', 'rh'), YN, DN, YN + DN], [cell('Toplam', 'rh'), T.H, T.S, T.n]], rh: 1, sep: [2] }, taniTablo(T, 'Tanı Ölçütleri'),
      { t: 'apa', text: DL`Testin duyarlılığı ${apaR(T.duy.v, 3)} (${ga(T.duy)}), özgüllüğü ${apaR(T.ozg.v, 3)} (${ga(T.ozg)}) bulunmuştur (<i>N</i> = ${T.n}).` + (isFinite(T.ppd.v) && isFinite(T.npd.v) ? DL` Pozitif öngörü değeri ${apaR(T.ppd.v, 3)}, negatif öngörü değeri ${apaR(T.npd.v, 3)} olarak hesaplanmıştır.` : '') + (isFinite(T.lrA.v) && isFinite(T.lrE.v) ? DL` Olabilirlik oranları LR+ = ${apaN(T.lrA.v)} ve LR− = ${apaN(T.lrE.v)} düzeyindedir.` : '') }];
  }
};

/* ---------- çok puanlayıcılı uyum ---------- */
AN.uyumk = {
  title: 'Çok Puanlayıcılı Uyum (Fleiss κ, Krippendorff α)', group: 'Ölçek ve Boyut İndirgeme', icon: 'κ', keys: 'fleiss kappa krippendorff alfa alpha puanlayıcılar arası uyum kodlayıcı güvenirliği gözlemci inter rater reliability ikiden çok üç kodlayıcı hakem',
  help: '<p><b>Ne zaman?</b> İkiden çok kişi (kodlayıcı, gözlemci, hakem) aynı birimleri puanladığında. İki kodlayıcıda da çalışır.</p><p><b>Veri düzeni:</b> Her satır bir birim (makale, görüntü, yanıt), her sütun bir puanlayıcı.</p><p><b>Hangisi?</b> Fleiss kappa kategorik kararlar içindir ve eksiksiz satır ister. Krippendorff alfa eksik puanı kabul eder; sıralı ve aralıklı ölçeklerde ölçüm düzeyini seçin. Alfa için yaygın ölçüt: .80 ve üzeri güvenilir, .667–.80 arası temkinli yorum (Krippendorff, 2004).</p>',
  fields: [{ key: 'puan', label: 'Puanlayıcı sütunları', multi: true, min: 2 }],
  opts: [{ key: 'duzey', label: 'Ölçüm düzeyi (Krippendorff)', type: 'select', def: 'nominal', choices: [['nominal', 'Sınıflama'], ['ordinal', 'Sıralama'], ['interval', 'Aralık'], ['ratio', 'Oran']] }, { key: 'kat', label: 'Kategori bazında kappa', def: true }, { key: 'B', label: 'Alfa güven aralığı için bootstrap sayısı', type: 'text', def: '1000' }, { key: 'seed', label: 'Rastgele tohum', type: 'text', def: '1' }],
  run(sp) {
    const o = sp.o, U = (sp.f.puan || []).map(DS.get).filter(Boolean); if (U.length < 2) return [];
    if (new Set(U.map(x => x.v.type)).size > 1) return [{ t: 'note', text: 'Puanlayıcı sütunlarının hepsi aynı türde (sayısal ya da metin) olmalı.' }];
    if (o.duzey !== 'nominal' && U.some(x => x.v.type !== 'numeric')) return [{ t: 'note', text: 'Sıralama, aralık ve oran düzeyi için sütunlar sayısal olmalı.' }];
    const deg = r => U.map(it => DS.isMiss(it.v, it.col[r]) ? null : typeof it.col[r] === 'string' ? it.col[r].trim() : it.col[r]), D = allRows().map(deg), cok = D.map(r => r.filter(x => x !== null && x !== '')), tam = cok.filter(r => r.length === U.length), kul = cok.filter(r => r.length > 1);
    if (kul.length < 2) return [{ t: 'note', text: 'En az iki birimde iki ya da daha çok puan bulunmalı.' }]; if (new Set(kul.flat()).size < 2) return [{ t: 'note', text: 'Bütün puanlar aynı kategoride; uyum katsayısı tanımsızdır.' }];
    const F = tam.length > 1 && new Set(tam.flat()).size > 1 ? ST.fleiss(tam) : null, a = ST.kripp(kul, o.duzey), B = Math.min(10000, Math.max(0, parseInt(o.B) || 0)), seed = parseInt(o.seed) || 1, ga = B >= 100 ? ST.krippBoot(kul, o.duzey, B, seed) : null, ad = { nominal: 'sınıflama', ordinal: 'sıralama', interval: 'aralık', ratio: 'oran' }[o.duzey];
    const yor = k => k < 0 ? 'şans düzeyinin altında' : k < .2 ? 'zayıf' : k < .4 ? 'düşük-orta' : k < .6 ? 'orta' : k < .8 ? 'iyi' : 'çok iyi', L = c => DS.lab(U[0].v, c);
    const out = [{ t: 'table', title: 'Vaka İşleme Özeti', head: [['', 'Değer']], rows: [[cell('Puanlayıcı sayısı', 'rh'), U.length], [cell('Birim sayısı (en az iki puanı olan)', 'rh'), kul.length], [cell('Eksiksiz puanlanan birim (Fleiss kappa)', 'rh'), tam.length], [cell('Hesaba katılmayan satır', 'rh'), D.length - kul.length]], rh: 1 }];
    if (F) { out.push({ t: 'table', title: 'Fleiss Kappa', head: [['', 'κ', 'Std. hata', 'z', 'p', 'Gözlenen uyum', 'Beklenen uyum']], rows: [[cell('Bütün kategoriler', 'rh'), fmtN(F.k), fmtN(F.se0), fmtN(F.z), sigC(F.p), fmtN(F.Po), fmtN(F.Pe)]], rh: 1, foot: ['Standart hata, uyumun yalnız şansa bağlı olduğu varsayımı altında hesaplanır (Fleiss vd., 1979).'] });
      if (o.kat) out.push({ t: 'table', title: 'Kategori Bazında Kappa', head: [['Kategori', 'Seçilme oranı', 'κ', 'z', 'p']], rows: F.kat.slice().sort((x, y) => typeof x.c === 'number' ? x.c - y.c : String(x.c).localeCompare(String(y.c), 'tr')).map(x => [cell(L(x.c), 'rh'), fmtN(x.oran), fmtN(x.k), fmtN(x.z), sigC(x.p)]), rh: 1 }); }
    else out.push({ t: 'note', text: 'Fleiss kappa için bütün puanlayıcıların puanladığı ve en az iki farklı kategori içeren birimler gerekir; bu veride yalnız Krippendorff alfa verildi.' });
    out.push({ t: 'table', title: 'Krippendorff Alfa', head: [['Ölçüm düzeyi', 'α', ...(ga ? ['%95 GA alt', '%95 GA üst'] : []), 'Gözlenen uyumsuzluk', 'Beklenen uyumsuzluk']], rows: [[cell({ nominal: 'Sınıflama (nominal)', ordinal: 'Sıralama (ordinal)', interval: 'Aralık (interval)', ratio: 'Oran (ratio)' }[o.duzey], 'rh'), fmtN(a.a), ...(ga ? [fmtN(ga.lo), fmtN(ga.hi)] : []), fmtN(a.Do), fmtN(a.De)]], rh: 1, foot: [ga ? DL`Güven aralığı: birimler üzerinden yüzdelik bootstrap (B = ${ga.B}, tohum = ${seed}).` : '', 'Ölçüt: α ≥ .80 güvenilir, .667–.80 temkinli yorum (Krippendorff, 2004).'].filter(Boolean) });
    out.push({ t: 'apa', text: (F ? DL`${U.length} puanlayıcının ${F.N} birim üzerindeki uyumu Fleiss kappa katsayısıyla incelenmiştir, κ = ${apaR(F.k)}, <i>z</i> = ${apaN(F.z)}, ${apaP(F.p)}. Landis ve Koch (1977) ölçütlerine göre uyum ${yor(F.k)} düzeydedir. ` : '') + DL`Krippendorff alfa katsayısı (${ad} düzeyi, ${a.birim} birim) ${apaR(a.a)}${ga ? DL` (%95 GA [${apaR(ga.lo)}, ${apaR(ga.hi)}])` : ''} bulunmuştur; bu değer ${a.a >= .8 ? 'yeterli güvenirliğe' : a.a >= .667 ? 'yalnız temkinli sonuçlara izin veren bir güvenirliğe' : 'yetersiz güvenirliğe'} işaret eder.` });
    return out;
  }
};

/* ---------- kapsam geçerliği: Aiken V ---------- */
(() => { const d = AN.kgo; d.title = 'Kapsam Geçerliği (Lawshe KGO / KGİ, Aiken V)'; d.keys += ' aiken v'; d.opts.find(x => x.key === 'yon').choices.push(['aiken', 'Aiken V (dereceli puan)']);
  d.opts.push({ key: 'alt', label: 'Aiken: ölçeğin en düşük puanı', type: 'text', def: '1' }, { key: 'ust', label: 'Aiken: ölçeğin en yüksek puanı', type: 'text', def: '4' });
  d.help += '<p><b>Aiken V:</b> Uzmanların 1–4 ya da 1–5 gibi dereceli puanlarından madde başına 0 ile 1 arasında bir katsayı üretir. Ölçeğinizin en düşük ve en yüksek puanını yazın.</p>';
  const r0 = d.run; d.run = function (sp) { if (sp.o.yon !== 'aiken') return r0.call(this, sp); const U = (sp.f.uz || []).map(DS.get).filter(Boolean), A = (sp.f.ad || []).map(DS.get)[0], lo = parseNum(sp.o.alt, 1), hi = parseNum(sp.o.ust, 4); if (U.length < 2) return [];
    if (!(hi > lo) || Math.round(hi - lo) !== hi - lo) return [{ t: 'note', text: 'En yüksek puan en düşük puandan büyük olmalı ve puanlar birer birer artmalı.' }];
    const rows = allRows().filter(r => U.some(it => validNum(it, r))), V = rows.map(r => U.filter(it => validNum(it, r)).map(it => it.col[r])); if (!rows.length) return [];
    if (V.some(v => v.some(x => x < lo || x > hi || Math.round(x - lo) !== x - lo))) return [{ t: 'note', text: DL`Bazı puanlar ${lo}–${hi} ölçeğinin dışında ya da ara değer. En düşük ve en yüksek puanı kontrol edin.` }];
    const R = V.map((v, i) => Object.assign({ r: rows[i] }, ST.aiken(v, lo, hi))), ort = ST.mean(R.map(x => x.V)), iyi = R.filter(x => x.p < .05).length;
    return [{ t: 'table', title: 'Aiken V Katsayıları', head: [['Madde', 'Uzman', 'V', '%95 GA alt', '%95 GA üst', 'p', 'Karar']], rows: R.map(x => [cell(A ? String(DS.lab(A.v, A.col[x.r])) : DL`Madde ${x.r + 1}`, 'rh'), x.k, fmtN(x.V), fmtN(x.lo), fmtN(x.hi), sigC(x.p), cell(x.p < .05 ? 'korunur' : 'gözden geçir', x.p < .05 ? '' : 'bad')]), rh: 1, foot: [DL`V = Σ(puan − ${lo}) / [uzman sayısı × ${hi - lo}] (Aiken, 1985). p, puanların rastgele verildiği varsayımı altında tek yönlü kesin olasılıktır; güven aralığı Penfield ve Giacobbi (2004) yöntemiyledir.`] },
      { t: 'apa', text: DL`Kapsam geçerliği için ${U.length} uzmanın ${lo}–${hi} arası puanlarından Aiken V katsayıları hesaplanmıştır. Katsayılar ${apaR(Math.min(...R.map(x => x.V)))} ile ${apaR(Math.max(...R.map(x => x.V)))} arasında değişmiş, ortalama ${apaR(ort)} bulunmuştur; ${R.length} maddeden ${iyi} madde .05 düzeyinde anlamlıdır (Aiken, 1985).` }]; };
})();

/* ---------- p değeri düzeltmeleri ---------- */
AN.anova.opts.find(x => x.key === 'ph').choices.splice(3, 0, ['holm', 'Holm'], ['bh', 'Benjamini-Hochberg (yanlış keşif oranı)']); AN.anova.keys += ' holm benjamini hochberg fdr';
(() => { const d = AN.anova, r0 = d.run; d.run = function (sp) { const out = r0.call(this, sp); if (['holm', 'bh'].includes(sp.o.ph)) out.forEach(b => { if (b.t === 'table' && b.sub && b.rh === 2 && b.foot) b.foot = [...b.foot, 'p değerleri düzeltilmiştir; güven aralıkları düzeltilmemiş (LSD) aralıklardır.']; }); return out; }; })();
AN.pduz = {
  title: 'Çoklu Test Düzeltmesi (Bonferroni, Holm, BH)', group: 'Ortalamaları Karşılaştır', icon: 'p*', noData: true, keys: 'p değeri düzeltme düzeltilmiş çoklu karşılaştırma bonferroni holm benjamini hochberg fdr yanlış keşif oranı tip 1 hata adjusted p value',
  help: '<p><b>Ne zaman?</b> Aynı çalışmada birden çok test yaptığınızda. Test sayısı arttıkça yalnız şansla anlamlı sonuç çıkma olasılığı büyür; bu araç p değerlerini buna göre düzeltir.</p><p><b>Hangisi?</b> Holm, Bonferroni kadar güvenli ama daha güçlüdür; çoğu tezde Holm yeterlidir. Benjamini-Hochberg çok sayıda testte (ör. onlarca değişken) yanlış keşif oranını denetler.</p><p>p değerlerini kutuya yazın ya da veri sütunundan seçin.</p>',
  fields: [{ key: 'p', label: 'p değerleri sütunu (isteğe bağlı)', multi: false, min: 0, opt: true, numeric: true }, { key: 'ad', label: 'Test adları sütunu (isteğe bağlı)', multi: false, min: 0, opt: true }],
  opts: [{ key: 'liste', label: 'p değerleri (boşluk ya da noktalı virgülle)', type: 'text', def: '' }, { key: 'yon', label: 'Yorumda kullanılacak yöntem', type: 'select', def: 'holm', choices: [['holm', 'Holm'], ['bonf', 'Bonferroni'], ['bh', 'Benjamini-Hochberg']] }, { key: 'a', label: 'Anlamlılık düzeyi', type: 'select', def: '0.05', choices: [['0.05', '.05'], ['0.01', '.01'], ['0.1', '.10']] }],
  run(sp) {
    const o = sp.o, a = +o.a || .05, C = DS.get((sp.f.p || [])[0]), A = DS.get((sp.f.ad || [])[0]); let P, ad;
    if (C) { const r = allRows().filter(q => validNum(C, q)); P = r.map(q => C.col[q]); ad = r.map((q, i) => A && !DS.isMiss(A.v, A.col[q]) ? String(DS.lab(A.v, A.col[q])) : DL`Test ${i + 1}`); }
    else { /* "0,012; .03" ve "0.012, 0.03" yazımlarının ikisi de okunur; "<.001" → .001 */
      const s = String(o.liste || '').trim(), par = (/[;\s]/.test(s) ? s.split(/[;\s]+/) : /\./.test(s) || (s.match(/,/g) || []).length > 1 ? s.split(',') : [s]).map(x => x.replace(/^[<=p]+/i, '').replace(/,$/, '').replace(',', '.')).filter(Boolean); P = par.map(Number); ad = P.map((_, i) => DL`Test ${i + 1}`); }
    if (!P.length) return [{ t: 'hint', text: 'p değerlerini kutuya yazın (ör. 0.012 0.030 0.041) ya da p değerlerinin bulunduğu sütunu seçin.' }];
    if (P.some(p => !(p >= 0 && p <= 1))) return [{ t: 'note', text: 'p değerleri 0 ile 1 arasında olmalı.' }]; if (P.length < 2) return [{ t: 'note', text: 'Düzeltme için en az iki p değeri gerekir.' }];
    const D = ST.pDuzelt(P), s = x => cell(fmtP(x), x < a ? 'sig' : ''), ham = P.filter(p => p < a).length, kal = D[o.yon].filter(p => p < a).length, yad = { holm: 'Holm', bonf: 'Bonferroni', bh: 'Benjamini-Hochberg' }[o.yon];
    return [{ t: 'table', title: 'Düzeltilmiş p Değerleri', head: [['Test', 'Ham p', 'Bonferroni', 'Holm', 'Benjamini-Hochberg']], rows: P.map((p, i) => [cell(ad[i], 'rh'), s(p), s(D.bonf[i]), s(D.holm[i]), s(D.bh[i])]), rh: 1, foot: [DL`${D.m} test. Bonferroni ve Holm aile düzeyinde hata oranını, Benjamini-Hochberg yanlış keşif oranını denetler.`] },
      { t: 'table', title: 'Anlamlı Kalan Test Sayısı', head: [['Yöntem', 'Anlamlı test']], rows: [['Düzeltmesiz', ham], ['Bonferroni', D.bonf.filter(p => p < a).length], ['Holm', D.holm.filter(p => p < a).length], ['Benjamini-Hochberg', D.bh.filter(p => p < a).length]].map(([x, n]) => [cell(x, 'rh'), `${n} / ${D.m}`]), rh: 1 },
      { t: 'apa', text: DL`Aynı anda ${D.m} hipotez sınandığından p değerleri ${yad} yöntemiyle düzeltilmiştir. Düzeltme öncesinde ${ham} test, düzeltme sonrasında ${kal} test ${String(a).replace(/^0/, '')} düzeyinde anlamlı bulunmuştur.` }];
  }
};
