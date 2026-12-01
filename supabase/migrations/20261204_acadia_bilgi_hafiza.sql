-- ==========================================================================
-- ACADEX CAD · ACADIA MİMAR v2 — 2. aşama: bilgi tabanı (hibrit arama) + proje hafızası (04.12.2026)
--
-- acadia_bilgi: Atölye ders içeriğinin aranabilir parçaları (veri: 20261204b_acadia_bilgi_veri.sql,
--   üretici tools/acadia-bilgi.js). Ders içeriği herkese açık öğretim metni: oturum açmış herkes okur,
--   yalnız servis rolü yazar (acadia-mimar gömmeleri kendiliğinden doldurur).
--   Arama HİBRİT: Türkçe tam metin (tsv, ücretsiz, her zaman çalışır) + anlam (gomme, Gemini 768 boyut).
--   İkisi Reciprocal Rank Fusion ile birleşir; gömme yoksa ya da sorgu gömmesi gelmezse yalnız tam metin.
--   Neden ikisi birden: Türkçe terimler (emsal, rıht, yumuşak kat) tam metinde kesin eşleşir; "salonum karanlık"
--   gibi sorular ise ancak anlamla "gün ışığı, pencere/zemin oranı" konusuna gider.
--
-- acadia_hafiza: öğrencinin proje başına Acadia hafızası (künye: konsept, program, arsa, ölçek, ders, hedef, notlar;
--   eski konuşmaların kısa özeti; son ≤24 mesaj). Yalnız sahibi; misafir yazamaz. Proje silinince satır kalır
--   (proje kimliği istemcinin), kullanıcı "hafızayı temizle" ile siler.
--
-- Elle çalıştırılır (Supabase SQL Editor): ÖNCE bu dosya, SONRA 20261204b_acadia_bilgi_veri.sql.
-- Test: tests/acadia-mimar.js
-- ==========================================================================

create extension if not exists vector with schema extensions;

do $$ begin
  if not exists (select 1 from pg_ts_config where cfgname = 'turkish') then
    raise exception 'PostgreSQL ''turkish'' metin arama yapılandırması yok.';
  end if;
end $$;

create table if not exists public.acadia_bilgi (
  id text primary key check (char_length(id) between 3 and 120),
  kaynak text not null default 'atolye' check (kaynak in ('atolye', 'acadia')),
  ders text not null,
  ders_ad text not null,
  konu_id text not null,
  konu_ad text not null,
  tur text not null,
  baslik text not null default '',
  metin text not null check (char_length(metin) between 1 and 4000),
  ozet_hash text not null default '',
  tsv tsvector generated always as (to_tsvector('turkish'::regconfig, coalesce(baslik, '') || ' ' || coalesce(konu_ad, '') || ' ' || metin)) stored,
  gomme extensions.vector(768),
  guncel timestamptz not null default now()
);
create index if not exists acadia_bilgi_tsv_idx on public.acadia_bilgi using gin (tsv);
create index if not exists acadia_bilgi_gomme_idx on public.acadia_bilgi using hnsw (gomme extensions.vector_cosine_ops);
create index if not exists acadia_bilgi_bos_idx on public.acadia_bilgi (id) where gomme is null;

alter table public.acadia_bilgi enable row level security;
drop policy if exists acadia_bilgi_oku on public.acadia_bilgi;
create policy acadia_bilgi_oku on public.acadia_bilgi for select to authenticated using (true);
/* yazma politikası yok: yalnız servis rolü (RLS'i atlar) */

-- hibrit arama: p_gomme null ise yalnız tam metin. Kullanıcı metni plainto_tsquery ile güvenle ayrışır,
-- VE yerine VEYA ile birleşir (soru cümlesindeki her sözcüğün geçmesi gerekmesin).
create or replace function public.acadia_bilgi_ara(p_sorgu text, p_gomme extensions.vector(768) default null, p_limit integer default 6)
returns table (id text, ders_ad text, konu_id text, konu_ad text, tur text, baslik text, metin text, skor double precision)
language plpgsql stable set search_path = public, extensions as $$
#variable_conflict use_column
declare q tsquery; n integer := greatest(1, least(coalesce(p_limit, 6), 12));
begin
  begin
    q := replace(plainto_tsquery('turkish', coalesce(p_sorgu, ''))::text, '&', '|')::tsquery;
  exception when others then q := null;
  end;
  return query
  with tm as (
    select b.id, row_number() over (order by ts_rank_cd(b.tsv, q) desc) as r
    from public.acadia_bilgi b
    where q is not null and q::text <> '' and b.tsv @@ q
    order by ts_rank_cd(b.tsv, q) desc limit 40
  ), an as (
    select b.id, row_number() over (order by b.gomme <=> p_gomme) as r
    from public.acadia_bilgi b
    where p_gomme is not null and b.gomme is not null
    order by b.gomme <=> p_gomme limit 40
  ), birlesik as (
    select coalesce(tm.id, an.id) as id,
           coalesce(1.0 / (60 + tm.r), 0) + coalesce(1.0 / (60 + an.r), 0) as s
    from tm full outer join an on tm.id = an.id
  )
  select b.id, b.ders_ad, b.konu_id, b.konu_ad, b.tur, b.baslik, b.metin, x.s
  from birlesik x join public.acadia_bilgi b on b.id = x.id
  order by x.s desc limit n;
end $$;
revoke all on function public.acadia_bilgi_ara(text, extensions.vector, integer) from public, anon;
grant execute on function public.acadia_bilgi_ara(text, extensions.vector, integer) to authenticated, service_role;

-- ---------------------------------------------------------------- proje hafızası
create table if not exists public.acadia_hafiza (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  proje_id text not null check (proje_id ~ '^[A-Za-z0-9_-]{3,40}$'),
  kunye jsonb not null default '{}'::jsonb check (jsonb_typeof(kunye) = 'object' and octet_length(kunye::text) <= 8000),
  ozet text not null default '' check (char_length(ozet) <= 3000),
  mesajlar jsonb not null default '[]'::jsonb check (jsonb_typeof(mesajlar) = 'array' and jsonb_array_length(mesajlar) <= 40 and octet_length(mesajlar::text) <= 60000),
  updated_at timestamptz not null default now(),
  primary key (user_id, proje_id)
);
create or replace function public.acadia_hafiza_zaman()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and (new.user_id is distinct from old.user_id or new.proje_id is distinct from old.proje_id) then
    raise exception 'acadia_hafiza: sahip ya da proje degistirilemez' using errcode = 'check_violation';
  end if;
  new.updated_at := now(); return new;
end $$;
drop trigger if exists acadia_hafiza_zaman on public.acadia_hafiza;
create trigger acadia_hafiza_zaman before insert or update on public.acadia_hafiza for each row execute function public.acadia_hafiza_zaman();

alter table public.acadia_hafiza enable row level security;
drop policy if exists acadia_hafiza_sahip on public.acadia_hafiza;
create policy acadia_hafiza_sahip on public.acadia_hafiza for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists zz_misafir_ekleyemez on public.acadia_hafiza;
create policy zz_misafir_ekleyemez on public.acadia_hafiza as restrictive for insert to authenticated with check (not public.misafir_mi());
drop policy if exists zz_misafir_degistiremez on public.acadia_hafiza;
create policy zz_misafir_degistiremez on public.acadia_hafiza as restrictive for update to authenticated using (not public.misafir_mi());
drop policy if exists zz_misafir_silemez on public.acadia_hafiza;
create policy zz_misafir_silemez on public.acadia_hafiza as restrictive for delete to authenticated using (not public.misafir_mi());
