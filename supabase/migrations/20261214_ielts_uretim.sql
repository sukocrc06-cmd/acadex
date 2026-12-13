-- ==========================================================================
-- Acadex: IELTS İÇERİK ÜRETİMİ + DOĞAL SES (14.12.2026)
--   1) ielts_taslak: yapay zekânın ürettiği içerik önce burada bekler (öğrenci görmez).
--      Üretim: supabase/functions/ielts-uret (yalnız yönetici; Groq, yedek Gemini; çıktı
--      biçim denetiminden geçer). Yönetim paneli › IELTS içerik: önizle, yayınla, sil.
--   2) Yayınlanan taslak ielts_icerik'e kopyalanır (aktif = true, sıra sona).
--   3) ielts_icerik_yonet / ielts_icerik_aktif: yönetici yayındaki içeriği listeler, gizler/açar.
--   4) Depo 'ielts-ses' (özel): Listening'in Kokoro ses dosyaları; yalnız IELTS paketi olan
--      hesap okur. Dosyalar tools/ielts-ses.js ile üretilip yüklenir.
-- OTOMATİK UYGULANMAZ: Supabase SQL Editor. 20261212_ielts_icerik.sql'den SONRA.
-- ==========================================================================

create table if not exists public.ielts_taslak (
  id          uuid primary key default gen_random_uuid(),
  bolum       text not null check (bolum in ('reading', 'listening', 'task1', 'task2', 'speaking')),
  baslik      text not null default '',
  konu        text not null default '',
  veri        jsonb not null default '{}'::jsonb,
  anahtar     jsonb,
  durum       text not null default 'uretiliyor' check (durum in ('uretiliyor', 'hazir', 'hatali')),
  hatalar     jsonb not null default '[]'::jsonb,
  model       text not null default '',
  olusturan   uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.ielts_taslak enable row level security;
-- politika yok: doğrudan okuma/yazma kapalı; yönetici RPC ile, fonksiyon service role ile çalışır
revoke all on public.ielts_taslak from anon, authenticated;

create or replace function public.ielts_yonetici()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from profiles where id = auth.uid() and is_admin);
$$;
revoke all on function public.ielts_yonetici() from public;
grant execute on function public.ielts_yonetici() to authenticated;

create or replace function public.ielts_taslak_liste()
returns setof public.ielts_taslak language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.ielts_yonetici() then raise exception 'yetki yok' using errcode = '42501'; end if;
  return query select * from ielts_taslak order by created_at desc limit 100;
end $$;
revoke all on function public.ielts_taslak_liste() from public;
grant execute on function public.ielts_taslak_liste() to authenticated;

create or replace function public.ielts_taslak_sil(p_id uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.ielts_yonetici() then raise exception 'yetki yok' using errcode = '42501'; end if;
  delete from ielts_taslak where id = p_id;
end $$;
revoke all on function public.ielts_taslak_sil(uuid) from public;
grant execute on function public.ielts_taslak_sil(uuid) to authenticated;

-- yayınla: yalnız 'hazir' taslak; kimlik bölüm-yz-<kısa> ; sıra bölümün sonuna
create or replace function public.ielts_taslak_yayinla(p_id uuid)
returns text language plpgsql security definer set search_path to 'public' as $$
declare t ielts_taslak; yeni text; s int;
begin
  if not public.ielts_yonetici() then raise exception 'yetki yok' using errcode = '42501'; end if;
  select * into t from ielts_taslak where id = p_id for update;
  if not found then raise exception 'taslak yok' using errcode = 'P0002'; end if;
  if t.durum <> 'hazir' then raise exception 'taslak hazır değil (%)', t.durum using errcode = '22023'; end if;
  yeni := t.bolum || '-yz-' || substr(replace(t.id::text, '-', ''), 1, 8);
  select coalesce(max(sira), 0) + 1 into s from ielts_icerik where bolum = t.bolum;
  insert into ielts_icerik (id, bolum, baslik, sira, veri, anahtar, aktif, updated_at)
    values (yeni, t.bolum, coalesce(nullif(t.baslik, ''), t.bolum), s, t.veri, t.anahtar, true, now());
  delete from ielts_taslak where id = p_id;
  return yeni;
end $$;
revoke all on function public.ielts_taslak_yayinla(uuid) from public;
grant execute on function public.ielts_taslak_yayinla(uuid) to authenticated;

-- yayındaki içerik (yönetici): anahtar hariç özet
create or replace function public.ielts_icerik_yonet()
returns table (id text, bolum text, baslik text, sira int, aktif boolean, updated_at timestamptz) language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.ielts_yonetici() then raise exception 'yetki yok' using errcode = '42501'; end if;
  return query select i.id, i.bolum, i.baslik, i.sira, i.aktif, i.updated_at from ielts_icerik i order by i.bolum, i.sira;
end $$;
revoke all on function public.ielts_icerik_yonet() from public;
grant execute on function public.ielts_icerik_yonet() to authenticated;

create or replace function public.ielts_icerik_aktif(p_id text, p_aktif boolean)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.ielts_yonetici() then raise exception 'yetki yok' using errcode = '42501'; end if;
  update ielts_icerik set aktif = p_aktif, updated_at = now() where id = p_id;
end $$;
revoke all on function public.ielts_icerik_aktif(text, boolean) from public;
grant execute on function public.ielts_icerik_aktif(text, boolean) to authenticated;

-- Kokoro ses deposu (özel)
insert into storage.buckets (id, name, public) values ('ielts-ses', 'ielts-ses', false) on conflict (id) do nothing;
drop policy if exists "ielts ses oku" on storage.objects;
create policy "ielts ses oku" on storage.objects for select to authenticated
  using (bucket_id = 'ielts-ses' and public.acadex_paket_var('ielts'));
