-- ==========================================================================
-- Acadex: IELTS İÇERİĞİ (12.12.2026)
--   IELTS paneli (ingilizce/ielts.html) metinleri, soruları ve grafikleri buradan okur.
--   Yalnız IELTS paketi tanımlı hesap (ya da yönetici) okuyabilir: içerik sayfa dosyalarında
--   DURMAZ, paketsiz biri adresi bilse de indiremez.
--   Cevap anahtarı ayrı sütunda (anahtar): öğrenci doğrudan seçemez; sınavı bitirince
--   ielts_anahtar(id) ile alır (paket denetimli). İlerleme şimdilik tarayıcıda (ACX.ls 'ielts').
--
-- Bu migration OTOMATİK UYGULANMAZ: Supabase Studio → SQL Editor'a yapıştır.
-- 20261206_paketler.sql ve 20261211_acadingo_paketleri.sql'den SONRA.
-- İçerik satırları ayrı dosyada: 20261212b_ielts_icerik_veri.sql (tools/ielts-veri.js üretir;
-- kaynak supabase/ielts/icerik.js, yayına girmez). İçerik özgündür; kitaplardan metin/soru kopyalanmaz.
-- ==========================================================================

-- 1. Paket denetimi (genel): hesap bu pakete sahip mi? Yönetici her pakete sahip sayılır.
create or replace function public.acadex_paket_var(p_kod text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select auth.uid() is not null and (
    exists (select 1 from profiles pr where pr.id = auth.uid() and pr.is_admin)
    or exists (
      select 1 from user_packages up
        left join package_catalog c on c.code = up.code
       where up.user_id = auth.uid()
         and (up.valid_until is null or up.valid_until > now())
         and (up.code = p_kod or (c.kind = 'set' and p_kod = any (c.includes)))
    )
  );
$$;
revoke all on function public.acadex_paket_var(text) from public;
grant execute on function public.acadex_paket_var(text) to authenticated;

-- 2. İçerik tablosu --------------------------------------------------------------
create table if not exists public.ielts_icerik (
  id          text primary key check (id ~ '^[a-z0-9-]+$'),
  bolum       text not null check (bolum in ('reading', 'listening', 'task1', 'task2', 'speaking', 'kelime')),
  baslik      text not null,
  sira        integer not null default 0,
  veri        jsonb not null,            -- öğrencinin gördüğü içerik (metin, sorular, grafik verisi)
  anahtar     jsonb,                     -- cevaplar, kanıt cümleleri, açıklamalar (gizli)
  aktif       boolean not null default true,
  updated_at  timestamptz not null default now()
);
alter table public.ielts_icerik enable row level security;
drop policy if exists ielts_icerik_oku on public.ielts_icerik;
create policy ielts_icerik_oku on public.ielts_icerik for select to authenticated
  using (aktif and public.acadex_paket_var('ielts'));
-- sütun izni: anahtar seçilemez (select * de reddedilir; istemci sütunları adıyla ister)
revoke all on public.ielts_icerik from anon, authenticated;
grant select (id, bolum, baslik, sira, veri, aktif, updated_at) on public.ielts_icerik to authenticated;
-- yazma politikası YOK: içerik yalnız SQL Editor'dan (service role / postgres) girer.

-- 3. Cevap anahtarı: paket denetimli ------------------------------------------------
create or replace function public.ielts_anahtar(p_id text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare a jsonb;
begin
  if not public.acadex_paket_var('ielts') then raise exception 'IELTS paketi gerekli' using errcode = '42501'; end if;
  select i.anahtar into a from ielts_icerik i where i.id = p_id and i.aktif;
  return a;
end $$;
revoke all on function public.ielts_anahtar(text) from public;
grant execute on function public.ielts_anahtar(text) to authenticated;
