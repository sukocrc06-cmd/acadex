# Acadex Çeviri
Ayrıntı: kökteki CLAUDE.md, "Acadex Çeviri" satırı. Üretim: `node ceviri/kaynak/birlestir.js`. Test: `node tests/ceviri-cekirdek.js`, `node tests/ceviri-latince.js`, `node tests/ceviri-osmanlica.js`, `node tests/ceviri-saglik.js`.
Osmanlıca `tarih/` (`kaynak/derle.js`, `kaynak/metin-derle.js`), sağlık Latincesi `saglik/` (`kaynak/derle.js`); `sozluk.js`, `metinler.js`, `veri.js` elle düzenlenmez.
Her şey cihazda çalışır; belge sunucuya gitmez. Terimler `kaynak/terim.txt`, Latince karşılıklar `latince/turkce.txt` (taslak, uzman onayı bekliyor).
