-- MASTER V3 Faz 4 (15.12.2026): sunum "ek çağrı bileti"nin kaydı ve sayacı paylaşılan depoda.
-- Kullanan: supabase/functions/sunum-research → ekBilet / ekAl / ekKilitAl / ekHarcaA (asetat_uret: "Asetatı yeniden oluştur", "Eksik bölümü oluştur";
-- toplu_onar: otomatik toplu onarım). Önce kayıt ve sayaç edge işçisinin BELLEĞİNDEYDİ; işçi en çok 150/400 sn yaşadığı için bilet birkaç dakika
-- sonra hep "bilet/ornek" ile reddediliyordu (canlı günlük 15.12.2026 13:28 UTC).
--
-- Güvenlik: ayrıcalıklı (service-role) istemci YOK (#74-R2 P12 sözleşmesi). Sunucu işlevleri kullanıcının kendi oturumuyla çağırır; işlevler security definer,
-- yalnız auth.uid()'nin satırına dokunur, misafir (anonim) oturuma ve anon'a kapalı. Tabloya doğrudan erişim yok (RLS açık, politika yok, yetki yok).
-- Kullanıcı işlevleri doğrudan çağırsa da: kayıt sunucunun HMAC imzasını taşır ({j: metin, s: imza}; sunucu okurken sınar) → uydurma kayıt işe yaramaz;
-- sayaç yalnız artar ve 2'yi (sunucudaki EK_HAK; biri değişirse öteki de) geçemez → hak geri açılamaz; var olan kimliğin üstüne yazılamaz.
-- Kilit süreli (en çok 300 sn) ve yalnız eşzamanlılık içindir: işçi istek ortasında ölürse kendiliğinden düşer.
-- Saklanan: bilet kimliği, kullanıcı kimliği, bitiş zamanı (üretimden 3 saat), plan başlıkları/amaçları, kaynak parçaları (≤60 × ≤300 harf) ve özetleri.
-- Süresi bir saatten fazla geçmiş satırlar her yeni kayıtta silinir; kullanıcı başına en yeni 40 satır kalır; hesap silinince satırlar da silinir.
--
-- Sunucu bu göç olmadan da çalışır: depo yazımı onay (true) döndürmezse bilet eskisi gibi işçiye bağlı bellek kaydıdır. Elle uygulanır (SQL Editor).
-- MASTER V3 FIX-03 (15.12.2026, aynı taslak; canlıya henüz uygulanmadı): öğrenci HAKKI ile FİZİKSEL ÇAĞRI ayrıldı. Bir öğrenci işlemi başta tek hak ayırır
-- (sunum_ek_ayir: harcanan +1, işlem kimliği 'r'); o işlemin her sağlayıcı denemesi istekten önce fiziksel sayacı artırır (sunum_ek_cagri: fiziksel +1, yalnız 'r'
-- durumundaki işlem, tavan 4); işlem bir kez sonuçlanır (sunum_ek_sonuc): sağlayıcı kesin işlemediyse hak iade ('i'), değilse kesinleşir ('c'). Fiziksel sayaç hiç
-- azalmaz (iade sınırsız çağrı açamaz); çift iade / kesinleşmişi iade yok; aynı işlem kimliği ikinci kez ayrılamaz. İşlem kimlikleri sunucuda üretilir, istemciye
-- verilmez, sunum_ek_al onları döndürmez. Kullanıcı işlevleri doğrudan çağırsa bile: yalnız kendi satırı, kimliği bilmez (64 bit rastgele), bilse de ≤ 2 hak / ≤ 4
-- fiziksel çağrı. Yarım kalan işlem (sunucu çöktü) 'r' kalır = harcanmış (güvenli yön). sunum_ek_harca (iadesiz eski sayaç) eski sunucu sürümüyle uyum için durur.
-- Geri dönüş: aşağıdaki "GERİ DÖNÜŞ" satırları (sunucu depo yokken eski bellek yoluna kendiliğinden döner; verilmiş depo biletleri "kayit" ile reddedilir).
--   drop function if exists public.sunum_ek_kaydet(text, bigint, jsonb), public.sunum_ek_al(text), public.sunum_ek_harca(text, int),
--     public.sunum_ek_ayir(text, int, text), public.sunum_ek_cagri(text, text), public.sunum_ek_sonuc(text, text, boolean),
--     public.sunum_ek_kilit(text, int), public.sunum_ek_birak(text), public.sunum_ek_kim();
--   drop table if exists public.sunum_ek_bilet;

create table if not exists public.sunum_ek_bilet (
  id text primary key check (id ~ '^[0-9a-f]{16}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  exp_ms bigint not null,
  kayit jsonb not null check (jsonb_typeof(kayit) = 'object' and octet_length(kayit::text) <= 65536),
  harcanan int not null default 0 check (harcanan >= 0 and harcanan <= 2),
  fiziksel int not null default 0 check (fiziksel >= 0 and fiziksel <= 4),
  ops jsonb not null default '{}'::jsonb check (jsonb_typeof(ops) = 'object'),
  akis_ms bigint,
  created_at timestamptz not null default now()
);
create index if not exists sunum_ek_bilet_exp on public.sunum_ek_bilet (exp_ms);
create index if not exists sunum_ek_bilet_kullanici on public.sunum_ek_bilet (user_id, created_at desc);
alter table public.sunum_ek_bilet add column if not exists fiziksel int not null default 0 check (fiziksel >= 0 and fiziksel <= 4);
alter table public.sunum_ek_bilet add column if not exists ops jsonb not null default '{}'::jsonb check (jsonb_typeof(ops) = 'object');
alter table public.sunum_ek_bilet enable row level security;
revoke all on table public.sunum_ek_bilet from public, anon, authenticated;

-- çağıranın kimliği: oturumlu ve misafir değil; yoksa null (işlevler hiçbir şey yapmaz)
create or replace function public.sunum_ek_kim()
returns uuid language sql stable security definer set search_path = public as $$
  select case when coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then null else auth.uid() end $$;

-- kayıt: yalnız yeni kimlik (aynı kimlik ikinci kez yazılmaz), bitiş şimdiden sonra ve en çok 6 saat ileride, biçim {j: metin, s: 64 hex}
create or replace function public.sunum_ek_kaydet(p_id text, p_exp bigint, p_kayit jsonb)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare t bigint := (extract(epoch from now()) * 1000)::bigint; u uuid := public.sunum_ek_kim();
begin
  if u is null or p_id is null or p_id !~ '^[0-9a-f]{16}$' or p_exp is null or p_exp <= t or p_exp > t + 6 * 3600000
     or p_kayit is null or jsonb_typeof(p_kayit) <> 'object' or jsonb_typeof(p_kayit->'j') <> 'string' or coalesce(p_kayit->>'s', '') !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from public.sunum_ek_bilet where exp_ms < t - 3600000;
  insert into public.sunum_ek_bilet (id, user_id, exp_ms, kayit) values (p_id, u, p_exp, p_kayit) on conflict (id) do nothing;
  if not found then return false; end if;
  delete from public.sunum_ek_bilet where user_id = u and id in (select id from public.sunum_ek_bilet where user_id = u order by created_at desc, id offset 40);
  return true;
end $$;

-- okuma: kayıt + harcanan; süresi geçmiş ya da başka kullanıcının bileti → null
create or replace function public.sunum_ek_al(p_id text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('kayit', b.kayit, 'harcanan', b.harcanan, 'fiziksel', b.fiziksel) from public.sunum_ek_bilet b
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and b.exp_ms > (extract(epoch from now()) * 1000)::bigint $$;

-- harcama: ATOMİK; hak kalmadıysa null (sağlayıcı çağrılmaz). Tavan 2 = EK_HAK.
create or replace function public.sunum_ek_harca(p_id text, p_max int)
returns int language sql volatile security definer set search_path = public as $$
  update public.sunum_ek_bilet b set harcanan = b.harcanan + 1
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and b.exp_ms > (extract(epoch from now()) * 1000)::bigint
    and b.harcanan < least(greatest(coalesce(p_max, 0), 0), 2)
  returning b.harcanan $$;

-- MASTER V3 FIX-03 ayırma: ATOMİK; hak (harcanan < en çok 2) VE fiziksel çağrı payı (fiziksel < 4) varsa işlem kimliği 'r' olarak yazılır; kimlik biçimi 16 hex,
-- aynı kimlik ikinci kez ayrılamaz; bilet başına en çok 16 işlem. Hak yoksa null (sağlayıcı çağrılmaz).
create or replace function public.sunum_ek_ayir(p_id text, p_max int, p_op text)
returns int language sql volatile security definer set search_path = public as $$
  update public.sunum_ek_bilet b set harcanan = b.harcanan + 1, ops = b.ops || jsonb_build_object(p_op, 'r')
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and b.exp_ms > (extract(epoch from now()) * 1000)::bigint
    and coalesce(p_op, '') ~ '^[0-9a-f]{16}$' and not (b.ops ? p_op)
    and b.harcanan < least(greatest(coalesce(p_max, 0), 0), 2) and b.fiziksel < 4
    and (select count(*) from jsonb_object_keys(b.ops)) < 16      -- çağrısız iade edilen işlemler alanı sınırsız büyütemez
  returning b.harcanan $$;

-- MASTER V3 FIX-03 fiziksel çağrı: yalnız 'r' durumundaki (sonuçlanmamış) işlem için, fiziksel < 4 iken +1 (ATOMİK). İade edilmez.
create or replace function public.sunum_ek_cagri(p_id text, p_op text)
returns int language sql volatile security definer set search_path = public as $$
  update public.sunum_ek_bilet b set fiziksel = b.fiziksel + 1
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and b.exp_ms > (extract(epoch from now()) * 1000)::bigint
    and coalesce(p_op, '') ~ '^[0-9a-f]{16}$' and b.ops->>p_op = 'r' and b.fiziksel < 4
  returning b.fiziksel $$;

-- MASTER V3 FIX-03 sonuç: yalnız 'r' durumundaki işlem BİR kez sonuçlanır. p_iade → hak geri (fiziksel geri DÖNMEZ), değilse kesinleşir. Başka kullanıcının
-- bileti, bilinmeyen/sonuçlanmış kimlik → null.
create or replace function public.sunum_ek_sonuc(p_id text, p_op text, p_iade boolean)
returns boolean language sql volatile security definer set search_path = public as $$
  update public.sunum_ek_bilet b set harcanan = case when coalesce(p_iade, false) then greatest(b.harcanan - 1, 0) else b.harcanan end,
    ops = jsonb_set(b.ops, array[p_op], to_jsonb(case when coalesce(p_iade, false) then 'i' else 'c' end))
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and coalesce(p_op, '') ~ '^[0-9a-f]{16}$' and b.ops->>p_op = 'r'
  returning true $$;

-- kilit: aynı biletle süren istek varken ikincisi alamaz (null); süre 1–300 sn
create or replace function public.sunum_ek_kilit(p_id text, p_ms int)
returns boolean language sql volatile security definer set search_path = public as $$
  update public.sunum_ek_bilet b set akis_ms = (extract(epoch from now()) * 1000)::bigint + least(greatest(coalesce(p_ms, 0), 1000), 300000)
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and b.exp_ms > (extract(epoch from now()) * 1000)::bigint
    and (b.akis_ms is null or b.akis_ms <= (extract(epoch from now()) * 1000)::bigint)
  returning true $$;

create or replace function public.sunum_ek_birak(p_id text)
returns boolean language sql volatile security definer set search_path = public as $$
  update public.sunum_ek_bilet b set akis_ms = null where b.id = p_id and b.user_id = public.sunum_ek_kim() returning true $$;

revoke all on function public.sunum_ek_kim() from public, anon, authenticated;
revoke all on function public.sunum_ek_kaydet(text, bigint, jsonb) from public, anon;
revoke all on function public.sunum_ek_al(text) from public, anon;
revoke all on function public.sunum_ek_harca(text, int) from public, anon;
revoke all on function public.sunum_ek_ayir(text, int, text) from public, anon;
revoke all on function public.sunum_ek_cagri(text, text) from public, anon;
revoke all on function public.sunum_ek_sonuc(text, text, boolean) from public, anon;
revoke all on function public.sunum_ek_kilit(text, int) from public, anon;
revoke all on function public.sunum_ek_birak(text) from public, anon;
grant execute on function public.sunum_ek_kaydet(text, bigint, jsonb) to authenticated;
grant execute on function public.sunum_ek_al(text) to authenticated;
grant execute on function public.sunum_ek_harca(text, int) to authenticated;
grant execute on function public.sunum_ek_ayir(text, int, text) to authenticated;
grant execute on function public.sunum_ek_cagri(text, text) to authenticated;
grant execute on function public.sunum_ek_sonuc(text, text, boolean) to authenticated;
grant execute on function public.sunum_ek_kilit(text, int) to authenticated;
grant execute on function public.sunum_ek_birak(text) to authenticated;
