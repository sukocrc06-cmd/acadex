/* ==========================================================================
   ACADEX — AKILLI ÇALIŞMA SLAYTLARI SUNUCUSU (supabase/functions/ozet-slayt)
   22.11.2026

   İki iş yapar (gövdede islem):
     islem:'uret'  Özet kartı + belgenin kayıtlı metninden (document_chunks) 16:9
                   çalışma slaytlarının verisini (deste) üretir. Gemini Flash-Lite
                   (JSON), olmazsa Groq. Sonuç study_cards.slayt'a yazılır; aynı kart
                   ikinci kez istenirse model çağrılmaz (yenile:true hariç).
     islem:'plan' | 'bolum' | 'bitir'  zengin deste (26.12.2026, aşağıdaki blok);
                   'uret' eski tek istekli yol, yedek olarak durur.
     islem:'pdf'   Tarayıcının hazırladığı slayt HTML'ini Cloudflare Browser Run ile
                   vektör PDF'e çevirir ve PDF'i döner. CF_ACCOUNT_ID / CF_API_TOKEN
                   yoksa 501 döner; tarayıcı o zaman "PDF olarak kaydet" penceresini açar.

   Slaytları çizen: js/ozet-slayt.js (aynı deste şeması, aynı normalize sınırları).
   Veritabanı: supabase/migrations/20261122d_ozet_slayt.sql
   Secret'lar: GEMINI_API_KEY (var), GROQ_API_KEY (var), CF_ACCOUNT_ID, CF_API_TOKEN
               ("Browser Run - Edit" izinli API token), isteğe bağlı OZET_SLAYT_MODEL.
   Testler: tests/ozet-slayt.js
   ========================================================================== */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import JSZip from "npm:jszip@3.10.1"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const GUNLUK_URET = 12
const GUNLUK_PDF = 40
const BELGE_SINIRI = 90_000
const OZET_SINIRI = 14_000
const HTML_SINIRI = 4_000_000
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1/models'
const GEMINI_MODELLERI = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']
const GEMINI_DENEME_MS = 95_000
const GROQ_MODEL = 'openai/gpt-oss-120b'
const TURLER = ['harita', 'kartlar', 'vurgu', 'liste', 'formul', 'surec', 'tablo', 'cozum', 'ornek', 'sorular', 'tekrar', 'hata', 'olay', 'alistirma', 'cevaplar', 'dikkat']
const RENKLER = ['lacivert', 'turuncu', 'yesil', 'kirmizi']
const TUR_RENK: Record<string, string> = { harita: 'lacivert', kartlar: 'lacivert', surec: 'kirmizi', tablo: 'turuncu', cozum: 'turuncu', vurgu: 'kirmizi', liste: 'lacivert', formul: 'yesil', ornek: 'yesil', sorular: 'kirmizi', tekrar: 'kirmizi', hata: 'kirmizi', olay: 'lacivert', alistirma: 'yesil', cevaplar: 'lacivert', dikkat: 'turuncu' }

function json(veri: unknown, durum = 200): Response {
  return new Response(JSON.stringify(veri), { status: durum, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

/* ---------------- deste normalize (js/ozet-slayt.js → normalize ile aynı sınırlar) ---------------- */
function str(v: unknown, n = 400): string { return typeof v === 'string' ? v.trim().slice(0, n) : (typeof v === 'number' ? String(v) : '') }
function dizi(v: unknown, n: number): any[] { return Array.isArray(v) ? v.slice(0, n) : [] }
function yildizSay(v: unknown): number { const n = Math.round(Number(v) || 0); return n < 0 ? 0 : (n > 3 ? 3 : n) }

/* Model çözüm adımını bazen nesne yazar ({baslik, metin}) ya da veriyi "ad: değer" listesi yapar; eskiden slayt sessizce düşüyordu */
export function desteNormalize(d: any, varsayilan: { kaynak?: string; ikidil?: boolean } = {}): any {
  d = d && typeof d === 'object' ? d : {}
  const adimYaz = (a: any): string => { return a && typeof a === 'object' ? [a.baslik ?? a.adim, a.metin ?? a.aciklama ?? a.islem, a.neden].map((x) => str(x, 200)).filter(Boolean).join(': ').slice(0, 260) : str(a, 260) }
  const satirYaz = (r: any): string[] => { return (Array.isArray(r) ? r : r && typeof r === 'object' ? Object.values(r) : []).slice(0, 5).map((c: any) => str(c, 60)) }
  const not_ = (n: any) => n && typeof n === 'object' && str(n.metin) ? { tur: /^(uyari|bilgi)$/.test(n.tur) ? n.tur : 'ipucu', simge: str(n.simge, 8), baslik: str(n.baslik, 60), metin: str(n.metin, 360), tr: str(n.tr, 300) } : null
  const kart = (k: any) => ({ simge: str(k?.simge, 8), baslik: str(k?.baslik, 80), alt: str(k?.alt, 40), maddeler: dizi(k?.maddeler, 5).map((m) => str(m, 180)).filter(Boolean), metin: str(k?.metin, 460), tr: str(k?.tr, 260) })
  const out: any = {
    surum: 1,
    ders: str(d.ders, 80), baslik: str(d.baslik, 140) || 'Study Slides', baslik_tr: str(d.baslik_tr, 140),
    alt: str(d.alt, 140), simge: str(d.simge, 8) || '📘',
    ikidil: typeof varsayilan.ikidil === 'boolean' ? varsayilan.ikidil : d.ikidil !== false,
    kaynak: str(varsayilan.kaynak || d.kaynak, 140),
    slaytlar: [] as any[]
  }
  const kp = d.kapsama && typeof d.kapsama === 'object' ? d.kapsama : null
  if (kp) out.kapsama = { bulunan: Number(kp.bulunan) || 0, islenen: Number(kp.islenen) || 0, hesap: Number(kp.hesap) || 0, gorsel: Number(kp.gorsel) || 0 }
  for (const s of dizi(d.slaytlar, 60)) {
    if (!s || !TURLER.includes(s.tur)) continue
    const x: any = {
      tur: s.tur, renk: RENKLER.includes(s.renk) ? s.renk : TUR_RENK[s.tur],
      etiket: str(s.etiket, 50), etiket_tr: str(s.etiket_tr, 50), baslik: str(s.baslik, 110), baslik_tr: str(s.baslik_tr, 140),
      yildiz: yildizSay(s.yildiz), not: not_(s.not)
    }
    if (str(s.kaynak, 20)) x.kaynak = str(s.kaynak, 20)
    if (str(s.bolum, 100)) x.bolum = str(s.bolum, 100)
    if (s.tur === 'harita') x.ogeler = dizi(s.ogeler, 10).map((o) => ({ simge: str(o?.simge, 8), baslik: str(o?.baslik, 70), tr: str(o?.tr, 90), yildiz: yildizSay(o?.yildiz) })).filter((o) => o.baslik)
    if (s.tur === 'kartlar') { x.kartlar = dizi(s.kartlar, 4).map(kart).filter((k) => k.baslik); x.ornek = str(s.ornek, 420) }
    if (s.tur === 'surec') {
      x.adimlar = dizi(s.adimlar, 6).map((a) => ({ baslik: str(a?.baslik, 50), metin: str(a?.metin, 160), tr: str(a?.tr, 90), vurgu: !!a?.vurgu })).filter((a) => a.baslik)
      x.kartlar = dizi(s.kartlar, 2).map(kart).filter((k) => k.baslik)
    }
    if (s.tur === 'tablo') {
      x.sutunlar = dizi(s.sutunlar, 4).map((c) => str(c, 50))
      const n = x.sutunlar.length || 2
      x.satirlar = dizi(s.satirlar, 8).map((r) => dizi(r, n).map((c) => str(c, 150))).filter((r) => r.length && r[0])
      x.satir_tr = dizi(s.satir_tr, 8).map((t) => str(t, 90))
    }
    if (s.tur === 'ornek') {
      x.metin = str(s.metin, 1600)
      x.yan = s.yan && typeof s.yan === 'object' && (str(s.yan.baslik) || dizi(s.yan.maddeler, 1).length)
        ? { simge: str(s.yan.simge, 8), baslik: str(s.yan.baslik, 60), maddeler: dizi(s.yan.maddeler, 6).map((m) => str(m, 120)).filter(Boolean), tr: str(s.yan.tr, 200) } : null
      x.ek = str(s.ek, 300)
    }
    if (s.tur === 'sorular') x.sorular = dizi(s.sorular, 6).map((q) => ({ soru: str(q?.soru, 220), tr: str(q?.tr, 200), ipucu: str(q?.ipucu, 200), yildiz: yildizSay(q?.yildiz) })).filter((q) => q.soru)
    if (s.tur === 'vurgu') x.maddeler = dizi(s.maddeler, 8).map((m) => ({ metin: str(m?.metin ?? m, 200), tr: str(m?.tr, 160), kaynak: str(m?.kaynak, 20) })).filter((m) => m.metin)
    if (s.tur === 'liste') { x.maddeler = dizi(s.maddeler, 10).map((m) => ({ ad: str(m?.ad ?? m, 60), aciklama: str(m?.aciklama, 140), tr: str(m?.tr, 90) })).filter((m) => m.ad); x.ipucu = str(s.ipucu, 200); x.ipucu_tr = str(s.ipucu_tr, 160) }
    if (s.tur === 'formul') {
      x.formul = str(s.formul, 160); x.ad = str(s.ad, 80); x.ne_zaman = str(s.ne_zaman, 220); x.ornek = str(s.ornek, 260)
      x.degiskenler = dizi(s.degiskenler, 8).map((d) => ({ sembol: str(d?.sembol, 20), anlam: str(d?.anlam, 120), tr: str(d?.tr, 90) })).filter((d) => d.sembol)
    }
    if (s.tur === 'cozum') {
      const v = Array.isArray(s.veri) ? { satirlar: s.veri } : s.veri && typeof s.veri === 'object' ? s.veri : {}
      x.veri = { sutunlar: dizi(v.sutunlar, 5).map((c) => str(c, 40)), satirlar: dizi(v.satirlar, 12).map(satirYaz).filter((r) => r.length) }
      x.soru = str(s.soru, 260); x.adimlar = dizi(s.adimlar, 6).map(adimYaz).filter(Boolean)
      x.sonuc = str(s.sonuc, 260); x.sonuc_tr = str(s.sonuc_tr, 200); x.kaynak = str(s.kaynak, 60)
      x.hesap = str(s.hesap, 300); x.birim = str(s.birim, 12); x.kontrol = /^(hesap|kaynak|farkli)$/.test(s.kontrol) ? s.kontrol : ''
    }
    if (s.tur === 'tekrar') x.kutular = dizi(s.kutular, 12).map((k) => ({ simge: str(k?.simge, 8), baslik: str(k?.baslik, 40), metin: str(k?.metin, 170), tr: str(k?.tr, 110) })).filter((k) => k.baslik)
    if (s.tur === 'hata') x.satirlar = dizi(s.satirlar, 6).map((h) => ({ yanlis: str(h?.yanlis, 170), dogru: str(h?.dogru, 190), neden: str(h?.neden, 190) })).filter((h) => h.yanlis && h.dogru)
    if (s.tur === 'olay') x.kutular = dizi(s.kutular, 4).map((k) => ({ baslik: str(k?.baslik, 50), metin: str(k?.metin, 420), tr: str(k?.tr, 220) })).filter((k) => k.baslik && k.metin)
    if (s.tur === 'alistirma') x.sorular = dizi(s.sorular, 3).map((q) => ({ no: Math.max(0, Math.round(Number(q?.no) || 0)), soru: str(q?.soru, 420), tr: str(q?.tr, 320), ipucu: str(q?.ipucu, 200), yildiz: yildizSay(q?.yildiz), cevap: str(q?.cevap, 260), hesap: str(q?.hesap, 300), birim: str(q?.birim, 12), kontrol: q?.kontrol === 'hesap' ? 'hesap' : '' })).filter((q) => q.soru && (q.cevap || q.hesap))
    if (s.tur === 'cevaplar') x.cevaplar = dizi(s.cevaplar, 8).map((c) => ({ no: Math.round(Number(c?.no) || 0), konu: str(c?.konu, 80), cevap: str(c?.cevap, 260), hesap: str(c?.hesap, 300) })).filter((c) => c.no && c.cevap)
    if (s.tur === 'dikkat') x.maddeler = dizi(s.maddeler, 6).map((m) => ({ metin: str(m?.metin, 260), tr: str(m?.tr, 220), kaynak: str(m?.kaynak, 20) })).filter((m) => m.metin)
    const bos = (x.tur === 'hata' && !x.satirlar.length) || (x.tur === 'olay' && x.kutular.length < 2) || (x.tur === 'alistirma' && !x.sorular.length) || (x.tur === 'cevaplar' && !x.cevaplar.length) || (x.tur === 'dikkat' && !x.maddeler.length) || (x.tur === 'harita' && !x.ogeler.length) || (x.tur === 'kartlar' && !x.kartlar.length) || (x.tur === 'surec' && !x.adimlar.length) ||
      (x.tur === 'tablo' && !x.satirlar.length) || (x.tur === 'vurgu' && x.maddeler.length < 2) || (x.tur === 'liste' && x.maddeler.length < 3) || (x.tur === 'formul' && !x.formul) || (x.tur === 'cozum' && (!x.adimlar.length || !(x.sonuc || x.hesap))) || (x.tur === 'ornek' && !x.metin) || (x.tur === 'sorular' && !x.sorular.length) || (x.tur === 'tekrar' && !x.kutular.length)
    if (!bos && x.baslik) out.slaytlar.push(x)
  }
  if (!out.ikidil) out.slaytlar.forEach((s: any) => { s.etiket_tr = ''; s.baslik_tr = ''; if (s.tur === 'cozum') s.sonuc_tr = '' })
  return out
}

/* ---------------- model talimatı ---------------- */
/* Örnek alınan biçim: "Smart Study Slides" (Arçelik vaka sınavı destesi). Kurallar
   oradan çıkarıldı: tek fikir = tek slayt, kısa cümle, her kavrama kaynaktan örnek,
   yıldızlı önem, "sınavda böyle yaz" örnek cevabı, son tekrar sayfası. */
export function sistemTalimati(ikidil: boolean, yedek = false): string {
  return `You turn a university chapter into "Smart Study Slides": a 16:9 exam-prep deck for Turkish university students.
Return ONLY one JSON object (no markdown) with this shape:
{"ders": "course · chapter", "baslik": "chapter title", "baslik_tr": "Turkish title", "alt": "textbook / author line or empty", "simge": "one emoji", "slaytlar": [ ...slides ]}

SLIDE TYPES (field "tur"). Every slide has: tur, etiket (2-3 word kicker in the main language), etiket_tr (Turkish kicker), baslik (max 8 words, a claim or a question), baslik_tr (Turkish subtitle that adds meaning, max 12 words), yildiz (0-3), optional not.
- "harita": chapter map. ogeler: 5-8 items {simge, baslik, tr, yildiz}.
- "kartlar": 2-4 cards side by side. kartlar: [{simge, baslik, alt (optional short tag), metin (1-2 short sentences) and/or maddeler (2-4 bullets, max 10 words each), tr}], optional ornek (one sentence: a short exam-ready definition or example).
- "surec": a sequence/evolution/process. adimlar: 3-6 {baslik, metin (max 18 words), tr, vurgu (true for the 1-2 most important steps)}.
- "tablo": comparison or list of types. sutunlar: 2-4 headers; satirlar: 3-8 rows (arrays of cells, max 14 words per cell); satir_tr: Turkish name of each row's first cell.
- "cozum": a NUMERICAL EXAMPLE from the source, solved step by step (one slide per example listed under NUMERICAL EXAMPLES). veri: {sutunlar: headers, satirlar: rows} = the source's data table with its REAL numbers (empty if the example has no table); soru: the task as it would be asked in an exam (1 sentence); adimlar: 3-5 steps, each one comparison or calculation with the numbers ("Wheat: A needs 2 h, B needs 4 h → A is cheaper"); sonuc: the conclusion in one sentence; sonuc_tr: its Turkish; kaynak: e.g. "p.13". Never change the numbers.
- "vurgu": "What the lecturer stressed" — the SOURCE INVENTORY's emphasised ideas (KEY IDEA / MAIN IDEA / Remember…). maddeler: 4-8 [{metin: the idea in one short sentence (keep its arrows/logic, e.g. "Exports > Imports → gold inflow → prices ↑"), tr, kaynak: "p.3"}]. yildiz 3.
- "liste": memory card for a numbered list / classification from the inventory (e.g. "8 demand states"). maddeler: EVERY item [{ad: item name, aciklama: max 12 words, tr}]; ipucu: one memory trick (first letters, a story or grouping); ipucu_tr.
- "formul": one formula from the inventory. formul: plain text with symbols (e.g. "M × V = P × Y"); ad: its name; degiskenler: [{sembol, anlam, tr}] for EVERY symbol; ne_zaman: when/why it is used (1 sentence); ornek: a one-line use with the source's numbers if any, else a simple illustration starting with "e.g."; not (optional) for a common mistake.
- "ornek": model exam answer ("Write it like this"). metin: 3-5 short paragraphs separated by \\n\\n, 110-170 words, simple academic English, **bold** key terms; it must define the concept, give an example from the source, and end with "In conclusion, ...". yan: {simge, baslik:"Answer formula" or "Logic map", maddeler: 3-4 short lines, tr}. ek: optional one-line bonus tip.
- "sorular": 4-6 likely exam questions. sorular: [{soru, tr, ipucu (keywords of the answer, not the full answer), yildiz}].
- "tekrar": final cheat sheet. kutular: 8-12 boxes {simge, baslik (1-3 words), metin (max 18 words), tr (max 6 words)}. The last box is "Exam tips".
not (optional callout): {tur: "ipucu"|"uyari"|"bilgi", simge (emoji), baslik (2-3 words), metin (max 30 words), tr}. Use "uyari" for common mistakes / confusions, "ipucu" for exam tips, "bilgi" for an extra fact.

DECK PLAN (${yedek ? '9-12' : '12-18'} slides, in the source's order):
1. one "harita"; 2. "kartlar" slides covering EVERY major topic; right after the theory it illustrates, one "cozum" slide for EACH item under NUMERICAL EXAMPLES (these are exam material — never skip them, they come before any other optional slide); one "formul" slide per formula in the SOURCE INVENTORY (max 3; group trivial ones); one "liste" slide for each numbered list with 4+ items (max 3); one "vurgu" slide when the inventory has 3+ emphasised ideas (put it right after "harita"); every definition in the inventory must appear on some slide; "sorular" uses the document's own questions first of the chapter (do not skip lists, definitions, typologies); 3. at least one "tablo" when the source has types/categories/states; 4. at least one "surec" when there is an evolution, process or sequence; 5. ${yedek ? '1' : '2'} "ornek" model answers for the most likely essay questions (one may compare two concepts); 6. one "sorular"; 7. optionally one "kartlar" writing toolkit with 4 cards of useful phrases (Define / Compare / Example / Conclude); 8. one "tekrar" as the LAST slide.

STYLE RULES
- Main language = the language of the source. Simple, clear English (B1-B2) if the source is English: short sentences, one idea per sentence, keep technical terms exactly as the source uses them.
- ${ikidil ? 'Every "tr" field: natural, short Turkish (not word-by-word), max 12 words. Turkish technical terms as used in Turkish universities.' : 'The source is Turkish: write everything in Turkish and leave every "tr", "baslik_tr" and "etiket_tr" field EMPTY ("").'}
- Ground everything in the provided source and summary. Prefer examples, numbers, names and cases that appear in the source. If the source has no example for a key concept, add one short everyday example starting with "e.g.".
- yildiz = estimated exam importance: 3 = core definition, numbered list, learning objective or repeatedly emphasised idea; 2 = important supporting idea; 1 = background; 0 = no stars (use 0 for "ornek", "sorular" slides' own yildiz and for toolkit slides).
- Emojis: one fitting emoji per card/item; never use emojis inside sentences.
- Keep the source's original technical terms (e.g. "price-specie-flow mechanism"); never back-translate a term from the Turkish summary.
- Never invent statistics, quotes or page numbers. No teacher names. No markdown except **bold**.`
}

/* Özet kartından modele giden kısa döküm. */
export function kartDokumu(card: any, sinir = OZET_SINIRI): string {
  const p: string[] = []
  const ek = (s: string) => { if (s) p.push(s) }
  ek(card.summary_executive ? 'EXECUTIVE SUMMARY: ' + String(card.summary_executive) : '')
  ek(card.summary ? 'SUMMARY:\n' + String(card.summary).replace(/\s*\[\d+(?:[,–-]\s*\d+)*\]/g, '') : '')
  const sec = Array.isArray(card.sections) ? card.sections : []
  if (sec.length) ek('SECTIONS:\n' + sec.map((s: any) => `## ${str(s?.heading, 160)}\n${str(s?.summary, 900)}\n${dizi(s?.key_points, 10).map((k) => '- ' + str(k, 240)).join('\n')}`).join('\n'))
  const kt = Array.isArray(card.key_terms) ? card.key_terms : []
  if (kt.length) ek('KEY TERMS:\n' + kt.slice(0, 30).map((t: any) => `- ${str(t?.term, 80)}: ${str(t?.definition, 260)}`).join('\n'))
  const qs = Array.isArray(card.quiz_questions) ? card.quiz_questions : []
  if (qs.length) ek('QUIZ QUESTIONS:\n' + qs.slice(0, 12).map((q: any) => `- ${str(q?.question, 240)} → ${str(q?.answer, 200)}`).join('\n'))
  const we = Array.isArray(card.worked_examples) ? card.worked_examples : []
  if (we.length) ek('WORKED EXAMPLES:\n' + we.slice(0, 4).map((w: any) => `- ${str(w?.title, 120)}: ${str(w?.problem_statement, 300)} → ${str(w?.final_answer, 200)}`).join('\n'))
  const tb = Array.isArray(card.tables) ? card.tables : []
  if (tb.length) ek('TABLES:\n' + tb.slice(0, 3).map((t: any) => `${str(t?.title, 100)}\n${[t?.headers, ...dizi(t?.rows, 10)].filter(Array.isArray).map((r: any[]) => r.map((c) => str(c, 60)).join(' | ')).join('\n')}`).join('\n\n'))
  return p.join('\n\n').replace(/\[\d+\]/g, '').slice(0, sinir)
}

function jsonCoz(metin: string): any {
  let t = String(metin || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')
  const a = t.indexOf('{'), b = t.lastIndexOf('}')
  if (a < 0 || b <= a) throw new Error('JSON bulunamadi')
  t = t.slice(a, b + 1)
  return JSON.parse(t)
}

/* ---------------- model çağrıları ---------------- */
async function geminiUret(apiKey: string, sistem: string, kullanici: string, sec: { parcalar?: any[]; enCok?: number; dusunme?: string; bitis?: number; isi?: number } = {}): Promise<{ veri: any; model: string } | { hata: string }> {
  const modeller = [...new Set([String(Deno.env.get('OZET_SLAYT_MODEL') || '').trim(), ...GEMINI_MODELLERI].filter(Boolean))]
  let sonHata = ''
  for (const model of modeller) {
    let jsonModu = true, dusunme = true, ekler = sec.parcalar || []
    for (let deneme = 0; deneme < 4; deneme++) {
      const sure = Math.min(GEMINI_DENEME_MS, sec.bitis ? sec.bitis - Date.now() : GEMINI_DENEME_MS)
      if (sure < 12_000) { sonHata = sonHata || 'sure bitti'; break }
      const ctrl = new AbortController()
      const zaman = setTimeout(() => ctrl.abort(), sure)
      try {
        const res = await fetch(`${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST', signal: ctrl.signal,
          headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sistem }] },
            contents: [{ role: 'user', parts: [{ text: kullanici }, ...ekler] }],
            generationConfig: {
              temperature: sec.isi ?? 0.4, maxOutputTokens: sec.enCok || 16000,
              ...(jsonModu ? { responseMimeType: 'application/json' } : {}),
              ...(dusunme ? { thinkingConfig: { thinkingLevel: sec.dusunme || 'low' } } : {})
            }
          })
        })
        clearTimeout(zaman)
        const govde = await res.text()
        if (!res.ok) {
          sonHata = `${model}: ${res.status} ${govde.replace(/\s+/g, ' ').slice(0, 200)}`
          if (res.status === 400 && /responseMimeType|response_mime_type/i.test(govde) && jsonModu) { jsonModu = false; continue }
          if (res.status === 400 && /thinking/i.test(govde) && dusunme) { dusunme = false; continue }
          if (res.status === 400 && ekler.length) { ekler = []; console.warn('ozet-slayt: gorseller reddedildi, metinle devam'); continue }
          break
        }
        const data = JSON.parse(govde)
        const parts = data?.candidates?.[0]?.content?.parts || []
        const metin = parts.filter((p: any) => typeof p?.text === 'string' && !p.thought).map((p: any) => p.text).join('')
        const u = data?.usageMetadata || {}
        console.log(`ozet-slayt Gemini[${model}]: ${u.promptTokenCount ?? '?'} giris + ${u.candidatesTokenCount ?? '?'} cikis, finish=${data?.candidates?.[0]?.finishReason}`)
        return { veri: jsonCoz(metin), model }
      } catch (e) {
        clearTimeout(zaman)
        sonHata = `${model}: ${(e as any)?.name === 'AbortError' ? 'zaman asimi' : String((e as any)?.message || e)}`
        break
      }
    }
    console.warn('ozet-slayt Gemini basarisiz:', sonHata)
  }
  return { hata: sonHata || 'Gemini cevap vermedi' }
}

async function groqUret(apiKey: string, sistem: string, kullanici: string): Promise<{ veri: any; model: string } | { hata: string }> {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: GROQ_MODEL, temperature: 0.4, max_completion_tokens: 4800, reasoning_effort: 'low',
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: sistem }, { role: 'user', content: kullanici }]
      })
    })
    const govde = await res.text()
    if (!res.ok) return { hata: `groq ${res.status} ${govde.slice(0, 200)}` }
    const metin = JSON.parse(govde)?.choices?.[0]?.message?.content || ''
    return { veri: jsonCoz(metin), model: GROQ_MODEL }
  } catch (e) {
    return { hata: 'groq ' + String((e as any)?.message || e) }
  }
}

/* ==========================================================================
   SAYISAL ÖRNEK BULUCU (24.11.2026) — ozet-slayt ve summarize-document'ta AYNI kopya
   (tests/ornek-bulucu.js iki kopyanın birebir aynı olduğunu denetler).
   NEDEN: "ITB 311 Lecture 2" kartında kaynakta iki 2×2 L/Q örneği vardı (vizede de
   çıktı) ama Gemini zaman aşımına düşünce özet küçük modele kaldı, talimat çözümlü örneği
   yalnız formül varken istiyordu ve kart 0 örnekle çıktı. Bu bulucu modele bağlı değil:
   kaynak metinde örnek sayfasını kodla bulur, modele "bunları mutlaka işle" listesi olur,
   sonunda kartın bunları gerçekten işleyip işlemediği ölçülür (ornekKapsama).
   ========================================================================== */
export type OrnekBlok = { baslik: string; sayfa: number | null; metin: string; sayilar: string[]; satirlar: string[][]; puan: number }

const ORNEK_ACIK_RE = /\b(examples?|exercises?|illustrations?|numerical|worked|problems?|örne[kğ]i?|örnekler|alıştırma|uygulama)\b/i
/* güçlü kurulum (ders kitabı örneği) +2; zayıf ("consider the following scenario" psikolojide düz anlatımdır) +1 */
const ORNEK_KURULUM_RE = /\b(suppose|assume|assuming|given that|varsayalım|diyelim|farz edelim|verilsin)\b/i
const ORNEK_ZAYIF_KURULUM_RE = /\b(consider|imagine|let us|düşünelim)\b/i
const ORNEK_SORU_RE = /\b(calculate|compute|determine|find the|how much|how many|hesapla|hesaplayınız|bulunuz|kaç)\b/i
const ORNEK_YONETIM_RE = /\b(mid-?term|final exam|grading|grade[sd]?|attendance|syllabus|office hours|course objectives|learning outcomes|vize|büt|devam zorunlu|not dağılımı|assessment methods)\b/i
/* etiket (rakamsız, en çok 40 karakter) + en az iki sayı, sonrasında yazı yok */
const ORNEK_TABLO_SATIRI_RE = /^[^\d:→=]{0,40}?(?:\s+-?\d+(?:[.,]\d+)?%?){2,}\s*$/

/** Metindeki sayılar (sırasıyla). Yıl (1500-2099) ve sayfa/slayt numarası gibi tek başına satırlar sayılmaz. */
export function ornekSayilari(s: string): string[] {
  const out: string[] = []
  const t = String(s || '').replace(/^[ \t]*\d+[.)][ \t]+/gm, '') // madde numarası sayı değildir
  for (const m of t.matchAll(/(?<![\w.,])(\d+(?:[.,]\d+)?)(%?)(?![\w])/g)) {
    const v = m[1].replace(',', '.')
    if (/^\d{4}$/.test(v) && +v >= 1500 && +v <= 2099) continue
    out.push(v + m[2])
  }
  return out
}

function ornekBolumle(metin: string): { sayfa: number | null; metin: string }[] {
  const t = String(metin || '').replace(/\r\n/g, '\n')
  const isaret = /^[ \t]*-{2,}\s*(?:PAGE|SAYFA|SLAYT|SLIDE)\s*(\d+)\s*-{2,}[ \t]*$/gim
  const parcalar: { sayfa: number | null; metin: string }[] = []
  const bol = (s: string, sayfa: number | null) => s.split(/\f|\n[ \t]*\n/).forEach((p) => { if (p.trim()) parcalar.push({ sayfa, metin: p.trim() }) })
  let son = 0, sayfa: number | null = null, m: RegExpExecArray | null
  while ((m = isaret.exec(t))) { bol(t.slice(son, m.index), sayfa); sayfa = +m[1]; son = m.index + m[0].length }
  bol(t.slice(son), sayfa)
  return parcalar
}

/** Kaynakta sayısal örnek içeren blokları bulur (en çok `enCok`, sayfa sırasıyla). */
export function ornekBul(metin: string, enCok = 8): OrnekBlok[] {
  const bulunan: OrnekBlok[] = [], gorulen = new Set<string>()
  for (const b of ornekBolumle(metin)) {
    if (b.metin.length < 60 || ORNEK_YONETIM_RE.test(b.metin)) continue
    const satirlar = b.metin.split('\n').map((l) => l.trim()).filter(Boolean)
    const ilk = satirlar.slice(0, 2).join(' ')
    /* tablo satırı: kısa bir etiket + yalnız sayılar ("Country A 2 6", "Ürün X  120  45%") */
    const tablo = satirlar.slice(1).filter((l) => l.length < 90 && ORNEK_TABLO_SATIRI_RE.test(l)).map((l) => ornekSayilari(l))
    const hesap = satirlar.filter((l) => /\d\s*(?:[×*\/+=−-]\s*\d|%|hours?\b|units?\b|saat\b|birim\b|TL\b|USD\b|EUR\b|times\b|kez\b)|[=→]\s*\d|[$€£₺]\s?\d/i.test(l)).length
    const puan = (ORNEK_ACIK_RE.test(ilk) || /\b(?:example|örnek)\s*:/i.test(b.metin) ? 2 : (ORNEK_ACIK_RE.test(b.metin) ? 1 : 0)) +
      (ORNEK_KURULUM_RE.test(b.metin) ? 2 : ORNEK_ZAYIF_KURULUM_RE.test(b.metin) ? 1 : 0) + (ORNEK_SORU_RE.test(b.metin) ? 1 : 0) + (tablo.length >= 2 ? 2 : 0) + (tablo.length >= 3 ? 1 : 0) +
      (hesap >= 4 ? 2 : hesap >= 2 ? 1 : 0)
    const sayilar = ornekSayilari(b.metin)
    /* yoğun sayılı paragraf (ders kitabı örneği: "Sold 8 bikes costing $91 ...") */
    const yogun = sayilar.length >= 10 && hesap >= 3 ? 1 : 0
    if (puan + yogun < 3 || new Set(sayilar).size < 3 || sayilar.length < 4) continue
    /* aynı tablo bir sonraki slaytta tekrar edilir ("Remember our example"): bir kez say */
    const anahtar = tablo.length >= 2 ? tablo.map((r) => r.join(' ')).join('|') : [...new Set(sayilar)].sort().join(' ')
    if (gorulen.has(anahtar)) continue
    gorulen.add(anahtar)
    bulunan.push({ baslik: satirlar[0].replace(/^[•\-–*\s]+/, '').slice(0, 90), sayfa: b.sayfa, metin: b.metin.slice(0, 1400), sayilar, satirlar: tablo, puan: puan + yogun })
  }
  return bulunan.slice(0, enCok)
}

/** Kart bu örnekleri işledi mi? Yalnız çözümlü örnekler ve tablolar sayılır (bir key_point'te
    "2" ve "4" geçmesi örneği işlemek değildir). Tablolu örnekte satır ya da sütun çiftleri
    bir öğenin sayı dizisinde ardışık bulunmalı; tablosuzda sayıların %75'i aynı öğede olmalı. */
export function ornekKapsama(ornekler: OrnekBlok[], kart: any): { bulunan: number; islenen: number; eksik: { baslik: string; sayfa: number | null }[] } {
  const ogeler = [...(Array.isArray(kart?.worked_examples) ? kart.worked_examples : []), ...(Array.isArray(kart?.tables) ? kart.tables : [])]
    .map((o) => ornekSayilari(JSON.stringify(o)))
  const ardisik = (dizi: string[], a: string, b: string) => dizi.some((x, i) => x === a && dizi[i + 1] === b)
  const islendi = (o: OrnekBlok) => ogeler.some((d) => {
    if (o.satirlar.length >= 2) {
      const ciftler = (rs: string[][]) => rs.every((r) => r.slice(1).every((v, i) => ardisik(d, r[i], v)))
      const sutunlar = o.satirlar[0].map((_, j) => o.satirlar.map((r) => r[j]).filter((v) => v != null))
      return ciftler(o.satirlar) || ciftler(sutunlar)
    }
    const hedef = [...new Set(o.sayilar)], var_ = new Set(d)
    return hedef.filter((n) => var_.has(n)).length / hedef.length >= 0.75
  })
  const eksik = ornekler.filter((o) => !islendi(o)).map((o) => ({ baslik: o.baslik, sayfa: o.sayfa }))
  return { bulunan: ornekler.length, islenen: ornekler.length - eksik.length, eksik }
}

/** Modele giden "mutlaka işle" satırı (pencere talimatının sonuna eklenir; örnek yoksa boş). */
export function ornekTalimati(ornekler: OrnekBlok[]): string {
  if (!ornekler.length) return ''
  return `\n- MUST COVER: this text contains ${ornekler.length} numerical example(s) that students are examined on: ${ornekler.map((o) => `"${o.baslik}"${o.sayfa ? ` (p.${o.sayfa})` : ''}`).join('; ')}. For EACH one write a worked_example with the source's own numbers (problem_statement gives the data, steps compare/compute, final_answer states the conclusion) and copy its data table into 'tables' — even when there is no formula.`
}

/* ---------- KAYNAK ENVANTERİ (25.11.2026): tanım, formül, liste, vurgu, öğrenme çıktısı, soru ----------
   "Önce çıkar, sonra özetle": yapay zekâ özetlerinin en sık hatası atlamaktır. Bu dedektörler
   modele bağlı değil; buldukları modele "MUST COVER" olarak gider, sonunda kartla karşılaştırılır
   (kaynakKapsama) ve ekranda kapsama karnesi olarak görünür. */
export type Envanter = {
  tanimlar: { terim: string; tanim: string; sayfa: number | null }[]
  formuller: { ifade: string; sayfa: number | null }[]
  listeler: { baslik: string; maddeler: string[]; sayfa: number | null }[]
  vurgular: { metin: string; sayfa: number | null }[]
  ciktilar: string[]
  sorular: { soru: string; sayfa: number | null }[]
  ornekler: OrnekBlok[]
}
const ENV_VURGU_RE = /^(?:[•\-–*\s]*)((?:[A-Z’'A-Z]+\s)?(?:KEY IDEA|MAIN IDEA|MAIN (?:GOAL|MESSAGE|POINT|CHANGE)|KEY (?:POINT|TAKEAWAY|MESSAGE)|BIG IDEA|IMPORTANT|REMEMBER|NOTE|TAKEAWAY|THE PROBLEM|ÖNEMLİ|DİKKAT|UNUTMA|ANA FİKİR|TEMEL FİKİR|HATIRLA))\s*[:!]\s*(.*)$/i
const ENV_CIKTI_RE = /^(?:learning (?:objectives?|outcomes?)|course objectives|objectives|öğrenme (?:çıktıları|hedefleri)|dersin (?:amaçları|hedefleri)|kazanımlar)\s*:?\s*$/i
const ENV_SORU_BASLIK_RE = /^(?:review questions|discussion questions|questions for review|exercises|problems|check your understanding|self[- ]test|sorular|tartışma soruları|alıştırmalar|değerlendirme soruları)\s*:?\s*$/i
const ENV_LISTE_BASLIK_RE = /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on)\b|\b(types?|kinds?|forms?|stages?|steps?|phases?|elements?|components?|levels?|dimensions?|principles?|concepts?|tasks?|factors?|functions?|characteristics|categories|methods?|approaches|states|sins|ps|türleri|çeşitleri|aşamaları|adımları|unsurları|öğeleri|boyutları|ilkeleri|özellikleri|görevleri|faktörleri|yöntemleri|kategorileri)\b/i
const ENV_MADDE_RE = /^(?:[•\-–*▪◦●○]|\d{1,2}[.)]|[a-h][.)])\s+(.+)$/
const ENV_TANIM_KALIP_RE = /(?:^|[.;•]\s+)((?:an?|the)\s+)?([A-Za-zÇĞİÖŞÜçğıöşü][\w’'\-]*(?:\s+[\w’'\-()]+){0,3}?)\s+(?:is|are)\s+(?:defined as|called|known as|referred to as)\s+([^.]{12,220})/i
const ENV_TANIM_IS_RE = /(?:^|[.•]\s+)(?:An?|The)\s+([a-z][\w\-]*(?:\s[a-z][\w\-]*){0,2})\s+(?:is|are)\s+((?:the|a|an|someone|something|any|one|those)\s+[^.]{12,220})/
const ENV_TANIM_TR_RE = /^([A-ZÇĞİÖŞÜ][\wçğıöşüÇĞİÖŞÜ’'\-]*(?:\s+[\wçğıöşüÇĞİÖŞÜ’'\-]+){0,3})\s*[,;:]?\s+(.{12,220}?)\s+(?:olarak tanımlanır|denir|adı verilir)\.?$/
const ENV_KOLON_RE = /^(?:[•\-–*▪]\s*)?([A-ZÇĞİÖŞÜ][\w’'\-/()&çğıöşüÇĞİÖŞÜ]*(?:\s+[\w’'\-/()&çğıöşüÇĞİÖŞÜ]+){0,4})\s*[:–—]\s+(.{18,240})$/
const ENV_KOLON_YASAK_RE = /^(?:country|step|note|example|source|figure|table|chapter|week|lecture|slide|page|q\d|answer|key|main|remember|image|photo|picture|caption|topic|section|unit|objective|important|how|why|what|then|so|now|consider|suppose|assume|e\.g|i\.e|ex|grade|mid-?term|final|ders|hafta|örnek|kaynak|sayfa|şekil|tablo|soru|cevap)\b/i

function envNorm(s: string): string {
  return String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9= +*/^-]/g, ' ').replace(/\s+/g, ' ').trim()
}
function envFormulNorm(s: string): string {
  return String(s || '').replace(/\\(?:times|cdot)/g, '*').replace(/\\(?:text|mathrm|operatorname)\s*/g, '').replace(/\\[a-zA-Z]+/g, '').replace(/[×·∙]/g, '*').replace(/[−–]/g, '-').replace(/[{}\s$\\]/g, '').toLowerCase()
}

/** Kaynak metinden envanter çıkarır. Her kategori sayfa sırasıyla, tekrarsız, sınırlı. */
export function kaynakEnvanteri(metin: string): Envanter {
  const env: Envanter = { tanimlar: [], formuller: [], listeler: [], vurgular: [], ciktilar: [], sorular: [], ornekler: ornekBul(metin, 8) }
  const gor = new Set<string>()
  const ilkKez = (k: string) => { const n = envNorm(k); if (!n || gor.has(n)) return false; gor.add(n); return true }
  /* satırlar sayfa numarasıyla tek dizide (başlık ile maddeleri arasında boş satır olabiliyor);
     PDF'in kırdığı satırlar birleştirilir: küçük harfle başlayan satır öncekinin devamıdır */
  const satir: string[] = [], sayfaOf: (number | null)[] = [], yonetimOf: boolean[] = []
  for (const b of ornekBolumle(metin)) {
    const yon = ORNEK_YONETIM_RE.test(b.metin)
    for (const ham of b.metin.split('\n')) {
      const l = ham.trim(); if (!l || /^\d{1,3}$/.test(l)) continue
      const onceki = satir[satir.length - 1]
      if (onceki && sayfaOf[satir.length - 1] === b.sayfa && /^[a-zçğıöşü(]/.test(l) && !/[.:?!;]$/.test(onceki) && onceki.length > 25 && !ENV_MADDE_RE.test(l)) { satir[satir.length - 1] = onceki + ' ' + l; continue }
      satir.push(l); sayfaOf.push(b.sayfa); yonetimOf.push(yon)
    }
  }
  {
    for (let i = 0; i < satir.length; i++) {
      const l = satir[i], b = { sayfa: sayfaOf[i] }, yonetim = yonetimOf[i]
      /* hocanın vurgusu: "KEY IDEA:" satırı; metin boşsa sonraki satır(lar) */
      const v = l.match(ENV_VURGU_RE)
      if (v) {
        let t = v[2].trim()
        if (t.length < 12 && satir[i + 1] && !ENV_VURGU_RE.test(satir[i + 1])) t = (t + ' ' + satir[i + 1]).trim()
        if (t.length >= 8 && ilkKez('v:' + t)) env.vurgular.push({ metin: t.slice(0, 260), sayfa: b.sayfa })
        continue
      }
      /* öğrenme çıktıları ve soru bölümü başlıkları: altındaki maddeler */
      if (ENV_CIKTI_RE.test(l) || ENV_SORU_BASLIK_RE.test(l)) {
        const cikti = ENV_CIKTI_RE.test(l)
        for (let j = i + 1; j < satir.length; j++) {
          const m = satir[j].match(ENV_MADDE_RE); const t = (m ? m[1] : satir[j]).trim()
          if (!m && j > i + 1 && !/^(will|to|be able|explain|describe)/i.test(t)) break
          if (t.length < 8) continue
          if (cikti) { if (ilkKez('c:' + t)) env.ciktilar.push(t.slice(0, 200)) }
          else if ((/\?\s*$/.test(t) || /^(explain|describe|discuss|define|compare|calculate|compute|show|list|identify|açıklayınız|tartışınız|hesaplayınız|karşılaştırınız)\b/i.test(t)) && ilkKez('s:' + t)) env.sorular.push({ soru: t.slice(0, 240), sayfa: b.sayfa })
          else if (!cikti && !/\?\s*$/.test(t)) break
        }
        continue
      }
      /* soru: '?' ile biten, en az 4 kelime; retorik "How?" / "So..." değil */
      if (/\?\s*$/.test(l) && l.split(/\s+/).length >= 4 && l.length <= 240 && !yonetim) {
        const t = l.replace(ENV_MADDE_RE, '$1').trim()
        if (ilkKez('s:' + t)) env.sorular.push({ soru: t, sayfa: b.sayfa })
      }
      /* formül: '=' + (işlem işareti ya da sembol sol taraf); sayısal örnek satırı değil */
      if (/=/.test(l) && l.length <= 160 && !/https?:|www\./.test(l) && !/^[A-E]\)\s/.test(l) && !((l.match(/=/g) || []).length >= 2 && /,/.test(l) && !/[+×*/^√Σ−]/.test(l))) {
        const ik = l.indexOf('='), ikn = l.lastIndexOf(':', ik)
        const parca = (ikn >= 0 ? l.slice(ikn + 1) : l).replace(ENV_MADDE_RE, '$1').trim()
        const [sol, ...sag] = parca.split('=')
        const sagM = sag.join('=').trim()
        const sembolSol = /^\s*(?:[A-ZΔΣ](?:[A-Z0-9_/'’ΔΣ]{0,4}|[a-z])|[a-zπλμσαβ](?:_?\w)?|[A-Z][a-z]?\([a-z]\))\s*$/.test(sol) || (/[+×*/^√Σ∫−]/.test(sol) && sol.length <= 30 && sol.trim().split(/\s+/).length <= 5)
        /* OCR bozuntusu (∫ yerine "/", "cosædx"): formül sayılmaz; o belgelerde formülü görsel okuma hattı çıkarıyor */
        const bozuk = /^\s*\//.test(parca) || /[^\x20-\x7E×·∙−–ΔΣπλμσαβθ√∫≤≥≠²³’]/.test(parca)
        const islemli = /[+×*/^√Σ∫−]|\s-\s/.test(parca) || /\\frac|\\sum/.test(parca)
        const sadeceSayi = /^\s*[$€£₺]?\s*\d[\d.,]*\s*%?\s*[a-zA-Zçşğüöı]{0,8}\s*$/.test(sagM)
        if (sol && sagM && sembolSol && !bozuk && (islemli || /^[A-Z][A-Za-z/]{0,5}$/.test(sol.trim())) && !sadeceSayi && ilkKez('f:' + envFormulNorm(parca)))
          env.formuller.push({ ifade: parca.slice(0, 140), sayfa: b.sayfa })
      }
      /* tanım: "X is defined as/called…", "A market is the set of…", "X: …", Türkçe "…denir" */
      if (!yonetim) {
        let terim = '', tanim = ''
        const k = l.match(ENV_TANIM_KALIP_RE) || l.match(ENV_TANIM_IS_RE)
        const tr = l.match(ENV_TANIM_TR_RE)
        const kol = l.match(ENV_KOLON_RE)
        const sonraki = satir[i + 1] || ''
        const basTerim = l.length <= 40 && !/[:?.!=]/.test(l) && l.split(/\s+/).length <= 4 && /^[A-ZÇĞİÖŞÜ]/.test(l) && !ENV_MADDE_RE.test(l) ? envNorm(l) : ''
        if (k) { terim = (k.length === 4 ? k[2] : k[1]).trim(); tanim = (k.length === 4 ? k[3] : k[2]).trim() }
        else if (basTerim && basTerim.length >= 4 && sonraki.split(/\s+/).length >= 8 && envNorm(sonraki).includes(basTerim) && /\b(when|if|is|are|means|refers|occurs|happens|describes|olduğunda|demektir|ifade eder)\b/i.test(sonraki)) { terim = l; tanim = sonraki }
        else if (tr) { terim = tr[1].trim(); tanim = tr[2].trim() }
        else if (kol && !KOLON_DEGIL(kol[1], kol[2])) { terim = kol[1].trim(); tanim = kol[2].trim() }
        tanim = tanim.replace(/^[•\-–*▪]\s*/, '')
        { const ic = tanim.match(/^([A-Z][\w\-]*(?:\s[a-z][\w\-]*){0,2})\s+(?:is|are)\s+(.{12,})$/); if (ic && /definition|tanım/i.test(terim)) { terim = ic[1]; tanim = ic[2] } }
        if (terim && tanim && terim.split(/\s+/).length <= 5 && tanim.split(/\s+/).length >= 4 && ilkKez('t:' + terim))
          env.tanimlar.push({ terim: terim.slice(0, 70), tanim: tanim.slice(0, 240), sayfa: b.sayfa })
      }
      /* numaralı liste / sınıflandırma: kısa başlık + en az 3 kısa madde */
      if (!yonetim && l.length <= 70 && !ENV_MADDE_RE.test(l) && !/[=(]|^\(|data from|source:/i.test(l) && (ENV_LISTE_BASLIK_RE.test(l) || /[:?]\s*$/.test(l))) {
        const maddeler: string[] = []
        for (let j = i + 1; j < satir.length && maddeler.length < 12; j++) {
          const m = satir[j].match(ENV_MADDE_RE)
          if (!m) { if (maddeler.length && satir[j].length < 60 && /^[–\-]\s/.test(satir[j])) continue; break }
          maddeler.push(m[1].replace(/\s+/g, ' ').trim().slice(0, 90))
        }
        const kisa = maddeler.length ? maddeler.reduce((t, x) => t + x.length, 0) / maddeler.length <= 70 : false
        if (maddeler.length >= (ENV_LISTE_BASLIK_RE.test(l) ? 3 : 4) && kisa && ilkKez('l:' + l)) env.listeler.push({ baslik: l.replace(/:\s*$/, '').replace(/^[•\-–*\s]+/, '').slice(0, 80), maddeler, sayfa: b.sayfa })
      }
    }
  }
  env.tanimlar = env.tanimlar.slice(0, 30); env.formuller = env.formuller.slice(0, 15); env.listeler = env.listeler.slice(0, 12)
  env.vurgular = env.vurgular.slice(0, 20); env.ciktilar = env.ciktilar.slice(0, 12); env.sorular = env.sorular.slice(0, 20)
  return env
}
/** "Country A: 2 hours", "Paid: TV" gibi tanım olmayan iki nokta satırları */
function KOLON_DEGIL(terim: string, tanim: string): boolean {
  if (ENV_KOLON_YASAK_RE.test(terim)) return true
  if (/^\d|^[$€£₺]/.test(tanim) || ornekSayilari(tanim).length >= 2) return true
  if (/^[A-ZÇĞİÖŞÜ\s\-]{4,}$/.test(terim) && terim.split(/\s+/).length > 4) return true // uzun BÜYÜK HARF başlık
  return false
}

/** Envanterin kartta karşılığı var mı? Kart dili kaynaktan farklıysa yalnız dilden bağımsız
    kategoriler (formül, örnek) ve İngilizce aslı parantez içinde yazılmış terimler ölçülür;
    öteki kategoriler "olcum: 'dil'" ile işaretlenir ve ekran sayıyı "kaynakta N" diye gösterir. */
export function kaynakKapsama(env: Envanter, kart: any, ayniDil: boolean): any {
  const metin = envNorm(JSON.stringify([kart?.summary, kart?.summary_executive, kart?.key_terms, kart?.key_points, kart?.sections, kart?.quiz_questions, kart?.tables, kart?.formulas, kart?.worked_examples, kart?.cloze_cards]))
  const terimler = (Array.isArray(kart?.key_terms) ? kart.key_terms : []).map((t: any) => envNorm(String(t?.term || '')))
  const duz = (v: any): string => typeof v === 'string' ? v : Array.isArray(v) ? v.map(duz).join(' ') : v && typeof v === 'object' ? Object.values(v).map(duz).join(' ') : ''
  const formuller = envFormulNorm(duz([kart?.formulas, kart?.worked_examples, kart?.key_points, kart?.key_terms]))
  const kelimeler = (s: string) => envNorm(s).split(' ').filter((w) => w.length >= 4)
  const icinde = (s: string, oran: number) => { const k = kelimeler(s); return !k.length || k.filter((w) => metin.includes(w)).length / k.length >= oran }
  const sonuc = (adlar: string[], tamam: (i: number) => boolean, olcum = 'sozcuk') => {
    const eksik: string[] = []; let n = 0
    adlar.forEach((a, i) => { if (tamam(i)) n++; else eksik.push(a) })
    return { bulunan: adlar.length, islenen: n, eksik: eksik.slice(0, 12), olcum }
  }
  const terimVar = (t: string) => { const n = envNorm(t); return terimler.some((x: string) => x.includes(n) || (n.length > 5 && n.includes(x) && x.length > 3)) || (ayniDil && metin.includes(n)) }
  const ok = ornekKapsama(env.ornekler, kart)
  const kt = Array.isArray(kart?.key_terms) ? kart.key_terms : []
  const parantezli = kt.length > 0 && kt.filter((t: any) => /\([^)]{3,}\)/.test(String(t?.term || ''))).length / kt.length >= 0.5
  return {
    tanimlar: ayniDil || parantezli ? sonuc(env.tanimlar.map((t) => t.terim), (i) => terimVar(env.tanimlar[i].terim), ayniDil ? 'sozcuk' : 'terim') : sonuc(env.tanimlar.map((t) => t.terim), () => false, 'dil'),
    formuller: sonuc(env.formuller.map((f) => f.ifade), (i) => {
      const ham = env.formuller[i].ifade, f = envFormulNorm(ham).replace(/[()]/g, ''), kf = formuller.replace(/[()]/g, '')
      /* "Q/L = Output per Unit of Labor": sağ taraf sözcük → sembolün kartta geçmesi yeter (dil bağımsız) */
      if (!/[+×*/^√Σ∫−\d]/.test(ham.split('=').slice(1).join('='))) return kf.includes(envFormulNorm(ham.split('=')[0]))
      return kf.includes(f) || kf.includes(f.split('=').reverse().join('='))
    }, 'formul'),
    listeler: ayniDil ? sonuc(env.listeler.map((l) => l.baslik), (i) => env.listeler[i].maddeler.filter((m) => icinde(m, 0.6)).length / env.listeler[i].maddeler.length >= 0.7) : sonuc(env.listeler.map((l) => l.baslik), () => false, 'dil'),
    vurgular: ayniDil ? sonuc(env.vurgular.map((v) => v.metin), (i) => icinde(env.vurgular[i].metin, 0.6)) : sonuc(env.vurgular.map((v) => v.metin), () => false, 'dil'),
    /* öğrenme çıktıları çoğu zaman bütün dersin listesidir (bu bölümde olmayan konular da var): eksik sayılmaz */
    ciktilar: { bulunan: env.ciktilar.length, islenen: env.ciktilar.length, eksik: [], olcum: 'bilgi' },
    sorular: ayniDil ? sonuc(env.sorular.map((s) => s.soru), (i) => icinde(env.sorular[i].soru, 0.6)) : sonuc(env.sorular.map((s) => s.soru), () => false, 'dil'),
    ornekler: { bulunan: ok.bulunan, islenen: ok.islenen, eksik: ok.eksik.map((e) => e.baslik), olcum: 'sayi' }
  }
}

/** Kaynağın dili kabaca: İngilizce işlev sözcükleri mi, Türkçe harfler mi ağır basıyor */
export function kaynakDili(metin: string): 'en' | 'tr' {
  const t = String(metin || '').slice(0, 20000).toLowerCase()
  const en = (t.match(/\b(the|and|of|is|are|to|in|with|for)\b/g) || []).length
  const tr = (t.match(/[çğışöü]/g) || []).length + 3 * (t.match(/\b(ve|bir|bu|ile|için|olarak|olan)\b/g) || []).length
  return tr > en ? 'tr' : 'en'
}

/** Pencere talimatına eklenen envanter satırları (boş kategori yazılmaz; uzunluk sınırlı). */
export function envanterTalimati(env: Envanter, farkliDil: boolean): string {
  const k = (s: string, n: number) => s.length > n ? s.slice(0, n - 1) + '…' : s
  const satirlar: string[] = []
  if (env.tanimlar.length) satirlar.push(`definitions → key_terms (keep the source wording): ${env.tanimlar.slice(0, 14).map((t) => k(t.terim, 36)).join('; ')}`)
  if (env.formuller.length) satirlar.push(`formulas → formulas (latex, every variable explained): ${env.formuller.slice(0, 6).map((f) => k(f.ifade, 50)).join(' | ')}`)
  if (env.listeler.length) satirlar.push(`numbered lists → keep EVERY item (as a table or key_point): ${env.listeler.slice(0, 6).map((l) => `${k(l.baslik, 40)} (${l.maddeler.length})`).join('; ')}`)
  if (env.vurgular.length) satirlar.push(`the lecturer's emphasised ideas → key_points: ${env.vurgular.slice(0, 8).map((v) => '"' + k(v.metin, 60) + '"').join('; ')}`)
  if (env.ciktilar.length) satirlar.push(`learning outcomes → make sure each is answered somewhere: ${env.ciktilar.slice(0, 6).map((c) => k(c, 45)).join('; ')}`)
  if (env.sorular.length) satirlar.push(`the document's own questions → quiz_questions with answers: ${env.sorular.slice(0, 6).map((s) => k(s.soru, 60)).join(' | ')}`)
  if (!satirlar.length) return ''
  /* pencere çıktı tavanı bu satırın uzunluğu kadar kısalır: 1500 karakterde kes */
  satirlar.splice(0, satirlar.length, ...satirlar.map((x) => k(x, 420)))
  return `\n- SOURCE INVENTORY (must all appear in the output):\n  * ${satirlar.join('\n  * ')}${farkliDil ? '\n  * the output language differs from the source: write each key_term as "translated term (original term)"' : ''}`
}
/* KAYNAK ENVANTERİ SONU */

/** Deste istemine giden envanter: formül, liste (maddeleriyle), vurgu, tanım, soru, çıktı. */
export function envanterDokumu(env: Envanter): string {
  const p: string[] = []
  if (env.vurgular.length) p.push("LECTURER'S EMPHASIS:\n" + env.vurgular.slice(0, 12).map((v) => `- ${v.metin}${v.sayfa ? ' (p.' + v.sayfa + ')' : ''}`).join('\n'))
  if (env.formuller.length) p.push('FORMULAS:\n' + env.formuller.slice(0, 8).map((f) => '- ' + f.ifade).join('\n'))
  if (env.listeler.length) p.push('NUMBERED LISTS:\n' + env.listeler.slice(0, 8).map((l) => `- ${l.baslik} (${l.maddeler.length}): ${l.maddeler.join(' | ')}`).join('\n'))
  if (env.tanimlar.length) p.push('DEFINITIONS:\n' + env.tanimlar.slice(0, 20).map((t) => `- ${t.terim}: ${t.tanim}`).join('\n'))
  if (env.sorular.length) p.push("DOCUMENT'S QUESTIONS:\n" + env.sorular.slice(0, 10).map((q) => '- ' + q.soru).join('\n'))
  if (env.ciktilar.length) p.push('LEARNING OUTCOMES:\n' + env.ciktilar.slice(0, 8).map((c) => '- ' + c).join('\n'))
  return p.length ? '\n\n=== SOURCE INVENTORY (found in the lecture; cover all of it) ===\n' + p.join('\n\n') : ''
}

/* ---------------- eksik tamamlama (kaynak envanteri) ---------------- */
export const TAMAMLA_TALIMATI = (tr: boolean) => `You complete a student's study card with what it MISSED from the lecture. You get the lecture's inventory (definitions, formulas, numbered lists, the lecturer's emphasised ideas, the document's own questions, numerical examples) and what the card already has.
Return ONLY JSON: {"key_terms": [{"term": "...", "definition": "..."}], "formulas": [{"name": "...", "latex": "...", "variables": [{"symbol": "...", "meaning": "..."}]}], "key_points": ["..."], "tables": [{"title": "...", "headers": ["..."], "rows": [["..."]]}], "quiz_questions": [{"question": "...", "answer": "..."}], "worked_examples": [{"title": "...", "problem_statement": "...", "steps": ["..."], "final_answer": "..."}]}
Rules:
- Add ONLY items the card does not already cover (same idea in other words = covered). Never repeat an existing item.
- Language: ${tr ? 'Turkish; write key terms as "Türkçe terim (English original)" and keep formulas and symbols as in the source' : 'English, keeping the source wording'}.
- definitions → key_terms (one-sentence definition from the source); formulas → formulas (valid LaTeX, explain every variable); numbered lists → one table per list (headers ["#", "Item", "Meaning"], EVERY item as a row); emphasised ideas → key_points (one sentence each); the document's questions → quiz_questions with correct answers from the source; numerical examples → worked_examples with the source's exact numbers (3-6 steps) and their data table in tables.
- Never invent numbers, names or facts that are not in the inventory or examples.`

export function tamamlaIstemi(env: Envanter, kapsama: any, kart: any): string {
  const eksik = (ad: string) => kapsama?.[ad]?.olcum === 'dil' ? null : new Set((kapsama?.[ad]?.eksik || []) as string[])
  const sec = <T>(ad: string, liste: T[], anahtar: (x: T) => string) => { const e = eksik(ad); return e ? liste.filter((x) => e.has(anahtar(x))) : liste }
  const p: string[] = []
  const t = sec('tanimlar', env.tanimlar, (x) => x.terim); if (t.length) p.push('DEFINITIONS:\n' + t.map((x) => `- ${x.terim}: ${x.tanim}`).join('\n'))
  const f = sec('formuller', env.formuller, (x) => x.ifade); if (f.length) p.push('FORMULAS:\n' + f.map((x) => '- ' + x.ifade).join('\n'))
  const l = sec('listeler', env.listeler, (x) => x.baslik); if (l.length) p.push('NUMBERED LISTS:\n' + l.map((x) => `- ${x.baslik}: ${x.maddeler.join(' | ')}`).join('\n'))
  const v = sec('vurgular', env.vurgular, (x) => x.metin); if (v.length) p.push("LECTURER'S EMPHASIS:\n" + v.map((x) => '- ' + x.metin).join('\n'))
  const q = sec('sorular', env.sorular, (x) => x.soru); if (q.length) p.push("DOCUMENT'S QUESTIONS:\n" + q.map((x) => '- ' + x.soru).join('\n'))
  const okE = new Set((kapsama?.ornekler?.eksik || []) as string[]), o = env.ornekler.filter((x) => okE.has(x.baslik))
  if (o.length) p.push('NUMERICAL EXAMPLES:\n' + o.map((x, i) => `=== EXAMPLE ${i + 1}${x.sayfa ? ' (p.' + x.sayfa + ')' : ''} ===\n${x.metin}`).join('\n\n'))
  const ad = (v: any, k: string) => (Array.isArray(v) ? v : []).map((x: any) => str(x?.[k] ?? x, 90)).filter(Boolean)
  const var_ = [`key_terms: ${ad(kart.key_terms, 'term').join('; ')}`, `formulas: ${ad(kart.formulas, 'name').join('; ')}`, `tables: ${ad(kart.tables, 'title').join('; ')}`,
    `worked_examples: ${ad(kart.worked_examples, 'title').join('; ')}`, `quiz_questions: ${ad(kart.quiz_questions, 'question').join(' | ')}`, `key_points: ${ad(kart.key_points, '').join(' | ').slice(0, 3000)}`]
  return `=== LECTURE INVENTORY (possibly missing from the card) ===\n${p.join('\n\n')}\n\n=== THE CARD ALREADY HAS ===\n${var_.join('\n')}`
}

export function tamamlaTemizle(v: any) {
  const o = ornekCiktisiTemizle(v)
  return {
    key_terms: dizi(v?.key_terms, 30).map((t) => ({ term: str(t?.term, 120), definition: str(t?.definition, 500) })).filter((t) => t.term && t.definition),
    formulas: dizi(v?.formulas, 15).map((f) => ({ name: str(f?.name, 120), latex: str(f?.latex, 400), variables: dizi(f?.variables, 12).map((x) => ({ symbol: str(x?.symbol, 40), meaning: str(x?.meaning, 200) })).filter((x) => x.symbol) })).filter((f) => f.latex),
    key_points: dizi(v?.key_points, 25).map((k) => str(k, 400)).filter(Boolean),
    quiz_questions: dizi(v?.quiz_questions, 20).map((q) => ({ question: str(q?.question, 400), answer: str(q?.answer, 500) })).filter((q) => q.question && q.answer),
    tables: o.tables, worked_examples: o.worked_examples
  }
}

/** Eklenecekleri karta yazar; aynı terim/soru/formül/başlık ikinci kez eklenmez. */
export function birlesik(kart: any, ek: ReturnType<typeof tamamlaTemizle>) {
  const n = (s: unknown) => String(s || '').toLocaleLowerCase('tr').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const alanlar: any = {}, eklenen: Record<string, number> = {}
  const ekle = (alan: string, anahtar: (x: any) => string) => {
    const eski = Array.isArray(kart?.[alan]) ? kart[alan] : []
    const gor = new Set(eski.map((x: any) => n(anahtar(x))))
    const yeni = ((ek as any)[alan] as any[]).filter((x) => { const k = n(anahtar(x)); if (!k || gor.has(k)) return false; gor.add(k); return true })
    eklenen[alan] = yeni.length
    if (yeni.length) alanlar[alan] = [...eski, ...yeni]
  }
  ekle('key_terms', (x) => x.term); ekle('formulas', (x) => x.latex || x.name); ekle('key_points', (x) => x); ekle('tables', (x) => x.title)
  ekle('quiz_questions', (x) => x.question); ekle('worked_examples', (x) => x.title)
  return { alanlar, eklenen }
}

/* ---------------- eksik örnek çıkarıcı ---------------- */
export const ORNEK_TALIMATI = `You turn numerical examples from a lecture into exam-ready worked examples. Return ONLY JSON:
{"worked_examples": [{"title": "...", "problem_statement": "the setup with ALL the source's data", "steps": ["one comparison or calculation per step, with the numbers"], "final_answer": "the conclusion"}], "tables": [{"title": "...", "headers": ["..."], "rows": [["..."]]}]}
Rules: one worked_example per EXAMPLE block, in order; use the source's exact numbers and units, never invent or change a number; 3-6 steps; if the example has a data table, also copy it into "tables" (first column = row label); if a step uses a rule (e.g. "with L/Q, lower is better"), state it.`

export function ornekCiktisiTemizle(v: any): { worked_examples: any[]; tables: any[] } {
  const we = dizi(v?.worked_examples, 8).map((w) => ({
    title: str(w?.title, 140), problem_statement: str(w?.problem_statement, 1200),
    steps: dizi(w?.steps, 10).map((x) => str(x, 400)).filter(Boolean), final_answer: str(w?.final_answer, 500)
  })).filter((w) => w.title && w.steps.length && w.final_answer)
  const tb = dizi(v?.tables, 8).map((t) => ({
    title: str(t?.title, 140), headers: dizi(t?.headers, 8).map((h) => str(h, 60)),
    rows: dizi(t?.rows, 20).map((r) => dizi(r, 8).map((c) => str(c, 80))).filter((r) => r.length)
  })).filter((t) => t.rows.length && t.headers.length)
  return { worked_examples: we, tables: tb }
}

/* ---------------- başlık ---------------- */
export const BASLIK_TALIMATI = `From the first pages of a university course document, return ONLY a JSON object:
{"ders": "course name, e.g. Marketing Management, or empty", "bolum": "chapter/week/unit label, e.g. Chapter 1 or Week 9, or empty", "baslik": "the chapter or topic title WITHOUT the label, e.g. Defining Marketing for the New Realities"}
Copy the wording used in the document (keep its language). Never return a semester, date, university, instructor or "Course Introduction" as baslik. If there is no explicit title, write the main topic in max 8 words.`

export function baslikTemizle(v: any): { baslik: string; ders: string; bolum: string } {
  const t = (x: unknown, n: number) => str(x, n).replace(/\s+/g, ' ').replace(/^["'“”]+|["'“”]+$/g, '').trim()
  let baslik = t(v?.baslik, 140), bolum = t(v?.bolum, 40)
  const ders = t(v?.ders, 80)
  /* model etiketi başlığa da yazarsa ayır: "Chapter 1: Defining..." */
  const m = baslik.match(/^((?:chapter|ch\.?|week|unit|lecture|bölüm|hafta|ünite|ders)\s*\d+[a-z]?)\s*[:.\-–—]\s*(.+)$/i)
  if (m) { bolum = bolum || m[1]; baslik = m[2] }
  if (/^(course introduction|introduction|giriş|ders tanıtımı)$/i.test(baslik)) baslik = ''
  return { baslik, ders, bolum }
}

/* ---------------- PDF ---------------- */
/* Tarayıcıdan gelen HTML yalnız slayt belgesi olabilir; betik ve olay öznitelikleri
   atılır (Cloudflare'in tarayıcısında bizim adımıza kod çalışmasın). */
export function htmlTemizle(html: string): string | null {
  if (typeof html !== 'string' || html.length > HTML_SINIRI) return null
  if (!/^<!doctype html>/i.test(html.trim()) || !/class="oz-s[ "]/.test(html)) return null
  return html
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<script\b[^>]*>/gi, '')
    .replace(/<(iframe|object|embed|frame|frameset|base|form)\b[^>]*>/gi, '')
    .replace(/<meta\b[^>]*http-equiv[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
}

async function cloudflarePdf(html: string): Promise<{ pdf: Uint8Array; ms: string } | { hata: string; durum: number }> {
  const hesap = String(Deno.env.get('CF_ACCOUNT_ID') || '').trim()
  const anahtar = String(Deno.env.get('CF_API_TOKEN') || '').trim()
  if (!hesap || !anahtar) return { hata: 'pdf_kapali', durum: 501 }
  const govde = JSON.stringify({
    html,
    pdfOptions: { printBackground: true, preferCSSPageSize: true },
    gotoOptions: { waitUntil: 'networkidle0', timeout: 30000 }
  })
  /* Ürünün adı "Browser Rendering" → "Browser Run" oldu (2026); eski yol da denenir. */
  for (const yol of ['browser-run', 'browser-rendering']) {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${hesap}/${yol}/pdf`, {
      method: 'POST', headers: { Authorization: `Bearer ${anahtar}`, 'Content-Type': 'application/json' }, body: govde
    })
    if (res.status === 404 && yol === 'browser-run') continue
    const buf = new Uint8Array(await res.arrayBuffer())
    const pdfMi = buf.length > 4 && buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 // %PDF
    if (res.ok && pdfMi) return { pdf: buf, ms: res.headers.get('X-Browser-Ms-Used') || '?' }
    const metin = new TextDecoder().decode(buf.slice(0, 300))
    console.warn(`ozet-slayt Cloudflare ${yol} ${res.status}: ${metin}`)
    return { hata: `cloudflare ${res.status}`, durum: res.status === 429 ? 429 : 502 }
  }
  return { hata: 'cloudflare yol bulunamadi', durum: 502 }
}

/* ==========================================================================
   ZENGİN DESTE (26.12.2026) — plan → bölüm bölüm üretim → bitir
   NEDEN: "Week 5" (Computing for Finance) destesi hem inceydi hem yanlış sayı taşıyordu:
   nakit akışları kaynakta yalnız ekran görüntüsündeydi, model görmeyince uydurdu (XIRR %12,34);
   75.000 $'lık birikim hedefi krediye döndü; YIELD ve XNPV örnekleri hiç girmedi; "p.8"ler tahmindi.
     islem:'plan'   dosya + özet + görseller → konu planı (olgu, formül, örnek, hata) + imzalı bilet
     islem:'bolum'  planın birkaç konusu için slaytlar (istemci paylaştırır, süre sınırına takılmaz)
     islem:'bitir'  eksik olgular, model cevap, sorular, cevap anahtarı, son tekrar; kaydeder
   Kural: özet kanıt DEĞİLDİR; sayı ancak dosyada/görselde geçiyorsa ya da kodla hesaplanıyorsa kalır.
   ========================================================================== */

/* ---------- hesap motoru: Excel benzeri ifade → sayı (eval yok, bilinmeyen her şey null) ---------- */
type HD = number | string | HD[]
const gunNo = (s: string): number => { const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s.trim()); if (!m) return NaN; const t = Date.UTC(+m[1], +m[2] - 1, +m[3]); return new Date(t).getUTCDate() === +m[3] ? Math.round(t / 864e5) : NaN }
const duzle = (a: HD[]): number[] => a.flatMap((x): number[] => Array.isArray(x) ? duzle(x) : [typeof x === 'string' ? gunNo(x) : x])
function kokBul(f: (r: number) => number, alt = -0.9999, ust = 10): number {
  let on = alt, fo = f(alt)
  for (let i = 1; i <= 400; i++) {
    const x = i <= 200 ? alt + (1 - alt) * i / 200 : 1 + (ust - 1) * (i - 200) / 200, fx = f(x)
    if (Number.isFinite(fo) && Number.isFinite(fx) && fo * fx <= 0) { let a = on, b = x, fa = fo; for (let k = 0; k < 200; k++) { const c = (a + b) / 2, fc = f(c); if (fa * fc <= 0) b = c; else { a = c; fa = fc } } return (a + b) / 2 }
    on = x; fo = fx
  }
  return NaN
}
const fPmt = (r: number, n: number, pv: number, fv = 0, t = 0) => r === 0 ? -(pv + fv) / n : -(pv * Math.pow(1 + r, n) + fv) * r / ((Math.pow(1 + r, n) - 1) * (1 + r * t))
const fFv = (r: number, n: number, p: number, pv = 0, t = 0) => r === 0 ? -(pv + p * n) : -(pv * Math.pow(1 + r, n) + p * (1 + r * t) * (Math.pow(1 + r, n) - 1) / r)
const fIpmt = (r: number, k: number, n: number, pv: number, fv = 0, t = 0) => { if (k < 1 || k > n) return NaN; if (t === 1 && k === 1) return 0; const v = fFv(r, k - 1, fPmt(r, n, pv, fv, t), pv, t) * r; return t === 1 ? v / (1 + r) : v }
const xnpv = (r: number, v: number[], d: number[]) => v.length !== d.length ? NaN : v.reduce((t, x, i) => t + x / Math.pow(1 + r, (d[i] - d[0]) / 365), 0)
/* 30/360 US; öteki gün sayımları hesaplanmaz (null) */
const g360 = (a: number, b: number) => { const x = new Date(a * 864e5), y = new Date(b * 864e5); const d1 = Math.min(30, x.getUTCDate()); let d2 = y.getUTCDate(); if (d2 === 31 && d1 === 30) d2 = 30; return (y.getUTCFullYear() - x.getUTCFullYear()) * 360 + (y.getUTCMonth() - x.getUTCMonth()) * 30 + d2 - d1 }
const ayGeri = (g: number, ay: number) => { const d = new Date(g * 864e5), y = d.getUTCFullYear(), m = d.getUTCMonth() - ay, son = (yy: number, mm: number) => new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate(); const gun = d.getUTCDate() === son(y, d.getUTCMonth()) ? son(y, m) : Math.min(d.getUTCDate(), son(y, m)); return Math.round(Date.UTC(y, m, gun) / 864e5) }
function kupon(s: number, m: number, f: number): { n: number; dsc: number; a: number; e: number } | null {
  if (!(m > s) || ![1, 2, 4].includes(f)) return null
  let n = 0, k = m; while (k > s && n < 800) { n++; k = ayGeri(m, n * 12 / f) }
  const e = 360 / f, a = g360(k, s); return { n, dsc: e - a, a, e }
}
function tahvil(s: number, m: number, c: number, y: number, itfa: number, f: number): { fiyat: number; sure: number } {
  const k = kupon(s, m, f); if (!k) return { fiyat: NaN, sure: NaN }
  let p = 0, ag = 0
  for (let i = 1; i <= k.n; i++) { const t = i - 1 + k.dsc / k.e, v = (100 * c / f + (i === k.n ? itfa : 0)) / Math.pow(1 + y / f, t); p += v; ag += v * t / f }
  return { fiyat: p - 100 * c / f * k.a / k.e, sure: ag / p }
}
const normC = (z: number): number => { /* seri + kuyruk: 1e-12 civarı */ const a = Math.abs(z); if (a > 38) return z > 0 ? 1 : 0; let s = a, t = a; if (a < 6) { for (let i = 1; i < 300; i++) { t *= a * a / (2 * i + 1); s += t; if (t < 1e-17 * s) break } const v = 0.5 + s * Math.exp(-a * a / 2) / Math.sqrt(2 * Math.PI); return z >= 0 ? v : 1 - v } const q = Math.exp(-a * a / 2) / (a * Math.sqrt(2 * Math.PI)); return z >= 0 ? 1 - q : q }
const ort = (a: number[]) => a.reduce((t, x) => t + x, 0) / a.length
const vary = (a: number[], d: number) => { const m = ort(a); return a.reduce((t, x) => t + (x - m) ** 2, 0) / (a.length - d) }
const kombi = (n: number, k: number) => { let v = 1; for (let i = 1; i <= k; i++) v = v * (n - k + i) / i; return Math.round(v) }
const kovar = (x: number[], y: number[]) => { const a = ort(x), b = ort(y); return x.reduce((t, v, i) => t + (v - a) * (y[i] - b), 0) }
const ISLEV: Record<string, (a: HD[]) => number> = (() => {
  const s = (g: (...x: number[]) => number) => (a: HD[]) => a.some(Array.isArray) ? NaN : g(...duzle(a))
  const l = (g: (x: number[]) => number) => (a: HD[]) => { const d = duzle(a); return d.length ? g(d) : NaN }
  const iki = (g: (x: number[], y: number[]) => number) => (a: HD[]) => { const x = duzle([a[0]]), y = duzle([a[1]]); return x.length === y.length && x.length > 1 ? g(x, y) : NaN }
  const b0 = (b: number | undefined, v: () => number) => b === undefined || b === 0 ? v() : NaN
  const t: Record<string, (a: HD[]) => number> = {
    PMT: s(fPmt), FV: s(fFv), IPMT: s(fIpmt), PPMT: s((r, k, n, pv, fv, ty) => k < 1 || k > n ? NaN : fPmt(r, n, pv, fv, ty) - fIpmt(r, k, n, pv, fv, ty)),
    PV: s((r, n, p, fv = 0, ty = 0) => r === 0 ? -(fv + p * n) : -(fv + p * (1 + r * ty) * (Math.pow(1 + r, n) - 1) / r) / Math.pow(1 + r, n)),
    NPER: s((r, p, pv, fv = 0, ty = 0) => { const q = p * (1 + r * ty) / r; return r === 0 ? -(pv + fv) / p : Math.log((q - fv) / (pv + q)) / Math.log(1 + r) }),
    RATE: s((n, p, pv, fv = 0, ty = 0) => kokBul((r) => Math.abs(r) < 1e-12 ? pv + p * n + fv : pv * Math.pow(1 + r, n) + p * (1 + r * ty) * (Math.pow(1 + r, n) - 1) / r + fv, -0.5, 1.5)),
    DATE: s((y, m, d) => Number.isInteger(y) && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? Math.round(Date.UTC(y, m - 1, d) / 864e5) : NaN),
    EFFECT: s((r, n) => Math.pow(1 + r / n, n) - 1),
    NPV: (a) => { const [r, ...v] = duzle(a); return v.reduce((t, x, i) => t + x / Math.pow(1 + r, i + 1), 0) },
    IRR: (a) => { const v = duzle([a[0]]); return v.some((x) => x > 0) && v.some((x) => x < 0) ? kokBul((r) => v.reduce((t, x, i) => t + x / Math.pow(1 + r, i), 0)) : NaN },
    XNPV: (a) => xnpv(duzle([a[0]])[0], duzle([a[1]]), duzle([a[2]])),
    XIRR: (a) => { const v = duzle([a[0]]), d = duzle([a[1]]); return v.length === d.length && v.some((x) => x > 0) && v.some((x) => x < 0) ? kokBul((r) => xnpv(r, v, d)) : NaN },
    DURATION: s((st, m, c, y, f, b) => b0(b, () => tahvil(st, m, c, y, 100, f).sure)), MDURATION: s((st, m, c, y, f, b) => b0(b, () => tahvil(st, m, c, y, 100, f).sure / (1 + y / f))),
    PRICE: s((st, m, c, y, r, f, b) => b0(b, () => tahvil(st, m, c, y, r, f).fiyat)), YIELD: s((st, m, c, p, r, f, b) => b0(b, () => kokBul((y) => tahvil(st, m, c, y, r, f).fiyat - p, -0.5, 5))),
    SUM: l((d) => d.reduce((x, y) => x + y, 0)), PRODUCT: l((d) => d.reduce((x, y) => x * y, 1)), COUNT: l((d) => d.length), MIN: l((d) => Math.min(...d)), MAX: l((d) => Math.max(...d)), AVERAGE: l(ort),
    MEDIAN: l((d) => { const q = [...d].sort((x, y) => x - y), n = q.length; return n % 2 ? q[(n - 1) / 2] : (q[n / 2 - 1] + q[n / 2]) / 2 }),
    'VAR.S': l((d) => vary(d, 1)), 'VAR.P': l((d) => vary(d, 0)), 'STDEV.S': l((d) => Math.sqrt(vary(d, 1))), 'STDEV.P': l((d) => Math.sqrt(vary(d, 0))),
    SUMPRODUCT: iki((x, y) => x.reduce((q, v, i) => q + v * y[i], 0)), CORREL: iki((x, y) => kovar(x, y) / Math.sqrt(kovar(x, x) * kovar(y, y))),
    SLOPE: iki((y, x) => kovar(x, y) / kovar(x, x)), INTERCEPT: iki((y, x) => ort(y) - kovar(x, y) / kovar(x, x) * ort(x)),
    'NORM.S.DIST': s((z, c = 1) => c ? normC(z) : Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI)), 'NORM.DIST': s((x, m, sd, c = 1) => c ? normC((x - m) / sd) : Math.exp(-(((x - m) / sd) ** 2) / 2) / (sd * Math.sqrt(2 * Math.PI))),
    'NORM.S.INV': s((p) => p > 0 && p < 1 ? kokBul((z) => normC(z) - p, -9, 9) : NaN),
    FACT: s((n) => { let v = 1; for (let i = 2; i <= n && i < 171; i++) v *= i; return v }), COMBIN: s((n, k) => k > n || n > 1000 ? NaN : kombi(n, k)), PERMUT: s((n, k) => { let v = 1; for (let i = 0; i < k && i < 1000; i++) v *= n - i; return v }),
    'BINOM.DIST': s((k, n, p, c = 0) => { if (n > 1000 || k > n) return NaN; let v = 0; for (let i = c ? 0 : k; i <= k; i++) v += kombi(n, i) * p ** i * (1 - p) ** (n - i); return v }),
    SQRT: s(Math.sqrt), EXP: s(Math.exp), LN: s(Math.log), LOG10: s(Math.log10), LOG: s((x, b = 10) => Math.log(x) / Math.log(b)), ABS: s(Math.abs), POWER: s(Math.pow), ROUND: s((x, n = 0) => Math.round((x + Number.EPSILON) * 10 ** n) / 10 ** n), SIN: s(Math.sin), COS: s(Math.cos), TAN: s(Math.tan), PI: () => Math.PI
  }
  return Object.assign(t, { STDEV: t['STDEV.S'], STDEVP: t['STDEV.P'], VAR: t['VAR.S'], VARP: t['VAR.P'], NORMSDIST: t['NORM.S.DIST'], NORMDIST: t['NORM.DIST'], NORMSINV: t['NORM.S.INV'], BINOMDIST: t['BINOM.DIST'], MEAN: t.AVERAGE })
})()
/** İfadeyi hesaplar. ara: yol üstündeki ara değerler (0.05/12 gibi) — adımlarda geçen sayıları tanımak için. */
export function hesapla(ifade: unknown, ara: number[] = []): number | null {
  const t = String(ifade ?? '').trim().replace(/^=/, '').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/[$€£₺]/g, '')
  if (!t || t.length > 900) return null
  const p = t.match(/"[^"]*"|'[^']*'|\d+(?:\.\d+)?(?:e[+-]?\d+)?|\.\d+|[A-Za-z][A-Za-z0-9.]*|[-+*\/^(){}\[\],;%]|\s+|./gi)?.filter((x) => x.trim()) || []
  let i = 0, derin = 0
  const say = (v: HD): number => { if (Array.isArray(v)) throw 0; const n = typeof v === 'string' ? gunNo(v) : v; if (!Number.isFinite(n)) throw 0; return n }
  const topla = (): HD => { let v = carp(); while (p[i] === '+' || p[i] === '-') { const o = p[i++], b = say(carp()); v = o === '+' ? say(v) + b : say(v) - b; ara.push(v) } return v }
  const carp = (): HD => { let v = eksi(); while (p[i] === '*' || p[i] === '/') { const o = p[i++], b = say(eksi()); v = o === '*' ? say(v) * b : say(v) / b; ara.push(v) } return v }
  const eksi = (): HD => { if (p[i] === '-') { i++; return -say(eksi()) } if (p[i] === '+') { i++; return eksi() } return us() }
  const us = (): HD => { const a = tek(); if (p[i] === '^') { i++; const v = Math.pow(say(a), say(eksi())); ara.push(v); return v } return a }
  const liste = (son: string): HD[] => { const o: HD[] = []; if (p[i] === son) { i++; return o } for (;;) { o.push(topla()); const x = p[i++]; if (x === son) return o; if (x !== ',' && x !== ';') throw 0 } }
  const tek = (): HD => {
    if (++derin > 400) throw 0
    const x = p[i++]; let v: HD
    if (x === undefined) throw 0
    if (x === '(') { v = topla(); if (p[i++] !== ')') throw 0 }
    else if (x === '{' || x === '[') return liste(x === '{' ? '}' : ']')
    else if (/^["']/.test(x)) { const g = x.slice(1, -1); if (!Number.isFinite(gunNo(g))) throw 0; return g }
    else if (/^[\d.]/.test(x)) v = +x
    else if (/^[A-Za-z]/.test(x)) {
      const ad = x.toUpperCase()
      if (ad === 'TRUE') v = 1; else if (ad === 'FALSE') v = 0
      else { if (p[i++] !== '(' || !Object.prototype.hasOwnProperty.call(ISLEV, ad)) throw 0; v = ISLEV[ad](liste(')')); if (!Number.isFinite(v)) throw 0; ara.push(v) }
    } else throw 0
    while (p[i] === '%') { i++; v = say(v) / 100; ara.push(v) }
    return v
  }
  try { const v = say(topla()); return i === p.length ? v : null } catch { return null }
}

/* ---------- sayı kimliği: "75,000" · "3.240,20" · "5%" — belirsiz ayraçta iki okuma da denenir ---------- */
export type Sayi = { ham: string; v: number[]; ond: number; yuzde: boolean }
export function sayiBul(metin: unknown): Sayi[] {
  const o: Sayi[] = [], t = String(metin ?? '').replace(/[\u00a0\u202f]/g, ' ')
  for (const m of t.matchAll(/(?<![\p{L}\d_])(\d{1,3}(?: \d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)*)(\s?%)?(?!\d)/gu)) {
    /* terim içi rakam ("COVID-19", "H2O", "3D") sayı değildir */
    const on = t.slice(Math.max(0, m.index! - 2), m.index!), arka = t.slice(m.index! + m[0].length, m.index! + m[0].length + 1)
    if (/\p{L}-$/u.test(on) || (/\p{L}/u.test(arka) && !m[2] && /^\d+$/.test(m[1]))) continue
    const h = m[1].replace(/ /g, ''), v: number[] = [], ek = (s: string) => { const n = +s; if (Number.isFinite(n) && !v.includes(n)) v.push(n) }
    const nk = h.lastIndexOf('.'), vg = h.lastIndexOf(','); let ond = 0
    if (nk >= 0 && vg >= 0) { const d = Math.max(nk, vg); ek(h.slice(0, d).replace(/[.,]/g, '') + '.' + h.slice(d + 1)); ond = h.length - d - 1 }
    else if (nk >= 0 || vg >= 0) {
      const a = nk >= 0 ? '.' : ',', k = h.split(a)
      if (k.length > 2) { ek(k.join('')) }
      else { ond = k[1].length; const bin = k[1].length === 3 && /^[1-9]\d{0,2}$/.test(k[0]); if (a === ',' && bin) { ek(k.join('')); ek(k.join('.')) } else { ek(k.join('.')); if (bin) ek(k.join('')) } }
    } else ek(h)
    if (v.length) o.push({ ham: m[0], v, ond, yuzde: !!m[2] })
  }
  return o
}
export type Kume = { k: number[] }
export function kumeKur(...metinler: unknown[]): Kume { const s = new Set<number>(); for (const m of metinler) for (const x of sayiBul(m)) for (const v of x.v) s.add(v); return { k: [...s] } }
const uyar = (s: Sayi, k: number) => s.v.some((v) => { const e = 0.5 * 10 ** -s.ond + 1e-9 * Math.max(1, Math.abs(v)), a = Math.abs(k), tam = s.ond === 0 ? (Number.isInteger(k) || a >= 100 ? 1e-9 * Math.max(1, v) + (Number.isInteger(k) ? 0 : 0.5) : 1e-9) : e; return Math.abs(v - a) <= tam || (s.yuzde && Math.abs(v / 100 - a) <= e / 100) || (!s.yuzde && Math.abs(v * 100 - a) <= 1e-9 * Math.max(1, a)) })
export const sayiVar = (s: Sayi, kume: Kume, ek: number[] = []) => (s.ond === 0 && !s.yuzde && s.v[0] <= 12) || kume.k.some((k) => uyar(s, k)) || ek.some((k) => uyar(s, k))
/** Satırdaki "5 × 12 = 60" gibi eşitlikler: sol taraf dayanaklıysa ve hesap tutuyorsa sağ taraf da dayanaklı. */
export function satirTuret(l: string, kume: Kume, ek: number[]): void {
  const p = l.replace(/→|⇒/g, '=').split(/[=≈]/)
  for (let i = 0; i + 1 < p.length; i++) {
    const m = p[i].match(/[-−\d.,()%+*\/×÷·^\s$€£₺]+$/); if (!m) continue
    const sol = m[0].trim(), sag = sayiBul(p[i + 1])[0]
    if (!sag || !/\d\s*[)%]*\s*[-−+*\/×÷·^]\s*[(\s$€£₺]*\d/.test(sol) || sayiBul(p[i + 1])[0].ham !== p[i + 1].replace(/^[\s$€£₺+\-−(]*/, '').slice(0, sag.ham.length)) continue
    const uy = sayiBul(sol); if (!uy.every((s) => sayiVar(s, kume, ek))) continue
    let duz = sol; for (const s of uy) duz = duz.replace(s.ham, s.v[0] + (s.yuzde ? '%' : ''))
    const v = hesapla(duz); if (v !== null && uyar(sag, v)) ek.push(v)
  }
}
const cumleBol = (m: string) => m.split(/(?<=[.!?])\s+(?=[\p{Lu}"“(*])/u)
/** Dayanaksız sayı taşıyan cümleyi atar (paragraf düzeni korunur). */
export function metinSuz(m: string, kume: Kume, ek: number[], at: string[]): string {
  return m.split('\n').map((par) => cumleBol(par).filter((c) => { satirTuret(c, kume, ek); const ok = sayiBul(c).every((s) => sayiVar(s, kume, ek)); if (!ok) at.push(c.slice(0, 160)); return ok }).join(' ')).join('\n').replace(/\n{3,}/g, '\n\n').trim()
}
const sayiYaz = (v: number, birim: string) => { const a = Math.abs(v), yz = birim === '%', x = yz ? a * 100 : a, n = x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: x < 1 && !yz ? 4 : 2 }), b = /^[$€£₺]$/.test(birim); return (v < 0 ? '-' : '') + (b ? birim : '') + n + (yz ? '%' : (!b && birim ? ' ' + birim : '')) }

/* ---------- slayt doğrulama ---------- */
const SABIT = [24, 30, 52, 100, 252, 360, 365]
export type Rapor = { atilan: string[]; hesap: number; celiski: { metin: string; tr: string; kaynak: string }[] }
export function slaytDogrula(s: any, kume: Kume, r: Rapor, iki = true): any | null {
  const ek: number[] = [], var_ = (m: string) => { satirTuret(m, kume, ek); return sayiBul(m).every((x) => sayiVar(x, kume, ek)) }
  const tut = (m: string) => { if (!m) return ''; if (var_(m)) return m; r.atilan.push(m.slice(0, 160)); return '' }
  const tr = (m: string) => m && var_(m) ? m : ''
  const uzun = (m: string) => m ? metinSuz(m, kume, ek, r.atilan) : ''
  if (s.tur === 'alistirma') {
    /* alıştırmanın verisi yenidir (kaynakta aranmaz); cevabı ya kodla hesaplanır ya da sayı taşımaz */
    s.sorular = s.sorular.filter((q: any) => {
      const a: number[] = [], v = q.hesap ? hesapla(q.hesap, a) : null, kendi: Kume = { k: [...kume.k, ...kumeKur(q.soru).k] }
      if (v !== null) { if (!sayiBul(q.cevap).some((x) => uyar(x, v))) q.cevap = sayiYaz(v, q.birim); else if (!sayiBul(q.cevap).every((x) => sayiVar(x, kendi, [...a, v]))) q.cevap = sayiYaz(v, q.birim); q.kontrol = 'hesap'; r.hesap++; return true }
      q.hesap = ''; const e: number[] = []; satirTuret(q.cevap, kendi, e)
      const ok = sayiBul(q.cevap).every((x) => sayiVar(x, kendi, e)); if (!ok) r.atilan.push(String(q.soru).slice(0, 160)); return ok
    })
    return s.sorular.length ? s : null
  }
  if (s.tur === 'cozum') {
    /* ifadedeki sayılar da kaynaktan (ya da takvim sabiti) olmalı; uydurma veriyle doğru hesap doğru sayılmaz */
    const ara: number[] = [], v = s.hesap && sayiBul(s.hesap.replace(/[,;]/g, ' ; ')).every((x) => sayiVar(x, kume, SABIT)) ? hesapla(s.hesap, ara) : null
    const veri = JSON.stringify(s.veri.satirlar) + ' ' + s.soru, saglam = sayiBul(veri).every((x) => sayiVar(x, kume, v !== null ? ara : []))
    if (!saglam) { r.atilan.push(s.baslik + ': ' + s.soru.slice(0, 120)); return null }
    if (v !== null) ek.push(...ara, v)
    s.adimlar = s.adimlar.map(tut).filter(Boolean)
    if (!s.adimlar.length) return null
    const ss = sayiBul(s.sonuc)
    if (v !== null) {
      if (ss.some((x) => uyar(x, v))) { s.kontrol = 'hesap'; r.hesap++ }
      else if (ss.length && ss.some((x) => kume.k.some((k) => uyar(x, k)) && !(x.ond === 0 && x.v[0] <= 12))) {
        const y = sayiYaz(v, s.birim), k = ss.find((x) => kume.k.some((q) => uyar(x, q)))!.ham
        s.kontrol = 'farkli'
        s.not = { tur: 'uyari', simge: '⚠️', baslik: iki ? 'Check this result' : 'Bu sonucu kontrol et', metin: iki ? `The lecture prints ${k}, but these inputs give ${y}. Redo the steps yourself.` : `Ders notunda ${k} yazıyor ama bu verilerle ${y} çıkıyor. Adımları kendin de yap.`, tr: iki ? `Ders notunda ${k} yazıyor, bu verilerle ${y} çıkıyor.` : '' }
        r.celiski.push({ metin: iki ? `${s.baslik}: the lecture prints ${k}; the same inputs give ${y}.` : `${s.baslik}: ders notunda ${k}; aynı verilerle ${y} çıkıyor.`, tr: iki ? `Ders notundaki sonuç ${k}, aynı verilerle hesap ${y}.` : '', kaynak: s.kaynak })
      } else { s.sonuc = (iki ? 'Result: ' : 'Sonuç: ') + sayiYaz(v, s.birim); s.sonuc_tr = ''; s.kontrol = 'hesap'; r.hesap++ }
    } else { s.hesap = ''; if (!s.sonuc || !var_(s.sonuc)) { r.atilan.push(s.sonuc.slice(0, 160)); return null } s.kontrol = ss.length ? 'kaynak' : '' }
    s.sonuc_tr = tr(s.sonuc_tr)
    if (s.not && s.kontrol !== 'farkli') { s.not.metin = uzun(s.not.metin); if (!s.not.metin) s.not = null }
    return s
  }
  const kart = (k: any) => { k.metin = uzun(k.metin); k.maddeler = k.maddeler.map(tut).filter(Boolean); k.tr = tr(k.tr); return k.metin || k.maddeler.length ? k : null }
  s.baslik_tr = tr(s.baslik_tr); if (!var_(s.baslik)) return null
  if (s.not) { s.not.metin = uzun(s.not.metin); s.not.tr = tr(s.not.tr); if (!s.not.metin) s.not = null }
  if (s.kartlar) s.kartlar = s.kartlar.map(kart).filter(Boolean)
  if (s.tur === 'kartlar') { s.ornek = uzun(s.ornek); if (!s.kartlar.length) return null }
  if (s.tur === 'surec') { s.adimlar = s.adimlar.filter((a: any) => tut(a.baslik + ' ' + a.metin)).map((a: any) => ({ ...a, tr: tr(a.tr) })); if (s.adimlar.length < 2) return null }
  if (s.tur === 'tablo') { const kal = s.satirlar.map((x: string[]) => !!tut(x.join(' | '))); s.satir_tr = s.satir_tr.filter((_: string, i: number) => kal[i]); s.satirlar = s.satirlar.filter((_: string[], i: number) => kal[i]); if (!s.satirlar.length) return null }
  if (s.tur === 'vurgu' || s.tur === 'dikkat') { s.maddeler = s.maddeler.filter((m: any) => tut(m.metin)).map((m: any) => ({ ...m, tr: tr(m.tr) })); if (s.maddeler.length < (s.tur === 'vurgu' ? 2 : 1)) return null }
  if (s.tur === 'liste') { s.maddeler = s.maddeler.filter((m: any) => tut(m.ad + ' ' + m.aciklama)); s.ipucu = tut(s.ipucu); s.ipucu_tr = s.ipucu ? s.ipucu_tr : ''; if (s.maddeler.length < 3) return null }
  if (s.tur === 'formul') { const v = hesapla(s.ornek.replace(/^e\.g\.\s*/i, '').split(/\s=\s|→/)[0], ek); if (v !== null) ek.push(v); s.ornek = uzun(s.ornek); s.ne_zaman = uzun(s.ne_zaman) }
  if (s.tur === 'hata') { s.satirlar = s.satirlar.filter((h: any) => tut([h.yanlis, h.dogru, h.neden].join(' '))); if (!s.satirlar.length) return null }
  if (s.tur === 'olay') { s.kutular = s.kutular.map((k: any) => ({ ...k, metin: uzun(k.metin), tr: tr(k.tr) })).filter((k: any) => k.metin); if (s.kutular.length < 2) return null }
  if (s.tur === 'ornek') { s.metin = uzun(s.metin); s.ek = uzun(s.ek); if (s.yan) s.yan.maddeler = s.yan.maddeler.map(tut).filter(Boolean); if (s.metin.length < 80) return null }
  if (s.tur === 'sorular') { s.sorular = s.sorular.filter((q: any) => tut(q.soru)).map((q: any) => ({ ...q, ipucu: tut(q.ipucu), tr: tr(q.tr) })); if (!s.sorular.length) return null }
  if (s.tur === 'tekrar') { s.kutular = s.kutular.filter((k: any) => tut(k.metin)).map((k: any) => ({ ...k, tr: tr(k.tr) })); if (!s.kutular.length) return null }
  return s
}

/* ---------- kaynak: sayfa numaralı metin + görseller ---------- */
/** document_chunks.page_start → "--- PAGE n ---" (ornekBul/kaynakEnvanteri bu işareti zaten okur). */
export function belgeKur(parcalar: any[], sinir = BELGE_SINIRI): string {
  let son: unknown = null
  return (parcalar || []).map((r) => { const s = Number(r?.page_start) || null, is = s && s !== son ? `--- PAGE ${s} ---\n` : ''; son = s ?? son; return is + String(r?.text || '') }).join('\n\n').slice(0, sinir)
}
/** Excel söz dizimi: "=PMT(rate, nper, pv, [fv], [type])" — envanterin sembolik formül kuralı bunu görmüyordu. */
export function islevBul(metin: string): { ifade: string; sayfa: number | null }[] {
  const o: { ifade: string; sayfa: number | null }[] = [], gor = new Set<string>()
  for (const b of ornekBolumle(metin)) for (const m of b.metin.replace(/\s+/g, ' ').matchAll(/=\s*([A-Z][A-Z0-9.]{1,15})\s*\(([^()=]{3,170})\)/g)) {
    if (gor.has(m[1]) || !/\p{L}{2,}/u.test(m[2]) || !/,/.test(m[2])) continue
    gor.add(m[1]); o.push({ ifade: `=${m[1]}(${m[2].replace(/\s*,\s*/g, ', ').replace(/\[\s*/g, '[').replace(/\s*\]/g, ']').trim()})`, sayfa: b.sayfa })
  }
  return o.slice(0, 15)
}
const b64 = (u: Uint8Array): string => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }
const GORSEL_EN_COK = 14, GORSEL_TOPLAM = 9_000_000, DOSYA_EN_COK = 30_000_000, PDF_EN_COK = 13_000_000
export type Gorseller = { parcalar: any[]; adet: number; gelen: string }
/** PPTX: slaytlarda kullanılan resimler (logo/arka plan ve küçük simgeler hariç), slayt numarasıyla. */
export async function pptxGorsel(veri: ArrayBuffer): Promise<Gorseller> {
  const zip = await JSZip.loadAsync(veri), aday: { yol: string; no: number; puan: number }[] = [], say = new Map<string, number>()
  const adlar = Object.keys(zip.files).filter((a) => /^ppt\/slides\/slide\d+\.xml$/.test(a)).sort((a, b) => +a.match(/\d+/)![0] - +b.match(/\d+/)![0]).slice(0, 150)
  for (const a of adlar) {
    const no = +a.match(/\d+/)![0], rel = await zip.file(`ppt/slides/_rels/slide${no}.xml.rels`)?.async('string') || ''
    const xml = await zip.file(a)!.async('string'), metin = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(' ')
    for (const yol of new Set([...rel.matchAll(/Target="\.\.\/(media\/[^"]+\.(?:png|jpe?g|webp))"/gi)].map((m) => 'ppt/' + m[1]))) {
      say.set(yol, (say.get(yol) || 0) + 1)
      aday.push({ yol, no, puan: (/result|below|following|shown|data|example|formula|table|figure|chart|sonuç|aşağı|tablo|şekil|örnek|veri|grafik/i.test(metin) ? 2 : 0) + (metin.length < 250 ? 1 : 0) })
    }
  }
  const secilen: { no: number; tur: string; u: Uint8Array }[] = []; let toplam = 0
  for (const x of aday.filter((x) => say.get(x.yol)! <= 2).sort((a, b) => b.puan - a.puan || a.no - b.no)) {
    if (secilen.length >= GORSEL_EN_COK) break
    const u = await zip.file(x.yol)?.async('uint8array'); if (!u || u.length < 6000 || u.length > 3_000_000 || toplam + u.length > GORSEL_TOPLAM) continue
    if (secilen.some((s) => s.no === x.no && s.u.length === u.length)) continue
    toplam += u.length; secilen.push({ no: x.no, u, tur: /\.png$/i.test(x.yol) ? 'image/png' : /\.webp$/i.test(x.yol) ? 'image/webp' : 'image/jpeg' })
  }
  secilen.sort((a, b) => a.no - b.no)
  return { adet: secilen.length, gelen: 'pptx', parcalar: secilen.flatMap((s) => [{ text: `[IMAGE on page ${s.no}]` }, { inlineData: { mimeType: s.tur, data: b64(s.u) } }]) }
}
async function gorselTopla(service: any, docs: any[]): Promise<Gorseller> {
  const bos: Gorseller = { parcalar: [], adet: 0, gelen: '' }, d = docs[0]
  try {
    if (docs.length !== 1 || !d?.storage_path || Number(d.file_size) > DOSYA_EN_COK) return bos
    const ad = String(d.file_name || d.storage_path).toLowerCase(), pdf = ad.endsWith('.pdf') || /pdf/.test(d.mime_type || ''), pptx = ad.endsWith('.pptx') || /presentationml/.test(d.mime_type || '')
    if (!pdf && !pptx) return bos
    const { data: blob, error } = await service.storage.from('documents').download(d.storage_path)
    if (error || !blob) return bos
    const veri = await blob.arrayBuffer()
    if (pptx) return await pptxGorsel(veri)
    return veri.byteLength > PDF_EN_COK ? bos : { adet: 1, gelen: 'pdf', parcalar: [{ text: '[THE ORIGINAL FILE: read its tables, screenshots, charts and equations]' }, { inlineData: { mimeType: 'application/pdf', data: b64(new Uint8Array(veri)) } }] }
  } catch (e) { console.warn('ozet-slayt gorsel okunamadi:', String((e as any)?.message || e).slice(0, 120)); return bos }
}

/* ---------- konu planı ---------- */
export const DERS_TURU = ['sayisal', 'sozel', 'yazilim', 'karma']
export const PLAN_TALIMATI = `You prepare the CONTENT PLAN of a university study deck. You get the lecture file's text (with "--- PAGE n ---" marks), images from it, an automatic inventory and a study summary written earlier by another AI.
Return ONLY one JSON object:
{"ders": "course · week/chapter", "baslik": "the real topic (max 8 words)", "baslik_tr": "Turkish title", "alt": "author or textbook line, else empty", "simge": "one emoji", "ders_turu": "sayisal" | "sozel" | "yazilim" | "karma",
 "gorseller": [{"sayfa": 12, "tur": "tablo" | "grafik" | "ekran" | "formul" | "sema", "okunan": "everything readable: every cell, label, formula and number, copied exactly"}],
 "konular": [{"ad": "topic name", "ad_tr": "Turkish name", "simge": "emoji", "yildiz": 1-3,
   "olgular": [{"metin": "one complete fact in one sentence (max 35 words)", "sayfa": 3}],
   "formuller": [{"ifade": "formula or function syntax exactly as in the lecture", "ad": "name", "sayfa": 3}],
   "ornekler": [{"baslik": "short name", "soru": "what is asked, with ALL given data", "sonuc": "the result printed in the lecture, or empty if none is readable", "sayfa": 5}],
   "hatalar": ["a mistake, error condition, exception or confusion the lecture warns about"]}],
 "celiskiler": [{"metin": "a place where the lecture contradicts itself or is clearly mistaken, and why", "tr": "Turkish", "sayfa": 21}]}
ders_turu: sayisal = calculations/formulas dominate; yazilim = Excel functions, code or software use; sozel = concepts, theories, cases, law, history; karma = a real mix.
RULES
- SOURCE PRIORITY: the file (text and images) is the only evidence. The summary only helps you see what matters; it may contain invented numbers. If the summary and the file disagree, follow the file. Never copy a number that is not in the file.
- COVER EVERYTHING: 3-10 topics in lecture order. Go through the file page by page; every definition, purpose, argument, rule, condition, exception, comparison, number, example and "things to remember" item becomes an "olgu", "formul", "ornek" or "hata" of some topic. 6-14 olgular per topic. Do not merge two different facts.
- EXAMPLES: list every example of the lecture. Read its data from the images when the text says "shown below". If the data cannot be read, write the example with the words "data not readable" in "soru" and NO invented numbers.
- Distinguish what is asked: a loan to repay is not a savings goal, a population is not a sample, a cause is not a correlation.
- "olgular", "formuller", "ornekler", "hatalar" are written in the language of the file; "*_tr" and "tr" in Turkish. No opinions about teachers. JSON only.`

const kokler = (m: unknown) => [...new Set(envNorm(String(m || '')).split(' ').filter((w) => w.length >= 4))]
const oran = (a: string[], kume: Set<string>) => a.length ? a.filter((w) => kume.has(w)).length / a.length : 0
/** Olgunun geçtiği sayfayı metinden bulur (modelin yazdığı numaraya güvenilmez); bulunamazsa 0. */
export function sayfaBul(metin: string, sayfalar: { no: number; k: Set<string> }[]): number {
  const k = kokler(metin); let en = 0, no = 0
  for (const s of sayfalar) { const o = oran(k, s.k); if (o > en + 1e-9) { en = o; no = s.no } }
  return en >= 0.6 ? no : 0
}
export function sayfaDizini(belge: string): { no: number; k: Set<string> }[] {
  const m = new Map<number, string>(); for (const b of ornekBolumle(belge)) if (b.sayfa) m.set(b.sayfa, (m.get(b.sayfa) || '') + ' ' + b.metin)
  return [...m].map(([no, t]) => ({ no, k: new Set(kokler(t)) }))
}
export function planTemizle(v: any, belge: string, islevler: { ifade: string; sayfa: number | null }[] = []): any {
  const say = (x: unknown) => { const n = Math.round(Number(x) || 0); return n > 0 && n < 2000 ? n : 0 }
  const gorseller = dizi(v?.gorseller, 20).map((g) => ({ sayfa: say(g?.sayfa), tur: str(g?.tur, 12), okunan: str(g?.okunan, 1500) })).filter((g) => g.okunan)
  const kume = kumeKur(belge, ...gorseller.map((g) => g.okunan)), dizin = sayfaDizini(belge), uydurma: string[] = []
  const dayanak = (m: string) => { const ek: number[] = []; satirTuret(m, kume, ek); const ok = !belge || sayiBul(m).every((s) => sayiVar(s, kume, ek)); if (!ok) uydurma.push(m.slice(0, 200)); return ok }
  const yer = (m: string, s: unknown) => sayfaBul(m, dizin) || say(s)
  const konular = dizi(v?.konular, 10).map((k) => ({
    ad: str(k?.ad, 80), ad_tr: str(k?.ad_tr, 90), simge: str(k?.simge, 8), yildiz: Math.max(1, yildizSay(k?.yildiz)),
    olgular: dizi(k?.olgular, 16).map((o) => ({ metin: str(o?.metin ?? o, 320), sayfa: yer(str(o?.metin ?? o, 320), o?.sayfa) })).filter((o) => o.metin && dayanak(o.metin)),
    formuller: dizi(k?.formuller, 5).map((f) => ({ ifade: str(f?.ifade ?? f, 180), ad: str(f?.ad, 80), sayfa: say(f?.sayfa) })).filter((f) => f.ifade && dayanak(f.ifade)),
    ornekler: dizi(k?.ornekler, 5).map((o) => ({ baslik: str(o?.baslik, 100), soru: str(o?.soru, 700), sonuc: str(o?.sonuc, 200), sayfa: yer(str(o?.soru, 700), o?.sayfa) })).filter((o) => o.baslik && dayanak(o.soru)).map((o) => ({ ...o, sonuc: dayanak(o.sonuc) ? o.sonuc : '' })),
    hatalar: dizi(k?.hatalar, 8).map((h) => str(h, 260)).filter((h) => h && dayanak(h))
  })).filter((k) => k.ad && (k.olgular.length + k.formuller.length + k.ornekler.length) > 0)
  /* metinde bulunan ama planda olmayan işlev söz dizimi, adını en çok anan konuya eklenir */
  for (const f of islevler) {
    const ad = f.ifade.slice(1).split('(')[0]; if (konular.some((k) => k.formuller.some((x: any) => new RegExp('(^|[^A-Z])' + ad.replace(/\./g, '\\.') + '\\s*\\(').test(x.ifade)))) continue
    const h = konular.map((k) => ({ k, n: (JSON.stringify(k).match(new RegExp('\\b' + ad.replace(/\./g, '\\.') + '\\b', 'g')) || []).length })).sort((a, b) => b.n - a.n)[0]
    if (h?.n) h.k.formuller.push({ ifade: f.ifade, ad, sayfa: f.sayfa || 0 })
  }
  return {
    ders: str(v?.ders, 80), baslik: str(v?.baslik, 140), baslik_tr: str(v?.baslik_tr, 140), alt: str(v?.alt, 140), simge: str(v?.simge, 8),
    ders_turu: DERS_TURU.includes(v?.ders_turu) ? v.ders_turu : 'karma', gorseller, konular,
    celiskiler: dizi(v?.celiskiler, 5).map((c) => ({ metin: str(c?.metin, 260), tr: str(c?.tr, 220), sayfa: say(c?.sayfa) })).filter((c) => c.metin && dayanak(c.metin)), uydurma: uydurma.slice(0, 20)
  }
}
/* Özet kartının TAM dökümü: önceki dökümde önemli noktalar, formüller ve çözüm adımları yoktu. */
export function kartDokumuTam(card: any): string {
  const p = [kartDokumu(card, 12000)], ek = (ad: string, l: string[]) => { if (l.length) p.push(ad + ':\n' + l.map((x) => '- ' + x).join('\n')) }
  ek('KEY POINTS', dizi(card?.key_points, 40).map((k) => str(typeof k === 'string' ? k : k?.text ?? k?.point, 300)).filter(Boolean))
  ek('FORMULAS', dizi(card?.formulas, 15).map((f) => [str(f?.name, 80), str(f?.latex ?? f?.formula, 200), dizi(f?.variables, 10).map((x) => `${str(x?.symbol, 30)}=${str(x?.meaning, 100)}`).join('; ')].filter(Boolean).join(' | ')))
  ek('EXAMPLE STEPS', dizi(card?.worked_examples, 8).map((w) => str(w?.title, 100) + ': ' + dizi(w?.steps, 8).map((s) => str(typeof s === 'string' ? s : [s?.description, s?.explanation, s?.calculation, s?.text].filter(Boolean).join(' '), 200)).join(' → ')))
  return p.join('\n\n').replace(/\[\d+\]/g, '').slice(0, 22000)
}

/* ---------- bölüm talimatı ---------- */
const TUR_YOL: Record<string, string> = {
  sayisal: 'QUANTITATIVE COURSE: after the idea, show the formula with every symbol, then each example fully solved with its numbers, then how to READ the result (what it means, sign, unit, what changes it). Compare similar formulas in a table (when to use which).',
  yazilim: 'EXCEL / CODE COURSE: show the exact syntax, what each argument expects (required/optional, default), an input → output example written as a full call with real values, an error table (which mistake gives which error and how to fix it), and which function to choose for which task.',
  sozel: 'VERBAL COURSE: explain each concept with its definition, why it matters and a case from the lecture; use comparison tables (criteria × concepts), cause → effect chains ("surec"), case slides ("olay") and arguments for/against. Numbers only if the lecture has them.',
  karma: 'MIXED COURSE: solve calculations step by step AND explain concepts with comparison tables, cause → effect chains and cases from the lecture.'
}
export function bolumTalimati(tur: string, uzunluk: string, ikidil: boolean): string {
  const tam = uzunluk !== 'hizli'
  return `You write the slides of some topics of a university study deck. Students study ONLY from this deck, so it must teach, not just name things.
Return ONLY JSON: {"slaytlar": [ ... ]}. Every slide: {"konu": topic number given in the plan, "tur", "etiket" (2-3 word kicker), "etiket_tr", "baslik" (max 9 words, a claim or question), "baslik_tr", "yildiz" 0-3, "kaynak": "p.N" of the main page, optional "not": {"tur": "ipucu"|"uyari"|"bilgi", "simge", "baslik", "metin" (max 35 words), "tr"}}.
SLIDE TYPES
- "kartlar": 2-4 cards {simge, baslik, alt, metin (2-3 full sentences: what it is, how it works, why it matters), maddeler (2-4 concrete points, max 18 words), tr}; optional ornek (exam-ready definition).
- "tablo": sutunlar 2-4, satirlar 3-8 (cells max 20 words, informative, no one-word cells unless codes), satir_tr.
- "formul": formul (exact syntax/formula), ad, degiskenler [{sembol, anlam (what to enter/what it means, max 16 words), tr}] for EVERY symbol, ne_zaman (1-2 sentences), ornek (one filled-in use with numbers of the lecture).
- "cozum": a solved example of the lecture. soru (all given data), veri {sutunlar, satirlar} (the given data, real numbers), adimlar (3-6 plain strings, each says what is done AND why, with the numbers), hesap (see CALCULATION), birim ("$", "%", "years"... or empty), sonuc (the result and what it means, one sentence; if the lecture's result is not readable leave it "" and the program fills it from hesap), sonuc_tr, kaynak. Shape: {"konu": 2, "tur": "cozum", "baslik": "...", "soru": "...", "veri": {"sutunlar": ["Input", "Value"], "satirlar": [["Rate", "6%"]]}, "adimlar": ["...", "..."], "hesap": "...", "birim": "$", "sonuc": "..."}
- "hata": common mistakes. satirlar 2-5 [{yanlis (what students do or the condition), dogru (the correct way or the resulting error and fix), neden (why, max 18 words)}].
- "surec": adimlar 3-6 {baslik, metin (max 24 words), tr, vurgu}; for sequences and cause → effect chains.
- "olay": a case from the lecture. kutular exactly 3-4 {baslik ("What happened", "Why", "Result", "Lesson"), metin (1-3 sentences), tr}.
- "liste": maddeler EVERY item {ad, aciklama (max 18 words), tr}, ipucu (memory trick), ipucu_tr.
- "alistirma": practice right after a solved example or concept. sorular 1-3 {soru (new situation, complete data), tr, ipucu (first step only), yildiz, cevap (short answer with the reason), hesap, birim}.
CALCULATION: "hesap" is one expression that a program evaluates to CHECK the result, e.g. "PMT(0.05/12, 24, 0, 75000, 1)", "(120-80)/80", "XIRR({-1000,300,900},{\\"2020-01-01\\",\\"2020-07-01\\",\\"2021-01-01\\"})". Decimal point, no thousands separators, ISO dates in quotes, arrays in braces; Excel function names; + - * / ^ and parentheses. Use the exact data of the question and the right roles (loan = pv, savings goal = fv). Empty string if the result is not a number. In "alistirma" every numeric question MUST have "hesap".
DEPTH: ${tam ? '3-6 slides per topic: first the idea ("kartlar": what it is, how it works, when it is used), then formula/table, EVERY example of the topic as its own "cozum" (or "olay"), then "hata" if the topic has mistakes or error conditions, and one "alistirma" per topic. Use every olgu of the plan somewhere.' : '1-2 slides per topic: the most exam-relevant idea, the formula and the best example. Keep all three-star facts.'}
${TUR_YOL[tur] || TUR_YOL.karma}
RULES
- Use only the plan, the page texts and the image readings below. Never add a number, name, date or case that is not there (except the data of "alistirma" questions). If an example's data is "not readable", do not build a "cozum" for it: explain the method in "formul" instead.
- If the lecture's printed result does not follow from its own data, still write the lecture's result in "sonuc" and the correct expression in "hesap"; the program will show the difference.
- Complete sentences, simple clear language (B1-B2 if English), technical terms exactly as in the lecture. No filler ("this is important"), no repeated content between slides.
- ${ikidil ? 'Main language = the language of the lecture. Every "tr"/"*_tr" field: natural short Turkish.' : 'Write everything in Turkish and leave every "tr"/"*_tr" field EMPTY.'} No teacher names. No markdown except **bold**.`
}
/** Bir bölümün istemi: planın o konuları + o konulara en yakın sayfa metinleri + ilgili görsel okumaları. */
export function bolumIstemi(plan: any, nolar: number[], belge: string, sinir = 26000): string {
  const secili = nolar.map((n) => ({ n, k: plan.konular[n] })).filter((x) => x.k)
  const sf = new Set<number>(secili.flatMap(({ k }) => [...k.olgular, ...k.formuller, ...k.ornekler].map((o: any) => o.sayfa).filter(Boolean)))
  const hedef = new Set(kokler(JSON.stringify(secili.map((x) => x.k))))
  const bl = ornekBolumle(belge).map((b, i) => ({ i, b, p: (b.sayfa && sf.has(b.sayfa) ? 2 : 0) + oran(kokler(b.metin), hedef) })).sort((a, b) => b.p - a.p)
  let n = 0; const al = bl.filter((x) => x.p > 0.25 && (n += x.b.metin.length) <= sinir).sort((a, b) => a.i - b.i)
  let son: number | null = null
  const metin = al.map(({ b }) => { const is = b.sayfa && b.sayfa !== son ? `--- PAGE ${b.sayfa} ---\n` : ''; son = b.sayfa; return is + b.metin }).join('\n\n')
  const gor = plan.gorseller.filter((g: any) => sf.has(g.sayfa) || oran(kokler(g.okunan), hedef) > 0.4)
  return `COURSE: ${plan.ders} — ${plan.baslik}\nALL TOPICS: ${plan.konular.map((k: any, i: number) => `${i}. ${k.ad}`).join(' | ')}\nWRITE THESE TOPICS ONLY:\n${secili.map(({ n, k }) => JSON.stringify({ konu: n, ...k })).join('\n')}` +
    (gor.length ? '\n\n=== READ FROM IMAGES ===\n' + gor.map((g: any) => `[p.${g.sayfa || '?'} ${g.tur}] ${g.okunan}`).join('\n\n') : '') + `\n\n=== PAGE TEXTS ===\n${metin || '(use the plan)'}`
}

/* ---------- kapsama: plandaki olguların kaçı slaytlarda? ---------- */
export function kapsamaOlc(plan: any, slaytlar: any[]): { bulunan: number; islenen: number; eksik: { konu: number; tur: string; metin: string; sayfa: number }[] } {
  const hep = JSON.stringify(slaytlar), k = new Set(kokler(hep)), duz = envFormulNorm(hep), eksik: any[] = []; let bulunan = 0
  const ekle = (konu: number, tur: string, metin: string, sayfa: number, ok: boolean) => { bulunan++; if (!ok) eksik.push({ konu, tur, metin, sayfa }) }
  plan.konular.forEach((t: any, i: number) => {
    for (const o of t.olgular) ekle(i, 'olgu', o.metin, o.sayfa, oran(kokler(o.metin), k) >= 0.6)
    for (const f of t.formuller) ekle(i, 'formul', f.ifade, f.sayfa, duz.includes(envFormulNorm(f.ifade)) || (/^=?[A-Z.]+\(/.test(f.ifade) && slaytlar.some((s) => s.tur === 'formul' && String(s.formul).replace(/^=/, '').split('(')[0].trim() === f.ifade.replace(/^=/, '').split('(')[0].trim())))
    for (const o of t.ornekler) if (!/not readable/i.test(o.soru)) { const sy = [...new Set(sayiBul(o.soru).map((x) => x.v[0]))].filter((x) => x > 12); ekle(i, 'ornek', `${o.baslik}: ${o.soru} ${o.sonuc}`, o.sayfa, slaytlar.some((s) => ['cozum', 'olay', 'tablo', 'kartlar'].includes(s.tur) && (sy.length ? (() => { const v = kumeKur(JSON.stringify(s)).k; return sy.filter((x) => v.includes(x)).length / sy.length >= 0.6 })() : oran(kokler(o.soru), new Set(kokler(JSON.stringify(s)))) >= 0.5))) }
    for (const h of t.hatalar) ekle(i, 'hata', h, 0, oran(kokler(h), k) >= 0.55)
  })
  return { bulunan, islenen: bulunan - eksik.length, eksik }
}
export function bitirTalimati(tur: string, uzunluk: string, ikidil: boolean): string {
  const tam = uzunluk !== 'hizli'
  return `${bolumTalimati(tur, uzunluk, ikidil).split('DEPTH:')[0]}You now FINISH the deck. Return ONLY JSON:
{"ek": [slides of the types above that teach the MISSING items, each with its "konu" number; [] if nothing is missing],
 "vurgu": {"tur": "vurgu", "etiket", "etiket_tr", "baslik", "baslik_tr", "maddeler": [5-8 {"metin": the most exam-relevant ideas of the whole lecture as full sentences, "tr"}]},
 "ornek": [${tam ? '2' : '1'} model exam answers {"tur": "ornek", "etiket", "etiket_tr", "baslik": the exam question, "baslik_tr", "metin": 3-5 short paragraphs separated by \\n\\n, 130-190 words, **bold** key terms: define, explain how it works, use an example of the lecture, conclude, "yan": {"simge", "baslik": "Answer formula", "maddeler": 3-4 short lines, "tr"}, "ek": bonus tip}],
 "sorular": {"tur": "sorular", "etiket", "etiket_tr", "baslik", "baslik_tr", "sorular": [${tam ? '6' : '4'} likely exam questions {"soru", "tr", "ipucu": keywords of the answer, "yildiz"}]},
 "tekrar": {"tur": "tekrar", "etiket", "etiket_tr", "baslik", "baslik_tr", "kutular": [8-12 {"simge", "baslik" (1-3 words), "metin" (max 22 words: the rule itself, not "important"), "tr" (max 7 words)}; last box = exam tips]}}
RULES
- Every missing "ornek" becomes a full "cozum" slide (or "olay" if it has no numbers). These come first.
- The MISSING items must really appear on the "ek" slides, in full. Group related ones; at most ${tam ? '8' : '3'} slides.
- Only facts and numbers of the plan. ${ikidil ? 'Main language = the language of the lecture; "tr" fields natural Turkish.' : 'Everything in Turkish; "tr" fields EMPTY.'} JSON only, no teacher names, no markdown except **bold**.`
}
export function bitirIstemi(plan: any, eksik: any[], slaytlar: any[]): string {
  return `COURSE: ${plan.ders} — ${plan.baslik}\n\n=== MISSING ITEMS (not on any slide yet) ===\n${[...eksik].sort((a, b) => (a.tur === 'ornek' ? 0 : 1) - (b.tur === 'ornek' ? 0 : 1)).slice(0, 40).map((e) => `- [konu ${e.konu}, ${e.tur}${e.sayfa ? ', p.' + e.sayfa : ''}] ${e.metin}`).join('\n') || '(none)'}\n\n=== PLAN ===\n${plan.konular.map((k: any, i: number) => JSON.stringify({ konu: i, ...k })).join('\n').slice(0, 40000)}\n\n=== SLIDES ALREADY WRITTEN ===\n${slaytlar.map((s) => `- (konu ${s.konu}) ${s.tur}: ${s.baslik}`).join('\n')}`
}
/** Yoğun kart slaydı ikiye bölünür (yazı küçülmesin): 3-4 kart ve toplam metin sınırı aşınca. */
export function kartBol(s: any): any[] {
  if (s.tur !== 'kartlar' || s.kartlar.length < 3) return [s]
  const n = s.kartlar.reduce((t: number, k: any) => t + k.metin.length + k.maddeler.join('').length + k.tr.length, 0)
  if (n <= (s.kartlar.length === 4 ? 1500 : 1800) - s.ornek.length - (s.not ? 200 : 0)) return [s]
  return [{ ...s, kartlar: s.kartlar.slice(0, 2), ornek: '', not: null }, { ...s, baslik: s.baslik.slice(0, 104) + ' (2)', kartlar: s.kartlar.slice(2) }]
}
/** Desteyi sıraya koyar: harita → vurgu → konular → ek → model cevap → sorular → uyarılar → cevap anahtarı → tekrar. */
export function desteDiz(plan: any, konuSlayt: any[], son: any, r: Rapor, ikidil: boolean): any[] {
  const L = (en: string, tr: string) => ({ etiket: ikidil ? en : tr, etiket_tr: ikidil ? tr : '' }), B = (en: string, tr: string) => ({ baslik: ikidil ? en : tr, baslik_tr: ikidil ? tr : '' })
  const sirali = konuSlayt.map((s, i) => ({ s, i })).sort((a, b) => a.s.konu - b.s.konu || (a.s.ek ? 1 : 0) - (b.s.ek ? 1 : 0) || a.i - b.i).map((x) => x.s)
  /* konunun alıştırması hep o konunun sonunda */
  const govde: any[] = []; for (let k = 0; k < plan.konular.length; k++) { const t = sirali.filter((s) => s.konu === k); govde.push(...t.filter((s) => s.tur !== 'alistirma').flatMap(kartBol), ...t.filter((s) => s.tur === 'alistirma')) }
  const cevaplar: any[] = []; let no = 0
  for (const s of govde) s.bolum = `${ikidil ? 'Topic' : 'Konu'} ${s.konu + 1}/${plan.konular.length} · ${plan.konular[s.konu]?.ad || ''}`
  for (const s of govde) if (s.tur === 'alistirma') for (const q of s.sorular) { q.no = ++no; cevaplar.push({ no, konu: plan.konular[s.konu]?.ad || '', cevap: q.cevap, hesap: q.kontrol === 'hesap' ? q.hesap : '' }) }
  const dikkat = [...r.celiski, ...plan.celiskiler.map((c: any) => ({ metin: c.metin, tr: c.tr, kaynak: c.sayfa ? 'p.' + c.sayfa : '' }))].filter((c, i, a) => a.findIndex((x) => x.metin === c.metin) === i).slice(0, 6)
  const cv: any[] = []; for (let i = 0; i < cevaplar.length; i += 8) cv.push({ tur: 'cevaplar', ...L('Answer Key', 'Cevap Anahtarı'), ...B('Practice answers', 'Alıştırmaların cevapları'), cevaplar: cevaplar.slice(i, i + 8) })
  return [
    { tur: 'harita', ...L('Chapter Map', 'Bölüm Haritası'), ...B(`${plan.konular.length} topics in this lecture`, `Bu derste ${plan.konular.length} konu var`), ogeler: plan.konular.map((k: any) => ({ simge: k.simge, baslik: k.ad, tr: k.ad_tr, yildiz: k.yildiz })) },
    ...(son.vurgu ? [son.vurgu] : []), ...govde, ...(son.ornek || []), ...(son.sorular ? [son.sorular] : []),
    ...(dikkat.length ? [{ tur: 'dikkat', ...L('Check This', 'Dikkat'), ...B('Points to double-check in the lecture', 'Ders notunda kontrol etmen gereken yerler'), maddeler: dikkat }] : []), ...cv, ...(son.tekrar ? [son.tekrar] : [])
  ]
}
/* bilet: planı bu sunucu yazdı mı? (plan istemciden geri gelir; HMAC, 30 dk) */
async function imza(metin: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('ozet-slayt:' + (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(metin)))].map((x) => x.toString(16).padStart(2, '0')).join('')
}
const biletYaz = async (uid: string, kart: string, uz: string, plan: string) => { const son = Date.now() + 30 * 60e3; return `${son}.${await imza([son, uid, kart, uz, plan].join('|'))}` }
const biletGecerli = async (b: string, uid: string, kart: string, uz: string, plan: string) => { const [son, z] = String(b || '').split('.'); if (!(+son > Date.now()) || !z) return false; const d = await imza([son, uid, kart, uz, plan].join('|')); let f = d.length ^ z.length; for (let i = 0; i < d.length; i++) f |= d.charCodeAt(i) ^ (z.charCodeAt(i) || 0); return f === 0 }
const BILET_SAYAC = new Map<string, number>()
/* ORTAK DESTE (26.12.2026): aynı ders dosyasını yükleyen ikinci öğrenci için model çağrılmaz.
   Anahtar, sunucunun çıkardığı ders METNİNİN özetidir (dosya adı/istemci hash'i değil: başka içerikle doldurulamaz).
   Kullanıcı kimliği ve dosya adı saklanmaz. Yalnız kapsaması iyi, çözümlü örnekleri düşmemiş deste paylaşılır. */
const ORTAK_SURUM = 1
export async function ortakAnahtar(belge: string, uz: string, ikidil: boolean): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(belge.replace(/\s+/g, ' ').trim())))
  return [ORTAK_SURUM, uz, ikidil ? 'iki' : 'tr', [...h].map((x) => x.toString(16).padStart(2, '0')).join('')].join(':')
}
export function paylasilir(plan: any, deste: any, kp: { bulunan: number; islenen: number; eksik: { tur: string }[] }, uz: string): boolean {
  const orn = plan.konular.reduce((t: number, k: any) => t + k.ornekler.filter((o: any) => !/not readable/i.test(o.soru)).length, 0)
  return deste.slaytlar.length >= (uz === 'tam' ? 12 : 7) && kp.bulunan > 0 && kp.islenen / kp.bulunan >= (uz === 'tam' ? 0.85 : 0.5) && (uz !== 'tam' || kp.eksik.filter((e) => e.tur === 'ornek').length <= orn / 3) && deste.slaytlar.some((s: any) => s.tur === 'tekrar')
}
/* ZENGİN DESTE SONU */

/* ---------------- sunucu ---------------- */
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ mesaj: 'Yalnız POST.' }, 405)
  try {
    const govde = await req.json().catch(() => ({}))
    const islem = govde?.islem
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ mesaj: 'Oturum gerekli.' }, 401)
    const url = Deno.env.get('SUPABASE_URL') ?? ''
    const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY') ?? '', { global: { headers: { Authorization: authHeader } } })
    const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
    const { data: u } = await userClient.auth.getUser()
    const kullanici = u?.user
    if (!kullanici) return json({ mesaj: 'Oturum gerekli.' }, 401)

    const gunlukSay = async (tur: string): Promise<number> => {
      const { count, error } = await service.from('ozet_slayt_kullanim').select('id', { count: 'exact', head: true })
        .eq('user_id', kullanici.id).eq('tur', tur).gte('created_at', new Date(Date.now() - 864e5).toISOString())
      if (error) { console.warn('ozet_slayt_kullanim okunamadi:', error.message); return 0 }
      return count || 0
    }
    const kaydet = (tur: string) => service.from('ozet_slayt_kullanim').insert({ user_id: kullanici.id, tur }).then(({ error }) => { if (error) console.warn('kullanim yazilamadi:', error.message) })

    if (islem === 'pdf') {
      const html = htmlTemizle(govde?.html)
      if (!html) return json({ mesaj: 'Geçersiz slayt belgesi.' }, 400)
      if (await gunlukSay('pdf') >= GUNLUK_PDF) return json({ mesaj: 'Bugünlük PDF sınırına ulaştın.' }, 429)
      const r = await cloudflarePdf(html)
      if ('hata' in r) return json({ mesaj: r.hata }, r.durum)
      await kaydet('pdf')
      console.log(`ozet-slayt PDF: ${r.pdf.length} bayt, tarayici ${r.ms} ms`)
      return new Response(r.pdf, { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="acadex-slaytlar.pdf"' } })
    }

    /* SAYISAL ÖRNEKLER (24.11.2026). 'ornek-kontrol': kaynakta bulunan örneklerden hangileri
       kartta işlenmemiş (yalnız veritabanı, model yok). 'ornekler': eksikleri yalnız o sayfalardan
       çıkarıp karta çözümlü örnek + tablo olarak ekler (kartın sahibi; günlük üretim sınırına sayılır).
       Ekleme sonrası slayt destesi silinir ki bir sonraki açılışta "cozum" slaytlarıyla yeniden üretilsin. */
    if (islem === 'ornek-kontrol' || islem === 'ornekler' || islem === 'kaynak-kontrol' || islem === 'tamamla') {
      const kartId = String(govde?.kartId || '')
      const { data: card } = await userClient.from('study_cards').select('*').eq('id', kartId).single()
      if (!card) return json({ mesaj: 'Özet bulunamadı.' }, 404)
      const docIds: string[] = card.is_merged && Array.isArray(card.source_documents) ? card.source_documents.map((d: any) => d?.id).filter(Boolean) : (card.document_id ? [card.document_id] : [])
      if (!docIds.length) return json({ bulunan: 0, islenen: 0, eksik: [], kapsama: {} })
      const { data: parcalar } = await service.from('document_chunks').select('text, chunk_index, document_id').in('document_id', docIds).order('document_id').order('chunk_index', { ascending: true }).limit(400)
      const belge = (parcalar || []).map((r: any) => String(r.text || '')).join('\n\n').slice(0, BELGE_SINIRI)
      const env = kaynakEnvanteri(belge)
      const ayniDil = (kaynakDili(belge) === 'en') === (card.summary_language === 'en')
      const eskiKK = card.quality_meta && typeof card.quality_meta === 'object' ? card.quality_meta.kaynak_kapsama || {} : {}
      const kapsamaOlc = (k: any) => {
        const kk = kaynakKapsama(env, k, ayniDil)
        /* dilden ötürü ölçülemeyen kategoride, tamamlama sonrası modelin kararı geçerli */
        for (const ad of Object.keys(kk)) if (kk[ad].olcum === 'dil' && eskiKK[ad]?.olcum === 'model' && eskiKK[ad]?.bulunan === kk[ad].bulunan) kk[ad] = eskiKK[ad]
        return kk
      }
      const kapsama = kapsamaOlc(card)
      const ornekK = ornekKapsama(env.ornekler, card)
      if (islem === 'ornek-kontrol') return json(ornekK)
      if (islem === 'kaynak-kontrol') return json({ kapsama, ayniDil })
      /* tamamla (ve eski ad 'ornekler'): eksikleri karta ekle */
      const eksikVar = Object.values(kapsama).some((v: any) => v.olcum !== 'bilgi' && (v.eksik?.length || (v.olcum === 'dil' && v.bulunan > v.islenen)))
      if (!eksikVar) return json({ kapsama, eklenen: 0, worked_examples: card.worked_examples || [], tables: card.tables || [] })
      if (card.user_id !== kullanici.id) return json({ mesaj: 'Yalnız kendi özetine ekleme yapabilirsin.' }, 403)
      if (await gunlukSay('uret') >= GUNLUK_URET) return json({ mesaj: 'Bugünlük sınıra ulaştın; yarın yeniden dene.' }, 429)
      const istem = tamamlaIstemi(env, kapsama, card)
      let sonuc: { veri: any; model: string } | { hata: string } = { hata: 'anahtar yok' }
      const gKey = Deno.env.get('GEMINI_API_KEY'), qKey = Deno.env.get('GROQ_API_KEY')
      const talimat = TAMAMLA_TALIMATI(card.summary_language === 'tr')
      if (gKey) sonuc = await geminiUret(gKey, talimat, istem)
      if ('hata' in sonuc && qKey) sonuc = await groqUret(qKey, talimat, istem.slice(0, 14000))
      if ('hata' in sonuc) return json({ mesaj: 'Eksikler şu an eklenemedi. Biraz sonra yeniden dene.' }, 502)
      const ek = tamamlaTemizle(sonuc.veri)
      const birlestir = birlesik(card, ek)
      const toplam = Object.values(birlestir.eklenen).reduce((t: number, n: any) => t + n, 0)
      if (!toplam) return json({ mesaj: 'Eklenecek yeni bir şey bulunamadı.', kapsama }, 200)
      await kaydet('uret')
      const yeniKart = { ...card, ...birlestir.alanlar }
      const sonKapsama = kaynakKapsama(env, yeniKart, ayniDil)
      for (const ad of Object.keys(sonKapsama)) if (sonKapsama[ad].olcum === 'dil') sonKapsama[ad] = { ...sonKapsama[ad], islenen: sonKapsama[ad].bulunan, eksik: [], olcum: 'model' }
      const { error } = await service.from('study_cards').update({
        ...birlestir.alanlar, slayt: null,
        quality_meta: { ...(card.quality_meta && typeof card.quality_meta === 'object' ? card.quality_meta : {}), kaynak_kapsama: sonKapsama, ornek_kapsama: ornekKapsama(env.ornekler, yeniKart) }
      }).eq('id', card.id)
      if (error) return json({ mesaj: 'Kaydedilemedi: ' + error.message }, 500)
      console.log(`ozet-slayt tamamla: kart ${card.id}, eklenen ${JSON.stringify(birlestir.eklenen)} (${sonuc.model})`)
      return json({ ...birlestir.alanlar, kapsama: sonKapsama, eklenen: toplam, eklenenler: birlestir.eklenen })
    }

    /* islem:'baslik' (24.11.2026): özet ekranının başlığı "Chapter 1" yerine belgenin gerçek
       konusu olsun. Kart başına bir kez, yalnız kartın sahibi; sonuç outline'a yazılır
       (document_title_guess, course_guess, bolum_guess) ve sonra hep oradan okunur. */
    if (islem === 'baslik') {
      const kartId = String(govde?.kartId || '')
      const { data: card } = await userClient.from('study_cards').select('id, user_id, document_id, is_merged, source_documents, outline, slayt, summary_executive').eq('id', kartId).single()
      if (!card) return json({ mesaj: 'Özet bulunamadı.' }, 404)
      const o = card.outline && typeof card.outline === 'object' && !Array.isArray(card.outline) ? card.outline : {}
      if (str(o.document_title_guess)) return json({ baslik: str(o.document_title_guess, 140), ders: str(o.course_guess, 80), bolum: str(o.bolum_guess, 40) })
      if (card.user_id !== kullanici.id) return json({ baslik: '' })
      let bilgi = { baslik: '', ders: '', bolum: '' }
      if (card.slayt?.deste?.baslik) bilgi = { baslik: str(card.slayt.deste.baslik, 140), ders: str(card.slayt.deste.ders, 80), bolum: '' }
      else {
        const docIds: string[] = card.is_merged && Array.isArray(card.source_documents) ? card.source_documents.map((d: any) => d?.id).filter(Boolean) : (card.document_id ? [card.document_id] : [])
        if (!docIds.length) return json({ baslik: '' })
        const { data: docs } = await service.from('documents').select('file_name').in('id', docIds)
        const { data: parcalar } = await service.from('document_chunks').select('text').eq('document_id', docIds[0]).order('chunk_index', { ascending: true }).limit(3)
        const ilk = (parcalar || []).map((r: any) => String(r.text || '')).join('\n').slice(0, 5000)
        const istem = `FILE NAME: ${(docs || []).map((d: any) => d.file_name).join(', ')}\nSUMMARY: ${str(card.summary_executive, 600)}\n\nFIRST PAGES:\n${ilk || '(not available)'}`
        let sonuc: { veri: any; model: string } | { hata: string } = { hata: 'anahtar yok' }
        const gKey = Deno.env.get('GEMINI_API_KEY'), qKey = Deno.env.get('GROQ_API_KEY')
        if (gKey) sonuc = await geminiUret(gKey, BASLIK_TALIMATI, istem)
        if ('hata' in sonuc && qKey) sonuc = await groqUret(qKey, BASLIK_TALIMATI, istem)
        if ('hata' in sonuc) return json({ baslik: '' })
        bilgi = baslikTemizle(sonuc.veri)
      }
      if (!bilgi.baslik) return json({ baslik: '' })
      const { error } = await service.from('study_cards').update({ outline: { ...o, document_title_guess: bilgi.baslik, course_guess: bilgi.ders, bolum_guess: bilgi.bolum } }).eq('id', card.id)
      if (error) console.warn('baslik kaydedilemedi:', error.message)
      return json(bilgi)
    }

    /* ZENGİN DESTE: plan → bolum (×n) → bitir. Süre sınırı ~150 sn olduğu için her adım ayrı istek. */
    if (islem === 'plan' || islem === 'bolum' || islem === 'bitir') {
      const bitis = Date.now() + 125_000, kartId = String(govde?.kartId || ''), uz = govde?.uzunluk === 'hizli' ? 'hizli' : 'tam'
      const { data: card } = await userClient.from('study_cards').select('*').eq('id', kartId).single()
      if (!card) return json({ mesaj: 'Özet bulunamadı ya da erişim yok.' }, 404)
      const gKey = Deno.env.get('GEMINI_API_KEY'); if (!gKey) return json({ mesaj: 'Zengin slayt şu an kapalı.', eski: true }, 503)
      if (islem === 'plan' && !govde?.yenile) {
        const v = [card.slayt, card.slayt?.diger].find((x: any) => x?.surum === 2 && x?.uzunluk === uz && x?.deste)
        if (v) return json({ deste: v.deste, uretildi: v.uretildi, model: v.model, uzunluk: uz, onbellek: true })
      }
      const docIds: string[] = card.is_merged && Array.isArray(card.source_documents) ? card.source_documents.map((d: any) => d?.id).filter(Boolean) : (card.document_id ? [card.document_id] : [])
      const { data: docs } = docIds.length ? await service.from('documents').select('id, file_name, storage_path, mime_type, file_size').in('id', docIds) : { data: [] }
      const { data: pr } = docIds.length ? await service.from('document_chunks').select('text, chunk_index, document_id, page_start').in('document_id', docIds).order('document_id').order('chunk_index', { ascending: true }).limit(400) : { data: [] }
      const belge = belgeKur(pr || [])
      if (belge.length < 300) return json({ mesaj: 'Ders dosyasının metni bulunamadı.', eski: true }, 422)
      const ikidil = card.summary_language !== 'tr' || kaynakDili(belge) === 'en', dosya = (docs || []).map((d: any) => d.file_name).filter(Boolean).join(', ')
      const anahtar = docIds.length === 1 ? await ortakAnahtar(belge, uz, ikidil) : ''
      const kartaYaz = async (kayit: any) => {
        if (card.user_id !== kullanici.id) return
        const eski = [card.slayt, card.slayt?.diger].find((x: any) => x?.surum === 2 && x?.uzunluk && x.uzunluk !== uz)
        if (eski) { const { diger: _d, ...y } = eski; kayit.diger = y }
        const { error } = await service.from('study_cards').update({ slayt: kayit }).eq('id', card.id)
        if (error) console.warn('slayt kaydedilemedi:', error.message)
      }

      if (islem === 'plan') {
        if (anahtar && !govde?.yenile) {
          const { data: o } = await service.from('slayt_ortak').select('deste, model, kullanim').eq('anahtar', anahtar).maybeSingle()
          if (o?.deste?.slaytlar?.length) {
            const kayit: any = { surum: 2, uzunluk: uz, uretildi: new Date().toISOString(), model: o.model, deste: { ...o.deste, kaynak: dosya.slice(0, 140) } }
            await kartaYaz(kayit)
            const { error } = await service.from('slayt_ortak').update({ kullanim: (Number(o.kullanim) || 0) + 1, son_kullanim: new Date().toISOString() }).eq('anahtar', anahtar)
            if (error) console.warn('slayt_ortak sayaci yazilamadi:', error.message)
            console.log(`ozet-slayt ortak deste: kart ${card.id}, ${uz}, model cagrisi yok`)
            return json({ deste: kayit.deste, uretildi: kayit.uretildi, model: kayit.model, uzunluk: uz, onbellek: true })
          }
        }
        if (await gunlukSay('uret') >= GUNLUK_URET) return json({ mesaj: 'Bugün çok slayt ürettin; yarın yeniden dene.' }, 429)
        const env = kaynakEnvanteri(belge), islevler = islevBul(belge), g = await gorselTopla(service, docs || [])
        const istem = `FILE: ${dosya || '-'}\n\n=== LECTURE TEXT ===\n${belge}${envanterDokumu(env)}${islevler.length ? '\n\nFUNCTION SYNTAX FOUND:\n' + islevler.map((f) => '- ' + f.ifade).join('\n') : ''}\n\n=== STUDY SUMMARY (another AI wrote it; may contain mistakes) ===\n${kartDokumuTam(card)}`
        const s = await geminiUret(gKey, PLAN_TALIMATI, istem, { parcalar: g.parcalar, enCok: 30000, bitis, isi: 0.2 })
        if ('hata' in s) return json({ mesaj: 'Ders planı çıkarılamadı. Biraz sonra yeniden dene.', eski: true }, 502)
        const plan = planTemizle(s.veri, belge, islevler)
        if (!plan.konular.length) return json({ mesaj: 'Ders planı çıkarılamadı. Biraz sonra yeniden dene.', eski: true }, 502)
        await kaydet('uret')
        console.log(`ozet-slayt plan: kart ${card.id}, ${plan.konular.length} konu, gorsel ${g.adet} ${g.gelen}, okunan ${plan.gorseller.length}, dayanaksiz ${plan.uydurma.length}, ${plan.ders_turu}, ${s.model}`)
        const metin = JSON.stringify({ ...plan, uydurma: undefined })
        return json({ plan: metin, konular: plan.konular.map((k: any) => k.ad), agirlik: plan.konular.map((k: any) => k.olgular.length + 3 * k.ornekler.length + 2 * k.formuller.length + k.hatalar.length), bilet: await biletYaz(kullanici.id, kartId, uz, metin), uzunluk: uz })
      }

      const planMetni = typeof govde?.plan === 'string' ? govde.plan : ''
      if (planMetni.length > 400_000 || !await biletGecerli(govde?.bilet, kullanici.id, kartId, uz, planMetni)) return json({ mesaj: 'Bu hazırlık zaman aşımına uğradı. Yeniden başlat.' }, 409)
      const sayac = (BILET_SAYAC.get(govde.bilet) || 0) + 1; if (sayac > 16) return json({ mesaj: 'Çok fazla deneme. Yeniden başlat.' }, 429)
      if (BILET_SAYAC.size > 500) BILET_SAYAC.clear(); BILET_SAYAC.set(govde.bilet, sayac)
      const plan = JSON.parse(planMetni), kume = kumeKur(belge, ...plan.gorseller.map((x: any) => x.okunan)), rapor: Rapor = { atilan: [], hesap: 0, celiski: [] }, dusen: string[] = []
      /* model çıktısı → konu numaralı, normalize edilmiş, sayıları doğrulanmış slaytlar */
      const isle = (ham: any[], izinli: (s: any) => boolean, ek = false) => ham.flatMap((h: any) => {
        const [x] = desteNormalize({ slaytlar: [h] }, { ikidil }).slaytlar; if (!x) { dusen.push(String(h?.tur || '?').slice(0, 12)); return [] }
        const konu = Math.round(Number(h?.konu)); const s = slaytDogrula({ ...x, konu }, kume, rapor, ikidil)
        return s && izinli(s) ? [ek ? { ...s, ek: 1 } : s] : []
      })
      const KONU_TUR = ['kartlar', 'surec', 'tablo', 'cozum', 'formul', 'liste', 'hata', 'olay', 'alistirma']

      if (islem === 'bolum') {
        const nolar: number[] = [...new Set(dizi(govde?.konular, 10).map((n) => Math.round(Number(n))))].filter((n) => n >= 0 && n < plan.konular.length) as number[]
        if (!nolar.length) return json({ mesaj: 'Konu gerekli.' }, 400)
        const s = await geminiUret(gKey, bolumTalimati(plan.ders_turu, uz, ikidil), bolumIstemi(plan, nolar, belge), { enCok: 32000, bitis, isi: 0.35 })
        if ('hata' in s) return json({ mesaj: 'Bir bölüm hazırlanamadı.' }, 502)
        const slaytlar = isle(dizi(s.veri?.slaytlar, 40), (x) => nolar.includes(x.konu) && KONU_TUR.includes(x.tur))
        console.log(`ozet-slayt bolum: kart ${card.id}, konu ${nolar.join(',')}, ${slaytlar.length} slayt, cozum ${slaytlar.filter((x) => x.tur === 'cozum').length}, hesap ${rapor.hesap}, atilan ${rapor.atilan.length}, bozuk ${dusen.join('/') || 0}, ${s.model}`)
        return json({ slaytlar, rapor: { hesap: rapor.hesap, celiski: rapor.celiski } })
      }

      /* bitir: bölümler istemciden geri gelir → yeniden normalize + yeniden doğrulanır */
      const gelen = isle(dizi(govde?.slaytlar, 60), (x) => x.konu >= 0 && x.konu < plan.konular.length && KONU_TUR.includes(x.tur))
      if (gelen.length < 3) return json({ mesaj: 'Slaytlar eksik üretildi. Yeniden dene.', eski: true }, 502)
      const once = kapsamaOlc(plan, gelen)
      const eksik = uz === 'tam' ? once.eksik : once.eksik.filter((e) => e.tur !== 'olgu' || plan.konular[e.konu].yildiz === 3).slice(0, 12)
      const s = await geminiUret(gKey, bitirTalimati(plan.ders_turu, uz, ikidil), bitirIstemi(plan, eksik, gelen), { enCok: 24000, bitis, isi: 0.35 })
      const v: any = 'hata' in s ? {} : s.veri || {}
      const tek = (x: any, tur: string) => x && typeof x === 'object' ? isle([{ ...x, tur }], () => true)[0] : null
      const ekler = isle(dizi(v.ek, uz === 'tam' ? 8 : 3), (x) => x.konu >= 0 && x.konu < plan.konular.length && KONU_TUR.includes(x.tur), true)
      const son = { vurgu: tek(v.vurgu, 'vurgu'), ornek: dizi(v.ornek, 2).map((o) => tek(o, 'ornek')).filter(Boolean), sorular: tek(v.sorular, 'sorular'), tekrar: tek(v.tekrar, 'tekrar') }
      const hepsi = [...gelen, ...ekler], kp = kapsamaOlc(plan, [...hepsi, son.vurgu, ...son.ornek, son.tekrar].filter(Boolean))
      const deste = desteNormalize({ ders: plan.ders, baslik: plan.baslik, baslik_tr: plan.baslik_tr, alt: plan.alt, simge: plan.simge, slaytlar: desteDiz(plan, hepsi, son, rapor, ikidil), kapsama: { bulunan: kp.bulunan, islenen: kp.islenen, hesap: rapor.hesap, gorsel: plan.gorseller.length } }, { kaynak: dosya, ikidil })
      const kayit: any = { surum: 2, uzunluk: uz, uretildi: new Date().toISOString(), model: 'hata' in s ? '' : s.model, deste }
      await kartaYaz(kayit)
      const ortak = !!anahtar && !('hata' in s) && paylasilir(plan, deste, kp, uz)
      if (ortak) {
        const { error } = await service.from('slayt_ortak').upsert({ anahtar, model: kayit.model, deste: { ...deste, kaynak: '' }, kapsama: kp.islenen / kp.bulunan }, { onConflict: 'anahtar' })
        if (error) console.warn('slayt_ortak yazilamadi:', error.message)
      }
      console.log(`ozet-slayt bitir: kart ${card.id}, ${deste.slaytlar.length} slayt, kapsama ${once.islenen}→${kp.islenen}/${kp.bulunan}, hesap ${rapor.hesap}, celiski ${rapor.celiski.length}, atilan ${rapor.atilan.length}, bozuk ${dusen.join('/') || 0}, cozum ${deste.slaytlar.filter((x: any) => x.tur === 'cozum').length}, eksik ornek ${kp.eksik.filter((e) => e.tur === 'ornek').length}, ortak ${ortak ? 'evet' : 'hayir'}`)
      return json({ deste, uretildi: kayit.uretildi, model: kayit.model, uzunluk: uz })
    }

    if (islem !== 'uret') return json({ mesaj: 'Bilinmeyen işlem.' }, 400)
    const kartId = String(govde?.kartId || '')
    if (!kartId) return json({ mesaj: 'kartId gerekli.' }, 400)
    const { data: card, error: kartHata } = await userClient.from('study_cards').select('*').eq('id', kartId).single()
    if (kartHata || !card) return json({ mesaj: 'Özet bulunamadı ya da erişim yok.' }, 404)
    if (!('slayt' in card)) return json({ mesaj: 'Veritabanı güncellemesi eksik (20261122d_ozet_slayt.sql).' }, 503)
    if (card.slayt?.deste && !govde?.yenile) return json({ deste: card.slayt.deste, uretildi: card.slayt.uretildi, model: card.slayt.model, onbellek: true })
    if (await gunlukSay('uret') >= GUNLUK_URET) return json({ mesaj: 'Bugün çok slayt ürettin; yarın yeniden dene.' }, 429)

    /* kaynak metin: özet + belgenin kayıtlı parçaları */
    const docIds: string[] = card.is_merged && Array.isArray(card.source_documents) ? card.source_documents.map((d: any) => d?.id).filter(Boolean) : (card.document_id ? [card.document_id] : [])
    let belge = '', dosya = ''
    if (docIds.length) {
      const { data: docs } = await service.from('documents').select('id, file_name').in('id', docIds)
      dosya = (docs || []).map((d: any) => d.file_name).filter(Boolean).join(', ')
      const { data: parcalar } = await service.from('document_chunks').select('text, chunk_index, document_id, page_start').in('document_id', docIds).order('document_id').order('chunk_index', { ascending: true }).limit(400)
      belge = belgeKur(parcalar || [])
    }
    const ozet = kartDokumu(card)
    if (!ozet && !belge) return json({ mesaj: 'Bu özette slayta dönüştürülecek içerik yok.' }, 400)
    const ikidil = card.summary_language !== 'tr'
    const ornekler = ornekBul(belge, 6)
    const ornekMetni = ornekler.length ? `\n\n=== NUMERICAL EXAMPLES (${ornekler.length}) — one "cozum" slide each ===\n` + ornekler.map((o, i) => `[${i + 1}] ${o.sayfa ? 'p.' + o.sayfa + ' ' : ''}${o.metin}`).join('\n\n') : ''
    const envD = kaynakEnvanteri(belge)
    const envMetni = envanterDokumu(envD)
    const istem = `SOURCE FILE: ${dosya || '-'}\nSUMMARY LANGUAGE: ${card.summary_language || 'en'}\n\n=== STUDY SUMMARY (written by another AI; if it disagrees with the source text, follow the source) ===\n${ozet}${ornekMetni}${envMetni}\n\n=== SOURCE TEXT (chapter) ===\n${belge || '(not available — use the summary)'}`

    let sonuc: { veri: any; model: string } | { hata: string } = { hata: 'anahtar yok' }
    const gKey = Deno.env.get('GEMINI_API_KEY')
    if (gKey) sonuc = await geminiUret(gKey, sistemTalimati(ikidil), istem)
    if ('hata' in sonuc) {
      const qKey = Deno.env.get('GROQ_API_KEY')
      if (qKey) {
        /* yedek modelin bütçesi dar: özet + örnek sayfaları (örnekler en çok bunu kaybediyordu) */
        const kisa = `SOURCE FILE: ${dosya || '-'}\n\n=== STUDY SUMMARY ===\n${kartDokumu(card, 4500)}${ornekMetni.slice(0, 3000)}${envMetni.slice(0, 2500)}`
        const g = await groqUret(qKey, sistemTalimati(ikidil, true), kisa)
        if (!('hata' in g)) sonuc = g
        else console.warn('ozet-slayt Groq basarisiz:', g.hata)
      }
    }
    if ('hata' in sonuc) return json({ mesaj: 'Slaytlar şu an hazırlanamadı. Biraz sonra yeniden dene.' }, 502)

    const deste = desteNormalize(sonuc.veri, { kaynak: dosya, ikidil })
    /* yedek yol da aynı sayı kuralından geçer: kaynakta olmayan sayı slayta giremez */
    if (belge) { const kume = kumeKur(belge), rp: Rapor = { atilan: [], hesap: 0, celiski: [] }; deste.slaytlar = deste.slaytlar.map((s: any) => slaytDogrula(s, kume, rp, ikidil)).filter(Boolean); if (rp.atilan.length) console.log(`ozet-slayt: dayanaksiz ${rp.atilan.length} satir cikarildi`) }
    if (deste.slaytlar.length < 4) return json({ mesaj: 'Slaytlar eksik üretildi. Yeniden dene.' }, 502)
    const kayit = { surum: 1, uretildi: new Date().toISOString(), model: sonuc.model, deste }
    await kaydet('uret')
    if (card.user_id === kullanici.id) {
      const { error } = await service.from('study_cards').update({ slayt: kayit }).eq('id', card.id)
      if (error) console.warn('slayt kaydedilemedi:', error.message)
    }
    console.log(`ozet-slayt uretildi: kart ${card.id}, ${deste.slaytlar.length} slayt, ${sonuc.model}`)
    return json({ deste, uretildi: kayit.uretildi, model: kayit.model })
  } catch (e) {
    console.error('ozet-slayt hata:', e)
    return json({ mesaj: 'Beklenmeyen bir hata oldu.' }, 500)
  }
})
