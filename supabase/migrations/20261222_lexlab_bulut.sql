-- ==========================================================================
-- ACADEX LEXLAB · bulut kaydı (22.12.2026)
--
-- acadex.com.tr/hukuk ilerlemeyi tarayıcıda tutar (localStorage acadex.lex.*). Bu göç, giriş
-- yapmış kullanıcının ilerlemesini başka cihazda da sürdürebilmesi için tek satırlık kaydı açar.
--   lexlab_ilerleme : kullanıcı başına bir satır (jsonb, en çok 2 MB)
-- Yazma YALNIZ lexlab_ilerleme_yaz RPC'siyle (iyimser kilit: beklenen sürüm tutmazsa cakisma=true).
-- Okuma/silme RLS ile yalnız sahibi. Misafir (anonim) oturum yazamaz.
-- Elle çalıştırılır (Supabase SQL Editor). Tekrar çalıştırılabilir. Var olan tabloya dokunmaz.
-- ==========================================================================

create table if not exists public.lexlab_ilerleme (
  user_id uuid primary key references auth.users (id) on delete cascade,
  veri jsonb not null default '{}'::jsonb check (jsonb_typeof(veri) = 'object' and octet_length(veri::text) <= 2097152),
  surum integer not null default 1,
  guncelleme timestamptz not null default now()
);

alter table public.lexlab_ilerleme enable row level security;

drop policy if exists lexlab_ilerleme_oku on public.lexlab_ilerleme;
create policy lexlab_ilerleme_oku on public.lexlab_ilerleme for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists lexlab_ilerleme_sil on public.lexlab_ilerleme;
create policy lexlab_ilerleme_sil on public.lexlab_ilerleme for delete to authenticated using (user_id = (select auth.uid()));
-- insert/update politikası YOK: yazma yalnız aşağıdaki RPC ile.

create or replace function public.lexlab_ilerleme_yaz(p_veri jsonb, p_beklenen integer)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  s integer;
begin
  if u is null then raise exception 'oturum' using errcode = '42501'; end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then raise exception 'misafir' using errcode = '42501'; end if;
  if p_veri is null or jsonb_typeof(p_veri) <> 'object' then raise exception 'icerik' using errcode = '22023'; end if;
  if octet_length(p_veri::text) > 2097152 then raise exception 'boyut' using errcode = '22023'; end if;

  if coalesce(p_beklenen, 0) = 0 then
    insert into public.lexlab_ilerleme (user_id, veri) values (u, p_veri)
      on conflict (user_id) do nothing returning surum into s;
  else
    update public.lexlab_ilerleme set veri = p_veri, surum = surum + 1, guncelleme = now()
      where user_id = u and surum = p_beklenen returning surum into s;
  end if;
  if s is null then return jsonb_build_object('cakisma', true); end if;
  return jsonb_build_object('surum', s);
end $$;

revoke all on table public.lexlab_ilerleme from anon, authenticated;
grant select, delete on table public.lexlab_ilerleme to authenticated;
revoke all on function public.lexlab_ilerleme_yaz(jsonb, integer) from public, anon;
grant execute on function public.lexlab_ilerleme_yaz(jsonb, integer) to authenticated;

-- Kontrol: iki satır da true olmalı
select to_regclass('public.lexlab_ilerleme') is not null as tablo_var,
       has_function_privilege('authenticated', 'public.lexlab_ilerleme_yaz(jsonb, integer)', 'execute') as yazma_acik;
