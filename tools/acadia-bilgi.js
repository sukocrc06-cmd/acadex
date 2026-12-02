/* ==========================================================================
   ACADEX · Acadia bilgi tabanı üretici (tools/acadia-bilgi.js), 04.12.2026
   cad/atolye/dersler/*.js paketlerini (16 ders + ek.js ek konular + derin.js derinleş katmanı) Node içinde
   yükler, aramaya uygun parçalara böler ve supabase/migrations/20261204b_acadia_bilgi_veri.sql dosyasını yazar.

   Parça türleri: anlatim (konu anlatımı, ≤900 karakterlik pencereler) · alt (alt başlık) · kavram · kural ·
                  olay (stüdyo durumu + çözüm) · gorus (tartışma) · soru (kontrol sorusu + doğru cevap + açıklama) ·
                  ileri · ornek (çözümlü örnek) · hata (sık yapılan hata → doğrusu) · vaka
   Kimlik: <konu_id>:<tür>:<sıra>; konu_id Atölye'deki k.id ile aynı (<paket>-<bölüm>-<sıra>, ek konular kitabın sonunda).
   `ozet_hash` metin değişince değişir; veri dosyası çalışınca o satırın gömmesi (gomme) silinir ve yeniden hesaplanır.

   Kullanım:  node tools/acadia-bilgi.js            → SQL dosyasını yazar, özet basar
              node tools/acadia-bilgi.js --json     → parçaları stdout'a JSON olarak yazar
   Ders paketi değişince yeniden çalıştır ve SQL dosyasını SQL Editor'da uygula.
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const KOK = path.join(__dirname, '..');
const DERS = path.join(KOK, 'cad', 'atolye', 'dersler');
const CIKTI = path.join(KOK, 'supabase', 'migrations', '20261204b_acadia_bilgi_veri.sql');
const PAKETLER = ['cizim', 'temel', 'yapi', 'tarih', 'fizik', 'tasiyici', 'mevzuat', 'kuram', 'malzeme', 'kent', 'bina', 'restorasyon', 'metraj', 'meslek', 'enerji', 'bim'];
const PENCERE = 900;

const temiz = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
/* uzun metni cümle sınırında ≤PENCERE parçalara böl */
const bol = (metin) => {
  const c = temiz(metin).match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) || [];
  const out = []; let cur = '';
  for (const s of c) { if (cur && (cur + ' ' + s).length > PENCERE) { out.push(cur.trim()); cur = ''; } cur += (cur ? ' ' : '') + s.trim(); }
  if (cur.trim()) out.push(cur.trim());
  return out;
};

/* paketleri yükle */
const yukle = () => {
  const win = {}; win.window = win; vm.createContext(win);
  const calistir = (f) => vm.runInContext(fs.readFileSync(path.join(DERS, f), 'utf8'), win, { filename: f });
  calistir('derin.js'); calistir('ek.js');
  for (const p of PAKETLER) calistir(p + '.js');
  const P = win.ATL_PAKET || {}, EK = win.ATL_EK || {}, DERIN = win.ATL_DERIN || {};
  return { P, EK, DERIN };
};

const parcala = () => {
  const { P, EK, DERIN } = yukle(), L = [];
  const ekle = (k, d, tur, sira, baslik, metin) => { metin = temiz(metin); if (metin.length < 12) return; L.push({ id: `${k.id}:${tur}:${sira}`, ders: d.id, ders_ad: temiz(d.ad), konu_id: k.id, konu_ad: temiz(k.ad), tur, baslik: temiz(baslik).slice(0, 200), metin: metin.slice(0, 2400) }); };
  for (const id of PAKETLER) {
    const d = P[id]; if (!d) throw new Error('paket yok: ' + id);
    d.id = id;
    const kitap = d.kitap.concat(EK[id] || []);
    kitap.forEach((b, i) => b.k.forEach((k, j) => {
      k.id = `${id}-${i}-${j}`;
      bol(k.a).forEach((p, n) => ekle(k, d, 'anlatim', n, k.ad + (n ? ' (' + (n + 1) + ')' : ''), p));
      (k.alt || []).forEach((a, n) => ekle(k, d, 'alt', n, a[0], a[0] + ': ' + a[1]));
      (k.kv || []).forEach((v, n) => ekle(k, d, 'kavram', n, v[0], v[0] + ': ' + v[1]));
      if ((k.m || []).length) ekle(k, d, 'kural', 0, k.ad + ' · kurallar ve ölçüler', k.m.map((m) => m[0] + ': ' + m[1]).join(' · '));
      if (k.o) ekle(k, d, 'olay', 0, k.ad + ' · stüdyoda bir durum', 'Durum: ' + k.o[0] + ' Çözüm: ' + k.o[1]);
      (k.gor || []).forEach((g, n) => ekle(k, d, 'gorus', n, g[0], g[0] + ': ' + (g[1] || []).map((x) => x[0] + ' — ' + x[1]).join(' · ') + (g[2] ? ' Değerlendirme: ' + g[2] : '')));
      (k.t || []).forEach((q, n) => { if (q && q[1] && q[1][q[2]] != null) ekle(k, d, 'soru', n, q[0], 'Soru: ' + q[0] + ' Doğru cevap: ' + q[1][q[2]] + (q[3] ? ' Açıklama: ' + q[3] : '')); });
      const dr = DERIN[k.ad];
      if (dr) {
        (dr.il || []).forEach((x, n) => ekle(k, d, 'ileri', n, x[0], x[0] + ': ' + x[1]));
        if (dr.coz) ekle(k, d, 'ornek', 0, k.ad + ' · çözümlü örnek', 'Soru: ' + dr.coz.s + ' Çözüm: ' + (dr.coz.a || []).join(' ') + (dr.coz.c ? ' Sonuç: ' + dr.coz.c : ''));
        if ((dr.ha || []).length) ekle(k, d, 'hata', 0, k.ad + ' · sık yapılan hatalar', dr.ha.map((h) => 'Yanlış: ' + h[0] + ' → Doğrusu: ' + h[1]).join(' · '));
        if (dr.va) ekle(k, d, 'vaka', 0, dr.va.ad, dr.va.ad + (dr.va.yer ? ' (' + dr.va.yer + ')' : '') + ': ' + dr.va.m + (dr.va.d ? ' Ders: ' + dr.va.d : ''));
      }
    }));
  }
  const say = new Set(); for (const x of L) { if (say.has(x.id)) throw new Error('yinelenen kimlik: ' + x.id); say.add(x.id); x.ozet_hash = hash(x.baslik + '\n' + x.metin); }
  return L;
};

/* SQL: dolar tırnağı; içerikte etiket geçerse daha uzun etiket */
const dq = (s) => { let t = 'acb'; while (s.includes('$' + t + '$')) t += 'x'; return '$' + t + '$' + s + '$' + t + '$'; };
const sqlYaz = (L) => {
  const satir = L.map((x) => `(${dq(x.id)}, ${dq(x.ders)}, ${dq(x.ders_ad)}, ${dq(x.konu_id)}, ${dq(x.konu_ad)}, ${dq(x.tur)}, ${dq(x.baslik)}, ${dq(x.metin)}, ${dq(x.ozet_hash)})`);
  const parca = []; for (let i = 0; i < satir.length; i += 200) parca.push(satir.slice(i, i + 200));
  return `-- ==========================================================================
-- ACADEX · Acadia bilgi tabanı VERİSİ (OTOMATİK ÜRETİLDİ — elle düzenleme)
-- Üretici: node tools/acadia-bilgi.js · ${L.length} parça · ${new Set(L.map((x) => x.konu_id)).size} konu · 16 ders
-- Önce 20261204_acadia_bilgi_hafiza.sql çalıştırılmış olmalı. Tekrar çalıştırılabilir:
-- metni değişen parçanın gömmesi silinir (acadia-mimar onu kendiliğinden yeniden hesaplar);
-- kaynaktan kalkan Atölye parçaları silinir.
-- ==========================================================================
begin;
${parca.map((p) => `insert into public.acadia_bilgi (id, ders, ders_ad, konu_id, konu_ad, tur, baslik, metin, ozet_hash) values
${p.join(',\n')}
on conflict (id) do update set ders = excluded.ders, ders_ad = excluded.ders_ad, konu_id = excluded.konu_id, konu_ad = excluded.konu_ad, tur = excluded.tur,
  baslik = excluded.baslik, metin = excluded.metin,
  gomme = case when public.acadia_bilgi.ozet_hash is distinct from excluded.ozet_hash then null else public.acadia_bilgi.gomme end,
  ozet_hash = excluded.ozet_hash, guncel = now();`).join('\n')}
delete from public.acadia_bilgi where kaynak = 'atolye' and not (id = any (array[${L.map((x) => dq(x.id)).join(',')}]::text[]));
commit;
`;
};

if (require.main === module) {
  const L = parcala();
  if (process.argv.includes('--json')) { process.stdout.write(JSON.stringify(L)); process.exit(0); }
  const s = sqlYaz(L); fs.writeFileSync(CIKTI, s, 'utf8');
  const t = {}; L.forEach((x) => { t[x.tur] = (t[x.tur] || 0) + 1; });
  console.log(`${path.relative(KOK, CIKTI)}: ${L.length} parça, ${new Set(L.map((x) => x.konu_id)).size} konu, ${(s.length / 1024).toFixed(0)} KB · ${JSON.stringify(t)}`);
}
module.exports = { parcala, sqlYaz, bol, PAKETLER };
