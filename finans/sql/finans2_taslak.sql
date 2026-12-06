-- ============================================================================
-- ACADEX FİNANS 2.0 · VERİTABANI TASLAĞI (finans/sql/finans2_taslak.sql), 06.12.2026
-- DURUM: TASLAK — UYGULANMADI. Çalıştırmadan önce mevcut şema denetlenmeli (yinelenen tablo,
-- mevcut current_is_admin() fonksiyonu, isim çakışması). Uygulama kararı ve çalıştırma kullanıcıdadır.
--
-- İlkeler (Acadex Finance 2.0 mimari belgesi, bölüm 7–8):
--   * Kimlik Supabase Auth'tan (auth.uid()); ikinci kimlik sistemi yok.
--   * Tutarlar KURUŞ cinsinden bigint; kayan nokta yok.
--   * Olay günlüğü yalnız eklenir (UPDATE/DELETE politikası yok); düzeltme = ters kayıt/yeni olay.
--   * Idempotency: (session_id, idem_key) tekil.
--   * Senaryo sürümü oturuma sabitlenir (scenario_version_id).
--   * Puan ve değerlendirme istemciden güvenilir kabul edilmez: finance_evaluations'a istemci yazamaz;
--     finans/motor/oturum.js aynı saf fonksiyonlarla bir Edge Function'da çalıştırılıp sonucu o yazar.
--   * Service role anahtarı istemciye gönderilmez.
-- ============================================================================

-- ---------- katalog (herkes okur, yalnız yönetici yazar) ----------
create table if not exists public.finance_worlds (
  id text primary key,                       -- banka | sirket | holding
  title text not null, summary text, color text, sort int default 0
);
create table if not exists public.finance_labs (
  id text primary key, world_id text not null references public.finance_worlds(id),
  title text not null, summary text, status text not null default 'yakinda' check (status in ('taslak','yakinda','yayinda')), sort int default 0
);
create table if not exists public.finance_scenarios (
  id text primary key,                       -- kredi-basvurusu | nakit-akisi | ithalat-maliyeti
  lab_id text not null references public.finance_labs(id), title text not null, summary text, level text
);
create table if not exists public.finance_scenario_versions (
  id uuid primary key default gen_random_uuid(),
  scenario_id text not null references public.finance_scenarios(id),
  version text not null,                     -- '1.0.0'
  status text not null default 'taslak' check (status in ('taslak','test','yayinda','emekli')),
  definition jsonb not null,                 -- görevler, ölçütler, kaynaklar (kod motoru: finans/senaryo/*.js)
  sources jsonb not null default '[]',       -- [{kurum, konu, kontrol}] mevzuat kaynağı ve son kontrol tarihi
  created_at timestamptz not null default now(), unique (scenario_id, version)
);
create table if not exists public.finance_career_paths (id text primary key, title text not null, world_id text references public.finance_worlds(id), skills text[] not null default '{}');
create table if not exists public.finance_skills (id text primary key, title text not null);

-- ---------- kullanıcı ----------
create table if not exists public.finance_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  department text, career_path_id text references public.finance_career_paths(id), updated_at timestamptz not null default now()
);
create table if not exists public.finance_simulation_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scenario_version_id uuid not null references public.finance_scenario_versions(id),
  seed bigint not null, finished boolean not null default false,
  started_at timestamptz not null default now(), finished_at timestamptz
);
create index if not exists finance_sessions_user_idx on public.finance_simulation_sessions(user_id, started_at desc);
create table if not exists public.finance_simulation_events (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.finance_simulation_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  seq int not null, type text not null, task_id text, payload jsonb not null default '{}',
  idem_key text not null, created_at timestamptz not null default now(),
  unique (session_id, idem_key), unique (session_id, seq)
);
create table if not exists public.finance_journal_entries (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.finance_simulation_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_no text not null, description text, reverses uuid references public.finance_journal_entries(id),
  created_at timestamptz not null default now()
);
create table if not exists public.finance_journal_lines (
  id bigint generated always as identity primary key,
  entry_id uuid not null references public.finance_journal_entries(id) on delete cascade,
  account text not null, debit_kurus bigint not null default 0 check (debit_kurus >= 0), credit_kurus bigint not null default 0 check (credit_kurus >= 0),
  check ((debit_kurus > 0) <> (credit_kurus > 0))
);
create table if not exists public.finance_evaluations (
  session_id uuid primary key references public.finance_simulation_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  accuracy numeric(5,4) not null, process numeric(5,4) not null, reasoning numeric(5,4) not null, risk numeric(5,4) not null,
  overall int not null check (overall between 0 and 100), created_at timestamptz not null default now()
);
create table if not exists public.finance_portfolio_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.finance_simulation_sessions(id) on delete cascade,
  title text not null, report jsonb not null, created_at timestamptz not null default now()
);
create table if not exists public.finance_user_skills (
  user_id uuid not null references auth.users(id) on delete cascade, skill_id text not null references public.finance_skills(id),
  best int not null default 0, attempts int not null default 0, primary key (user_id, skill_id)
);
create table if not exists public.finance_ai_interactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.finance_simulation_sessions(id) on delete set null,
  mentor text, context_summary jsonb, created_at timestamptz not null default now()   -- tam metin ya da kişisel veri tutulmaz
);

-- ---------- RLS ----------
alter table public.finance_worlds enable row level security;
alter table public.finance_labs enable row level security;
alter table public.finance_scenarios enable row level security;
alter table public.finance_scenario_versions enable row level security;
alter table public.finance_career_paths enable row level security;
alter table public.finance_skills enable row level security;
alter table public.finance_profiles enable row level security;
alter table public.finance_simulation_sessions enable row level security;
alter table public.finance_simulation_events enable row level security;
alter table public.finance_journal_entries enable row level security;
alter table public.finance_journal_lines enable row level security;
alter table public.finance_evaluations enable row level security;
alter table public.finance_portfolio_items enable row level security;
alter table public.finance_user_skills enable row level security;
alter table public.finance_ai_interactions enable row level security;

-- katalog: oturum açmış herkes okur; yayımlanmamış sürümleri yalnız yönetici görür
create policy fin2_worlds_read on public.finance_worlds for select to authenticated using (true);
create policy fin2_labs_read on public.finance_labs for select to authenticated using (true);
create policy fin2_scen_read on public.finance_scenarios for select to authenticated using (true);
create policy fin2_ver_read on public.finance_scenario_versions for select to authenticated using (status = 'yayinda' or public.current_is_admin());
create policy fin2_paths_read on public.finance_career_paths for select to authenticated using (true);
create policy fin2_skills_read on public.finance_skills for select to authenticated using (true);
create policy fin2_ver_admin on public.finance_scenario_versions for all to authenticated using (public.current_is_admin()) with check (public.current_is_admin());

-- kullanıcıya özel: yalnız kendi satırı
create policy fin2_prof_own on public.finance_profiles for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy fin2_sess_read on public.finance_simulation_sessions for select to authenticated using (user_id = auth.uid());
create policy fin2_sess_ins on public.finance_simulation_sessions for insert to authenticated with check (user_id = auth.uid() and finished = false);
-- olaylar: yalnız ekle ve oku (güncelleme/silme yok = değişmez geçmiş)
create policy fin2_ev_read on public.finance_simulation_events for select to authenticated using (user_id = auth.uid());
create policy fin2_ev_ins on public.finance_simulation_events for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.finance_simulation_sessions s where s.id = session_id and s.user_id = auth.uid() and not s.finished));
create policy fin2_je_read on public.finance_journal_entries for select to authenticated using (user_id = auth.uid());
create policy fin2_jl_read on public.finance_journal_lines for select to authenticated using (exists (select 1 from public.finance_journal_entries e where e.id = entry_id and e.user_id = auth.uid()));
-- değerlendirme, portföy ve beceri: istemci yalnız okur; yazan sunucu tarafı (Edge Function, service role)
create policy fin2_eval_read on public.finance_evaluations for select to authenticated using (user_id = auth.uid());
create policy fin2_port_read on public.finance_portfolio_items for select to authenticated using (user_id = auth.uid());
create policy fin2_skill_read on public.finance_user_skills for select to authenticated using (user_id = auth.uid());
create policy fin2_ai_read on public.finance_ai_interactions for select to authenticated using (user_id = auth.uid());

-- GERİ DÖNÜŞ (yalnız gerekirse): drop table ... cascade; sırası tersten: ai_interactions, user_skills, portfolio_items,
-- evaluations, journal_lines, journal_entries, simulation_events, simulation_sessions, profiles, skills, career_paths,
-- scenario_versions, scenarios, labs, worlds.
