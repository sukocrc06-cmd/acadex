-- PREPARED ONLY — do not run until the owner approves and live schema/row are checked.
-- Extends only an existing, currently active ISTAT2026 row. Never reopens a
-- manually closed code and never shortens an already later expiry.
begin;
do $$
declare v public.ders_kodlari%rowtype;
begin
  select * into v from public.ders_kodlari where kod = 'ISTAT2026' for update;
  if not found then raise exception 'ISTAT2026 bulunamadı'; end if;
  if v.aktif is distinct from true then
    raise exception 'ISTAT2026 etkin değil veya aktiflik doğrulanamadı; süre uzatma yeniden açmaz';
  end if;
  if date '2027-01-31' < (now() at time zone 'Europe/Istanbul')::date then
    raise exception '31 Ocak 2027 Türkiye tarihine göre geçmiş';
  end if;
  if v.son_tarih is null then
    raise exception 'ISTAT2026 süresiz; son tarih değiştirilmedi';
  end if;
  if v.son_tarih >= date '2027-01-31' then
    raise exception 'Mevcut son tarih zaten 31 Ocak 2027 veya daha ileri';
  end if;
  update public.ders_kodlari set son_tarih = date '2027-01-31' where id = v.id;
end $$;
select id, kod, aktif, son_tarih from public.ders_kodlari where kod = 'ISTAT2026';
commit;
