/* ==========================================================================
   Acadex Stat · Acadex Power köprüsü (guc-kopru.js), 20.12.2026 (Power Faz 6)
   Desteklenen analiz kartlarına "⚡ Güç" düğmesi ekler; sonuç Acadex Power'da yeni sekmede açılır
   (../power/#aktar=<JSON>; Power tarafında PWEK.aktarimOku doğrular). Hiçbir veri sunucuya gitmez:
   adres yalnız özet sayılar (etki büyüklüğü, n, sd) taşır.
   Yakalama: analiz çalışırken ST.ttestInd / ttestPaired / ttestOne / anova1 / pearson / linreg / chiSquareTests
   çağrılarının sonuçları toplanır (yalnız o analize ait işlev; çekirdeğin kendi iç çağrıları yerel adla yapıldığı
   için yakalanmaz). Sonuç kartın blocks dizisine WeakMap ile bağlanır; çıktı yapısı ve kayıt biçimi değişmez.
   Gözlenen etkiyle post hoc güç SUNULMAZ (Hoenig ve Heisey, 2001): duyarlılık (bu N ile saptanabilir en küçük etki)
   ve a priori (bulunan etkiyi yeniden sınamak için gereken N). "Güç Analizi" kartı ise ayarlarıyla birebir aktarılır.
   ========================================================================== */
const GUCK = (() => {
  'use strict';
  const POWER = '../power/';
  const YAKALA = { tind: ['ttestInd'], tpair: ['ttestPaired'], t1: ['ttestOne'], anova: ['anova1'], corr: ['pearson'], linreg: ['linreg'], crosstab: ['chiSquareTests'], power: [] };
  let top = null, aktif = null;
  const harita = new WeakMap();
  const sar = (ad) => { const f = ST[ad]; if (typeof f !== 'function' || f.__guck) return; const g = function (...a) { const r = f.apply(this, a); if (top && aktif && YAKALA[aktif].includes(ad) && r) top.push({ ad, a, r }); return r; }; g.__guck = true; ST[ad] = g; };
  [...new Set(Object.values(YAKALA).flat())].forEach(sar);
  const k4 = (v) => +(+v).toFixed(4), f2 = (v) => (+v).toFixed(2);
  /* yakalanan sonuçlar → Power aktarım öğeleri { test, etki, n, ek, et } */
  function ogeler(aid, T, sp) { const L = [], ekle = (x) => { const imza = JSON.stringify([x.test, x.etki, x.n, x.ek]); if (!L.some((y) => y.imza === imza)) L.push(Object.assign(x, { imza })); };
    if (aid === 'tind') T.forEach(({ r }) => { if (r.n1 > 1 && r.n2 > 1 && Number.isFinite(r.cohenD)) ekle({ test: 't_bagimsiz', etki: { d: k4(Math.abs(r.cohenD)) }, n: { n1: r.n1, n2: r.n2 }, ek: { kuyruk: 2, oran: k4(r.n2 / r.n1) }, et: `d = ${f2(Math.abs(r.cohenD))} · n₁ = ${r.n1}, n₂ = ${r.n2}` }); });
    if (aid === 'tpair') T.forEach(({ r }) => { if (r.n > 1 && Number.isFinite(r.dz)) ekle({ test: 't_bag', etki: { dz: k4(Math.abs(r.dz)) }, n: { N: r.n }, ek: { kuyruk: 2 }, et: `d_z = ${f2(Math.abs(r.dz))} · N = ${r.n}` }); });
    if (aid === 't1') T.forEach(({ r }) => { if (r.n > 1 && Number.isFinite(r.d)) ekle({ test: 't_ort1', etki: { d: k4(Math.abs(r.d)) }, n: { N: r.n }, ek: { kuyruk: 2 }, et: `d = ${f2(Math.abs(r.d))} · N = ${r.n}` }); });
    if (aid === 'anova') T.forEach(({ r }) => { if (r.k >= 2 && r.N > r.k && r.eta2 >= 0 && r.eta2 < 1) { const f = Math.sqrt(r.eta2 / (1 - r.eta2)); ekle({ test: 'f_anova1', etki: { f: k4(f) }, n: { N: r.N }, ek: { k: r.k }, et: `f = ${f2(f)} (η² = ${(+r.eta2).toFixed(3)}) · ${r.k} grup · N = ${r.N}` }); } });
    if (aid === 'corr') T.forEach(({ r }) => { if (r.n > 3 && Number.isFinite(r.r) && Math.abs(r.r) < 0.9999) ekle({ test: 'e_r', etki: { r: k4(Math.abs(r.r)) }, n: { N: r.n }, ek: { kuyruk: 2, r0: 0 }, et: `|r| = ${f2(Math.abs(r.r))} · N = ${r.n}` }); });
    if (aid === 'linreg' && T.length) { const y = T[0].a[0], ana = T.filter((x) => x.a[0] === y), r = ana[ana.length - 1].r; /* aynı y dizisi: model uydurmaları; artık regresyonu (Breusch-Pagan) ayrı dizi */
      if (r && r.k >= 1 && r.r2 >= 0 && r.r2 < 1) ekle({ test: 'f_r2', etki: { f2: k4(r.r2 / (1 - r.r2)) }, n: { N: r.n }, ek: { p: r.k }, et: `f² = ${f2(r.r2 / (1 - r.r2))} (R² = ${(+r.r2).toFixed(3)}) · ${r.k} yordayıcı · N = ${r.n}` }); }
    if (aid === 'crosstab') T.forEach(({ r }) => { if (r.N > 0 && r.df >= 1 && Number.isFinite(r.chi)) { const w = Math.sqrt(r.chi / r.N); ekle({ test: 'k_uyum', etki: { w: k4(w) }, n: { N: r.N }, ek: { sd: r.df }, et: `w = ${f2(w)} · sd = ${r.df} · N = ${r.N}` }); } });
    if (aid === 'power') { const o = sp.o, num = (v, d) => (Number.isFinite(parseFloat(String(v).replace(',', '.'))) ? parseFloat(String(v).replace(',', '.')) : d), es = num(o.es, 0.5), n = Math.round(num(o.n, 64)), tails = +o.tails === 1 ? 1 : 2, a = num(o.alpha, 0.05), g = num(o.pw, 0.8);
      const ort = { alfa: a, hedef: g }, M = { tind: ['t_bagimsiz', { d: es }, { n1: n, n2: n }, { kuyruk: tails, oran: 1 }], tpair: ['t_bag', { dz: es }, { N: n }, { kuyruk: tails }], anova: ['f_anova1', { f: es }, { N: n }, { k: parseInt(o.k, 10) || 3 }], corr: ['e_r', { r: es }, { N: n }, { kuyruk: tails, r0: 0 }], prop: ['z_oran2', { p2: num(o.p2, 0.3) }, { n1: n, n2: n }, { kuyruk: tails, p1: num(o.p1, 0.5), oran: 1 }] }[o.test];
      if (M) ekle({ test: M[0], etki: M[1], n: M[2], ek: Object.assign(M[3], ort), tur: o.mode === 'power' ? 'posthoc' : 'apriori', ayni: true, et: 'Kartın ayarları (test, etki, α, güç, n)' }); }
    return L.slice(0, 8); }
  Object.keys(YAKALA).forEach((aid) => { const def = AN[aid]; if (!def || def.run.__guck) return; const r0 = def.run;
    const yeni = function (sp) { const o1 = top, o2 = aktif; top = []; aktif = aid; let out; try { out = r0.call(this, sp); } finally { const T = top; top = o1; aktif = o2; try { if (Array.isArray(out) && out.some((b) => b && b.t === 'table')) { const it = ogeler(aid, T, sp); if (it.length) harita.set(out, it); } } catch (e) { /* köprü hatası analizi bozmaz */ } } return out; };
    yeni.__guck = true; def.run = yeni; });
  function adres(x, tur, alfa, hedef, kaynak) { const g = Object.assign({}, x.ek, { alfa, hedef }, tur === 'duyarlilik' ? x.n : x.etki, tur === 'posthoc' ? x.n : {}); if (x.ayni) Object.assign(g, x.ek, x.etki, x.n);
    return POWER + '#aktar=' + encodeURIComponent(JSON.stringify({ v: 1, test: x.test, tur, g, kaynak })); }
  function diyalog(o, it) { const def = AN[o.aid], kaynak = 'Acadex Stat · ' + def.title, ayni = it[0].ayni;
    const s = document.createElement('div'); s.className = 'scrim';
    s.innerHTML = `<div class="dlg" style="width:min(760px,100%)"><div class="dr-h"><h3>Güç analizi · Acadex Power</h3><button class="icon-btn x" aria-label="Kapat">✕</button></div><div class="dr-b">
      <div class="help">${ayni ? 'Bu kartın ayarları Acadex Power\'a aktarılır: dağılım ve güç eğrisi grafikleri, duyarlılık ve ölçüt analizleri, Word raporu ve tez yöntem bölümü orada.' : 'Seçtiğiniz satır Acadex Power\'da yeni sekmede açılır; değerler forma yazılır, siz kontrol edip ▶ Hesapla ile protokole eklersiniz. Adreste yalnız özet sayılar taşınır, veriniz cihazınızda kalır.'}</div>
      <table class="ot" style="margin-top:10px"><thead><tr><th>#</th><th>Sonuç</th><th>${ayni ? 'Aç' : 'Duyarlılık'}</th>${ayni ? '' : '<th>A priori (tekrar)</th>'}</tr></thead><tbody>${it.map((x, i) => `<tr><td>${i + 1}</td><td class="mono">${esc(x.et)}</td>${ayni ? `<td><button class="btn sm pri" data-gk="${i}" data-gt="${x.tur}">Acadex Power ↗</button></td>` : `<td><button class="btn sm" data-gk="${i}" data-gt="duyarlilik" title="Bu örneklemle saptanabilir en küçük etki">Saptanabilir en küçük etki ↗</button></td><td><button class="btn sm" data-gk="${i}" data-gt="apriori" title="Bulunan etkiyi yeniden sınamak için gereken örneklem"${Object.values(x.etki)[0] > 1e-6 ? '' : ' disabled'}>Gereken N ↗</button></td>`}</tr>`).join('')}</tbody></table>
      ${ayni ? '' : '<div class="help" style="margin-top:10px">Gözlenen etkiyle hesaplanan "post hoc güç" p değerinin bir dönüşümüdür ve raporlanması önerilmez (Hoenig ve Heisey, 2001). Bunun yerine bu örneklemin saptayabileceği en küçük etkiyi (duyarlılık) ya da bulunan etkiyi yeniden sınamak için gereken örneklemi (a priori) raporlayın. Örneklem etkileri yanlı olabileceğinden a priori hesapta literatürdeki etki büyüklüklerini de göz önüne alın.</div>'}</div>
      <div class="dr-f">${ayni ? '' : `<label style="margin-right:auto;display:flex;gap:6px;align-items:center;font-size:.82rem">α <select class="inp" data-ga style="width:auto">${[0.05, 0.01, 0.1].map((v) => `<option>${v}</option>`).join('')}</select> Güç <select class="inp" data-gh style="width:auto">${[0.8, 0.9, 0.95].map((v) => `<option>${v}</option>`).join('')}</select></label>`}<button class="btn sm" data-c>Kapat</button></div></div>`;
    document.body.appendChild(s); const kapa = () => { s.remove(); document.removeEventListener('keydown', k); }, k = (e) => { if (e.key === 'Escape') kapa(); }; document.addEventListener('keydown', k);
    s.querySelector('.x').onclick = kapa; s.querySelector('[data-c]').onclick = kapa; s.onclick = (e) => { if (e.target === s) kapa(); };
    s.querySelectorAll('[data-gk]').forEach((b) => (b.onclick = () => { const x = it[+b.dataset.gk], a = s.querySelector('[data-ga]'), hh = s.querySelector('[data-gh]'); window.open(adres(x, b.dataset.gt, a ? +a.value : x.ek.alfa, hh ? +hh.value : x.ek.hedef, kaynak), '_blank', 'noopener'); })); }
  function ekle(o, el) { const it = o && o.blocks && harita.get(o.blocks); if (!it || !it.length) return; const acts = el.querySelector('.card-h .acts'); if (!acts || acts.querySelector('[data-a="guc"]')) return;
    const b = document.createElement('button'); b.dataset.a = 'guc'; b.title = 'Bu sonuçtan güç analizi (Acadex Power)'; b.innerHTML = '⚡ <span class="t">Güç</span>'; acts.insertBefore(b, acts.querySelector('[data-a="copy"]'));
    b.onclick = (e) => { e.stopPropagation(); diyalog(o, it); }; }
  const b0 = EK.bagla; EK.bagla = function (o, el) { const r = b0.apply(this, arguments); try { ekle(o, el); } catch (e) { /* köprü hatası kartı bozmaz */ } return r; };
  return { YAKALA, ogeler, adres, harita, POWER };
})();
