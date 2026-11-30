/*
 * Rebuild step 6c spike: drive the Human (Quaternius Superhero Male) from the old app's pose builders.
 *
 * The old builders (js/data/poses.js, window.PulseLiftPoses.poseBuilders) return joint positions per rep
 * position repT (0..1) in their own space: +X forward, +Y up, left at -Z, about 1.1 units tall.
 * Retargeting is by direction, so the differences in proportion do not matter:
 *   - torso and head bones get a full frame: "up" along the spine segment, "side" along the hip or
 *     shoulder line;
 *   - arm and leg bones get a frame from the limb direction plus the elbow or knee bend plane;
 *   - the pelvis is placed at the old pelvis position, scaled by leg length.
 * Props (dumbbells, bench, bar) are not drawn yet.
 *
 * URL: retarget.html?pose=<id>&t=<0..1000> (t pauses at that point of the rep).
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const Q = new URLSearchParams(location.search);
const PB = window.PulseLiftPoses.poseBuilders;
const evalCycle = window.PulseLiftPoses.evaluateRepCycle;
const $ = (id) => document.getElementById(id);

// ---- scene ----
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
$('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080b12);
const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 50);
camera.position.set(2.6, 1.5, 3.2);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.8, 0);
scene.add(new THREE.HemisphereLight(0xdde6ff, 0x1a1f2b, 1.6));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(2, 4, 3); key.castShadow = true; scene.add(key);
const floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshStandardMaterial({ color: 0x121724, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---- old space -> three space: old +X forward -> +Z, old -Z (left) -> +X ----
const toT = (p) => new THREE.Vector3(-p.z, p.y, p.x);

// ---- load the Human ----
// Only the normal map is stored with the model; skip the other textures (same rule as proto.js)
const BLANK_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const loadManager = new THREE.LoadingManager();
loadManager.setURLModifier((url) => (/\.(png|jpe?g|webp)$/i.test(url) && !/_Normal\.png$/i.test(url) || /T_(Hair|Eye)/i.test(url) ? BLANK_PNG : url));
const gltf = await new GLTFLoader(loadManager).loadAsync('models/superhero-male/Superhero_Male_FullBody.gltf');
const model = gltf.scene;
let body = null;
model.traverse((o) => {
  if (o.isMesh) {
    o.castShadow = true;
    if (!body || o.geometry.attributes.position.count > body.geometry.attributes.position.count) body = o;
  }
});
model.traverse((o) => { if (o.isMesh && o !== body) o.visible = false; }); // hair, brows, eyes off
body.material = new THREE.MeshStandardMaterial({ color: 0xd9dde5, roughness: 0.55, metalness: 0.0 });
scene.add(model);
model.updateMatrixWorld(true);

const B = {};
model.traverse((o) => { if (o.isBone) B[o.name] = o; });
const wpos = (b) => b.getWorldPosition(new THREE.Vector3());

// Rest data: world position, world quaternion, and axis to the child joint
const CHILD = {
  pelvis: 'spine_01', spine_01: 'spine_02', spine_02: 'spine_03', spine_03: 'neck_01', neck_01: 'Head',
  upperarm_l: 'lowerarm_l', lowerarm_l: 'hand_l', upperarm_r: 'lowerarm_r', lowerarm_r: 'hand_r',
  thigh_l: 'calf_l', calf_l: 'foot_l', thigh_r: 'calf_r', calf_r: 'foot_r', foot_l: 'ball_l', foot_r: 'ball_r',
};
const REST = {};
for (const name of [...Object.keys(CHILD), 'Head']) {
  const b = B[name];
  const p = wpos(b);
  const axis = CHILD[name] ? wpos(B[CHILD[name]]).sub(p).normalize() : new THREE.Vector3(0, 1, 0);
  REST[name] = { pos: p, quat: b.getWorldQuaternion(new THREE.Quaternion()), axis };
}
// Hand grip: curl the finger bones about their local bend axis when a prop is held.
const FINGERS = ['index', 'middle', 'ring', 'pinky'];
const GRIP_AXIS = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }[Q.get('gripAxis') || 'z'];
const GRIP_SIGN = Number(Q.get('gripSign') || 1);
const fingerRest = new Map();
model.traverse((o) => { if (o.isBone && /^(index|middle|ring|pinky|thumb)_0[123]_[lr]$/.test(o.name)) fingerRest.set(o, o.quaternion.clone()); });
function setGrip(side, amount) {
  for (const [b, q] of fingerRest) {
    if (!b.name.endsWith('_' + side)) continue;
    const isThumb = b.name.startsWith('thumb');
    const angle = GRIP_SIGN * amount * (isThumb ? 0.45 : b.name.includes('_01_') ? 1.05 : 1.25);
    b.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(GRIP_AXIS, angle));
  }
}

const humanLeg = wpos(B.thigh_l).distanceTo(wpos(B.calf_l)) + wpos(B.calf_l).distanceTo(wpos(B.foot_l));

// Rest "side" for each bone. Torso: character left (+X). Limbs: the way the joint bends,
// forward for elbows (+Z), backward for knees (-Z). Feet: character left.
const LEFT = new THREE.Vector3(1, 0, 0), FWD = new THREE.Vector3(0, 0, 1), BACK = new THREE.Vector3(0, 0, -1);
const REST_SIDE = {
  pelvis: LEFT, spine_01: LEFT, spine_02: LEFT, spine_03: LEFT, neck_01: LEFT, Head: LEFT,
  upperarm_l: FWD, lowerarm_l: FWD, upperarm_r: FWD, lowerarm_r: FWD,
  thigh_l: BACK, calf_l: BACK, thigh_r: BACK, calf_r: BACK, foot_l: LEFT, foot_r: LEFT,
};

// Orthonormal frame from an axis and a side hint -> quaternion
const _m = new THREE.Matrix4();
function frameQuat(axis, side) {
  const a = axis.clone().normalize();
  const s = side.clone().sub(a.clone().multiplyScalar(side.dot(a)));
  if (s.lengthSq() < 1e-8) s.set(a.y, -a.x, 0).lengthSq() < 1e-8 ? s.set(1, 0, 0) : null;
  s.normalize();
  const c = new THREE.Vector3().crossVectors(a, s);
  return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(a, s, c));
}
const restFrame = {};
for (const n of Object.keys(REST)) restFrame[n] = frameQuat(REST[n].axis, REST_SIDE[n]);

// World target rotation -> bone local quaternion (parents are set first)
function setWorld(name, axis, side) {
  const b = B[name];
  const target = frameQuat(axis, side).multiply(restFrame[name].clone().invert()).multiply(REST[name].quat);
  const parentQ = b.parent.getWorldQuaternion(new THREE.Quaternion());
  b.quaternion.copy(parentQ.invert().multiply(target));
  b.updateMatrixWorld(true);
}

// Bend direction of a two-bone limb (for its hinge); falls back to `def` when the limb is straight
const lastBend = {};
function bendDir(key, a, b, c, def) {
  const u = b.clone().sub(a).normalize(), l = c.clone().sub(b).normalize();
  const perp = l.clone().sub(u.clone().multiplyScalar(l.dot(u)));
  if (perp.lengthSq() > 1e-4) lastBend[key] = perp.normalize();
  return lastBend[key] || def;
}

// Ghost of the old joints, to compare
const ghost = new THREE.Group(); scene.add(ghost);
const dotGeo = new THREE.SphereGeometry(0.018, 10, 8), dotMat = new THREE.MeshBasicMaterial({ color: 0xffb24a });

// ---- props from the builder's `props` field (dumbbells, barbell, kettlebell, flat bench) ----
const iron = new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.45, metalness: 0.6 });
const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3b2, roughness: 0.3, metalness: 0.85 });
const pad = new THREE.MeshStandardMaterial({ color: 0x1d2333, roughness: 0.8 });
function makeDumbbell() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 12), steel);
  g.add(handle);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 16), iron); h.position.y = s * 0.115; g.add(h); }
  g.traverse((o) => { o.castShadow = true; });
  return g; // long axis = local +Y
}
const PROPS = {
  dbL: makeDumbbell(), dbR: makeDumbbell(), goblet: makeDumbbell(),
  bar: (() => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 12), steel)); // scaled to length per frame
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24), iron); p.name = 'plate' + s; g.add(p); }
    g.traverse((o) => { o.castShadow = true; });
    return g;
  })(),
  kb: (() => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 16), iron));
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 20, Math.PI), iron); h.position.y = 0.08; g.add(h);
    g.traverse((o) => { o.castShadow = true; });
    return g;
  })(),
  bench: (() => {
    const g = new THREE.Group();
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), pad), { name: 'top' }));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), iron), { name: 'leg1' }));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), iron), { name: 'leg2' }));
    g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    return g;
  })(),
};
PROPS.medBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 18), new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.85 }));
PROPS.medBall.castShadow = true;
Object.values(PROPS).forEach((p) => scene.add(p));

// Pool of rods (bars, uprights, cables), reused every frame
const rods = [];
let rodsUsed = 0;
function rod(a, b, r, mat) {
  let m = rods[rodsUsed];
  if (!m) { m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12), mat); m.castShadow = true; scene.add(m); rods.push(m); }
  rodsUsed++;
  m.material = mat; m.visible = true;
  placeAlong(m, a, b);
  m.scale.set(r, a.distanceTo(b), r);
}
const Y = new THREE.Vector3(0, 1, 0);
function placeAlong(obj, a, b) { // centre between a and b, local +Y along a->b
  obj.position.copy(a).add(b).multiplyScalar(0.5);
  obj.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize());
}
function oldBox(name, c, hx, hy, hz) { // old renderer's drawFlatBox(centre, half extents) in old space
  const m = PROPS.bench.getObjectByName(name);
  m.position.copy(toT(c).multiplyScalar(scale).add(offset));
  m.scale.set(2 * hz * scale, 2 * hy * scale, 2 * hx * scale); // old X -> three Z, old Z -> three X
}
const grip = (side) => wpos(B['hand_' + side]).lerp(wpos(B['middle_01_' + side]), 0.55);
function applyProps(props, J) {
  // Props follow the Human's hands: keep each prop's offset from the old wrists, but measure it from
  // the Human's grip, since its arms do not land exactly on the old wrist positions.
  const gL = grip('l'), gR = grip('r'), gMid = gL.clone().add(gR).multiplyScalar(0.5);
  const oldMid = J.wristL.clone().add(J.wristR).multiplyScalar(0.5);
  const fromHands = (v) => gMid.clone().add(toT(v).multiplyScalar(scale).add(offset).sub(oldMid));
  const P = (v) => toT(v).multiplyScalar(scale).add(offset);
  Object.values(PROPS).forEach((p) => { p.visible = false; });
  rods.forEach((m) => { m.visible = false; }); rodsUsed = 0;
  if (!props) return;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (props.pullUpBar) { // bar at the Human's grip height, uprights to the floor
    const y = gMid.y + 0.02, z = gMid.z, w = 0.58 * scale;
    rod(V(gMid.x - w, y, z), V(gMid.x + w, y, z), 0.022 * scale, steel);
    for (const sx of [-1, 1]) rod(V(gMid.x + sx * w, 0, z), V(gMid.x + sx * w, y, z), 0.028 * scale, iron);
  }
  if (props.dipBars) { // one bar under each hand, running forward
    for (const g of [gL, gR]) {
      const y = g.y - 0.02, L = 0.35 * scale;
      rod(V(g.x, y, g.z - L), V(g.x, y, g.z + L), 0.022 * scale, steel);
      rod(V(g.x, 0, g.z - L * 0.85), V(g.x, y, g.z - L * 0.85), 0.026 * scale, iron);
    }
  }
  if (props.cableRig) { // column at the anchor, cables to the hands
    const a = P(props.cableRig.anchor);
    // column stands in front of the lifter; an overhead arm reaches back to the pulley at the anchor
    const top = Math.max(a.y + 0.06 * scale, 1.9 * scale), cz = Math.max(a.z, J.pelvis.z + 0.5 * scale);
    rod(V(a.x, 0, cz), V(a.x, top, cz), 0.032 * scale, iron);
    rod(V(a.x, top, cz), V(a.x, top, a.z), 0.024 * scale, iron);
    if (top - a.y > 0.02) rod(V(a.x, top, a.z), a, 0.006 * scale, steel);
    rod(a, gL, 0.006 * scale, steel); rod(a, gR, 0.006 * scale, steel);
  }
  if (props.medBall) { PROPS.medBall.position.copy(fromHands(props.medBall.center)); PROPS.medBall.scale.setScalar(scale); PROPS.medBall.visible = true; }
  if (props.pairDumbbells) {
    const d = props.pairDumbbells, ax = toT(d.axis || { x: 0, y: 0, z: 1 }).normalize();
    for (const [obj, c, g, w] of [[PROPS.dbL, d.leftCenter, gL, J.wristL], [PROPS.dbR, d.rightCenter, gR, J.wristR]]) {
      if (!c) continue;
      const p = g.clone().add(P(c).sub(w).multiplyScalar(0.35)); // mostly in the hand
      placeAlong(obj, p.clone().sub(ax.clone().multiplyScalar(0.1)), p.clone().add(ax.clone().multiplyScalar(0.1)));
      obj.scale.setScalar(scale); obj.visible = true;
    }
  }
  if (props.gobletDumbbell) { placeAlong(PROPS.goblet, fromHands(props.gobletDumbbell.bottom), fromHands(props.gobletDumbbell.top)); PROPS.goblet.scale.setScalar(scale * 1.15); PROPS.goblet.visible = true; }
  if (props.barbell) {
    const c = fromHands(props.barbell.center), hw = props.barbell.halfWidth * scale;
    const bar = PROPS.bar; bar.visible = true;
    placeAlong(bar, c.clone().add(new THREE.Vector3(-hw, 0, 0)), c.clone().add(new THREE.Vector3(hw, 0, 0)));
    bar.children[0].scale.y = 2 * hw;
    bar.getObjectByName('plate-1').position.y = -hw * 0.82; bar.getObjectByName('plate1').position.y = hw * 0.82;
  }
  if (props.kettlebell) { PROPS.kb.position.copy(fromHands(props.kettlebell.pos)); PROPS.kb.scale.setScalar(scale); PROPS.kb.visible = true; }
  if (props.flatBench) {
    PROPS.bench.visible = true;
    oldBox('top', { x: -0.22, y: 0.28, z: 0 }, 0.56, 0.04, 0.17);
    oldBox('leg1', { x: -0.62, y: 0.14, z: 0 }, 0.04, 0.14, 0.14);
    oldBox('leg2', { x: 0.22, y: 0.14, z: 0 }, 0.04, 0.14, 0.14);
  }
}

// Pose fixes on top of the old builders (old space). cable-pulldown: the old figure stands with
// its hands up at a cable; on the Human that reads as floating, so it is drawn as a tall-kneeling
// pulldown (hips over knees, shins flat behind), which also fits the kneeling cable crunch.
const POSE_FIX = {
  'cable-pulldown': (r) => {
    const kneeH = 0.07, thigh = Math.hypot(r.kneeL.x - r.hipL.x, r.kneeL.y - r.hipL.y, r.kneeL.z - r.hipL.z);
    const dy = r.hipL.y - (kneeH + thigh);
    const down = (v) => v && { x: v.x, y: v.y - dy, z: v.z };
    for (const k of ['pelvis', 'waist', 'chest', 'neck', 'head', 'hipL', 'hipR', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR']) r[k] = down(r[k]);
    for (const S of ['L', 'R']) {
      const hip = r['hip' + S];
      r['knee' + S] = { x: hip.x + 0.04, y: kneeH, z: hip.z };
      r['ankle' + S] = { x: hip.x - 0.36, y: 0.07, z: hip.z };
      r['toe' + S] = { x: hip.x - 0.50, y: 0.03, z: hip.z };
    }
    if (r.props && r.props.cableRig) r.props = { ...r.props, cableRig: { ...r.props.cableRig, anchor: down(r.props.cableRig.anchor) } };
    return r;
  },
};
const buildPose = (id, t) => (POSE_FIX[id] ? POSE_FIX[id](PB[id](t)) : PB[id](t));

let scale = 1, offset = new THREE.Vector3(), lastJ = null;
function applyPose(poseId, repT) {
  const raw = buildPose(poseId, repT);
  const J = {};
  for (const [k, v] of Object.entries(raw)) if (v && typeof v.x === 'number') J[k] = toT(v).multiplyScalar(scale).add(offset);

  // pelvis position
  const pelvisParent = B.pelvis.parent;
  B.pelvis.position.copy(pelvisParent.worldToLocal(J.pelvis.clone().add(new THREE.Vector3(0, REST.pelvis.pos.y - REST.thigh_l.pos.y, 0))));
  B.pelvis.updateMatrixWorld(true);

  const hipSide = J.hipL.clone().sub(J.hipR), shSide = J.shoulderL.clone().sub(J.shoulderR);
  setWorld('pelvis', J.waist.clone().sub(J.pelvis), hipSide);
  setWorld('spine_01', J.waist.clone().sub(J.pelvis), hipSide);
  setWorld('spine_02', J.chest.clone().sub(J.waist), shSide);
  setWorld('spine_03', J.neck.clone().sub(J.chest), shSide);
  setWorld('neck_01', J.head.clone().sub(J.neck), shSide);
  setWorld('Head', J.head.clone().sub(J.neck), shSide);

  const fwd = J.chest.clone().sub(J.pelvis).cross(hipSide).normalize().negate(); // body forward
  for (const s of ['l', 'r']) {
    const S = s.toUpperCase();
    const sh = J['shoulder' + S], el = J['elbow' + S], wr = J['wrist' + S];
    const hip = J['hip' + S], kn = J['knee' + S], an = J['ankle' + S], toe = J['toe' + S];
    const armBend = bendDir('arm' + s, sh, el, wr, fwd);
    setWorld('upperarm_' + s, el.clone().sub(sh), armBend);
    setWorld('lowerarm_' + s, wr.clone().sub(el), armBend);
    const legBend = bendDir('leg' + s, hip, kn, an, fwd.clone().negate());
    setWorld('thigh_' + s, kn.clone().sub(hip), legBend);
    setWorld('calf_' + s, an.clone().sub(kn), legBend);
    if (toe) setWorld('foot_' + s, toe.clone().sub(an), hipSide);
  }

  const p = raw.props || {};
  const holding = !!(p.pairDumbbells || p.gobletDumbbell || p.barbell || p.kettlebell || p.pullUpBar || p.dipBars || p.cableRig || p.medBall);
  setGrip('l', holding ? 1 : 0.15); setGrip('r', holding ? 1 : 0.15); // relaxed hands otherwise
  lastJ = J;
  model.updateMatrixWorld(true);
  applyProps(raw.props, J);

  ghost.clear();
  if ($('ghost').checked) for (const v of Object.values(J)) { const d = new THREE.Mesh(dotGeo, dotMat); d.position.copy(v); ghost.add(d); }
}

function calibrate(poseId) {
  const r = buildPose(poseId, 0);
  const oldLeg = toT(r.hipL).distanceTo(toT(r.kneeL)) + toT(r.kneeL).distanceTo(toT(r.ankleL));
  scale = humanLeg / oldLeg;
  // centre the pelvis over the origin at the start of the rep; keep the old floor (y = 0) as the floor
  const p = toT(r.pelvis).multiplyScalar(scale);
  offset.set(-p.x, 0, -p.z);
  controls.target.set(0, Math.max(0.35, p.y * 0.85), 0);
}

// ---- UI ----
const ids = Object.keys(PB).sort();
for (const id of ids) { const o = document.createElement('option'); o.value = o.textContent = id; $('pose').appendChild(o); }
let poseId = ids.includes(Q.get('pose')) ? Q.get('pose') : 'goblet-squats';
if (Q.get('embed') === '1') $('ghost').checked = false;
$('pose').value = poseId;
calibrate(poseId);
let playing = !Q.has('t'), cycle = Q.has('t') ? Number(Q.get('t')) / 1000 : 0;
$('t').value = String(Math.round(cycle * 1000));
$('pose').addEventListener('change', () => { poseId = $('pose').value; Object.keys(lastBend).forEach((k) => delete lastBend[k]); calibrate(poseId); });
$('play').addEventListener('click', () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; });
$('play').textContent = playing ? 'Pause' : 'Play';
$('t').addEventListener('input', () => { playing = false; $('play').textContent = 'Play'; cycle = Number($('t').value) / 1000; });
$('info').textContent = `${ids.length} old poses · scale ${scale.toFixed(2)}`;
window.__retarget = { applyPose, ids, B, REST, get poseId() { return poseId; }, get J() { return lastJ; } };

/* Camera framed on the old joints of a pose at repT, three-quarter view */
function frameOn(id, repT) {
  const box = new THREE.Box3();
  for (const v of Object.values(buildPose(id, repT))) if (v && typeof v.x === 'number') box.expandByPoint(toT(v).multiplyScalar(scale).add(offset));
  const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length();
  camera.position.copy(c).add(new THREE.Vector3(1.0, 0.45, 1.25).normalize().multiplyScalar(size * 1.55 + 0.6));
  camera.lookAt(c);
  return c;
}

/* ?poster=1: one still frame at the peak, framed, no controls (for tools/capture-posters.mjs) */
if (Q.get('poster') === '1') {
  document.querySelector('.bar').style.display = 'none';
  ghost.visible = false;
  applyPose(poseId, 0.5); applyPose(poseId, 1);
  frameOn(poseId, 1);
  renderer.render(scene, camera);
  document.body.dataset.ready = '1';
  throw new Error('poster done');
}

/* ?sheet=1: contact sheet of every old pose at its peak (repT = 1), framed on the old joints, so all
   36 can be checked at a glance. */
if (Q.get('sheet') === '1') {
  const COLS = 6, W = 300, H = 260, rows = Math.ceil(ids.length / COLS);
  const sheet = document.createElement('canvas');
  sheet.width = COLS * W; sheet.height = rows * H;
  const g = sheet.getContext('2d');
  g.fillStyle = '#080b12'; g.fillRect(0, 0, sheet.width, sheet.height);
  renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  ghost.visible = false;
  ids.forEach((id, i) => {
    Object.keys(lastBend).forEach((k) => delete lastBend[k]);
    calibrate(id);
    applyPose(id, 0.5); applyPose(id, 1); // settle bend directions, then the peak
    frameOn(id, 1);
    renderer.render(scene, camera);
    const x = (i % COLS) * W, y = Math.floor(i / COLS) * H;
    g.drawImage(renderer.domElement, x, y, W, H);
    g.strokeStyle = '#242c3f'; g.strokeRect(x + 0.5, y + 0.5, W - 1, H - 1);
    g.fillStyle = '#ffb24a'; g.font = '600 15px Segoe UI, sans-serif'; g.fillText(`${i + 1}. ${id}`, x + 8, y + 20);
  });
  document.body.innerHTML = '';
  document.body.style.overflow = 'auto';
  sheet.style.cssText = 'display:block;width:100%;height:auto';
  document.body.appendChild(sheet);
  document.body.dataset.ready = '1';
  throw new Error('sheet done'); // stop: no animation loop in sheet mode
}

/* Embedded in the tracker's Studio: tell the page which rep phase is playing (same cut points as
   evaluateRepCycle: into position, hold, return, reset). */
let lastPhase = -1;
function reportPhase(c) {
  if (window.parent === window) return;
  const i = c < 0.42 ? 0 : c < 0.56 ? 1 : c < 0.92 ? 2 : 3;
  if (i === lastPhase) return;
  lastPhase = i;
  window.parent.postMessage({ type: 'pulselift-phase', index: i }, location.origin);
}

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = (now - last) / 1000; last = now;
  if (playing) { cycle = (cycle + dt / 3.2) % 1; $('t').value = String(Math.round(cycle * 1000)); }
  applyPose(poseId, evalCycle(cycle).repT);
  reportPhase(cycle);
  controls.update();
  renderer.render(scene, camera);
});
document.body.dataset.ready = '1';
