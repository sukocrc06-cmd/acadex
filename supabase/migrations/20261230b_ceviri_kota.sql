-- Acadex Çeviri · aylık ücretsiz sayfa + paket (30.12.2026). ELLE çalıştırılır (Supabase › SQL Editor). Yalnız yeni tablo/işlev ve bir ayar satırı.
-- Çalıştırılmazsa çeviri sınırsız açık kalır. Belge ve çeviri metni buraya GELMEZ; yalnız sayfa sayısı tutulur.
-- Ayar: site_settings.ceviri = {ucretsiz_sayfa, paketler, acikla, acikla_gunluk}. "acikla" ancak ceviri-acikla işlevi yayınlandıktan sonra true yapılır.
begin;
create table if not exists public.ceviri_kullanim (user_id uuid not null references auth.users(id) on delete cascade, ay date not null, sayfa int not null default 0 check (sayfa >= 0), primary key (user_id, ay));
alter table public.ceviri_kullanim enable row level security;
revoke all on public.ceviri_kullanim from anon, authenticated;
insert into public.site_settings (key, value, updated_at) values ('ceviri', '{"ucretsiz_sayfa": 20, "paketler": ["ceviri"], "acikla": false, "acikla_gunluk": 20}'::jsonb, now()) on conflict (key) do nothing;

create or replace function public.ceviri_hak() returns json language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid(); a jsonb; s int; n int; yon boolean; pk boolean;
begin
  if u is null then return null; end if;
  select value::jsonb into a from public.site_settings where key = 'ceviri';
  s := greatest(0, coalesce((a->>'ucretsiz_sayfa')::int, 20));
  select coalesce(p.is_admin, false) into yon from public.profiles p where p.id = u;
  select exists (select 1 from public.user_packages up where up.user_id = u and (up.valid_until is null or up.valid_until > now()) and up.code in (select jsonb_array_elements_text(coalesce(a->'paketler', '[]'::jsonb)))) into pk;
  select k.sayfa into n from public.ceviri_kullanim k where k.user_id = u and k.ay = date_trunc('month', now() at time zone 'Europe/Istanbul')::date;
  return json_build_object('sinirsiz', coalesce(yon, false) or pk, 'sinir', s, 'kalan', greatest(0, s - coalesce(n, 0)), 'acikla', coalesce((a->>'acikla')::boolean, false));
end $$;

create or replace function public.ceviri_sayfa_al(p_sayfa int) returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); h json; b date := date_trunc('month', now() at time zone 'Europe/Istanbul')::date; n int;
begin
  if u is null then raise exception 'oturum yok' using errcode = '42501'; end if;
  if p_sayfa is null or p_sayfa < 1 or p_sayfa > 300 then raise exception 'gecersiz sayfa'; end if;
  h := public.ceviri_hak();
  if (h->>'sinirsiz')::boolean then return (h::jsonb || '{"verildi": true}')::json; end if;
  insert into public.ceviri_kullanim (user_id, ay) values (u, b) on conflict do nothing;
  update public.ceviri_kullanim set sayfa = sayfa + p_sayfa where user_id = u and ay = b and sayfa + p_sayfa <= (h->>'sinir')::int returning sayfa into n;
  return (public.ceviri_hak()::jsonb || jsonb_build_object('verildi', n is not null))::json;
end $$;
revoke all on function public.ceviri_hak(), public.ceviri_sayfa_al(int) from public, anon;
grant execute on function public.ceviri_hak(), public.ceviri_sayfa_al(int) to authenticated;
commit;
-- GERİ ALMA: drop function public.ceviri_sayfa_al(int), public.ceviri_hak(); drop table public.ceviri_kullanim; delete from public.site_settings where key = 'ceviri';
