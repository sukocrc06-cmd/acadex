#!/usr/bin/env node
/* IELTS içerik SQL üreticisi.
   Kaynak: supabase/ielts/icerik.js (yayına girmez)
   Çıktı:  supabase/migrations/20261212b_ielts_icerik_veri.sql (SQL Editor'da elle çalıştırılır)
   Kullanım: node tools/ielts-veri.js          (yazar)
             node tools/ielts-veri.js --denetle (yalnız doğrular, dosyaya dokunmaz) */
'use strict';
const fs = require('fs');
const path = require('path');
const KOK = path.join(__dirname, '..');
const CIKTI = path.join(KOK, 'supabase', 'migrations', '20261212b_ielts_icerik_veri.sql');

function satirlar() {
  const k = function (f) { return require(path.join(KOK, 'supabase', 'ielts', f)); };
  const L = k('icerik.js').satirlar.concat(k('icerik-2.js').satirlar, k('icerik-3.js').satirlar);
  /* Speaking ek konuları aynı bankaya (speaking-1) eklenir */
  const sp = L.find(function (r) { return r.id === 'speaking-1'; }), ek = k('icerik-3.js').SPEAKING_EK;
  if (sp && ek && !sp._ek) { sp.veri.part1 = sp.veri.part1.concat(ek.part1); sp.veri.part2 = sp.veri.part2.concat(ek.part2); Object.defineProperty(sp, '_ek', { value: 1 }); }
  return L;
}

/* metin karşılaştırması: kanıt parçası metinde BİREBİR geçmeli */
function metinHepsi(v, m) { var x = v.metinler.find(function (y) { return y.no === m; }); return x.paragraflar ? x.paragraflar.join('\n') : x.senaryo.filter(function (z) { return z.t; }).map(function (z) { return z.t; }).join('\n'); }

function denetle(liste) {
  const hata = [];
  const idler = new Set();
  liste.forEach(function (r) {
    if (!/^[a-z0-9-]+$/.test(r.id)) hata.push(r.id + ': id biçimi');
    if (idler.has(r.id)) hata.push(r.id + ': yinelenen id'); idler.add(r.id);
    if (r.bolum === 'reading' || r.bolum === 'listening') {
      const v = r.veri, a = r.anahtar, nolar = [];
      v.metinler.forEach(function (m) {
        m.gruplar.forEach(function (g) {
          if (g.nolar) nolar.push.apply(nolar, g.nolar);
          else for (let i = g.ilk; i <= g.son; i++) nolar.push(i);
          if (g.tip === 'bosluk') {
            const n = (g.satirlar.join(' ').match(/\{\d+\}/g) || []).length;
            if (n !== g.son - g.ilk + 1) hata.push(r.id + ': boşluk sayısı ' + g.ilk);
          }
          if (g.tip === 'baslik') for (let i = g.ilk; i <= g.son; i++) { if (!g.basliklar.some(function (b) { return b[0] === r.anahtar.cevap[i][0]; })) hata.push(r.id + ': başlık yok ' + i); }
          if (g.tip === 'sonek' || g.tip === 'ozellik' || g.tip === 'eslestir') for (let i = g.ilk; i <= g.son; i++) { if (!g.secenekler.some(function (b) { return b[0] === r.anahtar.cevap[i][0]; })) hata.push(r.id + ': seçenek yok ' + i); }
          if (g.tip === 'kutu') {
            const n = (g.metin.match(/\{\d+\}/g) || []).length;
            if (n !== g.son - g.ilk + 1) hata.push(r.id + ': kutu boşluk sayısı');
          }
        });
      });
      if (nolar.length !== v.soru) hata.push(r.id + ': soru sayısı ' + nolar.length);
      nolar.forEach(function (n, i) { if (n !== i + 1) hata.push(r.id + ': sıra bozuk ' + n); });
      nolar.forEach(function (n) {
        if (!a.cevap[n]) hata.push(r.id + ': cevap yok ' + n);
        if (!a.aciklama[n]) hata.push(r.id + ': açıklama yok ' + n);
        const k = a.kanit[n];
        if (!k) hata.push(r.id + ': kanıt yok ' + n);
        else if (metinHepsi(v, k.m).indexOf(k.s) < 0) hata.push(r.id + ': kanıt metinde yok ' + n);
      });
      /* tek kelime boşluk cevabı metinde geçmeli (kelime sınırı ONE WORD ONLY) */
      v.metinler.forEach(function (m) {
        m.gruplar.filter(function (g) { return g.tip === 'bosluk' || g.tip === 'kisa'; }).forEach(function (g) {
          for (let i = g.ilk; i <= g.son; i++) {
            a.cevap[i].forEach(function (c) { if (c.split(/\s+/).length > g.sinir) hata.push(r.id + ': kelime sınırı ' + i); });
            if (!a.cevap[i].some(function (c) { return metinHepsi(v, m.no).toLowerCase().indexOf(c.toLowerCase()) >= 0; })) hata.push(r.id + ': cevap metinde yok ' + i);
          }
        });
      });
    }
    if (r.bolum === 'listening') {
      const roller = r.veri.roller || {};
      r.veri.metinler.forEach(function (m) { m.senaryo.forEach(function (z, i) { if (z.t && !roller[z.k]) hata.push(r.id + ': rol yok ' + m.no + '/' + i); if (!z.t && !(z.bekle > 0)) hata.push(r.id + ': boş bölüt ' + m.no + '/' + i); }); });
      r.veri.metinler.forEach(function (m) { m.gruplar.filter(function (g) { return g.tip === 'plan'; }).forEach(function (g) { g.maddeler.forEach(function (x) { const c = r.anahtar.cevap[x.no][0]; if (!g.plan.harf.some(function (h) { return h.h === c; })) hata.push(r.id + ': plan harfi yok ' + x.no); }); }); });
    }
    if (r.bolum === 'task2') {
      const v = r.veri, ROL = ['giris', 'tez', 'konu', 'aciklama', 'ornek', 'sonuc', 'karsi'];
      const k = v.model.reduce(function (t, p) { return t + p.map(function (x) { return x.c; }).join(' ').split(/\s+/).length; }, 0);
      if (k < 250) hata.push(r.id + ': model 250 kelimeden kısa (' + k + ')');
      if (v.model.length < 4) hata.push(r.id + ': en az 4 paragraf');
      v.model.forEach(function (p) { p.forEach(function (x) { if (ROL.indexOf(x.r) < 0) hata.push(r.id + ': rol ' + x.r); }); });
      if (!v.model[0].some(function (x) { return x.r === 'tez'; })) hata.push(r.id + ': girişte tez yok');
      if (!v.cozum || !v.cozum.anahtar.length) hata.push(r.id + ': çözümleme yok');
    }
    if (r.bolum === 'kelime') {
      const v = r.veri, gor = {};
      if (v.desteler.length !== 12) hata.push(r.id + ': 12 deste olmalı');
      v.desteler.forEach(function (d) {
        if (d.k.length < 10) hata.push(r.id + ': deste kısa ' + d.id);
        d.k.forEach(function (w) {
          if (w.length !== 5) hata.push(r.id + ': alan eksik ' + w[0]);
          if (gor[w[0]]) hata.push(r.id + ': yinelenen kelime ' + w[0]); gor[w[0]] = 1;
          if (w[4].toLowerCase().indexOf(w[0].toLowerCase().split(' ')[0].slice(0, 5)) < 0) hata.push(r.id + ': örnekte kelime yok ' + w[0]);
        });
      });
    }
    if (r.bolum === 'speaking') {
      const v = r.veri;
      v.part1.forEach(function (t) { if (t.sorular.length < 3) hata.push(r.id + ': part1 ' + t.konu); });
      v.part2.forEach(function (c) { if (c.madde.length !== 3 || c.part3.length < 3) hata.push(r.id + ': kart ' + c.id); });
    }
    if (r.bolum === 'task1') {
      const v = r.veri;
      if (!v.soru || !v.grafik || !v.model || !v.overview) hata.push(r.id + ': eksik alan');
      if (v.overview.filter(function (o) { return o.dogru; }).length !== 1) hata.push(r.id + ': tek doğru overview');
      const k = v.model.reduce(function (s, p) { return s + p.map(function (x) { return x.c; }).join(' ').split(/\s+/).length; }, 0);
      if (k < 150) hata.push(r.id + ': model 150 kelimeden kısa (' + k + ')');
    }
  });
  return hata;
}

function q(s) { return "'" + String(s).replace(/'/g, "''") + "'"; }
function j(o) { return q(JSON.stringify(o)) + '::jsonb'; }

function sql(liste) {
  const bas = [
    '-- ==========================================================================',
    '-- Acadex: IELTS içerik SATIRLARI (12.12.2026)',
    '-- ÜRETİLMİŞ DOSYA: elle düzenleme. Kaynak supabase/ielts/icerik.js → node tools/ielts-veri.js',
    '-- Önce 20261212_ielts_icerik.sql. Tekrar çalıştırmak güvenli (upsert).',
    '-- İçerik özgündür; grafik verileri kurgusaldır.',
    '-- ==========================================================================',
    ''
  ];
  const govde = liste.map(function (r) {
    return 'insert into public.ielts_icerik (id, bolum, baslik, sira, veri, anahtar, aktif, updated_at) values (' +
      [q(r.id), q(r.bolum), q(r.baslik), String(r.sira || 0), j(r.veri), r.anahtar ? j(r.anahtar) : 'null', 'true', 'now()'].join(', ') + ')\n' +
      '  on conflict (id) do update set bolum = excluded.bolum, baslik = excluded.baslik, sira = excluded.sira, veri = excluded.veri, anahtar = excluded.anahtar, aktif = true, updated_at = now();';
  });
  return bas.concat(govde).join('\n') + '\n';
}

module.exports = { denetle: denetle, sql: sql, satirlar: satirlar, CIKTI: CIKTI };

if (require.main === module) {
  const liste = satirlar(), h = denetle(liste);
  if (h.length) { console.error('IELTS içerik hatası:\n  ' + h.join('\n  ')); process.exit(1); }
  if (process.argv.indexOf('--denetle') >= 0) { console.log('IELTS içerik geçerli: ' + liste.length + ' satır'); process.exit(0); }
  fs.writeFileSync(CIKTI, sql(liste).replace(/\r?\n/g, '\r\n'));
  console.log('yazıldı: ' + path.relative(KOK, CIKTI) + ' (' + liste.length + ' satır)');
}
