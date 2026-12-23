// deneme-hesap (23.12.2026)
//
// Yönetim paneli → "Deneme hesapları": süreli hesabı SUNUCUDA açar.
//   { islem: 'ac', email, ad, bolum, aciklama, dakika, hepsi, paketler }  → { ok, email, password }
//   { islem: 'sifre', user_id }                                           → { ok, email, password }
// Geçici şifre yalnız bu yanıtta, yöneticiye BİR KEZ döner; saklanmaz ve kayda yazılmaz.
//
// Güvenlik:
//   - Çağıran yönetici olmalı (profiles.is_admin, sunucuda denetlenir).
//   - Davet ve deneme kaydı ÇAĞIRANIN oturumuyla yazılır (admin_invite_*, admin_deneme_kur): yetki ve
//     denetim kaydı veritabanında. Service role yalnız auth.admin çağrıları ve okuma için.
//   - Kurulum yarıda kalırsa açılan hesap silinir (süresiz hesap kalmaz).
//   - Var olan hesap denemeye çevrilmez: gerçek bir öğrencinin hesabı yanlışlıkla kapanmasın.
// Tablo ve fonksiyonlar: supabase/migrations/20261223_deneme_hesaplari.sql
// Dağıtım elle: supabase functions deploy deneme-hesap
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

// karışmayan harfler (0/O, 1/l/I yok); mesajdan kopyalanacağı için yalnız harf, rakam ve tire
const KUME = { kucuk: 'abcdefghijkmnpqrstuvwxyz', buyuk: 'ABCDEFGHJKLMNPQRSTUVWXYZ', rakam: '23456789' }
const rastgele = (n: number) => {
  const sinir = Math.floor(0x100000000 / n) * n, b = new Uint32Array(1)
  do crypto.getRandomValues(b); while (b[0] >= sinir)
  return b[0] % n
}
const sifreUret = (): string => {
  const hepsi = KUME.kucuk + KUME.buyuk + KUME.rakam, sec = (k: string) => k[rastgele(k.length)]
  const o = [sec(KUME.kucuk), sec(KUME.buyuk), sec(KUME.rakam)]
  while (o.length < 12) o.push(sec(hepsi))
  for (let i = o.length - 1; i > 0; i--) { const j = rastgele(i + 1); [o[i], o[j]] = [o[j], o[i]] }
  return [o.slice(0, 4), o.slice(4, 8), o.slice(8)].map((p) => p.join('')).join('-')
}
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Oturum yok.' }, 401)
    const url = Deno.env.get('SUPABASE_URL') ?? ''
    const kul = createClient(url, Deno.env.get('SUPABASE_ANON_KEY') ?? '', { global: { headers: { Authorization: authHeader } } })
    const srv = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')

    const { data: { user: caller }, error: callerErr } = await kul.auth.getUser()
    if (callerErr || !caller) return json({ error: 'Oturum geçersiz.' }, 401)
    const { data: me } = await srv.from('profiles').select('is_admin').eq('id', caller.id).single()
    if (!me?.is_admin) return json({ error: 'Yetki yok: yalnız yöneticiler hesap açabilir.' }, 403)

    const body = await req.json().catch(() => ({}))

    /* ---------- şifre yenile ---------- */
    if (body.islem === 'sifre') {
      const { data: list, error } = await kul.rpc('admin_deneme_liste')
      if (error) return json({ error: error.message }, 400)
      const h = (list ?? []).find((x: { user_id: string }) => x.user_id === body.user_id)
      if (!h) return json({ error: 'Deneme hesabı bulunamadı.' }, 404)
      const password = sifreUret()
      const { error: e2 } = await srv.auth.admin.updateUserById(h.user_id, { password })
      if (e2) return json({ error: 'Şifre yenilenemedi: ' + e2.message }, 400)
      await kul.rpc('admin_log', { p_action: 'deneme_sifre', p_target: h.user_id, p_label: h.ad || h.eposta, p_details: {} })
      return json({ ok: true, email: h.eposta, password })
    }

    /* ---------- hesap aç ---------- */
    if (body.islem !== 'ac') return json({ error: 'Bilinmeyen işlem.' }, 400)
    const email = String(body.email ?? '').trim().toLowerCase()
    const ad = String(body.ad ?? '').trim().slice(0, 80)
    const dakika = Math.round(Number(body.dakika))
    const paketler = Array.isArray(body.paketler) ? body.paketler.map(String).slice(0, 30) : []
    if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: 'Geçerli bir e-posta yaz.' }, 400)
    if (!ad) return json({ error: 'Kişinin adını yaz.' }, 400)
    if (!(dakika >= 60 && dakika <= 527040)) return json({ error: 'Süre 1 saat ile 366 gün arasında olmalı.' }, 400)

    const kacis = email.replace(/[\\%_]/g, (m) => '\\' + m)
    const { data: varOlan } = await srv.from('profiles').select('id').ilike('email', kacis).limit(1)
    if (varOlan?.length) {
      const { data: d } = await srv.from('profiles').select('id').eq('id', varOlan[0].id).single()
      const { data: list } = await kul.rpc('admin_deneme_liste')
      const deneme = (list ?? []).some((x: { user_id: string }) => x.user_id === d?.id)
      return json({ error: deneme ? 'Bu e-postanın zaten bir deneme hesabı var; listeden süresini uzat.' : 'Bu e-postayla açılmış normal bir Acadex hesabı var. Deneme için başka bir e-posta kullan.' }, 409)
    }

    /* kayıt dondurulmuşken yeni hesap yalnız davetliye açılır: davet eklenir, hesap açılınca (davet bizimse) kaldırılır */
    const { data: davetler } = await kul.rpc('admin_invites')
    const davetVardi = JSON.stringify(davetler ?? '').toLowerCase().includes('"' + email + '"')
    if (!davetVardi) {
      const { error } = await kul.rpc('admin_invite_add', { p_email: email, p_note: 'Deneme hesabı' })
      if (error) return json({ error: 'Davet eklenemedi: ' + error.message }, 400)
    }
    const davetSil = async () => { if (!davetVardi) await kul.rpc('admin_invite_remove', { p_email: email }) }

    const password = sifreUret()
    const { data: cu, error: cuErr } = await srv.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: { full_name: ad, department: String(body.bolum ?? '') || 'Other', student_number: 'DENEME-' + crypto.randomUUID().slice(0, 8), created_by_admin: caller.id },
    })
    if (cuErr || !cu?.user) {
      await davetSil()
      const m = String(cuErr?.message || '')
      return json({ error: /already|registered|exists/i.test(m) ? 'Bu e-postayla açılmış bir giriş hesabı var.' : 'Hesap açılamadı: ' + m }, 400)
    }
    const { error: kurErr } = await kul.rpc('admin_deneme_kur', { p_id: cu.user.id, p_ad: ad, p_aciklama: String(body.aciklama ?? ''), p_dakika: dakika, p_hepsi: body.hepsi === true, p_paketler: paketler })
    await davetSil()
    if (kurErr) {
      await srv.auth.admin.deleteUser(cu.user.id)
      return json({ error: 'Süre kurulamadı, hesap geri alındı: ' + kurErr.message }, 400)
    }
    return json({ ok: true, email, password, user_id: cu.user.id })
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500)
  }
})
