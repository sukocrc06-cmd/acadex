/* ==========================================================================
   Acadex PLS · model gösterimi (pls-model.js), Faz 1 · 19.12.2026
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
   ========================================================================== */
const PM = (() => {
  'use strict';
  const bos = () => ({ yapilar: [], yollar: [], ayar: { sema: 'path', durdur: 7, maxIter: 300, eksik: 'ortalama' }, baslik: null });
  let say = 0; const yeniId = (on, ir) => { const var_ = new Set([...ir.yapilar.map((y) => y.id), ...ir.yollar.map((y) => y.id)]); let id; do { id = on + (++say).toString(36); } while (var_.has(id)); return id; };
  const yapi = (ir, id) => ir.yapilar.find((y) => y.id === id) || null;
  const adla = (ir, ad) => ir.yapilar.find((y) => y.ad === ad) || null;
  const AD_RE = /^[\p{L}_][\p{L}\p{N}_.]*$/u;
  function yapiEkle(ir, ad, x, y, mod = 'A') { if (adla(ir, ad)) throw new Error(`"${ad}" adlı yapı zaten var.`); const n = { id: yeniId('y', ir), ad, x, y, mod, gostergeler: [], yon: 'oto' }; ir.yapilar.push(n); return n; }
  function yolEkle(ir, k, h) { if (k === h) throw new Error('Bir yapı kendine yol veremez.'); if (ir.yollar.some((p) => p.k === k && p.h === h)) throw new Error('Bu yol zaten var.'); if (ir.yollar.some((p) => p.k === h && p.h === k)) throw new Error('Ters yönde yol var; PLS yol modeli özyinelemeli olmalıdır (karşılıklı yol yok).'); const p = { id: yeniId('p', ir), k, h }; ir.yollar.push(p); return p; }
  function sil(ir, id) { ir.yapilar = ir.yapilar.filter((y) => y.id !== id); ir.yollar = ir.yollar.filter((p) => p.id !== id && p.k !== id && p.h !== id); }
  function gostergeEkle(ir, id, g) { const y = yapi(ir, id); if (!y) return false; if (y.gostergeler.includes(g)) return false; y.gostergeler.push(g); return true; }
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
    for (const y of ir.yapilar) { if (!AD_RE.test(y.ad)) ekle('hata', `"${y.ad}": yapı adı harfle başlamalı, boşluk içermemeli.`, y.id);
      if (!y.gostergeler.length) ekle('hata', `${y.ad}: göstergesi yok. Soldaki listeden bir değişkeni yapının üstüne sürükleyin.`, y.id);
      if (y.mod === 'B' && y.gostergeler.length === 1) ekle('bilgi', `${y.ad}: tek göstergeli yapıda yansıtıcı/biçimlendirici ayrımı sonucu değiştirmez (ağırlık = yük = 1).`, y.id);
      for (const g of y.gostergeler) { kullan.set(g, [...(kullan.get(g) || []), y.ad]); if (vAd) { const v = vAd.get(g); if (!v) ekle('hata', `${y.ad}: "${g}" göstergesi açık veride yok.`, y.id); else if (v.type !== 'numeric') ekle('hata', `${y.ad}: "${g}" sayısal değil.`, y.id); } }
      if (!ir.yollar.some((p) => p.k === y.id || p.h === y.id) && ir.yapilar.length > 1) ekle('uyari', `${y.ad}: yapısal modele bağlı değil (yolu yok). Yol şemasında iç vekili kendisidir; sonuçları yorumlarken dikkat.`, y.id); }
    for (const [g, ys] of kullan) if (ys.length > 1) ekle('uyari', `"${g}" birden çok yapıda gösterge (${ys.join(', ')}). Bu yalnız üst düzey yapılarda (yinelenen gösterge yaklaşımı) bilinçli olarak yapılır.`);
    const d = dongu(ir); if (d) ekle('hata', `Döngü var (${d.map((id) => (yapi(ir, id) || {}).ad).join(' → ')}). PLS yol modeli özyinelemeli olmalıdır.`);
    if (ir.yapilar.length && !ir.yollar.length) ekle('uyari', 'Henüz yapısal yol yok: yalnız ölçüm modeli kestirilir (R² ve yol katsayısı olmaz).');
    return out; }

  /* ---------- motora giden model ---------- */
  function derle(ir) { return { yapilar: ir.yapilar.map((y) => ({ ad: y.ad, mod: y.mod === 'B' ? 'B' : 'A', gostergeler: y.gostergeler.slice() })), yollar: ir.yollar.map((p) => [yapi(ir, p.k).ad, yapi(ir, p.h).ad]) }; }

  /* ---------- sözdizimi ---------- */
  function sozdizimi(ir) { const s = [];
    for (const y of ir.yapilar) s.push(`${y.ad} ${y.mod === 'B' ? '<~' : '=~'} ${y.gostergeler.join(' + ') || '# gösterge yok'}`);
    const hedefler = [...new Set(ir.yollar.map((p) => p.h))]; if (hedefler.length) s.push('');
    for (const h of hedefler) s.push(`${yapi(ir, h).ad} ~ ${ir.yollar.filter((p) => p.h === h).map((p) => yapi(ir, p.k).ad).join(' + ')}`);
    return s.join('\n'); }
  function sozdizimiOku(metin, veriAdlari) { const ir = bos(), sat = String(metin).replace(/\r/g, '').split('\n').map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean), yollar = [];
    sat.forEach((l, i) => { const m = l.match(/^([\p{L}_][\p{L}\p{N}_.]*)\s*(=~|<~|~)\s*(.+)$/u); if (!m) throw new Error(`Satır ${i + 1} anlaşılmadı: "${l}"`); const [, ad, op, sag] = m, ogeler = sag.split('+').map((x) => x.trim()).filter(Boolean);
      for (const o of ogeler) if (!AD_RE.test(o)) throw new Error(`Satır ${i + 1}: "${o}" geçerli bir ad değil (çarpım, sabit ve etiket bu sürümde yok).`);
      if (op === '~') { ogeler.forEach((k) => yollar.push([k, ad])); return; }
      let y = adla(ir, ad); if (!y) y = yapiEkle(ir, ad, 0, 0, op === '<~' ? 'B' : 'A'); else if ((op === '<~' ? 'B' : 'A') !== y.mod && y.gostergeler.length) throw new Error(`Satır ${i + 1}: ${ad} hem =~ hem <~ ile tanımlanmış.`); else y.mod = op === '<~' ? 'B' : 'A';
      for (const g of ogeler) { if (veriAdlari && !veriAdlari.includes(g)) throw new Error(`Satır ${i + 1}: "${g}" veride yok.`); gostergeEkle(ir, y.id, g); } });
    for (const [k, h] of yollar) { const a = adla(ir, k), b = adla(ir, h); if (!a) throw new Error(`"${k}" yapısı tanımlı değil (önce "${k} =~ …" ya da "${k} <~ …" satırı gerekir).`); if (!b) throw new Error(`"${h}" yapısı tanımlı değil.`); yolEkle(ir, a.id, b.id); }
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
      ys.forEach((y, i) => { y.x = k * 300; y.y = (i - (ys.length - 1) / 2) * 230; }); } }

  return { bos, yapi, adla, yapiEkle, yolEkle, sil, gostergeEkle, icsel, dissal, yonu, denetle, derle, sozdizimi, sozdizimiOku, yerlesim, dongu, AD_RE };
})();
if (typeof module !== 'undefined') module.exports = PM;
