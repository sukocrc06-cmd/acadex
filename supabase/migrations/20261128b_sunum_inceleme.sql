-- ==========================================================================
-- ACADEX SUNUM — #58 Phase 12.3: SÜRÜMLER + İNCELEME (gerçek zamanlı değil)
-- (28.11.2026)
--
-- Roller: sahip (presentations.user_id) · düzenleyici (editor) · inceleyici
-- (reviewer). Rol HER ZAMAN sunucuda sunum_rol() ile hesaplanır; istemcinin
-- söylediği rol hiçbir yerde kullanılmaz. İnceleyici öğretmen değildir: yalnız
-- okuyup yorum bırakan herhangi bir hesap (ürün kuralı: insan öğretmen yok).
--
-- * presentation_versions (zaten vardı, kullanılmıyordu): ad, açıklama, imza,
--   oluşturan sütunları eklenir; düzenleyici de okuyup sürüm ekleyebilir.
-- * presentation_review_links: sürüme bağlı, süreli (≤30 gün), geri alınabilir
--   bağlantı. Belirtecin KENDİSİ saklanmaz, yalnız sha256 özeti; belirteç tek
--   kez, oluşturulurken döner.
-- * presentation_members: bağlantıyı açan hesap. Bağlantı geri alınınca ya da
--   süresi dolunca üyelik geçersizdir (sunum_rol bağlantıyı da sınar), geri
--   almada satır silinir — erişim gerçekten kesilir.
-- * presentation_comments: deste / asetat / öğe yorumu. Yorum metne dokunmaz
--   (ayrı tablo). Çözme yalnız comment_resolve ile, sahip ve düzenleyici.
-- * İnceleyici tabloya erişmez: sürüm görüntüsünü review_open döndürür,
--   konuşmacı notları ve hedef kitle profili ÇIKARILMIŞ olarak (bağlantıda
--   açıkça "notlar dahil" seçilmediyse). share_snapshot değişmez;
--   get_shared_presentation yalnız belirteci #59 tablosundan okur (çıktı aynı).
-- * Sahip dışındaki biri presentations satırında user_id, share_token,
--   share_snapshot, shared_at alanlarını değiştiremez (tetikleyici eski değeri
--   korur); düzenleyici sunumu silemez, paylaşamaz.
-- * Misafir (anonim JWT) hiçbirini yapamaz: 20261111c deseni + RPC içi denetim.
-- * #59 (28.11.2026) son sağlamlaştırma (dosyanın sonundaki bölüm):
--   - Paylaşım belirteci presentations.share_token'dan presentation_share_secrets'a
--     taşınır (politikasız RLS + bütün rollerden REVOKE: doğrudan REST okuması yok).
--     Belirteç yalnız sahip RPC'leriyle (presentation_share_get/_set/_revoke)
--     görülür/değişir; eski bağlantılar aynı belirteçle açılmaya devam eder.
--   - Kayıt tek RPC: presentation_save_atomic (FOR UPDATE + sürüm denetimi +
--     asetat değişimi tek işlemde; sürümü sunucu üretir; çakışmada hiçbir şey
--     değişmez). Düzenleyicinin doğrudan yazma politikaları kaldırıldı.
--
-- Elle çalıştırılır (Supabase SQL Editor), 20261128_sunum_marka_kiti.sql'den
-- sonra. pgcrypto Supabase'de "extensions" şemasındadır.
-- Test: tests/sunum-surum-isbirligi.js (PGLITE_DIR ile gerçek Postgres + RLS).
-- ==========================================================================

-- ---------- sürümler ----------
alter table public.presentation_versions add column if not exists name text not null default '' check (char_length(name) <= 80);
alter table public.presentation_versions add column if not exists description text not null default '' check (char_length(description) <= 300);
alter table public.presentation_versions add column if not exists signature text not null default '' check (char_length(signature) <= 80);
alter table public.presentation_versions add column if not exists created_by uuid default auth.uid();
create index if not exists presentation_versions_sunum_idx on public.presentation_versions (presentation_id, version_no desc);

-- ---------- üyelik + bağlantı + yorum ----------
create table if not exists public.presentation_review_links (
  id uuid primary key default gen_random_uuid(),
  presentation_id uuid not null references public.presentations(id) on delete cascade,
  version_id uuid references public.presentation_versions(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  role text not null check (role in ('reviewer', 'editor')),
  notlar boolean not null default false,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  check (expires_at > created_at and expires_at <= created_at + interval '30 days'),
  check (role = 'editor' or version_id is not null)
);
create index if not exists presentation_review_links_sunum_idx on public.presentation_review_links (presentation_id);

create table if not exists public.presentation_members (
  presentation_id uuid not null references public.presentations(id) on delete cascade,
  user_id uuid not null,
  role text not null check (role in ('editor', 'reviewer')),
  link_id uuid references public.presentation_review_links(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (presentation_id, user_id)
);
create index if not exists presentation_members_user_idx on public.presentation_members (user_id);

create table if not exists public.presentation_comments (
  id uuid primary key default gen_random_uuid(),
  presentation_id uuid not null references public.presentations(id) on delete cascade,
  version_id uuid references public.presentation_versions(id) on delete set null,
  scope text not null check (scope in ('deck', 'slide', 'element')),
  slide_id text check (slide_id is null or slide_id ~ '^[A-Za-z0-9_-]{1,64}$'),
  element_id text check (element_id is null or element_id ~ '^[A-Za-z0-9_-]{1,64}$'),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  parent_id uuid references public.presentation_comments(id) on delete cascade,
  author_id uuid not null default auth.uid(),
  resolved_at timestamptz,
  resolved_by uuid,
  created_at timestamptz not null default now(),
  check ((scope = 'deck' and slide_id is null and element_id is null) or (scope = 'slide' and slide_id is not null and element_id is null) or (scope = 'element' and slide_id is not null and element_id is not null))
);
create index if not exists presentation_comments_sunum_idx on public.presentation_comments (presentation_id, created_at);

-- ---------- rol: tek doğruluk kaynağı ----------
create or replace function public.sunum_rol(p uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null or public.misafir_mi() then null
    when exists (select 1 from public.presentations x where x.id = p and x.user_id = auth.uid()) then 'owner'
    else (select m.role from public.presentation_members m
            left join public.presentation_review_links l on l.id = m.link_id
           where m.presentation_id = p and m.user_id = auth.uid()
             and (m.link_id is null or (l.revoked_at is null and l.expires_at > now()))
           limit 1)
  end
$$;
revoke all on function public.sunum_rol(uuid) from public, anon;
grant execute on function public.sunum_rol(uuid) to authenticated;

-- ---------- düzenleyici: sunum + asetat + sürüm ----------
drop policy if exists presentations_select_editor on public.presentations;
create policy presentations_select_editor on public.presentations for select to authenticated using (public.sunum_rol(id) = 'editor');
-- #59 (28.11.2026): düzenleyici sunuma ve asetatlara DOĞRUDAN yazamaz; yalnız okur. Yazım tek yoldan:
-- presentation_save_atomic (sürüm denetimi + asetat değişimi aynı işlemde, aşağıda).
drop policy if exists presentations_update_editor on public.presentations;
drop policy if exists presentation_slides_editor on public.presentation_slides;
drop policy if exists presentation_slides_editor_select on public.presentation_slides;
create policy presentation_slides_editor_select on public.presentation_slides for select to authenticated using (public.sunum_rol(presentation_id) = 'editor');

drop policy if exists presentation_versions_editor_select on public.presentation_versions;
create policy presentation_versions_editor_select on public.presentation_versions for select to authenticated using (public.sunum_rol(presentation_id) = 'editor');
drop policy if exists presentation_versions_editor_insert on public.presentation_versions;
create policy presentation_versions_editor_insert on public.presentation_versions for insert to authenticated
  with check (public.sunum_rol(presentation_id) = 'editor' and created_by = auth.uid());

-- sahip dışındaki biri sahipliği ve paylaşımı değiştiremez
create or replace function public.presentations_koru()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and old.user_id is distinct from auth.uid() then
    new.user_id := old.user_id; new.share_token := old.share_token;
    new.share_snapshot := old.share_snapshot; new.shared_at := old.shared_at;
  end if;
  return new;
end $$;
drop trigger if exists presentations_koru on public.presentations;
create trigger presentations_koru before update on public.presentations
  for each row execute function public.presentations_koru();

-- ---------- RLS: yeni tablolar ----------
alter table public.presentation_review_links enable row level security;
alter table public.presentation_members enable row level security;
alter table public.presentation_comments enable row level security;

drop policy if exists review_links_sahip_okur on public.presentation_review_links;
create policy review_links_sahip_okur on public.presentation_review_links for select to authenticated using (public.sunum_rol(presentation_id) = 'owner');
-- ekleme/geri alma yalnız RPC ile (yazma politikası yok)

drop policy if exists members_okur on public.presentation_members;
create policy members_okur on public.presentation_members for select to authenticated
  using (user_id = auth.uid() or public.sunum_rol(presentation_id) = 'owner');
drop policy if exists members_sahip_siler on public.presentation_members;
create policy members_sahip_siler on public.presentation_members for delete to authenticated using (public.sunum_rol(presentation_id) = 'owner');

drop policy if exists comments_okur on public.presentation_comments;
create policy comments_okur on public.presentation_comments for select to authenticated using (public.sunum_rol(presentation_id) is not null);
drop policy if exists comments_ekler on public.presentation_comments;
create policy comments_ekler on public.presentation_comments for insert to authenticated
  with check (public.sunum_rol(presentation_id) is not null and author_id = auth.uid() and resolved_at is null and resolved_by is null);
drop policy if exists comments_siler on public.presentation_comments;
create policy comments_siler on public.presentation_comments for delete to authenticated
  using (author_id = auth.uid() or public.sunum_rol(presentation_id) = 'owner');
-- güncelleme politikası yok: yorum metni değişmez, çözme comment_resolve ile

-- yanıt aynı sunumdaki yoruma bağlanır
create or replace function public.presentation_comments_ust()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.parent_id is not null and not exists (select 1 from public.presentation_comments c where c.id = new.parent_id and c.presentation_id = new.presentation_id) then
    raise exception 'yorum: ust yorum baska sunumda' using errcode = 'check_violation';
  end if;
  if new.version_id is not null and not exists (select 1 from public.presentation_versions v where v.id = new.version_id and v.presentation_id = new.presentation_id) then
    raise exception 'yorum: surum baska sunumda' using errcode = 'check_violation';
  end if;
  return new;
end $$;
drop trigger if exists presentation_comments_ust on public.presentation_comments;
create trigger presentation_comments_ust before insert on public.presentation_comments
  for each row execute function public.presentation_comments_ust();

do $$
declare t text;
begin
  foreach t in array array['presentation_review_links', 'presentation_members', 'presentation_comments'] loop
    execute format('drop policy if exists zz_misafir_ekleyemez on public.%I', t);
    execute format('create policy zz_misafir_ekleyemez on public.%I as restrictive for insert to authenticated with check (not public.misafir_mi())', t);
    execute format('drop policy if exists zz_misafir_degistiremez on public.%I', t);
    execute format('create policy zz_misafir_degistiremez on public.%I as restrictive for update to authenticated using (not public.misafir_mi())', t);
    execute format('drop policy if exists zz_misafir_silemez on public.%I', t);
    execute format('create policy zz_misafir_silemez on public.%I as restrictive for delete to authenticated using (not public.misafir_mi())', t);
  end loop;
end $$;

revoke all on public.presentation_review_links, public.presentation_members, public.presentation_comments from anon;
grant select on public.presentation_review_links to authenticated;
grant select, delete on public.presentation_members to authenticated;
grant select, insert, delete on public.presentation_comments to authenticated;

-- ---------- RPC: bağlantı oluştur (belirteç yalnız burada, bir kez döner) ----------
create or replace function public.review_link_create(p_presentation uuid, p_role text, p_version uuid, p_days integer, p_notlar boolean default false)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v_token text; v_id uuid; v_exp timestamptz;
begin
  if public.sunum_rol(p_presentation) is distinct from 'owner' then raise exception 'yetki' using errcode = '42501'; end if;
  if p_role not in ('reviewer', 'editor') or p_days is null or p_days < 1 or p_days > 30 then raise exception 'gecersiz' using errcode = '22023'; end if;
  if p_version is not null and not exists (select 1 from public.presentation_versions v where v.id = p_version and v.presentation_id = p_presentation) then raise exception 'gecersiz' using errcode = '22023'; end if;
  if p_role = 'reviewer' and p_version is null then raise exception 'gecersiz' using errcode = '22023'; end if;
  v_token := encode(gen_random_bytes(24), 'hex'); v_exp := now() + make_interval(days => p_days);
  insert into public.presentation_review_links (presentation_id, version_id, token_hash, role, notlar, expires_at)
  values (p_presentation, p_version, encode(digest(v_token, 'sha256'), 'hex'), p_role, coalesce(p_notlar, false), v_exp)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'token', v_token, 'expires_at', v_exp);
end $$;

-- ---------- RPC: bağlantıyı geri al (üyelikler silinir → erişim kesilir) ----------
create or replace function public.review_link_revoke(p_link uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_p uuid;
begin
  select presentation_id into v_p from public.presentation_review_links where id = p_link;
  if v_p is null or public.sunum_rol(v_p) is distinct from 'owner' then raise exception 'yetki' using errcode = '42501'; end if;
  update public.presentation_review_links set revoked_at = coalesce(revoked_at, now()) where id = p_link;
  delete from public.presentation_members where link_id = p_link;
  return true;
end $$;

-- ---------- RPC: bağlantıyı aç (oturum açmış, misafir olmayan hesap) ----------
create or replace function public.review_open(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare l public.presentation_review_links%rowtype; v public.presentation_versions%rowtype; v_rol text; v_snap jsonb; v_title text;
begin
  if auth.uid() is null or public.misafir_mi() then raise exception 'oturum' using errcode = '42501'; end if;
  if p_token is null or p_token !~ '^[0-9a-f]{48}$' then raise exception 'gecersiz' using errcode = '22023'; end if;
  select * into l from public.presentation_review_links where token_hash = encode(digest(p_token, 'sha256'), 'hex');
  -- bulunamadı / geri alındı / süresi doldu: aynı yanıt (hangisi olduğu sızmaz)
  if l.id is null or l.revoked_at is not null or l.expires_at <= now() then raise exception 'gecersiz' using errcode = '22023'; end if;
  if exists (select 1 from public.presentations x where x.id = l.presentation_id and x.user_id = auth.uid()) then v_rol := 'owner';
  else
    insert into public.presentation_members (presentation_id, user_id, role, link_id) values (l.presentation_id, auth.uid(), l.role, l.id)
    on conflict (presentation_id, user_id) do update
      set role = case when presentation_members.role = 'editor' and excluded.role = 'reviewer' then presentation_members.role else excluded.role end,
          link_id = case when presentation_members.role = 'editor' and excluded.role = 'reviewer' then presentation_members.link_id else excluded.link_id end;
    v_rol := public.sunum_rol(l.presentation_id);
  end if;
  select title into v_title from public.presentations where id = l.presentation_id;
  if l.version_id is not null then
    select * into v from public.presentation_versions where id = l.version_id;
    v_snap := v.snapshot #- '{deste,kitle}';
    -- marka logoları (öğede mrk) yalnız sahip destede paylaşıma izin verdiyse görüntüye girer
    if coalesce(v_snap->'deste'->'marka'->>'paylas', '') not in ('true', '1') then
      v_snap := jsonb_set(v_snap, '{deste,slides}', coalesce((select jsonb_agg(case when jsonb_typeof(s.value->'els') = 'array' then jsonb_set(s.value, '{els}', coalesce((select jsonb_agg(e.value order by e.ordinality) from jsonb_array_elements(s.value->'els') with ordinality e where not (e.value ? 'mrk')), '[]'::jsonb)) else s.value end order by s.ordinality) from jsonb_array_elements(v_snap->'deste'->'slides') with ordinality s), '[]'::jsonb));
    end if;
    if not l.notlar then
      v_snap := jsonb_set(v_snap, '{deste,slides}', coalesce((select jsonb_agg(s.value - 'notes' order by s.ordinality) from jsonb_array_elements(v_snap->'deste'->'slides') with ordinality s), '[]'::jsonb));
    end if;
  end if;
  return jsonb_build_object('presentation_id', l.presentation_id, 'role', v_rol, 'link_role', l.role, 'title', v_title, 'expires_at', l.expires_at, 'notlar', l.notlar,
    'version', case when v.id is null then null else jsonb_build_object('id', v.id, 'version_no', v.version_no, 'name', v.name, 'created_at', v.created_at, 'signature', v.signature, 'snapshot', v_snap) end);
end $$;

-- ---------- RPC: yorumu çöz / yeniden aç (sahip, düzenleyici) ----------
create or replace function public.comment_resolve(p_id uuid, p_cozuldu boolean)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_p uuid;
begin
  select presentation_id into v_p from public.presentation_comments where id = p_id;
  if v_p is null or coalesce(public.sunum_rol(v_p), '') not in ('owner', 'editor') then raise exception 'yetki' using errcode = '42501'; end if;
  update public.presentation_comments set resolved_at = case when p_cozuldu then now() else null end, resolved_by = case when p_cozuldu then auth.uid() else null end where id = p_id;
  return true;
end $$;

revoke all on function public.review_link_create(uuid, text, uuid, integer, boolean) from public, anon;
revoke all on function public.review_link_revoke(uuid) from public, anon;
revoke all on function public.review_open(text) from public, anon;
revoke all on function public.comment_resolve(uuid, boolean) from public, anon;
grant execute on function public.review_link_create(uuid, text, uuid, integer, boolean) to authenticated;
grant execute on function public.review_link_revoke(uuid) to authenticated;
grant execute on function public.review_open(text) to authenticated;
grant execute on function public.comment_resolve(uuid, boolean) to authenticated;

-- ==========================================================================
-- #59 (28.11.2026) — PAYLAŞIM BELİRTECİ YALITIMI + ATOMİK, SÜRÜM DENETİMLİ KAYIT
--
-- 1) Belirteç presentations satırında kalırsa sunumu okuyabilen herkes (düzenleyici
--    dahil) onu da okur. Bu yüzden korumalı tabloya taşınır: RLS açık, HİÇ politika
--    yok, anon/authenticated/public'ten bütün yetkiler geri alınır. Belirteç yalnız
--    sahip RPC'leriyle görülür ve değişir. Ham (özetlenmemiş) saklanır: sahip
--    bağlantıyı yeniden kopyalayabilmeli ve eski bağlantılar aynı kalmalı; erişim
--    sınırı tablonun kendisidir.
-- 2) Kayıt tek RPC'dir (presentation_save_atomic): satır kilidi (FOR UPDATE),
--    sürüm karşılaştırması (IS DISTINCT FROM) ve asetatların değişimi AYNI işlemde.
--    Sürümü sunucu üretir; çakışmada hiçbir şey yazılmaz; hata olursa hepsi geri.
-- ==========================================================================

-- ---------- paylaşım belirteci: korumalı tablo ----------
create table if not exists public.presentation_share_secrets (
  presentation_id uuid primary key references public.presentations(id) on delete cascade,
  share_token text not null unique check (share_token ~ '^[A-Za-z0-9_-]{24,64}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.presentation_share_secrets enable row level security;
-- politika yok: tabloyu yalnız aşağıdaki security definer işlevler okur/yazar
revoke all on public.presentation_share_secrets from public, anon, authenticated;

-- var olan belirteçler birebir taşınır (eski bağlantılar açılmaya devam eder), sonra eski sütun boşaltılır.
-- Biçime uymayan belirteç zaten açılmıyordu (get_shared_presentation aynı biçimi sınıyordu); taşınmaz.
-- Not: boşaltma presentations_set_updated_at ile paylaşılmış satırların updated_at'ini bir kez ileri alır.
-- Sütun SİLİNMEZ: eski istemci select('share_token') yaparken hata almasın; bağımlılıklar sonra yeniden bakılıp ayrı göçte silinir.
insert into public.presentation_share_secrets (presentation_id, share_token)
  select id, share_token from public.presentations where share_token ~ '^[A-Za-z0-9_-]{24,64}$'
  on conflict (presentation_id) do nothing;
update public.presentations set share_token = null where share_token is not null;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'presentations_share_token_bos' and conrelid = 'public.presentations'::regclass) then
    alter table public.presentations add constraint presentations_share_token_bos check (share_token is null);
  end if;
end $$;

-- eski (önbellekteki) istemci share_token yazarsa: sahipse belirteç korumalı tabloya gider, sütun hep boş kalır;
-- paylaşımı kapatan eski istek (token + görüntü boş) belirteci de siler. Sahip değilse yalnız boşaltılır.
create or replace function public.presentations_paylasim()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and auth.uid() is not null and old.user_id = auth.uid() and not public.misafir_mi() then
    if new.share_token is not null then
      insert into public.presentation_share_secrets (presentation_id, share_token) values (old.id, new.share_token)
        on conflict (presentation_id) do update set share_token = excluded.share_token, updated_at = now();
    elsif new.share_snapshot is null and old.share_snapshot is not null then
      delete from public.presentation_share_secrets where presentation_id = old.id;
    end if;
  end if;
  new.share_token := null;
  return new;
end $$;
drop trigger if exists presentations_paylasim on public.presentations;
create trigger presentations_paylasim before insert or update of share_token on public.presentations
  for each row execute function public.presentations_paylasim();

-- ---------- izleyici: aynı imza, aynı çıktı; belirteç korumalı tablodan ----------
create or replace function public.get_shared_presentation(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('title', p.title, 'language', p.language, 'shared_at', p.shared_at, 'slides', coalesce(p.share_snapshot -> 'slides', '[]'::jsonb))
  from public.presentation_share_secrets s join public.presentations p on p.id = s.presentation_id
  where p_token ~ '^[A-Za-z0-9_-]{24,64}$' and s.share_token = p_token and p.share_snapshot is not null
  limit 1;
$$;
revoke all on function public.get_shared_presentation(text) from public;
grant execute on function public.get_shared_presentation(text) to anon, authenticated;

-- ---------- sahip RPC'leri: belirteci gör / paylaş-yenile / kapat ----------
-- Hepsi: oturum zorunlu, misafir değil, rol sunucuda (sunum_rol) ve yalnız 'owner'. Hata iletisinde belirteç yok.
create or replace function public.presentation_share_get(p_presentation uuid)
returns text language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or public.misafir_mi() or public.sunum_rol(p_presentation) is distinct from 'owner' then raise exception 'yetki' using errcode = '42501'; end if;
  return (select s.share_token from public.presentation_share_secrets s join public.presentations p on p.id = s.presentation_id
           where s.presentation_id = p_presentation and p.share_snapshot is not null);
end $$;

-- belirteci SUNUCU üretir (24 bayt, base64url, 32 harf); p_yenile = true eskisini geçersiz kılar
create or replace function public.presentation_share_set(p_presentation uuid, p_snapshot jsonb, p_yenile boolean default false)
returns text language plpgsql security definer set search_path = public as $$
declare v_tok text; v_surum text;
begin
  if auth.uid() is null or public.misafir_mi() or public.sunum_rol(p_presentation) is distinct from 'owner' then raise exception 'yetki' using errcode = '42501'; end if;
  if jsonb_typeof(p_snapshot) is distinct from 'object' then raise exception 'gecersiz' using errcode = '22023'; end if;
  if jsonb_typeof(p_snapshot->'slides') is distinct from 'array' then raise exception 'gecersiz' using errcode = '22023'; end if;
  perform 1 from public.presentations where id = p_presentation for update;
  select content->>'surum' into v_surum from public.presentation_slides where presentation_id = p_presentation order by order_index limit 1;
  select share_token into v_tok from public.presentation_share_secrets where presentation_id = p_presentation for update;
  if v_tok is null or coalesce(p_yenile, false) then
    v_tok := translate(encode(extensions.gen_random_bytes(24), 'base64'), '+/=', '-_');
    insert into public.presentation_share_secrets (presentation_id, share_token) values (p_presentation, v_tok)
      on conflict (presentation_id) do update set share_token = excluded.share_token, updated_at = now();
  end if;
  update public.presentations set share_snapshot = jsonb_set(p_snapshot, '{surum}', coalesce(to_jsonb(v_surum), 'null'::jsonb)), shared_at = now() where id = p_presentation;
  return v_tok;
end $$;

create or replace function public.presentation_share_revoke(p_presentation uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.misafir_mi() or public.sunum_rol(p_presentation) is distinct from 'owner' then raise exception 'yetki' using errcode = '42501'; end if;
  delete from public.presentation_share_secrets where presentation_id = p_presentation;
  update public.presentations set share_snapshot = null, shared_at = null where id = p_presentation;
  return true;
end $$;

-- ---------- atomik kayıt: kilit + sürüm denetimi + asetat değişimi tek işlemde ----------
-- p_presentation null → yeni deste (sahibi çağıran). Var olan destede p_bilinen true değilse (istemci sürümü
-- bilmiyor) ya da hesaptaki sürüm p_expected'dan farklıysa {durum:'cakisma'} döner ve HİÇBİR ŞEY yazılmaz.
-- Asetatlar content.id ile var olan satıra eşlenir ve yerinde güncellenir (satır kimliği, dolayısıyla
-- presentation_slide_citations korunur); eşleşmeyen eklenir, yüklemede olmayan silinir (kaynak atfı onunla gider).
-- Üst bilgi beyaz listededir: user_id, share_*, shared_at, created_at, üyelik ve sürüm istemciden alınmaz.
create or replace function public.presentation_save_atomic(p_presentation uuid, p_bilinen boolean, p_expected text, p_meta jsonb, p_slides jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_p public.presentations%rowtype; v_rol text; v_cur text;
  v_surum text := gen_random_uuid()::text; v_meta jsonb := coalesce(p_meta, '{}'::jsonb);
  v_n integer; v_i integer; v_s jsonb; v_c jsonb; v_row uuid; v_kul uuid[] := '{}'; v_pay boolean;
  v_uu constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
begin
  if v_uid is null or public.misafir_mi() then raise exception 'yetki' using errcode = '42501'; end if;
  -- yük denetimi: hiçbir yazımdan önce
  if jsonb_typeof(v_meta) is distinct from 'object' or jsonb_typeof(p_slides) is distinct from 'array' then raise exception 'gecersiz' using errcode = '22023'; end if;
  v_n := jsonb_array_length(p_slides);
  if v_n > 500 then raise exception 'gecersiz' using errcode = '22023'; end if;
  for v_i in 0 .. v_n - 1 loop
    v_s := p_slides -> v_i;
    if jsonb_typeof(v_s) is distinct from 'object' then raise exception 'gecersiz' using errcode = '22023'; end if;
    if exists (select 1 from jsonb_object_keys(v_s) k where k not in ('id', 'presentation_id', 'title', 'speaker_notes', 'layout_type', 'content')) then raise exception 'gecersiz' using errcode = '22023'; end if;
    if jsonb_typeof(v_s->'content') is distinct from 'object' then raise exception 'gecersiz' using errcode = '22023'; end if;
    if jsonb_typeof(v_s->'content'->'id') is distinct from 'string' or char_length(v_s->'content'->>'id') not between 1 and 100 then raise exception 'gecersiz' using errcode = '22023'; end if;
    if coalesce(jsonb_typeof(v_s->'title'), 'null') not in ('string', 'null') or coalesce(jsonb_typeof(v_s->'speaker_notes'), 'null') not in ('string', 'null')
       or coalesce(jsonb_typeof(v_s->'layout_type'), 'null') not in ('string', 'null') then raise exception 'gecersiz' using errcode = '22023'; end if;
    if v_s ? 'presentation_id' and (p_presentation is null or v_s->>'presentation_id' is distinct from p_presentation::text) then raise exception 'gecersiz' using errcode = '22023'; end if;
    if v_s ? 'id' and coalesce(v_s->>'id', '') !~ v_uu then raise exception 'gecersiz' using errcode = '22023'; end if;
  end loop;
  if (select count(distinct e->'content'->>'id') from jsonb_array_elements(p_slides) e) <> v_n then raise exception 'gecersiz' using errcode = '22023'; end if;
  if (select count(e->>'id') - count(distinct e->>'id') from jsonb_array_elements(p_slides) e) > 0 then raise exception 'gecersiz' using errcode = '22023'; end if;

  if p_presentation is null then
    insert into public.presentations (user_id, title, theme, language, source_type, slide_count)
      values (v_uid, 'Adsız sunum', 'ink', 'tr', 'blank', 0) returning * into v_p;
    v_rol := 'owner';
  else
    -- rol önce (yabancı satır kilitleyemez), kilitten sonra yeniden: kilit beklerken erişim kesildiyse yazılmaz
    if coalesce(public.sunum_rol(p_presentation), '') not in ('owner', 'editor') then raise exception 'yetki' using errcode = '42501'; end if;
    select * into v_p from public.presentations where id = p_presentation for update;
    if not found then raise exception 'yetki' using errcode = '42501'; end if;
    v_rol := public.sunum_rol(p_presentation);
    if coalesce(v_rol, '') not in ('owner', 'editor') then raise exception 'yetki' using errcode = '42501'; end if;
    select content->>'surum' into v_cur from public.presentation_slides where presentation_id = v_p.id order by order_index limit 1;
    -- bilinmeyen sürüm hiçbir zaman kendiliğinden kabul edilmez
    if p_bilinen is not true then return jsonb_build_object('durum', 'cakisma', 'neden', 'surum_bilinmiyor', 'id', v_p.id); end if;
    if v_cur is distinct from p_expected then return jsonb_build_object('durum', 'cakisma', 'neden', 'surum_farkli', 'id', v_p.id); end if;
  end if;
  if v_n = 0 then v_surum := null; end if;

  for v_i in 0 .. v_n - 1 loop
    v_s := p_slides -> v_i; v_c := (v_s->'content') - 'surum';
    if v_i = 0 then
      v_c := v_c || jsonb_build_object('surum', v_surum);
      -- düzenleyici paylaşım görüntüsünü yenileyemez: sahibin cihazı yenilesin diye işaret kalır
      if v_rol <> 'owner' and v_p.share_snapshot is not null then v_c := v_c || '{"snapBekle":1}'::jsonb; end if;
    end if;
    v_row := null;
    if v_s ? 'id' then
      select id into v_row from public.presentation_slides where id = (v_s->>'id')::uuid and presentation_id = v_p.id;
      if v_row is null or v_row = any(v_kul) then raise exception 'gecersiz' using errcode = '22023'; end if;
    else
      select id into v_row from public.presentation_slides where presentation_id = v_p.id and content->>'id' = v_c->>'id' and not (id = any(v_kul)) order by order_index limit 1;
    end if;
    if v_row is not null then
      update public.presentation_slides set order_index = v_i, title = left(coalesce(v_s->>'title', ''), 200), speaker_notes = coalesce(v_s->>'speaker_notes', ''),
        layout_type = coalesce(v_s->>'layout_type', 'title-content'), content = v_c where id = v_row;
    else
      insert into public.presentation_slides (presentation_id, order_index, title, speaker_notes, layout_type, content)
        values (v_p.id, v_i, left(coalesce(v_s->>'title', ''), 200), coalesce(v_s->>'speaker_notes', ''), coalesce(v_s->>'layout_type', 'title-content'), v_c)
        returning id into v_row;
    end if;
    v_kul := v_kul || v_row;
  end loop;
  delete from public.presentation_slides where presentation_id = v_p.id and not (id = any(v_kul));

  v_pay := v_rol = 'owner' and exists (select 1 from public.presentation_share_secrets where presentation_id = v_p.id);
  update public.presentations set
    title = case when jsonb_typeof(v_meta->'title') = 'string' and btrim(v_meta->>'title') <> '' then left(v_meta->>'title', 140) else title end,
    language = case when v_meta->>'language' in ('tr', 'en') then v_meta->>'language' else language end,
    source_type = case when v_meta->>'source_type' in ('blank', 'topic', 'study_card', 'document') then v_meta->>'source_type' else source_type end,
    source_id = case when v_rol = 'owner' and coalesce(v_meta->>'source_id', '') ~ v_uu then (v_meta->>'source_id')::uuid else source_id end,
    quality_score = case when jsonb_typeof(v_meta->'quality_score') = 'number' then greatest(0, least(100, (v_meta->>'quality_score')::numeric)) else quality_score end,
    quality_report = case when jsonb_typeof(v_meta->'quality_report') = 'object' then v_meta->'quality_report' else quality_report end,
    slide_count = v_n,
    share_snapshot = case when v_pay and jsonb_typeof(v_meta->'share_snapshot') = 'object' and jsonb_typeof(v_meta->'share_snapshot'->'slides') = 'array'
      then jsonb_set(v_meta->'share_snapshot', '{surum}', coalesce(to_jsonb(v_surum), 'null'::jsonb)) else share_snapshot end
  where id = v_p.id;
  return jsonb_build_object('durum', 'ok', 'id', v_p.id, 'surum', v_surum, 'slide_count', v_n);
end $$;

revoke all on function public.presentation_share_get(uuid) from public, anon;
revoke all on function public.presentation_share_set(uuid, jsonb, boolean) from public, anon;
revoke all on function public.presentation_share_revoke(uuid) from public, anon;
revoke all on function public.presentation_save_atomic(uuid, boolean, text, jsonb, jsonb) from public, anon;
revoke all on function public.presentations_paylasim() from public, anon, authenticated;
grant execute on function public.presentation_share_get(uuid) to authenticated;
grant execute on function public.presentation_share_set(uuid, jsonb, boolean) to authenticated;
grant execute on function public.presentation_share_revoke(uuid) to authenticated;
grant execute on function public.presentation_save_atomic(uuid, boolean, text, jsonb, jsonb) to authenticated;
