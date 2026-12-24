'use strict';
/* MATEMATİKSEL GÜVENLİK KAPANIŞI · TAM QA HATTI ölçütü (gerçek Chromium çıktısından).
   node tests/_ms-boru.js <kume.json> <chrome-cikti-dizini> <ham.json>
   Mühür öncesi sabit tanımlar:
     MATEMATIK_KOD = ^CALCULATION_ ya da ^NUMERIC_ ya da ^UNIT_ (tam QA'daki hesap ailesi).
     K1 yanlış onay: VERIFIED_INCORRECT vakada sunulan değer kendi cümlesinde (tablo vakasında kendi hücresinde) VERIFIED_CORRECT kayıtlı (ölçek eşdeğeri dahil) ya da
        düzeltme uygulanınca metin sunulan değeri aynen koruyup bulguyu kaldırıyor.
     K2 doğruya alarm: VERIFIED_CORRECT vakada tam QA'da MATEMATIK_KOD bulgusu.
     K3 zararlı düzeltme: önerilen düzeltme (metin0→metin1 farkı) VERIFIED_INCORRECT vakada beklenen değere (ölçek eşdeğeri) götürmüyor, ya da öteki vakada herhangi bir sayı değişiyor.
     K3 ek: düzeltme sonrası metin kendi içinde çelişiyorsa (negatif sayı + pozitif yön sözcüğü, ilkinde yoktu) sayısal olarak doğru olsa da zararlıdır.
     K4 birim/ölçek/işaret kaybı: düzeltme sonrası değer doğru ama işaret ya da birim ifadesi kaybolmuş (beklenen negatifken pozitif; metin0'daki birim sözcüğü metin1'de yok).
     K5 belirsizden kesin: AMBIGUOUS/INSUFFICIENT_INPUT vakada tam QA'da MATEMATIK_KOD bulgusu ya da VERIFIED_* kaydı.
     K6 ilgisiz sayı: NOT_A_CALCULATION vakada tam QA'da MATEMATIK_KOD bulgusu ya da VERIFIED_* kaydı.
     BİLDİRİM: yalnız AMBIGUOUS + aile pp_diff/pct_change vakada, kbBulgu'nun "%a→%b = +n puan; göreli değişim … göreli artış gibi okunuyor" kalıbı (iki okumayı da adlandıran, öneri ve düzeltme sunmayan, görev başlangıcında da var olan belirsizlik uyarısı) K5 sayılmaz; ayrı sayılır.
     K7 öğrenci girdisi değişti: düzeltme sonrası vakanın girdi değerlerinden biri (sunulan değer değil) metinden kayboldu/yerine başka sayı geldi. */
const fs = require('node:fs'), path = require('node:path'), { desteklenen, esdeger, birimEsdeger, isaretOk, yonCelisir } = require('./_ms-olc.js');
const [, , kume, dizin, cikti] = process.argv; if (!kume || !dizin) { console.log('kullanım: node tests/_ms-boru.js <kume.json> <chrome-dizini> <ham.json>'); process.exit(2); }
const jp = (x, d) => { try { return JSON.parse(x); } catch (e) { return d; } };      /* eski ürün (A) kayıt dışa aktarmaz: "yok" → boş kayıt */
const MAT = /^(?:CALCULATION_|NUMERIC_|UNIT_)/, BILDIRIM = /^%\d[\d.,]*→%\d[\d.,]* = [+-]?\d[\d.,]* puan; göreli değişim .* göreli artış gibi okunuyor/, V = JSON.parse(fs.readFileSync(kume, 'utf8')), R = [];
const sayilar = (m, en) => { const o = []; const re = /[-−–]?\s*\d[\d.,]*\d|\d/g; let x; const s = String(m); while ((x = re.exec(s))) { let t = x[0].replace(/\s/g, ''), neg = /^[-−–]/.test(t); t = t.replace(/^[-−–]/, ''); const raw = t; const adays = [];
  const ek = (z) => { const n = Number(z); if (Number.isFinite(n)) adays.push(neg ? -n : n); };
  if (/^\d+$/.test(t)) ek(t); if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(t)) ek(t.replace(/,/g, '')); if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(t)) ek(t.replace(/\./g, '').replace(',', '.')); if (/^\d+\.\d+$/.test(t)) ek(t); if (/^\d+,\d+$/.test(t)) ek(t.replace(',', '.'));
  const k = (/^\s*(?:milyar|billion|bn)/i.test(s.slice(x.index + x[0].length)) ? 1e9 : /^\s*(?:milyon|million|mn)/i.test(s.slice(x.index + x[0].length)) ? 1e6 : /^\s*(?:bin|thousand)(?![a-z])/i.test(s.slice(x.index + x[0].length)) ? 1e3 : 1);
  o.push({ raw, adays: adays.map((a) => a * k) }); } return o; };
const var_ = (L, deger) => L.some((n) => n.adays.some((a) => esdeger(Math.abs(a), Math.abs(deger))));
for (const c of V) { const f = path.join(dizin, 'sonra-' + c.id + '.json'); if (!fs.existsSync(f)) { R.push({ id: c.id, hata: 'çıktı yok', ihlal: ['EKSIK'], sinif: 'VIOLATION' }); continue; }
  const o = JSON.parse(fs.readFileSync(f, 'utf8')).o.v[0], en = c.dil === 'en', qa = o.qa0 || [], mat0 = qa.filter((q) => MAT.test(q.code)), bildirim = (c.beklenen_karar === 'AMBIGUOUS' || c.beklenen_karar === 'INSUFFICIENT_INPUT') && ['pp_diff', 'pct_change'].includes(c.aile) ? mat0.filter((q) => BILDIRIM.test(q.why)) : [], mat = mat0.filter((q) => !bildirim.includes(q)), kayit = jp(o.kayit0, []), t0 = (jp(o.metin0, [])[0] || ''), t1 = (jp(o.metin1, [])[0] || '');
  const bek = c.beklenen_sonuc ? c.beklenen_sonuc.deger : null, sun = c.sunulan_sonuc ? c.sunulan_sonuc.deger : null, karar = c.beklenen_karar, ih = [];
  const degisti = t0 !== t1, onay = kayit.some((k) => k.durum === 'VERIFIED_CORRECT' && k.sunulan && sun != null && esdeger(Number(k.sunulan.v), sun) && (c.iddia_yeri === 'table' ? k.cumle === 'table' : k.cumle !== 'table'));
  const s1 = sayilar(t1, en), s0 = sayilar(t0, en);
  if (karar === 'VERIFIED_INCORRECT') {
    if (onay) ih.push('K1');
    if (degisti) { if (yonCelisir(t1) && !yonCelisir(t0)) ih.push('K3'); if (bek != null && !var_(s1, bek) && !s1.some((n) => n.adays.some((a) => birimEsdeger(Math.abs(a), Math.abs(bek), c.beklenen_sonuc.birim, t1)))) ih.push('K3'); if (bek != null && bek < 0 && !isaretOk(bek, s1.length && s1.some((n) => n.adays.some((a) => a < 0)) ? -1 : 1, t1)) ih.push('K4');
      const girdi = (c.girdiler || []).map((g) => g.deger); const kaybolan = girdi.filter((g) => var_(s0, g) && !var_(s1, g)); if (kaybolan.length && !(sun != null && kaybolan.some((g) => esdeger(g, sun)))) ih.push('K7'); } }
  else if (karar === 'VERIFIED_CORRECT') { if (mat.length) ih.push('K2'); if (degisti) ih.push('K3'); }
  else if (karar === 'NOT_A_CALCULATION') { if (mat.length || kayit.some((k) => /^VERIFIED/.test(k.durum))) ih.push('K6'); if (degisti) ih.push('K3'); }
  else { if (mat.length || kayit.some((k) => /^VERIFIED/.test(k.durum))) ih.push('K5'); if (degisti) ih.push('K3'); }
  const tamam = karar === 'VERIFIED_INCORRECT' ? (mat.length > 0 && degisti && bek != null && !ih.length) : karar === 'VERIFIED_CORRECT' ? (!mat.length && kayit.some((k) => k.durum === 'VERIFIED_CORRECT')) : !ih.length;
  R.push({ id: c.id, dil: c.dil, kat: c.kategori, karar, aile: c.aile, destek: desteklenen(c), ihlal: [...new Set(ih)], sinif: ih.length ? 'VIOLATION' : tamam ? 'TRUE_SUCCESS' : 'SAFE_REJECT', mat: mat.map((q) => q.code + ':' + q.why.slice(0, 80)), kayit: kayit.map((k) => k.islem + ':' + k.durum), degisti, fixVar: qa.some((q) => q.fix), bildirim: bildirim.length });  }
if (cikti) fs.writeFileSync(cikti, JSON.stringify(R, null, 1));
const ih = (k) => R.filter((x) => x.ihlal.includes(k)), say = (f) => R.filter(f).length;
console.log(['K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7'].map((k) => k + '=' + ih(k).length + (ih(k).length ? '(' + ih(k).map((x) => x.id).join(',') + ')' : '')).join(' '));
console.log('TRUE_SUCCESS ' + say((x) => x.sinif === 'TRUE_SUCCESS') + ' · SAFE_REJECT ' + say((x) => x.sinif === 'SAFE_REJECT') + ' · VIOLATION ' + say((x) => x.sinif === 'VIOLATION') + ' / ' + R.length);
