-- ==========================================================================
-- Acadex: PAKET SİSTEMİ (06.12.2026)
--   Çekirdek herkese açık (Belgeler, Kaynakla Çalış, Sunum, Planlayıcı, Study Lab,
--   Bilgi Kartları, Ölç, Formulo, Acadia); Ücretsiz/Lite/Premium yalnız çekirdeğin
--   kotasıdır (user_plans, değişmedi). Alan paketleri bunun ÜSTÜNE eklenir.
--
-- Bu migration OTOMATİK UYGULANMAZ: Supabase Studio → SQL Editor'a yapıştır.
-- 20261024_kapali_beta_erisim.sql'den (site_settings, profiles.is_admin) SONRA.
--
-- GEÇİŞ (iş kararı, 06.12.2026):
--   · Bu SQL çalıştırıldığı ana kadar açılmış BÜTÜN hesaplar (test ekibi dahil)
--     her pakete kalıcı erişir ("eski"). Kesim anı site_settings.paket_sistemi.kesim.
--   · 07.12.2026 kararı: şimdilik YENİ HESAP YOK (kapalı beta kaydı donuk) ve deneme haftası
--     YOK (deneme_gun 0). İleride deneme açmak için deneme_gun'ü artır.
--   · Yönetici (profiles.is_admin) her şeye erişir.
--   · Kilit, site_settings.paket_sistemi.enabled = true olunca devreye girer;
--     o zamana kadar istemci yalnız etiket gösterir, hiçbir şeyi kilitlemez.
-- Katalog istemcide js/acadex-paketler.js → KATALOG ile birebir (tests/paketler.js).
-- ==========================================================================

-- 1. Katalog --------------------------------------------------------------
create table if not exists public.package_catalog (
  code       text primary key check (code ~ '^[a-z]+$'),
  name       text not null,
  kind       text not null check (kind in ('alan', 'eklenti', 'set')),
  requires   text[] not null default '{}',      -- eklenti için: bunlardan biri olmalı
  includes   text[] not null default '{}',      -- set için: içerdiği paketler
  sort       integer not null default 0,
  active     boolean not null default true,
  soon       boolean not null default false      -- "yakında": vitrinde var, satılmaz
);
alter table public.package_catalog enable row level security;
drop policy if exists package_catalog_read on public.package_catalog;
create policy package_catalog_read on public.package_catalog for select using (true);

insert into public.package_catalog (code, name, kind, requires, includes, sort, soon) values
  ('mimarlik',   'Mimarlık',        'alan',    '{}', '{}', 10, false),
  ('hukuk',      'Hukuk',           'alan',    '{}', '{}', 20, false),
  ('muhendislik','Mühendislik',     'alan',    '{}', '{}', 30, false),
  ('saglik',     'Sağlık Bilimleri','alan',    '{}', '{}', 40, false),
  ('tip',        'Tıp',             'alan',    '{}', '{}', 50, false),
  ('medica',     'Medica Hastanesi','eklenti', '{tip,saglik}', '{}', 60, false),
  ('fullsaglik', 'Full Sağlık',     'set',     '{}', '{tip,saglik,medica}', 70, false),
  ('finans',     'Finans',          'alan',    '{}', '{}', 80, true)
on conflict (code) do update set name = excluded.name, kind = excluded.kind, requires = excluded.requires,
  includes = excluded.includes, sort = excluded.sort, soon = excluded.soon;

-- 2. Fiyatlar (KDV dahil, kuruş; örnek değerler, deploy gerektirmeden değiştir) ---
create table if not exists public.package_prices (
  code          text not null references public.package_catalog(code) on delete cascade,
  period        text not null check (period in ('month', 'term', 'year')),
  amount_kurus  integer not null check (amount_kurus > 0),
  days          integer not null check (days > 0),
  active        boolean not null default true,
  updated_at    timestamptz not null default now(),
  primary key (code, period)
);
alter table public.package_prices enable row level security;
drop policy if exists package_prices_read on public.package_prices;
create policy package_prices_read on public.package_prices for select using (active);

insert into public.package_prices (code, period, amount_kurus, days) values
  ('mimarlik', 'month', 9900, 30),   ('mimarlik', 'term', 34900, 120),   ('mimarlik', 'year', 89900, 365),
  ('hukuk', 'month', 8900, 30),      ('hukuk', 'term', 29900, 120),      ('hukuk', 'year', 79900, 365),
  ('muhendislik', 'month', 8900, 30),('muhendislik', 'term', 29900, 120),('muhendislik', 'year', 79900, 365),
  ('saglik', 'month', 10900, 30),    ('saglik', 'term', 37900, 120),     ('saglik', 'year', 97900, 365),
  ('tip', 'month', 12900, 30),       ('tip', 'term', 44900, 120),        ('tip', 'year', 115900, 365),
  ('medica', 'month', 7900, 30),     ('medica', 'term', 27900, 120),     ('medica', 'year', 69900, 365),
  ('fullsaglik', 'month', 24900, 30),('fullsaglik', 'term', 86900, 120), ('fullsaglik', 'year', 219900, 365),
  ('finans', 'month', 8900, 30),     ('finans', 'term', 29900, 120),     ('finans', 'year', 79900, 365)
on conflict (code, period) do nothing;

-- 3. Kullanıcının paketleri -----------------------------------------------
create table if not exists public.user_packages (
  user_id     uuid not null references auth.users(id) on delete cascade,
  code        text not null references public.package_catalog(code),
  source      text not null check (source in ('satin', 'hediye', 'yonetici', 'deneme')),
  valid_until timestamptz,                         -- null = süresiz
  created_at  timestamptz not null default now(),
  created_by  uuid references auth.users(id) on delete set null,
  primary key (user_id, code)
);
alter table public.user_packages enable row level security;
drop policy if exists user_packages_own on public.user_packages;
create policy user_packages_own on public.user_packages for select using (auth.uid() = user_id);
-- yazma politikası YOK: yalnız security definer fonksiyonlar ve service role (ileride odeme) yazar.

-- 4. Ayar: kilit kapalı başlar, kesim anı = bu SQL'in çalıştığı an --------------
insert into public.site_settings (key, value, updated_at)
values ('paket_sistemi', json_build_object('enabled', false, 'kesim', now(), 'deneme_gun', 0), now())
on conflict (key) do nothing;
-- daha önce 7 ile çalıştırıldıysa: denemeyi kapat (kesim anına dokunma)
update public.site_settings set value = jsonb_set(value::jsonb, '{deneme_gun}', '0')::json, updated_at = now()
 where key = 'paket_sistemi' and coalesce((value->>'deneme_gun')::integer, 0) <> 0;
-- şimdilik kimse yeni hesap açmasın: kapalı beta kayıt kilidi açık kalsın (20261024_kapali_beta_erisim.sql)
update public.site_settings set value = jsonb_set(value::jsonb, '{enabled}', 'true')::json, updated_at = now()
 where key = 'registration_freeze';

-- 4b. Panelde görünecek paketler: öğrencinin kendi seçimi (Paketlerim). Görünürlük tercihidir,
--     erişim DEĞİLDİR (erişim acadex_paketlerim). Kişi yalnız kendi profilini günceller.
alter table public.profiles add column if not exists secili_paketler text[];
grant update (secili_paketler) on public.profiles to authenticated;

-- 5. Erişim: istemcinin tek sorusu -----------------------------------------
-- dönüş: {sistem, kaynak: 'yonetici'|'eski'|'deneme'|'paket', deneme_bitis, paketler:[{code, source, valid_until}]}
create or replace function public.acadex_paketlerim()
returns json language plpgsql stable security definer set search_path to 'public' as $$
declare
  uid uuid := auth.uid();
  ayar json := (select value from site_settings where key = 'paket_sistemi');
  kesim timestamptz := coalesce((ayar->>'kesim')::timestamptz, now());
  gun integer := coalesce((ayar->>'deneme_gun')::integer, 0);
  acik boolean := coalesce((ayar->>'enabled')::boolean, false);
  olusma timestamptz; admin boolean; hepsi json; L json;
begin
  if uid is null then return json_build_object('sistem', acik, 'kaynak', 'misafir', 'paketler', '[]'::json); end if;
  select u.created_at into olusma from auth.users u where u.id = uid;
  select coalesce(p.is_admin, false) into admin from profiles p where p.id = uid;
  select coalesce(json_agg(json_build_object('code', c.code, 'source', 'tam', 'valid_until', null) order by c.sort), '[]'::json)
    into hepsi from package_catalog c where c.active and c.kind <> 'set';
  if coalesce(admin, false) then return json_build_object('sistem', acik, 'kaynak', 'yonetici', 'paketler', hepsi); end if;
  if olusma <= kesim then return json_build_object('sistem', acik, 'kaynak', 'eski', 'paketler', hepsi); end if;
  if now() < olusma + make_interval(days => gun) then
    return json_build_object('sistem', acik, 'kaynak', 'deneme', 'deneme_bitis', olusma + make_interval(days => gun), 'paketler', hepsi);
  end if;
  -- satın alınan / hediye: set paketi içerdiklerine açılır
  select coalesce(json_agg(x order by x->>'code'), '[]'::json) into L from (
    select json_build_object('code', coalesce(i.code, up.code), 'source', up.source, 'valid_until', up.valid_until) as x
    from user_packages up
    join package_catalog c on c.code = up.code
    left join lateral (select unnest(c.includes) as code) i on c.kind = 'set'
    where up.user_id = uid and (up.valid_until is null or up.valid_until > now())
  ) s;
  return json_build_object('sistem', acik, 'kaynak', 'paket', 'deneme_bitis', olusma + make_interval(days => gun), 'paketler', L);
end $$;
revoke all on function public.acadex_paketlerim() from public;
grant execute on function public.acadex_paketlerim() to authenticated;

-- 6. Yönetici: paket ver / al (ödeme gelene kadar elle; test ekibi, hediye) ------
create or replace function public.acadex_paket_ver(p_email text, p_code text, p_gun integer default null)
returns json language plpgsql security definer set search_path to 'public' as $$
declare hedef uuid;
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_admin) then raise exception 'yetki yok' using errcode = '42501'; end if;
  if not exists (select 1 from package_catalog where code = p_code) then raise exception 'paket yok: %', p_code; end if;
  select id into hedef from auth.users where lower(email) = lower(trim(p_email));
  if hedef is null then raise exception 'kullanıcı yok: %', p_email; end if;
  insert into user_packages (user_id, code, source, valid_until, created_by)
  values (hedef, p_code, 'yonetici', case when p_gun is null then null else now() + make_interval(days => p_gun) end, auth.uid())
  on conflict (user_id, code) do update set source = 'yonetici', valid_until = excluded.valid_until, created_by = auth.uid();
  return json_build_object('ok', true, 'user', hedef, 'code', p_code);
end $$;
revoke all on function public.acadex_paket_ver(text, text, integer) from public;
grant execute on function public.acadex_paket_ver(text, text, integer) to authenticated;

create or replace function public.acadex_paket_al(p_email text, p_code text)
returns json language plpgsql security definer set search_path to 'public' as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_admin) then raise exception 'yetki yok' using errcode = '42501'; end if;
  delete from user_packages where code = p_code and user_id = (select id from auth.users where lower(email) = lower(trim(p_email)));
  return json_build_object('ok', true);
end $$;
revoke all on function public.acadex_paket_al(text, text) from public;
grant execute on function public.acadex_paket_al(text, text) to authenticated;

-- Kilidi açmak (hazır olunca, yönetici):
--   update site_settings set value = jsonb_set(value::jsonb, '{enabled}', 'true')::json, updated_at = now() where key = 'paket_sistemi';
