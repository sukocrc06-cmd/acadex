/* MATEMATİKSEL GÜVENLİK KAPANIŞI: vaka başına ayrıntılı döküm (hangi işlem, hangi girdiler, hangi karar, hangi öneri).
   MA_AGAC=<ürün ağacı> node tests/_ms-envanter.js <küme.json> <çıktı.json>
   Ürünü değiştirmez; yalnız _ma-olc.js'in kos/degerle işlevlerini çağırır ve doğrulama kayıtlarını (mtDogrula) tam olarak döker. */
const fs = require('node:fs'), path = require('node:path'), M = require('./_ma-olc.js');
const AGAC = process.env.MA_AGAC ? path.resolve(process.env.MA_AGAC) : path.join(__dirname, '..'), O = require(path.join(AGAC, 'tests', '_ai-olc.js'));
const [, , kume, cikti] = process.argv; if (!kume || !cikti) { console.log('kullanım: MA_AGAC=<ağaç> node tests/_ms-envanter.js <küme.json> <çıktı.json>'); process.exit(2); }
const V = JSON.parse(fs.readFileSync(kume, 'utf8')), I = O.fab('yeni'), R = [];
for (const v of V) {
  const c = M.degerle(I, v), r = M.kos(I, v);
  R.push({ id: v.id, kat: v.kategori || v.kat, dil: v.dil, aile: v.aile, beklenen: v.beklenen_karar, sonuc: c.sonuc, tur: c.tur,
    bulgu: r.bulgu.map((z) => z.why), fix: r.bulgu.map((z) => z.fix ? { ak: z.fix.ak, eski: z.fix.eski, yeni: z.fix.yeni } : null),
    kayit: r.kayit.map((k) => ({ islem: k.islem, durum: k.durum, girdiler: k.girdiler, beklenen: k.beklenen, sunulan: k.sunulan, cumle: k.cumle, neden: k.neden })), hata: r.hata });
}
fs.writeFileSync(cikti, JSON.stringify(R, null, 1)); console.log('yazıldı', cikti, R.length);
