/* STAT-01. Exercise the same course generators and Acadia request builder used by the browser. */
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const store = new Map();
function course(account) {
  const element = { nodeType: 1, closest: () => null, hasAttribute: () => false, childNodes: [] };
  const document = {
    body: element, documentElement: {}, readyState: 'loading', addEventListener() {},
    querySelectorAll: () => [], querySelector: () => element
  };
  const window = {
    currentUser: account && {id: account},
    matchMedia: () => ({matches:false}), location: {search:'',origin:'file://'}, addEventListener() {}, dispatchEvent() {}
  };
  window.parent = window;
  const sandbox = vm.createContext({window,document,location:window.location,Event,localStorage:{
    getItem: key => store.get(key), setItem: (key,value) => store.set(key,value)
  }});
  const scripts = [...read('labs/istat/index.html').matchAll(/<script src="([^"]+\.js)"/g)];
  for (const [,file] of scripts) vm.runInContext(read('labs/istat/'+file),sandbox,{filename:file});
  return window;
}
const w = course('student-a'), ui = w.StatLanguage, stats = w.IST;
ui.set('en');
assert.equal(ui.translate('oran', {closest: selector => selector === '.srt'}), 'ratio');
assert.equal(ui.translate('oran', {closest: () => null}), 'proportion');
assert.equal(ui.translate('Bayes filmi'), 'Bayes animation');
assert.equal(ui.translate('duyarlılık P(+|H)'), 'Sensitivity P(+|H)');
assert.equal(ui.translate('test pozitif çıkanlar: 117 kişi'), 'People with positive test results: 117');
assert.equal(ui.translate('19 gerçek hasta / 117 pozitif = %16,2'), '19 people with disease / 117 positive results = 16.2%');
assert.match(ui.translate('Zarı 600 kez atınca “3”ün oranı nereye yaklaşır?'), /die rolls.*relative frequency/);
ui.set('tr');
// Week 7 sentences with inline emphasis must be translated as complete units.
const probabilityScenes = stats.by.g7.sahneler;
assert.equal(probabilityScenes.length, 9);
for (const scene of stats.H.flatMap(week => week.sahneler)) {
  assert.ok(scene.en, 'missing authored English scene: ' + scene.b);
  const count = html => [...html.matchAll(/<(?:p|li)(?:\s[^>]*)?>/g)].length;
  assert.equal(count(scene.en), count(scene.t), 'scene paragraph alignment: ' + scene.b);
}
const richTemplates = w.IST_EN_RICH_TEMPLATES;
for (const [source, english] of richTemplates) {
  const count = (source.match(/\{n\}/g) || []).length;
  for (const [, index] of english.matchAll(/\{(\d+)\}/g))
    assert.ok(Number(index) < count, 'rich template parameter is out of range: ' + source);
}
assert.ok(richTemplates.some(([tr,en]) => tr.includes('tedarikçiye sipariş') && en.includes('Each order is independently delayed')));
assert.ok(richTemplates.some(([tr,en]) => tr.includes('Bir hastalığın nüfusta') && en.includes('healthy people')));
assert.ok(richTemplates.some(([tr,en]) => tr.includes('Yeni nesil sorular.') && en.includes('open the <b>hint</b> and then')));
const richPattern = source => new RegExp('^' + source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{n\\\}/g, '([−-]?[\\d.,]+)') + '$');
for (const [id, match] of [
  ['g1', /^Veri <b>.*<\/b> ölçeğinde/],
  ['g3', /^Bir kargo firmasında günlük teslimat sayıları/],
  ['g6', /^Bir şirkette çalışanların ortalama maaşı/],
  ['b1', /^Bir bankanın \d+ kredi dosyasından/],
  ['b11', /^\d+ çalışanın eğitim öncesi ve sonrası verimlilik puanları/]
]) for (let seed = 1; seed <= 25; seed++) {
  const paragraphs = stats.by[id].sorular(stats.rng(seed)).flatMap(q => [...String(q.q).matchAll(/<p>(.*?)<\/p>/g)].map(m => m[1]));
  const found = paragraphs.find(paragraph => match.test(paragraph));
  assert.ok(found, id + ' source question missing');
  assert.ok(richTemplates.some(([source]) => richPattern(source).test(found)), id + ' complete English template missing: ' + found);
}
for (let seed = 1; seed <= 150; seed++) {
  for (const question of stats.by.g7.sorular(stats.rng(seed))) {
    for (const [, paragraph] of String(question.q).matchAll(/<p>(.*?)<\/p>/g)) {
      if (/Bir bankada |Bir fabrikada |Bir şirkette |Bir şirketin 1 aylık|Müşteri <b>|Bir montaj fabrikası |Rastgele seçilen parça |Rastgele seçilen sipariş |<b>Hepsinin<\/b>|<b>En az birinin<\/b>/.test(paragraph)) {
        assert.ok(richTemplates.some(([source]) => richPattern(source).test(paragraph)), 'untranslated g7 question paragraph: ' + paragraph);
      }
    }
  }
}
for (let seed = 1; seed <= 25; seed++) {
  const question = stats.by.g15.sorular(stats.rng(seed))[0];
  const paragraph = String(question.q).match(/<p>(.*?)<\/p>/)?.[1];
  assert.ok(richTemplates.some(([source]) => richPattern(source).test(paragraph)), 'standard-normal table prompt: ' + paragraph);
}
for (const id of ['g6','g9','g10','g11','g12','g13','g14','b10','b14']) {
  const targeted = /Öğrencinin <b>ağırlıklı|^Açıklık kaçtır|Bir e-ticaret sitesinde siparişlerin %|<b>En az bir<\/b> siparişin iade|Bir bayide günlük satılan|<b>k<\/b> kaç olmalıdır|Bir kafede günlük reklam harcaması|En küçük kareler doğrusunun <b>eğimi|Bir bankada kredi kartı başvurularının %|Reddedilen başvuru sayısının <b>standart|Bir ürünün montaj süresi|f’nin geçerli bir yoğunluk|Bir asansörün bekleme|Bir metro hattında trenin|Bir paketin depoda hazırlanma|<b>P\(X ≥|Bir girişimci üç mağaza|<b>Maximax<\/b> \(iyimser\)|Bir yönetim kurulu adayları|Bir depodaki laptoplar|Bir fon sepetindeki hisseler|Seçilenlerin <b>tam/;
  for (let seed = 1; seed <= 150; seed++) for (const question of stats.by[id].sorular(stats.rng(seed))) {
    for (const [,paragraph] of String(question.q).matchAll(/<p>(.*?)<\/p>/g)) {
      if (targeted.test(paragraph)) assert.ok(richTemplates.some(([source]) => richPattern(source).test(paragraph)), 'untranslated '+id+' paragraph: '+paragraph);
    }
  }
}
for (const generator of [...stats.EK_OLASILIK.R7, ...stats.EK_OLASILIK.R11]) {
  for (let seed = 1; seed <= 150; seed++) {
    const question = generator(stats.rng(seed));
    for (const [,paragraph] of question.q.matchAll(/<p>(.*?)<\/p>/g))
      assert.ok(richTemplates.some(([source]) => richPattern(source).test(paragraph)), 'untranslated guided question: '+paragraph);
  }
}
const dataValueQuestion = stats.H[0].sorular(stats.rng(1)).find(q => String(q.q || '').includes('Bu veri setinde toplam kaç veri değeri vardır?'));
assert.ok(dataValueQuestion, 'the table-reading question retains its Turkish source sentence');
ui.set('en');
assert.equal(ui.translate('Bu veri setinde toplam kaç veri değeri vardır?'), 'How many data values are there in this dataset?');
assert.equal(ui.translate('Kart'), 'Card');
assert.equal(ui.translate('Küme'), 'Cluster');
assert.equal(ui.translate('Tabakalı'), 'Stratified');
assert.equal(ui.translate('Müşterinin ödeme yöntemi (nakit, kart, havale)'), 'Customer’s payment method (cash, card, bank transfer)');
assert.equal(ui.translate('kontrol'), 'Check');
assert.equal(ui.translate('sd', {closest: selector => selector === 'table.tb'}), 'df');
assert.equal(ui.translate('sd', {closest: () => null}), 'sd');
assert.equal(ui.translate('z = 2,53. p = 0,0114 < 0,05', {closest: selector => selector === '.at-not'}),
  'z = 2.53. p = 0.0114 < 0.05');
ui.set('tr');
// Match the production DOMContentLoaded initializer, which imports each lesson's authored bilingual terms.
for (const week of stats.H) for (const scene of week.sahneler) {
  for (const [tr,en] of scene.terim || []) if (tr && en && !Object.hasOwn(w.IST_EN,tr)) w.IST_EN[tr]=en;
}
function evidence() {
  const hash = crypto.createHash('sha256');
  for (const week of stats.H) {
    for (let seed = 1; seed <= 150; seed++) {
      hash.update(JSON.stringify(week.sorular(stats.rng(seed))));
    }
  }
  return hash.digest('hex');
}
assert.equal(ui.language,'tr');
const tr = evidence();
ui.set('en');
assert.equal(evidence(),tr);
for (const [source,expected] of [
  ['Nitel mi, nicel mi?','Qualitative or quantitative?'],
  ['Değerler arasında sıra var mı?','Do the values have a meaningful order?'],
  ['Serpilme grafiği','Scatter plot'],
  ['Korelasyon nedensellik değildir.','Correlation does not imply causation.'],
  ['Parametrik olmayan testler ne zaman?','When should nonparametric tests be used?'],
  ['sıralarını','ranks'],
  ['aritmetik x̄','arithmetic mean x̄'],
  ['senin SSE','your SSE'],
  ['cari fiyat','current-period price'],
  ['getiriler (TL)','payoffs (TL)'],
  ['Kritik değer kaçtır? (üç ondalık)','What is the critical value? (three decimal places)'],
  ['No backup','No change'],
  ['(değişiklik yok)','(no change)'],
  ['Kan grubu, marka, memnuniyet','Blood type, brand and satisfaction level'],
  ['Kredi derecelendirme notu','Credit rating'],
  ['Kredi derecelendirme notu (AAA, AA, A, BBB)','Credit rating (AAA, AA, A, BBB)'],
  ['Bu veri setinde toplam kaç veri değeri vardır?','How many data values are there in this dataset?'],
  ['Orta nokta','Midpoint'],
  ['σ bilinmiyor (t)','σ unknown (t)'],
  ['t (σ bilinmiyor)','t (σ unknown)'],
  ['σ bilinmiyor, n = 12: hangi test?','σ unknown, n = 12: which test?'],
  ['Veri ya','Data are obtained either'],
  ['mevcut kaynaklardan','from existing sources'],
  ['(şirket kayıtları, TÜİK, ticari veri tabanları) alınır ya da yeni bir','(company records, TurkStat and commercial databases), or collected through a new'],
  ['iki nicel değişken arasındaki ilişkiyi gösterir. Balıkesir’de 1–23 Ocak arası günlük sıcaklıklar: x ekseni gün, y ekseni sıcaklık.','shows the relationship between two quantitative variables. Daily temperatures in Balıkesir from January 1 to 23: day on the x-axis and temperature on the y-axis.'],
  ['Tam 2','Exactly 2'],
  [': yalnız P(X = 2).',': only P(X = 2).'],
  ['En az 2','At least 2'],
  ['En fazla 2','At most 2'],
  [': 2, 3, 4 ya da 5 → P(X ≥ 2) = 1 − P(X = 0) − P(X = 1).',': 2, 3, 4 or 5 → P(X ≥ 2) = 1 − P(X = 0) − P(X = 1).'],
  [': 0, 1 ya da 2 → P(X ≤ 2).',': 0, 1 or 2 → P(X ≤ 2).'],
  ['ya da','or'],
  ['Örnek:','Example:'],
  ['Alan bir üçgen:','The area is a triangle:'],
  [', yani f(x) = x/2.',', so f(x) = x/2.'],
  ['Örnek: f(x) = kx, 0 ≤ x ≤ 2. Alan bir üçgen: ½ · 2 · 2k = 2k = 1 →','Example: f(x) = kx, 0 ≤ x ≤ 2. The area is a triangle: ½ · 2 · 2k = 2k = 1 →'],
  ['f(x) = x/2 için ∫ x/2 dx = x²/4. Böylece:','For f(x) = x/2, ∫ x/2 dx = x²/4. Therefore:'],
  ['Y = 50 + 200X ise Var(Y) içinde 50 ne yapar?','If Y = 50 + 200X, what effect does 50 have on Var(Y)?'],
  ['μ ± 1σ aralığı alanın','The interval μ ± 1σ contains'],
  ['’ünü,',' of the area,'],
  ['> 0,05 → H₀ reddedilmez.','> 0.05 → do not reject H₀.'],
  ['İki nitel değişken bağımsız mı? H₀: bağımsız. Her hücre için beklenen frekans:','Are two categorical variables independent? H₀: they are independent. The expected frequency for each cell is:'],
  ['Sürekli düzgün dağılım','Continuous uniform distribution'],
  ['A = “çift” = {2, 4, 6} → P(A) = 3/6 = 0,5','A = “even number” = {2, 4, 6} → P(A) = 3/6 = 0.5'],
  ['Denemeler bağımsız.','The trials are independent.'],
  ['Nokta tahmini','Point estimate'],
  ['Hangi test?','Which test should be used?'],
  ['Ki-kare uyum iyiliği testi','Chi-square goodness-of-fit test'],
  ['Belirsizlik','Uncertainty'],
  ['Kesinlik','Certainty'],
  ['Wilcoxon işaretli sıra testi için','For the Wilcoxon signed-rank test'],
  ['İşaret testi','Sign test'],
  ['işaretli sıra','signed rank'],
  ['Pasta grafiğinde bir dilimin açısı, göreli frekans × ____ derece ile bulunur.','A sector angle in a pie chart is calculated as relative frequency × ____ degrees.'],
  ['Firma 1: 0,4·14.500 + 0,6·17.500 = 16.300','Company 1: 0.4·14,500 + 0.6·17,500 = 16,300'],
  ['Firma 2: 0,4·12.540 + 0,6·19.000 = 16.416 → seç','Company 2: 0.4·12,540 + 0.6·19,000 = 16,416 → select'],
  ['7 öğrencilik küçük bir anakütle (boylar: 150, 155, …, 180 cm). 2 kişilik C(7, 2) =','7 students form a small population (heights: 150, 155, …, 180 cm). Samples of size 2 can be selected in C(7, 2) ='],
  ['Binom testi · ki-kare uyum iyiliği','Binomial test · chi-square goodness-of-fit test'],
  ['Üç para atalım; X = “yazı (T) sayısı”. TTH sonucu X = 2’ye, HHH sonucu X = 0’a gider.','Toss three coins and let X count the T outcomes. For TTH, X = 2; for HHH, X = 0.']
]) assert.equal(ui.translate(source),expected,'academic English: '+source);
assert.equal(ui.translate('pasta'),'pasta','do not translate a standalone user/data value without chart context');
assert.equal(ui.translate('pasta',{closest:selector=>selector==='[data-gt]'?{}:null}),'Pie chart');
assert.equal(ui.translate('ondalık için virgül (1,25), binlik için nokta (1.250); kesir de olur (3/8)'),
  'use a decimal point (1.25) and a thousands comma (1,250); fractions are also allowed (3/8)');
assert.equal(ui.translate('h = ⌈(maks − min + 1) / k⌉ = ⌈(440 − 195 + 1) / 6⌉ ='),
  'h = ⌈(max − min + 1) / k⌉ = ⌈(440 − 195 + 1) / 6⌉ =');
assert.equal(ui.translate('X ~ U(5, 10): f(x) = 1/5 = 0,2. Alan = 5 × 0,2 = 1 ✓.'),
  'X ~ U(5, 10): f(x) = 1/5 = 0,2. Area = 5 × 0.2 = 1 ✓.');
assert.equal(ui.translate('kapladıkları sıraların ortalamasını alır: 10, 10, 10 değerleri 3., 4. ve 5. sıradaysa her biri'),
  'receive the mean of the ranks they occupy: if three tied values 10, 10 and 10 occupy ranks 3, 4 and 5, each receives');
for (const [input,expected] of [
  ['1.250,75','1,250.75'], ['0,032','0.032'], ['−10.000,01','−10,000.01'],
  ['94,3 g','94.3 g'], ['−1.250,75 TL','−1,250.75 TL'], ['120 saat','120 hours'], ['5 birim','5 units'],
  ['1,25e−9','1.25e−9'], ['–','–'], ['%95','95%'], [stats.pValue(1e-20),'< 0.0001'],
  ['1,250.75','1,250.75'], ['1.25e-9','1.25e-9'], ['p = 0.032','p = 0.032'],
  ['x̄ = 1,25e−9','x̄ = 1,25e−9'], ['H₀: μ = 1,25','H₀: μ = 1,25'],
  ['SAHNE 2 / 7','SCENE 2 / 7'], ['Ders girişi','Course sign-in']
]) assert.equal(ui.translate(input),expected);
assert.equal(stats.readAnswer('1,250.75'),1250.75);
assert.equal(stats.readAnswer('0.032'),0.032);
assert.equal(stats.readAnswer('3/8'),0.375);
for (const [input,expected] of [
  ['1,250',1250],['1.234',1.234],['−1,250.75',-1250.75],
  ['1.25e−20',1.25e-20],['1,250/2',625],['0.00000001',1e-8]
]) assert.equal(stats.readAnswer(input),expected,'EN '+input);
assert.ok(Number.isNaN(stats.readAnswer('1,25')));
for (const [input,expected] of [
  ['Statistics for Business I · 14. hafta','Statistics for Business I · Week 14'],
  ['Statistics for Business II · 3. hafta','Statistics for Business II · Week 3'],
  ['Bahar · 1. hafta →','Spring · Week 1 →'],
  ['Ortalama · σ biliniyor','Mean · σ known'],
  ['Ortalama · σ bilinmiyor','Mean · σ unknown'],
  ['her kare ≈ 2 birim · 44 / 200 kullanıyor · H₀: %30','each square ≈ 2 units · 44 / 200 use it · H₀: 30%'],
  ['4 kusurlu / 100 · 5 parça çekilecek','4 defective out of 100 · 5 parts drawn'],
  ['💡 Yüzde = (f / n) × 100.','💡 Percentage = (f / n) × 100.'],
  ['“Katılmıyorum”','“Disagree”'],
  ['Kararsızım','Neither agree nor disagree'],
  ['cevabının yüzdesi kaçtır? (bir ondalık)','— what percentage of responses does this represent? (one decimal place)'],
  ['✏️ karalama kağıdı','✏️ Scratchpad'],
  ['kırmızı kalem','red pen'],
  ['⤢ büyüt','⤢ expand'],
  ['Karalamalar puanlanmaz; sayfa açık kaldıkça burada durur.','Scratchpad notes are not graded and remain until you close the page.'],
  ['h ≈ (maks − min) / k','h ≈ (max − min) / k'],
  ['E = (satır toplamı × sütun toplamı)/n','E = (row total × column total)/n'],
  ['%90: 1,645 · %95: 1,96 · %99: 2,576','90%: 1.645 · 95%: 1.96 · 99%: 2.576'],
  ['t = (x̄ − μ₀)/(s/√n), sd = n − 1','t = (x̄ − μ₀)/(s/√n), df = n − 1'],
  ['t = d̄/(sd/√n)','t = d̄/(sd/√n)']
]) assert.equal(ui.translate(input),expected,input);
assert.equal(w.IST_EN['formula.g12.1.label'],'Expected value');
assert.equal(w.IST_EN['formula.g13.1.label'],'Expected value');
assert.equal(ui.translate('P(X < 5) “5 hariç, altı” demektir; “en az 5” ise 5 dahil ve üstü.'),
  'P(X < 5) means “below 5, excluding 5”; “at least 5” means 5 and above.');
assert.equal(ui.translate('Satır en kötüleri: −4 · 2 · −3.'),'Row minima: −4 · 2 · −3.');
assert.equal(ui.translate('Satır 1,2, sütun ,05 → 1,25.'),'Row 1.2, column 0.05 → 1.25.');
assert.equal(ui.translate('Eksik anahtar sondası'),'Eksik anahtar sondası');
assert.ok(ui.missing.has('Eksik anahtar sondası'));
for (const term of ['Ortalama','Medyan','Varyans','Veri']) {
  const probe = term + ' sondası';
  ui.translate(probe);
  assert.ok(ui.missing.has(probe),probe);
}
assert.ok(!ui.missing.has('x̄ = 1,25e−9'));
assert.equal(course('student-a').StatLanguage.language,'en');
assert.equal(course('student-b').StatLanguage.language,'tr');
const second = course('student-b').StatLanguage;
second.set('en');
const guest = course(null).StatLanguage;
guest.set('tr');
guest.bindGuest('student-b');
assert.equal(guest.language,'en');
assert.equal(course('student-b').StatLanguage.language,'en');
ui.missing.clear();
for (const week of stats.H) for (let seed=1; seed<=150; seed++) {
  const questions = week.sorular(stats.rng(seed*7919+week.no));
  for (const q of questions) {
    const wrong=[];
    if (typeof q.yanlis==='function' && Number.isFinite(q.say)) for (const value of [q.say-1,q.say+1]) {
      try { wrong.push(q.yanlis(value)); } catch (_) {}
    }
    for (const part of [q.tag,q.q,q.g,q.goster,q.ornek,q.ip,q.n,...(q.o||[]),...(q.cz||[]),...Object.values(q.yn||{}),...wrong]) {
      if (!part) continue;
      for (const text of String(part).replace(/<[^>]*>/g,'\n').split('\n')) ui.translate(text);
    }
  }
}
assert.deepEqual([...ui.missing],[],'dynamic question text must be translated');
for (const week of stats.H) {
  assert.notEqual(ui.translate(week.tr),week.tr);
  assert.notEqual(ui.translate(week.gorsel.t),week.gorsel.t);
  stats.OZET[week.id].m.forEach((_,i)=> assert.ok(w.IST_EN['summary.'+week.id+'.'+i],week.id+' summary '+i));
}
ui.set('tr');
assert.equal(ui.translate('SAHNE 2 / 7'),'SAHNE 2 / 7');
for (const [input,expected] of [
  ['1,250',1.25],['1.234',1234],['−1.234,5',-1234.5],
  ['1,25e−20',1.25e-20],['1.234/2',617],['0,00000001',1e-8]
]) assert.equal(stats.readAnswer(input),expected,'TR '+input);
assert.ok(Number.isNaN(stats.readAnswer('1,250.75')));
assert.equal(evidence(),tr);
ui.set('en');ui.missing.clear();
const decodeHtml = s => s.replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"');
for (const week of stats.H) for (const scene of week.sahneler) {
  for (const part of [scene.b,...scene.t.split(/<[^>]*>/).map(decodeHtml)]) if (part.trim()) ui.translate(part);
}
assert.deepEqual([...ui.missing],[],'all lecture scene titles and text nodes must have translations');
console.log('27 weeks × 150 seeds × 5 questions. TR = EN = TR, SHA-256',tr);
async function aiRequest(){
  const dashboard = read('js/dashboard.js');
  const start = dashboard.indexOf('async function sendAcadiaMessage(text)');
  const send = dashboard.slice(start,dashboard.indexOf('window.sendAcadiaMessage =',start));
  const requests = [];
  const ctx = vm.createContext({
    currentUser: {}, acadiaRequestInFlight:false, acadiaChatHistory:[], acadiaSelectedCardId:null,
    window:{axStatChatLanguage:()=>ui.language,axAcadiaPrefix:()=>'[Statistics] '},
    localStorage:{getItem:()=>'en'},supabaseClient:{auth:{getSession:async()=>({data:{session:{access_token:'test'}}})}},
    SUPABASE_URL:'https://fixture.invalid',SUPABASE_ANON_KEY:'fixture',
    renderAcadiaMessage(){},document:{getElementById:()=>null},processAcadiaActionBlock:async()=>({displayText:'fixture'}),
    fetch:async(url,req)=>{requests.push(JSON.parse(req.body));return {ok:true,json:async()=>({reply:'fixture'})}}
  });
  vm.runInContext(send,ctx);
  for (const lang of ['tr','en']) {
    ui.set(lang);
    assert.equal(requests.length,lang==='tr'?0:1);
    await ctx.sendAcadiaMessage('question');
    assert.equal(requests.at(-1).language,lang);
    assert.equal(requests.at(-1).message,'[Statistics] question');
  }
  console.log('Acadia production request builder, mocked fetch: language tr/en and context verified. No provider calls.');
}
aiRequest().catch(e=>{console.error(e);process.exitCode=1});
