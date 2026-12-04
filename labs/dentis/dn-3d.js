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

const konum = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const VX = window.DNVOX;

/* ---------------- sahne çatısı ---------------- */
function sahneKur(el, o = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!o.yakala });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none';
  renderer.domElement.tabIndex = 0;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.environmentIntensity = o.env == null ? 0.55 : o.env;
  const camera = new THREE.PerspectiveCamera(o.fov || 34, 1, 1, 4000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.screenSpacePanning = true;
  /* ışık: ünit lambası (gölgeli spot) + gökyüzü/zemin + arka kenar */
  scene.add(new THREE.HemisphereLight(0xfdf6ee, 0x6d5560, 0.55));
  const lamba = new THREE.SpotLight(0xfff6e8, 2.2, 0, 0.42, 0.65, 0);
  lamba.position.set(40, 260, 360); lamba.castShadow = true; lamba.shadow.mapSize.set(2048, 2048); lamba.shadow.bias = -0.0004; lamba.shadow.normalBias = 0.6;
  lamba.shadow.camera.near = 100; lamba.shadow.camera.far = 900;
  scene.add(lamba, lamba.target);
  const kenar = new THREE.DirectionalLight(0xcfe6ff, 0.55); kenar.position.set(-220, 80, -200); scene.add(kenar);
  let w = 0, h = 0, oldu = false, raf = 0, sonKare = performance.now();
  const kareler = [];
  const boyut = () => { const r = el.getBoundingClientRect(); const nw = Math.max(1, r.width | 0), nh = Math.max(1, r.height | 0); if (nw === w && nh === h) return; w = nw; h = nh; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(boyut); ro.observe(el); boyut();
  const dongu = (t) => { if (oldu) return; raf = requestAnimationFrame(dongu); const dt = Math.min(0.05, (t - sonKare) / 1000); sonKare = t; controls.update(); kareler.forEach((f) => f(dt, t)); renderer.render(scene, camera); };
  raf = requestAnimationFrame(dongu);
  const yok = () => { oldu = true; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); pm.dispose(); renderer.domElement.remove(); };
  return { renderer, scene, camera, controls, lamba, kareler, yok, el, boyut };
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
function geo(P, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }

/* ---------------- malzemeler ---------------- */
const MAL = {
  dis: () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.24, metalness: 0, clearcoat: 0.75, clearcoatRoughness: 0.18, sheen: 0.25, sheenColor: new THREE.Color(0xffffff), ior: 1.62, specularIntensity: 0.9 }),
  diseti: () => new THREE.MeshPhysicalMaterial({ color: 0xe8898e, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, sheen: 0.6, sheenColor: new THREE.Color(0xffc2c6), sheenRoughness: 0.5 }),
  kemik: () => new THREE.MeshPhysicalMaterial({ color: 0xd98288, roughness: 0.55, clearcoat: 0.25, sheen: 0.4, sheenColor: new THREE.Color(0xf6b4b8) }),
  dil: () => new THREE.MeshPhysicalMaterial({ color: 0xd56b74, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.4, sheen: 0.7, sheenColor: new THREE.Color(0xffb0b6) }),
  krom: () => new THREE.MeshPhysicalMaterial({ color: 0xd9dee5, metalness: 1, roughness: 0.22 }),
  ten: () => new THREE.MeshPhysicalMaterial({ color: 0xe9c9ad, roughness: 0.62, sheen: 0.5, sheenColor: new THREE.Color(0xffe4d0), sheenRoughness: 0.6 })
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
    if (x.p.fdi) { const r = incelt(P, I, 4); P = r.P; I = r.I; }
    else if (x.p.t === 'dil') { let r = incelt(P, I, 6); r = incelt(r.P, r.I, 6); P = r.P; I = r.I; }
    else if (x.p.t === 'diseti') { const r = incelt(P, I, 2); P = r.P; I = r.I; }
    return { n: x.p.n, t: x.p.t, fdi: x.p.fdi, P, I };
  });
  AGIZ_ON = { parca, okl, lisans: A.lisans, merkez: c };
  return AGIZ_ON;
}
function disRenk(g, ust) {
  /* kron fildişi beyazı, boyun ve kök dentin sarısı: kron ucundan uzaklığa göre */
  const P = g.attributes.position.array, n = P.length / 3, b = g.boundingBox, H = b.max.y - b.min.y, C = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = P[i * 3 + 1], t = ust ? (y - b.min.y) / H : (b.max.y - y) / H;   /* 0 = kesici kenar / tüberkül, 1 = apeks */
    const k = THREE.MathUtils.smoothstep(t, 0.36, 0.5), u = 1 - THREE.MathUtils.smoothstep(t, 0.0, 0.08) * 0.03;
    C[i * 3] = (0.97 * (1 - k) + 0.90 * k) * u; C[i * 3 + 1] = (0.95 * (1 - k) + 0.80 * k) * u; C[i * 3 + 2] = (0.90 * (1 - k) + 0.60 * k) * u;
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
      [[Iu, ust], [Ia, alt]].forEach(([I, g]) => { const m = new THREE.Mesh(geo(p.P, Uint32Array.from(I)), MAL.diseti()); m.castShadow = m.receiveShadow = true; m.userData.tur = 'diseti'; g.add(m); diseti.push(m); });
      return;
    }
    const g = geo(p.P, p.I);
    let m;
    if (p.fdi) { disRenk(g, p.fdi < 30); m = new THREE.Mesh(g, MAL.dis()); m.userData = { tur: 'dis', fdi: p.fdi }; disler[p.fdi] = m; }
    else if (p.t === 'dil') { m = new THREE.Mesh(g, MAL.dil()); m.userData.tur = 'dil'; dil = m; }
    else { m = new THREE.Mesh(g, MAL.kemik()); m.userData.tur = 'kemik'; kemik.push(m); if (/Mandible/.test(p.n)) mand = m; }
    m.castShadow = m.receiveShadow = true;
    ((p.fdi && p.fdi > 30) || p.t === 'dil' || /Mandible/.test(p.n) ? alt : ust).add(m);
  });
  /* TME ekseni: mandibulanın en üst-arka bölgesi (kondil) */
  const mb = mand.geometry.boundingBox, piv = new THREE.Vector3(0, mb.max.y - 6, mb.min.z + 9);
  alt.position.copy(piv); alt.children.forEach((ch) => ch.position.sub(piv));
  let aci = 0;
  const acik = (a) => { aci = a; alt.rotation.x = THREE.MathUtils.degToRad(a); };
  return { grup, ust, alt, disler, kemik, diseti, dil, acik, aci: () => aci, okl: H.okl, lisans: H.lisans };
}

/* ---------------- fantom kafa ---------------- */
function fantom(okl) {
  const g = new THREE.Group();
  const C = new THREE.Vector3(0, 40, -56), S = new THREE.Vector3(76, 112, 94);
  const u = { aY: { value: 0.1 }, mY: { value: (okl - C.y) / S.y }, aX: { value: 0.39 } };
  const mat = MAL.ten(); mat.side = THREE.DoubleSide;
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
  return { sec, katman, acik: (d) => ac(d, true), yok: S.yok, S, A, F };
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
  /* aletler */
  const enjektor = new THREE.Group();
  enjektor.add(konum(new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 60, 24), krom), 0, 40, 0));
  const cam = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 34, 24), new THREE.MeshPhysicalMaterial({ color: 0xcfe3f7, transmission: 0.7, roughness: 0.05, thickness: 2 })); cam.position.y = 34; enjektor.add(cam);
  enjektor.add(konum(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 26, 8), krom), 0, -3, 0));
  const elev = new THREE.Group();
  elev.add(konum(new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 46, 24), krom), 0, 48, 0));
  elev.add(konum(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.2, 30, 16), krom), 0, 12, 0));
  const ucu = new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 12), krom); ucu.scale.set(1, 0.35, 1.4); elev.add(ucu);
  const davye = new THREE.Group();
  [-1, 1].forEach((s) => {
    const egri = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 3, 0, 0), new THREE.Vector3(s * 7, 10, 0), new THREE.Vector3(s * 6, 40, 4), new THREE.Vector3(s * 10, 110, 10)]);
    davye.add(new THREE.Mesh(new THREE.TubeGeometry(egri, 60, 2.6, 12, false), krom));
  });
  [enjektor, elev, davye].forEach((m) => { m.visible = false; m.traverse((c) => { c.castShadow = true; }); S.scene.add(m); });
  const gazli = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 12, 4, 2, 4), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffffff) })); gazli.visible = false; yer.add(gazli);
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
  const aletGoster = (m, nerede, yon) => { [enjektor, elev, davye].forEach((x) => { x.visible = x === m; }); if (!m) return; m.position.copy(nerede); m.lookAt(nerede.clone().add(yon)); m.rotateX(Math.PI / 2); };
  return {
    S, A, dis,
    anesteziHedef: (cb) => { hedefKur(noktalar); hedefCb = cb; },
    anesteziYap: (k) => {
      const h = noktalar.find((x) => x.k === k) || noktalar[0]; hedefKur([]); hedefCb = null;
      const yon = S.camera.position.clone().sub(h.p).normalize(); aletGoster(enjektor, h.p.clone().add(yon.clone().multiplyScalar(60)), yon.clone().negate());
      tween(S, 1200, (e) => { enjektor.position.copy(h.p.clone().add(yon.clone().multiplyScalar(60 - 46 * e))); }, () => setTimeout(() => aletGoster(null), 600));
    },
    elevator: () => { const p = dunya(new THREE.Vector3(mrk.x, ust ? bb.min.y + 9 : bb.max.y - 9, bb.max.z + 1.5)); aletGoster(elev, p, new THREE.Vector3(0, ust ? 1 : -1, -0.6).normalize()); },
    davye: () => { const p = kron.clone(); aletGoster(davye, p, new THREE.Vector3(0, ust ? 1 : -1, 0)); davye.position.y += ust ? -6 : 6; davye.rotation.set(ust ? 0 : Math.PI, 0, 0); davye.position.copy(p).add(new THREE.Vector3(0, ust ? -2 : 2, 0)); },
    /* sallantı: -1..1 bukkolingual eğim; gevşeme 0..1 */
    salla: (a, gevseme) => { dis.rotation.z = ilk.r.z + a * THREE.MathUtils.degToRad(4 + 6 * gevseme) * (ust ? -1 : 1); },
    /* çıkarma: 0..1 (diş soketten uzaklaşır; davye de birlikte) */
    cikar: (u) => { const d = u * 22 * (ust ? -1 : 1); dis.position.y = ilk.p.y + d; dis.rotation.z = ilk.r.z * (1 - u); soket.visible = u > 0.25; if (davye.visible) davye.position.y = kron.y + d + (ust ? -2 : 2); },
    kir: () => { dis.material.color = new THREE.Color(0x9e8e7a); },
    soketTik: (cb) => { soketCb = cb; },
    tampon: () => { aletGoster(null); dis.visible = false; gazli.visible = true; gazli.position.copy(soket.position).add(new THREE.Vector3(0, ust ? -3 : 3, 0)); gazli.scale.set(0.01, 0.01, 0.01); tween(S, 500, (e) => gazli.scale.setScalar(0.2 + 0.8 * e)); },
    sifirla: () => { dis.position.copy(ilk.p); dis.rotation.copy(ilk.r); dis.visible = true; soket.visible = false; gazli.visible = false; aletGoster(null); hedefKur([]); },
    yok: S.yok
  };
}

/* ---------------- voksel tedavi sahnesi ---------------- */
function tedavi(el, o = {}) {
  const S = sahneKur(el, { env: 0.7, fov: 30, ...o });
  const D = o.dis;   /* VX.disKur sonucu */
  const grup = new THREE.Group(); S.scene.add(grup);
  const disMal = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.25, sheen: 0.2, transparent: false });
  const ic = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.3 });
  let mesh = null, icMesh = null, xray = false, boya = {}, kirli = true, sonMesh = 0;
  const kur = () => {
    const Y = VX.yuzey(D, { boya });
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
  /* yerinde: voksel diş Z-Anatomy'nin ham mm koordinatında; ağız modeli merkezlenmiş, grup -merkez kadar kaydırılır.
     Alt çene (komşu dişler, diş eti, kemik) görünür, tedavi edilen dişin özgün ağı gizlenir. */
  let agizA = null;
  if (o.fdi && window.AXDENTIS_AGIZ) {
    agizA = agiz(); const c = AGIZ_ON.merkez;
    agizA.grup.position.set(c[0], c[1], c[2]); agizA.ust.visible = false; if (agizA.dil) agizA.dil.visible = false;
    if (agizA.disler[o.fdi]) agizA.disler[o.fdi].visible = false;
    S.scene.add(agizA.grup);
  }
  /* diş eti halkası (yalnız ağız modeli yoksa) ve lastik örtü (izolasyon) */
  const cx = (D.mn[0] + D.mx[0]) / 2, cz = (D.mn[2] + D.mx[2]) / 2, gx = (D.mx[0] - D.mn[0]), gz = (D.mx[2] - D.mn[2]);
  const halka = new THREE.Mesh(new THREE.TorusGeometry(1, 0.22, 24, 72), MAL.diseti()); halka.rotation.x = Math.PI / 2; halka.scale.set(gx * 0.56, gz * 0.56, 7); halka.position.set(cx, D.cej - 0.4, cz); halka.receiveShadow = true; if (!agizA) grup.add(halka);
  const sekil = new THREE.Shape(); sekil.moveTo(-28, -28); sekil.lineTo(28, -28); sekil.lineTo(28, 28); sekil.lineTo(-28, 28); sekil.lineTo(-28, -28);
  const delik = new THREE.Path(); delik.absellipse(0, 0, gx * 0.52, gz * 0.52, 0, Math.PI * 2, true); sekil.holes.push(delik);
  const lastik = new THREE.Mesh(new THREE.ShapeGeometry(sekil, 48), new THREE.MeshPhysicalMaterial({ color: 0x5fbf86, roughness: 0.6, sheen: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.94 }));
  lastik.rotation.x = -Math.PI / 2; lastik.position.set(cx, D.cej + 0.6, cz); lastik.visible = false; lastik.receiveShadow = true; grup.add(lastik);
  const zemin = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.ShadowMaterial({ opacity: 0.18 })); zemin.rotation.x = -Math.PI / 2; zemin.position.y = D.mn[1] - 0.5; zemin.receiveShadow = true; if (!agizA) grup.add(zemin);
  /* kamera: oklüzal yüze eğik */
  const hedef = new THREE.Vector3(cx, D.top - 2.5, cz);
  S.controls.target.copy(hedef); S.camera.position.set(cx + (o.ayna ? -20 : 20), D.top + 32, cz + 42); S.controls.minDistance = 14; S.controls.maxDistance = 120;
  S.lamba.position.set(cx + 60, D.top + 220, cz + 160); S.lamba.target.position.copy(hedef); S.lamba.angle = 0.3;
  /* alet ucu: frez (dönen), kompozit spatülü, ışık */
  const krom = MAL.krom();
  const frez = new THREE.Group();
  const govde = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 26, 24), krom); govde.position.y = 18; frez.add(govde);
  const sap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 6, 12), krom); sap.position.y = 3.5; frez.add(sap);
  const bas = new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xf2c94c, metalness: 0.9, roughness: 0.3 })); frez.add(bas);
  const isikUc = new THREE.Group();
  isikUc.add(konum(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 30, 24), new THREE.MeshPhysicalMaterial({ color: 0xeef2f5, roughness: 0.4 })), 0, 20, 0));
  const konik = new THREE.Mesh(new THREE.ConeGeometry(5.5, 12, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x7aa7f0, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })); konik.position.y = 1; konik.rotation.x = Math.PI; isikUc.add(konik);
  const mavi = new THREE.PointLight(0x6f9cff, 0, 30); isikUc.add(mavi);
  const spatul = new THREE.Group();
  spatul.add(konum(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 24, 12), krom), 0, 13, 0));
  spatul.add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 10), krom));
  const egeUc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.06, 1, 8), new THREE.MeshPhysicalMaterial({ color: 0xc9d3dc, metalness: 1, roughness: 0.25 })); egeUc.visible = false; grup.add(egeUc);
  const egeSap = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 6, 16), new THREE.MeshPhysicalMaterial({ color: 0xf7c948, roughness: 0.4 })); egeSap.visible = false; grup.add(egeSap);
  [frez, isikUc, spatul].forEach((m) => { m.visible = false; m.traverse((c) => { c.castShadow = true; }); S.scene.add(m); });
  /* su spreyi parçacıkları */
  const N = 60, sp = new Float32Array(N * 3), spv = [];
  for (let i = 0; i < N; i++) spv.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0 });
  const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sprey = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: 0xbfe6ff, size: 0.35, transparent: true, opacity: 0.8, depthWrite: false })); S.scene.add(sprey);
  /* ses: frez vınlaması (isteğe bağlı) */
  let ses = null, sesAcik = false;
  const sesKur = () => { if (ses) return; try { const ac = new (window.AudioContext || window.webkitAudioContext)(); const os = ac.createOscillator(), os2 = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); os.type = 'sawtooth'; os.frequency.value = 2400; os2.type = 'triangle'; os2.frequency.value = 3610; f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 3; g.gain.value = 0; os.connect(f); os2.connect(f); f.connect(g); g.connect(ac.destination); os.start(); os2.start(); ses = { ac, g, os }; } catch (e) { ses = null; } };
  const sesSeviye = (v) => { if (!ses || !sesAcik) return; ses.g.gain.setTargetAtTime(v * 0.05, ses.ac.currentTime, 0.04); };

  let arac = null, basili = false, son = null, yuzeyNokta = null;
  const aracGoster = () => { frez.visible = arac === 'aerator' || arac === 'mikromotor' || arac === 'ekskavator'; spatul.visible = arac === 'kompozit' || arac === 'adeziv'; isikUc.visible = arac === 'isik'; bas.material.color.set(arac === 'mikromotor' ? 0x8796a6 : arac === 'ekskavator' ? 0xc9d3dc : 0xf2c94c); bas.scale.setScalar(arac === 'ekskavator' ? 0.8 : 1); };
  const yerlestir = (m, p, n) => { const yon = n.clone().normalize(); m.position.copy(p); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), yon); };
  const ekran = S.renderer.domElement;
  const hit = (e) => isin(S, e, [mesh]);
  ekran.addEventListener('pointermove', (e) => {
    if (!arac) return; const h = hit(e); if (!h) { yuzeyNokta = null; return; }
    const n = h.face ? h.face.normal.clone() : new THREE.Vector3(0, 1, 0); yuzeyNokta = { p: h.point.clone(), n };
    const kam = S.camera.position.clone().sub(h.point).normalize(); const eks = kam.lerp(n, 0.35).normalize();
    [frez, spatul, isikUc].forEach((m) => yerlestir(m, h.point.clone().add(eks.clone().multiplyScalar(arac === 'isik' ? 6 : 0.4)), eks));
  });
  ekran.addEventListener('pointerdown', (e) => { if (!arac || e.button > 0) return; const h = hit(e); if (!h) return; basili = true; S.controls.enabled = false; ekran.setPointerCapture(e.pointerId); if (sesAcik) { sesKur(); if (ses && ses.ac.state === 'suspended') ses.ac.resume(); } });
  const birak = () => { basili = false; S.controls.enabled = true; sesSeviye(0); mavi.intensity = 0; };
  ekran.addEventListener('pointerup', birak); ekran.addEventListener('pointercancel', birak);
  const r = o.r || 0.9;
  S.kareler.push((dt, t) => {
    bas.rotation.y += dt * 80;
    const aktif = basili && yuzeyNokta && arac;
    if (aktif) {
      const p = yuzeyNokta.p.clone().add(yuzeyNokta.n.clone().multiplyScalar(-0.35));
      if (arac === 'aerator' || arac === 'mikromotor' || arac === 'ekskavator') {
        const c = VX.kes(D, [p.x, p.y, p.z], arac === 'ekskavator' ? 0.75 : r, arac, dt);
        if (c) { kirli = true; if (o.onKes) o.onKes(c, arac, dt); }
        sesSeviye(arac === 'aerator' ? 1 : arac === 'mikromotor' ? 0.55 : 0);
        frez.position.add(new THREE.Vector3((Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.08, 0));
      } else if (arac === 'kompozit') { const n = VX.ekle(D, [p.x, p.y + 0.4, p.z], 1.0, VX.KOMP, dt); if (n) kirli = true; if (o.onEkle) o.onEkle(n, dt); }
      else if (arac === 'isik') { mavi.intensity = 30; if (o.onIsik) o.onIsik(dt, p); }
      else if (arac === 'adeziv') { if (o.onAdeziv) o.onAdeziv(dt, p); }
    }
    /* sprey: yalnız freze dönerken */
    for (let i = 0; i < N; i++) {
      const q = spv[i];
      if (q.t <= 0 && aktif && (arac === 'aerator' || arac === 'mikromotor') && Math.random() < 0.5) { q.p.copy(frez.position).add(new THREE.Vector3(0, 6, 0).applyQuaternion(frez.quaternion)); q.v.set((Math.random() - 0.5) * 30, -20 - Math.random() * 20, (Math.random() - 0.5) * 30).applyQuaternion(frez.quaternion); q.t = 0.35 + Math.random() * 0.3; }
      if (q.t > 0) { q.t -= dt; q.p.addScaledVector(q.v, dt); q.v.y -= 60 * dt; sp[i * 3] = q.p.x; sp[i * 3 + 1] = q.p.y; sp[i * 3 + 2] = q.p.z; } else { sp[i * 3 + 1] = -9999; }
    }
    spGeo.attributes.position.needsUpdate = true;
    if (kirli && performance.now() - sonMesh > (basili ? 70 : 0)) kur();
  });
  return {
    S, D,
    arac: (a) => { arac = a; aracGoster(); S.controls.enabled = true; ekran.style.cursor = a ? 'crosshair' : ''; },
    yenile: () => { kirli = true; },
    xray: (on) => { xray = on; disMal.transparent = on; disMal.opacity = on ? 0.28 : 1; disMal.depthWrite = !on; disMal.needsUpdate = true; kirli = true; },
    boya: (b) => { boya = b || {}; kirli = true; },
    lastik: (on) => { lastik.visible = on; if (agizA) agizA.grup.visible = !on; },
    ses: (on) => { sesAcik = on; if (on) { sesKur(); if (ses && ses.ac.state === 'suspended') ses.ac.resume(); } else sesSeviye(0); },
    /* eğe görseli: k kanalında L mm derinlik */
    ege: (k, L) => {
      const K = D.kanallar[k]; if (!K || L == null) { egeUc.visible = egeSap.visible = false; return; }
      const s = Math.min(K.yol.length - 1, Math.max(0, Math.round(L / D.h))), a = new THREE.Vector3(...K.agiz).add(new THREE.Vector3(0, D.top - K.agiz[1] + 1, 0)), b = new THREE.Vector3(...K.yol[s]);
      const len = a.distanceTo(b); egeUc.visible = egeSap.visible = true; egeUc.scale.set(1, len, 1); egeUc.position.copy(a).lerp(b, 0.5); egeUc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
      egeSap.position.copy(a).add(new THREE.Vector3(0, 3, 0));
    },
    kamera: (k) => { if (k === 'ust') odak(S, hedef, 30); else odak(S, new THREE.Vector3(cx, (D.top + D.mn[1]) / 2, cz), 46); },
    yok: () => { if (ses) try { ses.ac.close(); } catch (e) { } S.yok(); }
  };
}

window.DN3D = { anatomi, cekim, tedavi, agizHazirla, THREE };
window.dispatchEvent(new Event('dn3d:hazir'));
