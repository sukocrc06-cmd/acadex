-- =====================================================================
-- GÜVENLİ YENİDEN AÇMA: sunum inceleme paylaşımı (..._geri.sql ile kapatıldıktan sonra)
-- Ürün sahibinin AÇIK onayıyla, Supabase SQL Editor'de elle. Göç zincirinin DIŞINDA.
--
-- ÖN KOŞUL (işlem içinde denetlenir; sağlanmazsa HİÇBİR ŞEY açılmaz): review_open tanımı gizlilik süzgecini
-- taşımalı (20261210_review_open_not_gizliligi.sql uygulanmış). Eski tanım varsa istisna fırlatır.
-- İPTAL EDİLMİŞ BAĞLANTILAR yeniden ETKİNLEŞMEZ (revoked_at'e dokunulmaz). Erişim yalnız oturumlu (authenticated)
-- rollere verilir; public/anon/misafir kısıtı review_open içindeki oturum denetimiyle sürer.
-- Yarıda kesilirse (tek işlem) izin verilmez; tekrar çalıştırmak zararsızdır.
-- =====================================================================
begin;
do $$ begin
  if position($q$g.value->>'yer' is distinct from 'not'$q$ in pg_get_functiondef('public.review_open(text)'::regprocedure)) = 0 then
    raise exception 'review_open gizlilik süzgecini taşımıyor: önce 20261210_review_open_not_gizliligi.sql uygulanmalı' using errcode = '55000';
  end if;
end $$;
revoke all on function public.review_open(text) from public;
revoke all on function public.review_open(text) from anon;
grant execute on function public.review_open(text) to authenticated;
commit;
