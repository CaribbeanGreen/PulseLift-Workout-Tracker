/*
 * Plays the motion data in js/data/poses.js (window.PulseLiftPoses) on the Human (Quaternius Superhero
 * Male, CC0).
 *
 * The pose builders return joint positions per rep position repT (0..1) for a stick figure in its own
 * space: +X forward, +Y up, left at -Z, about 1.1 units tall. They are turned into a pose of the Human:
 *   - torso and head: each bone gets a full frame, "up" along the spine segment and "side" along the hip
 *     or shoulder line;
 *   - arms and legs: two-bone IK with the Human's own bone lengths. Hands and feet go where the stick
 *     figure's did (feet planted, hands on the bar); the elbow or knee bends toward where the stick figure's
 *     did. Elbows and knees never lock straight (at least about 20 degrees of bend), and if a leg cannot
 *     reach, the hips come down instead of the foot leaving the floor;
 *   - each limb bone's roll comes from its hinge axis (upper bone x lower bone), so a knee bent to 90
 *     degrees or a fully curled elbow can never twist;
 *   - anything held (bar, dumbbell, kettlebell, ball) is pushed out of the body (thighs, shins, torso,
 *     head, measured from the Human's mesh) before the arms are solved, so it never passes through a leg;
 *   - the hand turns to wrap the handle (overhand, underhand or neutral, set per movement) and the fingers
 *     close toward the palm; hands on the floor lie flat.
 *
 * URL: retarget.html?pose=<id>&t=<0..1000> (t pauses at that point of the rep).
 *      &poster=1 one framed still (tools/capture-posters.mjs)
 *      &sheet=1 contact sheet (&phases=1 start/middle/peak per movement, &from=&count= a slice, &view=side)
 *      &embed=1 inside the tracker's Studio
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const Q = new URLSearchParams(location.search);
const PB = window.PulseLiftPoses.poseBuilders;
const evalCycle = window.PulseLiftPoses.evaluateRepCycle;
const $ = (id) => document.getElementById(id);
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;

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
const toT = (p) => V3(-p.z, p.y, p.x);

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
const wquat = (b) => b.getWorldQuaternion(new THREE.Quaternion());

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
  const axis = CHILD[name] ? wpos(B[CHILD[name]]).sub(p).normalize() : V3(0, 1, 0);
  REST[name] = { pos: p, quat: wquat(b), axis };
}

// ---- the Human's measurements (world metres) ----
const dist = (a, b) => wpos(B[a]).distanceTo(wpos(B[b]));
const LEN = { ua: dist('upperarm_l', 'lowerarm_l'), fa: dist('lowerarm_l', 'hand_l'), th: dist('thigh_l', 'calf_l'), sh: dist('calf_l', 'foot_l') };
const humanLeg = LEN.th + LEN.sh;
// Limb and torso thickness, measured from the mesh (98th percentile distance of each bone's vertices from the bone)
const RADIUS = { thigh: 0.12, shin: 0.07, torso: 0.145, head: 0.115 };
const REACH = 0.985;            // at most 98.5% of full reach: about 20 degrees of bend, never locked
const GRIP_ALONG = 0.118, GRIP_OUT = 0.028; // where a handle sits in a closed hand, from the wrist

// ---- hands: axis (wrist -> knuckles), palm normal, curl axis, in each hand bone's own space ----
const HAND = {};
for (const s of ['l', 'r']) {
  const h = B['hand_' + s];
  const hp = wpos(h), inv = wquat(h).invert();
  const loc = (n) => wpos(B[n]).sub(hp).applyQuaternion(inv);
  const idx = loc('index_01_' + s), pky = loc('pinky_01_' + s), thb = loc('thumb_01_' + s);
  const a = loc('middle_01_' + s).normalize();
  const n = new THREE.Vector3().crossVectors(a, pky.clone().sub(idx)).normalize();
  if (n.dot(thb.clone().addScaledVector(a, -thb.dot(a))) < 0) n.negate(); // the palm is on the thumb side
  const k = new THREE.Vector3().crossVectors(a, n).normalize();        // turning about k closes the fingers
  HAND[s] = {
    a, n, k, inv,
    thumbSign: idx.clone().sub(pky).dot(k) > 0 ? 1 : -1,                 // the thumb side is +k or -k
    Minv: new THREE.Matrix4().makeBasis(a, n, k).invert(),
    restLocal: h.quaternion.clone(),
  };
}
const FINGERS = [];
model.traverse((o) => {
  const m = o.isBone && /^(index|middle|ring|pinky|thumb)_0([123])_([lr])$/.exec(o.name);
  if (!m) return;
  const s = m[3], H = HAND[s];
  const rel = H.inv.clone().multiply(wquat(o)); // this bone's rest orientation in hand space
  let axis = H.k.clone();
  if (m[1] === 'thumb') {
    // Base joint: opposition, turning the thumb about the hand axis until it faces the fingers across the palm.
    // Outer joints: flexion, wrapping the tip around the handle.
    const t = wpos(B['thumb_03_' + s]).sub(wpos(B['thumb_01_' + s])).applyQuaternion(H.inv).normalize();
    if (m[2] === '1') axis = H.a.clone().multiplyScalar(new THREE.Vector3().crossVectors(H.a, t).dot(H.n) >= 0 ? 1 : -1);
    else axis = new THREE.Vector3().crossVectors(t, H.n).normalize();
  }
  FINGERS.push({ b: o, s, seg: +m[2], thumb: m[1] === 'thumb', pinky: m[1] === 'pinky', rest: o.quaternion.clone(), axis: axis.applyQuaternion(rel.invert()).normalize() });
});
const CURL = { grip: [1.2, 1.45, 0.95], cup: [0.55, 0.6, 0.35], relax: [0.22, 0.32, 0.18], flat: [0.04, 0.05, 0.03] };
const THUMB = { grip: [0.95, 0.55, 0.7], cup: [0.35, 0.2, 0.2], relax: [0.15, 0.12, 0.08], flat: [0, 0.02, 0] };
const _q = new THREE.Quaternion();
function setFingers(s, mode) {
  for (const f of FINGERS) {
    if (f.s !== s) continue;
    const ang = (f.thumb ? THUMB : CURL)[mode][f.seg - 1] * (f.pinky && mode === 'grip' ? 1.06 : 1);
    f.b.quaternion.copy(f.rest).multiply(_q.setFromAxisAngle(f.axis, ang));
  }
}

// ---- bone frames ----
// Torso bones: axis along the bone, side = character left. Limbs: side = the hinge axis (upper bone x lower
// bone), which stays perpendicular to both bones at any bend, so the roll is always defined.
const LEFT = V3(1, 0, 0), FWD = V3(0, 0, 1), BACK = V3(0, 0, -1);
const _m = new THREE.Matrix4();
function frameQuat(axis, side) {
  const a = axis.clone().normalize();
  const s = side.clone().sub(a.clone().multiplyScalar(side.dot(a)));
  if (s.lengthSq() < 1e-8) s.set(a.y, -a.x, 0).lengthSq() < 1e-8 ? s.set(1, 0, 0) : null;
  s.normalize();
  const c = new THREE.Vector3().crossVectors(a, s);
  return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(a, s, c));
}
const LIMBS = { l: { arm: ['upperarm_l', 'lowerarm_l'], leg: ['thigh_l', 'calf_l'] }, r: { arm: ['upperarm_r', 'lowerarm_r'], leg: ['thigh_r', 'calf_r'] } };
const restFrame = {};
for (const n of ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'foot_l', 'foot_r']) restFrame[n] = frameQuat(REST[n].axis, LEFT);
for (const s of ['l', 'r']) {
  for (const [kind, bend] of [['arm', FWD], ['leg', BACK]]) { // elbows bend forward, knees backward
    const [up, lo] = LIMBS[s][kind];
    const hinge = new THREE.Vector3().crossVectors(REST[up].axis, bend).normalize();
    restFrame[up] = frameQuat(REST[up].axis, hinge);
    restFrame[lo] = frameQuat(REST[lo].axis, hinge);
  }
}
// World target rotation -> bone local quaternion (parents are set first)
function setWorld(name, axis, side) {
  const b = B[name];
  const target = frameQuat(axis, side).multiply(restFrame[name].clone().invert()).multiply(REST[name].quat);
  b.quaternion.copy(wquat(b.parent).invert().multiply(target));
  b.updateMatrixWorld(true);
}
const memo = {}; // last hinge / pole per limb, used when a limb is straight
function setLimb(up, lo, a, b, c) {
  const u = b.clone().sub(a), l = c.clone().sub(b);
  const hinge = new THREE.Vector3().crossVectors(u, l);
  if (hinge.lengthSq() > 1e-10) memo['h' + up] = hinge.normalize();
  const h = memo['h' + up] || LEFT;
  setWorld(up, u, h);
  setWorld(lo, l, h);
}

// Two-bone IK: root, target, bone lengths, the side the joint bends toward
function ik(root, target, L1, L2, pole) {
  const d = target.clone().sub(root);
  const len = clamp(d.length(), Math.abs(L1 - L2) + 0.02, (L1 + L2) * REACH);
  const f = d.lengthSq() > 1e-10 ? d.normalize() : V3(0, -1, 0);
  const b = pole.clone().addScaledVector(f, -pole.dot(f));
  if (b.lengthSq() < 1e-8) b.set(f.y, -f.x, f.z).addScaledVector(f, -b.dot(f));
  b.normalize();
  const cosA = clamp((L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), -1, 1);
  return { mid: root.clone().addScaledVector(f, L1 * cosA).addScaledVector(b, L1 * Math.sqrt(1 - cosA * cosA)), end: root.clone().addScaledVector(f, len) };
}
// Which way the stick figure's elbow or knee pointed (component of the joint off the root->end line)
function oldPole(key, r, m, e, fallback) {
  const f = e.clone().sub(r).normalize();
  const p = m.clone().sub(r); p.addScaledVector(f, -p.dot(f));
  if (p.lengthSq() > 1e-6) memo['p' + key] = p.normalize();
  return memo['p' + key] || fallback;
}

// ---- body collision ----
function closestSegSeg(p1, q1, p2, q2) {
  const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2);
  const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r);
  let s = 0, t = 0;
  if (a > 1e-9 || e > 1e-9) {
    if (a <= 1e-9) t = clamp(f / e, 0, 1);
    else {
      const c = d1.dot(r);
      if (e <= 1e-9) s = clamp(-c / a, 0, 1);
      else {
        const b = d1.dot(d2), den = a * e - b * b;
        s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0;
        t = (b * s + f) / e;
        if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
      }
    }
  }
  return [p1.clone().addScaledVector(d1, s), p2.clone().addScaledVector(d2, t)];
}
function bodyCapsules() {
  const caps = [];
  for (const s of ['l', 'r']) {
    caps.push([wpos(B['thigh_' + s]), wpos(B['calf_' + s]), RADIUS.thigh]);
    caps.push([wpos(B['calf_' + s]), wpos(B['foot_' + s]), RADIUS.shin]);
  }
  const pel = wpos(B.pelvis), neck = wpos(B.neck_01), head = wpos(B.Head), up = neck.clone().sub(pel).normalize();
  caps.push([pel, neck, RADIUS.torso]);
  caps.push([head.clone().addScaledVector(up, 0.03), head.clone().addScaledVector(up, 0.15), RADIUS.head]);
  return caps;
}
// How far a held object (segment a-b, radius r) must move to clear the body
function clearance(a, b, r, caps, fallback) {
  const shift = V3();
  for (let it = 0; it < 4; it++) {
    let moved = false;
    for (const [c0, c1, cr] of caps) {
      const [po, pc] = closestSegSeg(a.clone().add(shift), b.clone().add(shift), c0, c1);
      const d = po.distanceTo(pc), need = cr + r;
      if (d < need) {
        shift.addScaledVector(d > 1e-5 ? po.sub(pc).divideScalar(d) : fallback, need - d + 0.003);
        moved = true;
      }
    }
    if (!moved) break;
  }
  return shift;
}

// ---- props ----
const iron = new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.45, metalness: 0.6 });
const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3b2, roughness: 0.3, metalness: 0.85 });
const pad = new THREE.MeshStandardMaterial({ color: 0x1d2333, roughness: 0.8 });
const DB = { handle: 0.13, head: 0.055, headLen: 0.07 };
function makeDumbbell() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, DB.handle + 0.04, 12), steel));
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(DB.head, DB.head, DB.headLen, 16), iron); h.position.y = s * (DB.handle + DB.headLen) / 2; g.add(h); }
  g.traverse((o) => { o.castShadow = true; });
  return g; // long axis = local +Y, centred on the handle
}
const DB_HALF = (DB.handle + 2 * DB.headLen) / 2; // centre to the end of a head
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
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 16), iron); bell.position.y = -0.11; g.add(bell);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20, Math.PI), iron); h.rotation.z = Math.PI; h.position.y = -0.0; g.add(h);
    g.traverse((o) => { o.castShadow = true; });
    return g; // origin = middle of the handle; the bell hangs along local -Y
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
PROPS.kb2 = PROPS.kb.clone();
PROPS.medBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 18), new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 0.85 }));
PROPS.medBall.castShadow = true;
Object.values(PROPS).forEach((p) => scene.add(p));

// Pool of rods (bars, uprights, cables), reused every frame
const rods = [];
let rodsUsed = 0;
const Y = V3(0, 1, 0);
function placeAlong(obj, a, b) { // centre between a and b, local +Y along a->b
  obj.position.copy(a).add(b).multiplyScalar(0.5);
  obj.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize());
}
function rod(a, b, r, mat) {
  let m = rods[rodsUsed];
  if (!m) { m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12), mat); m.castShadow = true; scene.add(m); rods.push(m); }
  rodsUsed++;
  m.material = mat; m.visible = true;
  placeAlong(m, a, b);
  m.scale.set(r, a.distanceTo(b), r);
}
// Pool of boxes (benches, pads, machine frames, walls), placed by movements in old space
const boxes = [];
let boxesUsed = 0;
function box(P, c, h, rotDeg, mat) { // c: centre, h: half extents along old x (forward), y, z (side); rot: pitch, + raises the +x end
  let m = boxes[boxesUsed];
  if (!m) { m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat); m.castShadow = true; m.receiveShadow = true; scene.add(m); boxes.push(m); }
  boxesUsed++;
  m.material = mat; m.visible = true;
  m.position.copy(P(c));
  m.rotation.set(-(rotDeg || 0) * Math.PI / 180, 0, 0);
  m.scale.set(2 * h.z * scale, 2 * h.y * scale, 2 * h.x * scale);
}
const bandMat = new THREE.MeshStandardMaterial({ color: 0x3fa36b, roughness: 0.7 });
function oldBox(name, c, hx, hy, hz) { // old renderer's drawFlatBox(centre, half extents) in old space
  const m = PROPS.bench.getObjectByName(name);
  m.position.copy(toT(c).multiplyScalar(scale).add(offset));
  m.scale.set(2 * hz * scale, 2 * hy * scale, 2 * hx * scale); // old X -> three Z, old Z -> three X
}

// ---- movement-specific settings ----
// Grip per movement for handles that run left-right: 'over' (thumbs toward each other) or 'under' (thumbs out).
const GRIP = { 'db-bicep-curl': 'under', 'bw-chinup': 'under', 'bb-yates-row': 'under', 'bb-bicep-curl': 'under' };
// Pose fixes on top of the builders (old space). cable-pulldown: the stick figure stands with its hands up
// at a cable; it is drawn as a tall-kneeling pulldown (hips over knees, shins flat behind).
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
// Movements rewritten for the Human (js/data/motion.js) win over the stick-figure builders (poses.js)
const MOTION = window.PulseLiftMotion;
const hipC0 = wpos(B.thigh_l).add(wpos(B.thigh_r)).multiplyScalar(0.5), neck0 = wpos(B.neck_01), sh0 = wpos(B.upperarm_l);
const BODY = MOTION ? Object.assign({}, MOTION.BODY, {
  th: LEN.th, sh: LEN.sh, ua: LEN.ua, fa: LEN.fa, torso: neck0.distanceTo(hipC0),
  shDrop: neck0.y - sh0.y, shBack: neck0.z - sh0.z, shW: Math.abs(sh0.x - neck0.x),
  hipW: Math.abs(wpos(B.thigh_l).x - hipC0.x), ankleH: wpos(B.foot_l).y
}) : null;
const isNew = (id) => !!(MOTION && MOTION.has(id));
// Mistake demo: ?mistake=<kind>, or a {type: 'pulselift-mistake', kind} message from the Studio (js/tracker.js)
let mistake = Q.get('mistake') || '';
addEventListener('message', (e) => {
  if (e.origin !== location.origin || !e.data || e.data.type !== 'pulselift-mistake') return;
  mistake = e.data.kind || '';
});
const buildPose = (id, t) => (isNew(id) ? MOTION.build(id, t, BODY, mistake)
  : POSE_FIX[id] ? POSE_FIX[id](PB[id](t, t)) : PB[id](t, t)); // 2nd arg: raw cycle (mannequin breath)

// Ghost of the old joints, to compare
const ghost = new THREE.Group(); scene.add(ghost);
const dotGeo = new THREE.SphereGeometry(0.018, 10, 8), dotMat = new THREE.MeshBasicMaterial({ color: 0xffb24a });

// ---- hand orientation ----
// Turn the hand so its axis is a and its palm faces n (world, orthonormal). Most of the roll about the
// forearm goes into the forearm (pronation / supination), so the wrist itself does not twist.
function orientHand(s, a, n) {
  const H = HAND[s], hand = B['hand_' + s], fore = B['lowerarm_' + s];
  const F = wpos(hand).sub(wpos(fore)).normalize();
  const natural = wquat(fore).multiply(H.restLocal);
  const n0 = H.n.clone().applyQuaternion(natural);
  const p0 = n0.addScaledVector(F, -n0.dot(F)), p1 = n.clone().addScaledVector(F, -n.dot(F));
  if (p0.lengthSq() > 1e-6 && p1.lengthSq() > 1e-6) {
    p0.normalize(); p1.normalize();
    const roll = Math.atan2(F.dot(new THREE.Vector3().crossVectors(p0, p1)), p0.dot(p1));
    const qw = _q.setFromAxisAngle(F, roll * 0.75).multiply(wquat(fore));
    fore.quaternion.copy(wquat(fore.parent).invert().multiply(qw));
    fore.updateMatrixWorld(true);
  }
  const k = new THREE.Vector3().crossVectors(a, n);
  const target = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, n, k).multiply(H.Minv));
  hand.quaternion.copy(wquat(fore).invert().multiply(target));
  hand.updateMatrixWorld(true);
}
const perp = (v, to) => v.clone().addScaledVector(to, -v.dot(to)); // v without its component along unit `to`

// ---- the pose ----
let scale = 1, offset = V3(), lastJ = null;
const gripOff = { l: null, r: null };
const CLAV_REST = { l: B.clavicle_l.quaternion.clone(), r: B.clavicle_r.quaternion.clone() };
function applyPose(poseId, repT) {
  const raw = buildPose(poseId, repT);
  const J = {};
  for (const [k, v] of Object.entries(raw)) if (v && typeof v.x === 'number') J[k] = toT(v).multiplyScalar(scale).add(offset);
  const P = (v) => toT(v).multiplyScalar(scale).add(offset);
  const p = raw.props || {};

  // 1. Pelvis and spine. The pelvis is placed so the Human's hip joints are centred on the old ones.
  const hipSide = J.hipL.clone().sub(J.hipR), shSide = J.shoulderL.clone().sub(J.shoulderR);
  setWorld('pelvis', J.waist.clone().sub(J.pelvis), hipSide);
  const hipMid = () => wpos(B.thigh_l).add(wpos(B.thigh_r)).multiplyScalar(0.5);
  const movePelvis = (delta) => {
    B.pelvis.position.copy(B.pelvis.parent.worldToLocal(wpos(B.pelvis).add(delta)));
    B.pelvis.updateMatrixWorld(true);
  };
  movePelvis(J.hipL.clone().add(J.hipR).multiplyScalar(0.5).sub(hipMid()));
  setWorld('spine_01', J.waist.clone().sub(J.pelvis), hipSide);
  setWorld('spine_02', J.chest.clone().sub(J.waist), shSide);
  setWorld('spine_03', J.neck.clone().sub(J.chest), shSide);
  setWorld('neck_01', J.head.clone().sub(J.neck), shSide);
  setWorld('Head', J.head.clone().sub(J.neck), shSide);
  const up = J.neck.clone().sub(J.pelvis).normalize();
  const fwd = new THREE.Vector3().crossVectors(hipSide, up).normalize(); // chest forward (left x up)
  // Shoulder elevation (shrugs) or depression, at the collarbones
  for (const s of ['l', 'r']) {
    const c = B['clavicle_' + s];
    c.quaternion.copy(CLAV_REST[s]);
    c.updateMatrixWorld(true);
    if (raw.shrug) {
      const qw = _q.setFromAxisAngle(fwd, (s === 'l' ? 1 : -1) * raw.shrug * Math.PI / 180).multiply(wquat(c));
      c.quaternion.copy(wquat(c.parent).invert().multiply(qw));
      c.updateMatrixWorld(true);
    }
  }

  // 2. Legs: feet where the old feet were (hip width corrected); if a leg cannot reach, lower the hips.
  const latH = wpos(B.thigh_l).sub(wpos(B.thigh_r)).normalize();
  const legT = {};
  let drop = 0;
  for (const s of ['l', 'r']) {
    const S = s.toUpperCase(), H = wpos(B['thigh_' + s]);
    const corr = latH.clone().multiplyScalar(H.clone().sub(J['hip' + S]).dot(latH));
    const A = J['ankle' + S].clone().add(corr), T = J['toe' + S] ? J['toe' + S].clone().add(corr) : null;
    legT[s] = { A, T };
    const max = humanLeg * REACH, hz = Math.hypot(A.x - H.x, A.z - H.z);
    if (A.distanceTo(H) > max && hz < max && H.y > A.y) drop = Math.max(drop, (H.y - A.y) - Math.sqrt(max * max - hz * hz));
  }
  if (drop > 0) movePelvis(V3(0, -drop, 0));
  for (const s of ['l', 'r']) {
    const S = s.toUpperCase(), [up_, lo] = LIMBS[s].leg, H = wpos(B[up_]);
    const pole = oldPole('leg' + s, J['hip' + S], J['knee' + S], J['ankle' + S], fwd);
    const { mid, end } = ik(H, legT[s].A, LEN.th, LEN.sh, pole);
    setLimb(up_, lo, H, mid, end);
    if (legT[s].T) setWorld('foot_' + s, legT[s].T.clone().sub(end), hipSide);
  }
  model.updateMatrixWorld(true);

  // 3. What each hand does, and where the held object should be (old positions, shoulder width corrected)
  const latS = wpos(B.upperarm_l).sub(wpos(B.upperarm_r)).normalize();
  const gripUnder = (raw.grip || GRIP[poseId]) === 'under';
  const shared = !!(p.gobletDumbbell || p.medBall || (p.kettlebell && J.wristL.distanceTo(J.wristR) < 0.3 * scale));
  const hands = {};
  for (const s of ['l', 'r']) {
    const S = s.toUpperCase(), sh = wpos(B['upperarm_' + s]);
    const corr = shared ? V3() : latS.clone().multiplyScalar(sh.clone().sub(J['shoulder' + S]).dot(latS));
    hands[s] = { S, sh, G: J['wrist' + S].clone().add(corr), mode: 'relax' };
  }
  const other = (s) => hands[s === 'l' ? 'r' : 'l'];
  const caps = bodyCapsules();
  const headward = J.neck.clone().sub(J.pelvis).normalize();
  const barLike = p.barbell || p.pullUpBar || (p.cableRig && (poseId === 'cable-pulldown' || p.cableRig.bar));
  let held = null; // shared object: { a, b } segment centre line
  if (barLike) {
    const gl = hands.l.G, gr = hands.r.G, ax = gr.clone().sub(gl).normalize();
    const shift = clearance(gl.clone().addScaledVector(ax, -0.12), gr.clone().addScaledVector(ax, 0.12), 0.02, caps, fwd);
    for (const s of ['l', 'r']) { const h = hands[s]; h.G.add(shift); h.mode = 'grip'; h.D = ax.clone(); h.thumb = other(s).G.clone().sub(h.G).multiplyScalar(gripUnder ? -1 : 1); }
  } else if (p.pairDumbbells) {
    const D = toT(p.pairDumbbells.axis || { x: 0, y: 0, z: 1 }).normalize();
    const lateral = Math.abs(D.dot(latS)) > 0.7;
    for (const s of ['l', 'r']) {
      const h = hands[s];
      if (p.pairDumbbells.one && p.pairDumbbells.one.toLowerCase() !== s) continue; // single-arm: the free hand stays empty
      h.G.add(clearance(h.G.clone().addScaledVector(D, -DB_HALF), h.G.clone().addScaledVector(D, DB_HALF), DB.head, caps, fwd));
      h.mode = 'grip'; h.D = D.clone();
      h.thumb = lateral ? other(s).G.clone().sub(h.G).multiplyScalar(gripUnder ? -1 : 1) : headward.clone().add(fwd);
    }
  } else if (p.gobletDumbbell) {
    // Held upright by the top head, hands cupped under it
    const bot = P(p.gobletDumbbell.bottom), top = P(p.gobletDumbbell.top), ax = top.clone().sub(bot).normalize();
    const c = hands.l.G.clone().add(hands.r.G).multiplyScalar(0.5);
    const shift = clearance(c.clone().addScaledVector(ax, -2 * DB_HALF + 0.05), c.clone().addScaledVector(ax, 0.05), DB.head, caps, fwd);
    held = { kind: 'goblet', c: c.add(shift), ax };
    for (const s of ['l', 'r']) { const h = hands[s]; h.mode = 'cup'; h.G = held.c.clone().addScaledVector(latS, (s === 'l' ? 1 : -1) * (DB.head + 0.01)).addScaledVector(ax, -0.03); }
  } else if (p.medBall) {
    const c0 = P(p.medBall.center);
    const c = c0.add(clearance(c0, c0, 0.12, caps, fwd));
    held = { kind: 'ball', c };
    for (const s of ['l', 'r']) { const h = hands[s]; h.mode = 'cup'; h.G = c.clone().addScaledVector(latS, (s === 'l' ? 1 : -1) * 0.13); }
  } else if (p.kettlebells) { // one bell in each hand
    for (const s of ['l', 'r']) {
      const h = hands[s];
      h.G.add(clearance(h.G.clone().addScaledVector(Y, -0.11), h.G.clone().addScaledVector(Y, -0.11), 0.085, caps, fwd));
      h.mode = 'grip'; h.D = latS.clone(); h.thumb = fwd.clone(); h.kb = true;
    }
  } else if (p.kettlebell) {
    const both = shared;
    const c = both ? hands.l.G.clone().add(hands.r.G).multiplyScalar(0.5) : null;
    for (const s of ['l', 'r']) {
      const h = hands[s];
      if (!both && P(p.kettlebell.pos).distanceTo(h.G) > P(p.kettlebell.pos).distanceTo(other(s).G)) continue;
      if (both) h.G = c.clone().addScaledVector(latS, (s === 'l' ? 1 : -1) * 0.045);
      h.G.add(clearance(h.G.clone().addScaledVector(Y, -0.11), h.G.clone().addScaledVector(Y, -0.11), 0.085, caps, fwd));
      h.mode = 'grip'; h.D = latS.clone(); h.thumb = both ? other(s).G.clone().sub(h.G) : fwd.clone();
      h.kb = true;
    }
  } else if (p.dipBars) {
    const along = perp(fwd, Y).normalize();
    for (const s of ['l', 'r']) { const h = hands[s]; h.mode = 'grip'; h.D = along.clone(); h.thumb = along.clone(); }
  } else if (p.cableRig) { // rope handles: neutral, thumbs back toward the face
    for (const s of ['l', 'r']) {
      if (p.cableRig.one && p.cableRig.one.toLowerCase() !== s) continue; // single-handle: the free hand stays empty
      const h = hands[s]; h.mode = 'grip'; h.D = up.clone(); h.thumb = poseId === 'other-tricep-pushdown' ? fwd.clone().add(up) : fwd.clone().negate().add(up);
    }
  }
  for (const s of ['l', 'r']) {
    const h = hands[s];
    if (h.mode === 'relax') {
      if (h.G.y < 0.14) h.mode = 'flat'; // hand on the floor
      else h.G.add(clearance(h.G, h.G, 0.04, caps, fwd));
    }
  }

  // 4. Arms: IK to the wrist that puts the handle (or palm) at G, then turn the hand to match.
  for (const s of ['l', 'r']) {
    const h = hands[s], S = h.S, [up_, lo] = LIMBS[s].arm;
    const oF = J['wrist' + S].clone().sub(J['elbow' + S]).normalize();
    let W;
    if (h.mode === 'grip' || h.mode === 'cup') W = h.G.clone().sub(gripOff[s] || oF.clone().multiplyScalar(GRIP_ALONG));
    else if (h.mode === 'flat') W = V3(h.G.x, Math.max(h.G.y, 0.035), h.G.z);
    else W = h.G.clone();
    const pole = oldPole('arm' + s, J['shoulder' + S], J['elbow' + S], J['wrist' + S], fwd.clone().negate().addScaledVector(up, -0.5));
    const { mid, end } = ik(h.sh, W, LEN.ua, LEN.fa, pole);
    setLimb(up_, lo, h.sh, mid, end);
    const F = end.clone().sub(mid).normalize();
    let a, n;
    if (h.mode === 'grip') {
      a = perp(F, h.D); if (a.lengthSq() < 1e-4) a = perp(fwd, h.D); a.normalize();
      let k = h.D.clone().normalize();
      if (k.clone().multiplyScalar(HAND[s].thumbSign).dot(h.thumb) < 0) k.negate(); // thumb the right way
      n = new THREE.Vector3().crossVectors(k, a);
    } else if (h.mode === 'cup') {
      const c = held.kind === 'goblet' ? held.c.clone().addScaledVector(held.ax, 0.03) : held.c;
      n = c.clone().sub(end).normalize();
      a = perp(F, n); if (a.lengthSq() < 1e-4) a = perp(up, n); a.normalize();
    } else if (h.mode === 'flat') {
      n = V3(0, -1, 0);
      a = perp(F, n); if (a.lengthSq() < 0.09) a = perp(fwd, n).lengthSq() > 1e-4 ? perp(fwd, n) : perp(headward, n); a.normalize();
    }
    if (a) orientHand(s, a, n);
    else { B['hand_' + s].quaternion.copy(HAND[s].restLocal); B['hand_' + s].updateMatrixWorld(true); }
    setFingers(s, h.mode);
    const wr = wpos(B['hand_' + s]);
    if (h.mode === 'grip' || h.mode === 'cup') {
      const along = h.mode === 'grip' ? GRIP_ALONG : 0.07, out = h.mode === 'grip' ? GRIP_OUT : 0.02;
      h.Gact = wr.clone().addScaledVector(a, along).addScaledVector(n, out);
      gripOff[s] = h.Gact.clone().sub(wr);
      h.k = new THREE.Vector3().crossVectors(a, n);
      h.F = F;
    } else h.Gact = wr;
  }

  lastJ = J;
  model.updateMatrixWorld(true);
  placeProps(p, hands, held, fwd, up, P);

  ghost.clear();
  if ($('ghost').checked) for (const v of Object.values(J)) { const d = new THREE.Mesh(dotGeo, dotMat); d.position.copy(v); ghost.add(d); }
}

function placeProps(p, hands, held, fwd, up, P) {
  Object.values(PROPS).forEach((o) => { o.visible = false; });
  rods.forEach((m) => { m.visible = false; }); rodsUsed = 0;
  boxes.forEach((m) => { m.visible = false; }); boxesUsed = 0;
  const MAT = { pad, iron, steel, band: bandMat };
  if (p.boxes) for (const q of p.boxes) box(P, q.c, q.h, q.rot, MAT[q.mat] || pad);
  if (p.rods) for (const q of p.rods) rod(P(q.a), P(q.b), (q.r || 0.02) * scale, MAT[q.mat] || iron);
  const gl = hands.l.Gact, gr = hands.r.Gact, mid = gl.clone().add(gr).multiplyScalar(0.5), ax = gr.clone().sub(gl);
  const axn = ax.clone().normalize();
  if (p.barbell) {
    const half = Math.max(p.barbell.halfWidth * scale, ax.length() / 2 + 0.24);
    const bar = PROPS.bar; bar.visible = true;
    placeAlong(bar, mid.clone().addScaledVector(axn, -half), mid.clone().addScaledVector(axn, half));
    bar.children[0].scale.y = 2 * half;
    bar.getObjectByName('plate-1').position.y = -half * 0.82; bar.getObjectByName('plate1').position.y = half * 0.82;
    if (Q.get('plates') === '0') { bar.getObjectByName('plate-1').visible = bar.getObjectByName('plate1').visible = false; }
  }
  if (p.pullUpBar) { // through the grips, uprights to the floor
    const w = Math.max(0.6, ax.length() / 2 + 0.2);
    const a = mid.clone().addScaledVector(axn, -w), b = mid.clone().addScaledVector(axn, w);
    rod(a, b, 0.016, steel);
    for (const e of [a, b]) rod(V3(e.x, 0, e.z), e.clone().addScaledVector(Y, 0.03), 0.028, iron);
  }
  if (p.dipBars) { // one bar under each hand, running forward
    const along = perp(fwd, Y).normalize();
    for (const g of [gl, gr]) {
      const L = 0.38;
      rod(g.clone().addScaledVector(along, -L), g.clone().addScaledVector(along, L), 0.018, steel);
      const post = g.clone().addScaledVector(along, -L * 0.85);
      rod(V3(post.x, 0, post.z), post, 0.026, iron);
    }
  }
  if (p.cableRig) { // column in front of the lifter, an arm out to the pulley, cable to the handle(s)
    const c = p.cableRig, a = P(c.anchor);
    if (!c.noColumn) {
      const top = Math.max(a.y + 0.06, 1.9 * scale), cz = Math.max(a.z, lastJ.pelvis.z + 0.5 * scale);
      rod(V3(a.x, 0, cz), V3(a.x, top, cz), 0.032, iron);
      rod(V3(a.x, top, cz), V3(a.x, top, a.z), 0.024, iron);
      if (top - a.y > 0.02) rod(V3(a.x, top, a.z), a, 0.006, steel);
    }
    if (c.band) rod(gl, gr, 0.009, bandMat);
    if (p.cableRig && hands.l.mode === 'grip' && Math.abs(hands.l.D.dot(axn)) > 0.9) { // lat bar
      const w = ax.length() / 2 + 0.12;
      rod(mid.clone().addScaledVector(axn, -w), mid.clone().addScaledVector(axn, w), 0.013, steel);
      rod(a, mid, 0.006, steel);
    } else if (!c.noCable && !c.band) {
      if (c.one !== 'R') rod(c.anchorL ? P(c.anchorL) : a, gl, 0.006, steel);
      if (c.one !== 'L') rod(c.anchorR ? P(c.anchorR) : a, gr, 0.006, steel);
    }
  }
  if (p.pairDumbbells) {
    for (const [obj, h] of [[PROPS.dbL, hands.l], [PROPS.dbR, hands.r]]) {
      if (!h.k || p.pairDumbbells.hidden) continue; // this hand holds nothing (single-arm movement)
      placeAlong(obj, h.Gact.clone().addScaledVector(h.k, -0.1), h.Gact.clone().addScaledVector(h.k, 0.1));
      obj.visible = true;
    }
  }
  if (held && held.kind === 'goblet') {
    const g = PROPS.goblet; g.visible = true;
    const topHead = mid.clone().addScaledVector(held.ax, 0.03);
    const c = topHead.clone().addScaledVector(held.ax, -(DB.handle + DB.headLen) / 2);
    placeAlong(g, c.clone().addScaledVector(held.ax, -0.1), c.clone().addScaledVector(held.ax, 0.1));
  }
  if (held && held.kind === 'ball') { PROPS.medBall.position.copy(mid); PROPS.medBall.visible = true; }
  if (p.kettlebells) {
    for (const [obj, h] of [[PROPS.kb, hands.l], [PROPS.kb2, hands.r]]) {
      if (!h.kb) continue;
      const down = p.kettlebells.bottomsUp ? h.F.clone() : h.F.y < 0.3 ? h.F.clone() : h.F.clone().negate().addScaledVector(fwd, -1.2).normalize();
      obj.visible = true; obj.position.copy(h.Gact); obj.quaternion.setFromUnitVectors(V3(0, -1, 0), down);
    }
  }
  if (p.kettlebell) {
    const hs = [hands.l, hands.r].filter((h) => h.kb);
    if (hs.length) {
      const handle = hs.length === 2 ? mid : hs[0].Gact;
      const F = hs.reduce((v, h) => v.add(h.F), V3()).normalize();
      // hanging: the bell continues the line of the arms; pressed or racked: it rests on the back of the forearm
      // goblet hold (two hands, forearms up): the bell hangs straight down under the handle
      let down = F.y < 0.3 ? F.clone() : hs.length === 2 ? V3(0, -1, 0) : hs[0].F.clone().negate().addScaledVector(fwd, -1.2).normalize();
      if (p.kettlebell.bottomsUp) down = hs.length === 2 ? V3(0, 1, 0) : F.clone();
      const kb = PROPS.kb; kb.visible = true;
      kb.position.copy(handle);
      kb.quaternion.setFromUnitVectors(V3(0, -1, 0), down);
    }
  }
  if (p.bench) { // { x0, x1 (old X), top, w: half width }
    const c = { x: (p.bench.x0 + p.bench.x1) / 2, y: p.bench.top - 0.04, z: 0 }, hx = (p.bench.x1 - p.bench.x0) / 2;
    PROPS.bench.visible = true;
    oldBox('top', c, hx, 0.04, p.bench.w);
    oldBox('leg1', { x: p.bench.x0 + 0.08, y: (p.bench.top - 0.08) / 2, z: 0 }, 0.04, (p.bench.top - 0.08) / 2, p.bench.w * 0.85);
    oldBox('leg2', { x: p.bench.x1 - 0.08, y: (p.bench.top - 0.08) / 2, z: 0 }, 0.04, (p.bench.top - 0.08) / 2, p.bench.w * 0.85);
  }
  if (p.flatBench) {
    PROPS.bench.visible = true;
    oldBox('top', { x: -0.22, y: 0.28, z: 0 }, 0.56, 0.04, 0.17);
    oldBox('leg1', { x: -0.62, y: 0.14, z: 0 }, 0.04, 0.14, 0.14);
    oldBox('leg2', { x: 0.22, y: 0.14, z: 0 }, 0.04, 0.14, 0.14);
  }
}

function calibrate(poseId) {
  const r = buildPose(poseId, 0);
  if (isNew(poseId)) { // already in the Human's metres
    scale = 1;
    offset.set(r.pelvis.z, 0, -r.pelvis.x);
    controls.target.set(0, Math.max(0.35, r.pelvis.y * 0.85), 0);
    return;
  }
  const oldLeg = toT(r.hipL).distanceTo(toT(r.kneeL)) + toT(r.kneeL).distanceTo(toT(r.ankleL));
  scale = humanLeg / oldLeg;
  // centre the pelvis over the origin at the start of the rep; keep the old floor (y = 0) as the floor
  const p = toT(r.pelvis).multiplyScalar(scale);
  offset.set(-p.x, 0, -p.z);
  controls.target.set(0, Math.max(0.35, p.y * 0.85), 0);
}
function resetMemo() { Object.keys(memo).forEach((k) => delete memo[k]); gripOff.l = gripOff.r = null; }

// ---- UI ----
const ids = [...new Set([...Object.keys(PB), ...(MOTION ? MOTION.ids() : [])])].sort();
for (const id of ids) { const o = document.createElement('option'); o.value = o.textContent = id; $('pose').appendChild(o); }
let poseId = ids.includes(Q.get('pose')) ? Q.get('pose') : 'goblet-squats';
if (Q.get('embed') === '1') $('ghost').checked = false;
$('pose').value = poseId;
calibrate(poseId);
let playing = !Q.has('t'), cycle = Q.has('t') ? Number(Q.get('t')) / 1000 : 0;
$('t').value = String(Math.round(cycle * 1000));
$('pose').addEventListener('change', () => { poseId = $('pose').value; resetMemo(); calibrate(poseId); });
$('play').addEventListener('click', () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; });
$('play').textContent = playing ? 'Pause' : 'Play';
$('t').addEventListener('input', () => { playing = false; $('play').textContent = 'Play'; cycle = Number($('t').value) / 1000; });
$('info').textContent = `${ids.length} old poses · scale ${scale.toFixed(2)}`;
window.__retarget = { applyPose, ids, B, REST, HAND, LEN, BODY, camera, controls, scene, renderer, setPlaying(on) { playing = on; }, get poseId() { return poseId; }, get J() { return lastJ; } };

/* Camera framed on the old joints of a pose at repT: three-quarter view, or from the side */
function frameOn(id, repT, view) {
  const box = new THREE.Box3();
  for (const v of Object.values(buildPose(id, repT))) if (v && typeof v.x === 'number') box.expandByPoint(toT(v).multiplyScalar(scale).add(offset));
  const c = box.getCenter(V3()), size = box.getSize(V3()).length();
  const dir = view === 'side' ? V3(1, 0.12, 0.05) : view === 'front' ? V3(0.08, 0.15, 1) : V3(1.0, 0.45, 1.25);
  camera.position.copy(c).add(dir.normalize().multiplyScalar(size * 1.55 + 0.6));
  camera.lookAt(c);
  return c;
}

/* ?poster=1: one still frame at the peak, framed, no controls (for tools/capture-posters.mjs) */
if (Q.get('poster') === '1') {
  document.querySelector('.bar').style.display = 'none';
  ghost.visible = false;
  for (const t of [0, 0.25, 0.5, 0.75, 1]) applyPose(poseId, t); // settle grips and bends along the rep
  frameOn(poseId, 1);
  renderer.render(scene, camera);
  document.body.dataset.ready = '1';
  throw new Error('poster done');
}

/* ?sheet=1: contact sheet, framed on the old joints. Default: every pose at its peak. &phases=1: start,
   middle and peak of each pose in one row. &from=&count= a slice of the poses, &view=side|front. */
if (Q.get('sheet') === '1') {
  const phases = Q.get('phases') === '1' ? [0, 0.5, 1] : [1];
  const from = Number(Q.get('from') || 0), list = Q.get('ids') ? Q.get('ids').split(',') : ids.slice(from, from + Number(Q.get('count') || ids.length));
  const COLS = phases.length > 1 ? 3 : 6, W = phases.length > 1 ? 420 : 300, H = phases.length > 1 ? 380 : 260;
  const cells = list.flatMap((id) => phases.map((t) => [id, t]));
  const rows = Math.ceil(cells.length / COLS);
  const sheet = document.createElement('canvas');
  sheet.width = COLS * W; sheet.height = rows * H;
  const g = sheet.getContext('2d');
  g.fillStyle = '#080b12'; g.fillRect(0, 0, sheet.width, sheet.height);
  renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  ghost.visible = false;
  cells.forEach(([id, t], i) => {
    resetMemo();
    calibrate(id);
    for (const tt of [0, 0.25, 0.5, 0.75, 1]) if (tt <= t) applyPose(id, tt); // walk the rep up to t
    applyPose(id, t);
    frameOn(id, t, Q.get('view'));
    renderer.render(scene, camera);
    const x = (i % COLS) * W, y = Math.floor(i / COLS) * H;
    g.drawImage(renderer.domElement, x, y, W, H);
    g.strokeStyle = '#242c3f'; g.strokeRect(x + 0.5, y + 0.5, W - 1, H - 1);
    g.fillStyle = '#ffb24a'; g.font = '600 15px Segoe UI, sans-serif'; g.fillText(`${id} · t=${t}${isNew(id) ? ' · new' : ''}`, x + 8, y + 20);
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
