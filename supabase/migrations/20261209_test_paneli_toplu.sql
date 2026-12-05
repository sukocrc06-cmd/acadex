-- =====================================================================
-- TEST PANELİ: TOPLU DURUM DEĞİŞİKLİĞİNDE TEK BİLDİRİM
-- 20261208_test_paneli_3.sql'den SONRA, Supabase SQL Editor'de elle çalıştırılır. Yeniden çalıştırmak zararsızdır.
--
-- NEDEN: panelde "Toplu seç" ile 40 kayıt birden "Düzeltildi" yapılınca bildiren kişinin telefonuna 40 ayrı
-- bildirim gidiyordu. Durum bildirimi artık satır başına değil ifade başına hesaplanır: bir kişiye aynı anda
-- en çok 3 kayıt düşüyorsa eskisi gibi tek tek, fazlasıysa "40 kayıt → Düzeltildi" diye bir kez gider.
-- Bu dosya çalıştırılmasa da toplu seçim çalışır; yalnız bildirimler tek tek gider.
-- =====================================================================

-- yeni kayıt ve atama: 20261208'deki ile aynı; durum bildirimi aşağıdaki tetikleyiciye taşındı
create or replace function public.tp_items_push()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare r record; kim text; tur text; me text := public.tp_my_email();
begin
  select name into kim from tp_members where email = case when tg_op = 'INSERT' then coalesce(new.reporter_email, me) else me end;
  kim := coalesce(kim, 'Ekip');
  if tg_op = 'INSERT' then
    tur := case new.kind when 'hata' then 'Yeni hata' when 'tasarim' then 'Yeni tasarım eksiği' else 'Yeni öneri' end;
    if new.priority = 'acil' then tur := 'ACİL · ' || tur; end if;
    for r in select email from tp_members where role = 'owner' loop
      perform public.tp_bildir(r.email, tur || ' #' || new.no, kim || ': ' || new.title || case when new.page <> '' then ' · ' || new.page else '' end, new.no, 'tp:yeni:' || new.no);
    end loop;
    return null;
  end if;
  if new.assignee_email is distinct from old.assignee_email and new.assignee_email is not null then
    perform public.tp_bildir(new.assignee_email, '#' || new.no || ' sana atandı', kim || ': ' || new.title, new.no, 'tp:atama:' || new.no || ':' || to_char(now(), 'YYYYMMDDHH24MI'));
  end if;
  return null;
exception when others then
  raise warning 'tp_items_push: %', sqlerrm; return null;
end $$;

create or replace function public.tp_items_push_durum()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare r record; i int; an text := to_char(now(), 'YYYYMMDDHH24MI');
  ad constant jsonb := '{"yeni":"Yeni","inceleniyor":"İnceleniyor","duzeltildi":"Düzeltildi","dogrulandi":"Doğrulandı","tekrar":"Tekrar","yapilmayacak":"Yapılmayacak"}';
begin
  for r in
    select k.e, y.status, count(*)::int n, array_agg(y.no order by y.no) nolar, array_agg(y.title order by y.no) basliklar
    from yeni y join eski o on o.id = y.id
    cross join lateral (select distinct lower(e) e from unnest(array[coalesce(y.reporter_email, y.author_email), y.assignee_email]) e where e is not null) k
    where y.status is distinct from o.status
    group by k.e, y.status
  loop
    if r.n <= 3 then
      for i in 1 .. r.n loop
        perform public.tp_bildir(r.e, '#' || r.nolar[i] || ' → ' || coalesce(ad ->> r.status, r.status),
          case when r.status = 'duzeltildi' then 'Tekrar bakar mısın? ' else '' end || r.basliklar[i], r.nolar[i], 'tp:durum:' || r.nolar[i] || ':' || r.status || ':' || an);
      end loop;
    else
      perform public.tp_bildir(r.e, r.n || ' kayıt → ' || coalesce(ad ->> r.status, r.status),
        case when r.status = 'duzeltildi' then 'Tekrar bakar mısın? ' else '' end || '#' || array_to_string(r.nolar, ', #'), r.nolar[1], 'tp:toplu:' || r.nolar[1] || ':' || r.status || ':' || an);
    end if;
  end loop;
  return null;
exception when others then
  raise warning 'tp_items_push_durum: %', sqlerrm; return null;
end $$;
revoke all on function public.tp_items_push_durum() from public, anon, authenticated;
drop trigger if exists tp_items_push_durum on public.tp_items;
create trigger tp_items_push_durum after update on public.tp_items
  referencing old table as eski new table as yeni for each statement execute function public.tp_items_push_durum();
