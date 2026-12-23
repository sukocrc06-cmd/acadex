-- ==========================================================================
-- ACADEX · SÜRELİ DENEME HESAPLARI (23.12.2026)
--
-- Yönetici, panelleri denemesi için birine süreli hesap açar (admin › Deneme hesapları).
--   · Süre İLK GİRİŞTE başlar. 14 gün içinde hiç girilmezse hesap kapanır.
--   · Süre dolunca pg_cron (dakikada bir, deneme_tara) hesabı kapatır; yönetici önceden de kapatabilir.
--   · Kapatmak = giriş yasağı (auth.users.banned_until) + bütün oturumların silinmesi + access_allowed=false.
--     Veri SİLİNMEZ; süre uzatılınca kaldığı yerden sürer. Kalıcı silme: var olan admin_delete_user.
--     Elinde açık sekme olan kişinin erişim belirteci en geç 1 saat içinde kendiliğinden ölür;
--     arayüz (js/acadex-deneme.js) onu bitiş anında çıkarır.
--   · Panel seçimi: seçilen paketler user_packages'a source='deneme' ve bitiş tarihiyle yazılır;
--     acadex_paketlerim bu hesaplarda paket kilidini (genel anahtar kapalı olsa da) açık döndürür.
-- Hesabı açan sunucu fonksiyonu: supabase/functions/deneme-hesap (elle dağıtılır).
-- Elle çalıştırılır (Supabase SQL Editor). Tekrar çalıştırılabilir. Test: node tests/deneme-hesap.js
-- ==========================================================================

create table if not exists public.deneme_hesaplari (
  user_id uuid primary key references auth.users (id) on delete cascade,
  eposta text not null,
  ad text,
  aciklama text not null default '',
  dakika integer not null check (dakika between 60 and 527040),      -- 1 saat .. 366 gün
  hepsi boolean not null default false,
  paketler text[] not null default '{}',
  olusturma timestamptz not null default now(),
  olusturan uuid references auth.users (id) on delete set null,
  son_giris_hakki timestamptz not null default now() + interval '14 days',
  basladi timestamptz,
  bitis timestamptz,
  kapandi timestamptz,
  kapanma text check (kapanma in ('sure', 'girmedi', 'yonetici')),
  check ((basladi is null) = (bitis is null))
);
create index if not exists deneme_hesaplari_acik on public.deneme_hesaplari (bitis) where kapandi is null;
alter table public.deneme_hesaplari enable row level security;
revoke all on table public.deneme_hesaplari from anon, authenticated;
-- politika YOK: okuma ve yazma yalnız aşağıdaki fonksiyonlarla.

/* ---------- iç yardımcılar (dışarıya kapalı) ---------- */
create or replace function public.deneme_paket_yaz(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare h public.deneme_hesaplari%rowtype; son timestamptz;
begin
  select * into h from public.deneme_hesaplari where user_id = p_id;
  if not found then return; end if;
  son := case when h.kapandi is not null then least(h.kapandi, now()) else coalesce(h.bitis, h.son_giris_hakki + make_interval(mins => h.dakika)) end;
  delete from public.user_packages where user_id = p_id and source = 'deneme';
  insert into public.user_packages (user_id, code, source, valid_until, created_by)
    select p_id, c.code, 'deneme', son, h.olusturan from public.package_catalog c
     where c.active and c.kind <> 'set' and (h.hepsi or c.code = any (h.paketler))
    on conflict (user_id, code) do nothing;
end $$;

create or replace function public.deneme_kapat_ic(p_id uuid, p_neden text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.deneme_hesaplari set kapandi = now(), kapanma = p_neden where user_id = p_id and kapandi is null;
  if not found then return false; end if;
  perform set_config('acadex.gorevli', '1', true);                    -- protect_profile_flags
  update public.profiles set access_allowed = false where id = p_id;
  perform set_config('acadex.gorevli', '', true);
  update auth.users set banned_until = now() + interval '100 years' where id = p_id;
  delete from auth.sessions where user_id = p_id;                     -- yenileme belirteçleri de gider
  perform public.deneme_paket_yaz(p_id);
  return true;
end $$;

create or replace function public.deneme_ac_ic(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('acadex.gorevli', '1', true);
  update public.profiles set access_allowed = true where id = p_id;
  perform set_config('acadex.gorevli', '', true);
  update auth.users set banned_until = null where id = p_id;
end $$;

create or replace function public.deneme_baslat_ic(p_id uuid, p_an timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.deneme_hesaplari set basladi = p_an, bitis = p_an + make_interval(mins => dakika)
   where user_id = p_id and basladi is null and kapandi is null;
  if found then perform public.deneme_paket_yaz(p_id); end if;
end $$;

/* ---------- dakikada bir: başlayanı işaretle, süresi dolanı kapat ---------- */
create or replace function public.deneme_tara() returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; n integer := 0; neden text;
begin
  /* istemci bildirmese de ilk giriş süreyi başlatır */
  for r in select d.user_id, u.last_sign_in_at from public.deneme_hesaplari d join auth.users u on u.id = d.user_id
            where d.basladi is null and d.kapandi is null and u.last_sign_in_at is not null loop
    perform public.deneme_baslat_ic(r.user_id, least(r.last_sign_in_at, now()));
  end loop;
  for r in select user_id, ad, eposta, bitis from public.deneme_hesaplari
            where kapandi is null and ((bitis is not null and bitis <= now()) or (basladi is null and son_giris_hakki <= now())) loop
    neden := case when r.bitis is null then 'girmedi' else 'sure' end;
    if public.deneme_kapat_ic(r.user_id, neden) then
      n := n + 1;
      insert into public.admin_audit_log (actor_id, actor_name, action, target_user_id, target_label, details)
      values (null, 'sistem', 'deneme_bitti', r.user_id, coalesce(r.ad, r.eposta), jsonb_build_object('reason', case neden when 'sure' then 'süre doldu' else 'hiç giriş yapılmadı' end));
    end if;
  end loop;
  return n;
end $$;

/* ---------- kullanıcının kendi durumu (js/acadex-deneme.js) ---------- */
create or replace function public.deneme_durumum() returns json
language plpgsql security definer set search_path = '' as $$
declare h public.deneme_hesaplari%rowtype; u uuid := auth.uid();
begin
  if u is null then return json_build_object('deneme', false); end if;
  select * into h from public.deneme_hesaplari where user_id = u;
  if not found then return json_build_object('deneme', false); end if;
  if h.kapandi is null and h.basladi is null then
    perform public.deneme_baslat_ic(u, now());
    select * into h from public.deneme_hesaplari where user_id = u;
  end if;
  if h.kapandi is null and h.bitis <= now() then
    perform public.deneme_kapat_ic(u, 'sure');
    select * into h from public.deneme_hesaplari where user_id = u;
  end if;
  return json_build_object('deneme', true, 'acik', h.kapandi is null, 'kapanma', h.kapanma, 'bitis', h.bitis,
    'kalan_sn', case when h.kapandi is null then greatest(0, floor(extract(epoch from h.bitis - now())))::bigint else 0 end);
end $$;

/* ---------- yönetici ---------- */
create or replace function public.admin_deneme_liste() returns json
language plpgsql stable security definer set search_path = '' as $$
declare r json;
begin
  perform public.admin_guard();
  select coalesce(json_agg(x order by x.sira, x.bitis nulls last, x.olusturma desc), '[]'::json) into r from (
    select d.user_id, d.eposta, d.ad, d.aciklama, d.dakika, d.hepsi, d.paketler, d.olusturma, d.son_giris_hakki, d.basladi, d.bitis, d.kapandi, d.kapanma,
      case when d.kapandi is not null then 'kapali' when d.basladi is null then 'bekliyor' else 'aktif' end as durum,
      case when d.kapandi is not null then 2 when d.basladi is null then 1 else 0 end as sira,
      p.department as bolum, p.last_active_date as son_gun, au.last_sign_in_at as son_giris,
      (select pr.full_name from public.profiles pr where pr.id = d.olusturan) as acan,
      (select count(*) from public.documents dc where dc.user_id = d.user_id) as belge
    from public.deneme_hesaplari d left join public.profiles p on p.id = d.user_id left join auth.users au on au.id = d.user_id) x;
  return r;
end $$;

/* sunucu fonksiyonu hesabı açtıktan hemen sonra, YÖNETİCİNİN oturumuyla çağırır */
create or replace function public.admin_deneme_kur(p_id uuid, p_ad text, p_aciklama text, p_dakika integer, p_hepsi boolean, p_paketler text[]) returns json
language plpgsql security definer set search_path = '' as $$
declare e text; ks text[];
begin
  perform public.admin_guard();
  select lower(email) into e from auth.users where id = p_id and created_at > now() - interval '1 hour';
  if e is null then raise exception 'Deneme yalnız yeni açılan hesaba kurulur'; end if;
  if exists (select 1 from public.profiles where id = p_id and is_admin) then raise exception 'Yönetici hesabı deneme olamaz'; end if;
  if p_dakika is null or p_dakika not between 60 and 527040 then raise exception 'Süre 1 saat ile 366 gün arasında olmalı'; end if;
  select coalesce(array_agg(code order by sort), '{}') into ks from public.package_catalog where active and kind <> 'set' and (coalesce(p_hepsi, false) or code = any (coalesce(p_paketler, '{}')));
  insert into public.deneme_hesaplari (user_id, eposta, ad, aciklama, dakika, hepsi, paketler, olusturan)
  values (p_id, e, nullif(btrim(p_ad), ''), left(coalesce(btrim(p_aciklama), ''), 160), p_dakika, coalesce(p_hepsi, false), ks, auth.uid());
  update public.profiles set access_allowed = true, secili_paketler = ks where id = p_id;
  perform public.deneme_paket_yaz(p_id);
  perform public.admin_log('deneme_ac', p_id, coalesce(nullif(btrim(p_ad), ''), e), jsonb_build_object('reason', p_aciklama, 'dakika', p_dakika, 'hepsi', coalesce(p_hepsi, false), 'paketler', to_jsonb(ks)));
  return json_build_object('ok', true, 'eposta', e);
end $$;

create or replace function public.admin_deneme_kapat(p_id uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare l text;
begin
  perform public.admin_guard();
  select coalesce(ad, eposta) into l from public.deneme_hesaplari where user_id = p_id;
  if not found then raise exception 'Deneme hesabı bulunamadı'; end if;
  if not public.deneme_kapat_ic(p_id, 'yonetici') then raise exception 'Bu hesap zaten kapalı'; end if;
  perform public.admin_log('deneme_kapat', p_id, l, '{}'::jsonb);
  return json_build_object('ok', true);
end $$;

/* açıksa süreye ekler; kapalıysa şu andan başlayan yeni süreyle yeniden açar */
create or replace function public.admin_deneme_uzat(p_id uuid, p_dakika integer) returns json
language plpgsql security definer set search_path = '' as $$
declare h public.deneme_hesaplari%rowtype;
begin
  perform public.admin_guard();
  if p_dakika is null or p_dakika not between 60 and 527040 then raise exception 'Süre 1 saat ile 366 gün arasında olmalı'; end if;
  select * into h from public.deneme_hesaplari where user_id = p_id for update;
  if not found then raise exception 'Deneme hesabı bulunamadı'; end if;
  if h.kapandi is null then
    if h.dakika + p_dakika > 527040 then raise exception 'Toplam süre 366 günü geçemez'; end if;
    update public.deneme_hesaplari set dakika = dakika + p_dakika, bitis = bitis + make_interval(mins => p_dakika) where user_id = p_id;
  else
    update public.deneme_hesaplari set kapandi = null, kapanma = null, dakika = p_dakika, son_giris_hakki = now() + interval '14 days',
      basladi = case when h.basladi is null then null else now() end,
      bitis = case when h.basladi is null then null else now() + make_interval(mins => p_dakika) end
     where user_id = p_id;
    perform public.deneme_ac_ic(p_id);
  end if;
  perform public.deneme_paket_yaz(p_id);
  perform public.admin_log(case when h.kapandi is null then 'deneme_uzat' else 'deneme_yeniden' end, p_id, coalesce(h.ad, h.eposta), jsonb_build_object('dakika', p_dakika));
  return json_build_object('ok', true, 'bitis', (select bitis from public.deneme_hesaplari where user_id = p_id));
end $$;

create or replace function public.admin_deneme_panel(p_id uuid, p_hepsi boolean, p_paketler text[]) returns json
language plpgsql security definer set search_path = '' as $$
declare ks text[]; l text;
begin
  perform public.admin_guard();
  select coalesce(array_agg(code order by sort), '{}') into ks from public.package_catalog where active and kind <> 'set' and (coalesce(p_hepsi, false) or code = any (coalesce(p_paketler, '{}')));
  update public.deneme_hesaplari set hepsi = coalesce(p_hepsi, false), paketler = ks where user_id = p_id returning coalesce(ad, eposta) into l;
  if not found then raise exception 'Deneme hesabı bulunamadı'; end if;
  update public.profiles set secili_paketler = ks where id = p_id;
  perform public.deneme_paket_yaz(p_id);
  perform public.admin_log('deneme_panel', p_id, l, jsonb_build_object('hepsi', coalesce(p_hepsi, false), 'paketler', to_jsonb(ks)));
  return json_build_object('ok', true);
end $$;

/* deneme kaydı kalkar, hesap normal ve süresiz olur; verilen paketler süresiz kalır */
create or replace function public.admin_deneme_kalici(p_id uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare l text;
begin
  perform public.admin_guard();
  perform 1 from public.deneme_hesaplari where user_id = p_id;
  if not found then raise exception 'Deneme hesabı bulunamadı'; end if;
  update public.user_packages set source = 'yonetici', valid_until = null where user_id = p_id and source = 'deneme';
  delete from public.deneme_hesaplari where user_id = p_id returning coalesce(ad, eposta) into l;
  perform public.deneme_ac_ic(p_id);
  perform public.admin_log('deneme_kalici', p_id, l, '{}'::jsonb);
  return json_build_object('ok', true);
end $$;

/* ---------- paket kilidi: deneme hesabında seçilen paneller dışında kalanlar kapalı ----------
   Var olan fonksiyonun adı değiştirilir, gövdesine dokunulmaz; önüne ince bir katman konur. */
do $$
begin
  if to_regprocedure('public.acadex_paketlerim_asil()') is null then
    execute 'alter function public.acadex_paketlerim() rename to acadex_paketlerim_asil';
  end if;
end $$;
create or replace function public.acadex_paketlerim() returns json
language plpgsql stable security definer set search_path = '' as $$
declare h public.deneme_hesaplari%rowtype;
begin
  select * into h from public.deneme_hesaplari where user_id = auth.uid();
  if not found or h.hepsi then return public.acadex_paketlerim_asil(); end if;
  return json_build_object('sistem', true, 'kaynak', 'paket', 'paketler', (
    select coalesce(json_agg(json_build_object('code', up.code, 'source', up.source, 'valid_until', up.valid_until) order by up.code), '[]'::json)
      from public.user_packages up where up.user_id = h.user_id and (up.valid_until is null or up.valid_until > now())));
end $$;

/* ---------- yetkiler ---------- */
revoke all on function public.deneme_paket_yaz(uuid), public.deneme_kapat_ic(uuid, text), public.deneme_ac_ic(uuid), public.deneme_baslat_ic(uuid, timestamptz), public.deneme_tara() from public, anon, authenticated;
revoke all on function public.deneme_durumum(), public.admin_deneme_liste(), public.admin_deneme_kur(uuid, text, text, integer, boolean, text[]), public.admin_deneme_kapat(uuid),
  public.admin_deneme_uzat(uuid, integer), public.admin_deneme_panel(uuid, boolean, text[]), public.admin_deneme_kalici(uuid) from public, anon;
grant execute on function public.deneme_durumum(), public.admin_deneme_liste(), public.admin_deneme_kur(uuid, text, text, integer, boolean, text[]), public.admin_deneme_kapat(uuid),
  public.admin_deneme_uzat(uuid, integer), public.admin_deneme_panel(uuid, boolean, text[]), public.admin_deneme_kalici(uuid) to authenticated;
grant execute on function public.acadex_paketlerim() to anon, authenticated;

/* ---------- zamanlayıcı ---------- */
select cron.schedule('deneme-hesap-tara', '* * * * *', 'select public.deneme_tara()');

-- Kontrol: üçü de true olmalı
select to_regclass('public.deneme_hesaplari') is not null as tablo_var,
       to_regprocedure('public.acadex_paketlerim_asil()') is not null as paket_katmani,
       exists (select 1 from cron.job where jobname = 'deneme-hesap-tara' and active) as zamanlayici;
