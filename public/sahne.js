// Köyü Koru — 3D sahne (Three.js)
// Kamera köyün arkasında, yarı kuşbakışı. Orman ekranın üstünde, çit y≈965, köy ve ocak yorum alanının altında.
import * as THREE from './vendor/three.module.min.js';
import * as M from './modeller.js';

const W = 1080, H = 1920;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = M.rnd;

// Kamera: hesapla ölçüldü (çit y≈965, savunucu başı y≈910, orman çıkışı z=-40 → y≈450)
export const KAMERA = { pos: [0, 20, 34], bak: [0, 0, -4.5], fov: 45 };
export const CIT_Z = 0, DOGMA_Z = -34, YOL_X = [-5, 0, 5];   // z=-34 → ekranda y≈507 (HUD'un altında)

function yumusakTex(renk, ic = 2) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, ic, 32, 32, 31); gr.addColorStop(0, renk); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = {
  duman: yumusakTex('rgba(200,205,215,1)'), kara: yumusakTex('rgba(30,26,34,1)'),
  ates: yumusakTex('rgba(255,160,60,1)'), kivilcim: yumusakTex('rgba(255,230,160,1)'),
  kar: yumusakTex('rgba(255,255,255,1)', 6), tuz: yumusakTex('rgba(245,248,255,1)', 4),
  isik: yumusakTex('rgba(255,236,190,1)', 1), ay: yumusakTex('rgba(220,232,255,1)', 18), mavi: yumusakTex('rgba(150,200,255,1)'),
};

// Mermiler: ortak geometri ve malzeme (her atışta yeni geometri üretilmez → bellek birikmez)
const MERMI = (() => {
  const sap = new THREE.CylinderGeometry(0.035, 0.035, 1.1, 5); sap.rotateX(Math.PI / 2);
  const uc = new THREE.ConeGeometry(0.11, 0.34, 6); uc.rotateX(Math.PI / 2); uc.translate(0, 0, 0.7);
  const iz = new THREE.ConeGeometry(0.13, 2.0, 8, 1, true); iz.rotateX(-Math.PI / 2); iz.translate(0, 0, -1.4);
  const top = new THREE.SphereGeometry(0.32, 8, 6);
  const sapMat = new THREE.MeshBasicMaterial({ color: '#4a3020' });
  const tur = (ucRenk, izRenk, isik, olcek) => ({
    uc: new THREE.MeshBasicMaterial({ color: ucRenk, fog: false }),
    iz: new THREE.MeshBasicMaterial({ color: izRenk, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    isik: new THREE.SpriteMaterial({ map: TEX.ates, color: izRenk, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    isikBoy: isik, olcek,
  });
  return {
    sap, uc, iz, top, sapMat,
    bekci: tur('#ffd08a', '#ff9a40', 1.1, 1.0),
    yorum: tur('#fff6d8', '#ffd060', 1.9, 1.45),
    ok: tur('#ffc070', '#ff8a30', 1.5, 1.9),
    muhtar: tur('#fff4b0', '#ffd040', 1.7, 1.7),
    begeni: tur('#ffd890', '#ff6a20', 1.2, 1.15),
    tas: tur('#ffe2b0', '#ffb050', 1.0, 0.9),
    mizrak: tur('#e8f2ff', '#8fc8ff', 1.4, 1.5),
    dev: tur('#ffd070', '#ff4a20', 2.0, 2.2),
    kartopu: { top: new THREE.MeshStandardMaterial({ color: '#eef4ff', roughness: 0.8, flatShading: true }) },
  };
})();
function dispose(o) { o.traverse(x => { if (x.geometry && !x.geometry.userData.ortak) x.geometry.dispose(); }); }
for (const g of [MERMI.sap, MERMI.uc, MERMI.iz, MERMI.top]) g.userData.ortak = true;

function gokyuzu() {
  const u = { ust: { value: new THREE.Color('#05080f') }, ufuk: { value: new THREE.Color('#1b2640') }, alt: { value: new THREE.Color('#0d1220') } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 ust; uniform vec3 ufuk; uniform vec3 alt; varying vec3 vp;
      void main(){ float h = vp.y; vec3 c = h > 0.0 ? mix(ufuk, ust, pow(clamp(h*2.2,0.0,1.0),0.6)) : mix(ufuk, alt, clamp(-h*5.0,0.0,1.0)); gl_FragColor = vec4(c,1.0); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 12), m); s.userData.u = u; return s;
}

function karZemin() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); const r = rnd(5);
  g.fillStyle = '#dfe6ef'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 5000; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(190,202,220,.35)' : v < 0.8 ? 'rgba(255,255,255,.5)' : 'rgba(160,175,198,.25)'; const s = 2 + r() * 10; g.fillRect(r() * 1024, r() * 1024, s, s * 0.6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8); t.anisotropy = 8; return t;
}

export class Sahne {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.setSize(W, H, false);
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const S = this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(KAMERA.fov, W / H, 0.5, 1500);
    this.camHedef = { pos: new THREE.Vector3(...KAMERA.pos), bak: new THREE.Vector3(...KAMERA.bak), fov: KAMERA.fov };
    this.cam.position.copy(this.camHedef.pos); this.camBak = this.camHedef.bak.clone(); this.cam.lookAt(this.camBak);
    this.sky = gokyuzu(); S.add(this.sky);
    S.fog = new THREE.FogExp2('#1b2640', 0.0105);
    this.hemi = new THREE.HemisphereLight('#4a5f8f', '#121726', 0.9); S.add(this.hemi);
    const ay = this.ay = new THREE.DirectionalLight('#a9bfe8', 1.15);
    ay.position.set(-30, 45, -10); ay.castShadow = true; ay.shadow.mapSize.set(2048, 2048); ay.shadow.bias = -0.0005; ay.shadow.normalBias = 0.03;
    Object.assign(ay.shadow.camera, { left: -32, right: 32, top: 40, bottom: -40, near: 1, far: 140 });
    S.add(ay); S.add(ay.target); ay.target.position.set(0, 0, -14);
    // ocak ateşi ışığı (beğeni ile büyür)
    this.ocakIsik = new THREE.PointLight('#ff9a48', 120, 34, 1.6); this.ocakIsik.position.set(0, 3.2, 7); S.add(this.ocakIsik);
    // çit önünü aydınlatan ateş yansıması (ateş harlıysa canavar yolu görünür)
    this.citIsik = new THREE.PointLight('#ffa860', 60, 26, 1.4); this.citIsik.position.set(0, 4.5, 2.2); S.add(this.citIsik);
    this.t = 0; this.fx = []; this.mermiler = []; this.canavar = new Map(); this.birim = new Map(); this.sarsinti = 0;
    this.ates = 0.55; this.safak = 0; this.tipi = 0; this.feneroran = 0;
    this.dunyaKur();
    this.koyKur();
    this.citKur();
    this.bekciKur();
    this.karKur();
    this.statikBirlestir();
    this.gozlerKur();
  }

  // Hareket etmeyen nesneleri (ağaç, kaya, ev, kule, yan çitler) malzemeye göre tek parçada birleştir:
  // görüntü aynı kalır, çizim çağrısı yüzlerden onlara iner (yayın bilgisayarı rahatlar).
  statikBirlestir() {
    this.scene.updateMatrixWorld(true);
    const gruplar = new Map(), sil = [];
    const gez = (o) => { if (o.userData.hareketli) return; if (o.isMesh) sil.push(o); for (const c of o.children) gez(c); };
    for (const o of this.scene.children) if (o.userData.statik) gez(o);
    for (const o of sil) {
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
      let e = gruplar.get(o.material); if (!e) { e = { parca: [], golge: false }; gruplar.set(o.material, e); }
      e.parca.push(g); e.golge = e.golge || o.castShadow;
      o.parent.remove(o);
    }
    for (const [malzeme, e] of gruplar) {
      let n = 0; for (const g of e.parca) n += g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let off = 0;
      for (const g of e.parca) { pos.set(g.attributes.position.array, off * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, off * 3); off += g.attributes.position.count; g.dispose(); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, malzeme); m.castShadow = e.golge; m.receiveShadow = true; this.scene.add(m);
    }
    this.statikSay = { parca: sil.length, birlesik: gruplar.size };
  }

  // ============ DÜNYA ============
  dunyaKur() {
    const S = this.scene;
    const zemin = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: karZemin(), roughness: 0.95, color: '#ffffff' }));
    zemin.rotation.x = -Math.PI / 2; zemin.receiveShadow = true; S.add(zemin);
    // yıldızlar
    const N = 900, pos = new Float32Array(N * 3), r = rnd(3);
    for (let i = 0; i < N; i++) { const a = r() * Math.PI * 2, e = 0.08 + r() * 1.3, R = 800; pos.set([Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R], i * 3); }
    const yg = new THREE.BufferGeometry(); yg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.yildizlar = new THREE.Points(yg, new THREE.PointsMaterial({ color: '#dfe8ff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85, depthWrite: false }));
    S.add(this.yildizlar);
    // ay (ormanın üstünde, sağ arkada) + hale
    const aySp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.ay, fog: false, depthWrite: false, color: '#eef3ff' })); aySp.scale.set(60, 60, 1); aySp.position.set(140, 130, -520); S.add(aySp);
    const hale = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.mavi, fog: false, depthWrite: false, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending })); hale.scale.set(240, 240, 1); hale.position.copy(aySp.position); S.add(hale);
    this.aySp = aySp; this.hale = hale;
    // güneş (şafakta doğar)
    this.gunes = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.isik, fog: false, depthWrite: false, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, color: '#ffd28a' }));
    this.gunes.scale.set(260, 260, 1); this.gunes.position.set(-60, -40, -620); S.add(this.gunes);
    // orman: önde açıklık, arkada sık çam
    const rr = rnd(77);
    const agac = (x, z, boy) => { const a = M.cam(boy, (rr() * 1e6) | 0); a.position.set(x, 0, z); a.userData.statik = true; S.add(a); };
    for (let i = 0; i < 260; i++) {
      const z = -39 - rr() * 70, x = (rr() - 0.5) * (70 + (-z) * 1.2);
      if (z > -47 && Math.abs(x) < 7 && rr() < 0.7) continue;      // yollar ormandan çıkar
      agac(x, z, 6 + rr() * 6);
    }
    for (let i = 0; i < 90; i++) {   // yanlar
      const z = -39 + rr() * 43, s = rr() < 0.5 ? -1 : 1, x = s * (10.5 + rr() * 22 + Math.max(0, -z) * 0.25);
      agac(x, z, 5 + rr() * 5);
    }
    for (let i = 0; i < 26; i++) { const k = M.kaya((rr() * 1e6) | 0, 0.5 + rr() * 1.1); const s = rr() < 0.5 ? -1 : 1; k.position.set(s * (8.5 + rr() * 8), 0, -6 - rr() * 36); k.rotation.y = rr() * 6; k.userData.statik = true; S.add(k); }
    // mezarlık yolu (sağ) taşları, değirmen (sol)
    for (let i = 0; i < 6; i++) { const t = M.box(0.5, 0.9 + rr() * 0.4, 0.18, '#6c7078'); t.position.set(10 + (i % 3) * 1.3, 0.45, -8 - Math.floor(i / 3) * 1.6); t.rotation.set(0, (rr() - 0.5) * 0.4, (rr() - 0.5) * 0.25); t.userData.statik = true; S.add(t); }
    const degirmen = new THREE.Group(); degirmen.add(M.at(M.cyl(1.3, 1.6, 4.5, '#77705f', 8), 0, 2.25, 0)); degirmen.add(M.at(M.cone(1.8, 1.8, '#5a3e2a', 8), 0, 5.4, 0));
    const kanat = new THREE.Group(); for (let i = 0; i < 4; i++) { const k = M.box(0.3, 3.4, 0.08, '#6b5a44'); k.position.y = 1.7; const p = new THREE.Group(); p.add(k); p.rotation.z = i * Math.PI / 2; kanat.add(p); }
    kanat.position.set(0, 4.3, 1.75); kanat.userData.hareketli = true; degirmen.add(kanat); degirmen.position.set(-13, 0, -14); degirmen.rotation.y = 0.5; degirmen.userData.statik = true; S.add(degirmen); this.kanat = kanat;
  }

  koyKur() {
    const S = this.scene; this.evler = [];
    const yer = [[-11, 8.2, 0.25], [-6.8, 8.6, 0.1], [6.8, 8.6, -0.1], [11, 8.2, -0.25], [-10, 12.4, 0.2], [-5, 12.8, 0.05], [0.2, 13, 0], [5.2, 12.8, -0.05], [10, 12.4, -0.2], [-7.5, 17, 0.15], [-2.5, 17.4, 0], [2.6, 17.4, 0]];
    yer.forEach(([x, z, ry], i) => { const e = M.ev(i + 1); e.position.set(x, 0, z); e.rotation.y = ry; e.scale.setScalar(0.85); e.userData.statik = true; S.add(e); this.evler.push(e); });
    this.ocak = M.ocak(); this.ocak.position.set(0, 0, 6.2); S.add(this.ocak);
    // fenerler (Fener alayı ile çit boyunca yanar)
    this.fenerler = [];
    for (let i = 0; i < 9; i++) { const f = M.fener(); f.position.set(-7 + i * 1.75, 1.35, 0.35); f.visible = false; S.add(f); this.fenerler.push(f); }
  }

  citKur() {
    const S = this.scene; this.bolumler = [];
    YOL_X.forEach((x, i) => { const b = M.citBolum(5, i + 1); b.position.set(x, 0, CIT_Z); S.add(b); b.userData.hp = 1; this.bolumler.push(b); });
    // yanlarda yıkılmaz çit + gözcü kuleleri
    for (const s of [-1, 1]) {
      for (let k = 0; k < 2; k++) { const b = M.citBolum(5, 9 + k + (s > 0 ? 3 : 0)); b.position.set(s * (10 + k * 5), 0, CIT_Z + k * 0.9); b.rotation.y = -s * 0.18; b.userData.kazik.userData.hareketli = true; b.userData.statik = true; S.add(b); }
      const kule = new THREE.Group();
      for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) kule.add(M.at(M.cyl(0.12, 0.14, 4.2, '#4a3524', 5), dx, 2.1, dz));
      kule.add(M.at(M.box(2.2, 0.18, 2.2, '#5a4430'), 0, 3.6, 0));
      kule.add(M.at(M.cone(1.9, 1.4, '#4a3524', 4), 0, 5.6, 0, 0, Math.PI / 4, 0));
      kule.add(M.at(M.cone(1.95, 0.5, '#e9eef5', 4), 0, 6.15, 0, 0, Math.PI / 4, 0));
      const mes = M.cone(0.14, 0.4, '#ffb04a', 6, { e: '#ff8a2a', ei: 2.5 }); mes.position.set(-s * 1.05, 4.4, -1.05); kule.add(mes);
      const l = new THREE.PointLight('#ff9a48', 35, 14, 1.6); l.position.set(-s * 1.05, 4.6, -1.3); kule.add(l);
      kule.position.set(s * 8.4, 0, CIT_Z + 0.4); kule.userData.statik = true; S.add(kule);
    }
  }

  // Bekçi yuvaları: yürüme yolunda bir sıra + arkada iki sıra. Kameraya sırtları dönük, ormana bakarlar.
  bekciKur() {
    this.slots = [];
    const ekle = (x, y, z, sira) => { const k = M.koylu(this.slots.length + 3, this.slots.length % 3 === 1); k.position.set(x, y, z); k.rotation.y = Math.PI; k.visible = false; this.scene.add(k);
      const ud = k.userData; ud.palto.material = ud.palto.material.clone(); ud.yelek.material = ud.yelek.material.clone(); ud.paltoVars = ud.palto.material.color.getHex(); ud.yelekVars = ud.yelek.material.color.getHex();
      this.slots.push({ obj: k, oyuncu: null, sira, x, y, z }); };
    for (let i = 0; i < 20; i++) ekle(-6.65 + i * 0.7, 1.37, 0.75, 0);
    for (let i = 0; i < 21; i++) ekle(-7.0 + i * 0.7, 0, 2.15, 1);
    for (let i = 0; i < 20; i++) ekle(-6.65 + i * 0.7, 0, 3.45, 2);
    // köyün kendi bekçileri (kuleler)
    this.npc = [-1, 1].map((s, i) => { const k = M.koylu(90 + i); k.position.set(s * 8.4, 3.7, CIT_Z + 0.4); k.rotation.y = Math.PI; this.scene.add(k); return k; });
    // ekranda sıranın düzgün dağılması için: ön sıra önce, ortadan dışa doğru doldurulur
    const merkez = (s) => Math.abs(s.x) + s.sira * 3.2;
    this.dolumSira = this.slots.slice().sort((a, b) => merkez(a) - merkez(b));
  }

  karKur() {
    const N = 2600, pos = new Float32Array(N * 3), r = rnd(9);
    for (let i = 0; i < N; i++) pos.set([(r() - 0.5) * 70, r() * 32, -40 + r() * 54], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.kar = new THREE.Points(g, new THREE.PointsMaterial({ map: TEX.kar, color: '#ffffff', size: 0.32, transparent: true, opacity: 0.9, depthWrite: false }));
    this.scene.add(this.kar); this.karHiz = new Float32Array(N).map(() => 0.6 + r() * 0.8);
  }

  // ============ OYUNCU ATAMA ============
  // list: [{ id, ozel }] → önce ozel (Muhtar/heyet) sonra yenileri; görünür yuvalar dolar
  ata(list) {
    const kabul = new Set(list.slice(0, this.slots.length).map(a => a.id));
    for (const s of this.slots) if (s.oyuncu && !kabul.has(s.oyuncu)) s.oyuncu = null;
    // koltuk sahipleri sabit yerlerine (oradaki kişiyle yer değiştirir)
    const on = this.slots.filter(s => s.sira === 0);
    const yakin = (x) => on.slice().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    const koltukYeri = { muhtar: [yakin(0)], heyet: [yakin(-3.15), yakin(3.15)] };
    let h = 0;
    for (const a of list) {
      if (!a.ozel) continue;
      const hedef = a.ozel === 'muhtar' ? koltukYeri.muhtar[0] : koltukYeri.heyet[h++ % 2];
      if (!hedef || hedef.oyuncu === a.id) continue;
      const eski = this.slots.find(s => s.oyuncu === a.id);
      if (eski) eski.oyuncu = hedef.oyuncu; hedef.oyuncu = a.id;
    }
    const yerlesik = new Set(this.slots.map(s => s.oyuncu).filter(Boolean));
    const ozelYer = new Set([...koltukYeri.muhtar, ...koltukYeri.heyet]);
    for (const a of list) {
      if (!kabul.has(a.id) || yerlesik.has(a.id)) continue;
      const s = this.dolumSira.find(x => !x.oyuncu && !ozelYer.has(x)) || this.dolumSira.find(x => !x.oyuncu);
      if (s) { s.oyuncu = a.id; yerlesik.add(a.id); }
    }
    for (const s of this.slots) s.obj.visible = !!s.oyuncu;
    // seçilen palto rengi
    const renk = new Map(list.filter(a => a.palto).map(a => [a.id, a.palto]));
    for (const s of this.slots) {
      const ud = s.obj.userData, r = s.oyuncu && renk.get(s.oyuncu);
      if (r) { ud.yelek.material.color.set(r); ud.palto.material.color.set(r).multiplyScalar(0.55); }
      else { ud.yelek.material.color.setHex(ud.yelekVars); ud.palto.material.color.setHex(ud.paltoVars); }
    }
  }
  slotOf(id) { return this.slots.find(s => s.oyuncu === id); }
  slotPos(id) { const s = this.slotOf(id); return s ? new THREE.Vector3(s.x, s.y + 1.6, s.z) : null; }
  ekranKonum(id, ust = 2.15) {
    const s = this.slotOf(id); if (!s) return null;
    const v = new THREE.Vector3(s.x, s.y + ust, s.z).project(this.cam);
    return v.z > 1 ? null : { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, sira: s.sira };
  }
  dunyaEkran(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; }
  rastgeleSlotPos() { const ss = this.slots.filter(s => s.oyuncu); const s = ss.length ? ss[(Math.random() * ss.length) | 0] : null; return s ? new THREE.Vector3(s.x, s.y + 1.6, s.z) : this.npcPos(); }
  npcPos(i = (Math.random() * 2) | 0) { const k = this.npc[i]; return new THREE.Vector3(k.position.x, k.position.y + 1.6, k.position.z); }
  atisAnimasyon(id) { const s = this.slotOf(id); if (s) s.obj.userData.atis = 1; }

  // Yakın çekim: oyuncunun bekçisine yaklaş (arkadan, omuz üstü; ormana bakar)
  odakla(id, sure = 3) {
    const s = this.slotOf(id); if (!s) return false;
    this.odak = { p: new THREE.Vector3(s.x, s.y + 1.85, s.z), t: 0, sure }; return true;
  }
  // Boss girişi: kamera canavara yaklaşır
  bossGiris(id, sure = 4) { this.bossOdak = { id, t: 0, sure }; }

  // ============ CANAVAR / BİRİM SENKRONU ============
  canavarSenk(list) {
    const gor = new Set();
    for (const c of list) {
      gor.add(c.id);
      let o = this.canavar.get(c.id);
      if (!o) {
        const yap = { hortlak: M.hortlak, kedi: M.kedi, gulyabani: M.gulyabani, yarasa: M.yarasa, alkarisi: M.alkarisi, tepegoz: M.tepegoz, karakoncolos: M.karakoncolos }[c.tur];
        if (!yap) continue;
        const m = yap(c.seed || 1); m.position.set(c.x, c.y || 0, c.z); this.scene.add(m);
        this.gozIsik = this.gozIsik || {};
        for (const g of m.userData.gozler) {
          const renk = g.material.color.getHex();
          const mt = this.gozIsik[renk] = this.gozIsik[renk] || new THREE.SpriteMaterial({ map: TEX.kivilcim, color: renk, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
          const sp = new THREE.Sprite(mt); const r = g.geometry.parameters.radius || 0.06; sp.scale.setScalar(r * (c.boss ? 9 : 11)); g.add(sp);
        }
        o = { m, x: c.x, z: c.z, olum: 0, vur: 0 }; this.canavar.set(c.id, o);
        if (c.boss) this.duman(new THREE.Vector3(c.x, 1, c.z), 14, 5, 0x2a2638);
      }
      o.hedef = c; o.x = c.x; o.z = c.z;
    }
    for (const [id, o] of this.canavar) if (!gor.has(id) && !o.olum) { o.olum = 0.0001; this.olumEfekt(o); }
  }
  birimSenk(list) {
    const gor = new Set();
    for (const b of list) {
      gor.add(b.id);
      let o = this.birim.get(b.id);
      if (!o) { const m = b.tur === 'kopek' ? M.kopek(b.seed) : M.pehlivan(b.seed); m.position.set(b.x, 0, b.z); this.scene.add(m); o = { m }; this.birim.set(b.id, o); this.toz(new THREE.Vector3(b.x, 0.3, b.z), 8); }
      o.hedef = b;
    }
    for (const [id, o] of this.birim) if (!gor.has(id)) { this.duman(o.m.position.clone().setY(1), 6, 2); this.scene.remove(o.m); dispose(o.m); this.birim.delete(id); }
  }
  canavarEkran(id) {
    const o = this.canavar.get(id); if (!o || o.olum) return null;
    const v = new THREE.Vector3(); o.m.getWorldPosition(v); v.y += (o.m.userData.boy || 2) * (o.m.scale.y || 1) + 0.6;
    const p = v.project(this.cam); return p.z > 1 ? null : { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H };
  }
  canavarPos(id) { const o = this.canavar.get(id); if (!o) return null; return new THREE.Vector3(o.m.position.x, (o.m.userData.boy || 2) * 0.6, o.m.position.z); }

  // ============ EFEKTLER ============
  parcacik(tex, pos, o = {}) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: o.op ?? 0.9, color: o.renk || 0xffffff, blending: o.parlak ? THREE.AdditiveBlending : THREE.NormalBlending }));
    m.position.copy(pos); const s = o.boy ?? 2; m.scale.set(s, s, s);
    this.scene.add(m);
    this.fx.push({ m, v: o.v || new THREE.Vector3(0, 1, 0), t: 0, life: o.life ?? 2, buyu: o.buyu ?? 1.5, g: o.g ?? 0, op: o.op ?? 0.9, s });
    if (this.fx.length > 650) { const f = this.fx.shift(); this.scene.remove(f.m); f.m.material.dispose(); }
  }
  duman(pos, n = 8, boy = 3, renk) { for (let i = 0; i < n; i++) this.parcacik(TEX.duman, pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, Math.random(), (Math.random() - 0.5) * 2)), { boy: boy * (0.6 + Math.random() * 0.6), v: new THREE.Vector3((Math.random() - 0.5) * 2, 0.8 + Math.random() * 1.6, (Math.random() - 0.5) * 2), life: 1.6 + Math.random() * 1.6, buyu: 2, op: 0.7, renk }); }
  toz(pos, n = 6) { for (let i = 0; i < n; i++) this.parcacik(TEX.kar, pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 0.2, (Math.random() - 0.5) * 2)), { boy: 0.8 + Math.random(), v: new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3), life: 1.0, buyu: 1, g: -4, op: 0.9 }); }
  tozXZ(x, z, n = 8) { this.toz(new THREE.Vector3(x, 0.3, z), n); }
  kivilcim(pos, n = 10, renk = 0xffd28a, hiz = 6) { for (let i = 0; i < n; i++) this.parcacik(TEX.kivilcim, pos.clone(), { boy: 0.5 + Math.random() * 0.5, v: new THREE.Vector3((Math.random() - 0.5) * hiz, Math.random() * hiz, (Math.random() - 0.5) * hiz), life: 0.7 + Math.random() * 0.4, buyu: 0.2, g: -6, parlak: true, op: 1, renk }); }
  olumEfekt(o) {
    const p = o.m.position.clone(); const boy = o.m.userData.boy || 2; p.y = boy * 0.5;
    const buyuk = boy > 4;
    for (let i = 0; i < (buyuk ? 30 : 9); i++) this.parcacik(TEX.kara, p.clone().add(new THREE.Vector3((Math.random() - 0.5) * boy * 0.5, (Math.random() - 0.5) * boy * 0.6, (Math.random() - 0.5))), { boy: (buyuk ? 2.6 : 1.2) * (0.6 + Math.random() * 0.7), v: new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random() * 2, (Math.random() - 0.5) * 2), life: 1.1 + Math.random() * 0.6, buyu: 1.5, op: 0.55, renk: 0x6a6f88 });
    this.kivilcim(p, buyuk ? 40 : 10, 0xffe0a0, buyuk ? 12 : 6);
    if (buyuk) this.sarsinti = Math.max(this.sarsinti, 0.9);
  }
  // Atış: bekci (otomatik), yorum (büyük altın ok), ok (hediye: dev ateş oku). Uçuş süresini döndürür.
  atis(bas, hedefId, tur = 'bekci', buyuk = 1) {
    const hp = this.canavarPos(hedefId); if (!bas || !hp) return 0;
    const T = MERMI[tur] || MERMI.bekci;
    const m = new THREE.Group();
    if (tur === 'tas') { const k = new THREE.Mesh(MERMI.top, T.uc); k.scale.setScalar(0.45); m.add(k, new THREE.Mesh(MERMI.iz, T.iz)); }   // sapan taşı
    else m.add(new THREE.Mesh(MERMI.sap, MERMI.sapMat), new THREE.Mesh(MERMI.uc, T.uc), new THREE.Mesh(MERMI.iz, T.iz));
    const isik = new THREE.Sprite(T.isik); isik.scale.setScalar(T.isikBoy); isik.position.z = tur === 'tas' ? 0 : 0.6; m.add(isik);
    m.scale.setScalar(T.olcek * buyuk);
    if (tur === 'mizrak') m.scale.z *= 1.8;   // uzun mızrak
    m.position.copy(bas); this.scene.add(m);
    const mesafe = bas.distanceTo(hp);
    const sure = clamp(mesafe / (tur === 'ok' ? 30 : 24), 0.45, 1.5);
    this.mermiler.push({ m, bas: bas.clone(), hedefId, son: hp.clone(), t: 0, sure, tepe: mesafe * (tur === 'ok' ? 0.05 : 0.09), tur, ortak: true });
    return sure;
  }
  // Gulyabani kar topu / taş fırlatır → çit bölümüne
  firlat(canavarId, i) {
    const o = this.canavar.get(canavarId); if (!o) return;
    const bas = o.m.position.clone(); bas.y = (o.m.userData.boy || 3) * 0.95;
    const son = new THREE.Vector3(YOL_X[i] + (Math.random() - 0.5) * 2, 1.2, CIT_Z - 0.4);
    const k = new THREE.Mesh(MERMI.top, MERMI.kartopu.top); k.castShadow = true; k.position.copy(bas); this.scene.add(k);
    this.mermiler.push({ m: k, bas, son, t: 0, sure: 1.1, tepe: 4, tur: 'kartopu', bolum: i, ortak: true });
  }
  tepin() {
    this.sarsinti = Math.max(this.sarsinti, 1.3);
    for (const x of YOL_X) for (let k = 0; k < 3; k++) this.toz(new THREE.Vector3(x + (Math.random() - 0.5) * 4, 0.3, CIT_Z - 1), 6);
  }
  odun(n) {   // beğeni: ocaktan kıvılcım fışkırır
    const p = new THREE.Vector3(0, 1.6, 6.2);
    for (let i = 0; i < Math.min(14, 3 + n / 3); i++) this.parcacik(TEX.kivilcim, p, { boy: 0.45, v: new THREE.Vector3((Math.random() - 0.5) * 3, 4 + Math.random() * 4, (Math.random() - 0.5) * 3), life: 1.1, buyu: 0.1, g: -3, parlak: true, op: 1, renk: 0xffb050 });
  }
  ocakPos() { return new THREE.Vector3((Math.random() - 0.5) * 1.2, 2.6, 6.2); }
  canavarUst(id) { const o = this.canavar.get(id); if (!o) return null; const p = o.m.position; return { x: p.x, y: p.y + (o.m.userData.boy || 2) * (o.m.scale.y || 1) + 0.4, z: p.z }; }
  // Ormanın karanlığında yanıp sönen gözler (ekran hiç boş kalmasın)
  gozlerKur() {
    const sari = new THREE.SpriteMaterial({ map: TEX.kivilcim, color: '#ffcf5a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const kirmizi = new THREE.SpriteMaterial({ map: TEX.kivilcim, color: '#ff4a3a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.gozMat = [sari, kirmizi]; this.ormanGoz = [];
    const r = rnd(41);
    for (let i = 0; i < 30; i++) {
      const g = new THREE.Group(), mt = r() < 0.65 ? sari : kirmizi, ara = 0.18 + r() * 0.1;
      for (const s of [-1, 1]) { const sp = new THREE.Sprite(mt); sp.scale.setScalar(0.32); sp.position.x = s * ara; g.add(sp); }
      if (r() < 0.6) { const s = r() < 0.5 ? -1 : 1; g.position.set(s * (10.5 + r() * 8), 0.8 + r() * 1.6, -6 - r() * 30); }
      else g.position.set((r() - 0.5) * 28, 1 + r() * 1.6, -40 - r() * 8);
      g.lookAt(this.camHedef.pos); g.visible = false;
      this.scene.add(g); this.ormanGoz.push({ g, t: r() * 6, acik: false });
    }
  }
  tuzSerp(x, z) {
    for (let i = 0; i < 70; i++) this.parcacik(TEX.tuz, new THREE.Vector3(x + (Math.random() - 0.5) * 3, 2.5, CIT_Z - 0.6), { boy: 0.35, v: new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 3, -6 - Math.random() * 9), life: 1.4, buyu: 0.1, g: -7, parlak: true, op: 1, renk: 0xf4f8ff });
    this.parcacik(TEX.isik, new THREE.Vector3(x, 1.5, z), { boy: 6, v: new THREE.Vector3(0, 0, 0), life: 0.8, buyu: 1, parlak: true, op: 0.6, renk: 0xdfe9ff });
  }
  nazarParlat(i) {
    const b = this.bolumler[i]; if (!b) return; const x = b.position.x;
    for (let k = 0; k < 24; k++) this.parcacik(TEX.mavi, new THREE.Vector3(x + (Math.random() - 0.5) * 5, 0.5 + Math.random() * 2.2, CIT_Z - 0.3), { boy: 0.9, v: new THREE.Vector3(0, 1.2 + Math.random(), 0), life: 1.2, buyu: 0.6, parlak: true, op: 0.9, renk: 0x6fb2ff });
  }
  kazikGoster(i, on) { const b = this.bolumler[i]; if (b) b.userData.kazik.visible = on; }
  yildizPatla() {
    const p = new THREE.Vector3(0, 14, -20);
    this.parcacik(TEX.isik, p, { boy: 20, v: new THREE.Vector3(0, 0, 0), life: 1.6, buyu: 3, parlak: true, op: 1, renk: 0xfff1c8 });
    this.kivilcim(p, 80, 0xfff1c8, 18); this.flas = 1; this.sarsinti = Math.max(this.sarsinti, 0.6);
  }
  koyHucum() {
    // meşaleli köylüler çitin önüne koşar
    this.hucumcular = this.hucumcular || [];
    for (let i = 0; i < 24; i++) { const k = M.koylu(200 + i, i % 3 === 0); k.position.set(-6.5 + (i % 12) * 1.15, 0, 0.8 + Math.floor(i / 12) * 1.1); this.scene.add(k); this.hucumcular.push({ m: k, t: 0, hiz: 5 + Math.random() * 2 }); }
    this.flas = 0.6;
  }
  kayaAt(i) {
    // Tepegöz kaya fırlatır → çit bölümüne
    const tg = [...this.canavar.values()].find(o => o.m.userData.tur === 'tepegoz' && !o.olum); if (!tg) return;
    const bas = tg.m.position.clone(); bas.y = 7;
    const son = new THREE.Vector3(YOL_X[i], 1.5, CIT_Z - 0.4);
    const k = M.kaya(Math.random() * 1e6 | 0, 0.7); k.position.copy(bas); this.scene.add(k);
    this.mermiler.push({ m: k, bas, son, t: 0, sure: 1.3, tepe: 6, tur: 'kaya', bolum: i });
  }
  davul() { this.sarsinti = Math.max(this.sarsinti, 0.5); }
  pencereler(n) {   // yanan ev sayısı
    this.evler.forEach((e, i) => { const yan = i < n; const pm = e.userData.pencere; pm.emissiveIntensity = yan ? (this.uyandi ? 2.4 : 1.6) : 0.02; pm.color.set(yan ? '#ffcc73' : '#2a2e38'); });
  }
  fenerYak(on) { this.fenerler.forEach(f => f.visible = on); this.fenerAcik = on; }
  fenerDurum(fn) { this.fenerler.forEach((f, i) => { f.visible = !!fn(i); }); }
  fenerEkran(i) { const f = this.fenerler[i]; return f ? this.dunyaEkran(f.position.x, 2.0, f.position.z) : null; }
  atisGok(hedefId) {   // ok yağmuru: gökten iner
    const hp = this.canavarPos(hedefId); if (!hp) return 0;
    return this.atis(hp.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, 16 + Math.random() * 4, 7)), hedefId, 'ok');
  }

  // ============ HER KARE ============
  // v: { ates (0-1), safak (0-1), tipi (bool), citHp [3], evler (n), gerilim }
  guncelle(dt, v) {
    this.t += dt; const t = this.t;
    this.ates = lerp(this.ates, v.ates ?? 0.5, Math.min(1, dt * 2));
    this.safak = lerp(this.safak, v.safak ?? 0, Math.min(1, dt * 0.5));
    this.tipi = lerp(this.tipi, v.tipi ? 1 : 0, Math.min(1, dt * 0.5));
    const sf = this.safak, tp = this.tipi;
    // gökyüzü: gece → seher → şafak
    const u = this.sky.userData.u;
    u.ust.value.set('#05080f').lerp(new THREE.Color('#2c3f66'), sf);
    u.ufuk.value.set('#1b2640').lerp(new THREE.Color('#6a5a72'), Math.min(1, sf * 1.4)).lerp(new THREE.Color('#e7a06a'), Math.max(0, sf - 0.55) / 0.45).lerp(new THREE.Color('#5d6474'), tp * 0.6);
    this.scene.fog.color.copy(u.ufuk.value).lerp(new THREE.Color('#1b2640'), 0.25 * (1 - sf));
    this.scene.fog.density = lerp(0.0085, 0.018, tp) * (1 - sf * 0.35);
    this.yildizlar.material.opacity = 0.85 * (1 - sf) * (1 - tp * 0.8);
    this.aySp.material.opacity = 1 - sf * 0.7; this.hale.material.opacity = 0.35 * (1 - sf);
    this.gunes.material.opacity = Math.max(0, sf - 0.6) / 0.4; this.gunes.position.y = lerp(-40, 40, Math.max(0, sf - 0.6) / 0.4);
    this.hemi.intensity = lerp(0.9, 1.5, sf); this.hemi.color.set('#4a5f8f').lerp(new THREE.Color('#d9c2b0'), sf);
    this.ay.intensity = lerp(1.15, 1.8, sf) * (1 - tp * 0.4); this.ay.color.set('#a9bfe8').lerp(new THREE.Color('#ffc890'), sf);
    // ocak ateşi
    const a = this.ates, tit = 0.85 + Math.sin(t * 13) * 0.06 + Math.sin(t * 7.3) * 0.06;
    this.ocakIsik.intensity = (40 + a * 260) * tit; this.ocakIsik.distance = 18 + a * 26;
    this.citIsik.intensity = (8 + a * 110) * tit; this.citIsik.distance = 14 + a * 22;
    this.ocak.userData.alevler.forEach((f, i) => { const s = 0.45 + a * 1.25; f.scale.set(s * (1 + Math.sin(t * 9 + i) * 0.06), s * (1 + Math.sin(t * 11 + i * 2) * 0.12), s); f.rotation.y = t * (0.6 + i * 0.3); });
    if (Math.random() < dt * (2 + a * 10)) this.parcacik(TEX.kivilcim, new THREE.Vector3((Math.random() - 0.5) * 0.8, 1.5 + a, 6.2), { boy: 0.25, v: new THREE.Vector3((Math.random() - 0.5), 2 + Math.random() * 3, (Math.random() - 0.5)), life: 1.2, buyu: 0, parlak: true, op: 1, renk: 0xffb060 });
    if (Math.random() < dt * 1.2) { const e = this.evler[(Math.random() * this.evler.length) | 0]; if (e.userData.pencere.emissiveIntensity > 0.1) { const p = e.userData.baca.clone().applyMatrix4(e.matrixWorld); this.parcacik(TEX.duman, p, { boy: 1.2, v: new THREE.Vector3(0.3, 1.2, 0), life: 3, buyu: 2, op: 0.35 }); } }
    this.kanat.rotation.z += dt * 0.35;
    this.fenerler.forEach((f, i) => { if (f.visible) f.rotation.z = Math.sin(t * 2 + i) * 0.06; });
    // kar
    const kp = this.kar.geometry.attributes.position, ruz = 0.6 + tp * 7;
    for (let i = 0; i < kp.count; i++) {
      let y = kp.getY(i) - this.karHiz[i] * (1 + tp * 2.2) * dt * 1.6, x = kp.getX(i) + (Math.sin(t * 0.7 + i) * 0.3 + ruz) * dt;
      if (y < 0) { y += 32; x = (Math.random() - 0.5) * 70; } if (x > 35) x -= 70;
      kp.setXYZ(i, x, y, kp.getZ(i));
    }
    kp.needsUpdate = true; this.kar.material.size = 0.32 + tp * 0.12;
    // çit hasarı
    (v.citHp || [1, 1, 1]).forEach((hp, i) => {
      const b = this.bolumler[i]; b.userData.hp = hp;
      const hasar = 1 - hp;
      b.userData.kutukler.forEach(k => {
        const d = k.userData.sira < hasar * 1.15;      // düşen kütükler
        const hedefR = d ? (k.userData.sira < hasar * 0.6 ? 1.45 : 0.55) * (k.userData.x > 0 ? -1 : 1) : k.userData.egim + Math.sin(t * 30 + k.userData.x) * (v.citVurus && v.citVurus[i] ? 0.02 : 0);
        k.rotation.z = lerp(k.rotation.z, hedefR, Math.min(1, dt * 4));
      });
    });
    if (this.ormanGoz) {
      this.gozMat.forEach(mt => { mt.opacity = 1 - sf; });
      for (const e of this.ormanGoz) { e.t -= dt; if (e.t <= 0) { e.acik = !e.acik && sf < 0.8; e.t = e.acik ? 1.5 + Math.random() * 4 : 2 + Math.random() * 7; } e.g.visible = e.acik; if (e.acik) e.g.scale.y = (e.t % 2.3) < 0.12 ? 0.15 : 1; }
    }
    this.bekciGuncelle(dt);
    this.canavarGuncelle(dt);
    this.birimGuncelle(dt);
    this.kameraGuncelle(dt);
    // parçacıklar
    for (const f of this.fx) {
      f.t += dt; f.v.y += f.g * dt; f.m.position.addScaledVector(f.v, dt);
      const k = f.t / f.life; const s = f.s * (1 + k * f.buyu); f.m.scale.set(s, s, s); f.m.material.opacity = f.op * (1 - k);
    }
    this.fx = this.fx.filter(f => { if (f.t >= f.life) { this.scene.remove(f.m); f.m.material.dispose(); return false; } return true; });
    // mermiler
    for (const b of this.mermiler) {
      b.t += dt; const k = Math.min(1, b.t / b.sure);
      if (b.hedefId != null) { const hp = this.canavarPos(b.hedefId); if (hp) b.son.copy(hp); }
      const once = b.m.position.clone();
      b.m.position.lerpVectors(b.bas, b.son, k); b.m.position.y += Math.sin(k * Math.PI) * b.tepe;
      if (['bekci', 'yorum', 'ok', 'muhtar', 'begeni', 'tas', 'mizrak', 'dev'].includes(b.tur)) {
        b.m.lookAt(once.lerp(b.m.position, 2));
        if (b.tur === 'ok' && Math.random() < 0.7) this.parcacik(TEX.ates, b.m.position.clone(), { boy: 0.9, v: new THREE.Vector3((Math.random() - 0.5), 0.6, 0), life: 0.35, buyu: 0.6, parlak: true, op: 0.9 });
      }
      if (b.tur === 'kaya' || b.tur === 'kartopu') b.m.rotation.x += dt * 6;
      if (k >= 1) {
        b.bitti = true; this.scene.remove(b.m); if (!b.ortak) dispose(b.m);
        if (b.tur === 'kaya') { this.duman(b.son, 12, 3, 0x9a9ca6); this.toz(b.son, 14); this.sarsinti = Math.max(this.sarsinti, 0.8); if (this.onKaya) this.onKaya(b.bolum); }
        else if (b.tur === 'kartopu') { this.toz(b.son, 16); this.sarsinti = Math.max(this.sarsinti, 0.35); if (this.onFirlat) this.onFirlat(b.bolum); }
        else {
          const buyuk = b.tur === 'ok' || b.tur === 'dev' ? 2.2 : b.tur === 'yorum' || b.tur === 'mizrak' ? 1.5 : 1;
          this.kivilcim(b.son, Math.round(6 * buyuk), b.tur === 'yorum' ? 0xfff1c0 : 0xffb060, 3 + buyuk * 2);
          this.parcacik(TEX.isik, b.son.clone(), { boy: 1.2 * buyuk, v: new THREE.Vector3(0, 0, 0), life: 0.22, buyu: 1.2, parlak: true, op: 0.9, renk: b.tur === 'yorum' ? 0xfff1c0 : 0xffa050 });
        }
      }
    }
    this.mermiler = this.mermiler.filter(b => !b.bitti);
    // köy hücumu
    if (this.hucumcular) {
      for (const h of this.hucumcular) { h.t += dt; h.m.position.z -= h.hiz * dt * (h.t < 2.5 ? 1 : -1.4); const ud = h.m.userData; ud.body.position.y = Math.abs(Math.sin(h.t * 10)) * 0.12; ud.kolSag.rotation.x = -2.2 + Math.sin(h.t * 8) * 0.4; if (h.t > 2.5) h.m.rotation.y = 0; }
      this.hucumcular = this.hucumcular.filter(h => { if (h.t > 4.6) { this.scene.remove(h.m); dispose(h.m); return false; } return true; });
    }
    if (this.flas > 0) { this.flas = Math.max(0, this.flas - dt * 1.2); this.renderer.toneMappingExposure = 1.15 + this.flas * 1.6; }
    this.renderer.render(this.scene, this.cam);
  }

  bekciGuncelle(dt) {
    const t = this.t;
    const anim = (k) => {
      const ud = k.userData;
      ud.body.position.y = Math.sin(t * 2 + ud.faz) * 0.015;
      ud.atis = Math.max(0, (ud.atis || 0) - dt * 2.8);
      const a = ud.atis;   // 1 → 0: kol geriden öne savrulur
      ud.kolSag.rotation.x = a > 0 ? (a > 0.6 ? -2.6 * (1 - (a - 0.6) / 0.4) - 0.4 : -3.0 + (0.6 - a) * 4.2) : -0.15 + Math.sin(t * 1.5 + ud.faz) * 0.05;
      ud.kolSol.rotation.x = -0.15;
    };
    for (const s of this.slots) if (s.obj.visible) anim(s.obj);
    for (const k of this.npc) anim(k);
  }

  canavarGuncelle(dt) {
    const t = this.t;
    for (const [id, o] of this.canavar) {
      const m = o.m, ud = m.userData, c = o.hedef || {};
      if (o.olum) {
        o.olum += dt; m.position.y -= dt * 2.2; m.scale.multiplyScalar(1 - dt * 0.9);
        if (o.olum > 1.1) { this.scene.remove(m); dispose(m); this.canavar.delete(id); }
        continue;
      }
      // konum (mantıktan gelen) — yumuşak
      const dx = c.x - m.position.x, dz = c.z - m.position.z;
      if (Math.abs(dx) > 3.5) {   // ışınlanma: eski ve yeni yerde duman
        this.duman(m.position.clone().setY(2), 12, 3, 0x6a2030); m.position.x = c.x; this.duman(m.position.clone().setY(2), 12, 3, 0x6a2030);
      } else m.position.x += dx * Math.min(1, dt * 6);
      m.position.z += dz * Math.min(1, dt * 6);
      m.position.y += ((c.y || 0) - m.position.y) * Math.min(1, dt * 10);
      if (!c.boss) m.rotation.y += (clamp(dx * 1.5, -0.7, 0.7) - m.rotation.y) * Math.min(1, dt * 4);
      if (ud.kanatlar) ud.kanatlar.forEach((k, i) => { k.rotation.z = (i ? -1 : 1) * Math.sin(t * 18 + ud.faz) * 0.9; });
      const yuruyor = !c.cit && !c.donmus;
      const hz = (c.hiz || 1) * (yuruyor ? 1 : 0.3);
      const sc = c.olcek || 1; if (Math.abs(m.scale.x - sc) > 0.01) m.scale.setScalar(sc);
      // yürüyüş
      const f = t * (ud.dort ? 9 : 4.5) * hz + ud.faz;
      if (ud.suzul) { ud.body.position.y = 0.35 + Math.sin(t * 2 + ud.faz) * 0.18; ud.body.rotation.z = Math.sin(t * 1.3 + ud.faz) * 0.05; }
      else ud.body.position.y = Math.abs(Math.sin(f)) * (ud.dort ? 0.06 : 0.12);
      ud.bacak.forEach((b, i) => { b.rotation.x = yuruyor ? Math.sin(f + (i % 2 ? Math.PI : 0) + (ud.dort && i > 1 ? Math.PI : 0)) * 0.5 : 0; });
      if (ud.kuyruk) ud.kuyruk.rotation.z = Math.sin(t * 3 + ud.faz) * 0.4;
      // çite vurma
      if (c.cit) {
        o.vur += dt * (ud.tur === 'tepegoz' || ud.tur === 'karakoncolos' ? 1.2 : 2.4);
        const v = Math.sin(o.vur * Math.PI);
        ud.kol.forEach((k, i) => { k.rotation.x = -0.5 - Math.max(0, v) * 1.6 * (i % 2 ? 1 : 0.6); });
        ud.body.rotation.x = Math.max(0, v) * 0.18;
      } else if (c.firlat) {   // fırlatma: kollar başın üstünden savrulur
        ud.kol.forEach(k => { k.rotation.x = -2.6 + Math.sin(t * 8) * 0.4; });
        ud.body.rotation.x = -0.15;
      } else {
        ud.kol.forEach((k, i) => { k.rotation.x = (ud.suzul ? -0.9 : 0) + Math.sin(f + (i % 2 ? 0 : Math.PI)) * 0.35; });
        ud.body.rotation.x = c.atil ? 0.45 : 0;   // atılırken öne eğilir
      }
      // donmuş (bilmece / davul): mavi titreme
      if (c.donmus) { m.position.x += Math.sin(t * 40) * 0.02; }
      // gözler
      ud.gozler.forEach(g => { g.scale.setScalar(c.donmus ? 0.6 : 1 + Math.sin(t * 6 + ud.faz) * 0.1); });
      // özel: Al Karısı görünmezlik, Tepegöz gözü
      if (ud.saydam) { const op = c.gorunur === false ? 0.13 : 1; ud.saydam.forEach(mt => { mt.opacity = lerp(mt.opacity, op, Math.min(1, dt * 3)); mt.depthWrite = mt.opacity > 0.9; }); }
      if (ud.kapak) { const acik = !!c.gozAcik; ud.kapak.scale.y = lerp(ud.kapak.scale.y, acik ? 0.15 : 1, Math.min(1, dt * 6)); ud.kapak.position.y = 6.45 + (acik ? 0.38 : 0); ud.irisMat.emissiveIntensity = acik ? 2.5 + Math.sin(t * 10) : 0.3; }
      // vurulma parlaması
      if (c.vuruldu && c.vuruldu !== o.sonVurus) { o.sonVurus = c.vuruldu; o.titre = 0.25; }
      if (o.titre > 0) { o.titre -= dt; m.position.x += Math.sin(t * 60) * 0.05; }
    }
  }

  birimGuncelle(dt) {
    const t = this.t;
    for (const o of this.birim.values()) {
      const m = o.m, ud = m.userData, b = o.hedef;
      const dx = b.x - m.position.x, dz = b.z - m.position.z, d = Math.hypot(dx, dz);
      m.position.x += dx * Math.min(1, dt * 5); m.position.z += dz * Math.min(1, dt * 5);
      if (d > 0.05) m.rotation.y = Math.atan2(dx, dz);
      const f = t * (ud.dort ? 12 : 7) + ud.faz, kos = d > 0.08;
      ud.body.position.y = kos ? Math.abs(Math.sin(f)) * 0.12 : 0;
      ud.bacak.forEach((g, i) => { g.rotation.x = kos ? Math.sin(f + (i % 2 ? Math.PI : 0) + (ud.dort && i > 1 ? Math.PI : 0)) * 0.6 : 0; });
      if (ud.kuyruk) ud.kuyruk.rotation.z = Math.sin(t * 14) * 0.5;
      if (ud.tur === 'pehlivan') { const v = b.vur ? Math.sin(t * 6) : 0; ud.kol.forEach((k, i) => { k.rotation.x = b.vur ? -1.4 - Math.max(0, v) * 1.2 : Math.sin(f + i * Math.PI) * 0.4; k.rotation.z = (i ? -1 : 1) * 0.25; }); }
      if (ud.tur === 'kopek' && b.vur) ud.body.rotation.x = Math.sin(t * 18) * 0.12; else ud.body.rotation.x = 0;
    }
  }

  kameraGuncelle(dt) {
    const t = this.t;
    let cp = this.camHedef.pos, cb = this.camHedef.bak, fov = this.camHedef.fov, hiz = 1.4;
    if (this.bossOdak) {
      const bo = this.bossOdak; bo.t += dt; const o = this.canavar.get(bo.id);
      if (bo.t > bo.sure || !o) this.bossOdak = null;
      else { const p = o.m.position, boy = o.m.userData.boy; cp = new THREE.Vector3(p.x * 0.5, boy * 0.9 + 4, p.z + boy * 2.2 + 9); cb = new THREE.Vector3(p.x, boy * 0.45, p.z); fov = 42; hiz = 2.2; }
    } else if (this.odak) {
      this.odak.t += dt;
      if (this.odak.t > this.odak.sure) this.odak = null;
      else { const p = this.odak.p; cp = this.camHedef.pos.clone().lerp(p, 0.27); cb = new THREE.Vector3(p.x * 0.8, -1, -4.5); fov = 43; hiz = 2.6; }   // hafif yaklaşma: baş y≈860, savaş alanı görünür kalır
    }
    this.cam.position.lerp(cp, Math.min(1, dt * hiz));
    if (Math.abs(this.cam.fov - fov) > 0.05) { this.cam.fov += (fov - this.cam.fov) * Math.min(1, dt * hiz); this.cam.updateProjectionMatrix(); }
    this.camBak.lerp(cb, Math.min(1, dt * hiz));
    this.cam.position.x += Math.sin(t * 0.25) * 0.25 * dt;
    this.sarsinti = Math.max(0, this.sarsinti - dt * 1.5);
    const sx = (Math.random() - 0.5) * this.sarsinti * 0.5, sy = (Math.random() - 0.5) * this.sarsinti * 0.5;
    this.cam.lookAt(this.camBak.x + sx, this.camBak.y + sy, this.camBak.z);
  }
}
