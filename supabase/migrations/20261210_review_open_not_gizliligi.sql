-- =====================================================================
-- SUNUM İNCELEME BAĞLANTISI: NOTLAR GİZLİYKEN GÜVENLİK DENETİMİ NOT CÜMLESİ DE GİZLENİR (#94 / #94-R1)
-- 20261128b_sunum_inceleme.sql'den SONRA, Supabase SQL Editor'de elle ve KULLANICI ONAYIYLA çalıştırılır.
-- Yeniden çalıştırmak zararsızdır (create or replace; imza, security definer, search_path aynı).
--
-- NEDEN: review_open, bağlantı notları gizliyken (notlar=false) asetattan yalnız 'notes'u siliyordu. Sunucu
-- güvenlik denetimi (sunum-research GUV_BAGLAM → istemci sl.guvW) konuşmacı notundan aldığı ≤300 harflik
-- cümleyi {yer:'not', metin, why} olarak asetatta saklar; bu cümle sürüm görüntüsünde kalıp inceleyiciye gidiyordu.
-- DEĞİŞİKLİK: yalnız `if not l.notlar` dalı. guvW içindeki yer='not' girdileri atılır; yer='tablo' (görünür içerik)
-- kalır; guvW dizi değilse eski davranış ('notes'suz asetat). Notlar açıkken, sahipte ve öteki dallarda değişiklik yok.
-- GERİ DÖNÜŞ: supabase/rollback/20261210_review_open_not_gizliligi_geri.sql — eski sızıntıyı GERİ GETİRİR.
-- Yerel kanıt: tests/sunum-94r1-gizlilik.js (PGLite; canlı değil).
-- =====================================================================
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
      -- #94 (#93 K5-6): not gizliyken sunucu güvenlik denetiminin konuşmacı notundan aldığı cümle (guvW yer='not') de gizlenir;
      -- tablo kaynaklı girdiler (yer='tablo') görünür içeriktir, kalır. guvW dizi değilse asetat yalnız 'notes'suz döner (eski davranış).
      v_snap := jsonb_set(v_snap, '{deste,slides}', coalesce((select jsonb_agg(
        case when jsonb_typeof(s.value->'guvW') = 'array'
          then (s.value - 'notes') || jsonb_build_object('guvW', coalesce((select jsonb_agg(g.value order by g.ordinality)
                 from jsonb_array_elements(s.value->'guvW') with ordinality g where g.value->>'yer' is distinct from 'not'), '[]'::jsonb))
          else s.value - 'notes' end order by s.ordinality) from jsonb_array_elements(v_snap->'deste'->'slides') with ordinality s), '[]'::jsonb));
    end if;
  end if;
  return jsonb_build_object('presentation_id', l.presentation_id, 'role', v_rol, 'link_role', l.role, 'title', v_title, 'expires_at', l.expires_at, 'notlar', l.notlar,
    'version', case when v.id is null then null else jsonb_build_object('id', v.id, 'version_no', v.version_no, 'name', v.name, 'created_at', v.created_at, 'signature', v.signature, 'snapshot', v_snap) end);
end $$;

-- yetkiler 20261128b ile aynı (create or replace yetkileri korur; açıkça yinelenir)
revoke all on function public.review_open(text) from public, anon;
grant execute on function public.review_open(text) to authenticated;
