-- ==========================================================================
-- ACADEX POWER · bulut projeleri (20.12.2026, Faz 6)
--
-- acadex.com.tr/analiz/power tarayıcıda çalışır; proje önce cihazdadır (.acxpow dosyası).
-- Bu göç isteğe bağlı bulut kaydını açar: Dosya › Buluta kaydet / Buluttan aç.
--   power_projeler : kullanıcının güç analizi projeleri (seçili test, girdiler, protokol; jsonb ≤ 1 MB)
-- Ham veri YOKTUR (Power veri dosyası açmaz); içerik yalnız sayısal girdiler ve hesap özetleri.
-- Yazma YALNIZ power_proje_yaz RPC'siyle (iyimser kilit: beklenen sürüm tutmazsa 'cakisma').
-- Okuma/silme RLS ile yalnız sahibi. Misafir (anonim) oturum yazamaz. Kullanıcı başına ≤ 100 proje.
-- Sürüm geçmişi tutulmaz (proje küçük; SEM'deki sem_proje_surumleri karşılığı yok).
-- Elle çalıştırılır (Supabase SQL Editor). Tekrar çalıştırılabilir. Test: node tests/analiz-power.js (G bölümü)
-- ==========================================================================

create table if not exists public.power_projeler (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ad text not null check (char_length(ad) between 1 and 120),
  icerik jsonb not null check (pg_column_size(icerik) <= 1048576),
  surum integer not null default 1,
  olusturma timestamptz not null default now(),
  guncelleme timestamptz not null default now()
);
create index if not exists power_projeler_kullanici on public.power_projeler (user_id, guncelleme desc);

alter table public.power_projeler enable row level security;

drop policy if exists power_projeler_oku on public.power_projeler;
create policy power_projeler_oku on public.power_projeler for select using (user_id = auth.uid());
drop policy if exists power_projeler_sil on public.power_projeler;
create policy power_projeler_sil on public.power_projeler for delete using (user_id = auth.uid());
-- insert/update politikası YOK: yazma yalnız aşağıdaki RPC ile.

create or replace function public.power_proje_yaz(p_id uuid, p_ad text, p_icerik jsonb, p_beklenen integer)
returns table (id uuid, surum integer)
language plpgsql security definer set search_path = public as $$
declare
  u uuid := auth.uid();
  r public.power_projeler%rowtype;
begin
  if u is null then raise exception 'oturum' using errcode = '42501'; end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then raise exception 'misafir' using errcode = '42501'; end if;
  if p_ad is null or char_length(btrim(p_ad)) not between 1 and 120 then raise exception 'ad' using errcode = '22023'; end if;
  if p_icerik is null or pg_column_size(p_icerik) > 1048576 then raise exception 'boyut' using errcode = '22023'; end if;
  if p_icerik ->> 'tur' is distinct from 'acadex-power-proje' then raise exception 'icerik' using errcode = '22023'; end if;

  if p_id is null then
    if (select count(*) from public.power_projeler s where s.user_id = u) >= 100 then raise exception 'sinir' using errcode = '22023'; end if;
    insert into public.power_projeler (user_id, ad, icerik) values (u, btrim(p_ad), p_icerik)
      returning power_projeler.id, power_projeler.surum into id, surum;
    return next; return;
  end if;

  select * into r from public.power_projeler s where s.id = p_id for update;
  if not found or r.user_id <> u then raise exception 'yok' using errcode = 'P0002'; end if;
  if p_beklenen is distinct from r.surum then raise exception 'cakisma' using errcode = '40001'; end if;

  update public.power_projeler s set ad = btrim(p_ad), icerik = p_icerik, surum = r.surum + 1, guncelleme = now()
    where s.id = r.id returning s.id, s.surum into id, surum;
  return next;
end $$;

revoke all on function public.power_proje_yaz(uuid, text, jsonb, integer) from public, anon;
grant execute on function public.power_proje_yaz(uuid, text, jsonb, integer) to authenticated;
grant select, delete on public.power_projeler to authenticated;
