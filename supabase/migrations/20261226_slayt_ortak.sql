-- ==========================================================================
-- Acadex · Ortak çalışma slaytları (26.12.2026)
-- Aynı ders dosyası (aynı metin) + aynı uzunluk bir kez üretilir; sonraki öğrenciye
-- hazır verilir, yapay zekâ çağrılmaz. Kullanıcı kimliği ve dosya adı TUTULMAZ.
-- Yalnız sunucu (service role: ozet-slayt) okur ve yazar.
-- Tekrar çalıştırmak zarar vermez. Bir desteyi geri çekmek: satırı sil.
-- ==========================================================================
create table if not exists public.slayt_ortak (
  anahtar text primary key,
  deste jsonb not null,
  model text not null default '',
  kapsama real not null default 0,
  kullanim integer not null default 0,
  created_at timestamptz not null default now(),
  son_kullanim timestamptz
);
alter table public.slayt_ortak enable row level security;
revoke all on table public.slayt_ortak from anon, authenticated;
grant select, insert, update, delete on table public.slayt_ortak to service_role;
-- politika YOK: anon / authenticated erişemez.

-- kontrol: hazır deste sayısı ve kaç üretimden tasarruf edildiği
select count(*) as hazir_deste, coalesce(sum(kullanim), 0) as tasarruf_edilen_uretim from public.slayt_ortak;
