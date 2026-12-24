import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const SENTRY_FN = 'get-exam-hint'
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

    const { examId, questionIndex } = await req.json()
    if (!examId || questionIndex === undefined) {
      return new Response(JSON.stringify({ error: 'Missing required parameters' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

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

    // Fetch user details from auth token
    const { data: { user }, error: userError } = await userClient.auth.getUser()
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized user token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Verify exam ownership and load questions
    const { data: exam, error: examError } = await userClient
      .from('exams')
      .select('*')
      .eq('id', examId)
      .single()

    if (examError || !exam) {
      console.error("Exam ownership check failed: ", examError)
      return new Response(JSON.stringify({ error: 'Exam not found or access denied' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    if (exam.user_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Access denied: You do not own this exam' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // FAZ 0 (14.10.2026): simülasyonda ipucu kapalı — eskiden yalnızca
    // arayüz düğmeyi gizliyordu, sunucu yine de ipucu veriyordu. Tamamlanmış
    // sınavda da ipucunun anlamı yok.
    const isTrExam = exam.language === 'tr'
    if (exam.is_simulation) {
      return new Response(JSON.stringify({ error: isTrExam ? 'Simülasyon modunda ipucu kullanılamaz.' : 'Hints are disabled in simulation mode.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }
    if (exam.completed_at) {
      return new Response(JSON.stringify({ error: isTrExam ? 'Bu sınav zaten tamamlanmış.' : 'This exam is already completed.' }), {
        status: 409,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const questions = exam.questions || []

    // Find the requested question by matching id or index
    const q = questions.find((item: any) => item.id == questionIndex)
    if (!q) {
      return new Response(JSON.stringify({ error: 'Question not found inside this exam' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Cevap anahtarı tablosu (20261014_exam_integrity.sql) yalnızca service
    // role ile okunabiliyor. Üretim sırasında yazılmış bir ipucu varsa onu
    // döndür: Groq çağrısı gerekmez, kota korunur. İpucu kullanımı da
    // exams.hints_used dizisine kaydedilir (en iyi gayret).
    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )
    const recordHintUse = async () => {
      try {
        const used = Array.isArray(exam.hints_used) ? exam.hints_used : []
        if (used.some((x: unknown) => x == q.id)) return
        const { error } = await serviceClient
          .from('exams')
          .update({ hints_used: [...used, q.id] })
          .eq('id', exam.id)
          .is('completed_at', null)
        if (error) console.warn('get-exam-hint: hints_used yazilamadi (migration calistirildi mi?):', error.message)
      } catch (e) {
        console.warn('get-exam-hint: hints_used kaydi basarisiz:', e)
      }
    }

    let storedHint = ''
    try {
      const { data: keyRow } = await serviceClient
        .from('exam_answer_keys')
        .select('keys')
        .eq('exam_id', exam.id)
        .maybeSingle()
      const keyEntry = keyRow?.keys?.[String(q.id)]
      if (keyEntry && typeof keyEntry.hint === 'string') storedHint = keyEntry.hint.trim()
    } catch (_e) {
      // Tablo yoksa LLM yoluna düş.
    }
    if (storedHint) {
      await recordHintUse()
      return new Response(JSON.stringify({ hint: storedHint }), {
        status: 200,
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

    const language = exam.language || 'en'

    // Fully static (no interpolation) so it's byte-identical on every
    // get-exam-hint call app-wide, letting Groq cache it regardless of
    // which question/language a given call is about.
    const sysPrompt = `
You are an academic study assistant. The user message will state the question's type, its text, and the target language.
Your task is to write a single, short, helpful hint (1-2 sentences), in the target language, that guides the student toward the correct answer without revealing it.
Do NOT mention the correct answer, and do NOT give away the direct solution.
    `.trim()

    const userPrompt = `
QUESTION TYPE: ${q.type}
TARGET LANGUAGE: ${language} (en = English, tr = Turkish) — write the hint in this language.
QUESTION: ${q.question}
${q.options ? `OPTIONS: ${JSON.stringify(q.options)}` : ''}
    `.trim()

    // MODEL CHOICE — REBUILT 06.10.2026, THE OLD ONE NO LONGER EXISTS.
    //
    // This call was pinned to llama-3.1-8b-instant, which Groq SHUT DOWN on
    // 2026-08-16 (console.groq.com/docs/deprecations), the same day as
    // llama-3.3-70b-versatile. The rest of the repo was migrated off the 70b
    // model at the time; this function was missed, so every hint request has
    // been failing for roughly seven weeks and the student only ever saw
    // "AI hint service failed".
    //
    // The old comment's reasoning was sound and still applies: a one-sentence
    // hint is a tiny, high-frequency call, and spending gpt-oss-120b's 1,000
    // requests/day on it — the same pool exam generation and grading draw
    // from — is the wrong trade. Groq meters per MODEL, so the fix keeps the
    // isolation by picking a different model, not a bigger one.
    //
    // Groq's own recommended replacement for 3.1-8b-instant is
    // openai/gpt-oss-20b. qwen/qwen3.8-27b backs it up so one model's
    // exhausted day does not take hints down with it.
    const hintLanes = ['openai/gpt-oss-20b', 'qwen/qwen3.8-27b']
    let hintText = ""
    let lastHintError = ""
    let lastHintStatus = 0

    for (let i = 0; i < hintLanes.length; i++) {
      const lane = hintLanes[i]
      const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${groqApiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: lane,
          temperature: 0.5,
          // Per model, never written out: gpt-oss rejects
          // reasoning_effort:"none" with a 400 while qwen needs exactly
          // that. summarize-document learned this the hard way when its
          // review call started picking lanes at runtime and 400'd on every
          // gpt-oss one.
          ...(lane.includes('qwen')
            ? { reasoning_effort: "none" }
            : { reasoning_effort: "low" }),
          // WITHOUT THIS, GROQ RESERVES A LARGE DEFAULT COMPLETION BUDGET
          // against the account's 8,000 tokens-per-minute limit, and a
          // request that is otherwise tiny can be rejected outright for
          // being "too large". A hint is one or two sentences; 400 leaves
          // room for that plus the handful of reasoning tokens effort=low
          // produces (12-25 observed), since reasoning is counted against
          // this same ceiling.
          max_completion_tokens: 400,
          messages: [
            { role: "system", content: sysPrompt },
            { role: "user", content: userPrompt }
          ]
        })
      })

      if (!groqResponse.ok) {
        lastHintError = await groqResponse.clone().text().catch(() => '')
        lastHintStatus = groqResponse.status
        const daily = /tokens per day|TPD|requests per day|RPD/i.test(lastHintError)
        console.warn(
          `get-exam-hint: ${lane} ${groqResponse.status} verdi` +
          `${daily ? ' (GUNLUK kota bitti)' : ''}` +
          `${i < hintLanes.length - 1 ? ' — sonraki seride geciliyor' : ''}`
        )
        continue
      }

      const groqData = await groqResponse.json()
      const content = String(groqData.choices?.[0]?.message?.content ?? "").trim()

      // A 200 WITH NO CONTENT IS THIS LANE FAILING, NOT THE REQUEST.
      // chat-with-document hit exactly this on 06.10.2026: gpt-oss-120b
      // answered 200 with finish_reason=stop, 147-319 completion tokens
      // produced, and an empty `content` — four times, on two different
      // questions. This call sends free prose with no response_format, the
      // same shape that failed there, so an empty answer has to fall
      // through to the next lane instead of being returned as the hint.
      if (!content) {
        const u = groqData.usage || {}
        console.warn(
          `get-exam-hint: ${lane} BOS icerik dondu ` +
          `(finish_reason=${groqData.choices?.[0]?.finish_reason ?? '?'}, ` +
          `completion=${u.completion_tokens ?? '?'}, ` +
          `reasoning=${u.completion_tokens_details?.reasoning_tokens ?? '?'})` +
          `${i < hintLanes.length - 1 ? ' — sonraki seride geciliyor' : ''}`
        )
        lastHintError = 'empty_content'
        continue
      }

      hintText = content
      if (i > 0) console.warn(`get-exam-hint: ${lane} seridine dusuldu (onceki serit kullanilamadi)`)
      break
    }

    if (!hintText) {
      console.error("get-exam-hint: tum seritler basarisiz — ", lastHintError.slice(0, 400))
      await sentryBildir(null, lastHintError === 'empty_content' ? { tur: 'model_cevap', saglayici: 'groq', kod: 'bos_icerik' } : { tur: 'saglayici', saglayici: 'groq', durum: lastHintStatus, kod: 'tum_seritler' })
      return new Response(JSON.stringify({ error: 'AI hint service failed' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    await recordHintUse()
    return new Response(JSON.stringify({ hint: hintText.trim() }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (err) {
    console.error("get-exam-hint exception: ", err)
    await sentryBildir(err, { tur: 'beklenmeyen' })
    return new Response(JSON.stringify({ error: 'Internal server error occurred' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
