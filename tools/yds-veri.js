#!/usr/bin/env node
/* YDS içerik SQL üreticisi.
   Kaynak: supabase/yds/icerik.js, icerik-lab.js, icerik-kelime.js (yayına girmez)
   Çıktı:  supabase/migrations/20261217b_yds_icerik_veri.sql (deneme 1 + lab + kelime + dil bilgisi)
           supabase/migrations/20261218_yds_denemeler_NN_MM.sql (denemeler/ klasörü, beşerli gruplar:
           2–6, 7–11, 12–16, 17–21, 22–26, 27–30, 31–35 …; SQL Editor'da tek tek çalıştırılır, yeniden çalıştırmak güvenli)
   Denemeler: supabase/yds/denemeler/deneme-NN.js → { id, baslik, meta: { no, zorluk, temalar }, parcalar, sorular }
   Kullanım: node tools/yds-veri.js          (yazar)
             node tools/yds-veri.js --denetle (yalnız doğrular, dosyaya dokunmaz) */
'use strict';
const fs = require('fs');
const path = require('path');
const KOK = path.join(__dirname, '..');
const CIKTI = path.join(KOK, 'supabase', 'migrations', '20261217b_yds_icerik_veri.sql');
const LAB_CIKTI = path.join(KOK, 'supabase', 'migrations', '20261221_yds_lab.sql');
const KEL_CIKTI = path.join(KOK, 'supabase', 'migrations', '20261221_yds_kelime.sql');
/* 21.12.2026 kelime hazinesi: seviyeler (sekme sırası) ve partiler supabase/yds/kelime/parti-NN.js */
const SEVIYELER = ['temel', 'akademik', 'ileri', 'uzman'];
const HARF = ['A', 'B', 'C', 'D', 'E'];
const ROMA = ['I', 'II', 'III', 'IV', 'V'];

/* ÖSYM düzeni (2026): deneme sorularının numara aralığı → tip */
const DUZEN = [[1, 6, 'kelime'], [7, 16, 'dilbilgisi'], [17, 26, 'cloze'], [27, 36, 'tamamlama'], [37, 39, 'ceviri-et'], [40, 42, 'ceviri-te'], [43, 62, 'okuma'], [63, 67, 'diyalog'], [68, 71, 'anlam'], [72, 75, 'paragraf'], [76, 80, 'bozan']];
function duzenTip(no) { for (const d of DUZEN) if (no >= d[0] && no <= d[1]) return d[2]; return null; }

const ZORLUK = ['orta', 'sinav', 'zor'];
function denemeDosyalari() {
  const kl = path.join(KOK, 'supabase', 'yds', 'denemeler');
  if (!fs.existsSync(kl)) return [];
  return fs.readdirSync(kl).filter((f) => /^deneme-\d{2}\.js$/.test(f)).sort().map((f) => require(path.join(kl, f)));
}
function kelimePartileri() {
  const kl = path.join(KOK, 'supabase', 'yds', 'kelime');
  if (!fs.existsSync(kl)) return [];
  return fs.readdirSync(kl).filter((f) => /^parti-\d{2}\.js$/.test(f)).sort().map((f) => require(path.join(kl, f)));
}
/* kelime satırının künyesi (lobi yalnız bunu çeker; kartlar deste açılınca) */
function kelimeKunye(seviye, desteler, phrasal) {
  return { seviye: seviye, desteler: desteler.map(function (d) { return { ad: d.ad, renk: d.renk, n: d.kelimeler.length, ilk: d.kelimeler.slice(0, 3).map(function (w) { return w.w; }) }; }),
    phrasalN: phrasal.length, phrasalIlk: phrasal.slice(0, 3).map(function (p) { return p.pv; }) };
}
function kaynak() {
  const k = (f) => require(path.join(KOK, 'supabase', 'yds', f));
  const ana = k('icerik.js');
  return { ana: { deneme: ana.deneme.concat(denemeDosyalari()) }, lab: k('icerik-lab.js'), kel: k('icerik-kelime.js') };
}

/* soru dizisi → {sorular (veri), anahtar} ; numaralar 1..n */
function ayir(liste, onek) {
  const sorular = [], cevap = {}, aciklama = {};
  liste.forEach(function (s, i) {
    const no = i + 1, anah = onek ? onek + '-' + no : no;
    const q = { no: no, tip: s.tip, govde: s.govde, secenekler: s.secenekler };
    if (s.parca) q.parca = s.parca;
    if (s.z) q.z = s.z;
    if (s.konu) q.konu = s.konu;
    sorular.push(q); cevap[anah] = s.cevap; aciklama[anah] = s.aciklama;
  });
  return { sorular: sorular, cevap: cevap, aciklama: aciklama };
}

function satirlar() {
  const K = kaynak(), L = [];
  /* sıra: deneme = numarası; öteki bölümler 100'den başlar (yeni deneme eklenince değişmesin) */
  let sira = 100;
  K.ana.deneme.forEach(function (d) {
    const a = ayir(d.sorular);
    L.push({ id: d.id, bolum: 'deneme', baslik: d.baslik, sira: d.meta.no, veri: { sure: 180, meta: d.meta, parcalar: d.parcalar, sorular: a.sorular }, anahtar: { cevap: a.cevap, aciklama: a.aciklama } });
  });
  K.lab.lab.forEach(function (l) {
    const a = ayir(l.sorular), v = { tip: l.tip, sorular: a.sorular };
    if (l.parcalar) v.parcalar = l.parcalar;
    L.push({ id: l.id, bolum: 'lab', baslik: l.baslik, sira: ++sira, veri: v, anahtar: { cevap: a.cevap, aciklama: a.aciklama } });
  });
  L.push({ id: 'kelime-1', bolum: 'kelime', baslik: 'Akademik kelime desteleri', sira: ++sira, veri: { desteler: K.kel.desteler, phrasal: K.kel.phrasal }, anahtar: null });
  /* kelime partileri: her parti × seviye bir satır (kelime-<seviye>-NN), ek phrasal kelime-phrasal-NN; sıra 1000+ */
  kelimePartileri().forEach(function (P) {
    const nn = String(P.no).padStart(2, '0');
    SEVIYELER.forEach(function (sv, j) {
      const ds = (P.seviyeler || {})[sv]; if (!ds || !ds.length) return;
      L.push({ id: 'kelime-' + sv + '-' + nn, bolum: 'kelime', baslik: 'Kelime · ' + sv + ' · parti ' + P.no, sira: 1000 + P.no * 10 + j, veri: { meta: kelimeKunye(sv, ds, []), desteler: ds, phrasal: [] }, anahtar: null, parti: P.no });
    });
    if (P.phrasal && P.phrasal.length) L.push({ id: 'kelime-phrasal-' + nn, bolum: 'kelime', baslik: 'Phrasal verbs · parti ' + P.no, sira: 1000 + P.no * 10 + 9, veri: { meta: kelimeKunye('phrasal', [], P.phrasal), desteler: [], phrasal: P.phrasal }, anahtar: null, parti: P.no });
  });
  const cevap = {}, aciklama = {};
  const konular = K.kel.dilbilgisi.map(function (g) {
    const a = ayir(g.sorular, g.id);
    Object.assign(cevap, a.cevap); Object.assign(aciklama, a.aciklama);
    return { id: g.id, ad: g.ad, ozet: g.ozet, kurallar: g.kurallar, sorular: a.sorular };
  });
  L.push({ id: 'dilbilgisi-1', bolum: 'dilbilgisi', baslik: 'Dil bilgisi haritası', sira: ++sira, veri: { konular: konular }, anahtar: { cevap: cevap, aciklama: aciklama } });
  return L;
}

/* 25.12.2026 uzunluk ipucu ölçümü. "Hep en uzun şıkkı seç" taktiğinin puanı (beraberlikte pay) ve doğru şıkkın
   27–75. sorularda uzunluk sırası (0 = en uzun). Sınır: taktik ≤ 30 puan (rastgele = 20), tek sıra ≤ %55 */
function uzunlukIpucu(sorular) {
  let b = 0; const sira = [0, 0, 0, 0, 0];
  sorular.forEach(function (s, i) {
    if (s.tip === 'bozan') { b += 0.2; return; }
    const L = s.secenekler.map(function (x) { return x.length; }), m = Math.max.apply(null, L), c = L[HARF.indexOf(s.cevap)];
    if (c === m) b += 1 / L.filter(function (x) { return x === m; }).length;
    if (i >= 26) sira[L.filter(function (x) { return x > c; }).length]++;
  });
  return { puan: b * 100 / sorular.length, sira: sira };
}
/* zarf ölçütleri (yalnız 31+ yeni denemeler): okuma parçası sözcük aralığı ve en az tema çeşidi */
const OKUMA_BOY = { orta: [130, 160], sinav: [160, 190], zor: [190, 230] };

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
  const govdeler = new Map(), basliklar = new Map(), nolar = new Set();
  K.ana.deneme.forEach(function (d) {
    const m = d.meta || {};
    if (!m.no || nolar.has(m.no)) hata.push(d.id + ': meta.no eksik/yinelenen'); nolar.add(m.no);
    if (d.id !== 'deneme-' + m.no) hata.push(d.id + ': id meta.no ile uyuşmuyor');
    if (ZORLUK.indexOf(m.zorluk) < 0) hata.push(d.id + ': zorluk ' + m.zorluk);
    if (!Array.isArray(m.temalar) || m.temalar.length < 4) hata.push(d.id + ': en az 4 tema');
    /* cevap dengesi: her harf 80 soruda 10–22 kez */
    const hs = {}; d.sorular.forEach(function (s) { hs[s.cevap] = (hs[s.cevap] || 0) + 1; });
    HARF.forEach(function (h) { if ((hs[h] || 0) < 10 || (hs[h] || 0) > 22) hata.push(d.id + ': cevap ' + h + ' dengesiz (' + (hs[h] || 0) + ')'); });
    /* denemeler arası yineleme yok: soru gövdesi (cloze numaraları hariç) ve parça başlığı */
    d.sorular.forEach(function (s, i) { if (s.tip === 'cloze' || s.tip === 'okuma') return; const g = s.govde.trim().toLowerCase(); if (govdeler.has(g)) hata.push(d.id + ' #' + (i + 1) + ': gövde ' + govdeler.get(g) + ' ile aynı'); else govdeler.set(g, d.id + ' #' + (i + 1)); });
    Object.keys(d.parcalar).forEach(function (k) { const b = d.parcalar[k].baslik.trim().toLowerCase(); if (basliklar.has(b)) hata.push(d.id + ': parça başlığı yineleniyor ' + b); else basliklar.set(b, d.id); });
    /* tamamlama/paragraf/diyalog/anlam/çeviri seçenekleri yinelenmesin; okuma parçası en az 120 sözcük */
    Object.keys(d.parcalar).forEach(function (k) { const n = d.parcalar[k].metin.split(/\s+/).length; if (k[0] === 'o' && n < 120) hata.push(d.id + ': okuma ' + k + ' kısa (' + n + ')'); });
    const ip = uzunlukIpucu(d.sorular), top = ip.sira.reduce(function (t, x) { return t + x; }, 0);
    if (ip.puan > 30) hata.push(d.id + ': "en uzun şıkkı seç" taktiği ' + ip.puan.toFixed(1) + ' puan alıyor (en çok 30)');
    ip.sira.forEach(function (x, r) { if (x / top > 0.55) hata.push(d.id + ': doğru şık ' + x + '/' + top + ' soruda uzunluk sırası ' + (r + 1)); });
    if (m.no > 30) {
      const ob = OKUMA_BOY[m.zorluk] || [0, 999];
      Object.keys(d.parcalar).forEach(function (k) { const n = d.parcalar[k].metin.split(/\s+/).length; if (k[0] === 'o' && (n < ob[0] || n > ob[1])) hata.push(d.id + ': okuma ' + k + ' ' + n + ' sözcük (' + m.zorluk + ' ' + ob.join('–') + ')'); });
      if (new Set(m.temalar).size < 7) hata.push(d.id + ': 7 parça 7 ayrı alandan olmalı (temalar)');
    }
    if (d.sorular.length !== 80) hata.push(d.id + ': 80 soru değil (' + d.sorular.length + ')');
    sorulari(d.id, d.sorular, d.parcalar, true);
    /* okuma: her parçaya 4 soru; cloze: her parçaya 5 */
    const say = {}; d.sorular.forEach(function (s) { if (s.parca) say[s.parca] = (say[s.parca] || 0) + 1; });
    Object.keys(d.parcalar).forEach(function (k) { const b = k[0] === 'c' ? 5 : 4; if (say[k] !== b) hata.push(d.id + ': parça ' + k + ' soru sayısı ' + say[k]); });
  });
  const KONU = ['zaman', 'edilgen', 'kosul', 'baglac', 'iliskili', 'isim', 'modal', 'fiilimsi', 'edat', 'karsilastirma', 'devrik', 'uyum'];
  const labGovde = new Map();
  K.lab.lab.forEach(function (l) {
    sorulari(l.id, l.sorular, l.parcalar, false);
    /* 21.12.2026 genişletme kuralları: zorluk, konu (dil bilgisi + tamamlama), parça başına soru, harf dengesi, yinelenme */
    l.sorular.forEach(function (s, i) {
      const yer = l.id + ' #' + (i + 1);
      if (s.z && ZORLUK.indexOf(s.z) < 0) hata.push(yer + ': zorluk ' + s.z);
      if ((l.tip === 'dilbilgisi' || l.tip === 'tamamlama') && KONU.indexOf(s.konu) < 0) hata.push(yer + ': konu yok/geçersiz ' + s.konu);
      if (s.konu && l.tip !== 'dilbilgisi' && l.tip !== 'tamamlama') hata.push(yer + ': konu yalnız dil bilgisi/tamamlama');
      if (s.parti && !s.z) hata.push(yer + ': partide zorluk zorunlu');
      if (s.tip !== 'cloze' && s.tip !== 'okuma') { const g = s.govde.trim().toLowerCase(); if (govdeler.has(g)) hata.push(yer + ': gövde denemedeki ' + govdeler.get(g) + ' ile aynı'); if (labGovde.has(g)) hata.push(yer + ': gövde ' + labGovde.get(g) + ' ile aynı'); labGovde.set(g, yer); }
    });
    Object.keys(l.parcalar || {}).forEach(function (k) {
      const p = l.parcalar[k], n = l.sorular.filter(function (s) { return s.parca === k; }).length, b = p.baslik.trim().toLowerCase();
      if (basliklar.has(b)) hata.push(l.id + ': parça başlığı denemede de var: ' + b);
      if (l.tip === 'cloze' && n !== 5) hata.push(l.id + ': cloze parçası ' + k + ' 5 soru değil (' + n + ')');
      if (l.tip === 'okuma' && n !== 4) hata.push(l.id + ': okuma parçası ' + k + ' 4 soru değil (' + n + ')');
      if (l.tip === 'okuma' && p.metin.split(/\s+/).length < 120) hata.push(l.id + ': okuma ' + k + ' kısa');
    });
    if (l.sorular.length >= 20) { const hs = {}; l.sorular.forEach(function (s) { hs[s.cevap] = (hs[s.cevap] || 0) + 1; }); HARF.forEach(function (h) { const o = (hs[h] || 0) / l.sorular.length; if (o < 0.12 || o > 0.28) hata.push(l.id + ': cevap ' + h + ' dengesiz (' + (hs[h] || 0) + '/' + l.sorular.length + ')'); }); }
    l.sorular.forEach(function (s, i) { const t = l.tip === 'ceviri' ? s.tip.slice(0, 6) : s.tip; if (t !== l.tip) hata.push(l.id + ' #' + (i + 1) + ': tip ' + s.tip); });
    if (l.sorular.length < 4) hata.push(l.id + ': en az 4 soru');
  });
  K.kel.dilbilgisi.forEach(function (g) { sorulari('dilbilgisi:' + g.id, g.sorular, null, false); if (g.kurallar.length < 3) hata.push(g.id + ': kural az'); });
  const kelimeler = new Set(), turler = /^(n|v|adj|adv|prep|conj|phr v|n\/v|v\/n|adj\/n|n\/adj|adj\/adv|v\/adj|adj\/v)$/;
  function kelimeDenetle(k, yer) {
    if (kelimeler.has(k.w)) hata.push('kelime yineleniyor: ' + k.w + ' (' + yer + ')'); kelimeler.add(k.w);
    if (!k.tr || !k.en || !k.trc || !k.es.length || !k.kalip.length || !k.t) hata.push('kelime eksik: ' + k.w);
    if (!turler.test(k.t)) hata.push('sözcük türü tanınmıyor: ' + k.w + ' (' + k.t + ')');
    if (k.en.toLowerCase().indexOf(k.w.slice(0, Math.max(4, k.w.length - 3)).toLowerCase()) < 0) hata.push('örnekte sözcük yok: ' + k.w);
    if (!bosaltilir(k.en, k.w)) hata.push('örnekte boşluk açılamıyor (çekimli biçim?): ' + k.w);
    if (!/[.?!]$/.test(k.en.trim()) || !/[.?!]$/.test(k.trc.trim())) hata.push('örnek cümle noktalı değil: ' + k.w);
  }
  K.kel.desteler.forEach(function (d, i) {
    if (d.kelimeler.length !== 10) hata.push('deste ' + (i + 1) + ': 10 kelime değil');
    d.kelimeler.forEach(function (k) { kelimeDenetle(k, 'kelime-1'); });
  });
  const phr = new Set();
  K.kel.phrasal.forEach(function (p) { if (!p.tr || !p.es || !p.en || !p.trc) hata.push('phrasal eksik: ' + p.pv); phr.add(p.pv); });
  const desteAd = new Set(K.kel.desteler.map(function (d) { return d.ad; }));
  kelimePartileri().forEach(function (P) {
    if (!P.no) hata.push('kelime partisinde no yok');
    Object.keys(P.seviyeler || {}).forEach(function (sv) { if (SEVIYELER.indexOf(sv) < 0) hata.push('kelime partisi ' + P.no + ': bilinmeyen seviye ' + sv); });
    SEVIYELER.forEach(function (sv) {
      ((P.seviyeler || {})[sv] || []).forEach(function (d) {
        if (desteAd.has(d.ad)) hata.push('deste adı yineleniyor: ' + d.ad); desteAd.add(d.ad);
        if (!/^#[0-9A-Fa-f]{6}$/.test(d.renk || '')) hata.push('deste rengi: ' + d.ad);
        if (d.kelimeler.length !== 20) hata.push('deste ' + d.ad + ': 20 kelime değil (' + d.kelimeler.length + ')');
        const trler = new Set();
        d.kelimeler.forEach(function (k) { kelimeDenetle(k, 'parti ' + P.no + '/' + sv); if (trler.has(k.tr)) hata.push('destede aynı Türkçe karşılık: ' + k.tr); trler.add(k.tr); });
      });
    });
    (P.phrasal || []).forEach(function (p) {
      if (!p.tr || !p.es || !p.en || !p.trc) hata.push('phrasal eksik: ' + p.pv);
      if (phr.has(p.pv)) hata.push('phrasal yineleniyor: ' + p.pv); phr.add(p.pv);
    });
  });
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

/* yd-kelime.js bosalt() ile aynı kural: test sorusunda sözcük örnek cümlede boşluğa çevrilebilmeli */
function bosaltilir(en, w) {
  const kok = w.split(' ')[0], govde = kok.length > 5 ? kok.slice(0, kok.length - (/[e]$/.test(kok) ? 1 : 2)) : kok;
  return new RegExp('\\b' + govde.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-z]*', 'i').test(en);
}
function sqlMetin(t) { return "'" + String(t).replace(/'/g, "''") + "'"; }
function sqlJson(o) { return o == null ? 'null' : sqlMetin(JSON.stringify(o)) + '::jsonb'; }
function sql(liste, bas2) {
  const bas = (bas2 || '') + '-- ÜRETİLMİŞ DOSYA: elle düzenleme. Kaynak supabase/yds/*.js → node tools/yds-veri.js\n' +
    '-- 20261217_yds.sql\'den SONRA SQL Editor\'da çalıştır. İçerik özgündür.\n';
  return bas + liste.map(function (r) {
    return 'insert into public.yds_icerik (id, bolum, baslik, sira, veri, anahtar, aktif, updated_at) values (' +
      [sqlMetin(r.id), sqlMetin(r.bolum), sqlMetin(r.baslik), r.sira, sqlJson(r.veri), sqlJson(r.anahtar), 'true', 'now()'].join(', ') +
      ')\n  on conflict (id) do update set bolum = excluded.bolum, baslik = excluded.baslik, sira = excluded.sira, veri = excluded.veri, anahtar = excluded.anahtar, aktif = true, updated_at = now();';
  }).join('\n') + '\n';
}

/* kelime partisi satırlarının dosyası */
function kelimeSql(KELS) {
  const kelSay = KELS.reduce(function (t, r) { return t + r.veri.desteler.reduce(function (x, d) { return x + d.kelimeler.length; }, 0); }, 0), phrSay = KELS.reduce(function (t, r) { return t + r.veri.phrasal.length; }, 0);
  return sql(KELS, '-- YDS kelime hazinesi: ' + KELS.length + ' satır, ' + kelSay + ' sözcük + ' + phrSay + ' phrasal (kelime-1 dışında; kelime-1 20261217b\'de). Her partide yeniden üretilir; yeniden çalıştırmak güvenli.\n');
}
/* deneme 2+ satırları beşerli gruplara: [2–6], [7–11] … → dosya adı */
function grupla(liste) {
  const ana = [], gr = {};
  liste.forEach(function (r) {
    const no = r.bolum === 'deneme' && r.veri.meta ? r.veri.meta.no : 1;
    if (no <= 1) { ana.push(r); return; }
    const g = Math.floor((no - 2) / 5), a = no > 30 ? 31 + Math.floor((no - 31) / 5) * 5 : 2 + g * 5, b = no > 30 ? a + 4 : Math.min(30, a + 4);
    const ad = '20261218_yds_denemeler_' + String(a).padStart(2, '0') + '_' + String(b).padStart(2, '0') + '.sql';
    (gr[ad] = gr[ad] || []).push(r);
  });
  return { ana: ana, gruplar: gr };
}

module.exports = { uzunlukIpucu: uzunlukIpucu, OKUMA_BOY: OKUMA_BOY, LAB_CIKTI: LAB_CIKTI, KEL_CIKTI: KEL_CIKTI, kelimeSql: kelimeSql, SEVIYELER: SEVIYELER, kelimePartileri: kelimePartileri, satirlar: satirlar, denetle: denetle, sql: sql, grupla: grupla, DUZEN: DUZEN, duzenTip: duzenTip };

if (require.main === module) {
  const L = satirlar(), h = denetle(L);
  if (h.length) { console.error('İÇERİK HATALI:\n  ' + h.join('\n  ')); process.exit(1); }
  const say = L.reduce(function (t, r) { return t + ((r.veri.sorular || []).length) + ((r.veri.konular || []).reduce(function (x, k) { return x + k.sorular.length; }, 0)); }, 0);
  if (process.argv.indexOf('--denetle') >= 0) { console.log('tamam: ' + L.length + ' satır, ' + say + ' soru'); process.exit(0); }
  /* 21.12.2026: kelime partisi satırları ayrı dosyada (17b'ye girmez) */
  const KELS = L.filter(function (r) { return r.bolum === 'kelime' && r.parti; });
  const G = grupla(L.filter(function (r) { return !(r.bolum === 'kelime' && r.parti); }));
  fs.writeFileSync(CIKTI, sql(G.ana));
  /* 21.12.2026: laboratuvar satırları ayrıca tek dosyada (her yeni partide yeniden üretilir; yalnız bunu çalıştırmak yeter) */
  const LABS = L.filter(function (r) { return r.bolum === 'lab'; }), labSay = LABS.reduce(function (t, r) { return t + r.veri.sorular.length; }, 0);
  fs.writeFileSync(LAB_CIKTI, sql(LABS, '-- YDS laboratuvarları: ' + LABS.length + ' tip, ' + labSay + ' soru (genişletme partileri dahil). Her partide yeniden üretilir; yeniden çalıştırmak güvenli.\n'));
  console.log('yazıldı: ' + path.relative(KOK, LAB_CIKTI) + ' (' + labSay + ' lab sorusu)');
  fs.writeFileSync(KEL_CIKTI, kelimeSql(KELS));
  console.log('yazıldı: ' + path.relative(KOK, KEL_CIKTI) + ' (' + KELS.length + ' kelime satırı)');
  console.log('yazıldı: ' + path.relative(KOK, CIKTI) + ' (' + G.ana.length + ' satır)');
  Object.keys(G.gruplar).sort().forEach(function (ad) {
    const r = G.gruplar[ad];
    fs.writeFileSync(path.join(KOK, 'supabase', 'migrations', ad), sql(r, '-- YDS denemeleri ' + r.map(function (x) { return x.veri.meta.no; }).join(', ') + ' (20261217b_yds_icerik_veri.sql\'den sonra)\n'));
    console.log('yazıldı: supabase/migrations/' + ad + ' (' + r.length + ' deneme)');
  });
  console.log('toplam: ' + L.length + ' satır, ' + say + ' soru');
}
