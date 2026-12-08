/* ==========================================================================
   ACADEX — #95-R4 B03: ÖZGÜN BİLİMSEL BULGU ASETATININ KORUNMASI (tests/sunum-95r4-b03.js)

   Codex (final denetim B03): açılış asetatı araştırmanın 0.804 sonucunu özetlerken "Findings" aynı sonucu rastgele etkiler modeli ve güven
   aralığıyla ayrıntılandırınca sunucunun dropEchoes'u maddeyi kök örtüşmesiyle yineleme sayıp siliyor, Findings boşalıyor, sonraki boşluk
   süzgeci plan öğesini "bos" diye düşürüyordu. Bu dosya gerçek sunum-research kaynağından dropEchoes'u (geçişli yardımcılarıyla) dilimler:
   Codex sondası, birebir kopya, aynı sayının başka amaçla kullanımı, yeni bilgisiz yineleme ve mutasyon (eski kural) birlikte koşar.
   Uçtan uca kabul (gerçek Chen & Cheung PDF'i, ilk Scope girdisi) tests/sunum-95r3f-belge.js C1'dedir.
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource, sliceDeclaration } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const SRC = readSource('supabase/functions/sunum-research/index.ts');
const kur = (src, giris) => { giris = giris || ['dropEchoes']; const js = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const ust = new Set(); for (const m of js.matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/gm)) ust.add(m[1] || m[2]);
  const al = new Map(), kuyruk = giris.slice(); while (kuyruk.length) { const n = kuyruk.shift(); if (al.has(n)) continue; const s = sliceDeclaration(js, n); al.set(n, s);
    for (const id of new Set(s.match(/[A-Za-z_$][\w$]*/g))) if (id !== n && ust.has(id) && !al.has(id)) kuyruk.push(id); }
  const f = new Function([...al.values()].reverse().join('\n\n') + '\nreturn { ' + giris.join(', ') + ' };')(); return giris.length === 1 ? f[giris[0]] : f; };
const dropEchoes = kur(SRC);
/* #95-R4H B03: gerçek üretim sırası (sunum-research: devamAc → dropRepeats → dropEchoes) */
/* #95-R4H §2: üretim dropRepeats'e kaynak metnini verir (srcs[].text / belge metni); URETIM bu yolla koşar. KAYNAK: makalenin (Chen ve Cheung 2025) 0.804 çevresi, birebir. */
const KAYNAK = ['Given that heterogeneity existed (Q = 1390.157, p < 0.000), a random effects model was chosen (Higgins et al., 2003). First, the overall effect size of Gen-AI on students’ learning outcomes was large (g+ = 0.804, p < 0.000). The large Q value indicated that the distribution of effect sizes in this collection of studies was highly heterogeneous (Q = 1390.157, p < 0.000). Second, the effect of Gen-AI on academic achievement was large (g+ = 0.633, Q = 134.374, p < 0.000).'];
const sira = (src, kanit) => { const F = kur(src, ['dropRepeats', 'dropEchoes']); return (d, lang) => { F.dropRepeats(d, lang, kanit); F.dropEchoes(d, lang); }; };
const URETIM = sira(SRC, KAYNAK);
const sl = (title, bullets) => ({ title, kind: 'list', bullets: bullets.slice(), warn: [], stats: [] });
const kos = (f, ...S) => { const d = [sl('Cover', ['x']), ...S.map((x) => sl(x[0], x[1])), sl('Thank you', ['Questions?'])]; f(d, 'en'); return d.slice(1, -1).map((s) => s.bullets); };

const SCOPE = 'This meta-analysis synthesized 57 studies and confirmed that generative AI had a large effect on university students’ learning outcomes (g+ = 0.804).';
const FIND = 'The overall effect of generative AI on students’ learning outcomes was large (g+ = 0.804), estimated with a random effects model, 95% CI 0.636–0.972.';

test('B03-1 Codex sondası: Scope 0.804\'ü özetler, Findings aynı sonucu rastgele etkiler modeli + güven aralığıyla verir → Findings maddesi KALIR', () => {
  const [a, b] = kos(dropEchoes, ['Scope', [SCOPE]], ['Findings', [FIND]]); assert.deepEqual(a, [SCOPE]); assert.deepEqual(b, [FIND]);
});
test('B03-2 gerçek birebir kopya elenir: Findings maddesi Scope\'un aynısı → silinir, asetat boşalır (boş süzgeci "bos" der; sahte içerik yok)', () => {
  const [, b] = kos(dropEchoes, ['Scope', [SCOPE]], ['Findings', [SCOPE]]); assert.deepEqual(b, []);
  const [, c] = kos(dropEchoes, ['Scope', [SCOPE]], ['Findings', [SCOPE.replace(/\.$/, '')]]); assert.deepEqual(c, [], 'noktalama farkı da kopya');
});
test('B03-3 yeni bilgisiz yineleme çok maddeli asetattan yine silinir; asetatın öteki maddesi kalır', () => {
  const tekrar = 'Generative AI had a large effect on university students’ learning outcomes.';
  const [, b] = kos(dropEchoes, ['Scope', [SCOPE]], ['Findings', [tekrar, 'Heterogeneity across the 97 estimations was high (Q = 1390.157).']]);
  assert.deepEqual(b, ['Heterogeneity across the 97 estimations was high (Q = 1390.157).']);
});
test('B03-4 aynı sayı farklı bilimsel amaçla (duyarlılık analizi) → kalır; yeni sayı (alt ölçüm) → kalır', () => {
  const duy = 'Removing any single study left the overall estimate of 0.804 within its confidence interval, so no study drove the result.';
  const [, b] = kos(dropEchoes, ['Scope', [SCOPE]], ['Sensitivity analysis', [duy]]); assert.deepEqual(b, [duy]);
  const alt = 'Generative AI had a large effect on university students’ learning outcomes in language skills (g+ = 2.331).';
  const [, c] = kos(dropEchoes, ['Scope', [SCOPE]], ['Findings', [alt]]); assert.deepEqual(c, [alt]);
});
test('B03-5 asetat yineleme temizliğiyle yalnız bütün maddeleri birebir kopyaysa boşalır: yeni bilgisiz ama kopya olmayan tek madde plan öğesini düşürmez', () => {
  const yakin = 'Generative AI had a large effect on university students’ learning outcomes.';
  const [, b] = kos(dropEchoes, ['Scope', [SCOPE]], ['Findings', [yakin]]); assert.deepEqual(b, [yakin]);
});
test('B03-M mutasyon: yeni bilgi koşulu ve boşaltma bekçisi kaldırılınca (eski kural) Codex sondasında Findings boşalır', () => {
  const k1 = ' && !x.ns.some((v) => !p.ns.includes(v)) && x.ks.filter((w) => !p.ks.includes(w)).length < ECHO_YENI_KOK', k2 = 'if (!keep.length && s.bullets.length && !kopya) s.bullets.forEach((b: string) => add.push(iz(b)));      /* plan öğesi boşaltılmaz */\n      else ';
  [k1, k2].forEach((k) => assert.equal(SRC.split(k).length, 2, 'mutasyon yeri: ' + k.slice(0, 50)));
  const eski = kur(SRC.replace(k1, '').replace(k2, ''));
  const [, b] = kos(eski, ['Scope', [SCOPE]], ['Findings', [FIND.replace(', estimated with a random effects model, 95% CI 0.636–0.972', '')]]); assert.deepEqual(b, [], 'eski kural Findings\'i boşaltır');
  const [, c] = kos(dropEchoes, ['Scope', [SCOPE]], ['Findings', [FIND.replace(', estimated with a random effects model, 95% CI 0.636–0.972', '')]]); assert.equal(c.length, 1, 'yeni kural boşaltmaz');
});

/* ---------- #95-R4H B03 (Codex yeniden denetimi): üretimin İKİ süzgeci birlikte, gerçek sırayla ---------- */
const CODEX_BULGU = 'The overall effect size of Gen-AI on students’ learning outcomes was large (g+ = 0.804), estimated with a random effects model.';
const KODLAMA = 'Two researchers coded every study independently and resolved disagreements by discussion.';
test('R4H-B03-1 Codex sondası (değiştirilmeden): Scope 0.804 özeti; Findings = [0.804 + rastgele etkiler modeli, sayısız bağımsız kodlama] → üretim sırasında ikisi de kalır, Scope kendi maddesini korur', () => {
  const [a, b] = kos(URETIM, ['Scope', [SCOPE]], ['Findings', [CODEX_BULGU, KODLAMA]]); assert.deepEqual(a, [SCOPE]); assert.deepEqual(b, [CODEX_BULGU, KODLAMA]);
});
test('R4H-B03-2 gerçek kopya iki süzgeçte de elenir: Scope\'un sayılı cümlesinin birebir kopyası (ve yeni bilgisiz yeniden söyleyişi) Findings\'ten silinir, kodlama maddesi kalır', () => {
  const [, b] = kos(URETIM, ['Scope', [SCOPE]], ['Findings', [SCOPE, KODLAMA]]); assert.deepEqual(b, [KODLAMA]);
  const yeniden = 'Generative AI had a large effect on university students’ learning outcomes (g+ = 0.804).';
  const [, c] = kos(URETIM, ['Scope', [SCOPE]], ['Findings', [yeniden, KODLAMA]]); assert.deepEqual(c, [KODLAMA], 'aynı sayı + aynı sözler');
});
test('R4H-B03-3 aynı sayı farklı amaç (duyarlılık analizi) ve farklı ölçüm kapsamı üretim sırasında kalır; KPI asetatında görülen sayıyı yeni bilgisiz yineleyen madde silinir', () => {
  const duy = 'Removing any single study left the overall estimate of 0.804 within its confidence interval, so no study drove the result.';
  const [, b] = kos(URETIM, ['Scope', [SCOPE]], ['Sensitivity analysis', [duy, KODLAMA]]); assert.deepEqual(b, [duy, KODLAMA]);
  const kap = 'Among postgraduate students only, the pooled effect stayed at 0.804 across disciplines and study designs.';
  const [, c] = kos(URETIM, ['Scope', [SCOPE]], ['Subgroups', [kap, KODLAMA]]); assert.deepEqual(c, [kap, KODLAMA]);
  const kpi = { title: 'Key result', kind: 'stat', bullets: [], warn: [], stats: [{ value: '0.804', label: 'Overall effect of generative AI on learning outcomes' }] };
  const d = [sl('Cover', ['x']), kpi, sl('Findings', ['The overall effect of generative AI on learning outcomes was 0.804.', KODLAMA]), sl('Thank you', ['Questions?'])]; URETIM(d, 'en');
  assert.deepEqual(d[2].bullets, [KODLAMA], 'KPI yinelemesi silinir');
});
test('R4H-B03-M mutasyon: dropRepeats\'teki yeni bilgi koşulu kaldırılınca (R4 kuralı: sayı görüldüyse sil) Codex sondasında 0.804 maddesi silinir; dropEchoes tek başına ikisini korur', () => {
  const k = ' && yinele(b, t)) return;'; assert.equal(SRC.split(k).length, 2, 'mutasyon yeri');
  const [, b] = kos(sira(SRC.replace(k, ') return;'), KAYNAK), ['Scope', [SCOPE]], ['Findings', [CODEX_BULGU, KODLAMA]]); assert.deepEqual(b, [KODLAMA], 'eski kural yöntem maddesini siler');
  const [, c] = kos(dropEchoes, ['Scope', [SCOPE]], ['Findings', [CODEX_BULGU, KODLAMA]]); assert.deepEqual(c, [CODEX_BULGU, KODLAMA], 'dropEchoes tek başına korur (Codex gözlemi)');
});

/* ---------- #95-R4H §2: sözlük dışı özgün ayrıntı; silmek için yineleme kanıtı (gerçek üretim sırası, kaynak metniyle) ---------- */
/* DISP: makalenin 0.804'ten sonraki cümlesindeki ayrıntı (dağılım heterojen); REPEAT_AYRINTI'daki hiçbir terimi taşımaz */
const DISP = 'The overall 0.804 effect came from a highly dispersed distribution of effect sizes across this collection of studies.';
const ESKI = sira(SRC.replace("    if (!Z) return true; if (!Z.length) return false; return !zeminVar(Z, t, yeniK(b, t)); };", '    return true; };'), KAYNAK);
test('R4H2-B03-1 sözlükte olmayan yöntem ayrıntısı (dağılım/heterojenlik), kaynakta sayının yanında geçiyor → KALIR; eski kuralda siliniyordu ve kodlama maddesi kaldığı için asetat boşalmıyordu (bekçi görmüyordu)', () => {
  const [, eski] = kos(ESKI, ['Scope', [SCOPE]], ['Findings', [DISP, KODLAMA]]); assert.deepEqual(eski, [KODLAMA], 'eski davranış yeniden üretildi: ayrıntı sessizce gider, asetat boş değil');
  const [a, b] = kos(URETIM, ['Scope', [SCOPE]], ['Findings', [DISP, KODLAMA]]); assert.deepEqual(a, [SCOPE]); assert.deepEqual(b, [DISP, KODLAMA]);
});
test('R4H2-B03-2 kaynak metni hiç yoksa (kanıt yok) özgün ayrıntı korunur; birebir kopya ve yeni bilgisiz yineleme kaynak olsun olmasın silinir', () => {
  const BOS = sira(SRC, []);
  assert.deepEqual(kos(BOS, ['Scope', [SCOPE]], ['Findings', [DISP, KODLAMA]])[1], [DISP, KODLAMA], 'kanıt yok → koru');
  [BOS, URETIM].forEach((f, i) => { assert.deepEqual(kos(f, ['Scope', [SCOPE]], ['Findings', [SCOPE, KODLAMA]])[1], [KODLAMA], 'birebir kopya ' + i);
    assert.deepEqual(kos(f, ['Scope', [SCOPE]], ['Findings', ['Generative AI had a large effect on university students’ learning outcomes (g+ = 0.804).', KODLAMA]])[1], [KODLAMA], 'yeni bilgisiz yineleme ' + i); });
});
test('R4H2-B03-3 kaynaksız yorum yineleme sayılır (kaynak metni sayının yanında bu sözleri taşımıyor): 0.804 + "should replace lecturers" silinir; canlı deste örnekleri 442,2 TWh ve %80 kaynak metniyle de silinir', () => {
  assert.deepEqual(kos(URETIM, ['Scope', [SCOPE]], ['Findings', ['The 0.804 effect proves universities should replace lecturers with chatbots in every course.', KODLAMA]])[1], [KODLAMA]);
  const S = (kind, bullets, stats = []) => ({ title: kind, kind, bullets, warn: [], stats, table: null });
  const tr = ['2015–2025 döneminde güneş ve rüzgâr toplam üretimi 442,2 TWh oldu. İthalat faturası 21,5 milyar $ azaldı.'];
  const d = [S('list', ['442,2 TWh üretildi', '21,5 milyar $ tasarruf', 'Dış ticarete katkı']), S('list', ['Üretilen 442,2 TWh fosil ihtiyacını azaltır', 'İthalat 21,5 milyar $ düştü', 'Maliyetlerde istikrar']), S('list', ['442,2 TWh ve 21,5 milyar $ özet'])];
  sira(SRC, tr)(d, 'tr'); assert.deepEqual(d[1].bullets, ['Maliyetlerde istikrar'], '442,2 TWh: kaynak bu yorumu taşımıyor');
  const en = ['Over 80% of transactions in emerging economies still use cash, according to the survey.'];
  const m = [S('list', ['Paper dominance: Over 80% of transactions in emerging economies still use cash']), S('stat', [], [{ value: '80%', label: 'cash' }]), S('list', ['Cash resilience: 80% usage in emerging economies suggests infrastructure gaps', 'CBDC uncertainty: still experimental']), S('list', ['Özet'])];
  sira(SRC, en)(m, 'en'); assert.deepEqual(m[2].bullets, ['CBDC uncertainty: still experimental'], '%80: kaynaksız yorum');
});
test('R4H2-B03-M mutasyon: kaynak zemini kaldırılınca (sözlük dışı ayrıntı yine silinir) R4H2-B03-1 düşer; eşik yükseltilince (yeni sözlerin hepsi) de düşer', () => {
  assert.deepEqual(kos(ESKI, ['Scope', [SCOPE]], ['Findings', [DISP, KODLAMA]])[1], [KODLAMA]);
  const k = 'const ZEMIN_PAY = 0.5;'; assert.equal(SRC.split(k).length, 2); const sik = sira(SRC.replace(k, 'const ZEMIN_PAY = 1;'), KAYNAK);
  assert.deepEqual(kos(sik, ['Scope', [SCOPE]], ['Findings', [DISP, KODLAMA]])[1], [KODLAMA], 'ölçü gerçekten yarı kapsamla çalışıyor');
});

summary();
