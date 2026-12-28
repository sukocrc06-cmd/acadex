/* ===== Acadex Stat — Faz 8: akıllı rapor ve denetim (16.12.2026) =====
   DENET   analiz denetçisi: her çıktı çalıştıktan sonra (runOut) aynı veri bağlamında kurallar koşar;
           uyarı (yanlış test / ihlal edilen varsayım), öneri (daha uygun test) ve hakem notu üretir.
           Kartın altında açılır kutu; Rapor → Analiz denetimi tüm oturumu (çoklu test, seçici raporlama) tarar.
   RAPOR   Bulgular bölümü (YÖK tez: "Tablo 4.1." / APA 7 makale: "Tablo 1"), Yöntem bölümü taslağı
           (kaynakçalı, APA 7), Word'e aktarma ve panoya kopyalama. Sayılar yalnız çıktı tablolarından gelir.
   PAKET   yeniden üretilebilir paket (.zip): veri (CSV + SAV), değişken sözlüğü, komut dosyası, proje,
           çıktı (HTML), BENIOKU (sürüm, tarih, SHA-256 özetleri). */

/* ---------- ortak yardımcılar ---------- */
const R8 = {
  sayi(name, rows) { const it = DS.get(name); if (!it) return []; const out = []; for (const r of rows || it.col.keys()) { const x = it.col[r]; if (typeof x === 'number' && isFinite(x) && !DS.isMiss(it.v, x)) out.push(x); } return out; },
  gecerli(names) { const its = names.map(DS.get).filter(Boolean), N = DS.n(), out = []; for (let r = 0; r < N; r++) if (its.every(it => !DS.isMiss(it.v, it.col[r]) && !(it.v.type === 'numeric' && typeof it.col[r] !== 'number'))) out.push(r); return out; },
  gruplar(dep, g, g1, g2) { const D = DS.get(dep), G = DS.get(g); if (!D || !G) return []; const m = new Map(); for (let r = 0; r < D.col.length; r++) { const x = D.col[r], k = G.col[r]; if (DS.isMiss(G.v, k) || typeof x !== 'number' || DS.isMiss(D.v, x)) continue; if (g1 !== undefined && g1 !== '' && g1 !== null && String(k) !== String(g1) && String(k) !== String(g2)) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return [...m.entries()].map(([k, v]) => ({ k, lab: DS.lab(G.v, k), v })); },
  olcum: n => { const it = DS.get(n); return it ? (it.v.type === 'string' ? 'string' : it.v.measure) : null; },
  ad: n => { const it = DS.get(n); return it ? DS.title(it.v) : n; },
  normalDegil(x) { if (x.length < 3 || x.length > 5000) return false; const s = ST.shapiroWilk(x); return !!(s && s.p < .05); },
  r: x => R8.ff(x).replace(/^(−?)0\./, '$1.'),
  ff: (x, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace('-', '−'),
  /* Türkçe bulunma eki: "Tablo 4.1'de", "Tablo 3'te" (son sayı okunuşuna göre) */
  ek(no) { const s = String(no).split('.').pop(), n = parseInt(s, 10) || 0, son = n % 10, on = n % 100; let e;
    if (son) e = { 1: 'de', 2: 'de', 3: 'te', 4: 'te', 5: 'te', 6: 'da', 7: 'de', 8: 'de', 9: 'da' }[son];
    else if (on) e = { 10: 'da', 20: 'de', 30: 'da', 40: 'ta', 50: 'de', 60: 'ta', 70: 'te', 80: 'de', 90: 'da' }[on]; else e = 'de';
    return `${no}'${e}`; },
  p: v => { const s = fmtP(v); return s.startsWith('<') ? 'p ' + s : 'p = ' + s; }
};

/* ---------- analiz denetçisi ---------- */
const DENET = {
  acik: true,
  K: { u: 'uyarı', o: 'öneri', h: 'hakem notu' },
  kural: {},
  calistir(o) {
    const def = AN[o.aid]; if (!def || def.group === 'Veri' || /^c_/.test(o.aid) || ['power', 'gb', 'pivot'].includes(o.aid)) return [];
    if (!o.blocks || (o.blocks.length === 1 && o.blocks[0].t === 'hint')) return [];
    const L = [], f = o.sp.f, op = o.sp.o, ek = (t, m) => L.push({ t, m });
    /* ortak: eksik veri kaybı, filtre ve ağırlık */
    const tum = [...new Set(Object.values(f).flat())].filter(n => DS.get(n));
    if (tum.length && !['freq', 'mva', 'mi', 'quality'].includes(o.aid)) { const n0 = DS.n(), n1 = R8.gecerli(tum).length; if (n0 && (n0 - n1) / n0 > .10) ek('u', `Eksik veri nedeniyle ${n0 - n1} vaka (%${Math.round(100 * (n0 - n1) / n0)}) bu analizin dışında kaldı. Kayıp oranını raporlayın; örüntüyü <b>Eksik değer analizi (Little MCAR)</b> ile inceleyin, gerekirse <b>Çoklu atama</b> düşünün.`); }
    if (S.ds.filter || (o.ctx && o.ctx.filter)) ek('h', 'Bu çıktıda vakalar süzülmüş. Dışlama ölçütünü ve dışarıda kalan vaka sayısını yöntem bölümünde açıkça yazın.');
    if (S.ds.weight) ek('h', 'Ağırlıklandırma etkin: ağırlık değişkenini ve gerekçesini raporlayın; ağırlıklı N ile ham N farklıdır.');
    try { const k = DENET.kural[o.aid]; if (k) k(f, op, ek, o); } catch (e) { console.warn('denetçi', o.aid, e); }
    return L;
  },
  html(o) {
    if (!DENET.acik || !o.denet) return '';
    if (!o.denet.length) return (o.blocks || []).some(b => b.t === 'table') && !/^c_/.test(o.aid) && AN[o.aid].group !== 'Veri' ? `<div class="denet temiz"><span class="dn-ik">✓</span> Analiz denetçisi belirgin bir sorun bulmadı.</div>` : '';
    const say = k => o.denet.filter(x => x.t === k).length, parca = ['u', 'o', 'h'].filter(k => say(k)).map(k => `${say(k)} ${DENET.K[k]}`).join(' · ');
    return `<details class="denet${say('u') ? ' var-u' : ''}"${say('u') ? ' open' : ''}><summary><span class="dn-ik">◎</span> Analiz denetçisi · ${parca}</summary><ul>${o.denet.map(x => `<li class="dn-${x.t}"><span class="dn-e">${DENET.K[x.t]}</span>${x.m}</li>`).join('')}</ul></details>`;
  },
  /* oturum düzeyi: çoklu test, seçici raporlama */
  oturum() {
    const L = [], testler = S.outputs.filter(o => AN[o.aid] && !['freq', 'desc', 'explore', 'quality', 'power', 'reliab', 'efa', 'mva'].includes(o.aid) && !/^c_/.test(o.aid) && AN[o.aid].group !== 'Veri');
    if (testler.length >= 6) L.push({ t: 'h', m: `Oturumda ${testler.length} çıkarımsal analiz var. Hepsi aynı hipotez ailesindeyse çoklu karşılaştırma düzeltmesi (Holm ya da Bonferroni) uygulayın veya keşfedici analizleri ayrı raporlayın.` });
    const bag = new Map(); S.outputs.forEach(o => { const dep = (o.sp.f.dep || o.sp.f.vars || [])[0]; if (!dep) return; const k = dep + '|' + (o.sp.f.g || o.sp.f.f || o.sp.f.ind || [''])[0]; if (!bag.has(k)) bag.set(k, []); bag.get(k).push(o); });
    bag.forEach((os, k) => { const aids = new Set(os.map(o => o.aid)); const filtreler = new Set(os.map(o => JSON.stringify((o.ctx && o.ctx.filter) || null)));
      if (os.length > 1 && filtreler.size > 1) L.push({ t: 'u', m: `<b>${esc(R8.ad(k.split('|')[0]))}</b> aynı karşılaştırmada farklı vaka süzgeçleriyle birden çok kez analiz edilmiş. Yalnız anlamlı çıkanı raporlamak seçici raporlama (p-hacking) sayılır; tüm denemeleri ya da önceden belirlenen tek analizi raporlayın.` });
      const par = ['tind', 'anova'].some(a => aids.has(a)), npar = ['mw', 'kw'].some(a => aids.has(a)); if (par && npar) L.push({ t: 'h', m: `<b>${esc(R8.ad(k.split('|')[0]))}</b> için hem parametrik hem parametrik olmayan test çalıştırılmış. Hangisinin neden birincil analiz olduğunu (varsayım sonucu) yöntemde belirtin; ikisini de raporlamak şeffaflığı artırır.` }); });
    return L;
  }
};
const DK = DENET.kural;
const efKontrol = (op, ek) => { if (op.eff === false) ek('h', 'Etki büyüklüğü kapalı. Hakemler p değerinin yanında etki büyüklüğü (Cohen d, η²) ister; seçeneklerden açın.'); };
DK.tind = (f, op, ek) => { const dep = (f.vars || [])[0], g = (f.g || [])[0]; if (!dep || !g) return;
  const tum = R8.gruplar(dep, g); if (tum.length > 2 && (op.g1 === '' || op.g1 === undefined)) ek('u', `<b>${esc(R8.ad(g))}</b> değişkeninde ${tum.length} grup var; t-testi iki grup içindir. Grup kodlarını girin ya da <b>Tek yönlü ANOVA</b> kullanın.`);
  (f.vars || []).forEach(d => { const G = R8.gruplar(d, g, op.g1, op.g2).slice(0, 2); if (G.length < 2) return; const o = R8.olcum(d);
    if (o === 'ordinal' || o === 'nominal') ek('o', `<b>${esc(R8.ad(d))}</b> ${o === 'ordinal' ? 'sıralı' : 'nominal'} ölçekte. Tek bir Likert maddesi için <b>Mann-Whitney U</b> daha uygundur.`);
    const kucuk = G.filter(x => x.v.length < 30), bozuk = kucuk.filter(x => R8.normalDegil(x.v)); if (bozuk.length) ek('o', `<b>${esc(R8.ad(d))}</b>: ${bozuk.map(x => esc(String(x.lab))).join(', ')} grubunda n &lt; 30 ve Shapiro-Wilk p &lt; .05. Normallik varsayımı zayıf; <b>Mann-Whitney U</b> ile doğrulayın.`);
    const lv = ST.levene(G.map(x => x.v)); if (lv && lv.p < .05) ek('h', `<b>${esc(R8.ad(d))}</b>: Levene ${R8.p(lv.p)}; varyanslar homojen değil. "Eşit varyans varsayılmaz" (Welch) satırını raporlayın.`);
    const n = G.map(x => x.v.length); if (Math.max(...n) / Math.min(...n) > 3) ek('h', `Grup büyüklükleri çok dengesiz (${n.join(' / ')}); Welch satırını raporlamak daha güvenlidir.`); });
  efKontrol(op, ek); };
DK.mw = (f, op, ek) => { const g = (f.g || [])[0]; if (g && R8.gruplar((f.vars || [])[0], g).length > 2 && !op.g1) ek('u', `<b>${esc(R8.ad(g))}</b> değişkeninde ikiden çok grup var; grup kodlarını girin ya da <b>Kruskal-Wallis</b> kullanın.`);
  ek('h', 'Mann-Whitney sonucunu medyanlar (ya da sıra ortalamaları) ve etki büyüklüğü r = z/√N ile birlikte raporlayın.'); };
DK.anova = (f, op, ek) => { const g = (f.f || [])[0]; if (!g) return;
  (f.dep || []).forEach(d => { const G = R8.gruplar(d, g); if (G.length < 2) return;
    if (G.length === 2) ek('o', `<b>${esc(R8.ad(g))}</b> yalnız iki grup içeriyor; <b>bağımsız örneklem t-testi</b> aynı sonucu verir ve okuru daha kolaydır.`);
    if (G.length > 8) ek('u', `<b>${esc(R8.ad(g))}</b> ${G.length} kategori içeriyor; bu bir faktörden çok sürekli değişken olabilir. Ölçüm düzeyini kontrol edin.`);
    const az = G.filter(x => x.v.length < 10); if (az.length) ek('u', `${az.map(x => esc(String(x.lab))).join(', ')} grubunda 10'dan az vaka var. Küçük grupları birleştirmeyi ya da <b>Kruskal-Wallis</b> kullanmayı düşünün.`);
    const bozuk = G.filter(x => x.v.length < 30 && R8.normalDegil(x.v)); if (bozuk.length) ek('o', `<b>${esc(R8.ad(d))}</b>: küçük gruplarda (${bozuk.map(x => esc(String(x.lab))).join(', ')}) normallik bozuk. <b>Kruskal-Wallis</b> ile doğrulayın.`);
    const lv = ST.levene(G.map(x => x.v)), a = ST.anova1(G.map(x => x.v));
    if (lv && lv.p < .05 && !['gh', 'auto', 'dunnett'].includes(op.ph)) ek('u', `Varyanslar homojen değil (Levene ${R8.p(lv.p)}) ama post hoc ${esc(op.ph)} seçili. <b>Welch F</b> ve <b>Games-Howell</b> raporlayın.`);
    else if (lv && lv.p < .05) ek('h', 'Varyanslar homojen değil: klasik F yerine Welch (ya da Brown-Forsythe) satırını raporlayın.');
    if (a && a.p < .05 && G.length > 2 && op.ph === 'none') ek('u', 'ANOVA anlamlı ama post hoc kapalı. Hangi grupların farklı olduğunu göstermek için bir çoklu karşılaştırma testi seçin.'); });
  efKontrol(op, ek); };
DK.kw = (f, op, ek) => { if (op.pairs === false) ek('u', 'Kruskal-Wallis anlamlıysa hangi grupların farklı olduğunu göstermek için ikili karşılaştırmaları (Bonferroni düzeltmeli) açın.'); };
DK.tpair = (f, op, ek) => { (f.a || []).forEach((a, i) => { const b = (f.b || [])[i]; if (!b) return; const rows = R8.gecerli([a, b]), A = DS.get(a), B = DS.get(b), d = rows.map(r => B.col[r] - A.col[r]);
  if (d.length < 30 && R8.normalDegil(d)) ek('o', `<b>${esc(R8.ad(a))} – ${esc(R8.ad(b))}</b> farkları normal dağılmıyor (n = ${d.length}). <b>Wilcoxon işaretli sıralar</b> testiyle doğrulayın.`);
  if ([a, b].some(n => ['ordinal', 'nominal'].includes(R8.olcum(n)))) ek('o', 'Ölçümlerden biri sıralı/nominal; Wilcoxon testi daha uygundur.'); }); };
DK.t1 = (f, op, ek) => { (f.vars || []).forEach(v => { const x = R8.sayi(v); if (x.length < 30 && R8.normalDegil(x)) ek('o', `<b>${esc(R8.ad(v))}</b> normal dağılmıyor (n = ${x.length}); tek örneklem Wilcoxon (işaret) testini düşünün.`); }); };
DK.corr = (f, op, ek) => { const v = f.vars || [], ord = v.filter(n => ['ordinal', 'nominal'].includes(R8.olcum(n)));
  if (op.pearson !== false && ord.length) ek('o', `${ord.map(n => '<b>' + esc(R8.ad(n)) + '</b>').join(', ')} sıralı/nominal ölçekte. Pearson yerine (ya da yanında) <b>Spearman</b> korelasyonunu raporlayın.`);
  const ciftt = v.length * (v.length - 1) / 2; if (ciftt > 10) ek('h', `${ciftt} korelasyon birlikte sınanıyor; tesadüfen anlamlı çıkanlar olabilir. Holm/Bonferroni düzeltmesi ya da keşfedici olduğunu belirtme önerilir.`);
  const n = R8.gecerli(v).length; if (n < 30) ek('h', `Örneklem küçük (n = ${n}); korelasyonların güven aralıkları geniştir, güç düşüktür.`);
  if (op.pearson !== false) v.forEach(n => { const x = R8.sayi(n); if (x.length >= 3 && x.length < 50 && R8.normalDegil(x)) ek('o', `<b>${esc(R8.ad(n))}</b> normal dağılmıyor; Pearson aykırı değerlere duyarlıdır, Spearman ile karşılaştırın.`); }); };
DK.linreg = (f, op, ek) => { const y = (f.dep || [])[0]; if (!y) return; const X = [...(f.b1 || []), ...(f.b2 || []), ...(f.b3 || [])], rows = R8.gecerli([y, ...X]), n = rows.length, m = X.length;
  if (R8.olcum(y) !== 'scale') ek('o', `Bağımlı değişken <b>${esc(R8.ad(y))}</b> ölçek düzeyinde değil. İkili ise <b>lojistik</b>, sıralı ise <b>sıralı lojistik regresyon</b> daha uygundur.`);
  if (m && n < 50 + 8 * m) ek('u', `Örneklem (n = ${n}) ${m} yordayıcı için küçük; Tabachnick ve Fidell (2013) en az N ≥ 50 + 8m = ${50 + 8 * m} önerir.`);
  if (m >= 2 && n > m + 2) { const its = X.map(DS.get), C = its.map(a => rows.map(r => a.col[r])), Rm = C.map((a, i) => C.map((b, j) => i === j ? 1 : ST.pearson(a, b).r)), Ri = LA.inv(Rm); X.forEach((x, j) => { const vif = Ri ? Ri[j][j] : Infinity; /* VIF = R⁻¹ köşegeni (yordayıcılar arası korelasyon matrisi) */
    if (vif > 10) ek('u', `<b>${esc(R8.ad(x))}</b> için VIF = ${R8.ff(vif)}: ciddi çoklu bağlantı. Değişkeni çıkarmayı ya da birleştirmeyi düşünün.`); else if (vif > 5) ek('h', `<b>${esc(R8.ad(x))}</b> için VIF = ${R8.ff(vif)} (5'in üzerinde); çoklu bağlantıyı tartışın.`); }); }
  if (op.method && op.method !== 'enter') ek('h', 'Adımsal (stepwise/ileri/geri) seçim yayınlarda sıkça eleştirilir: p değerleri ve R² iyimser çıkar. Kuramsal sıraya dayalı <b>hiyerarşik</b> (blok) giriş tercih edin ya da keşfedici olduğunu belirtin.');
  if (op.diag === false && op.plots === false) ek('h', 'Artık tanılamaları kapalı. Normallik, eş varyans ve Durbin-Watson değerlerini raporlamak için tanılamaları açın.'); };
DK.logit = (f, op, ek) => { const y = (f.dep || [])[0]; if (!y) return; const X = [...(f.covs || []), ...(f.cats || [])], rows = R8.gecerli([y, ...X]), Y = DS.get(y), c = DS.cats(Y.v, Y.col, rows);
  if (c.length !== 2) { ek('u', `Bağımlı değişkende ${c.length} kategori var; ikili lojistik regresyon iki kategori ister.`); return; }
  let p = (f.covs || []).length; (f.cats || []).forEach(n => { const it = DS.get(n); p += Math.max(1, DS.cats(it.v, it.col, rows).length - 1); }); const az = Math.min(...c.map(x => x.n)), epv = p ? az / p : Infinity;
  if (epv < 10) ek('u', `Yordayıcı başına düşen olay sayısı ${R8.ff(epv, 1)} (en küçük kategori ${az}, ${p} parametre). Peduzzi ve ark. (1996) en az 10 önerir; yordayıcı sayısını azaltın.`);
  ek('h', 'Odds oranlarını %95 güven aralığıyla ve modelin sınıflama başarısını / Hosmer-Lemeshow sonucunu birlikte raporlayın.'); };
DK.crosstab = (f, op, ek) => { const a = (f.row || [])[0], b = (f.col || [])[0]; if (!a || !b) return; const rows = R8.gecerli([a, b]), A = DS.get(a), B = DS.get(b), ca = DS.cats(A.v, A.col, rows), cb = DS.cats(B.v, B.col, rows), N = rows.length; if (!N) return;
  let az = 0, en = Infinity; ca.forEach(x => cb.forEach(y => { const e = x.n * y.n / N; if (e < 5) az++; en = Math.min(en, e); })); const top = ca.length * cb.length;
  if (en < 1 || az / top > .20) ek('u', `Beklenen frekansı 5'ten küçük göze oranı %${Math.round(100 * az / top)} (en küçük ${R8.ff(en)}). Ki-kare varsayımı ihlal ediliyor: ${top === 4 ? '<b>Fisher kesin testi</b> sonucunu raporlayın' : 'seyrek kategorileri birleştirin ya da kesin test (Monte Carlo) kullanın'}.`);
  if (top === 4 && !op.risk) ek('h', '2×2 tabloda odds oranı ya da göreli risk (Risk seçeneği) ve phi katsayısı etki büyüklüğü olarak beklenir.');
  else if (!op.meas) ek('h', 'Ki-kare anlamlıysa ilişkinin gücünü göstermek için Cramér V raporlayın (Ölçüler seçeneği).'); };
DK.reliab = (f, op, ek) => { const it = f.items || []; if (it.length < 3) { ek('u', 'Güvenirlik için en az üç madde gerekir.'); return; } const rows = R8.gecerli(it), I = it.map(DS.get), k = it.length;
  if (rows.length < 2) return; const vs = I.map(x => ST.variance(rows.map(r => x.col[r]))), tot = rows.map(r => I.reduce((s, x) => s + x.col[r], 0)), a = k / (k - 1) * (1 - vs.reduce((s, v) => s + v, 0) / ST.variance(tot));
  if (a < .60) ek('u', `Cronbach α = ${R8.r(a)}; kabul edilebilir sınırın (.70) belirgin altında. Ters kodlanmamış madde, farklı boyutlara ait maddeler ya da az madde sayısı olabilir.`); else if (a < .70) ek('h', `Cronbach α = ${R8.r(a)} (.70'in altında); keşfedici çalışmalarda .60 kabul görebilir ama gerekçelendirin.`); else if (a > .95) ek('h', `Cronbach α = ${R8.r(a)}; .95 üstü maddelerin birbirini tekrar ettiğine işaret edebilir.`);
  if (op.omega === false) ek('h', 'Pek çok dergi artık α ile birlikte McDonald ω ister; seçeneklerden açın.'); };
DK.efa = (f, op, ek) => { const v = f.vars || [], n = R8.gecerli(v).length; if (n < 100) ek('u', `Faktör analizi için örneklem küçük (n = ${n}); en az 100–150, tercihen 200 ve üzeri önerilir.`); if (v.length && n / v.length < 5) ek('u', `Madde başına ${R8.ff(n / v.length, 1)} katılımcı düşüyor; en az 5, tercihen 10 önerilir.`);
  if (op.pa === false && !op.nfix) ek('h', 'Faktör sayısına yalnız özdeğer > 1 kuralıyla karar vermek eleştirilir; <b>paralel analiz</b> sonucunu da raporlayın.');
  if (op.rot === 'varimax' && v.length >= 4) ek('h', 'Psikolojik yapılarda faktörler çoğunlukla ilişkilidir; varimax yerine eğik döndürme (promax/oblimin) daha savunulabilir olabilir.');
  if (op.method === 'pca') ek('h', 'Temel bileşenler analizi bir boyut indirgeme yöntemidir; gizil yapıyı keşfetmek için temel eksen faktörlemesi (PAF) daha uygundur.'); };
DK.freq = (f, op, ek) => { const nom = (f.vars || []).filter(n => ['nominal', 'string'].includes(R8.olcum(n))); if (nom.length && (op.st_mean || op.st_sd)) ek('h', `${nom.map(n => '<b>' + esc(R8.ad(n)) + '</b>').join(', ')} nominal ölçekte; ortalama ve standart sapma anlamlı değildir. Frekans, yüzde ve modu raporlayın (istatistik seçeneklerinden kapatabilirsiniz).`); };
DK.ks1 = (f, op, ek) => ek('o', 'Tek örneklem K-S testi normallik için düşük güçlüdür; <b>Keşfet</b> analizindeki Shapiro-Wilk ve çarpıklık/basıklık değerlerini raporlayın.');
DK.gof = (f, op, ek) => { const x = (f.x || [])[0]; if (!x) return; const it = DS.get(x), c = DS.cats(it.v, it.col, R8.gecerli([x])), N = c.reduce((s, q) => s + q.n, 0); if (c.length && N / c.length < 5) ek('u', `Kategori başına beklenen frekans ${R8.ff(N / c.length)}; 5'in altında olduğu için ki-kare güvenilir değildir.`); };
DK.gee = (f, op, ek) => { const s = (f.subj || [])[0]; if (!s) return; const it = DS.get(s), k = new Set(R8.gecerli([s, ...(f.dep || [])]).map(r => it.col[r])).size; if (k < 20) ek('u', `Yalnız ${k} küme var. Sandviç standart hatalar az kümede küçük çıkma eğilimindedir (en az 20–40 küme önerilir); model tabanlı SH ile karşılaştırın.`); if (op.corr === 'ind') ek('h', 'Bağımsız çalışan korelasyon seçili: katsayılar tutarlıdır ama tekrarlı ölçümlerde değiştirilebilir ya da AR(1) yapı daha verimli olabilir.'); };
DK.mixed = (f, op, ek) => { const g = (f.grp || [])[0]; if (!g) return; const it = DS.get(g), k = new Set(R8.gecerli([g, ...(f.dep || [])]).map(r => it.col[r])).size; if (k < 20 && (f.rsl || []).length) ek('h', `Rastgele eğim ${k} grupla kestiriliyor; varyans bileşenleri az grupta kararsızdır (30 ve üzeri önerilir).`); if (k < 10) ek('u', `Yalnız ${k} grup var; çok düzeyli model yerine grup değişkenini sabit etki olarak almayı düşünün.`); };
DK.twostep = (f, op, ek) => { const n = R8.gecerli([...(f.con || []), ...(f.cat || [])]).length; if (n < 200) ek('h', `Örneklem (${n}) küçük; küme çözümü kararsız olabilir. Vaka sırasını değiştirip (Veri → Vakaları sırala) çözümün kararlılığını kontrol edin.`); ek('h', 'Kümeleri yorumlarken profil tablosunu ve siluet değerini raporlayın; küme adlarını kuramsal olarak gerekçelendirin.'); };
DK.cfa = (f, op, ek) => { const its = [1, 2, 3, 4, 5, 6].flatMap(k => f['f' + k] || []), n = R8.gecerli(its).length; if (n < 200) ek('h', `DFA için örneklem ${n}; 200 ve üzeri önerilir (Kline, 2016). Küçük örneklemde χ² ve RMSEA yanlıdır.`);
  if (its.length && n / its.length < 5) ek('u', `Madde başına ${R8.ff(n / its.length, 1)} katılımcı düşüyor; parametre kestirimleri kararsız olabilir.`); if ((op.hk || '').trim()) ek('h', 'Hata kovaryansı eklendi: her birini kuramsal olarak gerekçelendirin (ör. benzer ifade, ters madde) ve eklemeden önceki uyumu da raporlayın.');
  const sor = S.outputs.some(o => o.aid === 'efa' && (o.sp.f.vars || []).some(v => its.includes(v))); if (sor) ek('h', 'Aynı maddelerle AFA da yapılmış. AFA ve DFA aynı örneklemdeyse DFA bir doğrulama sayılmaz; örneklemi bölün ya da bağımsız örneklem kullanın.'); };
DK.madde = (f, op, ek) => { const n = R8.gecerli(f.items || []).length; if (n * (+op.oran || .27) < 30) ek('h', `Alt ve üst grupların her biri ${Math.round(n * (+op.oran || .27))} kişi; %27 yöntemi için gruplarda en az 30 kişi önerilir.`); };
['meta_es', 'meta_smd', 'meta_kor', 'meta_or'].forEach(a => { DK[a] = (f, op, ek, o) => { const ap = (o.blocks || []).find(b => b.t === 'table' && b.title === 'Heterojenlik'), k = ((o.blocks || []).find(b => b.t === 'table' && b.title === 'Çalışmalar') || { rows: [] }).rows.length, I2 = ap ? parseFloat(String(ap.rows[0][3])) : NaN;
  if (op.model === 'FE' && I2 > 50) ek('u', `I² = %${I2} iken sabit etkiler modeli seçili. Heterojenlik belirgin olduğunda rastgele etkiler modeli daha savunulabilirdir.`);
  if (op.model !== 'FE' && k && k < 5 && !op.kh) ek('h', `Yalnız ${k} çalışma var; τ² kestirimi kararsızdır. Knapp-Hartung düzeltmesini açmayı düşünün.`);
  if (op.model === 'DL') ek('h', 'DerSimonian-Laird τ²\'yi az çalışmada küçük kestirebilir; REML ya da Paule-Mandel önerilir.');
  if (k && k < 10 && op.huni) ek('h', `${k} çalışmada yayın yanlılığı testlerinin gücü düşüktür; sonuçları dikkatle yorumlayın.`); }; });
DK.km = (f, op, ek) => ek('h', 'Medyan sağkalım süresini %95 GA ile, gruplar varsa log-rank sonucunu ve risk altındaki vaka sayılarını raporlayın.');
DK.cox = (f, op, ek) => ek('h', 'Orantılı tehlikeler varsayımının (Schoenfeld artıkları ya da log-eksi-log grafikleri) sınandığını belirtin.');
DK.rmanova = (f, op, ek) => { if ((f.ws || []).length >= 3) ek('h', 'Küresellik (Mauchly) sağlanmıyorsa Greenhouse-Geisser düzeltmeli satırı raporlayın.'); };
DK.proc4 = (f, op, ek) => { if (+op.boot < 5000) ek('h', `Bootstrap örnek sayısı ${op.boot}; dolaylı etki için en az 5000 önerilir (Hayes, 2022).`); if (op.sobel) ek('h', 'Sobel testi küçük örneklemlerde güçsüzdür; çıkarımı bootstrap güven aralığına dayandırın.'); };
DK.proc1 = (f, op, ek) => { if (!op.center) ek('h', 'Etkileşim terimi için X ve W ortalamadan arındırılmadığında alt etkilerin yorumu zorlaşır; "ortalamadan arındır" seçeneğini düşünün.'); };

/* ---------- rapor üretimi ---------- */
const TEST_ADI = { tind: 'bağımsız örneklem t-testi', tpair: 'eşleştirilmiş örneklem t-testi', t1: 'tek örneklem t-testi', anova: 'tek yönlü varyans analizi (ANOVA)', glmuni: 'faktöriyel varyans analizi', manova: 'çok değişkenli varyans analizi (MANOVA)', rmanova: 'tekrarlı ölçümler varyans analizi', rm2: 'iki faktörlü tekrarlı ölçümler varyans analizi', mw: 'Mann-Whitney U testi', wil: 'Wilcoxon işaretli sıralar testi', kw: 'Kruskal-Wallis H testi', fried: 'Friedman testi', crosstab: 'Pearson ki-kare bağımsızlık testi', gof: 'ki-kare uyum iyiliği testi', corr: 'korelasyon analizi', pcorr: 'kısmi korelasyon analizi', linreg: 'çoklu doğrusal regresyon analizi', logit: 'ikili lojistik regresyon analizi', mnlogit: 'multinomial lojistik regresyon analizi', ordreg: 'sıralı lojistik regresyon analizi', reliab: 'güvenirlik analizi', efa: 'açımlayıcı faktör analizi', proc4: 'aracı değişken analizi (PROCESS Model 4)', proc1: 'düzenleyici değişken analizi (PROCESS Model 1)', km: 'Kaplan-Meier sağkalım analizi', cox: 'Cox regresyon analizi', roc: 'ROC analizi', icc: 'sınıf içi korelasyon analizi', means: 'ortalamalar analizi', meta_es: 'meta-analiz', meta_smd: 'meta-analiz (Hedges g)', meta_kor: 'meta-analiz (korelasyon)', meta_or: 'meta-analiz (odds oranı)', pivot: 'pivot tablo', gb: 'grafik', cfa: 'doğrulayıcı faktör analizi (DFA)', madde: 'madde analizi', kgo: 'kapsam geçerliği analizi', uyumk: 'puanlayıcılar arası uyum analizi', tani: 'tanı testi doğruluk analizi', pduz: 'çoklu test düzeltmesi', yuyum: 'ölçüm yöntemi uyum analizi', tost: 'eşdeğerlik testi (TOST)', egilim: 'eğilim skoru analizi', cif: 'yarışan riskler analizi', weib: 'Weibull sağkalım modeli', altgrup: 'alt grup analizi', chow: 'Chow testi', korkar: 'korelasyon karşılaştırma testi', permyuen: 'permütasyon testi ve Yuen testi', kantil: 'kantil regresyon', tobit: 'Tobit regresyonu', conj: 'conjoint analizi', moran: 'Moran I ile mekânsal otokorelasyon analizi', mekreg: 'mekânsal regresyon', bulkes: 'bulanık üyelik tabanlı kestirim', cs_log: 'karmaşık örneklem lojistik regresyon analizi', cs_rs: 'Rao-Scott ki-kare testi', cs_rake: 'ağırlık düzeltme', orndag: 'örneklem büyüklüğü hesabı', mlkar: 'çapraz doğrulamayla model karşılaştırması', cezali: 'cezalı regresyon', orman: 'rastgele orman', gbm: 'gradyan artırma', svm: 'destek vektör makinesi', nbayes: 'naive Bayes sınıflandırması', dbscan: 'DBSCAN kümeleme analizi', did: 'fark-farklar analizi', dif: 'değişen madde işlevi analizi', gee: 'genelleştirilmiş tahmin denklemleri (GEE)', twostep: 'iki aşamalı kümeleme analizi', catreg: 'kategorik regresyon (CATREG)', catpca: 'kategorik temel bileşenler analizi (CATPCA)', cs_desc: 'karmaşık örneklem betimsel analizi', cs_reg: 'karmaşık örneklem regresyon analizi', mixed: 'karma doğrusal model analizi', desc: 'betimsel istatistikler', freq: 'frekans analizi', explore: 'keşfedici veri analizi' };
const RAPOR = {
  baslik(o) { if (o.baslik) return o.baslik; const f = o.sp.f, A = n => R8.ad(n), J = a => a.map(A).join(', '); const d = (f.dep || f.vars || [])[0], g = (f.g || f.f || f.ind || f.fac || [])[0];
    switch (o.aid) {
      case 'tind': case 'mw': case 'anova': case 'kw': case 'medtest': case 'jt': case 'ks2': case 'moses': case 'means': return g ? DL`${J(f.dep || f.vars)} puanlarının ${A(g)} değişkenine göre karşılaştırılması` : AN[o.aid].title;
      case 'glmuni': return DL`${A(f.dep[0])} üzerinde ${J(f.fac || [])} etkileri`;
      case 'tpair': case 'wil': case 'sign': return DL`${J(f.a || [])} ile ${J(f.b || [])} ölçümlerinin karşılaştırılması`;
      case 'corr': case 'pcorr': return DL`${J(f.vars || [])} arasındaki ilişkiler`;
      case 'linreg': case 'logit': case 'mnlogit': case 'ordreg': return DL`${A(f.dep[0])} değişkeninin yordanması`;
      case 'crosstab': return DL`${A(f.row[0])} ile ${A(f.col[0])} arasındaki ilişki`;
      case 'reliab': return 'Ölçeğin güvenirliği'; case 'efa': return 'Ölçeğin faktör yapısı'; case 'cfa': return 'Ölçeğin faktör yapısının doğrulanması'; case 'madde': return 'Madde analizi'; case 'kgo': return 'Kapsam geçerliği';
      case 'proc4': return DL`${A(f.x[0])} ile ${A(f.y[0])} arasındaki ilişkide ${A(f.m[0])} değişkeninin aracı rolü`;
      case 'proc1': return DL`${A(f.x[0])} ile ${A(f.y[0])} arasındaki ilişkide ${A(f.w[0])} değişkeninin düzenleyici rolü`;
      case 'freq': case 'desc': case 'explore': return DL`Betimsel istatistikler: ${J(f.vars || f.dep || [])}`;
      default: return AN[o.aid].title; } },
  ANA_DISI: /Varsayım Kontrol|Vaka İşleme|İşleme Özeti|Homojenli|Normallik Test|Dayanıklı Test|İterasyon|Yakınsama|Eşdoğrusallık Tanı|Model Uyum Bilgisi|Durum İşleme/i,
  /* seçilen çıktılardan yapılandırılmış rapor: [{tip:'b'|'p'|'tablo'|'sekil'|'not', ...}] */
  bulgular(ids, ay) {
    DIL.basla(S.ds); const out = [], tez = ay.bicim === 'tez', no = (tip, i) => tez ? `${ay.bolum}.${i}` : String(i); let tn = 0, sn = 0, bn = 0;
    if (tez) out.push({ tip: 'h1', m: DL`${ay.bolum}. BULGULAR` }); else out.push({ tip: 'h1', m: 'Bulgular' });
    S.outputs.filter(o => ids.includes(o.id)).forEach(o => {
      const bl = (o.blocks || []).map((b, k) => EK.duzen(o, b, k)).filter(b => !b.gizli), tablolar = bl.filter(b => b.t === 'table' && !(ay.ana && RAPOR.ANA_DISI.test(b.trBaslik || b.title || ''))), sekiller = ay.grafik ? bl.map((b, k) => [b, k]).filter(([b]) => b.t === 'chart') : [];
      if (!tablolar.length && !bl.some(b => b.t === 'apa')) return;
      const bas = RAPOR.baslik(o), ilk = tn + 1; bn++; out.push({ tip: 'h2', m: tez ? `${ay.bolum}.${bn}. ${bas}` : bas });
      if (ay.giris && tablolar.length) { const ad = TEST_ADI[o.aid] || AN[o.aid].title.toLocaleLowerCase('tr'), ref = tablolar.length > 1 ? DL`Tablo ${no('t', ilk)} ve Tablo ${R8.ek(no('t', ilk + tablolar.length - 1))}` : DL`Tablo ${R8.ek(no('t', ilk))}`;
        const AMAC = { madde: o.baslik ? DL`${o.baslik.replace(/ madde analizi$/, '')} maddelerinin ayırt ediciliğini incelemek` : 'Maddelerin ayırt ediciliğini incelemek', efa: 'Ölçeğin faktör yapısını belirlemek', cfa: 'Ölçeğin faktör yapısını doğrulamak', reliab: o.baslik && /güvenirliği$/.test(o.baslik) ? DL`${o.baslik.charAt(0).toLocaleUpperCase('tr') + o.baslik.slice(1)}ni belirlemek` : 'Ölçeğin güvenirliğini belirlemek', kgo: 'Maddelerin kapsam geçerliğini belirlemek' }, am = AMAC[o.aid] || bas.charAt(0).toLocaleUpperCase('tr') + bas.slice(1);
        if (DIL.en) out.push({ tip: 'p', html: true, m: `The results of the ${esc(DIL.cevir(TEST_ADI[o.aid] || AN[o.aid].title, true))} are presented in ${tablolar.length > 2 ? `Tables ${no('t', ilk)}–${no('t', ilk + tablolar.length - 1)}` : tablolar.length > 1 ? `Table ${no('t', ilk)} and Table ${no('t', ilk + 1)}` : `Table ${no('t', ilk)}`}.` });
        else out.push({ tip: 'p', m: DL`${am} amacıyla ${ad} yapılmış; sonuçlar ${ref} sunulmuştur.` }); }
      tablolar.forEach(b => { tn++; out.push({ tip: 'tablo', no: no('t', tn), b }); });
      bl.filter(b => b.t === 'apa').forEach(b => out.push({ tip: 'p', m: b.text, html: true }));
      sekiller.forEach(([b, k]) => { sn++; out.push({ tip: 'sekil', no: no('s', sn), b, o, k }); });
    });
    return RAPOR.sonla(out);
  },
  /* 27.12.2026 son adım: çıktı dili İngilizce ise başlık ve cümleler çevrilir (blok metinleri runOut'ta çevrildi); metin içi atıflar seçili kaynakça biçimine uyar */
  sonla(L) { const K = Object.values(KAYNAK); return L.map(x => (x.m === undefined || x.tip === 'kay' ? x : Object.assign({}, x, { m: KAYNAKCA.atif(DIL.en && !x.html ? DIL.cumle(DIL.cevir(x.m)) : x.m, K) }))); },
  /* yöntem bölümü: kullanılan analizlerden "Verilerin Analizi" taslağı */
  yontem(ay) { DIL.basla(S.ds);
    const K = new Set(), P = [], ais = new Set(S.outputs.map(o => o.aid)), var1 = a => ais.has(a), cite = (...k) => { k.forEach(x => K.add(x)); };
    const ver = (VERSION.match(/[\d.]+/) || ['1'])[0]; cite('acadex');
    P.push(DL`Verilerin analizinde Acadex Stat (Sürüm ${ver}; Acadex, ${new Date().getFullYear()}) kullanılmıştır.`);
    const N = DS.N(); let s = DL`Analizler ${N} katılımcının verisi üzerinden yürütülmüştür.`; if (S.ds.filter) s += DL` Analizlere yalnızca belirlenen ölçütü karşılayan ${DS.n()} vaka dâhil edilmiştir (ölçüt: [DIŞLAMA ÖLÇÜTÜNÜ YAZIN]).`;
    s += var1('mi') ? ' Eksik veriler çoklu atama (MICE) yöntemiyle tamamlanmıştır.' : ' Eksik veriler her analizde ilgili değişkenlerde eksik değeri olan vakaların çıkarılmasıyla (listwise) ele alınmıştır.';
    if (var1('mva')) { s += ' Eksik veri örüntüsü Little\'ın MCAR testiyle (Little, 1988) incelenmiştir.'; cite('little'); } P.push(s);
    /* normallik: analizlerde kullanılan ölçek değişkenleri */
    if (ay.normal) { const dv = new Set(); S.outputs.forEach(o => ['dep', 'vars', 'a', 'b', 'items', 'y', 'ws', 'test'].forEach(k => (o.sp.f[k] || []).forEach(n => { if (R8.olcum(n) === 'scale') dv.add(n); })));
      const m = [...dv].map(n => { const x = R8.sayi(n); return x.length > 3 ? ST.moments(x) : null; }).filter(q => q && isFinite(q.skew) && isFinite(q.kurt));
      if (m.length) { const sk = m.map(q => q.skew), ku = m.map(q => q.kurt), asim = m.some(q => Math.abs(q.skew) > 1.5 || Math.abs(q.kurt) > 1.5);
        let t = DL`Sürekli değişkenlerin dağılımı çarpıklık ve basıklık katsayılarıyla incelenmiştir; çarpıklık değerleri ${R8.ff(Math.min(...sk))} ile ${R8.ff(Math.max(...sk))}, basıklık değerleri ${R8.ff(Math.min(...ku))} ile ${R8.ff(Math.max(...ku))} arasında bulunmuştur.`;
        t += asim ? ' Bazı değişkenlerde değerler ±1.5 aralığının dışında kaldığından bu değişkenlerde parametrik olmayan testlerin sonuçları da dikkate alınmıştır (Tabachnick ve Fidell, 2013).' : ' Değerlerin ±1.5 aralığında olması dağılımların normale yakın olduğu şeklinde yorumlanmıştır (Tabachnick ve Fidell, 2013).';
        if (var1('explore')) { t += ' Normallik ayrıca Shapiro-Wilk testiyle (Shapiro ve Wilk, 1965) sınanmıştır.'; cite('shapiro'); } cite('tabachnick'); P.push(t); } }
    const ph = new Set(S.outputs.filter(o => o.aid === 'anova').map(o => o.sp.o.ph));
    if (var1('tind')) { P.push('İki bağımsız grubun ortalamaları bağımsız örneklem t-testiyle karşılaştırılmıştır. Varyansların homojenliği Levene testiyle (Levene, 1960) sınanmış, homojenliğin sağlanmadığı durumlarda Welch düzeltmesi (Welch, 1947) uygulanmıştır.'); cite('levene', 'welch'); }
    if (var1('tpair')) P.push('Aynı katılımcılardan elde edilen iki ölçüm eşleştirilmiş örneklem t-testiyle karşılaştırılmıştır.');
    if (var1('anova')) { let t = 'Üç ve daha fazla grubun ortalamaları tek yönlü varyans analiziyle (ANOVA) karşılaştırılmıştır.'; cite('levene');
      if (ph.has('auto') || ph.has('tukey')) { t += ' Varyansların homojen olduğu durumlarda çoklu karşılaştırmalar Tukey HSD testiyle (Tukey, 1949), homojen olmadığı durumlarda Welch F testi ve Games-Howell testiyle (Games ve Howell, 1976) yapılmıştır.'; cite('tukey', 'gh', 'welch'); }
      else if (ph.has('gh')) { t += ' Çoklu karşılaştırmalarda Games-Howell testi (Games ve Howell, 1976) kullanılmıştır.'; cite('gh'); }
      else if (ph.has('bonferroni')) t += ' Çoklu karşılaştırmalarda Bonferroni düzeltmesi uygulanmıştır.'; else if (ph.has('dunnett')) t += ' Grupların kontrol grubuyla karşılaştırılmasında Dunnett testi kullanılmıştır.'; P.push(t); }
    if (var1('glmuni')) P.push('Birden fazla bağımsız değişkenin ortak ve etkileşim etkileri faktöriyel varyans analiziyle (Tip III kareler toplamı) incelenmiştir.');
    if (var1('rmanova') || var1('rm2')) { P.push('Tekrarlı ölçümler varyans analizinde küresellik varsayımı Mauchly testiyle (Mauchly, 1940) sınanmış, varsayımın sağlanmadığı durumlarda Greenhouse-Geisser düzeltmesi (Greenhouse ve Geisser, 1959) uygulanmıştır.'); cite('mauchly', 'gg'); }
    const np = []; if (var1('mw')) { np.push('iki bağımsız grup için Mann-Whitney U testi (Mann ve Whitney, 1947)'); cite('mw'); } if (var1('kw')) { np.push('üç ve daha fazla bağımsız grup için Kruskal-Wallis H testi (Kruskal ve Wallis, 1952)'); cite('kw'); } if (var1('wil')) { np.push('iki ilişkili ölçüm için Wilcoxon işaretli sıralar testi (Wilcoxon, 1945)'); cite('wil'); } if (var1('fried')) { np.push('üç ve daha fazla ilişkili ölçüm için Friedman testi (Friedman, 1937)'); cite('fried'); }
    if (np.length) P.push(DL`Normallik varsayımının karşılanmadığı ya da sıralı ölçekli değişkenlerde ${np.join(', ')} kullanılmıştır.`);
    if (var1('crosstab')) { let t = 'Kategorik değişkenler arasındaki ilişkiler Pearson ki-kare testiyle (Pearson, 1900) incelenmiş; beklenen frekansı 5\'ten küçük göze oranı %20\'yi aştığında Fisher kesin testi (Fisher, 1922) kullanılmıştır.'; cite('pearson1900', 'fisher');
      if (S.outputs.some(o => o.aid === 'crosstab' && o.sp.o.kappa)) { t += ' Uyum düzeyi Cohen kappa katsayısıyla (Cohen, 1960) değerlendirilmiş, Landis ve Koch (1977) ölçütlerine göre yorumlanmıştır.'; cite('cohen60', 'landis'); } P.push(t); }
    if (var1('corr') || var1('pcorr')) { const sp = S.outputs.some(o => o.aid === 'corr' && o.sp.o.spearman); P.push(DL`Değişkenler arasındaki ilişkiler Pearson korelasyon katsayısıyla${sp ? ', sıralı ya da normal dağılmayan değişkenlerde Spearman sıra farkları korelasyon katsayısıyla (Spearman, 1904)' : ''} incelenmiştir.${var1('pcorr') ? ' Üçüncü değişkenlerin etkisi kısmi korelasyonla kontrol edilmiştir.' : ''}`); if (sp) cite('spearman'); }
    if (var1('linreg')) { const hi = S.outputs.some(o => o.aid === 'linreg' && (o.sp.f.b2 || []).length), sw = S.outputs.some(o => o.aid === 'linreg' && o.sp.o.method && o.sp.o.method !== 'enter');
      P.push(DL`Yordayıcı ilişkiler ${hi ? 'hiyerarşik ' : sw ? 'adımsal ' : ''}çoklu doğrusal regresyon analiziyle incelenmiştir. Çoklu bağlantı varyans büyütme faktörü (VIF < 10) ve tolerans değerleriyle, hataların bağımsızlığı Durbin-Watson istatistiğiyle (Durbin ve Watson, 1951) değerlendirilmiştir.`); cite('dw'); }
    if (var1('logit')) { P.push('İkili sonuç değişkeni ikili lojistik regresyonla modellenmiş; model uyumu Hosmer-Lemeshow testiyle (Hosmer vd., 2013) değerlendirilmiş, sonuçlar odds oranı ve %95 güven aralığıyla raporlanmıştır.'); cite('hosmer'); }
    if (var1('reliab')) { const om = S.outputs.some(o => o.aid === 'reliab' && o.sp.o.omega !== false); P.push(DL`Ölçeğin iç tutarlılığı Cronbach alfa katsayısıyla (Cronbach, 1951)${om ? ' ve McDonald omega katsayısıyla (McDonald, 1999)' : ''} hesaplanmıştır.`); cite('cronbach'); if (om) cite('mcdonald'); }
    if (var1('efa')) { const e = S.outputs.find(o => o.aid === 'efa'), rot = { varimax: 'varimax', promax: 'promax', oblimin: 'doğrudan oblimin', none: 'döndürmesiz' }[e.sp.o.rot] || e.sp.o.rot;
      P.push(DL`Yapı geçerliği açımlayıcı faktör analiziyle incelenmiştir. Verilerin faktör analizine uygunluğu Kaiser-Meyer-Olkin (KMO) ölçütü (Kaiser, 1974) ve Bartlett küresellik testiyle (Bartlett, 1950) sınanmıştır. Faktörleştirme yöntemi olarak ${e.sp.o.method === 'paf' ? 'temel eksen faktörlemesi' : 'temel bileşenler analizi'}, döndürme yöntemi olarak ${rot} kullanılmış${e.sp.o.pa !== false ? '; faktör sayısına özdeğer, yamaç birikinti grafiği ve paralel analiz (Horn, 1965) birlikte değerlendirilerek karar verilmiştir' : ''}.`); cite('kaiser', 'bartlett'); if (e.sp.o.pa !== false) cite('horn'); }
    if (var1('proc4') || var1('proc1')) { P.push(DL`${var1('proc4') ? 'Aracılık' : 'Düzenleyicilik'}${var1('proc4') && var1('proc1') ? ' ve düzenleyicilik' : ''} etkileri Hayes'in (2022) regresyon temelli yaklaşımıyla sınanmış;${var1('proc4') ? ' dolaylı etkinin anlamlılığı yüzdelik bootstrap güven aralığıyla değerlendirilmiştir (güven aralığı sıfırı içermediğinde etki anlamlı kabul edilmiştir).' : ' koşullu etkiler düzenleyicinin farklı düzeylerinde incelenmiştir.'}`); cite('hayes'); }
    if (var1('km')) { P.push('Olaya kadar geçen süre Kaplan-Meier yöntemiyle (Kaplan ve Meier, 1958) kestirilmiş, gruplar log-rank testiyle karşılaştırılmıştır.'); cite('km'); }
    if (var1('cox')) { P.push('Süreyi etkileyen değişkenler Cox orantılı tehlikeler regresyonuyla (Cox, 1972) incelenmiştir.'); cite('cox'); }
    if (var1('roc')) { P.push('Tanısal doğruluk ROC eğrisi altında kalan alanla değerlendirilmiş, standart hatası DeLong yöntemiyle (DeLong vd., 1988) hesaplanmıştır.' + (S.outputs.some(o => o.aid === 'roc' && o.sp.o.delong && (o.sp.f.test || []).length > 1) ? ' Eğriler aynı yöntemle birbiriyle karşılaştırılmıştır.' : '')); cite('delong'); }
    if (var1('tani')) { P.push('Tanı testinin duyarlılığı, özgüllüğü ve öngörü değerleri Wilson (1927) güven aralıklarıyla, olabilirlik oranlarıyla birlikte raporlanmıştır.'); cite('wilson'); }
    if (var1('uyumk')) { P.push('Puanlayıcılar arası uyum Fleiss kappa (Fleiss, 1971) ve Krippendorff alfa (Krippendorff, 2004) katsayılarıyla incelenmiştir.'); cite('fleiss', 'kripp'); }
    if (var1('pduz')) { const y = S.outputs.find(o => o.aid === 'pduz').sp.o.yon; P.push(y === 'bh' ? 'Çoklu testler için p değerleri Benjamini-Hochberg yöntemiyle (Benjamini ve Hochberg, 1995) düzeltilmiştir.' : y === 'bonf' ? 'Çoklu testler için p değerleri Bonferroni yöntemiyle düzeltilmiştir.' : 'Çoklu testler için p değerleri Holm yöntemiyle (Holm, 1979) düzeltilmiştir.'); if (y === 'bh') cite('bh'); else if (y !== 'bonf') cite('holm'); }
    /* Faz 13 */ if (var1('yuyum')) { P.push('İki ölçüm yönteminin uyumu Bland-Altman uyum sınırları (Bland ve Altman, 1986), Passing-Bablok ve Deming regresyonu ile Lin uyum korelasyon katsayısı (Lin, 1989) kullanılarak incelenmiştir.'); cite('bland', 'passing', 'lin89'); }
    if (var1('tost')) { P.push('Grupların eşdeğerliği iki tek yönlü test yaklaşımıyla (TOST; Schuirmann, 1987) sınanmış; eşdeğerlik sınırları [SINIRLARIN GEREKÇESİNİ YAZIN] olarak önceden belirlenmiştir.'); cite('schuir'); }
    if (var1('egilim')) { P.push('Gruplar arasındaki başlangıç farkları eğilim skoruyla (Rosenbaum ve Rubin, 1983) dengelenmiş; denge standartlaştırılmış ortalama farklarla (Austin, 2011) değerlendirilmiştir.'); cite('rosen', 'austin'); }
    if (var1('cif')) { P.push('Yarışan riskler kümülatif insidans işleviyle kestirilmiş, ortak değişkenlerin etkisi Fine ve Gray (1999) alt dağılım tehlike modeliyle incelenmiştir.'); cite('fine'); if (S.outputs.some(o => o.aid === 'cif' && (o.sp.f.g || []).length)) { P.push('Grupların kümülatif insidans eğrileri Gray (1988) testiyle karşılaştırılmıştır.'); cite('gray88'); } }
    if (var1('weib')) { P.push('Olaya kadar geçen süre Weibull hızlandırılmış başarısızlık süresi modeliyle incelenmiştir.'); }
    if (var1('altgrup')) { P.push('Tedavi etkisinin alt gruplara göre değişimi, alt grup içi testler yerine tedavi × alt grup etkileşim testiyle sınanmıştır (Wang vd., 2007).'); cite('wang07'); }
    if (var1('chow')) { P.push('Regresyon katsayılarının gruplar arasında eşitliği Chow (1960) testiyle sınanmıştır.'); cite('chow'); }
    if (var1('korkar')) { P.push('Korelasyon katsayıları bağımsız gruplarda Fisher z, aynı katılımcılarda Williams testiyle (Steiger, 1980) karşılaştırılmıştır.'); cite('steiger'); }
    if (var1('permyuen')) { P.push('Grup farkları dağılım varsayımı gerektirmeyen permütasyon testi ve budanmış ortalamalara dayanan Yuen (1974) testiyle sınanmıştır.'); cite('yuen'); }
    if (var1('did')) { P.push('Müdahalenin etkisi fark-farklar yöntemiyle (Angrist ve Pischke, 2009) kestirilmiştir.'); cite('angrist'); }
    if (var1('dif')) { P.push('Maddelerin gruplara göre farklı işleyip işlemediği Mantel-Haenszel yöntemi ve ETS sınıflaması (Dorans ve Holland, 1993) ile incelenmiştir.'); cite('dorans'); }
    if (var1('icc') || S.outputs.some(o => o.aid === 'reliab' && o.sp.o.icc)) { P.push('Ölçümler arası uyum sınıf içi korelasyon katsayısıyla (McGraw ve Wong, 1996) hesaplanmış, Koo ve Li (2016) ölçütlerine göre yorumlanmıştır.'); cite('mcgraw', 'koo'); }
    if (var1('kgo')) { const ky = S.outputs.find(o => o.aid === 'kgo').sp.o.yon, d = ky === 'davis'; if (ky === 'aiken') { P.push('Kapsam geçerliği uzman puanlarından hesaplanan Aiken V katsayılarıyla (Aiken, 1985) incelenmiş, güven aralıkları Penfield ve Giacobbi (2004) yöntemiyle hesaplanmıştır.'); cite('aiken', 'penfield'); } else P.push(d ? 'Kapsam geçerliği uzman görüşleriyle madde ve ölçek düzeyi kapsam geçerlik indeksleri (Davis, 1992; Polit ve Beck, 2006) hesaplanarak incelenmiştir.' : 'Kapsam geçerliği Lawshe (1975) tekniğiyle incelenmiş; uzman sayısına göre kritik kapsam geçerlik oranı kesin binom dağılımından belirlenmiştir (Ayre ve Scally, 2014).'); if (ky !== 'aiken') d ? cite('davis', 'polit') : cite('lawshe', 'ayre'); }
    if (var1('madde')) { P.push('Maddelerin ayırt ediciliği düzeltilmiş madde-toplam korelasyonları ve toplam puana göre belirlenen alt ve üst %27\'lik grupların bağımsız örneklem t-testiyle karşılaştırılmasıyla (Kelley, 1939) incelenmiştir.'); cite('kelley'); }
    if (var1('cfa')) { P.push('Ölçme modeli en çok olabilirlik kestirimiyle doğrulayıcı faktör analiziyle sınanmıştır. Model uyumu χ²/sd, CFI, TLI, RMSEA ve SRMR indeksleriyle değerlendirilmiş, Hu ve Bentler (1999) ile Kline (2016) ölçütleri esas alınmıştır. Yakınsak geçerlik birleşik güvenirlik (CR) ve ortalama açıklanan varyans (AVE) değerleriyle, ayırt edici geçerlik Fornell ve Larcker (1981) ölçütü ve HTMT oranlarıyla (Henseler vd., 2015) incelenmiştir.'); cite('hu', 'kline', 'fornell', 'henseler'); }
    const MA = S.outputs.filter(o => /^meta_/.test(o.aid)); if (MA.length) { const yon = new Set(MA.map(o => o.sp.o.model)), ad = { REML: 'kısıtlı en çok olabilirlik (REML; Viechtbauer, 2005)', DL: 'DerSimonian-Laird (1986)', PM: 'Paule-Mandel (1982)' };
      const tur = [...new Set(MA.map(o => ({ meta_smd: 'Hedges g (Hedges ve Olkin, 1985)', meta_kor: 'Fisher z dönüşümlü korelasyon', meta_or: 'log odds oranı', meta_es: 'çalışmalarda raporlanan etki büyüklükleri' })[o.aid]))]; if (MA.some(o => o.aid === 'meta_smd')) cite('hedges');
      let t = DL`Çalışmaların etki büyüklükleri ${tur.join(', ')} olarak hesaplanmış ve ${[...yon].includes('FE') && yon.size === 1 ? 'sabit etkiler modeliyle' : DL`rastgele etkiler modeliyle birleştirilmiştir; çalışmalar arası varyans (τ²) ${[...yon].filter(x => x !== 'FE').map(x => ad[x]).join(' / ')} yöntemiyle kestirilmiştir`}${[...yon].includes('FE') && yon.size === 1 ? ' birleştirilmiştir' : ''}.`; if ([...yon].includes('DL')) cite('dersim'); if ([...yon].includes('REML')) cite('viecht'); if ([...yon].includes('PM')) cite('paule');
      if (MA.some(o => o.sp.o.kh)) { t += ' Güven aralıkları Knapp-Hartung düzeltmesiyle hesaplanmıştır (Knapp ve Hartung, 2003).'; cite('knapp'); }
      t += ' Heterojenlik Cochran Q testi ve I² istatistiğiyle (Higgins vd., 2003) değerlendirilmiş, öngörü aralıkları raporlanmıştır (Higgins vd., 2009).'; cite('higgins03', 'higgins09');
      if (MA.some(o => o.sp.o.huni)) { t += ' Yayın yanlılığı huni grafiği, Egger regresyon testi (Egger vd., 1997) ve Begg sıra korelasyon testiyle (Begg ve Mazumdar, 1994) incelenmiştir'; cite('egger', 'begg'); if (MA.some(o => o.sp.o.tf)) { t += '; olası eksik çalışmaların etkisi kırp-doldur yöntemiyle (Duval ve Tweedie, 2000) kestirilmiştir'; cite('duval'); } t += '.'; }
      if (MA.some(o => (o.sp.f.grup || []).length || (o.sp.f.mod || []).length)) { t += ' Heterojenliğin kaynakları alt grup analizleri ve karma etkiler meta-regresyonuyla incelenmiştir (Borenstein vd., 2009).'; cite('borenstein'); } P.push(t); }
    if (var1('gee')) { const c = new Set(S.outputs.filter(o => o.aid === 'gee').map(o => ({ exch: 'değiştirilebilir', ind: 'bağımsız', ar1: 'AR(1)' })[o.sp.o.corr])); P.push(DL`Aynı katılımcıdan alınan tekrarlı ölçümler genelleştirilmiş tahmin denklemleriyle (GEE; Liang ve Zeger, 1986) analiz edilmiş; ${[...c].join(' / ')} çalışan korelasyon yapısı ve sağlam (sandviç) standart hatalar kullanılmıştır.`); cite('liang'); }
    if (S.outputs.some(o => o.aid === 'mixed' && (o.sp.f.rsl || []).length)) P.push('Gruplar arası farklılıkları modellemek için rastgele kesişim ve rastgele eğim içeren karma doğrusal modeller kısıtlı en çok olabilirlik (REML) yöntemiyle kestirilmiştir.');
    if (S.outputs.some(o => o.aid === 'mixed' && o.sp.o.test !== 'wald')) { P.push('Karma modellerde sabit etkiler Satterthwaite serbestlik derecesi yaklaşımıyla (Satterthwaite, 1946; Kuznetsova vd., 2017) sınanmıştır.'); cite('satter', 'kuznet'); }
    if (S.outputs.some(o => o.aid === 'arima' && o.sp.o.est !== 'css')) { P.push('Zaman serisi ARIMA modelleriyle (Box vd., 2015) kesin en çok olabilirlik yöntemiyle modellenmiştir.'); cite('box'); }
    /* Faz 16 */ if (var1('kantil')) { P.push('Yordayıcıların dağılımın farklı noktalarındaki etkisi kantil regresyonla (Koenker ve Bassett, 1978) incelenmiş, standart hatalar bootstrap ile hesaplanmıştır.'); cite('koenker'); }
    if (var1('tobit')) { P.push('Bağımlı değişken bir sınırda yığıldığı için Tobit modeli (Tobin, 1958) kullanılmıştır.'); cite('tobin'); }
    if (var1('conj')) { P.push('Ürün özelliklerinin önemi, etki kodlu kişi düzeyindeki regresyonlara dayanan conjoint analiziyle (Green ve Srinivasan, 1978) belirlenmiştir.'); cite('green78'); }
    if (var1('moran')) { P.push('Mekânsal otokorelasyon küresel (Moran, 1950) ve yerel (Anselin, 1995) Moran I istatistikleriyle, permütasyon testleri kullanılarak incelenmiştir.'); cite('moran50', 'anselin95'); }
    if (var1('mekreg')) { P.push('Mekânsal bağımlılık Lagrange çarpanı testleriyle sınanmış, mekânsal modeller en çok olabilirlikle (Anselin, 1988) kestirilmiştir.'); cite('anselin88'); }
    if (var1('bulkes')) P.push('Kestirim modeli, yordayıcıların üçgen bulanık üyelik dereceleri üzerinde karesel cezayla kurulmuş, kavram katkıları eğimli inişle bulunmuştur; başarım modelin görmediği gözlemlerle ölçülmüştür.');
    /* Faz 14 */ if (var1('mlkar')) { P.push('Kestirim modelleri çapraz doğrulamayla (Hastie vd., 2009) karşılaştırılmış; veriden öğrenilen bütün ön işlemler her katta yalnız eğitim gözlemlerinden hesaplanmıştır.'); cite('hastie'); }
    if (var1('cezali')) { const t = new Set(S.outputs.filter(o => o.aid === 'cezali').map(o => o.sp.o.tur || 'lasso')), a = [...t].map(k => ({ lasso: 'lasso (Tibshirani, 1996)', ridge: 'ridge (Hoerl ve Kennard, 1970)', enet: DIL.t('elastik ağ', 'elastic net') + ' (Zou ve Hastie, 2005)' }[k])); P.push(DL`Çok sayıda yordayıcının etkisi ${a.join(', ')} regresyonuyla incelenmiş, ceza katsayısının seçiminde çapraz doğrulama kullanılmıştır.`); if (t.has('lasso')) cite('tibsh'); if (t.has('ridge')) cite('hoerl'); if (t.has('enet')) cite('zou'); }
    if (var1('orman')) { P.push('Rastgele orman modelinin (Breiman, 2001) başarımı torba dışı gözlemlerle, değişkenlerin önemi permütasyonla ölçülmüştür.'); cite('breiman'); }
    if (var1('gbm')) { P.push('Gradyan artırma modelinin (Friedman, 2001) başarımı çapraz doğrulamayla ölçülmüştür.'); cite('friedman01'); }
    if (S.outputs.some(o => ['orman', 'gbm'].includes(o.aid) && o.sp.o.shap)) { P.push('Yordayıcıların kestirime katkısı SHAP değerleriyle (Lundberg ve Lee, 2017) açıklanmıştır.'); cite('lundberg'); }
    if (var1('svm')) { P.push('Kestirim için destek vektör makinesi (Cortes ve Vapnik, 1995) kullanılmış; model LIBSVM (Chang ve Lin, 2011) ile çözülmüş, başarım çapraz doğrulamayla ölçülmüştür.'); cite('cortes', 'changlin'); }
    if (var1('nbayes')) { P.push('Sınıflandırmada Gauss naive Bayes yöntemi (Hastie vd., 2009) kullanılmıştır.'); cite('hastie'); }
    if (var1('dbscan')) { P.push('Gözlemler yoğunluk temelli DBSCAN yöntemiyle (Ester vd., 1996) kümelenmiştir.'); cite('ester'); }
    if (var1('twostep')) { P.push('Katılımcılar iki aşamalı kümeleme analiziyle (Chiu vd., 2001) gruplandırılmış; küme sayısı Schwarz Bayes ölçütü (BIC) ve uzaklık oranlarına göre belirlenmiştir.'); cite('chiu'); }
    if (var1('catreg') || var1('catpca')) { P.push(DL`Sıralı ve nominal değişkenler optimal ölçeklemeyle nicelleştirilmiş; ${[var1('catreg') ? 'kategorik regresyon (CATREG; van der Kooij, 2007)' : '', var1('catpca') ? 'kategorik temel bileşenler analizi (CATPCA; Linting vd., 2007)' : ''].filter(Boolean).join(' ve ')} uygulanmıştır.`); if (var1('catreg')) cite('kooij'); if (var1('catpca')) cite('linting'); }
    if (var1('orndag')) { P.push('Örneklem büyüklüğü istenen hata payına göre hesaplanmış, tabakalara dağıtım tabakalı örnekleme ilkelerine (Cochran, 1977) göre yapılmıştır.'); cite('cochran77'); }
    if (var1('cs_rake')) { P.push('Örneklem ağırlıkları bilinen evren dağılımlarına uydurulmuştur (Deville ve Särndal, 1992).'); cite('deville'); }
    if (var1('cs_rs')) { P.push('Kategorik değişkenler arasındaki ilişki, örneklem tasarımını dikkate alan Rao-Scott düzeltmeli ki-kare testiyle (Rao ve Scott, 1984) sınanmıştır.'); cite('raoscott'); }
    if (var1('cs_desc') || var1('cs_reg') || var1('cs_log')) { P.push('Örneklem tasarımı (ağırlık, tabaka ve küme) dikkate alınarak tahminler ağırlıklandırılmış, standart hatalar Taylor doğrusallaştırmasıyla hesaplanmış ve tasarım etkileri (DEFF; Kish, 1965) raporlanmıştır.'); cite('kish'); }
    const by = S.outputs.filter(o => o.sp.o.bayes); if (by.length) { const t = [], a = new Set(by.map(o => o.aid)); if (['tind', 'tpair', 't1'].some(x => a.has(x))) { t.push('t-testlerinde etki büyüklüğü için Cauchy önseli (r = √2/2; Rouder vd., 2009)'); cite('rouder09'); } if (a.has('corr')) { t.push('korelasyonda tekdüze önsel (κ = 1; Ly vd., 2016)'); cite('ly'); } if (a.has('anova')) { t.push('varyans analizinde r = 1/2 ölçekli önsel (Rouder vd., 2012)'); cite('rouder12'); } if (a.has('crosstab')) { t.push('çapraz tablolarda Gunel ve Dickey (1974) önseli'); cite('gunel'); }
      P.push(DL`Sıfır hipotezi lehine kanıtı da değerlendirebilmek için Bayes faktörleri (BF₁₀) hesaplanmıştır; ${t.join(', ')} kullanılmış, değerler Lee ve Wagenmakers'ın (2013) sınıflamasıyla yorumlanmıştır.`); cite('leewag'); }
    const diger = [...ais].filter(a => !/^meta_/.test(a) && !['pivot', 'gb', 'cfa', 'madde', 'kgo', 'uyumk', 'tani', 'pduz', 'yuyum', 'tost', 'egilim', 'cif', 'weib', 'altgrup', 'chow', 'korkar', 'permyuen', 'did', 'dif', 'kantil', 'tobit', 'conj', 'moran', 'mekreg', 'bulkes', 'mlkar', 'cezali', 'orman', 'gbm', 'svm', 'nbayes', 'dbscan', 'gee', 'twostep', 'catreg', 'catpca', 'cs_desc', 'cs_reg', 'cs_log', 'cs_rs', 'cs_rake', 'orndag', 'mixed', 'arima', 'tind', 'tpair', 'anova', 'glmuni', 'rmanova', 'rm2', 'mw', 'kw', 'wil', 'fried', 'crosstab', 'corr', 'pcorr', 'linreg', 'logit', 'reliab', 'efa', 'proc4', 'proc1', 'km', 'cox', 'roc', 'icc', 'mi', 'mva', 'freq', 'desc', 'explore', 'quality', 'power'].includes(a) && !/^c_/.test(a) && AN[a]);
    if (diger.length) P.push(DL`Ayrıca ${diger.map(a => TEST_ADI[a] || (DIL.en ? AN[a].title : AN[a].title.toLocaleLowerCase('tr'))).join(', ')} uygulanmıştır.`);
    if (['tind', 'tpair', 'anova', 'corr', 'glmuni'].some(var1)) { P.push('Etki büyüklükleri Cohen\'in (1988) ölçütlerine göre yorumlanmıştır.'); cite('cohen88'); }
    if (S.outputs.length >= 6 && ay.coklu) { P.push('Birden fazla hipotez sınandığından tip I hata oranını kontrol etmek için Holm düzeltmesi (Holm, 1979) uygulanmıştır. [UYGULAMADIYSANIZ BU CÜMLEYİ SİLİN]'); cite('holm'); }
    P.push(DL`İstatistiksel anlamlılık düzeyi ${String(ay.alfa).replace(/^0/, '')} olarak kabul edilmiştir.`);
    const kay = [...K].map(k => KAYNAK[k]).filter(Boolean), dil = DIL.dil;
    return { P: RAPOR.sonla(P.map(m => ({ tip: 'p', m }))).map(x => x.m), kay: KAYNAKCA.liste(kay, { dil, egik: ['\u0001', '\u0002'] }) };
  },
  /* önizleme HTML'i */
  onizle(L) { return L.map(x => x.tip === 'h1' ? `<h2 class="rp-h1">${esc(x.m)}</h2>` : x.tip === 'h2' ? `<h3 class="rp-h2">${esc(x.m)}</h3>` : x.tip === 'p' ? `<p class="rp-p">${x.html ? x.m : esc(x.m)}</p>`
    : x.tip === 'tablo' ? `<div class="rp-t">${RAPOR.tez ? `<div class="rp-cap"><b>${DIL.t('Tablo', 'Table')} ${esc(x.no)}.</b> ${esc(x.b.title || '')}</div>` : `<div class="rp-cap"><b>${DIL.t('Tablo', 'Table')} ${esc(x.no)}</b></div><div class="rp-cap"><i>${esc(x.b.title || '')}</i></div>`}${blockHTML(Object.assign({}, x.b, { title: '' }), 0).replace(/<div class="blk-title">\s*<\/div>/, '')}</div>`
    : x.tip === 'sekil' ? `<div class="rp-t">${RAPOR.tez ? '' : `<div class="rp-cap"><b>${DIL.t('Şekil', 'Figure')} ${esc(x.no)}</b></div><div class="rp-cap"><i>${esc(x.b.title || '')}</i></div>`}<div class="rp-svg">${x.b.svg}</div>${RAPOR.tez ? `<div class="rp-cap" style="text-align:center"><b>${DIL.t('Şekil', 'Figure')} ${esc(x.no)}.</b> ${esc(x.b.title || '')}</div>` : ''}</div>` : '').join(''); },
  /* Word (.docx): yapılandırılmış rapordan */
  async word(L, ad) {
    const prev = document.documentElement.dataset.theme; if (prev === 'dark') { document.documentElement.dataset.theme = 'light'; S.outputs.forEach(runOut); if (S.view === 'output') renderAll(); }
    busy(true);
    try {
      let body = '', fno = 0, rid = 10; const media = [], rels = [], tez = RAPOR.tez;
      for (const x of L) {
        if (x.tip === 'h1') body += para(run(x.m, { b: true, sz: 28 }), { after: 240, keep: true, jc: tez ? 'center' : undefined });
        else if (x.tip === 'h2') body += para(run(x.m, { b: true }), { before: 240, after: 120, keep: true });
        else if (x.tip === 'p') body += para(x.html ? htmlRuns(x.m) : run(x.m), { after: 160, jc: 'both', line: 360 });
        else if (x.tip === 'tablo') { body += tez ? para(run(`${DIL.t('Tablo', 'Table')} ${x.no}. `, { b: true }) + run(x.b.title || ''), { after: 80, keep: true }) : para(run(`${DIL.t('Tablo', 'Table')} ${x.no}`, { b: true }), { after: 0, keep: true }) + para(run(x.b.title || '', { i: true }), { after: 80, keep: true });
          body += docTable(x.b) + (x.b.foot || []).map(f => para(run(DIL.t('Not. ', 'Note. '), { i: true, sz: 20 }) + run(f, { sz: 20 }), { after: 0 })).join('') + para('', { after: 160 }); }
        else if (x.tip === 'sekil') { let el = document.querySelector(`.card[data-id="${x.o.id}"] [data-blk="${x.k}"] svg`); if (!el) { const t = document.createElement('div'); t.style.cssText = 'position:fixed;left:-9999px;top:0;width:600px'; t.innerHTML = x.b.svg; document.body.appendChild(t); el = t.querySelector('svg'); setTimeout(() => t.remove(), 3000); }
          const img = el && await svgPng(el); if (!img) continue; fno++; const name = `image${fno}.png`, id = 'rId' + (rid++); media.push({ name: 'word/media/' + name, data: img.data }); rels.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${name}"/>`);
          const cx = 5486400, cy = Math.round(cx * img.h / img.w), cap = tez ? para(run(`${DIL.t('Şekil', 'Figure')} ${x.no}. `, { b: true }) + run(x.b.title || ''), { after: 200, jc: 'center' }) : para(run(`${DIL.t('Şekil', 'Figure')} ${x.no}`, { b: true }), { after: 0, keep: true }) + para(run(x.b.title || '', { i: true }), { after: 80, keep: true });
          const pic = `<w:p><w:pPr><w:jc w:val="center"/>${tez ? '<w:keepNext/>' : ''}</w:pPr><w:r><w:drawing><wp:inline><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${fno}" name="Şekil ${fno}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${fno}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
          body += tez ? pic + cap : cap + pic; }
        else if (x.tip === 'kay') body += `<w:p><w:pPr><w:spacing w:before="0" w:after="120" w:line="360" w:lineRule="auto"/><w:ind w:left="720" w:hanging="720"/></w:pPr>${String(x.m).split(/(\u0001[^\u0002]*\u0002)/).filter(Boolean).map(p => (p[0] === '\u0001' ? run(p.slice(1, -1), { i: true }) : run(p))).join('')}</w:p>`;
      }
      const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
      const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="24"/><w:lang w:val="tr-TR"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>`;
      const enc = new TextEncoder(), files = [
        { name: '[Content_Types].xml', data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`) },
        { name: '_rels/.rels', data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`) },
        { name: 'word/_rels/document.xml.rels', data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels.join('')}</Relationships>`) },
        { name: 'word/document.xml', data: enc.encode(doc) }, { name: 'word/styles.xml', data: enc.encode(styles) }, ...media];
      download((S.ds.name || 'rapor').replace(/\.[^.]+$/, '') + '_' + ad + '.docx', zipStore(files)); APP.toast('Word dosyası hazır.');
    } finally { busy(false); if (prev === 'dark') { document.documentElement.dataset.theme = 'dark'; S.outputs.forEach(runOut); renderAll(); } }
  },
  async kopyala(el) { const html = `<div style="font-family:Times New Roman,serif;font-size:12pt">${el.innerHTML}</div>`; try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([el.innerText], { type: 'text/plain' }) })]); } catch { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges(); } APP.toast('Kopyalandı; Word\'e yapıştırabilirsiniz.'); }
};
/* APA 7 kaynakça girdileri (yalnız metinde atıf yapılanlar listelenir) */
const KAYNAK = {
  get acadex() { return `Acadex. (${new Date().getFullYear()}). Acadex Stat (Sürüm ${VERSION_8()}) [Bilgisayar yazılımı]. https://acadex.com.tr/analiz/stat/`; },
  bartlett: 'Bartlett, M. S. (1950). Tests of significance in factor analysis. British Journal of Statistical Psychology, 3(2), 77–85.',
  cohen60: 'Cohen, J. (1960). A coefficient of agreement for nominal scales. Educational and Psychological Measurement, 20(1), 37–46.',
  cohen88: 'Cohen, J. (1988). Statistical power analysis for the behavioral sciences (2. baskı). Lawrence Erlbaum Associates.',
  cox: 'Cox, D. R. (1972). Regression models and life-tables. Journal of the Royal Statistical Society: Series B, 34(2), 187–220.',
  cronbach: 'Cronbach, L. J. (1951). Coefficient alpha and the internal structure of tests. Psychometrika, 16(3), 297–334.',
  delong: 'DeLong, E. R., DeLong, D. M. ve Clarke-Pearson, D. L. (1988). Comparing the areas under two or more correlated receiver operating characteristic curves: A nonparametric approach. Biometrics, 44(3), 837–845.',
  dw: 'Durbin, J. ve Watson, G. S. (1951). Testing for serial correlation in least squares regression. II. Biometrika, 38(1–2), 159–178.',
  fisher: 'Fisher, R. A. (1922). On the interpretation of χ² from contingency tables, and the calculation of P. Journal of the Royal Statistical Society, 85(1), 87–94.',
  fried: 'Friedman, M. (1937). The use of ranks to avoid the assumption of normality implicit in the analysis of variance. Journal of the American Statistical Association, 32(200), 675–701.',
  gh: 'Games, P. A. ve Howell, J. F. (1976). Pairwise multiple comparison procedures with unequal n\'s and/or variances: A Monte Carlo study. Journal of Educational Statistics, 1(2), 113–125.',
  gg: 'Greenhouse, S. W. ve Geisser, S. (1959). On methods in the analysis of profile data. Psychometrika, 24(2), 95–112.',
  hayes: 'Hayes, A. F. (2022). Introduction to mediation, moderation, and conditional process analysis: A regression-based approach (3. baskı). Guilford Press.',
  holm: 'Holm, S. (1979). A simple sequentially rejective multiple test procedure. Scandinavian Journal of Statistics, 6(2), 65–70.',
  horn: 'Horn, J. L. (1965). A rationale and test for the number of factors in factor analysis. Psychometrika, 30(2), 179–185.',
  hosmer: 'Hosmer, D. W., Lemeshow, S. ve Sturdivant, R. X. (2013). Applied logistic regression (3. baskı). Wiley.',
  kaiser: 'Kaiser, H. F. (1974). An index of factorial simplicity. Psychometrika, 39(1), 31–36.',
  km: 'Kaplan, E. L. ve Meier, P. (1958). Nonparametric estimation from incomplete observations. Journal of the American Statistical Association, 53(282), 457–481.',
  koo: 'Koo, T. K. ve Li, M. Y. (2016). A guideline of selecting and reporting intraclass correlation coefficients for reliability research. Journal of Chiropractic Medicine, 15(2), 155–163.',
  kw: 'Kruskal, W. H. ve Wallis, W. A. (1952). Use of ranks in one-criterion variance analysis. Journal of the American Statistical Association, 47(260), 583–621.',
  landis: 'Landis, J. R. ve Koch, G. G. (1977). The measurement of observer agreement for categorical data. Biometrics, 33(1), 159–174.',
  levene: 'Levene, H. (1960). Robust tests for equality of variances. I. Olkin (Ed.), Contributions to probability and statistics içinde (s. 278–292). Stanford University Press.',
  little: 'Little, R. J. A. (1988). A test of missing completely at random for multivariate data with missing values. Journal of the American Statistical Association, 83(404), 1198–1202.',
  mauchly: 'Mauchly, J. W. (1940). Significance test for sphericity of a normal n-variate distribution. The Annals of Mathematical Statistics, 11(2), 204–209.',
  mcdonald: 'McDonald, R. P. (1999). Test theory: A unified treatment. Lawrence Erlbaum Associates.',
  mcgraw: 'McGraw, K. O. ve Wong, S. P. (1996). Forming inferences about some intraclass correlation coefficients. Psychological Methods, 1(1), 30–46.',
  mw: 'Mann, H. B. ve Whitney, D. R. (1947). On a test of whether one of two random variables is stochastically larger than the other. The Annals of Mathematical Statistics, 18(1), 50–60.',
  pearson1900: 'Pearson, K. (1900). On the criterion that a given system of deviations from the probable in the case of a correlated system of variables is such that it can be reasonably supposed to have arisen from random sampling. The London, Edinburgh, and Dublin Philosophical Magazine and Journal of Science, 50(302), 157–175.',
  shapiro: 'Shapiro, S. S. ve Wilk, M. B. (1965). An analysis of variance test for normality (complete samples). Biometrika, 52(3–4), 591–611.',
  spearman: 'Spearman, C. (1904). The proof and measurement of association between two things. The American Journal of Psychology, 15(1), 72–101.',
  tabachnick: 'Tabachnick, B. G. ve Fidell, L. S. (2013). Using multivariate statistics (6. baskı). Pearson.',
  tukey: 'Tukey, J. W. (1949). Comparing individual means in the analysis of variance. Biometrics, 5(2), 99–114.',
  welch: 'Welch, B. L. (1947). The generalization of "Student\'s" problem when several different population variances are involved. Biometrika, 34(1–2), 28–35.',
  ayre: 'Ayre, C. ve Scally, A. J. (2014). Critical values for Lawshe’s content validity ratio: Revisiting the original methods of calculation. Measurement and Evaluation in Counseling and Development, 47(1), 79–86.',
  browne: 'Browne, M. W. ve Cudeck, R. (1993). Alternative ways of assessing model fit. K. A. Bollen ve J. S. Long (Ed.), Testing structural equation models içinde (s. 136–162). Sage.',
  davis: 'Davis, L. L. (1992). Instrument review: Getting the most from a panel of experts. Applied Nursing Research, 5(4), 194–197.',
  fornell: 'Fornell, C. ve Larcker, D. F. (1981). Evaluating structural equation models with unobservable variables and measurement error. Journal of Marketing Research, 18(1), 39–50.',
  henseler: 'Henseler, J., Ringle, C. M. ve Sarstedt, M. (2015). A new criterion for assessing discriminant validity in variance-based structural equation modeling. Journal of the Academy of Marketing Science, 43(1), 115–135.',
  hu: 'Hu, L. ve Bentler, P. M. (1999). Cutoff criteria for fit indexes in covariance structure analysis: Conventional criteria versus new alternatives. Structural Equation Modeling, 6(1), 1–55.',
  kelley: 'Kelley, T. L. (1939). The selection of upper and lower groups for the validation of test items. Journal of Educational Psychology, 30(1), 17–24.',
  kline: 'Kline, R. B. (2016). Principles and practice of structural equation modeling (4. baskı). Guilford Press.',
  bland: 'Bland, J. M. ve Altman, D. G. (1986). Statistical methods for assessing agreement between two methods of clinical measurement. The Lancet, 327(8476), 307–310.',
  passing: 'Passing, H. ve Bablok, W. (1983). A new biometrical procedure for testing the equality of measurements from two different analytical methods. Journal of Clinical Chemistry and Clinical Biochemistry, 21(11), 709–720.',
  lin89: 'Lin, L. I.-K. (1989). A concordance correlation coefficient to evaluate reproducibility. Biometrics, 45(1), 255–268.',
  schuir: 'Schuirmann, D. J. (1987). A comparison of the two one-sided tests procedure and the power approach for assessing the equivalence of average bioavailability. Journal of Pharmacokinetics and Biopharmaceutics, 15(6), 657–680.',
  koenker: 'Koenker, R. ve Bassett, G. (1978). Regression quantiles. Econometrica, 46(1), 33–50.',
  tobin: 'Tobin, J. (1958). Estimation of relationships for limited dependent variables. Econometrica, 26(1), 24–36.',
  green78: 'Green, P. E. ve Srinivasan, V. (1978). Conjoint analysis in consumer research: Issues and outlook. Journal of Consumer Research, 5(2), 103–123.',
  moran50: 'Moran, P. A. P. (1950). Notes on continuous stochastic phenomena. Biometrika, 37(1/2), 17–23.',
  anselin95: 'Anselin, L. (1995). Local indicators of spatial association—LISA. Geographical Analysis, 27(2), 93–115.',
  anselin88: 'Anselin, L. (1988). Spatial econometrics: Methods and models. Kluwer Academic Publishers.',
  cochran77: 'Cochran, W. G. (1977). Sampling techniques (3. baskı). Wiley.',
  deville: 'Deville, J.-C. ve Särndal, C.-E. (1992). Calibration estimators in survey sampling. Journal of the American Statistical Association, 87(418), 376–382.',
  raoscott: 'Rao, J. N. K. ve Scott, A. J. (1984). On chi-squared tests for multiway contingency tables with cell proportions estimated from survey data. Annals of Statistics, 12(1), 46–60.',
  hastie: 'Hastie, T., Tibshirani, R. ve Friedman, J. (2009). The elements of statistical learning: Data mining, inference, and prediction (2. baskı). Springer.',
  tibsh: 'Tibshirani, R. (1996). Regression shrinkage and selection via the lasso. Journal of the Royal Statistical Society: Series B, 58(1), 267–288.',
  hoerl: 'Hoerl, A. E. ve Kennard, R. W. (1970). Ridge regression: Biased estimation for nonorthogonal problems. Technometrics, 12(1), 55–67.',
  zou: 'Zou, H. ve Hastie, T. (2005). Regularization and variable selection via the elastic net. Journal of the Royal Statistical Society: Series B, 67(2), 301–320.',
  breiman: 'Breiman, L. (2001). Random forests. Machine Learning, 45(1), 5–32.',
  friedman01: 'Friedman, J. H. (2001). Greedy function approximation: A gradient boosting machine. Annals of Statistics, 29(5), 1189–1232.',
  lundberg: 'Lundberg, S. M. ve Lee, S.-I. (2017). A unified approach to interpreting model predictions. Advances in Neural Information Processing Systems, 30, 4765–4774.',
  ester: 'Ester, M., Kriegel, H.-P., Sander, J. ve Xu, X. (1996). A density-based algorithm for discovering clusters in large spatial databases with noise. Proceedings of the 2nd International Conference on Knowledge Discovery and Data Mining, 226–231.',
  rosen: 'Rosenbaum, P. R. ve Rubin, D. B. (1983). The central role of the propensity score in observational studies for causal effects. Biometrika, 70(1), 41–55.',
  austin: 'Austin, P. C. (2011). An introduction to propensity score methods for reducing the effects of confounding in observational studies. Multivariate Behavioral Research, 46(3), 399–424.',
  gray88: 'Gray, R. J. (1988). A class of K-sample tests for comparing the cumulative incidence of a competing risk. The Annals of Statistics, 16(3), 1141–1154.',
  cortes: 'Cortes, C. ve Vapnik, V. (1995). Support-vector networks. Machine Learning, 20(3), 273–297.',
  changlin: 'Chang, C.-C. ve Lin, C.-J. (2011). LIBSVM: A library for support vector machines. ACM Transactions on Intelligent Systems and Technology, 2(3), Makale 27.',
  fine: 'Fine, J. P. ve Gray, R. J. (1999). A proportional hazards model for the subdistribution of a competing risk. Journal of the American Statistical Association, 94(446), 496–509.',
  wang07: 'Wang, R., Lagakos, S. W., Ware, J. H., Hunter, D. J. ve Drazen, J. M. (2007). Statistics in medicine: Reporting of subgroup analyses in clinical trials. New England Journal of Medicine, 357(21), 2189–2194.',
  chow: 'Chow, G. C. (1960). Tests of equality between sets of coefficients in two linear regressions. Econometrica, 28(3), 591–605.',
  steiger: 'Steiger, J. H. (1980). Tests for comparing elements of a correlation matrix. Psychological Bulletin, 87(2), 245–251.',
  yuen: 'Yuen, K. K. (1974). The two-sample trimmed t for unequal population variances. Biometrika, 61(1), 165–170.',
  angrist: 'Angrist, J. D. ve Pischke, J.-S. (2009). Mostly harmless econometrics: An empiricist’s companion. Princeton University Press.',
  dorans: 'Dorans, N. J. ve Holland, P. W. (1993). DIF detection and description: Mantel-Haenszel and standardization. P. W. Holland ve H. Wainer (Ed.), Differential item functioning içinde (s. 35–66). Lawrence Erlbaum Associates.',
  aiken: 'Aiken, L. R. (1985). Three coefficients for analyzing the reliability and validity of ratings. Educational and Psychological Measurement, 45(1), 131–142.',
  bh: 'Benjamini, Y. ve Hochberg, Y. (1995). Controlling the false discovery rate: A practical and powerful approach to multiple testing. Journal of the Royal Statistical Society: Series B, 57(1), 289–300.',
  fleiss: 'Fleiss, J. L. (1971). Measuring nominal scale agreement among many raters. Psychological Bulletin, 76(5), 378–382.',
  kripp: 'Krippendorff, K. (2004). Content analysis: An introduction to its methodology (2. baskı). Sage.',
  kuznet: 'Kuznetsova, A., Brockhoff, P. B. ve Christensen, R. H. B. (2017). lmerTest package: Tests in linear mixed effects models. Journal of Statistical Software, 82(13), 1–26.',
  penfield: 'Penfield, R. D. ve Giacobbi, P. R. (2004). Applying a score confidence interval to Aiken’s item content-relevance index. Measurement in Physical Education and Exercise Science, 8(4), 213–225.',
  satter: 'Satterthwaite, F. E. (1946). An approximate distribution of estimates of variance components. Biometrics Bulletin, 2(6), 110–114.',
  wilson: 'Wilson, E. B. (1927). Probable inference, the law of succession, and statistical inference. Journal of the American Statistical Association, 22(158), 209–212.',
  lawshe: 'Lawshe, C. H. (1975). A quantitative approach to content validity. Personnel Psychology, 28(4), 563–575.',
  polit: 'Polit, D. F. ve Beck, C. T. (2006). The content validity index: Are you sure you know what’s being reported? Critique and recommendations. Research in Nursing & Health, 29(5), 489–497.',
  begg: 'Begg, C. B. ve Mazumdar, M. (1994). Operating characteristics of a rank correlation test for publication bias. Biometrics, 50(4), 1088–1101.',
  borenstein: 'Borenstein, M., Hedges, L. V., Higgins, J. P. T. ve Rothstein, H. R. (2009). Introduction to meta-analysis. Wiley.',
  dersim: 'DerSimonian, R. ve Laird, N. (1986). Meta-analysis in clinical trials. Controlled Clinical Trials, 7(3), 177–188.',
  duval: 'Duval, S. ve Tweedie, R. (2000). Trim and fill: A simple funnel-plot-based method of testing and adjusting for publication bias in meta-analysis. Biometrics, 56(2), 455–463.',
  egger: 'Egger, M., Davey Smith, G., Schneider, M. ve Minder, C. (1997). Bias in meta-analysis detected by a simple, graphical test. BMJ, 315(7109), 629–634.',
  hedges: 'Hedges, L. V. ve Olkin, I. (1985). Statistical methods for meta-analysis. Academic Press.',
  higgins03: 'Higgins, J. P. T., Thompson, S. G., Deeks, J. J. ve Altman, D. G. (2003). Measuring inconsistency in meta-analyses. BMJ, 327(7414), 557–560.',
  higgins09: 'Higgins, J. P. T., Thompson, S. G. ve Spiegelhalter, D. J. (2009). A re-evaluation of random-effects meta-analysis. Journal of the Royal Statistical Society: Series A, 172(1), 137–159.',
  knapp: 'Knapp, G. ve Hartung, J. (2003). Improved tests for a random effects meta-regression with a single covariate. Statistics in Medicine, 22(17), 2693–2710.',
  paule: 'Paule, R. C. ve Mandel, J. (1982). Consensus values and weighting factors. Journal of Research of the National Bureau of Standards, 87(5), 377–385.',
  viecht: 'Viechtbauer, W. (2005). Bias and efficiency of meta-analytic variance estimators in the random-effects model. Journal of Educational and Behavioral Statistics, 30(3), 261–293.',
  box: 'Box, G. E. P., Jenkins, G. M., Reinsel, G. C. ve Ljung, G. M. (2015). Time series analysis: Forecasting and control (5. baskı). Wiley.',
  chiu: 'Chiu, T., Fang, D., Chen, J., Wang, Y. ve Jeris, C. (2001). A robust and scalable clustering algorithm for mixed type attributes in large database environment. Proceedings of the Seventh ACM SIGKDD International Conference on Knowledge Discovery and Data Mining içinde (s. 263–268). ACM.',
  gunel: 'Gunel, E. ve Dickey, J. (1974). Bayes factors for independence in contingency tables. Biometrika, 61(3), 545–557.',
  kish: 'Kish, L. (1965). Survey sampling. Wiley.',
  kooij: 'van der Kooij, A. J. (2007). Prediction accuracy and stability of regression with optimal scaling transformations [Doktora tezi, Leiden Üniversitesi].',
  leewag: 'Lee, M. D. ve Wagenmakers, E.-J. (2013). Bayesian cognitive modeling: A practical course. Cambridge University Press.',
  liang: 'Liang, K.-Y. ve Zeger, S. L. (1986). Longitudinal data analysis using generalized linear models. Biometrika, 73(1), 13–22.',
  linting: 'Linting, M., Meulman, J. J., Groenen, P. J. F. ve van der Kooij, A. J. (2007). Nonlinear principal components analysis: Introduction and application. Psychological Methods, 12(3), 336–358.',
  ly: 'Ly, A., Verhagen, J. ve Wagenmakers, E.-J. (2016). Harold Jeffreys’s default Bayes factor hypothesis tests: Explanation, extension, and application in psychology. Journal of Mathematical Psychology, 72, 19–32.',
  rouder09: 'Rouder, J. N., Speckman, P. L., Sun, D., Morey, R. D. ve Iverson, G. (2009). Bayesian t tests for accepting and rejecting the null hypothesis. Psychonomic Bulletin & Review, 16(2), 225–237.',
  rouder12: 'Rouder, J. N., Morey, R. D., Speckman, P. L. ve Province, J. M. (2012). Default Bayes factors for ANOVA designs. Journal of Mathematical Psychology, 56(5), 356–374.',
  wil: 'Wilcoxon, F. (1945). Individual comparisons by ranking methods. Biometrics Bulletin, 1(6), 80–83.'
};
function VERSION_8() { try { return (VERSION.match(/[\d.]+/) || ['1'])[0]; } catch { return '1.7'; } }

/* ---------- diyaloglar ---------- */
function dlgBulgular() {
  if (!S.outputs.length) return APP.toast('Önce en az bir analiz çalıştırın.');
  const s = dialog('Bulgular bölümü oluştur', `<div class="help">Seçtiğiniz çıktılardan rapora hazır bir bulgular bölümü üretilir: başlıklar, numaralı tablolar, metin içi tablo atıfları ve APA cümleleri. Sayılar yalnız çıktı tablolarından gelir. Gizlediğiniz tablolar ve tablo düzenlemeleriniz korunur.</div>
    <div class="row2"><label class="f">Biçim<select id="bb"><option value="tez">Tez (YÖK düzeni: "Tablo 4.1.")</option><option value="apa">Makale (APA 7: "Tablo 1")</option></select></label><label class="f">Bölüm numarası (tez)<input type="text" id="bn" value="4"></label></div>
    <div class="row2"><label class="chk"><input type="checkbox" id="ba" checked>Yalnız ana tablolar (vaka özeti, varsayım tabloları hariç)</label><label class="chk"><input type="checkbox" id="bg">Grafikleri ekle</label></div>
    <label class="chk"><input type="checkbox" id="bi" checked>Her analize tabloya atıf yapan giriş cümlesi ekle</label>
    <div class="fl" style="font-size:.78rem;font-weight:700;color:var(--mute);margin-top:6px">Rapora girecek çıktılar</div><div class="vlist"><div class="items">${S.outputs.map((o, i) => `<label class="vi"><input type="checkbox" value="${o.id}" ${/^c_/.test(o.aid) || o.aid === 'quality' ? '' : 'checked'}> ${i + 1}. ${esc(AN[o.aid].title)}</label>`).join('')}</div></div>`, s => {
    const ids = checked(s); if (!ids.length) return 'En az bir çıktı seçin.';
    const ay = { bicim: $('#bb', s).value, bolum: ($('#bn', s).value || '4').trim(), ana: $('#ba', s).checked, grafik: $('#bg', s).checked, giris: $('#bi', s).checked };
    RAPOR.tez = ay.bicim === 'tez'; const L = RAPOR.bulgular(ids, ay); setTimeout(() => raporGoster('Bulgular bölümü', L, 'bulgular'), 0);
  }, 'Oluştur', true);
}
function dlgYontem() {
  if (!S.outputs.length) return APP.toast('Önce analizlerinizi çalıştırın; yöntem taslağı kullandığınız testlerden yazılır.');
  dialog('Yöntem bölümü taslağı', `<div class="help">Oturumdaki analizlerden "Verilerin Analizi" alt bölümü ve seçtiğiniz biçimde (APA 7, MLA 9 ya da ISO 690) kaynakça yazılır. Köşeli parantezli yerleri kendi çalışmanıza göre doldurun; taslağı danışmanınızla gözden geçirin.</div>
    <div class="row2"><label class="f">Anlamlılık düzeyi<select id="ya"><option value="0.05">.05</option><option value="0.01">.01</option></select></label><label class="f">Biçim<select id="yb"><option value="tez">Tez (YÖK)</option><option value="apa">Makale (APA 7)</option></select></label></div>
    <div class="row2">${KAYNAKCA.secHTML('yk')}<label class="f">Çıktı dili<select id="yd"><option value="tr">Türkçe</option><option value="en"${DIL.en ? ' selected' : ''}>English</option></select></label></div>
    <label class="chk"><input type="checkbox" id="yn" checked>Normallik değerlendirmesini (çarpıklık/basıklık aralığı) hesaplayıp ekle</label><label class="chk"><input type="checkbox" id="yc">Çoklu karşılaştırma düzeltmesi (Holm) cümlesini ekle</label>`, s => {
    const ay = { alfa: $('#ya', s).value, normal: $('#yn', s).checked, coklu: $('#yc', s).checked }; RAPOR.tez = $('#yb', s).value === 'tez'; KAYNAKCA.sec($('#yk', s).value); if ($('#yd', s).value !== DIL.dil) ciktiDili($('#yd', s).value);
    const { P, kay } = RAPOR.yontem(ay), L = [{ tip: 'h1', m: (RAPOR.tez ? '3.X. ' : '') + DIL.t('Verilerin Analizi', 'Data Analysis') }, ...P.map(m => ({ tip: 'p', m })), { tip: 'h1', m: DIL.t('Kaynakça', KAYNAKCA.bicim() === 'mla' ? 'Works Cited' : 'References') }, ...kay.map(m => ({ tip: 'kay', m }))];
    setTimeout(() => raporGoster('Yöntem bölümü taslağı', L, 'yontem'), 0);
  }, 'Oluştur');
}
function raporGoster(baslik, L, ad) {
  const html = RAPOR.onizle(L) + L.filter(x => x.tip === 'kay').map(x => `<p class="rp-kay">${esc(x.m).replace(/\u0001/g, '<i>').replace(/\u0002/g, '</i>')}</p>`).join('');
  const s = dialog(baslik, `<div class="rp" id="rp">${html}</div>`, () => null, 'Word\'e indir', true);
  const f = $('.dr-f', s), b = h('<button class="btn sm">Panoya kopyala</button>'); f.insertBefore(b, f.children[1]); b.onclick = () => RAPOR.kopyala($('#rp', s));
  $('[data-ok]', s).onclick = () => RAPOR.word(L, ad); $('[data-c]', s).textContent = 'Kapat';
  s.classList.add('rp-dlg');
}
function dlgDenetim() {
  if (!S.outputs.length) return APP.toast('Henüz çıktı yok.');
  const ot = DENET.oturum(), li = x => `<li class="dn-${x.t}"><span class="dn-e">${DENET.K[x.t]}</span>${x.m}</li>`;
  const bolum = S.outputs.map((o, i) => (o.denet && o.denet.length) ? `<div class="dd-o"><button class="lnk" data-git="${o.id}">${i + 1}. ${esc(AN[o.aid].title)}</button><ul class="dn-l">${o.denet.map(li).join('')}</ul></div>` : '').join('');
  const top = S.outputs.reduce((a, o) => a + ((o.denet || []).filter(x => x.t === 'u').length), 0) + ot.filter(x => x.t === 'u').length;
  const s = dialog('Analiz denetimi', `<div class="help">Denetçi her analizde test seçimini, varsayımları, örneklem büyüklüğünü ve raporlama eksiklerini kontrol eder; hakemlerin sık sorduğu noktaları önceden işaretler. Uyarılar kesin hüküm değildir, alan bilginizle değerlendirin.</div>
    <div class="dd-ozet"><b>${top}</b> uyarı · ${S.outputs.length} çıktı</div>${ot.length ? `<div class="dd-o"><b>Oturum geneli</b><ul class="dn-l">${ot.map(li).join('')}</ul></div>` : ''}${bolum || '<p>Belirgin bir sorun bulunmadı.</p>'}`, () => null, 'Kapat', true); $('[data-ok]', s).onclick = () => $('.x', s).click(); $('[data-c]', s).remove();
  $$('[data-git]', s).forEach(b => b.onclick = () => { $('.x', s).click(); S.view = 'output'; renderAll(); const c = $(`.card[data-id="${b.dataset.git}"]`); c && c.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
}

/* ---------- yeniden üretilebilir paket ---------- */
async function reproPaket() {
  if (!needDS()) return; busy(true);
  try {
    const enc = new TextEncoder(), ds = S.ds, kok = (ds.name || 'veri').replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}_-]+/gu, '_'), q = s => /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    const csv = [ds.vars.map(v => q(v.name)).join(',')]; for (let r = 0; r < DS.N(); r++) csv.push(ds.cols.map(c => c[r] === null || c[r] === undefined ? '' : q(String(c[r]))).join(','));
    const soz = ['ad,etiket,tur,olcum,ondalik,deger_etiketleri,eksik_degerler', ...ds.vars.map(v => [v.name, v.label || '', v.fmt === 'tarih' ? 'tarih (1970-01-01’den gün)' : v.type === 'string' ? 'metin' : 'sayısal', { scale: 'ölçek', ordinal: 'sıralı', nominal: 'nominal' }[v.measure] || '', v.decimals ?? '', Object.entries(v.valueLabels || {}).map(([k, l]) => `${k}=${l}`).join('; '), (() => { const m = v.missing || {}; return [...(m.values || []), ...(m.range ? [`${m.range[0]}–${m.range[1]}`] : [])].join('; '); })()].map(x => q(String(x))).join(','))];
    const proje = JSON.stringify({ app: VERSION, ds, outputs: S.outputs.map(o => ({ id: o.id, aid: o.aid, sp: o.sp, ts: o.ts, ai: o.ai, ctx: o.ctx, dz: o.dz })) });
    const prev = document.documentElement.dataset.theme; if (prev === 'dark') { document.documentElement.dataset.theme = 'light'; S.outputs.forEach(runOut); }
    const cikti = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${esc(kok)} — Acadex Stat çıktısı</title><style>body{font-family:Georgia,serif;max-width:900px;margin:40px auto;padding:0 20px;color:#111}h2{border-bottom:1px solid #999;padding-bottom:4px;margin-top:36px}table{border-collapse:collapse;margin:10px 0}th,td{padding:3px 10px;text-align:center}thead tr:first-child th{border-top:1.5px solid #000}thead tr:last-child th{border-bottom:1px solid #000}tbody tr:last-child td{border-bottom:1.5px solid #000}td.rh,td.rh2{text-align:left}.blk-title{font-style:italic;margin-top:14px}.fn,.help,.note{font-size:.85em;color:#444}.apa{background:#f5f5f5;padding:8px 12px;margin:10px 0}.lbl{display:block;font-size:.75em;color:#666}svg{max-width:100%;height:auto}button{display:none}</style></head><body><h1>${esc(kok)}</h1><p>${esc(VERSION)} · N = ${DS.N()} · ${new Date().toLocaleString('tr-TR')}</p>${S.outputs.map((o, i) => `<h2>${i + 1}. ${esc(AN[o.aid].title)}</h2>${(o.blocks || []).map((b, k) => EK.duzen(o, b, k)).filter(b => !b.gizli && b.t !== 'ai').map((b, k) => blockHTML(b, k)).join('')}<p style="font-size:.8em;color:#666">Komut: <code>${esc(cmdFor(o))}</code></p>`).join('')}</body></html>`;
    if (prev === 'dark') { document.documentElement.dataset.theme = 'dark'; S.outputs.forEach(runOut); if (S.view === 'output') renderAll(); }
    const dosyalar = [{ name: 'veri/veri.csv', data: enc.encode('﻿' + csv.join('\n')) }, { name: 'veri/veri.sav', data: new Uint8Array(await writeSav().arrayBuffer()) }, { name: 'veri/degisken_sozlugu.csv', data: enc.encode('﻿' + soz.join('\n')) },
      { name: 'analiz/komutlar.acx', data: enc.encode(sessionScript()) }, { name: 'analiz/proje.acadex', data: enc.encode(proje) }, { name: 'cikti/cikti.html', data: enc.encode(cikti) }];
    const ozet = []; for (const f of dosyalar) { const hb = new Uint8Array(await crypto.subtle.digest('SHA-256', f.data)); ozet.push(`${[...hb].map(x => x.toString(16).padStart(2, '0')).join('')}  ${f.name}`); }
    const beni = [`${kok} — yeniden üretilebilir analiz paketi`, '='.repeat(60), `Yazılım   : ${VERSION} (https://acadex.com.tr/analiz/stat/)`, `Tarih     : ${new Date().toISOString()}`, `Veri      : ${ds.name} · ${DS.N()} vaka · ${ds.vars.length} değişken`,
      `Süzgeç    : ${ds.filter ? (ds.filter.expr || 'var') : 'yok'}`, `Ağırlık   : ${ds.weight || 'yok'}`, `Dosya bölme: ${ds.split || 'yok'}`, `Çıktı     : ${S.outputs.length} analiz`, '',
      'İÇERİK', '  veri/veri.csv             ham veri (UTF-8, virgül ayraçlı)', '  veri/veri.sav             aynı veri, SPSS biçimi (değişken ve değer etiketleriyle)', '  veri/degisken_sozlugu.csv değişken adları, etiketler, ölçüm düzeyleri, kodlar, eksik değer tanımları',
      '  analiz/komutlar.acx       oturumdaki veri işlemleri ve analiz komutları', '  analiz/proje.acadex       veri + tüm analiz ayarları (Acadex Stat → Dosya → Proje aç)', '  cikti/cikti.html          tüm çıktı tabloları (tarayıcıda açılır)', '',
      'YENİDEN ÜRETMEK İÇİN', '  1) acadex.com.tr/analiz/stat adresinde Dosya → Proje aç ile analiz/proje.acadex dosyasını açın; tüm çıktılar yeniden hesaplanır.', '  2) Ya da veri/veri.sav dosyasını açıp Dosya → Komut penceresi → Dosyadan yükle ile analiz/komutlar.acx dosyasını çalıştırın.', '',
      'Paylaşım notu: Kişisel veri içeren değişkenleri (ad, kimlik no, iletişim bilgisi) paylaşmadan önce çıkarın ve etik kurul izninizin veri paylaşımına uygun olduğunu kontrol edin.', '',
      'SHA-256 ÖZETLERİ (dosyaların değişmediğini doğrulamak için)', ...ozet.map(x => '  ' + x)].join('\n');
    const zip = zipStore([{ name: 'BENIOKU.txt', data: enc.encode(beni) }, ...dosyalar]);
    download(kok + '_yeniden_uretim_paketi.zip', new Blob([zip], { type: 'application/zip' })); APP.toast('Yeniden üretilebilir paket hazır (veri, komutlar, proje, çıktı, BENIOKU).', 4500);
  } catch (e) { APP.toast('Paket oluşturulamadı: ' + esc(e.message), 5000); console.error(e); } finally { busy(false); }
}
