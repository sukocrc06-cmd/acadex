// ==========================================================================
// Acadex — "Acadex Sunum" Deep Research presentation generation
//
// acadex-sunum.html's fast/default "ACADEX SUNUMU OLUŞTUR" button builds a
// deck locally in the browser from a template engine (buildAcadiaSlideDeck)
// — instant, but the content is generic structural filler with the topic
// name substituted in, not real researched facts. This function powers the
// "Derinlemesine Araştır" (Deep Research) option: it asks Groq to actually
// research the given topic and write real, specific, factual slide content
// (titles, bullet points, speaker notes) — same Giriş → Problem → Analiz →
// Çözüm → Sonuç stage structure the local template engine already uses, so
// the two generation modes stay visually/structurally interchangeable in
// the renderer.
//
// Stateless: unlike generate-exam, nothing is written to Supabase here —
// the presentation itself only ever lives in acadex-sunum.html's own
// localStorage-based slide state. This function just returns JSON.
//
// Deploy: `supabase functions deploy generate-presentation`, using the
// same GROQ_API_KEY secret already used by generate-exam / grade-exam /
// acadia-assistant.
// ==========================================================================
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const SENTRY_FN = 'generate-presentation'
// ── SENTRY-YARDIMCI v1 · BAŞLANGIÇ ──────────────────────────────────────────────────────────────
// Bu blok her Edge Function'da BİREBİR aynıdır (tests/sentry-final.js denetler); bloğun üstündeki SENTRY_FN dışında fark olmamalı.
// Kanonik kopya: tests/fixtures/sentry-yardimci.ts. Fonksiyonlar panelden elle yapıştırıldığı için _shared import edilemez → satır içi.
// BİLDİRİLEN: beklenmeyen uygulama hatası · sağlayıcı (429/503/zaman aşımı/model kaldırıldı) hatası · işlenemeyen model cevabı ·
//   beklenmeyen veritabanı hatası · kritik yapılandırma hatası. BİLDİRİLMEYEN (çağıran yer seçer): kullanıcı doğrulama hatası,
//   normal yetki reddi, yedek sağlayıcıyla başarıyla çözülen olay.
// SENTRY_DSN yoksa hiçbir şey olmaz; hiçbir koşulda fırlatmaz. Soru/cevap/belge/sunum/istem/model cevabı/e-posta/belirteç GÖNDERİLMEZ:
//   saglayici, model_cevap ve veritabani türlerinde hata MESAJI hiç gitmez (yalnız sabit kod + durum); beklenmeyen/kritik türde mesaj
//   temizlenip 200 karaktere kırpılır; istek, kullanıcı, ekmek kırıntısı, ek veri, kaynak satırı ve yerel değişkenler olaydan çıkarılır.
// SDK DİNAMİK yüklenir (yalnız SENTRY_DSN varsa, ilk olayda): DSN yokken modül yükü/başlatma maliyeti sıfır; yükleme hatası fonksiyonu etkilemez.
// (Statik import satırı, aynı dosyada "ilk import satırını sil" kalıbıyla işlevi test eden mevcut testleri de bozuyordu.)
type SentrySdk = typeof import('npm:@sentry/deno@^8')

const SENTRY_TURLER = ['beklenmeyen', 'saglayici', 'model_cevap', 'veritabani', 'kritik'] as const
type SentryTur = typeof SENTRY_TURLER[number]
type SentryBaglam = { tur: SentryTur; saglayici?: string; durum?: number; kod?: string }
const SENTRY_SAYAC = new Map<string, { n: number; t: number }>()
let SENTRY_TOPLAM = { n: 0, t: 0 }
let SENTRY_SDK: Promise<SentrySdk | null> | null = null

function sentryTemiz(v: unknown, sinir = 200): string {
  const s = String(v ?? '')
    .replace(/(https?:\/\/[^\s"'<>?#)]*)[?#][^\s"'<>)]*/gi, '$1')
    .replace(/(\/[A-Za-z0-9._~\-\/]+)\?[^\s"'<>)]*/g, '$1')
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]*/g, '[belirteç]')
    .replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._~+\/=-]{8,}/gi, '$1 [maskeli]')
    .replace(/\b(?:sk-[A-Za-z0-9_-]{16,}|gsk_[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,}|tvly-[A-Za-z0-9_-]{12,}|sb_(?:secret|publishable)_[A-Za-z0-9_-]{8,}|sbp_[A-Za-z0-9]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|sntry[su]_[A-Za-z0-9]{10,}|[sr]k_(?:live|test)_[A-Za-z0-9]{10,}|whsec_[A-Za-z0-9]{10,})/g, '[anahtar]')
    .replace(/\b(access_token|refresh_token|id_token|provider_token|token|apikey|api_key|secret|client_secret|password|passwd|pwd|authorization|jwt|inceleme|email|eposta|otp|cvv)\b["']?\s*[:=]\s*["']?[^\s"'&,;)}\]]+/gi, '$1=[maskeli]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[e-posta]')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '[kimlik]')
    .replace(/\(([^()]*)\)=\(([^()]*)\)/g, '($1)=([maskeli])')
    .replace(/\b(?:\d[ -]?){11,19}\b/g, '[sayı]')
    .replace(/(["'])[^"'\n]*\s[^"'\n]*\1/g, '$1[metin]$1')
    .replace(/[A-Za-z0-9_-]{32,}/g, '[maskeli]')
  return s.length > sinir ? s.slice(0, sinir) + '…' : s
}

// deno-lint-ignore no-explicit-any
function sentryOlayTemizle(ev: any): any {
  try {
    if (!ev) return null
    delete ev.request; delete ev.user; delete ev.extra; delete ev.server_name; delete ev.breadcrumbs; delete ev.modules; delete ev.transaction
    if (ev.message) ev.message = sentryTemiz(ev.message)
    if (ev.logentry && ev.logentry.message) ev.logentry.message = sentryTemiz(ev.logentry.message)
    const degerler = ev.exception && ev.exception.values
    if (Array.isArray(degerler)) {
      for (const v of degerler) {
        if (v.value) v.value = sentryTemiz(v.value)
        if (v.type) v.type = sentryTemiz(v.type, 60).replace(/[^A-Za-z0-9_.$]/g, '').slice(0, 60)
        const kareler = v.stacktrace && v.stacktrace.frames
        if (Array.isArray(kareler)) {
          for (const f of kareler) {
            if (f.filename) f.filename = sentryTemiz(f.filename, 300)
            if (f.abs_path) f.abs_path = sentryTemiz(f.abs_path, 300)
            delete f.vars; delete f.pre_context; delete f.post_context; delete f.context_line
          }
        }
      }
    }
    const izinli = ['layer', 'edge_function', 'error_kind', 'provider', 'provider_status', 'region', 'execution_id']
    if (ev.tags) for (const k of Object.keys(ev.tags)) if (!izinli.includes(k)) delete ev.tags[k]
    if (ev.contexts) for (const k of Object.keys(ev.contexts)) if (k !== 'runtime' && k !== 'trace') delete ev.contexts[k]
    return ev
  } catch (_) { return null }
}

function sentryDsnVar(): boolean {
  try { return !!Deno.env.get('SENTRY_DSN') } catch (_) { return false }
}

function sentryYukle(): Promise<SentrySdk | null> {
  if (SENTRY_SDK) return SENTRY_SDK
  SENTRY_SDK = (async () => {
    try {
      const dsn = Deno.env.get('SENTRY_DSN')
      if (!dsn) return null
      const Sentry = await import('npm:@sentry/deno@^8')
      const yerel = !/\.supabase\.co\b/i.test(Deno.env.get('SUPABASE_URL') ?? '')
      const ortam = (Deno.env.get('SENTRY_ENVIRONMENT') ?? '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30) || (yerel ? 'development' : 'production')
      const surum = (Deno.env.get('SENTRY_RELEASE') ?? Deno.env.get('DENO_DEPLOYMENT_ID') ?? '').slice(0, 120)
      Sentry.init({
        dsn, defaultIntegrations: false, integrations: [], sendDefaultPii: false, tracesSampleRate: 0, maxBreadcrumbs: 0,
        environment: ortam, ...(surum ? { release: surum } : {}),
        beforeSend: sentryOlayTemizle, beforeBreadcrumb: () => null,
      })
      return Sentry
    } catch (_) { return null /* SDK yüklenmez/başlamazsa fonksiyon eskisi gibi çalışır */ }
  })()
  return SENTRY_SDK
}

// true = bu örnekte (10 dk pencere) aynı olay 3'ten, toplam gönderilen olay 20'den fazla → gönderme (yalnız gönderilenler toplama sayılır)
function sentrySinir(anahtar: string): boolean {
  const simdi = Date.now(), pencere = 600000
  if (simdi - SENTRY_TOPLAM.t > pencere) SENTRY_TOPLAM = { n: 0, t: simdi }
  if (SENTRY_TOPLAM.n >= 20) return true
  if (SENTRY_SAYAC.size > 50) SENTRY_SAYAC.clear()
  let k = SENTRY_SAYAC.get(anahtar)
  if (!k || simdi - k.t > pencere) { k = { n: 0, t: simdi }; SENTRY_SAYAC.set(anahtar, k) }
  if (k.n >= 3) return true
  k.n++; SENTRY_TOPLAM.n++
  return false
}

function sentryBildir(hata: unknown, b: SentryBaglam): Promise<void> {
  try {
    if (!sentryDsnVar()) return Promise.resolve()
    const tur: SentryTur = (SENTRY_TURLER as readonly string[]).includes(b && b.tur) ? b.tur : 'beklenmeyen'
    const saglayici = String((b && b.saglayici) ?? '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 30)
    const durum = b && Number.isFinite(b.durum) ? Math.trunc(b.durum as number) : 0
    const kod = String((b && b.kod) ?? '').replace(/[^A-Za-z0-9_.:-]/g, '').slice(0, 40)
    const hataAd = hata instanceof Error ? sentryTemiz(hata.name, 40).replace(/[^A-Za-z0-9_.$]/g, '').slice(0, 40) : ''
    if (sentrySinir([tur, saglayici, durum, kod, hataAd].join('|'))) return Promise.resolve()
    // SyntaxError mesajı (JSON.parse) ayrıştırılan metnin parçasını taşır → asla gönderilmez
    const mesajVar = (tur === 'beklenmeyen' || tur === 'kritik') && hata instanceof Error && hata.name !== 'SyntaxError'
    const metin = mesajVar ? sentryTemiz((hata as Error).message) : [SENTRY_FN, tur, saglayici, durum || '', kod].filter(Boolean).join(' ')
    const e = new Error(metin)
    e.name = hataAd || (tur === 'saglayici' ? 'ProviderError' : tur === 'model_cevap' ? 'ModelResponseError' : tur === 'veritabani' ? 'DatabaseError' : 'Error')
    if (hata instanceof Error && hata.stack) {
      e.stack = e.name + ': ' + e.message + '\n' + String(hata.stack).split('\n').filter((l) => /^\s*at /.test(l)).join('\n')
    }
    const is = (async () => {
      try {
        const Sentry = await sentryYukle()
        if (!Sentry) return
        Sentry.withScope((scope) => {
          scope.setLevel(tur === 'kritik' ? 'fatal' : 'error')
          const etiket: Record<string, string> = { layer: 'backend', edge_function: SENTRY_FN, error_kind: tur }
          if (saglayici) etiket.provider = saglayici
          if (durum) etiket.provider_status = String(durum)
          const bolge = Deno.env.get('SB_REGION'), yurutme = Deno.env.get('SB_EXECUTION_ID')
          if (bolge) etiket.region = bolge
          if (yurutme) etiket.execution_id = yurutme
          scope.setTags(etiket)
          if (tur !== 'beklenmeyen' && tur !== 'kritik') scope.setFingerprint([SENTRY_FN, tur, saglayici, String(durum), kod])
          Sentry.captureException(e)
        })
        await Sentry.flush(2000)
      } catch (_) { /* gönderim başarısız olsa da istek etkilenmez */ }
    })()
    // Edge Runtime'da yanıtı bekletmeden gönder; yoksa (yerel/test) bekle
    const rt = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime
    if (rt && typeof rt.waitUntil === 'function') { rt.waitUntil(is); return Promise.resolve() }
    return is
  } catch (_) { return Promise.resolve() }
}
// ── SENTRY-YARDIMCI v1 · BİTİŞ ──────────────────────────────────────────────────────────────────

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const STAGE_LABELS: Record<string, string> = {
  giris: 'Giriş / Kavramsal Çerçeve',
  problem: 'Problem / Zorluk / Bağlam',
  analiz: 'Analiz / Bulgular / Gelişmeler',
  cozum: 'Çözüm / Sonuçlar / Etki',
  sonuc: 'Sonuç / Kapanış'
}

const TONE_HINTS: Record<string, string> = {
  academic: 'Akademik bir dille yazın; kavramları net tanımlayın, tarihsel/bilimsel doğruluğa özen gösterin.',
  corporate: 'Kurumsal ve karar odaklı bir dille yazın; net, aksiyona dönük ifadeler kullanın.',
  creative: 'Daha canlı, hikâye anlatan bir dil kullanın; dinleyiciyi ilgiyle bağlayın — ama gerçek bilgiden sapmayın.',
  summary: 'Kısa, net, madde işaretine uygun cümleler kurun; gereksiz süslemeden kaçının.'
}

function isTokenSizeError(status: number, body: any): boolean {
  return (status === 400 || status === 429 || status === 413) &&
    (body?.error?.code === 'rate_limit_exceeded' || /token/i.test(String(body?.error?.message || '')))
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const { topic, tone, slideCount, language } = await req.json()
    if (!topic || typeof topic !== 'string' || !topic.trim()) {
      return new Response(JSON.stringify({ error: 'Missing "topic" parameter' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const safeTopic = topic.trim().slice(0, 200)
    const allowedTones = ['academic', 'corporate', 'creative', 'summary']
    const resolvedTone = allowedTones.includes(tone) ? tone : 'academic'
    const requestedSlides = Math.max(5, Math.min(10, parseInt(slideCount) || 7))
    const lang = (language === 'en') ? 'en' : 'tr'

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    })

    const { data: { user }, error: userError } = await userClient.auth.getUser()
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized user token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const groqApiKey = Deno.env.get('GROQ_API_KEY')
    if (!groqApiKey) {
      await sentryBildir(null, { tur: 'kritik', kod: 'groq_anahtar_yok' })
      return new Response(JSON.stringify({ error: 'Groq API key not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const buildSystemPrompt = (slideN: number, bulletsPerSlide: string) => `
You are a research assistant building a REAL, factually-grounded slide deck for a Business Faculty student at Acadex, on the topic: "${safeTopic}".

This is NOT a generic template — every slide's title, bullets, and speaker notes must contain genuine, specific, accurate information about "${safeTopic}" itself (real dates, names, figures, causes, mechanisms, examples — whatever is factually true and relevant to this exact topic). Do not write generic placeholder sentences that merely restate the topic name. If you are not confident about a specific fact (an exact number, date, or quote), phrase it in general but still substantive terms rather than inventing a precise-sounding but false detail.

The deck must have exactly ${slideN} slides, following this narrative arc (adapt each stage's MEANING to fit the topic — for a historical topic "problem" might mean the situation/conflict, for a business topic it might mean a market problem, etc., but always keep it concrete to "${safeTopic}"):
1. Giriş (giris) — introduce the topic and why it matters.
2+. Problem (problem) — the core situation, conflict, question, or challenge.
Analiz (analiz) — the real details: key facts, actors, mechanisms, data, developments.
Çözüm (cozum) — the resolution, outcome, impact, or key takeaway insights.
Son slide: Sonuç (sonuc) — a closing summary and, if relevant, why it still matters today.
Distribute the ${slideN} slides across these stages sensibly (more slides in "analiz" for topics with a lot of substance, e.g. give analiz 2-4 slides when ${slideN} is large).

Tone: ${TONE_HINTS[resolvedTone]}
Language: write ALL slide content in ${lang === 'tr' ? 'Turkish' : 'English'}.

Each slide needs:
- "stage": one of "giris", "problem", "analiz", "cozum", "sonuc" (matching the arc above).
- "title": a specific, informative slide title (NOT just the topic name repeated) — under 60 characters.
- "bullets": ${bulletsPerSlide} substantive bullet points (each roughly 90-160 characters — full, information-dense sentences, not fragments), containing real, specific content — not generic filler. Favor depth: include concrete facts, figures, causes/effects, comparisons, or examples in each bullet rather than a single vague claim.
- "notes": 4-6 sentences of speaker notes — a genuinely rich paragraph of talking points/context a presenter would say aloud for this slide, grounded in real, specific information about the topic (not generic presenting advice).

This deck should read as a DETAILED, content-rich presentation — the student is relying on it to actually learn the topic, not just see slide headers. Err on the side of more real information per slide rather than less.

RESPONSE FORMAT — output ONLY a valid JSON object, no markdown code fences, no commentary, matching exactly:
{
  "slides": [
    { "stage": "giris", "title": "string", "bullets": ["string", "..."], "notes": "string" }
  ]
}
The "slides" array must contain exactly ${slideN} objects.
`.trim()

    const callGroq = async (slideN: number, bulletsPerSlide: string) => {
      const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${groqApiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          // llama-3.3-70b-versatile was retired by Groq on 2026-08-16 — every
          // call here was failing with a decommissioned-model error (surfaced
          // to the user as "AI generation service failed"), which is why
          // "Derinlemesine Araştır" looked broken/nonexistent. openai/gpt-oss-120b
          // is Groq's recommended replacement, already adopted by
          // summarize-document and generate-section-visual for the same reason.
          model: "openai/gpt-oss-120b",
          temperature: 0.7,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: buildSystemPrompt(slideN, bulletsPerSlide) },
            { role: "user", content: `Konu: ${safeTopic}\nSlayt sayısı: ${slideN}\nVaryasyon tohumu: ${Date.now()}` }
          ]
        })
      })
      const data = await resp.json()
      return { resp, data }
    }

    let { resp: groqResponse, data: groqData } = await callGroq(requestedSlides, '4-6')
    let effectiveSlideCount = requestedSlides

    if (!groqResponse.ok && isTokenSizeError(groqResponse.status, groqData)) {
      console.warn('generate-presentation: token-size error on first attempt, retrying with fewer/shorter slides.')
      effectiveSlideCount = Math.min(requestedSlides, 5)
      ;({ resp: groqResponse, data: groqData } = await callGroq(effectiveSlideCount, '3-4'))
    }

    if (!groqResponse.ok) {
      console.error("generate-presentation Groq call failed: ", groqData)
      // Surface the real Groq failure reason (decommissioned model, invalid
      // key, rate limit, provider outage, etc.) instead of a single generic
      // string — the generic message made every distinct failure mode look
      // identical to the user and to us when diagnosing from a screenshot.
      const groqDetail = groqData?.error?.message || groqData?.error?.code || `HTTP ${groqResponse.status}`
      await sentryBildir(null, { tur: 'saglayici', saglayici: 'groq', durum: groqResponse.status, kod: String(groqData?.error?.code ?? '') })
      return new Response(JSON.stringify({ error: `AI generation service failed: ${groqDetail}` }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const rawContent = groqData.choices?.[0]?.message?.content ?? ""
    const cleaned = rawContent.replace(/```json\s*|```/g, "").trim()

    let parsed: any
    try {
      parsed = JSON.parse(cleaned)
    } catch (e) {
      console.error("Failed to parse Groq response as JSON. Content: ", rawContent, e)
      await sentryBildir(e, { tur: 'model_cevap', saglayici: 'groq', kod: 'json_cozulemedi' })
      return new Response(JSON.stringify({ error: 'AI returned invalid formatting. Please try again.' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const slidesArray = Array.isArray(parsed?.slides) ? parsed.slides : (Array.isArray(parsed) ? parsed : null)
    if (!slidesArray || slidesArray.length === 0) {
      console.error("AI response has no valid slides array: ", parsed)
      await sentryBildir(null, { tur: 'model_cevap', saglayici: 'groq', kod: 'slayt_yok' })
      return new Response(JSON.stringify({ error: 'AI failed to generate slide content.' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const allowedStages = ['giris', 'problem', 'analiz', 'cozum', 'sonuc']
    const cleanSlides = slidesArray.slice(0, 10).map((s: any, idx: number) => ({
      stage: allowedStages.includes(s?.stage) ? s.stage : (idx === 0 ? 'giris' : (idx === slidesArray.length - 1 ? 'sonuc' : 'analiz')),
      title: (typeof s?.title === 'string' && s.title.trim()) ? s.title.trim().slice(0, 90) : safeTopic,
      bullets: Array.isArray(s?.bullets) ? s.bullets.filter((b: any) => typeof b === 'string' && b.trim()).map((b: string) => b.trim().slice(0, 220)).slice(0, 7) : [],
      notes: (typeof s?.notes === 'string') ? s.notes.trim().slice(0, 900) : ''
    }))

    return new Response(JSON.stringify({ slides: cleanSlides, slideCount: cleanSlides.length }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (err) {
    console.error("generate-presentation exception: ", err)
    await sentryBildir(err, { tur: 'beklenmeyen' })
    return new Response(JSON.stringify({ error: 'Internal server error occurred' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
