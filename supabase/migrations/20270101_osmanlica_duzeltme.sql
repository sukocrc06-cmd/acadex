-- Acadex Çeviri · Osmanlıca okuyucu: izin veren üyelerin sözcük düzeltmeleri (01.01.2027). TASLAK metin, KVKK metnine eklenmesi gerekir.
-- Yalnız YENİ bir tablo ve bir işlev ekler; var olan hiçbir şeye dokunmaz. Çalıştırma: Supabase › SQL Editor (elle).
-- Saklanan: sözcüğün Osmanlıca yazımı, iki komşusu, makinenin tahmini, üyenin yazdığı okunuş. Sayfa görüntüsü ve belge metni SAKLANMAZ.
begin;
create table if not exists public.osmanlica_duzeltme (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  yazim text not null check (char_length(yazim) between 1 and 60),
  okunus text not null check (char_length(okunus) between 1 and 80),
  tahmin text check (char_length(tahmin) <= 80),
  onceki text not null default '' check (char_length(onceki) <= 60),
  sonraki text not null default '' check (char_length(sonraki) <= 60),
  kaynak text not null default 'metin' check (kaynak in ('foto','metin')),
  created_at timestamptz not null default now(),
  unique (user_id, yazim, onceki, sonraki));
create index if not exists osm_duz_yazim on public.osmanlica_duzeltme (yazim);

alter table public.osmanlica_duzeltme enable row level security;
revoke all on public.osmanlica_duzeltme from anon, authenticated;
grant select, delete on public.osmanlica_duzeltme to authenticated;
drop policy if exists osm_duz_gor on public.osmanlica_duzeltme;
create policy osm_duz_gor on public.osmanlica_duzeltme for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists osm_duz_sil on public.osmanlica_duzeltme;
create policy osm_duz_sil on public.osmanlica_duzeltme for delete to authenticated using (user_id = (select auth.uid()));

-- Yazma yalnız bu işlevle: konuk hesap yazamaz, günde en çok 500 düzeltme; aynı yer yeniden düzeltilirse son yazılan kalır.
create or replace function public.osmanlica_duzelt(p_yazim text, p_okunus text, p_tahmin text default null, p_onceki text default '', p_sonraki text default '', p_kaynak text default 'metin')
returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then raise exception 'giris-gerekli'; end if;
  if (select count(*) from public.osmanlica_duzeltme d where d.user_id = u and d.created_at > now() - interval '1 day') >= 500 then return false; end if;
  insert into public.osmanlica_duzeltme (user_id, yazim, okunus, tahmin, onceki, sonraki, kaynak)
  values (u, btrim(p_yazim), btrim(p_okunus), left(p_tahmin, 80), left(coalesce(p_onceki, ''), 60), left(coalesce(p_sonraki, ''), 60), coalesce(p_kaynak, 'metin'))
  on conflict (user_id, yazim, onceki, sonraki) do update set okunus = excluded.okunus, tahmin = excluded.tahmin, kaynak = excluded.kaynak, created_at = now();
  return true;
end $$;
revoke all on function public.osmanlica_duzelt(text, text, text, text, text, text) from public, anon;
grant execute on function public.osmanlica_duzelt(text, text, text, text, text, text) to authenticated;
commit;

-- Eğitime alınacaklar (en az iki farklı üyenin aynı okunuşu yazdığı sözcükler), SQL Editor'da çalıştır:
-- select yazim, okunus, count(distinct user_id) as uye, count(*) as kez from public.osmanlica_duzeltme group by 1, 2 having count(distinct user_id) >= 2 order by 3 desc;
-- Geri alma: drop function public.osmanlica_duzelt(text, text, text, text, text, text); drop table public.osmanlica_duzeltme;
