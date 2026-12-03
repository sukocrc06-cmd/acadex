-- Prepared for manual comparison only; NOT RUN.
-- All statements below are SELECT-only. Run only with separate user authorization,
-- against the intended Supabase project, and do not apply the migration until the
-- live definitions match the repository assumptions.

-- 1) Before running any query, select the intended Supabase project in the
-- dashboard and visually confirm its project reference. This query provides
-- supporting connection details; it cannot independently identify the dashboard
-- project reference.
select current_database() as database_name,
       current_user as database_role,
       current_setting('server_version') as server_version,
       inet_server_addr() as server_address,
       inet_server_port() as server_port;

-- 2) Read the requested code's current identity, active state and expiry.
select id, kod, aktif, son_tarih
from public.ders_kodlari
where kod = 'ISTAT2026';

-- 3) Read the live function bodies, signatures, security mode and search_path.
select p.oid::regprocedure as signature,
       pg_get_function_identity_arguments(p.oid) as arguments,
       pg_get_function_result(p.oid) as result_type,
       p.prosecdef as security_definer,
       p.proconfig as function_settings,
       pg_get_functiondef(p.oid) as live_definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.oid in (
    to_regprocedure('public.ders_kodu_dogrula(text)'),
    to_regprocedure('public.misafir_kaydet(text,text,text)'),
    to_regprocedure('public.admin_ders_kodu_sure_uzat(uuid,date)'),
    to_regprocedure('public.current_is_admin()')
  )
order by p.proname;

-- 4) Compare the live columns and nullability assumed by the migration.
select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and ((table_name = 'ders_kodlari' and column_name in
        ('id','kod','aktif','son_tarih','kilit_bitis','hata_sayi'))
    or (table_name = 'ders_konuklari' and column_name in
        ('user_id','kod_id','rumuz','bolum','giris_sayi','son_giris')))
order by table_name, ordinal_position;

-- 5) Verify current execute grants for the live entry points.
select routine_name, grantee, privilege_type
from information_schema.routine_privileges
where specific_schema = 'public'
  and routine_name in
      ('ders_kodu_dogrula','misafir_kaydet','admin_ders_kodu_sure_uzat','current_is_admin')
order by routine_name, grantee, privilege_type;

-- Compare these results to the function bodies and grants in
-- supabase/migrations/20261203b_istat_ders_kodu_sure_uzat.sql. Stop for review
-- if signatures, column nullability, helper behavior or grants differ.
