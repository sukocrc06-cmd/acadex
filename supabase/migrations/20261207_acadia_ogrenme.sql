-- ==========================================================================
-- ACADEX CAD · ACADIA MİMAR v2 — 5. aşama: öğrenme ve maliyet (07.12.2026)
--
-- Amaç: Groq/Gemini çağrısını azaltmak ve cevap kalitesini kullanımdan öğrenmek. Kendi dil modelimizi eğitmiyoruz;
-- öğrenme şu dört mekanizmayla:
--  1) acadia_onbellek  — anlamsal cevap önbelleği. Yalnız PROJEDEN BAĞIMSIZ, doğrulamadan geçmiş, kişisel veri izi taşımayan
--     genel sorular girer (sunucu `onbellekUygun`). Benzer soru (kosinüs ≥ eşik) gelince model çağrılmaz, kota düşmez.
--  2) acadia_oy_ver    — 👍/👎. Önbellek satırı ayrı kullanıcılardan ≥3 artı ve 0 eksi alınca 'onayli' olur ve
--     acadia_bilgi'ye (kaynak 'acadia') girer: Acadia bundan sonra onu kendi bilgisi olarak bulur. ≥2 eksi → 'red', sunulmaz.
--  3) acadia_niyet     — öğrenen yönlendirici: niyet anahtarı (soru sözcüklerinden) × model başına beğeni sayıları;
--     sunucu `yonlendir` hızlı modelin yeterli olduğu niyetlerde ucuz modeli, yetersiz kaldığı niyetlerde güçlü modeli seçer.
--  4) acadia_profil    — kişisel hata profili (Inspector kuralı sayıları, jüri eksenleri). Yalnız sahibi okur/yazar.
--     `paylas` true ise yalnız TOPLU istatistiğe (acadia_istatistik, ≥20 kişi eşiği) katılır; kişi düzeyinde veri dönmez.
-- acadia_iz: soru başına iz (yol, model, araçlar, süre, doğrulama, oy). İçerik (soru metni) yazılmaz; yalnız niyet anahtarı.
-- Misafir yazamaz. Elle çalıştırılır (SQL Editor). Önce 20261204_acadia_bilgi_hafiza.sql. Test: tests/acadia-mimar.js
-- ==========================================================================

create table if not exists public.acadia_onbellek (
  id uuid primary key default gen_random_uuid(),
  soru text not null check (char_length(soru) between 3 and 300),
  gomme extensions.vector(768) not null,
  cevap jsonb not null check (jsonb_typeof(cevap) = 'object' and octet_length(cevap::text) <= 12000),
  konu_id text,
  durum text not null default 'aday' check (durum in ('aday', 'onayli', 'red')),
  oy_arti integer not null default 0,
  oy_eksi integer not null default 0,
  kullanim integer not null default 0,
  olusturan uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists acadia_onbellek_gomme_idx on public.acadia_onbellek using hnsw (gomme extensions.vector_cosine_ops);
alter table public.acadia_onbellek enable row level security;   /* istemci politikası yok: yalnız servis rolü */

create table if not exists public.acadia_onbellek_oy (
  user_id uuid not null references auth.users(id) on delete cascade,
  onbellek_id uuid not null references public.acadia_onbellek(id) on delete cascade,
  deger smallint not null check (deger in (-1, 1)),
  primary key (user_id, onbellek_id)
);
alter table public.acadia_onbellek_oy enable row level security;

create table if not exists public.acadia_iz (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  anahtar text not null default '' check (char_length(anahtar) <= 80),
  yol text not null check (yol in ('bulut', 'onbellek')),
  model text not null default '',
  araclar text[] not null default '{}',
  proje boolean not null default false,
  sure_ms integer not null default 0,
  dogrulama text not null default '',
  onbellek_id uuid references public.acadia_onbellek(id) on delete set null,
  oy smallint check (oy in (-1, 1)),
  created_at timestamptz not null default now()
);
create index if not exists acadia_iz_zaman_idx on public.acadia_iz (created_at desc);
alter table public.acadia_iz enable row level security;
drop policy if exists acadia_iz_oku on public.acadia_iz;
create policy acadia_iz_oku on public.acadia_iz for select to authenticated using (user_id = auth.uid());

create table if not exists public.acadia_niyet (
  anahtar text not null check (char_length(anahtar) <= 80),
  model text not null check (char_length(model) <= 60),
  arti integer not null default 0,
  eksi integer not null default 0,
  sayi integer not null default 0,
  primary key (anahtar, model)
);
alter table public.acadia_niyet enable row level security;   /* yalnız servis rolü ve oy fonksiyonu */

create table if not exists public.acadia_profil (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  hata jsonb not null default '{}'::jsonb check (jsonb_typeof(hata) = 'object' and octet_length(hata::text) <= 8000),
  juri jsonb not null default '{}'::jsonb check (jsonb_typeof(juri) = 'object' and octet_length(juri::text) <= 4000),
  paylas boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.acadia_profil enable row level security;
drop policy if exists acadia_profil_sahip on public.acadia_profil;
create policy acadia_profil_sahip on public.acadia_profil for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists zz_misafir_ekleyemez on public.acadia_profil;
create policy zz_misafir_ekleyemez on public.acadia_profil as restrictive for insert to authenticated with check (not public.misafir_mi());
drop policy if exists zz_misafir_degistiremez on public.acadia_profil;
create policy zz_misafir_degistiremez on public.acadia_profil as restrictive for update to authenticated using (not public.misafir_mi());

-- önbellekte en benzer, sunulabilir satır (servis rolü çağırır)
create or replace function public.acadia_onbellek_ara(p_gomme extensions.vector(768), p_esik double precision default 0.93)
returns table (id uuid, soru text, cevap jsonb, benzerlik double precision)
language sql stable set search_path = public, extensions as $$
  select o.id, o.soru, o.cevap, 1 - (o.gomme <=> p_gomme) as benzerlik
  from public.acadia_onbellek o
  where o.durum <> 'red' and o.oy_eksi <= o.oy_arti
  order by o.gomme <=> p_gomme
  limit 1
$$;
revoke all on function public.acadia_onbellek_ara(extensions.vector, double precision) from public, anon, authenticated;
grant execute on function public.acadia_onbellek_ara(extensions.vector, double precision) to service_role;

-- 👍/👎: yalnız kendi izine; oy değiştirilebilir. Niyet sayaçları farkla güncellenir; önbellek oyu kullanıcı başına bir.
create or replace function public.acadia_oy_ver(p_iz uuid, p_deger smallint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); z public.acadia_iz; eski smallint; ob public.acadia_onbellek; o_eski smallint;
begin
  if u is null or public.misafir_mi() then return jsonb_build_object('ok', false, 'neden', 'oturum'); end if;
  if p_deger not in (-1, 1) then return jsonb_build_object('ok', false, 'neden', 'deger'); end if;
  select * into z from public.acadia_iz where id = p_iz and user_id = u for update;
  if not found then return jsonb_build_object('ok', false, 'neden', 'iz'); end if;
  eski := z.oy;
  update public.acadia_iz set oy = p_deger where id = p_iz;
  if z.anahtar <> '' and z.model <> '' then
    insert into public.acadia_niyet (anahtar, model) values (z.anahtar, z.model) on conflict do nothing;
    update public.acadia_niyet set
      arti = arti + (case when p_deger = 1 then 1 else 0 end) - (case when eski = 1 then 1 else 0 end),
      eksi = eksi + (case when p_deger = -1 then 1 else 0 end) - (case when eski = -1 then 1 else 0 end)
    where anahtar = z.anahtar and model = z.model;
  end if;
  if z.onbellek_id is not null then
    select deger into o_eski from public.acadia_onbellek_oy where user_id = u and onbellek_id = z.onbellek_id;
    insert into public.acadia_onbellek_oy (user_id, onbellek_id, deger) values (u, z.onbellek_id, p_deger)
      on conflict (user_id, onbellek_id) do update set deger = excluded.deger;
    update public.acadia_onbellek set
      oy_arti = oy_arti + (case when p_deger = 1 then 1 else 0 end) - (case when o_eski = 1 then 1 else 0 end),
      oy_eksi = oy_eksi + (case when p_deger = -1 then 1 else 0 end) - (case when o_eski = -1 then 1 else 0 end)
    where id = z.onbellek_id returning * into ob;
    if ob.durum <> 'red' and ob.oy_eksi >= 2 then
      update public.acadia_onbellek set durum = 'red' where id = ob.id;
      delete from public.acadia_bilgi where id = 'acadia:' || ob.id::text;
    elsif ob.durum = 'aday' and ob.oy_arti >= 3 and ob.oy_eksi = 0 then
      update public.acadia_onbellek set durum = 'onayli' where id = ob.id;
      insert into public.acadia_bilgi (id, kaynak, ders, ders_ad, konu_id, konu_ad, tur, baslik, metin, ozet_hash)
      values ('acadia:' || ob.id::text, 'acadia', 'acadia', 'Acadia · öğrenci soruları', coalesce(ob.konu_id, 'acadia'), 'Öğrenci sorusu', 'soru', left(ob.soru, 200),
              left('Soru: ' || ob.soru || ' Cevap: ' || coalesce(ob.cevap->>'cevap', ''), 4000), md5(ob.soru || coalesce(ob.cevap->>'cevap', '')))
      on conflict (id) do nothing;
    end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.acadia_oy_ver(uuid, smallint) from public, anon;
grant execute on function public.acadia_oy_ver(uuid, smallint) to authenticated;

-- toplu istatistik: kişi düzeyinde veri yok; hata kuralı istatistiği yalnız ≥20 paylaşan öğrenci varsa
create or replace function public.acadia_istatistik()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare n integer; v_hata jsonb := '[]'::jsonb; v_yol jsonb;
begin
  select count(*) into n from public.acadia_profil p where p.paylas;
  if n >= 20 then
    select coalesce(jsonb_agg(jsonb_build_object('kural', t.k, 'oran', round(100.0 * t.c / n))), '[]'::jsonb) into v_hata
    from (select e.key as k, count(*) as c from public.acadia_profil p, jsonb_each(p.hata) e
          where p.paylas and jsonb_typeof(e.value) = 'number' and (e.value)::text::numeric > 0 group by e.key order by count(*) desc limit 12) t;
  end if;
  select jsonb_build_object(
    'bulut', count(*) filter (where z.yol = 'bulut'), 'onbellek', count(*) filter (where z.yol = 'onbellek'),
    'begeni', count(*) filter (where z.oy = 1), 'begenmeme', count(*) filter (where z.oy = -1))
  into v_yol from public.acadia_iz z where z.created_at > now() - interval '30 days';
  return jsonb_build_object('paylasan', case when n >= 20 then n else null end, 'hata', v_hata, 'son30', v_yol);
end $$;
revoke all on function public.acadia_istatistik() from public, anon;
grant execute on function public.acadia_istatistik() to authenticated;
