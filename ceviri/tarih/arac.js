/* ACADEX ÇEVİRİ · tarihçi araçları (arac.js): hicrî / rumî / miladî takvim, ebced, rakam, tamlama, belge ve yazı türleri. Saf hesap, dışarı veri göndermez. */
(function (k, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else k.TARAC = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict'; const bol = Math.floor;
  /* ---------- Jülyen gün sayısı ---------- */
  const greg = (y, m, d) => { const a = bol((14 - m) / 12), Y = y + 4800 - a, M = m + 12 * a - 3; return d + bol((153 * M + 2) / 5) + 365 * Y + bol(Y / 4) - bol(Y / 100) + bol(Y / 400) - 32045; };
  const jul = (y, m, d) => { const a = bol((14 - m) / 12), Y = y + 4800 - a, M = m + 12 * a - 3; return d + bol((153 * M + 2) / 5) + 365 * Y + bol(Y / 4) - 32083; };
  const ters = (J, g) => { let b = 0, c; if (g) { const a = J + 32044; b = bol((4 * a + 3) / 146097); c = a - bol(146097 * b / 4); } else c = J + 32082; const d = bol((4 * c + 3) / 1461), e = c - bol(1461 * d / 4), m = bol((5 * e + 2) / 153); return { y: 100 * b + d - 4800 + bol(m / 10), a: m + 3 - 12 * bol(m / 10), g: e - bol((153 * m + 2) / 5) + 1 }; };
  const GREG0 = greg(1582, 10, 15), mil = (J) => ({ ...ters(J, J >= GREG0), tk: J >= GREG0 ? 'g' : 'j' }), milJ = (y, m, d) => { const G = greg(y, m, d); return G >= GREG0 ? G : jul(y, m, d); };
  /* hicrî: 30 yıllık çevrimli çizelge takvimi (artık yıllar 2 5 7 10 13 16 18 21 24 26 29). Belgelerde hilal gözleme dayandığından ±1–2 gün oynar. */
  const hicJ = (y, m, d) => d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + bol((3 + 11 * y) / 30) + 1948439, hic = (J) => { const y = bol((30 * (J - 1948440) + 10646) / 10631), m = Math.min(12, Math.ceil((J - (29 + hicJ(y, 1, 1))) / 29.5) + 1); return { y, a: m, g: J - hicJ(y, m, 1) + 1 }; };
  /* rumî (malî): yıl 1 Mart'ta başlar, günler Jülyen'e göre. 16 Şubat 1332'yi 1 Mart 1333 izledi (1917, Gregoryen gün); 1 Ocak 1334 = 1 Ocak 1918. 1 Ocak 1926'da kalktı. */
  const R1 = greg(1917, 3, 1), R2 = greg(1918, 1, 1), RSON = greg(1925, 12, 31);
  const rum = (J) => { if (J >= R2) { const t = ters(J, true); return { ...t, y: t.y - 584, son: J > RSON }; } if (J >= R1) { const t = ters(J, true); return { ...t, y: 1333 }; } const t = ters(J, false); return { ...t, y: t.a >= 3 ? t.y - 584 : t.y - 585 }; };
  const rumJ = (y, m, d) => { if (y >= 1334) return greg(y + 584, m, d); if (y === 1333) return m >= 3 ? greg(1917, m, d) : null; const J = jul(m >= 3 ? y + 584 : y + 585, m, d); return J < R1 ? J : null; };
  const AY = { m: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], h: ['Muharrem', 'Safer', 'Rebiülevvel', 'Rebiülâhir', 'Cemaziyelevvel', 'Cemaziyelâhir', 'Receb', 'Şaban', 'Ramazan', 'Şevval', 'Zilkade', 'Zilhicce'], r: ['Kânunusani (Ocak)', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Teşrinievvel (Ekim)', 'Teşrinisani (Kasım)', 'Kânunuevvel (Aralık)'] };
  /* belgelerde ay kısaltmaları */
  const AYKIS = ['م', 'ص', 'را', 'ر', 'جا', 'ج', 'ب', 'ش', 'ن', 'ل', 'ذا', 'ذ'];
  const GUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const uz = (t, y, m) => (t === 'h' ? hicJ(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1) - hicJ(y, m, 1) : t === 'm' ? milJ(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1) - milJ(y, m, 1) : y < 1333 ? jul(2000, m + 1 > 12 ? 1 : m + 1, 1) && [31, (m === 2 && (y + 585) % 4 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] : new Date(Date.UTC(y + 584, m, 0)).getUTCDate());
  function cevir(tur, y, m, d) { y = +y; m = +m; d = +d; if (!(y > 0 && m >= 1 && m <= 12 && d >= 1) || y > 3000) return { hata: 'Gün, ay ve yılı yaz.' }; if (tur === 'm' && y === 1582 && m === 10 && d > 4 && d < 15) return { hata: 'Batı takviminde 5–14 Ekim 1582 günleri yoktur.' }; if (tur === 'r' && ((y === 1332 && m === 2 && d > 15) || (y === 1333 && m < 3))) return { hata: 'Bu gün rumî takvimde yoktur: 15 Şubat 1332’den sonra 1 Mart 1333 geldi.' }; if (d > uz(tur, y, m)) return { hata: `Bu ay ${uz(tur, y, m)} gün.` };
    const J = tur === 'h' ? hicJ(y, m, d) : tur === 'r' ? rumJ(y, m, d) : milJ(y, m, d); if (J === null) return { hata: 'Bu tarih rumî takvimde yok.' }; return { J, m: mil(J), h: J >= 1948440 ? hic(J) : null, r: J >= jul(1677, 3, 1) ? rum(J) : null, gun: GUN[((J % 7) + 7) % 7] }; }
  /* yalnız yıl biliniyorsa: aralık */
  function yil(tur, y) { y = +y; if (!(y > 0) || y > 3000) return null; let a, b; if (tur === 'h') { a = hicJ(y, 1, 1); b = hicJ(y + 1, 1, 1) - 1; } else if (tur === 'r') { a = y >= 1334 ? greg(y + 584, 1, 1) : y === 1333 ? R1 : jul(y + 584, 3, 1); b = y >= 1334 ? greg(y + 584, 12, 31) : y === 1333 ? R2 - 1 : Math.min(jul(y + 585, 3, 1), R1) - 1; } else { a = milJ(y, 1, 1); b = milJ(y + 1, 1, 1) - 1; } return { bas: a, son: b, m: [mil(a), mil(b)], h: a >= 1948440 ? [hic(a), hic(b)] : null, r: a >= jul(1677, 3, 1) ? [rum(a), rum(b)] : null }; }
  const yaz = (t, x) => (x ? `${x.g} ${AY[t][x.a - 1]} ${x.y}` : '');

  /* ---------- ebced (büyük ebced) ---------- */
  const EB = { ا: 1, آ: 1, أ: 1, إ: 1, ب: 2, پ: 2, ج: 3, چ: 3, د: 4, ه: 5, ة: 5, ۀ: 5, ە: 5, و: 6, ؤ: 6, ز: 7, ژ: 7, ح: 8, ط: 9, ی: 10, ي: 10, ى: 10, ئ: 10, ك: 20, ک: 20, گ: 20, ڭ: 20, ل: 30, م: 40, ن: 50, س: 60, ع: 70, ف: 80, ص: 90, ق: 100, ر: 200, ش: 300, ت: 400, ث: 500, خ: 600, ذ: 700, ض: 800, ظ: 900, غ: 1000 }, NOKTALI = 'بپجچزژینقفشتثخذضظغي';
  function ebced(s) { const L = [...String(s).normalize('NFC')].filter((c) => EB[c]).map((c) => ({ h: c, d: EB[c], n: NOKTALI.includes(c) })), t = (F) => L.filter(F).reduce((a, x) => a + x.d, 0); return { harfler: L, tam: t(() => true), noktali: t((x) => x.n), noktasiz: t((x) => !x.n) }; }

  /* ---------- rakamlar ---------- */
  const ARR = '٠١٢٣٤٥٦٧٨٩'; const rakam = (s) => (/[٠-٩۰-۹]/.test(s) ? String(s).replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x6F0) : String(s).replace(/\d/g, (c) => ARR[c]));
  /* siyakat rakamları (Unicode Ottoman Siyaq Numbers 1ED01…): sayı basamak işaretlerine ayrılır */
  function siyakat(n) { n = Math.floor(+n); if (!(n > 0) || n > 99999) return null; const o = []; [[10000, 0x1ED25], [1000, 0x1ED1C], [100, 0x1ED13], [1, 0x1ED01], [10, 0x1ED0A]].forEach(([b, k]) => { const h = bol(n / b) % 10; if (h) o.push({ d: h * b, c: String.fromCodePoint(k + h - 1) }); }); return o; }

  /* ---------- tamlama: hukuk-ı umumiye → "genel haklar" ---------- */
  const izafet = /-(?:y?[ıiuü])\s+/;
  function tamlama(s, anlam) { s = String(s).trim().replace(/[’`]/g, "'").replace(/\s+/g, ' '); if (!s) return null; const ar = s.match(/^(.+?)(?:-?[üuiı]'?|'?[üu]')[l]-?(.+)$/i); let P = s.split(izafet), tur = 'Farsça tamlama'; if (P.length < 2) { const m = s.match(/^([^\s'-]+?)[-']?[üuiı]'(?:l|n|r|s|ş|t|d|z)-?(.+)$/i); if (!m) return { hata: 'Tamlamayı tire ile yaz: hukuk-ı umumiye, dârü’l-fünûn gibi.' }; P = [m[1], m[2]]; tur = 'Arapça tamlama'; } const L = P.map((p) => ({ p, ...(anlam(p) || {}) })); const kisa = (x) => (x.an || x.p).split(/[;,]/)[0].replace(/\(.*?\)/g, '').trim(); return { tur, parca: L, sira: L.map((x) => x.p), duzen: [...L].reverse().map(kisa), sifat: !!(L[L.length - 1].sifat) }; }

  /* ---------- rehber ---------- */
  const BELGE = [
    ['Ferman', 'Padişahın buyruğu', 'Tuğra taşır. "Nişân-ı şerîf…", "hüküm ki", "buyurdum ki".', 'Kime yazıldı (elkab), olay (nakil), buyruk (emir), tehdit ve onay, tarih, yer.', 'k-ferman'],
    ['Berat', 'Görev, gelir ya da ayrıcalık verme belgesi', 'Tuğralıdır. "Bu berât-ı hümâyûnu verdim ve buyurdum ki".', 'Kime, hangi görev ve hangi gelir verildi.', 'k-berat'],
    ['Hatt-ı hümayun', 'Padişahın kendi el yazısıyla buyruğu ya da notu', 'Çoğu kez belgenin üst boşluğundadır: "Mûcebince amel oluna".', 'Kısa ve tarihsiz olabilir; altındaki belgeyle birlikte okunur.', 'gulhane'],
    ['İrade', '19. yüzyılda padişah kararının mabeyn başkâtibi yazısıyla bildirilmesi', '"İrâde-i seniyye-i hazret-i pâdişâhî müteallik buyurulmuş".', 'Asıl konu üstteki arz tezkiresindedir.'],
    ['Mühimme kaydı', 'Divan-ı Hümayun kararlarının defter sureti', '"… beylerbeyisine hüküm ki", "… kadısına hüküm ki".', 'Tuğra yoktur; kayıt özetlenmiş olabilir.', 'k-hukum'],
    ['Telhis ve takrir', 'Sadrazamın padişaha sunduğu özet', '"Şevketlü, kerâmetlü, kudretlü pâdişâhım".', 'Üstünde hatt-ı hümayun aranır.'],
    ['Buyruldu', 'Sadrazam, vezir ya da beylerbeyi emri', '"Buyuruldu" sözü ve pençe ya da mühür.', 'Çoğu kez arzuhalin üstüne yazılır.'],
    ['Arzuhal', 'Halkın dilekçesi', '"Ma’rûz-ı çâker-i kemîneleridir ki" … "emr ü fermân hazret-i men lehü’l-emrindir".', 'Dilekçe sahibi en altta, "bende" sözüyle imzalar.', 'k-arzuhal'],
    ['Hüccet', 'Kadının, hüküm içermeyen tanıklık belgesi', '"Meclis-i şer’de ikrar edip", "bi’t-taleb ketb olundu".', 'Üstte kadının onayı, altta şahitler (şühûdü’l-hâl).', 'k-huccet'],
    ['İlam', 'Kadının hükmünü bildiren belge', '"Ma’rûz-ı dâî-i devâm-ı ömürleridir ki".', 'Hüccetten farkı hüküm içermesi; imza alttadır.'],
    ['Şer’iyye sicili', 'Kadı mahkemesinin defteri', 'Hüccet, ilam, tereke, vakfiye ve gelen fermanların sureti art arda durur.', 'Sosyal ve ekonomik tarihin ana kaynağı.', 'k-huccet'],
    ['Tahrir defteri', 'Nüfus ve vergi sayımı', 'Karye (köy), hâne, mücerred, hâsıl başlıkları.', 'Köy adı, vergi yükümlüleri, ürünlere göre gelir. Rakamlar siyakat olabilir.', 'k-tahrir'],
    ['Temettuat defteri', '1844–45 gelir sayımı', 'Hane hane mal, hayvan, toprak ve yıllık gelir.', '19. yüzyıl köy ve mahalle araştırmalarının kaynağı.'],
    ['Tereke kaydı', 'Ölenin mal dökümü ve paylaşımı', '"Fevt olan …’in terekesidir ki zikr olunur".', 'Mal, adet, değer; sonunda borç ve hisse bölümü.'],
    ['Vakfiye', 'Vakıf kuruluş senedi', 'Uzun Arapça hamdele ile başlar; "vakf-ı sahîh-i şer’î ile vakf ettim".', 'Vakfedilen mal, şartlar, mütevelli, dua ve beddua.'],
    ['Fetva', 'Müftünün hukuki görüşü', 'Zeyd, Amr, Hind adları; "el-cevâb".', 'Hüküm değil görüştür; olay soruda gizlidir.', 'k-fetva']
  ];
  const YAZI = [
    ['Nesih', 'Kitap ve matbu yazı. Harfler ayrı ve okunaklı.', 'Buradan başla: gazete, basılı kitap.'],
    ['Rika', '19. yüzyıldan sonra günlük el yazısı ve resmî yazışma. Noktalar çizgiye döner, "sin" dişsiz uzar.', 'İkinci adım: mektup, arzuhal, 19–20. yüzyıl arşivi.'],
    ['Talik', 'Şiir yazmaları, kadı sicilleri ve fetvalar. Harfler sağdan sola aşağı eğilir.', 'Şer’iyye sicili çalışacaklar için.'],
    ['Divanî', 'Ferman ve beratların yazısı. Satır sonu yukarı kalkar, harfler iç içedir, noktalar azdır.', 'Kalıpları önce ezberle, sonra oku.'],
    ['Siyakat', 'Maliye ve tahrir defterlerinin noktasız, stenografiye benzer yazısı.', 'Kendi rakamları vardır; en son öğrenilir.'],
    ['Sülüs', 'Kitabe, levha ve başlık yazısı.', 'Mezar taşı ve bina kitabelerinde.']
  ];
  return { cevir, yil, yaz, uz, AY, AYKIS, ebced, rakam, siyakat, tamlama, BELGE, YAZI };
});
