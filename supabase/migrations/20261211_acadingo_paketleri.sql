-- ==========================================================================
-- Acadex: ACADINGO PAKETLERİ (11.12.2026)
--   Acadingo (ingilizce/) dört paketle satılır: YDS, IELTS, TOEFL (her biri o sınavın
--   dört paneli) ve Genel İngilizce (sınavdan bağımsız beş panel).
--   Paketler e-postaya bağlı hesaba tanımlanır (user_packages). Ödeme yok: yönetici
--   acadex_paket_ver('ogrenci@ornek.com', 'ielts') ile verir, acadex_paket_al ile geri alır.
--
--   İŞ KARARI (11.12.2026): Acadingo paketleri "eski hesap / deneme" kuralına GİRMEZ.
--   Paket sistemi kurulmadan açılmış hesaplar alan paketlerinin hepsine sahip kalır
--   (20261206_paketler.sql), ama Acadingo paketini yalnız kendisine verilmişse açar.
--   Yönetici her şeyi görür. Bunun için yeni tür 'dil' ve acadex_paketlerim() yeniden.
--
-- Bu migration OTOMATİK UYGULANMAZ: Supabase Studio → SQL Editor'a yapıştır.
-- 20261206_paketler.sql'den SONRA. Fiyat satırı yok: ekranda "çok yakında" yazar.
-- İstemci listesi ingilizce/assets/paket.js → PAKET ile birebir (tests/ingilizce.js).
-- ==========================================================================

-- 1. Yeni tür: dil ----------------------------------------------------------
alter table public.package_catalog drop constraint if exists package_catalog_kind_check;
alter table public.package_catalog add constraint package_catalog_kind_check check (kind in ('alan', 'eklenti', 'set', 'dil'));

-- 2. Katalog ----------------------------------------------------------------
insert into public.package_catalog (code, name, kind, requires, includes, sort, soon) values
  ('yds',       'YDS',             'dil', '{}', '{}', 110, false),
  ('ielts',     'IELTS',           'dil', '{}', '{}', 120, false),
  ('toefl',     'TOEFL',           'dil', '{}', '{}', 130, false),
  ('ingilizce', 'Genel İngilizce', 'dil', '{}', '{}', 140, false)
on conflict (code) do update set name = excluded.name, kind = excluded.kind, requires = excluded.requires,
  includes = excluded.includes, sort = excluded.sort, soon = excluded.soon;

-- 3. Erişim: eski hesap / deneme dil paketlerini kendiliğinden almaz -----------
-- dönüş biçimi değişmedi: {sistem, kaynak, deneme_bitis?, paketler:[{code, source, valid_until}]}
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
  -- yönetici: her şey, dil paketleri dahil
  if coalesce(admin, false) then
    select coalesce(json_agg(json_build_object('code', c.code, 'source', 'tam', 'valid_until', null) order by c.sort), '[]'::json)
      into hepsi from package_catalog c where c.active and c.kind <> 'set';
    return json_build_object('sistem', acik, 'kaynak', 'yonetici', 'paketler', hepsi);
  end if;
  -- satın alınan / verilen: set paketi içerdiklerine açılır (her durumda sayılır)
  select coalesce(json_agg(x order by x->>'code'), '[]'::json) into L from (
    select json_build_object('code', coalesce(i.code, up.code), 'source', up.source, 'valid_until', up.valid_until) as x
    from user_packages up
    join package_catalog c on c.code = up.code
    left join lateral (select unnest(c.includes) as code) i on c.kind = 'set'
    where up.user_id = uid and (up.valid_until is null or up.valid_until > now())
  ) s;
  -- eski hesap ya da deneme: dil paketleri HARİÇ hepsi + kendisine verilen dil paketleri
  if olusma <= kesim or now() < olusma + make_interval(days => gun) then
    select coalesce(json_agg(x), '[]'::json) into hepsi from (
      select json_build_object('code', c.code, 'source', 'tam', 'valid_until', null) as x
        from package_catalog c where c.active and c.kind not in ('set', 'dil')
      union all
      select e as x from json_array_elements(L) e
       where (e->>'code') in (select code from package_catalog where kind = 'dil' and active)
    ) s;
    if olusma <= kesim then return json_build_object('sistem', acik, 'kaynak', 'eski', 'paketler', hepsi); end if;
    return json_build_object('sistem', acik, 'kaynak', 'deneme', 'deneme_bitis', olusma + make_interval(days => gun), 'paketler', hepsi);
  end if;
  return json_build_object('sistem', acik, 'kaynak', 'paket', 'deneme_bitis', olusma + make_interval(days => gun), 'paketler', L);
end $$;
revoke all on function public.acadex_paketlerim() from public;
grant execute on function public.acadex_paketlerim() to authenticated;

-- 4. Yönetim paneli › Paketler (js/admin-paket.js): kimde hangi paket var (yalnız yönetici) ---------
--    user_packages'ta herkes yalnız kendi satırını okur; yönetici listesi bu fonksiyondan gelir.
--    Vermek / geri almak için panel acadex_paket_ver / acadex_paket_al kullanır (20261206_paketler.sql).
create or replace function public.acadex_paket_liste()
returns table (eposta text, ad text, kod text, kaynak text, bitis timestamptz, verildi timestamptz)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not exists (select 1 from profiles pr where pr.id = auth.uid() and pr.is_admin) then raise exception 'yetki yok' using errcode = '42501'; end if;
  return query
    select u.email::text, coalesce(nullif(pr.full_name, ''), '')::text, up.code, up.source, up.valid_until, up.created_at
      from user_packages up
      join auth.users u on u.id = up.user_id
      left join profiles pr on pr.id = up.user_id
     order by up.created_at desc;
end $$;
revoke all on function public.acadex_paket_liste() from public;
grant execute on function public.acadex_paket_liste() to authenticated;

-- Paket vermek (yönetici oturumuyla SQL Editor'da ya da yönetim panelinden):
--   select acadex_paket_ver('ogrenci@ornek.com', 'ielts');        -- süresiz
--   select acadex_paket_ver('ogrenci@ornek.com', 'ielts', 120);   -- 120 gün
--   select acadex_paket_al('ogrenci@ornek.com', 'ielts');
-- Not: SQL Editor auth.uid() taşımaz; orada vermek için doğrudan:
--   insert into user_packages (user_id, code, source)
--   select id, 'ielts', 'yonetici' from auth.users where lower(email) = lower('ogrenci@ornek.com')
--   on conflict (user_id, code) do update set source = 'yonetici', valid_until = null;
