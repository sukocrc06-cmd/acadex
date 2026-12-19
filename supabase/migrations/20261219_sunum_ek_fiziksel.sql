-- REBUILD 02 (19.12.2026) · ek çağrı biletinde fiziksel çağrı tavanı 4 → 8. ELLE uygulanır (SQL Editor); uygulanmadan sunucu depo yolunda tavanı 4 sayar.
-- Neden: "Acadia ile yeniden oluştur" işleminde bir öğrenci İŞLEMİ en çok TA2_OP_FIZ = 4 fiziksel çağrı yapabilir (yazım + kanıt hakemi + aynı işlemin TEK hedefli
-- düzeltmesi + onun hakemi). Hak sayısı değişmez (EK_HAK 2); tavan = 4 × 2. Tavan 4 kalırsa ilk işlemin hedefli düzeltmesi ikinci hakkın yazım+hakem payını yerdi;
-- sunucu bu yüzden ek denemeyi yalnız "kalan her hak için 2 fiziksel çağrı saklı" kuralı tutarsa yapar (tekAsetat → ekPay).
-- İade yine fiziksel sayacı geri ÇEVİRMEZ; kullanıcı sınırı (6 / 10 dk, sunucu belleğinde) değişmez. 20261215 dosyası olduğu gibi kalır; bu dosya ondan SONRA çalışır.
alter table public.sunum_ek_bilet drop constraint if exists sunum_ek_bilet_fiziksel_check;
alter table public.sunum_ek_bilet add constraint sunum_ek_bilet_fiziksel_check check (fiziksel >= 0 and fiziksel <= 8);

-- okuma: 'tavan' alanı sunucuya göçün uygulandığını söyler (yoksa sunucu 4 sayar)
create or replace function public.sunum_ek_al(p_id text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('kayit', b.kayit, 'harcanan', b.harcanan, 'fiziksel', b.fiziksel, 'tavan', 8) from public.sunum_ek_bilet b
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and b.exp_ms > (extract(epoch from now()) * 1000)::bigint $$;

create or replace function public.sunum_ek_ayir(p_id text, p_max int, p_op text)
returns int language sql volatile security definer set search_path = public as $$
  update public.sunum_ek_bilet b set harcanan = b.harcanan + 1, ops = b.ops || jsonb_build_object(p_op, 'r')
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and b.exp_ms > (extract(epoch from now()) * 1000)::bigint
    and coalesce(p_op, '') ~ '^[0-9a-f]{16}$' and not (b.ops ? p_op)
    and b.harcanan < least(greatest(coalesce(p_max, 0), 0), 2) and b.fiziksel < 8
    and (select count(*) from jsonb_object_keys(b.ops)) < 16
  returning b.harcanan $$;

create or replace function public.sunum_ek_cagri(p_id text, p_op text)
returns int language sql volatile security definer set search_path = public as $$
  update public.sunum_ek_bilet b set fiziksel = b.fiziksel + 1
  where b.id = p_id and b.user_id = public.sunum_ek_kim() and b.exp_ms > (extract(epoch from now()) * 1000)::bigint
    and coalesce(p_op, '') ~ '^[0-9a-f]{16}$' and b.ops->>p_op = 'r' and b.fiziksel < 8
  returning b.fiziksel $$;

revoke all on function public.sunum_ek_al(text) from public, anon;
revoke all on function public.sunum_ek_ayir(text, int, text) from public, anon;
revoke all on function public.sunum_ek_cagri(text, text) from public, anon;
grant execute on function public.sunum_ek_al(text) to authenticated;
grant execute on function public.sunum_ek_ayir(text, int, text) to authenticated;
grant execute on function public.sunum_ek_cagri(text, text) to authenticated;
