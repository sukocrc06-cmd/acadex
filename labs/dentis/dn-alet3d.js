/* ==========================================================================
   ACADEX DENTİS LAB · 3B aletler (labs/dentis/dn-alet3d.js), 05.12.2026 — ES modülü
   Her alet gerçek boyutta (mm) ve kendi modeliyle kodla kurulur; dış model yok.
   Ortak sözleşme: alet(tur) → THREE.Group; çalışan uç (0,0,0)'da, uç ekseni yerel +y (aletin gövdesine doğru),
   gövde yerel +z yönünde uzanır (ağız dışına). userData: { tur, don (dönen parça), uc (ışık/boncuk noktası), anim(dt, aktif) }.
   Aletler: aerator · mikromotor · ekskavator · asit · firca · kompozit · isik · ege · sirinte (irrigasyon) · guta · kagit ·
            ayna · enjektor · elevator · davye
   ========================================================================== */
import * as THREE from 'three';

const M = {
  krom: () => new THREE.MeshPhysicalMaterial({ color: 0xdfe4ea, metalness: 1, roughness: 0.2 }),
  fircali: () => new THREE.MeshPhysicalMaterial({ color: 0xc9d0d8, metalness: 1, roughness: 0.38 }),
  koyu: () => new THREE.MeshPhysicalMaterial({ color: 0x3b4250, metalness: 0.6, roughness: 0.45 }),
  plastik: (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.3, ...o }),
  cam: (c, op = 0.45) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.08, transparent: true, opacity: op, clearcoat: 1, depthWrite: false }),
  altin: () => new THREE.MeshPhysicalMaterial({ color: 0xe6b84a, metalness: 1, roughness: 0.34 })
};
/* dönen frezde görünür sarmal çizgiler (UV'li silindirde) */
let SARMAL = null;
const sarmal = () => {
  if (SARMAL) return SARMAL;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#666'; g.lineWidth = 7;
  for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); }
  SARMAL = new THREE.CanvasTexture(c); SARMAL.wrapS = SARMAL.wrapT = THREE.RepeatWrapping; SARMAL.repeat.set(2, 3); SARMAL.colorSpace = THREE.SRGBColorSpace;
  return SARMAL;
};
const mesh = (g, m, p, r) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(p[0], p[1], p[2]); if (r) o.rotation.set(r[0], r[1], r[2]); o.castShadow = true; return o; };
/* lathe: profil [[r, y], ...] y ekseni boyunca */
const torna = (pr, seg = 40) => new THREE.LatheGeometry(pr.map((a) => new THREE.Vector2(a[0], a[1])), seg);
/* iki nokta arasında yatay kesitli parça: a'dan b'ye bir silindir/lathe yerleştir */
const hizala = (o, a, b) => { const d = new THREE.Vector3().subVectors(b, a); o.position.copy(a); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); return d.length(); };

/* ---------- el aleti sapı (ekskavatör, ayna, elevatör için ortak): tırtıllı altıgen ---------- */
function sap(boy = 92, r = 3.3) {
  const g = new THREE.Group();
  const govde = mesh(new THREE.CylinderGeometry(r, r, boy, 6, 24), M.fircali()); govde.position.y = boy / 2; g.add(govde);
  for (let i = 0; i < 18; i++) { const h = mesh(new THREE.TorusGeometry(r * 1.01, 0.18, 6, 6), M.koyu(), [0, boy * 0.25 + i * 2.2, 0], [Math.PI / 2, 0, 0]); g.add(h); }
  [0, boy].forEach((y) => g.add(mesh(new THREE.CylinderGeometry(r * 0.75, r, 4, 6), M.fircali(), [0, y + (y ? 2 : -2), 0], [y ? 0 : Math.PI, 0, 0])));
  return g;
}

/* ---------- el başlığı (aeratör / mikromotor) ---------- */
function baslik(tur) {
  const g = new THREE.Group(), aer = tur === 'aerator', burL = aer ? 9 : 7;
  /* frez: aeratörde altın elmas silindir, mikromotorda çelik yuvarlak */
  const don = new THREE.Group(); g.add(don);
  const sapF = mesh(new THREE.CylinderGeometry(0.42, 0.42, burL, 16, 1), M.krom(), [0, burL / 2 + (aer ? 0 : 0.6), 0]); don.add(sapF);
  if (aer) { const tm = M.altin(); tm.map = sarmal(); tm.bumpMap = sarmal(); tm.bumpScale = 0.4; don.add(mesh(new THREE.CylinderGeometry(0.55, 0.45, 4.2, 20, 4), tm, [0, 2.1, 0])); don.add(mesh(new THREE.SphereGeometry(0.45, 16, 10), tm, [0, 0, 0])); }
  else { const tm = M.krom(); tm.map = sarmal(); don.add(mesh(new THREE.SphereGeometry(0.85, 24, 16), tm, [0, 0.4, 0])); }
  /* baş: frez eksenine dik oturan silindir yuva + basma düğmesi */
  const hy = burL + 3.2;
  const bas = mesh(torna([[0, -3.8], [4.4, -3.8], [5, -3.2], [5, 2.6], [4.6, 3.6], [2.8, 4.1], [0, 4.1]]), M.krom(), [0, hy, 0]); g.add(bas);
  g.add(mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.8, 24), M.koyu(), [0, hy + 4.2, 0]));
  /* boyun ve gövde: başın yanından +z'ye, hafif yukarı */
  const yon = new THREE.Vector3(0, aer ? 0.22 : 0.3, 1).normalize(), kok = new THREE.Vector3(0, hy, 3.6);
  const boyun = mesh(torna([[3.0, 0], [3.2, 10], [3.6, 22], [4.6, 30], [5.4, 38]], 32), M.krom()); hizala(boyun, kok, kok.clone().addScaledVector(yon, 38)); g.add(boyun);
  /* halka: mikromotorda mavi (1:1 kontra açı), aeratörde ışık halkası */
  const halka = mesh(new THREE.CylinderGeometry(5.5, 5.5, 2.4, 32), aer ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xfff3c4, emissiveIntensity: 0.6, roughness: 0.2 }) : M.plastik(0x2e64b8, { clearcoat: 0.8 }));
  hizala(halka, kok.clone().addScaledVector(yon, 37), kok.clone().addScaledVector(yon, 39.4)); g.add(halka);
  const govde = mesh(torna(aer ? [[5.4, 0], [5.8, 20], [6.2, 60], [6.6, 72], [5.2, 78]] : [[5.4, 0], [6.6, 10], [7.2, 34], [7.4, 70], [6.8, 84], [5, 90]], 36), aer ? M.fircali() : M.plastik(0x9aa4af, { metalness: 0.3, roughness: 0.5 }));
  const g0 = kok.clone().addScaledVector(yon, 39.4); hizala(govde, g0, g0.clone().addScaledVector(yon, 10)); g.add(govde);
  /* hortum */
  const son = g0.clone().addScaledVector(yon, aer ? 78 : 90), hortum = new THREE.CatmullRomCurve3([son, son.clone().add(new THREE.Vector3(0, -6, 18)), son.clone().add(new THREE.Vector3(0, -40, 50))]);
  g.add(mesh(new THREE.TubeGeometry(hortum, 24, 3.4, 12, false), M.plastik(0x5d6673, { roughness: 0.6 })));
  /* su çıkışları (aeratör) */
  if (aer) [-1, 1].forEach((s) => g.add(mesh(new THREE.SphereGeometry(0.4, 8, 6), M.koyu(), [s * 3.2, hy - 3.9, 1.2])));
  g.userData = { tur, don, hiz: aer ? 70 : 22, uc: new THREE.Vector3(0, 0, 0), su: new THREE.Vector3(0, hy - 4, 1.5) };
  return g;
}

/* ---------- ekskavatör: çift uçlu, kaşık uç ---------- */
function ekskavator() {
  const g = new THREE.Group(), s = sap(80, 3); s.position.set(0, 26, 10); s.rotation.x = 1.15; g.add(s);
  const govde = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.6, 0), new THREE.Vector3(0, 6, 0.6), new THREE.Vector3(0, 12, 3), new THREE.Vector3(0, 20, 6), new THREE.Vector3(0, 26, 10)]);
  g.add(mesh(new THREE.TubeGeometry(govde, 32, 0.6, 10, false), M.krom()));
  const kasik = mesh(new THREE.SphereGeometry(1.0, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.krom(), [0, 0.5, 0], [Math.PI, 0, 0]); kasik.scale.set(1, 0.55, 0.8); g.add(kasik);
  g.userData = { tur: 'ekskavator', uc: new THREE.Vector3() };
  return g;
}

/* ---------- şırıngalar: asit (mavi), kompozit kompülü, irrigasyon ---------- */
function sirinte(tur) {
  const g = new THREE.Group();
  if (tur === 'asit') {
    const uc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 6, 0.4), new THREE.Vector3(0, 10, 2.6), new THREE.Vector3(0, 13, 6)]);
    g.add(mesh(new THREE.TubeGeometry(uc, 20, 0.38, 8, false), M.krom()));
    const govde = mesh(new THREE.CylinderGeometry(3.2, 3.2, 46, 24), M.cam(0x3d7fe0, 0.55)); hizala(govde, new THREE.Vector3(0, 13, 6), new THREE.Vector3(0, 22, 50)); govde.position.copy(new THREE.Vector3(0, 13, 6).lerp(new THREE.Vector3(0, 22, 50), 0.5)); g.add(govde);
    const jel = mesh(new THREE.CylinderGeometry(2.7, 2.7, 30, 20), M.plastik(0x2a62d8, { transmission: 0 })); jel.position.copy(new THREE.Vector3(0, 13, 6).lerp(new THREE.Vector3(0, 22, 50), 0.38)); jel.quaternion.copy(govde.quaternion); g.add(jel);
    const piston = mesh(new THREE.CylinderGeometry(4.4, 4.4, 1.6, 24), M.plastik(0xeeeeee)); piston.position.set(0, 22.5, 52); piston.quaternion.copy(govde.quaternion); g.add(piston);
    const boncuk = mesh(new THREE.SphereGeometry(0.75, 16, 10), M.plastik(0x2f6ff0, { clearcoat: 1, roughness: 0.15 })); boncuk.scale.setScalar(0.01); g.add(boncuk);
    g.userData = { tur, boncuk };
  } else if (tur === 'kompozit') {
    /* kompül: ucu aşağı bakan beyaz kapsül; arkasında tabanca gövdesi ve tetik */
    const kap = mesh(torna([[0, 0], [0.75, 0], [0.8, 1.5], [1.5, 6], [1.9, 10], [1.9, 16], [0, 16]], 24), M.plastik(0xf5f1e6, { clearcoat: 0.6 })); kap.rotation.x = 0.6; g.add(kap);
    const arka = new THREE.Vector3(0, 16 * Math.cos(0.6), 16 * Math.sin(0.6)), yon = new THREE.Vector3(0, 0.32, 1).normalize();
    const boyun = mesh(torna([[2.2, 0], [2.6, 8], [4.2, 14], [4.4, 80], [3.6, 86], [0, 86]], 28), M.fircali()); hizala(boyun, arka, arka.clone().add(yon)); g.add(boyun);
    const tetik = mesh(new THREE.BoxGeometry(3, 30, 8), M.krom()); tetik.position.copy(arka.clone().addScaledVector(yon, 62)).add(new THREE.Vector3(0, -16, 0)); tetik.rotation.x = 0.25; g.add(tetik);
    const kabza = mesh(new THREE.BoxGeometry(5, 34, 12), M.fircali()); kabza.position.copy(arka.clone().addScaledVector(yon, 78)).add(new THREE.Vector3(0, -18, 0)); kabza.rotation.x = 0.3; g.add(kabza);
    const boncuk = mesh(new THREE.SphereGeometry(0.9, 18, 12), M.plastik(0xf8f2df, { clearcoat: 0.8, roughness: 0.25 })); boncuk.scale.setScalar(0.01); g.add(boncuk);
    g.userData = { tur, boncuk };
  } else {
    const igne = mesh(new THREE.CylinderGeometry(0.22, 0.22, 24, 8), M.krom(), [0, 12, 0]); g.add(igne);
    g.add(mesh(new THREE.CylinderGeometry(0.9, 1.4, 5, 16), M.plastik(0x2e9c5a), [0, 26, 0]));
    g.add(mesh(new THREE.CylinderGeometry(4.2, 4.2, 42, 24), M.cam(0xffffff, 0.35), [0, 50, 0]));
    g.add(mesh(new THREE.CylinderGeometry(3.6, 3.6, 30, 20), M.cam(0xd8f1ff, 0.55), [0, 44, 0]));
    g.add(mesh(new THREE.CylinderGeometry(6, 6, 1.6, 24), M.plastik(0xffffff), [0, 72, 0]));
    g.userData = { tur: 'sirinte' };
  }
  return g;
}

/* ---------- bond fırçası (mikrofırça) ---------- */
function firca() {
  const g = new THREE.Group();
  const kilcal = new THREE.Group();
  const top = mesh(new THREE.SphereGeometry(0.95, 20, 14), M.plastik(0xf3f6f8, { roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffffff) })); kilcal.add(top);
  for (let i = 0; i < 60; i++) { const u = Math.random() * Math.PI * 2, v = Math.random() * Math.PI, p = new THREE.Vector3(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)); const t = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 4), top.material); t.position.copy(p.clone().multiplyScalar(1.05)); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p); kilcal.add(t); }
  g.add(kilcal);
  const egri = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.9, 0), new THREE.Vector3(0, 6, 0.4), new THREE.Vector3(0, 12, 3), new THREE.Vector3(0, 30, 16), new THREE.Vector3(0, 46, 30)]);
  g.add(mesh(new THREE.TubeGeometry(egri, 32, 0.55, 10, false), M.plastik(0x8fd1a9)));
  g.userData = { tur: 'firca', top };
  return g;
}

/* ---------- LED ışık kalemi ---------- */
function isik() {
  const g = new THREE.Group();
  const kilavuz = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 6, 0), new THREE.Vector3(0, 14, 4), new THREE.Vector3(0, 20, 14)]);
  g.add(mesh(new THREE.TubeGeometry(kilavuz, 32, 3.6, 24, false), M.cam(0xffd27a, 0.7)));
  g.add(mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.3, 24), new THREE.MeshBasicMaterial({ color: 0x9cc2ff }), [0, 0.1, 0]));
  const kalkan = mesh(new THREE.ConeGeometry(11, 5, 32, 1, true), M.cam(0xff8a2a, 0.5)); kalkan.position.set(0, 13, 3); kalkan.rotation.x = Math.PI + 0.5; kalkan.material.side = THREE.DoubleSide; g.add(kalkan);
  const govde = mesh(torna([[5.6, 0], [6.4, 10], [6.8, 60], [7.6, 120], [6.8, 150], [0, 152]], 32), M.plastik(0xf2f4f6, { clearcoat: 0.6 }));
  hizala(govde, new THREE.Vector3(0, 20, 14), new THREE.Vector3(0, 70, 150)); g.add(govde);
  const dugme = mesh(new THREE.BoxGeometry(4, 2, 10), M.plastik(0x2e64b8), [0, 34, 48], [0.35, 0, 0]); g.add(dugme);
  const isin = mesh(new THREE.CylinderGeometry(4.2, 3.6, 3, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x6f9cff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); isin.position.y = -1.5; g.add(isin);
  const lamba = new THREE.PointLight(0x6f9cff, 0, 40); lamba.position.y = -2; g.add(lamba);
  g.userData = { tur: 'isik', isin, lamba };
  return g;
}

/* ---------- K tipi eğe (ISO renk sapı) ---------- */
const ISO = { 15: 0xffffff, 20: 0xf7c948, 25: 0xe0453c, 30: 0x2e64b8 };
function ege(no = 15) {
  const g = new THREE.Group(), tm = M.krom(); tm.map = sarmal();
  const is = mesh(new THREE.CylinderGeometry(0.28, 0.07, 16, 12, 6), tm, [0, 8, 0]); g.add(is);
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 6, 8), M.krom(), [0, 19, 0]));
  const dur = mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.6, 16), M.plastik(0xf28b3c), [0, 15, 0]); g.add(dur);
  const sapM = mesh(new THREE.CylinderGeometry(1.9, 1.9, 11, 18), M.plastik(ISO[no] || 0xffffff, { clearcoat: 0.7 }), [0, 27, 0]); g.add(sapM);
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.TorusGeometry(1.95, 0.12, 6, 18), sapM.material, [0, 23 + i * 1.6, 0], [Math.PI / 2, 0, 0]));
  g.userData = { tur: 'ege', is, dur, sap: sapM, no };
  return g;
}
function kon(renk) { const g = new THREE.Group(); g.add(mesh(new THREE.ConeGeometry(0.42, 28, 12), M.plastik(renk, { roughness: 0.7 }), [0, 14, 0], [Math.PI, 0, 0])); g.userData = { tur: 'kon' }; return g; }

/* ---------- ağız aynası ---------- */
function ayna() {
  const g = new THREE.Group(), s = sap(80, 3); s.position.set(0, 18, 16); s.rotation.x = 0.95; g.add(s);
  g.add(mesh(new THREE.CylinderGeometry(0.9, 0.9, 20, 10), M.krom(), [0, 8, 6], [0.95, 0, 0]));
  const cerceve = mesh(new THREE.CylinderGeometry(11, 11, 1.4, 40), M.krom(), [0, 0, 0], [0.35, 0, 0]); g.add(cerceve);
  const yuz = mesh(new THREE.CircleGeometry(10.2, 40), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.02 }), [0, 0.6, 0.2], [-Math.PI / 2 + 0.35, 0, 0]); g.add(yuz);
  g.userData = { tur: 'ayna' };
  return g;
}

/* ---------- çekim aletleri ---------- */
function enjektor() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 30, 8), M.krom(), [0, 15, 0]));
  g.add(mesh(new THREE.CylinderGeometry(1.2, 2.2, 6, 16), M.plastik(0x2e9c5a), [0, 32, 0]));
  const gov = mesh(new THREE.CylinderGeometry(5, 5, 64, 24, 1, true), M.krom(), [0, 67, 0]); gov.material.side = THREE.DoubleSide; g.add(gov);
  g.add(mesh(new THREE.CylinderGeometry(4.2, 4.2, 54, 20), M.cam(0xd8ecff, 0.6), [0, 66, 0]));
  g.add(mesh(new THREE.BoxGeometry(5.6, 34, 5.6), M.cam(0xffffff, 0.12), [0, 66, 0]));
  g.add(mesh(new THREE.CylinderGeometry(1.4, 1.4, 40, 12), M.krom(), [0, 110, 0]));
  g.add(mesh(new THREE.TorusGeometry(8, 1.6, 12, 32), M.krom(), [0, 136, 0]));
  [-1, 1].forEach((s) => g.add(mesh(new THREE.TorusGeometry(6, 1.4, 10, 24, Math.PI * 1.4), M.krom(), [s * 11, 98, 0], [0, 0, s * 0.6])));
  g.userData = { tur: 'enjektor' };
  return g;
}
function elevator() {
  const g = new THREE.Group();
  const bicak = mesh(new THREE.CylinderGeometry(1.6, 0.7, 24, 16, 1), M.krom(), [0, 12, 0]); bicak.scale.set(1, 1, 0.45); g.add(bicak);
  g.add(mesh(new THREE.CylinderGeometry(1.8, 1.8, 14, 12), M.krom(), [0, 30, 0]));
  const tutamak = mesh(torna([[1.8, 0], [6, 8], [9, 24], [8.6, 46], [5, 58], [0, 60]], 40), M.plastik(0xc2cbd4, { metalness: 0.6, roughness: 0.4 }), [0, 37, 0]); g.add(tutamak);
  g.userData = { tur: 'elevator' };
  return g;
}
function davye(alt = true) {
  const g = new THREE.Group(), kr = M.krom();
  [-1, 1].forEach((s) => {
    const ag = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.5, 0, 0), new THREE.Vector3(s * 3.4, 4, 0), new THREE.Vector3(s * 4.6, 10, 0.4), new THREE.Vector3(s * 3.2, 16, 1.5)]);
    g.add(mesh(new THREE.TubeGeometry(ag, 24, 1.3, 10, false), kr));
    const kol = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 3.2, 16, 1.5), new THREE.Vector3(-s * 1.2, 24, alt ? 6 : 2), new THREE.Vector3(-s * 5, 40, alt ? 30 : 8), new THREE.Vector3(-s * 8.5, 64, alt ? 74 : 20), new THREE.Vector3(-s * 7, 92, alt ? 104 : 32)]);
    g.add(mesh(new THREE.TubeGeometry(kol, 60, 2.2, 12, false), kr));
  });
  g.add(mesh(new THREE.CylinderGeometry(2.8, 2.8, 6, 20), kr, [0, 24, alt ? 6 : 2], [0, 0, Math.PI / 2]));
  g.userData = { tur: 'davye' };
  return g;
}

/* ---------- periodontal aletler (dn-sinema.js · detartraj): Gracey küreti, ultrasonik uç, periodontal sond ---------- */
function kurete() {
  const g = new THREE.Group(), s = sap(84, 3.1); s.position.set(0, 24, 9); s.rotation.x = 1.2; g.add(s);
  const govde = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(0.4, 5, -0.6), new THREE.Vector3(0, 11, 0.8), new THREE.Vector3(0, 18, 4.4), new THREE.Vector3(0, 24, 9)]);
  g.add(mesh(new THREE.TubeGeometry(govde, 40, 0.55, 10, false), M.krom()));
  /* bıçak: yarım ay kesitli, ucu yuvarlak, tek kesici kenar (Gracey 1/2 ön dişler için) */
  const bic = mesh(new THREE.CylinderGeometry(0.62, 0.3, 3.4, 14, 1, false, 0, Math.PI), M.krom(), [0.1, 0.5, 0], [0.25, 0, Math.PI / 2]);
  g.add(bic); g.add(mesh(new THREE.SphereGeometry(0.34, 12, 8), M.krom(), [0, -1.1, -0.1]));
  g.userData = { tur: 'kurete' };
  return g;
}
function ultrasonik() {
  const g = new THREE.Group();
  const uc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.3, 3, -0.5), new THREE.Vector3(0, 8, 0.6), new THREE.Vector3(0, 13, 3.4)]);
  g.add(mesh(new THREE.TubeGeometry(uc, 30, 0.42, 10, false), M.altin()));
  g.add(mesh(new THREE.CylinderGeometry(1.6, 1.2, 4, 20), M.krom(), [0, 15, 4.6], [0.55, 0, 0]));
  const gov = mesh(torna([[5.6, 0], [6.2, 12], [6.6, 40], [6.0, 72], [4.8, 82]], 36), M.plastik(0xeaf2f6, { clearcoat: 0.9 })); hizala(gov, new THREE.Vector3(0, 16.5, 5.6), new THREE.Vector3(0, 16.5 + 82 * 0.84, 5.6 + 82 * 0.55)); g.add(gov);
  const halka = mesh(new THREE.TorusGeometry(6.4, 0.7, 10, 32), M.plastik(0x1f9e92), [0, 28, 13.2], [Math.PI / 2 - 0.58, 0, 0]); g.add(halka);
  g.userData = { tur: 'ultrasonik' };
  return g;
}
function sond() {
  const g = new THREE.Group(), s = sap(80, 3); s.position.set(0, 22, 8); s.rotation.x = 1.2; g.add(s);
  const govde = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 11, 0), new THREE.Vector3(0, 16, 3), new THREE.Vector3(0, 22, 8)]);
  g.add(mesh(new THREE.TubeGeometry(govde, 30, 0.38, 10, false), M.krom()));
  /* WHO/Williams işaretleri: 3-6-9-12 mm siyah bantlar */
  [[3, 6], [9, 11]].forEach((b) => g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, b[1] - b[0], 10), M.koyu(), [0, (b[0] + b[1]) / 2, 0])));
  g.add(mesh(new THREE.SphereGeometry(0.4, 12, 8), M.krom(), [0, 0, 0]));
  g.userData = { tur: 'sond' };
  return g;
}
const YAP = { aerator: () => baslik('aerator'), mikromotor: () => baslik('mikromotor'), ekskavator, asit: () => sirinte('asit'), kompozit: () => sirinte('kompozit'), sirinte: () => sirinte('sirinte'), firca, isik, ege: () => ege(15), guta: () => kon(0xf28b70), kagit: () => kon(0xf6f2ea), ayna, enjektor, elevator, davye: () => davye(true), kurete, ultrasonik, sond };
export function alet(tur, o) { if (tur === 'ege' && o && o.no) return ege(o.no); const f = YAP[tur]; if (!f) throw new Error('alet yok: ' + tur); const g = f(); g.userData.tur = g.userData.tur || tur; g.traverse((c) => { if (c.isMesh) c.castShadow = true; }); return g; }
export const ALETLER = Object.keys(YAP);
export { ISO };
/* aleti uca yerleştir: y = uç ekseni (yüzeyden dışa), z = gövde yönü (ağız dışına, kameraya doğru yana) */
export function yerlestir(g, uc, eks, govdeYon) {
  const y = eks.clone().normalize(), z = govdeYon.clone().addScaledVector(y, -govdeYon.dot(y)).normalize();
  if (!isFinite(z.x) || z.lengthSq() < 1e-6) z.set(0, 0, 1);
  const x = new THREE.Vector3().crossVectors(y, z).normalize(); z.crossVectors(x, y);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.position.copy(uc);
}
