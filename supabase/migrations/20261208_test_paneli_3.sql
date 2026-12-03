-- ==========================================================================
-- Test Paneli · 3. adım (08.12.2026): sağlam gönderim, önem, atama, kapanış türleri, bildirim
--
-- 20261024c, 20261024d, 20261127_tp_bildiren, 20261028_canli_destek ve 20261029_web_push'tan SONRA,
-- Supabase → SQL Editor'de bir kez çalıştır. Tekrar çalıştırmak zarar vermez.
-- Uygulama bu dosya çalışmadan da çalışır (yeni alanları atıp yeniden dener); ama çift kayıt koruması,
-- önem, atama, "tekrar / yapılmayacak" ve telefon bildirimi ancak bundan sonra açılır.
--
--   1) client_id      : aynı kaydın iki kez açılmasını sunucu engeller (yanıt kaybolsa, iki sekme açık olsa da)
--   2) priority       : dusuk / normal / yuksek / acil
--   3) assignee_email : kaydı üstlenen ekip üyesi
--   4) durumlar       : + tekrar (tekrar_no: hangi kaydın tekrarı), + yapilmayacak — ikisi de kapalı sayılır
--   5) telefon bildirimi: yeni kayıt → sahip(ler); durum ve yorum → bildiren + üstlenen; atama → atanan
--   6) görüntü deposu : hiçbir kayda bağlı olmayan görüntüyü ekip üyesi silebilir (başka hesaptan açılan kayıt)
--   7) admin_test_overview: kişi sayıları gönderen hesaba değil BİLDİRENE göre
--   8) admin_exam_reports / admin_exam_report_set: sınavdaki "bu soru hatalı" bildirimleri yönetim panelinde
--   9) support_open   : giriş yapmış kullanıcıda saatlik IP sınırı 6 → 60 (kampüs ağı tek IP)
-- ==========================================================================

alter table public.tp_items add column if not exists client_id uuid;
alter table public.tp_items add column if not exists priority text not null default 'normal';
alter table public.tp_items add column if not exists assignee_email text;
alter table public.tp_items add column if not exists tekrar_no bigint;
create unique index if not exists tp_items_client_idx on public.tp_items (client_id) where client_id is not null;

alter table public.tp_items drop constraint if exists tp_items_priority_check;
alter table public.tp_items add constraint tp_items_priority_check check (priority in ('dusuk', 'normal', 'yuksek', 'acil'));
alter table public.tp_items drop constraint if exists tp_items_status_check;
alter table public.tp_items add constraint tp_items_status_check check (status in ('yeni', 'inceleniyor', 'duzeltildi', 'dogrulandi', 'tekrar', 'yapilmayacak'));

create or replace function public.tp_kapali(s text) returns boolean language sql immutable as $$
  select s in ('dogrulandi', 'tekrar', 'yapilmayacak')
$$;

-- ---------- kayıt koruması ----------
create or replace function public.tp_items_guard()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare me text := public.tp_my_email();
begin
  new.assignee_email := nullif(lower(trim(coalesce(new.assignee_email, ''))), '');
  if new.assignee_email is not null and (tg_op = 'INSERT' or new.assignee_email is distinct from old.assignee_email)
     and not exists (select 1 from tp_members m where m.email = new.assignee_email) then
    new.assignee_email := null;
  end if;
  if new.status <> 'tekrar' then new.tekrar_no := null; end if;

  if tg_op = 'INSERT' then
    new.author_email := me; new.author_id := auth.uid();
    /* bildiren yalnız ekipten biri olabilir; boş ya da yabancıysa hesabın sahibi */
    new.reporter_email := lower(trim(coalesce(new.reporter_email, '')));
    if new.reporter_email = '' or not exists (select 1 from tp_members m where m.email = new.reporter_email) then
      new.reporter_email := me;
    end if;
    new.status := 'yeni'; new.status_by := null; new.status_at := null; new.tekrar_no := null;
    new.created_at := now(); new.updated_at := now();
    return new;
  end if;

  new.author_email := old.author_email; new.author_id := old.author_id; new.created_at := old.created_at;
  new.reporter_email := old.reporter_email; new.client_id := old.client_id; new.source := old.source;
  if old.author_email <> me and coalesce(old.reporter_email, '') <> me and not public.tp_is_owner()
     and (new.kind, new.title, new.page, new.device, new.detail, new.shots)
         is distinct from (old.kind, old.title, old.page, old.device, old.detail, old.shots) then
    raise exception 'Bu kaydı yalnızca yazan kişi düzenleyebilir' using errcode = '42501';
  end if;
  new.updated_at := now();
  /* her değişiklik ayrı geçmiş satırı: durumla birlikte yapılan düzenleme de görünür */
  if new.status is distinct from old.status then
    new.status_by := me; new.status_at := now();
    insert into tp_history (item_id, actor_email, action, from_status, to_status) values (new.id, me, 'durum', old.status, new.status);
  end if;
  if new.priority is distinct from old.priority then
    insert into tp_history (item_id, actor_email, action, from_status, to_status) values (new.id, me, 'oncelik', old.priority, new.priority);
  end if;
  if new.assignee_email is distinct from old.assignee_email then
    insert into tp_history (item_id, actor_email, action, from_status, to_status) values (new.id, me, 'atama', old.assignee_email, new.assignee_email);
  end if;
  if (new.kind, new.title, new.page, new.device, new.detail, new.shots)
     is distinct from (old.kind, old.title, old.page, old.device, old.detail, old.shots) then
    insert into tp_history (item_id, actor_email, action) values (new.id, me, 'duzenledi');
  end if;
  return new;
end $$;

-- ---------- telefon bildirimi ----------
-- Kişi, bildirimi Ayarlar → Bildirimler'de o cihazda açtıysa gider. Tetikleyici hata verse de kayıt ASLA bozulmaz.
create or replace function public.tp_bildir(p_email text, p_baslik text, p_govde text, p_no bigint, p_dedupe text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare uid uuid;
begin
  if coalesce(p_email, '') = '' or lower(p_email) = public.tp_my_email() then return; end if;   /* kendi yaptığın iş sana bildirilmez */
  if not exists (select 1 from tp_members where email = lower(p_email)) then return; end if;
  select id into uid from auth.users where lower(email) = lower(p_email) limit 1;
  if uid is null then return; end if;
  perform public.push_enqueue_user(uid, 'testpanel', p_baslik, p_govde, '/panel.html#k-' || p_no, p_dedupe, 'tp:' || p_no);
exception when others then
  raise warning 'tp_bildir: %', sqlerrm;
end $$;
revoke all on function public.tp_bildir(text, text, text, bigint, text) from public, anon, authenticated;

create or replace function public.tp_items_push()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare r record; kim text; tur text; me text := public.tp_my_email();
  ad constant jsonb := '{"yeni":"Yeni","inceleniyor":"İnceleniyor","duzeltildi":"Düzeltildi","dogrulandi":"Doğrulandı","tekrar":"Tekrar","yapilmayacak":"Yapılmayacak"}';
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
  if new.status is distinct from old.status then
    for r in select distinct e from unnest(array[coalesce(new.reporter_email, new.author_email), new.assignee_email]) e where e is not null loop
      perform public.tp_bildir(r.e, '#' || new.no || ' → ' || coalesce(ad ->> new.status, new.status),
        case when new.status = 'duzeltildi' then 'Tekrar bakar mısın? ' else '' end || new.title, new.no, 'tp:durum:' || new.no || ':' || new.status || ':' || to_char(now(), 'YYYYMMDDHH24MI'));
    end loop;
  end if;
  if new.assignee_email is distinct from old.assignee_email and new.assignee_email is not null then
    perform public.tp_bildir(new.assignee_email, '#' || new.no || ' sana atandı', kim || ': ' || new.title, new.no, 'tp:atama:' || new.no || ':' || to_char(now(), 'YYYYMMDDHH24MI'));
  end if;
  return null;
exception when others then
  raise warning 'tp_items_push: %', sqlerrm; return null;
end $$;
drop trigger if exists tp_items_push on public.tp_items;
create trigger tp_items_push after insert or update on public.tp_items for each row execute function public.tp_items_push();

create or replace function public.tp_comments_push()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare i record; r record; kim text;
begin
  select no, title, reporter_email, author_email, assignee_email into i from tp_items where id = new.item_id;
  select coalesce(name, 'Ekip') into kim from tp_members where email = new.author_email;
  for r in select distinct e from (
      select unnest(array[coalesce(i.reporter_email, i.author_email), i.assignee_email]) e
      union select author_email from tp_comments where item_id = new.item_id
    ) x where e is not null loop
    perform public.tp_bildir(r.e, '#' || i.no || ' · ' || coalesce(kim, 'Ekip') || ' yazdı', left(regexp_replace(new.body, '\s+', ' ', 'g'), 140), i.no, 'tp:yorum:' || new.id);
  end loop;
  return null;
exception when others then
  raise warning 'tp_comments_push: %', sqlerrm; return null;
end $$;
drop trigger if exists tp_comments_push on public.tp_comments;
create trigger tp_comments_push after insert on public.tp_comments for each row execute function public.tp_comments_push();

-- ---------- görüntü deposu: sahipsiz görüntüyü ekip silebilir ----------
drop policy if exists tp_shots_delete on storage.objects;
create policy tp_shots_delete on storage.objects for delete to authenticated
  using (bucket_id = 'test-panel' and ((storage.foldername(name))[1] = auth.uid()::text or public.tp_is_owner()
    or (public.tp_is_member() and not exists (select 1 from public.tp_items i where storage.objects.name = any (i.shots)))));

-- ---------- yönetim paneli özeti: kişi = bildiren ----------
create or replace function public.admin_test_overview()
returns json language plpgsql stable security definer set search_path to 'public' as $$
declare r json;
begin
  perform public.admin_guard();
  with it as (select *, coalesce(reporter_email, author_email) kim, public.tp_kapali(status) kapali from tp_items)
  select json_build_object(
    'total',        (select count(*) from it),
    'open',         (select count(*) from it where not kapali),
    'open_hata',    (select count(*) from it where kind = 'hata' and not kapali),
    'open_tasarim', (select count(*) from it where kind = 'tasarim' and not kapali),
    'open_oneri',   (select count(*) from it where kind = 'oneri' and not kapali),
    'open_acil',    (select count(*) from it where priority = 'acil' and not kapali),
    'week_new',     (select count(*) from it where created_at > now() - interval '7 days'),
    'week_done',    (select count(*) from it where kapali and status_at > now() - interval '7 days'),
    'from_app',     (select count(*) from it where source = 'uygulama'),
    'open_soru',    (select count(*) from exam_question_feedback where kind = 'report' and status = 'open'),   -- menüdeki Şikâyetler rozetine eklenir
    'by_status',    (select coalesce(json_object_agg(status, n), '{}'::json) from (select status, count(*) n from it group by status) s),
    'by_page',      (select coalesce(json_agg(x order by x.n desc, x.page), '[]'::json) from (
                       select coalesce(nullif(page, ''), 'belirtilmedi') page, count(*) n,
                              count(*) filter (where kind = 'hata') hata from it where not kapali group by 1) x),
    'oldest',       (select coalesce(json_agg(x), '[]'::json) from (
                       select i.no, i.kind, i.status, i.title, i.page, i.created_at, i.priority, coalesce(m.name, i.kim) author
                       from it i left join tp_members m on m.email = i.kim
                       where not i.kapali order by i.created_at asc limit 6) x),
    'recent',       (select coalesce(json_agg(x), '[]'::json) from (
                       select i.no, i.kind, i.status, i.title, i.page, i.created_at, i.source, i.priority, coalesce(m.name, i.kim) author,
                              (select count(*) from tp_votes v where v.item_id = i.id) votes,
                              (select count(*) from tp_comments c where c.item_id = i.id) comments
                       from it i left join tp_members m on m.email = i.kim
                       order by i.created_at desc limit 8) x),
    'people',       (select coalesce(json_agg(x order by x.role desc, x.name), '[]'::json) from (
                       select m.name, m.email, m.color, m.role,
                              (select count(*) from it i where i.kim = m.email) opened,
                              (select count(*) from it i where i.kim = m.email and not i.kapali) open,
                              (select count(*) from tp_comments c where c.author_email = m.email) comments,
                              (select max(i.created_at) from it i where i.kim = m.email) last_at
                       from tp_members m) x)
  ) into r;
  return r;
end $$;
revoke all on function public.admin_test_overview() from public, anon;
grant execute on function public.admin_test_overview() to authenticated;

-- ---------- sınavdaki "bu soru hatalı" bildirimleri ----------
-- exam-appeal kaydediyordu ama hiçbir ekran okumuyordu. Öğrencinin cevabı/puanı dönmez; yalnız soru ve bildirim.
create or replace function public.admin_exam_reports(p_status text default 'open', p_limit int default 200)
returns json language plpgsql stable security definer set search_path to 'public' as $$
declare r json;
begin
  perform public.admin_guard();
  select coalesce(json_agg(x), '[]'::json) into r from (
    select f.id, f.exam_id::text exam_id, f.question_id, f.category, f.reason, f.status, f.created_at, f.resolved_at, f.user_id,
           coalesce(p.full_name, '?') reporter_name,
           to_jsonb(e) ->> 'title' exam_title,
           (select jsonb_build_object('question', left(q ->> 'question', 1200), 'type', q ->> 'type', 'options', q -> 'options')
              from jsonb_array_elements(case when jsonb_typeof(to_jsonb(e) -> 'questions') = 'array' then to_jsonb(e) -> 'questions' else '[]'::jsonb end) q
             where q ->> 'id' = f.question_id::text limit 1) soru
      from exam_question_feedback f
      left join exams e on e.id = f.exam_id
      left join profiles p on p.id = f.user_id
     where f.kind = 'report' and (coalesce(p_status, '') = '' or (p_status = 'open') = (f.status = 'open'))
     order by f.created_at desc limit least(greatest(coalesce(p_limit, 200), 1), 500)
  ) x;
  return r;
end $$;

create or replace function public.admin_exam_report_set(p_id bigint, p_status text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  perform public.admin_guard();
  if p_status not in ('open', 'resolved') then raise exception 'DURUM'; end if;
  update exam_question_feedback set status = p_status, resolved_at = case when p_status = 'resolved' then now() end
   where id = p_id and kind = 'report';
end $$;
revoke all on function public.admin_exam_reports(text, int), public.admin_exam_report_set(bigint, text) from public, anon;
grant execute on function public.admin_exam_reports(text, int), public.admin_exam_report_set(bigint, text) to authenticated;

-- ---------- canlı destek: aynı kampüs ağındaki öğrenciler birbirini engellemesin ----------
create or replace function public.support_open(p_token text, p_name text default null, p_email text default null, p_topic text default null, p_page text default null)
returns json language plpgsql security definer set search_path = public as $$
declare t public.support_threads; ip text; n int; uye boolean := auth.uid() is not null and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
begin
  t := public.support_thread_of(p_token);
  if t.id is not null then
    update public.support_threads set
      name = coalesce(nullif(btrim(left(p_name, 80)), ''), name),
      email = coalesce(nullif(btrim(left(p_email, 160)), ''), email),
      status = 'open'
    where id = t.id returning * into t;
    return json_build_object('id', t.id, 'status', t.status);
  end if;
  ip := public.support_hash(split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1));
  select count(*) into n from public.support_threads where ip_hash = ip and created_at > now() - interval '1 hour';
  if n >= (case when uye then 60 else 6 end) then raise exception 'DESTEK_SINIR'; end if;
  if p_email is not null and btrim(p_email) <> '' and btrim(p_email) !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'DESTEK_EPOSTA'; end if;
  insert into public.support_threads (token_hash, ip_hash, name, email, topic, page)
  values (public.support_hash(p_token), ip, nullif(btrim(left(p_name, 80)), ''), nullif(btrim(left(p_email, 160)), ''), nullif(left(p_topic, 60), ''), nullif(left(p_page, 300), ''))
  returning * into t;
  return json_build_object('id', t.id, 'status', t.status);
end $$;

notify pgrst, 'reload schema';

-- kontrol: dördü de true olmalı
select exists (select 1 from information_schema.columns where table_name = 'tp_items' and column_name = 'client_id') as client_id,
       exists (select 1 from information_schema.columns where table_name = 'tp_items' and column_name = 'priority') as onem,
       exists (select 1 from pg_trigger where tgname = 'tp_items_push') as bildirim,
       exists (select 1 from pg_proc where proname = 'admin_exam_reports') as sinav_bildirimi;
