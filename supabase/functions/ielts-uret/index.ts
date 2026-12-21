// ==========================================================================
// Acadex · IELTS içerik üretimi (supabase/functions/ielts-uret), 14.12.2026
//
// Yalnız YÖNETİCİ çağırır (Yönetim paneli › IELTS içerik, js/admin-ielts.js). Öğrenci isteğiyle
// üretim yok: içerik önce ielts_taslak'a 'uretiliyor/hazir/hatali' olarak yazılır, yönetici
// önizleyip yayınlar (ielts_taslak_yayinla → ielts_icerik). Model: Groq gpt-oss-120b (yedek 20b),
// o da olmazsa GEMINI_API_KEY varsa Gemini. Çıktı, sitenin biçimine çevrilir ve tools/ielts-veri.js
// ile aynı kurallardan geçer (soru sayısı, kanıt metinde birebir, kelime sınırı, harfler…).
//
// İstek gövdesi:
//   { islem: 'parca', bolum: 'reading'|'listening', parca: 1..3|1..4, taslak_id?, konu? }
//       → çok parçalı denemenin bir parçası (her çağrı bir metin/bölüm; 150 sn sınırına sığar)
//   { islem: 'tek', bolum: 'task1'|'task2'|'speaking', tur?, konu? }
//   { islem: 'konu', bolum: 'reading'|'listening' } → { konu: [{ n, secenekler: [{ baslik, aci, tr, alan, konu, uyari }] }] } (22.12.2026; taslak yazmaz)
// Yanıt: { taslak: { id, durum, hatalar, … } }
// Yayın: Supabase panelinden elle (CLAUDE.md §5). Gizli anahtarlar: GROQ_API_KEY (zorunlu),
// GEMINI_API_KEY (isteğe bağlı), SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
// İçerik özgün olmalı: istemde gerçek kişi, marka, telifli metin yasak; kişi/yer adları kurgusal.
// ==========================================================================
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } })

/* ---------------- model ----------------
   Sıra (IELTS_MODEL_SIRA ile değişir): Groq gpt-oss-120b → Gemini → Groq gpt-oss-20b; Reading/Listening
   parçası ve onarım isteği önce Gemini (22.12.2026). Groq 429'da retry-after kadar bekleyip bir kez yeniden dener.
   Ücretsiz Groq dakikada 8000 jeton sayar ve isteğin İSTEDİĞİ çıktıyı da sayar: çıktı payı istem
   boyuna göre kısılır, sığmıyorsa Groq atlanır. Her denemenin sonucu günlüğe yazılır (yalnız kod/sayı).
   Bir isteğin bütün çağrıları 140 sn'ye sığar (T0, kalan); Supabase sınırı ~150 sn. */
let T0 = Date.now()
const kalan = () => 140000 - (Date.now() - T0)
let SON_HATA = ''
/* model yanıtındaki JSON: ```json çiti, baştaki/sondaki yazı, sondaki virgül tolere edilir */
function jsonCoz(t: string): any {
  let s = String(t || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
  const a = s.indexOf('{'), b = s.lastIndexOf('}')
  if (a < 0 || b <= a) throw new Error('json yok')
  s = s.slice(a, b + 1)
  try { return JSON.parse(s) } catch (_e) { return JSON.parse(s.replace(/,\s*([}\]])/g, '$1')) }
}
const jetonTah = (t: string) => Math.ceil(t.length / 3.2)
async function groqCagir(model: string, sistem: string, istem: string, tok: number): Promise<any> {
  const key = Deno.env.get('GROQ_API_KEY'); if (!key) { SON_HATA = 'groq anahtarı yok'; return null }
  const tpm = Number(Deno.env.get('SUNUM_GROQ_TPM') || Deno.env.get('IELTS_GROQ_TPM') || 8000)
  const cikis = Math.min(tok, tpm - 200 - jetonTah(sistem + istem))
  if (cikis < 2500) { SON_HATA = model + ': istem çok uzun (' + jetonTah(sistem + istem) + ' jeton)'; console.log('ielts-uret ' + SON_HATA); return null }
  for (let deneme = 0; deneme < 2; deneme++) {
  const sure = Math.min(95000, kalan() - 5000); if (sure < 15000) { SON_HATA = 'süre doldu'; return null }
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', signal: AbortSignal.timeout(sure), headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, temperature: 0.7, max_completion_tokens: cikis, reasoning_effort: 'low', response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sistem }, { role: 'user', content: istem }] }) })
    if (!r.ok) {
      SON_HATA = model + ': HTTP ' + r.status; console.log('ielts-uret ' + SON_HATA)
      /* 22.12.2026: dakikalık kota (429) dolduysa Groq'un istediği kadar bekleyip BİR kez daha (süre yetiyorsa) */
      const bekle = groqBekle(r.status, r.headers.get('retry-after'), deneme, kalan())
      if (bekle > 0) { console.log('ielts-uret ' + model + ': ' + Math.round(bekle / 1000) + ' sn bekleniyor'); await new Promise((ok) => setTimeout(ok, bekle)); continue }
      return null
    }
    const d = await r.json(), ch = d?.choices?.[0]
    if (ch?.finish_reason === 'length') { SON_HATA = model + ': yanıt kesildi'; console.log('ielts-uret ' + SON_HATA); return null }
    return jsonCoz(ch?.message?.content || '')
  } catch (e) { SON_HATA = model + ': ' + (e instanceof Error && e.name === 'TimeoutError' ? 'zaman aşımı' : 'okunamadı'); console.log('ielts-uret ' + SON_HATA); return null }
  }
  return null
}
/* 429'da beklenecek süre (ms): yalnız ilk denemede, en çok 30 sn ve bekledikten sonra en az 45 sn süre kalıyorsa; değilse 0 */
function groqBekle(durum: number, retryAfter: string | null, deneme: number, kalanMs: number): number {
  if (durum !== 429 || deneme > 0) return 0
  const sn = Number(retryAfter), ms = Math.ceil((Number.isFinite(sn) && sn > 0 ? sn : 20) * 1000) + 500
  return ms <= 30500 && kalanMs - ms >= 45000 ? ms : 0
}
async function geminiCagir(sistem: string, istem: string, tok: number): Promise<{ veri: any, model: string } | null> {
  const key = Deno.env.get('GEMINI_API_KEY'); if (!key) return null
  const adlar = [...new Set([Deno.env.get('IELTS_GEMINI_MODEL') || '', 'gemini-3.5-flash', 'gemini-2.5-flash'].filter((x) => /^gemini-[\w.-]+$/.test(x)))]
  for (const model of adlar) {
    const sure = Math.min(100000, kalan() - 5000); if (sure < 15000) { SON_HATA = 'süre doldu'; return null }
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', signal: AbortSignal.timeout(sure), headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: sistem }] }, contents: [{ role: 'user', parts: [{ text: istem }] }], generationConfig: { temperature: 0.7, maxOutputTokens: Math.max(tok * 2, 12000), responseMimeType: 'application/json' } }) })
      /* 404 (model yok), 429 (kota), 5xx (yoğun): sıradaki Gemini modeli denenir */
      if (!r.ok) { SON_HATA = model + ': HTTP ' + r.status; console.log('ielts-uret ' + SON_HATA); if (r.status === 404 || r.status === 429 || r.status >= 500) continue; return null }
      const d = await r.json()
      return { veri: jsonCoz(d?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') || ''), model }
    } catch (e) { SON_HATA = model + ': ' + (e instanceof Error && e.name === 'TimeoutError' ? 'zaman aşımı' : 'okunamadı'); console.log('ielts-uret ' + SON_HATA) }
  }
  return null
}
async function uret(sistem: string, istem: string, tok = 7000, uzun = false): Promise<{ veri: any, model: string } | null> {
  let sira = String(Deno.env.get('IELTS_MODEL_SIRA') || 'groq120,gemini,groq20').split(',').map((x) => x.trim())
  /* onarım istemi önceki JSON'u da taşır: Groq'un dakikalık sınırına sığmaz, varsa Gemini önce */
  if (uzun && sira.includes('gemini')) sira = ['gemini'].concat(sira.filter((x) => x !== 'gemini'))
  for (const s of sira) {
    if (kalan() < 20000) break
    if (s === 'gemini') { const g = await geminiCagir(sistem, istem, tok); if (g && g.veri) return g; continue }
    const model = s === 'groq20' ? 'openai/gpt-oss-20b' : s === 'groq120' ? 'openai/gpt-oss-120b' : ''
    if (!model) continue
    const v = await groqCagir(model, sistem, istem, tok); if (v) return { veri: v, model }
  }
  return null
}
/* üret → düzelt + denetle → sorun varsa BİR KEZ sorun listesiyle onarım isteği (süre yetiyorsa); az hatalı olan kalır */
/* gemOnce: uzun Reading/Listening parçası ücretsiz Groq'un dakikalık 8000 jetonuna sığmıyor (yanıt kesilir, ardından 429):
   önce Gemini, Groq yedek (22.12.2026) */
async function uretDenetle(istem: string, tok: number, isle: (v: any) => { hatalar: string[], [k: string]: any }, gemOnce = false): Promise<any> {
  const s1 = await uret(SISTEM, istem, tok, gemOnce)
  if (!s1) return { hata: 'model cevap vermedi (' + (SON_HATA || 'bilinmiyor') + ')' }
  let r: any = isle(JSON.parse(JSON.stringify(s1.veri))), model = s1.model
  if (r.hatalar.length && kalan() > 60000) {
    const onar = `${istem}

You already answered this task, but your JSON has these problems (listed in Turkish):
${r.hatalar.slice(0, 25).map((x: string) => '- ' + x).join('\n')}
Your previous JSON:
${JSON.stringify(s1.veri).slice(0, 24000)}
Return the COMPLETE corrected JSON object in the same shape. Fix every problem; keep everything else the same.`
    const s2 = await uret(SISTEM, onar, tok, true)
    if (s2) { const r2 = isle(JSON.parse(JSON.stringify(s2.veri))); console.log(`ielts-uret onarım: ${r.hatalar.length} → ${r2.hatalar.length} hata`); if (r2.hatalar.length < r.hatalar.length) { r = r2; model = s2.model + ' · onarım' } }
  }
  return { ...r, model }
}

const SISTEM = `You write ORIGINAL practice material for IELTS Academic, for Acadex (an education platform). Rules:
- Everything must be newly written. Never copy or closely paraphrase published IELTS books, tests or websites.
- No real living people, companies or brands as characters. Invented names and places only. Historical facts must be accurate and widely known.
- Level: authentic IELTS Academic difficulty (band 5.5–8 range).
- Explanations ("aciklama") are in TURKISH, one or two short sentences, saying why the answer is correct and naming any trap.
- Reply with ONLY one JSON object exactly in the requested shape.`

/* ---------------- yardımcılar ---------------- */
const norm = (t: unknown) => String(t ?? '').trim().toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').replace(/[.,;:!?]+$/, '')
const kelime = (t: unknown) => { const s = String(t ?? '').trim(); return s ? s.split(/\s+/).length : 0 }
const harfler = (n: number) => Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i))
/* kanıtı metinde bul: boşluk/harf büyüklüğü farkı tolere edilir, metindeki ASIL hâli döner */
function bul(metin: string, s: string): string | null {
  const k = String(s || '').trim().split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (k.length < 2) return null
  const m = new RegExp(k.join('\\s+'), 'i').exec(metin)
  return m ? m[0] : null
}
const TF = ['TRUE', 'FALSE', 'NOT GIVEN'], YN = ['YES', 'NO', 'NOT GIVEN']

/* yerel numara → genel numara; gruplar ve anahtar yeniden numaralanır */
function numarala(p: any, ilk: number) {
  const g = (n: any) => ilk + Number(n) - 1
  const yer = (t: string) => String(t).replace(/\{(\d+)\}/g, (_m, n) => '{' + g(n) + '}')
  for (const gr of p.gruplar || []) {
    if (gr.nolar) gr.nolar = gr.nolar.map(g)
    if (gr.ilk != null) gr.ilk = g(gr.ilk)
    if (gr.son != null) gr.son = g(gr.son)
    for (const m of gr.maddeler || []) m.no = g(m.no)
    if (gr.satirlar) gr.satirlar = gr.satirlar.map(yer)
    if (gr.metin) gr.metin = yer(gr.metin)
  }
  const yeniden = (o: any) => { const r: any = {}; Object.keys(o || {}).forEach((k) => { r[g(k)] = o[k] }); return r }
  p.cevap = yeniden(p.cevap); p.kanit = yeniden(p.kanit); p.aciklama = yeniden(p.aciklama)
  for (const k of Object.keys(p.cevap)) { const c = p.cevap[k]; if (c && c.nolar) c.nolar = c.nolar.map(g) }
}

/* ---------------- MODEL ÇIKTISINI DÜZELT ----------------
   Modeller aynı şeyi farklı biçimde yazabiliyor: İngilizce anahtar adları (type/options/answers),
   "A. metin" ya da {"A":"…"} seçenekler, "A) Friday" cevap, sınavdaki genel numara (21–30),
   "___ (5)" boşluk, cevabın maddenin içinde olması… Hepsi önce sitenin biçimine çevrilir, denetim
   ondan sonra yapılır. Anlam değiştirilmez: çevrilemeyen şey denetimde hata olarak kalır. */
const TIP_ES: Record<string, string> = {
  tfng: 'tfng', true_false_not_given: 'tfng', ynng: 'ynng', yes_no_not_given: 'ynng', bosluk: 'bosluk', kisa: 'kisa', short_answer: 'kisa', short_answer_questions: 'kisa',
  mcq: 'mcq', multiple_choice: 'mcq', coklu: 'coklu', paragraf: 'paragraf', baslik: 'baslik', ozellik: 'ozellik', sonek: 'sonek', eslestir: 'eslestir', kutu: 'kutu', plan: 'plan'
}
function tipCoz(t: unknown): string {
  const k = String(t || '').toLowerCase().trim().replace(/[\s/-]+/g, '_')
  if (TIP_ES[k]) return TIP_ES[k]
  if (/true.*false/.test(k)) return 'tfng'
  if (/yes.*no/.test(k)) return 'ynng'
  if (/heading/.test(k)) return 'baslik'
  if (/ending/.test(k)) return 'sonek'
  if (/(choose|select)_?(two|2|three|3)|multiple_answer|multi_select/.test(k)) return 'coklu'
  if (/paragraph|section_contain|which_paragraph/.test(k)) return 'paragraf'
  if (/feature|people|person/.test(k)) return 'ozellik'
  if (/box|word_list|list_of_words/.test(k)) return 'kutu'
  if (/match/.test(k)) return 'eslestir'
  if (/multiple_choice|mcq|choice/.test(k)) return 'mcq'
  if (/short/.test(k)) return 'kisa'
  if (/complet|gap|blank|fill|note|form|table|summary|sentence/.test(k)) return 'bosluk'
  return k
}
const ROMA = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii']
/* seçenek listesi → [[harf, metin]] */
function secCoz(x: any, roma = false): [string, string][] {
  if (!x) return []
  const harf = (i: number) => roma ? ROMA[i] || String(i + 1) : String.fromCharCode(65 + i)
  const temizH = (h: unknown) => { const s = String(h ?? '').trim().replace(/^\(|[.):]$/g, '').trim(); return roma ? s.toLowerCase() : s.toUpperCase() }
  if (!Array.isArray(x) && typeof x === 'object') return Object.keys(x).map((k) => [temizH(k), String(x[k])])
  if (!Array.isArray(x)) return []
  return x.map((o: any, i: number): [string, string] => {
    if (Array.isArray(o)) return [temizH(o[0]), String(o[1] ?? '')]
    if (o && typeof o === 'object') return [temizH(o.harf ?? o.letter ?? o.key ?? o.id ?? o.label ?? harf(i)), String(o.metin ?? o.text ?? o.option ?? o.value ?? o.heading ?? '')]
    const s = String(o ?? ''), m = roma ? /^\s*\(?([ivx]{1,4})[.):]\s+(.+)$/i.exec(s) : /^\s*\(?([A-Z])[.):]\s+(.+)$/.exec(s)
    return m ? [temizH(m[1]), m[2]] : [harf(i), s]
  }).filter((o) => o[0] && o[1])
}
/* cevaptaki harfi bul: "B", "(b)", "B. Friday", ya da seçeneğin metni */
function harfCoz(c: unknown, sec: [string, string][], roma = false): string {
  const s = String(c ?? '').trim()
  const m = roma ? /^\(?([ivx]{1,4})\)?(?:[.):\s]|$)/i.exec(s) : /^\(?([A-Za-z])\)?(?:[.):\s]|$)/.exec(s)
  if (m) { const h = roma ? m[1].toLowerCase() : m[1].toUpperCase(); if (!sec.length || sec.some((x) => x[0] === h)) return h }
  const es = sec.find((x) => norm(x[1]) === norm(s) || (norm(s).length > 3 && norm(x[1]).includes(norm(s))))
  return es ? es[0] : (roma ? s.toLowerCase() : s.toUpperCase())
}
const sayiAl = (x: unknown) => { const m = /(\d+)/.exec(String(x ?? '')); return m ? Number(m[1]) : NaN }
/* "___ (5)", "(5) ___", "[5]", "{{5}}", "Q5 ____" → {5} */
const bosYer = (t: unknown) => String(t ?? '').replace(/\{\{\s*(\d+)\s*\}\}/g, '{$1}').replace(/\{\s*(\d+)\s*\}/g, '{$1}').replace(/\[\s*(\d+)\s*\]/g, '{$1}')
  .replace(/_{2,}\s*\(\s*(\d+)\s*\)/g, '{$1}').replace(/\(\s*(\d+)\s*\)\s*_{2,}/g, '{$1}').replace(/\b(?:Q|Question\s*)(\d+)\s*_{2,}/gi, '{$1}')
const yerNolar = (t: string) => (t.match(/\{(\d+)\}/g) || []).map((x) => Number(x.slice(1, -1)))

function grupDuzelt(g: any, sira: { n: number }): any {
  const tip = tipCoz(g.tip ?? g.type ?? g.question_type)
  const gr: any = { tip, yonerge: String(g.yonerge ?? g.instructions ?? g.instruction ?? '') }
  const madHam = g.maddeler ?? g.items ?? g.questions ?? g.statements ?? []
  let mad = (Array.isArray(madHam) ? madHam : []).map((x: any) => (typeof x === 'string' ? { m: x } : x || {})).map((x: any) => ({
    no: sayiAl(x.no ?? x.number ?? x.n ?? x.q ?? x.id), m: String(x.m ?? x.text ?? x.statement ?? x.question ?? x.item ?? x.prompt ?? x.soru ?? ''),
    soru: x.soru ?? x.question ?? x.stem ?? x.m ?? x.text, sec: x.secenekler ?? x.options ?? x.choices, cevap: x.cevap ?? x.answer ?? x.correct, kanit: x.kanit ?? x.evidence ?? x.quote, aciklama: x.aciklama ?? x.explanation
  }))
  /* numarası olmayan maddeler sırayla numaralanır */
  mad.forEach((x: any) => { if (!(x.no > 0)) x.no = NaN })
  const nolarHam = Array.isArray(g.nolar ?? g.numbers) ? (g.nolar ?? g.numbers).map(sayiAl) : null
  let ilk = sayiAl(g.ilk ?? g.from ?? g.start), son = sayiAl(g.son ?? g.to ?? g.end)
  const rng = /(\d+)\s*[-–]\s*(\d+)/.exec(String(g.questions_range ?? g.aralik ?? ''))
  if (rng) { ilk = +rng[1]; son = +rng[2] }

  if (tip === 'bosluk' || tip === 'kutu') {
    let satir: string[] = (g.satirlar ?? g.lines ?? g.notes ?? null) as any
    let metin = g.metin ?? g.text ?? g.summary ?? null
    if (!satir && !metin && mad.length) satir = mad.map((x: any) => /_{2,}|\{\d+\}|\[\d+\]/.test(x.m) ? x.m.replace(/_{2,}/, '{' + (x.no > 0 ? x.no : '?') + '}') : x.m + ' {' + (x.no > 0 ? x.no : '?') + '}')
    if (satir && !Array.isArray(satir)) satir = [String(satir)]
    satir = (satir || []).map(bosYer); if (metin != null) metin = bosYer(metin)
    /* soru işaretli boşluklar sırayla numaralanır */
    let say = 0, bas = !isNaN(ilk) ? ilk : sira.n
    const doldur = (t: string) => t.replace(/\{\?\}/g, () => '{' + (bas + say++) + '}')
    satir = satir.map(doldur); if (metin != null) metin = doldur(metin)
    if (tip === 'kutu') { gr.metin = metin != null ? metin : satir.join(' '); gr.kutu = secCoz(g.kutu ?? g.secenekler ?? g.options ?? g.words ?? g.box); gr.baslik = String(g.baslik ?? g.title ?? '') }
    else { gr.satirlar = satir.length ? satir : [String(metin ?? '')]; gr.sinir = Math.max(1, sayiAl(g.sinir ?? g.word_limit ?? 1) || 1); gr.bicim = g.bicim === 'ozet' || /summary/i.test(String(g.bicim ?? g.format ?? '')) ? 'ozet' : 'not'; gr.baslik = String(g.baslik ?? g.title ?? '') }
    const nos = yerNolar(tip === 'kutu' ? gr.metin : gr.satirlar.join(' '))
    if (nos.length) { ilk = Math.min(...nos); son = Math.max(...nos) }
    gr.ilk = ilk; gr.son = son
    gr._cevap = mad.filter((x: any) => x.no > 0 && x.cevap != null).map((x: any) => [x.no, x.cevap, x.kanit, x.aciklama])
    sira.n = (son > 0 ? son : sira.n) + 1
    return gr
  }
  if (tip === 'coklu') {
    const sayi = Math.max(2, sayiAl(g.sayi ?? g.count ?? g.choose ?? 2) || 2)
    let nolar = nolarHam && nolarHam.every((x: number) => x > 0) ? nolarHam : !isNaN(ilk) ? Array.from({ length: sayi }, (_, i) => ilk + i) : Array.from({ length: sayi }, (_, i) => sira.n + i)
    gr.nolar = nolar; gr.sayi = nolar.length; gr.soru = String(g.soru ?? g.question ?? mad[0]?.m ?? ''); gr.secenekler = secCoz(g.secenekler ?? g.options ?? g.choices ?? mad[0]?.sec)
    const c = g.cevap ?? g.answer ?? g.answers ?? mad[0]?.cevap
    if (c != null) gr._coklu = c
    sira.n = Math.max(...nolar) + 1
    return gr
  }
  /* madde tabanlı tipler */
  let bas = !isNaN(ilk) ? ilk : sira.n
  mad.forEach((x: any) => { if (!(x.no > 0)) x.no = bas++; else bas = x.no + 1 })
  if (mad.length) { ilk = mad[0].no; son = mad[mad.length - 1].no }
  gr.ilk = ilk; gr.son = son
  const roma = tip === 'baslik'
  if (tip === 'mcq') gr.maddeler = mad.map((x: any) => ({ no: x.no, soru: String(x.soru ?? x.m), secenekler: secCoz(x.sec ?? g.secenekler ?? g.options) }))
  else gr.maddeler = mad.map((x: any) => ({ no: x.no, m: x.m }))
  if (['eslestir', 'ozellik', 'sonek'].includes(tip)) { gr.secenekler = secCoz(g.secenekler ?? g.options ?? g.kutu ?? g.endings ?? g.box ?? g.list); gr.kutuBaslik = String(g.kutuBaslik ?? g.box_title ?? g.list_title ?? '') }
  if (tip === 'baslik') gr.basliklar = secCoz(g.basliklar ?? g.headings ?? g.secenekler ?? g.options, true)
  if (tip === 'paragraf') gr.harfler = Array.isArray(g.harfler) ? g.harfler.map((h: any) => String(h).toUpperCase()) : null
  gr._cevap = mad.filter((x: any) => x.cevap != null).map((x: any) => [x.no, x.cevap, x.kanit, x.aciklama])
  if (roma) gr._roma = true
  sira.n = (son > 0 ? son : sira.n) + 1
  return gr
}
/* soru grupları + cevap anahtarı; numaralar parçanın kendi 1..adet aralığına getirilir */
/* SATIR İÇİ BİÇİM (istemde istenen): model soru NUMARASI yazmaz; cevap her maddenin içinde, boşluk cevabı
   metinde [[cevap]]. Numaraları sistem sırayla verir: numara karışması, eksik/yinelenen numara, cevapsız soru
   olamaz. Model eski biçimle (numaralı, ayrı cevap anahtarı) yazarsa aşağıdaki eski yol çalışır. */
const satirIci = (g: any) => {
  if (!g || typeof g !== 'object') return false
  if (/\[\[[^\]]+\]\]/.test(JSON.stringify([g.satirlar ?? g.lines ?? g.notes ?? null, g.metin ?? g.text ?? g.summary ?? null]))) return true
  const mad = g.maddeler ?? g.items ?? g.questions ?? g.statements
  if (Array.isArray(mad) && mad.length && mad.every((x: any) => x && typeof x === 'object' && (x.cevap ?? x.answer) != null && (x.no ?? x.number) == null)) return true
  return tipCoz(g.tip ?? g.type) === 'coklu' && (g.cevap ?? g.answer ?? g.answers) != null && (g.nolar ?? g.numbers) == null
}
function siraliDuzelt(p: any, ham: any[]) {
  let no = 1
  p.cevap = {}; p.kanit = {}; p.aciklama = {}
  const not = (n: number, x: any) => { const k = x?.kanit ?? x?.evidence ?? x?.quote; if (k != null) p.kanit[n] = k; const a = x?.aciklama ?? x?.explanation; if (a != null) p.aciklama[n] = String(a) }
  p.gruplar = ham.map((g: any) => {
    const tip = tipCoz(g.tip ?? g.type ?? g.question_type)
    const gr: any = { tip, yonerge: String(g.yonerge ?? g.instructions ?? g.instruction ?? '') }
    if (tip === 'bosluk' || tip === 'kutu') {
      let satir = g.satirlar ?? g.lines ?? g.notes ?? null; const metin = g.metin ?? g.text ?? g.summary ?? null
      if (satir != null && !Array.isArray(satir)) satir = [String(satir)]
      const kl = g.kanitlar ?? g.evidence ?? g.answers_evidence ?? []
      let i = 0; const ilk = no
      const cevir = (t: unknown) => String(t ?? '').replace(/\[\[([^\]]+)\]\]/g, (_m: string, c: string) => {
        p.cevap[no] = c.split(/\s*\/\s*|\s+OR\s+/).map((x) => x.trim()).filter(Boolean)
        const kx = Array.isArray(kl) ? kl[i] : null; if (kx != null) not(no, typeof kx === 'string' ? { kanit: kx } : kx)
        i++; return '{' + (no++) + '}'
      })
      if (tip === 'kutu') { gr.metin = cevir(metin != null ? metin : (satir || []).join(' ')); gr.kutu = secCoz(g.kutu ?? g.secenekler ?? g.options ?? g.words ?? g.box); gr.baslik = String(g.baslik ?? g.title ?? '') }
      else { gr.satirlar = (satir || [metin ?? '']).map(cevir); gr.sinir = Math.max(1, sayiAl(g.sinir ?? g.word_limit ?? 1) || 1); gr.bicim = g.bicim === 'ozet' || /summary/i.test(String(g.bicim ?? g.format ?? '')) ? 'ozet' : 'not'; gr.baslik = String(g.baslik ?? g.title ?? '') }
      gr.ilk = ilk; gr.son = no - 1
      return gr
    }
    if (tip === 'coklu') {
      const sayi = Math.max(2, sayiAl(g.sayi ?? g.count ?? 2) || 2)
      gr.nolar = Array.from({ length: sayi }, () => no++); gr.sayi = sayi
      gr.soru = String(g.soru ?? g.question ?? ''); gr.secenekler = secCoz(g.secenekler ?? g.options ?? g.choices)
      const c = g.cevap ?? g.answer ?? g.answers
      gr.nolar.forEach((n: number) => { p.cevap[n] = c; not(n, g) })
      return gr
    }
    const madHam = g.maddeler ?? g.items ?? g.questions ?? g.statements ?? []
    const mad = (Array.isArray(madHam) ? madHam : []).map((x: any) => (typeof x === 'string' ? { m: x } : x || {}))
    gr.ilk = no
    gr.maddeler = mad.map((x: any) => {
      const n = no++; p.cevap[n] = x.cevap ?? x.answer ?? x.correct; not(n, x)
      const m = String(x.m ?? x.text ?? x.statement ?? x.question ?? x.item ?? x.prompt ?? x.soru ?? '')
      return tip === 'mcq' ? { no: n, soru: String(x.soru ?? x.question ?? x.stem ?? m), secenekler: secCoz(x.secenekler ?? x.options ?? x.choices ?? g.secenekler ?? g.options) } : { no: n, m }
    })
    gr.son = no - 1
    if (['eslestir', 'ozellik', 'sonek'].includes(tip)) { gr.secenekler = secCoz(g.secenekler ?? g.options ?? g.kutu ?? g.endings ?? g.box ?? g.list); gr.kutuBaslik = String(g.kutuBaslik ?? g.box_title ?? g.list_title ?? '') }
    if (tip === 'baslik') gr.basliklar = secCoz(g.basliklar ?? g.headings ?? g.secenekler ?? g.options, true)
    if (tip === 'paragraf') gr.harfler = Array.isArray(g.harfler) ? g.harfler.map((h: any) => String(h).toUpperCase()) : null
    return gr
  })
}
function sorulariDuzelt(p: any, adet: number, globalIlk: number, parSay: number) {
  const ham = p.gruplar ?? p.groups ?? p.question_groups ?? p.questions ?? []
  const liste = (Array.isArray(ham) ? ham : []).filter((g: any) => g && typeof g === 'object')
  if (liste.length && liste.every(satirIci)) siraliDuzelt(p, liste)
  else eskiDuzelt(p, liste, adet, globalIlk)
  cevapBicim(p, parSay)
}
function eskiDuzelt(p: any, ham: any[], adet: number, globalIlk: number) {
  const sira = { n: 1 }
  p.gruplar = ham.map((g: any) => grupDuzelt(g, sira))
  const harita = (o: any) => {
    const r: any = {}
    if (Array.isArray(o)) o.forEach((x: any, i: number) => { if (x && typeof x === 'object' && !Array.isArray(x)) r[sayiAl(x.no ?? x.number ?? x.q ?? i + 1)] = x.cevap ?? x.answer ?? x.value ?? x.kanit ?? x.evidence ?? x.aciklama ?? x.explanation; else r[i + 1] = x })
    else if (o && typeof o === 'object') Object.keys(o).forEach((k) => { if (!isNaN(sayiAl(k))) r[sayiAl(k)] = o[k] })
    return r
  }
  const anahtarDizi = Array.isArray(p.cevap ?? p.answers) ? (p.cevap ?? p.answers) : null
  p.cevap = harita(p.cevap ?? p.answers ?? p.answer_key ?? {})
  p.kanit = harita(p.kanit ?? p.evidence ?? {}); p.aciklama = harita(p.aciklama ?? p.explanations ?? p.explanation ?? {})
  if (anahtarDizi) anahtarDizi.forEach((x: any, i: number) => { if (x && typeof x === 'object') { const n = sayiAl(x.no ?? x.number ?? x.q ?? i + 1); if (x.kanit ?? x.evidence) p.kanit[n] = x.kanit ?? x.evidence; if (x.aciklama ?? x.explanation) p.aciklama[n] = x.aciklama ?? x.explanation } })
  for (const gr of p.gruplar) {
    for (const [n, c, k, a] of gr._cevap || []) { if (p.cevap[n] == null) p.cevap[n] = c; if (k != null && p.kanit[n] == null) p.kanit[n] = k; if (a != null && p.aciklama[n] == null) p.aciklama[n] = a }
    if (gr._coklu != null) for (const n of gr.nolar) if (p.cevap[n] == null) p.cevap[n] = gr._coklu
    delete gr._cevap; delete gr._coklu
  }
  /* sınavdaki genel numarayla yazılmışsa (ör. 21–30) yerel 1..adet'e kaydır */
  const hepsi: number[] = []
  for (const gr of p.gruplar) hepsi.push(...(gr.nolar || (gr.maddeler ? gr.maddeler.map((m: any) => m.no) : []) as number[]), ...(gr.ilk > 0 ? [gr.ilk] : []))
  const enk = hepsi.length ? Math.min(...hepsi) : 1
  if (enk > 1 && (enk === globalIlk || Math.max(...hepsi) - enk + 1 === adet)) numarala(p, 2 - enk)
}
/* cevapları tipe göre biçime getir (iki yol için ortak) */
function cevapBicim(p: any, parSay: number) {
  for (const gr of p.gruplar) {
    const nolar: number[] = gr.nolar || Array.from({ length: (gr.son - gr.ilk + 1) || 0 }, (_, i) => gr.ilk + i)
    if (gr.tip === 'coklu') {
      const set = new Set<string>()
      nolar.forEach((n) => { const c = p.cevap[n]; const l = c && typeof c === 'object' && !Array.isArray(c) ? c.set ?? c.answers ?? [] : Array.isArray(c) ? c : c != null ? String(c).split(/[,&/]|\band\b/) : []; (Array.isArray(l) ? l : [l]).forEach((x: any) => { const h = harfCoz(x, gr.secenekler); if (/^[A-Z]$/.test(h)) set.add(h) }) })
      const s = [...set].sort(); nolar.forEach((n) => { p.cevap[n] = { set: s, nolar: nolar.slice() } })
      continue
    }
    for (const n of nolar) {
      let c = p.cevap[n]; if (c == null) continue
      if (!Array.isArray(c)) c = typeof c === 'object' ? [c.metin ?? c.text ?? c.answer ?? ''] : String(c).split(/\s*\/\s*|\s+OR\s+/)
      c = c.map((x: any) => String(x ?? '').trim().replace(/^["'“]+|["'”]+$/g, '').replace(/[.;,]+$/, '')).filter(Boolean)
      if (gr.tip === 'tfng' || gr.tip === 'ynng') c = c.slice(0, 1).map((x: string) => { const u = x.toUpperCase().replace(/_/g, ' '); return /^(T|TRUE)$/.test(u) ? 'TRUE' : /^(F|FALSE)$/.test(u) ? 'FALSE' : /^(NG|NOT ?GIVEN)$/.test(u) ? 'NOT GIVEN' : /^(Y|YES)$/.test(u) ? 'YES' : /^(N|NO)$/.test(u) ? 'NO' : u })
      else if (gr.tip === 'mcq') { const m = (gr.maddeler || []).find((x: any) => x.no === n); c = c.slice(0, 1).map((x: string) => harfCoz(x, m ? m.secenekler : [])) }
      else if (gr.tip === 'baslik') c = c.slice(0, 1).map((x: string) => harfCoz(x, gr.basliklar, true))
      else if (gr.tip === 'paragraf') c = c.slice(0, 1).map((x: string) => harfCoz(x.replace(/^paragraph\s+/i, ''), (gr.harfler || []).map((h: string) => [h, h])))
      else if (gr.tip === 'kutu') c = c.slice(0, 1).map((x: string) => harfCoz(x, gr.kutu))
      else if (['eslestir', 'ozellik', 'sonek'].includes(gr.tip)) c = c.slice(0, 1).map((x: string) => harfCoz(x, gr.secenekler))
      p.cevap[n] = c
      if (p.aciklama[n] != null && typeof p.aciklama[n] !== 'string') p.aciklama[n] = String(p.aciklama[n])
    }
    if (gr.tip === 'paragraf' && !gr.harfler) gr.harfler = harfler(Math.max(parSay, 1))
    delete gr._roma
  }
}
/* kanıt: önce modelin alıntısı birebir; olmazsa parçaları; olmazsa cevabı içeren ya da alıntıyla en çok örtüşen cümle */
const cumleBol = (metin: string) => metin.split(/(?<=[.!?…])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 3)
const kacis = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function kanitBul(metin: string, k: unknown, cev: string[], soru: string): string | null {
  const adaylar = ([] as any[]).concat(k ?? []).map((x) => (x && typeof x === 'object' ? x.s ?? x.metin ?? x.text : x)).map((x) => String(x ?? '').trim().replace(/^["'“]+|["'”]+$/g, '')).filter(Boolean)
  for (const a of adaylar) {
    const b = bul(metin, a); if (b) return b
    for (const par of a.split(/\.{3}|…|["“”]|;\s/)) { if (par.trim().split(/\s+/).length >= 4) { const b2 = bul(metin, par.trim().replace(/[.,]$/, '')); if (b2) return b2 } }
  }
  const C = cumleBol(metin)
  for (const c of cev) {
    if (!c || /^(TRUE|FALSE|NOT GIVEN|YES|NO|[A-Z]|[ivx]{1,4})$/.test(c)) continue
    const re = new RegExp('(^|[^\\w])' + kacis(c) + '($|[^\\w])', 'i'), s = C.find((x) => re.test(x)); if (s) return s
  }
  const sozler = (t: string) => [...new Set(norm(t).split(/[^a-z0-9']+/).filter((w) => w.length > 3))]
  const ort = (hedef: string[], esik: number) => {
    if (hedef.length < 3) return null
    let iyi: string | null = null, en = 0
    for (const s of C) { const w = new Set(sozler(s)), pay = hedef.filter((x) => w.has(x)).length / hedef.length; if (pay > en) { en = pay; iyi = s } }
    return en >= esik ? iyi : null
  }
  return ort(sozler(adaylar.join(' ')), 0.6) || ort(sozler(soru), 0.5)
}

/* boşluk cevabı metinde mi: harf harf kodlanmış ad (H-E-N-D-R-Y) birleşik sayılır, 0–20 ve onluklar rakam/yazı eşleşir */
const SAYI_AD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
const ONLUK: Record<string, number> = { thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100 }
function cevapMetinde(metin: string, c: string): boolean {
  const m = metin.toLowerCase(), x = String(c).toLowerCase().trim()
  if (!x) return false
  if (m.includes(x)) return true
  const birlesik = m.replace(/\b(?:[a-z][-–.]\s?){2,}[a-z]\b/g, (k) => k.replace(/[-–.\s]/g, ''))
  if (birlesik.includes(x.replace(/[-–.\s]/g, '')) && x.length > 2) return true
  const sayi = /^\d+$/.test(x) ? Number(x) : SAYI_AD.indexOf(x) >= 0 ? SAYI_AD.indexOf(x) : ONLUK[x] ?? NaN
  if (isNaN(sayi)) return false
  const yazi = sayi <= 20 ? SAYI_AD[sayi] : Object.keys(ONLUK).find((k) => ONLUK[k] === sayi)
  return new RegExp('\\b(' + sayi + (yazi ? '|' + yazi : '') + ')\\b').test(m)
}
/* bir metin/bölüm için denetim (tools/ielts-veri.js ile aynı kurallar) */
function parcaDenetle(p: any, metin: string, ilk: number, son: number, izinli: string[], etiket: string): string[] {
  const h: string[] = [], nolar: number[] = []
  for (const gr of p.gruplar || []) {
    if (!izinli.includes(gr.tip)) { h.push(`${etiket}: izin verilmeyen soru tipi ${gr.tip}`); continue }
    const grNo: number[] = gr.nolar ? gr.nolar : Array.from({ length: (gr.son - gr.ilk + 1) || 0 }, (_, i) => gr.ilk + i)
    nolar.push(...grNo)
    const bos = (gr.satirlar ? gr.satirlar.join(' ') : gr.metin || '').match(/\{\d+\}/g) || []
    if ((gr.tip === 'bosluk' || gr.tip === 'kutu') && bos.length !== grNo.length) h.push(`${etiket}: boşluk sayısı tutmuyor (${gr.ilk})`)
    if (gr.maddeler && !['bosluk', 'kutu', 'coklu'].includes(gr.tip) && gr.maddeler.length !== grNo.length) h.push(`${etiket}: madde sayısı tutmuyor (${gr.ilk})`)
    for (const n of grNo) {
      const c = p.cevap[n]
      if (!c) { h.push(`${etiket}: ${n} cevapsız`); continue }
      if (!p.aciklama[n]) h.push(`${etiket}: ${n} açıklamasız`)
      const soru = gr.maddeler ? String(((gr.maddeler.find((x: any) => x.no === n) || {}) as any).m || ((gr.maddeler.find((x: any) => x.no === n) || {}) as any).soru || '') : (gr.satirlar || [gr.metin || '']).find((x: string) => x.includes('{' + n + '}')) || gr.soru || ''
      const bulunan = kanitBul(metin, p.kanit[n], Array.isArray(c) ? c : [], String(soru).replace(/\{\d+\}/g, ' '))
      if (!bulunan) h.push(`${etiket}: ${n} kanıtı metinde birebir yok`); else p.kanit[n] = { m: 0, s: bulunan }
      const ilkC = Array.isArray(c) ? String(c[0] ?? '') : ''
      if (gr.tip === 'tfng' && !TF.includes(ilkC)) h.push(`${etiket}: ${n} TRUE/FALSE/NOT GIVEN değil`)
      if (gr.tip === 'ynng' && !YN.includes(ilkC)) h.push(`${etiket}: ${n} YES/NO/NOT GIVEN değil`)
      if (['eslestir', 'ozellik', 'sonek'].includes(gr.tip) && (gr.secenekler || []).length < 3) { if (n === grNo[0]) h.push(`${etiket}: ${gr.ilk}–${gr.son} seçenek kutusu eksik`) }
      if ((gr.tip === 'bosluk' || gr.tip === 'kisa') && Array.isArray(c)) {
        if (c.some((x: string) => kelime(x) > (gr.sinir || 1))) h.push(`${etiket}: ${n} kelime sınırını aşıyor`)
        if (!c.some((x: string) => cevapMetinde(metin, x))) {
          /* tekil/çoğul farkı: metindeki biçim kabul edilen cevaplara eklenir (puanlama ikisini de sayar) */
          const es = c.flatMap((x: string) => [x + 's', x + 'es', x.replace(/(es|s)$/i, ''), x.replace(/s$/i, '')]).find((v: string) => v.length > 2 && cevapMetinde(metin, v))
          if (es) c.unshift(es); else h.push(`${etiket}: ${n} cevabı metinde geçmiyor`)
        }
      }
      if (gr.tip === 'mcq') { const m = (gr.maddeler || []).find((x: any) => x.no === n); if (!m || !(m.secenekler || []).some((s: any) => s[0] === ilkC)) h.push(`${etiket}: ${n} seçeneği yok`) }
      if (gr.tip === 'paragraf' && !(gr.harfler || []).includes(ilkC)) h.push(`${etiket}: ${n} paragraf harfi yok`)
      if (gr.tip === 'baslik' && !(gr.basliklar || []).some((b: any) => b[0] === ilkC)) h.push(`${etiket}: ${n} başlık yok`)
      if (['eslestir', 'ozellik', 'sonek'].includes(gr.tip) && !(gr.secenekler || []).some((b: any) => b[0] === ilkC)) h.push(`${etiket}: ${n} seçenek harfi yok`)
      if (gr.tip === 'kutu' && !(gr.kutu || []).some((s: any) => s[0] === ilkC)) h.push(`${etiket}: ${n} kutudaki harflerden biri değil`)
      if ((gr.tip === 'tfng' || gr.tip === 'ynng') && gr.maddeler) { const mad = gr.maddeler.find((x: any) => x.no === n); if (mad && kelime(mad.m) >= 7 && norm(metin).includes(norm(mad.m))) h.push(`${etiket}: ${n} ifadesi metinden aynen alınmış (yeniden ifade edilmeli)`) }
      if (gr.tip === 'coklu') { const set = c && c.set; if (!Array.isArray(set) || set.length !== gr.sayi || set.some((x: string) => !(gr.secenekler || []).some((s: any) => s[0] === x))) h.push(`${etiket}: ${n} çoklu seçim anahtarı bozuk`) }
    }
  }
  /* TRUE/FALSE/NOT GIVEN ve YES/NO/NOT GIVEN takımında üç cevap da en az bir kez (stil profili) */
  for (const gr of p.gruplar || []) {
    if ((gr.tip !== 'tfng' && gr.tip !== 'ynng') || !gr.maddeler || gr.maddeler.length < 5) continue
    const gelen = new Set(gr.maddeler.map((m: any) => String((p.cevap[m.no] || [])[0] || '')))
    const ucu = gr.tip === 'tfng' ? TF : YN
    if (ucu.some((x) => !gelen.has(x))) h.push(`${etiket}: ${gr.ilk}–${gr.son} takımında ${ucu.join('/')} cevaplarının hepsi yok`)
  }
  /* çoklu seçim anahtarı oynatıcının biçimine: { set, nolar } */
  for (const gr of p.gruplar || []) if (gr.tip === 'coklu' && gr.nolar) for (const n of gr.nolar) { const c = p.cevap[n]; if (c && Array.isArray(c.set)) p.cevap[n] = { set: c.set, nolar: gr.nolar.slice() } }
  const beklenen = Array.from({ length: son - ilk + 1 }, (_, i) => ilk + i)
  if (nolar.join() !== beklenen.join()) {
    const ardisik = nolar.every((x, i) => x === ilk + i)
    h.push(ardisik ? `${etiket}: ${nolar.length} soru yazıldı, tam ${son - ilk + 1} olmalı (gruplardaki madde/boşluk sayılarını istenen sayılara getir)` : `${etiket}: sorular ${ilk}–${son} sırasıyla olmalı (gelen: ${nolar.join(',')})`)
  }
  return h
}

/* ---------------- KAYNAK (kamu malı) ----------------
   Yönetici bir adres verirse metin o sayfadaki GERÇEK BİLGİLERDEN, kendi cümleleriyle yazılır.
   Yalnız ABD federal kurumları (eserleri kamu malı; 17 U.S.C. §105). Sayfadaki görsel/alıntı
   telifli olabilir: yalnız düz metin alınır, cümle kopyalanmaz (kopyaKontrol: 8 kelimelik ortak dizi = hata). */
const KAYNAK_ALAN = ['nasa.gov', 'noaa.gov', 'weather.gov', 'usgs.gov', 'nps.gov', 'nih.gov', 'cdc.gov', 'epa.gov', 'energy.gov', 'fws.gov', 'usda.gov', 'fs.usda.gov']
const KAYNAK_MIN = 1200, KAYNAK_MAX = 12000, KOPYA_N = 8
function kaynakIzin(url: string): URL | null {
  try {
    const u = new URL(String(url || '').trim())
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return null
    const h = u.hostname.toLowerCase()
    return KAYNAK_ALAN.some((a) => h === a || h.endsWith('.' + a)) ? u : null
  } catch (_e) { return null }
}
function htmlMetin(html: string): { baslik: string, metin: string } {
  const t = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)
  const temiz = html.replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|figure|figcaption)\b[\s\S]*?<\/\1>/gi, ' ')
  const ent = (x: string) => x.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&ldquo;|&rdquo;/g, '"').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_m, d) => String.fromCharCode(+d))
  const par: string[] = []
  const re = /<(p|li|h2|h3)\b[^>]*>([\s\S]*?)<\/\1>/gi; let m
  while ((m = re.exec(temiz))) { const x = ent(m[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(); if (x.split(' ').length >= 6) par.push(x) }
  return { baslik: t ? ent(t[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim().slice(0, 160) : '', metin: par.join('\n').slice(0, KAYNAK_MAX) }
}
async function kaynakGetir(url: string): Promise<{ url: string, baslik: string, metin: string } | { hata: string }> {
  const u = kaynakIzin(url)
  if (!u) return { hata: 'kaynak adresi izinli değil (yalnız https ve ' + KAYNAK_ALAN.slice(0, 6).join(', ') + '… gibi kamu malı siteler)' }
  try {
    const r = await fetch(u.href, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'AcadexIELTS/1.0 (+https://acadex.com.tr)', Accept: 'text/html' } })
    if (!r.ok) return { hata: 'kaynak açılamadı (HTTP ' + r.status + ')' }
    if (!kaynakIzin(r.url || u.href)) return { hata: 'kaynak izinli olmayan bir siteye yönlendirdi' }
    if (!/text\/html/i.test(r.headers.get('content-type') || '')) return { hata: 'kaynak bir HTML sayfası değil' }
    const html = (await r.text()).slice(0, 2_000_000)
    const x = htmlMetin(html)
    if (x.metin.length < KAYNAK_MIN) return { hata: 'kaynakta yeterli metin yok (' + x.metin.length + ' harf)' }
    return { url: u.href, baslik: x.baslik, metin: x.metin }
  } catch (_e) { return { hata: 'kaynak okunamadı (zaman aşımı ya da ağ)' } }
}
/* kaynakla üretilen metinde KOPYA_N kelimelik ortak dizi aranır; varsa ilk örnek döner */
function kopyaKontrol(kaynak: string, yazi: string): string | null {
  const k = (t: string) => String(t).toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean)
  const a = k(kaynak), b = k(yazi); if (a.length < KOPYA_N || b.length < KOPYA_N) return null
  const set = new Set<string>(); for (let i = 0; i + KOPYA_N <= a.length; i++) set.add(a.slice(i, i + KOPYA_N).join(' '))
  for (let i = 0; i + KOPYA_N <= b.length; i++) { const g = b.slice(i, i + KOPYA_N).join(' '); if (set.has(g)) return g }
  return null
}
const kaynakIstem = (kay: any) => kay ? `
SOURCE NOTES (public-domain page "${kay.baslik}"). Use ONLY these facts as the factual basis (you may add common general knowledge). Write everything in your OWN words and structure: never copy a sentence or any run of ${KOPYA_N} or more consecutive words from the source. Do not mention the source or the website in the text.
<<<SOURCE
${kay.metin}
SOURCE>>>` : ''

/* STİL PROFİLİ: supabase/ielts/stil-profili.json ile BİREBİR aynı (test denetler). Kitaplardan yalnız yapı ölçüldü. */
const STIL: any = {"kaynak": "Cambridge IELTS 19 Academic (4 deneme) ve Writing Task 1 / Speaking Part 2 kitaplarının YAPISAL ölçümü, 14.12.2026. Metin, soru, cevap alınmadı; yalnız sayılar ve kendi sözcüklerimizle kurallar.", "reading": {"uzunluk": {"1": [750, 900], "2": [800, 960], "3": [820, 960]}, "desen": {"1": [[["tfng", 7], ["not", 6]], [["not", 7], ["tfng", 6]], [["tfng", 6], ["not", 7]]], "2": [[["paragraf", 6], ["coklu", 2], ["coklu", 2], ["ozet", 3]], [["paragraf", 5], ["cumle", 4], ["coklu", 2], ["coklu", 2]], [["paragraf", 4], ["cumle", 5], ["ozellik", 4]], [["paragraf", 4], ["ozellik", 6], ["ozet", 3]], [["baslik", 6], ["ozellik", 4], ["ozet", 3]]], "3": [[["mcq", 4], ["kutu", 6], ["ynng", 4]], [["ozet", 6], ["ynng", 5], ["mcq", 3]], [["mcq", 4], ["sonek", 4], ["ynng", 6]], [["mcq", 4], ["ozet", 5], ["ynng", 5]]]}, "kural": ["Passage 3 is argumentative: the writer has clear opinions, so YES/NO/NOT GIVEN tests the writer's claims.", "In every TRUE/FALSE/NOT GIVEN or YES/NO/NOT GIVEN set, each of the three answers appears at least once; NOT GIVEN is roughly one third.", "Question wording paraphrases the passage (synonyms, changed word order); only names, numbers and technical terms are repeated.", "MCQ distractors are mentioned in the passage but do not answer the question.", "Gap answers keep the passage's exact form (plural, spelling); most gaps are concrete nouns."]}, "listening": {"uzunluk": {"1": [600, 730], "2": [640, 700], "3": [700, 900], "4": [650, 790]}, "desen": {"1": [[["not", 10]], [["not", 6], ["not", 4]]], "2": [[["mcq", 6], ["coklu", 2], ["coklu", 2]], [["eslestir", 6], ["coklu", 2], ["coklu", 2]], [["coklu", 2], ["coklu", 2], ["eslestir", 6]], [["mcq", 5], ["eslestir", 5]]], "3": [[["coklu", 2], ["coklu", 2], ["eslestir", 6]], [["mcq", 4], ["kutu", 4], ["mcq", 2]], [["mcq", 5], ["kutu", 5]], [["mcq", 5], ["eslestir", 5]]], "4": [[["not", 10]]]}, "sinir": {"1": 1, "4": 1}, "kural": ["Part 1 gaps allow ONE WORD AND/OR A NUMBER; Part 4 gaps are ONE WORD ONLY.", "Answers come in question order; distractors are mentioned first and then rejected or corrected.", "Part 3 speakers disagree or change their minds before agreeing."]}, "task1": {"agirlik": {"cizgi": 30, "sutun": 22, "tablo": 18, "surec": 18, "pasta": 12}}, "speaking": {"kategori": {"kisi": 21, "nesne": 20, "olay": 18, "etkinlik": 10, "yer": 10, "diger": 21}}}
const rastgele = <T>(l: T[]): T => l[Math.floor(Math.random() * l.length)]
const agirlikli = (o: Record<string, number>): string => { const t = Object.values(o).reduce((a, b) => a + b, 0); let r = Math.random() * t; for (const k of Object.keys(o)) { r -= o[k]; if (r < 0) return k } return Object.keys(o)[0] }
/* desen (ör. [["tfng",7],["not",6]]) → istem tarifi + izinli tipler; numaralar yerel (1'den) */
const TEMEL: Record<string, string> = { not: 'bosluk', cumle: 'bosluk', ozet: 'bosluk' }
function desenKur(desen: [string, number][], bolum: 'reading' | 'listening', n: number) {
  let adet = 0
  const sinirYaz = bolum === 'listening' && n === 1 ? 'Write ONE WORD AND/OR A NUMBER for each answer.' : bolum === 'listening' ? 'Write ONE WORD ONLY for each answer.' : 'Choose ONE WORD ONLY from the passage for each answer.'
  const satir = desen.map(([t, k], i) => {
    adet += k
    const sec = bolum === 'listening' ? 'A, B or C' : 'A, B, C or D'
    const d: Record<string, string> = {
      tfng: `"tfng" with exactly ${k} statements`, ynng: `"ynng" with exactly ${k} statements about the writer's claims`,
      not: `"bosluk" bicim "not": notes with a title and exactly ${k} [[gaps]], sinir 1, yonerge "Complete the notes below. ${sinirYaz}"`,
      cumle: `"bosluk" bicim "not": exactly ${k} separate sentences, one [[gap]] each, sinir 1, yonerge "Complete the sentences below. ${sinirYaz}"`,
      ozet: `"bosluk" bicim "ozet": one summary paragraph with exactly ${k} [[gaps]], sinir 1, yonerge "Complete the summary below. ${sinirYaz}"`,
      kutu: `"kutu": a ${bolum === 'listening' ? 'flow-chart/summary' : 'summary'} with exactly ${k} [[letter]] gaps and a "kutu" list of ${k + 3} words/phrases A-${String.fromCharCode(64 + k + 3)}`,
      paragraf: `"paragraf" with exactly ${k} items: which lettered paragraph contains the information`,
      baslik: `"baslik" with exactly ${k} paragraphs (Paragraph A…) and ${k + 2} headings in roman numerals`,
      ozellik: `"ozellik" with exactly ${k} statements matched to 3-5 named people/groups A-E`,
      sonek: `"sonek" with exactly ${k} sentence beginnings and ${k + 3} endings A-${String.fromCharCode(64 + k + 3)}`,
      mcq: `"mcq" with exactly ${k} questions, options ${sec}`,
      coklu: `"coklu": ONE question with "sayi":2 (counts as 2), five options A-E, "cevap":["X","Y"]`,
      eslestir: `"eslestir" with exactly ${k} items matched to a box of ${Math.min(k + 2, 8)} options A-${String.fromCharCode(64 + Math.min(k + 2, 8))}`
    }
    return `Group ${i + 1}: ${d[t] || t}`
  })
  const tipler = [...new Set(desen.map(([t]) => TEMEL[t] || t))]
  return { tarif: satir.join('\n'), tipler, adet, harfli: desen.some(([t]) => t === 'paragraf' || t === 'baslik') }
}

/* ---------------- READING ---------------- */
const R_PLAN = [{ ilk: 1, son: 13 }, { ilk: 14, son: 26 }, { ilk: 27, son: 40 }]
const ORNEK_GRUP = `QUESTION FORMAT. Do NOT number the questions: the system numbers them in order. Put every answer INSIDE its question as below.
"kanit" = an exact quotation (6-20 words) copied word for word from the text that proves the answer. "aciklama" = Türkçe, 1-2 short sentences.
{"tip":"tfng","yonerge":"Do the following statements agree with the information given in the passage? Write TRUE, FALSE or NOT GIVEN.","maddeler":[{"m":"paraphrased statement","cevap":"TRUE","kanit":"...","aciklama":"..."}]}
{"tip":"ynng", same as tfng, "cevap":"YES"|"NO"|"NOT GIVEN"}
{"tip":"bosluk","bicim":"not","sinir":1,"yonerge":"Complete the notes below. Choose ONE WORD ONLY from the passage for each answer.","baslik":"notes title","satirlar":["a note line where the answer sits in double brackets: early glass was coloured with [[copper]]","..."],"kanitlar":[{"kanit":"...","aciklama":"..."}]}
   - one [[answer]] per gap, one "kanitlar" entry per gap in the same order; the answer is copied EXACTLY from the text (same spelling and number), at most "sinir" words
   - bicim "ozet" = one summary paragraph in satirlar[0]; sentence completion = bicim "not" with one sentence per line
{"tip":"kisa","sinir":2,"yonerge":"Answer the questions below. Choose NO MORE THAN TWO WORDS from the passage for each answer.","maddeler":[{"m":"question?","cevap":"exact words from the text","kanit":"...","aciklama":"..."}]}
{"tip":"mcq","yonerge":"Choose the correct letter, A, B, C or D.","maddeler":[{"soru":"question stem","secenekler":[["A","..."],["B","..."],["C","..."],["D","..."]],"cevap":"B","kanit":"...","aciklama":"..."}]}
{"tip":"coklu","sayi":2,"yonerge":"Choose TWO letters, A-E.","soru":"Which TWO ...?","secenekler":[["A","..."],["B","..."],["C","..."],["D","..."],["E","..."]],"cevap":["B","D"],"kanit":"...","aciklama":"..."}   (counts as 2 questions)
{"tip":"paragraf","yonerge":"Which paragraph contains the following information?","maddeler":[{"m":"a description of ...","cevap":"C","kanit":"...","aciklama":"..."}]}
{"tip":"baslik","yonerge":"Choose the correct heading for each paragraph from the list of headings below.","basliklar":[["i","heading"],["ii","..."]],"maddeler":[{"m":"Paragraph A","cevap":"iv","kanit":"...","aciklama":"..."}]}
{"tip":"ozellik","yonerge":"Match each statement with the correct person, A-E.","kutuBaslik":"List of people","secenekler":[["A","..."]],"maddeler":[{"m":"statement","cevap":"C","kanit":"...","aciklama":"..."}]}
{"tip":"sonek","yonerge":"Complete each sentence with the correct ending, A-H, below.","kutuBaslik":"List of endings","secenekler":[["A","ending."]],"maddeler":[{"m":"sentence beginning","cevap":"F","kanit":"...","aciklama":"..."}]}
{"tip":"eslestir","yonerge":"...","kutuBaslik":"...","secenekler":[["A","..."]],"maddeler":[{"m":"item","cevap":"B","kanit":"...","aciklama":"..."}]}
{"tip":"kutu","yonerge":"Complete the summary using the list of words, A-H, below.","baslik":"title","metin":"summary text with the LETTER of the correct word in double brackets: storms lose [[C]] over wetlands ...","kutu":[["A","word"],["B","..."]],"kanitlar":[{"kanit":"...","aciklama":"..."}]}`

const IZIN = { reading: ['tfng', 'ynng', 'bosluk', 'kisa', 'mcq', 'coklu', 'paragraf', 'baslik', 'ozellik', 'sonek', 'eslestir', 'kutu'], listening: ['mcq', 'coklu', 'eslestir', 'bosluk', 'kutu', 'kisa'] }
async function readingParca(n: number, konu: string, kacin: string[], kay: any = null) {
  const pl = R_PLAN[n - 1], dz = desenKur(rastgele(STIL.reading.desen[n]), 'reading', n), adet = dz.adet, uz = STIL.reading.uzunluk[n]
  if (adet !== pl.son - pl.ilk + 1) return { hata: 'desen soru sayısı tutmuyor' }
  const istem = `Write IELTS Academic Reading Passage ${n} of 3 (difficulty rises from passage 1 to 3).
Topic: ${kay ? 'the subject of the SOURCE NOTES below' : konu || 'choose an interesting academic topic (science, history, society, environment, technology, psychology)'}. Avoid these topics already used: ${kacin.join('; ') || 'none'}.
LENGTH: ${uz[0]}-${uz[1]} words — write 7 paragraphs of about ${Math.round((uz[0] + uz[1]) / 14)} words each. A short passage is rejected.${dz.harfli ? ' Paragraphs are lettered A, B, C… in order (do not write the letters inside the text).' : ''}
Questions: exactly ${adet} in total, in these groups and this order:
${dz.tarif}
Style rules: ${STIL.reading.kural.join(' ')}
${ORNEK_GRUP}
Return: {"baslik":"title","alt":"optional subtitle","paragraflar":["paragraph text", ...],"gruplar":[...]}
Every gap answer appears word for word in the passage; every "kanit" is an exact quotation.${kaynakIstem(kay)}`
  /* yerel numarayla düzelt + denetle (onarım isteği bu hataları görür) */
  const isle = (p: any) => {
    let par = p.paragraflar ?? p.paragraphs ?? p.passage ?? p.metin ?? p.text
    if (typeof par === 'string') par = par.split(/\n\s*\n|\n/)
    par = (Array.isArray(par) ? par : []).map((x: any) => String(typeof x === 'object' && x ? x.metin ?? x.text ?? '' : x ?? '').trim()).filter((x: string) => x.split(/\s+/).length > 3)
    /* "A. …" etiketleri: harfli düzende ya da bütün paragraflar sırayla etiketliyse silinir */
    const etk = (x: string, i: number) => new RegExp('^\\(?' + String.fromCharCode(65 + i) + '[.):]\\s+')
    if (dz.harfli || par.every((x: string, i: number) => etk(x, i).test(x))) par = par.map((x: string, i: number) => x.replace(etk(x, i), ''))
    p.paragraflar = par
    if (par.length < 4) return { hatalar: ['Passage ' + n + ': metin paragrafları eksik'] }
    sorulariDuzelt(p, adet, pl.ilk, par.length)
    const metin = par.join('\n')
    const hatalar = parcaDenetle(p, metin, 1, adet, IZIN.reading, 'Passage ' + n)
    const kel = kelime(metin); if (kel < uz[0] - 200) hatalar.push('Passage ' + n + ': metin kısa (' + kel + ' kelime): ' + uz[0] + '-' + uz[1] + ' kelime yaz')
    const kop = kay ? kopyaKontrol(kay.metin, metin) : null
    if (kop) hatalar.push('Passage ' + n + ': kaynaktan ' + KOPYA_N + '+ kelime birebir alınmış ("' + kop + '")')
    return { hatalar, p, metin }
  }
  const r = await uretDenetle(istem, 7000, isle, true)
  if (r.hata) return r
  if (!r.p) return { hata: r.hatalar[0] || 'biçim bozuk', model: r.model }
  const p = r.p
  numarala(p, pl.ilk)
  const hatalar = parcaDenetle(p, r.metin, pl.ilk, pl.son, IZIN.reading, 'Passage ' + n).concat(r.hatalar.filter((x: string) => /metin kısa|kaynaktan/.test(x)))
  Object.values(p.kanit).forEach((k: any) => { if (k && typeof k === 'object') k.m = n })
  return { model: r.model, hatalar, metin: { no: n, baslik: String(p.baslik || p.title || 'Passage ' + n), alt: p.alt ? String(p.alt) : '', sure: 20, harfli: dz.harfli || p.gruplar.some((g: any) => g.tip === 'paragraf' || g.tip === 'baslik'), paragraflar: p.paragraflar, ilk: pl.ilk, son: pl.son, gruplar: p.gruplar, ...(kay ? { kaynak: { url: kay.url, baslik: kay.baslik } } : {}) }, cevap: p.cevap, kanit: p.kanit, aciklama: p.aciklama }
}

/* ---------------- LISTENING ---------------- */
const ROLLER: Record<string, any> = {
  anlatici: { ad: 'Anlatıcı', cins: 'e', aksan: 'en-GB', perde: .95, hiz: .95, kokoro: 'bm_george' },
  kadin: { ad: 'Woman', cins: 'k', aksan: 'en-GB', perde: 1.1, hiz: 1, kokoro: 'bf_emma' },
  erkek: { ad: 'Man', cins: 'e', aksan: 'en-GB', perde: .9, hiz: 1, kokoro: 'bm_lewis' },
  rehber: { ad: 'Speaker', cins: 'k', aksan: 'en-GB', perde: 1.05, hiz: 1, kokoro: 'bf_lily' },
  ogr1: { ad: 'Student 1', cins: 'k', aksan: 'en-US', perde: 1.15, hiz: 1.02, kokoro: 'af_heart' },
  ogr2: { ad: 'Student 2', cins: 'e', aksan: 'en-US', perde: .88, hiz: 1, kokoro: 'am_michael' },
  hoca: { ad: 'Lecturer', cins: 'e', aksan: 'en-GB', perde: 1, hiz: .95, kokoro: 'bm_daniel' }
}
const L_PLAN = [
  { ilk: 1, son: 10, roller: ['kadin', 'erkek'], tarif: 'Part 1: a phone call between kadin (staff) and erkek (customer) arranging something everyday (booking, membership, enquiry). Include IELTS traps: a corrected detail ("Sunday… actually Saturday"), a name spelled letter by letter, a number/price trap.', anlatim: 'a conversation about an everyday arrangement' },
  { ilk: 11, son: 20, roller: ['rehber'], tarif: 'Part 2: a monologue by rehber (guide/presenter) about a local place, event or service.', anlatim: 'a talk about a local place or event' },
  { ilk: 21, son: 30, roller: ['ogr1', 'ogr2'], tarif: 'Part 3: two students (ogr1, ogr2) discussing an academic project or assignment, changing their minds at least twice.', anlatim: 'two students discussing a project' },
  { ilk: 31, son: 40, roller: ['hoca'], tarif: 'Part 4: an academic lecture by hoca on a specific topic with accurate, widely known facts.', anlatim: 'a lecture' }
]
async function listeningParca(n: number, konu: string, kacin: string[], kay: any = null) {
  const pl = L_PLAN[n - 1], dz = desenKur(rastgele(STIL.listening.desen[n]), 'listening', n), uz = STIL.listening.uzunluk[n], adet = pl.son - pl.ilk + 1
  if (dz.adet !== adet) return { hata: 'desen soru sayısı tutmuyor' }
  const istem = `Write IELTS Listening Part ${n} of 4 as a script with questions.
Topic: ${kay ? 'based on the SOURCE NOTES below, fitting ' + pl.anlatim : konu || 'your choice, fitting ' + pl.anlatim}. Avoid: ${kacin.join('; ') || 'none'}.
${pl.tarif}
Questions in these groups and this order:
${dz.tarif}
Style rules: ${STIL.listening.kural.join(' ')}
Script: ${uz[0]}-${uz[1]} words as "satirlar":[{"k":"<role>","t":"spoken line as shown in the transcript","s":"OPTIONAL spoken form when t contains codes/letters/symbols, e.g. t \\"BS4 7QJ\\" s \\"B. S. four, seven. Q. J.\\""}]. Allowed roles: ${pl.roller.join(', ')}. Answers come in the same order as the questions.
Exactly ${adet} questions in total. Answers are heard in question order.
${ORNEK_GRUP}
Return: {"baslik":"title","satirlar":[...],"gruplar":[...]} ("kanit" = exact words from one script line "t").${kaynakIstem(kay)}`
  const isle = (p: any) => {
    /* senaryo: rol adları izinli rollere eşlenir (bilinmeyen konuşmacılar sırayla), anlatıcı satırları atılır (sunucu ekler) */
    let ham = p.satirlar ?? p.script ?? p.lines ?? p.transcript ?? p.dialogue ?? []
    if (typeof ham === 'string') ham = ham.split(/\n+/)
    const es: Record<string, string> = {}
    const satir = (Array.isArray(ham) ? ham : []).map((x: any) => {
      if (typeof x === 'string') { const m = /^\s*([A-Za-z][\w .'-]{0,30}):\s*(.+)$/.exec(x); return m ? { k: m[1], t: m[2] } : { k: '', t: x } }
      return { k: String(x?.k ?? x?.role ?? x?.speaker ?? x?.rol ?? ''), t: String(x?.t ?? x?.text ?? x?.line ?? x?.metin ?? ''), s: x?.s ?? x?.spoken }
    }).filter((x: any) => x.t.trim() && !/^(anlatici|narrator|announcer)$/i.test(x.k.trim())).map((x: any) => {
      let k = x.k.trim(); const kk = k.toLowerCase()
      if (!pl.roller.includes(kk)) { if (!es[kk]) { const bos = pl.roller.filter((r) => !Object.values(es).includes(r)); es[kk] = pl.roller.length === 1 ? pl.roller[0] : bos[0] || pl.roller[Object.keys(es).length % pl.roller.length] } k = es[kk] } else k = kk
      return x.s ? { k, t: x.t.trim(), s: String(x.s) } : { k, t: x.t.trim() }
    })
    p.satirlar = satir
    if (satir.length < 6) return { hatalar: ['Part ' + n + ': senaryo eksik (' + satir.length + ' satır)'] }
    sorulariDuzelt(p, adet, pl.ilk, 0)
    const metin = satir.map((x: any) => x.t).join('\n')
    const hatalar = parcaDenetle(p, metin, 1, adet, IZIN.listening, 'Part ' + n)
    const kel = kelime(metin); if (kel < uz[0] - 200) hatalar.push('Part ' + n + ': senaryo kısa (' + kel + ' kelime, en az ' + uz[0] + ')')
    const kop = kay ? kopyaKontrol(kay.metin, metin) : null
    if (kop) hatalar.push('Part ' + n + ': kaynaktan ' + KOPYA_N + '+ kelime birebir alınmış ("' + kop + '")')
    return { hatalar, p, metin }
  }
  const r = await uretDenetle(istem, 7000, isle, true)
  if (r.hata) return r
  if (!r.p) return { hata: r.hatalar[0] || 'biçim bozuk', model: r.model }
  const p = r.p
  numarala(p, pl.ilk)
  const hatalar = parcaDenetle(p, r.metin, pl.ilk, pl.son, IZIN.listening, 'Part ' + n).concat(r.hatalar.filter((x: string) => /senaryo kısa|kaynaktan/.test(x)))
  Object.values(p.kanit).forEach((k: any) => { if (k && typeof k === 'object') k.m = n })
  const giris = { k: 'anlatici', t: `Part ${n}. You will hear ${pl.anlatim}. First, you have some time to look at questions ${pl.ilk} to ${pl.son}.` }
  const senaryo = [giris, { bekle: n === 4 ? 30 : 25, n: `Questions ${pl.ilk}–${pl.son}` }, { k: 'anlatici', t: `Now listen carefully and answer questions ${pl.ilk} to ${pl.son}.` },
    ...p.satirlar,
    n === 4 ? { k: 'anlatici', t: 'That is the end of Part 4. You now have two minutes to check your answers.' } : { k: 'anlatici', t: `That is the end of Part ${n}.` }]
  if (n < 4) senaryo.push({ bekle: 15, n: `Part ${n} cevaplarını gözden geçir` } as any)
  return { model: r.model, hatalar, metin: { no: n, baslik: String(p.baslik || p.title || 'Part ' + n), ilk: pl.ilk, son: pl.son, senaryo, gruplar: p.gruplar, ...(kay ? { kaynak: { url: kay.url, baslik: kay.baslik } } : {}) }, cevap: p.cevap, kanit: p.kanit, aciklama: p.aciklama }
}

/* ---------------- TASK 1 / TASK 2 / SPEAKING ---------------- */
/* Task 1/2 modeli: dizi içinde dizi {c, v|r}; model düz metin ya da başka anahtarla yazdıysa çevrilir */
const cumleAyir = (t: string) => String(t).split(/(?<=[.!?])\s+(?=[A-Z"“])/).map((s) => s.trim()).filter(Boolean)
function paragrafCoz(m: any, rol: boolean): any[][] {
  if (typeof m === 'string') m = m.split(/\n\s*\n|\n/).filter((x: string) => x.trim())
  if (!Array.isArray(m)) m = m && typeof m === 'object' ? Object.values(m) : []
  return m.map((p: any) => {
    if (typeof p === 'string') return cumleAyir(p).map((c) => (rol ? { c, r: '' } : { c, v: null }))
    if (p && !Array.isArray(p) && typeof p === 'object') p = p.cumleler ?? p.sentences ?? [p]
    return (Array.isArray(p) ? p : []).map((x: any) => {
      if (typeof x === 'string') return rol ? { c: x, r: '' } : { c: x, v: null }
      const c = String(x?.c ?? x?.text ?? x?.sentence ?? x?.cumle ?? '')
      return rol ? { c, r: String(x?.r ?? x?.role ?? x?.rol ?? '') } : { c, v: x?.v ?? x?.ref ?? null }
    }).filter((x: any) => x.c.trim())
  }).filter((p: any[]) => p.length)
}
const ROL_ES: Record<string, string> = { introduction: 'giris', intro: 'giris', background: 'giris', thesis: 'tez', position: 'tez', topic: 'konu', topic_sentence: 'konu', explanation: 'aciklama', support: 'aciklama', development: 'aciklama', example: 'ornek', counter: 'karsi', counterargument: 'karsi', concession: 'karsi', conclusion: 'sonuc', summary: 'sonuc' }
/* rolü olmayan cümleye konumundan rol verilir: girişin sonu tez, gövdenin başı konu, "For example" örnek, son paragraf sonuç */
function rolVer(model: any[][]) {
  model.forEach((p, pi) => p.forEach((x: any, ci: number) => {
    const k = String(x.r || '').toLowerCase().replace(/[\s-]+/g, '_'); x.r = ROL_ES[k] || k
    if (['giris', 'tez', 'konu', 'aciklama', 'ornek', 'karsi', 'sonuc'].includes(x.r)) return
    if (pi === 0) x.r = ci === p.length - 1 ? 'tez' : 'giris'
    else if (pi === model.length - 1) x.r = 'sonuc'
    else if (ci === 0) x.r = 'konu'
    else if (/^(for (example|instance)|to illustrate|a (good|clear) example)/i.test(x.c)) x.r = 'ornek'
    else if (/^(however|admittedly|although|while it is true|it is true that|some (people )?argue)/i.test(x.c)) x.r = 'karsi'
    else x.r = 'aciklama'
  }))
}
const KISALTMA: [RegExp, string][] = [[/\bcan't\b/gi, 'cannot'], [/\bwon't\b/gi, 'will not'], [/\bshan't\b/gi, 'shall not'], [/\b(\w+)n't\b/gi, '$1 not'], [/\bit's\b/gi, 'it is'], [/\bthat's\b/gi, 'that is'], [/\bthere's\b/gi, 'there is'], [/\b(they|we|you)'re\b/gi, '$1 are'], [/\b(I|they|we|you)'ve\b/gi, '$1 have'], [/\bI'm\b/g, 'I am'], [/\b(he|she|it|they|we|I)'ll\b/gi, '$1 will'], [/\b(he|she|it|they|we|I)'d\b/gi, '$1 would']]
const kisaltmaAc = (t: string) => KISALTMA.reduce((s, [r, y]) => s.replace(r, (m: string, a?: string) => (typeof a === 'string' && y.includes('$1') ? y.replace('$1', a) : y).replace(/^./, (c) => (m[0] === m[0].toUpperCase() ? c.toUpperCase() : c))), t)

const ISTEM_T1 = 'Summarise the information by selecting and reporting the main features, and make comparisons where relevant.'
async function task1(tur: string, konu: string) {
  const t = ['cizgi', 'sutun', 'pasta', 'tablo', 'surec'].includes(tur) ? tur : agirlikli(STIL.task1.agirlik)
  const sekil: Record<string, string> = {
    cizgi: '"grafik":{"baslik":"...","birim":"...","x":["2000","2005",...5-7 labels],"seriler":[{"ad":"...","d":[numbers same length as x]}, 2-4 series]}',
    sutun: '"grafik":{"baslik":"...","birim":"...","x":[3-5 category labels],"seriler":[{"ad":"...","d":[numbers]}, 2-3 series]}',
    pasta: '"grafik":{"baslik":"...","birim":"%","x":["year A","year B"],"seriler":[{"ad":"category","d":[percent in A, percent in B]}, 4-6 categories; each year sums to exactly 100]}',
    tablo: '"grafik":{"baslik":"...","birim":"...","satirlar":[3-5 row labels],"sutunlar":[3-4 column labels],"d":[[numbers per row]]}',
    surec: '"grafik":{"baslik":"...","dongu":true|false,"adimlar":[{"ad":"Stage name","alt":"short detail","ikon":"one of kutu,kamyon,renk,su,kirma,ates,kalip,sise,zeytin,karis,ayir,tank"}, 6-8 stages]}'
  }
  const vref: Record<string, string> = { cizgi: '{"seri":0} or {"seri":[0,1]} or {"nokta":[serie,index]} or {"seri":0,"aralik":[a,b]}', sutun: '{"seri":0} or {"kategori":1}', pasta: '{"dilim":0} or {"dilim":[0,2]}', tablo: '{"satir":0} or {"sutun":[0,1]}', surec: '{"adim":0} or {"adim":[1,2]}' }
  const istem = `Create an original IELTS Academic Writing Task 1 (${t}). Topic: ${konu || 'your choice'}. Data must be fictional but realistic.
Return {"tur":"${t}","soru":"The ... below shows ... ${ISTEM_T1}",${sekil[t]},
"ozellikler":[{"tr":"Türkçe ana özellik","v":<ref>}] (exactly 3),
"overview":[{"m":"Overall, ...","dogru":true,"neden":"Türkçe"},{"m":"wrong overview","dogru":false,"neden":"Türkçe neden yanlış"},{"m":"...","dogru":false,"neden":"..."}],
"model":[[{"c":"introduction sentence paraphrasing the question","v":null}],[{"c":"Overall sentence","v":<ref>}],[{"c":"detail sentence with figures","v":<ref>}, ...],[{"c":"...","v":<ref>}]] (4 paragraphs, 170-200 words total, figures exactly as in the data),
"dil":["useful phrase", ... 6-8]}
<ref> is ${vref[t]} (indexes start at 0) or null.`
  const isle = (v: any) => {
    v.tur = t; v.grafik = v.grafik ?? v.chart ?? v.data ?? {}
    const h: string[] = [], g = v.grafik
    if (g.seriler == null && Array.isArray(g.series)) g.seriler = g.series.map((x: any) => ({ ad: String(x.ad ?? x.name ?? ''), d: (x.d ?? x.data ?? x.values ?? []).map(Number) }))
    if (Array.isArray(g.seriler)) g.seriler.forEach((x: any) => { x.d = (x.d ?? x.data ?? x.values ?? []).map((y: any) => (typeof y === 'string' ? Number(y.replace(/[^\d.-]/g, '')) : y)) })
    if (t === 'cizgi' || t === 'sutun') { if (!Array.isArray(g.x) || !Array.isArray(g.seriler) || !g.seriler.length || g.seriler.some((x: any) => !Array.isArray(x.d) || x.d.length !== g.x.length || x.d.some((y: any) => typeof y !== 'number' || isNaN(y)))) h.push('grafik verisi bozuk: her serinin d dizisi x ile aynı uzunlukta sayı olmalı') }
    if (t === 'pasta') {
      if (!Array.isArray(g.x) || g.x.length !== 2 || !Array.isArray(g.seriler)) h.push('pasta verisi bozuk: x iki yıl, her seride iki yüzde')
      else for (let i = 0; i < 2; i++) {
        const t2 = g.seriler.reduce((a: number, x: any) => a + Number(x.d?.[i] || 0), 0)
        /* 98–102 arası yuvarlama farkı en büyük dilimden düzeltilir */
        if (Math.abs(t2 - 100) <= 2 && t2 !== 100) { const en = g.seriler.reduce((a: any, x: any) => (Number(x.d?.[i]) > Number(a.d?.[i]) ? x : a)); en.d[i] = Math.round((Number(en.d[i]) + 100 - t2) * 10) / 10 }
        else if (t2 !== 100) h.push('pasta toplamı 100 değil (' + t2 + ')')
      }
    }
    if (t === 'tablo') { if (!Array.isArray(g.satirlar) || !Array.isArray(g.sutunlar) || !Array.isArray(g.d) || g.d.length !== g.satirlar.length || g.d.some((r: any) => !Array.isArray(r) || r.length !== g.sutunlar.length)) h.push('tablo verisi bozuk: d her satır için sütun sayısı kadar sayı') }
    if (t === 'surec') { if (!Array.isArray(g.adimlar) || g.adimlar.length < 5) h.push('süreç adımları eksik (en az 5)'); else { g.dongu = !!g.dongu; g.adimlar = g.adimlar.map((a: any) => (typeof a === 'string' ? { ad: a, alt: '', ikon: 'kutu' } : { ad: String(a.ad ?? a.name ?? ''), alt: String(a.alt ?? a.detail ?? ''), ikon: String(a.ikon ?? a.icon ?? 'kutu') })) } }
    v.model = paragrafCoz(v.model ?? v.model_answer ?? v.answer, false)
    if (v.model.length < 4) h.push('model 4 paragraf değil (giriş, overview, iki ayrıntı paragrafı)')
    const k = v.model.flat().reduce((a: number, x: any) => a + kelime(x?.c), 0); if (k < 150) h.push('model 150 kelimeden kısa (' + k + ')')
    v.overview = (Array.isArray(v.overview) ? v.overview : []).map((o: any) => ({ m: String(o?.m ?? o?.text ?? o ?? ''), dogru: !!(o?.dogru ?? o?.correct), neden: String(o?.neden ?? o?.reason ?? '') }))
    if (v.overview.filter((o: any) => o.dogru).length !== 1) h.push('overview seçeneklerinden tam biri doğru (dogru:true) olmalı')
    v.ozellikler = (Array.isArray(v.ozellikler ?? v.features) ? (v.ozellikler ?? v.features) : []).map((o: any) => (typeof o === 'string' ? { tr: o, v: null } : { tr: String(o?.tr ?? o?.text ?? ''), v: o?.v ?? null }))
    if (v.ozellikler.length < 3) h.push('3 ana özellik olmalı')
    v.dil = (Array.isArray(v.dil ?? v.phrases) ? (v.dil ?? v.phrases) : []).map(String)
    const say = t === 'tablo' ? 0 : t === 'surec' ? (g.adimlar || []).length : (g.seriler || []).length
    const temiz = (r: any) => { if (!r || typeof r !== 'object') return null; const vals = Object.values(r).flat().filter((x) => typeof x === 'number') as number[]; return t !== 'tablo' && vals.some((x) => x < 0 || (t !== 'cizgi' && t !== 'sutun' && x >= say)) ? null : r }
    v.model.flat().forEach((x: any) => { x.v = temiz(x.v) }); v.ozellikler.forEach((x: any) => { x.v = temiz(x.v) })
    if (!/Summarise the information/i.test(String(v.soru || ''))) v.soru = String(v.soru || v.question || '') + ' ' + ISTEM_T1
    return { hatalar: h, veri: v }
  }
  const r = await uretDenetle(istem, 5000, isle)
  if (r.hata) return r
  return { model: r.model, hatalar: r.hatalar, veri: r.veri, baslik: ({ cizgi: 'Çizgi grafik', sutun: 'Sütun grafik', pasta: 'Pasta grafik', tablo: 'Tablo', surec: 'Süreç' } as any)[t] + ' · ' + String(r.veri.grafik?.baslik || '').slice(0, 60) }
}

const T2_TUR: Record<string, string> = { gorus: 'Görüş (agree/disagree)', tartisma: 'Tartışma (discuss both views)', avantaj: 'Avantaj ve dezavantaj', sorun: 'Sorun ve çözüm', ikili: 'İki soruluk (two-part question)' }
async function task2(tur: string, konu: string) {
  const t = T2_TUR[tur] ? tur : Object.keys(T2_TUR)[Math.floor(Math.random() * 5)]
  const istem = `Create an original IELTS Writing Task 2 question of type "${T2_TUR[t]}" on: ${konu || 'a common IELTS theme (education, work, technology, environment, health, society, cities)'}.
Return {"tur":"${t}","turAd":"${T2_TUR[t]}","soru":"question text ending with the task instruction",
"cozum":{"konu":"topic in English","gorev":"the exact task instruction","anahtar":["4-6 key phrases copied from the question"],"not":"Türkçe ipucu"},
"fikir":{"lehte":["3 Türkçe fikir"],"aleyhte":["3 Türkçe fikir"]},"pozisyon":"Türkçe: modelin pozisyonu",
"model":[[{"c":"sentence","r":"giris"},{"c":"thesis sentence","r":"tez"}],[{"c":"...","r":"konu"},{"c":"...","r":"aciklama"},{"c":"...","r":"ornek"}],[...],[{"c":"In conclusion, ...","r":"sonuc"}]],
"dil":["6-7 useful phrases with … for gaps"]}
Roles r: giris, tez, konu, aciklama, ornek, karsi, sonuc. Model essay: 4 paragraphs, 280-320 words, formal, no contractions, never "you"/"your" (use "people", "one", "individuals"). Body paragraphs open with a topic sentence; include "For example"; the conclusion starts with "In conclusion".`
  const isle = (v: any) => {
    v.tur = t; v.turAd = T2_TUR[t]; v.soru = String(v.soru ?? v.question ?? '')
    const h: string[] = []
    v.model = paragrafCoz(v.model ?? v.essay ?? v.model_answer, true)
    v.model.forEach((p: any[]) => p.forEach((x: any) => { x.c = kisaltmaAc(x.c) }))
    rolVer(v.model)
    if (v.model.length < 4) h.push('model en az 4 paragraf olmalı')
    const k = v.model.flat().reduce((a: number, x: any) => a + kelime(x?.c), 0); if (k < 250) h.push('model 250 kelimeden kısa (' + k + ')')
    if (v.model.length && !v.model[0].some((x: any) => x.r === 'tez')) h.push('girişte tez yok')
    if (/\b(you|your|yours|yourself)\b/i.test(v.model.flat().map((x: any) => x.c).join(' '))) h.push('modelde "you/your" var: genel özne kullan (people, individuals)')
    const cz = v.cozum ?? v.analysis ?? {}
    v.cozum = { konu: String(cz.konu ?? cz.topic ?? ''), gorev: String(cz.gorev ?? cz.task ?? ''), anahtar: (Array.isArray(cz.anahtar ?? cz.keywords) ? (cz.anahtar ?? cz.keywords) : []).map(String), not: String(cz.not ?? cz.note ?? '') }
    if (!v.cozum.anahtar.length) h.push('çözümlemede anahtar ifadeler yok')
    const fk = v.fikir ?? v.ideas ?? {}
    v.fikir = { lehte: (fk.lehte ?? fk.for ?? fk.pros ?? []).map(String), aleyhte: (fk.aleyhte ?? fk.against ?? fk.cons ?? []).map(String) }
    if (!v.fikir.lehte.length || !v.fikir.aleyhte.length) h.push('fikirler eksik (lehte ve aleyhte)')
    v.dil = (Array.isArray(v.dil ?? v.phrases) ? (v.dil ?? v.phrases) : []).map(String); v.pozisyon = String(v.pozisyon ?? v.position ?? '')
    return { hatalar: h, veri: v }
  }
  const r = await uretDenetle(istem, 5000, isle)
  if (r.hata) return r
  return { model: r.model, hatalar: r.hatalar, veri: r.veri, baslik: T2_TUR[t].split(' (')[0] + ' · ' + String(r.veri.cozum?.konu || '').slice(0, 50) }
}

async function speaking(konu: string) {
  const istem = `Create original IELTS Speaking practice material${konu ? ' around: ' + konu : ''}.
Return {"part1":[{"konu":"Topic","sorular":["4 short Part 1 questions"]}] (3 topics),
"part2":[{"baslik":"Describe ...","madde":["3 bullet prompts"],"son":"and explain ...","part3":["4 abstract Part 3 questions"]}] (4 cards)}
Mix the cards like the real test: a person, an object, an event or experience, and an activity or place.`
  const isle = (v: any) => {
    const h: string[] = []
    const p1 = v.part1 ?? v.part_1 ?? v.partOne ?? [], p2 = v.part2 ?? v.part_2 ?? v.cards ?? v.cue_cards ?? []
    const part1 = (Array.isArray(p1) ? p1 : []).map((x: any) => ({ konu: String(x?.konu ?? x?.topic ?? ''), sorular: (x?.sorular ?? x?.questions ?? []).map(String) })).filter((x: any) => x.konu && x.sorular.length >= 3)
    const part2 = (Array.isArray(p2) ? p2 : []).map((c: any, i: number) => {
      let bas = String(c?.baslik ?? c?.title ?? c?.cue ?? c?.task ?? '').trim()
      if (bas && !/^Describe/i.test(bas)) bas = 'Describe ' + bas.replace(/^[A-Z]/, (x) => x.toLowerCase())
      return { id: 'yz' + Date.now().toString(36) + i, baslik: bas, madde: (c?.madde ?? c?.bullets ?? c?.points ?? c?.prompts ?? []).map(String).slice(0, 3), son: String(c?.son ?? c?.explain ?? c?.and_explain ?? 'and explain why.'), part3: (c?.part3 ?? c?.follow_up ?? c?.discussion ?? []).map(String), not: [] }
    }).filter((c: any) => c.baslik && c.madde.length === 3 && c.part3.length >= 3)
    if (part2.length < 2) h.push('geçerli konu kartı az (' + part2.length + '): her kartta "Describe …", 3 madde ve en az 3 Part 3 sorusu olmalı')
    if (!part1.length) h.push('Part 1 konusu yok')
    return { hatalar: h, veri: { part1, part2, ipucu: {}, kalip: [], deyim: [], deyimNot: '' } }
  }
  const r = await uretDenetle(istem, 3500, isle)
  if (r.hata) return r
  return { model: r.model, hatalar: r.hatalar, veri: r.veri, baslik: 'Speaking · ' + (konu || 'yeni kartlar').slice(0, 80) }
}

/* ---------------- konu (22.12.2026) ---------------- */
/* ---------- konu: taksonomi + uygunluk (22.12.2026) ----------
   Yönetim ekranındaki (js/admin-ielts.js) KONU_ALAN / KONU_YASAK / KONU_UYUM / konuDenetle ile aynı (tests/ielts-konu.js denetler).
   IELTS Academic Reading: genel ilgi alanı, P1 betimleyici → P3 soyut/tartışmalı; Listening: S1 günlük işlem
   diyaloğu, S2 kamusal bilgi monoloğu, S3 akademik ödev tartışması, S4 ders. Üzücü/tartışmalı alanlar kullanılmaz. */
const KONU_ALAN: any = {
  reading: {
    1: [['natural history and animal behaviour', 'doğa tarihi, hayvan davranışı'], ['plant science and botany', 'bitki bilimi'], ['history of an invention or technology', 'bir icadın tarihi'], ['archaeology and ancient everyday life', 'arkeoloji, antik gündelik yaşam'], ['geology, landscapes and oceans', 'jeoloji, yer şekilleri, okyanuslar'], ['history of food, crops or trade goods', 'gıda, ürün, ticaret malı tarihi'], ['transport and engineering history', 'ulaşım ve mühendislik tarihi'], ['traditional crafts and materials', 'geleneksel zanaat ve malzemeler']],
    2: [['environmental management and conservation', 'çevre yönetimi, koruma'], ['urban planning and city life', 'kent planlama, şehir yaşamı'], ['public health and nutrition', 'halk sağlığı, beslenme'], ['education and how schools work', 'eğitim, okullar'], ['work, business and the workplace', 'iş dünyası, iş yeri'], ['energy and resources', 'enerji, kaynaklar'], ['agriculture and food production', 'tarım, gıda üretimi'], ['tourism and its effects', 'turizm ve etkileri'], ['design, architecture and buildings', 'tasarım, mimari']],
    3: [['psychology and cognition', 'psikoloji, biliş'], ['language and linguistics', 'dil ve dilbilim'], ['philosophy and history of science', 'bilim felsefesi ve tarihi'], ['behavioural economics and decision making', 'davranışsal iktisat, karar verme'], ['music, art and perception', 'müzik, sanat, algı'], ['anthropology and human societies', 'antropoloji, toplumlar'], ['animal minds and intelligence', 'hayvan zihni, zekâ'], ['memory, learning and creativity', 'bellek, öğrenme, yaratıcılık']]
  },
  listening: {
    1: [['booking accommodation or a holiday', 'konaklama/tatil rezervasyonu'], ['joining a club, gym or library', 'kulüp, spor salonu, kütüphane üyeliği'], ['enrolling on a short course', 'kısa kursa kayıt'], ['reporting lost property', 'kayıp eşya bildirimi'], ['renting a flat or a room', 'ev/oda kiralama'], ['hiring equipment or a vehicle', 'ekipman/araç kiralama'], ['arranging a delivery or a repair', 'teslimat/onarım ayarlama'], ['booking tickets for an event', 'etkinlik bileti']],
    2: [['a guided tour of a museum, garden or historic site', 'müze, bahçe, tarihî yer turu'], ['a local festival or community event', 'yerel festival, topluluk etkinliği'], ['a volunteer programme', 'gönüllü programı'], ['facilities at a new sports or leisure centre', 'yeni spor/eğlence merkezi'], ['changes to local transport or services', 'yerel ulaşım/hizmet değişikliği'], ['a nature reserve or national park visit', 'doğa koruma alanı, milli park'], ['orientation for new staff or students', 'yeni çalışan/öğrenci tanıtımı']],
    3: [['planning a group research project', 'grup araştırma projesi planı'], ['feedback on a draft assignment', 'ödev taslağına geri bildirim'], ['preparing a presentation', 'sunum hazırlığı'], ['analysing survey or field-trip data', 'anket/saha verisi çözümleme'], ['choosing a topic for a dissertation', 'tez konusu seçimi'], ['reviewing a work placement', 'staj değerlendirmesi']],
    4: [['marine biology', 'deniz biyolojisi'], ['ecology and habitat restoration', 'ekoloji, habitat onarımı'], ['history of a technology', 'bir teknolojinin tarihi'], ['materials science', 'malzeme bilimi'], ['child language development', 'çocukta dil gelişimi'], ['architecture and urban history', 'mimarlık ve kent tarihi'], ['economic history of a trade', 'bir ticaretin iktisat tarihi'], ['animal communication', 'hayvan iletişimi']]
  }
};
/* engel: sınav yapıcıların kaçındığı alanlar (İngilizce + Türkçe kök) */
const KONU_YASAK: string[] = ['war', 'wars', 'warfare', 'military', 'weapon', 'army', 'terror', 'terrorism', 'religion', 'religious', 'god', 'politics', 'political', 'election', 'death', 'dying', 'funeral', 'suicide', 'murder', 'crime', 'violence', 'abortion', 'sex', 'sexual', 'drug', 'drugs', 'addiction', 'alcohol', 'gambling', 'racism', 'slavery', 'genocide', 'pandemic', 'cancer', 'savaş', 'askeri', 'silah', 'terör', 'din', 'dini', 'siyaset', 'siyasi', 'seçim', 'ölüm', 'intihar', 'cinayet', 'suç', 'şiddet', 'kürtaj', 'cinsel', 'uyuşturucu', 'bağımlılık', 'alkol', 'kumar', 'ırkçılık', 'kölelik', 'soykırım', 'salgın', 'kanser'];
/* bölüm uyumu: Listening S1/S2 gündelik, S3/S4 akademik */
const KONU_UYUM: any = {
  akademik: ['theory', 'research', 'hypothesis', 'evolution', 'cognitive', 'molecular', 'lecture', 'economics', 'linguistics', 'kuram', 'araştırma', 'hipotez', 'evrim', 'ders'],
  gundelik: ['booking', 'reservation', 'membership', 'rent', 'ticket', 'enquiry', 'delivery', 'rezervasyon', 'üyelik', 'kira', 'bilet', 'teslimat']
};
const konuKelime = function (t: any) { return String(t || '').toLocaleLowerCase('tr').split(/[^a-zçğıöşü0-9]+/).filter(Boolean); };
/* {engel: [...], uyari: [...]} — engel varsa üretilmez; uyarı yalnız bilgi */
const konuDenetle = function (konu: any, bolum: any, n: any, mevcut: any) {
  var k = String(konu || '').trim(), out: any = { engel: [], uyari: [] }; if (!k) return out;
  var w = konuKelime(k);
  var yasak = w.filter(function (x: any) { return KONU_YASAK.indexOf(x) >= 0 || KONU_YASAK.indexOf(x.replace(/s$/, '')) >= 0; });
  if (yasak.length) out.engel.push('IELTS üzücü/tartışmalı alanlardan kaçınır: "' + yasak.join(', ') + '"');
  if (w.length > 14) out.uyari.push('konu çok uzun: bir başlık ve bir açı yeter');
  if (w.length === 1 && w[0].length < 5) out.uyari.push('konu çok genel: bir açı ekle (ör. "bees: how colonies choose a new home")');
  var tk: string[] = k.split(/\s+/), buyuk = function (x: any) { return /^[A-ZÇĞİÖŞÜ][a-zçğıöşü]/.test(x); };
  if (tk.some(function (x: any, i: any) { return i < tk.length - 1 && buyuk(x) && buyuk(tk[i + 1]); }) && !tk.every(function (x: any) { return x.length <= 3 || buyuk(x); })) out.uyari.push('gerçek kişi/marka adı olabilir: yaşayan kişi ve marka kullanılmaz (tarihî kişi olabilir)');
  if (bolum === 'listening' && (n === 1 || n === 2) && w.some(function (x: any) { return KONU_UYUM.akademik.indexOf(x) >= 0; })) out.uyari.push('Part ' + n + ' gündelik bir bağlamdır; bu konu ders gibi duruyor (Part 3–4\'e daha uygun)');
  if (bolum === 'listening' && (n === 3 || n === 4) && w.some(function (x: any) { return KONU_UYUM.gundelik.indexOf(x) >= 0; })) out.uyari.push('Part ' + n + ' akademik bir bağlamdır; bu konu gündelik işlem gibi duruyor (Part 1\'e daha uygun)');
  var oz = function (t: any) { return konuKelime(t).filter(function (x: any) { return x.length >= 4; }); }, a = oz(k);
  (mevcut || []).some(function (b: any) {
    var bb = oz(b), ortak = a.filter(function (x: any) { return bb.indexOf(x) >= 0; }).length;
    if (ortak >= 2 && ortak / Math.max(1, Math.min(a.length, bb.length)) >= 0.6) { out.uyari.push('yayındaki/taslaktaki bir konuya çok benziyor: "' + b + '"'); return true; }
    return false;
  });
  return out;
};

/* konu önerisi: her parçaya taksonomiden (parçalar arası farklı) 3 alan, model her alana taze bir başlık + açı yazar;
   engelli öneri atılır, uyarılar karta yazılır. Taslağa yazmaz (yalnız öneri döner). */
function karistirKonu(a: any[]) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = b[i]; b[i] = b[j]; b[j] = x } return b }
function konuIstek(bolum: string) {
  const max = bolum === 'reading' ? 3 : 4, kullanilan = new Set<string>(), istek: any[] = []
  for (let n = 1; n <= max; n++) {
    const al = karistirKonu(KONU_ALAN[bolum][n]).filter((x: any) => !kullanilan.has(x[0])).slice(0, 3)
    al.forEach((x: any) => kullanilan.add(x[0])); istek.push({ n, alanlar: al })
  }
  return istek
}
const KONU_YER: any = {
  reading: ['Passage 1: factual and descriptive, general interest (easiest)', 'Passage 2: a process, problem or debate in society, with some argument', 'Passage 3: an abstract academic topic with a detailed argument and competing views (hardest)'],
  listening: ['Part 1: a phone conversation about an everyday arrangement', 'Part 2: a monologue about a local place, event or service', 'Part 3: two students discussing an academic project or assignment', 'Part 4: a university lecture on a specific topic']
}
function konuAyikla(ham: any, istek: any[], bolum: string, mevcut: string[]) {
  const dizi = Array.isArray(ham?.oneriler) ? ham.oneriler : Array.isArray(ham?.topics) ? ham.topics : Array.isArray(ham) ? ham : []
  const liste = istek.map((x: any) => ({ n: x.n, secenekler: [] as any[] }))
  const gorulen = new Set<string>()
  dizi.forEach((o: any) => {
    const n = Number(o?.n ?? o?.part ?? o?.passage), baslik = String(o?.baslik ?? o?.title ?? '').trim().slice(0, 90), aci = String(o?.aci ?? o?.angle ?? '').trim().slice(0, 240)
    const yer = liste.find((l: any) => l.n === n); if (!yer || !baslik || yer.secenekler.length >= 3 || gorulen.has(baslik.toLowerCase())) return
    if (konuDenetle(baslik + ' ' + aci, bolum, n, []).engel.length) return
    gorulen.add(baslik.toLowerCase())
    const alan = (KONU_ALAN[bolum][n].find((a: any) => a[0] === String(o?.alan ?? o?.field ?? '')) || [])[1] || ''
    yer.secenekler.push({ baslik, aci, tr: String(o?.tr ?? '').trim().slice(0, 200), alan, konu: (baslik + (aci ? ' — ' + aci : '')).slice(0, 160), uyari: konuDenetle(baslik, bolum, n, mevcut).uyari })
  })
  return liste
}
async function konuOner(bolum: string, mevcut: string[]) {
  const istek = konuIstek(bolum), birim = bolum === 'reading' ? 'passage' : 'part'
  const istem = `Suggest fresh, original topics for an IELTS Academic ${bolum === 'reading' ? 'Reading test (3 passages)' : 'Listening test (4 parts)'}.
For EACH line below write exactly one topic for each listed field (3 topics per ${birim}):
${istek.map((x: any) => KONU_YER[bolum][x.n - 1] + ' — fields: ' + x.alanlar.map((a: any) => a[0]).join(' | ')).join('\n')}
Rules: general-interest topics that an educated non-specialist can follow; a specific angle, not a broad subject ("how honeybee swarms choose a new nest site", not "bees"); the ${birim} must fit its description above; no war, religion, politics, death, crime, drugs, tragic illness or sex; no living people, companies or brands; not close to these existing topics: ${mevcut.slice(0, 60).join('; ') || 'none'}.
Return {"oneriler":[{"n":1,"alan":"the field exactly as given","baslik":"working title in English, max 8 words","aci":"one English sentence: the angle, what the text will explain","tr":"Türkçe kısa açıklama (bir cümle)"}]}`
  const r = await uret(SISTEM, istem, 2500)
  if (!r) return { hata: 'model cevap vermedi (' + (SON_HATA || 'bilinmiyor') + ')' }
  return { model: r.model, liste: konuAyikla(r.veri, istek, bolum, mevcut) }
}

/* ---------------- parça üretimi ----------------
   Taslak yoksa açılır; parçanın konusu/kaynağı taslakta saklanır (veri.konular[n], veri.kaynaklar[n]):
   yeniden üretim aynı konuyu kullanır. Dönen r: { hata } ya da { hatalar, metin, … } (parçanın kendi hataları). */
async function parcaCalis(db: any, uid: string | null, b: any, kacin: string[]) {
  const n = Number(b.parca), max = b.bolum === 'reading' ? 3 : 4
  let t: any = null
  if (b.taslak_id) { const { data } = await db.from('ielts_taslak').select('*').eq('id', b.taslak_id).maybeSingle(); t = data }
  if (!t) {
    const veri = b.bolum === 'reading' ? { sure: 60, soru: 40, metinler: [] } : { soru: 40, roller: ROLLER, metinler: [] }
    const { data, error } = await db.from('ielts_taslak').insert({ bolum: b.bolum, baslik: (b.bolum === 'reading' ? 'Academic Reading' : 'Listening') + ' · yapay zekâ', konu: String(b.etiket || b.konu || '').slice(0, 300), veri, anahtar: { cevap: {}, kanit: {}, aciklama: {} }, durum: 'uretiliyor', olusturan: uid }).select('*').single()
    if (error) throw error; t = data
  }
  const kacin2 = kacin.concat((t.veri.metinler || []).map((m: any) => m.baslik))
  const etiket = (b.bolum === 'reading' ? 'Passage ' : 'Part ') + n
  t.veri.kaynaklar = t.veri.kaynaklar || {}; t.veri.konular = t.veri.konular || {}
  if (typeof b.kaynak === 'string' && b.kaynak.trim()) t.veri.kaynaklar[n] = b.kaynak.trim().slice(0, 500)
  if (typeof b.parcaKonu === 'string') t.veri.konular[n] = b.parcaKonu.slice(0, 160)
  const konu = t.veri.konular[n] != null ? t.veri.konular[n] : (t.konu || String(b.konu || ''))
  let r: any = null, kay: any = null
  if (t.veri.kaynaklar[n]) { kay = await kaynakGetir(t.veri.kaynaklar[n]); if (kay.hata) { r = { hata: kay.hata }; kay = null } }
  if (!r) r = b.bolum === 'reading' ? await readingParca(n, konu, kacin2, kay) : await listeningParca(n, konu, kacin2, kay)
  const hatalar = (t.hatalar || []).filter((x: string) => !x.startsWith(etiket + ':'))
  if (r.hata) hatalar.push(etiket + ': ' + r.hata)
  else {
    hatalar.push(...r.hatalar)
    t.veri.metinler = (t.veri.metinler || []).filter((m: any) => m.no !== n).concat([r.metin]).sort((x: any, y: any) => x.no - y.no)
    const an = t.anahtar || { cevap: {}, kanit: {}, aciklama: {} }
    const pl = (b.bolum === 'reading' ? R_PLAN : L_PLAN)[n - 1]
    for (let q = pl.ilk; q <= pl.son; q++) { delete an.cevap[q]; delete an.kanit[q]; delete an.aciklama[q] }
    Object.assign(an.cevap, r.cevap); Object.assign(an.kanit, r.kanit); Object.assign(an.aciklama, r.aciklama)
    t.anahtar = an
  }
  const tamam = (t.veri.metinler || []).length === max
  const durum = !tamam ? 'uretiliyor' : hatalar.length ? 'hatali' : 'hazir'
  const baslik = tamam ? (b.bolum === 'reading' ? 'Academic Reading · ' : 'Listening · ') + t.veri.metinler.map((m: any) => m.baslik).join(' / ').slice(0, 120) : t.baslik
  const { data, error } = await db.from('ielts_taslak').update({ veri: t.veri, anahtar: t.anahtar, hatalar, durum, baslik, model: r.model || t.model, updated_at: new Date().toISOString() }).eq('id', t.id).select('*').single()
  if (error) throw error
  console.log(`ielts-uret parca ${b.bolum} ${n}: ${r.hata ? 'HATA' : 'ok'} ${hatalar.length} hata, model ${r.model || '-'}`)
  return { taslak: data, r }
}
async function tekCalis(bolum: string, tur: string, konu: string) {
  return bolum === 'task1' ? await task1(tur, konu) : bolum === 'task2' ? await task2(tur, konu) : await speaking(konu)
}

/* ---------------- sunucu ---------------- */
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  T0 = Date.now(); SON_HATA = ''
  try {
    const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
    const b = await req.json().catch(() => ({}))
    /* yalnız yönetici (otomatik kuyruk 12.12.2026'da kaldırıldı: üretim yalnız yönetim ekranından) */
    const auth = req.headers.get('Authorization') || ''
    const kul = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', { global: { headers: { Authorization: auth } } })
    const { data: u } = await kul.auth.getUser()
    if (!u?.user) return json({ error: 'oturum yok' }, 401)
    const { data: pr } = await db.from('profiles').select('is_admin').eq('id', u.user.id).maybeSingle()
    if (!pr?.is_admin) return json({ error: 'yetki yok' }, 403)
    const uid: string = u.user.id
    if (!Deno.env.get('GROQ_API_KEY') && !Deno.env.get('GEMINI_API_KEY')) return json({ error: 'GROQ_API_KEY ya da GEMINI_API_KEY tanımlı değil' }, 500)

    const konu = String(b.konu || '').slice(0, 160)
    const { data: mevcut } = await db.from('ielts_icerik').select('bolum,baslik,veri').in('bolum', ['reading', 'listening'])
    const kacin = (mevcut || []).flatMap((r: any) => (r.veri?.metinler || []).map((m: any) => m.baslik)).slice(0, 60)

    if (b.islem === 'konu' && (b.bolum === 'reading' || b.bolum === 'listening')) {
      const { data: tsl } = await db.from('ielts_taslak').select('konu,konular:veri->konular').eq('bolum', b.bolum).limit(60)
      const mevcut = kacin.concat((tsl || []).flatMap((t: any) => [t.konu].concat(Object.values(t.konular || {})))).filter((x: any) => typeof x === 'string' && x.trim())
      const r: any = await konuOner(b.bolum, mevcut)
      if (r.hata) return json({ error: r.hata }, 502)
      return json({ konu: r.liste, model: r.model })
    }
    /* konu uygunluğu (Reading/Listening): engelli konuyla üretim yok (istemci de aynı kuralla uyarır).
       Writing Task 2 kapsam dışı: suç, hükûmet gibi temalar orada olağan. */
    const engel = (b.bolum !== 'reading' && b.bolum !== 'listening') ? [] : [konu, typeof b.parcaKonu === 'string' ? b.parcaKonu : ''].flatMap((k: string) => konuDenetle(k, b.bolum, Number(b.parca), []).engel)
    if (engel.length) return json({ error: 'konu uygun değil: ' + engel[0] }, 400)

    if (b.islem === 'parca' && (b.bolum === 'reading' || b.bolum === 'listening')) {
      const n = Number(b.parca), max = b.bolum === 'reading' ? 3 : 4
      if (!(n >= 1 && n <= max)) return json({ error: 'parça numarası geçersiz' }, 400)
      const { taslak } = await parcaCalis(db, uid, { ...b, konu }, kacin)
      return json({ taslak })
    }

    if (b.islem === 'tek' && ['task1', 'task2', 'speaking'].includes(b.bolum)) {
      const r: any = await tekCalis(b.bolum, String(b.tur || ''), konu)
      if (r.hata) return json({ error: r.hata }, 502)
      const { data, error } = await db.from('ielts_taslak').insert({ bolum: b.bolum, baslik: r.baslik, konu, veri: r.veri, anahtar: null, durum: r.hatalar.length ? 'hatali' : 'hazir', hatalar: r.hatalar, model: r.model, olusturan: uid }).select('*').single()
      if (error) throw error
      console.log(`ielts-uret tek ${b.bolum}: ${r.hatalar.length} hata, model ${r.model}`)
      return json({ taslak: data })
    }
    return json({ error: 'geçersiz istek' }, 400)
  } catch (e) {
    console.error('ielts-uret hata', e)
    return json({ error: 'sunucu hatası' }, 500)
  }
})
