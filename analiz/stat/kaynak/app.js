/* ===== Acadex Stat — uygulama ===== */
const VERSION = 'Acadex Stat 2.5 · Faz 18';
let S = { ds: null, outputs: [], view: 'data', labels: false, active: null, pick: new Set(), cur: { r: 0, c: 0 } };
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return document.adoptNode(t.content.firstElementChild); };
/* dosya seçici: girdi belgeye eklenir (şablon içeriğindeki ya da belgede olmayan girdi bazı tarayıcılarda pencere açmaz) */
function dosyaSec(accept, cb) { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(i); i.onchange = () => { const f = i.files && i.files[0]; i.remove(); if (f) cb(f); }; i.click(); setTimeout(() => { if (i.isConnected && !i.files.length) i.remove(); }, 120000); }
const MI = {
  scale: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M1.5 11.5l10-10 3 3-10 10z"/><path d="M4.5 8.5l1.5 1.5M7 6l1.5 1.5M9.5 3.5l1.5 1.5"/></svg>',
  ordinal: '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><rect x="1.5" y="10" width="3" height="4.5" rx=".6"/><rect x="6.5" y="6.5" width="3" height="8" rx=".6"/><rect x="11.5" y="2.5" width="3" height="12" rx=".6"/></svg>',
  nominal: '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><circle cx="4.5" cy="4.5" r="2.6"/><circle cx="11.5" cy="4.5" r="2.6" opacity=".55"/><circle cx="8" cy="11.5" r="2.6" opacity=".8"/></svg>',
  string: '<svg width="14" height="14" viewBox="0 0 16 16"><text x="8" y="12.5" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor" font-family="Manrope">A</text></svg>'
};
const micon = v => `<span class="mi-ico" title="${{ scale: 'Ölçek', ordinal: 'Sıralı', nominal: 'Nominal' }[v.measure] || ''}">${v.type === 'string' ? MI.string : MI[v.measure] || MI.scale}</span>`;
const norm = s => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');

const APP = {};
APP.toast = (msg, ms = 2600) => { $$('.toast').forEach(x => x.remove()); const t = h(`<div class="toast">${msg}</div>`); document.body.appendChild(t); setTimeout(() => t.remove(), ms); };

/* ---------- kayıt ---------- */
let saveT;
function persist() {
  clearTimeout(saveT); saveT = setTimeout(() => {
    try { localStorage.setItem('acadexStat.v1', JSON.stringify({ ds: S.ds, outputs: S.outputs.map(o => ({ id: o.id, aid: o.aid, sp: o.sp, ts: o.ts, ai: o.ai, ctx: o.ctx, dz: o.dz, baslik: o.baslik, not: o.not })), labels: S.labels })); }
    catch { if (!persist.warned) { APP.toast('Veri tarayıcı belleğine sığmadı; çalışmanızı "Dosya → Projeyi kaydet" ile indirin.', 5000); persist.warned = true; } }
  }, 700);
}
function restore() { try { const j = JSON.parse(localStorage.getItem('acadexStat.v1') || 'null'); if (j && j.ds) { S.ds = j.ds; S.outputs = j.outputs || []; S.labels = !!j.labels; return true; } } catch { } return false; }

/* ---------- veri seti ---------- */
function setDataset(ds, name) {
  ds.name = name || ds.name || 'veri';
  ds.vars.forEach((v, i) => { v.measure = IO.guessMeasure(v, ds.cols[i]); v.missing = v.missing || { values: [], range: null }; v.valueLabels = v.valueLabels || {}; v.decimals = v.decimals ?? 2; });
  S.ds = ds; S.outputs = []; S.cur = { r: 0, c: 0 }; S.view = 'data'; closeDrawer();
  changed(true); GERI.basla(); renderAll();
  APP.toast(`${ds.name}: ${DS.n()} vaka, ${ds.vars.length} değişken yüklendi.`);
}
APP.addVar = (v, col) => { if (col && DS.active && !DS._bypass && col.length === DS.active.length) { const full = new Array(DS.N()).fill(null); DS.active.forEach((r, k) => { if (col[k] !== null && col[k] !== undefined) full[r] = col[k]; }); col = full; } S.ds.vars.push(v); S.ds.cols.push(col || new Array(DS.N()).fill(null)); DS._cache.clear(); changed(); };
function changed(skipRun) { refreshActive(); if (!skipRun) { if (S.ds && DS.N() * S.ds.vars.length > 1e6) { clearTimeout(changed.t); changed.t = setTimeout(rerunAll, 400); } else rerunAll(); } GERI.kaydet(); persist(); renderSub(); } /* büyük veride (> 1 milyon hücre) çıktılar art arda düzenlemelerden sonra bir kez yeniden hesaplanır */

/* ---------- dosya açma ---------- */
function openFilePicker(accept = '.sav,.csv,.txt,.tsv,.xlsx,.xls,.acadex,.json') { dosyaSec(accept, loadFile); }
async function loadFile(file) {
  const ext = file.name.split('.').pop().toLowerCase(), base = file.name.replace(/\.[^.]+$/, '');
  try {
    if (ext === 'acadex' || ext === 'json') { const j = JSON.parse(await file.text()); if (!j.ds) throw new Error('Geçersiz proje dosyası.'); S.ds = j.ds; S.outputs = j.outputs || []; refreshActive(); rerunAll(); GERI.basla(); persist(); S.view = S.outputs.length ? 'output' : 'data'; renderAll(); APP.toast('Proje açıldı.'); return; }
    if (ext === 'sav') { const r = IO.readSav(await file.arrayBuffer()); setDataset({ vars: r.vars, cols: r.cols }, file.name); return; }
    if (ext === 'xlsx' || ext === 'xls') {
      busy(true); await loadXLSX(); const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const sh = wb.Sheets[wb.SheetNames[0]]; const m = XLSX.utils.sheet_to_json(sh, { header: 1, raw: true, defval: null }); busy(false);
      if (!m.length) throw new Error('Sayfa boş.'); setDataset(IO.fromMatrix(m), file.name);
      if (wb.SheetNames.length > 1) APP.toast(`Dosyada ${wb.SheetNames.length} sayfa var; ilk sayfa ("${esc(wb.SheetNames[0])}") yüklendi.`, 4500); return;
    }
    const text = await file.text(); const { rows, delim } = IO.parseCSV(text, ext === 'tsv' ? '\t' : null);
    if (rows.length < 2) throw new Error('Dosyada veri satırı bulunamadı.'); setDataset(IO.fromMatrix(rows, { delim }), file.name);
  } catch (e) { busy(false); APP.toast('Dosya açılamadı: ' + esc(e.message), 5000); console.error(e); }
}
function loadXLSX() { return window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('Excel okuyucu yüklenemedi (internet bağlantısı gerekli).')); document.head.appendChild(s); }); }
function busy(on) { let b = $('.busy'); if (on && !b) document.body.appendChild(h('<div class="busy">Yükleniyor…</div>')); if (!on && b) b.remove(); }
function download(name, content, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function exportCSV() {
  const ds = S.ds, q = s => /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  const lines = [ds.vars.map(v => q(v.name)).join(',')];
  for (let r = 0; r < DS.N(); r++) lines.push(ds.cols.map(c => c[r] === null || c[r] === undefined ? '' : q(String(c[r]))).join(','));
  download(ds.name.replace(/\.[^.]+$/, '') + '.csv', '﻿' + lines.join('\n'), 'text/csv');
}
function saveProject() { download((S.ds.name || 'proje').replace(/\.[^.]+$/, '') + '.acadex', JSON.stringify({ app: VERSION, ds: S.ds, outputs: S.outputs.map(o => ({ id: o.id, aid: o.aid, sp: o.sp, ts: o.ts, ai: o.ai, ctx: o.ctx, dz: o.dz, baslik: o.baslik, not: o.not })) }), 'application/json'); }

/* ---------- örnek veri ---------- */
function sampleData() {
  let seed = 20261216; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const lik = z => Math.max(1, Math.min(5, Math.round(3 + z)));
  const n = 240, C = { id: [], cinsiyet: [], yas: [], fakulte: [], sinif: [], m1: [], m2: [], m3: [], m4: [], m5: [], s1: [], s2: [], s3: [], s4: [], gano: [], calisma: [], sigara: [] };
  for (let i = 0; i < n; i++) {
    const g = rnd() < .56 ? 1 : 2, f = 1 + Math.floor(rnd() * 4), sn = 1 + Math.floor(rnd() * 4), stres = gauss(), mem = -0.45 * stres + 0.25 * (g === 1 ? 1 : -1) + gauss() * .8;
    C.id.push(i + 1); C.cinsiyet.push(g); C.yas.push(Math.round(17.5 + sn + Math.abs(gauss()) * 1.6)); C.fakulte.push(f); C.sinif.push(sn);
    C.m1.push(lik(mem * .9 + gauss() * .6)); C.m2.push(lik(mem * .8 + gauss() * .7)); C.m3.push(lik(-mem * .85 + gauss() * .6)); C.m4.push(lik(mem * .9 + gauss() * .6)); C.m5.push(lik(mem * .7 + gauss() * .8));
    C.s1.push(lik(stres * .9 + gauss() * .6)); C.s2.push(lik(stres * .8 + gauss() * .7)); C.s3.push(lik(stres * .9 + gauss() * .6)); C.s4.push(lik(stres * .7 + gauss() * .8));
    C.gano.push(+Math.max(1.2, Math.min(4, 2.9 + 0.18 * mem - 0.1 * stres + gauss() * .38)).toFixed(2));
    C.calisma.push(Math.round(Math.max(0, -Math.log(rnd() + 1e-9) * 7 + (g === 1 ? 2 : 0))));
    C.sigara.push(rnd() < (g === 2 ? .38 : .2) ? 1 : 0);
  }
  [17, 88, 140].forEach(i => C.yas[i] = 99); [5, 61, 199].forEach(i => C.m2[i] = null); [33, 150].forEach(i => C.gano[i] = null); C.s3[77] = null;
  const L5 = { 1: 'Kesinlikle katılmıyorum', 2: 'Katılmıyorum', 3: 'Kararsızım', 4: 'Katılıyorum', 5: 'Kesinlikle katılıyorum' };
  const V = (name, label, measure, extra = {}) => Object.assign({ name, label, type: 'numeric', decimals: 0, measure, valueLabels: {}, missing: { values: [], range: null } }, extra);
  const vars = [V('id', 'Katılımcı no', 'scale'), V('cinsiyet', 'Cinsiyet', 'nominal', { valueLabels: { 1: 'Kadın', 2: 'Erkek' } }), V('yas', 'Yaş', 'scale', { missing: { values: [99], range: null }, valueLabels: { 99: 'Cevapsız' } }),
    V('fakulte', 'Fakülte', 'nominal', { valueLabels: { 1: 'İşletme', 2: 'Mühendislik', 3: 'Sağlık Bilimleri', 4: 'Eğitim' } }), V('sinif', 'Sınıf', 'ordinal', { valueLabels: { 1: '1. sınıf', 2: '2. sınıf', 3: '3. sınıf', 4: '4. sınıf' } }),
    ...[1, 2, 3, 4, 5].map(k => V('memn' + k, ['Bölümümden memnunum', 'Derslerin içeriği beklentimi karşılıyor', 'Bölümümü değiştirmeyi düşünüyorum (ters)', 'Hocalarla iletişimim iyi', 'Bölümümü başkalarına öneririm'][k - 1], 'ordinal', { valueLabels: L5 })),
    ...[1, 2, 3, 4].map(k => V('stres' + k, ['Sınav dönemlerinde gerginim', 'Uykularım düzensiz', 'Ödevler yüzünden bunalıyorum', 'Geleceğim konusunda kaygılıyım'][k - 1], 'ordinal', { valueLabels: L5 })),
    V('gano', 'Genel not ortalaması', 'scale', { decimals: 2 }), V('calisma', 'Haftalık ders çalışma (saat)', 'scale'), V('sigara', 'Sigara kullanımı', 'nominal', { valueLabels: { 0: 'Hayır', 1: 'Evet' } })];
  const cols = [C.id, C.cinsiyet, C.yas, C.fakulte, C.sinif, C.m1, C.m2, C.m3, C.m4, C.m5, C.s1, C.s2, C.s3, C.s4, C.gano, C.calisma, C.sigara];
  setDataset({ vars, cols }, 'ornek_ogrenci_anketi');
}
function blankData() { const vars = [1, 2, 3].map(i => ({ name: 'VAR' + i, label: '', type: 'numeric', decimals: 2, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } })); setDataset({ vars, cols: vars.map(() => new Array(20).fill(null)) }, 'yeni_veri'); }

/* ---------- menüler ---------- */
const MENUS = {
  Dosya: [['Veri dosyası aç… (.sav, .xlsx, .csv)', () => openFilePicker(), 'Ctrl+O'], ['Örnek veri setini yükle', sampleData], ['Yeni boş veri', blankData], '-', ['Projeyi kaydet (.acadex)', () => needDS() && saveProject()], ['Proje aç…', () => openFilePicker('.acadex,.json')], '-', ['Veriyi SPSS (.sav) olarak kaydet', () => needDS() && saveSav()], ['Veriyi CSV olarak indir', () => needDS() && exportCSV()], '-', ['Çıktıyı Word\'e aktar (.docx)', () => needDS() && exportDocx()], ['Word biçimi (Türkçe tez: ondalık virgül, Tablo 4.1)…', () => TRA.wordAyarDiyalog(statTra)], ['Çıktıyı Excel\'e aktar (.xlsx)', () => needDS() && exportXlsx()], ['Çıktıyı yazdır / PDF', () => { S.view = 'output'; renderAll(); setTimeout(print, 200); }], ['Seçili çıktıları Word\'e aktar', () => needDS() && seciliWord()], ['Seçili çıktıları yazdır / PDF', () => needDS() && seciliYazdir()], '-', ['Komut penceresi (syntax)', () => needDS() && syntaxWindow(), 'Ctrl+J'], ['Yapay zekâ asistanı ayarları', aiSettings]],
  'Düzenle': [['Geri al', () => GERI.geri(), 'Ctrl+Z'], ['Yinele', () => GERI.yinele(), 'Ctrl+Y'], '-', ['Değişken kümeleri…', () => needDS() && dlgKumeler()], ['Gizlenen çıktı parçalarını göster', () => { S.outputs.forEach(o => o.dz && Object.values(o.dz).forEach(d => delete d.gizli)); persist(); if (S.view === 'output') renderAll(); }], '-', ['Çıktı dili: Türkçe', () => ciktiDili('tr')], ['Çıktı dili: English', () => ciktiDili('en')], '-', ['Koyu / açık tema', () => toggleTheme()]],
  Veri: [['Değişken ekle', () => needDS() && addVariable()], ['Vaka (satır) ekle', () => needDS() && addRows(1)], '-', ['Vakaları seç / filtrele', () => needDS() && dlgSelect()], ['Dosyayı böl (split file)', () => needDS() && dlgSplit()], ['Vakaları ağırlıklandır', () => needDS() && dlgWeight()], ['Vakaları sırala', () => needDS() && dlgSort()], ['Rastgele vaka örneklemi seç', () => needDS() && dlgRastgele()], ['Yinelenen vakaları bul', () => needDS() && dlgYinelenen()], '-', ['Dosya birleştir: vaka ekle', () => needDS() && mergeCases()], ['Dosya birleştir: değişken ekle (anahtarla)', () => needDS() && mergeVars()], ['Toplulaştır (aggregate)', () => needDS() && dlgAggregate()], ['Yeniden yapılandır (geniş ↔ uzun)', () => needDS() && dlgRestructure()], '-', ['Acadex SEM\'e gönder (yapısal eşitlik modeli)', () => needDS() && semeGonder()], ['Acadex PLS\'e gönder (PLS-SEM)', () => needDS() && plseGonder()], ['Acadex Ekonometri\'ye gönder (zaman serisi, panel)', () => needDS() && moduleGonder('ekonometri')], ['Acadex Karar\'a gönder (karar verme, yöneylem)', () => needDS() && moduleGonder('karar')], '-', ['Değişken kümeleri', () => needDS() && dlgKumeler()], ['Veri kalite kontrolü', () => openAnalysis('quality')], ['KVKK: kişisel verileri bul ve anonimleştir…', () => needDS() && dlgKvkk()]],
  'Dönüştür': [['Anket dosyasını dönüştür (Google / Microsoft Forms, SurveyMonkey)…', () => needDS() && dlgAnket()], '-', ['Değişken hesapla (formül)', () => needDS() && dlgCompute()], ['Ölçek puanı hesapla', () => needDS() && dlgScale()], ['Ters kodla (Likert)', () => needDS() && dlgReverse()], '-', ['Aynı değişkene yeniden kodla', () => needDS() && dlgRecode(true)], ['Farklı değişkene yeniden kodla', () => needDS() && dlgRecode()], ['Otomatik yeniden kodla', () => needDS() && dlgAutorecode()], ['Görsel gruplama (binning)', () => needDS() && dlgBin()], '-', ['Vakalar içinde değerleri say', () => needDS() && dlgCount()], ['Vaka sıralama (rank)', () => needDS() && dlgRank()], ['Eksik değerleri değiştir', () => needDS() && dlgReplace()], '-', ['Tarih ve saat sihirbazı', () => needDS() && dlgTarih()], ['Zaman serisi oluştur (gecikme / fark)', () => needDS() && dlgZamanSerisi()]],
  Analiz: [['✦ Test seçici (hangi analizi yapmalıyım?)', () => needDS() && wizard()], '#Betimsel İstatistikler', ['Frekanslar', () => openAnalysis('freq')], ['Betimsel İstatistikler', () => openAnalysis('desc')], ['Keşfet (Normallik)', () => openAnalysis('explore')], ['Çapraz Tablolar (Ki-Kare)', () => openAnalysis('crosstab')],
    '#Ortalamaları Karşılaştır', ['Ortalamalar', () => openAnalysis('means')], ['Tek örneklem t-testi', () => openAnalysis('t1')], ['Bağımsız örneklem t-testi', () => openAnalysis('tind')], ['Eşleştirilmiş örneklem t-testi', () => openAnalysis('tpair')], ['Tek yönlü ANOVA', () => openAnalysis('anova')], ['Eşdeğerlik testi (TOST)', () => openAnalysis('tost')], ['Çoklu test düzeltmesi (Bonferroni, Holm, BH)', () => openAnalysis('pduz')],
    '#Grupları Karşılaştırma', ['Alt grup analizi (etkileşim, orman grafiği)', () => openAnalysis('altgrup')], ['Regresyonun gruplar arası karşılaştırması (Chow)', () => openAnalysis('chow')], ['Korelasyonların karşılaştırılması', () => openAnalysis('korkar')], ['Fark-farklar (DiD)', () => openAnalysis('did')],
    '#Klinik Araştırma', ['Ölçüm yöntemi uyumu (Bland-Altman, Passing-Bablok)', () => openAnalysis('yuyum')], ['Eğilim skoru (eşleştirme, IPTW)', () => openAnalysis('egilim')],
    '#Korelasyon', ['İki değişkenli korelasyon', () => openAnalysis('corr')], ['Kısmi korelasyon', () => openAnalysis('pcorr')],
    '#Parametrik Olmayan Testler', ['Mann-Whitney U (2 bağımsız grup)', () => openAnalysis('mw')], ['Wilcoxon (2 ilişkili ölçüm)', () => openAnalysis('wil')], ['Kruskal-Wallis H (k bağımsız grup)', () => openAnalysis('kw')], ['Friedman (k ilişkili ölçüm)', () => openAnalysis('fried')], ['Ki-kare uyum iyiliği', () => openAnalysis('gof')], ['Binom testi', () => openAnalysis('binom')], ['Tek örneklem Kolmogorov-Smirnov', () => openAnalysis('ks1')], ['McNemar', () => openAnalysis('mcn')], ['Cochran Q', () => openAnalysis('cochq')], ['Medyan testi (k bağımsız grup)', () => openAnalysis('medtest')], ['Jonckheere-Terpstra (sıralı gruplar)', () => openAnalysis('jt')], ['İki örneklem Kolmogorov-Smirnov', () => openAnalysis('ks2')], ['Moses uç tepki testi', () => openAnalysis('moses')], ['İşaret testi (2 ilişkili ölçüm)', () => openAnalysis('sign')], ['Permütasyon testi ve Yuen', () => openAnalysis('permyuen')],
    '#Genel Doğrusal Model', ['Faktöriyel ANOVA / ANCOVA', () => openAnalysis('glmuni')], ['Çok değişkenli (MANOVA)', () => openAnalysis('manova')], ['Tekrarlı ölçümler / karma desen', () => openAnalysis('rmanova')], ['İki iç-denek faktörlü tekrarlı ölçümler', () => openAnalysis('rm2')],
    '#Regresyon', ['Doğrusal regresyon', () => openAnalysis('linreg')], ['İkili lojistik regresyon', () => openAnalysis('logit')], ['Multinomial lojistik regresyon', () => openAnalysis('mnlogit')], ['Sıralı lojistik regresyon', () => openAnalysis('ordreg')], ['Eğri tahmini', () => openAnalysis('curve')], ['Doğrusal olmayan regresyon', () => openAnalysis('nlr')], ['Ağırlık tahmini (WLS)', () => openAnalysis('wls')], ['İki aşamalı EKK (2SLS)', () => openAnalysis('tsls')], ['Kategorik regresyon (CATREG)', () => openAnalysis('catreg')], ['Kantil regresyon', () => openAnalysis('kantil')], ['Tobit (sansürlü) regresyon', () => openAnalysis('tobit')],
    '#Ölçek ve Boyut İndirgeme', ['Güvenirlik analizi (Cronbach α)', () => openAnalysis('reliab')], ['Faktör analizi (AFA / TBA)', () => openAnalysis('efa')], ['Ortak yöntem varyansı (Harman tek faktör)', () => openAnalysis('harman')], ['Doğrulayıcı faktör analizi (DFA)', () => openAnalysis('cfa')], ['Madde analizi (%27 alt–üst grup)', () => openAnalysis('madde')], ['Kapsam geçerliği (Lawshe, KGİ, Aiken V)', () => openAnalysis('kgo')], ['Çok puanlayıcılı uyum (Fleiss, Krippendorff)', () => openAnalysis('uyumk')], ['✦ Ölçek uyarlama sihirbazı…', () => dlgOlcekSihirbazi()], ['Sınıf içi korelasyon (ICC)', () => openAnalysis('icc')], ['Kategorik temel bileşenler (CATPCA)', () => openAnalysis('catpca')],
    '#Aracı / Düzenleyici (PROCESS)', ['Aracı değişken analizi (Model 4)', () => openAnalysis('proc4')], ['Düzenleyici değişken analizi (Model 1)', () => openAnalysis('proc1')],
    '#Sınıflama', ['K-ortalamalar kümeleme', () => openAnalysis('kmeans')], ['Hiyerarşik kümeleme', () => openAnalysis('hclust')], ['Diskriminant analizi', () => openAnalysis('discrim')], ['ROC eğrisi ve karşılaştırma (DeLong)', () => openAnalysis('roc')], ['Tanı testi ölçütleri (duyarlılık, PPD, LR)', () => openAnalysis('tani')],
    ['İki aşamalı kümeleme (TwoStep)', () => openAnalysis('twostep')], ['Otomatik küme sayısı (k-ortalamalar + BIC)', () => openAnalysis('autoclus')],
    '#Makine Öğrenmesi', ['Model karşılaştırma (çapraz doğrulama)', () => openAnalysis('mlkar')], ['Cezalı regresyon (ridge, lasso, elastik ağ)', () => openAnalysis('cezali')], ['Rastgele orman (SHAP)', () => openAnalysis('orman')], ['Gradyan artırma (SHAP)', () => openAnalysis('gbm')], ['Karar ağacı (CRT)', () => openAnalysis('tree')], ['Naive Bayes', () => openAnalysis('nbayes')], ['Bulanık üyelik tabanlı kestirim', () => openAnalysis('bulkes')], ['En yakın komşu (KNN)', () => openAnalysis('knn')], ['Yapay sinir ağı (MLP)', () => openAnalysis('mlp')], ['Destek vektör makinesi (SVM)', () => openAnalysis('svm')], ['DBSCAN kümeleme', () => openAnalysis('dbscan')],
    '#Genelleştirilmiş ve Karma Modeller', ['Genelleştirilmiş doğrusal model (Poisson, Gamma…)', () => openAnalysis('genlin')], ['Genelleştirilmiş tahmin denklemleri (GEE)', () => openAnalysis('gee')], ['Karma doğrusal model (rastgele kesişim / eğim)', () => openAnalysis('mixed')],
    '#Sağkalım', ['Kaplan-Meier', () => openAnalysis('km')], ['Cox regresyonu', () => openAnalysis('cox')], ['Yaşam tabloları', () => openAnalysis('lifetab')], ['Yarışan riskler (Fine-Gray)', () => openAnalysis('cif')], ['Weibull modeli (AFT)', () => openAnalysis('weib')],
    '#Tahminleme (Zaman Serisi)', ['Otokorelasyonlar (ACF / PACF)', () => openAnalysis('tsacf')], ['Üstel düzeltme', () => openAnalysis('expsm')], ['ARIMA', () => openAnalysis('arima')], ['Mevsimsel ayrıştırma', () => openAnalysis('seasdec')],
    '#Eksik Değerler', ['Eksik değer analizi (Little MCAR)', () => openAnalysis('mva')], ['Çoklu atama (MICE)', () => openAnalysis('mi')],
    '#Ölçekleme ve Tablolar', ['Uyum analizi', () => openAnalysis('corresp')], ['Çok boyutlu ölçekleme', () => openAnalysis('mds')], ['Uzaklıklar', () => openAnalysis('dist')], ['Pivot tablo (katmanlı, sürükle-bırak)', () => openAnalysis('pivot')], ['Özel tablolar', () => openAnalysis('ctables')], ['Çoklu yanıt analizi', () => openAnalysis('mrset')], ['TURF analizi', () => openAnalysis('turf')],
    '#Çok Kriterli Karar Verme', ['ÇKKV: ağırlık + TOPSIS / VIKOR / MOORA', () => openAnalysis('ckkv')], ['AHP (ikili karşılaştırma, tutarlılık)', () => openAnalysis('ahp')], ['DEMATEL (neden-sonuç)', () => openAnalysis('dematel')],
    '#Mekânsal Analiz', ['Mekânsal otokorelasyon (Moran I)', () => openAnalysis('moran')], ['Mekânsal regresyon (gecikme, hata)', () => openAnalysis('mekreg')],
    '#Pazarlama', ['Conjoint analizi ve pazar benzetimi', () => openAnalysis('conj')],
    '#Madde Tepki Kuramı', ['Rasch / 1PL / 2PL / GRM', () => openAnalysis('irt')], ['Değişen madde işlevi (DIF)', () => openAnalysis('dif')],
    '#Bulanık Küme (fsQCA)', ['fsQCA: kalibrasyon, doğruluk tablosu, çözümler', () => openAnalysis('fsqca')],
    '#Nitel Analiz', ['Tema-kod tablosu ve kodlayıcı uyumu', () => openAnalysis('nitel')], ['Kelime sıklığı ve kelime bulutu', () => openAnalysis('kelime')], ['Nitel kodlama aracı…', () => needDS() && dlgKodlama()],
    '#Bibliyometri', ['Bibliyometrik veri aç (WoS / Scopus)…', () => dlgBiblio()], ['Bibliyometrik analiz', () => openAnalysis('biblio')],
    '#Meta-Analiz', ['Hazır etki büyüklükleri (etki + SH)', () => openAnalysis('meta_es')], ['Ortalama farkı (Hedges g)', () => openAnalysis('meta_smd')], ['Korelasyon (Fisher z)', () => openAnalysis('meta_kor')], ['Odds oranı (2×2 tablolar)', () => openAnalysis('meta_or')],
    '#Karmaşık Örneklem', ['Betimsel istatistikler (ağırlık, tabaka, küme)', () => openAnalysis('cs_desc')], ['Çapraz tablo ve Rao-Scott testi', () => openAnalysis('cs_rs')], ['Doğrusal regresyon (tasarım tabanlı)', () => openAnalysis('cs_reg')], ['Lojistik regresyon (tasarım tabanlı)', () => openAnalysis('cs_log')], ['Ağırlık düzeltme (raking, kalibrasyon, kırpma)', () => openAnalysis('cs_rake')], ['Örneklem büyüklüğü ve tabakalara dağıtım', () => openAnalysis('orndag')],
    '#Diğer', ['Runs (akış) testi', () => openAnalysis('runs')], ['Oran istatistikleri', () => openAnalysis('ratio')], ['Bootstrap (yeniden örnekleme)', () => openAnalysis('boot')], ['Güç analizi (örneklem büyüklüğü)', () => openAnalysis('power')], ['Evrene göre örneklem büyüklüğü (tez tablosu)', () => openAnalysis('evren')]],
  Rapor: [['✦ Ölçek uyarlama sihirbazı (geçerlik + güvenirlik)…', () => dlgOlcekSihirbazi()], '-', ['Bulgular bölümü oluştur (tez / APA)…', () => needDS() && dlgBulgular()], ['Yöntem bölümü taslağı (kaynakçalı)…', () => needDS() && dlgYontem()], '-', ['Analiz denetimi (tüm çıktılar)', () => needDS() && dlgDenetim()], ['Denetçi notlarını kartlarda göster / gizle', () => { DENET.acik = !DENET.acik; try { localStorage.setItem('acadexStat.denet', DENET.acik ? '1' : '0'); } catch { } if (S.view === 'output') renderAll(); APP.toast(DENET.acik ? 'Denetçi notları gösteriliyor.' : 'Denetçi notları gizlendi.'); }], '-', ['Yeniden üretilebilir paket (.zip)', () => reproPaket()]],
  Grafikler: [['✦ Grafik oluşturucu (sürükle-bırak)', () => openAnalysis('gb')], '-', ['Histogram', () => openAnalysis('c_hist')], ['Çubuk grafik', () => openAnalysis('c_bar')], ['Kutu grafiği', () => openAnalysis('c_box')], ['Saçılım grafiği', () => openAnalysis('c_scatter')], ['Pasta grafik', () => openAnalysis('c_pie')], '-', ['Çizgi grafik', () => openAnalysis('c_line')], ['Hata çubuğu grafiği', () => openAnalysis('c_err')], ['Yığılmış çubuk (%)', () => openAnalysis('c_stack')], ['Saçılım matrisi', () => openAnalysis('c_spm')]],
  'Yardım': [['Program hakkında ve sorular', () => BILGI.tanit()], ['Acadex Stat\'a atıf (APA / BibTeX)', () => dlgAtif()], ['Doğrulama raporu', () => dlgDogrulama()], ['Klavye kısayolları', () => dlgKisayol()]]
};
/* Acadex SEM köprüsü (18.12.2026): etkin veri setini aynı tarayıcıda IndexedDB 'acadex-analiz'/'aktar' anahtarı 'stat'e yazar ve SEM'i açar.
   Veri sunucuya gitmez; SEM açılışta okur ve kaydı siler (analiz/sem/kaynak/sem-app.js → baslat). Filtre/ağırlık uygulanmaz, bütün vakalar gider. */
function semeGonder() {
  const ac = indexedDB.open('acadex-analiz', 1); ac.onupgradeneeded = () => ac.result.createObjectStore('aktar');
  ac.onerror = () => APP.toast('Veri aktarılamadı: tarayıcı depolaması kullanılamıyor.');
  ac.onsuccess = () => { const tx = ac.result.transaction('aktar', 'readwrite'); tx.objectStore('aktar').put({ ad: S.ds.name || 'Acadex Stat verisi', vars: S.ds.vars.map((v) => ({ name: v.name, label: v.label || '', type: v.type, measure: v.measure, valueLabels: v.valueLabels || {}, missing: v.missing || { values: [], range: null } })), cols: S.ds.cols, t: Date.now() }, 'stat');
    tx.oncomplete = () => { const w = window.open('../sem/?veri=stat', '_blank'); if (!w) location.href = '../sem/?veri=stat'; APP.toast(`${S.ds.vars.length} değişken Acadex SEM'e gönderildi.` + (S.ds.filter || S.ds.weight ? ' Filtre ve ağırlık SEM\'de uygulanmaz; bütün vakalar gönderildi.' : '')); }; };
}
/* Acadex Convert köprüsü (27.12.2026): 'aktar' anahtarı 'convert' okunur ve silinir. Açık çalışma varsa üstüne yazmadan önce sorulur. */
function converttanAl() {
  const ac = indexedDB.open('acadex-analiz', 1); ac.onupgradeneeded = () => ac.result.createObjectStore('aktar');
  ac.onerror = () => APP.toast('Veri alınamadı: tarayıcı depolaması kullanılamıyor.');
  ac.onsuccess = () => { const d = ac.result.transaction('aktar', 'readwrite').objectStore('aktar'), g = d.get('convert');
    g.onsuccess = () => { const j = g.result; if (!j || !Array.isArray(j.vars) || !j.vars.length) return; d.delete('convert');
      const al = () => { setDataset({ vars: j.vars, cols: j.cols }, j.ad); APP.toast(`${j.vars.length} değişken alındı (${j.kay === 'Acadex Nitel' ? j.kay : 'Acadex Convert'}).`); };
      if (!S.ds) al(); else dialog('Yeni veri açılsın mı?', `<p>Açık olan "${esc(S.ds.name)}" verisi ve çıktıları kapanacak, yerine "${esc(j.ad)}" açılacak. Saklamak istiyorsanız önce vazgeçip Dosya › Projeyi kaydet deyin.</p>`, () => { al(); }, 'Yeni veriyi aç'); }; };
}
/* Acadex PLS köprüsü (19.12.2026): SEM köprüsüyle aynı yol, anahtar 'pls'. PLS açılışta okur ve siler (analiz/pls/kaynak/pls-app.js → baslat). */
function plseGonder() {
  const ac = indexedDB.open('acadex-analiz', 1); ac.onupgradeneeded = () => ac.result.createObjectStore('aktar');
  ac.onerror = () => APP.toast('Veri aktarılamadı: tarayıcı depolaması kullanılamıyor.');
  ac.onsuccess = () => { const tx = ac.result.transaction('aktar', 'readwrite'); tx.objectStore('aktar').put({ ad: S.ds.name || 'Acadex Stat verisi', vars: S.ds.vars.map((v) => ({ name: v.name, label: v.label || '', type: v.type, measure: v.measure, valueLabels: v.valueLabels || {}, missing: v.missing || { values: [], range: null } })), cols: S.ds.cols, t: Date.now() }, 'pls');
    tx.oncomplete = () => { const w = window.open('../pls/?veri=stat', '_blank'); if (!w) location.href = '../pls/?veri=stat'; APP.toast(`${S.ds.vars.length} değişken Acadex PLS'e gönderildi.` + (S.ds.filter || S.ds.weight ? ' Filtre ve ağırlık PLS\'te uygulanmaz; bütün vakalar gönderildi.' : '')); }; };
}
/* Acadex Ekonometri ve Acadex Karar köprüsü (28.12.2026): m = 'ekonometri' | 'karar' (IndexedDB anahtarı ve klasör adı); karşı taraf eko-modul.js / krr-modul.js → stattanAl. */
function moduleGonder(m) {
  const ac = indexedDB.open('acadex-analiz', 1); ac.onupgradeneeded = () => ac.result.createObjectStore('aktar'); ac.onerror = () => APP.toast('Veri aktarılamadı: tarayıcı depolaması kullanılamıyor.');
  ac.onsuccess = () => { const tx = ac.result.transaction('aktar', 'readwrite'); tx.objectStore('aktar').put({ ad: S.ds.name || 'Stat verisi', vars: S.ds.vars, cols: S.ds.cols, t: Date.now() }, m); tx.oncomplete = () => { const w = window.open(`../${m}/?veri=stat`, '_blank'); if (!w) location.href = `../${m}/?veri=stat`; }; };
}
function needDS() { if (!S.ds) { APP.toast('Önce bir veri dosyası açın veya örnek veriyi yükleyin.'); return false; } return true; }
function menuHTML(items) {
  return items.map(it => {
    if (it === '-') return '<div class="sep"></div>';
    if (typeof it === 'string' && it[0] === '#') return `<div class="mh">${esc(it.slice(1))}</div>`;
    if (it.length === 1 && it[0][0] === '#') return `<div class="mh">${esc(it[0].slice(1))}</div>`;
    const [l, fn, k] = it, an = fn && (String(fn).match(/openAnalysis\('(\w+)'\)/) || [])[1];   /* 20.12.2026: analize giden her öğeye ⓘ (analiz/ortak/bilgi.js) */
    return `<button class="mi${an && AN[an] ? ' mi-bilgi-var' : ''}" ${fn ? '' : 'disabled style="opacity:.45;cursor:default"'}>${esc(l)}${k ? `<span class="k">${k}</span>` : ''}${an && AN[an] ? `<span class="bilgi-d" role="button" tabindex="-1" data-bilgi-an="${an}" aria-label="Bilgi: ${esc(AN[an].title)}">ⓘ</span>` : ''}</button>`;
  }).join('');
}
function bindMenu(el, items) { BILGI.stil(); const real = items.filter(it => it !== '-' && !(typeof it === 'string') && !(it.length === 1)); $$('.mi', el).forEach((b, i) => { const fn = real[i][1]; if (fn) b.onclick = (e) => { const bi = e.target.closest('[data-bilgi-an]'); closeMenus(); if (bi) return BILGI.ac(BILGI.stat(AN[bi.dataset.bilgiAn])); fn(); }; }); }
function closeMenus() { $$('.menu').forEach(m => m.remove()); $$('.mbtn.open').forEach(b => b.classList.remove('open')); }
function openMenu(btn, name) {
  const was = btn.classList.contains('open'); closeMenus(); if (was) return;
  btn.classList.add('open'); const m = h(`<div class="menu">${menuHTML(MENUS[name])}</div>`); m.style.left = btn.offsetLeft + 'px'; document.querySelector('.top').appendChild(m); bindMenu(m, MENUS[name]);
}
function openMobileMenu() {
  closeMenus(); const all = Object.entries(MENUS).flatMap(([k, v]) => ['#' + k, ...v]);
  const m = h(`<div class="menu mob">${menuHTML(all)}</div>`); document.querySelector('.top').appendChild(m); bindMenu(m, all);
}

/* ---------- üst/alt çubuk ---------- */
function renderTop() {
  $('.menubar').innerHTML = Object.keys(MENUS).map(k => `<button class="mbtn" data-m="${k}">${k}</button>`).join('');
  $$('.mbtn').forEach(b => b.onclick = e => { e.stopPropagation(); openMenu(b, b.dataset.m); });
}
function renderSub() {
  const ds = S.ds, n = S.outputs.length;
  $('.tabs').innerHTML = [['data', 'Veri'], ['vars', 'Değişkenler'], ['output', 'Çıktı' + (n ? ` <span class="cnt">${n}</span>` : '')]].map(([k, l]) => `<button class="tab ${S.view === k ? 'on' : ''}" data-v="${k}">${l}</button>`).join('');
  $$('.tab').forEach(t => t.onclick = () => { S.view = t.dataset.v; renderAll(); });
  $('.dsinfo').innerHTML = ds ? `<b>${esc(ds.name)}</b><span class="mono">${DS.N()} vaka × ${ds.vars.length} değişken</span>${ds.filter ? `<span class="badge" id="bF">Filtre: ${DS.active ? new Set(DS.active).size : DS.N()}/${DS.N()}</span>` : ''}${ds.split ? `<span class="badge" id="bS">Bölünmüş: ${esc(ds.split)}</span>` : ''}${ds.weight ? `<span class="badge" id="bW">Ağırlık: ${esc(ds.weight)}</span>` : ''}` : '';
  const bF = $('#bF'), bS = $('#bS'), bW = $('#bW'); if (bF) bF.onclick = dlgSelect; if (bS) bS.onclick = dlgSplit; if (bW) bW.onclick = dlgWeight;
  const tg = $('#lblToggle'); tg.classList.toggle('on', S.labels); tg.classList.toggle('hidden', S.view !== 'data' || !ds);
}

/* ---------- görünümler ---------- */
function renderAll() { renderSub(); const v = $('.view'); v.innerHTML = ''; if (!S.ds) return renderWelcome(v); if (S.view === 'data') renderGrid(v); else if (S.view === 'vars') renderVars(v); else renderOutput(v); }
function renderWelcome(v) {
  v.appendChild(h(`<div class="welcome"><div class="wbox">
    <h1>Verini yükle, <em>sonucu anla.</em></h1>
    <p>SPSS (.sav), Excel veya CSV dosyanı bırak. Analizler tarayıcında çalışır; verin bilgisayarından dışarı çıkmaz.</p>
    <div class="drop" id="drop"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" style="color:var(--acc)"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/></svg><b>Dosyayı buraya sürükle</b><span>.sav · .xlsx · .csv · .acadex</span></div>
    <div class="wacts"><button class="btn pri" id="wOpen">Dosya seç</button><button class="btn" id="wSample">Örnek anket verisiyle dene</button><button class="btn" id="wBlank">Boş veri</button></div>
    <div class="feat"><div><b>Gizlilik</b>Hesaplamalar cihazında yapılır; sağlık ve anket verileri için güvenli.</div><div><b>APA 7 yorumu</b>Her analizin altında rapora hazır Türkçe cümle.</div><div><b>Canlı sonuç</b>Değişkeni değiştir, tablo anında güncellensin.</div></div>
    <p class="marka">SPSS ve AMOS, IBM Corp.’un; SmartPLS, SmartPLS GmbH’nin markalarıdır. Acadex Stat bu kuruluşlarla bağlantılı değildir; .sav dosyalarını açabilmesi ve SPSS söz dizimini çevirebilmesi yalnızca birlikte çalışabilirlik içindir.</p>
  </div></div>`));
  $('#wOpen').onclick = () => openFilePicker(); $('#wSample').onclick = sampleData; $('#wBlank').onclick = blankData;
  const d = $('#drop'); d.onclick = () => openFilePicker();
}

/* --- veri görünümü (sanal kaydırma) --- */
function renderGrid(v) {
  const ds = S.ds, n = DS.N(), RH = 30, act = DS.active ? new Set(DS.active) : null;
  const g = h(`<div class="grid" tabindex="0"><div class="g-head"></div><div class="g-body"></div><div class="add-row"><button class="lnk" id="addRow">+ 10 satır ekle</button></div></div>`);
  v.appendChild(g);
  const head = $('.g-head', g), body = $('.g-body', g);
  head.innerHTML = `<div class="g-c rn">#</div>` + ds.vars.map((vv, c) => `<div class="g-c" data-c="${c}" title="${esc(vv.label || vv.name)}">${micon(vv)}<span style="overflow:hidden;text-overflow:ellipsis">${esc(vv.name)}</span></div>`).join('');
  $$('.g-c[data-c]', head).forEach(e => e.ondblclick = () => { S.view = 'vars'; renderAll(); setTimeout(() => { const r = $$('.vt tbody tr')[+e.dataset.c]; r && r.scrollIntoView({ block: 'center' }); r && $('input', r).focus(); }, 30); });
  body.style.height = n * RH + 'px';
  let last = '';
  const draw = () => {
    const top = g.scrollTop, hgt = g.clientHeight; const r0 = Math.max(0, Math.floor(top / RH) - 5), r1 = Math.min(n, Math.ceil((top + hgt) / RH) + 5);
    const key = r0 + ':' + r1 + ':' + S.cur.r + ':' + S.cur.c + ':' + S.labels + ':' + (draw.ver || 0); if (key === last) return; last = key;
    let html = '';
    for (let r = r0; r < r1; r++) {
      html += `<div class="g-row ${act && !act.has(r) ? 'off' : ''}" style="top:${r * RH}px"><div class="g-c rn" ${act && !act.has(r) ? 'title="Filtre dışında"' : ''}>${r + 1}</div>`;
      ds.vars.forEach((vv, c) => {
        const x = ds.cols[c][r]; const sys = x === null || x === undefined, um = !sys && DS.isUserMiss(vv, x);
        const txt = sys ? (vv.type === 'numeric' ? '·' : '') : vv.fmt === 'tarih' && !(S.labels && vv.valueLabels[String(x)] !== undefined) ? EK.tarihYaz(x) : (S.labels ? DS.lab(vv, x) : (vv.type === 'numeric' ? fmtN(x, vv.decimals) : x));
        html += `<div class="g-c ${vv.type === 'numeric' && !(S.labels && vv.valueLabels[String(x)] !== undefined) ? 'num' : ''} ${sys ? 'miss' : ''} ${um ? 'umiss' : ''} ${S.cur.r === r && S.cur.c === c ? 'cur' : ''}" data-r="${r}" data-c="${c}">${esc(txt)}</div>`;
      });
      html += '</div>';
    }
    body.innerHTML = html;
  };
  g.onscroll = draw; draw(); renderGrid.redraw = () => { draw.ver = (draw.ver || 0) + 1; draw(); };
  body.onclick = e => { const c = e.target.closest('.g-c[data-c]'); if (!c) return; S.cur = { r: +c.dataset.r, c: +c.dataset.c }; renderGrid.redraw(); g.focus({ preventScroll: true }); };
  body.ondblclick = e => { const c = e.target.closest('.g-c[data-c]'); if (c) editCell(g, +c.dataset.r, +c.dataset.c); };
  g.onkeydown = e => {
    if ($('.g-edit', g)) return; const { r, c } = S.cur; let nr = r, nc = c;
    if (e.key === 'ArrowDown') nr++; else if (e.key === 'ArrowUp') nr--; else if (e.key === 'ArrowRight' || e.key === 'Tab') nc++; else if (e.key === 'ArrowLeft') nc--;
    else if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); return editCell(g, r, c); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { setCell(r, c, null); return renderGrid.redraw(); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); return editCell(g, r, c, e.key); }
    else return;
    e.preventDefault(); S.cur = { r: Math.max(0, Math.min(n - 1, nr)), c: Math.max(0, Math.min(ds.vars.length - 1, nc)) };
    const y = S.cur.r * RH; if (y < g.scrollTop + 34) g.scrollTop = y - 34; else if (y + RH > g.scrollTop + g.clientHeight - 10) g.scrollTop = y + RH - g.clientHeight + 10;
    const cellEl = $(`.g-c[data-r="${S.cur.r}"][data-c="${S.cur.c}"]`, g); renderGrid.redraw(); if (cellEl) { const x = 56 + S.cur.c * 112; if (x < g.scrollLeft + 56) g.scrollLeft = x - 56; else if (x + 112 > g.scrollLeft + g.clientWidth) g.scrollLeft = x + 112 - g.clientWidth; }
  };
  $('#addRow', g).onclick = () => addRows(10);
}
function editCell(g, r, c, initial) {
  const el = $(`.g-c[data-r="${r}"][data-c="${c}"]`, g); if (!el) return; const vv = S.ds.vars[c], x = S.ds.cols[c][r];
  const inp = h(`<input class="g-edit">`); inp.value = initial ?? (x === null || x === undefined ? '' : vv.fmt === 'tarih' ? EK.tarihYaz(x) : String(x));
  const rect = el.getBoundingClientRect(), gr = g.getBoundingClientRect();
  Object.assign(inp.style, { left: rect.left - gr.left + g.scrollLeft + 'px', top: rect.top - gr.top + g.scrollTop + 'px', width: rect.width + 'px', height: rect.height + 'px' });
  g.appendChild(inp); inp.focus(); if (initial === undefined) inp.select();
  let done = false;
  const commit = (move) => { if (done) return; done = true; const ok = setCell(r, c, inp.value, true); inp.remove(); if (ok && move) S.cur = { r: Math.min(DS.N() - 1, r + 1), c }; renderGrid.redraw(); g.focus({ preventScroll: true }); };
  inp.onkeydown = e => { if (['Enter', 'Tab', 'Escape'].includes(e.key)) e.stopPropagation(); /* ızgaranın Enter'ı yeni düzenleyici açmasın */ if (e.key === 'Enter') { e.preventDefault(); commit(true); } else if (e.key === 'Escape') { done = true; inp.remove(); g.focus(); } else if (e.key === 'Tab') { e.preventDefault(); commit(false); S.cur.c = Math.min(S.ds.vars.length - 1, c + 1); renderGrid.redraw(); } };
  inp.onblur = () => commit(false);
}
function setCell(r, c, raw, fromText) {
  const vv = S.ds.vars[c]; let val = raw;
  if (fromText) {
    const s = String(raw).trim();
    if (s === '') val = null;
    else if (vv.fmt === 'tarih') { const t = EK.tarihOku(s); if (t === null) { APP.toast(`"${esc(vv.name)}" bir tarih değişkeni; gg.aa.yyyy biçiminde girin.`); return false; } val = t; }
    else if (vv.type === 'numeric') { const num = Number(s.replace(',', '.')); if (!isFinite(num)) { APP.toast(`"${esc(vv.name)}" sayısal bir değişken; sayı girin.`); return false; } val = num; }
    else val = s;
  }
  S.ds.cols[c][r] = val; changed(); return true;
}
function addRows(k) { S.ds.cols.forEach(col => { for (let i = 0; i < k; i++) col.push(null); }); changed(); if (S.view === 'data') renderAll(); APP.toast(`${k} boş satır eklendi.`); }
function addVariable() { APP.addVar({ name: uniqueName('VAR'), label: '', type: 'numeric', decimals: 2, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }); S.view = 'vars'; renderAll(); const rows = $$('.vt tbody tr'); rows[rows.length - 1]?.scrollIntoView(); }

/* --- değişken görünümü --- */
function renderVars(v) {
  const ds = S.ds;
  const w = h(`<div class="vtable"><table class="vt"><thead><tr><th></th><th style="width:170px">Ad</th><th style="width:110px">Tür</th><th style="width:76px">Ondalık</th><th>Etiket</th><th style="width:200px">Değer etiketleri</th><th style="width:150px">Eksik değerler</th><th style="width:140px">Ölçüm</th><th style="width:40px"></th></tr></thead><tbody></tbody></table><div style="padding:12px 16px"><button class="lnk" id="addVar">+ Değişken ekle</button></div></div>`);
  v.appendChild(w);
  const tb = $('tbody', w);
  ds.vars.forEach((vv, i) => {
    if (ds.useSet && ds.sets && ds.sets[ds.useSet] && !ds.sets[ds.useSet].includes(vv.name)) return;
    const vl = Object.entries(vv.valueLabels || {}), ms = missText(vv);
    const tr = h(`<tr><td class="rn">${i + 1}</td>
      <td><input value="${esc(vv.name)}" data-k="name"></td>
      <td><select data-k="type"><option value="numeric" ${vv.type === 'numeric' && vv.fmt !== 'tarih' ? 'selected' : ''}>Sayısal</option><option value="tarih" ${vv.fmt === 'tarih' ? 'selected' : ''}>Tarih</option><option value="string" ${vv.type === 'string' ? 'selected' : ''}>Metin</option></select></td>
      <td><input type="number" min="0" max="8" value="${vv.decimals ?? 0}" data-k="decimals" ${vv.type === 'string' ? 'disabled' : ''}></td>
      <td><input value="${esc(vv.label || '')}" data-k="label" placeholder="Açıklama ekle…"></td>
      <td><button class="pill-btn" data-a="vl">${vl.length ? esc(vl.slice(0, 3).map(([k, l]) => `${k}=${l}`).join(', ')) + (vl.length > 3 ? ' …' : '') : 'Yok — ekle'}</button></td>
      <td><button class="pill-btn" data-a="miss">${ms || 'Yok'}</button></td>
      <td><select data-k="measure">${[['scale', 'Ölçek'], ['ordinal', 'Sıralı'], ['nominal', 'Nominal']].map(([k, l]) => `<option value="${k}" ${vv.measure === k ? 'selected' : ''} ${vv.type === 'string' && k === 'scale' ? 'disabled' : ''}>${l}</option>`).join('')}</select></td>
      <td><button class="icon-btn" style="width:30px;height:30px;border:none" title="Değişkeni sil" data-a="del">✕</button></td></tr>`);
    tb.appendChild(tr);
    $$('[data-k]', tr).forEach(inp => inp.onchange = () => updateVar(i, inp.dataset.k, inp.value, inp));
    $('[data-a=vl]', tr).onclick = () => dlgValueLabels(i); $('[data-a=miss]', tr).onclick = () => dlgMissing(i);
    $('[data-a=del]', tr).onclick = () => { if (confirm(`"${vv.name}" değişkeni silinsin mi? Bu işlem geri alınamaz.`)) { const nm = vv.name; ds.vars.splice(i, 1); ds.cols.splice(i, 1); S.outputs.forEach(o => Object.keys(o.sp.f).forEach(k => o.sp.f[k] = o.sp.f[k].filter(x => x !== nm))); changed(); renderAll(); } };
  });
  $('#addVar', w).onclick = addVariable;
}
function missText(v) { const m = v.missing || {}; const p = []; if (m.values && m.values.length) p.push(m.values.join(', ')); if (m.range) p.push(`${m.range[0]}–${m.range[1]}`); return esc(p.join('; ')); }
function updateVar(i, k, val, inp) {
  const v = S.ds.vars[i], col = S.ds.cols[i];
  if (k === 'name') {
    val = val.trim().replace(/\s+/g, '_');
    if (!/^[\p{L}][\p{L}\p{N}_.]*$/u.test(val)) { APP.toast('Değişken adı harfle başlamalı; yalnızca harf, rakam, _ ve . içerebilir.'); inp.value = v.name; return; }
    if (S.ds.vars.some((x, j) => j !== i && x.name.toLowerCase() === val.toLowerCase())) { APP.toast('Bu adda bir değişken zaten var.'); inp.value = v.name; return; }
    const old = v.name; v.name = val; S.outputs.forEach(o => Object.keys(o.sp.f).forEach(f => o.sp.f[f] = o.sp.f[f].map(x => x === old ? val : x)));
  } else if (k === 'type') {
    if (val === 'tarih') { const { nc, bos } = EK.tarihCevir(i); if (bos && !confirm(`${bos} hücre tarih olarak okunamıyor ve boş (eksik) olacak. Devam edilsin mi?`)) { inp.value = v.type; return; } S.ds.cols[i] = nc; v.type = 'numeric'; v.fmt = 'tarih'; v.decimals = 0; v.measure = 'scale'; changed(); return renderAll(); }
    delete v.fmt;
    if (val === 'string') { for (let r = 0; r < col.length; r++) if (col[r] !== null) col[r] = String(col[r]); v.type = 'string'; if (v.measure === 'scale') v.measure = 'nominal'; }
    else { let lost = 0; const nc = col.map(x => { if (x === null) return null; const n = Number(String(x).replace(',', '.')); if (!isFinite(n) || String(x).trim() === '') { lost++; return null; } return n; });
      if (lost && !confirm(`${lost} hücre sayıya çevrilemiyor ve boş (eksik) olacak. Devam edilsin mi?`)) { inp.value = 'string'; return; }
      S.ds.cols[i] = nc; v.type = 'numeric'; const vl = {}; Object.entries(v.valueLabels).forEach(([a, b]) => { const n = Number(a); if (isFinite(n)) vl[String(n)] = b; }); v.valueLabels = vl; }
  } else if (k === 'decimals') v.decimals = Math.max(0, Math.min(8, parseInt(val) || 0));
  else v[k] = val;
  changed(); if (k === 'type') renderAll();
}

/* ---------- diyalog altyapısı ---------- */
function dialog(title, body, onOk, okLabel = 'Uygula', wide) {
  const s = h(`<div class="scrim"><div class="dlg" ${wide ? 'style="width:min(720px,100%)"' : ''}><div class="dr-h"><h3>${title}</h3><button class="icon-btn x">✕</button></div><div class="dr-b">${body}</div><div class="dr-f"><span class="err" style="margin-right:auto"></span><button class="btn sm" data-c>Vazgeç</button><button class="btn sm pri" data-ok>${okLabel}</button></div></div></div>`);
  document.body.appendChild(s); const close = () => { s.remove(); document.removeEventListener('keydown', k); };
  const k = e => { if (e.key === 'Escape') close(); }; document.addEventListener('keydown', k);
  $('.x', s).onclick = close; $('[data-c]', s).onclick = close; s.onclick = e => { if (e.target === s) close(); };
  $('[data-ok]', s).onclick = () => { const err = DS.withAll(() => onOk(s)); if (err) $('.err', s).textContent = err; else { close(); if (S.ds) { refreshActive(); rerunAll(); renderAll(); } } };
  return s;
}
function varChecklist(filter, sel = []) {
  return `<div class="vlist" style="max-height:220px"><input placeholder="Değişken ara…" oninput="this.nextElementSibling.querySelectorAll('label').forEach(l=>l.style.display=norm(l.textContent).includes(norm(this.value))?'':'none')"><div class="items">${S.ds.vars.filter(filter).map(v => `<label class="vi"><input type="checkbox" value="${esc(v.name)}" ${sel.includes(v.name) ? 'checked' : ''} style="accent-color:var(--acc)">${micon(v)}<span class="nm">${esc(v.name)}</span><span class="lb">${esc(v.label || '')}</span></label>`).join('')}</div></div>`;
}
const checked = s => $$('.vlist input[type=checkbox]:checked', s).map(i => i.value);

function dlgValueLabels(i) {
  const v = S.ds.vars[i]; const rows = Object.entries(v.valueLabels || {});
  const row = (a = '', b = '') => `<div class="lab-row"><input type="text" value="${esc(a)}" placeholder="Değer"><input type="text" value="${esc(b)}" placeholder="Etiket"><button class="icon-btn" style="width:32px;height:36px" onclick="this.parentElement.remove()">✕</button></div>`;
  const s = dialog(`Değer etiketleri — ${esc(v.name)}`, `<div class="help">Her kod için bir anlam yazın (ör. 1 = Kadın). Etiketler tablolarda ve grafiklerde kodların yerine görünür.</div><div class="lab-rows">${(rows.length ? rows : [['', '']]).map(([a, b]) => row(a, b)).join('')}</div><button class="lnk" style="align-self:flex-start" id="addL">+ Satır ekle</button><label class="f">Hızlı ekle: 5'li Likert<button class="btn sm" id="lik" style="align-self:flex-start">1 = Kesinlikle katılmıyorum … 5 = Kesinlikle katılıyorum</button></label>`, s => {
    const vl = {}; for (const r of $$('.lab-row', s)) { const [a, b] = $$('input', r).map(x => x.value.trim()); if (!a && !b) continue; if (!a) return 'Her etiketin bir değeri olmalı.'; const key = v.type === 'numeric' ? (isFinite(Number(a.replace(',', '.'))) ? String(Number(a.replace(',', '.'))) : null) : a; if (key === null) return `"${a}" sayısal bir değer değil.`; vl[key] = b; }
    v.valueLabels = vl; changed(); renderAll();
  });
  $('#addL', s).onclick = () => $('.lab-rows', s).appendChild(h(row()));
  $('#lik', s).onclick = () => { $('.lab-rows', s).innerHTML = ['Kesinlikle katılmıyorum', 'Katılmıyorum', 'Kararsızım', 'Katılıyorum', 'Kesinlikle katılıyorum'].map((l, k) => row(k + 1, l)).join(''); };
}
function dlgMissing(i) {
  const v = S.ds.vars[i], m = v.missing || { values: [], range: null };
  dialog(`Eksik değerler — ${esc(v.name)}`, `<div class="help">Boş hücreler zaten eksik sayılır. Ankette "cevapsız" için kullandığınız kodları (ör. 99) burada tanımlayın; bu kodlar analizlere katılmaz.</div>
    <label class="f">Ayrık eksik değer kodları (virgülle, en fazla 3)<input type="text" id="mv" value="${esc((m.values || []).join(', '))}" placeholder="ör. 99, 98"></label>
    ${v.type === 'numeric' ? `<div class="row2"><label class="f">Aralık: alt<input type="text" id="lo" value="${m.range ? m.range[0] : ''}"></label><label class="f">Aralık: üst<input type="text" id="hi" value="${m.range ? m.range[1] : ''}"></label></div>` : ''}`, s => {
    const vals = $('#mv', s).value.split(/[,;]/).map(x => x.trim()).filter(Boolean); if (vals.length > 3) return 'En fazla 3 ayrık kod tanımlanabilir.';
    const conv = vals.map(x => v.type === 'numeric' ? Number(x.replace(',', '.')) : x); if (conv.some(x => typeof x === 'number' && !isFinite(x))) return 'Kodlar sayı olmalı.';
    let range = null; if (v.type === 'numeric') { const lo = $('#lo', s).value.trim(), hi = $('#hi', s).value.trim(); if (lo || hi) { const a = Number(lo.replace(',', '.')), b = Number(hi.replace(',', '.')); if (!isFinite(a) || !isFinite(b) || a > b) return 'Geçerli bir aralık girin (alt ≤ üst).'; range = [a, b]; } }
    v.missing = { values: conv, range }; changed(); renderAll();
  });
}

/* ---------- dönüştürmeler ---------- */
function dlgReverse() {
  const s = dialog('Ters kodla', `<div class="help">Olumsuz ifadeli maddeleri (ör. "Bölümümü değiştirmeyi düşünüyorum") ölçek puanı hesaplamadan önce ters çevirin. Yeni değer = (min + maks) − eski değer.</div>${varChecklist(v => v.type === 'numeric')}<div class="row2"><label class="f">Ölçek en küçük<input type="number" id="mn" value="1"></label><label class="f">Ölçek en büyük<input type="number" id="mx" value="5"></label></div><label class="f">Sonuç<select id="mode"><option value="new">Yeni değişken oluştur (ad sonuna _t eklenir)</option><option value="same">Aynı değişkenin üzerine yaz</option></select></label>`, s => {
    const names = checked(s); if (!names.length) return 'En az bir değişken seçin.'; const mn = +$('#mn', s).value, mx = +$('#mx', s).value; if (!(mx > mn)) return 'En büyük değer en küçükten büyük olmalı.';
    names.forEach(nm => { const { v, col, i } = DS.get(nm); const nc = col.map(x => typeof x === 'number' && !DS.isMiss(v, x) ? mn + mx - x : x);
      const vl = {}; Object.entries(v.valueLabels).forEach(([k, l]) => { const n = Number(k); if (n >= mn && n <= mx && !DS.isUserMiss(v, n)) vl[String(mn + mx - n)] = l; else vl[k] = l; });
      if ($('#mode', s).value === 'same') { S.ds.cols[i] = nc; v.valueLabels = vl; } else APP.addVar(Object.assign(JSON.parse(JSON.stringify(v)), { name: uniqueName(v.name + '_t'), label: (v.label || v.name) + ' (ters)', valueLabels: vl }), nc); });
    names.forEach(nm => logCmd(`COMPUTE ${$('#mode', s).value === 'same' ? nm : nm + '_t'} = ${mn + mx} - ${nm}.`)); changed(); renderAll(); APP.toast(`${names.length} madde ters kodlandı.`);
  });
  $$('.vlist input', s).forEach(c => c.onchange = () => { const names = checked(s); if (!names.length) return; let lo = Infinity, hi = -Infinity; names.forEach(nm => { const { v, col } = DS.get(nm); col.forEach(x => { if (typeof x === 'number' && !DS.isMiss(v, x)) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }); Object.keys(v.valueLabels).forEach(k => { const n = Number(k); if (isFinite(n) && !DS.isUserMiss(v, n)) { lo = Math.min(lo, n); hi = Math.max(hi, n); } }); }); if (isFinite(lo)) { $('#mn', s).value = lo; $('#mx', s).value = hi; } });
}
function dlgScale() {
  dialog('Ölçek puanı hesapla', `<div class="help">Seçtiğiniz maddelerin ortalamasını veya toplamını yeni bir değişken olarak hesaplar. Ters maddeleri önce "Ters kodla" ile çevirmeyi unutmayın.</div>${varChecklist(v => v.type === 'numeric')}<div class="row2"><label class="f">Yöntem<select id="mt"><option value="mean">Ortalama</option><option value="sum">Toplam</option></select></label><label class="f">En az geçerli madde sayısı<input type="number" id="mv" placeholder="boş = tümü"></label></div><div class="row2"><label class="f">Yeni değişken adı<input type="text" id="nm" value="olcek_puani"></label><label class="f">Etiket<input type="text" id="lb" placeholder="ör. Bölüm memnuniyeti"></label></div>`, s => {
    const names = checked(s); if (names.length < 2) return 'En az iki madde seçin.'; const nm = $('#nm', s).value.trim(); if (!/^[\p{L}][\p{L}\p{N}_.]*$/u.test(nm)) return 'Geçerli bir değişken adı girin.'; if (DS.get(nm)) return 'Bu adda bir değişken zaten var.';
    const its = names.map(DS.get), need = parseInt($('#mv', s).value) || its.length, isSum = $('#mt', s).value === 'sum';
    if (isSum && need < its.length && !confirm('Toplam puanda eksik madde olan katılımcıların puanı düşük çıkar. Yine de devam edilsin mi?')) return 'İptal edildi.';
    const col = []; for (let r = 0; r < DS.n(); r++) { const vals = its.map(it => it.col[r]).filter((x, k) => typeof x === 'number' && !DS.isMiss(its[k].v, x)); col.push(vals.length >= need ? (isSum ? ST.sum(vals) : ST.sum(vals) / vals.length) : null); }
    APP.addVar({ name: nm, label: $('#lb', s).value.trim(), type: 'numeric', decimals: 2, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col); logCmd(need === its.length ? `COMPUTE ${nm} = ${isSum ? 'SUM' : 'MEAN'}(${names.join(', ')}).` : `* ${nm}: ${isSum ? 'SUM' : 'MEAN'}(${names.join(', ')}), en az ${need} geçerli madde — menüden uygulandı.`); renderAll(); APP.toast(`"${esc(nm)}" oluşturuldu (${col.filter(x => x !== null).length} geçerli değer).`);
  });
}
// --- güvenli formül ayrıştırıcı ---
const FN = { MEAN: a => { const v = a.filter(x => !isNaN(x)); return v.length ? ST.sum(v) / v.length : NaN; }, SUM: a => { const v = a.filter(x => !isNaN(x)); return v.length ? ST.sum(v) : NaN; }, MIN: a => { const v = a.filter(x => !isNaN(x)); return v.length ? Math.min(...v) : NaN; }, MAX: a => { const v = a.filter(x => !isNaN(x)); return v.length ? Math.max(...v) : NaN; }, SD: a => { const v = a.filter(x => !isNaN(x)); return v.length > 1 ? Math.sqrt(ST.variance(v)) : NaN; },
  SQRT: a => Math.sqrt(a[0]), ABS: a => Math.abs(a[0]), LN: a => Math.log(a[0]), LG10: a => Math.log10(a[0]), EXP: a => Math.exp(a[0]), RND: a => a.length > 1 ? Math.round(a[0] / a[1]) * a[1] : Math.round(a[0]), TRUNC: a => Math.trunc(a[0]), MOD: a => a[0] % a[1] };
function compileExpr(src, params) {
  const PN = (params || []).map(p => p.toLowerCase()), PV = new Float64Array(PN.length);
  const toks = []; const re = /\s*(?:(\d+(?:[.,]\d+)?)|([\p{L}_][\p{L}\p{N}_.]*)|(\*\*|<=|>=|<>|~=|!=|==|[-+*/^(),<>=&|~]))/uy; let m, pos = 0;
  src = src.trim(); re.lastIndex = 0;
  while (pos < src.length) { re.lastIndex = pos; m = re.exec(src); if (!m || m[0].length === 0) throw new Error(`"${src.slice(pos, pos + 8)}" anlaşılamadı.`); pos = re.lastIndex; if (m[1]) toks.push({ t: 'n', v: parseFloat(m[1].replace(',', '.')) }); else if (m[2]) toks.push({ t: 'id', v: m[2] }); else toks.push({ t: 'op', v: m[3] }); }
  let i = 0; const peek = () => toks[i], eat = v => { if (toks[i] && toks[i].v === v) { i++; return true; } return false; };
  const kw = (t, w) => t && t.t === 'id' && t.v.toUpperCase() === w;
  const or = () => { let a = and(); while (eat('|') || (kw(peek(), 'OR') && ++i)) { const b = and(), x = a; a = r => { const p = x(r), q = b(r); return isNaN(p) || isNaN(q) ? NaN : (p || q ? 1 : 0); }; } return a; };
  const and = () => { let a = not(); while (eat('&') || (kw(peek(), 'AND') && ++i)) { const b = not(), x = a; a = r => { const p = x(r), q = b(r); return isNaN(p) || isNaN(q) ? NaN : (p && q ? 1 : 0); }; } return a; };
  const not = () => { if (eat('~') || (kw(peek(), 'NOT') && ++i)) { const a = not(); return r => { const p = a(r); return isNaN(p) ? NaN : (p ? 0 : 1); }; } return cmp(); };
  const cmp = () => { const a = add(); const t = peek(); if (t && t.t === 'op' && ['<', '>', '<=', '>=', '=', '==', '<>', '~=', '!='].includes(t.v)) { i++; const b = add(), op = t.v; const f = { '<': (p, q) => p < q, '>': (p, q) => p > q, '<=': (p, q) => p <= q, '>=': (p, q) => p >= q, '=': (p, q) => p === q, '==': (p, q) => p === q, '<>': (p, q) => p !== q, '~=': (p, q) => p !== q, '!=': (p, q) => p !== q }[op]; return r => { const p = a(r), q = b(r); return isNaN(p) || isNaN(q) ? NaN : (f(p, q) ? 1 : 0); }; } return a; };
  const add = () => { let a = mul(); for (;;) { if (eat('+')) { const b = mul(), x = a; a = r => x(r) + b(r); } else if (eat('-')) { const b = mul(), x = a; a = r => x(r) - b(r); } else return a; } };
  const mul = () => { let a = pow(); for (;;) { if (eat('*')) { const b = pow(), x = a; a = r => x(r) * b(r); } else if (eat('/')) { const b = pow(), x = a; a = r => x(r) / b(r); } else return a; } };
  const pow = () => { const a = un(); if (eat('**') || eat('^')) { const b = pow(); return r => Math.pow(a(r), b(r)); } return a; };
  const un = () => { if (eat('-')) { const a = un(); return r => -a(r); } if (eat('+')) return un(); return prim(); };
  const used = new Set();
  const prim = () => {
    const t = toks[i++]; if (!t) throw new Error('İfade eksik.');
    if (t.t === 'n') return () => t.v;
    if (t.t === 'op' && t.v === '(') { const a = or(); if (!eat(')')) throw new Error('Kapanış parantezi eksik.'); return a; }
    if (t.t === 'id') {
      if (eat('(')) { const fn = FN[t.v.toUpperCase()]; if (!fn) throw new Error(`Bilinmeyen fonksiyon: ${t.v}`); const args = []; if (!eat(')')) { do args.push(or()); while (eat(',')); if (!eat(')')) throw new Error('Fonksiyon parantezi kapanmadı.'); } return r => fn(args.map(a => a(r))); }
      const pi = PN.indexOf(t.v.toLowerCase()); if (pi >= 0) return () => PV[pi];
      const d = S.ds.vars.findIndex(v => v.name.toLowerCase() === t.v.toLowerCase()); if (d < 0) throw new Error(`Değişken bulunamadı: ${t.v}`);
      const v = S.ds.vars[d], col = S.ds.cols[d]; if (v.type !== 'numeric') throw new Error(`${v.name} metin değişkeni; formülde kullanılamaz.`); used.add(v.name);
      return r => { const x = col[r]; return typeof x === 'number' && !DS.isMiss(v, x) ? x : NaN; };
    }
    throw new Error(`Beklenmeyen simge: ${t.v}`);
  };
  const f = or(); if (i < toks.length) throw new Error(`"${toks[i].v}" fazladan görünüyor.`);
  return { f, used, P: PV };
}
function dlgCompute() {
  const s = dialog('Değişken hesapla', `<div class="row2"><label class="f">Hedef değişken<input type="text" id="nm" placeholder="ör. bmi"></label><label class="f">Etiket<input type="text" id="lb"></label></div>
    <label class="f">Sayısal ifade<textarea id="ex" placeholder="ör. MEAN(memn1, memn2, memn4) veya gano * 25"></textarea></label>
    <div style="display:flex;flex-wrap:wrap;gap:5px">${Object.keys(FN).map(f => `<button class="btn sm fnb">${f}()</button>`).join('')}${['+', '-', '*', '/', '**', '(', ')', '>=', '<=', '=', 'AND', 'OR'].map(o => `<button class="btn sm fnb">${o}</button>`).join('')}</div>
    <div class="vlist" style="max-height:150px"><div class="items">${S.ds.vars.filter(v => v.type === 'numeric').map(v => `<div class="vi" data-n="${esc(v.name)}">${micon(v)}<span class="nm">${esc(v.name)}</span><span class="lb">${esc(v.label || '')}</span></div>`).join('')}</div></div>
    <div class="help" id="pv">Önizleme burada görünür. Eksik değerler: aritmetik işlemlerde sonuç eksik olur; MEAN, SUM gibi fonksiyonlar eksikleri atlar. Karşılaştırmalar 1 (doğru) veya 0 (yanlış) verir.</div>`, s => {
    const nm = $('#nm', s).value.trim(); if (!/^[\p{L}][\p{L}\p{N}_.]*$/u.test(nm)) return 'Geçerli bir hedef değişken adı girin.';
    let c; try { c = compileExpr($('#ex', s).value); } catch (e) { return e.message; }
    const col = []; for (let r = 0; r < DS.n(); r++) { const x = c.f(r); col.push(isFinite(x) ? x : null); }
    const ex = DS.get(nm);
    if (ex) { if (ex.v.type !== 'numeric') return 'Hedef bir metin değişkeni; başka ad seçin.'; if (!confirm(`"${nm}" zaten var. Değerlerinin üzerine yazılsın mı?`)) return 'İptal edildi.'; S.ds.cols[ex.i] = col; changed(); }
    else APP.addVar({ name: nm, label: $('#lb', s).value.trim() || $('#ex', s).value.trim(), type: 'numeric', decimals: 2, measure: 'scale', valueLabels: {}, missing: { values: [], range: null } }, col);
    logCmd(`COMPUTE ${nm} = ${$('#ex', s).value.trim().replace(/\s+/g, ' ')}.`); renderAll(); APP.toast(`"${esc(nm)}" hesaplandı.`);
  }, 'Hesapla', true);
  const ex = $('#ex', s), ins = t => { const a = ex.selectionStart, b = ex.selectionEnd; ex.value = ex.value.slice(0, a) + t + ex.value.slice(b); ex.focus(); ex.selectionStart = ex.selectionEnd = a + t.length - (t.endsWith('()') ? 1 : 0); prev(); };
  $$('.fnb', s).forEach(b => b.onclick = () => ins(/^[A-Z]+\(\)$/.test(b.textContent) ? b.textContent : (/^[A-Z]+$/.test(b.textContent) ? ` ${b.textContent} ` : b.textContent)));
  $$('.vi', s).forEach(d => d.onclick = () => ins(d.dataset.n));
  const prev = () => { const p = $('#pv', s); try { if (!ex.value.trim()) return; const c = compileExpr(ex.value); const out = []; for (let r = 0; r < Math.min(5, DS.N()); r++) { const x = c.f(r); out.push(isFinite(x) ? +x.toFixed(4) : '·'); } p.innerHTML = `<b>İlk 5 vaka:</b> <span class="mono">${out.join('  ·  ')}</span>`; } catch (e) { p.innerHTML = `<span class="err">${esc(e.message)}</span>`; } };
  ex.oninput = prev;
}
function dlgRecode(same) {
  const nums = S.ds.vars.filter(v => v.type === 'numeric');
  const rule = () => `<div class="lab-row r3"><select><option value="v">Değer</option><option value="r">Aralık (a–b)</option><option value="lo">En düşükten … b'ye</option><option value="hi">a'dan en yükseğe</option><option value="else">Diğer tüm değerler</option><option value="sys">Sistem eksik</option></select><input type="text" placeholder="eski değer / a–b"><input type="text" placeholder="yeni değer (boş = eksik)"><button class="icon-btn" style="width:32px;height:36px" onclick="this.parentElement.remove()">✕</button></div>`;
  const s = dialog(same ? 'Aynı değişkene yeniden kodla' : 'Farklı değişkene yeniden kodla', `<div class="help">${same ? 'Değerler yerinde değiştirilir; hiçbir kurala uymayan değerler olduğu gibi kalır. Geri alınamaz — gerekirse önce projeyi kaydedin.' : 'Örnek: yaşı gruplara ayırmak için 17–20 → 1, 21–24 → 2, 25\'ten yükseğe → 3.'} Kurallar yukarıdan aşağıya uygulanır; ilk eşleşen kural kullanılır.</div>
    <label class="f">Kaynak değişken<select id="src">${nums.map(v => `<option>${esc(v.name)}</option>`).join('')}</select></label>
    <div class="row2 ${same ? 'hidden' : ''}"><label class="f">Yeni değişken adı<input type="text" id="nm" placeholder="ör. yas_grubu"></label><label class="f">Etiket<input type="text" id="lb"></label></div>
    <div class="fl" style="font-size:.78rem;font-weight:700;color:var(--mute)">Kurallar (eski → yeni)</div><div class="lab-rows" id="rules">${rule()}${rule()}</div><button class="lnk" style="align-self:flex-start" id="addR">+ Kural ekle</button>
    <label class="f">Yeni değer etiketleri (her satıra kod=etiket)<textarea id="vl" placeholder="1=20 yaş ve altı&#10;2=21-24 yaş&#10;3=25 yaş ve üstü"></textarea></label>`, s => {
    const src = DS.get($('#src', s).value), nm = $('#nm', s).value.trim(); if (!src) return 'Kaynak değişken seçin.'; if (!same && !/^[\p{L}][\p{L}\p{N}_.]*$/u.test(nm)) return 'Geçerli bir ad girin.'; if (!same && DS.get(nm)) return 'Bu adda bir değişken var.';
    const rules = []; const num = x => Number(String(x).replace(',', '.'));
    for (const r of $$('#rules .lab-row', s)) { const [t, a, b] = [$('select', r).value, ...$$('input', r).map(x => x.value.trim())]; if (!a && !b && t !== 'else' && t !== 'sys') continue; let lo, hi;
      if (t === 'v') { lo = hi = num(a); } else if (t === 'r') { const p = a.split(/[-–]/).map(num); lo = p[0]; hi = p[1]; } else if (t === 'lo') { lo = -Infinity; hi = num(a); } else if (t === 'hi') { lo = num(a); hi = Infinity; }
      if ((t === 'v' || t === 'r' || t === 'lo' || t === 'hi') && (isNaN(lo) || isNaN(hi))) return `"${a}" geçerli bir eski değer değil.`;
      const nv = b === '' ? null : num(b); if (b !== '' && isNaN(nv)) return `"${b}" geçerli bir yeni değer değil.`; rules.push({ t, lo, hi, nv }); }
    if (!rules.length) return 'En az bir kural girin.';
    const col = src.col.map(x => { const sys = x === null || x === undefined; for (const r of rules) { if (r.t === 'sys' ? sys : r.t === 'else' ? !sys : (!sys && !DS.isUserMiss(src.v, x) && x >= r.lo && x <= r.hi)) return r.nv; } return same ? x : null; });
    const vl = {}; $('#vl', s).value.split('\n').forEach(l => { const m = l.match(/^\s*([-\d.,]+)\s*=\s*(.+)$/); if (m) vl[String(num(m[1]))] = m[2].trim(); });
    if (same) { S.ds.cols[src.i] = col; if (Object.keys(vl).length) src.v.valueLabels = vl; logCmd(`* RECODE ${src.v.name} (aynı değişkene) menüden uygulandı.`); changed(); APP.toast(`"${esc(src.v.name)}" yeniden kodlandı.`); return; }
    APP.addVar({ name: nm, label: $('#lb', s).value.trim(), type: 'numeric', decimals: 0, measure: Object.keys(vl).length ? 'ordinal' : 'scale', valueLabels: vl, missing: { values: [], range: null } }, col); logCmd(`* RECODE ${src.v.name} INTO ${nm} menüden uygulandı.`); renderAll(); APP.toast(`"${esc(nm)}" oluşturuldu.`);
  }, 'Uygula', true);
  $('#addR', s).onclick = () => $('#rules', s).appendChild(h(rule()));
}

/* ---------- çıktı ---------- */
function rerunAll() { S.outputs.forEach(runOut); if (S.view === 'output' && $('.outcol')) S.outputs.forEach(o => paintCard(o)); else if (S.view === 'data' && renderGrid.redraw && $('.grid')) renderGrid.redraw(); }
function runOut(o) {
  const def = AN[o.aid]; o.ts = o.ts || Date.now(); DIL.basla(S.ds);   /* 27.12.2026 çıktı dili: hesap ve metin Türkçe koşar, sonunda DIL.blok çevirir (stat-dil.js) */
  const missingF = def.fields.filter(f => !f.opt && (o.sp.f[f.key] || []).length < (f.min || 0));
  if (missingF.length) { o.blocks = [{ t: 'hint', text: `Başlamak için <b>${missingF.map(f => esc(f.label)).join('</b> ve <b>')}</b> alanına değişken ekleyin.` }]; return; }
  const saved = o.ctx ? { filter: S.ds.filter, split: S.ds.split, weight: S.ds.weight } : null;
  if (saved) { Object.assign(S.ds, o.ctx); refreshActive(); }
  try {
    const sv = S.ds.split && DS.idx(S.ds.split) >= 0 && def.group !== 'Veri' ? S.ds.split : null;
    if (!sv) o.blocks = def.run(o.sp);
    else { const base = DS.active || [...Array(DS.N()).keys()], si = DS.idx(sv), v = S.ds.vars[si], col = S.ds.cols[si]; const keys = [...new Set(base.map(r => col[r]).filter(x => !DS.isMiss(v, x)))].sort((p, q) => typeof p === 'number' ? p - q : String(p).localeCompare(String(q), 'tr'));
      o.blocks = []; try { keys.forEach(k => { DS.setActive(base.filter(r => col[r] === k)); o.blocks.push({ t: 'split', text: `${DS.title(v)} = ${DS.lab(v, k)}  (n = ${DS.active.length})` }, ...def.run(o.sp)); }); } finally { refreshActive(); } }
  } catch (e) { console.error(e); o.blocks = [{ t: 'note', bad: true, text: /Cannot read properties of (null|undefined)|is not iterable|NaN/.test(e.message) ? 'Model bu değişkenlerle kestirilemedi (tekil matris ya da yakınsamama). Aynı değişkenin iki alanda olup olmadığını, sabit ya da çok az farklı değer içeren değişken seçilip seçilmediğini ve vaka sayısının yeterli olduğunu kontrol edin.' : 'Analiz çalıştırılırken hata oluştu: ' + esc(e.message) }]; }
  try { o.denet = DENET.calistir(o); } catch (e) { o.denet = []; }
  if (saved) { Object.assign(S.ds, saved); refreshActive(); if (o.blocks && (o.ctx.filter || o.ctx.split || o.ctx.weight)) o.blocks.unshift({ t: 'hint', text: DL`Bu çıktı komut dosyasındaki koşullarla üretildi:${o.ctx.filter ? ' filtre <b>' + esc(o.ctx.filter.expr || 'örneklem') + '</b>' : ''}${o.ctx.split ? ' · bölme <b>' + esc(o.ctx.split) + '</b>' : ''}${o.ctx.weight ? ' · ağırlık <b>' + esc(o.ctx.weight) + '</b>' : ''}.` }); }
  if (DIL.en && o.blocks) o.blocks = o.blocks.map(DIL.blok);
  if (o.ai) o.blocks.push({ t: 'ai', text: o.ai });
}
function blockHTML(b, k) {
  if (b.t === 'hint') return `<div class="help">${b.text}</div>`;
  if (b.t === 'split') return `<div class="split-h">${DIL.t('Dosya bölündü', 'Split file')} · ${esc(b.text)}</div>`;
  if (b.t === 'ai') return `<div class="ai"><span class="lbl">Yapay zekâ açıklaması · sayılar analiz motorundan</span>${b.text}</div>`;
  if (b.t === 'apa') return `<div class="apa"><span class="lbl">${DIL.t('APA 7 · rapor cümlesi', 'APA 7 · report text')}</span>${b.text}</div>`;
  if (b.t === 'note') return `<div class="note ${b.bad ? 'bad' : ''}">${b.text}</div>`;
  if (b.t === 'chart') return `<div class="chart${b.wide ? ' wide' : ''}"><div class="chart-h"><div class="blk-title">${esc(b.title)}</div><button class="lnk" data-png="${k}">PNG indir</button></div>${b.svg}</div>`;
  if (b.t === 'table') {
    const th = b.head.map(r => `<tr>${r.map(c => { const o = typeof c === 'object' && c !== null ? c : { v: c }; return `<th ${o.cs ? `colspan="${o.cs}"` : ''} class="${o.cls || ''}" ${o.cls === 'grp' ? '' : ''}>${esc(o.v)}</th>`; }).join('')}</tr>`).join('');
    const sep = new Set(b.sep || []);
    const tr = b.rows.map((r, i) => `<tr class="${sep.has(i) ? 'sep' : ''}">${r.map((c, j) => { const o = typeof c === 'object' && c !== null ? c : { v: c }; const cls = o.cls || (j < (b.rh ?? 1) ? 'rh' : ''); return `<td class="${cls}">${esc(o.v)}</td>`; }).join('')}</tr>`).join('');
    return `<div><div class="blk-title">${esc(b.title)}${b.sub ? ` <span class="blk-sub">· ${esc(b.sub)}</span>` : ''}</div><table class="ot"><thead>${th}</thead><tbody>${tr}</tbody></table>${(b.foot || []).map(f => `<div class="fn">${esc(f)}</div>`).join('')}</div>`;
  }
  return '';
}
function cardHTML(o) {
  const def = AN[o.aid]; const n = DS.n();
  return `<div class="card-h"><span class="tag">${esc(DIL.cevir(def.group, true))}</span><h3>${esc(DIL.cevir(def.title, true))}</h3>${BILGI.dugme('data-a="bilgi"', 'Bu analiz ne işe yarar?')}<div class="acts"><button data-a="edit">⚙ <span class="t">Ayarlar</span></button><button data-a="cmd" title="Bu analizin komutunu göster">⌘ <span class="t">Komut</span></button><button data-a="ai" title="Yapay zekâ ile sade dilde açıkla">✦ <span class="t">Açıkla</span></button><button data-a="copy">⧉ <span class="t">Word'e kopyala</span></button><button data-a="not" title="Bu çıktıya not ekle">✎ <span class="t">Not</span></button><button data-a="dup">＋ <span class="t">Kopya</span></button><button data-a="del">✕</button></div></div>
    ${NOT8.html(o)}<div class="card-b">${(o.blocks || []).map((b0, k) => { const b = EK.duzen(o, b0, k); if (b.gizli) return b0.t === 'pivot' ? `<div class="blk-wrap" data-blk="${k}">${PIV.tepsi(o, b0, k)}</div>` : ''; if (b0.t === 'pivot') return `<div class="blk-wrap" data-blk="${k}">${PIV.tepsi(o, b0, k)}${EK.tabloAraclari(o, b, k).replace('data-pv="cev"', 'data-pv="cev" style="display:none"')}${blockHTML(b, k)}</div>`; const ar = b.t === 'table' ? EK.tabloAraclari(o, b0, k) : b.t === 'chart' ? EK.grafikAraclari(k) : ''; return ar ? `<div class="blk-wrap" data-blk="${k}"${b.boy ? ` style="max-width:${b.boy}%"` : ''}>${ar}${blockHTML(b, k)}</div>` : blockHTML(b, k); }).join('')}</div>${DENET.html(o)}<div class="card-f">${VERSION} · ${esc(S.ds.name)} · N = ${n}${S.ds.filter ? DIL.t(' (filtreli)', ' (filtered)') : ''}${S.ds.weight ? DIL.t(' (ağırlıklı: ', ' (weighted: ') + esc(S.ds.weight) + ')' : ''} · ${new Date(o.ts).toLocaleString('tr-TR')}</div>`;
}
function paintCard(o) {
  const el = $(`.card[data-id="${o.id}"]`); if (!el) return; el.innerHTML = cardHTML(o); el.classList.toggle('active', S.active === o.id);
  $('[data-a=edit]', el).onclick = e => { e.stopPropagation(); openDrawer(o.id); };
  $('[data-a=bilgi]', el).onclick = e => { e.stopPropagation(); BILGI.ac(BILGI.stat(AN[o.aid])); };
  $('[data-a=copy]', el).onclick = e => { e.stopPropagation(); copyCard(o); };
  $('[data-a=cmd]', el).onclick = e => { e.stopPropagation(); syntaxWindow(cmdFor(o)); };
  $('[data-a=ai]', el).onclick = e => { e.stopPropagation(); aiExplain(o); };
  $('[data-a=dup]', el).onclick = e => { e.stopPropagation(); const c = { id: 'o' + Date.now(), aid: o.aid, sp: JSON.parse(JSON.stringify(o.sp)), ts: Date.now() }; runOut(c); S.outputs.splice(S.outputs.indexOf(o) + 1, 0, c); persist(); renderAll(); openDrawer(c.id); };
  $('[data-a=del]', el).onclick = e => { e.stopPropagation(); S.outputs = S.outputs.filter(x => x !== o); if (S.active === o.id) closeDrawer(); persist(); renderAll(); };
  $('.card-h', el).onclick = () => openDrawer(o.id);
  $$('[data-png]', el).forEach(b => b.onclick = () => svgToPng(EK.duzen(o, o.blocks[+b.dataset.png], +b.dataset.png), b.closest('.chart').querySelector('svg')));
  $('[data-a=not]', el).onclick = e => { e.stopPropagation(); if (o.not === undefined) { o.not = ''; persist(); paintCard(o); } const n = $(`[data-not="${o.id}"]`); n && n.focus(); };
  EK.bagla(o, el); PIV.bagla(o, el); NOT8.bagla(o, el); clearTimeout(paintCard.t); paintCard.t = setTimeout(() => EK.agac(), 60);
}
/* 27.12.2026 çıktı dili (stat-dil.js) ve kaynakça biçimi (ortak/kaynakca.js) */
function ciktiDili(d) { DIL.sec(d); rerunAll(); if (S.view === 'output') renderAll(); APP.toast(DIL.en ? 'Çıktılar İngilizce: tablolar, grafikler, APA cümleleri, Word, Excel, bulgular ve yöntem bölümü. Menüler Türkçe kalır.' : 'Çıktılar Türkçe.', 4500); }
/* adlar ve etiketler: { metin, tur }; Türkçe harfi ya da hazır karşılığı olanlar önce */
function enAdListe() { const M = new Map(); S.ds.vars.forEach(v => { const l = String(v.label || '').trim(), n = String(v.name || '').trim(); if (l && !M.has(l)) M.set(l, 'Değişken'); else if (!l && n && !M.has(n)) M.set(n, 'Değişken'); });
  S.ds.vars.forEach(v => Object.values(v.valueLabels || {}).forEach(e => { e = String(e ?? '').trim(); if (/\p{L}/u.test(e) && !M.has(e)) M.set(e, 'Seçenek'); })); return [...M].map(([m, t]) => ({ m, t })); }
const enAdEksik = () => enAdListe().filter(x => !((S.ds.enAd || {})[x.m] || DIL.adOner(x.m)) && /\p{L}{3}/u.test(x.m)).length;
function dlgEnAd() { const L = enAdListe(), E = S.ds.enAd || {}, bos = x => !(E[x.m] || DIL.adOner(x.m)); L.sort((a, b) => bos(b) - bos(a));
  dialog('İngilizce adlar', `<div class="help">İngilizce çıktıda değişken adları ve yanıt seçenekleri burada yazdığınız biçimde görünür. Yaygın olanlar hazır gelir; boş bıraktıklarınız Türkçe kalır. Verinizdeki adlar değişmez.</div><div class="en-ad">${L.map((x, i) => `<label><span>${esc(x.m)}<small>${x.t}</small></span><input type="text" lang="en" data-ea="${i}" value="${esc(E[x.m] || DIL.adOner(x.m))}" placeholder="Türkçe kalır"></label>`).join('')}</div>`, s => {
    const Y = {}; $$('[data-ea]', s).forEach(q => { const m = L[+q.dataset.ea].m, y = q.value.trim(), o = DIL.adOner(m); if (y && y !== o) Y[m] = y; else if (!y && o) Y[m] = m; }); S.ds.enAd = Y; setTimeout(() => { rerunAll(); persist(); renderAll(); }, 0);
  }, 'Kaydet', true); }
function ciktiAyar() {
  const seg = (ad, L, sec) => `<div class="cs-g" role="group" aria-label="${ad}"><span>${ad}</span>${L.map(([k, t]) => `<button data-${ad[0] === 'K' ? 'kb' : 'cd'}="${k}" class="${k === sec ? 'on' : ''}" aria-pressed="${k === sec}">${t}</button>`).join('')}</div>`;
  const e = h(`<div class="cikti-sec">${seg('Çıktı dili', [['tr', 'Türkçe'], ['en', 'English']], DIL.dil)}${seg('Kaynakça', Object.entries(KAYNAKCA.BICIM), KAYNAKCA.bicim())}${DIL.en ? `<button type="button" class="btn sm" data-enad>İngilizce adlar${enAdEksik() ? ` (${enAdEksik()} eksik)` : ''}</button>` : ''}</div>`);
  const ea = $('[data-enad]', e); if (ea) ea.onclick = dlgEnAd;
  $$('[data-cd]', e).forEach(b => b.onclick = () => { if (b.dataset.cd !== DIL.dil) ciktiDili(b.dataset.cd); });
  $$('[data-kb]', e).forEach(b => b.onclick = () => { KAYNAKCA.sec(b.dataset.kb); e.replaceWith(ciktiAyar()); APP.toast(`Kaynakça biçimi: ${KAYNAKCA.BICIM[KAYNAKCA.bicim()]}. Yöntem ve bulgular bölümünde metin içi atıflar ve kaynakça bu biçimde yazılır; tablolar APA 7 düzeninde kalır.`, 4500); });
  return e;
}
function renderOutput(v) {
  const w = h(`<div class="outwrap"><div class="outcol"></div>${S.outputs.length ? '<nav class="otree" aria-label="Çıktı ağacı"></nav>' : ''}</div>`); v.appendChild(w); const col = $('.outcol', w);
  if (!S.outputs.length) { col.appendChild(h(`<div class="empty-out"><h2>Henüz çıktı yok</h2><p>Bir analiz seçin; sonuçlar burada birikecek. <span class="mono">Ctrl+K</span> ile analiz adını yazarak da arayabilirsiniz.</p><div class="quick">${['freq', 'desc', 'explore', 'crosstab', 'tind', 'anova', 'corr', 'linreg', 'reliab', 'efa', 'proc4', 'quality'].map(a => `<button class="qbtn" data-a="${a}">${AN[a].icon} ${AN[a].title}</button>`).join('')}</div></div>`)); $$('.qbtn', col).forEach(b => b.onclick = () => openAnalysis(b.dataset.a)); return; }
  col.appendChild(ciktiAyar());
  S.outputs.forEach(o => { col.appendChild(h(`<div class="card" data-id="${o.id}"></div>`)); paintCard(o); }); EK.agac();
}
function svgToPng(b, svgEl) {
  const xml = new XMLSerializer().serializeToString(svgEl), img = new Image(), sc = 2;
  img.onload = () => { const c = document.createElement('canvas'); c.width = 600 * sc; c.height = 380 * sc; const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); c.toBlob(bl => download((b.title || 'grafik').replace(/[^\p{L}\p{N}]+/gu, '_') + '.png', bl)); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
}
async function copyCard(o) {
  const css = 'font-family:Times New Roman,serif;font-size:11pt;';
  let html = `<div style="${css}">`;
  for (const [k, b0] of (o.blocks || []).entries()) { const b = EK.duzen(o, b0, k); if (b.gizli) continue;
    if (b.t === 'table') {
      html += `<p style="${css}margin:12pt 0 4pt"><i>${esc(b.title)}</i></p><table style="border-collapse:collapse;${css}">`;
      b.head.forEach((r, ri) => { html += '<tr>' + r.map(c => { const oo = typeof c === 'object' && c !== null ? c : { v: c }; return `<th ${oo.cs ? `colspan="${oo.cs}"` : ''} style="${css}font-weight:normal;padding:2pt 8pt;${ri === 0 ? 'border-top:1px solid #000;' : ''}${ri === b.head.length - 1 ? 'border-bottom:1px solid #000;' : ''}text-align:center">${esc(oo.v)}</th>`; }).join('') + '</tr>'; });
      b.rows.forEach((r, ri) => { html += '<tr>' + r.map((c, j) => { const oo = typeof c === 'object' && c !== null ? c : { v: c }; return `<td style="${css}padding:2pt 8pt;${ri === b.rows.length - 1 ? 'border-bottom:1px solid #000;' : ''}text-align:${j < (b.rh ?? 1) ? 'left' : 'center'}">${esc(oo.v)}</td>`; }).join('') + '</tr>'; });
      html += '</table>' + (b.foot || []).map(f => `<p style="${css}font-size:10pt;margin:2pt 0"><i>${DIL.t('Not.', 'Note.')}</i> ${esc(f)}</p>`).join('');
    } else if (b.t === 'apa') html += `<p style="${css}">${b.text}</p>`;
  }
  html += '</div>';
  const plain = (o.blocks || []).filter((b, k) => b.t === 'apa' && !(o.dz && o.dz[k] && o.dz[k].gizli)).map(b => b.text.replace(/<[^>]+>/g, '')).join('\n');
  try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }) })]); APP.toast('Tablolar APA biçiminde kopyalandı. Word\'e yapıştırabilirsiniz.'); }
  catch { const d = h(`<div style="position:fixed;left:-9999px">${html}</div>`); document.body.appendChild(d); const r = document.createRange(); r.selectNodeContents(d); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); document.execCommand('copy'); sel.removeAllRanges(); d.remove(); APP.toast('Kopyalandı.'); }
}

/* ---------- analiz çekmecesi ---------- */
function openAnalysis(aid) {
  if (!needDS()) return; const def = AN[aid];
  const sp = { f: {}, o: {} }; def.fields.forEach(f => sp.f[f.key] = []); def.opts.forEach(o => { if (o.key) sp.o[o.key] = o.def; });
  if (aid === 'quality') sp.f.vars = [];
  const o = { id: 'o' + Date.now(), aid, sp, ts: Date.now() }; runOut(o); S.outputs.push(o); S.view = 'output'; persist(); renderAll(); openDrawer(o.id);
}
let runT;
function liveUpdate(o) { clearTimeout(runT); runT = setTimeout(() => { o.ts = Date.now(); o.ai = null; runOut(o); paintCard(o); persist(); }, 90); }
function openDrawer(id) {
  const o = S.outputs.find(x => x.id === id); if (!o) return; const def = AN[o.aid]; S.active = id; S.pick.clear();
  if (S.view !== 'output') { S.view = 'output'; renderAll(); }
  $$('.card').forEach(c => c.classList.toggle('active', c.dataset.id === id));
  const card = $(`.card[data-id="${id}"]`); card && card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const d = $('.drawer'); d.classList.add('open'); if (innerWidth >= 1280) document.body.classList.add('drawer-dock');
  d.innerHTML = `<div class="dr-h"><span style="font-size:1.2rem;color:var(--acc)">${def.icon}</span><h3>${esc(def.title)}</h3><button class="icon-btn" id="hb" title="Bu analiz ne işe yarar?" aria-label="Bu analiz ne işe yarar?" style="margin-left:auto">ⓘ</button><button class="icon-btn" id="dx">✕</button></div>
    <div class="dr-b"><div class="help hidden" id="hp">${def.help}</div>
    <div class="vpick"><div class="vlist"><input placeholder="Değişken ara…" id="vs">${EK.vCipler()}<div class="items" id="vitems"></div></div><div class="fields">${def.fields.map(f => `<div class="field" data-f="${f.key}"><div class="fl">${esc(f.label)} ${f.numeric ? '<small>sayısal</small>' : ''}${f.multi ? '' : ' <small>tek</small>'}</div><div class="fbox"></div></div>`).join('')}</div></div>
    <div class="opts">${def.opts.map(op => op.g ? `<div class="opt-g">${esc(op.g)}</div>` : op.type === 'select' ? `<label class="sel-row">${esc(op.label)}<select data-o="${op.key}">${op.choices.map(([k, l]) => `<option value="${k}" ${o.sp.o[op.key] === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>` : op.type === 'alan' ? `<label class="f" style="display:block">${esc(op.label)}<textarea class="syn" rows="${def.fields.length ? 5 : 9}" spellcheck="false" data-o="${op.key}" style="width:100%">${esc(o.sp.o[op.key] ?? '')}</textarea></label>` : op.type === 'text' ? `<label class="sel-row">${esc(op.label)}<input type="text" data-o="${op.key}" value="${esc(o.sp.o[op.key] ?? '')}"></label>` : `<label class="chk"><input type="checkbox" data-o="${op.key}" ${o.sp.o[op.key] ? 'checked' : ''}>${esc(op.label)}</label>`).join('')}
    ${(def.actions || []).map((a, i) => `<button class="btn sm" data-act="${i}" style="margin-top:8px;align-self:flex-start">${esc(a.label)}</button>`).join('')}</div></div>
    <div class="dr-f"><span style="margin-right:auto;font-size:.76rem;color:var(--faint)">Sonuç değiştikçe güncellenir</span><button class="btn sm pri" id="dok">Tamam</button></div>`;
  $('#dx').onclick = closeDrawer; $('#dok').onclick = closeDrawer; $('#hb').onclick = () => BILGI.ac(BILGI.stat(def));
  $$('[data-o]', d).forEach(inp => { const f = () => { o.sp.o[inp.dataset.o] = inp.type === 'checkbox' ? inp.checked : inp.value; liveUpdate(o); }; inp.onchange = f; if (inp.type === 'text' || inp.type === 'textarea') inp.oninput = f; });
  $$('[data-act]', d).forEach(b => b.onclick = () => def.actions[+b.dataset.act].fn(o.sp));
  const drawList = () => {
    const q = norm($('#vs').value || ''); const used = new Set(Object.values(o.sp.f).flat());
    const sadeceSayi = def.fields.every(f => f.numeric);
    $('#vitems').innerHTML = S.ds.vars.filter(v => EK.vUygun(v) && (!q || norm(v.name + ' ' + (v.label || '')).includes(q))).map(v => `<div class="vi ${S.pick.has(v.name) ? 'sel' : ''} ${sadeceSayi && v.type === 'string' ? 'dim' : ''}" title="${sadeceSayi && v.type === 'string' ? 'Bu analiz sayısal değişken ister' : esc(v.label || v.name)}" draggable="true" data-n="${esc(v.name)}" style="${used.has(v.name) ? 'opacity:.5' : ''}">${micon(v)}<span class="nm">${esc(v.name)}</span><span class="lb">${esc(v.label || '')}</span></div>`).join('');
    $$('#vitems .vi').forEach(e => { e.onclick = () => { const n = e.dataset.n; S.pick.has(n) ? S.pick.delete(n) : S.pick.add(n); e.classList.toggle('sel'); }; e.ondblclick = () => { const f = def.fields.find(f => f.multi || !o.sp.f[f.key].length) || def.fields[0]; addTo(f, [e.dataset.n]); }; e.ondragstart = ev => { if (!S.pick.has(e.dataset.n)) { S.pick.clear(); S.pick.add(e.dataset.n); } ev.dataTransfer.setData('text/plain', [...S.pick].join('\n')); }; });
  };
  const drawFields = () => def.fields.forEach(f => {
    const box = $(`[data-f="${f.key}"] .fbox`, d);
    box.innerHTML = o.sp.f[f.key].map(n => `<span class="chip"><span>${esc(n)}</span><button data-rm="${esc(n)}">×</button></span>`).join('') + `<button class="add">${o.sp.f[f.key].length && !f.multi ? '⇄ değiştir' : '+ seçilenleri ekle'}</button>`;
    $$('[data-rm]', box).forEach(b => b.onclick = () => { o.sp.f[f.key] = o.sp.f[f.key].filter(x => x !== b.dataset.rm); drawFields(); drawList(); liveUpdate(o); });
    $('.add', box).onclick = () => { if (!S.pick.size) return APP.toast('Önce soldaki listeden değişken seçin (dokunun), sonra buraya ekleyin.'); addTo(f, [...S.pick]); };
    box.ondragover = e => { e.preventDefault(); box.classList.add('over'); }; box.ondragleave = () => box.classList.remove('over');
    box.ondrop = e => { e.preventDefault(); box.classList.remove('over'); addTo(f, e.dataTransfer.getData('text/plain').split('\n').filter(Boolean)); };
  });
  const addTo = (f, names) => {
    let ok = names.filter(n => { const g = DS.get(n); return g && (!f.numeric || g.v.type === 'numeric'); });
    if (ok.length < names.length) APP.toast('Bu alan yalnızca sayısal değişken kabul eder; metin değişkenleri eklenmedi.');
    if (!ok.length) return;
    def.fields.forEach(g => { if (g !== f) o.sp.f[g.key] = o.sp.f[g.key].filter(x => !ok.includes(x)); });
    o.sp.f[f.key] = f.multi ? [...new Set([...o.sp.f[f.key], ...ok])] : [ok[0]];
    S.pick.clear(); drawFields(); drawList(); liveUpdate(o);
  };
  $('#vs').oninput = drawList; $$('[data-vf]', d).forEach(b => b.onclick = () => { EK.vfiltre = b.dataset.vf; $$('[data-vf]', d).forEach(x => x.classList.toggle('on', x === b)); drawList(); }); drawList(); drawFields();
}
function closeDrawer() { $('.drawer').classList.remove('open'); document.body.classList.remove('drawer-dock'); S.active = null; $$('.card.active').forEach(c => c.classList.remove('active')); }

/* ---------- komut paleti ---------- */
/* 28.12.2026: arama pencerenin içini de tarar (alan, seçenek ve seçenek değerleri). Ad ve anahtar sözcük eşleşmesi önce gelir;
   yalnız pencere içinde geçen terimde eşleşen seçenek satırın altında yazılır. */
const icAra = a => [...a.fields.map(f => f.label), ...a.opts.flatMap(o => o.g ? [o.g] : [o.label, ...(o.choices || []).map(c => (o.label ? o.label + ': ' : '') + c[1])]), ...(a.actions || []).map(x => x.label)].filter(Boolean).map(x => ({ x, n: norm(x) }));
function paletSuz(items, soru) {
  const w = norm(soru).split(/\s+/).filter(Boolean); if (!w.length) return items.map(it => ({ it }));
  const ad = [], anahtar = [], ic = [];
  items.forEach(it => { const l = norm(it.l), t = l + ' ' + norm(it.g + ' ' + (it.k || '')); if (w.every(s => l.includes(s))) return ad.push({ it }); if (w.every(s => t.includes(s))) return anahtar.push({ it });
    const kalan = w.filter(s => !t.includes(s)), b = (it.ic || []).filter(y => kalan.every(s => y.n.includes(s))).sort((p, q) => p.n.length - q.n.length)[0]; if (b) ic.push({ it, b: b.x }); });
  return [...ad, ...anahtar, ...ic];
}
function palette() {
  if ($('.pal')) return;
  const items = [...Object.entries(AN).map(([k, a]) => ({ l: a.title, g: a.group, k: a.keys, ic: icAra(a), fn: () => openAnalysis(k) })),
    { l: 'Ters kodla (Likert)', g: 'Dönüştür', k: 'ters reverse', fn: () => needDS() && dlgReverse() }, { l: 'Ölçek puanı hesapla', g: 'Dönüştür', k: 'ortalama toplam puan ölçek', fn: () => needDS() && dlgScale() },
    { l: 'Değişken hesapla (formül)', g: 'Dönüştür', k: 'compute hesapla formül', fn: () => needDS() && dlgCompute() }, { l: 'Farklı değişkene yeniden kodla', g: 'Dönüştür', k: 'recode grupla', fn: () => needDS() && dlgRecode() },
    { l: 'Veri dosyası aç', g: 'Dosya', k: 'aç open sav excel csv', fn: () => openFilePicker() }, { l: 'Örnek veri setini yükle', g: 'Dosya', k: 'örnek demo', fn: sampleData }, { l: 'Projeyi kaydet', g: 'Dosya', k: 'kaydet save', fn: () => needDS() && saveProject() },
    { l: 'Nitel kodlama aracı', g: 'Nitel Analiz', k: 'kodlama kod tema nitel görüşme içerik analizi', fn: () => needDS() && dlgKodlama() }, { l: 'Bibliyometrik veri aç (WoS / Scopus)', g: 'Bibliyometri', k: 'web of science scopus bibliyometri içe aktar yayın', fn: () => dlgBiblio() }, { l: 'Test seçici sihirbazı', g: 'Yardım', k: 'hangi test analiz seç öneri sihirbaz', fn: () => needDS() && wizard() }, { l: 'Vakaları seç / filtrele', g: 'Veri', k: 'filtre select if koşul', fn: () => needDS() && dlgSelect() }, { l: 'Dosyayı böl', g: 'Veri', k: 'split file grup', fn: () => needDS() && dlgSplit() }, { l: 'Vakaları ağırlıklandır', g: 'Veri', k: 'weight ağırlık', fn: () => needDS() && dlgWeight() }, { l: 'Vakaları sırala', g: 'Veri', k: 'sort sırala', fn: () => needDS() && dlgSort() }, { l: 'Dosya birleştir: vaka ekle', g: 'Veri', k: 'merge add cases birleştir', fn: () => needDS() && mergeCases() }, { l: 'Dosya birleştir: değişken ekle', g: 'Veri', k: 'merge match files anahtar', fn: () => needDS() && mergeVars() }, { l: 'Toplulaştır', g: 'Veri', k: 'aggregate grup ortalaması', fn: () => needDS() && dlgAggregate() }, { l: 'Değerleri say', g: 'Dönüştür', k: 'count say', fn: () => needDS() && dlgCount() }, { l: 'Vaka sıralama (rank)', g: 'Dönüştür', k: 'rank sıra yüzdelik çeyrek ntile', fn: () => needDS() && dlgRank() }, { l: 'Otomatik yeniden kodla', g: 'Dönüştür', k: 'autorecode metin kod', fn: () => needDS() && dlgAutorecode() }, { l: 'Görsel gruplama', g: 'Dönüştür', k: 'binning grupla kategori kesim', fn: () => needDS() && dlgBin() }, { l: 'Eksik değerleri değiştir', g: 'Dönüştür', k: 'eksik doldur ortalama replace missing', fn: () => needDS() && dlgReplace() }, { l: 'Aynı değişkene yeniden kodla', g: 'Dönüştür', k: 'recode same', fn: () => needDS() && dlgRecode(true) }, { l: 'Veriyi .sav olarak kaydet', g: 'Dosya', k: 'spss sav kaydet', fn: () => needDS() && saveSav() }, { l: 'Çıktıyı Word\'e aktar', g: 'Dosya', k: 'word docx rapor', fn: () => needDS() && exportDocx() }, { l: 'Çıktıyı Excel\'e aktar', g: 'Dosya', k: 'excel xlsx', fn: () => needDS() && exportXlsx() }, { l: 'Komut penceresi', g: 'Dosya', k: 'syntax komut', fn: () => needDS() && syntaxWindow() },
    { l: 'KVKK: kişisel verileri anonimleştir', g: 'Veri', k: 'kvkk kişisel veri anonim tc kimlik telefon e-posta ad soyad gizlilik etik', fn: () => needDS() && dlgKvkk() }, { l: 'Anket dosyasını dönüştür', g: 'Dönüştür', k: 'anket google forms microsoft forms surveymonkey likert katılıyorum dönüştür içe aktar', fn: () => needDS() && dlgAnket() }, { l: 'Ölçek uyarlama sihirbazı', g: 'Rapor', k: 'ölçek uyarlama geliştirme geçerlik güvenirlik dfa afa sihirbaz', fn: () => dlgOlcekSihirbazi() }, { l: 'Bulgular bölümü oluştur', g: 'Rapor', k: 'bulgular rapor tez apa tablo word', fn: () => needDS() && dlgBulgular() }, { l: 'Yöntem bölümü taslağı', g: 'Rapor', k: 'yöntem method kaynakça verilerin analizi', fn: () => needDS() && dlgYontem() }, { l: 'Analiz denetimi', g: 'Rapor', k: 'denetçi hakem uyarı kontrol varsayım', fn: () => needDS() && dlgDenetim() }, { l: 'Yeniden üretilebilir paket', g: 'Rapor', k: 'osf paylaşım zip yeniden üret', fn: () => reproPaket() }, { l: 'Geri al', g: 'Düzenle', k: 'undo geri ctrl z', fn: () => GERI.geri() }, { l: 'Yinele', g: 'Düzenle', k: 'redo yinele', fn: () => GERI.yinele() }, { l: 'Tarih ve saat sihirbazı', g: 'Dönüştür', k: 'tarih date yaş fark gün ay yıl', fn: () => needDS() && dlgTarih() }, { l: 'Zaman serisi oluştur', g: 'Dönüştür', k: 'lag lead gecikme fark diff create', fn: () => needDS() && dlgZamanSerisi() }, { l: 'Yinelenen vakaları bul', g: 'Veri', k: 'duplicate yinelenen tekrar', fn: () => needDS() && dlgYinelenen() }, { l: 'Rastgele vaka örneklemi', g: 'Veri', k: 'random sample örneklem', fn: () => needDS() && dlgRastgele() }, { l: 'Değişken kümeleri', g: 'Veri', k: 'variable sets küme', fn: () => needDS() && dlgKumeler() },
    { l: 'Veri görünümü', g: 'Görünüm', k: 'tablo data', fn: () => { S.view = 'data'; renderAll(); } }, { l: 'Değişken görünümü', g: 'Görünüm', k: 'variable view etiket', fn: () => { S.view = 'vars'; renderAll(); } }, { l: 'Koyu / açık tema', g: 'Görünüm', k: 'tema dark', fn: toggleTheme }, { l: 'Çıktı dili: Türkçe', g: 'Görünüm', k: 'dil turkish language', fn: () => ciktiDili('tr') }, { l: 'Çıktı dili: English', g: 'Görünüm', k: 'dil ingilizce english language output', fn: () => ciktiDili('en') }];
  const s = h(`<div class="scrim"><div class="pal"><input placeholder="Analiz veya komut ara… (ör. ki kare, normallik, meta-regresyon)"><div class="res"></div></div></div>`); document.body.appendChild(s);
  const inp = $('input', s), res = $('.res', s); let sel = 0, list = [];
  const draw = () => { list = paletSuz(items, inp.value); sel = Math.min(sel, Math.max(0, list.length - 1)); res.innerHTML = list.map((it, i) => `<div class="pi ${i === sel ? 'on' : ''}" data-i="${i}"><span>${esc(it.it.l)}${it.b ? `<em>↳ ${esc(it.b)}</em>` : ''}</span><small>${esc(it.it.g)}</small></div>`).join('') || '<div class="pi">Sonuç yok</div>'; $$('.pi[data-i]', res).forEach(p => p.onclick = () => go(+p.dataset.i)); };
  const close = () => s.remove(), go = i => { close(); list[i] && list[i].it.fn(); };
  inp.oninput = () => { sel = 0; draw(); }; inp.onkeydown = e => { if (e.key === 'ArrowDown') { sel = Math.min(list.length - 1, sel + 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } else if (e.key === 'Enter') go(sel); else if (e.key === 'Escape') close(); };
  s.onclick = e => { if (e.target === s) close(); }; draw(); inp.focus();
}
function toggleTheme() { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('acadexStat.theme', d.dataset.theme); } catch { } if (S.ds) { S.outputs.forEach(runOut); if (S.view === 'output') renderAll(); } }

/* ---------- başlat ---------- */
function init() {
  try { const t = localStorage.getItem('acadexStat.theme'); if (t) document.documentElement.dataset.theme = t; if (localStorage.getItem('acadexStat.denet') === '0') DENET.acik = false; } catch { }
  renderTop(); restore(); if (S.ds) { refreshActive(); S.outputs.forEach(runOut); } renderAll();
  $('#palBtn').onclick = palette; $('#themeBtn').onclick = toggleTheme; $('#hamBtn').onclick = e => { e.stopPropagation(); openMobileMenu(); };
  $('#lblToggle').onclick = () => { S.labels = !S.labels; renderSub(); renderGrid.redraw && renderGrid.redraw(); persist(); };
  document.addEventListener('click', e => { if (!e.target.closest('.menu') && !e.target.closest('.mbtn')) closeMenus(); });
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') { e.preventDefault(); openFilePicker(); } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j' && S.ds) { e.preventDefault(); syntaxWindow(); } if (e.key === 'Escape' && !$('.scrim')) { closeMenus(); closeDrawer(); } });
  document.addEventListener('dragover', e => { e.preventDefault(); const d = $('#drop'); d && d.classList.add('over'); });
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) { const d = $('#drop'); d && d.classList.remove('over'); } });
  document.addEventListener('drop', e => { if (e.target.closest && e.target.closest('.fbox')) return; e.preventDefault(); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) loadFile(f); });
  /* 26.12.2026: rehber sayfalarından ?ac=<analiz>: açık veri yoksa örnek veriyle analizi açar */
  const ac = new URLSearchParams(location.search).get('ac'); if (ac && Object.prototype.hasOwnProperty.call(AN, ac)) { try { history.replaceState(null, '', location.pathname); } catch { } if (!S.ds) sampleData(); openAnalysis(ac); }
  if (new URLSearchParams(location.search).get('veri') === 'convert') { try { history.replaceState(null, '', location.pathname); } catch { } converttanAl(); }
  window.addEventListener('resize', () => { if ($('.drawer.open') && innerWidth >= 1280) document.body.classList.add('drawer-dock'); else document.body.classList.remove('drawer-dock'); });
}
init();
