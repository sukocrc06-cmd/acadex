/* ANATOMİ ZİLLİSİ · 3B parça deposu (labs/zilli/zl-atlas.js), 24.12.2026
   Anatomi Lab'in veri dosyalarını (../anatomi/data/ax-*.js, Z-Anatomy · BodyParts3D, CC BY-SA 4.0) paylaşır, kopyalamaz.
   Yalnız istenen parçalar çözülür: ATLAS.hazirla(adlar) → ATLAS.parca(ad) → [Mesh]. Malzemeler gövdeye özgü (lif, kemik dokusu). */
import * as THREE from 'three';
import { MeshoptDecoder } from './zl-meshopt.js';

const KOK = '../anatomi/data/ax-', AXD = window.AXD = window.AXD || {};
const SIS = ['iskelet', 'kas', 'organ', 'sinir', 'damar'];
const yuk = {};
function betik(k) {
  if (yuk[k]) return yuk[k];
  return yuk[k] = new Promise((res, rej) => { if (AXD[k]) return res(AXD[k]); const s = document.createElement('script'); s.src = KOK + k + '.js'; s.onload = () => AXD[k] ? res(AXD[k]) : rej(new Error(k)); s.onerror = () => { delete yuk[k]; s.remove(); rej(new Error('Model verisi inmedi: ' + k)); }; document.head.appendChild(s); });
}
const b64 = (s) => fetch('data:application/octet-stream;base64,' + s).then((r) => r.arrayBuffer());
const taban = (n) => n.replace(/\.(l|r)$/, ''), yan = (n) => (/\.l$/.test(n) ? 'L' : /\.r$/.test(n) ? 'R' : '');

/* ---------- malzemeler ---------- */
const NOISE = `

float axh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float axn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(axh(i),axh(i+vec3(1,0,0)),f.x),mix(axh(i+vec3(0,1,0)),axh(i+vec3(1,1,0)),f.x),f.y),mix(mix(axh(i+vec3(0,0,1)),axh(i+vec3(1,0,1)),f.x),mix(axh(i+vec3(0,1,1)),axh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float axf(vec3 p){
#ifdef AXSADE
return axn(p);
#else
return .55*axn(p)+.28*axn(p*2.07)+.17*axn(p*4.13);
#endif
}`;
const BUMP = `
{vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float hx=dFdx(axH),hy=dFdy(axH);vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);vec3 g=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-uBump*g*AXK);}`;
const AKIS = { value: 0 }; let sadeM = false;
const VURGU = { value: 0 }, VRENK = { value: new THREE.Color('#39E6B8') };
const onbellek = new Map();
function malzeme(tur, renk, o = {}) {
  if (sadeM) o = Object.assign({}, o, { cc: 0, sheen: 0, bump: 0 });
  const k = tur + renk + JSON.stringify(o); if (onbellek.has(k)) return onbellek.get(k);
  const yap = (hedef) => {
    const m = new (sadeM ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial)({ color: renk, roughness: o.r ?? .55, metalness: 0, ...(sadeM ? {} : { clearcoat: o.cc || 0, clearcoatRoughness: .32, sheen: o.sheen || 0, sheenColor: new THREE.Color('#ff9a8a'), sheenRoughness: .5 }), transparent: !!o.ince, opacity: o.ince || 1, depthWrite: !o.ince, side: o.cift ? THREE.DoubleSide : THREE.FrontSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uVur = hedef ? VURGU : { value: 0 }; s.uniforms.uVrenk = VRENK; s.uniforms.uBump = { value: o.bump || 0 }; s.uniforms.uTen = { value: new THREE.Color(o.kiris || '#E6DDCB') };
      const lif = tur === 'kas', dam = tur === 'dm'; s.uniforms.uAkis = AKIS;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;' + (lif ? 'attribute vec4 aFib;varying vec4 vFib;' : '') + (dam ? 'attribute vec2 aAk;varying vec2 vAk;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;' + (lif ? 'vFib=aFib;' : '') + (dam ? 'vAk=aAk;' : ''));
      let f = s.fragmentShader.replace('#include <common>', '#include <common>\n#define AXK 1.\n' + (sadeM ? '#define AXSADE\n' : '') + 'varying vec3 vOP;uniform float uBump,uVur;uniform vec3 uTen,uVrenk;' + (lif ? 'varying vec4 vFib;' : '') + (dam ? 'varying vec2 vAk;uniform float uAkis;' : '') + NOISE + '\nfloat axH;float axT;');
      const v = (o.vary || 0).toFixed(3), q = (o.freq || 300).toFixed(1);
      f = lif ? f.replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 ax=normalize(vFib.xyz+1e-5);vec3 qq=vOP*${q};vec3 qp=qq-ax*dot(qq,ax)*.96;axH=axf(qp)*.8+axn(qq*.08)*.2;axT=clamp(smoothstep(.13,.03,vFib.w)+smoothstep(.87,.97,vFib.w),0.,1.);diffuseColor.rgb*=mix(1.-${v},1.+${v}*.4,axH);diffuseColor.rgb=mix(diffuseColor.rgb,uTen,axT*.9);}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,axT);')
        : f.replace('#include <color_fragment>', `#include <color_fragment>\naxH=axf(vOP*${q});diffuseColor.rgb*=mix(1.-${v},1.+${v}*.3,axH);${tur === 'kemik' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.66,.48),smoothstep(.52,.82,axn(vOP*38.))*.38);' : ''}`);
      if (o.bump) f = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + BUMP);
      f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.6);totalEmissiveRadiance+=uVrenk*uVur*(.10+.75*fr);' + (dam ? 'float q=fract(vAk.x*17.-uAkis*.85);totalEmissiveRadiance+=diffuseColor.rgb*vAk.y*(1.-uVur)*.55*smoothstep(.45,.95,q)*smoothstep(1.,.95,q);' : '') + '}');
      s.fragmentShader = f;
    };
    m.customProgramCacheKey = () => tur + (o.bump ? 'b' : '') + (o.freq || 0) + (o.vary || 0); return m;
  };
  const cift = { normal: yap(false), hedef: yap(true) }; onbellek.set(k, cift); return cift;
}
const ORGAN = [[/liver|Liver/, '#6F2722', { cc: .5, r: .38 }], [/lung/, '#D7978F', { cc: .3, r: .55 }], [/Stomach|Duodenum/, '#C8786A', { cc: .6, r: .35 }], [/colon|appendix|taenia/, '#C49A80', { cc: .5, r: .4 }], [/Kidney/, '#7E2F2B', { cc: .5, r: .38 }], [/Renal pelvis/, '#E3C98F', { cc: .4 }],
  [/bladder/, '#D4B06A', { cc: .5 }], [/Gallbladder/, '#4F7A4A', { cc: .6 }], [/Pancreas/, '#E1B78E', { cc: .3 }], [/Trachea|Epiglottis|cartilage/i, '#E4D8C5', { cc: .3, r: .5 }], [/Tongue|Uvula|Gingiva|palate/i, '#C9675F', { cc: .6, r: .35 }], [/Testis|penis/, '#D9B5A4', { cc: .3 }], [/gland|Thyroid|Prostate|Epididymis/i, '#D8A56E', { cc: .3 }]];
function bicim(ad, sis) {
  const b = taban(ad);
  if (sis === 'iskelet') return /tooth/i.test(b) ? malzeme('kemik2', '#F4EFE2', { r: .3, cc: .4, vary: .04, freq: 900 }) : /cartilage/i.test(b) ? malzeme('kemik2', '#CFE0E8', { r: .35, cc: .3, vary: .05, freq: 200 }) : malzeme('kemik', '#D9C7A2', { r: .6, cc: .12, bump: .00009, freq: 320, vary: .15 });
  if (sis === 'kas') return /tendon|ligament|tract|Linea alba|Trochlea/i.test(b) ? malzeme('ek', '#E9E1D1', { r: .35, cc: .5, vary: .05, freq: 200 }) : malzeme('kas', '#8A231C', { r: .48, cc: .25, sheen: .25, bump: .000045, freq: 1300, vary: .24, kiris: '#E5DBC8' });
  if (sis === 'damar') return /vein|venous|sinus|vena cava/i.test(b) ? malzeme('dm', '#2F56B0', { r: .35, cc: .6, vary: .05 }) : /atrium|ventricle/i.test(b) ? malzeme('dm', '#97262B', { r: .38, cc: .55, vary: .12, bump: .00003, freq: 500 }) : malzeme('dm', '#C9222F', { r: .32, cc: .6, vary: .05 });
  if (sis === 'sinir') {
    if (/ventricle|Aqueduct/i.test(b)) return malzeme('sn', '#6FB7D8', { r: .25, cc: .7, vary: .03 });
    if (/^(Caudate|Putamen|Globus|Thalamus|Hypothal|Amygd|Hippoc|Mamillary)/i.test(b)) return malzeme('sn', { Ca: '#C98B7E', Pu: '#B9786F', Gl: '#D9B08A', Th: '#B58AA6', Hy: '#C7A15E', Am: '#A98A5B', Hi: '#CFA08E', Ma: '#E0C48A' }[b.slice(0, 2)] || '#C98B7E', { r: .45, cc: .4, vary: .08 });
    if (/gyr|sulc|lobe|lobule|pole|uneus|plane|insula|Lat_Fis|cerebell|vermis|Floccul|Culmen|Declive|Tonsil|Tentor/i.test(b) && !/Tentorium/.test(b)) return malzeme('sn', /sulc|Lat_Fis/i.test(b) ? '#C99A96' : '#E5BBB4', { r: .45, cc: .45, bump: .00003, freq: 400, vary: .08 });
    if (/Falx|Tentorium/.test(b)) return malzeme('sn', '#DCCFB9', { r: .45, cc: .3, vary: .05, cift: 1 });
    if (/Cornea/.test(b)) return malzeme('sn', '#BFD9E6', { r: .08, cc: 1, ince: .55 }); if (/Sclera|Lens/.test(b)) return malzeme('sn', '#F1EEE7', { r: .22, cc: .8, vary: .02 }); if (/Iris/.test(b)) return malzeme('sn', '#4E7A8C', { r: .3, cc: .6, vary: .3, freq: 3000 });
    if (/Midbrain|Pons|Medulla|Pyramid|Olive|colliculus|peduncle|callosum|Fornix|pellucidum/i.test(b)) return malzeme('sn', '#EAD9BE', { r: .45, cc: .35, vary: .07, bump: .00002, freq: 500 });
    if (/Cochlea|Vestibule|Auditory|Tympanic/.test(b)) return malzeme('sn', '#D9C3A6', { r: .35, cc: .5, vary: .05 }); if (/gland/i.test(b)) return malzeme('sn', '#D8A56E', { cc: .3 });
    return malzeme('sn', '#F3D57A', { r: .42, cc: .4, vary: .06 });
  }
  for (const [rx, c, o] of ORGAN) if (rx.test(b)) return malzeme('org', c, Object.assign({ vary: .1, freq: 250, bump: .00002 }, o));
  return malzeme('org', '#C98F88', { cc: .4, r: .4, vary: .08, freq: 250 });
}
function lifYonu(g) {
  const p = g.attributes.position.array, n = p.length / 3, c = [0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += p[i * 3 + k] / n;
  const C = [0, 0, 0, 0, 0, 0], ad = Math.max(1, Math.floor(n / 600)); for (let i = 0; i < n; i += ad) { const x = p[i * 3] - c[0], y = p[i * 3 + 1] - c[1], z = p[i * 3 + 2] - c[2]; C[0] += x * x; C[1] += x * y; C[2] += x * z; C[3] += y * y; C[4] += y * z; C[5] += z * z; }
  let v = [.3, 1, .2]; for (let k = 0; k < 18; k++) { const w = [C[0] * v[0] + C[1] * v[1] + C[2] * v[2], C[1] * v[0] + C[3] * v[1] + C[4] * v[2], C[2] * v[0] + C[4] * v[1] + C[5] * v[2]], l = Math.hypot(...w) || 1; v = w.map((q) => q / l); }
  let mn = 1e9, mx = -1e9; const t = new Float32Array(n); for (let i = 0; i < n; i++) { t[i] = (p[i * 3] - c[0]) * v[0] + (p[i * 3 + 1] - c[1]) * v[1] + (p[i * 3 + 2] - c[2]) * v[2]; mn = Math.min(mn, t[i]); mx = Math.max(mx, t[i]); }
  const a = new Float32Array(n * 4), L = mx - mn || 1; for (let i = 0; i < n; i++) { a[i * 4] = v[0]; a[i * 4 + 1] = v[1]; a[i * 4 + 2] = v[2]; a[i * 4 + 3] = (t[i] - mn) / L; } g.setAttribute('aFib', new THREE.BufferAttribute(a, 4));
}
/* akış yönü: atardamar kalpten uzağa, toplardamar kalbe (KALP: atlas koordinatı) */
const KALP = [.01, 1.27, .02];
function tup(yol, tpl) {
  if (yol.length < 2) return null; const pts = yol.map((p) => new THREE.Vector3(p[0], p[1], p[2])), rad = yol.map((p) => p[3]), eg = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = eg.getLength(), sg = Math.max(2, Math.min(140, Math.ceil(L / .006))), rm = Math.max(...rad), uz = (p) => Math.hypot(p[0] - KALP[0], p[1] - KALP[1], p[2] - KALP[2]), ters = (uz(yol[0]) > uz(yol[yol.length - 1])) !== !!tpl, rd = rm > .003 ? 10 : rm > .0012 ? 8 : 6, fr = eg.computeFrenetFrames(sg, false), P = [], N = [], I = [], A = [];
  for (let i = 0; i <= sg; i++) { const u = i / sg, p = eg.getPointAt(u), f = u * (rad.length - 1), k = Math.min(rad.length - 2, Math.floor(f)), r = rad[k] + (rad[k + 1] - rad[k]) * (f - k), n = fr.normals[i], b = fr.binormals[i]; for (let j = 0; j <= rd; j++) { const a = j / rd * Math.PI * 2, s = Math.sin(a), c = -Math.cos(a), x = c * n.x + s * b.x, y = c * n.y + s * b.y, z = c * n.z + s * b.z; P.push(p.x + r * x, p.y + r * y, p.z + r * z); N.push(x, y, z); A.push(ters ? L - u * L : u * L, 1); } }
  for (let i = 0; i < sg; i++) for (let j = 0; j < rd; j++) { const a = i * (rd + 1) + j, b = a + rd + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  return { P, N, I, A };
}
/* ---------- dizin ve çözme ---------- */
const DIZIN = new Map(), cozulen = new Map();   /* taban ad → [{n, sis, it|tup}] */
const sistem = {}; let tupler = null;
function dizineEkle(n, sis, kayit) { const b = taban(n); if (!DIZIN.has(b)) DIZIN.set(b, []); DIZIN.get(b).push(Object.assign({ n, sis }, kayit)); }
function sisYukle(s) {
  return sistem[s] = sistem[s] || (async () => {
    const buf = new Uint8Array(await b64(await betik(s))); await MeshoptDecoder.ready;
    const jl = new DataView(buf.buffer).getUint32(0, true), it = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + jl))), base = 4 + jl + ((4 - (4 + jl) % 4) % 4);
    it.forEach((x) => dizineEkle(x.n, s, { it: x, buf, base })); delete AXD[s];
    if (s === 'sinir' || s === 'damar') { tupler = tupler || (async () => JSON.parse(new TextDecoder().decode(await b64(await betik('tubes')))))(); (await tupler).forEach((t) => { if (t.s === s) dizineEkle(t.n, s, { tup: t.p }); }); }
  })().catch((e) => { delete sistem[s]; throw e; });
}
/* aynalanarak üretilmiş bazı parçaların üçgen sargısı terstir (yüzey içe bakar): işaretli hacim eksiyse çevrilir */
function sargi(P, I) {
  let c0 = 0, c1 = 0, c2 = 0, n = P.length / 3; for (let i = 0; i < P.length; i += 3) { c0 += P[i]; c1 += P[i + 1]; c2 += P[i + 2]; } c0 /= n; c1 /= n; c2 /= n; let V = 0;
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = P[a] - c0, ay = P[a + 1] - c1, az = P[a + 2] - c2, bx = P[b] - c0, by = P[b + 1] - c1, bz = P[b + 2] - c2, dx = P[c] - c0, dy = P[c + 1] - c1, dz = P[c + 2] - c2; V += ax * (by * dz - bz * dy) + ay * (bz * dx - bx * dz) + az * (bx * dy - by * dx); }
  if (V < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } return V < 0;
}
function coz(k) {
  if (cozulen.has(k)) return cozulen.get(k); let g = new THREE.BufferGeometry();
  if (k.it) {
    const it = k.it, Qv = new Uint16Array(it.nv * 4); MeshoptDecoder.decodeVertexBuffer(new Uint8Array(Qv.buffer), it.nv, 8, k.buf.subarray(k.base + it.vo, k.base + it.vo + it.vl)); const I = new Uint32Array(it.ni); MeshoptDecoder.decodeIndexBuffer(new Uint8Array(I.buffer), it.ni, 4, k.buf.subarray(k.base + it.io, k.base + it.io + it.il));
    const P = new Float32Array(it.nv * 3); for (let v = 0; v < it.nv; v++) for (let q = 0; q < 3; q++) P[v * 3 + q] = it.mn[q] + Qv[v * 4 + q] / 65535 * it.ex[q]; sargi(P, I); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals();
  } else { const P = [], N = [], I = [], A = [], tpl = /vein|venous|sinus|vena cava/i.test(k.n); k.tup.map((y) => tup(y, tpl)).filter(Boolean).forEach((t) => { const o = P.length / 3; for (const v of t.A) A.push(v); for (const v of t.P) P.push(v); for (const v of t.N) N.push(v); for (const v of t.I) I.push(v + o); }); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (k.sis === 'damar') g.setAttribute('aAk', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); }
  if (k.sis === 'damar' && !g.attributes.aAk) g.setAttribute('aAk', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.computeBoundingBox(); g.computeBoundingSphere(); const mz = bicim(k.n, k.sis); if (mz.normal.customProgramCacheKey().startsWith('kas')) lifYonu(g); g.userData = { malz: mz }; cozulen.set(k, g); return g;
}
/* ad: taban ad; yan: 'L' yalnız sol + ortadaki, 'hepsi' iki yan */
function parca(b, taraf) { const L = (DIZIN.get(b) || []).filter((k) => taraf === 'hepsi' || yan(k.n) !== 'R'); return L.map((k) => { const g = coz(k), m = new THREE.Mesh(g, g.userData.malz.normal); m.name = k.n; m.userData = { sis: k.sis, malz: g.userData.malz, taban: b, tup: !!k.tup }; m.castShadow = m.receiveShadow = true; return m; }); }
function grupAdlari(s) { const r = new RegExp('^(?:' + s + ')$'); return [...DIZIN.keys()].filter((b) => r.test(b)); }
/* hangi veri dosyaları gerekir (tip/grup → sistem) */
const GEREK = { kemik: ['iskelet'], isaret: ['iskelet'] };
function gerekenSistem(soru, GRUP) { if (soru.kemik) return ['iskelet']; const g = GRUP[soru.grup]; if (g._sis) return g._sis; return SIS; }
async function hazirla(sisler, ilerle) { let n = 0; ilerle && ilerle(0, sisler.length); for (const s of sisler) { await sisYukle(s); ilerle && ilerle(++n, sisler.length); } }
async function noktalar() { const m = JSON.parse(new TextDecoder().decode(await b64(await betik('meta')))); return m.landmarks; }
function bosalt() { cozulen.forEach((g) => g.dispose()); cozulen.clear(); }
export const ATLAS = { SIS, hazirla, parca, grupAdlari, noktalar, gerekenSistem, bosalt, DIZIN, taban, yan, VURGU, VRENK, AKIS, coz, sade(b) { sadeM = !!b; } };
