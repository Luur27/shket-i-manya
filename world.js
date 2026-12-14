/* Шкет и Маня — 3D-мир (three.js r128): комната Веты, четыре плюшевых героя, позы, предметы, свет по времени суток.
   Сцена — это раскладка: WORLD.stage(setup, ctx) ставит героев и предметы, setup получает строителя W. */
(function () {
'use strict';
const C = h => new THREE.Color(h).convertSRGBToLinear();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOP = 0.175;                      // верх матраса — на нём сидят герои
const FONT = "Pangolin, 'Comic Sans MS', cursive";

let renderer, scene, camera, box, W = 1, H = 1;
const MATS = [];

/* ---------- рисунки на canvas: текстуры и надписи ---------- */
let aniso = 1;
function canvasTex(w, h, draw, rep, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.encoding = THREE.sRGBEncoding;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (rep) t.repeat.set(rep[0], rep[1]);
  t.anisotropy = aniso;
  return t;
}
let seed = 7;
const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
function textTex(lines, w, h, o = {}) {
  return canvasTex(w, h, (g) => {
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = o.color || '#4a3428';
    g.font = `${o.size || 40}px ${FONT}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const lh = (o.size || 40) * 1.15, y0 = h / 2 - (lines.length - 1) * lh / 2;
    lines.forEach((l, i) => g.fillText(l, w / 2, y0 + i * lh));
    if (o.strike) { g.strokeStyle = '#d9434b'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.12, h * 0.62); g.lineTo(w * 0.88, h * 0.4); g.stroke(); }
  });
}

/* ---------- материалы и формы ---------- */
function plush(hex, bump, rough = 0.92, sheen = '#ffffff', bs = 0.03) {
  const m = new THREE.MeshPhysicalMaterial({ color: C(hex), roughness: rough, metalness: 0, bumpMap: bump || null, bumpScale: bs, envMapIntensity: 0.55 });
  m.sheen = C(sheen).multiplyScalar(0.55);
  MATS.push(m);
  return m;
}
function shiny(hex) { const m = new THREE.MeshPhysicalMaterial({ color: C(hex), roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1 }); MATS.push(m); return m; }
function flat(hex, rough = 0.7, map = null) { const m = new THREE.MeshStandardMaterial({ color: map ? 0xffffff : C(hex), map, roughness: rough, envMapIntensity: 0.4 }); MATS.push(m); return m; }
function glow(hex) { return new THREE.MeshBasicMaterial({ color: C(hex) }); }
let SPH;
function blob(mat, sx, sy, sz, x, y, z, parent) {
  const m = new THREE.Mesh(SPH, mat);
  m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
function mesh(geo, mat, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
function limb(mat, r, len, parent, px, py, pz) {
  const pivot = new THREE.Group(); pivot.position.set(px, py, pz);
  mesh(new THREE.CylinderGeometry(r, r, len, 20, 1, true), mat, pivot, 0, -len / 2, 0);
  blob(mat, r, r, r, 0, 0, 0, pivot);
  blob(mat, r * 1.05, r * 1.05, r * 1.05, 0, -len, 0, pivot);
  parent.add(pivot);
  return pivot;
}
function seg(mat, a, b, r, parent) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat, parent);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
function heartShape(s = 1) {
  const hs = new THREE.Shape();
  hs.moveTo(0, -0.12 * s); hs.bezierCurveTo(-0.2 * s, 0.02 * s, -0.12 * s, 0.17 * s, 0, 0.07 * s); hs.bezierCurveTo(0.12 * s, 0.17 * s, 0.2 * s, 0.02 * s, 0, -0.12 * s);
  return hs;
}

/* ---------- текстуры комнаты и героев (создаются при старте) ---------- */
let TX = {};
function makeTextures() {
  TX.wallpaper = canvasTex(128, 128, (g, w) => {
    g.fillStyle = '#ebcbc5'; g.fillRect(0, 0, w, w);
    g.strokeStyle = '#f6e3de'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(64, 10); g.lineTo(118, 64); g.lineTo(64, 118); g.lineTo(10, 64); g.closePath(); g.stroke();
    g.fillStyle = '#f2d9d3'; g.beginPath(); g.moveTo(64, 40); g.lineTo(88, 64); g.lineTo(64, 88); g.lineTo(40, 64); g.closePath(); g.fill();
  }, [14, 7]);
  TX.sheet = canvasTex(256, 222, (g, w, h) => {
    g.fillStyle = '#f4f3ee'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6f9a68'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(0, 2); g.lineTo(w, 2); g.moveTo(0, 2); g.lineTo(w / 2, h - 2); g.lineTo(w, 2); g.moveTo(0, h - 2); g.lineTo(w, h - 2); g.stroke();
  }, [6, 4]);
  TX.duvet = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#e8e7e2'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(190,186,176,${0.15 + rnd() * 0.2})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * w, 30 + rnd() * 40, 8 + rnd() * 10, -0.5, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#c9a650'; g.lineWidth = 3;
    for (let k = -1; k < 3; k++) { g.beginPath(); g.moveTo(k * 128, w); g.lineTo(k * 128 + w, 0); g.stroke(); }
  }, [3, 1]);
  TX.fleece = canvasTex(128, 128, (g, w) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 520; i++) { const v = 150 + rnd() * 90 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(rnd() * w, rnd() * w, 2 + rnd() * 3.5, 0, Math.PI * 2); g.fill(); }
  }, [6, 6], false);
  TX.plush = canvasTex(128, 128, (g, w) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 2200; i++) { const v = 90 + rnd() * 90 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(rnd() * w, rnd() * w, 1.5, 1.5); }
  }, [8, 8], false);
  TX.stripes = canvasTex(64, 64, (g, w) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, w); g.fillStyle = '#2f7fd0';
    for (let i = -w; i < w * 2; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 8, 0); g.lineTo(i + 8 + w, w); g.lineTo(i + w, w); g.closePath(); g.fill(); }
  }, [6, 1]);
  TX.dots = canvasTex(64, 64, (g, w) => {
    g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * w, 3.5, 0, 7); g.fill(); }
  }, [2, 2]);
  TX.knit = canvasTex(64, 64, (g, w) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); g.strokeStyle = '#c0c0c0'; g.lineWidth = 3;
    for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, w); g.stroke(); }
  }, [6, 3], false);
  TX.soft = canvasTex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  TX.drop = canvasTex(32, 32, (g) => { g.fillStyle = '#7fc4ec'; g.beginPath(); g.moveTo(16, 3); g.bezierCurveTo(26, 16, 26, 29, 16, 29); g.bezierCurveTo(6, 29, 6, 16, 16, 3); g.fill(); });
  TX.bubble = canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 14, 32, 32, 30); gr.addColorStop(0, 'rgba(210,235,255,0.15)'); gr.addColorStop(0.75, 'rgba(170,215,255,0.45)'); gr.addColorStop(1, 'rgba(120,180,240,0.9)');
    g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 29, 0, 7); g.fill();
    g.lineWidth = 3.5; g.strokeStyle = 'rgba(80,140,215,0.95)'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(242,138,160,0.85)'; g.beginPath(); g.arc(32, 32, 27, 0.3, 1.6); g.stroke();
    g.strokeStyle = 'rgba(127,200,160,0.7)'; g.beginPath(); g.arc(32, 32, 27, 3.4, 4.4); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(22, 20, 7, 4, -0.6, 0, 7); g.fill();
  });
  TX.star = canvasTex(64, 64, (g) => { g.fillStyle = '#ffd36b'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 30, a = i / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); g.fill(); });
  TX.heart = canvasTex(64, 64, (g) => {
    g.fillStyle = '#ef5f6f'; g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(2, 34, 8, 6, 32, 20); g.bezierCurveTo(56, 6, 62, 34, 32, 56); g.fill();
  });
  // пряди волос: на сфере вертикальные линии становятся прядями от макушки вниз
  TX.hair = canvasTex(128, 128, (g, w) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) {
      const v = 115 + rnd() * 75 | 0, x = rnd() * w;
      g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 0.8 + rnd() * 0.8;
      g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, w * 0.3, x - 6, w * 0.7, x, w); g.stroke();
    }
  }, [6, 2], false);
}
const SKY = { morning: ['#a8d5f0', '#ffe3bf', '#ffd09a'], day: ['#86c6ee', '#d8f1fc'], evening: ['#5e5c9e', '#e98e74', '#ffc98d'], night: ['#0f1434', '#2c3567'] };
function skyTex(tod, snow) {
  return canvasTex(256, 280, (g, w, h) => {
    const cols = SKY[tod], gr = g.createLinearGradient(0, 0, 0, h);
    cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (tod === 'night') {
      g.fillStyle = '#fff7d6';
      for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.7, 1 + rnd() * 1.5, 0, 7); g.fill(); }
      g.fillStyle = '#f4ecd0'; g.beginPath(); g.arc(180, 70, 26, 0, 7); g.fill();
      g.fillStyle = cols[0]; g.beginPath(); g.arc(192, 60, 23, 0, 7); g.fill();
    } else if (tod === 'evening') {
      g.fillStyle = '#ff9a62'; g.beginPath(); g.arc(130, 230, 34, 0, 7); g.fill();
    } else if (tod === 'morning') {
      g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(70, 220, 26, 0, 7); g.fill();
    } else {
      g.fillStyle = '#fff0a3'; g.beginPath(); g.arc(196, 60, 22, 0, 7); g.fill();
      g.fillStyle = '#ffffff';
      [[70, 90], [120, 150]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 16, 0, 7); g.arc(x + 20, y - 8, 20, 0, 7); g.arc(x + 42, y, 15, 0, 7); g.fill(); });
    }
    g.fillStyle = { morning: '#b6a7b9', day: '#9fb2c7', evening: '#6d5d82', night: '#1d2447' }[tod];
    g.beginPath(); g.moveTo(0, h);
    [[0, 230], [40, 230], [40, 205], [80, 205], [80, 236], [120, 236], [120, 214], [150, 196], [180, 214], [180, 240], [215, 240], [215, 210], [256, 210], [256, h]].forEach(([x, y]) => g.lineTo(x, y));
    g.fill();
    if (tod === 'night' || tod === 'evening') { g.fillStyle = '#ffd27a'; [[55, 218], [95, 246], [160, 226], [228, 228], [236, 250]].forEach(([x, y]) => g.fillRect(x, y, 7, 8)); }
    if (snow) { g.fillStyle = '#ffffff'; for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 1.5 + rnd() * 2, 0, 7); g.fill(); } }
  });
}

/* ---------- герои ---------- */
const H3 = {};
const DEF = {
  manya: { x: -0.98, z: -0.15, ry: 0.28, s: 0.92 },
  bober: { x: 1.03, z: -.22, ry: -1.95, s: 1.42 },
  shket: { x: 0.02, z: 0.5, ry: -1.2, s: 0.86 },
  peng: { x: 1.05, z: -0.2, ry: -0.3, s: 0.86 },
  veta: { x: -0.05, z: -0.8, ry: 0, s: 0.86 },
};
function brows(mat, parent, pts, rz) {
  return pts.map((p, i) => { const b = blob(mat, 0.07, 0.014, 0.02, p[0], p[1], p[2], parent); b.rotation.set(p[3] || 0, p[4] || 0, rz[i]); b.visible = false; return b; });
}
function makeManya() {
  const h = { id: 'manya', place: new THREE.Group(), body: new THREE.Group() };
  h.place.add(h.body);
  const g = h.body;
  // флис чуть кремовее и с приглушённым отблеском — иначе на белой простыне Маня «светится»
  const fleece = plush('#ece2d1', TX.fleece, 0.97, '#d9cdb8', 0.06);
  fleece.sheen.multiplyScalar(0.5);
  const face = plush('#f3ebdd', TX.plush, 0.9, '#e6dccb', 0.008);
  face.sheen.multiplyScalar(0.5);
  const inner = plush('#f3e2b8', TX.plush, 0.9, '#fff3d6', 0.01);
  const brown = flat('#5e3c2f', 0.55), stitch = flat('#8c4a3e', 0.6);
  const blush = new THREE.MeshStandardMaterial({ color: C('#f2a9a2'), transparent: true, opacity: 0.45, roughness: 1 });
  blob(fleece, 0.42, 0.5, 0.36, 0, 0.5, 0, g);
  h.legs = [limb(fleece, 0.13, 0.42, g, -0.17, 0.27, 0.06), limb(fleece, 0.13, 0.42, g, 0.17, 0.27, 0.06)];
  h.arms = [limb(fleece, 0.105, 0.44, g, -0.37, 0.84, 0), limb(fleece, 0.105, 0.44, g, 0.37, 0.84, 0)];
  const head = new THREE.Group(); head.position.set(0, 1.18, 0); g.add(head); h.head = head;
  blob(fleece, 0.44, 0.41, 0.4, 0, 0, 0, head);
  blob(face, 0.31, 0.32, 0.2, 0, -0.04, 0.27, head);
  h.ears=[];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * 0.4, 0.03, -0.02); ear.rotation.z = -s * 0.3; head.add(ear); h.ears.push(ear);
    blob(fleece, 0.27, 0.12, 0.16, s * 0.2, 0, 0, ear);
    blob(inner, 0.19, 0.075, 0.06, s * 0.22, 0, 0.11, ear);
  }
  h.eyes = [-1, 1].map(s => { const e = blob(brown, 0.026, 0.044, 0.018, s * 0.11, 0.05, 0.44, head); e.rotation.z = s * 0.25; return e; });
  h.brows = brows(brown, head, [[-0.11, 0.13, 0.44], [0.11, 0.13, 0.44]], [-0.4, 0.4]);
  const ny = new THREE.Group(); ny.position.set(0, -0.1, 0.468); head.add(ny);
  seg(stitch, [-0.034, 0.03, -0.004], [0, 0, 0], 0.008, ny); seg(stitch, [0.034, 0.03, -0.004], [0, 0, 0], 0.008, ny); seg(stitch, [0, 0, 0], [0, -0.045, -0.004], 0.008, ny);
  for (const s of [-1, 1]) blob(blush, 0.05, 0.028, 0.01, s * 0.19, -0.06, 0.428, head);
  h.anchor = { top: [0, 0.4, 0, 1.45], face: [0, 0.05, 0.47, 1.25], side: [-0.33, 0.26, 0.12, 1.1], onhead: [0, 0.44, 0.02, 1.2] };
  h.halfW = 0.45; h.top = 1.6;
  return h;
}
// Короткие пряди по нормалям поверхности, одна геометрия на весь ворс корпуса.
function pile(parent,center,radii,count,face=false){
  const vertices=[],colors=[];
  let n=47;
  const random=()=>((n=n*16807%2147483647)/2147483647);
  const tones=['#aa7546','#a26a3d','#b37945','#b8844d','#a96d3c'].map(C);
  for(let i=0;i<count;i++){
    const u=random()*2-1,a=2*Math.PI*random(),r=Math.sqrt(1-u*u);
    const dir=new THREE.Vector3(Math.cos(a)*r,u,Math.sin(a)*r);
    if(u<-.82||(face&&dir.x>.24))continue;
    const start=dir.clone().multiply(radii).add(center);
    const normal=dir.clone().divide(radii).normalize();
    const side=normal.clone().cross(new THREE.Vector3(0,1,.15)).normalize().multiplyScalar(.004+.008*random());
    const end=start.clone().addScaledVector(normal,.011+.023*random());
    end.x-=.018+random()*.012;end.y-=.008;
    const tone=tones[Math.floor(random()*tones.length)];
    for(const p of [start.clone().sub(side),start.add(side),end]){
      vertices.push(p.x,p.y,p.z);colors.push(tone.r,tone.g,tone.b);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const normals=geo.attributes.normal,position=geo.attributes.position;
  for(let i=0;i<normals.count;i++){
    const n=new THREE.Vector3().fromBufferAttribute(position,i).sub(center).divide(radii).divide(radii).normalize();
    normals.setXYZ(i,n.x,n.y,n.z);
  }
  const coat=mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),parent);
  coat.material.emissive=C('#452308');
  coat.castShadow=false;coat.raycast=()=>{};
}
function makeCapybara(id) {
  const older=id==='bober';
  const h = { id, cameo:older, place: new THREE.Group(), body: new THREE.Group() };
  h.place.add(h.body);
  const g = h.body;
  const fur = older?plush('#95582e',TX.fleece,.98,'#cb955f',.045):plush('#a8744a',TX.plush,.9,'#f2c9a0',.02);
  if(older)fur.sheen.multiplyScalar(.35);
  const dark = plush(older?'#58321f':'#8a5a33', TX.plush, 0.9, '#e0b48a', 0.02);
  const eyeM = shiny('#1a110b');
  blob(fur, 0.62, 0.36, 0.4, 0, 0.36, 0, g);
  // лапы на шарнирах: обычно — под пузом, в позе «звёздочкой» — раскинуты в стороны
  h.paws = [[-0.36, -0.2], [-0.36, 0.2], [0.34, -0.2], [0.34, 0.2]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, 0.22, z); g.add(p);
    p.userData = { sx: Math.sign(x), sz: Math.sign(z), paw: blob(dark, 0.1, 0.08, 0.1, 0, -0.16, 0, p) };
    return p;
  });
  // светлое пузико — видно, только когда Шкет лежит кверху пузом
  h.belly = blob(plush('#c9a079', TX.plush, 0.9, '#f6dcbc', 0.02), 0.44, 0.1, 0.27, 0, 0.07, 0, g);
  const head = new THREE.Group(); head.position.set(0.5, 0.5, 0); g.add(head); h.head = head;
  blob(fur, 0.3, 0.28, 0.3, 0, 0, 0, head);
  blob(fur, 0.22, 0.2, 0.24, 0.2, -0.05, 0, head);
  blob(dark, 0.055, 0.08, 0.11, 0.405, -0.01, 0, head);
  for (const s of [-1, 1]) blob(dark, 0.065, 0.055, 0.03, -0.05, 0.25, s * 0.16, head);
  h.eyes = [-1, 1].map(s => blob(eyeM, 0.036, 0.036, 0.03, 0.15, 0.09, s * 0.235, head));
  h.brows = brows(flat('#3a2315', 0.6), head, [[0.15, 0.16, -0.24], [0.15, 0.16, 0.24]], [-0.45, -0.45]);
  if(older){
    pile(g,new THREE.Vector3(0,.36,0),new THREE.Vector3(.62,.36,.4),8600);
    pile(head,new THREE.Vector3(),new THREE.Vector3(.30,.28,.30),2900,true);
    h.eyes.forEach(e=>{e.scale.y=.024;e.position.y=.077;});
    for(const s of [-1,1]){
      const lid=blob(dark,.061,.012,.021,.134,.116,s*.235,head);lid.rotation.z=-.085;
      blob(flat('#322016'),.015,.014,.017,.444,.013,.055*s,head);
    }
  }
  h.anchor = { top: [-0.02, 0.27, 0, 0.95], face: [0.3, 0.1, 0, 0.95, Math.PI / 2], side: [-0.04, 0.24, 0.16, 0.8], onhead: [0.02, 0.31, 0, 1] };
  h.halfW = 0.4; h.top = 0.82; h.backH = 0.72;
  return h;
}
function makePenguin() {
  const h = { id: 'peng', place: new THREE.Group(), body: new THREE.Group() };
  h.place.add(h.body);
  const g = h.body;
  const grey = plush('#a3a6ad', TX.plush, 0.92, '#e9ecf4', 0.02);
  const black = plush('#202127', TX.plush, 0.85, '#7b7f90', 0.02);
  const white = plush('#f7f7f4', TX.plush, 0.9, '#ffffff', 0.01);
  const beakM = plush('#7c7e85', null, 0.8, '#c9cbd2');
  const foot = plush('#5e6067', null, 0.9, '#9a9ca3');
  const scarf = plush('#ffffff', null, 0.9, '#ffffff'); scarf.map = TX.stripes;
  const eyeM = shiny('#0d0d10');
  blob(grey, 0.56, 0.62, 0.5, 0, 0.62, 0, g);
  for (const s of [-1, 1]) blob(foot, 0.17, 0.06, 0.2, s * 0.2, 0.04, 0.2, g);
  h.flips = [-1, 1].map(s => { const f = new THREE.Group(); f.position.set(s * 0.5, 1.0, 0); g.add(f); blob(grey, 0.12, 0.4, 0.09, 0, -0.32, 0, f); return f; });
  const head = new THREE.Group(); head.position.set(0, 1.42, 0); g.add(head); h.head = head;
  blob(black, 0.5, 0.47, 0.46, 0, 0, 0, head);
  for (const s of [-1, 1]) blob(white, 0.24, 0.27, 0.14, s * 0.2, -0.02, 0.32, head);
  h.eyes = [-1, 1].map(s => blob(eyeM, 0.06, 0.066, 0.04, s * 0.2, 0.0, 0.452, head));
  h.brows = brows(flat('#111216', 0.6), head, [[-0.2, 0.11, 0.455], [0.2, 0.11, 0.455]], [-0.45, 0.45]);
  const beak = mesh(new THREE.ConeGeometry(0.085, 0.22, 24), beakM, head, 0, -0.14, 0.47); beak.rotation.x = Math.PI * 0.75;
  const ring = mesh(new THREE.TorusGeometry(0.42, 0.075, 16, 48), scarf, g, 0, 1.02, 0); ring.rotation.x = Math.PI / 2; ring.scale.set(1, 0.9, 1);
  blob(scarf, 0.08, 0.08, 0.06, -0.22, 1.0, 0.39, g);
  const tail = blob(scarf, 0.1, 0.18, 0.03, -0.27, 0.84, 0.42, g); tail.rotation.z = 0.4;
  h.anchor = { top: [0, 0.45, 0, 1.6], face: [0, 0.0, 0.47, 1.7], side: [0.3, 0.3, 0.22, 1.3], onhead: [0, 0.48, 0, 1.4] };
  h.halfW = 0.56; h.top = 1.89;
  return h;
}
/* Вета — плюшевая, как её игрушки, ростом с Маню. По фото: длинные каштановые волосы с пробором посередине
   и светлыми кончиками, стрелки на глазах, колечко в носу, чёрный оверсайз-свитшот со значком-котиком,
   серые широкие джинсы, белые часы. Гостья: видна только там, где её поставила сцена */
function makeVeta() {
  const h = { id: 'veta', guest: true, place: new THREE.Group(), body: new THREE.Group() };
  h.place.add(h.body);
  const g = h.body;
  const skin = plush('#f3d3bf', TX.plush, 0.88, '#ffe8da', 0.006); skin.sheen.multiplyScalar(0.5);
  // нейтральный тёмно-каштановый без рыжины (тёплый свет комнаты и так добавляет тепла), кончики светлее
  const hair = plush('#2e2620', TX.hair, 0.72, '#7d756d', 0.03);
  const tips = plush('#6a5a4c', TX.hair, 0.72, '#a99d90', 0.03);
  const sweat = plush('#2a2a30', TX.knit, 0.95, '#7a7a8c', 0.015);
  const jeans = plush('#6d6f76', TX.plush, 0.95, '#b9bcc6', 0.02);
  const white = plush('#f7f5f0', TX.plush, 0.85, '#ffffff', 0.01);
  const silver = new THREE.MeshStandardMaterial({ color: C('#dfe3ea'), metalness: 1, roughness: 0.25, envMapIntensity: 1.2 }); MATS.push(silver);
  const ink = flat('#1b1414', 0.5), brow = flat('#4a2e20', 0.7), lips = flat('#c8706f', 0.6);
  const blush = new THREE.MeshStandardMaterial({ color: C('#f2a9a2'), transparent: true, opacity: 0.4, roughness: 1 });
  // свитшот оверсайз: широкий низ; значок-котик на груди
  blob(sweat, 0.36, 0.42, 0.3, 0, 0.5, 0, g);
  blob(sweat, 0.39, 0.13, 0.32, 0, 0.2, 0, g);
  const pin = new THREE.Group(); pin.position.set(0.15, 0.7, 0.27); g.add(pin);
  blob(white, 0.045, 0.04, 0.02, 0, 0, 0, pin);
  for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.018, 0.035, 8), white, pin, s * 0.028, 0.04, 0); e.rotation.z = -s * 0.3; }
  h.legs = [-1, 1].map(s => { const l = limb(jeans, 0.12, 0.4, g, s * 0.15, 0.24, 0.05); blob(white, 0.11, 0.1, 0.14, 0, -0.45, 0.03, l); return l; });
  h.arms = [-1, 1].map(s => { const a = limb(sweat, 0.1, 0.4, g, s * 0.34, 0.8, 0); blob(skin, 0.075, 0.08, 0.075, 0, -0.47, 0, a); return a; });
  const watch = mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 20), white, h.arms[0], 0, -0.43, 0); watch.rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 16), skin, g, 0, 0.94, 0);
  const head = new THREE.Group(); head.position.set(0, 1.2, 0); g.add(head); h.head = head;
  blob(skin, 0.4, 0.38, 0.37, 0, 0, 0, head);
  // волосы без чёлки: макушка, пробор посередине и две пряди, уходящие от пробора к вискам;
  // затылок, длинные волосы за спиной и плоские пряди по плечам на грудь, светлые кончики
  // шапочка с линией волос аркой: у пробора высоко, к вискам ниже — волосы расходятся от пробора, без чёлки
  const capGeo = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, 1.6), cp = capGeo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < cp.count; i++) {
    v.fromBufferAttribute(cp, i);
    const r = Math.hypot(v.x, v.z); if (r < 1e-4) continue;
    const front = Math.max(0, v.z / r), maxT = 1.6 - 0.85 * Math.pow(front, 1.5);
    if (Math.acos(Math.min(1, Math.max(-1, v.y))) > maxT) cp.setXYZ(i, Math.sin(maxT) * v.x / r, Math.cos(maxT), Math.sin(maxT) * v.z / r);
  }
  capGeo.computeVertexNormals();
  const cap = mesh(capGeo, hair, head, 0, 0, -0.01); cap.scale.set(0.425, 0.415, 0.41);
  const back = mesh(new THREE.SphereGeometry(1, 32, 16, Math.PI, Math.PI, 0, Math.PI), hair, head); back.scale.set(0.43, 0.42, 0.42);
  blob(hair, 0.4, 0.5, 0.15, 0, -0.5, -0.22, head);
  blob(tips, 0.36, 0.15, 0.13, 0, -0.98, -0.24, head);
  for (const s of [-1, 1]) {
    const up = blob(hair, 0.13, 0.36, 0.14, s * 0.355, -0.12, 0.04, head); up.rotation.z = s * 0.05;
    const lo = blob(hair, 0.15, 0.3, 0.075, s * 0.29, -0.55, 0.21, head); lo.rotation.x = -0.2;
    blob(tips, 0.13, 0.13, 0.07, s * 0.28, -0.84, 0.25, head);
  }
  const partG = new THREE.Group(); partG.rotation.y = Math.PI / 2; head.add(partG);
  const part = mesh(new THREE.TorusGeometry(0.418, 0.006, 6, 24, 1.15), flat('#e6bfa8', 0.85), partG); part.rotation.z = Math.PI / 2 - 0.15; part.castShadow = false;
  // утром волосы кудрявые и растрёпанные (поза hair: 'curly'): мелкие кудряшки по макушке и прядям
  h.curls = new THREE.Group(); head.add(h.curls);
  for (let i = 0; i < 56; i++) {
    const side = i % 2 ? 1 : -1, t = rnd(), r = 0.045 + rnd() * 0.03;
    const p = i < 20 ? [Math.cos((0.12 + t * 0.76) * Math.PI) * 0.43, 0.04 + Math.sin((0.12 + t * 0.76) * Math.PI) * 0.4, -0.04 - rnd() * 0.22]
      : [side * (0.3 + rnd() * 0.13), 0.12 - t * 0.95, 0.02 + rnd() * 0.24];
    blob(p[1] < -0.6 && rnd() < 0.5 ? tips : hair, r, r, r, p[0], p[1], p[2], h.curls);
  }
  // лицо: глаза со стрелками, брови, нос с колечком, улыбка, румянец
  h.eyes = [-1, 1].map(s => {
    const e = blob(shiny('#2b1a12'), 0.046, 0.056, 0.03, s * 0.135, 0, 0.345, head);
    blob(glow('#ffffff'), 0.3, 0.28, 0.4, s * -0.3, 0.35, 0.8, e);
    blob(ink, 1.15, 0.25, 0.5, 0, 0.8, 0.3, e);
    seg(ink, [s * 0.17, 0.025, 0.335], [s * 0.215, 0.065, 0.31], 0.009, head);
    const b = blob(brow, 0.065, 0.012, 0.015, s * 0.135, 0.115, 0.35, head); b.rotation.z = -s * 0.08;
    return e;
  });
  h.brows = [];
  // носик в тон коже (не светлее, иначе с колечком похоже на соску), колечко тонкое и маленькое
  blob(flat('#ecc2ab', 0.8), 0.028, 0.022, 0.02, 0, -0.065, 0.37, head);
  const ring = mesh(new THREE.TorusGeometry(0.013, 0.0035, 8, 20), silver, head, 0, -0.088, 0.378); ring.rotation.x = 0.5;
  const mouth = mesh(new THREE.TorusGeometry(0.045, 0.007, 6, 16, Math.PI), lips, head, 0, -0.17, 0.335); mouth.rotation.set(-0.35, 0, Math.PI);
  for (const s of [-1, 1]) { const c = blob(blush, 0.06, 0.03, 0.01, s * 0.2, -0.08, 0.32, head); c.rotation.y = s * 0.5; }
  h.anchor = { top: [0, 0.43, 0, 1.3], face: [0, 0, 0.37, 1.25], side: [-0.36, 0.25, 0.1, 1.0], onhead: [0, 0.45, 0, 1.2] };
  h.halfW = 0.42; h.top = 1.65;
  return h;
}

/* ---------- одёжка и мелочи на голову ---------- */
const ACC = {
  party(color = '#f4a1b5') {
    const g = new THREE.Group();
    const m = plush(color, null, 0.7); m.map = TX.dots;
    mesh(new THREE.ConeGeometry(0.12, 0.32, 24), m, g, 0, 0.16, 0);
    blob(plush('#ffd36b', null, 0.8), 0.045, 0.045, 0.045, 0, 0.33, 0, g);
    g.rotation.z = -0.15;
    return g;
  },
  santa() {
    const g = new THREE.Group();
    const c = mesh(new THREE.ConeGeometry(0.15, 0.34, 24), plush('#d9493f', TX.plush, 0.85, '#ffb0a8'), g, 0, 0.15, 0); c.rotation.z = -0.35;
    const band = mesh(new THREE.TorusGeometry(0.14, 0.045, 12, 32), plush('#ffffff', TX.fleece, 0.95, '#ffffff', 0.03), g, 0, 0, 0); band.rotation.x = Math.PI / 2;
    blob(plush('#ffffff', TX.fleece, 0.95), 0.055, 0.055, 0.055, 0.1, 0.3, 0, g);
    return g;
  },
  nurse() {
    const g = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.1, 24), plush('#ffffff', null, 0.8), g, 0, 0.05, 0);
    const hm = mesh(new THREE.ShapeGeometry(heartShape(0.3)), flat('#ef6f78', 0.6), g, 0, 0.055, 0.125); hm.castShadow = false;
    return g;
  },
  beanie() {
    const g = new THREE.Group();
    const m = plush('#9fc1e6', TX.knit, 0.95, '#dceeff', 0.05);
    mesh(new THREE.SphereGeometry(0.17, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m, g, 0, 0, 0);
    const rim = mesh(new THREE.TorusGeometry(0.165, 0.035, 12, 32), m, g, 0, 0.01, 0); rim.rotation.x = Math.PI / 2;
    blob(plush('#f6f1e6', TX.fleece, 0.95), 0.06, 0.06, 0.06, 0, 0.19, 0, g);
    return g;
  },
  crown() {
    const g = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({ color: C('#e9b949'), metalness: 0.9, roughness: 0.3, envMapIntensity: 1.2 }); MATS.push(gold);
    mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 24, 1, true), gold, g, 0, 0.035, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const c = mesh(new THREE.ConeGeometry(0.028, 0.08, 12), gold, g, Math.sin(a) * 0.12, 0.1, Math.cos(a) * 0.12); c.castShadow = false; }
    blob(shiny('#ef5f6f'), 0.022, 0.022, 0.022, 0, 0.04, 0.125, g);
    return g;
  },
  bow() {
    const g = new THREE.Group();
    const m = plush('#f28aa0', TX.plush, 0.8, '#ffd0dc', 0.01);
    const l = blob(m, 0.08, 0.05, 0.025, -0.07, 0, 0, g); l.rotation.z = 0.3;
    const r = blob(m, 0.08, 0.05, 0.025, 0.07, 0, 0, g); r.rotation.z = -0.3;
    blob(m, 0.03, 0.03, 0.03, 0, 0, 0.01, g);
    return g;
  },
  glasses() {
    const g = new THREE.Group();
    const m = shiny('#2b2b33');
    for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.055, 0.009, 8, 28), m, g, s * 0.075, 0, 0);
    seg(m, [-0.022, 0.01, 0], [0.022, 0.01, 0], 0.007, g);
    const lens = new THREE.MeshPhysicalMaterial({ color: C('#bfe3ff'), transparent: true, opacity: 0.25, roughness: 0.05 });
    for (const s of [-1, 1]) { const d = mesh(new THREE.CircleGeometry(0.052, 24), lens, g, s * 0.075, 0, 0.001); d.castShadow = false; }
    return g;
  },
  tangerine() { return P.tangerine(0, 0.02, 0, 0.12, false); },
  /* вещи из коробки в кладовой */
  chef() {
    const g = new THREE.Group(), m = plush('#ffffff', TX.plush, 0.85, '#ffffff', 0.01);
    mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.13, 24), m, g, 0, 0.065, 0);
    [[0, 0.2, 0, 0.12], [-0.08, 0.17, 0, 0.08], [0.08, 0.17, 0, 0.08], [0, 0.17, 0.07, 0.08], [0, 0.17, -0.07, 0.08]].forEach(([x, y, z, r]) => blob(m, r, r * 0.8, r, x, y, z, g));
    return g;
  },
  flowers() {
    const g = new THREE.Group();
    const ring = mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 32), plush('#6fae4f', null, 0.8), g, 0, 0.02, 0); ring.rotation.x = Math.PI / 2;
    ['#f28aa0', '#ffd36b', '#c7a4f0', '#ffffff', '#f7a23b', '#9fc1e6'].forEach((c, i) => { const a = i / 6 * Math.PI * 2; blob(plush(c, null, 0.6, '#ffffff'), 0.045, 0.03, 0.045, Math.sin(a) * 0.15, 0.04, Math.cos(a) * 0.15, g); });
    return g;
  },
  bunny() {
    const g = new THREE.Group(), w = plush('#ffffff', TX.fleece, 0.9, '#ffffff', 0.03), pink = plush('#f6b8c4', null, 0.8);
    mesh(new THREE.TorusGeometry(0.14, 0.012, 8, 32, Math.PI), plush('#f28aa0', null, 0.6), g, 0, 0, 0);
    for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.07, 0.05, 0); e.rotation.z = -s * 0.2; g.add(e); blob(w, 0.04, 0.16, 0.03, 0, 0.14, 0, e); blob(pink, 0.022, 0.12, 0.01, 0, 0.14, 0.022, e); }
    return g;
  },
  cap() {
    const g = new THREE.Group(), m = plush('#e5484d', TX.plush, 0.8, '#ffb0b0', 0.01);
    mesh(new THREE.SphereGeometry(0.15, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), m, g, 0, 0, 0);
    const v = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 24, 1, false, -Math.PI / 2, Math.PI), m, g, 0, 0.005, 0.11); v.scale.set(1, 1, 1.1);
    blob(plush('#ffffff', null, 0.6), 0.025, 0.02, 0.025, 0, 0.15, 0, g);
    return g;
  },
};
function rucksack() {
  const bag=new THREE.Group(), fabric=plush('#ed9c45',TX.plush), trim=flat('#9f693e');
  blob(fabric,.22,.23,.13,0,.19,0,bag);blob(trim,.155,.09,.055,0,.12,.12,bag);
  blob(flat('#79a35d'),.09,.025,.054,.045,.42,0,bag).rotation.z=.3;
  for(const x of [-.12,.12]){
    const loop=mesh(new THREE.TorusGeometry(.105,.016,8,24),trim,bag,x,.22,-.08);
    loop.scale.y=1.4;loop.rotation.y=.7;
  }
  return bag;
}
function heartSpecs(){
  const g=new THREE.Group(),rim=flat('#d7728c');
  for(const x of [-.088,.088]){
    const points=heartShape(1).getPoints(32);
    const line=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p.x*.65,p.y*.65,0)),true);
    mesh(new THREE.TubeGeometry(line,36,.011,6,true),rim,g,x,0,0);
  }
  seg(rim,[-.027,0,0],[.027,0,0],.009,g);return g;
}
function attach(h, where, obj, rot) {
  const a = h.anchor[where];
  obj.position.set(a[0], a[1], a[2]);
  obj.scale.multiplyScalar(a[3]);
  if (a[4]) obj.rotation.y += a[4];
  if (rot) obj.rotation.z += rot;
  h.head.add(obj);
  h.acc.push(obj);
}

/* ---------- позы ---------- */
const ARM = { down: [-0.25, 0.25], wave: [0, 2.5], up: [0, 2.6], hug: [-1.15, -0.35], hold: [-1.25, -0.4], eyes: [-2.45, -0.55], out: [-0.2, 0.9] };
const FLIP = { down: [0, 0.32], up: [0, 2.3], wave: [0, 2.3], hold: [-1.2, 0.1], out: [0, 1.1] };
const EYE = { open: 1, closed: 0.14, happy: 0.16, wide: 1.32, grumpy: 0.85 };
let outfit = {}, homeItems = {}, handmade = [];
/* Уголок на полу перед кроватью. Координаты сохранения отсчитываются от середины ковра. */
const CORNER = {width:3.8, depth:2.24, z:2.84, y:-.38};
let cornerFocus=false, napFocus=null, cornerMeshes=new Map(), roomGifts=[];
function fabricMaterial(item) {
  const m=plush('#ffffff',TX.knit,.91);
  m.sheen.multiplyScalar(.28);
  m.map=canvasTex(256,256,(c,w,h)=>STUDIO.textile(c,w,h,item));
  return m;
}
function winterHat(item){
  const g=new THREE.Group(), wool=plush('#fff3d8',TX.fleece);
  blob(fabricMaterial(item),.266,.21,.26,0,.068,0,g);
  const brim=mesh(new THREE.TorusGeometry(.244,.047,10,36),wool,g);
  brim.rotation.x=Math.PI/2;
  blob(wool,.082,.08,.08,.022,.28,0,g);
  return g;
}
function stitchedBow(item){
  const g=new THREE.Group(), cloth=fabricMaterial(item);
  for(const side of [-1,1])blob(cloth,.102,.068,.042,side*.085,0,0,g).rotation.z=-side*.24;
  blob(cloth,.038,.045,.046,0,0,.02,g);
  return g;
}
function cornerMeasure(item, turn){
  const half={pillow:[.38,.24],mat:[.66,.40],lamp:[.22,.20],cup:[.32,.21],ball:[BALL_RADIUS,BALL_RADIUS]}[item.kind];
  return turn%2 ? [half[1],half[0]] : half;
}
function cornerPosition(item,pos,others){
  const [w,d]=cornerMeasure(item,pos.turn);
  const x=THREE.MathUtils.clamp(pos.x,-CORNER.width/2+w,CORNER.width/2-w);
  const z=THREE.MathUtils.clamp(pos.z,-CORNER.depth/2+d,CORNER.depth/2-d);
  let lift=0;
  for(const entry of others){
    if(entry.item.id===item.id)continue;
    const [a,b]=cornerMeasure(entry.item,entry.turn);
    const dx=Math.abs(x-entry.x), dz=Math.abs(z-entry.z);
    if(dx>=w+a+.02 || dz>=d+b+.02)continue;
    if(entry.item.kind==='mat' && item.kind!=='mat' && dx+w<=a && dz+d<=b){lift=.08;continue;}
    if(item.kind==='mat' && entry.item.kind!=='mat' && dx+a<=w && dz+b<=d)continue;
    return null;
  }
  return {x,z,turn:pos.turn,lift};
}
function restOnCushion(toy,x,z,floor,top){
  // Подбираем наклон, при котором бок лежит на полу, а щека касается подушки.
  const vertex=new THREE.Vector3(), contact=new THREE.Vector3();
  let lowest=0;
  function measure(angle){
    toy.place.rotation.z=angle;toy.place.updateWorldMatrix(true,true);
    let headY=Infinity,bodyY=Infinity;
    toy.body.children.forEach(part=>part.traverseVisible(mesh=>{
      const points=mesh.geometry?.attributes.position;
      if(!points)return;
      for(let i=0;i<points.count;i++){
        vertex.fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld);
        if(part===toy.head){if(vertex.y<headY){headY=vertex.y;contact.copy(vertex);}}
        else bodyY=Math.min(bodyY,vertex.y);
      }
    }));
    lowest=bodyY;
    return headY-bodyY;
  }
  let lo=Math.PI/2-.95,hi=Math.PI/2+.18;
  for(let i=0;i<10;i++){const a=(lo+hi)/2;if(measure(a)>top-floor-.008)lo=a;else hi=a;}
  measure((lo+hi)/2);
  toy.place.position.x+=x-contact.x;toy.place.position.z+=z-contact.z;toy.place.position.y+=floor-lowest;
  toy.place.updateMatrixWorld(true);
}
function drawCorner(entries) {
  const g=add(new THREE.Group());
  const rugTex=canvasTex(512,320,(c,w,h)=>{
    c.fillStyle='#a799a7';c.fillRect(0,0,w,h);
    c.fillStyle='#897b8b';c.fillRect(5,5,w-10,h-10);c.fillStyle='#bbacb6';c.fillRect(18,18,w-36,h-36);
    c.strokeStyle='#e5d7c1';c.lineWidth=3;c.setLineDash([5,6]);c.strokeRect(11,11,w-22,h-22);
    c.globalAlpha=.38;for(const x of [38,w-38])for(const y of [38,h-38])STUDIO.motif(c,'leaf',x,y,12,'#765f72');
  });
  mesh(new THREE.BoxGeometry(CORNER.width+.12,.025,CORNER.depth+.12),flat('#ffffff',.95,rugTex),g,0,CORNER.y-.014,CORNER.z);
  for(const e of entries){
    const pose=cornerPosition(e.item,e,entries);
    if(!pose)continue;
    const model=P.findItem(e.item,pose.x,CORNER.z+pose.z);
    model.position.y=CORNER.y+pose.lift+(e.item.kind==='ball'?BALL_RADIUS:0);model.rotation.y=pose.turn*Math.PI/2;
    cornerMeshes.set(e.item.id,model);
  }
}

function pose(id, o = {}) {
  const h = H3[id], d = Object.assign({}, DEF[id], o);
  // новая поза отменяет незаконченный выход в комнату (например, фото сразу после перехода)
  if (h.walk) {
    h.walk = null;
    if (!Object.values(H3).some(x => x.walk) && walkCb) { const cb = walkCb; walkCb = null; setTimeout(cb, 0); }
  }
  h.place.visible = d.visible !== false;
  h.place.position.set(d.x, d.y != null ? d.y : TOP, d.z);
  h.place.rotation.set(0, d.ry, 0);
  h.place.scale.setScalar(d.s);
  h.shade.visible=h.place.visible&&!d.lie&&d.y==null;
  h.shade.position.set(d.x,TOP+.014,d.z);
  h.shade.scale.setScalar(d.s);
  h.shade.rotation.order='YXZ';h.shade.rotation.y=d.ry;
  if (d.lie === 'side') { h.place.rotation.z = d.lieDir || Math.PI / 2; h.place.position.y = (d.y != null ? d.y : TOP) + h.halfW * d.s; }
  // «звёздочкой»: на спине, пузом кверху, лапы в разные стороны — так Шкет приземляется, когда падает
  if (d.lie === 'star') { h.place.rotation.x = Math.PI; h.place.position.y = (d.y != null ? d.y : TOP) + (h.backH || h.halfW) * d.s; }
  // на спине, полусидя на подушке (так спит Вета): голова к подушкам, лицо вверх; tilt — насколько приподнята
  if (d.lie === 'back') { h.place.rotation.x = -(Math.PI / 2 - (d.tilt != null ? d.tilt : 0.5)); h.place.position.y = (d.y != null ? d.y : TOP) + 0.3 * d.s; }
  if (h.curls) h.curls.visible = d.hair === 'curly';
  if (h.belly) h.belly.visible = d.lie === 'star';
  if (h.paws) h.paws.forEach(p => {
    const u = p.userData, star = d.lie === 'star';
    p.rotation.set(star ? -u.sz * 1.25 : 0, 0, star ? u.sx * 0.55 : 0);
    u.paw.scale.set(0.1, star ? 0.19 : 0.08, 0.1); u.paw.position.y = star ? -0.2 : -0.16;
  });
  const ef = EYE[d.eyes || 'open'];
  h.eyes.forEach(e => { if (e.userData.sy0 == null) e.userData.sy0 = e.scale.y; e.userData.sy = e.userData.sy0 * ef; e.scale.y = e.userData.sy; });
  h.blinks = ef >= 0.8;
  h.brows.forEach(b => { b.visible = d.eyes === 'grumpy'; });
  // ноги Мани: обычно вытянуты вперёд, в ванне — опущены вниз, чтобы не торчали сквозь стенку
  // на спине — ноги вдоль тела, иначе при наклоне назад колени задираются вверх
  if (h.legs) { const rx = d.legs === 'down' ? -0.3 : d.lie === 'back' ? -0.1 : -1.35; h.legs[0].rotation.set(rx, 0, 0.08); h.legs[1].rotation.set(rx, 0, -0.08); }
  if (h.arms) { const a = d.arms || ['down', 'down']; h.arms.forEach((p, i) => { const v = ARM[a[i]] || ARM.down, side = i ? 1 : -1; p.rotation.set(v[0], 0, side * v[1]); }); }
  if (h.flips) { const a = d.flips || ['down', 'down']; h.flips.forEach((p, i) => { const v = FLIP[a[i]] || FLIP.down, side = i ? 1 : -1; p.rotation.set(v[0], 0, side * v[1]); }); }
  (h.acc || []).forEach(x => { if (x.parent) x.parent.remove(x); dispose(x); });
  h.acc = [];
  const fit = outfit[id] || {};
  const cap=d.hat===undefined && handmade.find(it=>it.kind==='cap' && it.id===homeItems[id+'cap']);
  const hat = d.hat !== undefined ? d.hat : fit.hat;
  if(cap)attach(h,'top',winterHat(cap));
  else if (hat && ACC[hat]) attach(h, 'top', ACC[hat](d.hatColor));
  if (d.onHead === 'tangerine') attach(h, 'onhead', ACC.tangerine());
  const ribbon=handmade.find(item=>item.kind==='bow' && item.id===homeItems[id+'bow']);
  if (d.bow ?? (ribbon || fit.bow)) attach(h,'side',ribbon?stitchedBow(ribbon):ACC.bow(),id==='manya'?.4:0);
  if (d.glasses !== false && fit.glasses) attach(h, 'face', ACC.glasses());
  if(homeItems[id+'pack']==='orangePack'){
    const bag=rucksack();h.body.add(bag);h.acc.push(bag);
    if(h.paws){bag.position.set(-.16,.69,0);bag.rotation.y=Math.PI/2;}
    else bag.position.set(0,id==='peng'?.7:.46,id==='peng'?-.46:-.33);
  }
  if(homeItems[id+'specs']==='heartSpecs' && !fit.glasses)attach(h,'face',heartSpecs());
  h.anim = d.anim || 'breathe';
  h.head.rotation.set(0, 0, 0);
  if (d.headTilt) h.head.rotation.z = d.headTilt;
  h.tilt=h.head.rotation.z;h.lying=!!d.lie;
}

/* ---------- предметы: всё ставится в группу props и убирается при смене сцены ---------- */
let props, anims = [];
function add(obj) { props.add(obj); return obj; }
function sprite(tex, x, y, z, s, float) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.position.set(x, y, z); sp.scale.set(s, s, s);
  if (float) anims.push({ o: sp, y0: y, kind: float, ph: Math.random() * 6 });
  return add(sp);
}
function labelSprite(text, x, y, z, s, color) {
  const t = textTex([text], 128, 128, { size: 90, color: color || '#6f7fb0' });
  return sprite(t, x, y, z, s, 'zzz');
}
const BALL_RADIUS = 0.19;
const HALL_RUG_THICKNESS = 0.015;
const HALL_RUG_Y = TOP + 0.008;
const HALL_TURF = HALL_RUG_Y + HALL_RUG_THICKNESS / 2;

// Реквизит ставится в переднем ряду, чтобы между предметами можно было заглянуть.
const huntProps = {
  pillows(g) {
    for (let i = 0; i < 3; i++) {
      const m = plush(['#98b8ce','#e7bcae','#c2a7c6'][i],TX.plush);
      blob(m,.38,.10,.19,(i%2)*.035,.085+i*.15,0,g).rotation.y=(i-1)*.15;
    }
  },
  cloth(g, color = '#8babaa', stripe = '#f8e8d2') {
    const wood=flat('#bb997c'), fabric=plush(color,TX.plush), band=flat(stripe);
    for (const x of [-.31,.31]) {
      seg(wood,[x,.02,-.08],[x,.66,0],.02,g);
      seg(wood,[x,.02,.14],[x,.65,0],.02,g);
    }
    seg(wood,[-.35,.65,0],[.35,.65,0],.022,g);
    for (const z of [-.048,.06]) {
      mesh(new THREE.BoxGeometry(.56,.56,.034),fabric,g,0,.36,z);
      for(const y of [.14,.18])mesh(new THREE.BoxGeometry(.56,.018,.036),band,g,0,y,z);
    }
  },
  book(g) {
    const b=P.book(0,0,0,-.14,0);g.add(b);b.position.y=.28;b.scale.setScalar(1.5);
  },
  pot(g) {
    const blue=flat('#8eaeb8'),chrome=shiny('#cec9bb');
    mesh(new THREE.CylinderGeometry(.30,.26,.39,32),blue,g,0,.20,0);
    blob(chrome,.32,.065,.32,0,.405,0,g);
    blob(blue,.060,.045,.060,0,.485,0,g);
    for(const x of [-.31,.31])mesh(new THREE.TorusGeometry(.068,.014,8,20),chrome,g,x,.28,0);
  },
  kettle(g) {
    const k=P.teapot(0,0);g.add(k);k.position.set(0,0,0);k.scale.setScalar(1.25);
  },
  fruit(g) {
    this.basket(g);
    for(const [x,y,z] of [[-.15,.33,0],[.12,.33,.03],[0,.43,-.02]]){
      const fruit=P.tangerine(0,0,0,.105,false);fruit.position.set(x,y,z);g.add(fruit);
    }
  },
  basket(g) {
    const reed=flat('#be9468'),rim=flat('#dcb888');
    mesh(new THREE.CylinderGeometry(.29,.23,.32,28),reed,g,0,.16,0);
    for(const y of [.07,.15,.24,.32])mesh(new THREE.TorusGeometry(.23+.06*y/.32,.016,6,28),rim,g,0,y,0).rotation.x=Math.PI/2;
    mesh(new THREE.TorusGeometry(.25,.019,8,30,Math.PI),reed,g,0,.31,0);
  },
  towels(g) {
    for(let i=0;i<3;i++){
      const m=plush(['#b8d7cd','#dca9b3','#b5b8dc'][i],TX.plush);
      const roll=mesh(new THREE.CylinderGeometry(.105,.105,.54,24),m,g,0,i===2?.285:.105,i===2?0:(i-.5)*.20);
      roll.rotation.z=Math.PI/2;
    }
  },
  leaves(g) {
    const clay=flat('#c58c69'),leaves=flat('#76a17d');
    mesh(new THREE.CylinderGeometry(.2,.14,.29,20),clay,g,0,.15,0);
    for(let i=0;i<7;i++){
      const a=i*2.4;
      const leaf=blob(leaves,.106,.22,.048,Math.cos(a)*.12,.43+(i%2)*.09,Math.sin(a)*.08,g);
      leaf.rotation.z=.55*Math.cos(a);leaf.rotation.y=a;
    }
  },
  watering(g) {
    const green=flat('#87b7a1');
    mesh(new THREE.CylinderGeometry(.21,.18,.34,24),green,g,0,.18,0);
    seg(green,[-.13,.12,0],[-.36,.36,0],.045,g);
    blob(green,.065,.038,.066,-.36,.36,0,g);
    mesh(new THREE.TorusGeometry(.13,.022,8,24),green,g,.19,.26,0);
  },
  stool(g) {
    const timber=flat('#c49a76');
    for(const x of [-.24,.24])for(const z of [-.15,.15])seg(timber,[x,0,z],[x*.86,.38,z*.85],.025,g);
    mesh(new THREE.BoxGeometry(.61,.067,.44),timber,g,0,.39,0);
    blob(plush('#c8a8b6',TX.plush),.29,.055,.21,0,.445,0,g);
  },
  boots(g) {
    const rubber=flat('#d7ad65'), dark=flat('#805f44');
    for(const x of [-.14,.14]){
      blob(rubber,.12,.095,.21,x,.095,.06,g);
      mesh(new THREE.CylinderGeometry(.116,.1,.32,20),rubber,g,x,.25,-.03);
      mesh(new THREE.CylinderGeometry(.095,.095,.008,20),dark,g,x,.412,-.03);
    }
  },
  bag(g) {const bag=rucksack();bag.scale.setScalar(1.25);g.add(bag);},
  yarn(g) {
    for(let i=0;i<3;i++){
      const m=plush(['#b48eac','#82b5ad','#d99f74'][i],TX.knit);
      const x=i===2?0:(i-.5)*.34,y=i===2?.43:.18;
      blob(m,.185,.18,.175,x,y,0,g);
      for(let j=0;j<4;j++)mesh(new THREE.TorusGeometry(.174,.009,6,24),m,g,x,y,0).rotation.set(.8,j*.5,.4);
    }
  },
  jars(g){
    for(let i=0;i<3;i++){
      const x=(i-1)*.20,h=[.32,.50,.39][i];
      mesh(new THREE.CylinderGeometry(.103,.102,h,18),flat(['#c58c74','#b395aa','#92ada0'][i]),g,x,h/2,0);
      mesh(new THREE.CylinderGeometry(.112,.11,.035,18),flat('#e8d5b6'),g,x,h+.016,0);
    }
  }
};
const huntRooms = {
  bedroom:[['pillows','За подушками'],['cloth','За пледом'],['book','За книжкой']],
  kitchen:[['pot','За кастрюлей'],['kettle','За чайником'],['fruit','За фруктами']],
  bath:[['cloth','За полотенцем'],['basket','За корзинкой'],['towels','За рулонами']],
  balcony:[['leaves','За листьями'],['stool','За табуретом'],['watering','За лейкой']],
  hall:[['boots','За сапогами'],['cloth','За шарфом'],['bag','За рюкзаком']],
  pantry:[['yarn','За клубками'],['chest','За сундуком'],['jars','За банками']]
};
let huntTargets = [], peekingToy = null;
function huntLayout(room, toy, hiddenAt, opened, found) {
  const surface = TOP + .018;
  huntTargets = huntRooms[room].map(([kind], i) => {
    if (kind === 'chest') {
      CHEST.lid.rotation.x = opened.has(i) ? -.95 : 0;
      return CHEST.group;
    }
    const cover = add(new THREE.Group());
    const colors = {bedroom:'#baa2c0', bath:'#a8c6dc', hall:'#cd957e'};
    huntProps[kind](cover, colors[room]);
    cover.position.set((i-1)*1.02, surface, room==='bath' ? .82 : .27);
    cover.rotation.y = opened.has(i) ? -.58 : (i-1)*-.12;
    return cover;
  });
  const solids = huntTargets.map(o=>new THREE.Box3().setFromObject(o));
  const blockers = solids.slice();
  const viewRay = new THREE.Ray();
  const sightPoint = new THREE.Vector3(), hitPoint = new THREE.Vector3();
  function inSight(bounds) {
    bounds.getCenter(sightPoint);
    // Проверяем грудь и верх головы. Нос или ухо над книжкой — подсказка для спрятавшегося.
    for(const fraction of [.45,.78]){
      sightPoint.y=THREE.MathUtils.lerp(bounds.min.y,bounds.max.y,fraction);
      viewRay.origin.copy(camera.position);
      viewRay.direction.subVectors(sightPoint,camera.position).normalize();
      const distance=camera.position.distanceToSquared(sightPoint);
      if(blockers.some(b=>viewRay.intersectBox(b,hitPoint) && camera.position.distanceToSquared(hitPoint)<distance))return false;
    }
    return true;
  }
  ROOMS[room].traverseVisible(o=>{
    if (o.isMesh) {
      // Ограничения только этого предмета, а не общий ящик всей комнаты.
      o.updateWorldMatrix(true,false);
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      solids.push(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    }
  });
  function placeToy(id, scale, angle, wantX, wantZ, allowed) {
    pose(id,{x:0,z:0,y:0,s:scale,ry:angle,eyes:'happy'});
    const actor = H3[id].place;
    const hero = H3[id];
    hero.hop=hero.sq=hero.sqv=0;
    hero.body.scale.setScalar(1);
    hero.body.position.y=0; hero.body.rotation.z=0;
    const shape = new THREE.Box3().setFromObject(actor);
    const y = surface - shape.min.y;
    const offset = new THREE.Vector3(), bounds = new THREE.Box3();
    let best, distance = Infinity;
    // Проверяется целая модель вместе с аксессуарами. Учитываем уже поставленных героев.
    function consider(x,z) {
      const cost = (x-wantX)**2 + (z-wantZ)**2;
      if (cost >= distance) return;
      bounds.copy(shape).translate(offset.set(x,y,z));
      bounds.min.x-=.012; bounds.max.x+=.012;
      bounds.min.z-=.012; bounds.max.z+=.012;
      if (bounds.min.x < -1.7 || bounds.max.x > 1.7) return;
      if (!allowed(bounds) || solids.some(s=>bounds.intersectsBox(s))) return;
      best = [x,y,z]; distance = cost;
    }
    consider(wantX,wantZ);
    for(let x=-1.80;x<=1.81;x+=.10)
      for(let z=-.83;z<=1.41;z+=.10) consider(x,z);
    if (!best) return false;
    actor.position.set(...best);
    actor.updateMatrixWorld(true);
    const occupied=shape.clone().translate(actor.position);
    solids.push(occupied);
    blockers.push(occupied);
    return true;
  }
  function fitToy(id, size, angle, x, z, allowed=()=>true) {
    // Вдоль свёрнутого одеяла длинная капибара помещается только боком.
    for (const factor of [1,.87,.74,.62,.51,.42]) {
      if(placeToy(id,size*factor,angle,x,z,allowed))return;
      if(H3[id].paws && placeToy(id,size*factor,angle< -Math.PI/2?-Math.PI:0,x,z,allowed))return;
    }
    pose(id,{visible:false});
  }
  if (hiddenAt == null) pose(toy,{visible:false});
  else {
    const cover = solids[hiddenAt], center = cover.getCenter(new THREE.Vector3());
    const side = hiddenAt===2 ? -1 : 1;
    const wantedX = found ? center.x + side*.37 : center.x + side*.15;
    const wantedZ = found ? cover.max.z+.18 : cover.min.z-.2;
    const allowed = b => found
      ? (b.min.z >= cover.max.z || b.max.x < cover.min.x || b.min.x > cover.max.x)
      : (b.max.z <= cover.min.z && b.max.x >= cover.min.x && b.min.x <= cover.max.x);
    fitToy(toy,toy==='peng'?.54:toy==='bober'?.74:.46,H3[toy].paws?-1.15:0,wantedX,wantedZ,allowed);
    if(!found)peekingToy={id:toy,spot:hiddenAt};
  }
  const companions = STUDIO.toys.filter(id=>id!==toy);
  companions.forEach((id,i)=>{
    const side=i?1:-1;
    fitToy(id,id==='bober'?.85:id==='shket'?.34:id==='peng'?.72:.54,H3[id].paws?(i?-2.4:-.78):-side*.35,i===2?0:side*1.33,room==='bath'?.95:.36,inSight);
  });
}
let winter={slots:[],presents:0,opened:[]},firTargets=[];
const P = {
  tag(x,z){
    const g=add(new THREE.Group());g.position.set(x,TOP+.56,z);g.rotation.set(-.29,-.1,-.1);
    const card=textTex(['ПЛЮШЕВЫЙ','БОБЕР','игрушка'],512,330,{bg:'#fff3d1',color:'#553427',size:63});
    mesh(new THREE.BoxGeometry(1.13,.73,.021),flat('#bd8344'),g);
    mesh(new THREE.PlaneGeometry(1.09,.69),flat('#ffffff',.9,card),g,0,0,.012);
    const ring=mesh(new THREE.TorusGeometry(.041,.011,8,20),shiny('#cd9735'),g,-.45,.27,.025);
    ring.rotation.y=.23;
    const cord=new THREE.CatmullRomCurve3([[-.45,.27,.03],[-.56,.43,.06],[-.61,.39,-.06],[-.45,.27,-.03]].map(p=>new THREE.Vector3(...p)));
    mesh(new THREE.TubeGeometry(cord,18,.009,5),flat('#c27a50'),g);
  },
  fir(x,z,size=1,editing=false,lit=true){
    const g=add(new THREE.Group());g.position.set(x,TOP,z);g.scale.setScalar(size);
    const gold=shiny('#f6c469'),cream=plush('#fff4e3',TX.fleece);
    mesh(new THREE.CylinderGeometry(.13,.11,.21,16),flat('#a0523f'),g,0,.105,0);
    for(let i=0;i<3;i++){
      const points=[];
      const r=.55-.115*i,y=.225+i*.325;
      const pine=plush(['#1c6051','#277660','#389075'][i],TX.fleece,.98,'#a8cba6',.018);
      mesh(new THREE.ConeGeometry(r,.61,28),pine,g,0,y+.305,0);
      for(let j=0;j<=24;j++){
        const a=(j/24-.5)*Math.PI*1.12,h=.102+.056*Math.cos(a*4),d=r*(1-h/.61)+.012;
        const p=new THREE.Vector3(d*Math.sin(a),y+h,d*Math.cos(a));points.push(p);
        if(j%5===0||(i===0&&j===23))mesh(new THREE.SphereGeometry(.022,8,6),glow(j%2?'#ffcd68':'#fff4c4'),g,p.x,p.y,p.z);
      }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.006,5),gold,g);
    }
    const star=new THREE.Shape();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5+Math.PI/2,r=i%2?.069:.147;
      star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);
    }
    star.closePath();
    mesh(new THREE.ExtrudeGeometry(star,{depth:.027,bevelSize:.007,bevelThickness:.004,bevelSegments:1}),lit?glow('#ffe165'):flat('#b47e45'),g,0,1.49,0);
    const colors={berry:'#ed4258',honey:'#ffbd40',ice:'#a0e3ff',plum:'#ba72cd',mint:'#8ce3c7'};
    const slots=[[-.34,.34],[0,.35],[.34,.34],[-.18,.59],[.18,.59],[-.26,.84],[.26,.84],[0,1.09]];
    slots.forEach(([sx,sy],i)=>{
      const key=winter.slots[i];
      if(!key&&!editing)return;
      const radius=sy<.5?.47:sy<.75?.36:sy<1?.326:.222;
      const sz=Math.sqrt(radius*radius-sx*sx)+.027;
      const it=handmade.find(f=>f.id===key&&f.kind==='globe');
      const mat=it?fabricMaterial(it):key?shiny(colors[key]):new THREE.MeshBasicMaterial({color:0xfff6cf,transparent:true,opacity:.46});
      const ball=blob(mat,.085,.09,.085,sx,sy,sz,g);
      if(editing){ball.userData.slot=i;firTargets.push(ball);}
      mesh(new THREE.CylinderGeometry(.021,.026,.033,10),gold,g,sx,sy+.097,sz);
      if(!key)mesh(new THREE.TorusGeometry(.086,.009,6,24),cream,g,sx,sy,sz+.02);
    });
    let count=0;
    for(let i=0;i<winter.presents;i++){
      if(winter.opened.includes(i))continue;
      const gift=new THREE.Group();g.add(gift);
      gift.position.set((count%2?1:-1)*(.31+Math.floor(count/2)*.24),0,count<2?.37:.16);
      gift.rotation.y=(i%2?1:-1)*.28;
      const wrap=flat(['#ce4057','#579ca3','#e5a152','#8e5e9d'][i]);
      mesh(new THREE.BoxGeometry(.222,.172,.208),wrap,gift,0,.086,0);
      mesh(new THREE.BoxGeometry(.23,.05,.22),wrap,gift,0,.163,0);
      mesh(new THREE.BoxGeometry(.048,.19,.228),gold,gift,0,.096,0);
      for(const s of [-1,1])blob(gold,.046,.023,.02,s*.041,.21,0,gift).rotation.z=s*.48;
      count++;
    }
    return g;
  },
  snowPal(level){
    const g=add(new THREE.Group());g.position.set(0,TOP,.18);
    const white=plush('#e6f4ff',TX.fleece,.9,'#def4ff',.02),coal=shiny('#342b2c');
    blob(white,.72,.055,.51,0,.015,0,g);
    if(level>0)blob(white,.43,.4,.42,0,.37,0,g);
    if(level>1)blob(white,.33,.32,.32,0,.91,0,g);
    if(level>2){
      for(const side of [-1,1]){
        blob(coal,.034,.036,.03,side*.114,.99,.297,g);
        seg(flat('#704331'),[side*.35,.49,0],[side*.64,.7,0],.021,g);
      }
      for(let i=-2;i<=2;i++)blob(coal,.014,.014,.014,i*.041,.795+i*i*.01,.305,g);
      const nose=mesh(new THREE.ConeGeometry(.053,.21,16),flat('#fd7629'),g,0,.918,.395);
      nose.rotation.x=1.44;
    }
    if(level>3){
      const red=plush('#c53b48',TX.knit);
      mesh(new THREE.TorusGeometry(.277,.059,10,30),red,g,0,.676,0).rotation.x=Math.PI/2;
      blob(red,.066,.19,.038,.155,.52,.386,g).rotation.z=.22;
      const hat=winterHat({fabric:'aqua',print:'star'});hat.position.y=1.124;hat.rotation.z=-.2;g.add(hat);
    }
  },
  snowball(){return blob(plush('#edf6ff',TX.fleece),.125,.125,.125,0,.42,1.24,add(new THREE.Group()));},
  findItem(item, x, z) {
    const g = add(new THREE.Group());
    g.position.set(x, TOP, z);
    if(item.kind==='bow'){g.add(stitchedBow(item));return g;}
    if(item.print){
      const mat=item.kind==='mat',cloth=fabricMaterial(item);
      if(mat){
        const patch=mesh(new THREE.BoxGeometry(1.20,.045,.68),cloth,g,0,.027,0);
        for(let i=0;i<17;i++)for(const side of [-1,1])seg(cloth,[i*.068-.55,.03,side*.34],[i*.068-.55,.01,side*.39],.010,g);
        patch.receiveShadow=true;
      }else{
        const geo=new THREE.SphereGeometry(1,40,24);
        const points=geo.attributes.position,uv=geo.attributes.uv;
        const soften=n=>Math.sign(n)*Math.abs(n)**.58;
        for(let i=0;i<points.count;i++){
          const x=soften(points.getX(i)),y=soften(points.getY(i)),z=soften(points.getZ(i));
          points.setXYZ(i,x,y,z);uv.setXY(i,(x+1)/2,(1-z)/2);
        }
        geo.computeVertexNormals();
        mesh(geo,cloth,g,0,.125,0).scale.set(.36,.125,.22);
      }
      return g;
    }
    const paint = plush(item.color, TX.plush, .8);
    if(item.kind==='pack'){g.add(rucksack());return g;}
    if(item.kind==='specs'){g.add(heartSpecs());g.children[0].position.y=.08;return g;}
    if(item.kind==='lamp'){
      mesh(new THREE.CylinderGeometry(.13,.17,.07,24),flat('#fff1d7'),g,0,.035,0);
      seg(paint,[0,.07,0],[0,.27,0],.025,g);
      const star=new THREE.Shape();
      for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.105:.21;star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}star.closePath();
      const light=mesh(new THREE.ExtrudeGeometry(star,{depth:.05,bevelEnabled:false}),glow('#ffd479'),g,0,.40,0);
      light.rotation.y=.2;return g;
    }
    if (item.kind === 'cup') {
      mesh(new THREE.CylinderGeometry(.2,.15,.3,32), paint, g, 0,.15,0);
      mesh(new THREE.CylinderGeometry(.182,.182,.008,32),flat('#504751'),g,0,.302,0);
      mesh(new THREE.TorusGeometry(.095,.022,10,24),paint,g,.208,.17,0);
      g.userData.water = mesh(new THREE.CylinderGeometry(.177,.177,.008,32), shiny('#82cee5'),g,0,.31,0);
      g.userData.water.visible = false;
    } else if (item.kind === 'ball') {
      // Центр вращения совпадает с центром сферы. Узор нанесён на её поверхность.
      paint.color.setHex(0xffffff);
      paint.map = canvasTex(256,128,(c,w,h)=>{
        c.fillStyle=item.color; c.fillRect(0,0,w,h);
        c.fillStyle='#fff1d7'; c.fillRect(0,32,w,5); c.fillRect(0,94,w,5);
        c.font='28px sans-serif'; c.textAlign='center';
        for(const x of [32,96,160,224]) c.fillText(item.mark,x,76);
      });
      blob(paint,BALL_RADIUS,BALL_RADIUS,BALL_RADIUS,0,0,0,g);
      g.position.y += BALL_RADIUS;
      return g;
    } else {
      const rug = item.kind === 'mat';
      blob(paint,rug ? .65 : .37,rug ? .04 : .13,rug ? .36 : .23,0,rug ? .04 : .13,0,g);
    }
    const badge = mesh(new THREE.PlaneGeometry(.19,.19), new THREE.MeshBasicMaterial({map:textTex([item.mark],128,128,{size:86,color:'#fff6dd'}),transparent:true,depthWrite:false}),g);
    if(item.kind==='pillow'||item.kind==='mat'){badge.rotation.x=-Math.PI/2;badge.position.y=item.kind==='mat'?.082:.263;}
    else badge.position.set(0,.18,item.kind==='cup'?.202:.192);
    return g;
  },
  penaltyBall(item) {
    const ball = P.findItem(item,0,.91);
    ball.position.y = HALL_TURF + BALL_RADIUS;
    mesh(new THREE.BoxGeometry(.52,.003,.035),flat('#f8ddba'),add(new THREE.Group()),0,HALL_TURF+.0015,1.14);
    return ball;
  },
  goals() {
    const g=add(new THREE.Group()), m=flat('#e8b776');
    g.position.set(0,TOP,-.55);
    for(const x of [-1.05,1.05]) seg(m,[x,0,0],[x,1.12,0],.04,g);
    seg(m,[-1.05,1.12,0],[1.05,1.12,0],.04,g);
    const net=flat('#eee4c7');
    for(let i=-4;i<=4;i++)seg(net,[i*.23,0,-.15],[i*.23,1.12,-.15],.009,g);
    for(let i=1;i<5;i++)seg(net,[-1.05,i*.21,-.15],[1.05,i*.21,-.15],.009,g);
  },
  homeStory(id, choice) {
    const cozy=(x,z,kind,color,mark)=>P.findItem({kind,color,mark},x,z);
    if(id==='littleHike') {
      pose('shket',{x:0,z:.1,ry:-1.4,eyes:'wide'}); P.findItem({kind:'pack',color:'#efac65'},.55,.48);
      if(choice===2)P.cup(.53,.86,'#90c1cd');else P.tangerine(.55,TOP+(choice?.41:.1),choice?.51:.91,.12);
    } else if(id==='woolSalon') {
      pose('peng',{x:.25,z:.08,hat:choice===2?'crown':null,bow:choice===1,eyes:'happy'});
      pose('manya',{x:-.7,z:.1,ry:.6,arms:['down','wave']}); P.sign(-1.2,-.5,['Салон','Мани']); pose('shket',{x:.9,z:.65,ry:-1.8});
    } else if(id==='pengCorner'){
      pose('peng',{x:.65,z:-.15,eyes:'happy'}); cozy(.65,.46,choice===2?'pillow':'mat',choice===2?'#93bbd8':'#86bba5',choice===2?'🐟':'❧');
    } else if(id==='pillowCouncil'){
      const x=choice===2?.86:-.8; P.pillow(x,TOP+.12,.45,.50,.12,.28,'#cab5df'); P.pillow(-x,TOP+.09,.65,.24,.09,.19,'#e6b79d');
      pose('manya',{x:-.95,z:-.18,eyes:'happy'}); pose('peng',{x:.95,z:-.18,flips:['down','out']});
    } else if(id==='socks'){
      P.box(.65,.45,'БЕЛЬЁ',false,true);
      for(let i=0;i<2;i++){
        const sock=add(new THREE.Group()), cloth=plush('#bb8fa5',TX.knit);
        blob(cloth,.09,.15,.05,0,.15,0,sock); blob(cloth,.12,.065,.06,.05,.06,0,sock);
        for(const h of [.21,.25])mesh(new THREE.CylinderGeometry(.082,.085,.018,16),flat('#fff3dc'),sock,0,h,0);
        sock.position.set(i&&!choice?-1.4:-.24+i*.28,TOP+(i&&!choice?1.13:0),i&&!choice?0:.65);
      }
    } else if(id==='parcel'){
      P.box(0,.40,'ОТ ЖЕНИ',false,!!choice); if(choice===1)P.cookies(0,.82); if(choice===2)P.note(0,.78,['Обнимите Вету','за меня. Женя']);
    }
  },
  tangerine(x, y, z, r = 0.09, toProps = true) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    blob(plush('#f7a23b', TX.plush, 0.55, '#ffd9a0', 0.01), r, r * 0.92, r, 0, r * 0.92, 0, g);
    const l = blob(plush('#6fae4f', null, 0.7), r * 0.42, r * 0.12, r * 0.22, r * 0.25, r * 1.85, 0, g); l.rotation.z = -0.4;
    return toProps ? add(g) : g;
  },
  fish(x, y, z, s = 1, toProps = true) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s);
    blob(plush('#8fc2e0', null, 0.5, '#d9f0ff'), 0.16, 0.08, 0.05, 0, 0.08, 0, g);
    const tl = mesh(new THREE.ConeGeometry(0.07, 0.1, 3), plush('#6fa7c8', null, 0.6), g, 0.19, 0.08, 0); tl.rotation.z = Math.PI / 2;
    return toProps ? add(g) : g;
  },
  laptopBack(x, z, s = 1) {
    const g = new THREE.Group(); g.position.set(x, TOP, z); g.scale.setScalar(s);
    const alu = flat('#d3d7de', 0.35);
    mesh(new THREE.BoxGeometry(0.9, 0.04, 0.6), alu, g, 0, 0.02, 0.1);
    const lid = mesh(new THREE.BoxGeometry(0.9, 0.6, 0.03), alu, g, 0, 0.3, 0.38); lid.rotation.x = 0.2;
    const hm = mesh(new THREE.ShapeGeometry(heartShape(0.6)), flat('#f29aa0', 0.6), g, 0, 0.33, 0.405); hm.rotation.x = 0.2; hm.castShadow = false;
    return add(g);
  },
  popcorn(x, z) {
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    const m = plush('#ffffff', null, 0.7); m.map = canvasTex(64, 16, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e1544a'; for (let i = 0; i < w; i += 16) c.fillRect(i, 0, 8, h); });
    mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.22, 24), m, g, 0, 0.11, 0);
    const pm = plush('#fff6dc', TX.plush, 0.9);
    for (let i = 0; i < 9; i++) blob(pm, 0.05, 0.045, 0.05, (rnd() - 0.5) * 0.24, 0.23 + rnd() * 0.06, (rnd() - 0.5) * 0.24, g);
    return add(g);
  },
  cup(x, z, color = '#ffffff', empty = false) {
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    const m = plush(color, null, 0.3);
    mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.015, 24), m, g, 0, 0.008, 0);
    mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.13, 24, 1, true), m, g, 0, 0.08, 0).material.side = THREE.DoubleSide;
    const hd = mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 20), m, g, 0.1, 0.08, 0); hd.rotation.y = Math.PI / 2;
    if (!empty) { mesh(new THREE.CircleGeometry(0.085, 24), flat('#b9763f', 0.3), g, 0, 0.13, 0).rotation.x = -Math.PI / 2; P.steam(x, TOP + 0.25, z); }
    return add(g);
  },
  teapot(x, z) {
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    const m = plush('#a9cbe0', null, 0.3, '#e6f3ff');
    blob(m, 0.2, 0.16, 0.2, 0, 0.16, 0, g);
    const sp = mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.2, 12), m, g, 0.22, 0.22, 0); sp.rotation.z = -0.8;
    const hd = mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 20), m, g, -0.2, 0.18, 0);
    blob(m, 0.09, 0.03, 0.09, 0, 0.31, 0, g); blob(plush('#f2c9a0', null, 0.5), 0.03, 0.03, 0.03, 0, 0.35, 0, g);
    return add(g);
  },
  cookies(x, z) {
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.02, 32), plush('#ffffff', null, 0.3), g, 0, 0.01, 0);
    const cm = plush('#dba468', TX.plush, 0.9, '#ffe2b8', 0.02);
    [[-0.07, 0.03], [0.08, -0.02], [0, 0.1]].forEach(([a, b]) => mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 20), cm, g, a, 0.035, b));
    return add(g);
  },
  book(x, y, z, rx = -0.9, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0);
    const pageT = canvasTex(128, 160, (c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.fillStyle = '#cdbfa8'; for (let i = 24; i < h - 20; i += 16) c.fillRect(14, i, w - 28, 4); });
    const cover = flat('#c0504d', 0.8), page = flat('#ffffff', 0.9, pageT);
    for (const s of [-1, 1]) {
      const half = new THREE.Group(); half.rotation.y = s * 0.25; g.add(half);
      mesh(new THREE.BoxGeometry(0.26, 0.34, 0.012), cover, half, s * 0.13, 0, -0.008);
      mesh(new THREE.PlaneGeometry(0.24, 0.32), page, half, s * 0.125, 0, 0.0);
    }
    return add(g);
  },
  box(x, z, label, strike, open = true) {
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    const card = plush('#d8a46a', TX.plush, 0.95, '#f2d0a8', 0.02), inner = flat('#8f6031', 0.9);
    const w = 0.85, d = 0.6, hgt = 0.42;
    mesh(new THREE.BoxGeometry(w, 0.02, d), inner, g, 0, 0.01, 0);
    mesh(new THREE.BoxGeometry(w, hgt, 0.02), inner, g, 0, hgt / 2, -d / 2);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.02, hgt, d), card, g, s * w / 2, hgt / 2, 0);
    mesh(new THREE.BoxGeometry(w, hgt, 0.02), card, g, 0, hgt / 2, d / 2);
    if (label) { const lt = textTex([label], 320, 112, { size: 78, color: '#4f2e12', strike }); const pl = mesh(new THREE.PlaneGeometry(0.78, 0.27), new THREE.MeshBasicMaterial({ map: lt, transparent: true }), g, 0, hgt * 0.48, d / 2 + 0.014); pl.castShadow = false; }
    if (open) for (const s of [-1, 1]) { const f = mesh(new THREE.BoxGeometry(0.02, 0.32, d), card, g, s * (w / 2 + 0.12), hgt + 0.1, 0); f.rotation.z = -s * 0.7; }
    return add(g);
  },
  sign(x, z, lines) {
    const g = new THREE.Group(); g.position.set(x, TOP, z); g.rotation.z = -0.08;
    mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 12), flat('#b98a5c', 0.7), g, 0, 0.8, 0);
    const tt = textTex(lines, 320, 180, { size: 58, color: '#c64a3e', bg: '#fffaf0' });
    mesh(new THREE.BoxGeometry(0.95, 0.55, 0.03), [flat('#e8ddcc'), flat('#e8ddcc'), flat('#e8ddcc'), flat('#e8ddcc'), flat('#ffffff', 0.9, tt), flat('#e8ddcc')], g, 0, 1.55, 0.03);
    return add(g);
  },
  note(x, z, lines, ry = 0.2) {
    // размер шрифта подстраивается под самую длинную строку, высота записки — под число строк
    const size = Math.min(44, Math.floor(520 / Math.max(...lines.map(l => l.length)))), hh = Math.round(40 + lines.length * size * 1.2);
    const tt = textTex(lines, 320, hh, { size, color: '#5a7fb5', bg: '#fffdf6' });
    const m = mesh(new THREE.PlaneGeometry(0.7, 0.7 * hh / 320), flat('#ffffff', 0.9, tt), null, x, TOP + 0.005, z);
    m.rotation.set(-Math.PI / 2, 0, ry); m.castShadow = false;
    return add(m);
  },
  flag(x, y, z, text) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 8), flat('#8a6340', 0.7), g, 0, 0.4, 0);
    const tt = textTex([text], 256, 128, { size: 44, color: '#ffffff', bg: '#f29aa0' });
    const f = mesh(new THREE.PlaneGeometry(0.62, 0.3), new THREE.MeshStandardMaterial({ map: tt, side: THREE.DoubleSide, roughness: 0.9 }), g, 0.32, 0.64, 0);
    anims.push({ o: f, kind: 'flag', ph: 0 });
    return add(g);
  },
  ivStand(x, z, tx, ty, tz) {
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    const metal = new THREE.MeshStandardMaterial({ color: C('#b9bec6'), metalness: 0.8, roughness: 0.3 }); MATS.push(metal);
    mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.9, 12), metal, g, 0, 0.95, 0);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; seg(metal, [0, 0.05, 0], [Math.sin(a) * 0.22, 0, Math.cos(a) * 0.22], 0.014, g); }
    seg(metal, [-0.12, 1.88, 0], [0.12, 1.88, 0], 0.012, g);
    const bag = new THREE.MeshPhysicalMaterial({ color: C('#f6a463'), transparent: true, opacity: 0.85, roughness: 0.2, clearcoat: 1 });
    blob(bag, 0.11, 0.17, 0.05, 0.1, 1.65, 0, g);
    const lab = textTex(['компот'], 128, 48, { size: 34, color: '#a5582a' });
    mesh(new THREE.PlaneGeometry(0.16, 0.06), new THREE.MeshBasicMaterial({ map: lab, transparent: true }), g, 0.1, 1.66, 0.052).castShadow = false;
    const pts = [new THREE.Vector3(x + 0.1, TOP + 1.48, z), new THREE.Vector3(x + 0.2, TOP + 0.9, z + 0.1), new THREE.Vector3((x + tx) / 2, ty + 0.2, (z + tz) / 2), new THREE.Vector3(tx, ty, tz)];
    add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.008, 6), new THREE.MeshStandardMaterial({ color: C('#efe2d4'), transparent: true, opacity: 0.8 })));
    return add(g);
  },
  meatball(x, z, r = 0.32) {
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    const ft = canvasTex(512, 256, (c, w, h) => {
      c.fillStyle = '#8a4c2c'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { c.fillStyle = rnd() > 0.5 ? '#6f3a20' : '#9c5c38'; c.fillRect(rnd() * w, rnd() * h, 4, 4); }
      const cx = w * 0.25;
      c.strokeStyle = '#2b1309'; c.lineWidth = 12; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx - 44, 86); c.lineTo(cx - 10, 100); c.moveTo(cx + 44, 86); c.lineTo(cx + 10, 100); c.stroke();
      c.fillStyle = '#f3eee3'; c.beginPath(); c.arc(cx - 26, 116, 12, 0, 7); c.arc(cx + 26, 116, 12, 0, 7); c.fill();
      c.fillStyle = '#1a0e08'; c.beginPath(); c.arc(cx - 24, 117, 5.5, 0, 7); c.arc(cx + 24, 117, 5.5, 0, 7); c.fill();
      c.fillStyle = '#f1e8d2'; c.fillRect(cx - 26, 150, 52, 16); c.strokeStyle = '#2b1309'; c.lineWidth = 3; c.strokeRect(cx - 26, 150, 52, 16);
      c.beginPath(); c.moveTo(cx - 8, 150); c.lineTo(cx - 8, 166); c.moveTo(cx + 9, 150); c.lineTo(cx + 9, 166); c.stroke();
    });
    blob(plush('#ffffff', TX.plush, 0.7, '#ffb08a', 0.04), r, r * 0.95, r, 0, r * 0.95, 0, g).material.map = ft;
    const sauce = shiny('#b6341a');
    const cap = mesh(new THREE.SphereGeometry(r * 1.03, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.3), sauce, g, 0, r * 0.95, 0);
    return add(g);
  },
  tub(x, z, r = 0.62) {
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    const wood = plush('#c8915f', TX.plush, 0.8, '#ffd7b0', 0.02);
    const wall = mesh(new THREE.CylinderGeometry(r, r * 0.88, 0.45, 40, 1, true), wood, g, 0, 0.225, 0); wall.material.side = THREE.DoubleSide;
    for (const y of [0.1, 0.36]) { const hoop = mesh(new THREE.TorusGeometry(r * (0.9 + y * 0.25), 0.015, 8, 48), flat('#6b6b6b', 0.4), g, 0, y, 0); hoop.rotation.x = Math.PI / 2; }
    const water = new THREE.MeshPhysicalMaterial({ color: C('#9fd6e8'), roughness: 0.05, transparent: true, opacity: 0.85, clearcoat: 1 });
    mesh(new THREE.CircleGeometry(r * 0.97, 40), water, g, 0, 0.36, 0).rotation.x = -Math.PI / 2;
    [[-0.35, 0.2], [0.3, 0.25], [0.15, -0.3], [-0.2, -0.35]].forEach(([a, b]) => g.add(P.tangerine(a, 0.32, b, 0.07, false)));
    for (let i = 0; i < 3; i++) P.steam(x + (i - 1) * 0.3, TOP + 0.6, z);
    return add(g);
  },
  steam(x, y, z) {
    const sp = sprite(TX.soft, x, y, z, 0.25, 'steam');
    sp.material.opacity = 0;
    return sp;
  },
  towel(x, z) {
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    const tt = canvasTex(64, 64, (c, w) => { c.fillStyle = '#f6c6cf'; c.fillRect(0, 0, w, w); c.fillStyle = '#ffffff'; c.fillRect(0, 20, w, 8); c.fillRect(0, 36, w, 8); });
    mesh(new THREE.BoxGeometry(0.4, 0.14, 0.28), plush('#ffffff', TX.plush, 0.95, '#ffe0e6').clone(), g, 0, 0.07, 0).material.map = tt;
    return add(g);
  },
  cake(x, z, label) {
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 40), plush('#ffffff', null, 0.3), g, 0, 0.015, 0);
    mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.26, 40), plush('#f7cfc6', TX.plush, 0.7, '#ffe8e2', 0.01), g, 0, 0.16, 0);
    mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.2, 40), plush('#fdeee2', TX.plush, 0.7, '#ffffff', 0.01), g, 0, 0.39, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; blob(shiny('#d9434b'), 0.035, 0.035, 0.035, Math.sin(a) * 0.15, 0.5, Math.cos(a) * 0.15, g); }
    mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 12), plush('#9fd0f0', null, 0.5), g, 0, 0.57, 0);
    const fl = mesh(new THREE.ConeGeometry(0.03, 0.08, 12), glow('#ffc94d'), g, 0, 0.69, 0); fl.castShadow = false;
    anims.push({ o: fl, kind: 'flame', ph: 0 });
    const lamp = new THREE.PointLight(C('#ffb347'), 0.6, 2, 2); lamp.position.set(0, 0.75, 0); g.add(lamp);
    if (label) { const lt = textTex([label], 256, 64, { size: 40, color: '#b5545a' }); const pl = mesh(new THREE.PlaneGeometry(0.5, 0.125), new THREE.MeshBasicMaterial({ map: lt, transparent: true }), g, 0, 0.16, 0.325); pl.castShadow = false; }
    return add(g);
  },
  banner(text, color = '#f29aa0') {
    const g = new THREE.Group(); g.position.set(0, 0, -1.54);
    const tt = textTex([text], 512, 128, { size: 66, color: '#ffffff', bg: color });
    const b = mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.9 }), g, -0.32, 2.95, 0.02); b.castShadow = false;
    const cols = ['#f29aa0', '#ffd36b', '#9fe0c8', '#a9c4f2'];
    for (let i = 0; i < 11; i++) {
      const t = i / 10, x = -2.2 + t * 4.4, y = 3.45 - Math.sin(t * Math.PI) * 0.3;
      const f = mesh(new THREE.ConeGeometry(0.11, 0.24, 3), flat(cols[i % 4], 0.8), g, x, y, 0.06); f.rotation.set(0, 0, Math.PI); f.scale.z = 0.15;
    }
    return add(g);
  },
  confetti(n = 40) {
    const cols = ['#f29aa0', '#ffd36b', '#9fe0c8', '#a9c4f2', '#c7a4f0'];
    for (let i = 0; i < n; i++) {
      const m = mesh(new THREE.PlaneGeometry(0.05, 0.025), new THREE.MeshStandardMaterial({ color: C(cols[i % 5]), side: THREE.DoubleSide }), null, (rnd() - 0.5) * 4, TOP + 0.003, (rnd() - 0.4) * 2.2);
      m.rotation.set(-Math.PI / 2, 0, rnd() * 3); m.castShadow = false; add(m);
    }
  },
  bouquet(x, z, tag) {
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    const glass = new THREE.MeshPhysicalMaterial({ color: C('#a9cbe0'), transparent: true, opacity: 0.6, roughness: 0.05, clearcoat: 1 });
    mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.32, 24), glass, g, 0, 0.16, 0);
    const stem = flat('#4f8c3c', 0.7), cols = ['#f28aa0', '#ffd36b', '#ef6f78', '#ffb0c0', '#f28aa0'];
    cols.forEach((c, i) => { const a = (i - 2) * 0.22, top = [Math.sin(a) * 0.3, 0.75 + (i % 2) * 0.1, (i % 3 - 1) * 0.08]; seg(stem, [0, 0.2, 0], top, 0.01, g); blob(plush(c, null, 0.7, '#ffffff'), 0.06, 0.09, 0.06, top[0], top[1] + 0.05, top[2], g); });
    if (tag) { const lt = textTex([tag], 192, 80, { size: 46, color: '#c64a5a', bg: '#fffdf6' }); const pl = mesh(new THREE.PlaneGeometry(0.3, 0.125), new THREE.MeshStandardMaterial({ map: lt }), g, 0.22, 0.12, 0.13); pl.rotation.z = -0.15; pl.castShadow = false; }
    return add(g);
  },
  balloon(x, y, z, tx, ty, tz) {
    const geo = new THREE.ExtrudeGeometry(heartShape(2.4), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 6 });
    geo.center();
    const b = mesh(geo, shiny('#ef5f6f'), null, x, y, z); add(b);
    anims.push({ o: b, y0: y, kind: 'bob', ph: 0 });
    add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x, y - 0.3, z), new THREE.Vector3((x + tx) / 2 + 0.1, (y + ty) / 2, (z + tz) / 2), new THREE.Vector3(tx, ty, tz)]), 20, 0.004, 4), flat('#b9a9a0')));
    return b;
  },
  pillow(x, y, z, sx, sy, sz, color = '#fbfaf6') { return add(blob(plush(color, TX.plush, 0.9, '#ffffff', 0.01), sx, sy, sz, x, y, z, new THREE.Group()).parent); },
  /* геймпад: Маня играет в приставку (по фото) */
  gamepad(x, y, z, ry = 0, rx = 0.5) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0);
    const m = plush('#1d1d22', null, 0.45, '#5a5a66'), stick = flat('#3a3a44', 0.5);
    blob(m, 0.15, 0.045, 0.08, 0, 0, 0, g);
    for (const s of [-1, 1]) { const grip = blob(m, 0.06, 0.05, 0.09, s * 0.11, -0.01, 0.06, g); grip.rotation.y = s * 0.4; }
    for (const s of [-1, 1]) blob(stick, 0.028, 0.02, 0.028, s * 0.05, 0.035, 0.02, g);
    [['#e5484d', 0.1, -0.025], ['#7fc4ec', 0.125, 0], ['#7dbf63', 0.1, 0.025], ['#ffd36b', 0.075, 0]].forEach(([c, bx, bz]) => blob(flat(c, 0.4), 0.012, 0.01, 0.012, bx, 0.04, bz, g));
    return add(g);
  },
  lump(x, z, sx, sy, sz) {
    const m = mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), flat('#ffffff', 0.9, TX.duvet), null, x, TOP, z);
    m.scale.set(sx, sy, sz); return add(m);
  },
  /* арка-крыша крепости: полуцилиндр, проём смотрит на нас */
  roof(x, z, r, depth) {
    const m = mesh(new THREE.CylinderGeometry(r, r, depth, 40, 1, true, Math.PI / 2, Math.PI), flat('#ffffff', 0.9, TX.duvet), null, x, TOP + 0.5, z);
    m.rotation.x = Math.PI / 2; m.material.side = THREE.DoubleSide; return add(m);
  },
  blanket() {
    const m = mesh(new THREE.CylinderGeometry(0.7, 0.7, 3.8, 40, 1, true, 0, Math.PI), flat('#ffffff', 0.9, TX.duvet), null, 0, TOP - 0.05, 0.25);
    m.rotation.z = Math.PI / 2; m.scale.set(1, 1, 0.75); m.material.side = THREE.DoubleSide; return add(m);
  },
  hearts(pts, s = 0.22) { pts.forEach(p => sprite(TX.heart, p[0], p[1], p[2], s, 'float')); },
  /* подарок с прогулки: цветочек, мандаринка или камушек-сердечко */
  souvenir(kind, x, z) {
    if (kind === 'tangerine') return P.tangerine(x, TOP, z, 0.1);
    const g = new THREE.Group(); g.position.set(x, TOP, z);
    if (kind === 'flower') {
      const st = flat('#4f8c3c', 0.7);
      seg(st, [0, 0.01, 0], [0.04, 0.02, 0.25], 0.01, g);
      const fm = plush('#f28aa0', null, 0.6, '#ffffff');
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; blob(fm, 0.04, 0.015, 0.04, 0.04 + Math.cos(a) * 0.04, 0.03, 0.28 + Math.sin(a) * 0.04, g); }
      blob(plush('#ffd36b', null, 0.6), 0.025, 0.02, 0.025, 0.04, 0.04, 0.28, g);
    } else {
      const geo = new THREE.ExtrudeGeometry(heartShape(0.9), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 4 });
      const st = mesh(geo, plush('#a7a3a0', TX.plush, 0.7, '#ffffff', 0.03), g, 0, 0.03, 0); st.rotation.x = -Math.PI / 2 + 0.25;
    }
    return add(g);
  },
  zzz(x, y, z) { labelSprite('z', x, y, z, 0.22); const a = labelSprite('Z', x + 0.15, y + 0.2, z, 0.3); a.userData.delay = 0.8; },
  notes(x, y, z) { ['♪', '♫', '♪'].forEach((n, i) => sprite(textTex([n], 128, 128, { size: 100, color: '#8a6fc4' }), x + i * 0.5, y + (i % 2) * 0.3, z, 0.3, 'float')); },
  screenLight(x, y, z) { const l = new THREE.PointLight(C('#bfe0ff'), 0.8, 3, 2); l.position.set(x, y, z); anims.push({ o: l, kind: 'flicker', ph: 0, base: 0.8 }); return add(l); },
};

/* ---------- кухня: продукты, миска, блюда ---------- */
function labelBox(w, h, d, color, text, textColor) {
  const g = new THREE.Group();
  const side = plush(color, null, 0.8, '#ffffff');
  const lt = textTex([text], 128, 64, { size: 30, color: textColor || '#4a3428', bg: color });
  mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, flat('#ffffff', 0.8, lt), side], g, 0, h / 2, 0);
  return g;
}
const ING = {
  flour: () => { const g = labelBox(0.2, 0.24, 0.13, '#f6f1e6', 'МУКА', '#b5545a'); blob(plush('#f6f1e6', TX.plush, 0.9), 0.1, 0.05, 0.065, 0, 0.25, 0, g); return g; },
  milk: () => { const g = labelBox(0.14, 0.24, 0.14, '#ffffff', 'МОЛОКО', '#2f7fd0'); const r = mesh(new THREE.ConeGeometry(0.1, 0.08, 4), plush('#7fb6e6', null, 0.6), g, 0, 0.28, 0); r.rotation.y = Math.PI / 4; return g; },
  egg: () => { const g = new THREE.Group(); blob(plush('#fbf1dc', null, 0.4, '#ffffff'), 0.065, 0.085, 0.065, 0, 0.085, 0, g); return g; },
  tangerine: () => P.tangerine(0, 0, 0, 0.09, false),
  clover: () => { const g = new THREE.Group(); const m = plush('#7dbf63', null, 0.7); [[-0.05, 0], [0.05, 0], [0, 0.08]].forEach(([x, y]) => blob(m, 0.06, 0.06, 0.025, x, 0.12 + y, 0, g)); seg(flat('#4f8c3c'), [0, 0, 0], [0, 0.12, 0], 0.01, g); return g; },
  carrot: () => { const g = new THREE.Group(); const c = mesh(new THREE.ConeGeometry(0.05, 0.26, 16), plush('#f08a3c', null, 0.6), g, 0, 0.13, 0); c.rotation.x = Math.PI; blob(plush('#6fae4f', null, 0.7), 0.04, 0.07, 0.04, 0, 0.3, 0, g); return g; },
  apple: () => { const g = new THREE.Group(); blob(shiny('#e5484d'), 0.09, 0.085, 0.09, 0, 0.09, 0, g); seg(flat('#6b4524'), [0, 0.17, 0], [0.01, 0.22, 0], 0.008, g); return g; },
  fish: () => P.fish(0, 0, 0, 1, false),
};
const ING_COLOR = { flour: '#f6f1e6', milk: '#ffffff', egg: '#ffd66b', tangerine: '#f7a23b', clover: '#7dbf63', carrot: '#f08a3c', apple: '#e5484d', fish: '#9fc8e0' };
function plate(g, r = 0.3) { mesh(new THREE.CylinderGeometry(r, r * 0.9, 0.03, 40), plush('#ffffff', null, 0.25, '#ffffff'), g, 0, 0.015, 0); }
const DISH = {
  pancakes: () => {
    const g = new THREE.Group(); plate(g);
    const pm = plush('#e8b46a', TX.plush, 0.6, '#ffe2b0', 0.01);
    for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.2 - i * 0.004, 0.2, 0.035, 32), pm, g, (i % 2 - 0.5) * 0.01, 0.05 + i * 0.036, 0);
    mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.012, 32), shiny('#c97a2a'), g, 0, 0.225, 0);
    blob(shiny('#d9434b'), 0.035, 0.035, 0.035, 0, 0.26, 0, g);
    return g;
  },
  pie: () => {
    const g = new THREE.Group(); plate(g, 0.34);
    mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.11, 40), plush('#e3a65f', TX.plush, 0.6, '#ffd9a0', 0.02), g, 0, 0.085, 0);
    const om = plush('#f7a23b', null, 0.4, '#ffd9a0');
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; blob(om, 0.05, 0.015, 0.035, Math.sin(a) * 0.17, 0.145, Math.cos(a) * 0.17, g).rotation.y = a; }
    blob(om, 0.06, 0.02, 0.06, 0, 0.15, 0, g);
    return g;
  },
  salad: () => {
    const g = new THREE.Group();
    const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * 0.26 + 0.02, -Math.cos(a) * 0.14 + 0.14)); }
    const bm = plush('#bfe3d6', null, 0.3, '#ffffff'); bm.side = THREE.DoubleSide;
    mesh(new THREE.LatheGeometry(pts, 32), bm, g);
    const leaf = plush('#7dbf63', null, 0.7), car = plush('#f08a3c', null, 0.6), app = shiny('#e5484d');
    for (let i = 0; i < 9; i++) { const a = i * 2.3, r = 0.08 + (i % 3) * 0.05; blob(leaf, 0.06, 0.03, 0.05, Math.sin(a) * r, 0.15, Math.cos(a) * r, g).rotation.y = a; }
    for (let i = 0; i < 4; i++) { const a = i * 1.7; const c = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), car, g, Math.sin(a) * 0.1, 0.18, Math.cos(a) * 0.1); c.rotation.z = 1.2; c.rotation.y = a; }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; blob(app, 0.03, 0.03, 0.03, Math.sin(a) * 0.14, 0.17, Math.cos(a) * 0.14, g); }
    return g;
  },
  fishcakes: () => {
    const g = new THREE.Group(); plate(g);
    const fm = plush('#b9773f', TX.plush, 0.7, '#ffd0a0', 0.03);
    [[-0.1, -0.05], [0.1, -0.05], [0, 0.1]].forEach(([x, z]) => blob(fm, 0.09, 0.04, 0.07, x, 0.06, z, g));
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 20), plush('#ffe066', null, 0.4), g, 0.18, 0.04, 0.12);
    blob(plush('#6fae4f', null, 0.7), 0.03, 0.02, 0.05, -0.17, 0.05, 0.12, g);
    return g;
  },
};
Object.assign(ING,{
  berries: () => {const g=new THREE.Group(); for(let i=0;i<5;i++)blob(shiny('#ac4264'),.04,.045,.04,Math.sin(i*2)*.07,.05,Math.cos(i*2)*.07,g);return g;},
  oats: () => labelBox(.18,.24,.12,'#ddb578','ХЛОПЬЯ','#5a402d'),
  curd: () => labelBox(.19,.14,.15,'#ebedf6','ТВОРОГ','#616ba0'),
});
Object.assign(ING_COLOR,{berries:'#b95177',curd:'#f8efdc',oats:'#d1b17b'});
function breakfastDish(id) {
  const g=new THREE.Group();
  const dairy=flat('#fff2d7'), crust=plush('#dba966',TX.plush), berry=shiny('#b94a70');
  if(id==='berrymilk'||id==='parfait'){
    const drink=id==='berrymilk', h=drink?.32:.2;
    mesh(new THREE.CylinderGeometry(.19,.125,h,32),flat(drink?'#d990a9':'#eed9bb'),g,0,h/2,0);
    mesh(new THREE.CylinderGeometry(.18,.18,.015,32),drink?berry:dairy,g,0,h+.005,0);
    for(const x of [-.08,0,.08])blob(berry,.035,.034,.035,x,h+.025,.04,g);
    if(drink)seg(flat('#a0c9ae'),[.09,h,0],[.14,h+.16,0],.012,g);
  }else if(id==='fishbake'){
    mesh(new THREE.BoxGeometry(.52,.085,.36),flat('#839fc0'),g,0,.05,0);
    blob(crust,.24,.055,.16,0,.10,0,g); for(const x of [-.12,0,.12])blob(flat('#83a463'),.036,.012,.02,x,.15,0,g);
  }else{
    plate(g); for(let i=0;i<3;i++){
      const x=Math.sin(i*2.1)*.16,z=Math.cos(i*2.1)*.14;
      if(id==='turnovers')mesh(new THREE.CylinderGeometry(.13,.14,.06,3),crust,g,x,.065,z).rotation.y=i;
      else blob(id==='curdcakes'?dairy:crust,.11,.042,.09,x,.07,z,g);
      if(id==='curdcakes')blob(berry,.03,.027,.03,x,.12,z,g);
      if(id==='oatcookies')for(const dx of [-.045,.025])blob(flat('#83592e'),.014,.008,.014,x+dx,.109,z,g);
    }
  }
  return g;
}
for(const id of ['turnovers','curdcakes','fishbake','oatcookies','berrymilk','parfait'])DISH[id]=()=>breakfastDish(id);
const COOK = { bowl: null, fill: null, spoon: null, n: 0, dish: null, stirring: false };
function cookBowl(x = 0, z = 0.6) {
  const g = new THREE.Group(); g.position.set(x, TOP, z);
  const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * 0.3 + 0.02, -Math.cos(a) * 0.22 + 0.22)); }
  const bm = plush('#ffffff', null, 0.25, '#ffffff'); bm.side = THREE.DoubleSide;
  mesh(new THREE.LatheGeometry(pts, 40), bm, g);
  const st = mesh(new THREE.TorusGeometry(0.315, 0.012, 8, 40), flat('#7fb6e6', 0.4), g, 0, 0.2, 0); st.rotation.x = Math.PI / 2;
  COOK.fill = mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.02, 32), plush('#f3e3c0', null, 0.6), g, 0, 0.04, 0);
  COOK.fill.visible = false;
  COOK.spoon = new THREE.Group(); COOK.spoon.position.set(0, 0.08, 0); g.add(COOK.spoon);
  const sp = mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.55, 8), flat('#c99a6a', 0.6), COOK.spoon, 0.09, 0.22, 0); sp.rotation.z = -0.35;
  COOK.bowl = add(g); COOK.n = 0;
}
function cookAdd(ing) {
  if (!COOK.bowl || !ING[ing]) return;
  const o = ING[ing](), b = COOK.bowl.position;
  o.position.set(b.x + (Math.random() - 0.5) * 0.1, TOP + 1.5, b.z);
  add(o);
  anims.push({ o, kind: 'drop', y0: TOP + 1.5, y1: TOP + 0.08, t0: t, dur: 0.45 });
  const currentBowl=COOK.bowl;
  setTimeout(() => {
    if(COOK.bowl!==currentBowl)return;
    COOK.n++;
    const f = COOK.fill; if (!f) return;
    f.visible = true;
    f.position.y = 0.04 + COOK.n * 0.045;
    f.scale.setScalar(1 + COOK.n * 0.08);
    f.material.color.lerp(C(ING_COLOR[ing]), 1 / COOK.n);
  }, 450);
}
function cookServe(dish, x = 0, z = 0.6) {
  const g = DISH[dish](); g.position.set(x, TOP, z); add(g);
  COOK.dish = g;
  if(!['salad','parfait','berrymilk'].includes(dish))for (let i = 0; i < 2; i++) P.steam(x + (i - 0.5) * 0.15, TOP + 0.35, z);
  anims.push({ o: g, kind: 'pop', t0: t, dur: 0.5 });
}
const COOK_API = {
  bowl: cookBowl, add: cookAdd, serve: cookServe,
  stir(on) { COOK.stirring = on; },
  clear() { if (COOK.bowl) { anims.push({ o: COOK.bowl, kind: 'shrink', t0: t, dur: 0.4 }); COOK.bowl = null; } },
  oven(on) { if (OVEN.door) { OVEN.door.emissiveIntensity = on ? 1.4 : 0; ovenLight.intensity = on ? 1.6 : 0; } },
  eat() { if (COOK.dish) { anims.push({ o: COOK.dish, kind: 'shrink', t0: t + 0.3, dur: 1.4 }); COOK.dish = null; } },
};

/* ---------- занятия в остальных комнатах ---------- */
let FOAM = [], BUBBLES = [];
function duckModel() {
  const g = new THREE.Group(), y = shiny('#ffd84a');
  blob(y, 0.11, 0.08, 0.14, 0, 0.06, 0, g); blob(y, 0.065, 0.065, 0.065, 0, 0.15, 0.08, g);
  const b = mesh(new THREE.ConeGeometry(0.025, 0.06, 10), shiny('#f08a3c'), g, 0, 0.14, 0.16); b.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) blob(shiny('#1a1a1a'), 0.01, 0.012, 0.01, s * 0.03, 0.17, 0.135, g);
  return g;
}
const ROOM_API = {
  /* ванная: пена на герое, смыть душем, уточки */
  foam(id, n = 3) {
    const h = H3[id], p = h.place.position, s = h.place.scale.x, m = plush('#ffffff', TX.fleece, 0.9, '#ffffff', 0.04);
    for (let i = 0; i < n; i++) {
      const r = 0.05 + Math.random() * 0.06;
      const f = blob(m, r, r * 0.85, r, p.x + (Math.random() - 0.5) * 0.7 * s, p.y + h.top * s * (0.35 + Math.random() * 0.6), p.z + 0.15 + Math.random() * 0.25, new THREE.Group());
      add(f.parent); FOAM.push(f.parent);
      anims.push({ o: f.parent, kind: 'pop', t0: t, dur: 0.35 });
    }
    if (Math.random() < 0.6) { const b = sprite(TX.bubble, p.x + (Math.random() - 0.5) * 0.6, p.y + h.top * s * 0.8, p.z + 0.3, 0.12, null); anims.push({ o: b, kind: 'rise', x0: b.position.x, t0: t, life: 3, ph: Math.random() * 6 }); }
  },
  rinse() {
    FOAM.forEach(f => anims.push({ o: f, kind: 'shrink', t0: t + Math.random() * 0.6, dur: 0.5 })); FOAM = [];
    for (let i = 0; i < 26; i++) { const sp = sprite(TX.drop, BATH.x + (Math.random() - 0.5) * 1.4, 2.8, BATH.z + (Math.random() - 0.5) * 0.6, 0.07, null); anims.push({ o: sp, kind: 'drop', y0: 2.8 + Math.random() * 0.6, y1: BATH.water, t0: t + Math.random() * 1.2, dur: 0.55 }); }
  },
  /* уточки падают в переднюю половину ванны; если в ней кто-то сидит — по бокам от него, а не за спину */
  duck() {
    const busy = Object.values(H3).some(h => h.place.visible && Math.abs(h.place.position.x - BATH.x) < 0.6 && Math.abs(h.place.position.z - BATH.z) < 0.4);
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = busy ? BATH.x + side * (0.45 + Math.random() * 0.45) : BATH.x + (Math.random() - 0.5) * 1.6;
    const d = duckModel(); d.position.set(x, 2.4, BATH.z + 0.12 + Math.random() * 0.16); d.rotation.y = (Math.random() - 0.5) * 1.6;
    add(d); anims.push({ o: d, kind: 'duck', y0: 2.4, y1: BATH.water - 0.03, t0: t, dur: 0.6, ph: Math.random() * 6 });
  },
  /* балкон: полив, пузыри, голубь */
  plants: setPlants,
  water() {
    PLANTS.forEach((g, i) => {
      for (let k = 0; k < 8; k++) { const sp = sprite(TX.drop, g.position.x + (Math.random() - 0.5) * 0.4, TOP + 2.0, g.position.z, 0.06, null); anims.push({ o: sp, kind: 'drop', y0: TOP + 1.9 + Math.random() * 0.3, y1: TOP + 1.22, t0: t + i * 0.5 + Math.random() * 0.4, dur: 0.45 }); }
    });
  },
  bubbles(n = 12) {
    for (let i = 0; i < n; i++) {
      const id = STUDIO.toys[i % STUDIO.toys.length], p = H3[id].place.position;
      const sp = sprite(TX.bubble, p.x + (Math.random() - 0.5) * 0.9, p.y + 0.5 + Math.random() * 0.5, p.z + 0.35, 0.32 + Math.random() * 0.2, null);
      anims.push({ o: sp, kind: 'rise', x0: sp.position.x, t0: t + i * 0.35, life: 9 + Math.random() * 3, ph: Math.random() * 6, speed: 0.16 });
      BUBBLES.push(sp);
    }
  },
  pop(x, y) {
    cast(x, y);
    const hit = ray.intersectObjects(BUBBLES.filter(b => b.visible), false)[0];
    if (!hit) return false;
    hit.object.visible = false;
    const s = sprite(TX.soft, hit.object.position.x, hit.object.position.y, hit.object.position.z, 0.25, null);
    anims.push({ o: s, kind: 'shrink', t0: t, dur: 0.25 });
    return true;
  },
  pigeon(on) {
    balconyPigeon.visible = on;
    if (on) { for (let i = 0; i < 6; i++) add(blob(plush('#e6c88f', null, 0.8), 0.015, 0.012, 0.015, 1.85 + Math.random() * 0.3, TOP + 1.0, -1.3 + (Math.random() - 0.5) * 0.06, new THREE.Group()).parent); anims.push({ o: balconyPigeon.userData.head, kind: 'peck', t0: t }); }
  },
  /* кладовая: открыть сундук и показать, что в нём */
  chest(open, itemId) {
    anims.push({ o: CHEST.lid, kind: 'lid', from: CHEST.lid.rotation.x, to: open ? -1.9 : 0, t0: t, dur: 0.6 });
    if(open && itemId && typeof itemId==='object'){
      const it=P.findItem(itemId,0,.5);
      anims.push({o:it,kind:'reveal',y0:TOP+.35,y1:TOP+1,t0:t+.4,dur:.9});
    }
    if (open && itemId && ACC[itemId]) {
      const it = ACC[itemId](); it.scale.multiplyScalar(2.2); it.position.set(0, TOP + 0.35, 0.5); add(it);
      anims.push({ o: it, kind: 'reveal', y0: TOP + 0.35, y1: TOP + 1.25, t0: t + 0.4, dur: 0.9 });
      for (let i = 0; i < 6; i++) { const s = sprite(TX.star, (Math.random() - 0.5) * 0.9, TOP + 0.9 + Math.random() * 0.6, 0.6, 0.14, 'float'); s.material.opacity = 0.9; }
    }
  },
};
/* фото текущей комнаты — для фотобудки в коридоре */
function photo(w, h) {
  renderer.setSize(w, h, false);
  camera.aspect = w / h; fit(camera.aspect); placeCamera();
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  restoreSize();
  return url;
}

/* ---------- вход в комнату: все заходят по очереди ---------- */
let walkCb = null;
const WALK = { manya: 'stomp', shket: 'roll', peng: 'waddle', bober:'stride' };
function walkIn(cb) {
  if(reduce){cb?.();return;}
  ['bober','shket','peng','manya'].forEach((id, i) => {
    const h = H3[id];
    if (!h.place.visible) return;
    const to = h.place.position.clone(), head = h.paws ? 0 : Math.PI / 2;
    h.walk = { from: new THREE.Vector3(-3.7 - i * 0.3, to.y, to.z + .08), to, ry0: head, ry1: h.place.rotation.y, t0: t + i * .43, dur: id==='bober'?1.9:id==='shket'?1.58:1.55, style: WALK[id] };
    h.place.position.copy(h.walk.from); h.place.rotation.y = head;
  });
  walkCb = cb || null;
  if (!Object.values(H3).some(h => h.walk) && cb) cb();
}

/* ---------- комната ---------- */
let skyMats = [], bulbs = [], sun, hemi, lamp, pigeon, ovenLight, curRoom = 'bedroom';
const ROOMS = {}, OVEN = {};
function buildBedroom() {
  const room = new THREE.Group(); scene.add(room);
  const wall = mesh(new THREE.PlaneGeometry(14, 7), flat('#ffffff', 0.85, TX.wallpaper), room, 0, 2.3, -1.6); wall.castShadow = false;
  const floor = mesh(new THREE.PlaneGeometry(18, 20), flat('#ffffff',.88,planks('#be9e82','#b49175',[7,8])), room, 0, -0.4, 0); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  mesh(new THREE.BoxGeometry(4.4, 1.2, 0.14), plush('#ece0d3', TX.plush, 0.9, '#ffffff', 0.01), room, 0, 0.6, -1.5);
  const white = flat('#e9e7e0', 0.85);
  const sheetM = flat('#ffffff', 0.85, TX.sheet); sheetM.color.setScalar(0.93);
  const mattress = mesh(new THREE.BoxGeometry(4.4, 0.4, 2.8), [white, white, sheetM, white, white, white], room, 0, -0.025, -0.1); mattress.castShadow = false;
  const pillowM = plush('#fbfaf6', TX.plush, 0.9, '#ffffff', 0.01);
  for (const x of [-1.05, 1.05]) blob(pillowM, 0.82, 0.24, 0.36, x, 0.35, -1.12, room);
  const duvet = mesh(new THREE.CylinderGeometry(0.2, 0.2, 4.4, 32), plush('#ffffff', null, 0.9, '#ffffff'), room, 0, 0.34, 1.12);
  duvet.material.map = TX.duvet; duvet.rotation.z = Math.PI / 2;
  const winG = makeWindow(room, 1.55, 2.35, '#f0d3a0');
  pigeon = new THREE.Group(); pigeon.position.set(0.3, -0.76, 0.1); winG.add(pigeon);
  const pg = plush('#9aa3b0', TX.plush, 0.8, '#e0e6ee');
  blob(pg, 0.09, 0.07, 0.12, 0, 0, 0, pigeon); blob(pg, 0.055, 0.055, 0.055, 0, 0.09, 0.08, pigeon);
  blob(shiny('#222'), 0.012, 0.012, 0.012, 0.03, 0.1, 0.125, pigeon);
  const beak = mesh(new THREE.ConeGeometry(0.012, 0.04, 8), flat('#d9a65a'), pigeon, 0, 0.085, 0.14); beak.rotation.x = Math.PI / 2;
  const wood = flat('#c79c74', 0.6);
  mesh(new THREE.BoxGeometry(1.2, 0.06, 0.24), wood, room, -1.45, 2.05, -1.46);
  [['#8fb3c9', -1.9, 0.32], ['#e3b46c', -1.8, 0.27], ['#c98b8b', -1.69, 0.36], ['#a9c7a0', -1.58, 0.29]].forEach(([c, x, h]) => mesh(new THREE.BoxGeometry(0.09, h, 0.18), flat(c, 0.7), room, x, 2.08 + h / 2, -1.46));
  mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.18, 24), flat('#d98e6a', 0.7), room, -1.05, 2.17, -1.46);
  const leaf = plush('#7fae6a', null, 0.8, '#d6f0c8');
  for (const [x, y, r] of [[-1.05, 2.42, 0], [-1.12, 2.36, 0.5], [-0.98, 2.36, -0.5]]) blob(leaf, 0.05, 0.14, 0.05, x, y, -1.46, room).rotation.z = r;
  mesh(new THREE.BoxGeometry(0.55, 0.66, 0.05), wood, room, -1.4, 2.85, -1.56);
  mesh(new THREE.PlaneGeometry(0.43, 0.54), flat('#fffaf2', 0.9), room, -1.4, 2.85, -1.53).castShadow = false;
  mesh(new THREE.ShapeGeometry(heartShape(1)), flat('#ef8f8a', 0.6), room, -1.4, 2.84, -1.525).castShadow = false;
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-3.2, 3.9, -1.5), new THREE.Vector3(0, 3.2, -1.3), new THREE.Vector3(3.2, 3.95, -1.5));
  mesh(new THREE.TubeGeometry(curve, 40, 0.008, 6, false), flat('#6f5a4e', 0.6), room).castShadow = false;
  const cols = ['#ffd36b', '#f7a7b8', '#9fe0c8'];
  for (let i = 0; i < 13; i++) {
    const p = curve.getPoint((i + 0.5) / 13);
    const m = new THREE.MeshStandardMaterial({ color: C(cols[i % 3]), emissive: C(cols[i % 3]), emissiveIntensity: 0.2, roughness: 0.4 });
    const b = mesh(new THREE.SphereGeometry(0.045, 16, 12), m, room, p.x, p.y - 0.07, p.z); b.scale.set(1, 1.3, 1); b.castShadow = false;
    bulbs.push(m);
  }
  return room;
}
/* окно с небом, рамой, подоконником и шторками — небо общее для всех окон и меняется со временем суток */
const flurries=[],festiveLights=[];
function snowfall(parent,w,h,x=0,y=0,z=.01){
  const count=w>3?160:38,coords=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    coords[3*i]=w*(rnd()-.5);coords[3*i+1]=h*(rnd()-.5);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(coords,3));
  const snow=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffffff,size:w>3?.032:.019,transparent:true,opacity:.91,depthWrite:false}));
  snow.raycast=()=>{};snow.position.set(x,y,z);parent.add(snow);flurries.push({snow,h});
}
function festive(room){
  const g=new THREE.Group();room.add(g);festiveLights.push(g);
  const c=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-2.8,2.95,-1.34),new THREE.Vector3(0,2.01,-1.32),new THREE.Vector3(2.8,2.95,-1.34));
  mesh(new THREE.TubeGeometry(c,32,.009,5),flat('#45574b'),g).castShadow=false;
  for(let i=0;i<17;i++){
    const p=c.getPoint((i+.5)/17);
    const color=C(['#ffe09a','#f7a3a2','#81dbbe'][i%3]);
    const m=new THREE.MeshStandardMaterial({color,emissive:color});
    const b=mesh(new THREE.SphereGeometry(.041,10,7),m,g,p.x,p.y-.037,p.z);
    b.scale.y=1.48;b.castShadow=false;bulbs.push(m);
  }
}
function makeWindow(parent, x, y, curtain, w = 1.3, h = 1.5) {
  const winG = new THREE.Group(); winG.position.set(x, y, -1.56); parent.add(winG);
  const sm = new THREE.MeshBasicMaterial({ map: skyMats[0] ? skyMats[0].map : skyTex('day') });
  skyMats.push(sm);
  snowfall(winG,w,h);
  winG.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm));
  const frameM = flat('#fbf7f0', 0.5);
  for (const [fw, fh, fx, fy] of [[w + 0.12, 0.07, 0, h / 2 + 0.03], [w + 0.12, 0.07, 0, -h / 2 - 0.03], [0.07, h + 0.1, -w / 2 - 0.03, 0], [0.07, h + 0.1, w / 2 + 0.03, 0], [0.05, h, 0, 0], [w, 0.05, 0, 0.05]]) mesh(new THREE.BoxGeometry(fw, fh, 0.06), frameM, winG, fx, fy, 0.03);
  mesh(new THREE.BoxGeometry(w + 0.4, 0.07, 0.2), frameM, winG, 0, -h / 2 - 0.1, 0.08);
  const curtM = plush(curtain, TX.plush, 0.9, '#fff3dc', 0.01);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.28, h + 0.45, 0.05), curtM, winG, s * (w / 2 + 0.17), 0.03, 0.12);
  return winG;
}
/* кухня: плитка, стол в клетчатой скатерти (на нём сидят герои), гарнитур с духовкой, холодильник с рисунком */
function buildKitchen() {
  const room = new THREE.Group(); scene.add(room);
  TX.tiles = canvasTex(128, 128, (c, w) => {
    c.fillStyle = '#eef3ef'; c.fillRect(0, 0, w, w); c.strokeStyle = '#cfdcd4'; c.lineWidth = 3;
    for (let y = 0; y <= w; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); const off = (y / 32) % 2 ? 32 : 0; for (let x = off; x <= w; x += 64) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); } }
  }, [12, 6]);
  TX.check = canvasTex(64, 64, (c, w) => { c.fillStyle = '#fbf6f0'; c.fillRect(0, 0, w, w); c.fillStyle = 'rgba(214,80,80,.5)'; c.fillRect(0, 0, 32, w); c.fillRect(0, 0, w, 32); }, [9, 6]);
  mesh(new THREE.PlaneGeometry(14, 7), flat('#ffffff', 0.6, TX.tiles), room, 0, 2.3, -1.6).castShadow = false;
  const floor = mesh(new THREE.PlaneGeometry(14, 10), flat('#c49a72', 0.8), room, 0, -0.4, 0); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const cloth = flat('#ffffff', 0.9, TX.check);
  mesh(new THREE.BoxGeometry(4.4, 0.12, 2.6), cloth, room, 0, TOP - 0.06, 0.1).castShadow = false;
  const cab = flat('#9fc7b4', 0.6), wood = flat('#d9b48f', 0.5);
  const handleM = new THREE.MeshStandardMaterial({ color: C('#c9ccd1'), metalness: 0.8, roughness: 0.3 }); MATS.push(handleM);
  mesh(new THREE.BoxGeometry(3.4, 1.45, 0.55), cab, room, 0.45, 0.3, -1.32);
  mesh(new THREE.BoxGeometry(3.5, 0.07, 0.62), wood, room, 0.45, 1.06, -1.3);
  for (const x of [0.25, 1.15, 1.9]) { mesh(new THREE.BoxGeometry(0.02, 1.2, 0.01), flat('#86b29e'), room, x - 0.05, 0.35, -1.04); mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), handleM, room, x + 0.1, 0.75, -1.02); }
  OVEN.door = new THREE.MeshStandardMaterial({ color: C('#2b2b31'), emissive: C('#ff8a3c'), emissiveIntensity: 0, roughness: 0.2, metalness: 0.2 }); MATS.push(OVEN.door);
  mesh(new THREE.BoxGeometry(0.85, 0.55, 0.03), flat('#e9ecef', 0.4), room, -0.6, 0.55, -1.035);
  mesh(new THREE.BoxGeometry(0.7, 0.36, 0.02), OVEN.door, room, -0.6, 0.53, -1.015);
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 8), handleM, room, -0.6, 0.76, -0.995).rotation.z = Math.PI / 2;
  ovenLight = new THREE.PointLight(C('#ff9a4a'), 0, 2.5, 2); ovenLight.position.set(-0.6, 0.55, -0.8); room.add(ovenLight);
  mesh(new THREE.BoxGeometry(0.85, 2.6, 0.7), plush('#bfe3d6', null, 0.35, '#ffffff'), room, -1.85, 0.9, -1.25);
  mesh(new THREE.BoxGeometry(0.86, 0.02, 0.71), flat('#9cc9b8'), room, -1.85, 1.55, -1.25);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8), handleM, room, -1.5, 1.85, -0.88);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), handleM, room, -1.5, 1.05, -0.88);
  [['#ef6f78', -2.05, 2.0], ['#ffd36b', -1.75, 2.15], ['#7fb6e6', -1.95, 1.75]].forEach(([c, x, y]) => { mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 16), flat(c, 0.5), room, x, y, -0.89).rotation.x = Math.PI / 2; });
  const pic = textTex(['Шкет', 'Маня', 'Пингвин'], 128, 160, { size: 26, color: '#5a7fb5', bg: '#fffdf6' });
  mesh(new THREE.PlaneGeometry(0.34, 0.42), new THREE.MeshStandardMaterial({ map: pic }), room, -1.85, 1.2, -0.893).castShadow = false;
  mesh(new THREE.BoxGeometry(2.1, 0.75, 0.38), cab, room, -0.2, 2.75, -1.42);
  for (const x of [-0.75, 0.3]) mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.1, 8), handleM, room, x, 2.5, -1.22);
  makeWindow(room, 1.45, 2.25, '#f2b8b0', 1.1, 1.2);
  const kettle = plush('#ef8f8a', null, 0.3, '#ffd0cc');
  blob(kettle, 0.18, 0.15, 0.18, 0.85, 1.25, -1.3, room);
  mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.16, 10), kettle, room, 1.05, 1.3, -1.3).rotation.z = -0.9;
  [['#f6c6cf', 1.25], ['#a9cbe0', 1.45]].forEach(([c, x]) => mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.13, 16), plush(c, null, 0.3), room, x, 1.16, -1.25));
  mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.14, 16), flat('#d98e6a'), room, 1.95, 1.17, -1.32);
  blob(plush('#7fae6a', null, 0.8), 0.1, 0.14, 0.1, 1.95, 1.33, -1.32, room);
  mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.4, 6), flat('#555555'), room, 0, 4.1, 0.1);
  const shade = mesh(new THREE.ConeGeometry(0.32, 0.26, 32, 1, true), plush('#ffd36b', null, 0.6), room, 0, 3.3, 0.1); shade.material.side = THREE.DoubleSide;
  return room;
}
/* пол на уровне TOP — в комнатах без кровати герои стоят на нём */
function floorAt(room, tex, color = '#ffffff') {
  const m = mesh(new THREE.PlaneGeometry(6, 4.2), flat(color, 0.8, tex), room, 0, TOP, -0.1);
  m.rotation.x = -Math.PI / 2; m.castShadow = false;
  const front = mesh(new THREE.BoxGeometry(6, 0.6, 0.05), flat('#e6dccf', 0.9), room, 0, TOP - 0.3, 2.0); front.castShadow = false;
  return m;
}
function backWall(room, tex) { mesh(new THREE.PlaneGeometry(14, 7), flat('#ffffff', 0.8, tex), room, 0, 2.3, -1.6).castShadow = false; }
function planks(color, line, rep) {
  return canvasTex(128, 128, (c, w) => { c.fillStyle = color; c.fillRect(0, 0, w, w); c.strokeStyle = line; c.lineWidth = 3; for (let y = 0; y <= w; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); const x = (y / 32) % 2 ? 40 : 96; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); } }, rep);
}
/* ванная: голубая плитка, ванна с водой у стены, зеркало, полотенца на крючках */
const BATH = { water: TOP + 0.52, x: 0, z: -0.85 };
function buildBath() {
  const room = new THREE.Group(); scene.add(room);
  TX.bathTiles = canvasTex(128, 128, (c, w) => { c.fillStyle = '#e3f1f7'; c.fillRect(0, 0, w, w); c.strokeStyle = '#b9d7e4'; c.lineWidth = 3; for (let i = 0; i <= w; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, w); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } }, [14, 7]);
  TX.bathFloor = canvasTex(64, 64, (c, w) => { c.fillStyle = '#f2f5f6'; c.fillRect(0, 0, w, w); c.fillStyle = '#d6e2e8'; c.fillRect(0, 0, 32, 32); c.fillRect(32, 32, 32, 32); }, [10, 7]);
  backWall(room, TX.bathTiles);
  floorAt(room, TX.bathFloor);
  const porcelain = shiny('#fbfbfa');
  mesh(new THREE.BoxGeometry(2.2, 0.56, 0.95), porcelain, room, BATH.x, TOP + 0.28, BATH.z);
  for (const s of [-1, 1]) blob(porcelain, 0.12, 0.28, 0.48, BATH.x + s * 1.1, TOP + 0.28, BATH.z, room);
  const water = new THREE.MeshPhysicalMaterial({ color: C('#9fd6e8'), roughness: 0.05, transparent: true, opacity: 0.9, clearcoat: 1 }); MATS.push(water);
  const wtop = mesh(new THREE.PlaneGeometry(2.0, 0.78), water, room, BATH.x, BATH.water, BATH.z); wtop.rotation.x = -Math.PI / 2; wtop.castShadow = false;
  const gold = new THREE.MeshStandardMaterial({ color: C('#e9b949'), metalness: 0.9, roughness: 0.3 }); MATS.push(gold);
  for (const [x, z] of [[-0.95, -0.45], [0.95, -0.45], [-0.95, 0.4], [0.95, 0.4]]) blob(gold, 0.06, 0.06, 0.06, BATH.x + x, TOP + 0.03, BATH.z + z, room);
  const chrome = new THREE.MeshStandardMaterial({ color: C('#d4d8de'), metalness: 1, roughness: 0.15 }); MATS.push(chrome);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 12), chrome, room, -0.95, TOP + 0.75, -1.35);
  const spout = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 12), chrome, room, -0.82, TOP + 1.0, -1.35); spout.rotation.z = Math.PI / 2;
  const mirror = new THREE.MeshStandardMaterial({ color: C('#e9f2f6'), metalness: 1, roughness: 0.05, envMapIntensity: 1.2 }); MATS.push(mirror);
  const mr = mesh(new THREE.CircleGeometry(0.5, 40), mirror, room, -1.35, 2.35, -1.58); mr.castShadow = false;
  const fr = mesh(new THREE.TorusGeometry(0.5, 0.045, 12, 48), gold, room, -1.35, 2.35, -1.57); fr.castShadow = false;
  [['#f6c6cf', 1.15], ['#bfe3d6', 1.65]].forEach(([c, x]) => {
    mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), chrome, room, x, 2.55, -1.52).rotation.x = Math.PI / 2;
    const tw = blob(plush(c, TX.plush, 0.95, '#ffffff', 0.03), 0.2, 0.42, 0.06, x, 2.15, -1.5, room); tw.rotation.z = 0.05;
  });
  mesh(new THREE.BoxGeometry(0.9, 0.04, 0.22), flat('#ffffff', 0.4), room, 1.4, 1.65, -1.48);
  [['#ef8f8a', 1.1, 0.26], ['#9fc1e6', 1.3, 0.2], ['#ffd36b', 1.5, 0.3], ['#c7a4f0', 1.7, 0.22]].forEach(([c, x, h]) => mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 16), shiny(c), room, x, 1.67 + h / 2, -1.48));
  const mat = mesh(new THREE.BoxGeometry(1.4, 0.015, 0.7), plush('#c7a4f0', TX.plush, 0.95, '#efe0ff', 0.03), room, 0, TOP + 0.008, 0.35); mat.castShadow = false;
  return room;
}
/* балкон: дощатый пол, перила, за ними небо с городом (то же небо, что и в окнах), ящики с цветами */
const PLANTS = [];
let balconyPigeon;
function buildBalcony() {
  const room = new THREE.Group(); scene.add(room);
  const sm = new THREE.MeshBasicMaterial({ map: skyMats[0] ? skyMats[0].map : skyTex('day') }); skyMats.push(sm);
  snowfall(room,8,5.8,0,2.5,-1.96);
  mesh(new THREE.PlaneGeometry(20, 12), sm, room, 0, 3.4, -4).castShadow = false;
  floorAt(room, planks('#c99a6a', '#a87a4a', [6, 4]));
  const white = flat('#fbf7f0', 0.5);
  mesh(new THREE.BoxGeometry(5.2, 0.08, 0.12), white, room, 0, TOP + 0.95, -1.3);
  mesh(new THREE.BoxGeometry(5.2, 0.05, 0.08), white, room, 0, TOP + 0.15, -1.3);
  for (let x = -2.5; x <= 2.5; x += 0.25) mesh(new THREE.BoxGeometry(0.04, 0.8, 0.04), white, room, x, TOP + 0.55, -1.3);
  const wallT = canvasTex(64, 64, (c, w) => { c.fillStyle = '#efe0d2'; c.fillRect(0, 0, w, w); c.fillStyle = '#e4d2c2'; for (let i = 0; i < 40; i++) c.fillRect(rnd() * w, rnd() * w, 3, 3); }, [4, 4]);
  const side = mesh(new THREE.PlaneGeometry(4, 6), flat('#ffffff', 0.9, wallT), room, -2.65, 2.4, -0.3); side.rotation.y = Math.PI / 2; side.castShadow = false;
  const pot = flat('#d98e6a', 0.7), soil = flat('#6b4a32', 0.9);
  [-1.4, 0, 1.4].forEach(x => {
    mesh(new THREE.BoxGeometry(0.62, 0.22, 0.28), pot, room, x, TOP + 1.1, -1.3);
    mesh(new THREE.BoxGeometry(0.56, 0.02, 0.22), soil, room, x, TOP + 1.21, -1.3).castShadow = false;
    const g = new THREE.Group(); g.position.set(x, TOP + 1.22, -1.3); room.add(g); PLANTS.push(g);
  });
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-2.6, 3.0, -1.2), new THREE.Vector3(0, 2.5, -1.0), new THREE.Vector3(2.6, 3.0, -1.2));
  mesh(new THREE.TubeGeometry(curve, 30, 0.008, 6, false), flat('#6f5a4e', 0.6), room).castShadow = false;
  for (let i = 0; i < 11; i++) { const p = curve.getPoint((i + 0.5) / 11); const m = new THREE.MeshStandardMaterial({ color: C(['#ffd36b', '#f7a7b8', '#9fe0c8'][i % 3]), emissive: C(['#ffd36b', '#f7a7b8', '#9fe0c8'][i % 3]), emissiveIntensity: 0.2 }); mesh(new THREE.SphereGeometry(0.045, 12, 10), m, room, p.x, p.y - 0.07, p.z).castShadow = false; bulbs.push(m); }
  balconyPigeon = makePigeon(); balconyPigeon.position.set(2.0, TOP + 1.0, -1.3); balconyPigeon.rotation.y = -0.6; balconyPigeon.scale.setScalar(2); balconyPigeon.visible = false; room.add(balconyPigeon);
  setPlants([0, 0, 0]);
  return room;
}
function makePigeon() {
  const p = new THREE.Group();
  const pg = plush('#9aa3b0', TX.plush, 0.8, '#e0e6ee');
  blob(pg, 0.09, 0.07, 0.12, 0, 0, 0, p); const head = blob(pg, 0.055, 0.055, 0.055, 0, 0.09, 0.08, p);
  blob(shiny('#222222'), 0.012, 0.012, 0.012, 0.03, 0.1, 0.125, p);
  const bk = mesh(new THREE.ConeGeometry(0.012, 0.04, 8), flat('#d9a65a'), p, 0, 0.085, 0.14); bk.rotation.x = Math.PI / 2;
  p.userData.head = head;
  return p;
}
/* цветы растут по уровням 0–5: росток → листья → бутон → цветок */
function setPlants(levels) {
  const colors = ['#f28aa0', '#ffd36b', '#c7a4f0'];
  PLANTS.forEach((g, i) => {
    g.children.slice().forEach(c => { g.remove(c); });
    const lv = Math.max(0, Math.min(5, levels[i] || 0)), stem = flat('#4f8c3c', 0.7), leaf = plush('#7fbf63', null, 0.7, '#d6f0c8');
    for (let k = 0; k < 3; k++) {
      const x = (k - 1) * 0.17, h = 0.06 + lv * 0.07 + (k === 1 ? 0.04 : 0);
      seg(stem, [x, 0, 0], [x, h, 0], 0.012, g);
      for (let l = 0; l < Math.min(lv + 1, 3); l++) { const y = h * (0.35 + l * 0.22); const lf = blob(leaf, 0.04, 0.012, 0.022, x + (l % 2 ? 0.035 : -0.035), y, 0, g); lf.rotation.z = l % 2 ? -0.5 : 0.5; }
      if (lv >= 3) { const r = lv >= 5 ? 0.075 : lv === 4 ? 0.06 : 0.035; const fm = plush(colors[i], null, 0.6, '#ffffff'); for (let p = 0; p < (lv >= 4 ? 5 : 1); p++) { const a = p / 5 * Math.PI * 2; blob(fm, r * 0.6, r * 0.6, r * 0.3, x + (lv >= 4 ? Math.cos(a) * r * 0.6 : 0), h + (lv >= 4 ? Math.sin(a) * r * 0.6 : 0.02), 0.01, g); } if (lv >= 4) blob(plush('#ffd36b', null, 0.6), r * 0.35, r * 0.35, r * 0.2, x, h, 0.03, g); }
    }
  });
}
/* коридор: обои в полоску, входная дверь, вешалка с куртками и шарфом, большое зеркало, дорожка */
function buildHall() {
  const room = new THREE.Group(); scene.add(room);
  backWall(room, canvasTex(64, 64, (c, w) => { c.fillStyle = '#f1e4d2'; c.fillRect(0, 0, w, w); c.fillStyle = '#e8d6bf'; c.fillRect(0, 0, 16, w); c.fillRect(32, 0, 6, w); }, [20, 7]));
  floorAt(room, planks('#b98a5c', '#99703f', [6, 4]));
  const wood = plush('#a8774a', TX.plush, 0.6, '#e8c49a', 0.01);
  mesh(new THREE.BoxGeometry(1.0, 2.2, 0.08), wood, room, 1.35, TOP + 1.1, -1.55);
  for (const [w, h, y] of [[0.75, 0.75, 1.55], [0.75, 0.85, 0.6]]) mesh(new THREE.BoxGeometry(w, h, 0.02), plush('#b98a5c', TX.plush, 0.6, '#f0d0a8', 0.01), room, 1.35, TOP + y, -1.5);
  const gold = new THREE.MeshStandardMaterial({ color: C('#e9b949'), metalness: 0.9, roughness: 0.3 }); MATS.push(gold);
  blob(gold, 0.045, 0.045, 0.045, 1.72, TOP + 1.05, -1.46, room);
  blob(gold, 0.02, 0.02, 0.01, 1.35, TOP + 1.55, -1.49, room);
  const mirror = new THREE.MeshStandardMaterial({ color: C('#e9f2f6'), metalness: 1, roughness: 0.05, envMapIntensity: 1.2 }); MATS.push(mirror);
  mesh(new THREE.BoxGeometry(0.9, 1.9, 0.04), plush('#f4e7d4', null, 0.5), room, -1.25, TOP + 1.2, -1.57);
  mesh(new THREE.PlaneGeometry(0.75, 1.75), mirror, room, -1.25, TOP + 1.2, -1.545).castShadow = false;
  mesh(new THREE.BoxGeometry(1.0, 0.08, 0.1), wood, room, 0.05, TOP + 2.0, -1.54);
  [['#7fa9c4', -0.25], ['#e5a46a', 0.35]].forEach(([c, x]) => { blob(gold, 0.025, 0.025, 0.06, x, TOP + 1.95, -1.48, room); blob(plush(c, TX.plush, 0.9, '#ffffff'), 0.2, 0.42, 0.12, x, TOP + 1.55, -1.45, room); });
  const scarf = plush('#ffffff', null, 0.9); scarf.map = TX.stripes;
  blob(scarf, 0.06, 0.4, 0.04, 0.05, TOP + 1.6, -1.44, room);
  const rug = mesh(new THREE.BoxGeometry(1.1, HALL_RUG_THICKNESS, 2.4), plush('#c0504d', TX.plush, 0.95, '#ffb0a8', 0.03), room, 0, HALL_RUG_Y, 0.1); rug.castShadow = false;
  [[-2.0, '#5a7fb5'], [-1.75, '#ef8f8a']].forEach(([x, c]) => { for (const dz of [-0.07, 0.07]) blob(plush(c, null, 0.6), 0.1, 0.06, 0.05, x, TOP + 0.06, -1.25 + dz, room); });
  return room;
}
/* кладовая: тёплая лампочка, полки с банками и коробками, метла и сундук с сюрпризом посередине */
const CHEST = {};
function buildPantry() {
  const room = new THREE.Group(); scene.add(room);
  backWall(room, planks('#d9c2a3', '#bfa483', [12, 6]));
  floorAt(room, planks('#a8774a', '#8a5e35', [6, 4]));
  const shelfM = plush('#b98a5c', TX.plush, 0.7, '#f0d0a8', 0.01);
  [1.2, 1.9, 2.6].forEach((y, r) => {
    mesh(new THREE.BoxGeometry(3.6, 0.06, 0.35), shelfM, room, 0, TOP + y, -1.42);
    for (let i = 0; i < 7; i++) {
      const x = -1.55 + i * 0.5 + (r % 2) * 0.2;
      if ((i + r) % 3 === 0) mesh(new THREE.BoxGeometry(0.34, 0.28, 0.26), plush('#d8a46a', TX.plush, 0.9, '#f2d0a8', 0.02), room, x, TOP + y + 0.17, -1.42);
      else { const jar = new THREE.MeshPhysicalMaterial({ color: C(['#f7a23b', '#e5484d', '#7fbf63', '#ffd36b'][(i + r) % 4]), roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.85 }); MATS.push(jar); mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 16), jar, room, x, TOP + y + 0.14, -1.42); mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 16), flat('#fbf7f0'), room, x, TOP + y + 0.27, -1.42); }
    }
  });
  const broom = new THREE.Group(); broom.position.set(-2.1, TOP, -1.2); broom.rotation.z = -0.15; room.add(broom);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 8), shelfM, broom, 0, 0.95, 0);
  mesh(new THREE.ConeGeometry(0.18, 0.35, 16), plush('#e3c27a', TX.plush, 0.95), broom, 0, 0.17, 0);
  mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.3, 6), flat('#555555'), room, 0, 4.05, 0.2);
  const bulb = mesh(new THREE.SphereGeometry(0.1, 16, 12), new THREE.MeshBasicMaterial({ color: C('#fff1c4') }), room, 0, 3.35, 0.2); bulb.castShadow = false;
  const pl = new THREE.PointLight(C('#ffcf87'), 0.9, 6, 2); pl.position.set(0, 3.2, 0.2); room.add(pl);
  // сундук: корпус и крышка на шарнире
  const chest = new THREE.Group(); chest.position.set(0, TOP, 0.5); room.add(chest);
  const cw = plush('#b9773f', TX.plush, 0.6, '#f0c090', 0.02), band = new THREE.MeshStandardMaterial({ color: C('#e9b949'), metalness: 0.8, roughness: 0.35 }); MATS.push(band);
  mesh(new THREE.BoxGeometry(0.9, 0.45, 0.55), cw, chest, 0, 0.225, 0);
  for (const x of [-0.3, 0.3]) mesh(new THREE.BoxGeometry(0.06, 0.46, 0.56), band, chest, x, 0.225, 0);
  const lid = new THREE.Group(); lid.position.set(0, 0.45, -0.275); chest.add(lid);
  const lidMesh = mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.9, 24, 1, false, 0, Math.PI), cw, lid, 0, 0, 0.275); lidMesh.rotation.z = Math.PI / 2;
  blob(band, 0.05, 0.06, 0.02, 0, 0.0, 0.56, lid);
  CHEST.group = chest; CHEST.lid = lid;
  return room;
}
function setRoom(id) {
  curRoom = ROOMS[id] ? id : 'bedroom';
  Object.keys(ROOMS).forEach(k => { ROOMS[k].visible = k === curRoom; });
}
const TOD = {
  morning: { hemi: [0.5, '#fff0e0', '#c9b0a0'], sun: [1.7, '#ffd9b0'], lamp: 0, bulbs: 0.15, env: 0.45, exp: 0.92 },
  day: { hemi: [0.52, '#fff7ec', '#c9b6a6'], sun: [1.85, '#fff1dc'], lamp: 0, bulbs: 0.15, env: 0.48, exp: 0.9 },
  evening: { hemi: [0.34, '#ffd9c0', '#8a6f66'], sun: [1.2, '#ffa36b'], lamp: 1.2, bulbs: 1.6, env: 0.32, exp: 0.95 },
  night: { hemi: [0.16, '#8d97d6', '#2a2440'], sun: [0.45, '#8fa2ff'], lamp: 2.6, bulbs: 2.4, env: 0.16, exp: 1.05 },
};
let curTod = '', curSnow = false;
function setTod(t, snow = false) {
  const L = TOD[t] || TOD.day;
  hemi.intensity = L.hemi[0]; hemi.color.copy(C(L.hemi[1])); hemi.groundColor.copy(C(L.hemi[2]));
  sun.intensity = L.sun[0]; sun.color.copy(C(L.sun[1]));
  lamp.intensity = L.lamp;
  bulbs.forEach(m => { m.emissiveIntensity = L.bulbs; });
  MATS.forEach(m => { m.envMapIntensity = m.roughness < 0.3 ? L.env * 1.8 : L.env; });
  renderer.toneMappingExposure = L.exp;
  if (t !== curTod || snow !== curSnow) {
    const old = skyMats[0] && skyMats[0].map, tex = skyTex(t, snow);
    skyMats.forEach(m => { m.map = tex; m.needsUpdate = true; });
    if (old) old.dispose();
  }
  for(const {snow:layer} of flurries)layer.visible=!!snow;
  for(const g of festiveLights)g.visible=!!snow;
  curTod = t; curSnow = snow;
}

/* ---------- сборка сцены ---------- */
let skyOpt = {};
const API = {
  TOP, P, huntLayout,
  focusCorner() { cornerFocus=true; },
  sleepGift(id,item){
    const toy=H3[id];
    if(item.kind==='pillow'){
      const head=toy.head.getWorldPosition(new THREE.Vector3());
      const cushion=P.findItem(item,head.x,head.z);
      const headBox=new THREE.Box3().setFromObject(toy.head.children[0]);
      const top=new THREE.Box3().setFromObject(cushion).max.y;
      if(headBox.min.y<top)toy.place.position.y+=top-headBox.min.y-.016;
    }else{
      const center=new THREE.Box3().setFromObject(toy.place).getCenter(new THREE.Vector3());
      const blanket=P.findItem(item,center.x,center.z);
      // Плед лежит под игрушкой во время сна, включая её анимацию дыхания.
      const height=new THREE.Box3().setFromObject(blanket).max.y;
      const body=new THREE.Box3().setFromObject(toy.place);
      toy.place.position.y+=Math.max(0,height-body.min.y);
    }
    toy.place.updateMatrixWorld(true);
  },
  giftRest(key) {
    const item=handmade.find(f=>f.id===key)||handmade.find(STUDIO.isBedding);
    if(!item){pose('peng',{eyes:'closed',lie:'side',anim:'sleep'});return;}
    cornerFocus=true;
    for(const id of [...STUDIO.toys,'veta'])pose(id,{visible:false});
    const location=roomGifts.find(e=>e.item.id===item.id);
    let p=location;
    if(!p){
      for(const z of [0,.55,-.55])for(const x of [0,-.8,.8,-1.4,1.4]){
        if(!p)p=cornerPosition(item,{x,z,turn:0},roomGifts);
      }
    }
    if(!p){cornerFocus=false;p={x:0,z:0};}
    const floor=cornerFocus?CORNER.y:TOP, z=p.z+(cornerFocus?CORNER.z:0);
    const lift=(location?cornerPosition(item,p,roomGifts)?.lift:p.lift)||0;
    if(!location){
      const gift=P.findItem(item,p.x,z);gift.position.y=floor+lift;
    }
    pose(item.owner,{x:p.x,z,y:floor,s:.53,lie:'side',eyes:'closed',anim:'sleep'});
    const toy=H3[item.owner],base=new THREE.Box3().setFromObject(toy.place);
    if(item.kind==='pillow')restOnCushion(toy,p.x,z,floor,floor+lift+.25);
    else toy.place.position.y+=floor+lift+.05-base.min.y;
    if(cornerFocus)napFocus={x:p.x+.15,z};
    P.zzz(p.x,floor+.8,z);
  },
  pose, sky(o) { Object.assign(skyOpt, o); },
  aim(dy) { aim = dy; },                 // опустить или поднять взгляд камеры на эту сцену
  heroPos(id) { return H3[id].place.position.clone(); },
};
/* старые предметы убираем вместе с геометрией, материалами и надписями, чтобы память не копилась */
function dispose(root) {
  const mats = new Set();
  root.traverse(o => {
    if (o.geometry && o.geometry !== SPH) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
  });
  mats.forEach(m => { if (m.map && !Object.values(TX).includes(m.map)) m.map.dispose(); m.dispose(); });
  for (let i = MATS.length - 1; i >= 0; i--) if (mats.has(MATS[i])) MATS.splice(i, 1);
}
function stage(setup, ctx, room = 'bedroom') {
  setRoom(room);
  const wasCorner=cornerFocus;
  cornerFocus=false;napFocus=null;
  cornerMeshes.clear();
  huntTargets = [];firTargets=[];
  peekingToy = null;
  Object.values(H3).forEach(h => { h.walk = null; });
  walkCb = null;
  Object.assign(COOK, { bowl: null, fill: null, spoon: null, n: 0, dish: null, stirring: false });
  FOAM = []; BUBBLES = [];
  if (balconyPigeon) balconyPigeon.visible = false;
  if (CHEST.lid) CHEST.lid.rotation.x = 0;
  if (OVEN.door) { OVEN.door.emissiveIntensity = 0; ovenLight.intensity = 0; }
  props.children.slice().forEach(c => { props.remove(c); dispose(c); });
  Object.values(H3).forEach(h => (h.acc || []).forEach(a => { if (a.parent) a.parent.remove(a); dispose(a); }));
  Object.values(H3).forEach(h => { h.acc = []; });
  anims = [];
  skyOpt = {};
  aim = 0;
  // Авторские сценки со старым составом сохраняют свою расстановку. В комнатах семью ставит LAYOUT.
  Object.keys(H3).forEach(id => { pose(id, {}); if (H3[id].guest || H3[id].cameo) H3[id].place.visible = H3[id].shade.visible = false; });
  if (setup) setup(API, ctx);
  if(room==='bedroom' && (roomGifts.length || cornerFocus)) drawCorner(roomGifts);
  if(wasCorner || cornerFocus){
    target.x=napFocus?.x||0;
    target.z=napFocus?.z??(cornerFocus?CORNER.z:-.1);
    az=azV=0;el=napFocus?.60:cornerFocus?.95:.34;aimNow=aim;fit(camera.aspect);placeCamera();
  }
  if(room==='bedroom'&&homeItems.lamp==='starLamp'&&!roomGifts.some(e=>e.item.id==='starLamp'))P.findItem({kind:'lamp',color:'#df9a5f'},-1.68,-.87);
  pigeon.visible = !!skyOpt.pigeon;
  const season=ctx.now && [11,0,1].includes(ctx.now.getMonth());
  setTod(skyOpt.tod || ctx.tod, skyOpt.snow??season);
}

/* ---------- камера ---------- */
const target = new THREE.Vector3(0, 0.95, -0.1);
let az = 0, el = 0.34, azV = 0, dist = 7;
// baseTy — прицел по размеру кадра; aim — сдвиг, который просит сцена (утром взгляд ниже, на пол)
let baseTy = 0.95, aim = 0, aimNow = 0;
function frame() {
  const r = box.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  renderer.setSize(W, H);
  camera.aspect = W / H;
  fit(camera.aspect);
}
function fit(aspect) {
  const half = Math.tan(camera.fov * Math.PI / 360);
  // узкий кадр — камера дальше и прицел выше (чтобы внизу не было пустого пола);
  // низкий широкий (когда открыта шторка) — камера ближе, чтобы герои не мельчили
  dist = Math.max(4.7, 1.85 / (half * aspect));
  baseTy = Math.max(0.95, 0.9 + (dist - 5.6) * 0.45);
  if(cornerFocus){
    dist=napFocus?Math.max(2.35,1.04/(half*aspect)):Math.max(3.5,2.24/(half*aspect));
    baseTy=CORNER.y+(napFocus?.22:0);
  }
  target.y = baseTy + aimNow;
  camera.updateProjectionMatrix();
}
function placeCamera() {
  camera.position.set(target.x + Math.sin(az) * dist * Math.cos(el), target.y + Math.sin(el) * dist, target.z + Math.cos(az) * dist * Math.cos(el));
  camera.lookAt(target);
}

/* ---------- выбор героя пальцем, позиция на экране ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3();
function cast(x, y) {
  const r = box.getBoundingClientRect();
  ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
function pickHero(x, y) {
  cast(x, y);
  const hit = ray.intersectObjects(Object.values(H3).filter(h => h.place.visible).map(h => h.place), true)[0];
  if (!hit) return null;
  let o = hit.object;
  while (o && !o.userData.hero) o = o.parent;
  return o ? o.userData.hero : null;
}
function shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
function pickPoint(x, y) {
  cast(x, y);
  const hit = ray.intersectObjects(scene.children, true).find(i => i.object.type === 'Mesh' && shown(i.object));
  return hit ? hit.point : null;
}
function heroScreen(id) {
  const h = H3[id];
  h.head.getWorldPosition(tmp);
  tmp.y += 0.45 * h.place.scale.y;
  tmp.project(camera);
  const r = box.getBoundingClientRect();
  return { x: r.left + (tmp.x * 0.5 + 0.5) * r.width, y: r.top + (-tmp.y * 0.5 + 0.5) * r.height };
}
function react(id, kind) { const h = H3[id]; h.sqv += kind === 'chomp' ? 2 : 3.2; if (kind === 'hop') h.hop = 0.6; }

/* ---------- снимок сцены для альбома ---------- */
function snapshot(setup, ctx, w, h, view, type = 'image/jpeg') {
  stage(setup, ctx);
  const saveAz = az; az = 0;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; fit(camera.aspect);
  target.y = baseTy + aim;
  if (view) { dist = view.dist; target.y = view.ty; }      // крупный план — для иконки
  placeCamera();
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL(type, 0.85);
  az = saveAz;
  return url;
}
function restoreSize() { renderer.setSize(W, H); camera.aspect = W / H; fit(camera.aspect); }

/* ---------- жизнь ---------- */
const frameCbs = [];
let clock, t = 0, dragging = false, paused = false;
function tick() {
  if (paused) { clock.getDelta(); requestAnimationFrame(tick); return; }
  const dt = Math.min(clock.getDelta(), 0.05); t += dt;
  if(curSnow&&!reduce){
    for(const {snow,h} of flurries){
      if(!shown(snow))continue;
      const pos=snow.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i)-dt*(.083+(i%7)*.016)*h;
        pos.setY(i,y< -h/2?y+h:y);
      }
      pos.needsUpdate=true;
    }
    const intensity=(TOD[curTod]||TOD.day).bulbs;
    bulbs.forEach((m,i)=>{m.emissiveIntensity=intensity*(1+.35*Math.sin(2*t+i*1.6));});
  }
  if (!dragging) { az += azV * dt * 0.01; azV *= Math.exp(-dt * 5); az *= Math.exp(-dt * 0.5); }
  aimNow += (aim - aimNow) * (1 - Math.exp(-dt * 3)); target.y = baseTy + aimNow;
  placeCamera();
  Object.values(H3).forEach((h, i) => {
    h.sqv += (-130 * h.sq - 9 * h.sqv) * dt; h.sq += h.sqv * dt;
    let br = reduce ? 0 : Math.sin(t * (1.6 + i * 0.25) + i) * 0.012, lift = 0, rz = 0;
    if (h.anim === 'sleep') br = Math.sin(t * 0.9 + i) * 0.02;
    if (!reduce && h.anim === 'hop') lift = Math.max(0, Math.sin(t * 5 + i)) * 0.12;
    if (!reduce && h.anim === 'wiggle') rz = Math.sin(t * 4 + i) * 0.12;
    if (h.hop > 0) { h.hop -= dt; lift += Math.sin((0.6 - h.hop) / 0.6 * Math.PI) * 0.25; }
    let step=0,nod=0;
    if (h.walk) {
      const w = h.walk, p = Math.min(1, Math.max(0, (t - w.t0) / w.dur)), go = Math.min(1, p / 0.8);
      const ease=v=>v*v*(3-2*v);
      const travel=go*(1.4-.4*go);
      h.place.position.lerpVectors(w.from,w.to,travel);
      h.place.rotation.y=w.ry0+(w.ry1-w.ry0)*ease(Math.max(0,(p-.63)/.37));
      if(go>0 && go<1 && !reduce){
        const beats=w.style==='stride'?3:w.style==='roll'?5:4;
        const phase=travel*Math.PI*beats;
        step=Math.sin(phase);nod=Math.sin(phase*2)*Math.sin(Math.PI*go);
        if(w.style==='stomp'){lift+=step*step*.075;rz=step*.055;}
        if(w.style==='roll'){rz=nod*.12;lift+=step*step*.105;}
        if(w.style==='stride'){rz=nod*.023;lift+=step*step*.022;}
        if(w.style==='waddle'){rz=-step*.16;h.place.position.x+=step*.065;lift+=step*step*.05;}
      }
      if (p >= 1) {
        h.walk = null;
        if (!Object.values(H3).some(x => x.walk) && walkCb) { const cb = walkCb; walkCb = null; cb(); }
      }
    }
    h.body.scale.set(1 + 0.06 * h.sq - br * 0.5, 1 - 0.09 * h.sq + br, 1 + 0.06 * h.sq - br * 0.5);
    if(!h.lying){
      if(h.paws)h.paws.forEach(p=>{
        const u=p.userData;
        p.rotation.z=u.sx*u.sz*step*(h.id==='bober'?.48:.73);
        u.paw.position.y=-.16+Math.max(0,u.sx*u.sz*nod)*.065;
      });
      if(h.ears)h.ears.forEach((ear,j)=>ear.rotation.z=(j?1:-1)*(-.3+step*.1-nod*.13-h.sq*.09));
      const idle=reduce||h.anim==='sleep'?0:.017*Math.sin(t*1.83+i);
      h.head.rotation.z=h.tilt+idle-nod*.044-h.sq*.055;
    }
    if(h.shade.visible){
      h.shade.position.x=h.place.position.x;h.shade.position.z=h.place.position.z;
      h.shade.rotation.y=h.place.rotation.y;h.shade.material.opacity=Math.max(.12,.95-lift*2);
    }
    h.body.position.y = lift; h.body.rotation.z = rz;
    if (h.blinks) {
      if (t > h.nextBlink) { h.blinkAt = t; h.nextBlink = t + 2.5 + Math.random() * 3.5; }
      let k = 1;
      if (h.blinkAt != null) { const p = (t - h.blinkAt) / 0.16; if (p < 1) k = 1 - 0.9 * Math.sin(p * Math.PI); else h.blinkAt = null; }
      h.eyes.forEach(e => { e.scale.y = e.userData.sy * k; });
    }
  });
  anims.forEach(a => {
    const o = a.o, d = o.userData.delay || 0;
    if (a.kind === 'float') o.position.y = a.y0 + Math.sin(t * 1.6 + a.ph) * 0.06;
    else if (a.kind === 'bob') { o.position.y = a.y0 + Math.sin(t * 1.2) * 0.06; o.rotation.y = Math.sin(t * 0.7) * 0.25; }
    else if (a.kind === 'zzz') { const p = ((t + d) % 2.4) / 2.4; o.position.y = a.y0 + p * 0.35; o.material.opacity = Math.sin(p * Math.PI); }
    else if (a.kind === 'steam') { const p = ((t + a.ph) % 2.6) / 2.6; o.position.y = a.y0 + p * 0.4; o.material.opacity = Math.sin(p * Math.PI) * 0.7; o.scale.setScalar(0.18 + p * 0.25); }
    else if (a.kind === 'flame') o.scale.set(1, 1 + Math.sin(t * 12) * 0.15, 1);
    else if (a.kind === 'flag') o.rotation.y = Math.sin(t * 2) * 0.25;
    else if (a.kind === 'spin') o.rotation.y = t;
    else if (a.kind === 'flicker') o.intensity = a.base * (0.8 + Math.sin(t * 7) * 0.12 + Math.sin(t * 2.3) * 0.08);
    else if (a.kind === 'drop') { const p = Math.min(1, (t - a.t0) / a.dur); o.position.y = a.y0 + (a.y1 - a.y0) * p * p; o.rotation.y += dt * 4; if (p >= 1) o.visible = false; }
    else if (a.kind === 'shrink') { const p = Math.min(1, Math.max(0, (t - a.t0) / a.dur)); o.scale.setScalar(Math.max(0.001, 1 - p)); if (p >= 1) o.visible = false; }
    else if (a.kind === 'pop') { const p = Math.min(1, (t - a.t0) / a.dur); o.scale.setScalar(p < 1 ? Math.sin(p * Math.PI * 0.5) * (1 + Math.sin(p * Math.PI) * 0.15) : 1); }
    else if (a.kind === 'rise') { const p = (t - a.t0) / a.life; if (p < 0) { o.visible = false; return; } if (p >= 1) { o.visible = false; return; } if (!a.started) { a.started = true; o.visible = true; } o.position.y += dt * (a.speed || 0.28); o.position.x = a.x0 + Math.sin(t * 2 + a.ph) * 0.08; o.material.opacity = Math.min(1, (1 - p) * 4); }
    else if (a.kind === 'duck') { const p = Math.min(1, (t - a.t0) / a.dur); o.position.y = p < 1 ? a.y0 + (a.y1 - a.y0) * p * p : a.y1 + Math.sin(t * 2.4 + a.ph) * 0.015; if (p >= 1) o.rotation.z = Math.sin(t * 1.7 + a.ph) * 0.08; }
    else if (a.kind === 'peck') { o.rotation.x = Math.max(0, Math.sin((t - a.t0) * 5)) * 0.7; }
    else if (a.kind === 'lid') { const p = Math.min(1, (t - a.t0) / a.dur); o.rotation.x = a.from + (a.to - a.from) * (1 - (1 - p) * (1 - p)); }
    else if (a.kind === 'reveal') { const p = Math.min(1, Math.max(0, (t - a.t0) / a.dur)); o.position.y = a.y0 + (a.y1 - a.y0) * (1 - (1 - p) * (1 - p)); o.rotation.y = t * 1.5; }
  });
  if (COOK.stirring && COOK.spoon) COOK.spoon.rotation.y += dt * 7;
  frameCbs.forEach(cb => cb());
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

/* ---------- запуск ---------- */
function init(container) {
  box = container;
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  aniso = renderer.capabilities.getMaxAnisotropy();
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  SPH = new THREE.SphereGeometry(1, 40, 28);
  makeTextures();
  TX.contact=canvasTex(64,64,c=>{
    const grad=c.createRadialGradient(32,32,1,32,32,31);
    grad.addColorStop(0,'rgba(63,31,20,.46)');grad.addColorStop(.58,'rgba(63,31,20,.19)');grad.addColorStop(1,'rgba(63,31,20,0)');
    c.fillStyle=grad;c.fillRect(0,0,64,64);
  });
  {
    const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
    const g = new THREE.SphereGeometry(10, 32, 16), p = g.attributes.position, col = new Float32Array(p.count * 3), tc = new THREE.Color();
    const top = C('#fff8ef'), hor = C('#f1d8d2'), flo = C('#b9a593');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; if (y >= 0) tc.copy(hor).lerp(top, y); else tc.copy(hor).lerp(flo, -y); col.set([tc.r, tc.g, tc.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    es.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.1, 3.2), side: THREE.DoubleSide }));
    win.position.set(6, 4, 2); win.lookAt(0, 0, 0); es.add(win);
    scene.environment = pm.fromScene(es, 0.04).texture;
    pm.dispose();
  }
  ROOMS.bedroom = buildBedroom();
  ROOMS.kitchen = buildKitchen();
  ROOMS.bath = buildBath();
  ROOMS.balcony = buildBalcony();
  ROOMS.hall = buildHall();
  ROOMS.pantry = buildPantry();
  for(const id of ['bath','kitchen','hall','pantry'])festive(ROOMS[id]);
  setRoom('bedroom');
  props = new THREE.Group(); scene.add(props);
  [makeManya(), makeCapybara('shket'), makePenguin(), makeVeta(), makeCapybara('bober')].forEach(h => {
    H3[h.id] = h; scene.add(h.place);
    const shade=new THREE.Mesh(new THREE.PlaneGeometry(h.paws?1.64:1.28,1.15),new THREE.MeshBasicMaterial({map:TX.contact,transparent:true,depthWrite:false}));
    shade.rotation.x=-Math.PI/2;shade.raycast=()=>{};scene.add(shade);h.shade=shade;
    h.sq = 0; h.sqv = 0; h.hop = 0; h.nextBlink = 1 + Math.random() * 3; h.acc = [];
    h.place.traverse(o => { o.userData.hero = h.id; });
  });
  hemi = new THREE.HemisphereLight(C('#fff7ec'), C('#c9b6a6'), 0.6); scene.add(hemi);
  sun = new THREE.DirectionalLight(C('#fff1dc'), 2.0);
  sun.position.set(3.5, 5, 4); sun.target.position.set(0, 0.6, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -2, near: 1, far: 15 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  lamp = new THREE.PointLight(C('#ffcf87'), 0, 7, 2); lamp.position.set(-2.6, 1.6, 0.8); scene.add(lamp);
  frame();
  if (window.ResizeObserver) new ResizeObserver(frame).observe(container); else window.addEventListener('resize', frame);
  clock = new THREE.Clock();
  tick();
}

window.WORLD = {
  init, stage, setTod, pose, pickHero, pickPoint, heroScreen, react, snapshot, restoreSize, walkIn, photo, cook: COOK_API, room: ROOM_API,
  onFrame(cb) { frameCbs.push(cb); },
  setOutfit(o) { outfit = o || {}; },
  setWinter(data){winter=data;},
  slotAt(x,y){
    const r=box.getBoundingClientRect();
    let near=null,dist=Infinity;
    for(const ball of firTargets){
      const v=ball.getWorldPosition(new THREE.Vector3()).project(camera);
      const d=Math.hypot(x-r.left-r.width*(1+v.x)/2,y-r.top-r.height*(1-v.y)/2);
      if(d<Math.max(22,r.width*.055)&&d<dist){near=ball.userData.slot;dist=d;}
    }
    return near;
  },
  setHomeItems(items) { homeItems=items; },
  setStudio(items,entries) {handmade=items;roomGifts=entries;},
  cornerPosition,
  cornerPoint(x,y){
    cast(x,y);
    const hit=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-CORNER.y),new THREE.Vector3());
    return hit?{x:hit.x,z:hit.z-CORNER.z}:null;
  },
  moveCorner(entries){
    for(const e of entries){
      const model=cornerMeshes.get(e.item.id),p=cornerPosition(e.item,e,entries);
      if(!model || !p)continue;
      model.position.set(p.x,CORNER.y+p.lift+(e.item.kind==='ball'?BALL_RADIUS:0),CORNER.z+p.z);
      model.rotation.y=p.turn*Math.PI/2;
    }
  },
  visible(id){return H3[id]?.place.visible;},
  heroWorld(id) { return H3[id].place.position.clone(); },
  hidingLabels(room) { return huntRooms[room].map(([,label])=>label); },
  hidingSpotAt(x,y){
    cast(x,y);
    const targets=huntTargets.slice();
    if(peekingToy) targets.push(H3[peekingToy.id].place);
    const hit=ray.intersectObjects(targets,true)[0];
    for(let o=hit?.object;o;o=o.parent){
      const index=huntTargets.indexOf(o);
      if(index>=0)return index;
      if(peekingToy && o===H3[peekingToy.id].place)return peekingToy.spot;
    }
    return null;
  },
  moveHeroX(id,x) { H3[id].place.position.x=x; },
  orbit(dx) { az = Math.max(-0.5, Math.min(0.5, az - dx * 0.005)); azV = -dx * 0.3; },
  setDragging(v) { dragging = v; },
  setPaused(v) { paused = !!v; },
  canvas() { return renderer.domElement; },
};
})();
