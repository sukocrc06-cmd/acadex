# pls-seminr · doğrulama verisi (yalnız test)

Acadex PLS motorunun doğrulama referansı. Yayına girmez (tests/ klasörü hiçbir yere deploy edilmez).

- Kaynak: seminr R paketi (https://github.com/sem-in-r/seminr), `tests/fixtures/V_3_6_0/` (GPL-3). seminr, SmartPLS ile karşılaştırmalı doğrulanmış açık kaynak PLS-SEM paketidir.
- `mobi.csv`: seminr içindeki `mobi` verisi (Avrupa müşteri memnuniyeti indeksi, mobil telefon; Tenenhaus ve ark., 2005).
- `corp_rep_data.csv`: seminr içindeki `corp_rep_data` (Hair, Hult, Ringle ve Sarstedt, *A Primer on PLS-SEM*, kurumsal itibar örneği; -99 = eksik).
- .rda dosyaları pyreadr ile CSV'ye çevrildi; değerler değiştirilmedi.
- Diğer CSV'ler seminr'in kendi test beklentileridir (dosya adları aynı). Hangi modelle üretildikleri tests/analiz-pls.js içinde yazılıdır.
- Faz 3 (19.12.2026): PLSc (`path_coef1`, `loadings1`, `rsquaredplsc`: mobi, faktör şeması, test-consistent.R), iki aşamalı üst düzey yapı (`hoc-*`: mobi, test-hoc.R), PLSpredict LOOCV (`predict_pls_DA/EA`: genişletilmiş kurumsal itibar, test-plspredict.R; satırlar: PLS örneklem içi RMSE, MAE; PLS dışı RMSE, MAE; LM içi RMSE, MAE; LM dışı RMSE, MAE).
- Faz 4 (20.12.2026): `corp_rep_data2.csv` (seminr `corp_rep_data2`, `servicetype` 1 = 234, 2 = 113 vaka): çok gruplu analiz ve MICOM testleri; seminr'in MGA beklentisi R'nin rastgele bölmesine bağlı olduğundan kullanılmadı.
