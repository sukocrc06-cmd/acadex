-- ==========================================================================
-- Acadex: IELTS İLERLEME (13.12.2026)
--   IELTS panelinin ilerlemesi (denemeler, bandlar, Task taslakları, kelime kutuları) hesaba
--   yazılır; telefon ve bilgisayar aynı karneyi görür. İstemci: ie-cekirdek.js → IE.senk.
--   Tablodan doğrudan yazma yok: yalnız RPC (kendi satırı, boyut sınırı, paket denetimi).
-- OTOMATİK UYGULANMAZ: Supabase SQL Editor. 20261212_ielts_icerik.sql'den SONRA
-- (acadex_paket_var orada tanımlı).
-- ==========================================================================

create table if not exists public.ielts_ilerleme (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  veri       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.ielts_ilerleme enable row level security;
drop policy if exists ielts_ilerleme_oku on public.ielts_ilerleme;
create policy ielts_ilerleme_oku on public.ielts_ilerleme for select to authenticated using (user_id = auth.uid());
revoke all on public.ielts_ilerleme from anon, authenticated;
grant select on public.ielts_ilerleme to authenticated;

-- kendi ilerlemesini al (yoksa null)
create or replace function public.ielts_ilerleme_al()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select case when auth.uid() is null then null else
    (select jsonb_build_object('veri', i.veri, 'updated_at', i.updated_at) from ielts_ilerleme i where i.user_id = auth.uid()) end;
$$;
revoke all on function public.ielts_ilerleme_al() from public;
grant execute on function public.ielts_ilerleme_al() to authenticated;

-- kendi ilerlemesini yaz (upsert). Sınır: 1 MB; IELTS paketi gerekli.
create or replace function public.ielts_ilerleme_yaz(p_veri jsonb)
returns timestamptz language plpgsql security definer set search_path to 'public' as $$
declare t timestamptz := now();
begin
  if auth.uid() is null then raise exception 'oturum yok' using errcode = '42501'; end if;
  if not public.acadex_paket_var('ielts') then raise exception 'IELTS paketi gerekli' using errcode = '42501'; end if;
  if p_veri is null or jsonb_typeof(p_veri) <> 'object' then raise exception 'geçersiz veri' using errcode = '22023'; end if;
  if octet_length(p_veri::text) > 1000000 then raise exception 'ilerleme çok büyük' using errcode = '54000'; end if;
  insert into ielts_ilerleme (user_id, veri, updated_at) values (auth.uid(), p_veri, t)
    on conflict (user_id) do update set veri = excluded.veri, updated_at = excluded.updated_at;
  return t;
end $$;
revoke all on function public.ielts_ilerleme_yaz(jsonb) from public;
grant execute on function public.ielts_ilerleme_yaz(jsonb) to authenticated;
