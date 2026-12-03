-- ACADEX STAT-01: yönetici tarafından ders kodu son tarihini uzatma.
-- Süresi dolmuş (aktif=true) kod açılabilir; elle kapatılmış aktif=false
-- kod yeniden etkinleştirilemez. Kod/konuk/ilerleme satırlarına dokunulmaz.
-- Son kullanım, Europe/Istanbul takvim gününün sonuna kadar sürer.

create or replace function public.ders_kodu_dogrula(p_kod text)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v public.ders_kodlari%rowtype;
begin
  select * into v from public.ders_kodlari where kod = upper(trim(coalesce(p_kod, '')));
  if not found then return jsonb_build_object('ok', false, 'neden', 'kod'); end if;
  if v.kilit_bitis is not null and v.kilit_bitis > now() then
    return jsonb_build_object('ok', false, 'neden', 'kilit');
  end if;
  if not v.aktif or (v.son_tarih is not null and v.son_tarih < (now() at time zone 'Europe/Istanbul')::date) then
    update public.ders_kodlari set
      kilit_bitis = case when hata_sayi + 1 >= 20 then now() + interval '10 minutes' else kilit_bitis end,
      hata_sayi = case when hata_sayi + 1 >= 20 then 0 else hata_sayi + 1 end
    where id = v.id;
    return jsonb_build_object('ok', false, 'neden', 'pasif');
  end if;
  update public.ders_kodlari set hata_sayi = 0 where id = v.id;
  return jsonb_build_object('ok', true, 'ders', v.ders);
end $$;

create or replace function public.misafir_kaydet(p_kod text, p_rumuz text default '', p_bolum text default '')
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare v_kod public.ders_kodlari%rowtype; v_anon boolean; v_ad text; v_bolum text;
begin
  select coalesce(is_anonymous, false) into v_anon from auth.users where id = auth.uid();
  if auth.uid() is null or not v_anon then return false; end if;
  select * into v_kod from public.ders_kodlari
   where kod = upper(trim(coalesce(p_kod, ''))) and aktif
     and (son_tarih is null or son_tarih >= (now() at time zone 'Europe/Istanbul')::date);
  if not found then return false; end if;
  v_ad := left(trim(coalesce(p_rumuz, '')), 40);
  v_bolum := left(trim(coalesce(p_bolum, '')), 60);
  insert into public.ders_konuklari (user_id, kod_id, rumuz, bolum)
  values (auth.uid(), v_kod.id, v_ad, v_bolum)
  on conflict (user_id) do update
    set giris_sayi = ders_konuklari.giris_sayi + 1,
        son_giris = now(),
        rumuz = case when excluded.rumuz <> '' then excluded.rumuz else ders_konuklari.rumuz end,
        bolum = case when excluded.bolum <> '' then excluded.bolum else ders_konuklari.bolum end;
  if v_ad <> '' then update public.profiles set full_name = v_ad where id = auth.uid(); end if;
  if v_bolum <> '' then update public.profiles set department = v_bolum where id = auth.uid(); end if;
  return true;
end $$;
revoke all on function public.misafir_kaydet(text, text, text) from public, anon;
grant execute on function public.misafir_kaydet(text, text, text) to authenticated;

create or replace function public.admin_ders_kodu_sure_uzat(p_kod_id uuid, p_son_tarih date)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare v public.ders_kodlari%rowtype; v_bugun date := (now() at time zone 'Europe/Istanbul')::date;
begin
  if public.current_is_admin() is distinct from true then
    raise exception 'yetki yok' using errcode = '42501';
  end if;
  if p_son_tarih is null or p_son_tarih < v_bugun then
    raise exception 'DERS_TARIH_GECMIS' using errcode = '22023';
  end if;
  select * into v from public.ders_kodlari where id = p_kod_id for update;
  if not found then raise exception 'DERS_KODU_YOK' using errcode = 'P0002'; end if;
  if v.aktif is distinct from true then raise exception 'DERS_KODU_MANUEL_KAPALI' using errcode = '22023'; end if;
  if v.son_tarih is null then raise exception 'DERS_KODU_SURESIZ' using errcode = '22023'; end if;
  if v.son_tarih is not null and p_son_tarih <= v.son_tarih then
    raise exception 'DERS_TARIH_UZATMALI' using errcode = '22023';
  end if;
  update public.ders_kodlari set son_tarih = p_son_tarih where id = v.id;
  return true;
end $$;
revoke all on function public.admin_ders_kodu_sure_uzat(uuid, date) from public, anon;
grant execute on function public.admin_ders_kodu_sure_uzat(uuid, date) to authenticated;
