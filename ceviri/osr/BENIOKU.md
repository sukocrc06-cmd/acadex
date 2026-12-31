# Osmanlıca satır okuyucu
`satir.onnx.gz.bin`: PP-OCRv5 mobile rec (Arapça, Apache-2.0, © PaddlePaddle Authors) üzerine Acadex'in eğittiği model. Eğitim verisi yalnız yapay satırlardır: Osmanlıca metinler (UD treebank'ları CC BY-SA 4.0, Kanun-ı Esasi, Acadex metinleri, Latin → Osmanlıca çeviri motorumuz) ve Farsça beyitler, OFL yazı tipleriyle (Amiri, Scheherazade New, Noto Naskh Arabic, Lateef, Harmattan, Aref Ruqaa…) dizilip bozuldu.
Gerçek baskı satırları (OpenITI arabic_print_data) yalnız ölçüm için kullanıldı, eğitime girmedi; lisansı belirsiz olduğundan depoya konmadı.
`ort.wasm.bundle.min.mjs`, `ort-wasm.gz.bin`: ONNX Runtime Web (MIT). `sayfa.js`: sayfayı satırlara ayıran kendi kodumuz.
Matbu nesih içindir; el yazısını (rika, divanî, siyakat) okumaz.
2. eğitim (31.12.2026): sıkışık dizgi ve küçük/bulanık resim (satır 14–30 piksel) benzetimi eklendi. Sözcükleri `../tarih/bol.js` ayırır.
