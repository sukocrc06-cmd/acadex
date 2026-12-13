-- ==========================================================================
-- Acadex: IELTS üretim kuyruğu KALDIRILDI (12.12.2026)
--   Otomatik üretim (pg_cron zamanlayıcısı + kuyruk tabloları, 20261215_ielts_kuyruk.sql) geri alınır.
--   Üretim yalnız yönetim ekranından, elle: Yönetim › IELTS içerik › Yeni içerik üret.
--   Kuyruğun oluşturduğu TASLAKLAR silinmez (ielts_taslak); yönetim ekranında durur.
-- OTOMATİK UYGULANMAZ: Supabase SQL Editor. Tekrar çalıştırmak güvenli.
-- ==========================================================================
do $do$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'ielts-kuyruk';
  end if;
end $do$;

drop function if exists public.ielts_kuyruk_al(boolean);
drop function if exists public.ielts_kuyruk_liste();
drop function if exists public.ielts_kuyruk_ac(boolean);
drop function if exists public.ielts_kuyruk_ekle(text, jsonb, text);
drop function if exists public.ielts_kuyruk_yeniden(bigint);
drop function if exists public.ielts_kuyruk_sil(bigint);
drop table if exists public.ielts_kuyruk;
drop table if exists public.ielts_kuyruk_ayar;
