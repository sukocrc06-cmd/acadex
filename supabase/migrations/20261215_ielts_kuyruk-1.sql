-- ==========================================================================
-- Acadex: IELTS ÜRETİM KUYRUĞU (15.12.2026)
--   Konular sırayla, sunucu zamanlayıcısıyla (pg_cron + pg_net, 2 dakikada bir) üretilir; panel ve
--   bilgisayar kapalıyken de ilerler. Her adım TEK model çağrısıdır (Reading'in bir metni, Listening'in
--   bir bölümü, bir Writing/Speaking taslağı): 150 sn sınırına takılmaz.
--   Sonuç her zaman TASLAKTIR (ielts_taslak): yönetici okuyup yayınlar (otomatik yayın yok).
--   Hata kuyruğu durdurmaz: bir parça en çok 3 kez denenir, sonra "elle" işaretlenir, sıradakine geçilir.
--   Model hiç cevap vermezse (kota/ağ) kuyruk 10 dk bekler, deneme sayılmaz.
--   Reading öğesi 3 konu (Passage 1-3), Listening öğesi 4 konu (Part 1-4) taşır; boş konu = model seçer.
-- OTOMATİK UYGULANMAZ: Supabase SQL Editor. 20261214_ielts_uretim.sql'den SONRA.
-- ielts-uret fonksiyonunda "Verify JWT" KAPALI olmalı (fonksiyon kendisi denetler: yönetici oturumu
-- ya da bu tablodaki gizli anahtar). Anahtar yalnız veritabanında durur, istemciye dönmez.
-- ==========================================================================

create table if not exists public.ielts_kuyruk (
  id          bigserial primary key,
  sira        int not null,
  bolum       text not null check (bolum in ('reading', 'listening', 'task1', 'task2', 'speaking')),
  konular     jsonb not null default '[]'::jsonb,
  tur         text not null default '',
  durum       text not null default 'bekliyor' check (durum in ('bekliyor', 'calisiyor', 'bitti', 'elle')),
  taslak_id   uuid,
  parca       int not null default 1,
  deneme      int not null default 0,
  hata        text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.ielts_kuyruk enable row level security;
revoke all on public.ielts_kuyruk from anon, authenticated;

create table if not exists public.ielts_kuyruk_ayar (
  id           int primary key default 1 check (id = 1),
  acik         boolean not null default false,
  anahtar      text not null default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  kilit        timestamptz,
  bekle_kadar  timestamptz,
  son_adim     timestamptz,
  son_mesaj    text not null default ''
);
alter table public.ielts_kuyruk_ayar enable row level security;
revoke all on public.ielts_kuyruk_ayar from anon, authenticated;
insert into public.ielts_kuyruk_ayar (id) values (1) on conflict (id) do nothing;

-- fonksiyon (service role) sıradaki işi kilitleyerek alır; aynı anda iki adım çalışmaz (kilit 4 dk)
create or replace function public.ielts_kuyruk_al(p_zorla boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare a ielts_kuyruk_ayar; k ielts_kuyruk;
begin
  select * into a from ielts_kuyruk_ayar where id = 1 for update;
  if not p_zorla and not a.acik then return jsonb_build_object('durum', 'kapali'); end if;
  if a.kilit is not null and a.kilit > now() - interval '4 minutes' then return jsonb_build_object('durum', 'mesgul'); end if;
  if not p_zorla and a.bekle_kadar is not null and a.bekle_kadar > now() then return jsonb_build_object('durum', 'bekliyor', 'kadar', a.bekle_kadar); end if;
  select * into k from ielts_kuyruk where durum in ('bekliyor', 'calisiyor') order by (durum = 'calisiyor') desc, sira, id limit 1 for update;
  if not found then
    update ielts_kuyruk_ayar set acik = false, son_mesaj = 'Kuyruk bitti.', son_adim = now() where id = 1;
    return jsonb_build_object('durum', 'bos');
  end if;
  update ielts_kuyruk_ayar set kilit = now() where id = 1;
  update ielts_kuyruk set durum = 'calisiyor', updated_at = now() where id = k.id;
  return jsonb_build_object('durum', 'tamam', 'is', to_jsonb(k));
end $$;
revoke all on function public.ielts_kuyruk_al(boolean) from public, anon, authenticated;
grant execute on function public.ielts_kuyruk_al(boolean) to service_role;

-- yönetici: liste + durum (anahtar hariç)
create or replace function public.ielts_kuyruk_liste()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not public.ielts_yonetici() then raise exception 'yetki yok' using errcode = '42501'; end if;
  return jsonb_build_object(
    'ayar', (select jsonb_build_object('acik', acik, 'kilit', kilit, 'bekle_kadar', bekle_kadar, 'son_adim', son_adim, 'son_mesaj', son_mesaj) from ielts_kuyruk_ayar where id = 1),
    'isler', coalesce((select jsonb_agg(to_jsonb(k) order by k.sira, k.id) from ielts_kuyruk k), '[]'::jsonb));
end $$;
revoke all on function public.ielts_kuyruk_liste() from public;
grant execute on function public.ielts_kuyruk_liste() to authenticated;

create or replace function public.ielts_kuyruk_ac(p_acik boolean)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.ielts_yonetici() then raise exception 'yetki yok' using errcode = '42501'; end if;
  update ielts_kuyruk_ayar set acik = p_acik, bekle_kadar = case when p_acik then null else bekle_kadar end,
    son_mesaj = case when p_acik then 'Başlatıldı.' else 'Duraklatıldı.' end where id = 1;
end $$;
revoke all on function public.ielts_kuyruk_ac(boolean) from public;
grant execute on function public.ielts_kuyruk_ac(boolean) to authenticated;

create or replace function public.ielts_kuyruk_ekle(p_bolum text, p_konular jsonb, p_tur text default '')
returns bigint language plpgsql security definer set search_path to 'public' as $$
declare yeni bigint; n int;
begin
  if not public.ielts_yonetici() then raise exception 'yetki yok' using errcode = '42501'; end if;
  if p_bolum not in ('reading', 'listening', 'task1', 'task2', 'speaking') then raise exception 'bölüm geçersiz' using errcode = '22023'; end if;
  if jsonb_typeof(p_konular) <> 'array' then raise exception 'konular dizi olmalı' using errcode = '22023'; end if;
  n := case p_bolum when 'reading' then 3 when 'listening' then 4 else 1 end;
  if jsonb_array_length(p_konular) > n then raise exception 'en çok % konu', n using errcode = '22023'; end if;
  if exists (select 1 from jsonb_array_elements(p_konular) e where jsonb_typeof(e) <> 'string' or length(e #>> '{}') > 160) then raise exception 'konu metni geçersiz' using errcode = '22023'; end if;
  insert into ielts_kuyruk (sira, bolum, konular, tur) values ((select coalesce(max(sira), 0) + 1 from ielts_kuyruk), p_bolum, p_konular, left(coalesce(p_tur, ''), 20)) returning id into yeni;
  return yeni;
end $$;
revoke all on function public.ielts_kuyruk_ekle(text, jsonb, text) from public;
grant execute on function public.ielts_kuyruk_ekle(text, jsonb, text) to authenticated;

-- "elle" kalan işi baştan dener (taslak bağı korunur: Reading/Listening kalan parçadan sürer)
create or replace function public.ielts_kuyruk_yeniden(p_id bigint)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.ielts_yonetici() then raise exception 'yetki yok' using errcode = '42501'; end if;
  update ielts_kuyruk set durum = 'bekliyor', deneme = 0, hata = '',
    parca = case when bolum in ('reading', 'listening') and parca > (case bolum when 'reading' then 3 else 4 end) then 1 else parca end,
    taslak_id = case when bolum in ('reading', 'listening') then taslak_id else null end, updated_at = now()
  where id = p_id and durum in ('elle', 'bitti');
end $$;
revoke all on function public.ielts_kuyruk_yeniden(bigint) from public;
grant execute on function public.ielts_kuyruk_yeniden(bigint) to authenticated;

create or replace function public.ielts_kuyruk_sil(p_id bigint)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.ielts_yonetici() then raise exception 'yetki yok' using errcode = '42501'; end if;
  delete from ielts_kuyruk where id = p_id and durum <> 'calisiyor';
end $$;
revoke all on function public.ielts_kuyruk_sil(bigint) from public;
grant execute on function public.ielts_kuyruk_sil(bigint) to authenticated;

-- 12.12.2026 ilk parti: 40 konu (Reading 10 · Listening 10 · Writing 10 · Speaking 10), dönüşümlü sıra.
-- Kuyruk boşsa eklenir (yeniden çalıştırmak güvenli). Konular "IELTS konu listesi.pdf" ile aynı.
insert into public.ielts_kuyruk (sira, bolum, konular, tur)
select v.sira, v.bolum, v.konular::jsonb, v.tur from (values
  (1,  'reading',   '["the history of glass making","how bees navigate and communicate","the deep-sea mining debate"]', ''),
  (2,  'listening', '["a city cycling scheme","volunteering at a wildlife centre","planning a science fair","a history of the bicycle"]', ''),
  (3,  'task1',     '["electric car sales in four countries 2010–2025"]', 'cizgi'),
  (4,  'task2',     '["university education should be free"]', 'gorus'),
  (5,  'speaking',  '["hobbies and free time"]', ''),
  (6,  'reading',   '["urban heat islands","the science of sleep and memory","the economics of fast fashion"]', ''),
  (7,  'listening', '["moving to a new flat","a guided tour of a botanical garden","noise pollution research","the history of maps"]', ''),
  (8,  'task1',     '["how students commute to university"]', 'sutun'),
  (9,  'task2',     '["working from home vs working in an office"]', 'tartisma'),
  (10, 'speaking',  '["travel and transport"]', ''),
  (11, 'reading',   '["ancient water management systems","why languages disappear","the decline of handwriting"]', ''),
  (12, 'listening', '["joining a community choir","a local food festival programme","",""]', ''),
  (13, 'task1',     '["household spending in 2000 and 2020"]', 'pasta'),
  (14, 'task2',     '["living in a big city"]', 'avantaj'),
  (15, 'speaking',  '["technology in daily life"]', ''),
  (16, 'reading',   '["vertical farming","",""]', ''),
  (17, 'task1',     '["museum visitors by age group"]', 'tablo'),
  (18, 'task2',     '["traffic congestion in cities"]', 'sorun'),
  (19, 'speaking',  '["food and cooking"]', ''),
  (20, 'task1',     '["how chocolate is made"]', 'surec'),
  (21, 'task2',     '["why people move abroad and whether it is positive"]', 'ikili'),
  (22, 'speaking',  '["childhood memories"]', ''),
  (23, 'speaking',  '["friends and family"]', ''),
  (24, 'speaking',  '["your hometown"]', ''),
  (25, 'speaking',  '["music and concerts"]', ''),
  (26, 'speaking',  '["shopping habits"]', ''),
  (27, 'speaking',  '["weather and seasons"]', '')
) as v(sira, bolum, konular, tur)
where not exists (select 1 from public.ielts_kuyruk);
update public.ielts_kuyruk_ayar set acik = true, son_mesaj = 'İlk parti eklendi (40 konu).' where id = 1 and son_adim is null and son_mesaj = '';

-- ZAMANLAYICI: 2 dakikada bir, kuyruk açıkken fonksiyona tek adım isteği.
-- pg_cron / pg_net kapalıysa: Database › Extensions'tan ikisini açıp bu bölümü yeniden çalıştır.
do $do$
begin
  create extension if not exists pg_cron;
  create extension if not exists pg_net;
exception when others then
  raise notice 'pg_cron/pg_net açılamadı (%): Database › Extensions''tan aç, sonra bu dosyayı yeniden çalıştır', sqlerrm;
end $do$;

do $do$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'ielts-kuyruk';
    perform cron.schedule('ielts-kuyruk', '*/2 * * * *', $c$
      select net.http_post(
        url := 'https://yrcdvcsowblzmkpbmkut.supabase.co/functions/v1/ielts-uret',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-ielts-kuyruk', (select anahtar from public.ielts_kuyruk_ayar where id = 1)),
        body := '{"islem":"kuyruk"}'::jsonb,
        timeout_milliseconds := 150000)
      where exists (select 1 from public.ielts_kuyruk_ayar where id = 1 and acik)
    $c$);
  end if;
end $do$;
