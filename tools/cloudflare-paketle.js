/* ==========================================================================
   ACADEX · Cloudflare Pages paketi (tools/cloudflare-paketle.js), 19.11.2026
   Cloudflare Pages ayarı:  Build command:  node tools/cloudflare-paketle.js
                            Build output directory:  dist
   Sitede yayınlanan dosyaları dist/ klasörüne kopyalar; testler, Supabase kaynakları,
   node_modules, notlar ve araçlar yayına girmez. _headers ve _redirects (vercel.json'ın
   karşılığı) dist/ köküne gider.

   #75 (01.12.2026, SEC-01): yasak listesi yerine İZİN listesi. Yeni bir geliştirme dosyası
   adı bilinmese de yayına girmez:
     1  kökte yalnız KOK_DOSYA, kökteki *.html sayfaları ve KOK_KLASOR klasörleri
     2  klasörlerde yalnız tarayıcının sunduğu uzantılar (UZANTI); .md/.txt/.csv daraltılmış
     3  her düzeyde: nokta dosyaları, tests/fixtures/node_modules klasörleri, *.src.js,
        Node betikleri (fs/child_process/vm require'ı ya da process.env okuyan .js) çıkar
   Dışarıda kalan her dosya nedeniyle sayılır; `--liste` dist manifestini ve dışlananları yazar.

   MASTER V3 FIX-10 (15.12.2026): (a) "_" ile başlayan KLASÖR her düzeyde geliştirme klasörüdür (yerel kids/ses/_deneme ElevenLabs denemeleri
   gitignore'da ama yerelde derlenen dist'e giriyordu); kökteki _headers/_redirects DOSYADIR, etkilenmez. (b) GİZLİ ANAHTAR KAPISI: yayına girecek
   metin dosyalarında sunucu anahtarı örüntüsü (service_role / sb_secret Supabase anahtarı, Google/Gemini, Groq, Tavily, OpenAI, ElevenLabs, özel
   anahtar bloğu) varsa derleme DURUR; iletide yalnız dosya yolu ve tür yazılır, değer asla. Herkese açık anon/publishable anahtar engellenmez.
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const KOK = path.join(__dirname, '..');
const HEDEF = path.join(KOK, 'dist');
/* 1: kökte yayına girenler (sayfalar *.html ile ayrıca) */
const KOK_DOSYA = new Set(['_headers', '_redirects', 'favicon.ico', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'sw.js', 'THIRD-PARTY-LICENSES.md']);
const KOK_KLASOR = new Set(['assets', 'css', 'js', 'kids', 'labs', 'formulo', 'ingilizce', 'cad', 'hukuk', 'analiz', 'ceviri']); /* ceviri: Acadex Çeviri (30.12.2026); cad: Acadex CAD + Atölye (02.12.2026); hukuk: Acadex LexLab, Hukuk paketi (08.12.2026); analiz: Acadex Analiz + Acadex Stat (16.12.2026) */
/* 2: klasörlerde sunulan uzantılar */
const UZANTI = /\.(html|js|mjs|css|woff2?|ttf|otf|png|jpe?g|webp|avif|svg|gif|ico|mp3|mp4|webm|ogg|wav|json|webmanifest|glb|gltf|bin|wasm|csv|txt|xml|md)$/i;
const DAR = { md: /(^|\/)(THIRD-PARTY-LICENSES|LICEN[CS]E[^/]*)\.md$/i, txt: /(^|\/)(LISANS|LICEN[CS]E|robots)[^/]*\.txt$/i, csv: /^assets\/datasets\/[^/]+\.csv$/ };
/* 3: her düzeyde dışarıda */
const YASAK_KLASOR = /(^|\/)(tests?|__tests__|fixtures|node_modules|supabase|tools|_[^/]*)(\/|$)/i;
/* FIX-10 (b): değer döndürmez; yalnız tür adları */
const GIZLI_METIN = /\.(html|js|mjs|css|json|webmanifest|txt|xml|md|csv|svg)$/i;
/* RC-04 (yanlış pozitif "…/sit-at-your-desk-and-open-your-book-2459af.mp3": "sk-" önünde harf) + FINAL RC MICRO FIX (Codex son doğrulaması: "fixture/sk-proj-…" yol önekiyle
   kaçıyordu, sol sınır "/ . - _" karakterlerini de dışlıyordu). Üç biçim: (1) ayırt edici önekli anahtar (proj/svcacct/admin/None/ant) HİÇBİR sol sınır istemez; (2) eski tür
   "sk-" + ≥32 harf-rakam (tire/alt çizgisiz gövde: sözcük-tire yolu bu biçimde olamaz) sol sınır istemez; (3) genel "sk-" + ≥20 yalnız önünde harf/rakam YOKSA (yol, tırnak, =, /, -, _ önekleri
   yakalanır; "desk-and-…" gibi sözcük içi "sk-" değil). ElevenLabs "sk_" + onaltılık: \b sınırları kalktı (önüne/arkasına harf eklenince kaçıyordu). */
const GIZLI = [['google', /AIza[0-9A-Za-z_-]{35}/], ['groq', /gsk_[A-Za-z0-9]{20,}/], ['tavily', /tvly-[A-Za-z0-9-]{16,}/],
  ['openai', /sk-(?:proj|svcacct|admin|None|ant)-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{32,}|(?<![A-Za-z0-9])sk-[A-Za-z0-9_-]{20,}/],
  ['elevenlabs', /sk_[a-f0-9]{40,}/], ['supabase-secret', /sb_secret_[A-Za-z0-9_-]{10,}/], ['ozel-anahtar', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/]];
const gizliTara = (metin) => { const t = String(metin || ''), o = GIZLI.filter(([, re]) => re.test(t)).map(([k]) => k);
  (t.match(/eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g) || []).forEach((j) => { try { const p = JSON.parse(Buffer.from(j.split('.')[1], 'base64url').toString('utf8')); if (p && p.role === 'service_role' && o.indexOf('supabase-service-role') < 0) o.push('supabase-service-role'); } catch (e) { /* JWT değil */ } });
  return o; };
/* Acadex Convert'in hazır motorları (27.12.2026): Emscripten/pdf.js/Tesseract dosyaları Node dalı da içerir ve .pfb/.gz uzantılıdır; tarayıcıya sunulur. Gizli anahtar taraması yine uygulanır. */
const MOTOR = /^(?:analiz\/convert\/motor|ceviri\/motor|ceviri\/model|ceviri\/osr)\/[\w./-]+\.(js|mjs|wasm|bin|json|gz|pfb|ttf|txt)$/;
const NODE = /require\(\s*['"](?:node:)?(fs|child_process|vm|path|os)['"]\s*\)|process\.env\b|Deno\.env\b/;

/* yol (dist'e göre, "/" ayraçlı) → null (yayında) ya da dışlanma nedeni */
const neden = (rel, oku) => {
  const p = rel.split('/'), ad = p[p.length - 1];
  if (p.some((x) => x.startsWith('.'))) return 'nokta';
  if (p.length === 1) return KOK_DOSYA.has(ad) || /^[\w-]+\.html$/.test(ad) ? null : 'kok';
  if (!KOK_KLASOR.has(p[0])) return 'kok';
  if (YASAK_KLASOR.test(rel)) return 'gelistirme-klasoru';
  if (MOTOR.test(rel)) return null;
  if (!UZANTI.test(ad)) return 'uzanti';
  const uz = ad.split('.').pop().toLowerCase();
  if (DAR[uz] && !DAR[uz].test(rel)) return 'belge/veri';
  if (/\.src\.m?js$/i.test(ad)) return 'kaynak';
  if (/\.m?js$/i.test(ad) && NODE.test(oku())) return 'node-betigi';
  return null;
};

const tara = (k, rel, cik) => {
  for (const a of fs.readdirSync(k).sort()) {
    const tam = path.join(k, a), r = rel ? rel + '/' + a : a, st = fs.lstatSync(tam);
    if (st.isSymbolicLink()) { cik.push([r, 'baglanti']); continue; }
    if (st.isDirectory()) {
      if (!rel && !KOK_KLASOR.has(a)) { cik.push([r + '/', 'kok']); continue; }
      if (a.startsWith('.') || YASAK_KLASOR.test(r)) { cik.push([r + '/', a.startsWith('.') ? 'nokta' : 'gelistirme-klasoru']); continue; }
      tara(tam, r, cik); continue;
    }
    const n = neden(r, () => fs.readFileSync(tam, 'utf8'));
    cik.push([r, n, st.size]);
  }
  return cik;
};

/* Orbis · kilit ekranına günün kelimesi (26.12.2026): 600 hazır görsel depoda altı pakette durur (tools/kilit-ekrani/<seviye>.paket tam ekran JPEG,
   <seviye>-foto.paket kişinin kendi fotoğrafının üstüne binen saydam PNG kart),
   derlemede dist/ingilizce/gunun/<seviye>/001.jpg… olarak açılır. Paket: 'ORB1' · adet (uint32 LE) · her görselin boyu · görseller. */
const kilitAc = (kaynak, hedef) => {
  if (!fs.existsSync(kaynak)) return 0;
  let n = 0;
  for (const a of fs.readdirSync(kaynak).filter((x) => /^[a-z-]+\.paket$/.test(x)).sort()) {
    const b = fs.readFileSync(path.join(kaynak, a)), adet = b.length > 8 ? b.readUInt32LE(4) : 0, k = path.join(hedef, a.replace('.paket', ''));
    if (b.toString('latin1', 0, 4) !== 'ORB1' || !adet || adet > 999) throw new Error('kilit ekranı paketi bozuk: ' + a);
    fs.mkdirSync(k, { recursive: true });
    let y = 8 + 4 * adet;
    for (let i = 0; i < adet; i++) {
      const u = b.readUInt32LE(8 + 4 * i), g = b.subarray(y, y + u), jpg = g[0] === 0xFF && g[1] === 0xD8, png = g.toString('latin1', 1, 4) === 'PNG'; y += u;
      if (g.length !== u || !(jpg || png)) throw new Error('kilit ekranı paketi bozuk: ' + a + ' #' + (i + 1));
      fs.writeFileSync(path.join(k, String(i + 1).padStart(3, '0') + (jpg ? '.jpg' : '.png')), g); n++;
    }
    if (y !== b.length) throw new Error('kilit ekranı paketi bozuk (uzunluk): ' + a);
  }
  return n;
};

if (require.main === module) {
  const T = tara(KOK, '', []), al = T.filter((x) => x[1] === null), dis = T.filter((x) => x[1] !== null);
  const sizinti = al.filter(([r]) => GIZLI_METIN.test(r)).map(([r]) => [r, gizliTara(fs.readFileSync(path.join(KOK, r), 'utf8'))]).filter((x) => x[1].length);
  if (sizinti.length) throw new Error('Yayın durduruldu: gizli anahtar örüntüsü (değer yazılmadı): ' + sizinti.map((x) => x[0] + ' [' + x[1].join(',') + ']').join('; '));
  fs.rmSync(HEDEF, { recursive: true, force: true });
  fs.mkdirSync(HEDEF);
  let boyut = 0;
  for (const [r, , sz] of al) {
    if (sz > 25 * 1024 * 1024) throw new Error('Cloudflare Pages dosya başına 25 MB sınırı: ' + r);
    fs.mkdirSync(path.dirname(path.join(HEDEF, r)), { recursive: true });
    fs.copyFileSync(path.join(KOK, r), path.join(HEDEF, r)); boyut += sz;
  }
  const kilit = kilitAc(path.join(__dirname, 'kilit-ekrani'), path.join(HEDEF, 'ingilizce', 'gunun'));
  for (const f of ['_headers', '_redirects', 'index.html', 'sw.js']) if (!fs.existsSync(path.join(HEDEF, f))) throw new Error(f + ' eksik');
  if (al.length + kilit > 20000) throw new Error('Cloudflare Pages 20.000 dosya sınırı aşıldı: ' + (al.length + kilit));
  const say = {}; dis.forEach((x) => { say[x[1]] = (say[x[1]] || 0) + 1; });
  console.log('dist/ hazır: ' + al.length + ' dosya + ' + kilit + ' kilit ekranı görseli, ' + (boyut / 1048576).toFixed(1) + ' MB · dışarıda: ' + JSON.stringify(say));
  if (process.argv.includes('--liste')) { al.forEach((x) => console.log('+ ' + x[0])); dis.forEach((x) => console.log('- ' + x[0] + '  [' + x[1] + ']')); }
}
module.exports = { neden, tara, gizliTara, kilitAc, KOK_DOSYA, KOK_KLASOR };
