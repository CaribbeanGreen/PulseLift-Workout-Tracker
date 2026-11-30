/*
 * PulseLift exercise definitions: motion (placement, phase timing, poses).
 *
 * The coaching text lives in js/data/form-guides.js (global FORM_GUIDE_CONTENT, loaded by a classic
 * script tag before this module) and is merged in below, so the tracker and this guide share it.
 *
 * Poses are written against a small context the 3D page passes in, so this file has no 3D-library
 * imports and the library page can read the same data.
 *
 * World axes: +Y up. Standing exercises face +Z with the character's left at +X.
 * `u` runs from 1 (start position) to 0 (far end of the movement) and can overshoot slightly.
 * `flare` runs 0 (correct form) to 1 (the common mistake).
 */

export const MUSCLE_KEYS = ['pecs', 'frontDelts', 'sideDelts', 'rearDelts', 'biceps', 'triceps', 'forearms', 'core',
  'quads', 'hamstrings', 'glutes', 'calves', 'lats', 'upperBack', 'lowerBack'];
export const MUSCLE_LABELS = {
  pecs: 'Pectorals', frontDelts: 'Front delts', sideDelts: 'Side delts', rearDelts: 'Rear delts', biceps: 'Biceps',
  triceps: 'Triceps', forearms: 'Forearms', core: 'Core', quads: 'Quadriceps', hamstrings: 'Hamstrings',
  glutes: 'Glutes', calves: 'Calves', lats: 'Lats', upperBack: 'Upper back', lowerBack: 'Lower back'
};

/* Four phases. "down first" exercises lower then lift (press, squat); "up first" lift then lower (curl, row). */
const downFirst = (a, b, c, d) => [
  { from: 0.0, to: 0.12, at: 0.04, tempo: 'hold', out: false, ...a },
  { from: 0.12, to: 0.55, at: 0.34, tempo: '2 s', out: false, ...b },
  { from: 0.55, to: 0.66, at: 0.6, tempo: 'pause', out: false, ...c },
  { from: 0.66, to: 1.0, at: 0.8, tempo: '1 s', out: true, ...d }
];
const upFirst = (a, b, c, d) => [
  { from: 0.0, to: 0.08, at: 0.03, tempo: 'hold', out: false, ...a },
  { from: 0.08, to: 0.34, at: 0.26, tempo: '1 s', out: true, ...b },
  { from: 0.34, to: 0.45, at: 0.4, tempo: 'pause', out: true, ...c },
  { from: 0.45, to: 1.0, at: 0.66, tempo: '2 s', out: false, ...d }
];

/* ---- shared pose pieces ---- */
const standLeg = (c, l) => { l.A.copy(l.A0); l.pole.set(l.s * 0.25 + l.s * c.knee * 0.45, 0, 1); l.yaw = 9; };
const hangArm = (c, a, out = 0.07, fwd = 0.02) => {
  a.W.set(a.S.x + a.s * out, a.S.y - (a.L1 + a.L2) * 0.97, a.S.z + fwd);
  a.pole.set(0, 0, -1); // elbow points back, so the palms face the thighs
};
const n3 = (v, x, y, z) => v.set(x, y, z).normalize();

const MOTION = {
  'db-bench-press': {
    placement: 'bench', wedge: true,
    timing: downFirst,
    arm(c, a) {
      const th = c.lerp(45, 88, c.flare) * c.DEG, drop = c.lerp(14, 6, c.flare) * c.DEG;
      a.pole.set(a.s * Math.sin(th), 0, Math.cos(th)); // elbow angle measured out from the torso line
      const bx = a.S.x + a.pole.x * a.L1 * Math.cos(drop), by = a.S.y - a.L1 * Math.sin(drop) + a.L2, bz = a.S.z + a.pole.z * a.L1 * Math.cos(drop);
      const topX = Math.max(Math.abs(a.S.x) - 0.015, c.DB.handleHalf + c.DB.headLen + 0.03);
      a.W.set(c.lerp(bx, a.s * topX, a.u), c.lerp(by, a.S.y + (a.L1 + a.L2) * 0.972, a.u), c.lerp(bz, a.S.z, a.u));
    },
    leg(c, l) { l.A.set(l.H.x + l.s * 0.11, c.ankleH, l.H.z + 0.47); l.pole.set(l.s * (0.22 + c.knee * 0.45), 1, 0.1); l.yaw = 14; }
  },

  'db-squat': {
    placement: 'stand',
    timing: downFirst,
    torso(c) { const e = c.clamp(1 - c.u, -0.05, 1.08); c.pelvis(0, -1.0 * c.thigh * e, -0.5 * c.thigh * e, 17 * c.DEG * e); c.spine(9 * c.DEG * e); },
    arm(c, a) { hangArm(c, a, 0.09, 0.0); },
    leg(c, l) { const e = c.clamp(1 - c.u, 0, 1); standLeg(c, l); l.pole.x = l.s * c.lerp(0.34, -0.42, c.flare * e) + l.s * c.knee * 0.3; l.yaw = 16; }
  },

  'db-romanian-deadlift': {
    placement: 'stand',
    timing: downFirst,
    torso(c) {
      const e = c.clamp(1 - c.u, -0.04, 1.06);
      c.pelvis(0, -0.12 * c.thigh * e, -0.44 * c.thigh * e, c.lerp(58, 30, c.flare) * c.DEG * e);
      c.spine(c.lerp(6, 46, c.flare) * c.DEG * e);
    },
    arm(c, a) { a.W.set(a.S.x - a.s * 0.02, a.S.y - (a.L1 + a.L2) * 0.97, a.S.z + 0.03); a.pole.set(a.s, 0, 0.05); },
    leg(c, l) { standLeg(c, l); l.pole.x = l.s * 0.18; }
  },

  'db-overhead-press': {
    placement: 'stand', upFirst: true,
    timing: upFirst,
    torso(c) { const e = c.clamp(1 - c.u, 0, 1); c.pelvis(0, 0, 0.035 * c.flare * e, 0); c.spine(-17 * c.DEG * c.flare * (0.35 + 0.65 * e)); },
    arm(c, a) {
      const e = c.clamp(1 - a.u, -0.06, 1.05);
      n3(a.pole, a.s * 0.5, -0.82, 0.3);
      const ex = a.S.x + a.pole.x * a.L1, ey = a.S.y + a.pole.y * a.L1, ez = a.S.z + a.pole.z * a.L1;
      a.W.set(c.lerp(ex, a.S.x - a.s * 0.015, e), c.lerp(ey + a.L2, a.S.y + (a.L1 + a.L2) * 0.972, e), c.lerp(ez, a.S.z + 0.0, e));
      n3(a.pole, a.s * 0.62, 0, 0.42);
    },
    leg: standLeg
  },

  'db-bent-over-row': {
    placement: 'stand', upFirst: true,
    timing: upFirst,
    torso(c) {
      const e = c.clamp(1 - c.u, 0, 1);
      c.pelvis(0, -0.14 * c.thigh, -0.36 * c.thigh, c.lerp(46, 46 - 30 * e, c.flare) * c.DEG);
      c.spine(c.lerp(10, 10 - 12 * e, c.flare) * c.DEG);
    },
    arm(c, a) {
      const e = c.clamp(1 - a.u, -0.05, 1.06), L = a.L1 + a.L2;
      a.W.set(a.S.x + a.s * c.lerp(0.02, 0.07, e), a.S.y - L * c.lerp(0.97, 0.40, e), a.S.z - L * c.lerp(0.0, 0.22, e));
      n3(a.pole, a.s * 0.25, 0.45, -1);
    },
    leg(c, l) { standLeg(c, l); l.pole.x = l.s * 0.2; }
  },

  'db-biceps-curl': {
    placement: 'stand', upFirst: true, twist: 90,
    timing: upFirst,
    torso(c) { const e = c.clamp(1 - c.u, 0, 1); c.spine(-13 * c.DEG * c.flare * Math.sin(Math.PI * Math.min(e, 0.8) / 0.8)); },
    arm(c, a) {
      const e = c.clamp(1 - a.u, -0.03, 1.04);
      const drift = 0.42 * c.flare * e;
      n3(a.pole, a.s * 0.09, -0.99 + drift * 0.3, 0.02 + drift);
      const ex = a.S.x + a.pole.x * a.L1, ey = a.S.y + a.pole.y * a.L1, ez = a.S.z + a.pole.z * a.L1;
      const phi = c.lerp(7, 142, e) * c.DEG;
      a.W.set(ex, ey - Math.cos(phi) * a.L2, ez + Math.sin(phi) * a.L2);
      a.pole.set(0, -0.1, -1);
    },
    leg: standLeg
  },

  'db-lateral-raise': {
    placement: 'stand', upFirst: true,
    timing: upFirst,
    arm(c, a) {
      const e = c.clamp(1 - a.u, -0.03, 1.05);
      const al = c.lerp(9, c.lerp(86, 122, c.flare), e) * c.DEG;
      n3(a.pole, a.s * Math.sin(al), -Math.cos(al), 0.1);
      const L = (a.L1 + a.L2) * 0.955;
      a.W.set(a.S.x + a.pole.x * L, a.S.y + a.pole.y * L, a.S.z + a.pole.z * L);
      a.pole.set(0, -0.18, -1);
    },
    leg: standLeg
  },

  'db-reverse-lunge': {
    placement: 'stand',
    timing: downFirst,
    torso(c) { const e = c.clamp(1 - c.u, -0.03, 1.05); c.pelvis(-0.02 * e, -0.86 * c.thigh * e, -0.56 * c.thigh * e, 9 * c.DEG * e); c.spine(3 * c.DEG * e); },
    arm(c, a) { hangArm(c, a, 0.09, 0.0); },
    leg(c, l) {
      const e = c.clamp(1 - c.u, 0, 1);
      if (l.s > 0) { // front leg
        l.A.copy(l.A0); l.pole.set(l.s * c.lerp(0.16, -0.55, c.flare * e), 0, 1); l.yaw = 6;
      } else {       // back leg steps back onto the ball of the foot
        const stride = 1.3 * c.thigh;
        l.A.set(l.A0.x, l.A0.y + 0.10 * Math.sin(Math.PI * e) * (e < 1 ? 1 : 0) + 0.075 * e, l.A0.z - stride * e);
        l.pole.set(l.s * 0.08, -1.1 * e, 1); l.yaw = 2; l.pitch = 58 * e;
      }
    }
  }
};

/* Text from js/data/form-guides.js plus motion from MOTION. */
export const EXERCISES = Object.fromEntries(Object.entries(MOTION).map(([id, { timing, ...motion }]) => {
  const text = FORM_GUIDE_CONTENT[id];
  return [id, { ...text, ...motion, phases: timing(...text.phases) }];
}));

export const EXERCISE_ORDER = ['db-bench-press', 'db-overhead-press', 'db-lateral-raise', 'db-bent-over-row', 'db-biceps-curl',
  'db-squat', 'db-romanian-deadlift', 'db-reverse-lunge'];
