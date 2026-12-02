-- ==========================================================================
-- ACADEX CAD · ACADIA MİMAR v2 — 1. aşama: kapı + günlük kota (03.12.2026)
--
-- site_settings.acadia_mimar = {acik:true, gunluk:80, gemini:true}
--   acik   : false ya da satır yok/okunamaz → bulut Acadia KAPALI (istemci yerel motora düşer)
--   gunluk : kullanıcı başına günlük soru sınırı (araç turları sayılmaz), 1–1000, varsayılan 80
--   gemini : Groq başarısızsa Gemini yedeği (GEMINI_API_KEY varsa); false → yedek yok
-- acadia_kullanim: (kullanıcı, gün, özellik) başına sayaç. Yalnız acadia_kota_al() yazar;
-- kullanıcı kendi satırını okuyabilir (kalan hakkı göstermek için), yazamaz.
-- Misafir (anonim JWT) kota alamaz → fonksiyon 403 döner.
-- Elle çalıştırılır (Supabase SQL Editor). Test: tests/acadia-mimar.js
-- ==========================================================================

insert into public.site_settings (key, value, updated_at)
values ('acadia_mimar', '{"acik": true, "gunluk": 80, "gemini": true}'::jsonb, now())
on conflict (key) do nothing;

create table if not exists public.acadia_kullanim (
  user_id uuid not null references auth.users(id) on delete cascade,
  gun date not null default (now() at time zone 'Europe/Istanbul')::date,
  ozellik text not null check (ozellik ~ '^[a-z_]{2,30}$'),
  sayi integer not null default 0 check (sayi >= 0),
  primary key (user_id, gun, ozellik)
);
alter table public.acadia_kullanim enable row level security;
drop policy if exists acadia_kullanim_oku on public.acadia_kullanim;
create policy acadia_kullanim_oku on public.acadia_kullanim for select to authenticated using (user_id = auth.uid());
/* yazma politikası yok: yalnız security definer fonksiyon yazar */

-- bir hak al: sınır içindeyse sayacı artırır ve kalan hakkı döner; doluysa -1; misafir/oturumsuz -2
create or replace function public.acadia_kota_al(p_ozellik text, p_sinir integer)
returns integer language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); bugun date := (now() at time zone 'Europe/Istanbul')::date; n integer;
begin
  if u is null or public.misafir_mi() then return -2; end if;
  if p_ozellik !~ '^[a-z_]{2,30}$' then raise exception 'acadia_kota_al: gecersiz ozellik'; end if;
  p_sinir := greatest(1, least(coalesce(p_sinir, 80), 1000));
  insert into public.acadia_kullanim (user_id, gun, ozellik, sayi) values (u, bugun, p_ozellik, 0)
    on conflict (user_id, gun, ozellik) do nothing;
  update public.acadia_kullanim set sayi = sayi + 1
    where user_id = u and gun = bugun and ozellik = p_ozellik and sayi < p_sinir
    returning sayi into n;
  if n is null then return -1; end if;
  return p_sinir - n;
end $$;
revoke all on function public.acadia_kota_al(text, integer) from public, anon;
grant execute on function public.acadia_kota_al(text, integer) to authenticated;

-- 60 günden eski sayaçlar temizlenebilir (isteğe bağlı, elle):
-- delete from public.acadia_kullanim where gun < current_date - 60;
