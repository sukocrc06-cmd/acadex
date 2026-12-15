#!/usr/bin/env node
/* YDS içerik SQL üreticisi.
   Kaynak: supabase/yds/icerik.js, icerik-lab.js, icerik-kelime.js (yayına girmez)
   Çıktı:  supabase/migrations/20261217b_yds_icerik_veri.sql (SQL Editor'da elle çalıştırılır)
   Kullanım: node tools/yds-veri.js          (yazar)
             node tools/yds-veri.js --denetle (yalnız doğrular, dosyaya dokunmaz) */
'use strict';
const fs = require('fs');
const path = require('path');
const KOK = path.join(__dirname, '..');
const CIKTI = path.join(KOK, 'supabase', 'migrations', '20261217b_yds_icerik_veri.sql');
const HARF = ['A', 'B', 'C', 'D', 'E'];
const ROMA = ['I', 'II', 'III', 'IV', 'V'];

/* ÖSYM düzeni (2026): deneme sorularının numara aralığı → tip */
const DUZEN = [[1, 6, 'kelime'], [7, 16, 'dilbilgisi'], [17, 26, 'cloze'], [27, 36, 'tamamlama'], [37, 39, 'ceviri-et'], [40, 42, 'ceviri-te'], [43, 62, 'okuma'], [63, 67, 'diyalog'], [68, 71, 'anlam'], [72, 75, 'paragraf'], [76, 80, 'bozan']];
function duzenTip(no) { for (const d of DUZEN) if (no >= d[0] && no <= d[1]) return d[2]; return null; }

function kaynak() {
  const k = (f) => require(path.join(KOK, 'supabase', 'yds', f));
  return { ana: k('icerik.js'), lab: k('icerik-lab.js'), kel: k('icerik-kelime.js') };
}

/* soru dizisi → {sorular (veri), anahtar} ; numaralar 1..n */
function ayir(liste, onek) {
  const sorular = [], cevap = {}, aciklama = {};
  liste.forEach(function (s, i) {
    const no = i + 1, anah = onek ? onek + '-' + no : no;
    const q = { no: no, tip: s.tip, govde: s.govde, secenekler: s.secenekler };
    if (s.parca) q.parca = s.parca;
    sorular.push(q); cevap[anah] = s.cevap; aciklama[anah] = s.aciklama;
  });
  return { sorular: sorular, cevap: cevap, aciklama: aciklama };
}

function satirlar() {
  const K = kaynak(), L = [];
  let sira = 0;
  K.ana.deneme.forEach(function (d) {
    const a = ayir(d.sorular);
    L.push({ id: d.id, bolum: 'deneme', baslik: d.baslik, sira: ++sira, veri: { sure: 180, parcalar: d.parcalar, sorular: a.sorular }, anahtar: { cevap: a.cevap, aciklama: a.aciklama } });
  });
  K.lab.lab.forEach(function (l) {
    const a = ayir(l.sorular), v = { tip: l.tip, sorular: a.sorular };
    if (l.parcalar) v.parcalar = l.parcalar;
    L.push({ id: l.id, bolum: 'lab', baslik: l.baslik, sira: ++sira, veri: v, anahtar: { cevap: a.cevap, aciklama: a.aciklama } });
  });
  L.push({ id: 'kelime-1', bolum: 'kelime', baslik: 'Akademik kelime desteleri', sira: ++sira, veri: { desteler: K.kel.desteler, phrasal: K.kel.phrasal }, anahtar: null });
  const cevap = {}, aciklama = {};
  const konular = K.kel.dilbilgisi.map(function (g) {
    const a = ayir(g.sorular, g.id);
    Object.assign(cevap, a.cevap); Object.assign(aciklama, a.aciklama);
    return { id: g.id, ad: g.ad, ozet: g.ozet, kurallar: g.kurallar, sorular: a.sorular };
  });
  L.push({ id: 'dilbilgisi-1', bolum: 'dilbilgisi', baslik: 'Dil bilgisi haritası', sira: ++sira, veri: { konular: konular }, anahtar: { cevap: cevap, aciklama: aciklama } });
  return L;
}

function denetle(liste) {
  const hata = [], idler = new Set(), K = kaynak();
  const sorulari = function (id, dizi, parcalar, kontrolTip) {
    dizi.forEach(function (s, i) {
      const no = i + 1, yer = id + ' #' + no;
      if (!Array.isArray(s.secenekler) || s.secenekler.length !== 5) hata.push(yer + ': 5 seçenek değil');
      else if (new Set(s.secenekler).size !== 5) hata.push(yer + ': yinelenen seçenek');
      if (HARF.indexOf(s.cevap) < 0) hata.push(yer + ': cevap harfi');
      if (!s.aciklama || s.aciklama.length < 15) hata.push(yer + ': açıklama kısa');
      if (!s.govde) hata.push(yer + ': gövde boş');
      if (s.tip === 'bozan') {
        if (s.secenekler.join() !== ROMA.join()) hata.push(yer + ': bozan seçenekleri I–V değil');
        ROMA.forEach(function (r) { if (s.govde.indexOf('(' + r + ')') < 0) hata.push(yer + ': (' + r + ') yok'); });
      }
      if (['kelime', 'dilbilgisi', 'tamamlama', 'paragraf', 'diyalog'].indexOf(s.tip) >= 0 && s.govde.indexOf('----') < 0) hata.push(yer + ': boşluk (----) yok');
      if (s.parca) {
        const p = parcalar && parcalar[s.parca];
        if (!p) hata.push(yer + ': parça yok ' + s.parca);
        else if (s.tip === 'cloze' && p.metin.indexOf(s.govde + ' ----') < 0) hata.push(yer + ': cloze numarası parçada yok ' + s.govde);
      }
      if ((s.tip === 'cloze' || s.tip === 'okuma') && !s.parca) hata.push(yer + ': parçasız ' + s.tip);
      if (kontrolTip && duzenTip(no) !== s.tip) hata.push(yer + ': ÖSYM düzeni ' + duzenTip(no) + ' bekleniyordu, ' + s.tip);
    });
  };
  K.ana.deneme.forEach(function (d) {
    if (d.sorular.length !== 80) hata.push(d.id + ': 80 soru değil (' + d.sorular.length + ')');
    sorulari(d.id, d.sorular, d.parcalar, true);
    /* okuma: her parçaya 4 soru; cloze: her parçaya 5 */
    const say = {}; d.sorular.forEach(function (s) { if (s.parca) say[s.parca] = (say[s.parca] || 0) + 1; });
    Object.keys(d.parcalar).forEach(function (k) { const b = k[0] === 'c' ? 5 : 4; if (say[k] !== b) hata.push(d.id + ': parça ' + k + ' soru sayısı ' + say[k]); });
  });
  K.lab.lab.forEach(function (l) {
    sorulari(l.id, l.sorular, l.parcalar, false);
    l.sorular.forEach(function (s, i) { const t = l.tip === 'ceviri' ? s.tip.slice(0, 6) : s.tip; if (t !== l.tip) hata.push(l.id + ' #' + (i + 1) + ': tip ' + s.tip); });
    if (l.sorular.length < 4) hata.push(l.id + ': en az 4 soru');
  });
  K.kel.dilbilgisi.forEach(function (g) { sorulari('dilbilgisi:' + g.id, g.sorular, null, false); if (g.kurallar.length < 3) hata.push(g.id + ': kural az'); });
  const kelimeler = new Set();
  K.kel.desteler.forEach(function (d, i) {
    if (d.kelimeler.length !== 10) hata.push('deste ' + (i + 1) + ': 10 kelime değil');
    d.kelimeler.forEach(function (k) {
      if (kelimeler.has(k.w)) hata.push('kelime yineleniyor: ' + k.w); kelimeler.add(k.w);
      if (!k.tr || !k.en || !k.trc || !k.es.length || !k.kalip.length) hata.push('kelime eksik: ' + k.w);
      if (k.en.toLowerCase().indexOf(k.w.slice(0, Math.max(4, k.w.length - 3)).toLowerCase()) < 0) hata.push('örnekte sözcük yok: ' + k.w);
    });
  });
  K.kel.phrasal.forEach(function (p) { if (!p.tr || !p.es || !p.en || !p.trc) hata.push('phrasal eksik: ' + p.pv); });
  liste.forEach(function (r) {
    if (!/^[a-z0-9-]+$/.test(r.id)) hata.push(r.id + ': id biçimi');
    if (idler.has(r.id)) hata.push(r.id + ': yinelenen id'); idler.add(r.id);
    if (['deneme', 'lab', 'kelime', 'dilbilgisi'].indexOf(r.bolum) < 0) hata.push(r.id + ': bölüm');
    /* veri tarafında cevap/açıklama sızmasın */
    const v = JSON.stringify(r.veri);
    if (/"cevap"|"aciklama"/.test(v)) hata.push(r.id + ': veri içinde cevap/açıklama var');
  });
  return hata;
}

function sqlMetin(t) { return "'" + String(t).replace(/'/g, "''") + "'"; }
function sqlJson(o) { return o == null ? 'null' : sqlMetin(JSON.stringify(o)) + '::jsonb'; }
function sql(liste) {
  const bas = '-- ÜRETİLMİŞ DOSYA: elle düzenleme. Kaynak supabase/yds/*.js → node tools/yds-veri.js\n' +
    '-- 20261217_yds.sql\'den SONRA SQL Editor\'da çalıştır. İçerik özgündür.\n';
  return bas + liste.map(function (r) {
    return 'insert into public.yds_icerik (id, bolum, baslik, sira, veri, anahtar, aktif, updated_at) values (' +
      [sqlMetin(r.id), sqlMetin(r.bolum), sqlMetin(r.baslik), r.sira, sqlJson(r.veri), sqlJson(r.anahtar), 'true', 'now()'].join(', ') +
      ')\n  on conflict (id) do update set bolum = excluded.bolum, baslik = excluded.baslik, sira = excluded.sira, veri = excluded.veri, anahtar = excluded.anahtar, aktif = true, updated_at = now();';
  }).join('\n') + '\n';
}

module.exports = { satirlar: satirlar, denetle: denetle, sql: sql, DUZEN: DUZEN, duzenTip: duzenTip };

if (require.main === module) {
  const L = satirlar(), h = denetle(L);
  if (h.length) { console.error('İÇERİK HATALI:\n  ' + h.join('\n  ')); process.exit(1); }
  const say = L.reduce(function (t, r) { return t + ((r.veri.sorular || []).length) + ((r.veri.konular || []).reduce(function (x, k) { return x + k.sorular.length; }, 0)); }, 0);
  if (process.argv.indexOf('--denetle') >= 0) { console.log('tamam: ' + L.length + ' satır, ' + say + ' soru'); process.exit(0); }
  fs.writeFileSync(CIKTI, sql(L));
  console.log('yazıldı: ' + path.relative(KOK, CIKTI) + ' (' + L.length + ' satır, ' + say + ' soru)');
}
