import * as THREE from './three/three.module.min.js';
import { OrbitControls } from './three/OrbitControls.js';

const stage = document.getElementById('stage');
const canvasWrap = document.getElementById('scene');
const tip = document.getElementById('tip');
const data = JSON.parse(document.getElementById('schools-data').textContent);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}
if (!webglOK()) {
  stage.classList.add('no3d');
  throw new Error('WebGL not available');
}

const UNIT = 450;           // students per unit of height
const GAP = 1.55;           // spacing between buildings
const LEVELS = [
  { key: 'ES', label: 'Elementary', cols: 11 },
  { key: 'MS', label: 'Middle', cols: 7 },
  { key: 'HS', label: 'High', cols: 4 }
];
const COLORS = { low: 0xE5533D, mid: 0xF2A541, good: 0x2FB37A, over: 0x9B7BF2 };
function colorFor(p) {
  if (p <= 0) return 0x5B6874;
  if (p < 0.6) return COLORS.low;
  if (p < 0.8) return COLORS.mid;
  if (p <= 1) return COLORS.good;
  return COLORS.over;
}
const pct = (v) => Math.round(v * 100) + '%';
const fmt = (v) => v.toLocaleString('en-US');

// Renderer, scene, camera
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
canvasWrap.appendChild(renderer.domElement);
renderer.domElement.setAttribute('aria-hidden', 'true');

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0b1626, 60, 140);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x0b1626, 1.1));
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(12, 22, 14);
scene.add(key);
const rim = new THREE.DirectionalLight(0x7fc3dc, 0.8);
rim.position.set(-14, 10, -12);
scene.add(rim);

// Layout: blocks side by side on wide screens, stacked front to back on narrow ones
const narrow = canvasWrap.clientWidth < 700;
if (narrow) { LEVELS[0].cols = 7; LEVELS[1].cols = 5; LEVELS[2].cols = 4; }
const blocks = [];
let cursor = 0;
for (const lv of LEVELS) {
  const items = data.filter((d) => d.l === lv.key).sort((a, b) => (a.t / a.cap) - (b.t / b.cap));
  const cols = lv.cols;
  const rows = Math.ceil(items.length / cols);
  const w = cols * GAP, dpth = rows * GAP;
  blocks.push({ ...lv, items, cols, rows, pos: cursor, w, d: dpth });
  cursor += (narrow ? dpth + 3.4 : w + 3.2);
}
const total = cursor - (narrow ? 3.4 : 3.2);
const totalW = narrow ? Math.max(...blocks.map((b) => b.w)) : total;
const totalD = narrow ? total : Math.max(...blocks.map((b) => b.d));
for (const b of blocks) {
  b.x0 = narrow ? -b.w / 2 : -total / 2 + b.pos;
  b.z0 = narrow ? total / 2 - b.pos - b.d : -totalD / 2;
}

const group = new THREE.Group();
scene.add(group);
const pickables = [];
const towers = [];

const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xbfe3ff, transparent: true, opacity: 0.12, roughness: 0.1, metalness: 0,
  transmission: 0, depthWrite: false
});
const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 });
const ringMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
const unitBox = new THREE.BoxGeometry(1, 1, 1);
unitBox.translate(0, 0.5, 0);
const edgeGeo = new THREE.EdgesGeometry(unitBox);
const ringGeo = (() => {
  const g = new THREE.BufferGeometry();
  const s = 0.5;
  const p = [-s, 0, -s, s, 0, -s, s, 0, -s, s, 0, s, s, 0, s, -s, 0, s, -s, 0, s, -s, 0, -s];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return g;
})();

function makeLabel(text, size = 64) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `700 ${size}px Manrope, DM Sans, Arial, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + 40;
  c.width = w; c.height = size + 30;
  ctx.font = `700 ${size}px Manrope, DM Sans, Arial, sans-serif`;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 20, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  const scale = 0.012 * (size / 64);
  spr.scale.set(c.width * scale, c.height * scale, 1);
  return spr;
}

for (const b of blocks) {
  const bx = b.x0, bz = b.z0;
  // platform
  const plat = new THREE.Mesh(
    new THREE.BoxGeometry(b.w + 1.2, 0.25, b.d + 1.2),
    new THREE.MeshStandardMaterial({ color: 0x16304d, roughness: 0.8, metalness: 0.1 })
  );
  plat.position.set(bx + b.w / 2 - GAP / 2, -0.13, bz + b.d / 2 - GAP / 2);
  group.add(plat);
  const platEdge = new THREE.LineSegments(new THREE.EdgesGeometry(plat.geometry), new THREE.LineBasicMaterial({ color: 0x7fc3dc, transparent: true, opacity: 0.35 }));
  platEdge.position.copy(plat.position);
  group.add(platEdge);
  const lbl = makeLabel(b.label);
  lbl.position.set(bx + b.w / 2 - GAP / 2, 0.55, bz + b.d + 0.9);
  group.add(lbl);
  b.center = new THREE.Vector3(bx + b.w / 2 - GAP / 2, 0, bz + b.d / 2 - GAP / 2);

  b.items.forEach((s, i) => {
    const cx = bx + (i % b.cols) * GAP;
    const cz = bz + Math.floor(i / b.cols) * GAP;
    const capH = s.cap / UNIT;
    const glass = new THREE.Mesh(unitBox, glassMat);
    glass.scale.set(1.12, capH, 1.12);
    glass.position.set(cx, 0, cz);
    group.add(glass);
    const edges = new THREE.LineSegments(edgeGeo, edgeMat);
    edges.scale.copy(glass.scale); edges.position.copy(glass.position);
    group.add(edges);
    const ring = new THREE.LineSegments(ringGeo, ringMat);
    ring.scale.set(1.12, 1, 1.12);
    ring.position.set(cx, capH * 0.8, cz);
    group.add(ring);
    const mat = new THREE.MeshStandardMaterial({ color: colorFor(s.t / s.cap), roughness: 0.35, metalness: 0.15, emissive: 0x000000 });
    const col = new THREE.Mesh(unitBox, mat);
    col.position.set(cx, 0, cz);
    col.scale.set(0.82, 0.001, 0.82);
    col.userData = { s, level: b.key };
    group.add(col);
    pickables.push(col);
    towers.push({ s, col, glass, edges, ring, mat, level: b.key, h: 0.001 });
  });
}

// Camera framing
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 8;
controls.maxDistance = 110;
controls.autoRotate = !reduceMotion;
controls.autoRotateSpeed = 0.45;
const home = { target: new THREE.Vector3(0, 1.2, 3), pos: new THREE.Vector3(0, 20, 40) };
function fitDist(width, depth) {
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  return Math.max((width / 2) / Math.tan(hfov / 2), (depth / 2) / Math.tan(vfov / 2)) * 1.05 + 4;
}
function viewFor(center, width, depth) {
  const d = fitDist(width, depth);
  const up = narrow ? 0.85 : 0.55, back = narrow ? 0.6 : 0.85;
  return { target: center.clone(), pos: new THREE.Vector3(center.x + d * 0.18, d * up, center.z + d * back) };
}
function setHome() {
  const v = viewFor(new THREE.Vector3(0, 1.2, 0), totalW + 2, narrow ? totalD * 1.3 : totalD + 6);
  home.target.copy(v.target); home.pos.copy(v.pos);
}
camera.position.copy(home.pos);
controls.target.copy(home.target);
let camGoal = null;
function flyTo(target, pos) { camGoal = { target: target.clone(), pos: pos.clone() }; }
['pointerdown', 'wheel', 'touchstart'].forEach((ev) =>
  renderer.domElement.addEventListener(ev, () => { controls.autoRotate = false; camGoal = null; }, { passive: true }));

// State
let mode = 'today';
let filter = 'all';
function targetHeight(s) { return Math.max(0.001, (mode === 'today' ? s.t : s.f) / UNIT); }
function share(s) { return (mode === 'today' ? s.t : s.f) / s.cap; }
function refreshColors() {
  for (const t of towers) t.mat.color.setHex(colorFor(share(t.s)));
}
function applyFilter() {
  for (const t of towers) {
    const on = filter === 'all' || t.level === filter;
    t.mat.transparent = !on; t.mat.opacity = on ? 1 : 0.12; t.mat.needsUpdate = true;
    t.edges.material = edgeMat; t.edges.visible = on; t.ring.visible = on; t.glass.visible = on;
    t.col.userData.active = on;
  }
}

// Buttons
document.querySelectorAll('[data-mode]').forEach((btn) => btn.addEventListener('click', () => {
  mode = btn.dataset.mode;
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  refreshColors(); hideTip(); updateStats();
}));
document.querySelectorAll('[data-filter]').forEach((btn) => btn.addEventListener('click', () => {
  filter = btn.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  applyFilter(); hideTip(); controls.autoRotate = false;
  if (filter === 'all') flyTo(home.target, home.pos);
  else {
    const b = blocks.find((x) => x.key === filter);
    const c = b.center.clone(); c.y = 1.2;
    const v = viewFor(c, b.w + 2, b.d + 6);
    flyTo(v.target, v.pos);
  }
}));
document.getElementById('reset').addEventListener('click', () => {
  filter = 'all';
  document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === 'all')));
  applyFilter(); hideTip(); flyTo(home.target, home.pos);
});

// Stats readout in the overlay
const statsEl = document.getElementById('levelstats');
function updateStats() {
  const rows = LEVELS.map((lv) => {
    const xs = data.filter((d) => d.l === lv.key && !d.ecc && (mode === 'today' || d.f > 0));
    const cap = xs.reduce((a, d) => a + d.cap, 0);
    const n = xs.reduce((a, d) => a + (mode === 'today' ? d.t : d.f), 0);
    return `<span><b>${pct(n / cap)}</b> ${lv.label.toLowerCase()}</span>`;
  });
  statsEl.innerHTML = (mode === 'today' ? '2025-26: ' : '2031-32 forecast: ') + rows.join('');
}
updateStats();

// Tooltip
const ray = new THREE.Raycaster();
const ptr = new THREE.Vector2();
let hovered = null, selected = null, downAt = null;
function showTip(s, x, y) {
  const today = s.t / s.cap, fut = s.f > 0 ? s.f / s.cap : null;
  const lines = [
    `<strong>${s.n}</strong>`,
    `<span>Capacity <b>${fmt(s.cap)}</b></span>`,
    `<span>2025-26 <b>${fmt(s.t)}</b> students, <b>${pct(today)}</b> full</span>`,
    fut !== null ? `<span>2031-32 forecast <b>${fmt(s.f)}</b>, <b>${pct(fut)}</b> full</span>` : '',
    s.rep != null ? `<span>Repairs planned, next 5 years <b>$${s.rep.toFixed(2)}M</b></span>` : '',
    s.note ? `<em>${s.note}</em>` : ''
  ].filter(Boolean);
  tip.innerHTML = lines.join('');
  tip.hidden = false;
  const r = stage.getBoundingClientRect();
  const narrow = r.width < 640;
  if (narrow) { tip.style.left = '12px'; tip.style.right = '12px'; tip.style.top = 'auto'; tip.style.bottom = '12px'; }
  else {
    const tx = Math.min(x - r.left + 16, r.width - 300);
    const ty = Math.min(Math.max(y - r.top - 20, 70), r.height - 170);
    tip.style.left = tx + 'px'; tip.style.top = ty + 'px'; tip.style.right = 'auto'; tip.style.bottom = 'auto';
  }
}
function hideTip() { tip.hidden = true; setHighlight(null); selected = null; }
function setHighlight(t) {
  for (const x of towers) x.mat.emissive.setHex(0x000000);
  if (t) t.material.emissive.setHex(0x333333);
}
function pick(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects(pickables.filter((p) => p.userData.active !== false), false)[0];
  return hit ? hit.object : null;
}
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || selected) return;
  const o = pick(e);
  if (o !== hovered) { hovered = o; setHighlight(o); }
  if (o) { showTip(o.userData.s, e.clientX, e.clientY); renderer.domElement.style.cursor = 'pointer'; }
  else { tip.hidden = true; renderer.domElement.style.cursor = 'grab'; }
});
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return;
  const o = pick(e);
  if (o) { selected = o; setHighlight(o); showTip(o.userData.s, e.clientX, e.clientY); }
  else hideTip();
});
renderer.domElement.addEventListener('pointerleave', () => { if (!selected) { tip.hidden = true; setHighlight(null); hovered = null; } });

// Resize
function resize() {
  const w = canvasWrap.clientWidth, h = canvasWrap.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < 640 ? 52 : 40;
  camera.updateProjectionMatrix();
  const first = !homeSet;
  setHome(); homeSet = true;
  if (first) { camera.position.copy(home.pos); controls.target.copy(home.target); }
}
let homeSet = false;
new ResizeObserver(resize).observe(canvasWrap);
resize();

// Render loop, paused when off screen
let visible = true;
new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: 0.01 }).observe(stage);
applyFilter();
const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  if (!visible) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const k = reduceMotion ? 1 : 1 - Math.pow(0.002, dt);
  for (const t of towers) {
    const goal = targetHeight(t.s);
    t.h += (goal - t.h) * k;
    t.col.scale.y = t.h;
  }
  if (camGoal) {
    const kk = reduceMotion ? 1 : 1 - Math.pow(0.02, dt);
    controls.target.lerp(camGoal.target, kk);
    camera.position.lerp(camGoal.pos, kk);
    if (camera.position.distanceTo(camGoal.pos) < 0.05) camGoal = null;
  }
  controls.update();
  renderer.render(scene, camera);
}
stage.classList.add('ready');
tick();
