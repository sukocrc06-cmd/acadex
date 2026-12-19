/* ==========================================================================
   Acadex PLS · sonuç kartları (pls-cikti.js), Faz 1 · 19.12.2026
   Kartlar SmartPLS raporunun bölümlerine karşılık gelir ama Acadex düzeninde ve Türkçe:
   özet · yol katsayıları · R² · dış yükler/ağırlıklar · eşdoğrusallık (VIF) · yapı korelasyonları · çapraz yükler · yapı puanları · hesap izi.
   Bütün sayılar motorun (PLSM) sonucudur; bu dosya hesap yapmaz, yalnız biçimler ve yol gösterir (eşikler kural değil, ölçüt).
   ========================================================================== */
const PC = (() => {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n3 = (v) => (v === null || v === undefined || !isFinite(v) ? '' : v.toFixed(3));
  const tablo = (baslik, bas, satirlar, not) => satirlar.length ? `<div>${baslik ? `<div class="blk-title">${esc(baslik)}</div>` : ''}<div class="tkay"><table class="ot"><thead><tr>${bas.map((b, i) => `<th${i === 0 ? ' style="text-align:left"' : ''}>${b}</th>`).join('')}</tr></thead><tbody>${satirlar.join('')}</tbody></table></div>${not ? `<div class="fn">${not}</div>` : ''}</div>` : '';
  const tr = (h, ...c) => `<tr><td class="rh">${h}</td>${c.map((x) => (typeof x === 'object' && x ? `<td class="${x.c || ''}">${x.v}</td>` : `<td>${x ?? ''}</td>`)).join('')}</tr>`;
  const SEMA = { path: 'Yol (path)', centroid: 'Merkezsel (centroid)', factor: 'Faktör (factorial)' };

  function kartlar(s) { const r = s.r, eks = Array.isArray(r.eksikSay) ? r.eksikSay.reduce((a, b) => a + b, 0) : r.eksikSay || 0, K = [], J = r.yapilar.length, icsel = r.yapilar.filter((_, j) => r.r2[j] !== null);
    /* özet */
    K.push({ id: 'ozet', baslik: 'Model özeti', tag: 'PLS-SEM', govde: `<div class="ot-metin">${!r.yakinsadi ? `<div class="note bad">Algoritma ${r.maxIter} yinelemede yakınsamadı (son ağırlık farkı ${r.sonFark.toExponential(2)}). Sonuçlar güvenilir değildir: azami yineleme sayısını artırın, modeli ve veriyi denetleyin.</div>` : ''}${tablo('', ['', 'Değer'], [
      tr('Gözlem sayısı (N)', r.N + (r.n0 !== r.N ? ` <span style="color:var(--faint)">(${r.n0 - r.N} satır çıkarıldı)</span>` : '')),
      tr('Yapı sayısı', `${J} (${r.modlar.filter((m) => m === 'A').length} yansıtıcı, ${r.modlar.filter((m) => m === 'B').length} biçimlendirici)`),
      tr('Gösterge sayısı', r.gostergeler.length), tr('Yapısal yol sayısı', r.yollar.length),
      tr('İç ağırlıklandırma şeması', SEMA[r.sema] || r.sema), tr('Durdurma ölçütü', `10<sup>${Math.round(Math.log10(r.olcut))}</sup>`), tr('Azami yineleme', r.maxIter),
      tr('Yineleme', `${r.iter} ${r.yakinsadi ? '<span style="color:var(--ok)">· yakınsadı</span>' : '<span style="color:var(--bad)">· yakınsamadı</span>'}`),
      tr('Eksik veri', eks ? (r.eksikYontem === 'liste' ? `Liste boyu silme (${eks} eksik değer)` : `Ortalama ile değiştirme (${eks} eksik değer)`) : 'Yok'),
      tr('Göstergeler', 'Standartlaştırıldı (ortalama 0, varyans 1; N − 1)')]) }</div>` });
    /* yol katsayıları */
    if (r.yollar.length) { const hedef = r.yapilar.filter((_, j) => r.r2[j] !== null), kaynak = r.yapilar.filter((a) => r.yollar.some((y) => y.k === a));
      K.push({ id: 'yol', baslik: 'Yol katsayıları', tag: 'β', govde: tablo('Liste', ['Yol', 'β', 'VIF (iç)'], r.yollar.map((y) => tr(`${esc(y.k)} → ${esc(y.h)}`, n3(y.b), { v: n3(y.vif), c: y.vif > 5 ? 'lb' : '' })), 'Standartlaştırılmış yol katsayıları (yapı puanları üzerinde en küçük kareler). Anlamlılık (t, p, güven aralığı) bootstrap ister: Faz 2\'de eklenir.') +
        tablo('Matris (satır → sütun)', ['', ...hedef.map(esc)], kaynak.map((a) => tr(esc(a), ...hedef.map((b) => { const y = r.yollar.find((q) => q.k === a && q.h === b); return y ? n3(y.b) : ''; })))) }); }
    /* R² */
    if (icsel.length) K.push({ id: 'r2', baslik: 'Açıklanan varyans', tag: 'R²', govde: tablo('', ['Yapı', 'R²', 'Düzeltilmiş R²'], icsel.map((a) => { const j = r.yapilar.indexOf(a); return tr(esc(a), n3(r.r2[j]), n3(r.r2d[j])); }), 'Yol gösterici ölçüt (Hair ve ark., 2019): .75 yüksek, .50 orta, .25 zayıf. Alana göre değişir; tek başına karar ölçütü değildir.') });
    /* dış model */
    K.push({ id: 'dis', baslik: 'Ölçüm modeli: dış yükler ve ağırlıklar', tag: 'λ · w', govde: tablo('', ['Gösterge → Yapı', 'Mod', 'Dış yük', 'Dış ağırlık', 'VIF (dış)'], r.satir.map((x) => tr(`${esc(x.gosterge)} → ${esc(x.yapi)}`, x.mod === 'B' ? 'biçimlendirici' : 'yansıtıcı', { v: n3(x.yuk), c: x.mod === 'A' && Math.abs(x.yuk) < 0.708 ? 'lb' : '' }, n3(x.agirlik), { v: n3(x.vif), c: x.vif > 5 ? 'lb' : '' })), 'Yansıtıcı göstergede yük ≥ .708 önerilir (göstergenin varyansının yarısından çoğu yapıdan gelir); .40–.70 arası göstergeyi silmeden önce güvenirlik ve geçerliğe etkisine bakın. Biçimlendiricide ağırlık ve VIF yorumlanır; VIF > 5 (sıkı ölçüt 3) eşdoğrusallığa işaret eder. Turuncu = ölçütün dışında.') });
    /* VIF */
    const icVif = r.yollar.filter((y) => y.vif !== null);
    K.push({ id: 'vif', baslik: 'Eşdoğrusallık (VIF)', tag: 'VIF', govde: tablo('İç model', ['Yordayıcı → Hedef', 'VIF'], icVif.map((y) => tr(`${esc(y.k)} → ${esc(y.h)}`, { v: n3(y.vif), c: y.vif > 5 ? 'lb' : '' }))) + tablo('Dış model', ['Gösterge', 'VIF'], r.satir.map((x) => tr(`${esc(x.gosterge)} (${esc(x.yapi)})`, { v: n3(x.vif), c: x.vif > 5 ? 'lb' : '' })), 'VIF = 1 / (1 − R²ⱼ). Dış VIF aynı bloktaki öteki göstergelere göre hesaplanır. VIF > 5 ciddi, 3–5 olası eşdoğrusallık.') });
    /* korelasyonlar */
    K.push({ id: 'kor', baslik: 'Yapı korelasyonları', tag: 'r', govde: tablo('', ['', ...r.yapilar.map(esc)], r.yapilar.map((a, i) => tr(esc(a), ...r.yapilar.map((_, j) => (j <= i ? n3(r.Ry[i][j]) : '')))), 'Yapı puanları arasındaki Pearson korelasyonları. Fornell-Larcker ve HTMT ayırt edici geçerlik ölçütleri Faz 2\'de eklenir.') });
    /* çapraz yükler */
    K.push({ id: 'capraz', baslik: 'Çapraz yükler', tag: 'cross', govde: tablo('', ['Gösterge', ...r.yapilar.map(esc)], r.gostergeler.map((g, i) => tr(esc(g), ...r.yapilar.map((_, j) => { const kendi = r.blok[j].includes(g); return { v: n3(r.capraz[i][j]), c: kendi ? 'sig' : '' }; }))), 'Her gösterge kendi yapısında (vurgulu) en yüksek yükü almalıdır.') });
    /* puanlar */
    K.push({ id: 'puan', baslik: 'Yapı puanları', tag: 'skor', govde: `${tablo('İlk 10 gözlem', ['#', ...r.yapilar.map(esc)], Array.from({ length: Math.min(10, r.N) }, (_, i) => tr(r.satirIx[i] + 1, ...r.puan.map((c) => n3(c[i])))), 'Standartlaştırılmış yapı puanları (ortalama 0, varyans 1). Hepsini CSV olarak indirebilir ya da veriye yeni değişken olarak ekleyebilirsiniz.')}<div class="btnrow"><button class="btn sm" data-puan-csv>CSV indir</button><button class="btn sm" data-puan-ekle>Veriye ekle</button></div>` });
    /* hesap izi */
    K.push({ id: 'iz', baslik: 'Hesap izi', tag: 'yeniden üretilebilirlik', govde: tablo('', ['', ''], [tr('Motor', esc(r.surum)), tr('Veri', esc(s.veriAd || '')), tr('Hesap süresi', r.ms + ' ms'), tr('Tarih', esc(s.zaman.toLocaleString('tr-TR'))), tr('Algoritma', 'Lohmöller (1989) PLS yol modeli: ağırlıklar başlangıçta 1, puanlar birim varyansa ölçeklenir; Mod A w = cov(x, iç vekil), Mod B w = (XᵀX)⁻¹Xᵀ·iç vekil; durma: ardışık ağırlıkların en büyük mutlak farkı < ölçüt.'), tr('Doğrulama', 'seminr 2.x (SmartPLS ile karşılaştırmalı doğrulanmış R paketi) test verilerinde yol, ağırlık ve puanlar 10⁻⁹ içinde aynı (tests/analiz-pls.js).')], 'Bu ayarlar ve aynı veriyle sonuç birebir yeniden üretilir (rastgelelik yok).') });
    return K; }
  return { kartlar, n3, tablo, tr, esc };
})();
