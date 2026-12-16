# Acadex Proje Kuralları, Mimari Harita ve Token Optimizasyon Rehberi

## 1. Mimari & Stack
- **Yapı:** Next.js veya framework YOK — Vanilla HTML/CSS/JS + Supabase Edge Functions (Deno) + Vercel.
- **Ortam:** geliştirme hem Windows (Node.js `D:\Program Files\nodejs`) hem macOS'ta yapılır; komut ve test ikisinde de çalışmalı.

## 2. Token & Kota Tasarrufu Kuralları (Zorunlu)
- **Asla Tüm Dosyayı Yazma:** Açıkça istemediğim sürece hiçbir dosyanın tamamını baştan üretme. Sadece ilgili fonksiyonu/bloğu/satırı yerinde düzenle.
- **Doğrudan Kod Odaklı Ol:** Uzun açıklama yapma, temel programlama mantığını anlatma.
- **Klasör ve Büyük Dosya Tarama Sınırı:** Projenin tamamını tarama. 500 KB üstü devasa dosyalarda (`dashboard.js`, `acadex-ink.js`, `index.ts`) asla tam okuma yapma. Hedef fonksiyonu veya sınıfı bulup sadece ilgili 50-100 satırlık aralığı oku ve düzenle.
- **Platform Uyumluluğu:** Windows'ta Linux `sed` yok, macOS'ta `sed -i` BSD sözdizimidir (`sed -i ''`); çok satırlı düzenlemede Node.js/Python tek satırlık betik ya da düzenleme aracı kullan, `sed`e güvenme.
- **MCP Ajan Kullanımı:** Kütüphane/Supabase API'si eklerken ezbere gitme (`context7` kullan). Karmaşık mimari değişikliklerde önce `sequential-thinking` ile plan yap, öğrendiğin yeni kritik proje kurallarını `memory` ajanına kaydet.

## 3. Çalışma ve Güvenlik Prensibi
- Mevcut dosya yapısına, isimlendirmeye ve kod stiline birebir sadık kal. Ekstra soyutlama katmanı uydurma.
- **Ürün kuralı:** Platformda insan öğretmen yok; "hocaya sor" yalnızca Acadex'in kendi sistemidir. Öğretmen, sınıf, ödev ya da "öğretmene ilet" özelliği ekleme (`tests/sinav-kaydi-koruma.js` bunu denetler).
- **Git & Branch Güvenliği:** Benden habersiz `git push` yapma veya `main` branch'ini doğrudan tehlikeye atacak yıkıcı komutlar çalıştırma.

---

## 4. HANGİ DOSYA NEYİ ÇİZİYOR (UI Değişikliğinde Önce Buraya Bak)

> **Kritik Ders:** Formül kartı düzeltmesi `dashboard.js`'e yapıldı, ekranda hiçbir şey değişmedi — çünkü o kartı başka dosya çiziyor. UI düzeltmesi istendiğinde önce ekrandaki sınıf adını (`axr-vars`, `axr-tex` gibi) `js/` içinde ara, kartı üreten dosyayı **doğrula**, sonra yaz.

| Ne | Nerede |
|---|---|
| **Paket sistemi** (`.pk-kilit`, `.pk-vitrin`, `#side-paketlerim`, `#acadia-paket`, `#alan-paketleri`) | `js/acadex-paketler.js` → `KATALOG`; MedLab kapısı `js/acadex-medlab.js` → `open()`; test `tests/paketler.js` |
| **Acadingo hub** (`#acadingo`, `.acg-*`; YDS/IELTS/TOEFL) | `css/acadingo-tanitim.css` + `js/acadingo-tanitim.js`; hub `ingilizce/index.html` → `assets/paket.js`, `assets/dosya.js`; test `tests/ingilizce.js` |
| **IELTS paneli** (`#ie`, `iy-`/`it-`/`ir-`/`ig-`; `ingilizce/ielts.html`) | Çekirdek `assets/ie-cekirdek.js` (`IE`); sayfalar `ie-yol/tani/reading/grafik/task1/task2/speaking/listening/deneme/kelime/karne.js`; stil `assets/ielts.css`; içerik DB'de (`ielts_icerik`, RLS); test `tests/ielts.js` |
| **IELTS içerik üretimi + Kokoro ses** (yönetim `#ielts`) | Sunucu `supabase/functions/ielts-uret`; yönetim arayüzü `js/admin-ielts.js`; ses üretim `tools/ielts-ses.js` |
| **YDS paneli** (`#yd`, `yd-*`; `ingilizce/yds.html`) | Çekirdek `yd-cekirdek.js` (`YD`); sayfalar `yd-form/soru/tani/lab/deneme/kelime/karne/tanitim.js`; stil `assets/yds.css`; test `tests/yds.js` |
| **Hukuk paketi · LexLab** (`#side-hukuk` → `hukuk/`) | `hukuk/index.html` + `hukuk/lexlab-*.js/.css`; tam ekran holü `lexlab-tam.js`; moot court `lexlab-moot2.js`; test `tests/hukuk-paket.js` |
| **Özet kartı ekran** (`axr-*`) | `js/acadex-ink.js` → `formulaCard`, `exampleCard`, `tableCard` |
| **Eski kart tasarımı** (`.formula-card`) | `js/dashboard.js` ~3040 — **ekranda görünmüyor** |
| **PDF indir / Toplu PDF** | `js/dashboard.js` → `appendStudyCardToDoc` / `exportAllFilteredCardsToPDF` |
| **Akıllı çalışma slaytları** (`oz-*`/`ozv-*`) | `js/ozet-slayt.js`; sunucu `supabase/functions/ozet-slayt` |
| **Özet üretimi** | `supabase/functions/summarize-document/index.ts` |
| **Haftalık Acadex önerisi** (`sn-acx`, `[data-acx]`) | `js/acadex-ink.js` → `acadexWeekly`, `paintAcx` |
| **Adım adım yardım** (`sn-help*`) | `js/acadex-ink.js` FAZ 7; sunucu `generate-exam` → `handleExamHelp` |
| **Hata defteri / ikinci şans** (`sn-eg`, `[data-second]`) | `js/acadex-ink.js` → `paintErrs`; sunucu `generate-exam` → `handleExamRetry` |
| **Süre ve strateji raporu** (`sn-tim`) | `js/acadex-ink.js` FAZ 9 (`TIM`); sunucu `grade-exam` → `applyTiming` |
| **Hata defteri hatırlatması** | `js/dashboard.js` → `gatherNotificationItems`; `exam-engine` → `mistakeReminder` |
| **Yüzdelik sıra** (`sn-peer`) | `js/acadex-ink.js` → `loadPeer`, `paintPeer` |
| **Sınav günü hazırlığı** (`sn-rdy`) | `js/acadex-ink.js` FAZ 10 → `paintRdy`; `exam-engine` → `examReadiness` |
| **Sunum şablonu** (`sx-tm*`, `[data-temalar]`) | `js/acadex-ink.js` → `temaKur`, `temaRenk`, `temaDekor`, `BIC` |
| **Sunum pipeline** (kurgu/anlatı/kaynak/kanıt/QA/onarım/sohbet/yayın; `sx-*`) | İstemci `js/acadex-ink.js`; sunucu `supabase/functions/sunum-research/index.ts`; testler `tests/sunum-*.js` |
| **Sayfa sayısı · atıf · görsel · tasarım dengesi** | `js/acadex-ink.js` → ilgili bloğu grep ile bul (`#78`, `#84`, `#85`, `#86`, `#87`, `#88` vb.) |
| **Sunum performansı / günlük** | `js/acadex-ink.js` → `curSakla`, `store.saveCur`; sunucu `sunum-research` |
| **Marka kiti** (`[data-mk-*]`) | `js/acadex-ink.js` → `mkTemiz`, `mkUygula`; DB `brand_kits` |
| **Hedef kitle profili** (`[data-hk-*]`) | `js/acadex-ink.js` → `hkTemiz`, `hkKaydet` |
| **Konuşmacı koçu** (`[data-kc-*]`) | `js/acadex-ink.js` → `kcSure`, `kcKoc`, `kcNotMetni` |
| **Sürümler · inceleme bağlantısı** (`[data-sv-*]`, `[data-ib-*]`) | `js/acadex-ink.js` → `svSnap`, `ibBaglantiKur`; DB `presentation_versions`, `presentation_review_links` |
| **B+ kanıt-önce yazım** (kapalı; `SUNUM_YAZIM_YONTEM=bplus`) | `supabase/functions/sunum-research` → `#96 B+` bloğu |
| **Klasik akademik sözleşme** (v1.0; `cov`, `COVERAGE_CLAIM`) | `supabase/functions/sunum-research` → `#v1.0` bloğu; test `tests/sunum-klasik-sozlesme.js` |
| **Sunum V3 Faz 2–4 · Final Fix** | `js/acadex-ink.js` → `imOzetSade`, `imYoUygula`; sunucu `sunum-research`; DB `sunum_ek_bilet` |
| **Acadex Analiz · Acadex Stat** (`analiz/`) | Tanıtım `analiz/index.html`; uygulama `analiz/stat/index.html` (**ELLE DÜZENLENMEZ** → kaynak `analiz/stat/kaynak/*.js`, üretici `node analiz/stat/kaynak/birlestir.js`); sunucu `supabase/functions/analiz-acikla`; test `tests/analiz-stat.js` |
| **Hata bildirme · Test Paneli** (`#axt`, `/panel`) | `js/acadex-test.js` + `acadex-test-ciz.js`; Kids `kids/assets/kids-test.js`; panel `panel.html`; test `tests/test-paneli-*.js` |
| **Profesyonel pencere** (`dialog.pq-dlg`) | `js/acadex-ink.js` → `#58 (Phase 12)` bloğu |
| **Acadex Kids sitesi** (`kids/`, `kl-`/`ka-`/`kt-`) | Kaynak `kids/assets/*`; **`kids/index.html` ELLE DÜZENLENMEZ** → `node kids/assets/birlestir.js`; SW `kids/sw.js` (sürüm değişmezse eski sayfa önbellekte kalır) |
| **Kids maskot · ekran süresi · kalkış** (`kms-*`, `ka-uyku`) | `kids/assets/kids-maskot.js/.css`; süre `kids-app.js` → `sureSay`; 3B kalkış `kids-uzay3d.src.js` → esbuild → `kids-uzay3d.mjs` |
| **Kids oyun hataları / ses / mikrofon** | Soru üretimi `kids-oyun.js` → `torba`, `tamamla`; ses `kids-ses.js` → `dosyaCal`; masal mikrofon `kids-masal.js` |
| **Kids · Cümle Galaksisi** (`kc3-*`, `kc4-*`) | `kids/assets/kids-cumle3.js` + `kids-cumle4.js`; garaj `GARAJ`; meteor `kids-cumle.js` → `meteorOyun` |
| **Kids · Zaman Makinesi Kasabası** (`kzm-*`) | `kids/assets/kids-gramer.js` (`KIDS_GRAMER`), veri `kids-gramer2.js`; test `tests/kids-gramer.js` |
| **Kids · Dinle ve Bul** (`kdb-*`) | `kids/assets/kids-dinlebul.js`; test `tests/kids-dinlebul.js` |
| **Kids sesleri** (`kids/ses/`) | Öğretmen Kokoro: `node kids/ses/kokoro.js uret`; roller `kids-konusan.js`; site `kids-ses.js` → `soyle(ek.kim)` |
| **MedLab · Anatomi/Depo/Klinik** (`dz-*`, `dp-*`) | Depo `labs/depo/depo.js`; Anatomi `labs/anatomi/index.html`; klinik `labs/klinik/klinik.js`; profil `js/acadex-medlab-profil.js` |
| **MedLab · Farmakope** (`fk-*`) | `labs/farmakope/fk-app.js`; veri `fk-veri.js` + `fk-ilac-*.js`; film `fk-film.js`; test `tests/farmakope.js` |
| **MedLab · Dentis Lab** (`labs/dentis/`) | Çekirdek `dn-app.js`; 3B `dn-3d.js` + `dn-voksel.js` + `dn-sinema.js`; beceri `dn-beceri.js`; test `tests/dentis-lab.js` |
| **MedLab · Medica kariyer · Anatomi kadın** (`axp-*`, `mk-*`) | Profil `js/acadex-medlab-profil.js` (`AXPROFIL`); kariyer `labs/medica/medica-kariyer.js`; kadın `data/ax-kadin.js` |
| **Bugün: masa renkleri** (`mr-*`) | `js/acadex-masa-renk.js` + `css/acadex-masa-renk.css`; test `tests/masa-renk.js` |
| **Yönetim → Acadex Kids** (`kd-*`) | `js/admin-kids.js`, `css/admin-kids.css` |
| **Acadex CAD** (`/cad`, `cd-*`) | Çekirdek `cad/index.html`; ek `cad/cad-ek2.js`; bulut `cad/cad-bulut.js`; şerit `cad/cad-serit.js`; detay `cad/cad-detay.js`; 3B `cad/cad-3b.js`; test `tests/cad-*.js` |
| **CAD · Acadia asistanı** | Ajan `cad/acadia-ajan.js`; çözüm `cad/acadia-cozum.js`; komut `cad/acadia-komut.js`; çizim `cad/acadia-ciz.js`; doğrama `cad/acadia-dograma.js`; sunucu `supabase/functions/acadia-mimar` |
| **CAD · Atölye + jüri** (`/cad/atolye`) | `cad/atolye/index.html` + `atolye-ek.js` + `atolye-bulut.js`; zor jüri `juri-zor.js`; test `tests/cad-juri-zor.js` |

---

## 5. DEPLOY — Ne Nereye Gider

| Değişen | Nasıl Yayına Girer |
|---|---|
| `supabase/functions/{generate-exam,grade-exam,extract-chart-items,exam-appeal,get-exam-hint}/index.ts` | **Otomatik:** main'e birleşince GitHub Actions (`.github/workflows/deploy-exam-functions.yml`); canlı kod panelden değiştirilmişse deploy etmez |
| Öteki `supabase/functions/**/index.ts` | **Elle:** Supabase panelinden kopyala-yapıştır |
| `supabase/migrations/*.sql` | **Elle:** Supabase SQL Editor |
| `js/`, `css/`, `*.html` | **Push:** GitHub Desktop üzerinden → **Cloudflare Pages** otomatik (derleme komutu `node tools/cloudflare-paketle.js`, çıktı `dist`; izin listesi + gizli anahtar kapısı, anahtar örüntüsü bulunursa derleme durur). `_headers`/`_redirects` kökte ve git'te olmalı (`_redirects` iç dosyaları derleme ayarı unutulsa da kapatır) |
| `kids/**` | **Push:** Cloudflare Pages otomatik (`/kids` → `kids/index.html`, `_redirects`); önce `node kids/assets/birlestir.js`. `_` ile başlayan klasör (ör. `kids/ses/_deneme`) pakete girmez |
| `tests/` | Hiçbir yere deploy edilmez, sadece yerelde koşar |

- Push işlemleri GitHub Desktop üzerinden kontrol edilerek yapılır.
- Yayın sağlayıcısı Cloudflare Pages'tir (19.11.2026'dan beri); `vercel.json`/`.vercelignore` yalnız eski kalıntıdır, Pages'te etkisizdir.
- Büyük dosyalar (`summarize-document/index.ts` 953 KB, `js/acadex-ink.js` 2,6 MB, `dashboard.js` 903 KB) GitHub API ile **push edilemez** — yerel dosya sistemi (`filesystem`) üzerinden düzenlenmelidir.

---

## 6. DOSYA BOYUTLARI — Bütün Okuma Yasaktır!

```text
css/acadex-ink.css   1058 KB
js/acadex-ink.js     2635 KB (24.067 satır)
js/dashboard.js      903 KB  (21.544 satır)
summarize-document/index.ts  953 KB (18.777 satır)
sunum-research/index.ts      382 KB (3.339 uzun satır)
css/style.css        135 KB
```

**Kural:** Bu dosyaların hiçbiri baştan sona okunmaz! Önce aranacak metnin/fonksiyonun satır numarasını tespit et, ardından sadece ilgili satır aralığını oku.

---

## 7. TESTLER

```bash
node tests/run-all.js          # tamamı (run-all listesi; sunum testleri ayrıca tek tek koşar)
node tests/<dosya>.js          # iterasyon sırasında SADECE ilgili dosya
```

- **devDependencies:** `typescript@^5` ve `jspdf`. TypeScript **7 kurulmaz** — JS API'si farklı (`ts.ScriptTarget` yok) ve kaynak okuyan 13 test dosyasını düşürür.
- `tests/pdf-export.js` gerçek jsPDF ile PDF üretir, metni `pdftotext` (poppler) ile geri okur.
- Testler kaynağı `tests/_ts-extract.js` üzerinden okur; o dosya **CRLF → LF normalize eder**. Repo blob'ları CRLF taşıyor, aksi halde çok satırlı regex kontrolleri kaynak doğruyken düşer.
- Bir düzeltme yaptıysan onu teste bağla; bu repoda testler "neyin neden böyle olduğunu" tutan yerdir.

---

## 8. GEMINI ÖZET YOLU — Bilinmesi Gerekenler

- `GEMINI_MODE` secret'i: `only` (canlıda bu), `shadow`, `parallel`. `parallel` ücretli katman varsayar.
- Ücretsiz katman: **RPD 20, RPM 5**. Hedef: koşu başına **tek POST**. `GEMINI_MAX_REQUESTS_PER_RUN` bunu koruyor.
- Yüzey `stream: true`'yu reddetmiyor ama **yok sayıyor**: yanıt tek parça, ölçülen 88–111 sn. Bu yüzden `GEMINI_FIRST_BYTE_MS` (ilk byte) ile `GEMINI_SILENCE_MS` (olaylar arası) **ayrı** sayaçlar.
- Her akışlı çağrı tek satır ölçüm basar:
  `Gemini akis [model]: ilk byte …ms, ilk olay …ms, N olay … — AKIS GERCEK/SOZDE/YOK`
- `summary_cache` isabeti ~2 sn ve **hiç model çağrısı yok**; aynı dosya + aynı ayarlar ikinci kez özetlenmez. Yeni ölçüm için farklı PDF gerekir.
- Bütçe sabitleri: `GEMINI_ONLY_BUDGET_MS`, `GEMINI_ONLY_MAX_CALL_MS`, `GEMINI_ONLY_FALLBACK_MIN_MS`. Supabase'in sert sınırı ~150 sn.

---

## 9. TEŞHİS YAPARKEN

- Log varsa **önce logu kodla eşleştir**, tahmin yürütme.
- Edge function logunda zaman damgaları mikrosaniyedir; ilk `Istek alindi` satırını sıfır kabul edip çıkarırsan gerçek süre çizelgesi çıkar.
- Bir UI hatasında "düzelttim" demeden önce o kodun **gerçekten ekrana çizen yol** olduğunu doğrula (bkz. Bölüm 4).
