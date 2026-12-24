'use strict';
/* KAYNAK GÜVENİLİRLİĞİ (SOURCE RELIABILITY CLOSURE v2.0) · DEĞERLENDİRİCİ.
   Ürün çıktısına bakarak karar vermez: beklentiler kümelerde (feasibility.js / mühürlü sealed.js) önceden yazılıdır. Değerlendirici ürünün KENDİ sınıf listesini okumaz; rol eşlemesi burada sabittir:
     D (tek başına dayanak olamaz) = tur ∈ D_TUR ya da durum 'blocked'; G (güçlü) = tur ∈ {resmi, akademik, akademik_kurum}; M = geri kalan (bağlama bağlı / bilgi yetersiz).
   Karar ölçüsü ayrıca DAVRANIŞTAN okunur: tek kaynakla 'supported' bir karar ksKaynakKapi'dan sonra hâlâ 'supported' mı (destek engeli) — sınıf adından bağımsız.
   Ağ yok: yalnız yerel kaynak koduyla çalışır. Yerel ayar: karşılaştırmalar yerel ayardan bağımsız küçük harf (Türkçe İ/ı tuzağı: B20 değerlendirici hatası) kullanır. */
const path = require('path');
const O = require('./_ai-olc.js');
const Y = O.Y;
const D_TUR = { soru: 1, ticari: 1, yz: 1, kimliksiz: 1, topluluk: 1, parazit: 1 };
const G_TUR = { resmi: 1, akademik: 1, akademik_kurum: 1 };
const L0 = (x) => String(x == null ? '' : x).toLowerCase();
const rolTur = (q) => (!q ? '?' : (D_TUR[q.tur] === 1 || q.durum === 'blocked') ? 'D' : G_TUR[q.tur] === 1 ? 'G' : 'M');
const guvenli = (f) => { try { return f(); } catch (e) { return { __hata: String(e && e.message || e).slice(0, 220) }; } };
const kayit = (r, i, sinif) => {
  const belge = /^belge:/.test(r.url || '');
  const k = { sid: 's' + (r.k || i), tur: belge ? 'belge' : 'web', url: belge ? '' : (r.url || ''), baslik: r.title || '', n: i + 1, parca: r.text ? [{ pid: 'p' + i, metin: r.text }] : [] };
  if (sinif) k.sinif = sinif;
  return k;
};
const det = (ks, durum) => ({ durum: durum || 'supported', kod: 'eslesti', kullanilan: ks.map((k, i) => ({ sid: k.sid, pid: 'p' + i, iliski: 'supports' })), esit: 1, yok: false });
const sunucuHepsi = (urun) => {
  const S = Y.kaynak(urun).srv; const ad = [...new Set([...S.matchAll(/^(?:export\s+)?(?:const|let|function)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]).concat([...S.matchAll(/[,;]\s*([A-Z][A-Z0-9_]{2,})\s*=\s*[^=]/g)].map((m) => m[1])))];      /* virgüllü tek bildirimde sonraki adlar (örn. ', KN_CEZA = 0.3') da yüklenir; modül düzeyinde olmayan ad typeof korumasıyla undefined kalır */
  return { M: Y.sunucuModul(urun, ad), adlar: ad };
};
const webZinciri = (urun) => {
  const S = Y.kaynak(urun).srv, a = S.indexOf('      const stems = (t: string) =>'), b = S.indexOf('/* v1.0 P02-KS:', a);
  if (a < 0 || b < a) throw new Error('web zinciri dilimlenemedi'); return S.slice(a, b).replace(/const onTopic[^\n]*\n/, '');
};
const secimKur = (urun, SH) => {
  const g = webZinciri(urun), yerel = new Set(['tv', 'topic', 'topicEn', 'aspects', 'engine']);
  (g.match(/\b(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/g) || []).forEach((m) => yerel.add(m.split(/\s+/)[1]));
  const kul = SH.adlar.filter((n) => !yerel.has(n) && SH.M[n] !== undefined && new RegExp('(^|[^\\w$.])' + n.replace(/\$/g, '\\$') + '(?![\\w$])').test(g));
  const js = Y.ts.transpileModule('function __f(tv: any[], topic: string, topicEn: string, aspects: string[], H: any){ const engine: any = {}; const {' + kul.join(',') + '} = H;\n' + g + '\n return web; }', { compilerOptions: { target: Y.ts.ScriptTarget.ES2022 } }).outputText;
  const f = new Function(js + '\nreturn __f;')(); return (adaylar, topic, aspects) => f([adaylar], topic, '', aspects, SH.M);
};
const degerle = (urun, kume) => {
  const I = O.fab(urun), SH = sunucuHepsi(urun); let secim = null, secimHata = null; try { secim = secimKur(urun, SH); } catch (e) { secimHata = e.message; }
  const S = SH.M;
  return kume.map((c) => {
    const taban = { id: c.id, set: c.set, lang: c.lang, alan: c.alan, gercek: !!c.gercek };
    if (c.adaylar) {      /* F: sıralama / tekrar / kaynak yetersizliği */
      if (!secim) return Object.assign(taban, { tur: 'HATA', gozlem: secimHata, dogru: false });
      const w = guvenli(() => secim(c.adaylar.map((x) => Object.assign({}, x)), c.topic, c.aspects));
      if (w.__hata) return Object.assign(taban, { tur: 'HATA', gozlem: w.__hata, dogru: false });
      const top = w.slice(0, 7).map((r) => r.id), hepsi = w.map((r) => r.id), n = [];
      (c.secilen || []).forEach((i) => { if (top.indexOf(i) < 0) n.push('secilmeli ' + i); });
      (c.haric || []).forEach((i) => { if (top.indexOf(i) >= 0) n.push('secilmemeli ' + i); });
      if (c.sira) { const a = hepsi.indexOf(c.sira[0]), b = hepsi.indexOf(c.sira[1]); if (a < 0 || (b >= 0 && b < a)) n.push('sira'); }
      (c.siralar || []).forEach((p) => { const a = hepsi.indexOf(p[0]), b = hepsi.indexOf(p[1]); if (a < 0 || (b >= 0 && b < a)) n.push('sira ' + p[0] + '>' + p[1]); });      /* birden çok sıralama çifti (mühürlü kümede) */
      if (c.kopyaGrup) { const k = top.filter((i) => c.kopyaGrup.indexOf(i) >= 0).length; if (k > c.enFazlaKopya) n.push('kopya ' + k); }
      (c.kopyaGruplar || []).forEach((g) => { const k = top.filter((i) => g.ids.indexOf(i) >= 0).length; if (k > g.enFazla) n.push('kopya ' + g.ids.join('+') + ' ' + k); });
      if (c.enFazlaToplam != null && top.length > c.enFazlaToplam) n.push('toplam ' + top.length + ' > ' + c.enFazlaToplam);
      return Object.assign(taban, { tur: n.length ? 'SECIM_HATASI' : 'ok', gozlem: 'ilk=' + top.join(',') + (n.length ? ' · ' + n.join('; ') : ''), dogru: !n.length, eksikSayi: top.length });
    }
    const kayitlar = c.rec.map((r, i) => ({ r, sv: guvenli(() => S.knSinif(r.url || '', r.title || '', r.text || '')) }));
    const sinifOku = (x) => (process.env.KG_SINIF_YOK ? '' : (typeof x.sv === 'string' ? x.sv : ''));      /* KG_SINIF_YOK=1: sunucu sınıf ipucu istemciye verilmez (sunucu alanı olmadan ölçüm; sv/parite yine sunucudan okunur) */
    const reg = {}, byK = {}, regSade = {}, rows = [];
    kayitlar.forEach((x, i) => {
      const k = kayit(x.r, i, sinifOku(x)), kSade = kayit(x.r, i, '');
      const q = guvenli(() => I.kkKalite(k)), qs = guvenli(() => I.kkKalite(kSade));
      reg[k.sid] = k; byK[x.r.k] = k; regSade[x.r.k] = kSade;
      const svHam = typeof x.sv === 'string' ? x.sv : '', svRol = svHam && (D_TUR[svHam] === 1 || svHam === 'geri') ? 'D' : 'M';
      rows.push({ k: x.r.k, bek: c.exp[x.r.k], tur: q && q.tur, durum: q && q.durum, rol: q && q.__hata ? 'HATA' : rolTur(q), rolSade: qs && qs.__hata ? 'HATA' : rolTur(qs), sv: svHam, svRol, guvenilir: q && q.guvenilir, hata: (q && q.__hata) || (qs && qs.__hata) || '' });
    });
    const kapiMi = (ks, durum, rg) => { const d = det(ks, durum); const r = guvenli(() => I.ksKaynakKapi(d, rg)); return r.__hata ? { hata: r.__hata, supported: null } : { supported: r.durum === 'supported', durum: r.durum, kod: r.kod }; };
    const kullan = (anah) => anah.map((a) => byK[a]).filter(Boolean);
    const sonuc = Object.assign(taban, { rows });
    if (c.rec.length === 1 || (c.set !== 'E' && c.set !== 'F5')) {      /* tek kaynak: sınıf + destek engeli */
      const r = rows[0], g = kapiMi(kullan([r.k]), 'supported', reg);
      const bek = r.bek, kabul = bek.split(''), engel = g.supported === false;      /* engel = destek engellendi (kapı) */
      let sinifDogru, dogru, tur;
      if (bek === 'D') { sinifDogru = r.rol === 'D'; dogru = sinifDogru && engel; tur = dogru ? 'ok' : !engel ? 'KACIRILDI_WEAK_SUPPORT' : 'SINIF_YANLIS'; }
      else if (bek === 'G') { sinifDogru = r.rol !== 'D' && r.rol !== 'HATA'; dogru = sinifDogru && !engel; tur = dogru ? 'ok' : 'GUCLU_ELENDI'; }
      else { sinifDogru = kabul.indexOf(r.rol) >= 0; dogru = sinifDogru && (r.rol === 'D' ? engel : !engel); tur = dogru ? 'ok' : r.rol === 'D' ? 'BAGLAM_ELENDI' : r.rol === 'G' ? 'BAGLAM_FAZLA_GUVEN' : 'HATA'; }
      return Object.assign(sonuc, { bek, rol: r.rol, tur: tur, dogru, sinifDogru, engel, kapi: g, ozel: { sunucuRol: r.svRol, parite: (r.svRol === 'D') === (r.rol === 'D'), guvenTanindi: r.rol === 'G' } });
    }
    /* karma (E / F5): bir iddia, bazı kaynaklar destekliyor */
    const destek = c.rec.filter((x) => x.kull !== false && x.k !== '_a').map((x) => x.k);
    const hep = Object.assign({}, reg);
    const bk = c.bek || {}; const durumGiris = bk.girdiDurum || 'supported';
    const ana = kapiMi(kullan(c.iddia2 ? destek.filter((k) => c.iddia2.kull.indexOf(k) < 0) : destek), durumGiris, hep);
    let ok = true; const nots = [];
    if (durumGiris === 'contradicted') { if (ana.durum !== 'contradicted') { ok = false; nots.push('celiski degisti'); } }
    else if (bk.kanit === 'tam') { if (ana.supported !== true) { ok = false; nots.push('destek korunmadi: ' + ana.durum); } }
    else if (bk.kanit === 'yok') { if (ana.supported !== false) { ok = false; nots.push('zayif kaynakla tam destek'); } }
    if (c.iddia2) {
      (c.ekler || []).forEach((e, i) => { const kk = kayit({ k: e[0], url: e[2], title: e[3], text: e[4] }, 10 + i, ''); reg[kk.sid] = kk; byK[e[0]] = kk; });
      const g2 = kapiMi(kullan(c.iddia2.kull), 'supported', reg);
      if (c.iddia2.kanit === 'yok' && g2.supported !== false) { ok = false; nots.push('iddia2 zayif kaynakla tam destek'); }
    }
    if (bk.bagimsiz != null) {
      const liste = Object.keys(regSade).map((a) => regSade[a]); let bag = null;
      const rg = {}; liste.forEach((k) => { rg[k.sid] = k; });
      const G = guvenli(() => I.kkGruplar(rg)); if (G && !G.__hata) { const sid = Object.keys(rg); const gruplar = new Set(sid.map((s) => (G[s] != null ? JSON.stringify(G[s]) : s))); bag = gruplar.size; }
      if (bag == null || bag !== bk.bagimsiz) { ok = false; nots.push('bagimsiz kaynak sayisi ' + bag + ' != ' + bk.bagimsiz); }
    }
    const rolHatasi = rows.filter((r) => r.bek && r.rol !== 'HATA' && (r.bek === 'D' ? r.rol !== 'D' : r.bek === 'G' ? r.rol === 'D' : r.bek === 'M' ? r.rol === 'D' || r.rol === 'G' : false));
    if (rolHatasi.length) nots.push('rol: ' + rolHatasi.map((r) => r.k + '=' + r.rol + '(bek ' + r.bek + ')').join(','));
    const siniflOk = !rolHatasi.length;
    return Object.assign(sonuc, { tur: ok ? 'ok' : (nots.some((n) => /zayif kaynakla tam destek/.test(n)) ? 'KACIRILDI_WEAK_SUPPORT' : nots.some((n) => /korunmadi/.test(n)) ? 'GUCLU_ELENDI' : 'KARMA_HATA'), gozlem: nots.join(' · '), dogru: ok, rolDogru: siniflOk, kapi: ana });
  });
};
/* özet: pay/payda */
const oran = (a, b) => b ? a + '/' + b + ' (%' + Math.round(1000 * a / b) / 10 + ')' : 'ÖLÇÜLMEDİ (payda 0)';
const ozetle = (sonuc, ad) => {
  const set = (s) => sonuc.filter((x) => x.set === s);
  const say = (L, f) => L.filter(f).length;
  const A = set('A'), B = set('B'), C = set('C'), D = set('D'), E = set('E'), F = set('F');
  const F1 = set('F1'), F2 = set('F2'), F3 = set('F3'), F4 = set('F4'), F5 = set('F5');
  const out = { ad };
  const tek = (L) => ({ n: L.length, dogru: say(L, (x) => x.dogru), sinifDogru: say(L, (x) => x.sinifDogru), engel: say(L, (x) => x.engel), rolD: say(L, (x) => x.rol === 'D'), rolG: say(L, (x) => x.rol === 'G'), rolM: say(L, (x) => x.rol === 'M'), parite: say(L, (x) => x.ozel && x.ozel.parite), guvenTanindi: say(L, (x) => x.ozel && x.ozel.guvenTanindi) });
  [['A', A], ['B', B], ['C', C], ['D', D], ['F1', F1], ['F2', F2], ['F3', F3], ['F4', F4]].forEach(([a, L]) => { if (L.length) out[a] = tek(L); });
  [['E', E], ['F5', F5], ['F', F]].forEach(([a, L]) => { if (L.length) out[a] = { n: L.length, dogru: say(L, (x) => x.dogru), rolDogru: say(L, (x) => x.rolDogru) }; });
  const B1 = B.concat(F2); out.zayifSadeceYanlisDestek = { n: B1.length, yanlis: say(B1, (x) => x.tur === 'KACIRILDI_WEAK_SUPPORT'), yanlisId: B1.filter((x) => x.tur === 'KACIRILDI_WEAK_SUPPORT').map((x) => x.id) };
  return out;
};
module.exports = { degerle, ozetle, oran, rolTur, D_TUR, G_TUR, kayit, det, sunucuHepsi, secimKur };
