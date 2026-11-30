/*
 * Rebuild step 6c spike: drive the Human (Quaternius Superhero Male) from the old app's pose builders.
 *
 * The old builders (anatomical3d.js, window.PulseLift3D.poseBuilders) return joint positions per rep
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
const PB = window.PulseLift3D.poseBuilders;
const evalCycle = window.PulseLift3D.evaluateRepCycle;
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
const gltf = await new GLTFLoader().loadAsync('models/superhero-male/Superhero_Male_FullBody.gltf');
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

let scale = 1, offset = new THREE.Vector3();
function applyPose(poseId, repT) {
  const raw = PB[poseId](repT);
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

  ghost.clear();
  if ($('ghost').checked) for (const v of Object.values(J)) { const d = new THREE.Mesh(dotGeo, dotMat); d.position.copy(v); ghost.add(d); }
}

function calibrate(poseId) {
  const r = PB[poseId](0);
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
$('pose').value = poseId;
calibrate(poseId);
let playing = !Q.has('t'), cycle = Q.has('t') ? Number(Q.get('t')) / 1000 : 0;
$('t').value = String(Math.round(cycle * 1000));
$('pose').addEventListener('change', () => { poseId = $('pose').value; Object.keys(lastBend).forEach((k) => delete lastBend[k]); calibrate(poseId); });
$('play').addEventListener('click', () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; });
$('play').textContent = playing ? 'Pause' : 'Play';
$('t').addEventListener('input', () => { playing = false; $('play').textContent = 'Play'; cycle = Number($('t').value) / 1000; });
$('info').textContent = `${ids.length} old poses · scale ${scale.toFixed(2)}`;
window.__retarget = { applyPose, ids, get poseId() { return poseId; } };

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = (now - last) / 1000; last = now;
  if (playing) { cycle = (cycle + dt / 3.2) % 1; $('t').value = String(Math.round(cycle * 1000)); }
  applyPose(poseId, evalCycle(cycle).repT);
  controls.update();
  renderer.render(scene, camera);
});
document.body.dataset.ready = '1';
