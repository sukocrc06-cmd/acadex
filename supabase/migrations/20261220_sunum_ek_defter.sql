-- AC-2 + AC-3 (20.12.2026) · ACADIA ÖĞRENCİ HAKKI = ONAYLI UYGULAMA + KAYITLI SUNUMDA KALICI DÜZENLEME YETKİSİ (hak defteri).
-- ELLE uygulanır (SQL Editor), 20261215 → 20261219 → bu dosya SIRASIYLA. Üretimde uygulanıp uygulanmadığı BİLİNMEZ: sunucu (sunum-research) bu göç olmadan da
-- çalışır (eski hak kuralı: sonuç teslim edilince harcanır, kalıcı yenileme yok) ve göçün varlığını `sunum_ek_al().defter` ile anlar.
--
-- AC-2 · hak yalnız UYGULANAN öneride harcanır. İşlem durumları (ops içinde, işlem kimliğini sunucu üretir):
--   r  sağlayıcı çalışıyor (TUTMA)      → bitir('p') ya da bitir('v')
--   p  öneri teslim edildi (TUTMA)      → onayla → 'c'  |  vazgec → 'v'  |  süre dolunca tutma düşer
--   c  uygulama onaylandı (HAK HARCANDI, harcanan + 1, bir kez)
--   v  geçersiz / reddedilmiş / vazgeçilmiş (hak harcanmaz)
-- harcanan = yalnız 'c'. rezerv = süresi dolmamış 'r' + 'p'. ayir koşulu: harcanan + rezerv < 2 → eşzamanlı önizlemeler hakkı AŞAMAZ (hak, ancak
-- bir tutma varken uygulanabilir). Tutma süresi 60 dk (tut[op] = tutmanın başladığı an; teslimde yenilenir). Süresi dolmuş tutma onaylanamaz.
-- Fiziksel sağlayıcı çağrısı AYRI sayaçtır: hiç iade edilmez, bilet (= sunum) başına en çok 8; önizleme sınırsız model çağrısına dönüşmez.
-- İstemci sayaç yazamaz ve iade edemez: onayla yalnız 'p' → 'c'; vazgec yalnız 'p' → 'v' (hak zaten harcanmamıştır); 'c' hiçbir yolla geri alınmaz.
-- Eski sunucu sürümüyle uyum: sunum_ek_sonuc(p_id, p_op, p_iade) korunur (iade → 'v'; değilse hemen 'c' = eski "teslimde harcanır" davranışı).
--
-- AC-3 · hak, bilet süresine değil SUNUMA bağlanır. Bilet (HMAC'li, 3 sa) yalnız kısa ömürlü yetki zarfı kalır; satır (defter) kalıcı olur:
--   sunum_ek_bagla(p_id, p_sunum)   ilk kayıttan sonra: bilet satırı ↔ sunum (yalnız GERÇEK sahip: presentations.user_id = auth.uid(); bir sunuma tek defter)
--   sunum_ek_yenile(p_sunum, p_exp) sunum yeniden açılınca: sahip + bağlı defter → bilet penceresi uzar; AYNI satır, AYNI sayaç (yeni hak üretmez)
-- Kalıcı (kalici = true) satır temizlenmez, kullanıcı başına 40 sınırına girmez, sunum silinince silinir. Defteri olmayan (eski) sunumlara hak VERİLMEZ,
-- kullanım geçmişi uydurulmaz (sunucu 'kayit_yok' döner).
--
-- Güvenlik modeli 20261215 ile aynı: ayrıcalıklı istemci yok; işlevler security definer, yalnız auth.uid()'nin satırına dokunur, misafir/anon'a kapalı;
-- kayıt sunucunun HMAC imzasını taşır; istemci hiçbir sayacı doğrudan yazamaz.
--
-- GERİ DÖNÜŞ (yeni işlev/sütunlar; veri kaybı yok):
--   drop function if exists public.sunum_ek_bitir(text, text, text), public.sunum_ek_onayla(text, text), public.sunum_ek_vazgec(text, text),
--     public.sunum_ek_bagla(text, uuid), public.sunum_ek_yenile(uuid, bigint), public.sunum_ek_rezerv(jsonb, jsonb, bigint);
--   (sunum_ek_kaydet/al/ayir/cagri/sonuc/kilit 20261215 + 20261219 dosyalarından yeniden çalıştırılır)

alter table public.sunum_ek_bilet add column if not exists sunum_id uuid references public.presentations(id) on delete cascade;
alter table public.sunum_ek_bilet add column if not exists kalici boolean not null default false;
alter table public.sunum_ek_bilet add column if not exists kayit_exp bigint;
alter table public.sunum_ek_bilet add column if not exists tut jsonb not null default '{}'::jsonb check (jsonb_typeof(tut) = 'object');
create unique index if not exists sunum_ek_bilet_sunum on public.sunum_ek_bilet (sunum_id) where sunum_id is not null;
-- 20261219 ile aynı (idempotent): fiziksel çağrı tavanı 8; o göç uygulanmadıysa bu göç tek başına tutarlı kalır
alter table public.sunum_ek_bilet drop constraint if exists sunum_ek_bilet_fiziksel_check;
alter table public.sunum_ek_bilet add constraint sunum_ek_bilet_fiziksel_check check (fiziksel >= 0 and fiziksel <= 8);

-- süresi dolmamış tutma sayısı ('r' ve 'p'); iç yardımcı (istemciye açılmaz)
create or replace function public.sunum_ek_rezerv(p_ops jsonb, p_tut jsonb, p_t bigint)
returns int language sql stable set search_path = public as $$
  select count(*)::int from jsonb_each_text(coalesce(p_ops, '{}'::jsonb)) o
  where (o.value = 'r' and coalesce((p_tut ->> o.key)::bigint, 0) > p_t - 300000)      -- 'r': sağlayıcı çağrısı ≤150 sn sürer; 5 dk sonra ölü sayılır
     or (o.value = 'p' and coalesce((p_tut ->> o.key)::bigint, 0) > p_t - 3600000) $$;      -- 'p': 60 dk (salınan tutmada tut[op] = 0)

-- kayıt: 20261215 ile aynı + kayit_exp (kayıt imzasının bağlı olduğu ilk bitiş; bilet yenilense de değişmez) + kalıcı satırlar temizlenmez
create or replace function public.sunum_ek_kaydet(p_id text, p_exp bigint, p_kayit jsonb)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare t bigint := (extract(epoch from now()) * 1000)::bigint; u uuid := public.sunum_ek_kim();
begin
  if u is null or p_id is null or p_id !~ '^[0-9a-f]{16}$' or p_exp is null or p_exp <= t or p_exp > t + 6 * 3600000
     or p_kayit is null or jsonb_typeof(p_kayit) <> 'object' or jsonb_typeof(p_kayit->'j') <> 'string' or coalesce(p_kayit->>'s', '') !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from public.sunum_ek_bilet where exp_ms < t - 3600000 and not kalici;
  insert into public.sunum_ek_bilet (id, user_id, exp_ms, kayit, kayit_exp) values (p_id, u, p_exp, p_kayit, p_exp) on conflict (id) do nothing;
  if not found then return false; end if;
  delete from public.sunum_ek_bilet where user_id = u and not kalici and id in (select id from public.sunum_ek_bilet where user_id = u and not kalici order by created_at desc, id offset 40);
  return true;
end $$;

-- okuma: 'defter' alanı sunucuya bu göçün uygulandığını söyler (harcanan = yalnız onaylı uygulamalar); 'rezerv' açık tutmalar
create or replace function public.sunum_ek_al(p_id text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('kayit', b.kayit, 'harcanan', b.harcanan, 'fiziksel', b.fiziksel, 'tavan', 8, 'defter', 1,
    'rezerv', public.sunum_ek_rezerv(b.ops, b.tut, (extract(epoch from now()) * 1000)::bigint), 'kayit_exp', coalesce(b.kayit_exp, b.exp_ms)) from public.sunum_ek_bilet b
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and b.exp_ms > (extract(epoch from now()) * 1000)::bigint $$;

-- ayırma: hak HARCAMAZ, yalnız TUTAR. Koşul: harcanan + açık tutma < 2 ve fiziksel < 8; işlem kimliği 16 hex, tek kullanımlık, bilet başına en çok 16 işlem.
-- Dönen sayı = (harcanan + açık tutma), ≥ 1 (eski sunucu yalnız ≥ 1 arar)
create or replace function public.sunum_ek_ayir(p_id text, p_max int, p_op text)
returns int language plpgsql volatile security definer set search_path = public as $$
declare b public.sunum_ek_bilet%rowtype; u uuid := public.sunum_ek_kim(); t bigint := (extract(epoch from now()) * 1000)::bigint;
  lim int := least(greatest(coalesce(p_max, 0), 0), 2); r int; k text; yeni jsonb;
begin
  if u is null or lim < 1 or coalesce(p_op, '') !~ '^[0-9a-f]{16}$' then return null; end if;
  select * into b from public.sunum_ek_bilet where id = p_id and user_id = u and exp_ms > t for update;
  if not found or b.ops ? p_op or b.fiziksel >= 8 or (select count(*) from jsonb_object_keys(b.ops)) >= 16 then return null; end if;
  r := public.sunum_ek_rezerv(b.ops, b.tut, t); yeni := b.tut;
  -- AC-4A kapanış: kapasite yalnız TERK EDİLMİŞ önizleme tutmalarıyla doluysa (≥10 dk boşta kalmış 'p'; hak harcanmamıştır) en eskisi SALINIR (tut[op] = 0):
  -- durum 'p' kalır (geç onay mümkün, bkz. onayla), ama artık tutma sayılmaz. Salma hak iadesi değildir: harcanan değişmez, toplam hiçbir yolla artmaz.
  while b.harcanan + r >= lim and b.harcanan < lim loop
    select o.key into k from jsonb_each_text(b.ops) o
      where o.value = 'p' and coalesce((yeni ->> o.key)::bigint, 0) > t - 3600000 and coalesce((yeni ->> o.key)::bigint, 0) <= t - 600000
      order by (yeni ->> o.key)::bigint, o.key limit 1;
    exit when k is null;
    yeni := yeni || jsonb_build_object(k, 0); r := r - 1;
  end loop;
  if b.harcanan + r >= lim then return null; end if;
  update public.sunum_ek_bilet set ops = ops || jsonb_build_object(p_op, 'r'), tut = yeni || jsonb_build_object(p_op, t) where id = p_id;
  return b.harcanan + r + 1;
end $$;

-- fiziksel çağrı: yalnız 'r' durumundaki işlem için, fiziksel < 8 iken +1 (ATOMİK). İade edilmez. (20261219 ile aynı)
create or replace function public.sunum_ek_cagri(p_id text, p_op text)
returns int language sql volatile security definer set search_path = public as $$
  update public.sunum_ek_bilet b set fiziksel = b.fiziksel + 1
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and b.exp_ms > (extract(epoch from now()) * 1000)::bigint
    and coalesce(p_op, '') ~ '^[0-9a-f]{16}$' and b.ops->>p_op = 'r' and b.fiziksel < 8
  returning b.fiziksel $$;

-- sağlayıcı bitti: 'r' → 'p' (kullanılabilir öneri teslim edildi; tutma yenilenir) ya da 'v' (hata/ret/boş). HAK HARCANMAZ.
create or replace function public.sunum_ek_bitir(p_id text, p_op text, p_sonuc text)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare b public.sunum_ek_bilet%rowtype; u uuid := public.sunum_ek_kim(); t bigint := (extract(epoch from now()) * 1000)::bigint; canli boolean;
begin
  if u is null or coalesce(p_op, '') !~ '^[0-9a-f]{16}$' or p_sonuc not in ('p', 'v') then return null; end if;
  select * into b from public.sunum_ek_bilet where id = p_id and user_id = u for update;
  if not found or b.ops ->> p_op is distinct from 'r' then return null; end if;
  -- AC-4A kapanış: süresi dolmuş ('r' ömrü 5 dk) işlem 'p' OLAMAZ (tutma yeniden başlatılamaz): 'v' olur, hak harcanmaz, DÖNÜŞ false → sunucu öneriyi teslim etmez.
  canli := coalesce((b.tut ->> p_op)::bigint, 0) > t - 300000;
  if p_sonuc = 'p' and canli then
    update public.sunum_ek_bilet set ops = jsonb_set(ops, array[p_op], '"p"'::jsonb), tut = tut || jsonb_build_object(p_op, t) where id = p_id; return true;
  end if;
  update public.sunum_ek_bilet set ops = jsonb_set(ops, array[p_op], '"v"'::jsonb) where id = p_id;
  return p_sonuc = 'v';
end $$;

-- ESKİ sunucu uyumu (20261215 imzası): iade → 'v' (hak harcanmaz); değilse hemen 'c' (eski "teslimde harcanır"). Yalnız süresi dolmamış 'r'.
create or replace function public.sunum_ek_sonuc(p_id text, p_op text, p_iade boolean)
returns boolean language sql volatile security definer set search_path = public as $$
  update public.sunum_ek_bilet b set harcanan = case when coalesce(p_iade, false) then b.harcanan else b.harcanan + 1 end,
    ops = jsonb_set(b.ops, array[p_op], to_jsonb(case when coalesce(p_iade, false) then 'v' else 'c' end))
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and coalesce(p_op, '') ~ '^[0-9a-f]{16}$' and b.ops->>p_op = 'r'
    and (coalesce(p_iade, false) or (b.harcanan < 2 and coalesce((b.tut ->> p_op)::bigint, 0) > (extract(epoch from now()) * 1000)::bigint - 3600000))
  returning true $$;

-- onay: öneri GERÇEKTEN uygulandıktan sonra istemci çağırır. İdempotent ('c' ise ikinci tüketim YOK), satır kilidi (iki tarayıcı), yalnız 'p' + süresi
-- dolmamış tutma + harcanan < 2. Dönen: {durum: tamam|zaten|gecersiz, harcanan, fiziksel}; satır/işlem bulunamazsa null.
create or replace function public.sunum_ek_onayla(p_id text, p_op text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare b public.sunum_ek_bilet%rowtype; u uuid := public.sunum_ek_kim(); t bigint := (extract(epoch from now()) * 1000)::bigint; d text;
begin
  if u is null or coalesce(p_op, '') !~ '^[0-9a-f]{16}$' then return null; end if;
  select * into b from public.sunum_ek_bilet where id = p_id and user_id = u for update;
  if not found then return null; end if;
  d := b.ops ->> p_op;
  if d is null then return null; end if;
  if d = 'c' then return jsonb_build_object('durum', 'zaten', 'harcanan', b.harcanan, 'fiziksel', b.fiziksel); end if;
  -- AC-4A kapanış (geç onay): tutması dolmuş/salınmış 'p' de onaylanır, ancak diğer açık tutmalarla birlikte harcanan 2'yi aşmayacaksa; aksi 'gecersiz' (istemci uzlaştırır).
  if d = 'p' and b.harcanan < 2 and (coalesce((b.tut ->> p_op)::bigint, 0) > t - 3600000 or b.harcanan + public.sunum_ek_rezerv(b.ops, b.tut, t) < 2) then
    update public.sunum_ek_bilet set harcanan = harcanan + 1, ops = jsonb_set(ops, array[p_op], '"c"'::jsonb) where id = p_id returning * into b;
    return jsonb_build_object('durum', 'tamam', 'harcanan', b.harcanan, 'fiziksel', b.fiziksel);
  end if;
  return jsonb_build_object('durum', 'gecersiz', 'harcanan', b.harcanan, 'fiziksel', b.fiziksel);
end $$;

-- vazgeç: yalnız 'p' → 'v' (tutmayı açar; hak zaten harcanmamıştır). 'c' geri alınmaz ('harcandi'); 'v' idempotent ('zaten'); 'r' vazgeçilmez.
create or replace function public.sunum_ek_vazgec(p_id text, p_op text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare b public.sunum_ek_bilet%rowtype; u uuid := public.sunum_ek_kim(); d text;
begin
  if u is null or coalesce(p_op, '') !~ '^[0-9a-f]{16}$' then return null; end if;
  select * into b from public.sunum_ek_bilet where id = p_id and user_id = u for update;
  if not found then return null; end if;
  d := b.ops ->> p_op;
  if d is null then return null; end if;
  if d = 'p' then update public.sunum_ek_bilet set ops = jsonb_set(ops, array[p_op], '"v"'::jsonb) where id = p_id returning * into b; return jsonb_build_object('durum', 'tamam', 'harcanan', b.harcanan, 'fiziksel', b.fiziksel); end if;
  return jsonb_build_object('durum', case when d = 'c' then 'harcandi' when d = 'v' then 'zaten' else 'gecersiz' end, 'harcanan', b.harcanan, 'fiziksel', b.fiziksel);
end $$;

-- bağla: bilet satırı ↔ sunum. Yalnız satırın sahibi VE sunumun gerçek sahibi; bir sunuma tek defter; aynı çağrı tekrarlanabilir (idempotent).
-- Dönen: tamam | gecersiz | sahip_degil | bilet_yok | baska_sunum | sunum_dolu
create or replace function public.sunum_ek_bagla(p_id text, p_sunum uuid)
returns text language plpgsql volatile security definer set search_path = public as $$
declare u uuid := public.sunum_ek_kim();
begin
  if u is null or coalesce(p_id, '') !~ '^[0-9a-f]{16}$' or p_sunum is null then return 'gecersiz'; end if;
  if not exists (select 1 from public.presentations x where x.id = p_sunum and x.user_id = u) then return 'sahip_degil'; end if;
  update public.sunum_ek_bilet b set sunum_id = p_sunum, kalici = true, kayit_exp = coalesce(b.kayit_exp, b.exp_ms)
   where b.id = p_id and b.user_id = u and (b.sunum_id is null or b.sunum_id = p_sunum);
  if found then return 'tamam'; end if;
  return case when exists (select 1 from public.sunum_ek_bilet where id = p_id and user_id = u) then 'baska_sunum' else 'bilet_yok' end;
exception when unique_violation then return 'sunum_dolu';
end $$;

-- yenile: sunum açılınca bilet penceresi yeniden uzar. SAYAÇ DEĞİŞMEZ (yeni hak üretmez). Yalnız sahip + bağlı defter; yoksa null.
-- Dönen: id, kayit_exp, harcanan, fiziksel, tavan, rezerv, surum (sunumun o anki içerik sürümü; bilgi)
create or replace function public.sunum_ek_yenile(p_sunum uuid, p_exp bigint)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare b public.sunum_ek_bilet%rowtype; u uuid := public.sunum_ek_kim(); t bigint := (extract(epoch from now()) * 1000)::bigint; v text;
begin
  if u is null or p_sunum is null or p_exp is null or p_exp <= t or p_exp > t + 6 * 3600000 then return null; end if;
  if not exists (select 1 from public.presentations x where x.id = p_sunum and x.user_id = u) then return null; end if;
  select * into b from public.sunum_ek_bilet where sunum_id = p_sunum and user_id = u and kalici for update;
  if not found then return null; end if;
  update public.sunum_ek_bilet set exp_ms = greatest(exp_ms, p_exp) where id = b.id returning * into b;
  select s.content ->> 'surum' into v from public.presentation_slides s where s.presentation_id = p_sunum order by s.order_index limit 1;
  return jsonb_build_object('id', b.id, 'kayit_exp', coalesce(b.kayit_exp, b.exp_ms), 'harcanan', b.harcanan, 'fiziksel', b.fiziksel, 'tavan', 8,
    'rezerv', public.sunum_ek_rezerv(b.ops, b.tut, t), 'surum', v);
end $$;

revoke all on function public.sunum_ek_rezerv(jsonb, jsonb, bigint) from public, anon, authenticated;
revoke all on function public.sunum_ek_kaydet(text, bigint, jsonb) from public, anon;
revoke all on function public.sunum_ek_al(text) from public, anon;
revoke all on function public.sunum_ek_ayir(text, int, text) from public, anon;
revoke all on function public.sunum_ek_cagri(text, text) from public, anon;
revoke all on function public.sunum_ek_bitir(text, text, text) from public, anon;
revoke all on function public.sunum_ek_sonuc(text, text, boolean) from public, anon;
revoke all on function public.sunum_ek_onayla(text, text) from public, anon;
revoke all on function public.sunum_ek_vazgec(text, text) from public, anon;
revoke all on function public.sunum_ek_bagla(text, uuid) from public, anon;
revoke all on function public.sunum_ek_yenile(uuid, bigint) from public, anon;
grant execute on function public.sunum_ek_kaydet(text, bigint, jsonb) to authenticated;
grant execute on function public.sunum_ek_al(text) to authenticated;
grant execute on function public.sunum_ek_ayir(text, int, text) to authenticated;
grant execute on function public.sunum_ek_cagri(text, text) to authenticated;
grant execute on function public.sunum_ek_bitir(text, text, text) to authenticated;
grant execute on function public.sunum_ek_sonuc(text, text, boolean) to authenticated;
grant execute on function public.sunum_ek_onayla(text, text) to authenticated;
grant execute on function public.sunum_ek_vazgec(text, text) to authenticated;
grant execute on function public.sunum_ek_bagla(text, uuid) to authenticated;
grant execute on function public.sunum_ek_yenile(uuid, bigint) to authenticated;
