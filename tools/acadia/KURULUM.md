# Acadia · bilgisayarda ücretsiz içerik üretimi

Ekran kartı: 8 GB (RTX 5060) yeter. Disk: ~20 GB boş yer. Bellek (RAM): güçlü model için en az 16 GB.

1. **Ollama'yı kur:** https://ollama.com/download (Windows). Kurulunca kendiliğinden çalışır.
2. **Modelleri indir:** `tools\acadia\acadia-kur.bat` dosyasına çift tıkla (qwen3:8b ~5 GB, gpt-oss:20b ~13 GB).
3. **Supabase bilgisini bir kez tanımla.** Başlat menüsünden "Hesabınız için ortam değişkenlerini düzenleyin"i aç, iki değişken ekle:
   - `SUPABASE_URL` = projenin adresi (https://….supabase.co)
   - `SUPABASE_SERVICE_ROLE_KEY` = Supabase › Project Settings › API Keys › service_role / secret anahtarı

   Bu anahtar bütün veritabanına erişir: dosyaya, sohbete ya da git'e yazma.
4. **Proje paketleri:** proje klasöründe bir kez `npm install`.
5. **Başlat:** `tools\acadia\acadia-baslat.bat` dosyasına çift tıkla; pencere açık kaldıkça Acadia çalışır.
6. **Kullan:** Yönetim paneli › IELTS içerik › Motor: "Acadia (bu bilgisayar)". Tarayıcı yerel ağa erişim izni sorarsa izin ver.

Gece toplu üretim (denetimden geçmeyen parça güçlü modelle yeniden yazılır):

    node tools/acadia/acadia.js ielts reading --adet 3 --gece

Durum: `node tools/acadia/acadia.js durum`
