-- Hukuk paketi (08.12.2026): Acadex LexLab yayına girdi (hukuk/, menü #side-hukuk).
-- Vitrindeki "yakında" işareti kalkar; fiyat ve kilit kuralları 20261206_paketler.sql'deki gibi kalır.
-- Ödeme entegrasyonu yok: satın alma düğmesi açılmaz, paket yönetici acadex_paket_ver ile verilir.
update public.package_catalog set soon = false where code = 'hukuk';
