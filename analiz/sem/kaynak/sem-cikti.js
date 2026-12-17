/* ==========================================================================
   Acadex SEM · sonuçlar (sem-cikti.js), Faz 1 · 18.12.2026
   - eslestir(): motor satırlarını IR düğüm/bağ kimliklerine bağlar (diyagram üstü tahminler için)
   - kartlar(): AMOS çıktı düzeni (Notes for Model, Estimates, Model Fit) Türkçe başlıklarla
   - Uyum yorumu yol gösterir, karar vermez (belgenin ilkesi: tek ve evrensel eşik yok).
   Bütün sayılar motorun sonucudur; burada hesaplanan tek şey doymuş/bağımsızlık satırlarıdır (tanım gereği).
   ========================================================================== */
const SC = (() => {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n3 = (v) => (v === null || v === undefined || !isFinite(v) ? '' : v.toFixed(3));
  const n2 = (v) => (v === null || v === undefined || !isFinite(v) ? '' : v.toFixed(2));
  const apaS = (v, d = 2) => (v === null || !isFinite(v) ? '—' : v.toFixed(d).replace(/^(-?)0\./, '$1.'));
  const pYaz = (p) => (p === null || p === undefined ? '' : p < 0.001 ? '***' : p.toFixed(3));
  const apaP = (p) => (p === null || p === undefined ? '' : p < 0.001 ? '<i>p</i> < .001' : `<i>p</i> = ${apaS(p, 3)}`);

  /* motor sonucu → IR kimlikleri */
  function eslestir(ir, r, model) {
    const byAd = new Map(ir.dugumler.map((d) => [d.ad, d])), bag = new Map(), dug = new Map(), hataYol = new Map();
    const motorAd = (id) => { const d = SM.dug(ir, id); if (SM.icsel(ir, id)) { const e = SM.hataOf(ir, id); if (e) return e.ad; } return d.ad; };
    for (const b of ir.baglar) { const s = b.tur === 'yol' ? r.satir.find((x) => x.tur === 'yol' && x.k === SM.dug(ir, b.k).ad && x.h === SM.dug(ir, b.h).ad) : (() => { const A = motorAd(b.k), B = motorAd(b.h); return r.satir.find((x) => x.tur === 'kovaryans' && ((x.k === A && x.h === B) || (x.k === B && x.h === A))); })(); if (s) bag.set(b.id, s); }
    for (const s of r.satir) { if (s.tur === 'varyans') { const d = byAd.get(s.h); if (d) dug.set(d.id, Object.assign(dug.get(d.id) || {}, { varyans: s.deger, varS: s })); } if (s.tur === 'yol' && model.hata[s.k]) { const e = byAd.get(s.k); if (e) hataYol.set(e.id, s.std); } }
    for (const [ad, v] of Object.entries(r.r2)) { const d = byAd.get(ad); if (d) dug.set(d.id, Object.assign(dug.get(d.id) || {}, { r2: v })); }
    return { bag, dug, hataYol };
  }

  /* tablo yardımcısı */
  const tablo = (baslik, bas, satirlar, not) => satirlar.length ? `<div><div class="blk-title">${esc(baslik)}</div><table class="ot"><thead><tr>${bas.map((b, i) => `<th${i === 0 ? ' style="text-align:left"' : ''}>${b}</th>`).join('')}</tr></thead><tbody>${satirlar.join('')}</tbody></table>${not ? `<div class="fn">${not}</div>` : ''}</div>` : '';
  const tr = (h, ...c) => `<tr><td class="rh">${h}</td>${c.map((x) => (typeof x === 'object' && x ? `<td class="${x.c || ''}">${x.v}</td>` : `<td>${x ?? ''}</td>`)).join('')}</tr>`;

  /* doymuş ve bağımsızlık modelleri (AMOS'un karşılaştırma satırları) */
  function karsilastirma(r) {
    const u = r.uyum, p = r.p, pstar = r.pstar, Sm = r.Sm, n = u.n;
    let rmrI = 0; for (let i = 0; i < p; i++) for (let j = 0; j < i; j++) rmrI += Sm[i][j] * Sm[i][j]; rmrI = Math.sqrt(rmrI / pstar);
    /* bağımsızlık GFI: Σ = diag(S) */
    const DS = Sm.map((row, i) => row.map((v) => v / Sm[i][i])); let a = 0, b = 0; for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) { const x = DS[i][j] - (i === j ? 1 : 0); a += x * (DS[j][i] - (i === j ? 1 : 0)); b += DS[i][j] * DS[j][i]; }
    const gfiI = 1 - a / b, agfiI = 1 - (pstar / u.dfB) * (1 - gfiI), pgfiI = (u.dfB / pstar) * gfiI;
    const rmseaI = Math.sqrt(Math.max((u.chiB - u.dfB) / (u.dfB * n), 0)), lI = SEMM.ic.lamBul(u.chiB, u.dfB, 0.95), hI = SEMM.ic.lamBul(u.chiB, u.dfB, 0.05), pcI = 1 - SEMM.pnchisq(u.chiB, u.dfB, 0.0025 * n * u.dfB);
    return { rmrI, gfiI, agfiI, pgfiI, rmseaI, rmseaLoI: Math.sqrt(lI / (n * u.dfB)), rmseaHiI: Math.sqrt(hI / (n * u.dfB)), pcloseI: pcI, aicS: 2 * pstar, aicI: u.chiB + 2 * p, hoelterI05: Math.floor(n * SEMM.qchisq(0.95, u.dfB) / u.chiB + 1), hoelterI01: Math.floor(n * SEMM.qchisq(0.99, u.dfB) / u.chiB + 1), pI: 1 - SEMM.pchisq(u.chiB, u.dfB) };
  }

  /* uyum yorumu: yol gösterici sınıf (Hu & Bentler 1999; Browne & Cudeck 1993) */
  const sinif = { cfi: (v) => (v >= 0.95 ? 'ok' : v >= 0.9 ? 'zayif' : 'kotu'), tli: (v) => (v >= 0.95 ? 'ok' : v >= 0.9 ? 'zayif' : 'kotu'), rmsea: (v) => (v <= 0.06 ? 'ok' : v <= 0.08 ? 'zayif' : 'kotu'), srmr: (v) => (v <= 0.08 ? 'ok' : v <= 0.1 ? 'zayif' : 'kotu'), cmindf: (v) => (v <= 3 ? 'ok' : v <= 5 ? 'zayif' : 'kotu') };

  function kartlar(r, model, baglam) {
    const u = r.uyum, K = karsilastirma(r), lb = (s) => (s.etiket ? esc(s.etiket) : ''), yolAd = (s) => `${esc(s.h)} <span style="color:var(--faint)">&larr;</span> ${esc(s.k)}`, kovAd = (s) => `${esc(s.h)} <span style="color:var(--faint)">&harr;</span> ${esc(s.k)}`;
    const yollar = r.satir.filter((s) => s.tur === 'yol' && !model.hata[s.k]), kov = r.satir.filter((s) => s.tur === 'kovaryans'), vr = r.satir.filter((s) => s.tur === 'varyans');
    const neg = (v) => (v < 0 ? { v: n3(v), c: 'neg' } : n3(v));
    const out = [];
    /* --- özet --- */
    const kpi = (ad, v, alt, cls) => `<div class="${cls || ''}"><span>${ad}</span><b>${v}</b>${alt ? `<small>${alt}</small>` : ''}</div>`;
    const ozet = `<div class="ozet-ust">${kpi('χ²', n3(u.chi2), `sd = ${u.df}${u.p !== null ? ', p ' + (u.p < 0.001 ? '< .001' : '= ' + u.p.toFixed(3)) : ''}`)}${u.df > 0 ? kpi('χ²/sd', n3(u.cmindf), '', sinif.cmindf(u.cmindf)) + kpi('CFI', n3(u.cfi), '', sinif.cfi(u.cfi)) + kpi('TLI', n3(u.tli), '', sinif.tli(u.tli)) + kpi('RMSEA', n3(u.rmsea), `%90 GA [${n3(u.rmseaLo)}, ${n3(u.rmseaHi)}]`, sinif.rmsea(u.rmsea)) : ''}${kpi('SRMR', n3(u.srmr), '', sinif.srmr(u.srmr))}${kpi('N', r.N, baglam.dusen ? `${baglam.dusen} vaka eksik veri yüzünden çıkarıldı` : 'tam vaka')}</div>`;
    const uyar = r.uyari.map((w) => `<div class="note${w.kod === 'heywood' || w.kod === 'tanimsiz' ? ' bad' : ''}">${esc(w.metin)}</div>`).join('') + (model.not || []).map((m) => `<div class="note">${esc(m)}</div>`).join('');
    const yorum = u.df > 0 ? `<div class="fn">Renkler yol göstericidir (CFI/TLI ≥ .95, RMSEA ≤ .06, SRMR ≤ .08 iyi; Hu ve Bentler, 1999). Tek bir evrensel kabul eşiği yoktur: örneklem büyüklüğü, model karmaşıklığı ve kuram birlikte değerlendirilmelidir.</div>` : `<div class="note">Model doymuş (sd = 0): veriyi birebir üretir, uyum test edilemez. Uyum indeksleri anlamlı değildir.</div>`;
    out.push({ id: 'ozet', baslik: 'Model özeti', tag: r.lik === 'wishart' ? 'ML · AMOS uyumlu' : 'ML · lavaan uyumlu', govde: ozet + yorum + uyar + apa(r, model, baglam) });
    /* --- notlar (Notes for Model) --- */
    const not = tablo('Serbestlik derecesi hesabı', ['', 'Değer'], [tr('Farklı örneklem momenti sayısı', r.pstar), tr('Kestirilen farklı parametre sayısı', r.q), tr('Serbestlik derecesi', `${r.pstar} − ${r.q} = ${r.df}`)])
      + tablo('Kestirim', ['', 'Değer'], [tr('Yöntem', 'En çok olabilirlik (ML)'), tr('Olabilirlik', r.lik === 'wishart' ? 'Wishart: S = n−1 ile, χ² = (N−1)·F (AMOS)' : 'Normal: S = N ile, χ² = N·F (lavaan)'), tr('Örneklem (N)', r.N), tr('Eksik veri', baglam.dusen ? `liste bazında silme: ${baglam.dusen} vaka çıkarıldı (FIML Faz 4'te)` : 'yok'), tr('Yineleme', `${r.iter} (${r.yakinsadi ? 'yakınsadı' : 'yakınsamadı'})`), tr('Minimum F', r.F.toFixed(6)), tr('Süre', baglam.ms + ' ms')]);
    out.push({ id: 'notlar', baslik: 'Model notları', tag: 'Notes for Model', govde: not, kapali: true });
    /* --- tahminler --- */
    const pNot = '*** p < .001. K.O. = kritik oran (tahmin / standart hata). Sabit parametrelerin standart hatası yoktur.';
    let est = tablo('Regresyon ağırlıkları', ['', 'Tahmin', 'S.H.', 'K.O.', 'p', 'Etiket'], yollar.map((s) => tr(yolAd(s), n3(s.deger), s.sabit ? '' : n3(s.se), s.sabit ? '' : n3(s.z), s.sabit ? '' : { v: pYaz(s.p), c: s.p < 0.05 ? 'sig' : '' }, lb(s))), pNot);
    est += tablo('Standartlaştırılmış regresyon ağırlıkları', ['', 'Tahmin'], yollar.map((s) => tr(yolAd(s), neg(s.std))));
    est += tablo('Kovaryanslar', ['', 'Tahmin', 'S.H.', 'K.O.', 'p', 'Etiket'], kov.map((s) => tr(kovAd(s), n3(s.deger), s.sabit ? '' : n3(s.se), s.sabit ? '' : n3(s.z), s.sabit ? '' : { v: pYaz(s.p), c: s.p < 0.05 ? 'sig' : '' }, lb(s))));
    est += tablo('Korelasyonlar', ['', 'Tahmin'], kov.map((s) => tr(kovAd(s), Math.abs(s.std) > 1 ? { v: n3(s.std), c: 'neg' } : n3(s.std))), kov.some((s) => Math.abs(s.std) > 1) ? 'Mutlak değeri 1\'i aşan korelasyon uygunsuz çözüm belirtisidir.' : '');
    est += tablo('Varyanslar', ['', 'Tahmin', 'S.H.', 'K.O.', 'p', 'Etiket'], vr.map((s) => tr(esc(s.h), neg(s.deger), s.sabit ? '' : n3(s.se), s.sabit ? '' : n3(s.z), s.sabit ? '' : { v: pYaz(s.p), c: s.p < 0.05 ? 'sig' : '' }, lb(s))));
    est += tablo('Açıklanan varyans (R²)', ['', 'Tahmin'], Object.entries(r.r2).filter(([a]) => !model.hata[a]).map(([a, v]) => tr(esc(a), v > 1 || v < 0 ? { v: n3(v), c: 'neg' } : n3(v))));
    out.push({ id: 'tahmin', baslik: 'Tahminler', tag: 'Estimates', govde: est });
    /* --- model uyumu (AMOS düzeni) --- */
    const sat = 'Doymuş model', bag = 'Bağımsızlık modeli', var_ = 'Varsayılan model';
    let fit = tablo('CMIN', ['Model', 'NPAR', 'CMIN', 'SD', 'p', 'CMIN/SD'], [tr(var_, r.q, n3(u.chi2), u.df, u.p === null ? '' : n3(u.p), n3(u.cmindf)), tr(sat, r.pstar, '.000', 0, '', ''), tr(bag, r.p, n3(u.chiB), u.dfB, n3(K.pI), n3(u.chiB / u.dfB))]);
    fit += tablo('RMR, GFI', ['Model', 'RMR', 'GFI', 'AGFI', 'PGFI'], [tr(var_, n3(u.rmr), n3(u.gfi), n3(u.agfi), n3(u.pgfi)), tr(sat, '.000', '1.000', '', ''), tr(bag, n3(K.rmrI), n3(K.gfiI), n3(K.agfiI), n3(K.pgfiI))], `SRMR (standartlaştırılmış RMR) = ${n3(u.srmr)}.`);
    fit += tablo('Temel model karşılaştırmaları', ['Model', 'NFI', 'RFI', 'IFI', 'TLI', 'CFI'], [tr(var_, n3(u.nfi), n3(u.rfi), n3(u.ifi), n3(u.tli), n3(u.cfi)), tr(sat, '1.000', '', '1.000', '', '1.000'), tr(bag, '.000', '.000', '.000', '.000', '.000')]);
    fit += tablo('Tutumluluk düzeltmeli ölçüler', ['Model', 'PRATIO', 'PNFI', 'PCFI'], [tr(var_, n3(u.pratio), n3(u.pnfi), n3(u.pcfi)), tr(sat, '.000', '.000', '.000'), tr(bag, '1.000', '.000', '.000')]);
    fit += tablo('RMSEA', ['Model', 'RMSEA', 'LO 90', 'HI 90', 'PCLOSE'], [tr(var_, n3(u.rmsea), n3(u.rmseaLo), n3(u.rmseaHi), n3(u.pclose)), tr(bag, n3(K.rmseaI), n3(K.rmseaLoI), n3(K.rmseaHiI), n3(K.pcloseI))]);
    fit += tablo('AIC', ['Model', 'AIC'], [tr(var_, n3(u.aic)), tr(sat, n3(K.aicS)), tr(bag, n3(K.aicI))], 'AMOS tanımı: AIC = CMIN + 2·NPAR (modelleri karşılaştırmak için; küçük olan tercih edilir).');
    fit += tablo('ECVI', ['Model', 'ECVI'], [tr(var_, n3(u.ecvi)), tr(sat, n3(K.aicS / u.n)), tr(bag, n3(K.aicI / u.n))]);
    fit += tablo('HOELTER', ['Model', '.05', '.01'], [tr(var_, u.hoelter05 ?? '', u.hoelter01 ?? ''), tr(bag, K.hoelterI05, K.hoelterI01)], 'Modelin p = .05 (.01) düzeyinde reddedilmeyeceği en büyük örneklem.');
    fit += tablo('Olabilirlik tabanlı ölçütler (lavaan/Mplus tanımı)', ['', 'Değer'], [tr('Log olabilirlik (H0)', n3(u.ll)), tr('Log olabilirlik (doymuş, H1)', n3(u.ll1)), tr('AIC (−2LL + 2q)', n3(u.aicLL)), tr('BIC (−2LL + q·ln N)', n3(u.bicLL))]);
    out.push({ id: 'uyum', baslik: 'Model uyumu', tag: 'Model Fit', govde: fit });
    out.push({ id: 'soz', baslik: 'Model sözdizimi', tag: 'lavaan', govde: `<pre class="mono" style="font-size:.8rem;white-space:pre-wrap;background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:12px">${esc(baglam.soz)}</pre><div class="fn">Aynı model lavaan'da (R) bu sözdizimiyle kurulabilir. AMOS uyumlu sonuç için <span class="mono">likelihood = "wishart"</span> seçeneği kullanılır.</div>`, kapali: true });
    return out;
  }

  /* APA 7 paragrafı: yalnız motor çıktısından */
  function apa(r, model, b) {
    const u = r.uyum; if (!r.yakinsadi) return '';
    const yuk = r.satir.filter((s) => s.tur === 'yol' && !model.hata[s.k] && model.gizil.includes(s.k) && model.gozlenen.includes(s.h)), yap = r.satir.filter((s) => s.tur === 'yol' && !model.hata[s.k] && !(model.gizil.includes(s.k) && model.gozlenen.includes(s.h)));
    let t = `Model, ${r.N} gözlem üzerinde en çok olabilirlik yöntemiyle kestirilmiştir${b.dusen ? ` (eksik veri nedeniyle ${b.dusen} gözlem çıkarılmıştır)` : ''}. `;
    t += u.df > 0 ? `Uyum değerleri χ²(${u.df}) = ${apaS(u.chi2)}, ${apaP(u.p)}; CFI = ${apaS(u.cfi, 3)}; TLI = ${apaS(u.tli, 3)}; RMSEA = ${apaS(u.rmsea, 3)}, %90 GA [${apaS(u.rmseaLo, 3)}, ${apaS(u.rmseaHi, 3)}]; SRMR = ${apaS(u.srmr, 3)} olarak bulunmuştur. ` : 'Model doymuştur (sd = 0); uyum test edilememiştir. ';
    if (yuk.length) { const v = yuk.map((s) => s.std).filter(isFinite), ns = yuk.filter((s) => !s.sabit && s.p >= 0.05).length; t += `Standartlaştırılmış faktör yükleri ${apaS(Math.min(...v))} ile ${apaS(Math.max(...v))} arasında değişmektedir${ns ? `; ${ns} yük anlamlı değildir (<i>p</i> ≥ .05)` : yuk.some((s) => !s.sabit) ? ` ve serbest kestirilen yüklerin tümü anlamlıdır (${yuk.filter((s) => !s.sabit).every((s) => s.p < 0.001) ? '<i>p</i> < .001' : '<i>p</i> < .05'})` : ''}. `; }
    if (yap.length) t += yap.slice(0, 6).map((s) => `${esc(s.k)} → ${esc(s.h)} yolu ${s.sabit ? 'sabittir' : `${s.p < 0.05 ? 'anlamlıdır' : 'anlamlı değildir'} (β = ${apaS(s.std)}, <i>B</i> = ${apaS(s.deger)}, <i>SH</i> = ${apaS(s.se)}, ${apaP(s.p)})`}`).join('; ') + '. ';
    const r2 = Object.entries(r.r2).filter(([a]) => !model.hata[a] && model.gizil.includes(a)); if (r2.length) t += r2.map(([a, v]) => `${esc(a)} için açıklanan varyans <i>R</i>² = ${apaS(v)}`).join('; ') + '.';
    return `<div class="apa"><span class="lbl">APA 7 · rapor taslağı</span>${t}</div>`;
  }

  /* ====================== Faz 2 kartları ====================== */
  const matris = (baslik, satAd, sutAd, M, o = {}) => { if (!satAd.length || !sutAd.length) return ''; const alt = o.alt; return `<div><div class="blk-title">${esc(baslik)}</div><div style="overflow-x:auto"><table class="ot"><thead><tr><th style="text-align:left"></th>${sutAd.map((a) => `<th>${esc(a)}</th>`).join('')}</tr></thead><tbody>${satAd.map((a, i) => `<tr><td class="rh">${esc(a)}</td>${sutAd.map((_, j) => { if (alt && j > i) return '<td></td>'; const v = M[i][j]; if (v === null || v === undefined) return '<td></td>'; const c = o.renk ? o.renk(v, i, j) : ''; return `<td class="${c}">${o.bicim ? o.bicim(v) : n3(v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>${o.not ? `<div class="fn">${o.not}</div>` : ''}</div>`; };
  function kartlar2(r, model, b) {
    const out = [], H = r.H, obs = H.ad.slice(0, H.p);
    /* etkiler */
    const E = SEMM.etkiler(r), dolu = (M) => M.some((row) => row.some((v) => v !== 0));
    if (E.hedef.length) { let g = ''; for (const [ad, M, MS] of [['Toplam etkiler', E.toplam, E.toplamS], ['Doğrudan etkiler', E.dogrudan, E.dogrudanS], ['Dolaylı etkiler', E.dolayli, E.dolayliS]]) { if (!dolu(M)) continue; g += matris(ad, E.hedef, E.kaynak, M) + matris(ad + ' (standartlaştırılmış)', E.hedef, E.kaynak, MS); }
      g += '<div class="fn">Satırlar etkilenen, sütunlar etkileyen değişkenlerdir. Dolaylı etkilerin anlamlılığı (standart hata ve güven aralığı) bootstrap ile Faz 3\'te gelir.</div>';
      out.push({ id: 'etki', baslik: 'Doğrudan, dolaylı ve toplam etkiler', tag: 'Effects', govde: g, kapali: !dolu(E.dolayli) }); }
    /* değişiklik indeksleri */
    const MI = b.mi || [], esik = b.miEsik || 4, mt = (ls) => ls.map((x) => `<tr><td class="rh">${esc(x.h)} ${x.tur === 'yol' ? '<span style="color:var(--faint)">&larr;</span>' : '<span style="color:var(--faint)">&harr;</span>'} ${esc(x.k)}</td><td>${n3(x.mi)}</td><td>${n3(x.epc)}</td><td>${n3(x.sepc)}</td><td><button class="btn sm" data-mi="${MI.indexOf(x)}" style="padding:3px 9px;font-size:.72rem">Modele ekle</button></td></tr>`);
    const kv = MI.filter((x) => x.tur === 'kovaryans'), yl = MI.filter((x) => x.tur === 'yol'), bas = ['', 'M.I.', 'Par. değişimi', 'Std. değişim', ''];
    out.push({ id: 'mi', baslik: 'Değişiklik indeksleri', tag: 'Modification Indices', govde: (MI.length ? tablo('Kovaryanslar', bas, mt(kv)) + tablo('Regresyon ağırlıkları', bas, mt(yl)) : `<div class="fn">Eşik ${esik} üzerinde değişiklik indeksi yok.</div>`) + `<div class="note">Değişiklik indeksi, o parametre serbest bırakılırsa χ²'nin yaklaşık ne kadar düşeceğini söyler (eşik: ${esik}). Yalnız kuramsal bir gerekçe varsa ekleyin; sırf uyumu artırmak için yapılan eklemeler modeli veriye uydurur ve başka örneklemde tekrarlanmayabilir. "Modele ekle" geri alınabilir; model yeniden çalıştırılmalıdır.</div>`, kapali: false });
    /* artıklar */
    const A = SEMM.artiklar(r), dikkat = (v) => (Math.abs(v) > 2.58 ? 'neg' : '');
    out.push({ id: 'artik', baslik: 'Artık kovaryanslar', tag: 'Residual Moments', govde: matris('Standartlaştırılmış artık kovaryanslar', obs, obs, A.std, { alt: true, renk: dikkat, not: 'Normalize artık: (s − σ) / √((σᵢᵢσⱼⱼ + σᵢⱼ²)/n). Mutlak değeri 2,58\'i aşanlar (kırmızı) modelin o ilişkiyi iyi açıklamadığını gösterir.' }) + matris('Artık kovaryanslar (S − Σ)', obs, obs, A.ham, { alt: true }), kapali: true });
    /* momentler */
    const cor = (M) => M.map((row, i) => row.map((v, j) => v / Math.sqrt(M[i][i] * M[j][j])));
    const tum = H.ad.map((a, k) => k).filter((k) => !(model.hata && model.hata[H.ad[k]])), Ct = tum.map((i) => tum.map((j) => r.C[i][j] / Math.sqrt(r.C[i][i] * r.C[j][j])));
    out.push({ id: 'moment', baslik: 'Örneklem ve örtük momentler', tag: 'Sample / Implied Moments', govde: matris('Örneklem kovaryansları', obs, obs, r.Sm, { alt: true }) + matris('Örneklem korelasyonları', obs, obs, cor(r.Sm), { alt: true }) + matris('Örtük kovaryanslar', obs, obs, r.Sg, { alt: true }) + matris('Örtük korelasyonlar (bütün değişkenler)', tum.map((k) => H.ad[k]), tum.map((k) => H.ad[k]), Ct, { alt: true }), kapali: true });
    /* normallik */
    const N = b.normal; if (N) { const tek = N.tek.map((x) => tr(esc(x.ad), n3(x.min), n3(x.max), n3(x.sk), { v: n3(x.skKO), c: Math.abs(x.skKO) > 2.58 ? 'neg' : '' }, n3(x.ku), { v: n3(x.kuKO), c: Math.abs(x.kuKO) > 2.58 ? 'neg' : '' })); if (N.mardia !== null) tek.push(tr('<b>Çok değişkenli (Mardia)</b>', '', '', '', '', n3(N.mardia), { v: n3(N.mardiaKO), c: Math.abs(N.mardiaKO) > 5 ? 'neg' : '' }));
      const uz = N.uzak.slice(0, b.uzakTam ? 100 : 15).map((x) => tr(x.vaka, n3(x.d2), n3(x.p1), { v: n3(x.p2), c: x.p2 < 0.05 ? 'neg' : '' }));
      out.push({ id: 'normal', baslik: 'Normallik ve uç değerler', tag: 'Assessment of Normality', govde: tablo('Normallik değerlendirmesi', ['Değişken', 'En küçük', 'En büyük', 'Çarpıklık', 'K.O.', 'Basıklık', 'K.O.'], tek, 'Çarpıklık ve basıklık (fazlalık) N bölenli momentlerle; K.O. = değer / standart hata. |K.O.| > 2,58 tek değişkenli normallikten anlamlı sapma; Mardia K.O. > 5 çok değişkenli normallikten belirgin sapma olarak yorumlanır (Bentler, 2005). Sapma varsa Faz 3\'teki bootstrap önerilir.') + tablo('Ağırlık merkezine en uzak gözlemler (Mahalanobis d²)', ['Vaka', 'd²', 'p1', 'p2'], uz, `p1: tek gözlem için P(χ²${N.tek.length} > d²). p2: k'ıncı en büyük d²'nin bu kadar büyük olma olasılığı; p2 < .05 olası uç değer. İlk ${uz.length} vaka gösteriliyor.`), kapali: true }); }
    /* faktör puan ağırlıkları */
    const PA = SEMM.puanAgirlik(r); if (PA.gizil.length) out.push({ id: 'puan', baslik: 'Faktör puanı ağırlıkları', tag: 'Factor Score Weights', govde: matris('Regresyon yöntemi ağırlıkları', PA.gizil, PA.gozlenen, PA.w) + '<div class="fn">Faktör puanı = ağırlıklar × (gözlenen − ortalama). Puanları veri setine kaydetme Faz 6\'da gelir.</div>', kapali: true });
    /* ölçme geçerliliği */
    const G = SEMM.gecerlilik(r); if (G.F.length) { const ad = G.F.map((f) => f.ad), msv = G.F.map((f, i) => Math.max(0, ...G.kor[i].filter((_, j) => j !== i).map((v) => v * v)));
      const sat = G.F.map((f, i) => tr(esc(f.ad), f.k, { v: n3(f.cr), c: f.cr >= 0.7 ? 'sig' : 'lb' }, { v: n3(f.ave), c: f.ave >= 0.5 ? 'sig' : 'lb' }, G.F.length > 1 ? { v: n3(msv[i]), c: msv[i] < f.ave ? '' : 'lb' } : '', { v: n3(f.alfa), c: f.alfa >= 0.7 ? 'sig' : 'lb' }, f.capraz ? 'çapraz yük var' : ''));
      const fl = G.kor.map((row, i) => row.map((v, j) => (i === j ? Math.sqrt(G.F[i].ave) : v)));
      let g = tablo('Güvenirlik ve yakınsak geçerlilik', ['Gizil', 'Gösterge', 'CR', 'AVE', 'MSV', 'Cronbach α', ''], sat, 'CR = (Σλ)² / ((Σλ)² + Σ(1 − λ²)), AVE = Σλ²/k (λ: standartlaştırılmış yük). Yol gösterici ölçütler: CR ≥ .70, AVE ≥ .50, MSV < AVE (Hair ve ark., 2019).');
      if (G.F.length > 1) g += matris('Fornell-Larcker ölçütü', ad, ad, fl, { alt: true, renk: (v, i, j) => (i === j ? 'sig' : Math.abs(v) >= Math.min(fl[i][i], fl[j][j]) ? 'neg' : ''), not: 'Köşegen: √AVE; altı: gizil değişkenler arası korelasyon. Ayırt edici geçerlilik için her köşegen değeri kendi satır ve sütunundaki korelasyonlardan büyük olmalıdır (Fornell ve Larcker, 1981).' }) + matris('HTMT oranı', ad, ad, G.htmt, { alt: true, bicim: (v) => (v === null ? '' : n3(v)), renk: (v) => (v === null ? '' : v >= 0.9 ? 'neg' : v >= 0.85 ? 'lb' : ''), not: 'Heterotrait-monotrait oranı (Henseler, Ringle ve Sarstedt, 2015). .85 (kavramsal olarak benzer yapılarda .90) altı ayırt edici geçerliliği destekler.' });
      out.push({ id: 'gecer', baslik: 'Ölçme geçerliliği', tag: 'Acadex ek modülü', govde: g + '<div class="fn">Bu ölçüler AMOS\'un standart çıktısında yoktur; Acadex ek ölçme değerlendirmesidir. Çapraz yükü olan göstergelerde CR/AVE yorumlanırken dikkatli olunmalıdır.</div>', kapali: false }); }
    return out;
  }
  /* kart → sekmeyle ayrılmış metin (kopyala) */
  function metne(html) { const d = document.createElement('div'); d.innerHTML = html; return [...d.querySelectorAll('table')].map((t) => { const bas = t.previousElementSibling ? t.previousElementSibling.textContent + '\n' : ''; return bas + [...t.rows].map((r) => [...r.cells].map((c) => c.textContent.trim()).join('\t')).join('\n'); }).join('\n\n') || d.textContent; }
  return { eslestir, kartlar, kartlar2, karsilastirma, metne, pYaz };
})();
