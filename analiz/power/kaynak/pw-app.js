/* ==========================================================================
   Acadex Power · uygulama (pw-app.js), Faz 1 · 20.12.2026
   Sol: test listesi (aileye göre, arama). Orta: analiz türü, girdi formu, çıktı tablosu, dağılım ve güç eğrisi grafikleri,
   APA paragrafı (TR/EN). Sağ: protokol (G*Power'daki gibi; ▶ Hesapla ya da Ctrl+Enter her hesabı ekler, girdi değiştikçe
   sonuç kendiliğinden yenilenir ama protokole eklenmez). Durum localStorage 'acadexPower.durum' (yalnız bu tarayıcı).
   Hiçbir veri sunucuya gitmez.
   ========================================================================== */
const APP = (() => {
  'use strict';
  const SURUM = 'Acadex Power 0.3 · Faz 3';
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const yaz = (t) => METIN.html(t, esc);
  const h = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const COHEN = { f: [0.1, 0.25, 0.4], d: [0.2, 0.5, 0.8], dz: [0.2, 0.5, 0.8], r: [0.1, 0.3, 0.5], f2: [0.02, 0.15, 0.35], w: [0.1, 0.3, 0.5], q: [0.1, 0.3, 0.5] };
  const YAKINDA = [];
  const S = { test: 't_bagimsiz', tur: 'apriori', giris: {}, dil: 'tr', sonuc: null, hata: null, protokol: [], ara: '' };
  /* ---------- kalıcılık ---------- */
  function yukle() { try { const j = JSON.parse(localStorage.getItem('acadexPower.durum') || 'null'); if (j && PW.testBul(j.test)) Object.assign(S, { test: j.test, tur: j.tur || 'apriori', giris: j.giris || {}, dil: j.dil === 'en' ? 'en' : 'tr', protokol: Array.isArray(j.protokol) ? j.protokol.slice(-200) : [] }); } catch (e) { /* yok */ }
    if (!PW.turler(PW.testBul(S.test)).includes(S.tur)) S.tur = PW.turler(PW.testBul(S.test))[0]; }
  let kT = null; const kaydet = () => { clearTimeout(kT); kT = setTimeout(() => { try { localStorage.setItem('acadexPower.durum', JSON.stringify({ test: S.test, tur: S.tur, giris: S.giris, dil: S.dil, protokol: S.protokol })); } catch (e) { /* dolu ya da kapalı */ } }, 300); };
  /* testin girdileri: önce kayıtlı, yoksa varsayılan */
  const ortak = { alfa: 0.05, hedef: 0.95, q: 1, N: 100, n1: 50, n2: 50 };
  function girisAl() { const T = PW.testBul(S.test), g = S.giris[S.test] || (S.giris[S.test] = {}); for (const x of T.girdi) if (g[x.k] === undefined) g[x.k] = x.var; for (const [k, v] of Object.entries(ortak)) if (g[k] === undefined) g[k] = v; return g; }
  /* ---------- hesap ---------- */
  function hesapla(protokole) { const T = PW.testBul(S.test), g = girisAl(), p = {};
    for (const x of T.girdi) if (!(S.tur === 'duyarlilik' && x.k === T.etki)) p[x.k] = x.secenek ? g[x.k] : +g[x.k];
    if (S.tur !== 'olcut' && S.tur !== 'uzlasma') p.alfa = +g.alfa; if (['apriori', 'duyarlilik', 'olcut'].includes(S.tur)) p.hedef = +g.hedef; if (S.tur === 'uzlasma') p.q = +g.q;
    if (S.tur !== 'apriori' && T.orn) { if (T.orn === 'iki') { p.n1 = +g.n1; p.n2 = +g.n2; } else p.N = +g.N; }
    let r; try { r = PW.analiz(S.test, S.tur, p); } catch (e) { r = { hata: { tr: e.message, en: e.message } }; }
    if (r.hata) { S.sonuc = null; S.hata = r.hata; } else { S.sonuc = r; S.hata = null; if (protokole) { S.protokol.push({ zaman: new Date().toISOString(), test: r.test, tur: r.tur, girdi: r.girdi, sonuc: ozetle(r) }); toast(S.dil === 'en' ? 'Added to the protocol.' : 'Protokole eklendi.'); } }
    sonucCiz(); if (protokole) sagCiz(); kaydet(); }
  const ozetle = (r) => ({ guc: r.guc, alfa: r.alfa, beta: r.beta, N: r.N, n1: r.n1, n2: r.n2, etki: r.etki, ncp: r.ncp, kritik: r.kritik, df: r.df, ek: r.ek || null });
  let cT = null; const canli = () => { clearTimeout(cT); cT = setTimeout(() => hesapla(false), 180); };
  /* ---------- sol: test listesi ---------- */
  function solCiz() { const el = $('#sol'), q = S.ara.toLocaleLowerCase('tr'), gr = {};
    for (const T of PW.TESTLER) { if (q && !(T.ad.tr + ' ' + T.ad.en).toLocaleLowerCase('tr').includes(q)) continue; (gr[T.aile] = gr[T.aile] || []).push(T); }
    el.innerHTML = `<div class="sol-ust"><div class="sol-bas">Testler <span>${PW.TESTLER.length}</span></div><input class="ara" type="search" placeholder="Test ara… (t, korelasyon, Wilcoxon)" value="${esc(S.ara)}" aria-label="Test ara"></div><div class="tl">${Object.keys(PW.AILE).filter((a) => gr[a]).map((a) => `<div class="tl-a">${esc(PW.AILE[a].tr)}</div>${gr[a].map((T) => `<button class="tl-t${T.id === S.test ? ' on' : ''}" data-test="${T.id}" title="${esc(T.ad.en)}">${esc(T.ad.tr)}</button>`).join('')}`).join('') || '<div class="tl-bos">Eşleşen test yok.</div>'}
      ${YAKINDA.length ? '<div class="tl-a">Yakında</div>' : ''}${YAKINDA.map(([a, f, n, acik]) => `<div class="tl-y"><b>${esc(PW.AILE[a].tr)} · ${n} test</b><span>${f}</span><small>${esc(acik)}</small></div>`).join('')}</div>`;
    const ara = $('.ara', el); ara.oninput = () => { S.ara = ara.value; const pos = ara.selectionStart; solCiz(); const a2 = $('.ara', el); a2.focus(); a2.setSelectionRange(pos, pos); };
    $$('[data-test]', el).forEach((b) => (b.onclick = () => testSec(b.dataset.test))); }
  function testSec(id) { S.test = id; const T = PW.testBul(id); if (!PW.turler(T).includes(S.tur)) S.tur = PW.turler(T)[0]; document.body.classList.remove('sol-acik'); solCiz(); merkezCiz(); hesapla(false); }
  /* ---------- orta ---------- */
  const alan = (k, et, v, o = {}) => `<label class="fl"><span>${et}${o.ipucu ? ` <em title="${esc(o.ipucu)}">?</em>` : ''}</span><input class="inp mono" data-g="${k}" type="number" value="${esc(v)}" ${o.min !== undefined ? `min="${o.min}"` : ''} ${o.max !== undefined ? `max="${o.max}"` : ''} step="${o.adim || 'any'}" inputmode="decimal">${o.ek || ''}</label>`;
  function formCiz() { const T = PW.testBul(S.test), g = girisAl(), parca = [];
    for (const x of T.girdi) { if (S.tur === 'duyarlilik' && x.k === T.etki) continue; if (x.oran && S.tur !== 'apriori') continue;
      if (x.secenek) { parca.push(`<label class="fl"><span>${esc(x.tr)}</span><select class="inp" data-g="${x.k}">${x.secenek.map(([v, ad]) => `<option value="${esc(v)}"${String(g[x.k]) === String(v) ? ' selected' : ''}>${esc(ad.tr)}</option>`).join('')}</select></label>`); continue; }
      const ch = x.k === T.etki && COHEN[x.k] ? `<div class="cohen" role="group" aria-label="Cohen ölçütleri">${COHEN[x.k].map((c, i) => `<button type="button" data-cohen="${c}" title="Cohen (1988) ${['küçük', 'orta', 'büyük'][i]} etki">${['küçük', 'orta', 'büyük'][i]} ${String(c).replace(/^0\./, '.')}</button>`).join('')}</div>` : '';
      parca.push(alan(x.k, esc(x.tr), g[x.k], { min: x.min, max: x.max, adim: x.adim, ek: ch })); }
    if (S.tur !== 'olcut' && S.tur !== 'uzlasma') parca.push(alan('alfa', 'α hata olasılığı', g.alfa, { min: 0, max: 1, adim: 0.01 }));
    if (['apriori', 'duyarlilik', 'olcut'].includes(S.tur)) parca.push(alan('hedef', 'Hedef güç (1 − β)', g.hedef, { min: 0, max: 1, adim: 0.01 }));
    if (S.tur === 'uzlasma') parca.push(alan('q', 'β/α oranı', g.q, { min: 0, adim: 0.5, ipucu: 'Uzlaşma analizi: β hatasının α hatasına oranı (ör. 1 = iki hata eşit ağırlıkta, 4 = Cohen\'in .05/.20 oranı).' }));
    if (S.tur !== 'apriori' && T.orn) { if (T.orn === 'iki') parca.push(alan('n1', 'Örneklem, 1. grup (n₁)', g.n1, { min: 2, adim: 1 }), alan('n2', 'Örneklem, 2. grup (n₂)', g.n2, { min: 2, adim: 1 })); else parca.push(alan('N', 'Toplam örneklem (N)', g.N, { min: 2, adim: 1 })); }
    return parca.join(''); }
  function merkezCiz() { const T = PW.testBul(S.test), el = $('#merkez');
    el.innerHTML = `<div class="mz"><div class="mz-bas"><div><div class="mz-aile">${esc(PW.AILE[T.aile].tr)}${T.genel ? ' · genel' : ''}</div><h1>${esc(T.ad.tr)}</h1><div class="mz-en">${esc(T.ad.en)}</div></div></div>
      <div class="turlar" role="tablist" aria-label="Analiz türü">${PW.turler(T).map((t) => `<button role="tab" aria-selected="${t === S.tur}" class="${t === S.tur ? 'on' : ''}" data-tur="${t}" title="${esc(PW.TUR[t].en)}">${esc(PW.TUR[t].tr.split(':')[0])}<small>${esc(PW.TUR[t].tr.split(': ')[1] || '')}</small></button>`).join('')}</div>
      <div class="iki-sut"><section class="kart"><div class="kart-h">Girdi parametreleri</div><div class="kart-b form" id="form">${formCiz()}</div></section><section class="kart"><div class="kart-h">Çıktı parametreleri</div><div class="kart-b" id="cikti"></div></section></div>
      <section class="kart"><div class="kart-h">H0 ve H1 altında dağılımlar</div><div class="kart-b grafik" id="gDag"></div></section>
      <section class="kart"><div class="kart-h">Güç eğrisi</div><div class="kart-b grafik" id="gEgri"></div></section>
      <section class="kart"><div class="kart-h">Rapor paragrafı <div class="dil-sec" role="group" aria-label="Çıktı dili"><button data-dil="tr" class="${S.dil === 'tr' ? 'on' : ''}" aria-pressed="${S.dil === 'tr'}">Türkçe</button><button data-dil="en" class="${S.dil === 'en' ? 'on' : ''}" aria-pressed="${S.dil === 'en'}">English</button></div><button class="kop" data-kopyala title="Paragrafı ve kaynakçayı panoya kopyala">Kopyala</button></div><div class="kart-b" id="apa"></div></section>
      <div class="dipnot">Hesaplar bu tarayıcıda yapılır; hiçbir değer sunucuya gönderilmez. ${esc(SURUM)} · motor ${esc(PW.SURUM)}</div></div>`;
    $$('[data-tur]', el).forEach((b) => (b.onclick = () => { S.tur = b.dataset.tur; merkezCiz(); hesapla(false); }));
    formBagla(); $$('[data-dil]', el).forEach((b) => (b.onclick = () => { S.dil = b.dataset.dil; $$('[data-dil]', el).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); sonucCiz(); kaydet(); }));
    $('[data-kopyala]', el).onclick = () => { if (!S.sonuc) return; const m = [METIN.paragraf(S.sonuc, S.dil), ...METIN.uyarilar(S.sonuc, S.dil), '', S.dil === 'en' ? 'References' : 'Kaynakça', ...METIN.kaynaklar(S.sonuc)].join('\n'); kopyala(METIN.duz(m)); }; }
  function formBagla() { const el = $('#form'); $$('[data-g]', el).forEach((x) => { const ev = x.tagName === 'SELECT' ? 'change' : 'input'; x.addEventListener(ev, () => { const g = girisAl(); g[x.dataset.g] = x.tagName === 'SELECT' ? (isNaN(+x.value) ? x.value : +x.value) : x.value === '' ? '' : +x.value; canli(); }); });
    $$('[data-cohen]', el).forEach((b) => (b.onclick = () => { const T = PW.testBul(S.test), inp = $(`[data-g="${T.etki}"]`, el), g = girisAl(), isaret = +g[T.etki] < 0 ? -1 : 1; inp.value = isaret * +b.dataset.cohen; g[T.etki] = +inp.value; canli(); })); }
  function sonucCiz() { const c = $('#cikti'); if (!c) return; const r = S.sonuc;
    if (!r) { c.innerHTML = `<div class="hata">${esc(S.hata ? S.hata.tr : '')}</div>`; $('#gDag').innerHTML = ''; $('#gEgri').innerHTML = ''; $('#apa').innerHTML = ''; return; }
    const P = METIN.protokol(r, 'tr'), vurgu = (et) => /örneklem|güç|Etki|α hata/.test(et);
    const ana = S.tur === 'apriori' ? `<div class="buyuk"><span>Gerekli toplam örneklem</span><b>N = ${r.N}</b>${r.n1 !== undefined ? `<small>n₁ = ${r.n1} · n₂ = ${r.n2}</small>` : ''}</div>` : S.tur === 'posthoc' ? `<div class="buyuk"><span>Güç (1 − β)</span><b>${r.guc.toFixed(4)}</b></div>` : S.tur === 'duyarlilik' ? `<div class="buyuk"><span>Saptanabilir etki büyüklüğü</span><b>${esc(METIN.etkiAd(PW.testBul(r.test)))} = ${METIN.etkiYaz(PW.testBul(r.test), r.etki)}</b></div>` : `<div class="buyuk"><span>${S.tur === 'olcut' ? 'Gerekli α' : 'α ve güç'}</span><b>α = ${METIN.alfaYaz(r.alfa)}</b>${S.tur === 'uzlasma' ? `<small>güç ${r.guc.toFixed(4)} · β ${METIN.alfaYaz(r.beta)}</small>` : ''}</div>`;
    c.innerHTML = ana + `<table class="pt">${P.cikti.map(([a, b]) => `<tr class="${vurgu(a) ? 'v' : ''}"><th>${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</table>`;
    try { $('#gDag').innerHTML = r.dag ? GRAF.dagilimSvg(r.dag, 'tr') : ''; } catch (e) { $('#gDag').innerHTML = ''; }
    try { $('#gEgri').innerHTML = GRAF.egriSvg(r, 'tr') || '<div class="yard">Bu testte her nokta ayrı bir kesin hesap gerektirdiği için güç eğrisi çizilmez; farklı N değerlerini post hoc analizle deneyebilirsiniz.</div>'; } catch (e) { $('#gEgri').innerHTML = ''; }
    $('#apa').innerHTML = `<div class="apa" lang="${S.dil}"><span class="lbl">${S.dil === 'en' ? 'APA 7 · report draft' : 'APA 7 · rapor taslağı'}</span>${yaz(METIN.paragraf(r, S.dil))}</div>${METIN.uyarilar(r, S.dil).map((u) => `<div class="note">${yaz(u)}</div>`).join('')}<details class="kay"><summary>${S.dil === 'en' ? 'References' : 'Kaynakça'}</summary>${METIN.kaynaklar(r).map((k) => `<div>${esc(k)}</div>`).join('')}</details>`; }
  /* ---------- sağ: protokol ---------- */
  function protokolMetin(x, dil = 'tr') { const T = PW.testBul(x.test); const r = Object.assign({ test: x.test, tur: x.tur, girdi: x.girdi }, x.sonuc); const P = METIN.protokol(r, dil), L = METIN.L[dil];
    return [`[${new Date(x.zaman).toLocaleString(dil === 'en' ? 'en-GB' : 'tr-TR')}] ${PW.AILE[T.aile][dil]} – ${T.ad[dil]}`, `${L.tur}: ${PW.TUR[x.tur][dil]}`, `${L.girdi}:`, ...P.girdi.map(([a, b]) => `  ${a}  =  ${b}`), `${L.cikti}:`, ...P.cikti.map(([a, b]) => `  ${a}  =  ${b}`)].join('\n'); }
  function sagCiz() { const el = $('#sag');
    el.innerHTML = `<div class="sag-bas"><b>Protokol</b><span>${S.protokol.length}</span><div class="sag-acts"><button data-pk="kop" title="Bütün protokolü panoya kopyala">Kopyala</button><button data-pk="indir" title="Metin dosyası olarak indir">İndir</button><button data-pk="sil" title="Protokolü temizle">Temizle</button></div></div>
      <div class="pk-l">${S.protokol.length ? [...S.protokol].reverse().map((x, i) => `<div class="pk"><pre>${esc(protokolMetin(x))}</pre><button data-pk-sil="${S.protokol.length - 1 - i}" aria-label="Bu kaydı sil" title="Bu kaydı sil">✕</button></div>`).join('') : '<div class="pk-bos">▶ Hesapla ya da Ctrl+Enter her analizi buraya ekler (G*Power protokolü gibi). Girdi değiştikçe sonuç kendiliğinden yenilenir ama protokole yalnız siz eklersiniz.</div>'}</div>`;
    $$('[data-pk]', el).forEach((b) => (b.onclick = () => { const t = S.protokol.map((x) => protokolMetin(x)).join('\n\n'); if (b.dataset.pk === 'kop') { if (t) kopyala(t); } else if (b.dataset.pk === 'indir') { if (t) indir('acadex-power-protokol.txt', t + '\n', 'text/plain;charset=utf-8'); } else if (S.protokol.length && confirm('Protokoldeki ' + S.protokol.length + ' kayıt silinsin mi?')) { S.protokol = []; sagCiz(); kaydet(); } }));
    $$('[data-pk-sil]', el).forEach((b) => (b.onclick = () => { S.protokol.splice(+b.dataset.pkSil, 1); sagCiz(); kaydet(); })); }
  /* ---------- yardımcılar ---------- */
  function toast(m, ms = 2600) { $$('.toast').forEach((x) => x.remove()); const t = h(`<div class="toast" role="status">${esc(m)}</div>`); document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
  function kopyala(t) { const ok = () => toast(S.dil === 'en' ? 'Copied.' : 'Panoya kopyalandı.'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, () => yedek()); else yedek(); function yedek() { const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { toast('Kopyalanamadı.'); } a.remove(); } }
  function indir(ad, icerik, tur) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icerik], { type: tur })); a.download = ad; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function dialog(baslik, govde) { const s = h(`<div class="scrim"><div class="dlg" role="dialog" aria-modal="true" aria-label="${esc(baslik)}"><div class="dr-h"><b>${esc(baslik)}</b><button class="icon-btn" data-x aria-label="Kapat">✕</button></div><div class="dr-b">${govde}</div></div></div>`); document.body.appendChild(s); const kapa = () => s.remove(); $$('[data-x]', s).forEach((b) => (b.onclick = kapa)); s.addEventListener('mousedown', (e) => { if (e.target === s) kapa(); }); s.addEventListener('keydown', (e) => { if (e.key === 'Escape') kapa(); }); const x = $('[data-x]', s); if (x) x.focus(); return s; }
  /* G*Power'ın yayımlanmış örnekleriyle canlı karşılaştırma (tarayıcıda yeniden hesaplanır) */
  const DOGRU = [
    ['t_bagimsiz', 'apriori', { d: 0.5, alfa: 0.05, hedef: 0.95, kuyruk: 2, oran: 1 }, 'N', 210, 'G*Power kılavuzu: iki bağımsız ortalama, d = 0.5'],
    ['t_nb', 'apriori', { r: 0.25, alfa: 0.05, hedef: 0.95, kuyruk: 1 }, 'N', 164, 'Kılavuz bölüm 16: nokta çift serili'],
    ['t_egim1', 'posthoc', { b: -0.0667, b0: 0, sx: 7.5, sy: 4, N: 100, alfa: 0.05, kuyruk: 2 }, 'guc', 0.238969, 'Kılavuz bölüm 12: eğim (Dupont ve Plummer)'],
    ['t_egim2', 'apriori', { fark: 0.01592, s: 0.5578413, sx1: 9.02914, sx2: 11.86779, oran: 1.571428, alfa: 0.05, hedef: 0.8, kuyruk: 2 }, 'N', 419, 'Kılavuz bölüm 17: iki eğim farkı (163 + 256)'],
    ['t_egim2', 'posthoc', { fark: 0.57, s: 0.8, sx1: 1, sx2: 1, n1: 30, n2: 30, alfa: 0.05, kuyruk: 1 }, 'guc', 0.860165, 'Faul ve ark. (2009)'],
    ['t_regk', 'posthoc', { f2: 0.15, p: 3, N: 60, alfa: 0.05, kuyruk: 2 }, 'guc', 0.838477, 'Faul ve ark. (2009): tek katsayı'],
    ['t_egim1', 'apriori', { b: 0.2, b0: 0.4, sx: 1, sy: 1, alfa: 0.05, hedef: 0.95, kuyruk: 1 }, 'N', 262, 'Faul ve ark. (2009): eğim sabitten farkı'],
    ['z_rbag', 'apriori', { rac: 0.27, rab: 0.17, rbc: 0.17, alfa: 0.05, hedef: 0.95, kuyruk: 1 }, 'N', 1663, 'Faul ve ark. (2009): bağımlı korelasyonlar'],
    ['z_rbag', 'apriori', { rac: 0.27, rab: 0.17, rbc: 0.8, alfa: 0.05, hedef: 0.95, kuyruk: 1 }, 'N', 408, 'Faul ve ark. (2009): ρ_bc = .80'],
    ['f_anova1', 'apriori', { f: 0.25, k: 10, alfa: 0.05, hedef: 0.95 }, 'N', 390, 'Kılavuz bölüm 10: tek yönlü ANOVA, 10 grup'],
    ['f_anova_ozel', 'apriori', { f: 0.1, df1: 8, k: 30, alfa: 0.05, hedef: 0.95 }, 'N', 2283, 'Kılavuz bölüm 11: A × C etkileşimi'],
    ['f_anova_ozel', 'posthoc', { f: 0.2450722, df1: 4, k: 36, N: 108, alfa: 0.05 }, 'guc', 0.475635, 'Kılavuz bölüm 11: A × B, 3 × 3 × 4'],
    ['f_r2', 'posthoc', { f2: 0.1111111, p: 5, N: 95, alfa: 0.05 }, 'guc', 0.673586, 'Kılavuz bölüm 13: R², 5 yordayıcı'],
    ['f_r2artis', 'posthoc', { f2: 0.0714286, q: 4, p: 9, N: 90, alfa: 0.01 }, 'guc', 0.241297, 'Kılavuz bölüm 14: R² artışı'],
    ['f_r2artis', 'apriori', { f2: 0.0714286, q: 4, p: 9, alfa: 0.01, hedef: 0.8 }, 'N', 242, 'Kılavuz bölüm 14: a priori'],
    ['f_var2', 'apriori', { oranv: 1.5, oran: 2, kuyruk: 2, alfa: 0.05, hedef: 0.8 }, 'N', 443, 'Kılavuz bölüm 15: iki varyans, oran 2 (148 + 295)'],
    ['f_rm_ic', 'posthoc', { f: 0.25, k: 2, m: 10, rho: 0.5, eps: 1, mod: 'gpower', N: 20, alfa: 0.05 }, 'guc', 0.951437, 'Faul ve ark. (2007): tekrarlı ölçümler, grup içi'],
    ['f_rm_ic', 'apriori', { f: 0.229416, k: 1, m: 3, rho: 0.5, eps: 1, mod: 'gpower', alfa: 0.05, hedef: 0.8 }, 'N', 33, 'Kısmi η² = .05, 3 ölçüm: G*Power varsayılanı'],
    ['f_rm_ic', 'apriori', { f: 0.229416, k: 1, m: 3, rho: 0.5, eps: 1, mod: 'cohen', alfa: 0.05, hedef: 0.8 }, 'N', 185, 'Aynı etki, "Cohen (1988) gibi" seçeneği'],
    ['e_r', 'apriori', { r: 0.65, r0: 0.6, kuyruk: 2, alfa: 0.05, hedef: 0.95 }, 'N', 1928, 'Kılavuz bölüm 3: kesin korelasyon, ρ₀ = .60'],
    ['e_r', 'posthoc', { r: 0.3, r0: 0.8, kuyruk: 2, alfa: 0.05, N: 8 }, 'guc', 0.482927, 'Kılavuz bölüm 3: N = 8'],
    ['e_regrast', 'apriori', { rho2: 0.05, rho02: 0.2, p: 5, kuyruk: 1, alfa: 0.05, hedef: 0.9 }, 'N', 153, 'Kılavuz bölüm 7: rastgele model'],
    ['e_regrast', 'posthoc', { rho2: 0.1, rho02: 0, p: 5, N: 95, kuyruk: 1, alfa: 0.05 }, 'guc', 0.662627, 'Kılavuz bölüm 7: ρ² = .10'],
    ['e_binom', 'posthoc', { g: 0.15, p0: 0.65, N: 20, kuyruk: 1, alfa: 0.05 }, 'guc', 0.411449, 'Kılavuz bölüm 4: binom testi'],
    ['e_mcnemar', 'posthoc', { OR: 0.25, piD: 0.4, N: 100, kuyruk: 2, alfa: 0.05, kural: 'kucuk' }, 'guc', 0.980441, 'Kılavuz bölüm 5: McNemar (O\'Brien tablosu)'],
    ['z_poisson', 'apriori', { expb1: 1.3, expb0: 0.85, t: 1, R2: 0, xdag: 'ikili', xpi: 0.5, xort: 0, xss: 1, yontem: 'signorini', kuyruk: 1, alfa: 0.05, hedef: 0.95 }, 'N', 697, 'Faul ve ark. (2009): Poisson, Signorini'],
    ['z_poisson', 'apriori', { expb1: 1.3, expb0: 0.85, t: 1, R2: 0, xdag: 'ikili', xpi: 0.5, xort: 0, xss: 1, yontem: 'wald', kuyruk: 1, alfa: 0.05, hedef: 0.95 }, 'N', 655, 'Faul ve ark. (2009): Poisson, Demidenko']];
  function dogrulama() { const sat = DOGRU.map(([id, tur, p, k, bek, ad]) => { const r = PW.analiz(id, tur, p), v = r[k], ok = k === 'N' ? v === bek : Math.abs(v - bek) < 5e-7; return `<tr><td class="l">${esc(ad)}</td><td>${k === 'N' ? bek : bek.toFixed(6)}</td><td>${k === 'N' ? v : v.toFixed(6)}</td><td class="${ok ? 'ok' : 'kotu'}">${ok ? '✓' : '✗'}</td></tr>`; }).join('');
    dialog('Doğrulama: G*Power yayımlanmış örnekleri', `<p class="yard">Aşağıdaki değerler G*Power 3.1 kılavuzunda ve Faul ve ark. (2009) makalesinde yayımlanmış sonuçlardır; Acadex Power sütunu şu an bu tarayıcıda yeniden hesaplanmıştır. Ayrıca bütün testler scipy ile bağımsız bir referansa karşı 1e-9 düzeyinde sınanır (tests/analiz-power.js).</p><table class="pt dg"><tr><th class="l">Örnek</th><th>Yayımlanan</th><th>Acadex Power</th><th></th></tr>${sat}</table>`); }
  function kisayol() { dialog('Kısayollar', `<table class="pt"><tr><th>Ctrl + Enter</th><td>Hesapla ve protokole ekle</td></tr><tr><th>Ctrl + K</th><td>Test ara</td></tr><tr><th>Esc</th><td>Pencereyi kapat</td></tr></table><p class="yard">Girdi değiştikçe sonuç kendiliğinden yenilenir. Cohen (1988) düğmeleri etki büyüklüğünü küçük/orta/büyük değere ayarlar.</p>`); }
  /* ---------- menü ---------- */
  const MENU = () => [
    ['Dosya', [['Varsayılan değerlere dön', () => { delete S.giris[S.test]; merkezCiz(); hesapla(false); }], ['Protokolü kopyala', () => $('[data-pk="kop"]').click()], ['Protokolü indir (.txt)', () => $('[data-pk="indir"]').click()], '-', ['Acadex Analiz ana sayfası', () => { location.href = '../'; }]]],
    ['Görünüm', [[`Rapor dili: ${S.dil === 'tr' ? 'Türkçe ✓' : 'Türkçe'}`, () => { S.dil = 'tr'; merkezCiz(); sonucCiz(); kaydet(); }], [`Rapor dili: ${S.dil === 'en' ? 'English ✓' : 'English'}`, () => { S.dil = 'en'; merkezCiz(); sonucCiz(); kaydet(); }], '-', ['Açık / karanlık tema', tema]]],
    ['Yardım', [['Doğrulama (G*Power örnekleri)', dogrulama], ['Kısayollar', kisayol]]]];
  function menuCiz() { const mb = $('#menubar'); mb.innerHTML = MENU().map(([ad], i) => `<button class="mbtn" data-m="${i}" aria-haspopup="true">${esc(ad)}</button>`).join('');
    $$('.mbtn', mb).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const acik = b.classList.contains('open'); menuKapa(); if (acik) return; b.classList.add('open'); const [, ogeler] = MENU()[+b.dataset.m], r = b.getBoundingClientRect(), m = h(`<div class="menu" role="menu" style="left:${r.left}px">${ogeler.map((o, j) => (o === '-' ? '<div class="sep"></div>' : `<button class="mi" role="menuitem" data-i="${j}">${esc(o[0])}</button>`)).join('')}</div>`); document.body.appendChild(m); $$('.mi', m).forEach((x) => (x.onclick = () => { menuKapa(); ogeler[+x.dataset.i][1](); })); })); }
  const menuKapa = () => { $$('.menu').forEach((m) => m.remove()); $$('.mbtn.open').forEach((b) => b.classList.remove('open')); };
  function tema() { const k = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = k; try { localStorage.setItem('acadexPower.tema', k); } catch (e) { /* yok */ } if (S.sonuc) sonucCiz(); }
  function baslat() { try { const t = localStorage.getItem('acadexPower.tema'); if (t) document.documentElement.dataset.theme = t; else if (matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.dataset.theme = 'dark'; } catch (e) { /* yok */ }
    yukle(); menuCiz(); solCiz(); merkezCiz(); sagCiz(); hesapla(false);
    $('#hesapla').onclick = () => hesapla(true); $('#temaBtn').onclick = tema;
    $('#hamSol').onclick = () => document.body.classList.toggle('sol-acik'); $('#hamSag').onclick = () => document.body.classList.toggle('sag-acik');
    document.addEventListener('click', menuKapa);
    document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); hesapla(true); } if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); const a = $('.ara'); if (a) a.focus(); } if (e.key === 'Escape') menuKapa(); }); }
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baslat); else baslat(); }
  return { S, hesapla, testSec, DOGRU };
})();
