'use strict';
/* V1 RELEASE SAFETY FREEZE · ESKİ EDİTÖR (acadex-sunum.html) GERÇEK CHROMIUM SÜRÜCÜSÜ (çevrimdışı, ağ yok, hesap yok).
   Sayfa yerel sunucudan sunulur; CDN betikleri V1_VENDOR klasöründeki yerel kopyalarla değiştirilir (fabric/jspdf/supabase/tailwind/fa.css; Supabase istemcisi çağrı yapmaz).
   Kullanım: const S = require('./_v1-eski-editor.js'); await S.kos({ agac, profil, adimlar: [...JS dizeleri], bekle }) → { durum, ls } (sayfa durumu + localStorage).
   Kalıcı profil (user-data-dir) VE aynı PORT (localStorage kaynağı = adres+port) olduğunda localStorage koşular arasında sürer (yeniden açma); farklı profil = ikinci tarayıcı. Dış ağ yok, gerçek sağlayıcı yok. */
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), { execFile } = require('node:child_process');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const VEND = process.env.V1_VENDOR || path.join(__dirname, 'fixtures', 'vendor');
const harita = { 'https://cdn.tailwindcss.com': ['tailwind.js', 'application/javascript'], 'https://cdnjs.cloudflare.com/ajax/libs/fabric.js/5.3.1/fabric.min.js': ['fabric.min.js', 'application/javascript'],
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js': ['jspdf.umd.min.js', 'application/javascript'], 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js': ['supabase.min.js', 'application/javascript'],
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css': ['fa.css', 'text/css'] };
const sayfaHazirla = (agac, adimlar, bekle) => {
  let h = fs.readFileSync(path.join(agac, 'acadex-sunum.html'), 'utf8').replace(/\r\n/g, '\n');
  Object.keys(harita).forEach((u) => { h = h.split(u).join('/v/' + harita[u][0]); });
  h = h.replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/g, '').replace(/<link rel="preconnect"[^>]*>/g, '');
  const oku = `(function(){var D=window.__diag={hata:[],ag:[]};window.addEventListener('error',function(e){D.hata.push(String(e.message||e).slice(0,200));});window.__fetch0=window.fetch;window.fetch=function(u){D.ag.push(String(u).slice(0,120));return Promise.reject(new Error('ag yok'));};
    window.__yaz=function(){var ls={};try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);ls[k]=String(localStorage.getItem(k)).length;}}catch(e){}
      var raw=null;try{raw=JSON.parse(localStorage.getItem('acadia_presentation_data')||'null');}catch(e){}
      var st={asetat:typeof slides!=='undefined'?slides.length:-1,cur:typeof currentSlideIndex!=='undefined'?currentSlideIndex:-1,nesne:(typeof canvas!=='undefined'&&canvas&&canvas.getObjects)?canvas.getObjects().length:-1,not:(document.getElementById('txtPresenterNotes')||{}).value,hazir:typeof editorHazir!=='undefined'?editorHazir:null};
      var kay=raw?{asetat:raw.slides.length,nesne:raw.slides.map(function(s){try{return (s.canvasData&&s.canvasData.objects||[]).length;}catch(e){return -1;}}),not:raw.slides.map(function(s){return s.notes||'';}),cur:raw.currentSlideIndex}:null;
      var pre=document.createElement('pre');pre.id='diag';pre.textContent=JSON.stringify({st:st,kay:kay,ls:ls,hata:D.hata,ag:D.ag});document.body.appendChild(pre);};
    window.addEventListener('load',function(){setTimeout(async function(){try{ ${adimlar.join('\n')} }catch(e){D.hata.push('ADIM:'+String(e&&e.message||e));} if(!window.__kapat) window.__yaz(); else location.replace('about:blank');},${bekle || 2500});});})();`;
  return h.replace('</body>', '<script>' + oku + '</script></body>');
};
const kos = ({ agac, profil, adimlar, bekle, sure, port: PORT }) => new Promise((res, rej) => {
  let govde = '';
  const srv = http.createServer((q, r) => {
    if (q.url.startsWith('/v/')) { const f = path.join(VEND, q.url.slice(3)); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', q.url.endsWith('.css') ? 'text/css' : 'application/javascript'); return r.end(fs.readFileSync(f)); }
    if (q.url.startsWith('/sayfa')) { r.setHeader('content-type', 'text/html; charset=utf-8'); return r.end(sayfaHazirla(agac, adimlar || [], bekle)); }
    r.statusCode = 204; r.end(); });
  srv.listen(PORT || 0, '127.0.0.1', () => {
    const port = srv.address().port; fs.mkdirSync(profil, { recursive: true });
    const arg = ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--user-data-dir=' + profil, '--virtual-time-budget=' + (sure || 20000), '--dump-dom', 'http://127.0.0.1:' + port + '/sayfa'];
    execFile(CHROME, arg, { maxBuffer: 128 << 20, timeout: 90000 }, (e, out) => { srv.close(); if (e && !out) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return res({ yok: true, ham: String(out).slice(0, 200) });
      res(JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))); }); }); });
module.exports = { kos, VEND };
