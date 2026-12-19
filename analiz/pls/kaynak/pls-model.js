/* ==========================================================================
   Acadex PLS · model gösterimi (pls-model.js), Faz 1–3 · 19.12.2026
   Model IR tek kaynaktır; tuval, sözdizimi, denetim ve motor buradan beslenir.
   IR = { yapilar: [{ id, ad, x, y, mod: 'A' | 'B', gostergeler: [veri sütun adı], yon: 'oto' | 'sol' | 'sag' | 'ust' | 'alt' }],
          yollar: [{ id, k, h }],                       // k → h, yapı kimlikleri
          ayar: { sema: 'path' | 'centroid' | 'factor', durdur: 7 (10⁻⁷), maxIter: 300, eksik: 'ortalama' | 'liste' }, baslik: null }
   Mod A = yansıtıcı (reflective; SmartPLS ve seminr'de "mode A"), Mod B = biçimlendirici (formative; "mode B").
   Sözdizimi (lavaan/seminr esinli, Acadex'e özgü):
     KK =~ KK1 + KK2 + KK3        yansıtıcı yapı (Mod A)
     SE <~ SE1 + SE2 + SE3        biçimlendirici yapı (Mod B)
     AK ~ SE + KK                 yapısal yollar (AK'ye gelen)
     # açıklama satırı
   Faz 3: Y ~ X + M + X:M (düzenleyici etki; X:X karesel), H =~ A + B (A, B yapı adıysa üst düzey yapı),
     @etkilesim X:M carpim|dik|iki, @ust H yinelenen|iki (yöntem yönergeleri)
   ========================================================================== */
const PM = (() => {
  'use strict';
  const bos = () => ({ yapilar: [], yollar: [], ayar: { sema: 'path', durdur: 7, maxIter: 300, eksik: 'ortalama', algoritma: 'pls', agirlik: null }, baslik: null });
  let say = 0; const yeniId = (on, ir) => { const var_ = new Set([...ir.yapilar.map((y) => y.id), ...ir.yollar.map((y) => y.id)]); let id; do { id = on + (++say).toString(36); } while (var_.has(id)); return id; };
  const yapi = (ir, id) => ir.yapilar.find((y) => y.id === id) || null;
  const adla = (ir, ad) => ir.yapilar.find((y) => y.ad === ad) || null;
  const AD_RE = /^[\p{L}_][\p{L}\p{N}_.]*$/u;
  function yapiEkle(ir, ad, x, y, mod = 'A') { if (adla(ir, ad)) throw new Error(`"${ad}" adlı yapı zaten var.`); const n = { id: yeniId('y', ir), ad, x, y, mod, gostergeler: [], yon: 'oto' }; ir.yapilar.push(n); return n; }
  function yolEkle(ir, k, h) { if (k === h) throw new Error('Bir yapı kendine yol veremez.'); if (ir.yollar.some((p) => p.k === k && p.h === h)) throw new Error('Bu yol zaten var.'); if (ir.yollar.some((p) => p.k === h && p.h === k)) throw new Error('Ters yönde yol var; PLS yol modeli özyinelemeli olmalıdır (karşılıklı yol yok).'); const p = { id: yeniId('p', ir), k, h }; ir.yollar.push(p); return p; }
  function sil(ir, id) { ir.yapilar = ir.yapilar.filter((y) => y.id !== id && !(y.tur === 'etkilesim' && (y.xId === id || y.mId === id))); ir.yapilar.forEach((y) => { if (y.tur === 'ust') y.altlar = y.altlar.filter((a) => a !== id); }); const var_ = new Set(ir.yapilar.map((y) => y.id)); ir.yollar = ir.yollar.filter((p) => p.id !== id && var_.has(p.k) && var_.has(p.h)); }
  /* Faz 3: düzenleyici etki (etkileşim) ve üst düzey yapı. Etkileşim: x, m yapı kimlikleri; x === m karesel (doğrusal olmayan) etki.
     yontem: etkileşimde 'iki' (iki aşamalı, SmartPLS 4 varsayılanı) | 'carpim' (çarpım göstergesi) | 'dik' (dik); üst yapıda 'iki' | 'yinelenen'. */
  function etkilesimEkle(ir, xId, mId, hId, yontem = 'iki') { const X = yapi(ir, xId), M = yapi(ir, mId), Hd = yapi(ir, hId); if (!X || !M || !Hd) throw new Error('Yapı bulunamadı.'); if ([X, M].some((y) => y.tur === 'etkilesim')) throw new Error('Etkileşimin etkileşimi desteklenmiyor.'); if (hId === xId || hId === mId) throw new Error('Hedef yapı, bağımsız ya da düzenleyici yapıyla aynı olamaz.');
    const ad = xId === mId ? `${X.ad}²` : `${X.ad}×${M.ad}`; if (ir.yapilar.some((y) => y.tur === 'etkilesim' && ((y.x === xId && y.m === mId) || (y.x === mId && y.m === xId)) && ir.yollar.some((p) => p.k === y.id && p.h === hId))) throw new Error('Bu etkileşim bu hedefte zaten var.');
    let e = ir.yapilar.find((y) => y.tur === 'etkilesim' && y.x === xId && y.m === mId); if (!e) { e = { id: yeniId('y', ir), ad: adla(ir, ad) ? ad + '_' + ir.yapilar.length : ad, x: X.x + 30, y: X.y + 150, mod: 'A', gostergeler: [], yon: 'oto', tur: 'etkilesim', xId, mId, yontem }; e.x = (X.x + Hd.x) / 2; e.y = Math.max(X.y, M.y, Hd.y) + 150; ir.yapilar.push(e); }
    for (const k of [xId, mId, e.id]) if (!ir.yollar.some((p) => p.k === k && p.h === hId)) ir.yollar.push({ id: yeniId('p', ir), k, h: hId }); return e; }
  function ustEkle(ir, ad, altIds, mod = 'A', yontem = 'iki') { if (altIds.length < 2) throw new Error('Üst düzey yapı en az iki alt yapı ister.'); if (adla(ir, ad)) throw new Error(`"${ad}" adlı yapı zaten var.`); const al = altIds.map((i) => yapi(ir, i)); if (al.some((y) => !y || y.tur)) throw new Error('Alt yapılar sıradan (gösterge ölçümlü) yapılar olmalı.');
    const u = { id: yeniId('y', ir), ad, x: Math.max(...al.map((y) => y.x)) + 260, y: al.reduce((s, y) => s + y.y, 0) / al.length, mod, gostergeler: [], yon: 'oto', tur: 'ust', altlar: altIds.slice(), yontem }; ir.yapilar.push(u); return u; }
  const ozel = (y) => y.tur === 'etkilesim' || y.tur === 'ust';
  function gostergeEkle(ir, id, g) { const y0 = yapi(ir, id); if (y0 && ozel(y0)) return false; const y = yapi(ir, id); if (!y) return false; if (y.gostergeler.includes(g)) return false; y.gostergeler.push(g); return true; }
  const icsel = (ir, id) => ir.yollar.some((p) => p.h === id);
  const dissal = (ir, id) => !icsel(ir, id);
  /* göstergeler hangi yöne dizilir: oto → dışsal solda, içsel sağda; hem öncül hem ardıl olan içsel üstte/altta değil sağda */
  function yonu(ir, y) { if (y.yon && y.yon !== 'oto') return y.yon; if (dissal(ir, y.id)) return 'sol'; if (!ir.yollar.some((p) => p.k === y.id)) return 'sag';
    const ort = ir.yapilar.reduce((s, q) => s + q.y, 0) / (ir.yapilar.length || 1); return y.y > ort + 1 ? 'alt' : 'ust'; }

  /* ---------- denetim ---------- */
  function dongu(ir) { const adj = new Map(ir.yapilar.map((y) => [y.id, []])); ir.yollar.forEach((p) => adj.get(p.k) && adj.get(p.k).push(p.h)); const renk = new Map(); let bulunan = null;
    const dfs = (u, yol) => { renk.set(u, 1); for (const v of adj.get(u) || []) { if (renk.get(v) === 1) { bulunan = [...yol, u, v]; return true; } if (!renk.get(v) && dfs(v, [...yol, u])) return true; } renk.set(u, 2); return false; };
    for (const y of ir.yapilar) if (!renk.get(y.id) && dfs(y.id, [])) break; return bulunan; }
  function denetle(ir, veri) { const out = [], ekle = (duzey, metin, id) => out.push({ duzey, metin, id });
    if (!ir.yapilar.length) return out;
    const vAd = veri ? new Map(veri.vars.map((v) => [v.name, v])) : null, kullan = new Map();
    const altKume = new Set(ir.yapilar.filter((y) => y.tur === 'ust').flatMap((y) => y.altlar));
    for (const y of ir.yapilar.filter(ozel)) { if (y.tur === 'etkilesim') { if (!yapi(ir, y.xId) || !yapi(ir, y.mId)) ekle('hata', `${y.ad}: bağımsız ya da düzenleyici yapı silinmiş.`, y.id); if (!ir.yollar.some((p) => p.k === y.id)) ekle('hata', `${y.ad}: etkileşim teriminin bir hedefe yolu yok.`, y.id); else ir.yollar.filter((p) => p.k === y.id).forEach((p) => { for (const k of [y.xId, y.mId]) if (!ir.yollar.some((q) => q.k === k && q.h === p.h)) ekle('uyari', `${y.ad}: ${(yapi(ir, k) || {}).ad} → ${(yapi(ir, p.h) || {}).ad} ana etkisi yok; etkileşim yorumu için ana etkiler modelde olmalı.`, y.id); }); }
      else { if (y.altlar.length < 2) ekle('hata', `${y.ad}: üst düzey yapı en az iki alt yapı ister.`, y.id); if (!ir.yollar.some((p) => p.k === y.id || p.h === y.id)) ekle('uyari', `${y.ad}: üst düzey yapının yapısal yolu yok.`, y.id); } }
    for (const y of ir.yapilar.filter((q) => !ozel(q))) { if (!AD_RE.test(y.ad)) ekle('hata', `"${y.ad}": yapı adı harfle başlamalı, boşluk içermemeli.`, y.id);
      if (!y.gostergeler.length) ekle('hata', `${y.ad}: göstergesi yok. Soldaki listeden bir değişkeni yapının üstüne sürükleyin.`, y.id);
      if (y.mod === 'B' && y.gostergeler.length === 1) ekle('bilgi', `${y.ad}: tek göstergeli yapıda yansıtıcı/biçimlendirici ayrımı sonucu değiştirmez (ağırlık = yük = 1).`, y.id);
      for (const g of y.gostergeler) { kullan.set(g, [...(kullan.get(g) || []), y.ad]); if (vAd) { const v = vAd.get(g); if (!v) ekle('hata', `${y.ad}: "${g}" göstergesi açık veride yok.`, y.id); else if (v.type !== 'numeric') ekle('hata', `${y.ad}: "${g}" sayısal değil.`, y.id); } }
      if (!altKume.has(y.id) && !ir.yollar.some((p) => p.k === y.id || p.h === y.id) && ir.yapilar.length > 1) ekle('uyari', `${y.ad}: yapısal modele bağlı değil (yolu yok). Yol şemasında iç vekili kendisidir; sonuçları yorumlarken dikkat.`, y.id); }
    for (const [g, ys] of kullan) if (ys.length > 1) ekle('uyari', `"${g}" birden çok yapıda gösterge (${ys.join(', ')}). Bu yalnız üst düzey yapılarda (yinelenen gösterge yaklaşımı) bilinçli olarak yapılır.`);
    const d = dongu(ir); if (d) ekle('hata', `Döngü var (${d.map((id) => (yapi(ir, id) || {}).ad).join(' → ')}). PLS yol modeli özyinelemeli olmalıdır.`);
    if (ir.yapilar.length && !ir.yollar.length) ekle('uyari', 'Henüz yapısal yol yok: yalnız ölçüm modeli kestirilir (R² ve yol katsayısı olmaz).');
    return out; }

  /* ---------- motora giden model ---------- */
  function derle(ir) { const ad = (id) => (yapi(ir, id) || {}).ad; return { yapilar: ir.yapilar.map((y) => (y.tur === 'etkilesim' ? { ad: y.ad, tur: 'etkilesim', x: ad(y.xId), m: ad(y.mId), yontem: y.yontem || 'iki', gostergeler: [] } : y.tur === 'ust' ? { ad: y.ad, tur: 'ust', altlar: y.altlar.map(ad), mod: y.mod === 'B' ? 'B' : 'A', yontem: y.yontem || 'iki', gostergeler: [] } : { ad: y.ad, mod: y.mod === 'B' ? 'B' : 'A', gostergeler: y.gostergeler.slice() })), yollar: ir.yollar.map((p) => [ad(p.k), ad(p.h)]) }; }

  /* ---------- sözdizimi ---------- */
  function sozdizimi(ir) { const s = [], ad = (id) => (yapi(ir, id) || {}).ad, ea = (y) => `${ad(y.xId)}:${ad(y.mId)}`;
    for (const y of ir.yapilar.filter((q) => !ozel(q))) s.push(`${y.ad} ${y.mod === 'B' ? '<~' : '=~'} ${y.gostergeler.join(' + ') || '# gösterge yok'}`);
    for (const y of ir.yapilar.filter((q) => q.tur === 'ust')) s.push(`${y.ad} ${y.mod === 'B' ? '<~' : '=~'} ${y.altlar.map(ad).join(' + ')}`);
    const hedefler = [...new Set(ir.yollar.map((p) => p.h))]; if (hedefler.length) s.push('');
    for (const h of hedefler) s.push(`${ad(h)} ~ ${ir.yollar.filter((p) => p.h === h).map((p) => { const y = yapi(ir, p.k); return y.tur === 'etkilesim' ? ea(y) : y.ad; }).join(' + ')}`);
    const yon = [...ir.yapilar.filter((y) => y.tur === 'etkilesim' && (y.yontem || 'iki') !== 'iki').map((y) => `@etkilesim ${ea(y)} ${y.yontem}`), ...ir.yapilar.filter((y) => y.tur === 'ust' && y.yontem === 'yinelenen').map((y) => `@ust ${y.ad} yinelenen`)];
    if (yon.length) s.push('', ...yon); return s.join('\n'); }

  function sozdizimiOku(metin, veriAdlari) { const ir = bos(), sat = String(metin).replace(/\r/g, '').split('\n').map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean), olc = [], yollar = [], yon = { etk: {}, ust: {} };
    sat.forEach((l, i) => { const d = l.match(/^@(etkilesim|ust)\s+(\S+)\s+(\S+)$/u); if (d) { const v = d[3]; if (d[1] === 'etkilesim' && !['iki', 'carpim', 'dik'].includes(v)) throw new Error(`Satır ${i + 1}: etkileşim yöntemi iki, carpim ya da dik olmalı.`); if (d[1] === 'ust' && !['iki', 'yinelenen'].includes(v)) throw new Error(`Satır ${i + 1}: üst yapı yöntemi iki ya da yinelenen olmalı.`); yon[d[1] === 'etkilesim' ? 'etk' : 'ust'][d[2]] = v; return; }
      const m = l.match(/^([\p{L}_][\p{L}\p{N}_.]*)\s*(=~|<~|~)\s*(.+)$/u); if (!m) throw new Error(`Satır ${i + 1} anlaşılmadı: "${l}"`); const [, ad, op, sag] = m, ogeler = sag.split('+').map((x) => x.trim()).filter(Boolean);
      for (const o of ogeler) { const ok = op === '~' ? /^[\p{L}_][\p{L}\p{N}_.]*(:[\p{L}_][\p{L}\p{N}_.]*)?$/u.test(o) : AD_RE.test(o); if (!ok) throw new Error(`Satır ${i + 1}: "${o}" geçerli bir ad değil.`); }
      if (op === '~') ogeler.forEach((k) => yollar.push([k, ad, i + 1])); else olc.push({ ad, mod: op === '<~' ? 'B' : 'A', ogeler, sat: i + 1 }); });
    const tanimli = new Set(olc.map((o) => o.ad)), adlar = new Map();
    for (const o of olc) { if (adlar.has(o.ad)) { const y = adlar.get(o.ad); if (y.mod !== o.mod) throw new Error(`Satır ${o.sat}: ${o.ad} hem =~ hem <~ ile tanımlanmış.`); } const ust = o.ogeler.every((g) => tanimli.has(g) && g !== o.ad);
      if (ust) { continue; } let y = adlar.get(o.ad); if (!y) { y = yapiEkle(ir, o.ad, 0, 0, o.mod); adlar.set(o.ad, y); } for (const g of o.ogeler) { if (veriAdlari && !veriAdlari.includes(g)) throw new Error(`Satır ${o.sat}: "${g}" veride yok.`); gostergeEkle(ir, y.id, g); } }
    for (const o of olc.filter((q) => q.ogeler.every((g) => tanimli.has(g) && g !== q.ad))) { const al = o.ogeler.map((g) => adlar.get(g)); if (al.some((y) => !y)) throw new Error(`Satır ${o.sat}: üst düzey yapının alt yapıları gösterge ölçümlü olmalı.`); const u = ustEkle(ir, o.ad, al.map((y) => y.id), o.mod, yon.ust[o.ad] || 'iki'); adlar.set(o.ad, u); }
    for (const [k, h, n] of yollar) { const b = adlar.get(h); if (!b) throw new Error(`Satır ${n}: "${h}" yapısı tanımlı değil.`); if (k.includes(':')) { const [xa, ma] = k.split(':'), X = adlar.get(xa), M = adlar.get(ma); if (!X || !M) throw new Error(`Satır ${n}: etkileşimdeki "${!X ? xa : ma}" yapısı tanımlı değil.`); const e = etkilesimEkle(ir, X.id, M.id, b.id, yon.etk[k] || 'iki'); ir.yollar = ir.yollar.filter((p) => !(p.h === b.id && (p.k === X.id || p.k === M.id) && !yollar.some(([kk, hh]) => hh === h && kk === (p.k === X.id ? xa : ma)))); void e; continue; }
      const a = adlar.get(k); if (!a) throw new Error(`"${k}" yapısı tanımlı değil (önce "${k} =~ …" ya da "${k} <~ …" satırı gerekir).`); if (!ir.yollar.some((p) => p.k === a.id && p.h === b.id)) yolEkle(ir, a.id, b.id); }
    yerlesim(ir); return ir; }

  /* ---------- otomatik yerleşim: katmanlar (en uzun yol derinliği) soldan sağa ---------- */
  function yerlesim(ir) { const derin = new Map(), on = (id) => ir.yollar.filter((p) => p.h === id).map((p) => p.k);
    const d = (id, z = 0) => { if (z > 60) return 0; if (derin.has(id)) return derin.get(id); const o = on(id); const v = o.length ? 1 + Math.max(...o.map((x) => d(x, z + 1))) : 0; derin.set(id, v); return v; };
    ir.yapilar.forEach((y) => d(y.id)); const kat = new Map(); ir.yapilar.forEach((y) => { const k = derin.get(y.id); if (!kat.has(k)) kat.set(k, []); kat.get(k).push(y); });
    /* katman atlayan yol varsa tek yapılı katmanlar zikzak dizilir: atlayan yol aradaki yapının üstünden geçmez */
    const atlar = ir.yollar.some((p) => derin.get(p.h) - derin.get(p.k) > 1);
    const sira = [...kat.keys()].sort((a, b) => a - b); let tek = 0;
    for (const k of sira) { const ys = kat.get(k);
      /* katman içi sıra: öncüllerin ortalama yüksekliği (çaprazlamayı azaltır) */
      ys.sort((a, b) => { const m = (y) => { const o = on(y.id).map((x) => ir.yapilar.find((q) => q.id === x)); return o.length ? o.reduce((s, q) => s + q.y, 0) / o.length : 0; }; return m(a) - m(b); });
      if (ys.length === 1 && atlar) { ys[0].x = k * 300; ys[0].y = tek++ % 2 ? 130 : -130; continue; }
      ys.forEach((y, i) => { y.x = k * 300; y.y = (i - (ys.length - 1) / 2) * 230; }); }
    /* alt yapılar üst yapının solunda, etkileşim terimleri hedefinin altında */
    for (const u of ir.yapilar.filter((y) => y.tur === 'ust')) { const al = u.altlar.map((i) => yapi(ir, i)).filter(Boolean); al.forEach((y, i) => { y.x = u.x - 280; y.y = u.y + (i - (al.length - 1) / 2) * 190; }); }
    for (const e of ir.yapilar.filter((y) => y.tur === 'etkilesim')) { const p = ir.yollar.find((q) => q.k === e.id), H = p && yapi(ir, p.h), X = yapi(ir, e.xId); if (H && X) { e.x = (X.x + H.x) / 2; e.y = Math.max(X.y, H.y) + 190; } } }

  return { bos, yapi, adla, yapiEkle, yolEkle, etkilesimEkle, ustEkle, ozel, sil, gostergeEkle, icsel, dissal, yonu, denetle, derle, sozdizimi, sozdizimiOku, yerlesim, dongu, AD_RE };
})();
if (typeof module !== 'undefined') module.exports = PM;
