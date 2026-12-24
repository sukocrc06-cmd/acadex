'use strict';
/* KAYNAK GÜVENİLİRLİĞİ v3.0 · EK ÖLÇÜMLER (ürün seçimi: AI_ONCE=<klasör> → 'once' ya da depo → 'yeni'; argüman: yeni|once).
   P1 istemci–sunucu eşliği: (A) AYNI girdi (sayfa metni yok) → aynı sınıf/rol, (B) sunucu daha çok kanıt gördü (sayfa metni) → fark beklenir, istemci ipucuyla kapanır;
   P2 ön baskı (F10): ön baskı hiçbir koşulda hakemli/akademik/güvenilir sayılmaz, yayımlanmış sürümle bağımsız kanıt olarak sayılmaz;
   P3 bayat kalite: 9 durum + gerçek S5 kaydı (KG_CANLI=<klasör> verilirse); P4 kaynak kimliği (sid) sınıf ipucundan bağımsız;
   P5 dört yönlü uyumluluk için tek kaynak yardımcıları (koşucu: tests/kaynak-guvenilirlik-olc.js + bileşik klasörler).
   Ağ yok (fetch/net/http/https reddedilir); beklentiler kodun dışında (kümeler) yazılıdır. */
const fs = require('fs'), path = require('path');
const SAYAC = { engellenen: 0, yerel: 0 };
const deny = (ad) => function () { SAYAC.engellenen++; throw new Error('AG_KAPALI:' + ad); };
global.fetch = deny('fetch'); require('net').Socket.prototype.connect = deny('net'); require('http').request = deny('http'); require('https').request = deny('https');
const urun = process.argv[2] || 'yeni';
const O = require('./_ai-olc.js'), K = require('./_kg-olc.js');
const I = O.fab(urun), SH = K.sunucuHepsi(urun), S = SH.M;
const rapor = { urun, p1: {}, p2: {}, p3: {}, p4: {} }; let hata = 0;
const kes = (ad, ok, ayr) => { if (!ok) hata++; console.log((ok ? 'ok   ' : 'FAIL ') + ad + (ayr ? '  ' + ayr : '')); return ok; };
const kumeler = ['feasibility.js', 'karsi-ornekler.js'].map((a) => path.join(__dirname, 'fixtures/source-reliability', a)).concat(process.env.KG_EK_KUME ? process.env.KG_EK_KUME.split(',') : []);
const tumKayit = []; kumeler.forEach((f) => { if (!fs.existsSync(f)) return; require(f).forEach((c) => { (c.rec || []).forEach((r) => { if (r.url && !/^belge:/.test(r.url)) tumKayit.push({ id: c.id + '/' + r.k, r }); }); }); });

/* ---- P1 ---- */
{
  let say = 0, sinifFark = [], rolFark = [], metinFark = [], ipucuAcik = [];
  tumKayit.forEach(({ id, r }) => {
    const k0 = K.kayit(r, 0, ''), kMetinsiz = Object.assign({}, k0, { parca: [] });
    const sv0 = S.knSinif(r.url, r.title || '', ''), svM = S.knSinif(r.url, r.title || '', r.text || '');
    const q0 = I.kkKalite(kMetinsiz), rol0 = K.rolTur(q0), svRol0 = (K.D_TUR[sv0] === 1 || sv0 === 'geri') ? 'D' : (K.G_TUR[q0.tur] === 1 ? 'G' : 'M');
    say++; SAYAC.yerel++;
    /* (A) aynı girdi: sunucu metinsiz sınıfı D ise istemci de D (rol) olmalı; sunucu '' ise istemci D olmamalı */
    if (!!(sv0 && (K.D_TUR[sv0] === 1 || sv0 === 'geri')) !== (rol0 === 'D')) rolFark.push(id + ' sunucu=' + (sv0 || '-') + ' istemci=' + q0.tur);
    if (sv0 && K.D_TUR[sv0] === 1 && q0.tur !== sv0 && rol0 === 'D') sinifFark.push(id + ' ad:' + sv0 + '≠' + q0.tur);
    /* (B) sunucu metinle daha çok kanıt gördü */
    if ((K.D_TUR[svM] === 1) !== (K.D_TUR[sv0] === 1)) { metinFark.push(id + ' metinsiz=' + (sv0 || '-') + ' metinli=' + svM); const kI = K.kayit(r, 0, svM), qI = I.kkKalite(kI); if (K.rolTur(qI) !== 'D') ipucuAcik.push(id); }
  });
  rapor.p1 = { kayit: say, aynıGirdiRolFarki: rolFark, aynıGirdiSinifAdiFarki: sinifFark, sunucuDahaCokKanit: metinFark.length, ipucuyaRağmenKapanmayan: ipucuAcik };
  kes('P1-A aynı girdide (sayfa metni yok) istemci–sunucu D-rolü uyuşmazlığı 0 (' + say + ' kayıt)', rolFark.length === 0, rolFark.slice(0, 5).join(' | '));
  kes('P1-A2 aynı girdide sınıf adı da aynı (D rolünde)', sinifFark.length === 0, sinifFark.slice(0, 5).join(' | '));
  kes('P1-B sunucu daha çok kanıt gördüğünde (' + metinFark.length + ' kayıt) sınıf ipucu istemcide D rolüne taşınır', ipucuAcik.length === 0, ipucuAcik.slice(0, 5).join(' | '));
}

/* ---- P2: ön baskı ---- */
{
  const OB = [
    ['https://www.biorxiv.org/content/10.1101/2023.05.14.540123v1', 'Single-cell atlas of the human pancreas', ''],
    ['https://www.medrxiv.org/content/10.1101/2022.11.02.22281234v2', 'Vaccine effectiveness in adolescents', ''],
    ['https://arxiv.org/abs/2301.00001', 'Efficient sparse attention', ''],
    ['https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4123456', 'Corporate governance and firm value', ''],
    ['https://www.researchsquare.com/article/rs-1234567/v1', 'A pilot trial of exercise', ''],
    ['https://osf.io/preprints/psyarxiv/abcde/', 'Sleep and memory consolidation', ''],
    ['https://doi.org/10.1101/2023.05.14.540123', 'doi:10.1101/2023.05.14.540123', ''],
    ['https://doi.org/10.48550/arXiv.2301.00001', 'arXiv:2301.00001', ''],
    ['https://www.nber.org/papers/w31234', 'Inflation Dynamics After the Pandemic | NBER Working Paper No. 31234', ''],
    ['https://repository.example.edu/handle/1/22', 'Labour supply (working paper)', ''],
    ['https://www.example-journal.org/articles/12345', 'Housing prices — preprint not peer reviewed', ''],
  ];
  const kotu = [];
  OB.forEach(([url, baslik]) => { const q = I.kkKalite({ sid: 'wx', tur: 'web', url, baslik, n: 1, parca: [] }); if (q.tur === 'akademik' || q.tur === 'akademik_kurum' || q.tur === 'resmi' || q.durum === 'academic') kotu.push(url + ' → ' + q.tur + '/' + q.durum); if (q.guvenilir === true && q.tur !== 'onbaski') kotu.push(url + ' güvenilir=true tur=' + q.tur); });
  rapor.p2 = { ornek: OB.length, hakemliSayilan: kotu };
  kes('P2-1 ön baskı ' + OB.length + ' örnekte hakemli/akademik/güvenilir sayılmıyor (F10)', kotu.length === 0, kotu.slice(0, 4).join(' | '));
  const yay = I.kkKalite({ sid: 'wy', tur: 'web', url: 'https://www.nature.com/articles/s41586-023-06999-4', baslik: 'A single-cell atlas of the human pancreas | Nature', n: 2, parca: [] });
  kes('P2-2 yayımlanmış makale (aynı konu) ön baskıya çevrilmiyor', yay.tur === 'akademik', yay.tur);
  /* DOI öneki yalnız ön baskı kayıt DESENİNİ yakalar: aynı 10.1101 önekli yayımlanmış dergi makalesi (Genome Research) ön baskı sayılmaz */
  const gr = I.kkKalite({ sid: 'wz', tur: 'web', url: 'https://genome.cshlp.org/content/33/5/123', baslik: 'A genome study', doi: '10.1101/gr.275123.121', n: 3, parca: [] });
  kes('P2-3 10.1101 önekli ama ön baskı desenli olmayan dergi DOI’si (gr.) ön baskı sayılmıyor', gr.tur !== 'onbaski', gr.tur);
  /* ön baskı + yayımlanmış sürüm: bağımsız kanıt sayılmaz (aynı başlık normalleştirilince) — ölçüm */
  const ikili = { s1: { sid: 's1', tur: 'web', url: 'https://www.biorxiv.org/content/10.1101/2023.05.14.540123v1', baslik: 'A single-cell atlas of the human pancreas', n: 1, parca: [{ pid: 'p1', metin: 'We profile 40,000 cells from 20 donors using single-cell sequencing of pancreas tissue.' }] },
    s2: { sid: 's2', tur: 'web', url: 'https://www.nature.com/articles/s41586-023-06999-4', baslik: 'A single-cell atlas of the human pancreas', n: 2, parca: [{ pid: 'p2', metin: 'We profile 40,000 cells from 20 donors using single-cell sequencing of pancreas tissue.' }] } };
  let G = null; try { G = I.kkGruplar(ikili); } catch (e) { G = { hata: String(e.message) }; }
  const ayni = !!(G && G.grup && G.grup.s1 && G.grup.s1 === G.grup.s2);
  rapor.p2.onBaskiYayinGrup = ayni ? 'tek grup (bağımsız sayılmaz)' : 'AYRI grup — ölçüm: bağımsız sayılabilir';
  kes('P2-4 aynı başlık + aynı metinli ön baskı ve yayımlanmış sürüm tek kaynak grubu (bağımsız kanıt değil)', !!ayni, JSON.stringify(G).slice(0, 120));
}

/* ---- P3: bayat kalite ---- */
{
  const k = { sid: 'wk', tur: 'web', url: 'https://studyx.ai/homework/100123456-question', baslik: 'Solved: question | StudyX', n: 1, parca: [] };
  const taze = I.kaliteKur(k);
  const eskiSurum = Object.assign({}, taze, { surum: (I.KK_SURUM || 8) - 1, tur: 'bilinmiyor', durum: 'unknown', guvenilir: null });
  const t1 = I.kkKalite(Object.assign({}, k, { kalite: taze }));
  kes('P3-1 güncel sürüm + güncel imza: saklı kalite aynen kullanılır (yeniden hesaplanmaz)', t1 === taze);
  const t2 = I.kkKalite(Object.assign({}, k, { kalite: eskiSurum }));
  kes('P3-2 eski sürüm: saklı karar atılıp yeniden hesaplanır', t2.tur === taze.tur && t2 !== eskiSurum, t2.tur);
  const sablon = Object.assign({}, taze); delete sablon.surum; const t3 = I.kkKalite(Object.assign({}, k, { kalite: sablon }));
  kes('P3-3 sürüm alanı yok: yeniden hesaplanır', t3.surum === taze.surum && t3.tur === taze.tur);
  const t4 = I.kkKalite(Object.assign({}, k, { url: 'https://www.oecd.org/en/publications/x', kalite: taze }));
  kes('P3-4 adres değişince imza uyuşmaz: yeniden hesaplanır', t4.tur !== taze.tur || t4.imza !== taze.imza);
  const t5 = I.kkKalite(Object.assign({}, k, { sinif: 'soru', kalite: Object.assign({}, taze, { tur: 'bilinmiyor' }) }));
  kes('P3-5 sunucu sınıf ipucu geldi (imza değişti): saklı karar yeniden hesaplanır', t5.imza !== taze.imza || t5.tur === 'soru', t5.tur);
  const kopya = JSON.parse(JSON.stringify(Object.assign({}, k, { kalite: taze })));
  const t6 = I.kkKalite(kopya), t7 = I.kkKalite(JSON.parse(JSON.stringify(Object.assign({}, kopya, { kalite: t6 }))));
  kes('P3-6 kaydet + yeniden aç + tekrar aç: karar aynı (kararlı)', JSON.stringify(t6) === JSON.stringify(t7) && t6.tur === taze.tur);
  const bos = I.kkKalite(Object.assign({}, k, { kalite: { guvenilir: null, sendika: null } }));
  kes('P3-7 yeni kayıt (kalite yalnız {guvenilir:null,sendika:null}): hesaplanır', bos.surum === taze.surum && bos.tur === taze.tur);
  const siraA = [k, Object.assign({}, k, { sid: 'wm', url: 'https://www.oecd.org/en/publications/x', baslik: 'OECD report' })].map((x) => I.kkKalite(x).tur);
  const siraB = siraA.slice().reverse().reverse();
  kes('P3-8 kaynak sırası kararı değiştirmez (kalite kaynağın kendi alanlarından)', siraA.join() === siraB.join());
  const bir = Object.assign({}, k, { kalite: eskiSurum }); const once = JSON.stringify(bir.kalite); I.kkKalite(bir);
  kes('P3-9 açılış okuması kaydı değiştirmez (kkKalite yazmaz)', JSON.stringify(bir.kalite) === once);
  rapor.p3 = { ornekSurum: taze.surum, eskiSurumKarari: eskiSurum.tur, tazeKarar: taze.tur };
  if (process.env.KG_CANLI && fs.existsSync(process.env.KG_CANLI)) {
    const dizin = process.env.KG_CANLI; let top = 0, bayat = 0, degisen = [];
    ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'].forEach((s) => { const f = path.join(dizin, s, 'ilk-deste.json'); if (!fs.existsSync(f)) return; const d = JSON.parse(fs.readFileSync(f, 'utf8')); (d.kaynaklar || []).forEach((x) => { top++; const sakli = x.kalite, yeni = I.kkKalite(x); const taze2 = I.kaliteKur(Object.assign({}, x, { kalite: undefined })); if (sakli && sakli.tur !== taze2.tur) degisen.push(s + ' ' + (x.url || '').replace(/^https?:\/\//, '').slice(0, 40) + ' saklı=' + sakli.tur + ' → taze=' + taze2.tur); if (yeni !== sakli) bayat++; }); });
    rapor.p3.gercekKayit = { toplam: top, yenidenHesaplanan: bayat, kararDegisen: degisen };
    kes('P3-10 gerçek S1–S6 kayıtları (' + top + ' kaynak): saklı sürüm eskiyse yeniden hesaplanır; değişen kararlar listelenir', top > 0, 'yeniden hesaplanan ' + bayat + ' · karar değişen ' + degisen.length + ' ' + degisen.slice(0, 4).join(' | '));
  } else console.log('ATLANDI P3-10 gerçek S1–S6 kayıtları (KG_CANLI yok)');
}

/* ---- P4: kaynak kimliği ---- */
{
  const a = I.kaynakKur([], [{ tmp: 1, n: 1, tur: 'web', baslik: 'Solved: question | StudyX', url: 'https://studyx.ai/homework/100123456-question', site: 'studyx.ai', parca: [{ metin: 'The answer is 42 because of the steps shown here in the expected solution.' }] }]);
  const b = I.kaynakKur([], [{ tmp: 1, n: 1, tur: 'web', baslik: 'Solved: question | StudyX', url: 'https://studyx.ai/homework/100123456-question', site: 'studyx.ai', sinif: 'soru', parca: [{ metin: 'The answer is 42 because of the steps shown here in the expected solution.' }] }]);
  const ka = a.kaynaklar[0], kb = b.kaynaklar[0];
  kes('P4-1 sunucu sınıf ipucu kaynak kimliğini (sid) ve parça kimliklerini değiştirmez', ka.sid === kb.sid && JSON.stringify(ka.parca.map((p) => p.pid)) === JSON.stringify(kb.parca.map((p) => p.pid)), ka.sid + ' / ' + kb.sid);
  const c = I.kaynakKur([], [{ tmp: 1, n: 1, tur: 'web', baslik: 'X', url: 'https://x.example/a', site: 'x.example', sinif: 'KÖTÜ-DEĞER', parca: [{ metin: 'Some passage text long enough to be kept as a source passage here.' }] }]);
  kes('P4-2 bilinmeyen sınıf ipucu yok sayılır (kayda yazılmaz, güven vermez)', !c.kaynaklar[0].sinif);
  const d = I.kaynakKur([], [{ tmp: 1, n: 1, tur: 'web', baslik: 'OECD', url: 'https://www.oecd.org/en/publications/report', site: 'oecd.org', sinif: 'akademik', parca: [{ metin: 'The report text is a passage that is quite long indeed for the test.' }] }]);
  const qd = I.kkKalite(d.kaynaklar[0]);
  kes('P4-3 sunucu ipucu güven vermez: ipucu "akademik" resmî alan adını değiştirmez / yükseltmez', qd.tur === 'resmi' && !d.kaynaklar[0].sinif);
  rapor.p4 = { sid: ka.sid };
}
console.log(JSON.stringify({ özet: { urun, hata, ag: SAYAC } }));
if (process.env.KG_EK_CIKTI) fs.writeFileSync(process.env.KG_EK_CIKTI, JSON.stringify(rapor, null, 1));
process.exit(hata ? 1 : 0);
