// Köyü Koru — koddan üretilen düşük poligonlu 3D modeller
import * as THREE from './vendor/three.module.min.js';

// ---------- Malzeme ve yardımcılar ----------
const matCache = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: o.r ?? 0.9, metalness: o.m ?? 0, emissive: o.e || 0x000000, emissiveIntensity: o.ei ?? 1, side: o.side ?? THREE.FrontSide, transparent: !!o.t, opacity: o.op ?? 1, depthWrite: o.dw ?? true });
    matCache.set(key, m);
  }
  return m;
}
export function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function box(w, h, d, color, o) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o && o.mat ? o.mat : mat(color, o)); m.castShadow = true; m.receiveShadow = true; return m; }
export function cyl(rt, rb, h, color, seg = 8, o) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), o && o.mat ? o.mat : mat(color, o)); m.castShadow = true; m.receiveShadow = true; return m; }
export function sph(r, color, ws = 8, hs = 6, o) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), o && o.mat ? o.mat : mat(color, o)); m.castShadow = true; return m; }
export function cone(r, h, color, seg = 8, o) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), o && o.mat ? o.mat : mat(color, o)); m.castShadow = true; return m; }
export function at(o, x, y, z, rx = 0, ry = 0, rz = 0) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; }
const GOZ = (renk, ei = 2.2) => mat(renk, { e: renk, ei });

// ---------- Köylü bekçi (izleyicinin karakteri) ----------
// Arkadan görülür (kamera köyün arkasında): sırtta renkli yelek/şal, başta kalpak ya da yemeni.
const TEN = ['#d9a57c', '#c98f65', '#e3b690', '#b88058'];
const YELEK = ['#7a2e24', '#2f4f6b', '#5a4a2a', '#3d5a3a', '#6b3d5a', '#8a5a2b', '#3b3f4a', '#7a6a4a'];
const SAL = ['#a23a2c', '#c08a2e', '#2e6b6b', '#6b2e4a', '#d0c4a8', '#4a6b2e'];
export function koylu(seed = 1, kadin = false) {
  const r = rnd(seed * 97 + 13);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const ten = TEN[(r() * TEN.length) | 0], yelek = YELEK[(r() * YELEK.length) | 0];
  // bacaklar
  for (const x of [-0.11, 0.11]) body.add(at(cyl(0.08, 0.07, 0.75, '#2b2724', 6), x, 0.38, 0));
  // gövde: kalın palto + yelek
  const palto = at(cyl(0.24, 0.3, 0.8, kadin ? SAL[(r() * SAL.length) | 0] : '#4a3f35', 8), 0, 1.1, 0); body.add(palto);
  const yelekM = at(cyl(0.255, 0.285, 0.45, yelek, 8), 0, 1.22, 0); body.add(yelekM);
  root.userData.palto = palto; root.userData.yelek = yelekM;
  body.add(at(cyl(0.262, 0.262, 0.08, '#c9a24a', 8), 0, 0.98, 0));            // kuşak
  // kollar (sağ kol fırlatır)
  const kolSag = new THREE.Group(); kolSag.position.set(0.3, 1.42, 0);
  kolSag.add(at(cyl(0.065, 0.06, 0.55, '#4a3f35', 6), 0, -0.25, 0)); kolSag.add(at(sph(0.065, ten, 5, 4), 0, -0.54, 0));
  const kolSol = new THREE.Group(); kolSol.position.set(-0.3, 1.42, 0);
  kolSol.add(at(cyl(0.065, 0.06, 0.55, '#4a3f35', 6), 0, -0.25, 0)); kolSol.add(at(sph(0.065, ten, 5, 4), 0, -0.54, 0));
  body.add(kolSag, kolSol);
  // baş
  const bas = new THREE.Group(); bas.position.y = 1.72; body.add(bas);
  bas.add(sph(0.16, ten, 8, 6));
  if (kadin) {
    const y = sph(0.19, SAL[(r() * SAL.length) | 0], 8, 6); y.scale.set(1, 1.05, 1.05); bas.add(at(y, 0, 0.02, 0.02));   // yemeni
    bas.add(at(cone(0.17, 0.4, y.material.color.getStyle(), 6), 0, -0.2, 0.12, 0.3, 0, 0));                         // sırta sarkan uç
  } else if (r() < 0.6) {
    bas.add(at(cyl(0.15, 0.17, 0.2, r() < 0.5 ? '#2a221c' : '#5a4636', 8), 0, 0.14, 0));                           // kalpak
  } else {
    bas.add(at(cyl(0.17, 0.17, 0.08, '#3a3a3a', 8), 0, 0.1, 0)); bas.add(at(sph(0.15, '#3a3a3a', 8, 4, ), 0, 0.12, 0)); // kasket
  }
  // elde sapan ya da meşale
  const alet = new THREE.Group(); alet.position.set(0, -0.55, 0); kolSag.add(alet);
  if (r() < 0.3) {
    alet.add(at(cyl(0.025, 0.03, 0.7, '#5a3b22', 5), 0, 0.25, 0));
    alet.add(at(cone(0.07, 0.18, '#ffb04a', 6, { e: '#ff8a2a', ei: 2 }), 0, 0.66, 0));
    root.userData.mesale = true;
  } else {
    alet.add(at(cyl(0.02, 0.02, 0.25, '#6b4a2c', 4), 0, 0.12, 0));
    alet.add(at(box(0.16, 0.03, 0.03, '#6b4a2c'), 0, 0.25, 0));
  }
  root.userData = { ...root.userData, body, kolSag, kolSol, bas, faz: r() * 6.28, atis: 0, palto, yelek: yelekM };
  return root;
}

// ---------- Köy ----------
export function ev(seed = 1) {
  const r = rnd(seed * 31 + 5);
  const g = new THREE.Group();
  const w = 3 + r() * 1.4, d = 2.6 + r() * 1, h = 1.9 + r() * 0.5;
  const tas = r() < 0.5;
  g.add(at(box(w, h, d, tas ? '#8a8172' : '#6b4f36'), 0, h / 2, 0));
  if (!tas) for (let i = 0; i < 4; i++) g.add(at(box(w + 0.04, 0.06, d + 0.04, '#4e3826'), 0, 0.35 + i * h / 4, 0));
  // çatı: iki eğimli yüzey + kar
  const cat = new THREE.Group(); cat.position.y = h;
  const rw = d / 2 + 0.35, ang = 0.62;
  for (const s of [-1, 1]) {
    const p = box(w + 0.5, 0.14, rw, '#5a3e2a'); p.position.set(0, Math.sin(ang) * rw / 2, s * Math.cos(ang) * rw / 2); p.rotation.x = s * ang; cat.add(p);
    const k = box(w + 0.56, 0.1, rw, '#e9eef5'); k.position.set(0, Math.sin(ang) * rw / 2 + 0.11, s * Math.cos(ang) * rw / 2); k.rotation.x = s * ang; cat.add(k);
  }
  g.add(cat);
  // baca + duman çıkış noktası
  g.add(at(box(0.4, 0.9, 0.4, '#6e665a'), w * 0.25, h + 0.75, -d * 0.15));
  g.userData.baca = new THREE.Vector3(w * 0.25, h + 1.3, -d * 0.15);
  // pencereler: her eve özel malzeme (ev sönünce kararır)
  const pm = new THREE.MeshStandardMaterial({ color: '#ffcc73', emissive: '#ffb347', emissiveIntensity: 1.6, flatShading: true });
  for (const x of [-w * 0.25, w * 0.25]) {
    g.add(at(box(0.55, 0.6, 0.05, null, { mat: pm }), x, h * 0.55, -d / 2 - 0.03));
    g.add(at(box(0.62, 0.07, 0.07, '#3a2a1c'), x, h * 0.55, -d / 2 - 0.05));
    g.add(at(box(0.07, 0.62, 0.07, '#3a2a1c'), x, h * 0.55, -d / 2 - 0.05));
  }
  g.add(at(box(0.55, 0.6, 0.05, null, { mat: pm }), 0, h * 0.55, d / 2 + 0.03));
  g.userData.pencere = pm;
  return g;
}

// Çit bölümü: sivri kütükler. Hasar görünce kütükler eğilir, düşer.
export function citBolum(genislik = 5, seed = 1) {
  const r = rnd(seed * 17 + 3);
  const g = new THREE.Group(); const kutukler = [];
  const n = Math.round(genislik / 0.36);
  for (let i = 0; i < n; i++) {
    const x = -genislik / 2 + (i + 0.5) * genislik / n;
    const boy = 1.45 + r() * 0.3, k = new THREE.Group();
    k.add(at(cyl(0.16, 0.18, boy, i % 2 ? '#6b4e33' : '#5e432b', 6), 0, boy / 2, 0));
    k.add(at(cone(0.16, 0.38, '#6b4e33', 6), 0, boy + 0.19, 0));
    k.add(at(cone(0.165, 0.14, '#eef2f7', 6), 0, boy + 0.3, 0));               // tepede kar
    k.position.set(x, 0, (r() - 0.5) * 0.06);
    k.userData = { x, egim: (r() - 0.5) * 0.06, sira: r() };
    k.rotation.z = k.userData.egim;
    g.add(k); kutukler.push(k);
  }
  // yatay kuşaklar
  for (const y of [0.45, 1.2]) g.add(at(box(genislik, 0.12, 0.12, '#4a3524'), 0, y, -0.2));
  // arkada yürüme yolu (bekçiler üstünde durur)
  g.add(at(box(genislik, 0.14, 1.2, '#5a4430'), 0, 1.3, 0.85));
  for (let x = -genislik / 2 + 0.3; x < genislik / 2; x += 1.2) g.add(at(cyl(0.08, 0.08, 1.3, '#4a3524', 5), x, 0.65, 1.35));
  // demir kazıklar (demirci gelince görünür)
  const kazik = new THREE.Group(); kazik.visible = false;
  for (let i = 0; i < n; i += 2) kazik.add(at(cone(0.06, 0.9, '#7d848a', 4, { m: 0.8, r: 0.35 }), -genislik / 2 + (i + 0.5) * genislik / n, 0.55, -0.5, -1.1, 0, 0));
  g.add(kazik);
  g.userData = { kutukler, kazik, genislik };
  return g;
}

export function ocak() {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.add(at(sph(0.32, '#6d6a66', 5, 4), Math.cos(a) * 1.05, 0.15, Math.sin(a) * 1.05)); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI; const k = cyl(0.12, 0.14, 1.6, '#4a3020', 6); k.position.set(0, 0.35, 0); k.rotation.set(Math.PI / 2 - 0.35, a, 0); g.add(k); }
  const alevler = [];
  const renkler = ['#ff7a1a', '#ffa23a', '#ffd27a'];
  for (let i = 0; i < 3; i++) {
    const a = cone(0.6 - i * 0.16, 1.6 - i * 0.3, renkler[i], 6, { e: renkler[i], ei: 2.4, t: true, op: 0.9 });
    a.castShadow = false; a.position.y = 0.95 - i * 0.05; g.add(a); alevler.push(a);
  }
  g.userData.alevler = alevler;
  return g;
}

export function cam(boy = 6, seed = 1) {
  const r = rnd(seed * 53 + 11);
  const g = new THREE.Group();
  g.add(at(cyl(0.18 * boy / 6, 0.26 * boy / 6, boy * 0.25, '#3a2a1e', 6), 0, boy * 0.125, 0));
  const yesil = ['#1e3a2e', '#22402f', '#1b3328'][(r() * 3) | 0];
  for (let i = 0; i < 4; i++) {
    const k = 1 - i * 0.22, y = boy * (0.28 + i * 0.18);
    const c = cone(boy * 0.32 * k, boy * 0.34, yesil, 7); c.position.y = y; c.rotation.y = r(); g.add(c);
    const kar = cone(boy * 0.25 * k, boy * 0.14, '#e6edf5', 7); kar.position.y = y + boy * 0.13; kar.rotation.y = c.rotation.y; g.add(kar);
  }
  g.rotation.y = r() * 6.28;
  return g;
}

export function kaya(seed = 1, s = 1) {
  const r = rnd(seed);
  const geo = new THREE.DodecahedronGeometry(s, 0); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.8 + r() * 0.4), p.getY(i) * (0.55 + r() * 0.3), p.getZ(i) * (0.8 + r() * 0.4));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat('#5b5f66')); m.castShadow = true; m.receiveShadow = true;
  const k = new THREE.Mesh(geo, mat('#e9eef5')); k.scale.set(0.92, 0.5, 0.92); k.position.y = s * 0.28; m.add(k);
  return m;
}

export function fener() {
  const g = new THREE.Group();
  g.add(at(cyl(0.03, 0.03, 1.2, '#3a2a1c', 4), 0, 0.6, 0));
  g.add(at(box(0.26, 0.32, 0.26, '#ffcf7a', { e: '#ffb347', ei: 2.2 }), 0, 1.32, 0));
  g.add(at(cone(0.22, 0.16, '#2a2a2a', 4), 0, 1.56, 0, 0, Math.PI / 4, 0));
  return g;
}

// ---------- Canavarlar ----------
// Hepsinin userData'sı: { body, bacak[], kol[], gozler[], boy, faz, tur }
function eklem(parent, x, y, z) { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; }

export function hortlak(seed = 1) {
  const r = rnd(seed * 7 + 1);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const kefen = mat('#aab2c8', { t: true, op: 0.9, e: '#3f5288', ei: 0.75 }), golge = mat('#6f7690', { t: true, op: 0.88, e: '#2a3560', ei: 0.6 });
  const c = cone(0.75, 2.0, null, 9, { mat: kefen }); c.position.y = 1.25; body.add(c);
  // yırtık etek
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const p = cone(0.16, 0.5, null, 4, { mat: golge }); p.position.set(Math.cos(a) * 0.62, 0.2, Math.sin(a) * 0.62); p.rotation.x = Math.PI; body.add(p); }
  const bas = sph(0.42, null, 9, 7, { mat: kefen }); bas.position.y = 2.3; bas.scale.set(1, 1.1, 1); body.add(bas);
  // kapüşon içi karanlık + gözler (kameraya, yani +z'ye bakar)
  const yuz = sph(0.3, '#16181d', 8, 6); yuz.position.set(0, 2.25, 0.2); yuz.scale.set(1, 1.1, 0.6); body.add(yuz);
  const gozler = [];
  for (const x of [-0.11, 0.11]) { const gz = sph(0.06, null, 6, 4, { mat: GOZ('#ffd27a') }); gz.position.set(x, 2.3, 0.4); gz.castShadow = false; body.add(gz); gozler.push(gz); }
  // kollar: sarkık, öne uzanır
  const kol = [];
  for (const x of [-0.55, 0.55]) { const k = eklem(body, x, 1.85, 0.1); k.add(at(cone(0.12, 0.9, null, 5, { mat: kefen }), 0, -0.4, 0, Math.PI, 0, 0)); k.rotation.x = -0.9; kol.push(k); }
  root.userData = { body, bacak: [], kol, gozler, boy: 2.8, faz: r() * 6.28, tur: 'hortlak', suzul: true };
  return root;
}

export function kedi(seed = 1) {
  const r = rnd(seed * 11 + 3);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const kara = '#17161a';
  const govde = sph(0.42, kara, 8, 6); govde.scale.set(0.8, 0.75, 1.45); govde.position.y = 0.62; body.add(govde);
  const bas = sph(0.3, kara, 8, 6); bas.position.set(0, 0.95, 0.62); body.add(bas);
  for (const x of [-0.15, 0.15]) body.add(at(cone(0.1, 0.24, kara, 4), x, 1.22, 0.58));
  const gozler = [];
  for (const x of [-0.11, 0.11]) { const gz = sph(0.06, null, 6, 4, { mat: GOZ('#e8f04a', 2.6) }); gz.position.set(x, 1.0, 0.86); gz.castShadow = false; body.add(gz); gozler.push(gz); }
  const bacak = [];
  for (const [x, z] of [[-0.18, 0.4], [0.18, 0.4], [-0.18, -0.4], [0.18, -0.4]]) { const b = eklem(body, x, 0.55, z); b.add(at(cyl(0.06, 0.05, 0.55, kara, 5), 0, -0.27, 0)); bacak.push(b); }
  const kuyruk = eklem(body, 0, 0.75, -0.6); kuyruk.add(at(cyl(0.05, 0.035, 0.9, kara, 5), 0, 0.42, 0)); kuyruk.rotation.x = -0.6;
  root.userData = { body, bacak, kol: [], gozler, boy: 1.4, faz: r() * 6.28, tur: 'kedi', kuyruk, dort: true };
  return root;
}

function kurk(parent, r, renk, merkez, yaricap, n, boy) {
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, y = (r() - 0.5) * yaricap.y * 1.6;
    const c = cone(0.12 * boy, 0.42 * boy, renk, 4);
    c.position.set(merkez.x + Math.cos(a) * yaricap.x, merkez.y + y, merkez.z + Math.sin(a) * yaricap.z);
    c.rotation.set((r() - 0.5) * 1.2, a, Math.PI / 2 + (r() - 0.5) * 0.8);
    parent.add(c);
  }
}

export function gulyabani(seed = 1) {
  const r = rnd(seed * 13 + 7);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const kil = '#4a3b2c', koyu = '#3a2e22';
  const bacak = [];
  for (const x of [-0.35, 0.35]) { const b = eklem(body, x, 1.15, 0); b.add(at(cyl(0.2, 0.17, 1.15, koyu, 6), 0, -0.55, 0)); b.add(at(box(0.36, 0.14, 0.5, '#2a211a'), 0, -1.12, 0.1)); bacak.push(b); }
  const g = sph(0.9, kil, 8, 6); g.scale.set(1, 1.05, 0.8); g.position.set(0, 2.0, -0.1); body.add(g);
  kurk(body, r, koyu, new THREE.Vector3(0, 2.1, -0.1), { x: 0.85, y: 0.6, z: 0.65 }, 22, 1.4);
  const bas = sph(0.45, kil, 8, 6); bas.position.set(0, 2.85, 0.35); body.add(bas);
  kurk(body, r, koyu, new THREE.Vector3(0, 3.0, 0.3), { x: 0.4, y: 0.3, z: 0.35 }, 10, 0.9);
  // ağız (dişler)
  body.add(at(box(0.36, 0.1, 0.1, '#1a1210'), 0, 2.7, 0.76));
  for (const x of [-0.12, 0, 0.12]) body.add(at(cone(0.035, 0.1, '#e8e2cf', 4), x, 2.67, 0.8, Math.PI, 0, 0));
  const gozler = [];
  for (const x of [-0.16, 0.16]) { const gz = sph(0.075, null, 6, 4, { mat: GOZ('#ff5a3a', 2.6) }); gz.position.set(x, 2.92, 0.74); gz.castShadow = false; body.add(gz); gozler.push(gz); }
  const kol = [];
  for (const x of [-0.95, 0.95]) {
    const k = eklem(body, x, 2.45, 0.1);
    k.add(at(cyl(0.17, 0.14, 1.5, kil, 6), 0, -0.72, 0));
    for (const z of [-0.08, 0, 0.08]) k.add(at(cone(0.04, 0.22, '#d9d0b8', 4), 0, -1.55, z, Math.PI, 0, 0));
    kol.push(k);
  }
  root.userData = { body, bacak, kol, gozler, boy: 3.4, faz: r() * 6.28, tur: 'gulyabani' };
  return root;
}

export function alkarisi(seed = 1) {
  const r = rnd(seed * 19 + 2);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  // Malzemeler bu modele özel (görünmezlik için saydamlık ayarlanır)
  const elbise = new THREE.MeshStandardMaterial({ color: '#6e1a1f', flatShading: true, roughness: 0.9, transparent: true, opacity: 1 });
  const ten = new THREE.MeshStandardMaterial({ color: '#cfc6bd', flatShading: true, roughness: 0.9, transparent: true, opacity: 1 });
  const sac = new THREE.MeshStandardMaterial({ color: '#8e2b1c', flatShading: true, roughness: 0.95, transparent: true, opacity: 1 });
  const etek = cone(1.25, 3.6, null, 10, { mat: elbise }); etek.position.y = 1.8; body.add(etek);
  const gogus = cyl(0.42, 0.55, 1.1, null, 8, { mat: elbise }); gogus.position.y = 3.9; body.add(gogus);
  const bas = sph(0.4, null, 8, 6, { mat: ten }); bas.position.set(0, 4.85, 0.05); bas.scale.set(0.9, 1.15, 0.95); body.add(bas);
  // uzun dağınık saç: baştan yere doğru şeritler
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * 0.15 + (i / 15) * Math.PI * 1.7;   // önü açık
    const s = box(0.14, 2.6 + r() * 0.8, 0.08, null, { mat: sac });
    s.position.set(Math.sin(a) * 0.48, 3.75, -Math.cos(a) * 0.45);
    s.rotation.set(Math.cos(a) * 0.12, a, Math.sin(a) * -0.12);
    body.add(s);
  }
  const ust = sph(0.45, null, 8, 6, { mat: sac }); ust.position.set(0, 5.05, -0.05); ust.scale.set(1, 0.7, 1); body.add(ust);
  const gozler = [];
  for (const x of [-0.14, 0.14]) { const gz = sph(0.07, null, 6, 4, { mat: GOZ('#ff3b2a', 3) }); gz.position.set(x, 4.9, 0.4); gz.castShadow = false; body.add(gz); gozler.push(gz); }
  const kol = [];
  for (const x of [-0.6, 0.6]) {
    const k = eklem(body, x, 4.25, 0.05);
    k.add(at(cyl(0.09, 0.07, 1.9, null, 6, { mat: ten }), 0, -0.92, 0));
    for (const z of [-0.06, 0.06]) k.add(at(cone(0.03, 0.3, '#2a1a14', 4), 0, -1.95, z, Math.PI, 0, 0));
    k.rotation.x = -0.7; kol.push(k);
  }
  root.userData = { body, bacak: [], kol, gozler, boy: 5.3, faz: r() * 6.28, tur: 'alkarisi', suzul: true, saydam: [elbise, ten, sac] };
  return root;
}

export function tepegoz(seed = 1) {
  const r = rnd(seed * 23 + 9);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const ten = '#9d8b74', koyu = '#6e5e4c', deri = '#4a3424';
  const bacak = [];
  for (const x of [-0.75, 0.75]) { const b = eklem(body, x, 2.6, 0); b.add(at(cyl(0.45, 0.38, 2.6, ten, 7), 0, -1.25, 0)); b.add(at(box(0.8, 0.35, 1.1, koyu), 0, -2.5, 0.2)); bacak.push(b); }
  body.add(at(cyl(1.35, 1.2, 1.0, deri, 9), 0, 2.85, 0));                            // post
  const g = sph(1.55, ten, 9, 7); g.scale.set(1, 1.15, 0.85); g.position.y = 4.4; body.add(g);
  body.add(at(cyl(1.4, 1.4, 0.18, deri, 9), 0, 3.2, 0));
  const bas = sph(1.0, ten, 9, 7); bas.position.set(0, 6.25, 0.25); body.add(bas);
  // tek göz: beyaz küre + iris (açılıp kapanır)
  const gozAk = sph(0.42, '#eee6d4', 10, 8); gozAk.position.set(0, 6.45, 1.0); gozAk.castShadow = false; body.add(gozAk);
  const irisMat = new THREE.MeshStandardMaterial({ color: '#c0391b', emissive: '#ff4a1a', emissiveIntensity: 1, flatShading: true });
  const iris = sph(0.2, null, 8, 6, { mat: irisMat }); iris.position.set(0, 6.45, 1.32); iris.castShadow = false; body.add(iris);
  const kapak = sph(0.46, ten, 10, 8); kapak.position.set(0, 6.45, 0.98); kapak.scale.set(1, 1, 1); body.add(kapak);
  body.add(at(box(1.1, 0.16, 0.3, koyu), 0, 6.95, 0.95, 0.2, 0, 0));                  // kaş
  body.add(at(box(0.7, 0.14, 0.2, '#2a1a12'), 0, 5.8, 1.12));                         // ağız
  for (const x of [-0.95, 0.95]) body.add(at(sph(0.2, ten, 6, 4), x, 6.3, 0.1));     // kulak
  const kol = [];
  for (const x of [-1.6, 1.6]) {
    const k = eklem(body, x, 5.2, 0);
    k.add(at(cyl(0.4, 0.32, 2.6, ten, 7), 0, -1.25, 0)); k.add(at(sph(0.4, ten, 6, 4), 0, -2.6, 0));
    kol.push(k);
  }
  // sopa (sağ elde)
  const sopa = new THREE.Group(); sopa.add(at(cyl(0.18, 0.45, 3.4, '#5a3b22', 7), 0, 1.4, 0)); for (let i = 0; i < 5; i++) sopa.add(at(cone(0.08, 0.3, '#7d848a', 4), Math.cos(i) * 0.4, 2.4 + i * 0.15, Math.sin(i) * 0.4, 0, 0, Math.PI / 2));
  sopa.position.set(0, -2.6, 0.2); sopa.rotation.x = 0.9; kol[1].add(sopa);
  root.userData = { body, bacak, kol, gozler: [iris], boy: 7.4, faz: r() * 6.28, tur: 'tepegoz', kapak, irisMat };
  return root;
}

export function karakoncolos(seed = 1) {
  const r = rnd(seed * 29 + 4);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const kil = '#3a3f4d', koyu = '#272b36', boynuz = '#d8ccb0';
  const bacak = [];
  for (const x of [-0.65, 0.65]) { const b = eklem(body, x, 2.0, -0.2); b.add(at(cyl(0.38, 0.28, 2.1, kil, 6), 0, -1.0, 0)); b.add(at(box(0.6, 0.28, 0.9, koyu), 0, -2.0, 0.25)); bacak.push(b); }
  // kambur gövde öne eğik
  const g = sph(1.5, kil, 9, 7); g.scale.set(1.05, 1.1, 0.9); g.position.set(0, 3.5, -0.2); body.add(g);
  kurk(body, r, koyu, new THREE.Vector3(0, 3.6, -0.2), { x: 1.4, y: 1.0, z: 1.1 }, 40, 2.0);
  const bas = sph(0.85, kil, 9, 7); bas.position.set(0, 4.6, 1.1); body.add(bas);
  kurk(body, r, koyu, new THREE.Vector3(0, 4.8, 1.0), { x: 0.75, y: 0.4, z: 0.6 }, 16, 1.3);
  for (const x of [-1, 1]) { const b = cone(0.16, 1.1, boynuz, 5); b.position.set(x * 0.55, 5.35, 0.9); b.rotation.set(-0.3, 0, -x * 0.6); body.add(b); }
  // ağız ve dişler
  body.add(at(box(0.8, 0.18, 0.1, '#3a0f0f'), 0, 4.3, 1.88));
  for (let i = 0; i < 6; i++) body.add(at(cone(0.05, 0.18, '#ede6d2', 4), -0.3 + i * 0.12, 4.25, 1.92, Math.PI, 0, 0));
  const gozler = [];
  for (const x of [-0.3, 0.3]) { const gz = sph(0.13, null, 6, 4, { mat: GOZ('#7ee0ff', 3) }); gz.position.set(x, 4.75, 1.85); gz.castShadow = false; body.add(gz); gozler.push(gz); }
  const kol = [];
  for (const x of [-1.5, 1.5]) {
    const k = eklem(body, x, 4.2, 0.2);
    k.add(at(cyl(0.3, 0.22, 3.2, kil, 6), 0, -1.55, 0));
    kurk(k, r, koyu, new THREE.Vector3(0, -1.2, 0), { x: 0.3, y: 1.0, z: 0.3 }, 8, 0.9);
    for (const z of [-0.14, 0, 0.14]) k.add(at(cone(0.06, 0.55, boynuz, 4), 0, -3.35, z, Math.PI, 0, 0));
    k.rotation.x = -0.35; kol.push(k);
  }
  root.userData = { body, bacak, kol, gozler, boy: 6.0, faz: r() * 6.28, tur: 'karakoncolos' };
  return root;
}

// Yarasa: sürüyle uçar, ocağa dalar (ateşi söndürmeye çalışır)
export function yarasa(seed = 1) {
  const r = rnd(seed * 37 + 5);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const kara = '#1b1820';
  const g = sph(0.26, kara, 7, 5); g.scale.set(0.8, 0.8, 1.1); body.add(g);
  const bas = sph(0.18, kara, 7, 5); bas.position.set(0, 0.12, 0.28); body.add(bas);
  for (const x of [-0.09, 0.09]) body.add(at(cone(0.06, 0.18, kara, 4), x, 0.32, 0.26));
  const gozler = [];
  for (const x of [-0.07, 0.07]) { const gz = sph(0.045, null, 5, 4, { mat: GOZ('#ff4a3a', 3) }); gz.position.set(x, 0.15, 0.44); gz.castShadow = false; body.add(gz); gozler.push(gz); }
  const kanatlar = [];
  for (const s of [-1, 1]) {
    const k = new THREE.Group(); k.position.set(s * 0.15, 0.05, 0);
    const z = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 3), mat('#2b2530', { side: THREE.DoubleSide }));
    z.rotation.set(0, 0, s * Math.PI / 2); z.scale.set(1, 1, 0.12); z.position.x = s * 0.5; z.castShadow = true; k.add(z);
    body.add(k); kanatlar.push(k);
  }
  body.scale.setScalar(1.7);
  root.userData = { body, bacak: [], kol: [], gozler, boy: 1.2, faz: r() * 6.28, tur: 'yarasa', kanatlar };
  return root;
}

// ---------- Yardımcı birlikler ----------
export function kopek(seed = 1) {
  const r = rnd(seed * 41 + 2);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const krem = '#c9a878', maske = '#2a221c';
  const g = sph(0.5, krem, 8, 6); g.scale.set(0.75, 0.75, 1.5); g.position.y = 0.85; body.add(g);
  const bas = sph(0.32, krem, 8, 6); bas.position.set(0, 1.2, 0.75); body.add(bas);
  const burun = box(0.26, 0.24, 0.34, maske); burun.position.set(0, 1.12, 1.02); body.add(burun);
  for (const x of [-0.24, 0.24]) body.add(at(box(0.08, 0.26, 0.16, maske), x, 1.18, 0.7));
  body.add(at(cyl(0.34, 0.34, 0.12, '#7a2e24', 8), 0, 1.02, 0.55, Math.PI / 2 - 0.4, 0, 0));   // tasma
  const bacak = [];
  for (const [x, z] of [[-0.22, 0.5], [0.22, 0.5], [-0.22, -0.5], [0.22, -0.5]]) { const b = eklem(body, x, 0.75, z); b.add(at(cyl(0.08, 0.07, 0.75, krem, 5), 0, -0.37, 0)); bacak.push(b); }
  const kuyruk = eklem(body, 0, 1.0, -0.75); kuyruk.add(at(cyl(0.07, 0.04, 0.6, krem, 5), 0, 0.28, 0)); kuyruk.rotation.x = -0.9;
  root.userData = { body, bacak, kol: [], gozler: [], boy: 1.5, faz: r() * 6.28, tur: 'kopek', kuyruk, dort: true };
  return root;
}

export function pehlivan(seed = 1) {
  const r = rnd(seed * 43 + 6);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const ten = '#b5794e';
  const yagli = mat(ten, { r: 0.35, m: 0.1 });
  const bacak = [];
  for (const x of [-0.24, 0.24]) { const b = eklem(body, x, 1.1, 0); b.add(at(cyl(0.2, 0.16, 0.6, '#2a1d14', 7), 0, -0.25, 0)); b.add(at(cyl(0.14, 0.12, 0.6, null, 6, { mat: yagli }), 0, -0.8, 0)); bacak.push(b); }
  body.add(at(cyl(0.48, 0.42, 0.5, '#2a1d14', 8), 0, 1.25, 0));                         // kispet
  const g = sph(0.62, null, 8, 6, { mat: yagli }); g.scale.set(1.15, 1, 0.8); g.position.y = 1.95; body.add(g);
  const bas = sph(0.28, null, 8, 6, { mat: yagli }); bas.position.set(0, 2.75, 0.05); body.add(bas);
  body.add(at(box(0.3, 0.06, 0.06, '#1a1210'), 0, 2.66, 0.3));                          // pala bıyık
  const kol = [];
  for (const x of [-0.75, 0.75]) { const k = eklem(body, x, 2.25, 0); k.add(at(cyl(0.17, 0.13, 1.0, null, 6, { mat: yagli }), 0, -0.48, 0)); kol.push(k); }
  root.userData = { body, bacak, kol, gozler: [], boy: 2.9, faz: r() * 6.28, tur: 'pehlivan' };
  return root;
}
