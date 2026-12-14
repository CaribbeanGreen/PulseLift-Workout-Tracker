/*
 * How the Human looks, shared by proto.js (full guides) and retarget.js (every other movement):
 *   shapeHuman(model)   leaner arms and a slightly larger head, baked into the rest mesh (call before measuring)
 *   dressHuman(model)   skin, short hair, eyes, brows, shorts and trainers
 *   studio(renderer, scene)  lights, reflections, soft shadows, floor
 * Everything is made from the CC0 mesh in code: no extra textures or models.
 * Positions below are in the rest pose: metres, Y up, facing +Z, left arm at +X, 1.81 m tall.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const WAIST = 1.035, HEM = 0.69, SOLE = -0.0095;
const SKIN = 0x9a6d53;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function parts(model) {
  const meshes = [];
  model.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
  const body = meshes.reduce((a, b) => (b.geometry.attributes.position.count > a.geometry.attributes.position.count ? b : a));
  const find = (re) => meshes.find((m) => m !== body && re.test(m.material.name || ''));
  return { meshes, body, eyes: find(/eye/i), brows: find(/hair/i) };
}

export function shapeHuman(model) {
  const { meshes } = parts(model);
  for (const m of meshes) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ax = Math.abs(x);
      if (ax > 0.2 && y > 1.25) { // arms: toward the bone line, easing off at the shoulder and the hand
        const s = 1 - 0.13 * smooth(0.2, 0.31, ax) * (1 - 0.75 * smooth(0.6, 0.71, ax));
        y = 1.456 + (y - 1.456) * s; z = -0.068 + (z + 0.068) * s;
      }
      const h = 1 + 0.07 * (ax < 0.15 ? smooth(1.56, 1.64, y) : 0); // head
      x *= h; y = 1.6 + (y - 1.6) * h; z = -0.017 + (z + 0.017) * h;
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true;
    m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere();
  }
}

const GLSL_PARS = `#include <common>
varying vec3 vLook;
varying vec3 vLookN;
float lookHash(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`;

/* Surface colour by rest position. Runs before any muscle glow the page adds. */
const GLSL_SKIN = `#include <color_fragment>
  float lookRough = 0.0;
  {
    vec3 p = vec3(abs(vLook.x), vLook.yz);
    if (p.y < 0.072) discard;                                               // inside the trainers
    if (p.y > ${(HEM + 0.07).toFixed(3)} && p.y < ${(WAIST - 0.03).toFixed(3)} && p.x < 0.3) discard;  // inside the shorts
    // hair: forehead line, temple, round the ear, nape
    float line = mix(1.655, 1.700, smoothstep(-0.075, -0.035, p.z));
    line = mix(line, 1.742, smoothstep(0.018, 0.034, p.z));
    line = mix(line, 1.783 - 0.10 * p.x, smoothstep(0.045, 0.066, p.z));
    line += 0.0025 * sin(p.x * 420.0) * sin(p.z * 390.0);
    float ear = 1.0 - smoothstep(0.9, 1.15, length((p - vec3(0.092, 1.692, -0.018)) * vec3(0.0, 27.0, 40.0)));
    float hair = p.y > 1.6 && p.x < 0.16 ? smoothstep(line - 0.004, line + 0.005, p.y) * (1.0 - ear) : 0.0;
    float grain = lookHash(vLook * vec3(900.0, 420.0, 900.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.020, 0.015, 0.012) * (0.75 + 0.5 * grain), hair * 0.97);
    // warmer lips
    float lips = 1.0 - smoothstep(0.6, 1.0, length((p - vec3(0.0, 1.6485, 0.115)) * vec3(40.0, 105.0, 22.0)));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.93, 0.66, 0.64), lips * 0.6);
    // ribbed sock above the trainers
    float sock = 1.0 - smoothstep(0.1565, 0.1580, p.y);
    float cuff = smoothstep(0.1385, 0.1400, p.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.60, 0.62, 0.65) * mix(1.0, 0.86 + 0.14 * step(0.5, fract(atan(p.x - 0.114, p.z + 0.085) * 14.0)), cuff), sock);
    lookRough = max(hair, sock);
  }`;
const GLSL_SHORTS = `#include <color_fragment>
  float lookRough = 1.0;
  {
    vec3 p = vec3(abs(vLook.x), vLook.yz);
    if (p.y < ${HEM.toFixed(3)} || p.y > ${WAIST.toFixed(3)}) discard;
    float waist = smoothstep(${(WAIST - 0.036).toFixed(3)}, ${(WAIST - 0.034).toFixed(3)}, p.y);
    float hem = 1.0 - smoothstep(${(HEM + 0.012).toFixed(3)}, ${(HEM + 0.0135).toFixed(3)}, p.y);
    float side = (1.0 - smoothstep(0.0065, 0.0085, abs(p.z + 0.040))) * step(0.12, p.x) * (1.0 - waist) * (1.0 - hem);
    diffuseColor.rgb = vec3(0.026, 0.031, 0.044);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.050, 0.058, 0.078), max(waist, hem));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.45, 0.07), side * 0.85);
  }`;

/* Add the look to a MeshStandardMaterial's shader; part is 'skin' or 'shorts'. */
export function patchLook(shader, part) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 aLook;\nvarying vec3 vLook;\nvarying vec3 vLookN;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook = aLook;\nvLookN = normal;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', GLSL_PARS)
    .replace('#include <color_fragment>', part === 'shorts' ? GLSL_SHORTS : GLSL_SKIN)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.92, lookRough);');
  if (part === 'skin') {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps
      .replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (1.0 - lookRough) * smoothstep(0.012, 0.045, abs(vLook.y - 1.60));'));
  }
}

function plainMaterial(part, opts) {
  const mat = new THREE.MeshStandardMaterial(opts);
  mat.onBeforeCompile = (shader) => patchLook(shader, part);
  mat.customProgramCacheKey = () => 'look-' + part;
  return mat;
}

/* The shorts are the hip and thigh triangles of the body, smoothed and pushed outward. */
function shortsGeometry(src) {
  const pos = src.attributes.position, idx = src.index, n = pos.count;
  const inside = (i) => { const y = pos.getY(i); return y > HEM - 0.07 && y < WAIST + 0.05 && Math.abs(pos.getX(i)) < 0.34; };
  // weld vertices that share a position (UV seams), so smoothing does not open gaps
  const weld = new Int32Array(n), keyed = new Map(), V = [];
  for (let i = 0; i < n; i++) {
    const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => Math.round(v * 1e5)).join();
    if (!keyed.has(k)) { keyed.set(k, V.length); V.push(new THREE.Vector3().fromBufferAttribute(pos, i)); }
    weld[i] = keyed.get(k);
  }
  const tris = [], near = V.map(() => new Set());
  for (let t = 0; t < idx.count; t += 3) {
    const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
    if (!inside(a) || !inside(b) || !inside(c)) continue;
    tris.push(a, b, c);
    const [p, q, r] = [weld[a], weld[b], weld[c]];
    near[p].add(q).add(r); near[q].add(p).add(r); near[r].add(p).add(q);
  }
  const normalsOf = (P) => {
    const N = P.map(() => new THREE.Vector3()), u = new THREE.Vector3(), v = new THREE.Vector3();
    for (let t = 0; t < tris.length; t += 3) {
      const [a, b, c] = [weld[tris[t]], weld[tris[t + 1]], weld[tris[t + 2]]];
      u.subVectors(P[b], P[a]).cross(v.subVectors(P[c], P[a]));
      N[a].add(u); N[b].add(u); N[c].add(u);
    }
    return N.map((w) => w.normalize());
  };
  const N0 = normalsOf(V);
  let P = V.map((v) => v.clone());
  for (let k = 0; k < 8; k++) P = P.map((p, i) => {
    if (near[i].size < 3) return p;
    const m = new THREE.Vector3(); near[i].forEach((j) => m.add(P[j])); m.multiplyScalar(1 / near[i].size);
    return p.clone().lerp(m, 0.55);
  });
  P = P.map((p, i) => {
    const room = 0.005 + 0.017 * smooth(0.95, HEM, V[i].y);     // close at the waist, loose at the hem
    const out = p.clone().sub(V[i]).dot(N0[i]);                  // never under the skin
    return p.addScaledVector(N0[i], Math.max(0, room - out));
  });
  const N = normalsOf(P);
  const g = new THREE.BufferGeometry();
  const A = new Float32Array(n * 3), B = new Float32Array(n * 3), L = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { P[weld[i]].toArray(A, i * 3); N[weld[i]].toArray(B, i * 3); P[weld[i]].toArray(L, i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(A, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(B, 3));
  g.setAttribute('aLook', new THREE.BufferAttribute(L, 3));
  g.setAttribute('skinIndex', src.attributes.skinIndex);
  g.setAttribute('skinWeight', src.attributes.skinWeight);
  g.setIndex(tris);
  return g;
}

/* Trainers: cross-sections from heel to toe, bending with the ball of the foot. */
const SHOE = [ // z, centre x, half width, top y
  [-0.162, 0.120, 0.001, 0.030], [-0.160, 0.120, 0.018, 0.050], [-0.153, 0.120, 0.031, 0.082], [-0.138, 0.120, 0.040, 0.108], [-0.115, 0.120, 0.045, 0.117],
  [-0.085, 0.121, 0.048, 0.117], [-0.055, 0.123, 0.051, 0.113], [-0.025, 0.127, 0.053, 0.104], [0.010, 0.131, 0.056, 0.090],
  [0.045, 0.134, 0.060, 0.074], [0.080, 0.133, 0.060, 0.060], [0.110, 0.127, 0.053, 0.051], [0.132, 0.121, 0.041, 0.043],
  [0.145, 0.118, 0.026, 0.035], [0.151, 0.117, 0.012, 0.027], [0.153, 0.117, 0.001, 0.020]
];
function shoeGeometry(skeleton) {
  const bi = (name) => skeleton.bones.findIndex((b) => b.name === name);
  const P = [], C = [], SI = [], SW = [], I = [];
  const white = [0.62, 0.64, 0.67], upper = [0.030, 0.035, 0.048];
  const ARCH = 9, SOLE_TOP = 0.017;
  for (const s of [1, -1]) {
    const foot = bi(s > 0 ? 'foot_l' : 'foot_r'), ball = bi(s > 0 ? 'ball_l' : 'ball_r');
    const bands = [
      { col: () => white, ring: ([, , w]) => [[-w * 0.86, SOLE], [-w * 1.05, SOLE + 0.006], [-w * 1.05, SOLE_TOP]] },
      { col: () => white, ring: ([, , w]) => [[w * 1.05, SOLE_TOP], [w * 1.05, SOLE + 0.006], [w * 0.86, SOLE]] },
      { col: () => white, ring: ([, , w]) => [[w * 0.86, SOLE], [-w * 0.86, SOLE]] },
      { col: () => upper,
        ring: ([, , w, top]) => Array.from({ length: ARCH + 1 }, (_, k) => {
          const a = Math.PI * (1 - k / ARCH), c = Math.cos(a), h = Math.sin(a);
          return [Math.sign(c) * Math.abs(c) ** 0.72 * w, SOLE_TOP - 0.002 + (top - SOLE_TOP) * h ** 0.85];
        }) }
    ];
    for (const band of bands) {
      const start = P.length / 3; let len = 0;
      for (const sec of SHOE) {
        const ring = band.ring(sec); len = ring.length;
        const toe = smooth(0.025, 0.085, sec[0]);
        ring.forEach(([dx, y]) => {
          P.push(s * (sec[1] + dx), y, sec[0]);
          C.push(...band.col());
          SI.push(foot, ball, 0, 0); SW.push(1 - toe, toe, 0, 0);
        });
      }
      for (let r = 0; r + 1 < SHOE.length; r++) for (let k = 0; k + 1 < len; k++) {
        const a = start + r * len + k, b = a + 1, c = a + len, d = c + 1;
        if (s > 0) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aLook', new THREE.Float32BufferAttribute(P.slice(), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/* Laces on the tongue, a toe cap and one slanted stripe on the side, drawn by position. */
function shoeMaterial() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLook;\nvarying vec3 vLook;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook = aLook;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLook;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec3 p = vec3(abs(vLook.x), vLook.yz);
          float up = step(0.0172, p.y);
          float dx = abs(p.x - mix(0.124, 0.134, smoothstep(-0.05, 0.04, p.z)));
          float tongue = up * (1.0 - smoothstep(0.0200, 0.0212, dx)) * step(-0.048, p.z) * step(p.z, 0.052);
          float lace = smoothstep(0.50, 0.56, fract((p.z + 0.048) / 0.0166)) * (1.0 - smoothstep(0.0165, 0.0175, dx));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.012, 0.014, 0.020), vec3(0.60, 0.62, 0.65), lace), tongue);
          float cap = up * smoothstep(0.1000, 0.1012, p.z + 0.25 * dx);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.062, 0.070, 0.092), cap);
          float st = p.z + 0.030 + (p.y - 0.045) * 0.55;
          float stripe = up * step(0.030, dx) * (1.0 - smoothstep(0.0075, 0.0085, abs(st))) * step(p.y, 0.088);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.40, 0.05), stripe);
        }`);
  };
  mat.customProgramCacheKey = () => 'look-shoe';
  return mat;
}

/**
 * Returns { body, extras }. makeMaterial(part, opts) lets a page supply its own material for 'skin' and
 * 'shorts' (proto.js adds the muscle glow); it must call patchLook.
 */
export function dressHuman(model, makeMaterial = plainMaterial) {
  const { body, eyes, brows } = parts(model);
  const normalMap = body.material.normalMap || null;
  body.geometry.setAttribute('aLook', body.geometry.attributes.position.clone());
  body.material = makeMaterial('skin', { color: SKIN, roughness: 0.56, metalness: 0, ...(normalMap ? { normalMap, normalScale: new THREE.Vector2(0.62, 0.62) } : {}) });

  const extras = [];
  const wear = (geometry, material, name) => {
    const m = new THREE.SkinnedMesh(geometry, material);
    m.name = name;
    m.position.copy(body.position); m.quaternion.copy(body.quaternion); m.scale.copy(body.scale);
    body.parent.add(m);
    m.updateMatrixWorld(true);
    m.bind(body.skeleton, body.bindMatrix);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    extras.push(m);
    return m;
  };
  wear(shortsGeometry(body.geometry), makeMaterial('shorts', { color: 0xffffff, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }), 'shorts');
  wear(shoeGeometry(body.skeleton), shoeMaterial(), 'trainers');

  if (eyes) {
    const p = eyes.geometry.attributes.position, box = new THREE.Box3(), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.x > 0) box.expandByPoint(v); }
    const c = box.getCenter(new THREE.Vector3());
    eyes.geometry.setAttribute('aLook', p.clone());
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0 });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uEye = { value: c };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aLook;\nvarying vec3 vLook;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook = aLook;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLook;\nuniform vec3 uEye;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float er = length(vec2(abs(vLook.x) - uEye.x, vLook.y - uEye.y));
          diffuseColor.rgb = vec3(0.40, 0.37, 0.35);
          diffuseColor.rgb = mix(vec3(0.085, 0.040, 0.018), diffuseColor.rgb, smoothstep(0.0066, 0.0074, er));
          diffuseColor.rgb = mix(vec3(0.004), diffuseColor.rgb, smoothstep(0.0028, 0.0034, er));
          diffuseColor.rgb *= mix(1.0, 0.25, smoothstep(0.0005, 0.0065, vLook.y - uEye.y)); // shade of the upper lid`);
    };
    eyes.material = mat; eyes.visible = true; eyes.frustumCulled = false; eyes.castShadow = false;
  }
  if (brows) {
    const p = brows.geometry.attributes.position; // thinner, and less of an angry slant
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(p.getX(i)), mid = 1.7245 + 0.006 * smooth(0.012, 0.045, ax) - 0.004 * smooth(0.045, 0.066, ax);
      p.setY(i, mid + (p.getY(i) - mid) * 0.58 + 0.0028 * (1 - smooth(0.012, 0.042, ax)));
      p.setZ(i, p.getZ(i) - 0.0015);
    }
    brows.material = new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.9, side: THREE.DoubleSide });
    brows.visible = true; brows.frustumCulled = false; brows.castShadow = false;
  }
  body.castShadow = true; body.receiveShadow = true; body.frustumCulled = false;
  return { body, extras };
}

export function studio(renderer, scene) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  scene.add(new THREE.HemisphereLight(0xcfdcff, 0x1a1a22, 0.45));
  const key = new THREE.DirectionalLight(0xfff0df, 2.7);
  key.position.set(2.0, 4.0, 2.8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { near: 0.5, far: 10, left: -2.2, right: 2.2, top: 2.4, bottom: -2.2 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  scene.add(key);
  const cool = new THREE.DirectionalLight(0x7fabff, 1.7); cool.position.set(-2.6, 2.0, -2.4); scene.add(cool);
  const warm = new THREE.DirectionalLight(0xff9a66, 0.7); warm.position.set(2.8, 1.2, -2.2); scene.add(warm);

  // floor: a pool of light that fades out, plus the shadow
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  grad.addColorStop(0, 'rgba(96,116,158,0.50)'); grad.addColorStop(0.45, 'rgba(62,78,112,0.26)'); grad.addColorStop(1, 'rgba(30,40,60,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.0, 64), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = -0.012; pool.renderOrder = -2; scene.add(pool);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.5 }));
  shade.rotation.x = -Math.PI / 2; shade.position.y = -0.0105; shade.receiveShadow = true; shade.renderOrder = -1; scene.add(shade);
}
