-- ==========================================================================
-- Acadex: YDS PANELİ (17.12.2026) — içerik, cevap anahtarı, ilerleme
--   YDS paneli (ingilizce/yds.html) soruları, parçaları, kelime destelerini ve dil bilgisi
--   konularını buradan okur. Yalnız YDS paketi tanımlı hesap (ya da yönetici) okuyabilir:
--   içerik sayfa dosyalarında DURMAZ.
--   Cevap anahtarı ayrı sütunda (anahtar): öğrenci doğrudan seçemez; yds_anahtar(id) ile alır
--   (paket denetimli). Denemede istemci anahtarı ancak sınav bitince ister.
--   İlerleme (denemeler, laboratuvar isabeti, kelime kutuları, plan) hesaba yazılır: yds_ilerleme.
--
-- Bu migration OTOMATİK UYGULANMAZ: Supabase Studio → SQL Editor'a yapıştır.
-- 20261211_acadingo_paketleri.sql ve 20261212_ielts_icerik.sql'den SONRA
-- (acadex_paket_var orada tanımlı). İçerik satırları ayrı dosyada:
-- 20261217b_yds_icerik_veri.sql (node tools/yds-veri.js üretir; kaynak supabase/yds/*.js).
-- İçerik özgündür; yüklenen yayınevi/kurs kaynakları yalnız şablon olarak kullanıldı.
-- ==========================================================================

-- 1. İçerik tablosu -----------------------------------------------------------------
create table if not exists public.yds_icerik (
  id          text primary key check (id ~ '^[a-z0-9-]+$'),
  bolum       text not null check (bolum in ('deneme', 'lab', 'kelime', 'dilbilgisi')),
  baslik      text not null,
  sira        integer not null default 0,
  veri        jsonb not null,            -- öğrencinin gördüğü içerik (soru, seçenek, parça, kart)
  anahtar     jsonb,                     -- doğru harfler + açıklamalar (gizli)
  aktif       boolean not null default true,
  updated_at  timestamptz not null default now()
);
alter table public.yds_icerik enable row level security;
drop policy if exists yds_icerik_oku on public.yds_icerik;
create policy yds_icerik_oku on public.yds_icerik for select to authenticated
  using (aktif and public.acadex_paket_var('yds'));
-- sütun izni: anahtar seçilemez (select * de reddedilir; istemci sütunları adıyla ister)
revoke all on public.yds_icerik from anon, authenticated;
grant select (id, bolum, baslik, sira, veri, aktif, updated_at) on public.yds_icerik to authenticated;
-- yazma politikası YOK: içerik yalnız SQL Editor'dan (service role / postgres) girer.

-- 2. Cevap anahtarı: paket denetimli --------------------------------------------------
create or replace function public.yds_anahtar(p_id text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare a jsonb;
begin
  if not public.acadex_paket_var('yds') then raise exception 'YDS paketi gerekli' using errcode = '42501'; end if;
  select i.anahtar into a from yds_icerik i where i.id = p_id and i.aktif;
  return a;
end $$;
revoke all on function public.yds_anahtar(text) from public;
grant execute on function public.yds_anahtar(text) to authenticated;

-- 3. İlerleme: tablodan doğrudan yazma yok, yalnız RPC -----------------------------------
create table if not exists public.yds_ilerleme (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  veri       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.yds_ilerleme enable row level security;
drop policy if exists yds_ilerleme_oku on public.yds_ilerleme;
create policy yds_ilerleme_oku on public.yds_ilerleme for select to authenticated using (user_id = auth.uid());
revoke all on public.yds_ilerleme from anon, authenticated;
grant select on public.yds_ilerleme to authenticated;

create or replace function public.yds_ilerleme_al()
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select case when auth.uid() is null then null else
    (select jsonb_build_object('veri', i.veri, 'updated_at', i.updated_at) from yds_ilerleme i where i.user_id = auth.uid()) end;
$$;
revoke all on function public.yds_ilerleme_al() from public;
grant execute on function public.yds_ilerleme_al() to authenticated;

-- kendi ilerlemesini yaz (upsert). Sınır: 1 MB; YDS paketi gerekli.
create or replace function public.yds_ilerleme_yaz(p_veri jsonb)
returns timestamptz language plpgsql security definer set search_path to 'public' as $$
declare t timestamptz := now();
begin
  if auth.uid() is null then raise exception 'oturum yok' using errcode = '42501'; end if;
  if not public.acadex_paket_var('yds') then raise exception 'YDS paketi gerekli' using errcode = '42501'; end if;
  if p_veri is null or jsonb_typeof(p_veri) <> 'object' then raise exception 'geçersiz veri' using errcode = '22023'; end if;
  if octet_length(p_veri::text) > 1000000 then raise exception 'ilerleme çok büyük' using errcode = '54000'; end if;
  insert into yds_ilerleme (user_id, veri, updated_at) values (auth.uid(), p_veri, t)
    on conflict (user_id) do update set veri = excluded.veri, updated_at = excluded.updated_at;
  return t;
end $$;
revoke all on function public.yds_ilerleme_yaz(jsonb) from public;
grant execute on function public.yds_ilerleme_yaz(jsonb) to authenticated;
