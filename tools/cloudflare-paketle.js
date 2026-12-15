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
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const KOK = path.join(__dirname, '..');
const HEDEF = path.join(KOK, 'dist');
/* 1: kökte yayına girenler (sayfalar *.html ile ayrıca) */
const KOK_DOSYA = new Set(['_headers', '_redirects', 'favicon.ico', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'sw.js', 'THIRD-PARTY-LICENSES.md']);
const KOK_KLASOR = new Set(['assets', 'css', 'js', 'kids', 'labs', 'formulo', 'ingilizce', 'cad', 'hukuk', 'analiz']); /* cad: Acadex CAD + Atölye (02.12.2026); hukuk: Acadex LexLab, Hukuk paketi (08.12.2026); analiz: Acadex Analiz + Acadex Stat (16.12.2026) */
/* 2: klasörlerde sunulan uzantılar */
const UZANTI = /\.(html|js|mjs|css|woff2?|ttf|otf|png|jpe?g|webp|avif|svg|gif|ico|mp3|mp4|webm|ogg|wav|json|webmanifest|glb|gltf|bin|wasm|csv|txt|xml|md)$/i;
const DAR = { md: /(^|\/)(THIRD-PARTY-LICENSES|LICEN[CS]E[^/]*)\.md$/i, txt: /(^|\/)(LISANS|LICEN[CS]E|robots)[^/]*\.txt$/i, csv: /^assets\/datasets\/[^/]+\.csv$/ };
/* 3: her düzeyde dışarıda */
const YASAK_KLASOR = /(^|\/)(tests?|__tests__|fixtures|node_modules|supabase|tools)(\/|$)/i;
const NODE = /require\(\s*['"](?:node:)?(fs|child_process|vm|path|os)['"]\s*\)|process\.env\b|Deno\.env\b/;

/* yol (dist'e göre, "/" ayraçlı) → null (yayında) ya da dışlanma nedeni */
const neden = (rel, oku) => {
  const p = rel.split('/'), ad = p[p.length - 1];
  if (p.some((x) => x.startsWith('.'))) return 'nokta';
  if (p.length === 1) return KOK_DOSYA.has(ad) || /^[\w-]+\.html$/.test(ad) ? null : 'kok';
  if (!KOK_KLASOR.has(p[0])) return 'kok';
  if (YASAK_KLASOR.test(rel)) return 'gelistirme-klasoru';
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

if (require.main === module) {
  const T = tara(KOK, '', []), al = T.filter((x) => x[1] === null), dis = T.filter((x) => x[1] !== null);
  fs.rmSync(HEDEF, { recursive: true, force: true });
  fs.mkdirSync(HEDEF);
  let boyut = 0;
  for (const [r, , sz] of al) {
    if (sz > 25 * 1024 * 1024) throw new Error('Cloudflare Pages dosya başına 25 MB sınırı: ' + r);
    fs.mkdirSync(path.dirname(path.join(HEDEF, r)), { recursive: true });
    fs.copyFileSync(path.join(KOK, r), path.join(HEDEF, r)); boyut += sz;
  }
  for (const f of ['_headers', '_redirects', 'index.html', 'sw.js']) if (!fs.existsSync(path.join(HEDEF, f))) throw new Error(f + ' eksik');
  if (al.length > 20000) throw new Error('Cloudflare Pages 20.000 dosya sınırı aşıldı: ' + al.length);
  const say = {}; dis.forEach((x) => { say[x[1]] = (say[x[1]] || 0) + 1; });
  console.log('dist/ hazır: ' + al.length + ' dosya, ' + (boyut / 1048576).toFixed(1) + ' MB · dışarıda: ' + JSON.stringify(say));
  if (process.argv.includes('--liste')) { al.forEach((x) => console.log('+ ' + x[0])); dis.forEach((x) => console.log('- ' + x[0] + '  [' + x[1] + ']')); }
}
module.exports = { neden, tara, KOK_DOSYA, KOK_KLASOR };
