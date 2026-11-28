/* ==========================================================================
   ACADEX — PGlite TABANI (tests/_pglite-taban.js)  (28.11.2026, #58 Phase 12)

   Gerçek Postgres (PGlite, WASM) içinde Faz 12 migration'larını RLS ile sınamak için ortak kurulum.
   Taban şema Supabase'in yalnız gereken parçalarının taklididir: auth.uid()/auth.jwt() (request.jwt.claim.sub /
   request.jwt.claims), authenticated/anon rolleri, misafir_mi(), pgcrypto "extensions" şemasında ve sunum tablolarının
   (presentations, presentation_slides, presentation_versions, presentation_slide_citations) sahip-yalnız RLS'li çekirdeği. Canlı veritabanı değildir.

   Paket: PGLITE_DIR (@electric-sql/pglite bulunan node_modules) ya da repodaki node_modules. Yoksa pgKur() null döner
   ve testler ATLANDI yazar (GEÇTİ sayılmaz). Ağ yok.
   ========================================================================== */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
const pgDizin = () => [process.env.PGLITE_DIR, path.join(ROOT, 'node_modules')].filter(Boolean).find((d) => fs.existsSync(path.join(d, '@electric-sql/pglite/package.json'))) || null;

const TABAN = `create schema extensions; create extension pgcrypto schema extensions; create role authenticated nologin; create role anon nologin; create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),''),'{}')::jsonb $$;
grant usage on schema auth, extensions to authenticated, anon;
create function public.misafir_mi() returns boolean language sql stable as $$ select coalesce((auth.jwt()->>'is_anonymous')::boolean,false) $$;
create table public.presentations(id uuid primary key default gen_random_uuid(), user_id uuid not null, title text, theme text, language text default 'tr' check (language in ('tr','en')),
  source_type text default 'blank' check (source_type in ('blank','topic','study_card','document')), source_id uuid, quality_score numeric, quality_report jsonb not null default '{}',
  share_token text, share_snapshot jsonb, shared_at timestamptz, created_at timestamptz default now(), updated_at timestamptz default now(), slide_count int);
create table public.presentation_slides(id uuid primary key default gen_random_uuid(), presentation_id uuid references public.presentations(id) on delete cascade, order_index int, title text not null default '', content jsonb not null, speaker_notes text not null default '',
  layout_type text check (layout_type in ('title-only','title-content','two-column','image-left','image-right','quote','chart','table','full-image')), created_at timestamptz default now(), updated_at timestamptz default now());
create table public.presentation_sources(id uuid primary key default gen_random_uuid(), presentation_id uuid references public.presentations(id) on delete cascade, url text);
create table public.presentation_slide_citations(id uuid primary key default gen_random_uuid(), slide_id uuid not null references public.presentation_slides(id) on delete cascade, source_id uuid references public.presentation_sources(id) on delete cascade);
create function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger presentations_set_updated_at before update on public.presentations for each row execute function public.set_updated_at();
create trigger presentation_slides_set_updated_at before update on public.presentation_slides for each row execute function public.set_updated_at();
create unique index presentations_share_token_key on public.presentations (share_token) where share_token is not null;
create function public.get_shared_presentation(p_token text) returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('title', p.title, 'language', p.language, 'shared_at', p.shared_at, 'slides', coalesce(p.share_snapshot -> 'slides', '[]'::jsonb))
  from public.presentations p where p_token ~ '^[A-Za-z0-9_-]{24,64}$' and p.share_token = p_token and p.share_snapshot is not null limit 1; $$;
grant execute on function public.get_shared_presentation(text) to anon, authenticated;
create table public.presentation_versions(id uuid primary key default gen_random_uuid(), presentation_id uuid references public.presentations(id) on delete cascade, version_no int, reason text default 'manual_snapshot', created_by_type text default 'user', snapshot jsonb, created_at timestamptz default now());
alter table public.presentations enable row level security; alter table public.presentation_slides enable row level security; alter table public.presentation_versions enable row level security;
alter table public.presentation_sources enable row level security; alter table public.presentation_slide_citations enable row level security;
create policy citations_own on public.presentation_slide_citations for all to authenticated using (exists (select 1 from public.presentation_slides s join public.presentations p on p.id = s.presentation_id where s.id = slide_id and p.user_id = auth.uid()));
create policy presentations_select_own on public.presentations for select to authenticated using (auth.uid() = user_id);
create policy presentations_insert_own on public.presentations for insert to authenticated with check (auth.uid() = user_id);
create policy presentations_update_own on public.presentations for update to authenticated using (auth.uid() = user_id);
create policy presentations_delete_own on public.presentations for delete to authenticated using (auth.uid() = user_id);
create policy slides_own on public.presentation_slides for all to authenticated using (exists (select 1 from public.presentations p where p.id = presentation_id and p.user_id = auth.uid())) with check (exists (select 1 from public.presentations p where p.id = presentation_id and p.user_id = auth.uid()));
create policy versions_own on public.presentation_versions for all to authenticated using (exists (select 1 from public.presentations p where p.id = presentation_id and p.user_id = auth.uid())) with check (exists (select 1 from public.presentations p where p.id = presentation_id and p.user_id = auth.uid()));
grant select, insert, update, delete on public.presentations, public.presentation_slides, public.presentation_versions, public.presentation_slide_citations to authenticated;`;
/* #59 (28.11.2026): canlıdaki sütunlar (language/source_type denetimi, layout_type denetimi, created_at), updated_at tetikleyicisi,
   presentation_slide_citations (slide_id ON DELETE CASCADE) ve CANLIDAKİ eski get_shared_presentation (20261019c birebir) eklendi:
   göç eski bağlantıyı yeni tabloya taşıyıp aynı sonucu vermeli. */

/* pgKur(['20261128_....sql', ...], { once }) → { db, kok, kim } ya da null. once(kok) migration'lardan önce koşar.
   kim(uid, { misafir, anon }) → o kimlikle sorgu çalıştıran q(sql, params): { rows } ya da { hata: SQLSTATE }. */
const pgKur = async (dosyalar, o) => {
  const dz = pgDizin(); if (!dz) return null;
  const { PGlite } = await import(pathToFileURL(path.join(dz, '@electric-sql/pglite/dist/index.js')).href);
  const { pgcrypto } = await import(pathToFileURL(path.join(dz, '@electric-sql/pglite/dist/contrib/pgcrypto.js')).href);
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(TABAN);
  if (o && o.once) await o.once(async (sql, p) => (await db.query(sql, p || [])).rows);      /* #59: göçten ÖNCEKİ canlı veri (eski bağlantı taşıma testi) */
  for (const f of dosyalar) await db.exec(fs.readFileSync(path.join(ROOT, 'supabase/migrations', f), 'utf8').replace(/\r\n/g, '\n'));
  const kok = async (sql, p) => (await db.query(sql, p || [])).rows;
  const kim = (uid, o) => async (sql, p) => {
    o = o || {};
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claims', $2, false)", [o.anon ? '' : uid, o.anon ? '{}' : JSON.stringify({ sub: uid, is_anonymous: !!o.misafir, role: 'authenticated' })]);
    await db.exec(o.anon ? 'set role anon' : 'set role authenticated');
    try { return { rows: (await db.query(sql, p || [])).rows }; } catch (e) { return { hata: e.code || 'XX000', ileti: String(e.message || e).slice(0, 160) }; } finally { await db.exec('reset role'); }
  };
  return { db, kok, kim };
};

module.exports = { pgKur, pgDizin };
