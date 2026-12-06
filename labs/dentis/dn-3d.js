/* ==========================================================================
   ACADEX DENTİS LAB · 3B çekirdek (labs/dentis/dn-3d.js), 04.12.2026 — ES modülü
   three.js (index.html'deki importmap; Anatomi Lab ile aynı sürüm 0.160.0).
   - agiz(): Z-Anatomy gerçek diş/çene/diş eti/dil ağları (data/dn-agiz.js, CC BY-SA 4.0), mm, merkezlenmiş;
     dişler bir kez inceltilip (orta nokta bölme + Taubin) yumuşatılır; alt çene TME ekseninde açılır.
   - fantom(): eğitim mankeni yüzü; ağız deliği gölgelendiricide (discard), iç yüz ağız boşluğu rengi, dudaklar tüp.
   - anatomi(el, o): döndür/yakınlaştır, dişe dokun (o.onSec), katmanlar, ağız açıklığı.
   - cekim(el, o): aynı ağızda bir dişin çekimi (enjektör, elevatör, davye, soket, tampon) için sahne denetimi.
   - tedavi(el, o): voksel diş (dn-voksel.js) üzerinde freze/kompozit/ışık/eğe; yüzey surface nets ile yeniden çıkarılır.
   Klasik betikler window.DN3D üzerinden çağırır (DN.uc() yükleyicisi, dn-tedavi.js).
   ========================================================================== */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { alet, yerlestir } from './dn-alet3d.js';

const konum = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const VX = window.DNVOX;

/* ---------------- sahne çatısı ---------------- */
function sahneKur(el, o = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!o.yakala });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none';
  renderer.domElement.tabIndex = 0;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.environmentIntensity = o.env == null ? 0.45 : o.env;
  const camera = new THREE.PerspectiveCamera(o.fov || 34, 1, 1, 4000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.screenSpacePanning = true;
  /* ışık: ünit lambası (gölgeli spot) + gökyüzü/zemin + arka kenar */
  scene.add(new THREE.HemisphereLight(0xfdf6ee, 0x7a5058, 0.38));
  /* ünit lambası: sıcak beyaz, yumuşak kenarlı spot (gölgeli) */
  const lamba = new THREE.SpotLight(0xfff2df, 2.3, 0, 0.38, 0.9, 0);
  lamba.position.set(40, 260, 360); lamba.castShadow = true; lamba.shadow.mapSize.set(2048, 2048); lamba.shadow.bias = -0.0004; lamba.shadow.normalBias = 0.6;
  lamba.shadow.camera.near = 100; lamba.shadow.camera.far = 900;
  scene.add(lamba, lamba.target);
  const kenar = new THREE.DirectionalLight(0xcfe6ff, 0.55); kenar.position.set(-220, 80, -200); scene.add(kenar);
  /* derinlik gölgesi (GTAO): masaüstünde açık, dokunmatik/dar ekranda kapalı */
  const aoAcik = o.ao !== false && window.innerWidth >= 760 && !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  let composer = null, gtao = null;
  if (aoAcik) {
    try {
      composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType })); composer.addPass(new RenderPass(scene, camera));   /* çoklu örnek: kenarlarda tırtık ve koyu saçak olmasın */
      gtao = new GTAOPass(scene, camera, 512, 512);
      gtao.updateGtaoMaterial({ radius: o.aoR || 3, distanceExponent: 1.5, thickness: 0.9, scale: 1.0, samples: 16, distanceFallOff: 1 });
      gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 1.2, normalPhi: 3, radius: 8, rings: 3, samples: 16 });   /* silüette noktalı iz kalmasın: ince kalınlık, geniş süzgeç */
      gtao.blendIntensity = o.aoG || 0.85;
      /* parçacık, ışın ve saydam yüzeyler AO'ya girmez */
      const ac = gtao._visibilityCache || new Map(); gtao._visibilityCache = ac;
      gtao.overrideVisibility = function () { scene.traverse((x) => { ac.set(x, x.visible); if (x.isPoints || x.isLine || x.isSprite || (x.material && (x.material.transparent || x.material.isMeshBasicMaterial || x.material.isShadowMaterial))) x.visible = false; }); };
      gtao.restoreVisibility = function () { scene.traverse((x) => { if (ac.has(x)) x.visible = ac.get(x); }); ac.clear(); };
      composer.addPass(gtao); composer.addPass(new OutputPass());
    } catch (e) { composer = null; }
  }
  let w = 0, h = 0, oldu = false, raf = 0, sonKare = performance.now();
  const kareler = [];
  const boyut = () => { const r = el.getBoundingClientRect(); const nw = Math.max(1, r.width | 0), nh = Math.max(1, r.height | 0); if (nw === w && nh === h) return; w = nw; h = nh; renderer.setSize(w, h, false); if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); } camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(boyut); ro.observe(el); boyut();
  const dongu = (t) => { if (oldu) return; raf = requestAnimationFrame(dongu); const dt = Math.min(0.05, (t - sonKare) / 1000); sonKare = t; controls.update(); kareler.forEach((f) => f(dt, t)); if (composer) composer.render(dt); else renderer.render(scene, camera); };
  raf = requestAnimationFrame(dongu);
  const yok = () => { oldu = true; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); if (composer) composer.dispose(); renderer.dispose(); pm.dispose(); renderer.domElement.remove(); };
  return { renderer, scene, camera, controls, lamba, kareler, yok, el, boyut, composer, gtao };
}

/* ---------------- geometri yardımcıları ---------------- */
/* orta nokta bölme (1 düzey) + Taubin yumuşatma: Z-Anatomy'nin köşeli dişlerini yuvarlar */
function incelt(P, I, tur = 4) {
  const kenar = new Map(), Pn = Array.from(P), In = [];
  const orta = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let v = kenar.get(k); if (v == null) { v = Pn.length / 3; Pn.push((P[a * 3] + P[b * 3]) / 2, (P[a * 3 + 1] + P[b * 3 + 1]) / 2, (P[a * 3 + 2] + P[b * 3 + 2]) / 2); kenar.set(k, v); } return v; };
  for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], ab = orta(a, b), bc = orta(b, c), ca = orta(c, a); In.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); }
  const n = Pn.length / 3, kom = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < In.length; i += 3) { const a = In[i], b = In[i + 1], c = In[i + 2]; kom[a].add(b).add(c); kom[b].add(a).add(c); kom[c].add(a).add(b); }
  let X = Float32Array.from(Pn);
  const adim = (f) => { const Y = new Float32Array(X.length); for (let v = 0; v < n; v++) { let sx = 0, sy = 0, sz = 0, m = 0; kom[v].forEach((u) => { sx += X[u * 3]; sy += X[u * 3 + 1]; sz += X[u * 3 + 2]; m++; }); if (!m) { Y.set(X.subarray(v * 3, v * 3 + 3), v * 3); continue; } Y[v * 3] = X[v * 3] + f * (sx / m - X[v * 3]); Y[v * 3 + 1] = X[v * 3 + 1] + f * (sy / m - X[v * 3 + 1]); Y[v * 3 + 2] = X[v * 3 + 2] + f * (sz / m - X[v * 3 + 2]); } X = Y; };
  for (let t = 0; t < tur; t++) { adim(0.5); adim(-0.53); }
  return { P: X, I: Uint32Array.from(In) };
}
/* aynı konumdaki tepe noktalarını birleştir: dikiş yerlerinde normal kırılmasın (yüzeyde köşeli yama görünmesin) */
function kaynak(P, I) {
  const m = new Map(), Pn = [], es = new Uint32Array(P.length / 3);
  for (let v = 0; v < P.length / 3; v++) { const k = Math.round(P[v * 3] * 200) + ',' + Math.round(P[v * 3 + 1] * 200) + ',' + Math.round(P[v * 3 + 2] * 200); let j = m.get(k); if (j == null) { j = Pn.length / 3; Pn.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); m.set(k, j); } es[v] = j; }
  const In = []; for (let i = 0; i < I.length; i += 3) { const a = es[I[i]], b = es[I[i + 1]], c = es[I[i + 2]]; if (a !== b && b !== c && a !== c) In.push(a, b, c); }
  return { P: Float32Array.from(Pn), I: Uint32Array.from(In) };
}
function geo(P, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }

/* ---------------- doku gölgelendirici: 3B gürültüyle renk dalgası + ekran türevli kabartma (UV gerekmez; Anatomi Lab ile aynı yaklaşım)
   o.bump (kabartma), o.freq (1/mm), o.vary (renk dalgası), o.kenar (mine: kenarda yarı saydam sıcak ışıma), o.islak (ıslak parlama) ---------------- */
const GURULTU = `
float dnh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float dnn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(dnh(i),dnh(i+vec3(1,0,0)),f.x),mix(dnh(i+vec3(0,1,0)),dnh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dnh(i+vec3(0,0,1)),dnh(i+vec3(1,0,1)),f.x),mix(dnh(i+vec3(0,1,1)),dnh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float dnf(vec3 p){return .55*dnn(p)+.28*dnn(p*2.07)+.17*dnn(p*4.13);}`;
function doku(mat, o) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uBump = { value: o.bump || 0 }; sh.uniforms.uFreq = { value: o.freq || 1 }; sh.uniforms.uVar = { value: o.vary || 0 }; sh.uniforms.uKenar = { value: o.kenar || 0 }; sh.uniforms.uCiz = { value: o.cizgi || 0 };
    const B = !!o.bolge;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDP;' + (B ? 'attribute vec2 aB;varying vec2 vB;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvDP = position;' + (B ? 'vB = aB;' : ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDP;uniform float uBump,uFreq,uVar,uKenar,uCiz;float dnH,dnB;' + (B ? 'varying vec2 vB;' : '') + GURULTU)
      /* uCiz: minede yatay büyüme çizgileri (perikimata); bolge: diş eti noktalanması (x) ve mukoza damarları (y) */
      .replace('#include <color_fragment>', '#include <color_fragment>\ndnH=dnf(vDP*uFreq)+uCiz*sin(vDP.y*7.5+dnn(vDP*.8)*2.5);dnB=uBump;diffuseColor.rgb*=mix(1.-uVar,1.+uVar*.35,dnf(vDP*uFreq));' + (B ? 'dnB*=mix(.35,1.7,vB.x);{float vn=abs(dnn(vDP*vec3(.32,.5,.32))-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.08,.16),(1.-smoothstep(0.,.028,vn))*vB.y*.55);}' : ''))
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
{vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float hx=dFdx(dnH),hy=dFdy(dnH);vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);vec3 g=sign(det)*(hx*r1+hy*r2);float sil=smoothstep(.08,.35,abs(dot(normal,normalize(vViewPosition))));vec3 nb=abs(det)*normal-dnB*sil*g;normal=dot(nb,nb)>1e-12?normalize(nb):normal;}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2);totalEmissiveRadiance+=vec3(1.,.93,.82)*fr*uKenar*.35;}`);
  };
  mat.customProgramCacheKey = () => 'dn' + (o.bump || 0) + '_' + (o.freq || 0) + '_' + (o.vary || 0) + '_' + (o.kenar || 0) + '_' + (o.cizgi || 0) + (o.bolge ? 'b' : '');
  return mat;
}

/* ---------------- malzemeler ---------------- */
const MAL = {
  dis: () => doku(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.4, sheenColor: new THREE.Color(0xfff2e0), sheenRoughness: 0.4, ior: 1.62, specularIntensity: 0.9 }), { bump: 0.014, freq: 3.2, vary: 0.035, kenar: 1.25, cizgi: 0.08 }),
  /* diş eti: renk tepe noktalarından (boyunda açık mercan, yapışık diş eti, kırmızı mukoza), noktalanma ve damar aB'den */
  diseti: () => doku(new THREE.MeshPhysicalMaterial({ vertexColors: true, color: 0xffffff, roughness: 0.36, clearcoat: 0.75, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: new THREE.Color(0xffc8c8), sheenRoughness: 0.5 }), { bump: 0.06, freq: 2.4, vary: 0.07, bolge: true }),
  kemik: () => doku(new THREE.MeshPhysicalMaterial({ color: 0xd98288, roughness: 0.5, clearcoat: 0.45, sheen: 0.4, sheenColor: new THREE.Color(0xf6b4b8) }), { bump: 0.03, freq: 1.4, vary: 0.08 }),
  dil: () => doku(new THREE.MeshPhysicalMaterial({ color: 0xd56b74, roughness: 0.46, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.7, sheenColor: new THREE.Color(0xffb0b6) }), { bump: 0.16, freq: 1.25, vary: 0.14 }),
  krom: () => new THREE.MeshPhysicalMaterial({ color: 0xd9dee5, metalness: 1, roughness: 0.22 }),
  ten: () => doku(new THREE.MeshPhysicalMaterial({ color: 0xe9c9ad, roughness: 0.62, sheen: 0.5, sheenColor: new THREE.Color(0xffe4d0), sheenRoughness: 0.6 }), { bump: 0.01, freq: 0.6, vary: 0.04 })
};

/* ---------------- gerçek ağız ---------------- */
let AGIZ_ON = null;   /* ağır iş bir kez: çözülmüş ve yumuşatılmış geometriler */
function agizHazirla() {
  if (AGIZ_ON) return AGIZ_ON;
  const A = window.AXDENTIS_AGIZ; if (!A) throw new Error('dn-agiz verisi yok');
  const ham = A.parca.map((p) => ({ p, ...VX.parcaAc(p) }));
  /* merkez: dişlerin sınır kutusu */
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  ham.filter((x) => x.p.fdi).forEach((x) => { for (let i = 0; i < x.P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], x.P[i + k]); mx[k] = Math.max(mx[k], x.P[i + k]); } });
  const c = mn.map((a, k) => (a + mx[k]) / 2);
  ham.forEach((x) => { for (let i = 0; i < x.P.length; i += 3) for (let k = 0; k < 3; k++) x.P[i + k] -= c[k]; });
  /* oklüzal düzlem: üst dişlerin en altı ile alt dişlerin en üstü */
  let ustMin = 1e9, altMax = -1e9;
  ham.filter((x) => x.p.fdi).forEach((x) => { for (let i = 1; i < x.P.length; i += 3) { if (x.p.fdi < 30) ustMin = Math.min(ustMin, x.P[i]); else altMax = Math.max(altMax, x.P[i]); } });
  const okl = (ustMin + altMax) / 2;
  const parca = ham.map((x) => {
    let P = x.P, I = x.I;
    /* aynalanmış (.l) ağlarda üçgen sırası ters: işaretli hacim negatifse çevir */
    let vol = 0; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; vol += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
    if (vol < 0) { I = I.slice(); for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } }
    if (x.p.fdi || x.p.t === 'diseti' || x.p.t === 'dil') { const w = kaynak(P, I); P = w.P; I = w.I; }
    if (x.p.fdi) { let r = incelt(P, I, 6); r = incelt(r.P, r.I, 4); P = r.P; I = r.I; }
    else if (x.p.t === 'dil') { let r = incelt(P, I, 6); r = incelt(r.P, r.I, 6); P = r.P; I = r.I; }
    else if (x.p.t === 'diseti') { const r = incelt(P, I, 2); P = r.P; I = r.I; }
    return { n: x.p.n, t: x.p.t, fdi: x.p.fdi, P, I };
  });
  /* diş eti bölgeleri: her tepe noktasının en yakın dişe uzaklığı (2 mm ızgara) → renk + noktalanma + mukoza */
  const ız = new Map(), anah = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  parca.filter((x) => x.fdi).forEach((x) => { for (let i = 0; i < x.P.length; i += 9) { const k = anah(Math.floor(x.P[i] / 2), Math.floor(x.P[i + 1] / 2), Math.floor(x.P[i + 2] / 2)); let L = ız.get(k); if (!L) ız.set(k, L = []); L.push(x.P[i], x.P[i + 1], x.P[i + 2]); } });
  parca.filter((x) => x.t === 'diseti').forEach((x) => {
    const n = x.P.length / 3, C = new Float32Array(n * 3), B = new Float32Array(n * 2);
    for (let v = 0; v < n; v++) {
      const px = x.P[v * 3], py = x.P[v * 3 + 1], pz = x.P[v * 3 + 2], cx = Math.floor(px / 2), cy = Math.floor(py / 2), cz = Math.floor(pz / 2); let d2 = 1e9;
      for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (let e = -4; e <= 4; e++) { const L = ız.get(anah(cx + a, cy + b, cz + e)); if (!L) continue; for (let i = 0; i < L.length; i += 3) { const dd = (L[i] - px) ** 2 + (L[i + 1] - py) ** 2 + (L[i + 2] - pz) ** 2; if (dd < d2) d2 = dd; } }
      const d = Math.sqrt(d2), muk = THREE.MathUtils.smoothstep(d, 4.5, 8.5), kenar = 1 - THREE.MathUtils.smoothstep(d, 0.6, 1.8);
      /* boyun (marjinal/papil): açık mercan · yapışık: mercan pembe, noktalı · alveoler mukoza: koyu kırmızı, damarlı */
      C[v * 3] = lin(0.9 + 0.04 * kenar - 0.17 * muk); C[v * 3 + 1] = lin(0.55 + 0.08 * kenar - 0.27 * muk); C[v * 3 + 2] = lin(0.57 + 0.06 * kenar - 0.22 * muk);
      B[v * 2] = (1 - muk) * (1 - kenar * 0.75); B[v * 2 + 1] = muk;
    }
    x.renk = C; x.bolge = B;
  });
  AGIZ_ON = { parca, okl, lisans: A.lisans, merkez: c };
  return AGIZ_ON;
}
const lin = (x) => Math.pow(Math.max(0, x), 2.2);
function disRenk(g, ust, on, fdi) {
  const sd = fdi ? (Math.sin(fdi * 12.9898) * 43758.5453) % 1 : 0, ton = Math.abs(sd);   /* dişler arası hafif ton farkı (A1–A3 arası) */
  /* kron fildişi beyazı, boyun ve kök dentin sarısı: kron ucundan uzaklığa göre */
  const P = g.attributes.position.array, n = P.length / 3, b = g.boundingBox, H = b.max.y - b.min.y, C = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = P[i * 3 + 1], t = ust ? (y - b.min.y) / H : (b.max.y - y) / H;   /* 0 = kesici kenar / tüberkül, 1 = apeks */
    const k = THREE.MathUtils.smoothstep(t, 0.36, 0.5), u = 1 - THREE.MathUtils.smoothstep(t, 0.0, 0.08) * 0.03;
    let r = (0.97 * (1 - k) + 0.90 * k) * u, gg = (0.95 * (1 - k) + 0.80 * k) * u, bl = (0.90 * (1 - k) + 0.60 * k) * u;
    if (on) { const ins = 1 - THREE.MathUtils.smoothstep(t, 0.0, 0.13); r -= ins * 0.13; gg -= ins * 0.08; bl += ins * 0.02; }   /* kesici kenarda mavi-gri yarı saydamlık */
    const sv = 1 - k * 0.5; r *= 1 - 0.015 * ton * sv; gg *= 1 - 0.03 * ton * sv; bl *= 1 - 0.07 * ton * sv;
    C[i * 3] = lin(r * 0.985); C[i * 3 + 1] = lin(gg * 0.97); C[i * 3 + 2] = lin(bl * 0.94);   /* tepe rengi doğrusal uzayda: sRGB tonları çevrilir (yoksa diş bembeyaz görünür) */
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
}
function agiz() {
  const H = agizHazirla(), grup = new THREE.Group(), ust = new THREE.Group(), alt = new THREE.Group(), disler = {}, kemik = [], diseti = [];
  grup.add(ust, alt);
  let dil = null, mand = null;
  H.parca.forEach((p) => {
    if (p.t === 'diseti') {
      /* tek ağ: üçgenler oklüzal düzleme göre üst / alt diş etine ayrılır (alt çeneyle birlikte açılsın) */
      const Iu = [], Ia = [];
      for (let i = 0; i < p.I.length; i += 3) { const y = (p.P[p.I[i] * 3 + 1] + p.P[p.I[i + 1] * 3 + 1] + p.P[p.I[i + 2] * 3 + 1]) / 3; (y > H.okl ? Iu : Ia).push(p.I[i], p.I[i + 1], p.I[i + 2]); }
      [[Iu, ust], [Ia, alt]].forEach(([I, g]) => { const gg = geo(p.P, Uint32Array.from(I)); if (p.renk) { gg.setAttribute('color', new THREE.BufferAttribute(p.renk, 3)); gg.setAttribute('aB', new THREE.BufferAttribute(p.bolge, 2)); } const m = new THREE.Mesh(gg, MAL.diseti()); m.castShadow = m.receiveShadow = true; m.userData.tur = 'diseti'; g.add(m); diseti.push(m); });
      return;
    }
    const g = geo(p.P, p.I);
    let m;
    if (p.fdi) { disRenk(g, p.fdi < 30, p.fdi % 10 <= 3, p.fdi); m = new THREE.Mesh(g, MAL.dis()); m.userData = { tur: 'dis', fdi: p.fdi }; disler[p.fdi] = m; }
    else if (p.t === 'dil') { m = new THREE.Mesh(g, MAL.dil()); m.userData.tur = 'dil'; dil = m; }
    else { m = new THREE.Mesh(g, MAL.kemik()); m.userData.tur = 'kemik'; kemik.push(m); if (/Mandible/.test(p.n)) mand = m; }
    m.castShadow = m.receiveShadow = true;
    ((p.fdi && p.fdi > 30) || p.t === 'dil' || /Mandible/.test(p.n) ? alt : ust).add(m);
  });
  /* TME ekseni: mandibulanın en üst-arka bölgesi (kondil) */
  const mb = mand.geometry.boundingBox, piv = new THREE.Vector3(0, mb.max.y - 6, mb.min.z + 9);
  alt.position.copy(piv); alt.children.forEach((ch) => ch.position.sub(piv));
  /* ağız içi sıcak yansıma: yanak ve dilden dönen ışık (gölgesiz, kısa menzil) */
  const ici = new THREE.PointLight(0xff9c8e, 0.55, 95, 0); ici.position.set(0, H.okl - 2, 6); grup.add(ici);
  let aci = 0;
  const acik = (a) => { aci = a; alt.rotation.x = THREE.MathUtils.degToRad(a); };
  return { grup, ust, alt, disler, kemik, diseti, dil, acik, aci: () => aci, okl: H.okl, lisans: H.lisans };
}

/* ---------------- fantom kafa ---------------- */
function fantom(okl) {
  const g = new THREE.Group();
  const C = new THREE.Vector3(0, 40, -56), S = new THREE.Vector3(76, 112, 94);
  const u = { aY: { value: 0.1 }, mY: { value: (okl - C.y) / S.y }, aX: { value: 0.39 } };
  const mat = MAL.ten(); mat.side = THREE.DoubleSide; mat.customProgramCacheKey = () => 'fantom-delik';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;\nuniform float aY; uniform float mY; uniform float aX;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat ea = pow(vObj.x / aX, 2.0) + pow((vObj.y - mY) / aY, 2.0);\nif (vObj.z > 0.2 && ea < 1.0) discard;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (!gl_FrontFacing) gl_FragColor.rgb = vec3(0.20, 0.045, 0.06) * (0.45 + 0.55 * smoothstep(-0.7, 0.5, vObj.z));');
  };
  const bas = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), mat);
  bas.scale.copy(S); bas.position.copy(C); bas.castShadow = bas.receiveShadow = true; g.add(bas);
  const ten = MAL.ten();
  const ek = (geom, p, s, r) => { const m = new THREE.Mesh(geom, ten); m.position.copy(p); if (s) m.scale.copy(s); if (r) m.rotation.set(r[0], r[1], r[2]); m.castShadow = true; g.add(m); return m; };
  /* burun, kaş kemerleri, kulaklar: yumuşak manken yüzü */
  ek(new THREE.SphereGeometry(1, 48, 32), new THREE.Vector3(0, 52, 27), new THREE.Vector3(8, 21, 11), [-0.32, 0, 0]);
  ek(new THREE.SphereGeometry(1, 48, 32), new THREE.Vector3(0, 35, 37), new THREE.Vector3(10, 8, 9));
  [-1, 1].forEach((sx) => ek(new THREE.SphereGeometry(1, 32, 20), new THREE.Vector3(sx * 8, 32, 32), new THREE.Vector3(6, 5, 6)));
  [-1, 1].forEach((sx) => { ek(new THREE.SphereGeometry(1, 40, 24), new THREE.Vector3(sx * 27, 88, 10), new THREE.Vector3(22, 8, 14)); ek(new THREE.SphereGeometry(1, 40, 24), new THREE.Vector3(sx * 77, 44, -64), new THREE.Vector3(8, 22, 14)); });
  /* boyun ve krom bağlantı çubuğu */
  ek(new THREE.CylinderGeometry(40, 48, 70, 48), new THREE.Vector3(0, -112, -84));
  const krom = MAL.krom();
  const cubuk = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 160, 32), krom); cubuk.position.set(0, -240, -92); cubuk.castShadow = true; g.add(cubuk);
  const kelep = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 18, 40), krom); kelep.position.set(0, -158, -90); g.add(kelep);
  /* dudaklar: delik kenarı boyunca kapalı tüp; ağız açıldıkça yeniden kurulur */
  const dudakMal = new THREE.MeshPhysicalMaterial({ color: 0xc9787c, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: new THREE.Color(0xffb7b9) });
  let dudak = null;
  const dudakKur = () => {
    if (dudak) { dudak.geometry.dispose(); g.remove(dudak); }
    const pts = [];
    for (let i = 0; i < 64; i++) {
      const t = i / 64 * Math.PI * 2, x = Math.cos(t) * u.aX.value * 0.99, y = u.mY.value + Math.sin(t) * u.aY.value * 0.99, z = Math.sqrt(Math.max(0.0001, 1 - x * x - y * y));
      pts.push(new THREE.Vector3(C.x + x * S.x, C.y + y * S.y, C.z + z * S.z - 1.5));
    }
    /* dudak: yüzeye yatık şerit; kesit elipsi yüzey normali boyunca ince (≈2 mm), yüzey içinde delikten dışa geniş */
    const egri = new THREE.CatmullRomCurve3(pts, true), M = 160, R = 20, Pz = [], Ix = [];
    for (let i = 0; i <= M; i++) {
      const t = i / M, p = egri.getPointAt(t), T = egri.getTangentAt(t), aci = t * Math.PI * 2;
      const n = new THREE.Vector3((p.x - C.x) / (S.x * S.x), (p.y - C.y) / (S.y * S.y), (p.z - C.z) / (S.z * S.z)).normalize();
      const dis = new THREE.Vector3().crossVectors(T, n).normalize(); if (dis.dot(new THREE.Vector3(p.x - C.x, p.y - (C.y + u.mY.value * S.y), 0)) < 0) dis.negate();
      const sn = Math.sin(aci), gen = 1.8 + 4.0 * Math.pow(Math.abs(sn), 0.7) * (sn < 0 ? 1.12 : 1), kal = 1.2 + 2.0 * Math.pow(Math.abs(sn), 0.8);
      const m = p.clone().addScaledVector(dis, gen * 0.55);
      for (let j = 0; j <= R; j++) { const v = j / R * Math.PI * 2, a = Math.cos(v) * gen, b2 = Math.max(0, Math.sin(v)) * kal + Math.min(0, Math.sin(v)) * 0.4; Pz.push(m.x + dis.x * a + n.x * b2, m.y + dis.y * a + n.y * b2, m.z + dis.z * a + n.z * b2); }
    }
    for (let i = 0; i < M; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = (i + 1) * (R + 1) + j; Ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(Pz, 3)); dg.setIndex(Ix); dg.computeVertexNormals();
    dudak = new THREE.Mesh(dg, dudakMal);
    dudak.castShadow = true; g.add(dudak);
  };
  /* ağız deliği: üst dudak üst kesicilerin kronunun yarısını örter, alt dudak alt kesicilerin hemen altında (alt çene TME çevresinde döner, ~92 mm kol) */
  const acik = (deg) => { const ust = okl + 7, alt = okl - 0.95 * 92 * Math.sin(deg * Math.PI / 180) - 5; u.aY.value = (ust - alt) / 2 / S.y; u.mY.value = ((ust + alt) / 2 - C.y) / S.y; dudakKur(); };
  acik(0);
  return { grup: g, acik };
}

/* ---------------- ortak: işaretçi ışını ---------------- */
function isin(S, e, hedefler) {
  const r = S.renderer.domElement.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(v, S.camera);
  return rc.intersectObjects(hedefler, false)[0] || null;
}
const tween = (S, sure, f, bitti) => { const t0 = performance.now(); const k = () => { const u = Math.min(1, (performance.now() - t0) / (RM ? 1 : sure)); const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; f(e); if (u < 1) requestAnimationFrame(k); else if (bitti) bitti(); }; requestAnimationFrame(k); };
function odak(S, hedef, uzak) {
  const c0 = S.controls.target.clone(), p0 = S.camera.position.clone(), yon = p0.clone().sub(c0).normalize();
  const p1 = hedef.clone().add(yon.multiplyScalar(uzak));
  tween(S, 700, (e) => { S.controls.target.lerpVectors(c0, hedef, e); S.camera.position.lerpVectors(p0, p1, e); });
}

/* ---------------- anatomi görüntüleyici ---------------- */
function anatomi(el, o = {}) {
  const S = sahneKur(el, o), A = agiz(), F = fantom(A.okl);
  S.scene.add(A.grup, F.grup);
  S.camera.position.set(0, 18, 175); S.controls.target.set(0, A.okl - 6, 10);
  S.controls.minDistance = 60; S.controls.maxDistance = 420;
  const sinir = (maske) => { const c = S.controls; c.minPolarAngle = maske ? 1.05 : 0.35; c.maxPolarAngle = maske ? 2.0 : 2.4; c.minAzimuthAngle = maske ? -0.7 : -Math.PI; c.maxAzimuthAngle = maske ? 0.7 : Math.PI; };
  sinir(true);
  S.lamba.target.position.set(0, A.okl, 10);
  const etiket = document.createElement('div'); etiket.className = 'dn3-etiket'; etiket.hidden = true; el.appendChild(etiket);
  const disList = Object.values(A.disler);
  let uzerinde = null, secili = null, acikDer = 0;
  const vurgula = (m, renk, g) => { if (!m) return; m.material.emissive = new THREE.Color(renk); m.material.emissiveIntensity = g; };
  const ac = (d, anim) => {
    const hedef = Math.max(0, Math.min(30, d)), bas = acikDer;
    const uygula = (v) => { acikDer = v; A.acik(v); F.acik(v); };
    if (anim && !RM) tween(S, 650, (e) => uygula(bas + (hedef - bas) * e)); else uygula(hedef);
  };
  ac(o.acik == null ? 22 : o.acik, false);
  const hareket = (e) => {
    const h = isin(S, e, disList), m = h ? h.object : null;
    if (m !== uzerinde) { if (uzerinde && uzerinde !== secili) vurgula(uzerinde, 0x000000, 0); uzerinde = m; if (m && m !== secili) vurgula(m, 0x1f9e92, 0.22); }
    if (m) { const r = el.getBoundingClientRect(); etiket.hidden = false; etiket.textContent = m.userData.fdi + (o.ad ? ' · ' + o.ad(m.userData.fdi) : ''); etiket.style.left = (e.clientX - r.left + 14) + 'px'; etiket.style.top = (e.clientY - r.top - 10) + 'px'; S.renderer.domElement.style.cursor = 'pointer'; }
    else { etiket.hidden = true; S.renderer.domElement.style.cursor = ''; }
  };
  let basla = null;
  const asagi = (e) => { basla = [e.clientX, e.clientY]; };
  const yukari = (e) => { if (!basla || Math.hypot(e.clientX - basla[0], e.clientY - basla[1]) > 6) return; const h = isin(S, e, disList); if (h) sec(h.object.userData.fdi, true); };
  S.renderer.domElement.addEventListener('pointermove', hareket);
  S.renderer.domElement.addEventListener('pointerdown', asagi);
  S.renderer.domElement.addEventListener('pointerup', yukari);
  S.renderer.domElement.addEventListener('pointerleave', () => { etiket.hidden = true; });
  const sec = (fdi, kullanici) => {
    giris = false; const m = A.disler[fdi]; if (secili) vurgula(secili, 0x000000, 0); secili = m || null;
    if (!m) return;
    vurgula(m, 0x1f9e92, 0.45);
    const c = new THREE.Vector3(); m.geometry.boundingBox.getCenter(c); m.localToWorld(c);
    odak(S, c, 120);
    if (kullanici && o.onSec) o.onSec(fdi);
  };
  /* süzülme: hafif nefes (manken sabit, ışık oynamaz); ilk açılışta kamera yaklaşır */
  let giris = !RM;
  if (giris) { const p0 = S.camera.position.clone(), q0 = new THREE.Vector3(-60, 70, 330); S.camera.position.copy(q0); tween(S, 1600, (e) => { if (giris) S.camera.position.lerpVectors(q0, p0, e); }); }
  const katman = (k, on) => {
    if (k === 'maske') { F.grup.visible = on; sinir(on); }
    if (k === 'diseti') A.diseti.forEach((m) => { m.visible = on; });
    if (k === 'kemik') A.kemik.forEach((m) => { m.visible = on; });
    if (k === 'dil') A.dil.visible = on;
  };
  /* ================= diş çıkar + katman kesiti =================
     Seçilen diş yuvasından kalkar, ağzın önüne süzülür ve döner; "kesit" ile bukkal yarısı kesilir, kesit yüzü voksel
     katmanlarından (mine/dentin/pulpa) çizilir, etiketler ekrana yansıtılır. Özgün diş gizlenir, yuva görünür kalır. */
  S.renderer.localClippingEnabled = true;
  const KRON = (f) => { const t = f % 10; return t <= 2 ? 10 : t === 3 ? 10.5 : t <= 5 ? 8 : 7.2; };
  const etKat = document.createElement('div'); etKat.className = 'dn3-etk'; el.appendChild(etKat);
  const VITRIN = new THREE.Vector3(0, A.okl + 2, 92);
  let inc = null;
  const disOrta = (m) => { const c = new THREE.Vector3(); m.geometry.boundingBox.getCenter(c); return c; };
  const bukkalYon = (c) => new THREE.Vector3(c.x, 0, (c.z + 18) * 0.6).normalize();   /* yerel: çene kavsinin merkezinden dışa */
  /* kesit dokusu: kesit düzleminde voksel örnekleme (0,3 mm), yumuşatılarak büyütülür */
  const disVoksel = (fdi) => VX.disKur(window.AXDENTIS_AGIZ.parca.find((x) => x.fdi === fdi), { curuk: 'yok', kron: KRON(fdi), ters: fdi < 30 });
  /* voksel noktası (ham, üst dişte y çevrik) → diş geometrisi yerel koordinatı */
  const vYerel = (D, q, ust) => new THREE.Vector3(q[0] - AGIZ_ON.merkez[0], (ust ? -q[1] : q[1]) - AGIZ_ON.merkez[1], q[2] - AGIZ_ON.merkez[2]);
  /* kesit düzlemi: çok köklü dişte iki en uzak kanal ucunu içeren dikey düzlem (iki kök birden görünsün), tek kökte bukkal yön */
  const kesitDuzlem = (I, D) => {
    const up = new THREE.Vector3(0, 1, 0), K = D.kanallar.map((k) => ({ a: vYerel(D, k.apeks, I.ust), g: vYerel(D, k.agiz, I.ust) }));
    let n = I.bk.clone(), o0 = I.c.clone();
    if (K.length >= 2) {
      let best = null, bd = 0; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const d = Math.hypot(K[i].a.x - K[j].a.x, K[i].a.z - K[j].a.z); if (d > bd) { bd = d; best = [K[i], K[j]]; } }
      const t0 = new THREE.Vector3(best[0].a.x - best[1].a.x, 0, best[0].a.z - best[1].a.z).normalize(); n = new THREE.Vector3().crossVectors(t0, up).normalize(); if (n.dot(I.bk) < 0) n.negate();
      o0 = best[0].a.clone().add(best[1].a).add(best[0].g).add(best[1].g).multiplyScalar(0.25); o0.y = I.c.y;
    }
    return { n, t: new THREE.Vector3().crossVectors(up, n).normalize(), up, o0 };
  };
  const kesitDoku = (fdi, D, c, n, t, up, R) => {
    const ust = fdi < 30, M = AGIZ_ON.merkez;
    const st = 0.25, N = Math.ceil(2 * R / st), mat = new Uint8Array(N * N), pd = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = -R + (i + 0.5) * st, v = R - (j + 0.5) * st, X = c.x + t.x * u + up.x * v + M[0], Y = c.y + t.y * u + up.y * v + M[1], Z = c.z + t.z * u + up.z * v + M[2];
      const gx = Math.floor((X - D.o[0]) / D.h), gy = Math.floor(((ust ? -Y : Y) - D.o[1]) / D.h), gz = Math.floor((Z - D.o[2]) / D.h);
      if (gx < 0 || gy < 0 || gz < 0 || gx >= D.nx || gy >= D.ny || gz >= D.nz) continue;
      const k = gx + D.nx * (gy + D.ny * gz); if (!D.orij[k]) continue; mat[j * N + i] = D.mat[k]; pd[j * N + i] = Math.min(12, D.pd[k] * D.h);
    }
    const kc = document.createElement('canvas'); kc.width = kc.height = N; const kx = kc.getContext('2d'), im = kx.createImageData(N, N);
    const at = (i, j) => (i < 0 || j < 0 || i >= N || j >= N) ? 0 : mat[j * N + i];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const m = mat[j * N + i], o = (j * N + i) * 4; if (!m) continue;
      let r, g, b;
      if (m === 1) { r = 246; g = 242; b = 232; }
      else if (m === 2) { const d = Math.min(1, pd[j * N + i] / 3.5); r = 226 + 16 * d; g = 196 + 22 * d; b = 132 + 30 * d; }   /* pulpaya yakın dentin daha sarı */
      else { r = 206; g = 66; b = 82; }
      if (m === 1 && (at(i + 1, j) === 2 || at(i - 1, j) === 2 || at(i, j + 1) === 2 || at(i, j - 1) === 2)) { r = 214; g = 190; b = 140; }   /* mine-dentin sınırı */
      if (m === 2 && (at(i + 1, j) === 3 || at(i - 1, j) === 3 || at(i, j + 1) === 3 || at(i, j - 1) === 3)) { r = 236; g = 206; b = 170; }   /* predentin */
      im.data[o] = r; im.data[o + 1] = g; im.data[o + 2] = b; im.data[o + 3] = 255;
    }
    kx.putImageData(im, 0, 0);
    const B = 768, bc = document.createElement('canvas'); bc.width = bc.height = B; const bx = bc.getContext('2d'); bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = 'high'; bx.filter = 'blur(' + (B / N * 0.75).toFixed(1) + 'px)'; bx.drawImage(kc, 0, 0, B, B); bx.filter = 'none';   /* bulanıklaştır + alphaTest: basamaksız kontur, katmanlar arası yumuşak geçiş */
    const tex = new THREE.CanvasTexture(bc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    /* etiket noktaları: malzemenin 2 piksel içindeki, ağırlık merkezine en yakın piksel */
    const nokta = (secici, rr = 2) => { let sx = 0, sy = 0, k = 0; const L = []; for (let j = 2; j < N - 2; j++) for (let i = 2; i < N - 2; i++) if (secici(i, j)) { let ok = true; for (let a = -rr; a <= rr && ok; a++) for (let b2 = -rr; b2 <= rr; b2++) if (mat[(j + b2) * N + i + a] !== mat[j * N + i]) { ok = false; break; } if (ok) { L.push([i, j]); sx += i; sy += j; k++; } } if (!k) return null; sx /= k; sy /= k; let best = L[0], bd = 1e9; L.forEach((q) => { const d = (q[0] - sx) ** 2 + (q[1] - sy) ** 2; if (d < bd) { bd = d; best = q; } }); return { u: -R + (best[0] + 0.5) * st, v: R - (best[1] + 0.5) * st }; };
    /* CEJ'in kesitteki v'si; kron tarafı alt dişte yukarı, üst dişte aşağı */
    const vCej = (ust ? -D.cej : D.cej) - c.y - M[1], vJ = (j) => R - (j + 0.5) * st, kron = (j, d) => (ust ? vJ(j) < vCej - d : vJ(j) > vCej + d);
    const etiket = [
      ['Mine', nokta((i, j) => mat[j * N + i] === 1 && kron(j, 2))],
      ['Dentin', nokta((i, j) => mat[j * N + i] === 2)],
      ['Pulpa odası', nokta((i, j) => mat[j * N + i] === 3 && kron(j, -2.5))],
      ['Kök kanalı', nokta((i, j) => mat[j * N + i] === 3 && !kron(j, -5), 1) || nokta((i, j) => mat[j * N + i] === 3 && !kron(j, -4), 0)]
    ].filter((x) => x[1]);
    return { tex, etiket, kanal: D.kanallar.length };
  };
  const incTemizle = () => { if (!inc) return; S.scene.remove(inc.piv); inc.m.visible = true; inc.kopya.material.dispose(); if (inc.cap) { inc.cap.material.map.dispose(); inc.cap.material.dispose(); inc.cap.geometry.dispose(); } etKat.innerHTML = ''; inc = null; };
  const incele = (fdi, bitti) => {
    if (inc && inc.fdi === fdi) { if (bitti) bitti(); return; }
    incTemizle(); const m = A.disler[fdi]; if (!m) return;
    m.updateMatrixWorld(true);
    const c = disOrta(m), cw = m.localToWorld(c.clone()), q0 = new THREE.Quaternion(); m.getWorldQuaternion(q0);
    const piv = new THREE.Group(); piv.position.copy(cw); piv.quaternion.copy(q0); S.scene.add(piv);
    const mat = m.material.clone(); mat.clippingPlanes = []; mat.clipShadows = true; mat.side = THREE.DoubleSide; mat.emissive = new THREE.Color(0); mat.emissiveIntensity = 0;
    mat.onBeforeCompile = (() => { const ob = m.material.onBeforeCompile; return (sh, r) => { ob(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (!gl_FrontFacing) gl_FragColor.rgb = vec3(0.86, 0.72, 0.5);'); }; })();
    mat.customProgramCacheKey = () => 'dn-incele';
    const kopya = new THREE.Mesh(m.geometry, mat); kopya.position.copy(c).negate(); kopya.castShadow = true; piv.add(kopya);
    m.visible = false;
    const ust = fdi < 30, bk = bukkalYon(c), yaw = Math.atan2(bk.x, bk.z), qF = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw);
    const yuk = new THREE.Vector3(0, ust ? -1 : 1, 0).applyQuaternion(q0), boy = m.geometry.boundingBox.max.y - m.geometry.boundingBox.min.y;
    inc = { fdi, m, piv, kopya, c, bk, qF, don: false, kesik: false, cap: null, plane: null, ust, boy };
    if (o.onIncele) o.onIncele('kalkiyor', fdi);
    const p1 = cw.clone().addScaledVector(yuk, boy * 0.9);
    /* 1) yuvadan kalk (hafif sallanarak) 2) vitrine süzül, büyü, bukkal yüzü kameraya dön */
    tween(S, 900, (e) => { piv.position.lerpVectors(cw, p1, e); piv.rotation.z += Math.sin(e * 18) * 0.004; }, () => {
      if (!inc || inc.piv !== piv) return;
      const p2 = VITRIN.clone(), qa = piv.quaternion.clone();
      odak(S, VITRIN, 150);
      tween(S, 1300, (e) => { piv.position.lerpVectors(p1, p2, e); piv.quaternion.slerpQuaternions(qa, qF, e); piv.scale.setScalar(1 + 1.1 * e); }, () => {
        if (!inc || inc.piv !== piv) return; inc.don = true; if (o.onIncele) o.onIncele('vitrin', fdi); if (bitti) bitti();
      });
    });
  };
  const kesit = (on, bitti) => {
    if (!inc) { if (bitti) bitti(); return; }
    const I = inc;
    if (!on) { I.kesik = false; I.kopya.material.clippingPlanes = []; I.kopya.material.needsUpdate = true; if (I.cap) I.cap.visible = false; etKat.innerHTML = ''; I.don = true; if (o.onIncele) o.onIncele('vitrin', I.fdi); if (bitti) bitti(); return; }
    I.don = false;
    if (!I.D) { I.D = disVoksel(I.fdi); I.duz = kesitDuzlem(I, I.D); const Kn = I.D.kanallar; let egik = new THREE.Quaternion();
      if (Kn.length) { const ag = new THREE.Vector3(), ap = new THREE.Vector3(); Kn.forEach((k) => { ag.add(vYerel(I.D, k.agiz, I.ust)); ap.add(vYerel(I.D, k.apeks, I.ust)); }); const eks = ag.sub(ap).normalize(); egik.setFromUnitVectors(eks, new THREE.Vector3(0, I.ust ? -1 : 1, 0)); }   /* uzun ekseni dikleştir */
      const n2 = I.duz.n.clone().applyQuaternion(egik); I.qK = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(n2.x, n2.z)).multiply(egik); }
    const qa = I.piv.quaternion.clone(), { n, t, up, o0 } = I.duz;
    tween(S, 600, (e) => I.piv.quaternion.slerpQuaternions(qa, I.qK, e), () => {
      const bb = I.m.geometry.boundingBox, R = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) * 0.62 + o0.distanceTo(I.c);
      if (!I.cap) {
        const K = kesitDoku(I.fdi, I.D, o0, n, t, up, R);
        const cap = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R), new THREE.MeshPhysicalMaterial({ map: K.tex, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3 }));
        cap.matrixAutoUpdate = false; cap.matrix.makeBasis(t, up, n).setPosition(o0.clone().addScaledVector(n, 0.02)); cap.visible = false;
        I.kopya.add(cap); I.cap = cap; I.et = K.etiket; I.kanal = K.kanal;
        /* kopya, geometriyi -c kaydırıyor: kapak geometri koordinatında */
      }
      const plane = new THREE.Plane(); I.kopya.material.clippingPlanes = [plane]; I.kopya.material.needsUpdate = true; I.plane = plane;
      const bas = R, kes = (s) => { I.s = s; };
      I.kesik = true; I.cap.visible = false;
      tween(S, 900, (e) => kes(bas * (1 - e)), () => { kes(0); I.cap.visible = true; etiketKur(); if (o.onIncele) o.onIncele('kesit', I.fdi, I.kanal); if (bitti) bitti(); });
      kes(bas);
    });
  };
  const etiketKur = () => { if (!inc) return; etKat.innerHTML = inc.et.map((x) => '<span class="dn3-lbl"><i></i>' + x[0] + '</span>').join(''); };
  const yerine = (bitti) => {
    if (!inc) { if (bitti) bitti(); return; }
    const I = inc; I.don = false; if (I.cap) I.cap.visible = false; I.kopya.material.clippingPlanes = []; I.kopya.material.needsUpdate = true; etKat.innerHTML = '';
    I.m.updateMatrixWorld(true);
    const cw = I.m.localToWorld(I.c.clone()), q0 = new THREE.Quaternion(); I.m.getWorldQuaternion(q0);
    const yuk = new THREE.Vector3(0, I.ust ? -1 : 1, 0).applyQuaternion(q0), p1 = cw.clone().addScaledVector(yuk, I.boy * 0.9), pa = I.piv.position.clone(), qa = I.piv.quaternion.clone(), sa = I.piv.scale.x;
    odak(S, cw, 120);
    tween(S, 1100, (e) => { I.piv.position.lerpVectors(pa, p1, e); I.piv.quaternion.slerpQuaternions(qa, q0, e); I.piv.scale.setScalar(sa + (1 - sa) * e); }, () => {
      tween(S, 600, (e) => I.piv.position.lerpVectors(p1, cw, e), () => { incTemizle(); if (o.onIncele) o.onIncele('yerinde', I.fdi); if (bitti) bitti(); });
    });
  };
  /* kare: dönüş, kesim düzlemi ve etiketlerin ekran konumu */
  const v3 = new THREE.Vector3();
  S.kareler.push((dt) => {
    if (!inc) return;
    if (inc.don && !RM) inc.piv.rotateY(dt * 0.45);
    if (inc.kesik && inc.plane) {
      inc.kopya.updateMatrixWorld(true);
      const dz = inc.duz, nW = dz.n.clone().negate().transformDirection(inc.kopya.matrixWorld), pW = inc.kopya.localToWorld(dz.o0.clone().addScaledVector(dz.n, inc.s || 0));
      inc.plane.setFromNormalAndCoplanarPoint(nW, pW);
      if (inc.cap && inc.cap.visible && inc.et) {
        const dz = inc.duz, r = el.getBoundingClientRect(), sp = etKat.children;
        inc.et.forEach((x, i) => {
          const L = dz.o0.clone().addScaledVector(dz.t, x[1].u).addScaledVector(dz.up, x[1].v).addScaledVector(dz.n, 0.05);
          v3.copy(inc.kopya.localToWorld(L)).project(S.camera); const s = sp[i]; if (!s) return;
          s.style.transform = 'translate(' + ((v3.x + 1) / 2 * r.width) + 'px,' + ((1 - v3.y) / 2 * r.height) + 'px)'; s.style.opacity = v3.z < 1 ? 1 : 0;
        });
      }
    }
  });

  /* ================= FDI numaraları ve grup vurgusu (tur için) ================= */
  const numKat = document.createElement('div'); numKat.className = 'dn3-etk'; el.appendChild(numKat);
  let numAcik = false;
  const numaralar = (on) => { numAcik = on; numKat.innerHTML = on ? disList.filter((m) => m.visible).map((m) => '<span class="dn3-num" data-f="' + m.userData.fdi + '">' + m.userData.fdi + '</span>').join('') : ''; };
  S.kareler.push(() => {
    if (!numAcik) return; const r = el.getBoundingClientRect();
    Array.from(numKat.children).forEach((s) => { const m = A.disler[s.getAttribute('data-f')]; const c = disOrta(m); c.y = m.userData.fdi < 30 ? m.geometry.boundingBox.min.y : m.geometry.boundingBox.max.y; v3.copy(m.localToWorld(c)).project(S.camera); s.style.transform = 'translate(' + ((v3.x + 1) / 2 * r.width) + 'px,' + ((1 - v3.y) / 2 * r.height) + 'px)'; s.style.opacity = m.visible && m.parent.visible && v3.z < 1 ? 1 : 0; });
  });
  const RENK_C = { 1: 0x1f9e92, 2: 0xe8a33a, 3: 0x7a5cd6, 4: 0xd9536a }, RENK_G = (f) => { const t = f % 10; return t <= 2 ? 0x1f9e92 : t === 3 ? 0xe8a33a : t <= 5 ? 0x7a5cd6 : 0xd9536a; };
  const beyaz = new THREE.Color(1, 1, 1);
  const boyaGrup = (tur) => disList.forEach((m) => { const f = m.userData.fdi; if (!tur) { vurgula(m, 0x000000, 0); m.material.color.copy(beyaz); return; } const r = new THREE.Color(tur === 'ceyrek' ? RENK_C[Math.floor(f / 10)] : RENK_G(f)); m.material.color.copy(beyaz).lerp(r, 0.62); vurgula(m, r.getHex(), 0.18); });

  /* ================= sinematik tur ================= */
  const turKat = document.createElement('div'); turKat.className = 'dn3-tur'; turKat.hidden = true; el.appendChild(turKat);
  const ok = A.okl;
  const TUR = [
    { y: 'Ağız boşluğu: dudaklar ve yanaklarla çevrili; üst ve alt çenede 28 daimi diş var (yirmilikler bu modelde yok).', kam: [0, 18, 175], hed: [0, ok - 6, 10], maske: true, sure: 5600 },
    { y: 'FDI numaralama: ağız dört çeyreğe ayrılır. İlk rakam çeyrek (1 sağ üst, 2 sol üst, 3 sol alt, 4 sağ alt; hastanın sağı), ikinci rakam orta hattan sayılır.', kam: [0, ok - 2, 150], hed: [0, ok - 14, 0], maske: false, boya: 'ceyrek', num: true, sure: 8200 },
    { y: 'Üst çene, alttan: önde kesiciler (yeşil) ve kaninler (turuncu), arkada premolarlar (mor) ve molarlar (pembe). Üst molarların genellikle üç kökü vardır.', kam: [0, ok - 112, 34], hed: [0, ok + 4, -2], gizle: 'alt', boya: 'grup', sure: 8000 },
    { y: 'Alt çene, üstten: alt molarların iki kökü vardır (mezial ve distal). Kaninlerin kökü ağızdaki en uzun köktür.', kam: [0, ok + 124, 46], hed: [0, ok - 6, -2], gizle: 'ust', boya: 'grup', sure: 7600 },
    { y: 'Diş eti ve çene kemiği kaldırılınca kökler görünür: her kök kemikteki yuvasına (alveol) periodontal ligamanla bağlanır.', kam: [-128, ok - 4, 74], hed: [0, ok - 8, -6], katman: { diseti: false, kemik: false }, sure: 7600 },
    { y: 'Alt birinci molar (36) yuvasından çıkıyor…', incele: 36, sure: 4600 },
    { y: 'Kesit: dışta mine (vücudun en sert dokusu), altında dentin, ortada pulpa odası ve köklere inen kanallar. Pulpada damar ve sinir bulunur.', kesit: true, sure: 9000 },
    { y: 'Tur bitti. Bir dişe dokunup "Dişi çıkar" ile kendin incele.', son: true, sure: 3800 }
  ];
  let tur = null;
  const ilk = () => ({ maske: F.grup.visible, diseti: A.diseti[0].visible, kemik: A.kemik[0].visible, dil: A.dil.visible, acik: acikDer, kam: S.camera.position.clone(), hed: S.controls.target.clone() });
  const kamGit = (k, h, ms) => { const p0 = S.camera.position.clone(), t0 = S.controls.target.clone(), p1 = new THREE.Vector3(...k), t1 = new THREE.Vector3(...h); tween(S, ms, (e) => { S.camera.position.lerpVectors(p0, p1, e); S.controls.target.lerpVectors(t0, t1, e); }); };
  const turBoya = () => {
    if (!tur) { turKat.hidden = true; return; }
    const a = TUR[tur.i];
    turKat.hidden = false;
    turKat.innerHTML = '<p aria-live="polite">' + a.y + '</p><div class="dn3-tur-alt"><span class="dn3-tur-n">' + TUR.map((x, i) => '<i class="' + (i < tur.i ? 'ok' : i === tur.i ? 'on' : '') + '"></i>').join('') + '</span>' +
      '<button type="button" data-tur="dur" aria-label="' + (tur.dur ? 'Devam et' : 'Duraklat') + '">' + (tur.dur ? '▶' : '⏸') + '</button><button type="button" data-tur="ileri" aria-label="Sonraki">⏭</button><button type="button" data-tur="kapat" aria-label="Turu kapat">✕</button></div>' +
      '<div class="dn3-tur-bar"><b style="animation-duration:' + a.sure + 'ms;animation-play-state:' + (tur.dur ? 'paused' : 'running') + '"></b></div>';
  };
  const adim = (i) => {
    if (!tur) return; clearTimeout(tur.t); tur.i = i;
    if (i >= TUR.length) { turBitir(); return; }
    const a = TUR[i];
    boyaGrup(a.boya || null); numaralar(!!a.num);
    A.ust.visible = a.gizle !== 'ust'; A.alt.visible = a.gizle !== 'alt';
    if (a.maske != null) { F.grup.visible = a.maske; }
    const kt = a.katman || {}; A.diseti.forEach((m) => { m.visible = kt.diseti !== false; }); A.kemik.forEach((m) => { m.visible = kt.kemik !== false; });
    if (a.gizle) ac(30, true); else if (i <= 1) ac(22, true);
    if (a.kam) kamGit(a.kam, a.hed, 1500);
    if (a.incele) { F.grup.visible = false; incele(a.incele); }
    if (a.kesit) kesit(true);
    if (a.son) { yerine(); }
    tur.kalan = a.sure; tur.bas = performance.now();
    if (!tur.dur) tur.t = setTimeout(() => adim(i + 1), a.sure);
    turBoya(); if (o.onTur) o.onTur(i, TUR.length);
  };
  const turBitir = () => {
    if (!tur) return; const b = tur.ilk; clearTimeout(tur.t); tur = null;
    boyaGrup(null); numaralar(false); A.ust.visible = A.alt.visible = true;
    F.grup.visible = b.maske; sinir(b.maske); A.diseti.forEach((m) => { m.visible = b.diseti; }); A.kemik.forEach((m) => { m.visible = b.kemik; }); A.dil.visible = b.dil;
    if (inc) yerine(); ac(b.acik, true); kamGit([b.kam.x, b.kam.y, b.kam.z], [b.hed.x, b.hed.y, b.hed.z], 1200);
    turBoya(); if (o.onTur) o.onTur(-1, TUR.length);
  };
  const turBaslat = () => { if (tur) return; giris = false; if (secili) { vurgula(secili, 0x000000, 0); secili = null; } tur = { i: 0, dur: false, ilk: ilk() }; sinir(false); adim(0); };
  const turDur = (d) => { if (!tur) return; tur.dur = d; if (d) { clearTimeout(tur.t); tur.kalan -= performance.now() - tur.bas; } else { tur.bas = performance.now(); const i = tur.i; tur.t = setTimeout(() => adim(i + 1), Math.max(400, tur.kalan)); } turBoya(); };
  turKat.addEventListener('click', (e) => { const b = e.target.closest('[data-tur]'); if (!b || !tur) return; const k = b.getAttribute('data-tur'); if (k === 'dur') turDur(!tur.dur); else if (k === 'ileri') adim(tur.i + 1); else turBitir(); });
  /* kullanıcı görünümü sürüklerse tur duraklar */
  S.controls.addEventListener('start', () => { if (tur && !tur.dur) turDur(true); });

  return {
    sec, katman, acik: (d) => ac(d, true), yok: () => { if (tur) clearTimeout(tur.t); S.yok(); }, S, A, F,
    incele: (f, cb) => incele(f || (secili && secili.userData.fdi) || 36, cb), kesit, yerine, durum: () => (inc ? { fdi: inc.fdi, kesik: inc.kesik && !!(inc.cap && inc.cap.visible), et: inc.et ? inc.et.map((x) => x[0]) : [] } : null),
    tur: turBaslat, turDur, turBitir, turDurum: () => (tur ? { i: tur.i, n: TUR.length, dur: tur.dur } : null)
  };
}

/* ---------------- çekim sahnesi ---------------- */
function cekim(el, o = {}) {
  const S = sahneKur(el, o), A = agiz(), F = fantom(A.okl);
  /* hasta koltukta geriye yatık: kafa ~37° arkaya, ağız ışığa ve hekime döner */
  const kafa = new THREE.Group(); kafa.add(A.grup, F.grup); kafa.rotation.x = -(o.egim == null ? 0.65 : o.egim); S.scene.add(kafa); A.acik(o.acik || 32); F.acik(o.acik || 32);
  const dis = A.disler[o.fdi || 46]; if (!dis) throw new Error('diş yok: ' + o.fdi);
  const ust = o.fdi < 30, bb = dis.geometry.boundingBox, mrk = new THREE.Vector3(); bb.getCenter(mrk);
  A.grup.updateMatrixWorld(true);
  const dunya = (v) => dis.localToWorld(v.clone());
  const yer = new THREE.Group(); yer.position.copy(dis.position); dis.parent.add(yer);
  const kron = dunya(new THREE.Vector3(mrk.x, ust ? bb.min.y : bb.max.y, mrk.z));
  const kp = o.kam || [0.4, ust ? -30 : 80, ust ? 120 : 90]; S.camera.position.set(kron.x * kp[0], kron.y + kp[1], kron.z + kp[2]); S.controls.target.copy(kron); S.controls.minAzimuthAngle = -0.6; S.controls.maxAzimuthAngle = 0.6; S.controls.minPolarAngle = 0.5; S.controls.maxPolarAngle = 2.2;
  S.controls.minDistance = 40; S.controls.maxDistance = 300;
  S.lamba.target.position.copy(kron);
  dis.material.emissive = new THREE.Color(0x1f9e92); dis.material.emissiveIntensity = 0.12;
  const ilk = { p: dis.position.clone(), r: dis.rotation.clone() };
  /* soket: diş kalkınca diş eti hizasında koyu kırmızı boşluk */
  const soket = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshPhysicalMaterial({ color: 0x5a1219, roughness: 0.35, clearcoat: 0.8 }));
  soket.scale.set((bb.max.x - bb.min.x) * 0.42, (bb.max.z - bb.min.z) * 0.42, 1);
  soket.position.set(mrk.x, ust ? bb.min.y + (bb.max.y - bb.min.y) * 0.42 : bb.max.y - (bb.max.y - bb.min.y) * 0.42, mrk.z); soket.rotation.x = ust ? Math.PI / 2 : -Math.PI / 2; soket.visible = false;
  yer.add(soket);
  const krom = MAL.krom();
  /* aletler: gerçek modeller (dn-alet3d.js) */
  const enjektor = alet('enjektor'), elev = alet('elevator'), davye = alet('davye');
  [enjektor, elev, davye].forEach((m) => { m.visible = false; });
  S.scene.add(enjektor); yer.add(elev); dis.add(davye);
  const gazli = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 12, 6, 3, 6), doku(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffffff) }), { bump: 0.35, freq: 1.6, vary: 0.05 })); gazli.visible = false; yer.add(gazli);
  /* anestezi hedefleri: nabız atan küreler */
  const hedefler = [];
  const hedefKur = (L) => { hedefler.forEach((h) => S.scene.remove(h)); hedefler.length = 0; L.forEach((h) => { const m = new THREE.Mesh(new THREE.SphereGeometry(2.3, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf7c948, transparent: true, opacity: 0.9, depthTest: false })); m.renderOrder = 9; m.position.copy(h.p); m.userData = h; S.scene.add(m); hedefler.push(m); }); };
  S.kareler.push((dt, t) => { hedefler.forEach((m, i) => { const s = 1 + 0.25 * Math.sin(t / 220 + i); m.scale.setScalar(s); }); });
  /* hedef noktaları dünya koordinatında, dişe göre */
  const yan = mrk.x > 0 ? 1 : -1;
  const noktalar = ust ? [
    { k: 'bukkal', ad: 'Bukkal infiltrasyon (dişin dış yüzünde, kök ucu hizası)', p: dunya(new THREE.Vector3(mrk.x + yan * 8, bb.max.y - 4, mrk.z)) },
    { k: 'palatal', ad: 'Palatinal (damak tarafı)', p: dunya(new THREE.Vector3(mrk.x - yan * 9, bb.max.y - 6, mrk.z)) },
    { k: 'dil', ad: 'Dil altı', p: dunya(new THREE.Vector3(mrk.x - yan * 12, A.okl - 22, mrk.z + 6)) }
  ] : [
    { k: 'ian', ad: 'Alt alveolar sinir bloğu (ramusun iç yüzü, dişlerin arkasında)', p: (() => { const m = A.disler[yan > 0 ? 37 : 47], b2 = m.geometry.boundingBox, c = new THREE.Vector3(); b2.getCenter(c); return m.localToWorld(new THREE.Vector3(c.x - yan * 2, b2.max.y + 9, c.z - 13)); })() },
    { k: 'bukkal', ad: 'Bukkal infiltrasyon (dişin dış yüzü)', p: dunya(new THREE.Vector3(mrk.x + yan * 8, bb.min.y + 6, mrk.z)) },
    { k: 'damak', ad: 'Damak', p: (() => { const m = A.disler[yan > 0 ? 26 : 16], c = new THREE.Vector3(); m.geometry.boundingBox.getCenter(c); return m.localToWorld(new THREE.Vector3(c.x - yan * 11, m.geometry.boundingBox.min.y + 9, c.z)); })() }
  ];
  const tik = (cb) => { let b = null; S.renderer.domElement.addEventListener('pointerdown', (e) => { b = [e.clientX, e.clientY]; }); S.renderer.domElement.addEventListener('pointerup', (e) => { if (!b || Math.hypot(e.clientX - b[0], e.clientY - b[1]) > 6) return; cb(e); }); };
  let hedefCb = null, soketCb = null;
  tik((e) => {
    if (hedefCb && hedefler.length) { const h = isin(S, e, hedefler); if (h) hedefCb(h.object.userData); }
    else if (soketCb) { const h = isin(S, e, [soket, dis]); if (h) soketCb(); }
  });
  /* aletin sapı kameraya değil, görüşün yanına ve ağız dışına uzanır (yerel çerçevede yön) */
  const yanYon = (o3, p) => {
    const pw = o3.localToWorld(p.clone()), kam = S.camera.position.clone().sub(pw).normalize(), yan = new THREE.Vector3().crossVectors(kam, new THREE.Vector3(0, 1, 0)).normalize();
    if (yan.dot(new THREE.Vector3(mrk.x > 0 ? 1 : -1, 0, 0)) < 0) yan.negate();
    const dw = kam.multiplyScalar(0.35).add(yan).add(new THREE.Vector3(0, 0.2, 0)).normalize(), q = new THREE.Quaternion(); o3.getWorldQuaternion(q);
    return dw.applyQuaternion(q.invert());
  };
  const aletGoster = (m) => { [enjektor, elev, davye].forEach((x) => { x.visible = x === m; }); };
  const yukari = ust ? -1 : 1;
  return {
    S, A, dis,
    anesteziHedef: (cb) => { hedefKur(noktalar); hedefCb = cb; },
    hedefTemizle: () => { hedefKur([]); hedefCb = null; },
    anesteziYap: (k) => {
      const h = noktalar.find((x) => x.k === k) || noktalar[0]; hedefKur([]); hedefCb = null;
      const yon = S.camera.position.clone().sub(h.p).normalize().add(new THREE.Vector3(0, 0.25, 0)).normalize();
      aletGoster(enjektor); yerlestir(enjektor, h.p.clone().addScaledVector(yon, 50), yon, new THREE.Vector3(1, 0, 0));
      tween(S, 1300, (e) => { enjektor.position.copy(h.p.clone().addScaledVector(yon, 50 * (1 - e) - 4 * e)); }, () => setTimeout(() => aletGoster(null), 900));
    },
    elevator: () => {
      const p = new THREE.Vector3(mrk.x, ust ? bb.min.y + 8 : bb.max.y - 8, bb.max.z + 1.2);
      aletGoster(elev); yerlestir(elev, p, new THREE.Vector3(0, yukari, 0.5).normalize(), yanYon(yer, p));
    },
    davye: () => {
      const p = new THREE.Vector3(mrk.x, ust ? bb.min.y + (bb.max.y - bb.min.y) * 0.36 : bb.max.y - (bb.max.y - bb.min.y) * 0.36, mrk.z);
      aletGoster(davye); yerlestir(davye, p, new THREE.Vector3(0, yukari, 0), yanYon(dis, p));
      davye.scale.set(0.01, 0.01, 0.01); tween(S, 450, (e) => davye.scale.setScalar(0.3 + 0.7 * e));
    },
    /* sallantı: -1..1 bukkolingual eğim; gevşeme 0..1 */
    salla: (a, gevseme) => { dis.rotation.z = ilk.r.z + a * THREE.MathUtils.degToRad(4 + 6 * gevseme) * (ust ? -1 : 1); },
    /* çıkarma: 0..1 (diş soketten uzaklaşır; davye de birlikte) */
    cikar: (u) => { const d = u * 22 * (ust ? -1 : 1); dis.position.y = ilk.p.y + d; dis.rotation.z = ilk.r.z * (1 - u); soket.visible = u > 0.25; },
    kir: () => { dis.material.color = new THREE.Color(0x9e8e7a); },
    soketTik: (cb) => { soketCb = cb; },
    tampon: () => { aletGoster(null); dis.visible = false; gazli.visible = true; gazli.position.copy(soket.position).add(new THREE.Vector3(0, ust ? -3 : 3, 0)); gazli.scale.set(0.01, 0.01, 0.01); tween(S, 500, (e) => gazli.scale.setScalar(0.2 + 0.8 * e)); },
    sifirla: () => { dis.position.copy(ilk.p); dis.rotation.copy(ilk.r); dis.visible = true; soket.visible = false; gazli.visible = false; aletGoster(null); hedefKur([]); },
    yok: S.yok
  };
}

/* ---------------- voksel tedavi sahnesi ---------------- */
function tedavi(el, o = {}) {
  const S = sahneKur(el, { env: 0.7, fov: 30, aoR: 1.4, aoG: 0.9, ...o });
  const D = o.dis;   /* VX.disKur sonucu (ham mm koordinatı) */
  const grup = new THREE.Group(); S.scene.add(grup);
  const disMal = doku(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.26, clearcoat: 0.9, clearcoatRoughness: 0.12, sheen: 0.3, sheenColor: new THREE.Color(0xfff6e8) }), { bump: 0.02, freq: 4, vary: 0.04, kenar: 0.8 });
  const ic = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.5 });
  let mesh = null, icMesh = null, xray = false, boya = {}, kirli = true, sonMesh = 0;
  const kur = () => {
    const Y = VX.yuzey(D, { boya }); for (let i = 0; i < Y.C.length; i++) Y.C[i] = lin(Y.C[i]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Y.P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Y.C, 3)); g.setIndex(new THREE.BufferAttribute(Y.I, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
    if (mesh) { mesh.geometry.dispose(); mesh.geometry = g; } else { mesh = new THREE.Mesh(g, disMal); mesh.castShadow = mesh.receiveShadow = true; grup.add(mesh); }
    if (xray) {
      const Z = VX.yuzey(D, { goster: { 3: 1, 7: 1 }, yumusat: 6 });
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(Z.P, 3)); g2.setAttribute('color', new THREE.BufferAttribute(Z.C, 3)); g2.setIndex(new THREE.BufferAttribute(Z.I, 1)); g2.computeVertexNormals();
      if (icMesh) { icMesh.geometry.dispose(); icMesh.geometry = g2; } else { icMesh = new THREE.Mesh(g2, ic); icMesh.renderOrder = 1; grup.add(icMesh); }
      icMesh.visible = true;
    } else if (icMesh) icMesh.visible = false;
    kirli = false; sonMesh = performance.now();
  };
  kur();
  const cx = (D.mn[0] + D.mx[0]) / 2, cz = (D.mn[2] + D.mx[2]) / 2, gx = (D.mx[0] - D.mn[0]), gz = (D.mx[2] - D.mn[2]);
  const bukkal = o.ayna ? -1 : 1;   /* 36: bukkal +x; aynalı 46: -x */
  /* yerinde: alt çene (komşu dişler, diş eti, kemik), tedavi edilen dişin özgün ağı gizli */
  let agizA = null; const engel = [];
  if (o.fdi && window.AXDENTIS_AGIZ) {
    agizA = agiz(); const c = AGIZ_ON.merkez;
    agizA.grup.position.set(c[0], c[1], c[2]); agizA.ust.visible = false;
    if (agizA.disler[o.fdi]) agizA.disler[o.fdi].visible = false;
    if (agizA.dil) agizA.dil.visible = false;   /* dil aynayla uzaklaştırılmış kabul edilir */
    S.scene.add(agizA.grup); agizA.grup.updateMatrixWorld(true);
    agizA.alt.traverse((m) => { if (m.isMesh && m.visible && m.userData.tur !== 'dil') engel.push(m); });
  } else {
    const halka = new THREE.Mesh(new THREE.TorusGeometry(1, 0.22, 24, 72), MAL.diseti()); halka.rotation.x = Math.PI / 2; halka.scale.set(gx * 0.56, gz * 0.56, 7); halka.position.set(cx, D.cej - 0.4, cz); grup.add(halka);
  }
  /* lastik örtü: komşu dişlerin üstüne serilen yeşil kauçuk (aşağı ışınla yüzey + 0,5 mm), diş boynunda delik; metal kroşe */
  let lastik = null, kroset = null, altta = [], lastikAcik = false;
  const lastikKur = () => {
    if (lastik) return;
    const N = 72, L = 46, P = [], I = [], hol = (x, z) => Math.pow((x - cx) / (gx * 0.5), 2) + Math.pow((z - cz) / (gz * 0.5), 2), rc = new THREE.Raycaster();
    const H = new Float32Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = cx - L / 2 + i / N * L, z = cz - L / 2 + j / N * L, k = j * (N + 1) + i, ho = hol(x, z);
      let y = D.cej + 0.5;
      if (ho > 1.15 && engel.length) { rc.set(new THREE.Vector3(x, D.top + 30, z), new THREE.Vector3(0, -1, 0)); const hh = rc.intersectObjects(engel, false)[0]; if (hh) y = Math.max(D.cej - 4, hh.point.y + 1.0); else y = D.cej - 3; }
      if (ho > 1.15 && ho < 2.2) y = Math.min(y, D.cej + 1.4 + (ho - 1.15) * 3.2);   /* delik çevresinde örtü boyuna doğru iner */
      H[k] = y;
    }
    for (let t = 0; t < 10; t++) { const Q = H.slice(); for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const k = j * (N + 1) + i; Q[k] = Math.max(H[k], (H[k - 1] + H[k + 1] + H[k - N - 1] + H[k + N + 1]) / 4); } H.set(Q); }
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = cx - L / 2 + i / N * L, z = cz - L / 2 + j / N * L; P.push(x, hol(x, z) <= 1.15 ? D.cej + 0.5 : H[j * (N + 1) + i], z); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i, b = a + 1, c2 = a + N + 1, d = c2 + 1;
      const mx = cx - L / 2 + (i + 0.5) / N * L, mz = cz - L / 2 + (j + 0.5) / N * L; if (hol(mx, mz) < 1) continue;
      I.push(a, c2, b, b, c2, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    lastik = new THREE.Mesh(g, doku(new THREE.MeshPhysicalMaterial({ color: 0x4fae78, roughness: 0.55, sheen: 0.7, sheenColor: new THREE.Color(0xbff3d4), side: THREE.DoubleSide, clearcoat: 0.2 }), { bump: 0.03, freq: 0.9, vary: 0.05 }));
    lastik.castShadow = lastik.receiveShadow = true; S.scene.add(lastik);
    /* örtünün altında kalan komşu dişler gizlenir (örtü onların üstünden kabarık geçer); diş eti ve kemik kalır */
    { const dd = agizA ? Object.values(agizA.disler) : []; altta = engel.filter((m) => dd.indexOf(m) >= 0 && m.position.distanceTo(new THREE.Vector3()) >= 0); }
    /* kroşe: boyunda yay + iki çene + kanat */
    const kr = MAL.krom(); kroset = new THREE.Group();
    const halka = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 10, 48, Math.PI * 1.25), kr); halka.rotation.x = Math.PI / 2; halka.rotation.z = Math.PI * 0.62; halka.scale.set(gx * 0.55, gz * 0.55, 6); halka.position.set(cx, D.cej + 1.0, cz); kroset.add(halka);
    [-1, 1].forEach((sx) => { const c3 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 3.2), kr); c3.position.set(cx + sx * gx * 0.53, D.cej + 0.9, cz); kroset.add(c3); const k2 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.4, 2.6), kr); k2.position.set(cx + sx * (gx * 0.53 + 2.4), D.cej + 1.4, cz); kroset.add(k2); });
    const yay = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(cx - gx * 0.53, D.cej + 1.2, cz - 0.6), new THREE.Vector3(cx - gx * 0.3, D.cej + 4.5, D.mn[2] - 2.2), new THREE.Vector3(cx + gx * 0.3, D.cej + 4.5, D.mn[2] - 2.2), new THREE.Vector3(cx + gx * 0.53, D.cej + 1.2, cz - 0.6)]), 32, 0.38, 8, false), kr); kroset.add(yay);
    kroset.traverse((m) => { m.castShadow = true; }); S.scene.add(kroset);
  };
  /* kamera: oklüzal yüze eğik, bukkal taraftan */
  const hedef = new THREE.Vector3(cx, D.top - 2.5, cz);
  S.controls.target.copy(hedef); S.camera.position.set(cx + bukkal * 22, D.top + 34, cz + 44); S.controls.minDistance = 14; S.controls.maxDistance = 140;
  S.lamba.position.set(cx + 60, D.top + 220, cz + 160); S.lamba.target.position.copy(hedef); S.lamba.angle = 0.3;
  /* aletler: tembel kurulur */
  const ALET = {};
  const aletAl = (k) => { if (!ALET[k]) { const g = alet(k === 'bond' ? 'firca' : k); g.visible = false; S.scene.add(g); ALET[k] = g; } return ALET[k]; };
  /* parçacıklar: su spreyi ve kesim talaşı (renkli) */
  const PN = 160, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3), pv = [];
  for (let i = 0; i < PN; i++) pv.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0 });
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const parc = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.6, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false })); S.scene.add(parc);
  let pi = 0;
  const yay = (p, v, renk, omur) => { const q = pv[pi]; pi = (pi + 1) % PN; q.p.copy(p); q.v.copy(v); q.t = omur; pc[(pi + PN - 1) % PN * 3] = renk[0]; pc[(pi + PN - 1) % PN * 3 + 1] = renk[1]; pc[(pi + PN - 1) % PN * 3 + 2] = renk[2]; };
  /* ses: frez vınlaması (isteğe bağlı) */
  let ses = null, sesAcik = false;
  const sesKur = () => { if (ses) return; try { const ac = new (window.AudioContext || window.webkitAudioContext)(); const os = ac.createOscillator(), os2 = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); os.type = 'sawtooth'; os.frequency.value = 2400; os2.type = 'triangle'; os2.frequency.value = 3610; f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 3; g.gain.value = 0; os.connect(f); os2.connect(f); f.connect(g); g.connect(ac.destination); os.start(); os2.start(); ses = { ac, g, os, os2 }; } catch (e) { ses = null; } };
  const sesSeviye = (v, frek) => { if (!ses || !sesAcik) return; ses.g.gain.setTargetAtTime(v * 0.05, ses.ac.currentTime, 0.04); if (frek) { ses.os.frequency.setTargetAtTime(frek, ses.ac.currentTime, 0.05); ses.os2.frequency.setTargetAtTime(frek * 1.5, ses.ac.currentTime, 0.05); } };

  let arac = null, basili = false, yuzeyNokta = null, sonGorunen = null;
  const AKT = { aerator: 1, mikromotor: 1, ekskavator: 1, asit: 1, bond: 1, kompozit: 1, isik: 1 };
  const aracGoster = () => { Object.keys(ALET).forEach((k) => { ALET[k].visible = false; }); if (arac && AKT[arac]) aletAl(arac).visible = !!sonGorunen; };
  const ekran = S.renderer.domElement;
  const hit = (e) => isin(S, e, [mesh]);
  /* gövde yönü: bukkal tarafa ve kameraya doğru (görüşü kapatmasın) */
  /* gövde ekranın yanına (bukkal tarafa ve ağız dışına) uzanır; alet ekseni kameradan uzağa eğilir: uç ve kesim alanı görünür kalır */
  const govdeYonu = (p) => { const kam = S.camera.position.clone().sub(p).normalize(), sag = new THREE.Vector3().crossVectors(kam, new THREE.Vector3(0, 1, 0)).normalize(); if (sag.x * bukkal < 0) sag.negate(); return sag.add(new THREE.Vector3(0, 0.25, 0.35)); };
  const aletEksen = (p, n) => { const kam = S.camera.position.clone().sub(p); kam.y = 0; kam.normalize(); return n.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.65, 0)).addScaledVector(kam, -0.42).normalize(); };
  let otoT = null;
  ekran.addEventListener('pointermove', (e) => {
    if (otoT || !arac || !AKT[arac]) return; const h = hit(e); if (!h) { yuzeyNokta = null; return; }
    const n = h.face ? h.face.normal.clone() : new THREE.Vector3(0, 1, 0); yuzeyNokta = { p: h.point.clone(), n };
    sonGorunen = yuzeyNokta; const g = aletAl(arac); g.visible = true;
    const eks = aletEksen(h.point, n);
    yerlestir(g, h.point.clone().addScaledVector(eks, arac === 'isik' ? 2.2 : basili ? 0.05 : 0.6), eks, govdeYonu(h.point));
  });
  ekran.addEventListener('pointerdown', (e) => { if (otoT || !arac || !AKT[arac] || e.button > 0) return; const h = hit(e); if (!h) return; basili = true; S.controls.enabled = false; ekran.setPointerCapture(e.pointerId); if (sesAcik) { sesKur(); if (ses && ses.ac.state === 'suspended') ses.ac.resume(); } });
  const birak = () => { if (otoT) return; basili = false; S.controls.enabled = true; sesSeviye(0); if (ALET.isik) { ALET.isik.userData.lamba.intensity = 0; ALET.isik.userData.isin.material.opacity = 0; } };
  ekran.addEventListener('pointerup', birak); ekran.addEventListener('pointercancel', birak);
  const RENKP = { 1: [0.96, 0.95, 0.9], 2: [0.9, 0.78, 0.55], 3: [0.8, 0.2, 0.25], 4: [0.42, 0.28, 0.16], 5: [0.95, 0.93, 0.8], 6: [0.95, 0.93, 0.85], 7: [0.9, 0.5, 0.3] };
  let su = 0;
  S.kareler.push((dt, t) => {
    const aktif = basili && yuzeyNokta && arac;
    const g = arac && ALET[arac];
    if (g && g.userData.don) g.userData.don.rotation.y += dt * (aktif ? g.userData.hiz : 2);
    if (aktif) {
      const p = yuzeyNokta.p.clone().addScaledVector(yuzeyNokta.n, -0.35);
      if (arac === 'aerator' || arac === 'mikromotor' || arac === 'ekskavator') {
        const r = arac === 'ekskavator' ? 0.75 : arac === 'aerator' ? 0.75 : 1.0;
        const c = VX.kes(D, [p.x, p.y, p.z], r, arac, dt);
        if (c) { kirli = true; Object.keys(c).forEach((m) => { for (let k = 0; k < Math.min(4, c[m]); k++) yay(yuzeyNokta.p, new THREE.Vector3((Math.random() - 0.5) * 30, 10 + Math.random() * 20, (Math.random() - 0.5) * 30), RENKP[m] || RENKP[2], 0.5); }); if (o.onKes) o.onKes(c, arac, dt, p); }
        sesSeviye(arac === 'aerator' ? 1 : arac === 'mikromotor' ? 0.6 : 0, arac === 'aerator' ? 2600 : 900);
        if (g) g.position.add(new THREE.Vector3((Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.06, 0));
        /* su: aeratörde bol, mikromotorda az */
        if (g && g.userData.su && arac !== 'ekskavator') { const kaynak = g.localToWorld(g.userData.su.clone()); for (let k = 0; k < (arac === 'aerator' ? 4 : 1); k++) yay(kaynak, new THREE.Vector3((Math.random() - 0.5) * 18, -24 - Math.random() * 10, (Math.random() - 0.5) * 18).applyQuaternion(g.quaternion), [0.78, 0.9, 1], 0.4); }
      } else if (arac === 'kompozit') {
        const b = g.userData.boncuk; b.position.set(0, -0.6, 0); b.scale.setScalar(Math.min(1.3, b.scale.x + dt * 3));
        const n = VX.ekle(D, [p.x, p.y + 0.4, p.z], 1.0, VX.KOMP, dt); if (n) kirli = true; if (o.onEkle) o.onEkle(n, dt);
      } else if (arac === 'isik') {
        g.userData.lamba.intensity = 40; g.userData.isin.material.opacity = 0.28 + 0.06 * Math.sin(t / 60); if (o.onIsik) o.onIsik(dt, p);
      } else if (arac === 'asit') {
        const b = g.userData.boncuk; b.position.set(0, -0.4, 0); b.scale.setScalar(0.8 + 0.2 * Math.sin(t / 90));
        if (VX.kapla(D, [p.x, p.y, p.z], 1.5, 1, true)) kirli = true; if (o.onAdeziv) o.onAdeziv(dt, p, 'asit');
      } else if (arac === 'bond') {
        g.userData.top.material.color.setHex(0xf0c46a);
        if (VX.kapla(D, [p.x, p.y, p.z], 1.4, 3, true)) kirli = true; if (o.onAdeziv) o.onAdeziv(dt, p, 'bond');
        g.rotation.y += Math.sin(t / 50) * 0.02;
      }
    } else if (g && g.userData.boncuk) g.userData.boncuk.scale.setScalar(Math.max(0.01, g.userData.boncuk.scale.x - dt * 2));
    /* yıkama: hava-su şırıngası bulutu */
    if (su > 0) { su -= dt; for (let k = 0; k < 6; k++) yay(new THREE.Vector3(cx + bukkal * 6, D.top + 7, cz + 4), new THREE.Vector3(-bukkal * 22 + (Math.random() - 0.5) * 10, -26, -6 + (Math.random() - 0.5) * 10), [0.8, 0.92, 1], 0.45); }
    for (let i = 0; i < PN; i++) {
      const q = pv[i];
      if (q.t > 0) { q.t -= dt; q.p.addScaledVector(q.v, dt); q.v.y -= 80 * dt; pp[i * 3] = q.p.x; pp[i * 3 + 1] = q.p.y; pp[i * 3 + 2] = q.p.z; } else pp[i * 3 + 1] = -9999;
    }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
    if (kirli && performance.now() - sonMesh > (basili ? 80 : 0)) kur();
  });
  /* eğe ve kanal aletleri: kanal ağzına yerleşir */
  let egeG = null, egeNo = 15;
  return {
    S, D,
    arac: (a) => { arac = a; sonGorunen = null; aracGoster(); S.controls.enabled = true; ekran.style.cursor = a ? 'crosshair' : ''; },
    yenile: () => { kirli = true; },
    xray: (on) => { xray = on; disMal.transparent = on; disMal.opacity = on ? 0.28 : 1; disMal.depthWrite = !on; disMal.needsUpdate = true; if (lastik) { lastik.visible = lastikAcik && !on; kroset.visible = lastikAcik && !on; } kirli = true; },   /* röntgende örtü ve kroşe çekilir: kökler görünsün */
    boya: (b) => { boya = b || {}; kirli = true; },
    lastik: (on) => { lastikAcik = on; if (on) lastikKur(); if (lastik) lastik.visible = on && !xray; if (kroset) kroset.visible = on && !xray; altta.forEach((m) => { m.visible = !on; }); },
    su: (sn) => { su = sn || 1.4; if (sesAcik) { sesKur(); sesSeviye(0.3, 600); setTimeout(() => sesSeviye(0), (sn || 1.4) * 1000); } },
    ses: (on) => { sesAcik = on; if (on) { sesKur(); if (ses && ses.ac.state === 'suspended') ses.ac.resume(); } else sesSeviye(0); },
    /* eğe görseli: k kanalında L mm derinlik, no = ISO boyu */
    ege: (k, L, no) => {
      const K = D.kanallar[k]; if (!K || L == null) { if (egeG) egeG.visible = false; return; }
      if (!egeG || (no && no !== egeNo)) { if (egeG) S.scene.remove(egeG); egeNo = no || egeNo; egeG = alet('ege', { no: egeNo }); S.scene.add(egeG); }
      const s2 = Math.min(K.yol.length - 1, Math.max(0, Math.round(L / D.h))), uc = new THREE.Vector3(...K.yol[s2]), agz = new THREE.Vector3(...K.agiz);
      const eks = agz.clone().sub(uc); if (eks.lengthSq() < 0.01) eks.set(0, 1, 0);
      egeG.visible = true; yerlestir(egeG, uc, eks.normalize(), new THREE.Vector3(bukkal, 0, 0.3));
    },
    /* kanal yıkama: irrigasyon şırıngası kanal ağzına girer, NaOCl damlaları taşar */
    yika: (k) => {
      const K = D.kanallar[k]; if (!K) return; const g = alet('sirinte'), ag = new THREE.Vector3(...K.agiz), s2 = Math.min(K.yol.length - 1, Math.round(K.yol.length * 0.35)), uc = new THREE.Vector3(...K.yol[s2]);
      yerlestir(g, uc, ag.clone().sub(uc).normalize(), new THREE.Vector3(bukkal, 0.3, 0.4)); S.scene.add(g);
      let n = 0; const tt = setInterval(() => { n++; for (let q = 0; q < 3; q++) yay(ag.clone().add(new THREE.Vector3(0, 0.5, 0)), new THREE.Vector3((Math.random() - 0.5) * 8, 4 + Math.random() * 6, (Math.random() - 0.5) * 8), [0.86, 0.95, 0.75], 0.5); if (n > 24) { clearInterval(tt); S.scene.remove(g); } }, 50);
    },
    kon: (k, tur) => { const K = D.kanallar[k]; if (!K) return; const g = alet(tur === 'kagit' ? 'kagit' : 'guta'); const uc = new THREE.Vector3(...K.apeks), ag = new THREE.Vector3(...K.agiz); yerlestir(g, uc.clone().addScaledVector(ag.clone().sub(uc).normalize(), 0.6), ag.clone().sub(uc).normalize(), new THREE.Vector3(1, 0, 0)); S.scene.add(g); setTimeout(() => S.scene.remove(g), 1600); },
    /* otomatik tamamla: alet L noktaları boyunca ms içinde gezer; kesim/kaplama/ışık normal döngüden geçer (aynı kurallar) */
    oto: (a, L, ms, bitti) => {
      if (otoT) otoT.iptal = true; const tok = { iptal: false }; otoT = tok; arac = a; aracGoster(); S.controls.enabled = true;
      if (S.camera.position.distanceTo(S.controls.target) < 78) odak(S, S.controls.target.clone(), 82);   /* başlık görüşü kapatmasın: biraz geri çekil */
      const t0 = performance.now(), n = new THREE.Vector3(0, 1, 0);
      const k = () => {
        if (tok.iptal) return;
        const u = Math.min(1, (performance.now() - t0) / (RM ? 1 : ms)), q = L[Math.min(L.length - 1, Math.floor(u * L.length))];
        if (q) { yuzeyNokta = { p: new THREE.Vector3(q[0], q[1], q[2]).addScaledVector(n, 0.35), n }; sonGorunen = yuzeyNokta; basili = true; const g = aletAl(a); g.visible = true; yerlestir(g, yuzeyNokta.p.clone().addScaledVector(n, a === 'isik' ? 2.2 : 0.05), aletEksen(yuzeyNokta.p, n), govdeYonu(yuzeyNokta.p)); }
        if (u < 1) requestAnimationFrame(k);
        else { basili = false; yuzeyNokta = null; sesSeviye(0); if (ALET.isik) { ALET.isik.userData.lamba.intensity = 0; ALET.isik.userData.isin.material.opacity = 0; } otoT = null; arac = null; aracGoster(); kirli = true; if (bitti) bitti(); }
      };
      requestAnimationFrame(k);
    },
    otoDur: () => { if (otoT) otoT.iptal = true; otoT = null; basili = false; arac = null; aracGoster(); },
    kamera: (k) => { if (k === 'ust') odak(S, hedef, 30); else odak(S, new THREE.Vector3(cx, (D.top + D.mn[1]) / 2, cz), 46); },
    yok: () => { if (ses) try { ses.ac.close(); } catch (e) { } S.yok(); }
  };
}

/* ek sahneler (dn-sinema.js: oklüzyon, çürük filmi, anestezi, detartraj) aynı yapı taşlarını kullanır */
window.DN3D = { anatomi, cekim, tedavi, agizHazirla, THREE, ortak: { sahneKur, agiz, fantom, tween, odak, isin, doku, MAL, alet, yerlestir, lin, AGIZ: () => AGIZ_ON } };
window.dispatchEvent(new Event('dn3d:hazir'));
