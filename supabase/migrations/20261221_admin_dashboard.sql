-- ==========================================================================
-- Acadex · yönetim paneli: yeni Genel bakış verisi (21.12.2026) — admin_dashboard(p_gun)
-- YALNIZ OKUR, hiçbir tabloyu değiştirmez. admin_guard(): yönetici + iki adımlı doğrulama (aal2).
-- Dönem p_gun gün (7–180); seri önceki dönemi de kapsar (2 × gün) ki istemci "önceki döneme göre %" hesaplasın.
-- Gün sınırları Europe/Istanbul. Dönen alanlar:
--   seri      [{d, kayit, belge, ozet, sinav, aktif}]  (aktif = o gün herhangi bir modülde işlem yapan farklı kişi)
--   modul     [{k, n, once, kisi}]  belge · ozet · sunum · sinav · soru · calisma · cad · kids · yds · ielts · slayt · proje · acadia
--   huni      {kayit, profil, belge, ozet, sinav}   (ilk belge / ilk özet kartı / ilk sınav: farklı kişi)
--   aktiflik  {bugun, hafta, ay, uyuyan, hic}        (profiles.last_active_date)
--   isi       [{g: 1–7 (Pzt–Paz), s: 0–23, n}]       son 90 gün
--   akis      son 30 olay (kayıt, belge, sınav, yönetici işlemi, canlı destek, iletişim formu)
--   saglik    {belge_takili, belge_islenen, push_hata_24s, push_bekleyen, iletisim_okunmamis, askida}
-- Elle çalıştırılır (Supabase SQL Editor). Tekrar çalıştırmak güvenli (create or replace).
-- İstemci: js/admin-cam.js (fonksiyon yoksa eski admin_overview ile sınırlı görünüm).
-- ==========================================================================
create or replace function public.admin_dashboard(p_gun integer default 30)
returns json language plpgsql stable security definer set search_path = public as $$
declare g integer := least(greatest(coalesce(p_gun, 30), 7), 180); r json;
begin
  perform public.admin_guard();
  with p as (select g as gg),
  t0 as (select (now() at time zone 'Europe/Istanbul')::date as bugun),
  sinir as (select bugun, bugun - (gg - 1) as bas, bugun - (2 * gg - 1) as obas from t0, p),
  olay as (
    select 'kayit'::text k, (created_at at time zone 'Europe/Istanbul') ts, id as u from profiles
    union all select 'belge', (uploaded_at at time zone 'Europe/Istanbul'), user_id from documents
    union all select 'ozet', (created_at at time zone 'Europe/Istanbul'), user_id from study_cards
    union all select 'sinav', (created_at at time zone 'Europe/Istanbul'), user_id from exams
    union all select 'sunum', (created_at at time zone 'Europe/Istanbul'), user_id from presentations
    union all select 'soru', (created_at at time zone 'Europe/Istanbul'), user_id from question_attempts
    union all select 'calisma', (created_at at time zone 'Europe/Istanbul'), user_id from study_lab_sessions
    union all select 'cad', (updated_at at time zone 'Europe/Istanbul'), user_id from cad_projeler where silindi is null
    union all select 'kids', (created_at at time zone 'Europe/Istanbul'), null::uuid from kids_oturumlar
    union all select 'yds', (updated_at at time zone 'Europe/Istanbul'), user_id from yds_ilerleme
    union all select 'ielts', (updated_at at time zone 'Europe/Istanbul'), user_id from ielts_ilerleme
    union all select 'slayt', (created_at at time zone 'Europe/Istanbul'), user_id from ozet_slayt_kullanim
    union all select 'proje', (created_at at time zone 'Europe/Istanbul'), user_id from sandbox_projects
    union all select 'acadia', gun::timestamp, user_id from acadia_kullanim
  )
  select json_build_object(
    'gun', (select gg from p),
    'bugun', (select to_char(bugun, 'YYYY-MM-DD') from sinir),
    'seri', (select json_agg(json_build_object('d', to_char(d, 'YYYY-MM-DD'),
        'kayit', (select count(*) from olay o where o.k = 'kayit' and o.ts::date = d),
        'belge', (select count(*) from olay o where o.k = 'belge' and o.ts::date = d),
        'ozet', (select count(*) from olay o where o.k = 'ozet' and o.ts::date = d),
        'sinav', (select count(*) from olay o where o.k = 'sinav' and o.ts::date = d),
        'aktif', (select count(distinct o.u) from olay o where o.ts::date = d and o.u is not null)) order by d)
      from sinir, generate_series(sinir.obas, sinir.bugun, interval '1 day') as gs(dd), lateral (select gs.dd::date as d) x),
    'modul', (select json_agg(json_build_object('k', k, 'n', n, 'once', once, 'kisi', kisi) order by n desc) from (
        select o.k, count(*) filter (where o.ts::date >= s.bas) n, count(*) filter (where o.ts::date >= s.obas and o.ts::date < s.bas) once,
               count(distinct o.u) filter (where o.ts::date >= s.bas) kisi
        from olay o, sinir s where o.k <> 'kayit' group by o.k) m),
    'huni', json_build_object(
        'kayit', (select count(*) from profiles),
        'profil', (select count(*) from profiles where department <> '' and coalesce(student_number, '') not like 'oauth-%'),
        'belge', (select count(distinct user_id) from documents d join profiles pr on pr.id = d.user_id),
        'ozet', (select count(distinct user_id) from study_cards c join profiles pr on pr.id = c.user_id),
        'sinav', (select count(distinct user_id) from exams e join profiles pr on pr.id = e.user_id)),
    'aktiflik', (select json_build_object(
        'bugun', count(*) filter (where last_active_date = s.bugun),
        'hafta', count(*) filter (where last_active_date between s.bugun - 6 and s.bugun - 1),
        'ay', count(*) filter (where last_active_date between s.bugun - 29 and s.bugun - 7),
        'uyuyan', count(*) filter (where last_active_date < s.bugun - 29),
        'hic', count(*) filter (where last_active_date is null)) from profiles, sinir s),
    'isi', (select json_agg(json_build_object('g', gn, 's', sa, 'n', n)) from (
        select extract(isodow from ts)::int gn, extract(hour from ts)::int sa, count(*) n from olay o, sinir s
        where o.ts::date >= s.bugun - 89 and o.k in ('kayit', 'belge', 'ozet', 'sinav', 'sunum', 'calisma', 'slayt') group by 1, 2) h),
    'akis', (select json_agg(a order by a.t desc) from (select * from (
        (select 'kayit' tur, pr.created_at t, coalesce(nullif(pr.full_name, ''), pr.email) kim, coalesce(nullif(pr.department, ''), '') ne, pr.id::text ref from profiles pr order by pr.created_at desc limit 8)
        union all (select 'belge', d.uploaded_at, coalesce(nullif(pr.full_name, ''), pr.email), d.file_name, d.user_id::text from documents d left join profiles pr on pr.id = d.user_id order by d.uploaded_at desc limit 8)
        union all (select 'sinav', e.created_at, coalesce(nullif(pr.full_name, ''), pr.email), coalesce(e.exam_type, '') || coalesce(' · ' || e.course_code, ''), e.user_id::text from exams e left join profiles pr on pr.id = e.user_id order by e.created_at desc limit 6)
        union all (select 'yonetim', l.created_at, coalesce(l.actor_name, 'yönetici'), l.action || coalesce(' · ' || l.target_label, ''), coalesce(l.target_user_id::text, '') from admin_audit_log l order by l.created_at desc limit 8)
        union all (select 'destek', m.created_at, 'canlı destek', left(m.body, 90), m.thread_id::text from support_messages m where m.sender <> 'admin' order by m.created_at desc limit 5)
        union all (select 'iletisim', c.created_at, c.name, left(c.message, 90), c.id::text from contact_messages c order by c.created_at desc limit 5)
      ) u order by u.t desc limit 30) a),
    'saglik', json_build_object(
        'belge_takili', (select count(*) from documents where status not in ('summarized', 'uploaded') and uploaded_at < now() - interval '30 minutes'),
        'belge_islenen', (select count(*) from documents where status not in ('summarized', 'uploaded') and uploaded_at >= now() - interval '30 minutes'),
        'push_hata_24s', (select count(*) from push_outbox where error is not null and created_at >= now() - interval '24 hours'),
        'push_bekleyen', (select count(*) from push_outbox where sent_at is null and error is null and coalesce(send_after, created_at) < now() - interval '1 hour'),
        'iletisim_okunmamis', (select count(*) from contact_messages where not coalesce(is_read, false)),
        'askida', (select count(*) from profiles where is_suspended))
  ) into r;
  return r;
end $$;
revoke all on function public.admin_dashboard(integer) from public, anon;
grant execute on function public.admin_dashboard(integer) to authenticated;
