# pls-seminr · doğrulama verisi (yalnız test)

Acadex PLS motorunun doğrulama referansı. Yayına girmez (tests/ klasörü hiçbir yere deploy edilmez).

- Kaynak: seminr R paketi (https://github.com/sem-in-r/seminr), `tests/fixtures/V_3_6_0/` (GPL-3). seminr, SmartPLS ile karşılaştırmalı doğrulanmış açık kaynak PLS-SEM paketidir.
- `mobi.csv`: seminr içindeki `mobi` verisi (Avrupa müşteri memnuniyeti indeksi, mobil telefon; Tenenhaus ve ark., 2005).
- `corp_rep_data.csv`: seminr içindeki `corp_rep_data` (Hair, Hult, Ringle ve Sarstedt, *A Primer on PLS-SEM*, kurumsal itibar örneği; -99 = eksik).
- .rda dosyaları pyreadr ile CSV'ye çevrildi; değerler değiştirilmedi.
- Diğer CSV'ler seminr'in kendi test beklentileridir (dosya adları aynı). Hangi modelle üretildikleri tests/analiz-pls.js içinde yazılıdır.
