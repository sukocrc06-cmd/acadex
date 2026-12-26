// ==========================================================================
// Acadex · Google Arama verisi (supabase/functions/google-arama), 26.12.2026
//
// Yalnız YÖNETİCİ (admin_ok: yönetici + iki adımlı doğrulama) çağırır: Yönetim paneli › Google Arama (js/admin-arama.js).
// Search Console'dan okur (tıklama, görünme, sıra; arama ve sayfa kırılımı). Veritabanına yazmaz, istek/sorgu metni günlüğe yazılmaz.
//
// Gizli anahtar: GOOGLE_SA_JSON = Google Cloud servis hesabının JSON anahtar dosyasının TAMAMI. Değeri hiçbir yanıtta ve günlükte geçmez.
// Search Console "Kullanıcı ekle" servis hesabını tanımadığı için (Nisan 2026 hatası) hesap alan adını DNS TXT ile KENDİSİ doğrular:
//   jeton → TXT değeri, dogrula → Google kaydı bulursa hesap sahip olur ve mülk hesabına eklenir.
// Google Cloud'da açık olması gereken iki API: Search Console API, Site Verification API.
//
// İstek: { islem: 'durum' | 'jeton' | 'dogrula' | 'veri', gun?: 7 | 28 | 90 }
// Hata: { error, kod } (kod: anahtar_yok, anahtar_bozuk, api_kapali, bagli_degil, txt_yok, kota, zaman, google)
// Yayın: Supabase panelinden elle (CLAUDE.md §5).
// ==========================================================================
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } })

const ALAN = 'acadex.com.tr', MULK = 'sc-domain:' + ALAN
const WM = 'https://www.googleapis.com/webmasters/v3/sites', SV = 'https://www.googleapis.com/siteVerification/v1'
const IZIN = { oku: 'https://www.googleapis.com/auth/webmasters.readonly', yaz: 'https://www.googleapis.com/auth/webmasters', dogrula: 'https://www.googleapis.com/auth/siteverification' }
const GUNLER = [7, 28, 90], GECIKME = 3, SAKLA_MS = 10 * 60 * 1000

const ILETI: Record<string, string> = {
  anahtar_yok: 'GOOGLE_SA_JSON gizli anahtarı tanımlı değil.',
  anahtar_bozuk: 'GOOGLE_SA_JSON okunamadı. JSON dosyasının tamamını, ilk { ve son } dahil yapıştır.',
  api_kapali: 'Google Cloud projesinde gerekli API açık değil (Search Console API ya da Site Verification API). Yeni açtıysan birkaç dakika bekle.',
  bagli_degil: 'Servis hesabının bu siteye erişimi henüz yok.',
  txt_yok: 'Google TXT kaydını henüz göremedi. Kaydı kontrol et; yeni eklediysen birkaç dakika sonra yeniden dene.',
  kota: 'Google günlük ya da dakikalık sınırı doldu. Biraz sonra yeniden dene.',
  zaman: 'Google zamanında cevap vermedi. Yeniden dene.',
  google: 'Google isteği kabul etmedi.',
}
class Hata extends Error { kod: string; constructor(kod: string) { super(kod); this.kod = kod } }

/* ---------------- servis hesabı ---------------- */
function hesap() {
  const ham = (Deno.env.get('GOOGLE_SA_JSON') || '').trim()
  if (!ham) throw new Hata('anahtar_yok')
  let j: any; try { j = JSON.parse(ham) } catch { throw new Hata('anahtar_bozuk') }
  if (!j || typeof j.client_email !== 'string' || typeof j.private_key !== 'string' || !/BEGIN PRIVATE KEY/.test(j.private_key)) throw new Hata('anahtar_bozuk')
  return { eposta: j.client_email as string, ozel: (j.private_key as string).replace(/\\n/g, '\n') }
}
const b64 = (b: Uint8Array | string) => { const u = typeof b === 'string' ? new TextEncoder().encode(b) : b; let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
/* eş zamanlı sorgular aynı jetonu bekler (söz saklanır); başarısız söz saklanmaz */
const JETON: Record<string, { s: Promise<string>; bitis: number }> = {}
function erisim(izin: string): Promise<string> {
  const v = JETON[izin]; if (v && v.bitis > Date.now()) return v.s
  const s = jetonAl(izin); JETON[izin] = { s, bitis: Date.now() + 50 * 60 * 1000 }
  s.catch(() => { delete JETON[izin] })
  return s
}
async function jetonAl(izin: string): Promise<string> {
  const h = hesap(), simdi = Math.floor(Date.now() / 1000)
  let imza: string
  try {
    const der = Uint8Array.from(atob(h.ozel.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), (c) => c.charCodeAt(0))
    const k = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
    const govde = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({ iss: h.eposta, scope: izin, aud: 'https://oauth2.googleapis.com/token', iat: simdi, exp: simdi + 3600 }))
    imza = govde + '.' + b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', k, new TextEncoder().encode(govde))))
  } catch { throw new Hata('anahtar_bozuk') }
  const r = await al('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: imza }) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok || !d.access_token) { console.log('google-arama jeton', r.status, String(d.error || '').slice(0, 40)); throw new Hata(r.status >= 500 ? 'google' : 'anahtar_bozuk') }
  return d.access_token
}
async function al(adres: string, o: RequestInit) { try { return await fetch(adres, { ...o, signal: AbortSignal.timeout(20000) }) } catch { throw new Hata('zaman') } }
/* Google hatası → kendi kodumuz; Google'ın ham iletisi istemciye gitmez */
function hataKodu(durum: number, govde: any, islem: string): string {
  const e = (govde && govde.error) || {}, m = String(e.message || ''), n = JSON.stringify(e.errors || e.details || '')
  if (/SERVICE_DISABLED|accessNotConfigured|has not been used|is disabled/i.test(m + n)) return 'api_kapali'
  if (durum === 429 || /quota|rateLimit/i.test(n)) return 'kota'
  if (islem === 'dogrula' && durum === 400) return 'txt_yok'
  if (durum === 403 || durum === 404) return 'bagli_degil'
  return 'google'
}
async function google(adres: string, izin: string, o: { method?: string; body?: unknown } = {}, islem = '') {
  const t = await erisim(izin)
  const r = await al(adres, { method: o.method || 'GET', headers: { Authorization: 'Bearer ' + t, ...(o.body ? { 'Content-Type': 'application/json' } : {}) }, ...(o.body ? { body: JSON.stringify(o.body) } : {}) })
  const ham = await r.text(); let d: any = null; try { d = ham ? JSON.parse(ham) : {} } catch { d = {} }
  if (!r.ok) { const k = hataKodu(r.status, d, islem); console.log('google-arama', islem || 'istek', r.status, k); throw new Hata(k) }
  return d
}

/* ---------------- bağlantı ---------------- */
async function bagliMi() { const d = await google(WM, IZIN.oku, {}, 'durum'); const m = (d.siteEntry || []).find((s: any) => s.siteUrl === MULK); return !!m && m.permissionLevel !== 'siteUnverifiedUser' }
async function dogrula() {
  await google(SV + '/webResource?verificationMethod=DNS_TXT', IZIN.dogrula, { method: 'POST', body: { site: { type: 'INET_DOMAIN', identifier: ALAN } } }, 'dogrula')
  await google(WM + '/' + encodeURIComponent(MULK), IZIN.yaz, { method: 'PUT' }, 'ekle')
  return await bagliMi()
}

/* ---------------- veri ---------------- */
const gunYaz = (d: Date) => d.toISOString().slice(0, 10)
/* Google günleri Pasifik saatine göre tutar ve son 2-3 gün kesinleşmez: bitiş = Pasifik bugünü − 3 */
function donem(gun: number, simdi = Date.now()) {
  const pt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(simdi))
  const gere = (n: number) => gunYaz(new Date(Date.parse(pt + 'T00:00:00Z') - n * 86400000))
  return { bas: gere(GECIKME + gun - 1), son: gere(GECIKME), oBas: gere(GECIKME + 2 * gun - 1), oSon: gere(GECIKME + gun) }
}
const satir = (r: any) => ({ tik: Number(r?.clicks) || 0, gor: Number(r?.impressions) || 0, sira: r && r.impressions ? Number(r.position) || 0 : null })
async function sorgu(bas: string, son: string, boyut: string[], sinir: number) {
  const d = await google(`${WM}/${encodeURIComponent(MULK)}/searchAnalytics/query`, IZIN.oku, { method: 'POST', body: { startDate: bas, endDate: son, type: 'web', dataState: 'final', rowLimit: sinir, ...(boyut.length ? { dimensions: boyut } : {}) } }, 'veri')
  return (d.rows || []) as any[]
}
const SAKLI: Record<number, { t: number; v: unknown }> = {}
async function veri(gun: number) {
  const s = SAKLI[gun]; if (s && Date.now() - s.t < SAKLA_MS) return s.v
  const D = donem(gun)
  const [top, oTop, seri, ara, oAra, say, oSay, cift] = await Promise.all([
    sorgu(D.bas, D.son, [], 1), sorgu(D.oBas, D.oSon, [], 1), sorgu(D.oBas, D.son, ['date'], 200),
    sorgu(D.bas, D.son, ['query'], 1000), sorgu(D.oBas, D.oSon, ['query'], 1000),
    sorgu(D.bas, D.son, ['page'], 1000), sorgu(D.oBas, D.oSon, ['page'], 1000), sorgu(D.bas, D.son, ['query', 'page'], 2000),
  ])
  const esle = (l: any[], o: any[]) => { const m = new Map(o.map((r) => [r.keys[0], satir(r)])); return l.map((r) => ({ ad: String(r.keys[0]), ...satir(r), once: m.get(r.keys[0]) || null })) }
  /* her aramada en çok görünen sayfa (fırsat listesinde "hangi sayfayı güçlendir") */
  const enIyi = new Map<string, { sayfa: string; gor: number }>()
  for (const r of cift) { const [q, p] = r.keys, v = enIyi.get(q); if (!v || r.impressions > v.gor) enIyi.set(q, { sayfa: p, gor: r.impressions }) }
  const v = { gun, donem: D, toplam: satir(top[0]), once: satir(oTop[0]), seri: seri.map((r) => ({ g: String(r.keys[0]), ...satir(r) })), aramalar: esle(ara, oAra).map((a) => ({ ...a, sayfa: enIyi.get(a.ad)?.sayfa || null })), sayfalar: esle(say, oSay) }
  SAKLI[gun] = { t: Date.now(), v }
  return v
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const kul = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } })
    const { data: u } = await kul.auth.getUser()
    if (!u?.user) return json({ error: 'oturum yok', kod: 'oturum' }, 401)
    const { data: izin, error: iz } = await kul.rpc('admin_ok')
    if (iz || izin !== true) return json({ error: 'yetki yok', kod: 'yetki' }, 403)
    const b = await req.json().catch(() => ({}))
    if (b.islem === 'durum') { const h = hesap(); return json({ bagli: await bagliMi(), eposta: h.eposta, alan: ALAN }) }
    if (b.islem === 'jeton') { const d = await google(SV + '/token', IZIN.dogrula, { method: 'POST', body: { site: { type: 'INET_DOMAIN', identifier: ALAN }, verificationMethod: 'DNS_TXT' } }, 'jeton'); return json({ txt: String(d.token || ''), alan: ALAN }) }
    if (b.islem === 'dogrula') return json({ bagli: await dogrula() })
    if (b.islem === 'veri') return json({ veri: await veri(GUNLER.includes(Number(b.gun)) ? Number(b.gun) : 28) })
    return json({ error: 'bilinmeyen işlem', kod: 'istek' }, 400)
  } catch (e) {
    const kod = e instanceof Hata ? e.kod : 'google'
    if (!(e instanceof Hata)) console.log('google-arama beklenmeyen', String((e as Error)?.name || 'hata'))
    return json({ error: ILETI[kod] || ILETI.google, kod }, kod === 'anahtar_yok' || kod === 'anahtar_bozuk' ? 500 : 502)
  }
})
