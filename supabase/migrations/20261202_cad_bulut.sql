-- ==========================================================================
-- ACADEX CAD + ATÖLYE — BULUT KAYDI (02.12.2026)
--
-- cad_projeler: kullanıcının Acadex CAD projeleri. `id` istemcinin proje
-- kimliğidir (C.depo.projeler anahtarı, ör. "pmx56198w"); (user_id, id) tekil.
-- Belge `veri` jsonb'sinde (≤6 MB). Daha büyük belgeler `cad` kovasında
-- <user_id>/<id>.json olarak durur; o zaman `veri` boş, `depoda` true.
-- `surum` iyimser kilit: istemci okuduğu sürümü gönderir, sunucu eşleşmezse
-- yazmaz (cad_proje_yaz). Silme yumuşak: `silindi` (30 gün sonra temizlenebilir).
-- Sürüm geçmişi (Kaydet → sürümler) yalnız yerelde kalır; bulutta son hâl.
--
-- atolye_ilerleme: Acadex Atölye ilerlemesi (localStorage acadex.atolye.*
-- anahtarlarının birleşik kopyası: ders, alis, juri, cadak, gun, ek.* …).
-- Kullanıcı başına tek satır, son yazan kazanır; istemci birleştirir.
--
-- RLS: yalnız sahibi. Misafir (anonim JWT) yazamaz: 20261111c deseni.
-- Elle çalıştırılır (Supabase SQL Editor ya da MCP apply_migration).
-- Test: tests/cad-bulut.js
-- ==========================================================================

create table if not exists public.cad_projeler (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{3,40}$'),
  ad text not null default 'Adsız çizim' check (char_length(ad) between 1 and 120),
  profil text not null default 'temel' check (char_length(profil) <= 30),
  birim text not null default 'mm' check (char_length(birim) <= 8),
  nesne integer not null default 0 check (nesne between 0 and 2000000),
  veri jsonb check (veri is null or (jsonb_typeof(veri) = 'object' and octet_length(veri::text) <= 6291456)),
  depoda boolean not null default false,
  boyut integer not null default 0 check (boyut >= 0),
  surum integer not null default 1 check (surum >= 1),
  silindi timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  check (depoda or veri is not null)
);
create index if not exists cad_projeler_liste_idx on public.cad_projeler (user_id, updated_at desc) where silindi is null;

-- kullanıcı başına en çok 200 proje; sahibi değiştirilemez; sürüm ve zaman sunucuda
create or replace function public.cad_projeler_sinir()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.cad_projeler where user_id = new.user_id and silindi is null) >= 200 then
      raise exception 'cad_projeler: en cok 200 proje' using errcode = 'check_violation';
    end if;
    new.surum := 1;
  else
    if new.user_id is distinct from old.user_id or new.id is distinct from old.id then
      raise exception 'cad_projeler: sahip ya da kimlik degistirilemez' using errcode = 'check_violation';
    end if;
    new.surum := old.surum + 1;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists cad_projeler_sinir on public.cad_projeler;
create trigger cad_projeler_sinir before insert or update on public.cad_projeler
  for each row execute function public.cad_projeler_sinir();

alter table public.cad_projeler enable row level security;
drop policy if exists cad_projeler_sahip on public.cad_projeler;
create policy cad_projeler_sahip on public.cad_projeler for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists zz_misafir_ekleyemez on public.cad_projeler;
create policy zz_misafir_ekleyemez on public.cad_projeler as restrictive for insert to authenticated with check (not public.misafir_mi());
drop policy if exists zz_misafir_degistiremez on public.cad_projeler;
create policy zz_misafir_degistiremez on public.cad_projeler as restrictive for update to authenticated using (not public.misafir_mi());
drop policy if exists zz_misafir_silemez on public.cad_projeler;
create policy zz_misafir_silemez on public.cad_projeler as restrictive for delete to authenticated using (not public.misafir_mi());

-- iyimser kilitli yazma: p_surum = istemcinin bildiği sürüm (yeni proje için null; satır varsa null da çakışmadır).
-- Dönüş: { ok, surum, updated_at } ya da çakışmada { ok:false, cakisma:true, surum, updated_at }.
create or replace function public.cad_proje_yaz(
  p_id text, p_ad text, p_profil text, p_birim text, p_nesne integer,
  p_veri jsonb, p_depoda boolean, p_boyut integer, p_surum integer
) returns jsonb language plpgsql security invoker set search_path = public as $$
declare r public.cad_projeler;
begin
  select * into r from public.cad_projeler where user_id = auth.uid() and id = p_id for update;
  if not found then
    insert into public.cad_projeler (id, ad, profil, birim, nesne, veri, depoda, boyut)
      values (p_id, coalesce(nullif(btrim(p_ad), ''), 'Adsız çizim'), coalesce(p_profil, 'temel'), coalesce(p_birim, 'mm'),
              coalesce(p_nesne, 0), case when p_depoda then null else p_veri end, coalesce(p_depoda, false), coalesce(p_boyut, 0))
      returning * into r;
    return jsonb_build_object('ok', true, 'surum', r.surum, 'updated_at', r.updated_at);
  end if;
  if r.silindi is null and (p_surum is null or p_surum <> r.surum) then   /* sürümsüz yazma var olan satırı ezemez; silinmiş satır yeniden canlanır */
    return jsonb_build_object('ok', false, 'cakisma', true, 'surum', r.surum, 'updated_at', r.updated_at);
  end if;
  update public.cad_projeler set
    ad = coalesce(nullif(btrim(p_ad), ''), r.ad), profil = coalesce(p_profil, r.profil), birim = coalesce(p_birim, r.birim),
    nesne = coalesce(p_nesne, r.nesne), veri = case when p_depoda then null else p_veri end,
    depoda = coalesce(p_depoda, false), boyut = coalesce(p_boyut, r.boyut), silindi = null
  where user_id = auth.uid() and id = p_id
  returning * into r;
  return jsonb_build_object('ok', true, 'surum', r.surum, 'updated_at', r.updated_at);
end $$;
revoke all on function public.cad_proje_yaz(text, text, text, text, integer, jsonb, boolean, integer, integer) from public, anon;
grant execute on function public.cad_proje_yaz(text, text, text, text, integer, jsonb, boolean, integer, integer) to authenticated;

-- ---------------------------------------------------------------- Atölye
create table if not exists public.atolye_ilerleme (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  veri jsonb not null default '{}'::jsonb check (jsonb_typeof(veri) = 'object' and octet_length(veri::text) <= 1048576),
  updated_at timestamptz not null default now()
);
create or replace function public.atolye_ilerleme_zaman()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists atolye_ilerleme_zaman on public.atolye_ilerleme;
create trigger atolye_ilerleme_zaman before insert or update on public.atolye_ilerleme
  for each row execute function public.atolye_ilerleme_zaman();

alter table public.atolye_ilerleme enable row level security;
drop policy if exists atolye_ilerleme_sahip on public.atolye_ilerleme;
create policy atolye_ilerleme_sahip on public.atolye_ilerleme for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists zz_misafir_ekleyemez on public.atolye_ilerleme;
create policy zz_misafir_ekleyemez on public.atolye_ilerleme as restrictive for insert to authenticated with check (not public.misafir_mi());
drop policy if exists zz_misafir_degistiremez on public.atolye_ilerleme;
create policy zz_misafir_degistiremez on public.atolye_ilerleme as restrictive for update to authenticated using (not public.misafir_mi());
drop policy if exists zz_misafir_silemez on public.atolye_ilerleme;
create policy zz_misafir_silemez on public.atolye_ilerleme as restrictive for delete to authenticated using (not public.misafir_mi());

-- ---------------------------------------------------------------- bölüm listesi: Mimarlık ve Tasarım
-- js/acadex-bolumler.js ile AYNI olmalı (tests/bolumler.js). profiles_department_check bu işlevi kullanır.
create or replace function public.acadex_departments()
returns text[]
language sql
immutable
as $$
  select array[
    -- İktisadi ve İdari Bilimler
    'Management Information Systems', 'Business Administration', 'International Trade and Business', 'Banking and Finance',
    'Economics', 'Public Finance', 'Accounting and Financial Management', 'Political Science and Public Administration', 'Health Management',
    -- Tıp ve Sağlık Bilimleri
    'Medicine', 'Dentistry', 'Pharmacy', 'Nursing', 'Midwifery', 'Nutrition and Dietetics',
    'Physiotherapy and Rehabilitation', 'Audiology', 'Speech and Language Therapy',
    -- Mühendislik
    'Computer Engineering', 'Software Engineering', 'Industrial Engineering',
    'Electrical and Electronics Engineering', 'Mechanical Engineering', 'Civil Engineering',
    -- Mimarlık ve Tasarım
    'Architecture', 'Interior Architecture', 'Urban and Regional Planning', 'Landscape Architecture',
    -- Diğer
    'Other'
  ]::text[]
$$;

-- ---------------------------------------------------------------- büyük projeler: özel kova
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cad', 'cad', false, 52428800, array['application/json'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists cad_kova_oku on storage.objects;
create policy cad_kova_oku on storage.objects for select to authenticated
  using (bucket_id = 'cad' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists cad_kova_yaz on storage.objects;
create policy cad_kova_yaz on storage.objects for insert to authenticated
  with check (bucket_id = 'cad' and (storage.foldername(name))[1] = auth.uid()::text and not public.misafir_mi());
drop policy if exists cad_kova_guncelle on storage.objects;
create policy cad_kova_guncelle on storage.objects for update to authenticated
  using (bucket_id = 'cad' and (storage.foldername(name))[1] = auth.uid()::text and not public.misafir_mi());
drop policy if exists cad_kova_sil on storage.objects;
create policy cad_kova_sil on storage.objects for delete to authenticated
  using (bucket_id = 'cad' and (storage.foldername(name))[1] = auth.uid()::text and not public.misafir_mi());
