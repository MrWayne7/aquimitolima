// Tamal tolimense 3D — atado de hojas de plátano amarrado con cabuya.
// S.open (0→1) lo desamarra y abre las hojas como pétalos; S.cam mueve la cámara.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- texturas procedurales ---------- */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }

function leafMaps(inner) {
  const W = 256, H = 1024;
  const [c, g] = canvas(W, H);
  const [hc, hg] = canvas(W, H);
  // base
  const base = inner ? ['#43592a', '#51682f', '#3c5225'] : ['#2f4a1e', '#3f5d26', '#2a4219'];
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, base[0]); grad.addColorStop(0.5, base[1]); grad.addColorStop(1, base[2]);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  hg.fillStyle = '#808080'; hg.fillRect(0, 0, W, H);
  // manchas de cocción (hoja hervida / soasada)
  for (let i = 0; i < 70; i++) {
    const x = rand() * W, y = rand() * H, rx = 10 + rand() * 60, ry = 20 + rand() * 120;
    g.fillStyle = inner
      ? `rgba(${rand() < 0.5 ? '150,140,60' : '90,110,45'},${0.04 + rand() * 0.06})`
      : `rgba(${rand() < 0.6 ? '95,110,40' : '20,35,12'},${0.1 + rand() * 0.18})`;
    g.beginPath(); g.ellipse(x, y, rx, ry, rand() * 0.4, 0, Math.PI * 2); g.fill();
  }
  // nervaduras paralelas a lo largo
  for (let x = 0; x < W; x += 3 + rand() * 3) {
    const strong = rand() < 0.18;
    g.strokeStyle = inner ? `rgba(200,215,140,${strong ? 0.28 : 0.1})` : `rgba(${strong ? '140,170,80' : '15,30,10'},${strong ? 0.28 : 0.22})`;
    g.lineWidth = strong ? 1.6 : 0.8;
    hg.strokeStyle = strong ? '#c8c8c8' : '#a0a0a0'; hg.lineWidth = strong ? 2 : 1;
    const drift = (rand() - 0.5) * 18;
    for (const ctx of [g, hg]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + drift, H * 0.33, x - drift, H * 0.66, x + drift * 0.5, H); ctx.stroke(); }
  }
  // grietas/rasgaduras finas a lo largo
  for (let i = 0; i < 14; i++) {
    const x = rand() * W, y = rand() * H, l = 40 + rand() * 160;
    g.strokeStyle = inner ? 'rgba(90,80,30,.35)' : 'rgba(150,140,70,.35)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 6, y + l); g.stroke();
    hg.strokeStyle = '#404040'; hg.beginPath(); hg.moveTo(x, y); hg.lineTo(x, y + l); hg.stroke();
  }
  // borde soasado/amarillento
  const edge = g.createLinearGradient(0, 0, W, 0);
  edge.addColorStop(0, 'rgba(120,95,35,.55)'); edge.addColorStop(0.08, 'rgba(120,95,35,0)');
  edge.addColorStop(0.92, 'rgba(120,95,35,0)'); edge.addColorStop(1, 'rgba(120,95,35,.55)');
  g.fillStyle = edge; g.fillRect(0, 0, W, H);
  if (inner) {
    // restos de masa en la cara interna, cerca de la base
    for (let i = 0; i < 8; i++) {
      const y = H * (0.02 + Math.pow(rand(), 2.2) * 0.4);
      g.fillStyle = `rgba(${rand() < 0.5 ? '190,130,35' : '205,150,50'},${0.08 + rand() * 0.14})`;
      g.beginPath(); g.ellipse(rand() * W, y, 14 + rand() * 40, 8 + rand() * 30, rand() * 3, 0, Math.PI * 2); g.fill();
    }
  }
  // alfa: bordes irregulares (hoja rasgada) y punta
  const [ac, ag] = canvas(W, H);
  ag.fillStyle = '#000'; ag.fillRect(0, 0, W, H);
  ag.fillStyle = '#fff'; ag.beginPath();
  ag.moveTo(6, 0);
  for (let y = 0; y <= H; y += 24) ag.lineTo(3 + rand() * 12 + (y > H * 0.9 ? (y - H * 0.9) * 0.6 : 0), y);
  for (let y = H; y >= 0; y -= 24) ag.lineTo(W - 3 - rand() * 12 - (y > H * 0.9 ? (y - H * 0.9) * 0.6 : 0), y);
  ag.closePath(); ag.fill();
  for (let i = 0; i < 6; i++) { ag.fillStyle = '#000'; const y = H * (0.3 + rand() * 0.65); const side = rand() < 0.5 ? 0 : W; ag.beginPath(); ag.moveTo(side, y); ag.lineTo(Math.abs(side - (18 + rand() * 30)), y + 6); ag.lineTo(side, y + 22); ag.fill(); }

  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const alpha = new THREE.CanvasTexture(ac);
  const bump = new THREE.CanvasTexture(hc);
  return { map, alpha, bump };
}

function masaMaps() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#DE9526'; g.fillRect(0, 0, 512, 512);
  const [hc, hg] = canvas(512, 512);
  hg.fillStyle = '#7a7a7a'; hg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { // grumos
    const x = rand() * 512, y = rand() * 512, r = 4 + rand() * 18;
    g.fillStyle = `rgba(${rand() < 0.5 ? '250,200,80' : '205,130,25'},${0.18 + rand() * 0.25})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    hg.fillStyle = `rgba(${rand() < 0.5 ? '200,200,200' : '60,60,60'},.35)`; hg.beginPath(); hg.arc(x, y, r, 0, Math.PI * 2); hg.fill();
  }
  for (let i = 0; i < 900; i++) { // granos de arroz
    const x = rand() * 512, y = rand() * 512;
    g.fillStyle = `rgba(255,236,170,${0.35 + rand() * 0.4})`;
    g.beginPath(); g.ellipse(x, y, 3.5, 1.4, rand() * Math.PI, 0, Math.PI * 2); g.fill();
    hg.fillStyle = '#d0d0d0'; hg.beginPath(); hg.ellipse(x, y, 3.5, 1.4, rand() * Math.PI, 0, Math.PI * 2); hg.fill();
  }
  for (let i = 0; i < 60; i++) { // arvejas
    const x = rand() * 512, y = rand() * 512;
    g.fillStyle = 'rgba(120,150,45,.85)'; g.beginPath(); g.arc(x, y, 3 + rand() * 2, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 40; i++) { // achiote más oscuro
    g.fillStyle = 'rgba(190,95,20,.25)'; g.beginPath(); g.arc(rand() * 512, rand() * 512, 10 + rand() * 30, 0, Math.PI * 2); g.fill();
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bump = new THREE.CanvasTexture(hc); bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}

function fiberMap() {
  const [c, g] = canvas(64, 256);
  g.fillStyle = '#b79563'; g.fillRect(0, 0, 64, 256);
  for (let y = -64; y < 320; y += 7) { g.strokeStyle = `rgba(${rand() < 0.5 ? '90,65,30' : '225,200,150'},.55)`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 40); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 20);
  return t;
}

function softDot(color) {
  const [c, g] = canvas(128, 128);
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, color); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ---------- perfil de las hojas (curvatura por tramos) ----------
   Cada pétalo es una tira que sale del centro, baja por debajo de la masa,
   sube por el costado, se recoge en el cuello (donde va la cabuya) y abre
   las puntas arriba. Abierto: queda casi plano sobre la mesa con el borde
   levantado. Se interpola la curvatura, así la hoja se "desenrolla". */
const SEG = [
  // len,   ang cerrado, ang abierto, orden de apertura (0 = primero)
  { len: 0.55, c: 0, o: 0, k: 1 },        // base bajo la masa
  { len: 0.52, c: 1.571, o: 0.42, k: 0.9 }, // esquina inferior
  { len: 0.26, c: 0, o: 0, k: 0.8 },      // costado
  { len: 0.66, c: 1.2, o: -0.3, k: 0.55 }, // hombro hacia adentro
  { len: 0.18, c: 0, o: 0, k: 0.45 },     // sube hacia el cuello
  { len: 0.30, c: -1.15, o: -0.12, k: 0.3 }, // vuelve a vertical: cuello
  { len: 0.16, c: 0, o: 0, k: 0.2 },      // cuello amarrado
  { len: 0.40, c: -0.95, o: -0.15, k: 0 },  // puntas que abren
  { len: 0.16, c: -0.15, o: -0.1, k: 0 },
];
const R0 = 0.12;             // donde empieza cada pétalo
const L = SEG.reduce((s, x) => s + x.len, 0);
const NS = 72;               // muestras a lo largo
const NU = 11;               // muestras a lo ancho

function profile(open, seed, out) {
  // open: 0..1 global; cada tramo abre con su propio retardo (puntas primero)
  let phi = lerp(0, -0.04, open), r = R0, y = 0.015, s = 0, seg = 0, segS = 0;
  const ds = L / (NS - 1);
  for (let i = 0; i < NS; i++) {
    out[i * 4] = r; out[i * 4 + 1] = y; out[i * 4 + 2] = Math.cos(phi); out[i * 4 + 3] = Math.sin(phi);
    while (seg < SEG.length - 1 && segS > SEG[seg].len) { segS -= SEG[seg].len; seg++; }
    const g = SEG[seg];
    const t = smooth((open - g.k * 0.55 - seed) / 0.45);
    const ang = lerp(g.c, g.o, t);
    phi += (ang / g.len) * ds;
    r += Math.cos(phi) * ds; y += Math.sin(phi) * ds;
    s += ds; segS += ds;
  }
  return out;
}

export function createTamal(canvasEl, S, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xfff0d0, 0x1a2a12, 0.9));
  const key = new THREE.DirectionalLight(0xffe0b0, 2.8); key.position.set(3, 7, 4); scene.add(key);
  const fillL = new THREE.DirectionalLight(0xbfd8ff, 0.5); fillL.position.set(-5, 3, 2); scene.add(fillL);
  const rim = new THREE.DirectionalLight(0xd8ffb0, 1.6); rim.position.set(-3, 4, -6); scene.add(rim);
  const warm = new THREE.PointLight(0xffa640, 3, 5, 2); warm.position.set(0, 1.8, 0.6); scene.add(warm);

  const root = new THREE.Group(); scene.add(root);

  // sombra de contacto
  const shadowMat = new THREE.MeshBasicMaterial({ map: softDot('rgba(4,12,6,.8)'), transparent: true, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), shadowMat);
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.005; root.add(shadow);

  /* masa: domo tipo almohada (lathe) */
  const masa = masaMaps();
  // la masa toma la forma del atado: perfil de la hoja cerrada, un poco hacia adentro, y domo arriba
  const closedP = profile(0, 0, new Float32Array(NS * 4));
  const prof = [new THREE.Vector2(0, 0.03)];
  let shoulderEnd = SEG[0].len + SEG[1].len + SEG[2].len + SEG[3].len * 0.35;
  for (let i = 0; i < NS; i++) {
    const sPos = (i / (NS - 1)) * L;
    if (sPos > shoulderEnd) break;
    const r = closedP[i * 4], y = closedP[i * 4 + 1], tx = closedP[i * 4 + 2], ty = closedP[i * 4 + 3];
    if (i % 3) continue;
    prof.push(new THREE.Vector2(Math.max(0.02, r - ty * 0.02), Math.max(0.03, y + tx * 0.02)));
  }
  const last = prof[prof.length - 1];
  prof.push(new THREE.Vector2(last.x * 0.78, last.y + 0.2), new THREE.Vector2(last.x * 0.45, last.y + 0.32), new THREE.Vector2(0, last.y + 0.36));
  const DOME_Y = last.y + 0.36, DOME_R = last.x;
  const masaGeo = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(60), 72);
  { // irregularidad orgánica
    const p = masaGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x);
      const k = 1 + 0.018 * Math.sin(a * 3 + y * 4) + 0.012 * Math.sin(a * 7 + 1.3) + 0.008 * Math.sin(a * 13 + y * 9);
      p.setXYZ(i, x * k, y * (1 + 0.02 * Math.sin(a * 2)), z * k * 0.92);
    }
    masaGeo.computeVertexNormals();
  }
  const masaMat = new THREE.MeshPhysicalMaterial({ map: masa.map, bumpMap: masa.bump, bumpScale: 1.1, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.6, sheen: 0.3, sheenColor: new THREE.Color(0xffd070) });
  masa.map.repeat.set(3, 1.5); masa.bump.repeat.set(3, 1.5);
  const masaMesh = new THREE.Mesh(masaGeo, masaMat);
  root.add(masaMesh);

  /* relleno encima de la masa (como en sus fotos: colombina, huevo, zanahoria, costilla, tocino) */
  const fill = new THREE.Group(); root.add(fill);
  const domeY = (r) => DOME_Y - 0.36 * Math.pow(Math.min(1, r / DOME_R), 1.8);
  const at = (obj, x, z, sink = 0) => { obj.position.set(x, domeY(Math.hypot(x, z / 0.92)) - sink + 0.04, z); const g = Math.hypot(x, z) || 1; obj.rotation.x += -z * 0.5; obj.rotation.z += x * 0.5; fill.add(obj); return obj; };
  const M = (color, rough = 0.6, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, ...extra });
  // colombina de pollo, dorada por la masa
  const leg = new THREE.Group();
  const meatGeo = new THREE.SphereGeometry(0.3, 48, 32);
  { const p = meatGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + 0.06 * Math.sin(x * 22 + y * 9) * Math.sin(z * 17) + 0.04 * Math.sin(y * 30 + z * 11); p.setXYZ(i, x * n * (x > 0 ? 1 - x * 0.9 : 1), y * n, z * n * (x > 0 ? 1 - x * 0.9 : 1)); } meatGeo.computeVertexNormals(); }
  const meat = new THREE.Mesh(meatGeo, M(0xc27a28, 0.45, { clearcoat: 0.6, clearcoatRoughness: 0.35, bumpMap: masa.bump, bumpScale: 0.6 }));
  meat.scale.set(1.6, 0.85, 1.05);
  const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.36, 12), M(0xead9b6, 0.5));
  bone.rotation.z = Math.PI / 2; bone.position.x = 0.55;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), M(0xeedfc2, 0.5)); knob.position.x = 0.73;
  leg.add(meat, bone, knob); leg.rotation.set(0.05, 0.6, 0.18); at(leg, 0.12, -0.1, 0.06);
  // medio huevo duro
  const egg = new THREE.Group();
  const white = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M(0xf8f4ec, 0.3, { clearcoat: 0.7 }));
  white.scale.set(1, 0.85, 1.35);
  const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0xf0c24e, 0.75));
  yolk.scale.set(1, 0.25, 1.25); yolk.position.y = 0.001;
  egg.add(white, yolk); egg.rotation.set(-0.25, 0.4, 0); at(egg, -0.42, 0.32, -0.02);
  // costilla de cerdo
  const rib = new THREE.Group();
  const ribMeat = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.24, 0.36, 5, 0.11), M(0x7b3c1c, 0.42, { clearcoat: 0.55, bumpMap: masa.bump, bumpScale: 0.8 }));
  const ribBone = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.3, 12), M(0xe4d4b2, 0.6)); ribBone.rotation.z = Math.PI / 2; ribBone.position.set(0.38, 0.02, 0);
  rib.add(ribMeat, ribBone); rib.rotation.set(0, -0.6, 0); at(rib, 0.36, 0.4, 0.08);
  // tocino
  const bacon = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.1, 0.2, 2, 0.04), M(0xb0583c, 0.4, { clearcoat: 0.5 }));
  bacon.scale.set(1.3, 1.3, 1.3); bacon.rotation.set(0, 1.0, 0); at(bacon, -0.42, -0.36, 0.02);
  // zanahoria en rodajas
  [[0.02, 0.5, 0.35], [-0.62, -0.02, 0.4], [0.6, -0.4, -0.35]].forEach(([x, z, rz]) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 28), M(0xec6f1f, 0.35, { clearcoat: 0.6 }));
    c.rotation.set(rz * 0.6, 0, rz); at(c, x, z, 0.02);
  });

  /* hojas (pétalos) */
  const outer = leafMaps(false), inner = leafMaps(true);
  const leafOuter = new THREE.MeshPhysicalMaterial({ map: outer.map, alphaMap: outer.alpha, alphaTest: 0.5, bumpMap: outer.bump, bumpScale: 1.6, roughness: 0.38, clearcoat: 0.55, clearcoatRoughness: 0.35, side: THREE.FrontSide });
  const leafInner = new THREE.MeshPhysicalMaterial({ color: 0x8c9478, map: inner.map, alphaMap: inner.alpha, alphaTest: 0.5, bumpMap: inner.bump, bumpScale: 1.4, roughness: 0.55, clearcoat: 0.15, side: THREE.BackSide });
  const N = 9;
  const petals = [];
  for (let i = 0; i < N; i++) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(NS * NU * 3), uv = new Float32Array(NS * NU * 2), idx = [];
    for (let s = 0; s < NS; s++) for (let u = 0; u < NU; u++) { uv[(s * NU + u) * 2] = u / (NU - 1); uv[(s * NU + u) * 2 + 1] = s / (NS - 1); }
    for (let s = 0; s < NS - 1; s++) for (let u = 0; u < NU - 1; u++) {
      const a = s * NU + u, b = a + 1, c = a + NU, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    geo.setIndex(idx);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geo, leafOuter), new THREE.Mesh(geo, leafInner));
    root.add(group);
    petals.push({
      geo, pos,
      theta: (i / N) * Math.PI * 2 + (rand() - 0.5) * 0.32,
      layer: (i % 2) * 0.022 + (i % 3) * 0.008,
      seed: (rand() - 0.5) * 0.12,
      wob: rand() * 10,
      width: 1.7 + rand() * 0.7,
      prof: new Float32Array(NS * 4),
    });
  }

  function updatePetals(open, t) {
    for (const P of petals) {
      profile(open, P.seed, P.prof);
      const arcHalf = (Math.PI / N) * 1.32;
      for (let s = 0; s < NS; s++) {
        const r = P.prof[s * 4], y = P.prof[s * 4 + 1], tx = P.prof[s * 4 + 2], ty = P.prof[s * 4 + 3];
        const nr = ty, ny = -tx; // normal del perfil hacia afuera
        const v = s / (NS - 1);
        const rr = Math.max(r, 0.06);
        const angHalf = Math.min(arcHalf, (P.width * 0.5) / rr);
        for (let u = 0; u < NU; u++) {
          const uu = (u / (NU - 1)) * 2 - 1;
          const a = P.theta + uu * angHalf;
          // arrugas: más en el cuello y en las puntas, y menos cuando está abierta
          const gather = 1 - clamp01((rr - 0.12) / 0.6);
          const crink = ((0.012 + gather * 0.05) * Math.sin(uu * 9 + P.wob + s * 0.45) + 0.008 * Math.sin(s * 1.7 + P.wob * 2)) * (1 - open * 0.75) + open * 0.02 * Math.sin(uu * 3.1 + s * 0.12 + P.wob);
          const edgeLift = uu * uu * 0.02 * (1 - open * 0.6);
          const off = P.layer + crink + edgeLift + 0.035;
          const R = r + nr * off, Y = y + ny * off + (open * 0.004 * P.layer * 40);
          const k = (s * NU + u) * 3;
          P.pos[k] = Math.cos(a) * R; P.pos[k + 1] = Math.max(Y, 0.004 + P.layer * 0.15); P.pos[k + 2] = Math.sin(a) * R * 0.92;
        }
      }
      P.geo.attributes.position.needsUpdate = true;
      P.geo.computeVertexNormals();
    }
  }

  /* cabuya en el cuello */
  const fiber = fiberMap();
  const stringMat = new THREE.MeshStandardMaterial({ map: fiber, roughness: 1, transparent: true });
  const cord = new THREE.Group(); root.add(cord);
  const neckProf = profile(0, 0, new Float32Array(NS * 4));
  let neckY = 1.2, neckR = 0.15;
  { // buscar el punto del cuello: radio mínimo por encima de y=0.9
    let best = 9;
    for (let s = 0; s < NS; s++) { const r = neckProf[s * 4], y = neckProf[s * 4 + 1]; if (y > 0.9 && r < best) { best = r; neckY = y; neckR = r; } }
  }
  const turns = [];
  for (let k = 0; k < 3; k++) {
    const pts = [];
    for (let a = 0; a <= 64; a++) { const ang = (a / 64) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(ang) * (neckR + 0.09), neckY - 0.02 + k * 0.045 + Math.sin(ang * 2) * 0.006, Math.sin(ang) * (neckR + 0.09) * 0.92)); }
    turns.push(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 80, 0.022, 8, true), stringMat));
  }
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.045, 0.02, 48, 8, 2, 3), stringMat);
  knot.position.set(neckR + 0.11, neckY + 0.04, 0.05);
  const endA = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(neckR + 0.12, neckY + 0.03, 0.05), new THREE.Vector3(neckR + 0.3, neckY - 0.1, 0.12), new THREE.Vector3(neckR + 0.42, neckY - 0.38, 0.1)]), 24, 0.018, 6), stringMat);
  const endB = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(neckR + 0.12, neckY + 0.03, 0.05), new THREE.Vector3(neckR + 0.25, neckY - 0.05, -0.12), new THREE.Vector3(neckR + 0.3, neckY - 0.3, -0.2)]), 24, 0.018, 6), stringMat);
  cord.add(...turns, knot, endA, endB);

  /* vapor */
  const steamTex = softDot('rgba(255,248,235,1)');
  const steam = [];
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0 }));
    sp.userData = { seed: rand(), x: (rand() - 0.5) * 1.1, z: (rand() - 0.5) * 0.8 };
    root.add(sp); steam.push(sp);
  }

  let vw = 1, vh = 1;
  function resize() {
    vw = canvasEl.clientWidth; vh = canvasEl.clientHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  const target = new THREE.Vector3();
  const clock = new THREE.Clock();
  const reduced = !!opts.reduced;

  function frame() {
    const t = clock.getElapsedTime();
    const open = S.open;
    updatePetals(open, t);

    // cabuya: se suelta y cae
    const st = smooth(open / 0.18);
    cord.scale.set(1 + st * 0.8, 1, 1 + st * 0.8);
    cord.position.y = -st * 0.9;
    stringMat.opacity = 1 - st;
    cord.visible = st < 0.99;

    // relleno: aparece cuando la masa queda descubierta
    const f = smooth((open - 0.55) / 0.35);
    fill.visible = f > 0.001;
    fill.scale.setScalar((0.6 + f * 0.4) * 1.0);
    fill.position.y = (1 - f) * -0.25;
    
    // vapor
    const amount = 0.25 + smooth((open - 0.4) / 0.5) * 0.75;
    steam.forEach(sp => {
      const k = (t * 0.2 + sp.userData.seed) % 1;
      sp.position.set(sp.userData.x + Math.sin(k * 5 + sp.userData.seed * 9) * 0.2, 1.0 + k * 2.2, sp.userData.z);
      sp.scale.setScalar(0.4 + k * 1.4);
      sp.material.opacity = Math.sin(k * Math.PI) * 0.085 * amount;
    });

    // pose y cámara
    const wide = camera.aspect > 1.05;
    const cam = S.cam;
    const idle = reduced ? 0 : Math.sin(t * 0.5) * 0.05;
    root.rotation.y = -0.4 + cam * 0.9 + idle;
    root.position.x = wide ? lerp(1.55, 0, cam) : 0;
    root.position.y = (S.drop || 0) * 1.8;
    const dist = wide ? 1 : Math.min(2.3, 0.95 / camera.aspect);
    camera.position.set(0, lerp(2.5, 6.0, cam) * dist, lerp(6.4, 3.4, cam) * dist);
    target.set(0, lerp(wide ? 0.75 : 1.25, wide ? 0.45 : 0.85, cam), 0);
    camera.lookAt(target);
    warm.intensity = 2 + f * 4;

    renderer.render(scene, camera);
  }

  return { frame, renderer, resize };
}
