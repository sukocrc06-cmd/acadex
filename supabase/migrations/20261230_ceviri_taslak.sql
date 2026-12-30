-- Acadex Çeviri · veritabanı (TASLAK, 30.12.2026). Yalnız YENİ tablo/işlev/depo ekler; var olan hiçbir şeye dokunmaz.
-- Çalıştırma: Supabase › SQL Editor (elle). Geri alma: dosyanın sonundaki yorum.
begin;
create table if not exists public.translation_documents (
  id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300), source_language text not null check (source_language in ('ota','la','en','ar','fa','de','fr','tr')),
  document_type text not null check (document_type in ('osmanlica-matbu','osmanlica-elyazmasi','latin','turkce','metin')), storage_path text, page_count int check (page_count between 0 and 300),
  status text not null default 'uploaded', external_ai_consent boolean not null default false, expires_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists public.translation_pages (
  id uuid primary key default gen_random_uuid(), document_id uuid not null references public.translation_documents(id) on delete cascade, page_number int not null check (page_number > 0),
  image_path text, extracted_text text, processing_status text not null default 'queued', error_code text, metadata jsonb not null default '{}', unique (document_id, page_number));
create table if not exists public.translation_segments (
  id uuid primary key default gen_random_uuid(), page_id uuid not null references public.translation_pages(id) on delete cascade, segment_index int not null,
  original_text text not null, corrected_text text, transcription text, transcription_system text, bounding_box jsonb, confidence_metadata jsonb, updated_at timestamptz not null default now(), unique (page_id, segment_index));
create table if not exists public.translation_results (
  id uuid primary key default gen_random_uuid(), segment_id uuid not null references public.translation_segments(id) on delete cascade, target_language text not null default 'tr',
  translated_text text, explanation text, provider_metadata jsonb not null default '{}', created_at timestamptz not null default now());
create table if not exists public.translation_word_analyses (
  id uuid primary key default gen_random_uuid(), segment_id uuid not null references public.translation_segments(id) on delete cascade, token_index int not null, token text not null,
  lemma text, part_of_speech text, morphology jsonb, meanings jsonb, alternatives jsonb);
create table if not exists public.translation_dictionary (
  id uuid primary key default gen_random_uuid(), language text not null, headword text not null, lemma text, transcription text, meanings jsonb not null, grammatical_info jsonb,
  source text not null, license_info text not null, approved boolean not null default false);
create table if not exists public.translation_jobs (
  id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, document_id uuid not null references public.translation_documents(id) on delete cascade,
  job_type text not null check (job_type in ('ocr','transcribe','analyze','translate','explain','export')),
  status text not null default 'queued' check (status in ('queued','validating','extracting','ocr_processing','transcribing','analyzing','translating','generating_explanation','completed','failed')),
  attempts int not null default 0, error_code text, options jsonb not null default '{}', page_done int not null default 0, heartbeat_at timestamptz, created_at timestamptz not null default now(), started_at timestamptz, completed_at timestamptz);
create table if not exists public.translation_feedback (
  id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, segment_id uuid not null references public.translation_segments(id) on delete cascade,
  original_value text, corrected_value text not null, feedback_type text not null, training_consent boolean not null default false, created_at timestamptz not null default now());
create table if not exists public.translation_exports (
  id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, document_id uuid not null references public.translation_documents(id) on delete cascade,
  format text not null check (format in ('pdf','docx','txt')), storage_path text, export_options jsonb not null default '{}', created_at timestamptz not null default now());

create index if not exists tr_doc_user on public.translation_documents (user_id, created_at desc);
create index if not exists tr_job_sira on public.translation_jobs (created_at) where status not in ('completed','failed');
create index if not exists tr_job_doc on public.translation_jobs (document_id);
create index if not exists tr_job_user on public.translation_jobs (user_id);
create index if not exists tr_res_seg on public.translation_results (segment_id);
create index if not exists tr_word_seg on public.translation_word_analyses (segment_id);
create index if not exists tr_fb_seg on public.translation_feedback (segment_id);
create index if not exists tr_exp_doc on public.translation_exports (document_id);
create index if not exists tr_dict_ara on public.translation_dictionary (language, headword);

create or replace function public.ceviri_sayfa_benim(p uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.translation_pages s join public.translation_documents d on d.id = s.document_id where s.id = p and d.user_id = (select auth.uid())) $$;
create or replace function public.ceviri_parca_benim(p uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.translation_segments g join public.translation_pages s on s.id = g.page_id join public.translation_documents d on d.id = s.document_id where g.id = p and d.user_id = (select auth.uid())) $$;
revoke all on function public.ceviri_sayfa_benim(uuid), public.ceviri_parca_benim(uuid) from public, anon;
grant execute on function public.ceviri_sayfa_benim(uuid), public.ceviri_parca_benim(uuid) to authenticated;

do $$ declare t text; begin
  foreach t in array array['documents','pages','segments','results','word_analyses','dictionary','jobs','feedback','exports'] loop
    execute format('alter table public.translation_%s enable row level security', t);
    execute format('revoke all on public.translation_%s from anon, authenticated', t);
    execute format('grant select on public.translation_%s to authenticated', t);
    execute format('grant all on public.translation_%s to service_role', t);
  end loop; end $$;
grant insert (title, source_language, document_type, storage_path, external_ai_consent, expires_at), update (title, external_ai_consent, expires_at), delete on public.translation_documents to authenticated;
grant update (corrected_text, transcription, transcription_system) on public.translation_segments to authenticated;  -- ham metin (original_text) istemciden DEĞİŞMEZ
grant insert (document_id, job_type, options) on public.translation_jobs to authenticated;
grant insert (segment_id, original_value, corrected_value, feedback_type, training_consent), delete on public.translation_feedback to authenticated;

create policy tr_doc on public.translation_documents for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy tr_page on public.translation_pages for select to authenticated using (exists (select 1 from public.translation_documents d where d.id = document_id and d.user_id = (select auth.uid())));
create policy tr_seg_oku on public.translation_segments for select to authenticated using (public.ceviri_sayfa_benim(page_id));
create policy tr_seg_yaz on public.translation_segments for update to authenticated using (public.ceviri_sayfa_benim(page_id)) with check (public.ceviri_sayfa_benim(page_id));
create policy tr_res on public.translation_results for select to authenticated using (public.ceviri_parca_benim(segment_id));
create policy tr_word on public.translation_word_analyses for select to authenticated using (public.ceviri_parca_benim(segment_id));
create policy tr_dict on public.translation_dictionary for select to authenticated using (approved);
create policy tr_job_oku on public.translation_jobs for select to authenticated using (user_id = (select auth.uid()));
create policy tr_job_ekle on public.translation_jobs for insert to authenticated with check (user_id = (select auth.uid()) and exists (select 1 from public.translation_documents d where d.id = document_id and d.user_id = (select auth.uid())));
create policy tr_fb on public.translation_feedback for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.ceviri_parca_benim(segment_id));
create policy tr_exp on public.translation_exports for select to authenticated using (user_id = (select auth.uid()));

-- kuyruk: yalnız işçi (service_role). Yarım kalan iş 10 dk sonra yeniden alınır, en çok 3 deneme.
create or replace function public.ceviri_is_al() returns setof public.translation_jobs language plpgsql security definer set search_path = '' as $$
begin
  update public.translation_jobs set status = 'failed', error_code = 'deneme_bitti', completed_at = now() where status not in ('completed','failed') and attempts >= 3 and coalesce(heartbeat_at, created_at) < now() - interval '10 minutes';
  return query update public.translation_jobs j set status = 'validating', attempts = j.attempts + 1, started_at = coalesce(j.started_at, now()), heartbeat_at = now()
    where j.id = (select q.id from public.translation_jobs q where q.attempts < 3 and (q.status = 'queued' or (q.status not in ('completed','failed') and q.heartbeat_at < now() - interval '10 minutes')) order by q.created_at limit 1 for update skip locked) returning j.*;
end $$;
revoke all on function public.ceviri_is_al() from public, anon, authenticated;
grant execute on function public.ceviri_is_al() to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('acadex-translations', 'acadex-translations', false, 52428800, array['application/pdf','image/jpeg','image/png','image/webp','image/tiff']) on conflict (id) do nothing;
create policy tr_depo_oku on storage.objects for select to authenticated using (bucket_id = 'acadex-translations' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy tr_depo_ekle on storage.objects for insert to authenticated with check (bucket_id = 'acadex-translations' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy tr_depo_sil on storage.objects for delete to authenticated using (bucket_id = 'acadex-translations' and (storage.foldername(name))[1] = (select auth.uid())::text);
commit;
-- GERİ ALMA: drop policy tr_depo_oku, tr_depo_ekle, tr_depo_sil (storage.objects); drop table public.translation_{exports,feedback,jobs,dictionary,word_analyses,results,segments,pages,documents} cascade; drop function public.ceviri_is_al(), public.ceviri_sayfa_benim(uuid), public.ceviri_parca_benim(uuid);
