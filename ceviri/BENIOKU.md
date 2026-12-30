# Acadex Çeviri (30.12.2026, çekirdek)
- `latince/motor.js` çözümleme motoru (DOM'suz) · `veri.js` WORDS sözlük ve ekleri (serbest izin; `node ceviri/latince/kaynak/derle.js <whitakers-words>`) · `turkce.txt` Türkçe karşılıklar, TASLAK (`node ceviri/latince/kaynak/tr-derle.js`) · `index.html` deneme sayfası (noindex, menüde yok).
- `tools/ceviri-isci/` Python belge işçisi (PDF ayırma, Tesseract, Kraken, CER/WER). Kraken Linux/macOS ister; Windows'ta WSL.
- `supabase/migrations/20261230_ceviri_taslak.sql` 9 tablo + RLS + kuyruk + özel depo; ÇALIŞTIRILMADI.
- Test: `node tests/ceviri-latince.js`, `python tools/ceviri-isci/test_isci.py`.
- Kurallar: ham metin değişmez; güven puanı uydurulmaz; Osmanlıca modeli yoksa genel Arapça modele düşülmez; CC BY-NC model/veri ürüne girmez.
