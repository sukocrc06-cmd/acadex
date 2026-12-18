-- ==========================================================================
-- ACADEX SEM · bulut projeleri ve sürümleri (19.12.2026, Faz 6)
--
-- acadex.com.tr/analiz/sem tarayıcıda çalışır; proje önce cihazdadır (.acxsem dosyası).
-- Bu göç isteğe bağlı bulut kaydını açar: Dosya › Buluta kaydet / Buluttan aç / Sürümler.
--   sem_projeler          : kullanıcının projeleri (model + isteğe bağlı veri, jsonb ≤ 4 MB)
--   sem_proje_surumleri   : her üzerine yazmadan önceki hâl; proje başına son 20 sürüm tutulur
-- Yazma YALNIZ sem_proje_yaz RPC'siyle (iyimser kilit: beklenen sürüm tutmazsa 'cakisma').
-- Okuma/silme RLS ile yalnız sahibi. Misafir (anonim) oturum yazamaz. Kullanıcı başına ≤ 100 proje.
-- Veri yalnız kullanıcı "veriyi de kaydet" kutusunu işaretlerse içerikte bulunur (istemci kuralı).
-- Elle çalıştırılır (Supabase SQL Editor). Test: node tests/analiz-sem.js (J bölümü)
-- ==========================================================================

create table if not exists public.sem_projeler (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ad text not null check (char_length(ad) between 1 and 120),
  icerik jsonb not null check (pg_column_size(icerik) <= 4194304),
  veri_var boolean not null default false,
  surum integer not null default 1,
  olusturma timestamptz not null default now(),
  guncelleme timestamptz not null default now()
);
create index if not exists sem_projeler_kullanici on public.sem_projeler (user_id, guncelleme desc);

create table if not exists public.sem_proje_surumleri (
  id bigserial primary key,
  proje_id uuid not null references public.sem_projeler (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  surum integer not null,
  ad text not null,
  icerik jsonb not null,
  olusturma timestamptz not null default now(),
  unique (proje_id, surum)
);

alter table public.sem_projeler enable row level security;
alter table public.sem_proje_surumleri enable row level security;

drop policy if exists sem_projeler_oku on public.sem_projeler;
create policy sem_projeler_oku on public.sem_projeler for select using (user_id = auth.uid());
drop policy if exists sem_projeler_sil on public.sem_projeler;
create policy sem_projeler_sil on public.sem_projeler for delete using (user_id = auth.uid());
drop policy if exists sem_surum_oku on public.sem_proje_surumleri;
create policy sem_surum_oku on public.sem_proje_surumleri for select using (user_id = auth.uid());
-- insert/update politikası YOK: yazma yalnız aşağıdaki RPC ile.

create or replace function public.sem_proje_yaz(p_id uuid, p_ad text, p_icerik jsonb, p_veri boolean, p_beklenen integer)
returns table (id uuid, surum integer)
language plpgsql security definer set search_path = public as $$
declare
  u uuid := auth.uid();
  r public.sem_projeler%rowtype;
begin
  if u is null then raise exception 'oturum' using errcode = '42501'; end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then raise exception 'misafir' using errcode = '42501'; end if;
  if p_ad is null or char_length(btrim(p_ad)) not between 1 and 120 then raise exception 'ad' using errcode = '22023'; end if;
  if p_icerik is null or pg_column_size(p_icerik) > 4194304 then raise exception 'boyut' using errcode = '22023'; end if;

  if p_id is null then
    if (select count(*) from public.sem_projeler s where s.user_id = u) >= 100 then raise exception 'sinir' using errcode = '22023'; end if;
    insert into public.sem_projeler (user_id, ad, icerik, veri_var) values (u, btrim(p_ad), p_icerik, coalesce(p_veri, false))
      returning sem_projeler.id, sem_projeler.surum into id, surum;
    return next; return;
  end if;

  select * into r from public.sem_projeler s where s.id = p_id for update;
  if not found or r.user_id <> u then raise exception 'yok' using errcode = 'P0002'; end if;
  if p_beklenen is distinct from r.surum then raise exception 'cakisma' using errcode = '40001'; end if;

  insert into public.sem_proje_surumleri (proje_id, user_id, surum, ad, icerik) values (r.id, u, r.surum, r.ad, r.icerik);
  delete from public.sem_proje_surumleri v where v.proje_id = r.id
    and v.surum <= (select v2.surum from public.sem_proje_surumleri v2 where v2.proje_id = r.id order by v2.surum desc offset 20 limit 1);

  update public.sem_projeler s set ad = btrim(p_ad), icerik = p_icerik, veri_var = coalesce(p_veri, false), surum = r.surum + 1, guncelleme = now()
    where s.id = r.id returning s.id, s.surum into id, surum;
  return next;
end $$;

revoke all on function public.sem_proje_yaz(uuid, text, jsonb, boolean, integer) from public, anon;
grant execute on function public.sem_proje_yaz(uuid, text, jsonb, boolean, integer) to authenticated;
grant select, delete on public.sem_projeler to authenticated;
grant select on public.sem_proje_surumleri to authenticated;
