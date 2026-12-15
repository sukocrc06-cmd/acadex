-- ==========================================================================
-- ACADEX ANALİZ · Acadex Stat yapay zekâ açıklaması (16.12.2026)
--
-- acadex.com.tr/analiz (analiz/) tamamen tarayıcıda çalışır: veri cihazdan çıkmaz, sunucu tablosu YOK.
-- Sunucuya giden tek şey "✦ Açıkla" düğmesi: edge function analiz-acikla, bir kartın tabloları + APA cümlesi.
--
-- site_settings.analiz_ai = {acik:true, gunluk:40}
--   acik   : false ya da satır yok/okunamaz → açıklama KAPALI (fonksiyon 503, istemci "şu an kapalı" der)
--   gunluk : kullanıcı başına günlük açıklama sınırı, 1–500, varsayılan 40
-- Kota sayacı yeni tablo açmaz: acadia_kota_al('analiz_acikla', gunluk) → acadia_kullanim
--   (ÖN KOŞUL: 20261203_acadia_mimar.sql uygulanmış olmalı; misafir -2 → 403, dolu -1 → 429).
-- Elle çalıştırılır (Supabase SQL Editor). Kapatmak:
--   update public.site_settings set value = jsonb_set(value, '{acik}', 'false') where key = 'analiz_ai';
-- Test: node tests/analiz-stat.js
-- ==========================================================================

insert into public.site_settings (key, value, updated_at)
values ('analiz_ai', '{"acik": true, "gunluk": 40}'::jsonb, now())
on conflict (key) do nothing;

-- ön koşul denetimi: acadia_kota_al yoksa açıkça hata ver (sessizce yarım kurulum olmasın)
do $$
begin
  if to_regprocedure('public.acadia_kota_al(text, integer)') is null then
    raise exception 'Önce 20261203_acadia_mimar.sql uygulanmalı (acadia_kota_al yok).';
  end if;
end $$;
