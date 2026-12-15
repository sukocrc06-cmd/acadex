-- =====================================================================
-- GÜVENLİ GERİ DÖNÜŞ: sunum inceleme paylaşımını KAPAT (20261210_review_open_not_gizliligi için)
-- Göç zincirinin DIŞINDA; Supabase SQL Editor'de elle ve ürün sahibinin AÇIK onayıyla çalıştırılır.
--
-- İLKE: Bu dosya eski review_open tanımını (20261128b) GERİ KOYMAZ. Eski tanım bağlantı notları gizliyken
-- guvW yer='not' cümlesini sızdırır (#94). Geri dönüş = paylaşımı kapatmak; sızıntıyı yeniden açan yol yoktur.
--
-- NE YAPAR (tek işlemde; yarıda kesilirse hiçbiri uygulanmaz):
--   1) Aktif (iptal edilmemiş) inceleme bağlantılarını iptal eder (revoked_at = now()). İptal KALICIDIR:
--      yeniden açma bunları geri etkinleştirmez; sahipler yeni bağlantı üretmelidir.
--   2) review_open üzerindeki bütün execute izinlerini kaldırır (public, anon, authenticated).
-- NE YAPMAZ: sunum, sürüm, yorum, üyelik (presentation_members) verisini silmez/değiştirmez; sahip kendi sunumuna
--   normal yollardan erişmeye devam eder; review_open tanımını değiştirmez.
-- Tekrar çalıştırmak zararsızdır (ikinci koşuda iptal edilecek bağlantı kalmaz; revoke tekrarı etkisiz).
-- ETKİ: inceleme bağlantısıyla açma tamamen durur (kesinti). Yeniden açma: ..._yeniden_ac.sql
-- =====================================================================
begin;
update public.presentation_review_links set revoked_at = now() where revoked_at is null;
revoke all on function public.review_open(text) from public;
revoke all on function public.review_open(text) from anon;
revoke all on function public.review_open(text) from authenticated;
commit;
