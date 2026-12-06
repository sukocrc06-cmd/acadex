/* ==========================================================================
   ACADEX DENTİS LAB · ek 3B sahneler (labs/dentis/dn-sinema.js), 06.12.2026 — ES modülü
   dn-3d.js'in yapı taşlarını (window.DN3D.ortak) kullanır; window.DNSIN'e kaydeder.
   - okluzyon(el): gerçek ağızda alt çene hareketleri (kapanış, çiğneme döngüsü, sağ/sol lateral,
     protrüzyon). Her duruşta alt çene, üst dişlere girmeyecek en küçük açıklığa kendiliğinden kalkar
     (normal yönlü delinme testi); ilk temaslar artikülasyon kâğıdı izi gibi işaretlenir.
   - curukFilm(el): voksel alt 1. molar (dn-voksel.js) yarıdan kesilmiş; plak → asit → beyaz nokta →
     kavite → dentin çürüğü → pulpitis → nekroz/apikal lezyon → tedavi, evre evre büyüyerek.
   - anestezi(el): fantom kafada 8 lokal anestezi tekniğinin hedefi; enjektör yaklaşır, aspirasyon,
     anestezik bulutu, uyuşan dişler mavi parlar.
   - detartraj(el): alt ön dişlerin lingualinde diş taşı; Gracey küreti ya da ultrasonik uçla temizle,
     açı ve su spreyi denetlenir, diş eti travması sayılır.
   ========================================================================== */
import * as THREE from 'three';

const C = () => window.DN3D.ortak;
const RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const deg = THREE.MathUtils.degToRad;
const ez = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

/* DOM etiketi: 3B noktayı ekrana yansıt */
function etiketKatmani(el, S) {
  const kat = document.createElement('div'); kat.className = 'dn3-etk'; kat.style.pointerEvents = 'none'; el.appendChild(kat);
  const L = [];
  const ekle = (metin, p, sinif) => { const d = document.createElement('div'); d.className = 'bc-etk' + (sinif ? ' ' + sinif : ''); d.textContent = metin; kat.appendChild(d); const o = { d, p: p.clone(), gor: true }; L.push(o); return o; };
  const v = new THREE.Vector3();
  S.kareler.push(() => {
    const r = el.getBoundingClientRect();
    L.forEach((o) => { if (!o.gor) { o.d.style.display = 'none'; return; } v.copy(o.p).project(S.camera); if (v.z > 1) { o.d.style.display = 'none'; return; } o.d.style.display = ''; o.d.style.transform = 'translate(' + ((v.x + 1) / 2 * r.width) + 'px,' + ((1 - v.y) / 2 * r.height) + 'px) translate(-50%,-130%)'; });
  });
  return { ekle, temizle: () => { L.forEach((o) => o.d.remove()); L.length = 0; } };
}
const tikla = (S, cb) => { let b = null; const c = S.renderer.domElement; c.addEventListener('pointerdown', (e) => { b = [e.clientX, e.clientY]; }); c.addEventListener('pointerup', (e) => { if (!b || Math.hypot(e.clientX - b[0], e.clientY - b[1]) > 6) return; cb(e); }); };
const disMerkez = (m) => { const c = new THREE.Vector3(); m.geometry.boundingBox.getCenter(c); return c; };
const disDunya = (m, v) => { m.updateMatrixWorld(true); return m.localToWorld(v.clone()); };

/* ======================= OKLÜZYON ======================= */
function okluzyon(el, o = {}) {
  const K = C(), S = K.sahneKur(el, { aoR: 2 }), A = K.agiz();
  S.scene.add(A.grup);
  const okl = A.okl;
  S.camera.position.set(-70, okl + 12, 195); S.controls.target.set(0, okl - 4, 2); S.controls.minDistance = 50; S.controls.maxDistance = 320;
  S.lamba.target.position.set(0, okl, 10);
  if (A.dil) A.dil.visible = false;
  const p0 = A.alt.position.clone(), r0 = A.alt.rotation.clone();
  /* poz: a = açıklık (derece), yan = -1 sağ … +1 sol (mm katsayısı 3), ileri = 0..1 (mm 3,5) */
  const POZ = { yan: 3, ileri: 3.5 };
  const pozla = (a, yan, ileri) => {
    A.alt.rotation.set(r0.x + deg(a), r0.y + yan * 0.045, r0.z);
    A.alt.position.set(p0.x + yan * POZ.yan, p0.y, p0.z + ileri * POZ.ileri);
    A.alt.updateMatrixWorld(true);
  };
  /* üst dişlerin oklüzale yakın tepe noktaları: uzaysal ızgara (1 mm) */
  const ustDis = Object.values(A.disler).filter((m) => m.userData.fdi < 30), altDis = Object.values(A.disler).filter((m) => m.userData.fdi > 30);
  A.grup.updateMatrixWorld(true);
  const IZ = new Map(), UP = [], UN = [], UF = [];
  const anahtar = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  ustDis.forEach((m) => {
    const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld), v = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); if (Math.abs(v.y - okl) > 4) continue;
      n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      const k = UP.length / 3; UP.push(v.x, v.y, v.z); UN.push(n.x, n.y, n.z); UF.push(m.userData.fdi);
      const a = anahtar(Math.floor(v.x), Math.floor(v.y), Math.floor(v.z)); let l = IZ.get(a); if (!l) IZ.set(a, l = []); l.push(k);
    }
  });
  /* alt dişlerin oklüzale yakın noktaları (kapalı duruşta |y - okl| < 3,5 mm), en çok ~4500 nokta */
  pozla(0, 0, 0);
  const altNokta = (() => {
    const L = altDis.map((m) => { m.updateMatrixWorld(true); const P = m.geometry.attributes.position, v = new THREE.Vector3(), A2 = []; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const w = v.clone().applyMatrix4(m.matrixWorld); if (Math.abs(w.y - okl) < 3.5) A2.push(v.x, v.y, v.z); } return { m, A2 }; });
    const top = L.reduce((a, x) => a + x.A2.length / 3, 0), adim = Math.max(1, Math.ceil(top / 4500));
    return L.map(({ m, A2 }) => { const Q = []; for (let i = 0; i < A2.length; i += 3 * adim) Q.push(A2[i], A2[i + 1], A2[i + 2]); return { m, P: Float32Array.from(Q) }; });
  })();
  /* bir duruşta: en derin delinme (mm, + içeri) ve temas listesi */
  const olc = (temasEsik) => {
    let derin = -1e9; const T = []; const v = new THREE.Vector3();
    altNokta.forEach(({ m, P }) => {
      m.updateMatrixWorld(true); const W = m.matrixWorld;
      for (let i = 0; i < P.length; i += 3) {
        v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(W); if (Math.abs(v.y - okl) > 5) continue;
        const gx = Math.floor(v.x), gy = Math.floor(v.y), gz = Math.floor(v.z); let en = 1e9, ek = -1;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const l = IZ.get(anahtar(gx + dx, gy + dy, gz + dz)); if (!l) continue; for (let j = 0; j < l.length; j++) { const k = l[j] * 3, d = (UP[k] - v.x) ** 2 + (UP[k + 1] - v.y) ** 2 + (UP[k + 2] - v.z) ** 2; if (d < en) { en = d; ek = l[j]; } } }
        if (ek < 0) continue; const k = ek * 3, d = Math.sqrt(en);
        const icerde = (v.x - UP[k]) * UN[k] + (v.y - UP[k + 1]) * UN[k + 1] + (v.z - UP[k + 2]) * UN[k + 2] < 0;
        const s = icerde ? d : -d; if (s > derin) derin = s;
        if (temasEsik != null && (icerde || d < temasEsik)) T.push({ p: new THREE.Vector3(UP[k], UP[k + 1], UP[k + 2]).lerp(v, 0.5), ust: UF[ek], alt: m.userData.fdi });
      }
    });
    return { derin, T };
  };
  /* delinmeyecek en küçük açıklık (ikili arama) */
  const kalk = (yan, ileri) => {
    let lo = -4, hi = 9; pozla(lo, yan, ileri); if (olc().derin <= 0.08) return lo;
    for (let i = 0; i < 8; i++) { const mid = (lo + hi) / 2; pozla(mid, yan, ileri); if (olc().derin > 0.08) lo = mid; else hi = mid; }
    return hi;
  };
  const ONBEL = {};
  const durumAci = (k) => { if (ONBEL[k] == null) { const P = { mip: [0, 0], sag: [-1, 0], sol: [1, 0], ileri: [0, 1] }[k]; ONBEL[k] = kalk(P[0], P[1]); } return ONBEL[k]; };
  /* temas işaretleri */
  const imMal = new THREE.MeshBasicMaterial({ color: 0x2e64b8, depthTest: false, transparent: true, opacity: 0.95 });
  let iz = null;
  const izTemizle = () => { if (iz) { S.scene.remove(iz); iz.geometry.dispose(); iz = null; } };
  const izKoy = (T, renk) => {
    izTemizle(); if (!T.length) return;
    const tek = []; const gor = new Set(); T.forEach((t) => { const a = Math.round(t.p.x * 1.5) + ',' + Math.round(t.p.y * 1.5) + ',' + Math.round(t.p.z * 1.5); if (!gor.has(a)) { gor.add(a); tek.push(t); } });
    const sec = tek.slice(0, 400); iz = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 8), imMal.clone(), sec.length); iz.material.color.set(renk); iz.renderOrder = 8;
    const mt = new THREE.Matrix4(); sec.forEach((t, i) => { mt.makeTranslation(t.p.x, t.p.y, t.p.z); iz.setMatrixAt(i, mt); }); S.scene.add(iz);
  };
  /* animasyon: yol fonksiyonu f(u) → [a, yan, ileri] */
  let anim = null, durum = 'acik';
  S.kareler.push((dt) => {
    if (!anim) return; anim.t += dt * (RM ? 99 : 1); const u = Math.min(1, anim.t / anim.sure), q = anim.f(anim.dongu ? (anim.t / anim.sure) % 1 : u); pozla(q[0], q[1], q[2]);
    if (!anim.dongu && u >= 1) { const b = anim.bitti; anim = null; if (b) b(); }
  });
  const git = (f, sure, bitti, dongu) => { izTemizle(); anim = { t: 0, sure, f, bitti, dongu }; };
  const simdi = () => [THREE.MathUtils.radToDeg(A.alt.rotation.x - r0.x), (A.alt.position.x - p0.x) / POZ.yan, (A.alt.position.z - p0.z) / POZ.ileri];
  const rapor = (k, T) => {
    const dis = (f) => f % 10, yanOf = (f) => (Math.floor(f / 10) === 2 || Math.floor(f / 10) === 3 ? 'sol' : 'sag');
    const altlar = [...new Set(T.map((t) => t.alt))].sort();
    if (k === 'mip') return { baslik: 'Maksimum interkuspal pozisyon', metin: 'Dişler en çok temasta. Mavi izler artikülasyon kâğıdının bıraktığı ilk temaslar: ' + (altlar.length ? altlar.join(', ') : '—') + '. İdeal oklüzyonda temaslar sağ ve sola dengeli dağılır, arka dişlerde tüberkül tepesi ile karşı dişin fossası buluşur.' };
    if (k === 'ileri') { const on = altlar.filter((f) => dis(f) <= 2), arka = altlar.filter((f) => dis(f) >= 4); return { baslik: 'Protrüzyon', metin: (on.length ? 'Kesiciler (' + on.join(', ') + ') yolu yönetiyor: kesici rehberliği. ' : '') + (arka.length ? 'Arka dişlerde temas var (' + arka.join(', ') + '): protrüziv interferans.' : 'Arka dişler ayrılıyor (dezoklüzyon): istenen durum.') }; }
    const cal = k, cDis = altlar.filter((f) => yanOf(f) === cal), denge = altlar.filter((f) => yanOf(f) !== cal);
    const kanin = cDis.filter((f) => dis(f) === 3), arka = cDis.filter((f) => dis(f) >= 4);
    const tip = kanin.length && !arka.length ? 'kanin rehberliği' : arka.length ? 'grup fonksiyonu' : 'ön dişlerle rehberlik';
    return { baslik: (k === 'sag' ? 'Sağ' : 'Sol') + ' lateral hareket', metin: 'Çalışan taraf (' + (k === 'sag' ? 'sağ' : 'sol') + '): ' + (cDis.join(', ') || '—') + ' → ' + tip + '. ' + (denge.length ? 'Denge tarafında temas (' + denge.join(', ') + '): interferans, istenmez.' : 'Denge tarafı ayrılıyor: sağlıklı.') };
  };
  const temasGoster = (k, cb) => {
    const a = durumAci(k), P = { mip: [0, 0], sag: [-1, 0], sol: [1, 0], ileri: [0, 1] }[k];
    pozla(a, P[0], P[1]); const R = olc(0.35); izKoy(R.T, k === 'mip' ? 0x2e64b8 : 0xc9283b); durum = k;
    if (cb) cb(rapor(k, R.T), R.T.length);
  };
  const HAREKET = {
    ac: (cb) => { const s = simdi(); git((u) => [s[0] + (24 - s[0]) * ez(u), s[1] * (1 - ez(u)), s[2] * (1 - ez(u))], 0.9, () => { durum = 'acik'; if (cb) cb({ baslik: 'Ağız açık', metin: 'Alt çene temporomandibular eklem (TME) çevresinde döner; büyük açıklıkta kondil öne de kayar.' }); }); },
    kapan: (cb) => { const s = simdi(), h = durumAci('mip'); git((u) => [s[0] + (h - s[0]) * ez(u), s[1] * (1 - ez(u)), s[2] * (1 - ez(u))], 1.1, () => temasGoster('mip', cb)); },
    sag: (cb) => { const s = simdi(), h = durumAci('sag'), m = durumAci('mip'); git((u) => { const e = ez(u); return [u < 0.35 ? s[0] + (m + 1.2 - s[0]) * ez(u / 0.35) : (m + 1.2) + (h - m - 1.2) * ez((u - 0.35) / 0.65), -1 * ez(Math.max(0, (u - 0.25) / 0.75)), s[2] * (1 - e)]; }, 1.4, () => temasGoster('sag', cb)); },
    sol: (cb) => { const s = simdi(), h = durumAci('sol'), m = durumAci('mip'); git((u) => { const e = ez(u); return [u < 0.35 ? s[0] + (m + 1.2 - s[0]) * ez(u / 0.35) : (m + 1.2) + (h - m - 1.2) * ez((u - 0.35) / 0.65), 1 * ez(Math.max(0, (u - 0.25) / 0.75)), s[2] * (1 - e)]; }, 1.4, () => temasGoster('sol', cb)); },
    ileri: (cb) => { const s = simdi(), h = durumAci('ileri'), m = durumAci('mip'); git((u) => { return [u < 0.3 ? s[0] + (m + 1 - s[0]) * ez(u / 0.3) : (m + 1) + (h - m - 1) * ez((u - 0.3) / 0.7), s[1] * (1 - ez(u)), ez(Math.max(0, (u - 0.2) / 0.8))]; }, 1.3, () => temasGoster('ileri', cb)); },
    /* çiğneme: önden bakışta gözyaşı damlası döngüsü (açıl → çalışan tarafa → kapan → merkeze kay) */
    cigne: (cb, taraf) => { const t = taraf === 'sol' ? 1 : -1, m = durumAci('mip'); if (cb) cb({ baslik: 'Çiğneme döngüsü', metin: 'Önden bakışta damla biçimli yol: ağız açılır, alt çene çalışan tarafa (' + (t < 0 ? 'sağ' : 'sol') + ') kayar, lokma ezilerek kapanır ve dişler merkeze doğru kayarak buluşur. Döngü saniyede yaklaşık bir kez tekrarlanır.' }); git((u) => { const a = u < 0.4 ? m + 16 * Math.sin(u / 0.4 * Math.PI / 2) : m + 16 * Math.cos((u - 0.4) / 0.6 * Math.PI / 2) ** 1.4; const y = t * (u < 0.4 ? 0.25 * u / 0.4 : u < 0.75 ? 0.25 + 0.75 * (u - 0.4) / 0.35 : 1 - (u - 0.75) / 0.25); return [a, y * 0.9, 0]; }, 1.15, null, true); }
  };
  pozla(24, 0, 0);
  /* başlangıç: kamera hafif yakına süzülür */
  if (!RM) { const q0 = new THREE.Vector3(-70, okl + 50, 260), q1 = S.camera.position.clone(); S.camera.position.copy(q0); K.tween(S, 1400, (e) => S.camera.position.lerpVectors(q0, q1, e)); }
  return {
    hareket: (k, cb, taraf) => { if (HAREKET[k]) HAREKET[k](cb, taraf); },
    dur: () => { if (anim && anim.dongu) anim = null; },
    gorus: (k) => { const T = { on: [0, okl + 6, 200], sag: [-190, okl + 6, 40], sol: [190, okl + 6, 40], ust: [0, okl + 200, 40] }[k]; if (!T) return; const p0c = S.camera.position.clone(), p1 = new THREE.Vector3(T[0], T[1], T[2]); K.tween(S, 700, (e) => S.camera.position.lerpVectors(p0c, p1, e)); },
    katman: (k, on) => { if (k === 'diseti') A.diseti.forEach((m) => { m.visible = on; }); if (k === 'kemik') A.kemik.forEach((m) => { m.visible = on; }); },
    durum: () => durum, onbel: ONBEL,
    yok: S.yok
  };
}

/* ======================= ÇÜRÜK VE PULPİTİS FİLMİ ======================= */
const EVRE = [
  { k: 'saglam', ad: 'Sağlam diş', alt: 'Alt birinci büyük azı, yanaktan bakılan yarısı kesilmiş: dışta mine, altında dentin, ortada pulpa (sinir ve damarlar).' },
  { k: 'plak', ad: 'Plak', alt: 'Fırçalanmayan fissürlerde bakteriler yapışkan bir biyofilm, yani dental plak oluşturur.' },
  { k: 'asit', ad: 'Asit atağı', alt: 'Şeker gelince plaktaki bakteriler (özellikle Streptococcus mutans) asit üretir; pH 5,5\'in altına inince mine çözünmeye başlar.' },
  { k: 'beyaz', ad: 'Beyaz nokta', alt: 'Tekrarlayan ataklarla mine yüzeyinin altı mineral kaybeder: tebeşir beyazı lezyon. Bu evre flor ve hijyenle geri döndürülebilir.' },
  { k: 'kavite', ad: 'Kavite', alt: 'Yüzey çöker ve kavite oluşur; artık restorasyon gerekir. Çürük fissür boyunca koni biçiminde iner.' },
  { k: 'dentin', ad: 'Dentin çürüğü', alt: 'Mine-dentin sınırına ulaşan çürük yumuşak dentinde yanlara yayılır ve pulpaya doğru ikinci bir koni yapar. Tübüller uyaranı taşır: hassasiyet başlar.' },
  { k: 'rev', ad: 'Reversibl pulpitis', alt: 'Pulpa uyarılır; soğuk ağrısı uyaran kalkınca geçer. Çürük temizlenip dolgu yapılırsa pulpa iyileşir.' },
  { k: 'irr', ad: 'İrreversibl pulpitis', alt: 'Bakteriler pulpaya ulaşır. Ağrı uzar, gece başlar; kapalı odada şişen pulpa damarları sıkışır. Tedavi: kanal tedavisi.' },
  { k: 'nekroz', ad: 'Nekroz ve apikal lezyon', alt: 'Pulpa ölür; enfeksiyon kök uçlarından kemiğe geçer ve apikal periodontit (koyu alan) gelişir. Diş soğuğa yanıt vermez, perküsyona ağrır.' },
  { k: 'tedavi', ad: 'Kanal tedavisi', alt: 'Çürük temizlenir, pulpa çıkarılır, kanallar şekillendirilip dezenfekte edilir ve gütaperkayla doldurulur; kavite restore edilir. Kemikteki lezyon aylar içinde iyileşir.' }
];
function curukFilm(el, o = {}) {
  const VX = window.DNVOX, RENK_F = Object.assign({}, VX.RENK, { 8: [0.99, 0.99, 0.97], 9: [0.86, 0.12, 0.2], 10: [0.47, 0.4, 0.36] });
  const K = C(), S = K.sahneKur(el, { env: 0.75, fov: 30, aoR: 1.2 });
  const parca = window.AXDENTIS_AGIZ.parca.find((p) => p.fdi === 36);
  const D = VX.disKur(parca, { curuk: 'yok', kron: 7.2 });
  const N = D.mat.length, mat0 = D.mat.slice(), cx = (D.mn[0] + D.mx[0]) / 2, cz = (D.mn[2] + D.mx[2]) / 2, top = D.top;
  const merkez = (i) => [D.o[0] + (i % D.nx + 0.5) * D.h, D.o[1] + (Math.floor(i / D.nx) % D.ny + 0.5) * D.h, D.o[2] + (Math.floor(i / (D.nx * D.ny)) + 0.5) * D.h];
  const PQ = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const q = merkez(i); PQ[i * 3] = q[0]; PQ[i * 3 + 1] = q[1]; PQ[i * 3 + 2] = q[2]; }
  const kesik = new Float32Array(N); for (let i = 0; i < N; i++) kesik[i] = PQ[i * 3] > cx + 0.15 ? 0 : D.dens[i];
  const grup = new THREE.Group(); S.scene.add(grup);
  const mal = K.doku(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15, side: THREE.DoubleSide }), { bump: 0.015, freq: 4, vary: 0.03, kenar: 0.5 });
  let mesh = null;
  const kur = (mt, dn) => {
    const Y = VX.yuzey({ nx: D.nx, ny: D.ny, nz: D.nz, h: D.h, o: D.o, mat: mt, dens: dn }, { renk: RENK_F });
    for (let i = 0; i < Y.C.length; i++) Y.C[i] = K.lin(Y.C[i]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Y.P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Y.C, 3)); g.setIndex(new THREE.BufferAttribute(Y.I, 1)); g.computeVertexNormals(); g.computeBoundingBox();
    if (mesh) { mesh.geometry.dispose(); mesh.geometry = g; } else { mesh = new THREE.Mesh(g, mal); mesh.castShadow = mesh.receiveShadow = true; grup.add(mesh); }
    return g;
  };
  /* elipsoit bölge testi */
  const elips = (i, a) => { const x = PQ[i * 3], y = PQ[i * 3 + 1], z = PQ[i * 3 + 2]; return ((x - a[0]) / a[3]) ** 2 + ((y - a[1]) / a[4]) ** 2 + ((z - a[2]) / a[5]) ** 2 < 1; };
  const pulpaMerkez = (() => { let sx = 0, sy = 0, sz = 0, n = 0; for (let i = 0; i < N; i++) if (mat0[i] === 3 && PQ[i * 3 + 1] > D.cej - 1.5) { sx += PQ[i * 3]; sy += PQ[i * 3 + 1]; sz += PQ[i * 3 + 2]; n++; } return new THREE.Vector3(sx / n, sy / n, sz / n); })();
  /* evre parametresi (0..1) ile malzeme haritası */
  const durumYap = (k, t) => {
    const mt = mat0.slice(), dn = kesik.slice(), seviye = EVRE.findIndex((e) => e.k === k);
    const cur = (lv) => seviye >= EVRE.findIndex((e) => e.k === lv);
    for (let i = 0; i < N; i++) {
      if (!D.orij[i]) continue; const m = mat0[i];
      if (cur('beyaz') && m === 1) { const s = seviye === 3 ? t : 1; if (elips(i, [cx, top - 0.3, cz, 1.0 + 0.9 * s, 0.6 + 0.9 * s, 1.4 + 1.2 * s])) mt[i] = 8; }
      if (cur('kavite') && (m === 1)) { const s = seviye === 4 ? t : 1; if (elips(i, [cx, top - 0.2, cz, 0.5 + 1.0 * s, 0.4 + 1.6 * s, 0.9 + 1.0 * s])) mt[i] = 4; if (elips(i, [cx, top + 0.1, cz, 0.2 + 0.7 * s, 0.2 + 0.7 * s, 0.4 + 0.8 * s])) dn[i] = 0; }
      if (cur('dentin') && m === 2) { const s = seviye === 5 ? t : 1, derin = cur('irr') ? 1.25 : 0.4 + 0.5 * s; if ((elips(i, [cx, top - 1.9, cz, 1.0 + 1.4 * s, 0.4 + 0.8 * s, 1.2 + 1.3 * s]) || elips(i, [cx, top - 2.2, cz, 0.6 + 0.8 * s, 0.6 + 2.6 * derin, 0.8 + 0.8 * s])) && (cur('irr') || D.pd[i] * D.h > 0.7)) mt[i] = 4; }
      if (m === 3) { if (cur('nekroz')) mt[i] = 10; else if (cur('rev')) mt[i] = 9; }
      if (k === 'tedavi') { if (mt[i] === 4 || mt[i] === 8) mt[i] = 6; if (m === 3) mt[i] = PQ[i * 3 + 1] < D.cej - 1.2 ? 7 : 6; if (dn[i] === 0 && kesik[i] > 0 && PQ[i * 3 + 1] > top - 1.6) { dn[i] = kesik[i]; mt[i] = 6; } }
    }
    return [mt, dn];
  };
  /* sahne süsleri: plak noktaları, bakteriler, H+ işaretleri, şeker küpleri, pulpa ışığı, apikal lezyonlar */
  const ust = []; const gp = new THREE.Group(); S.scene.add(gp);
  const g0 = kur(...durumYap('saglam', 1));
  const P = g0.attributes.position, Nn = g0.attributes.normal; for (let i = 0; i < P.count; i += 3) { if (Nn.getY(i) > 0.55 && P.getY(i) > top - 1.8) ust.push(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i))); }
  const plakGeo = new THREE.BufferGeometry().setFromPoints(ust.slice(0, 2400).map((p) => p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.12 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3))));
  const plak = new THREE.Points(plakGeo, new THREE.PointsMaterial({ color: 0xe8d58a, size: 0.32, transparent: true, opacity: 0, depthWrite: false })); gp.add(plak);
  const bak = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.09, 0.28, 4, 8), new THREE.MeshStandardMaterial({ color: 0x6fcf97, roughness: 0.5 }), 90); bak.visible = false; gp.add(bak);
  const bakP = Array.from({ length: 90 }, () => { const b = ust[Math.floor(Math.random() * ust.length)] || new THREE.Vector3(cx, top, cz); return { p: b.clone().add(new THREE.Vector3(0, 0.25, 0)), f: Math.random() * 6.28, r: Math.random() * 3.14 }; });
  const hTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#F7C948'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H⁺', 32, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const hler = Array.from({ length: 26 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hTex, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(0.9); const b = ust[Math.floor(Math.random() * ust.length)] || new THREE.Vector3(cx, top, cz); s.userData = { b: b.clone(), f: Math.random() }; gp.add(s); return s; });
  const seker = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.6, transmission: 0.2 })); m.visible = false; m.userData.x = cx + (i - 1.5) * 1.8; gp.add(m); return m; });
  const pIsik = new THREE.PointLight(0xff2a3a, 0, 14, 1.6); pIsik.position.copy(pulpaMerkez).add(new THREE.Vector3(1.5, 0, 0)); S.scene.add(pIsik);
  const lez = D.kanallar.map((k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshPhysicalMaterial({ color: 0x2a1410, roughness: 0.9, transparent: true, opacity: 0.0, depthWrite: false })); m.position.set(k.apeks[0], k.apeks[1] - 0.6, k.apeks[2]); m.scale.setScalar(0.01); gp.add(m); return m; });
  /* kamera: kesit yüzüne (+x) çapraz bakış, yavaş yörünge */
  const hedef = new THREE.Vector3(cx, (top + D.mn[1]) / 2 - 1, cz);
  S.controls.target.copy(hedef); S.camera.position.set(cx + 50, hedef.y + 10, cz + 30); S.controls.minDistance = 18; S.controls.maxDistance = 120;
  S.lamba.position.set(cx + 160, hedef.y + 220, cz + 200); S.lamba.target.position.copy(hedef);
  let evre = 0, t = 0, sonKur = 0, oto = !RM, saat = 0, yonelim = 0, kullaniciDondurdu = false;
  S.controls.addEventListener('start', () => { kullaniciDondurdu = true; });
  const SURE = 5.5;
  S.kareler.push((dt, ms) => {
    saat += dt; const k = EVRE[evre].k;
    if (t < 1) { t = Math.min(1, t + dt / (RM ? 0.01 : 2.8)); if (ms - sonKur > 220 || t >= 1) { sonKur = ms; kur(...durumYap(k, ez(t))); } }
    if (!kullaniciDondurdu && !RM) { yonelim += dt * 0.12; const r = 60; S.camera.position.set(hedef.x + r * Math.cos(Math.sin(yonelim) * 0.6) * 0.85, hedef.y + 10 + Math.sin(yonelim * 0.7) * 4, hedef.z + r * Math.sin(Math.sin(yonelim) * 0.6)); }
    const plakAcik = ['plak', 'asit', 'beyaz', 'kavite'].includes(k) ? 1 : 0;
    plak.material.opacity += ((plakAcik ? 0.85 : 0) - plak.material.opacity) * Math.min(1, dt * 3);
    bak.visible = plakAcik > 0 || k === 'dentin'; if (bak.visible) { const mt = new THREE.Matrix4(), q = new THREE.Quaternion(); bakP.forEach((b, i) => { b.f += dt * 2; q.setFromEuler(new THREE.Euler(b.r + Math.sin(b.f) * 0.4, b.f * 0.3, 1.2)); mt.compose(b.p.clone().add(new THREE.Vector3(Math.sin(b.f) * 0.08, 0, Math.cos(b.f * 1.3) * 0.08)), q, new THREE.Vector3(1, 1, 1)); bak.setMatrixAt(i, mt); }); bak.instanceMatrix.needsUpdate = true; }
    const asit = k === 'asit' ? 1 : (k === 'beyaz' ? 0.4 : 0);
    hler.forEach((s) => { const u = (saat * 0.5 + s.userData.f) % 1; s.position.copy(s.userData.b).add(new THREE.Vector3(0, 2.2 - u * 2.0, 0)); s.material.opacity = asit * Math.sin(u * Math.PI); });
    seker.forEach((m, i) => { m.visible = k === 'asit' && t < 0.95; if (m.visible) { const u = Math.min(1, t * 1.6 - i * 0.1); m.position.set(m.userData.x, top + 9 - Math.max(0, u) * 8.4, cz); m.rotation.set(saat * 0.8 + i, saat * 0.6, 0); m.scale.setScalar(Math.max(0.01, 1 - Math.max(0, u - 0.8) * 4)); } });
    const nab = 0.5 + 0.5 * Math.sin(saat * (k === 'irr' ? 7 : 4.2));
    pIsik.intensity = k === 'rev' ? 1.2 + nab * 1.2 : k === 'irr' ? 2.6 + nab * 3.2 : 0;
    lez.forEach((m) => { const hedefS = k === 'nekroz' ? 2.4 * ez(t) : k === 'tedavi' ? 0.9 - 0.6 * ez(t) : 0.01; m.scale.setScalar(Math.max(0.01, m.scale.x + (hedefS - m.scale.x) * Math.min(1, dt * 3))); m.material.opacity = m.scale.x > 0.05 ? 0.55 : 0; });
    if (oto && t >= 1 && saat > SURE && evre < EVRE.length - 1) { git(evre + 1); }
  });
  let dinle = null;
  const git = (i) => { evre = Math.max(0, Math.min(EVRE.length - 1, i)); t = 0; saat = 0; if (dinle) dinle(evre, EVRE[evre]); };
  return {
    EVRE, git, evre: () => evre,
    oto: (on) => { oto = on; saat = 0; }, otoMu: () => oto,
    dinle: (f) => { dinle = f; f(evre, EVRE[evre]); },
    ph: () => { const k = EVRE[evre].k; if (k !== 'asit') return 6.8; const x = Math.min(1, saat / SURE); return x < 0.12 ? 6.8 : 6.8 - 2.1 * Math.min(1, (x - 0.12) / 0.15) * Math.exp(-Math.max(0, x - 0.27) * 2.6); },
    yok: S.yok
  };
}

/* ======================= LOKAL ANESTEZİ ======================= */
const TEKNIK = [
  { k: 'ianb', ad: 'Alt alveolar sinir bloğu', dis: [31, 32, 33, 34, 35, 36, 37], d: 'Ramusun iç yüzünde, pterigomandibular rafın lateralinden; karşı taraf premolarlarından gelinir, kemiğe değince 1 mm geri çekilip aspirasyon yapılır. Aynı taraftaki bütün alt dişler, alt dudak ve çene, çoğunlukla dilin ön üçte ikisi uyuşur.' },
  { k: 'bukkal', ad: 'Uzun bukkal blok', dis: [], d: 'Son azının distobukkalinde mukozaya; alt büyük azıların bukkal diş etini uyuşturur. Pulpayı uyuşturmaz: alt molar çekiminde IANB\'ye eklenir.' },
  { k: 'mental', ad: 'Mental / insiziv blok', dis: [31, 32, 33, 34, 35], d: 'Premolarların apeksleri arasındaki mental foramen bölgesine; ön dişler ve premolarlar, alt dudak ve çene derisi.' },
  { k: 'infil', ad: 'Supraperiostal infiltrasyon (21)', dis: [21], d: 'Dişin kök ucu hizasında vestibül mukozasına; üst çenenin ince, gözenekli kortikal kemiğinden yayılır. Tek üst diş için yeterlidir.' },
  { k: 'psa', ad: 'Arka üst alveolar blok', dis: [26, 27], d: 'Maksiller tüberin arkasına, yukarı-içeri-geriye 45°; üst büyük azılar (1. moların meziobukkal kökü bazen hariç). Pterigoid venöz pleksusa yakın: aspirasyon şart.' },
  { k: 'io', ad: 'İnfraorbital blok', dis: [21, 22, 23, 24, 25], d: 'Kanin-premolar vestibülünden infraorbital foramene doğru; üst kesiciler, kanin, çoğunlukla premolarlar ve üst dudak.' },
  { k: 'nazo', ad: 'Nazopalatin blok', dis: [], d: 'İnsiziv papillanın yanına; kanin-kanin arası ön damak mukozası. En ağrılı enjeksiyonlardan: yavaş verilir.' },
  { k: 'palatin', ad: 'Büyük palatin blok', dis: [], d: '2. molar palatinalinde, diş eti kenarından yaklaşık 1 cm yukarıda; kanine kadar arka damak mukozası.' }
];
const GOREV = [
  { is: '36\'ya kanal tedavisi', dogru: ['ianb'] },
  { is: '36 çekimi', dogru: ['ianb', 'bukkal'] },
  { is: '21\'e kompozit dolgu', dogru: ['infil'] },
  { is: '27\'ye dolgu', dogru: ['psa'] },
  { is: '21 çekimi', dogru: ['infil', 'nazo'] },
  { is: '34\'e dolgu', dogru: ['mental'] },
  { is: '26 çekimi', dogru: ['psa', 'palatin'] }
];
function anestezi(el, o = {}) {
  const K = C(), S = K.sahneKur(el, {}), A = K.agiz(), F = K.fantom(A.okl);
  const kafa = new THREE.Group(); kafa.add(A.grup, F.grup); kafa.rotation.x = -0.6; S.scene.add(kafa); A.acik(32); F.acik(32);
  if (A.dil) A.dil.visible = true;
  kafa.updateMatrixWorld(true);
  const okl = A.okl, m = (f) => A.disler[f], c = (f) => disMerkez(m(f)), bb = (f) => m(f).geometry.boundingBox;
  const dis = (f) => { const M = m(f); M.updateMatrixWorld(true); return M; };
  const dunya = (f, v) => dis(f).localToWorld(v.clone());
  const out = (f) => { const q = c(f); return new THREE.Vector3(q.x, 0, (q.z + 18) * 0.6).normalize(); };
  const H = {
    ianb: () => { const q = c(37), b = bb(37); return dunya(37, new THREE.Vector3(q.x - 2, b.max.y + 9, q.z - 13)); },
    bukkal: () => { const q = c(37), b = bb(37), u = out(37); return dunya(37, new THREE.Vector3(q.x + u.x * 7, b.max.y - 5, b.min.z - 1)); },
    mental: () => { const q = c(35), b = bb(35), u = out(35); return dunya(35, new THREE.Vector3(q.x + u.x * 7.5, b.min.y + 5, q.z + u.z * 7.5)); },
    infil: () => { const q = c(21), b = bb(21), u = out(21); return dunya(21, new THREE.Vector3(q.x + u.x * 6, b.max.y - 3, q.z + u.z * 6)); },
    psa: () => { const q = c(27), b = bb(27), u = out(27); return dunya(27, new THREE.Vector3(q.x + u.x * 6, b.max.y - 1, b.min.z - 4)); },
    io: () => { const q = c(23), b = bb(23), u = out(23); return dunya(23, new THREE.Vector3(q.x + u.x * 8, b.max.y + 2, q.z + u.z * 8)); },
    nazo: () => { const a = c(11), b = c(21), y = (bb(21).min.y + bb(21).max.y) / 2; const w = dunya(21, new THREE.Vector3(b.x, y + 1.5, b.z)), w2 = dunya(11, new THREE.Vector3(a.x, y + 1.5, a.z)); return w.add(w2).multiplyScalar(0.5).add(new THREE.Vector3(0, 0, -9).applyQuaternion(kafa.quaternion)); },
    palatin: () => { const q = c(27), b = bb(27), u = out(27); return dunya(27, new THREE.Vector3(q.x - u.x * 9, (b.min.y + b.max.y) / 2 + 3, q.z - u.z * 9)); }
  };
  const ET = etiketKatmani(el, S);
  const hedefMal = new THREE.MeshBasicMaterial({ color: 0xf7c948, transparent: true, opacity: 0.92, depthTest: false });
  const hedefler = TEKNIK.map((t, i) => { const p = H[t.k](); const s = new THREE.Mesh(new THREE.SphereGeometry(1.7, 20, 14), hedefMal.clone()); s.position.copy(p); s.renderOrder = 9; s.userData = { k: t.k, i }; S.scene.add(s); s.userData.et = ET.ekle(t.ad, p, 'kucuk'); return s; });
  S.kareler.push((dt, ms) => { hedefler.forEach((s, i) => { s.scale.setScalar(1 + 0.22 * Math.sin(ms / 260 + i)); }); });
  /* kamera: hekim koltuğu, önden ve biraz yukarıdan açık ağza bakış */
  const tgt = new THREE.Vector3(); [16, 26, 36, 46, 11, 21].forEach((f) => tgt.add(dunya(f, c(f)))); tgt.multiplyScalar(1 / 6);
  S.controls.target.copy(tgt); S.camera.position.copy(tgt).add(new THREE.Vector3(28, 70, 150)); S.controls.minDistance = 40; S.controls.maxDistance = 320; S.lamba.target.position.copy(tgt);
  const enj = K.alet('enjektor'); enj.visible = false; S.scene.add(enj);
  const bulut = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshPhysicalMaterial({ color: 0x5aa7ff, roughness: 0.2, transparent: true, opacity: 0.35, depthWrite: false })); bulut.visible = false; S.scene.add(bulut);
  const kan = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 12), new THREE.MeshBasicMaterial({ color: 0xb4111e, transparent: true, opacity: 0.85 })); kan.visible = false; S.scene.add(kan);
  let parlak = [];
  const uyusmaSifirla = () => { parlak.forEach((M) => { M.material.emissive = new THREE.Color(0); M.material.emissiveIntensity = 0; }); parlak = []; bulut.visible = false; kan.visible = false; };
  S.kareler.push((dt, ms) => { parlak.forEach((M) => { M.material.emissiveIntensity = 0.28 + 0.12 * Math.sin(ms / 300); }); });
  let secCb = null;
  tikla(S, (e) => { const h = K.isin(S, e, hedefler); if (h && secCb) secCb(h.object.userData.k); });
  const yap = (k, bitti) => {
    const t = TEKNIK.find((x) => x.k === k), h = hedefler.find((s) => s.userData.k === k); if (!t || !h) return;
    uyusmaSifirla(); const p = h.position.clone();
    const yon = S.camera.position.clone().sub(p).normalize().add(new THREE.Vector3(0, 0.2, 0)).normalize();
    enj.visible = true; K.yerlestir(enj, p.clone().addScaledVector(yon, 60), yon, new THREE.Vector3(1, 0, 0));
    K.tween(S, 1100, (e) => { enj.position.copy(p.clone().addScaledVector(yon, 60 * (1 - e) - 3 * e)); }, () => {
      /* aspirasyon: PSA ve IANB'de damar yakınlığı vurgusu (kısa kan izi) */
      if (k === 'psa' || k === 'ianb') { kan.visible = true; kan.position.copy(p).addScaledVector(yon, 16); kan.scale.setScalar(0.4); K.tween(S, 500, (e) => kan.scale.setScalar(0.4 + 0.6 * e), () => setTimeout(() => { kan.visible = false; }, 500)); }
      setTimeout(() => {
        bulut.visible = true; bulut.position.copy(p); bulut.scale.setScalar(0.1);
        K.tween(S, 1400, (e) => { bulut.scale.setScalar(0.1 + 6.5 * e); bulut.material.opacity = 0.42 * (1 - e * 0.5); }, () => {
          enj.visible = false;
          parlak = t.dis.map((f) => A.disler[f]).filter(Boolean); parlak.forEach((M) => { M.material.emissive = new THREE.Color(0x4aa3ff); });
          if (bitti) bitti(t);
        });
      }, k === 'psa' || k === 'ianb' ? 1100 : 300);
    });
  };
  if (!RM) { const q1 = S.camera.position.clone(), q0 = q1.clone().add(new THREE.Vector3(120, 80, 160)); S.camera.position.copy(q0); K.tween(S, 1400, (e) => S.camera.position.lerpVectors(q0, q1, e)); }
  return { TEKNIK, GOREV, sec: (cb) => { secCb = cb; }, yap, sifirla: uyusmaSifirla, vurgula: (L) => { hedefler.forEach((s) => { s.material.color.set(L && L.indexOf(s.userData.k) >= 0 ? 0x23895a : 0xf7c948); }); }, yok: () => { ET.temizle(); S.yok(); } };
}

/* ======================= DETARTRAJ ======================= */
function detartraj(el, o = {}) {
  const K = C(), S = K.sahneKur(el, { aoR: 1.6 }), A = K.agiz();
  S.scene.add(A.grup); A.acik(0); A.ust.visible = false; if (A.dil) A.dil.visible = false;
  A.grup.updateMatrixWorld(true);
  const DISLER = [33, 32, 31, 41, 42, 43];
  const hedefM = DISLER.map((f) => A.disler[f]).filter(Boolean);
  const rc = new THREE.Raycaster();
  /* diş taşı: lingual servikal üçte birde düzensiz birikintiler (ışınla dişin yüzeyine oturur) */
  const tasMal = K.doku(new THREE.MeshPhysicalMaterial({ color: 0xc8ad6e, roughness: 0.95, clearcoat: 0.1 }), { bump: 0.5, freq: 3, vary: 0.25 });
  const taslar = [];
  hedefM.forEach((M) => {
    M.updateMatrixWorld(true); const b = M.geometry.boundingBox, cL = disMerkez(M), cW = M.localToWorld(cL.clone());
    const u = new THREE.Vector3(cW.x, 0, (cW.z + 18) * 0.6).normalize();
    for (let j = 0; j < 5; j++) {
      const yan = new THREE.Vector3(-u.z, 0, u.x).multiplyScalar((j - 2) * 1.0 + (Math.random() - 0.5) * 0.6);
      const or = M.localToWorld(new THREE.Vector3(cL.x, b.max.y - 4.2 - Math.random() * 2.2, cL.z)).addScaledVector(u, -12).add(yan); rc.set(or, u.clone());
      const h = rc.intersectObject(M, false)[0]; if (!h) continue;
      const geo = new THREE.IcosahedronGeometry(0.75 + Math.random() * 0.75, 2); const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const s = 0.75 + Math.random() * 0.45; P.setXYZ(i, P.getX(i) * s, P.getY(i) * s * 0.7, P.getZ(i) * s); } geo.computeVertexNormals();
      const t = new THREE.Mesh(geo, tasMal); t.position.copy(h.point).addScaledVector(u, -0.25); t.castShadow = true; t.userData = { hp: 1, fdi: M.userData.fdi, s0: 1 }; S.scene.add(t); taslar.push(t);
    }
  });
  const toplam = taslar.length;
  /* kamera: dilin yerinden, yukarıdan alt kesicilerin lingual yüzüne bakış */
  const cOrt = new THREE.Vector3(); hedefM.forEach((M) => { const q = disMerkez(M); q.y = M.geometry.boundingBox.max.y - 4; cOrt.add(M.localToWorld(q)); }); cOrt.multiplyScalar(1 / hedefM.length);
  S.controls.target.copy(cOrt); S.camera.position.copy(cOrt).add(new THREE.Vector3(0, 70, -38)); S.controls.minDistance = 22; S.controls.maxDistance = 160; S.lamba.position.copy(cOrt).add(new THREE.Vector3(0, 260, -120)); S.lamba.target.position.copy(cOrt);
  const ALET = { kurete: K.alet('kurete'), ultrasonik: K.alet('ultrasonik') }; Object.values(ALET).forEach((g) => { g.visible = false; S.scene.add(g); });
  let arac = 'kurete', aci = 75, su = true, basili = false, son = null, uc = null, travma = 0, sure = 0, kacan = 0;
  /* su spreyi ve talaş parçacıkları */
  const SP = 220, spGeo = new THREE.BufferGeometry(), spPos = new Float32Array(SP * 3), spV = new Float32Array(SP * 3), spT = new Float32Array(SP).fill(9); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const sprey = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: 0xcfe9ff, size: 0.35, transparent: true, opacity: 0.7, depthWrite: false })); S.scene.add(sprey);
  const talas = []; const talasMal = new THREE.MeshStandardMaterial({ color: 0xc8ad6e, roughness: 0.9 });
  const kanlar = []; const kanMal = new THREE.MeshBasicMaterial({ color: 0xb4111e });
  const cb = { durum: null };
  const rapor = () => { const kal = taslar.filter((t) => t.userData.hp > 0).length; if (cb.durum) cb.durum({ temiz: Math.round((1 - kal / Math.max(1, toplam)) * 100), kalan: kal, travma, sure: Math.round(sure), uyari: null }); return kal; };
  const uyar = (m) => { if (cb.durum) cb.durum({ uyari: m }); };
  let sonUyari = 0;
  const etki = (p, dt, hiz) => {
    const ac = arac === 'kurete' ? aci : 90 - aci;   /* ultrasonikte kaydırıcı uç açısıdır: 0-15° ideal */
    let f = 1, msj = null;
    if (arac === 'kurete') { if (aci < 45) { f = 0.15; msj = 'Açı 45°\'nin altında: bıçak taşın üstünden kayıyor, taşı cilalıyorsun (burnish).'; } else if (aci > 90) { f = 0.6; if (Math.random() < dt * 3) { travma++; kanEkle(p); } msj = 'Açı 90°\'nin üstünde: bıçak diş etini kesiyor.'; } else if (aci < 60 || aci > 85) { f = 0.55; msj = 'Etkili açı 70–80°: bıçağı biraz ' + (aci < 70 ? 'aç.' : 'kapat.'); } if (hiz < 2) f *= 0.25; }
    else { if (aci > 30) { f = 0.5; msj = 'Ultrasonik uç dişe paralele yakın (0–15°) tutulmalı; dik uç minede iz bırakır.'; } if (!su) { msj = 'Su spreyi kapalı: uç ısınır, pulpaya ve dokuya zarar verir!'; if (Math.random() < dt) travma += 0.5; } }
    if (msj && performance.now() - sonUyari > 1600) { sonUyari = performance.now(); uyar(msj); }
    const hizKat = arac === 'kurete' ? 0.7 : 1.5;
    taslar.forEach((t) => { if (t.userData.hp <= 0) return; const d = t.position.distanceTo(p); if (d > 1.9) return; t.userData.hp -= dt * hizKat * f * (1.9 - d) * 1.4; const s = Math.max(0, t.userData.hp); t.scale.setScalar(0.35 + 0.65 * s);
      if (Math.random() < dt * 8 * f) talasEkle(t.position); if (t.userData.hp <= 0) { t.visible = false; for (let i = 0; i < 6; i++) talasEkle(t.position); rapor(); } });
  };
  const talasEkle = (p) => { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.18 + Math.random() * 0.15), talasMal); m.position.copy(p); m.userData = { v: new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 6), t: 0 }; S.scene.add(m); talas.push(m); };
  const kanEkle = (p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25 + Math.random() * 0.2, 10, 8), kanMal); m.position.copy(p).add(new THREE.Vector3(0, -1.2, 0)); S.scene.add(m); kanlar.push(m); };
  const hedefObje = hedefM.concat(taslar);
  const nokta = (e) => { const h = K.isin(S, e, hedefObje.filter((x) => x.visible)); return h; };
  S.renderer.domElement.addEventListener('pointermove', (e) => {
    const h = nokta(e); const g = ALET[arac];
    if (!h) { g.visible = false; uc = null; return; }
    const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
    const eks = n.clone().multiplyScalar(arac === 'kurete' ? Math.cos(deg(aci)) * 0.8 + 0.2 : 0.25).add(new THREE.Vector3(0, 1, 0)).normalize();
    g.visible = true; K.yerlestir(g, h.point.clone().addScaledVector(n, 0.15), eks, n.clone().negate().add(new THREE.Vector3(0, 0.5, 0)));
    const hiz = son ? h.point.distanceTo(son) / Math.max(0.016, (e.timeStamp - (uc ? uc.t : e.timeStamp)) / 1000) : 0;
    uc = { p: h.point.clone(), t: e.timeStamp, hiz }; son = h.point.clone();
    if (basili) S.controls.enabled = false;
  });
  S.renderer.domElement.addEventListener('pointerdown', (e) => { const h = nokta(e); if (h) { basili = true; S.controls.enabled = false; } });
  window.addEventListener('pointerup', () => { basili = false; S.controls.enabled = true; });
  S.kareler.push((dt, ms) => {
    const g = ALET[arac];
    if (basili && uc) { sure += dt; etki(uc.p, dt, uc.hiz); if ((sure % 0.4) < dt) rapor(); if (arac === 'ultrasonik') { g.position.x += Math.sin(ms * 0.9) * 0.05; } }
    /* sprey */
    for (let i = 0; i < SP; i++) { spT[i] += dt; if (spT[i] > 0.6 && basili && arac === 'ultrasonik' && su && uc && Math.random() < 0.35) { spT[i] = 0; spPos[i * 3] = uc.p.x; spPos[i * 3 + 1] = uc.p.y + 0.6; spPos[i * 3 + 2] = uc.p.z; spV[i * 3] = (Math.random() - 0.5) * 8; spV[i * 3 + 1] = 2 + Math.random() * 5; spV[i * 3 + 2] = (Math.random() - 0.5) * 8; } if (spT[i] < 0.6) { spPos[i * 3] += spV[i * 3] * dt; spPos[i * 3 + 1] += spV[i * 3 + 1] * dt; spV[i * 3 + 1] -= 18 * dt; spPos[i * 3 + 2] += spV[i * 3 + 2] * dt; } else spPos[i * 3 + 1] = -9999; }
    spGeo.attributes.position.needsUpdate = true;
    for (let i = talas.length - 1; i >= 0; i--) { const m = talas[i]; m.userData.t += dt; m.userData.v.y -= 25 * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 6; if (m.userData.t > 1) { S.scene.remove(m); m.geometry.dispose(); talas.splice(i, 1); } }
  });
  if (!RM) { const q1 = S.camera.position.clone(), q0 = q1.clone().add(new THREE.Vector3(60, 80, 100)); S.camera.position.copy(q0); K.tween(S, 1300, (e) => S.camera.position.lerpVectors(q0, q1, e)); }
  return {
    toplam, rapor,
    ekran: () => { const t = taslar.find((x) => x.userData.hp > 0); if (!t) return null; const v = t.position.clone().project(S.camera), r = S.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; },
    arac: (a) => { arac = a; Object.keys(ALET).forEach((k) => { ALET[k].visible = false; }); aci = a === 'kurete' ? 75 : 10; return aci; },
    aci: (v) => { aci = v; }, su: (v) => { su = v; },
    dinle: (f) => { cb.durum = f; rapor(); },
    sifirla: () => { taslar.forEach((t) => { t.userData.hp = 1; t.visible = true; t.scale.setScalar(1); }); kanlar.forEach((k) => S.scene.remove(k)); kanlar.length = 0; travma = 0; sure = 0; rapor(); },
    oto: () => { /* adımı otomatik göster: uç taşları sırayla gezer */ const L = taslar.filter((t) => t.userData.hp > 0); let i = 0; const g = ALET[arac]; const ad = () => { if (i >= L.length) { rapor(); return; } const t = L[i++]; g.visible = true; K.yerlestir(g, t.position.clone(), new THREE.Vector3(0, 1, 0.3).normalize(), new THREE.Vector3(0, 0, -1)); t.userData.hp = 0; t.visible = false; for (let j = 0; j < 6; j++) talasEkle(t.position); rapor(); setTimeout(ad, RM ? 0 : 240); }; ad(); },
    yok: S.yok
  };
}

window.DNSIN = { okluzyon, curukFilm, anestezi, detartraj, EVRE, TEKNIK, GOREV };
window.dispatchEvent(new Event('dnsin:hazir'));
