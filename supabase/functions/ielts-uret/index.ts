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
// Yanıt: { taslak: { id, durum, hatalar, … } }
// Yayın: Supabase panelinden elle (CLAUDE.md §5). Gizli anahtarlar: GROQ_API_KEY (zorunlu),
// GEMINI_API_KEY (isteğe bağlı), SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
// İçerik özgün olmalı: istemde gerçek kişi, marka, telifli metin yasak; kişi/yer adları kurgusal.
// ==========================================================================
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } })

/* ---------------- model ---------------- */
async function groq(sistem: string, istem: string, tok: number): Promise<{ veri: any, model: string } | null> {
  const key = Deno.env.get('GROQ_API_KEY'); if (!key) return null
  for (const model of ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, temperature: 0.8, max_completion_tokens: tok, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sistem }, { role: 'user', content: istem }] }) })
      if (!r.ok) continue
      const d = await r.json()
      return { veri: JSON.parse(d?.choices?.[0]?.message?.content || ''), model }
    } catch (_e) { /* sonraki model */ }
  }
  return null
}
async function gemini(sistem: string, istem: string): Promise<{ veri: any, model: string } | null> {
  const key = Deno.env.get('GEMINI_API_KEY'); if (!key) return null
  const model = 'gemini-2.5-flash'
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: sistem }] }, contents: [{ role: 'user', parts: [{ text: istem }] }], generationConfig: { temperature: 0.8, responseMimeType: 'application/json' } }) })
    if (!r.ok) return null
    const d = await r.json()
    return { veri: JSON.parse(d?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') || ''), model }
  } catch (_e) { return null }
}
async function uret(sistem: string, istem: string, tok = 9000) { return (await groq(sistem, istem, tok)) || (await gemini(sistem, istem)) }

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
      const k = p.kanit[n], bulunan = typeof k === 'string' ? bul(metin, k) : null
      if (!bulunan) h.push(`${etiket}: ${n} kanıtı metinde birebir yok`); else p.kanit[n] = { m: 0, s: bulunan }
      const ilkC = Array.isArray(c) ? String(c[0] ?? '') : ''
      if (gr.tip === 'tfng' && !TF.includes(ilkC)) h.push(`${etiket}: ${n} TRUE/FALSE/NOT GIVEN değil`)
      if (gr.tip === 'ynng' && !YN.includes(ilkC)) h.push(`${etiket}: ${n} YES/NO/NOT GIVEN değil`)
      if ((gr.tip === 'bosluk' || gr.tip === 'kisa') && Array.isArray(c)) {
        if (c.some((x: string) => kelime(x) > (gr.sinir || 1))) h.push(`${etiket}: ${n} kelime sınırını aşıyor`)
        if (!c.some((x: string) => metin.toLowerCase().includes(String(x).toLowerCase()))) h.push(`${etiket}: ${n} cevabı metinde geçmiyor`)
      }
      if (gr.tip === 'mcq') { const m = (gr.maddeler || []).find((x: any) => x.no === n); if (!m || !(m.secenekler || []).some((s: any) => s[0] === ilkC)) h.push(`${etiket}: ${n} seçeneği yok`) }
      if (gr.tip === 'paragraf' && !(gr.harfler || []).includes(ilkC)) h.push(`${etiket}: ${n} paragraf harfi yok`)
      if (gr.tip === 'baslik' && !(gr.basliklar || []).some((b: any) => b[0] === ilkC)) h.push(`${etiket}: ${n} başlık yok`)
      if (['eslestir', 'ozellik', 'sonek'].includes(gr.tip) && !(gr.secenekler || []).some((b: any) => b[0] === ilkC)) h.push(`${etiket}: ${n} seçenek harfi yok`)
      if (gr.tip === 'kutu' && !(gr.secenekler || []).some((s: any) => s[0] === ilkC)) h.push(`${etiket}: ${n} kutudaki harflerden biri değil`)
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
  if (nolar.join() !== beklenen.join()) h.push(`${etiket}: sorular ${ilk}–${son} sırasıyla olmalı (gelen: ${nolar.join(',')})`)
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
  let no = 1
  const sinirYaz = bolum === 'listening' && n === 1 ? 'Write ONE WORD AND/OR A NUMBER for each answer.' : bolum === 'listening' ? 'Write ONE WORD ONLY for each answer.' : 'Choose ONE WORD ONLY from the passage for each answer.'
  const satir = desen.map(([t, k], i) => {
    const a = no, b = no + k - 1; no = b + 1
    const r = `${a}-${b}`, sec = bolum === 'listening' ? 'A, B or C' : 'A, B, C or D'
    const d: Record<string, string> = {
      tfng: `"tfng" ${k} statements (${r})`, ynng: `"ynng" ${k} statements about the writer's claims (${r})`,
      not: `"bosluk" bicim "not": notes with a title and ${k} gaps (${r}), sinir 1, yonerge "Complete the notes below. ${sinirYaz}"`,
      cumle: `"bosluk" bicim "not": ${k} separate sentences, one gap each (${r}), sinir 1, yonerge "Complete the sentences below. ${sinirYaz}"`,
      ozet: `"bosluk" bicim "ozet": one summary paragraph with ${k} gaps (${r}), sinir 1, yonerge "Complete the summary below. ${sinirYaz}"`,
      kutu: `"kutu": a ${bolum === 'listening' ? 'flow-chart/summary' : 'summary'} ("metin" string) with ${k} gaps (${r}) completed from a list of ${k + 3} words/phrases A-${String.fromCharCode(64 + k + 3)} ("secenekler")`,
      paragraf: `"paragraf" ${k} items (${r}): which lettered paragraph contains the information`,
      baslik: `"baslik" ${k} paragraphs (${r}) with ${k + 2} headings in roman numerals`,
      ozellik: `"ozellik" ${k} statements (${r}) matched to 3-5 named people/groups A-E`,
      sonek: `"sonek" ${k} sentence beginnings (${r}) and ${k + 3} endings A-${String.fromCharCode(64 + k + 3)}`,
      mcq: `"mcq" ${k} questions (${r}), options ${sec}`,
      coklu: `"coklu" ONE question worth 2 marks: "nolar":[${a},${b}], "sayi":2, five options A-E, answer key "${a}":{"set":["X","Y"]} and "${b}" the same`,
      eslestir: `"eslestir" ${k} items (${r}) matched to a box of ${Math.min(k + 2, 8)} options A-${String.fromCharCode(64 + Math.min(k + 2, 8))}`
    }
    return `Group ${i + 1}: ${d[t] || t}`
  })
  const tipler = [...new Set(desen.map(([t]) => TEMEL[t] || t))]
  return { tarif: satir.join('\n'), tipler, adet: no - 1, harfli: desen.some(([t]) => t === 'paragraf' || t === 'baslik') }
}

/* ---------------- READING ---------------- */
const R_PLAN = [{ ilk: 1, son: 13 }, { ilk: 14, son: 26 }, { ilk: 27, son: 40 }]
const ORNEK_GRUP = `Group shapes (numbers are LOCAL, starting at 1 for this passage):
{"tip":"tfng","ilk":1,"son":4,"yonerge":"...","maddeler":[{"no":1,"m":"statement"}]}
{"tip":"ynng", same as tfng}
{"tip":"bosluk","ilk":5,"son":9,"sinir":1,"bicim":"not","yonerge":"Complete the notes below. Choose ONE WORD ONLY from the passage for each answer.","baslik":"title","satirlar":["line with gap {5}", "..."]}  (bicim "ozet" = one paragraph string in satirlar[0])
{"tip":"kisa","ilk":1,"son":4,"sinir":2,"yonerge":"Answer the questions below. Choose NO MORE THAN TWO WORDS from the passage for each answer.","maddeler":[{"no":1,"m":"question?"}]}
{"tip":"mcq","ilk":1,"son":4,"yonerge":"Choose the correct letter, A, B, C or D.","maddeler":[{"no":1,"soru":"stem","secenekler":[["A","..."],["B","..."],["C","..."],["D","..."]]}]}
{"tip":"paragraf","ilk":1,"son":5,"harfler":["A","B","C","D","E","F","G"],"yonerge":"Which paragraph contains the following information?","maddeler":[{"no":1,"m":"a description of ..."}]}
{"tip":"baslik","ilk":1,"son":7,"yonerge":"Choose the correct heading for each paragraph from the list of headings below.","basliklar":[["i","heading"],["ii","..."]],"maddeler":[{"no":1,"m":"Paragraph A"}]}
{"tip":"ozellik","ilk":8,"son":11,"yonerge":"Match each statement with the correct group, A-E.","kutuBaslik":"List of groups","secenekler":[["A","..."]],"maddeler":[{"no":8,"m":"statement"}]}
{"tip":"kutu","ilk":1,"son":5,"yonerge":"Complete the summary using the list of words, A-H, below.","baslik":"title","metin":"text with gaps {1} … {5}","secenekler":[["A","word"],["B","..."]]}
{"tip":"coklu","nolar":[1,2],"sayi":2,"yonerge":"Choose TWO letters, A-E.","soru":"Which TWO ...?","secenekler":[["A","..."],["B","..."],["C","..."],["D","..."],["E","..."]]}
{"tip":"sonek","ilk":5,"son":9,"yonerge":"Complete each sentence with the correct ending, A-H, below.","kutuBaslik":"List of endings","secenekler":[["A","ending."]],"maddeler":[{"no":5,"m":"sentence beginning"}]}
Answer key: "cevap":{"1":["TRUE"],"5":["word"],...} (several accepted spellings allowed in the array); "kanit":{"1":"exact quotation copied word for word from the passage that proves the answer"}; "aciklama":{"1":"Türkçe açıklama"}.`

async function readingParca(n: number, konu: string, kacin: string[], kay: any = null) {
  const pl = R_PLAN[n - 1], dz = desenKur(rastgele(STIL.reading.desen[n]), 'reading', n), adet = dz.adet, uz = STIL.reading.uzunluk[n]
  if (adet !== pl.son - pl.ilk + 1) return { hata: 'desen soru sayısı tutmuyor' }
  const istem = `Write IELTS Academic Reading Passage ${n} of 3 (difficulty rises from passage 1 to 3).
Topic: ${kay ? 'the subject of the SOURCE NOTES below' : konu || 'choose an interesting academic topic (science, history, society, environment, technology, psychology)'}. Avoid these topics already used: ${kacin.join('; ') || 'none'}.
Length ${uz[0]}-${uz[1]} words, 6-8 paragraphs.${dz.harfli ? ' Paragraphs are lettered A, B, C… in order (do not write the letters inside the text).' : ''}
Questions, exactly ${adet}, numbered 1-${adet}, in these groups and this order:
${dz.tarif}
Style rules: ${STIL.reading.kural.join(' ')}
${ORNEK_GRUP}
Return: {"baslik":"title","alt":"optional subtitle","paragraflar":["paragraph text", ...],"gruplar":[...],"cevap":{},"kanit":{},"aciklama":{}}
Every gap answer must appear word for word in the passage; every "kanit" must be an exact quotation.${kaynakIstem(kay)}`
  const s = await uret(SISTEM, istem, 9000); if (!s) return { hata: 'model cevap vermedi' }
  const p = s.veri || {}
  if (!Array.isArray(p.paragraflar) || p.paragraflar.length < 4) return { hata: 'metin paragrafları eksik', model: s.model }
  numarala(p, pl.ilk)
  const metin = p.paragraflar.join('\n')
  const hatalar = parcaDenetle(p, metin, pl.ilk, pl.son, dz.tipler, 'Passage ' + n)
  const kop = kay ? kopyaKontrol(kay.metin, metin) : null
  if (kop) hatalar.push('Passage ' + n + ': kaynaktan ' + KOPYA_N + '+ kelime birebir alınmış ("' + kop + '")')
  Object.values(p.kanit).forEach((k: any) => { if (k && typeof k === 'object') k.m = n })
  return { model: s.model, hatalar, metin: { no: n, baslik: String(p.baslik || 'Passage ' + n), alt: p.alt ? String(p.alt) : '', sure: 20, harfli: dz.harfli, paragraflar: p.paragraflar.map(String), ilk: pl.ilk, son: pl.son, gruplar: p.gruplar, ...(kay ? { kaynak: { url: kay.url, baslik: kay.baslik } } : {}) }, cevap: p.cevap, kanit: p.kanit, aciklama: p.aciklama }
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
  const pl = L_PLAN[n - 1], dz = desenKur(rastgele(STIL.listening.desen[n]), 'listening', n), uz = STIL.listening.uzunluk[n]
  if (dz.adet !== pl.son - pl.ilk + 1) return { hata: 'desen soru sayısı tutmuyor' }
  const istem = `Write IELTS Listening Part ${n} of 4 as a script with questions.
Topic: ${kay ? 'based on the SOURCE NOTES below, fitting ' + pl.anlatim : konu || 'your choice, fitting ' + pl.anlatim}. Avoid: ${kacin.join('; ') || 'none'}.
${pl.tarif}
Questions in these groups and this order:
${dz.tarif}
Style rules: ${STIL.listening.kural.join(' ')}
Script: ${uz[0]}-${uz[1]} words as "satirlar":[{"k":"<role>","t":"spoken line as shown in the transcript","s":"OPTIONAL spoken form when t contains codes/letters/symbols, e.g. t \\"BS4 7QJ\\" s \\"B. S. four, seven. Q. J.\\""}]. Allowed roles: ${pl.roller.join(', ')}. Answers come in the same order as the questions.
Exactly ${pl.son - pl.ilk + 1} questions numbered 1-${pl.son - pl.ilk + 1}.
${ORNEK_GRUP}
{"tip":"eslestir","ilk":5,"son":10,"yonerge":"...","kutuBaslik":"Days","secenekler":[["A","Friday"]],"maddeler":[{"no":5,"m":"item"}]}
{"tip":"coklu","nolar":[1,2],"sayi":2,"yonerge":"Choose TWO letters, A-E.","soru":"Which TWO ...?","secenekler":[["A","..."]]}
Return: {"baslik":"title","satirlar":[...],"gruplar":[...],"cevap":{},"kanit":{},"aciklama":{}} ("kanit" = exact words from one script line).${kaynakIstem(kay)}`
  const s = await uret(SISTEM, istem, 9000); if (!s) return { hata: 'model cevap vermedi' }
  const p = s.veri || {}
  const satir = (Array.isArray(p.satirlar) ? p.satirlar : []).filter((x: any) => x && pl.roller.includes(x.k) && String(x.t || '').trim())
  if (satir.length < 6) return { hata: 'senaryo eksik ya da roller yanlış', model: s.model }
  numarala(p, pl.ilk)
  const metin = satir.map((x: any) => String(x.t)).join('\n')
  const hatalar = parcaDenetle(p, metin, pl.ilk, pl.son, dz.tipler, 'Part ' + n)
  const kop = kay ? kopyaKontrol(kay.metin, metin) : null
  if (kop) hatalar.push('Part ' + n + ': kaynaktan ' + KOPYA_N + '+ kelime birebir alınmış ("' + kop + '")')
  Object.values(p.kanit).forEach((k: any) => { if (k && typeof k === 'object') k.m = n })
  const giris = { k: 'anlatici', t: `Part ${n}. You will hear ${pl.anlatim}. First, you have some time to look at questions ${pl.ilk} to ${pl.son}.` }
  const senaryo = [giris, { bekle: n === 4 ? 30 : 25, n: `Questions ${pl.ilk}–${pl.son}` }, { k: 'anlatici', t: `Now listen carefully and answer questions ${pl.ilk} to ${pl.son}.` },
    ...satir.map((x: any) => (x.s ? { k: x.k, t: String(x.t), s: String(x.s) } : { k: x.k, t: String(x.t) })),
    n === 4 ? { k: 'anlatici', t: 'That is the end of Part 4. You now have two minutes to check your answers.' } : { k: 'anlatici', t: `That is the end of Part ${n}.` }]
  if (n < 4) senaryo.push({ bekle: 15, n: `Part ${n} cevaplarını gözden geçir` } as any)
  return { model: s.model, hatalar, metin: { no: n, baslik: String(p.baslik || 'Part ' + n), ilk: pl.ilk, son: pl.son, senaryo, gruplar: p.gruplar, ...(kay ? { kaynak: { url: kay.url, baslik: kay.baslik } } : {}) }, cevap: p.cevap, kanit: p.kanit, aciklama: p.aciklama }
}

/* ---------------- TASK 1 / TASK 2 / SPEAKING ---------------- */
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
"model":[[{"c":"introduction sentence paraphrasing the question","v":null}],[{"c":"Overall sentence","v":<ref>}],[{"c":"detail sentence with figures","v":<ref>}, ...],[{"c":"...","v":<ref>}]] (4 paragraphs, 160-200 words total, figures exactly as in the data),
"dil":["useful phrase", ... 6-8]}
<ref> is ${vref[t]} (indexes start at 0) or null.`
  const s = await uret(SISTEM, istem, 6000); if (!s) return { hata: 'model cevap vermedi' }
  const v = s.veri || {}; v.tur = t
  const h: string[] = [], g = v.grafik || {}
  if (t === 'cizgi' || t === 'sutun') { if (!Array.isArray(g.x) || !Array.isArray(g.seriler) || !g.seriler.length || g.seriler.some((x: any) => !Array.isArray(x.d) || x.d.length !== g.x.length || x.d.some((y: any) => typeof y !== 'number'))) h.push('grafik verisi bozuk') }
  if (t === 'pasta') { if (!Array.isArray(g.x) || g.x.length !== 2 || !Array.isArray(g.seriler)) h.push('pasta verisi bozuk'); else for (let i = 0; i < 2; i++) { const t2 = g.seriler.reduce((a: number, x: any) => a + Number(x.d?.[i] || 0), 0); if (Math.abs(t2 - 100) > 1) h.push('pasta toplamı 100 değil (' + t2 + ')') } }
  if (t === 'tablo') { if (!Array.isArray(g.satirlar) || !Array.isArray(g.sutunlar) || !Array.isArray(g.d) || g.d.length !== g.satirlar.length || g.d.some((r: any) => !Array.isArray(r) || r.length !== g.sutunlar.length)) h.push('tablo verisi bozuk') }
  if (t === 'surec') { if (!Array.isArray(g.adimlar) || g.adimlar.length < 5) h.push('süreç adımları eksik'); else g.dongu = !!g.dongu }
  if (!Array.isArray(v.model) || v.model.length < 4) h.push('model 4 paragraf değil')
  else { const k = v.model.flat().reduce((a: number, x: any) => a + kelime(x?.c), 0); if (k < 150) h.push('model 150 kelimeden kısa (' + k + ')') }
  if (!Array.isArray(v.overview) || v.overview.filter((o: any) => o.dogru).length !== 1) h.push('tam bir doğru overview olmalı')
  if (!Array.isArray(v.ozellikler) || v.ozellikler.length < 3) h.push('3 ana özellik olmalı')
  /* geçersiz vurgu kaynağı hata değil: boşaltılır */
  const say = t === 'tablo' ? 0 : t === 'surec' ? (g.adimlar || []).length : (g.seriler || []).length
  const temiz = (r: any) => { if (!r || typeof r !== 'object') return null; const vals = Object.values(r).flat().filter((x) => typeof x === 'number') as number[]; return t !== 'tablo' && vals.some((x) => x < 0 || (t !== 'cizgi' && t !== 'sutun' && x >= say)) ? null : r }
  ;(v.model || []).flat().forEach((x: any) => { if (x) x.v = temiz(x.v) }); (v.ozellikler || []).forEach((x: any) => { x.v = temiz(x.v) })
  if (!/Summarise the information/i.test(String(v.soru || ''))) v.soru = String(v.soru || '') + ' ' + ISTEM_T1
  return { model: s.model, hatalar: h, veri: v, baslik: ({ cizgi: 'Çizgi grafik', sutun: 'Sütun grafik', pasta: 'Pasta grafik', tablo: 'Tablo', surec: 'Süreç' } as any)[t] + ' · ' + String(g.baslik || '').slice(0, 60) }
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
Roles r: giris, tez, konu, aciklama, ornek, karsi, sonuc. Model essay: 4 paragraphs, 270-320 words, formal, no contractions, no "you". Body paragraphs open with a topic sentence; include "For example"; the conclusion starts with "In conclusion".`
  const s = await uret(SISTEM, istem, 5000); if (!s) return { hata: 'model cevap vermedi' }
  const v = s.veri || {}; v.tur = t; v.turAd = T2_TUR[t]
  const h: string[] = [], ROL = ['giris', 'tez', 'konu', 'aciklama', 'ornek', 'sonuc', 'karsi']
  if (!Array.isArray(v.model) || v.model.length < 4) h.push('model en az 4 paragraf olmalı')
  else {
    const k = v.model.flat().reduce((a: number, x: any) => a + kelime(x?.c), 0); if (k < 250) h.push('model 250 kelimeden kısa (' + k + ')')
    v.model.flat().forEach((x: any) => { if (!ROL.includes(x?.r)) h.push('cümle rolü geçersiz: ' + x?.r) })
    if (!v.model[0].some((x: any) => x.r === 'tez')) h.push('girişte tez yok')
    if (/\b(don't|can't|won't|isn't|it's|you|your)\b/i.test(v.model.flat().map((x: any) => x.c).join(' '))) h.push('modelde kısaltma ya da "you" var')
  }
  if (!v.cozum || !Array.isArray(v.cozum.anahtar) || !v.cozum.anahtar.length) h.push('çözümleme eksik')
  if (!v.fikir || !Array.isArray(v.fikir.lehte) || !Array.isArray(v.fikir.aleyhte)) h.push('fikirler eksik')
  return { model: s.model, hatalar: h, veri: v, baslik: T2_TUR[t].split(' (')[0] + ' · ' + String(v.cozum?.konu || '').slice(0, 50) }
}

async function speaking(konu: string) {
  const istem = `Create original IELTS Speaking practice material${konu ? ' around: ' + konu : ''}.
Return {"part1":[{"konu":"Topic","sorular":["4 short Part 1 questions"]}] (3 topics),
"part2":[{"baslik":"Describe ...","madde":["3 bullet prompts"],"son":"and explain ...","part3":["4 abstract Part 3 questions"]}] (4 cards)}
Mix the cards like the real test: a person, an object, an event or experience, and an activity or place.`
  const s = await uret(SISTEM, istem, 4000); if (!s) return { hata: 'model cevap vermedi' }
  const v = s.veri || {}, h: string[] = []
  if (!Array.isArray(v.part1) || !Array.isArray(v.part2)) return { hata: 'biçim bozuk', model: s.model }
  v.part1 = v.part1.filter((t: any) => t && t.konu && Array.isArray(t.sorular) && t.sorular.length >= 3)
  v.part2 = v.part2.filter((c: any) => c && /^Describe/i.test(c.baslik || '') && Array.isArray(c.madde) && c.madde.length === 3 && Array.isArray(c.part3) && c.part3.length >= 3)
    .map((c: any, i: number) => ({ id: 'yz' + Date.now().toString(36) + i, baslik: String(c.baslik), madde: c.madde.map(String), son: String(c.son || 'and explain why.'), part3: c.part3.map(String), not: [] }))
  if (!v.part2.length) h.push('geçerli konu kartı yok')
  return { model: s.model, hatalar: h, veri: { part1: v.part1, part2: v.part2, ipucu: {}, kalip: [], deyim: [], deyimNot: '' }, baslik: 'Speaking · ' + (konu || 'yeni kartlar') }
}

/* ---------------- sunucu ---------------- */
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const auth = req.headers.get('Authorization') || ''
    const kul = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', { global: { headers: { Authorization: auth } } })
    const { data: u } = await kul.auth.getUser()
    if (!u?.user) return json({ error: 'oturum yok' }, 401)
    const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
    const { data: pr } = await db.from('profiles').select('is_admin').eq('id', u.user.id).maybeSingle()
    if (!pr?.is_admin) return json({ error: 'yetki yok' }, 403)
    if (!Deno.env.get('GROQ_API_KEY') && !Deno.env.get('GEMINI_API_KEY')) return json({ error: 'GROQ_API_KEY tanımlı değil' }, 500)

    const b = await req.json().catch(() => ({}))
    const konu = String(b.konu || '').slice(0, 160)
    const { data: mevcut } = await db.from('ielts_icerik').select('bolum,baslik,veri').in('bolum', ['reading', 'listening'])
    const kacin = (mevcut || []).flatMap((r: any) => (r.veri?.metinler || []).map((m: any) => m.baslik)).slice(0, 40)

    if (b.islem === 'parca' && (b.bolum === 'reading' || b.bolum === 'listening')) {
      const n = Number(b.parca), max = b.bolum === 'reading' ? 3 : 4
      if (!(n >= 1 && n <= max)) return json({ error: 'parça numarası geçersiz' }, 400)
      let t: any = null
      if (b.taslak_id) { const { data } = await db.from('ielts_taslak').select('*').eq('id', b.taslak_id).maybeSingle(); t = data }
      if (!t) {
        const veri = b.bolum === 'reading' ? { sure: 60, soru: 40, metinler: [] } : { soru: 40, roller: ROLLER, metinler: [] }
        const { data, error } = await db.from('ielts_taslak').insert({ bolum: b.bolum, baslik: (b.bolum === 'reading' ? 'Academic Reading' : 'Listening') + ' · yapay zekâ', konu, veri, anahtar: { cevap: {}, kanit: {}, aciklama: {} }, durum: 'uretiliyor', olusturan: u.user.id }).select('*').single()
        if (error) throw error; t = data
      }
      const kacin2 = kacin.concat((t.veri.metinler || []).map((m: any) => m.baslik))
      const etiket = (b.bolum === 'reading' ? 'Passage ' : 'Part ') + n
      /* kaynak: istekte verilen ya da bu parça için taslakta saklanan (yeniden üretimde aynı kaynak) */
      t.veri.kaynaklar = t.veri.kaynaklar || {}
      if (typeof b.kaynak === 'string' && b.kaynak.trim()) t.veri.kaynaklar[n] = b.kaynak.trim().slice(0, 500)
      let r: any = null, kay: any = null
      if (t.veri.kaynaklar[n]) { kay = await kaynakGetir(t.veri.kaynaklar[n]); if (kay.hata) { r = { hata: kay.hata }; kay = null } }
      if (!r) r = b.bolum === 'reading' ? await readingParca(n, t.konu || konu, kacin2, kay) : await listeningParca(n, t.konu || konu, kacin2, kay)
      const hatalar = (t.hatalar || []).filter((x: string) => !x.startsWith(etiket + ':'))
      if (r.hata) hatalar.push(etiket + ': ' + r.hata)
      else {
        hatalar.push(...r.hatalar)
        const metinler = (t.veri.metinler || []).filter((m: any) => m.no !== n).concat([r.metin]).sort((x: any, y: any) => x.no - y.no)
        t.veri.metinler = metinler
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
      return json({ taslak: data })
    }

    if (b.islem === 'tek' && ['task1', 'task2', 'speaking'].includes(b.bolum)) {
      const r: any = b.bolum === 'task1' ? await task1(String(b.tur || ''), konu) : b.bolum === 'task2' ? await task2(String(b.tur || ''), konu) : await speaking(konu)
      if (r.hata) return json({ error: r.hata }, 502)
      const { data, error } = await db.from('ielts_taslak').insert({ bolum: b.bolum, baslik: r.baslik, konu, veri: r.veri, anahtar: null, durum: r.hatalar.length ? 'hatali' : 'hazir', hatalar: r.hatalar, model: r.model, olusturan: u.user.id }).select('*').single()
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
