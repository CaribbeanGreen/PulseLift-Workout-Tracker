/**
 * PulseLift motion library: movements written for the 3D Human's own proportions.
 *
 * The older builders in poses.js were drawn for a stick figure whose bone lengths change from one movement
 * to the next (a push-up's legs are a quarter shorter than a squat's), and some of their paths are not how
 * the lift is done (the bench bar came straight down over the shoulders). Each movement here is built from
 * the Human's measured segment lengths and from standard technique cues, so contacts are exact (feet
 * planted, hands on the floor or the bar) and the path is the coached one.
 *
 * Output: the same joint set as poses.js, in the same space (+X forward, +Y up, character left at -Z),
 * in metres of the Human, so prototype/retarget.js can use either. `wrist` is where the hand holds the
 * handle (or the wrist itself for empty or flat hands); `elbow` and `knee` only say which way the joint
 * points, the Human's IK does the rest. retarget.js prefers these over poses.js when an id is defined here.
 *
 * repT: 0 = start of the rep, 1 = its far end (the bottom of a press or squat, the top of a pull).
 */
(function () {
  const D = Math.PI / 180;
  const v = (x, y, z) => ({ x, y, z });
  const add = (...vs) => vs.reduce((a, b) => v(a.x + b.x, a.y + b.y, a.z + b.z));
  const sub = (a, b) => v(a.x - b.x, a.y - b.y, a.z - b.z);
  const mul = (a, s) => v(a.x * s, a.y * s, a.z * s);
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const len = (a) => Math.hypot(a.x, a.y, a.z);
  const norm = (a) => mul(a, 1 / (len(a) || 1));
  const mix = (a, b, t) => v(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
  const rot = (a, k, deg) => { // Rodrigues: turn a about unit axis k
    const t = deg * D, c = Math.cos(t), s = Math.sin(t);
    return add(mul(a, c), mul(cross(k, a), s), mul(k, dot(k, a) * (1 - c)));
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const sag = (deg) => v(Math.sin(deg * D), Math.cos(deg * D), 0); // in the side plane: 0 = up, +90 = forward
  const side = (S) => (S === 'L' ? 1 : -1);                          // left is -Z: z = -side * width

  // The Human, measured by retarget.js at load (these are its values; retarget passes the live ones in)
  const BODY = {
    th: 0.429, sh: 0.459, ua: 0.251, fa: 0.244, torso: 0.549, shDrop: 0.065, shBack: 0.024, shW: 0.212,
    hipW: 0.114, ankleH: 0.086, foot: 0.15, head: 0.2, back: 0.11, chest: 0.13, grip: 0.118
  };
  const REACH = 0.985; // as retarget.js: limbs never fully straight

  // Keyframes [[t, params], ...]: numbers are eased between keys, nested objects per entry.
  function at(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, a] = keys[i], [t1, b] = keys[i + 1];
      if (t <= t1) return blend(a, b, smooth((t - t0) / Math.max(t1 - t0, 1e-6)));
    }
    return keys[keys.length - 1][1];
  }
  function blend(a, b, u) {
    if (typeof a === 'number') return lerp(a, b, u);
    if (a && typeof a === 'object') { const o = {}; for (const k of Object.keys(a)) o[k] = k in b ? blend(a[k], b[k], u) : a[k]; return o; }
    return a;
  }

  /* ---- building blocks ---- */

  // Pelvis (hip centre) P, trunk direction `up` (pelvis -> neck) and chest normal `fwd`. curve rounds the
  // upper back forward (deg), head tips the head forward (deg). Returns the upper-chest frame for the arms.
  function torso(J, b, P, up, fwd, o = {}) {
    up = norm(up); fwd = norm(sub(fwd, mul(up, dot(fwd, up))));
    const left = norm(cross(up, fwd));
    J.pelvis = P;
    J.hipL = add(P, mul(left, b.hipW)); J.hipR = add(P, mul(left, -b.hipW));
    const c = o.curve || 0, u2 = rot(up, left, c * 0.5), u3 = rot(up, left, c), f3 = rot(fwd, left, c);
    J.waist = add(P, mul(up, b.torso * 0.3));
    J.chest = add(J.waist, mul(u2, b.torso * 0.4));
    J.neck = add(J.chest, mul(u3, b.torso * 0.3));
    J.head = add(J.neck, mul(rot(u3, left, o.head || 0), b.head));
    for (const S of ['L', 'R']) J['shoulder' + S] = add(J.neck, mul(u3, -b.shDrop), mul(f3, -b.shBack), mul(left, side(S) * b.shW));
    return { up: u3, fwd: f3, left };
  }
  // Where the shoulders end up for a pelvis P and trunk direction (to place a body by its shoulders)
  const shoulderLine = (b) => b.torso - b.shDrop;

  // Arm from joint angles (deg): abd = out to the side, flex = forward/up from hanging, elbow = bend,
  // turn = upper-arm rotation (+ points the elbow out). grip: the wrist point moves into the closed hand.
  function arm(J, b, S, fr, a) {
    const s = side(S), sh = J['shoulder' + S];
    let ua = mul(fr.up, -1), ant = fr.fwd;
    ua = rot(ua, fr.fwd, s * (a.abd || 0)); ant = rot(ant, fr.fwd, s * (a.abd || 0));
    ua = rot(ua, fr.left, -(a.flex || 0)); ant = rot(ant, fr.left, -(a.flex || 0));
    if (a.turn) ant = rot(ant, ua, s * a.turn);
    const hinge = norm(cross(ua, ant));
    const fa = rot(ua, hinge, Math.max(a.elbow || 0, 20));
    J['elbow' + S] = add(sh, mul(ua, b.ua));
    J['wrist' + S] = add(J['elbow' + S], mul(fa, b.fa + (a.grip ? b.grip : 0)));
  }
  // Arm to a hand target; pole = the way the elbow points
  function armTo(J, S, target, pole) {
    J['wrist' + S] = target;
    J['elbow' + S] = add(mix(J['shoulder' + S], target, 0.5), mul(norm(pole), 0.12));
  }
  // Leg to an ankle target; pole = the way the knee points. toe: direction of the foot.
  function legTo(J, b, S, ankle, pole, toeDir) {
    J['ankle' + S] = ankle;
    J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), mul(norm(pole), 0.12));
    J['toe' + S] = add(ankle, mul(norm(toeDir), b.foot));
  }
  // Standing legs from the floor up: ankle positions, shin lean forward (deg) and knee bend (deg).
  // Returns the hip centre given by the left leg (both legs share the stance unless split).
  function standFrom(b, o) {
    const lean = o.shin || 0, knee = o.knee || 0;
    const ankle = v(o.x || 0, b.ankleH, 0);
    const kneeP = add(ankle, mul(sag(lean), b.sh));
    return add(kneeP, mul(sag(lean - knee), b.th));
  }
  function feetFlat(J, b, S, x, half, toeOut = 8) {
    const s = side(S);
    const ankle = v(x, b.ankleH, -s * half);
    J['ankle' + S] = ankle;
    J['toe' + S] = add(ankle, v(b.foot * Math.cos(toeOut * D), -0.05, -s * b.foot * Math.sin(toeOut * D)));
    return ankle;
  }

  const MOTION = {};

  /* ---- Push-up: hands under the shoulders a little wider than them, body in one straight line from heels to
     head, elbows about 45 degrees from the body, chest to a fist's height off the floor. Pivots on the toes. */
  MOTION['bw-pushup'] = (t, b) => {
    const J = {};
    const A = v(0, 0.12, 0);                                  // ankles over the toes
    const legL = (b.th + b.sh) * REACH, Lt = shoulderLine(b), L = legL + Lt;
    const shY = lerp(0.035 + (b.ua + b.fa) * REACH, 0.2, t);   // shoulder joint height: arms long -> chest low
    const top = Math.asin((0.035 + (b.ua + b.fa) * REACH - A.y) / L);
    const th = Math.asin((shY - A.y) / L);
    const dir = v(Math.cos(th), Math.sin(th), 0);
    const hip = add(A, mul(dir, legL));
    const fr = torso(J, b, hip, dir, v(Math.sin(th), -Math.cos(th), 0), { head: 8 });
    const handX = A.x + Math.cos(top) * L;                    // under the shoulders at the top
    for (const S of ['L', 'R']) {
      const s = side(S);
      armTo(J, S, v(handX, 0.03, -s * (b.shW + 0.07)), v(-0.55, 0.35, -s * 0.75));
      J['ankle' + S] = v(A.x, A.y, -s * 0.09);
      J['knee' + S] = add(mix(J['hip' + S], J['ankle' + S], 0.5), v(0, -0.12, 0));
      J['toe' + S] = add(J['ankle' + S], v(0.05, -0.11, 0));
    }
    J.props = { flatExerciseMat: true };
    return J;
  };

  /* ---- Pull-up: overhand, hands a little wider than the shoulders, from a hang (feet off the floor) until
     the chin clears the bar. The bar stays put; the body rises, chest up and leaning back slightly at the top. */
  function hang(b, t, o) {
    const J = {};
    const grip = (b.ua + b.fa) * REACH + b.grip;
    const knee = o.knee, hipFlex = o.hipFlex;
    // bar high enough that the feet clear the floor by about 15 cm in the hang
    const legDrop = b.th * Math.cos(hipFlex * D) + b.sh * Math.cos((knee - hipFlex) * D);
    const barY = Math.max(2.1, 0.15 + b.ankleH + legDrop + shoulderLine(b) + grip);
    const shY = lerp(barY - grip, barY - 0.17, t * o.pull);
    const lean = lerp(0, -12, t * o.pull);                      // trunk leans back as the chest comes up
    const up = sag(lean);
    const shoulderC = v(0, shY, 0);
    const P = sub(shoulderC, mul(up, shoulderLine(b)));
    const fr = torso(J, b, P, up, sag(lean + 90), { head: -5 });
    const barX = 0.05;                                         // the bar does not move
    for (const S of ['L', 'R']) {
      const s = side(S);
      armTo(J, S, v(barX, barY, -s * (b.shW * 1.35)), v(0.25, -0.3, -s * 0.9));
      const thigh = sag(180 - hipFlex - lean), hip = J['hip' + S];
      const kneeP = add(hip, mul(thigh, b.th));
      const ankle = add(kneeP, mul(sag(180 + knee - hipFlex - lean), b.sh));
      legTo(J, b, S, ankle, thigh.x > 0 ? v(1, 0, 0) : v(1, 0.2, 0), v(0.4, -1, 0));
    }
    J.props = { pullUpBar: true };
    return J;
  }
  MOTION['bw-pullup'] = (t, b) => hang(b, t, { pull: 1, knee: 40, hipFlex: 12 });
  MOTION['core-spinal-hang'] = (t, b) => hang(b, t, { pull: 0, knee: lerp(15, 45, t), hipFlex: lerp(5, 20, t) });

  /* ---- Lying on a flat bench (head toward -X): shoulder blades and glutes on the pad, slight upper-back arch,
     feet flat on the floor just behind the knees. Returns the upper-chest frame. */
  const BENCH_TOP = 0.43;
  function onBench(J, b) {
    const P = v(0, BENCH_TOP + b.back, 0);
    const up = norm(v(-1, 0.06, 0));                         // small arch: chest a little higher than hips
    const fr = torso(J, b, P, up, v(0.06, 1, 0), { head: -10 });
    for (const S of ['L', 'R']) {
      const s = side(S);
      const ankle = feetFlat(J, b, S, 0.4, 0.22, 10);
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0.05, 0.12, -s * 0.04));
      void ankle;
    }
    const sx = J.shoulderL.x;
    J.props = { bench: { x0: sx - 0.3, x1: 0.22, top: BENCH_TOP, w: 0.15 } };
    return fr;
  }

  /* ---- Barbell bench press: hands about 1.5 shoulder widths apart so the forearms are vertical at the bottom.
     Bar from over the shoulders down to the lower chest (a J-shaped path), elbows 45-70 degrees from the body. */
  MOTION['bb-bench-press'] = (t, b) => {
    const J = {};
    onBench(J, b);
    const sh = J.shoulderL, armLen = (b.ua + b.fa) * REACH + b.grip;
    const topBar = v(sh.x, sh.y + armLen, 0);
    const lowBar = v(sh.x + 0.17, sh.y + b.chest + 0.03, 0);  // lower chest, just touching
    const x = lerp(topBar.x, lowBar.x, smooth(t)), y = lerp(topBar.y, lowBar.y, t);
    for (const S of ['L', 'R']) {
      const s = side(S);
      armTo(J, S, v(x, y, -s * b.shW * 1.5), v(0.35, -0.45, -s * 0.8));
    }
    J.props.barbell = { center: v(x, y, 0), halfWidth: 0.8 };
    return J;
  };

  /* ---- Dumbbell bench press: dumbbells at the sides of the lower chest at the bottom, pressed up to meet over
     the shoulders. Handles in line (overhand), elbows about 45-60 degrees from the body. */
  MOTION['db-bench-press'] = (t, b) => {
    const J = {};
    onBench(J, b);
    const sh = J.shoulderL, armLen = (b.ua + b.fa) * REACH + b.grip;
    for (const S of ['L', 'R']) {
      const s = side(S);
      const top = v(sh.x + 0.02, sh.y + armLen * 0.99, -s * (b.shW * 0.75));
      const low = v(sh.x + 0.15, sh.y + b.chest - 0.02, -s * (b.shW * 1.45));
      armTo(J, S, mix(top, low, smooth(t)), v(0.3, -0.5, -s * 0.8));
    }
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  };

  /* ---- Dumbbell chest fly: palms facing, a fixed soft bend in the elbows, arms open in a wide arc until the
     dumbbells are level with the chest, then hug back together over the chest. */
  MOTION['db-chest-fly'] = (t, b) => {
    const J = {};
    const fr = onBench(J, b);
    for (const S of ['L', 'R']) arm(J, b, S, fr, { abd: lerp(8, 82, t), flex: lerp(88, 85, t), elbow: lerp(20, 32, t), turn: 30, grip: true });
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) };
    return J;
  };

  /* ---- Parallel-bar dips: start supported on straight arms, lean the chest forward a little, lower until the
     upper arms are level with the floor, knees bent and feet off the floor. */
  MOTION['other-dips'] = (t, b) => {
    const J = {};
    const barY = 1.25, palm = 0.05;
    const shY = lerp(barY + palm + (b.ua + b.fa) * REACH * 0.99, barY + palm + b.fa + 0.03, t);
    const lean = lerp(8, 24, t);
    const up = sag(lean);
    const shC = v(0, shY, 0);
    const P = sub(shC, mul(up, shoulderLine(b)));
    torso(J, b, P, up, sag(lean + 90), { head: 6 });
    for (const S of ['L', 'R']) {
      const s = side(S);
      armTo(J, S, v(0.02, barY, -s * (b.shW + 0.06)), v(-1, 0, -s * 0.2));
      const hip = J['hip' + S], kneeP = add(hip, mul(sag(180 - 10), b.th));
      const ankle = add(kneeP, mul(sag(180 + 75), b.sh));
      legTo(J, b, S, ankle, v(1, 0, 0), v(-0.5, -1, 0));
    }
    J.props = { dipBars: true };
    return J;
  };

  /* ---- Barbell hip thrust: upper back across the bench edge, feet flat about hip width, bar on the hip crease.
     Hips drive up until the torso and thighs are level (knees at 90 degrees), chin tucked; lower until the hips
     nearly touch the floor. */
  MOTION['hip-thrust'] = (t, b) => {
    const J = {};
    const S0 = v(-0.46, BENCH_TOP + 0.07, 0);                 // shoulder line resting on the bench edge
    const phi = lerp(42, 4, t);                              // torso angle below level: hips low -> level
    const dirDown = v(Math.cos(phi * D), -Math.sin(phi * D), 0); // shoulders -> hips
    const P = add(S0, mul(dirDown, shoulderLine(b)));
    const up = mul(dirDown, -1);
    torso(J, b, P, up, v(Math.sin(phi * D), Math.cos(phi * D), 0), { head: 25 });
    const footX = S0.x + shoulderLine(b) + b.th * 0.98;
    for (const S of ['L', 'R']) {
      const s = side(S);
      const ankle = feetFlat(J, b, S, footX, 0.17, 10);
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0.1, 0.12, -s * 0.03));
      armTo(J, S, add(P, v(0, b.chest + 0.05, -s * 0.36)), v(-0.2, 0.4, -s * 0.8));
    }
    const bar = add(P, v(0.02, b.chest + 0.05, 0));
    J.props = { barbell: { center: bar, halfWidth: 0.8 }, bench: { x0: S0.x - 0.32, x1: S0.x + 0.02, top: BENCH_TOP, w: 0.6 } };
    return J;
  };

  /* ==== Standing movements ==== */

  // Standing body from the floor up. o: stance (half width at the ankles), toeOut (deg), shin (forward lean,
  // deg), knee (bend, deg), trunk (forward lean from vertical, deg), curve, head. Returns the chest frame.
  function stand(J, b, o) {
    const toeOut = o.toeOut === undefined ? 8 : o.toeOut;
    const hip = standFrom(b, { shin: o.shin || 0, knee: o.knee || 0, x: 0 });
    const fr = torso(J, b, v(hip.x, hip.y, 0), sag(o.trunk || 0), sag((o.trunk || 0) + 90), { curve: o.curve, head: o.head });
    for (const S of ['L', 'R']) {
      const s = side(S);
      feetFlat(J, b, S, 0, o.stance || 0.13, toeOut);
      // knees track over the toes
      J['knee' + S] = add(mix(J['hip' + S], J['ankle' + S], 0.5), v(0.12, 0, -s * 0.12 * Math.sin(toeOut * D)));
    }
    J.props = { flatFloorPlatform: true };
    return fr;
  }
  const armReach = (b) => (b.ua + b.fa) * REACH + b.grip;
  // Arms hanging straight down from the shoulders (the body's collision pushes them clear of the thighs)
  function hangArms(J, b, out = 0.03, fwd = 0.02) {
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      armTo(J, S, v(sh.x + fwd, sh.y - armReach(b), sh.z - s * out), v(-1, 0, -s * 0.25));
    }
  }

  /* ---- Goblet squat: dumbbell held upright against the chest, elbows down. Feet a little wider than the hips,
     toes out; sit down between the heels until the thighs are level, chest up, knees over the toes. */
  function gobletHold(J, b, fr, lowerBy = 0) {
    const cup = add(J.neck, mul(fr.fwd, b.chest + 0.05), mul(fr.up, -0.12 - lowerBy)); // upper chest, under the chin
    for (const S of ['L', 'R']) armTo(J, S, add(cup, mul(fr.left, side(S) * 0.06)), add(mul(fr.up, -1), mul(fr.left, side(S) * 0.3)));
    return cup;
  }
  MOTION['goblet-squats'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 18, trunk: 3 }], [1, { shin: 33, knee: 116, trunk: 24 }]], t);
    const fr = stand(J, b, { stance: 0.2, toeOut: 20, ...k, head: -4 });
    const cup = gobletHold(J, b, fr);
    J.props.gobletDumbbell = { top: add(cup, mul(fr.up, 0.02)), bottom: add(cup, mul(fr.up, -0.25)) };
    return J;
  };
  MOTION['kb-goblet-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 18, trunk: 3 }], [1, { shin: 33, knee: 116, trunk: 24 }]], t);
    const fr = stand(J, b, { stance: 0.2, toeOut: 20, ...k, head: -4 });
    const cup = gobletHold(J, b, fr, 0.04);
    for (const S of ['L', 'R']) J['wrist' + S] = add(cup, mul(fr.left, side(S) * 0.045)); // hands on the horns
    J.props.kettlebell = { pos: add(cup, v(0, -0.12, 0)) };
    return J;
  };

  /* ---- Bodyweight squat: arms reach forward to balance as the hips sit back and down. */
  MOTION['bw-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 18, trunk: 3 }], [1, { shin: 30, knee: 115, trunk: 34 }]], t);
    const fr = stand(J, b, { stance: 0.19, toeOut: 15, ...k, head: -6 });
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: lerp(70, 95, t) + k.trunk * 0, abd: 6, elbow: 20 });
    return J;
  };

  /* ---- Barbell back squat: bar across the upper back (on the traps), hands outside the shoulders, elbows down.
     Brace, sit down and slightly back keeping the bar over the middle of the foot, to thighs level. */
  MOTION['bb-back-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 2, knee: 18, trunk: 5 }], [1, { shin: 30, knee: 115, trunk: 42 }]], t);
    const fr = stand(J, b, { stance: 0.22, toeOut: 15, ...k, head: -12 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const bar = add(shC, mul(fr.fwd, -0.1), mul(fr.up, 0.05));
    for (const S of ['L', 'R']) armTo(J, S, add(bar, mul(fr.left, side(S) * 0.4)), add(mul(fr.up, -1), mul(fr.fwd, -0.6)));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    return J;
  };

  /* ---- Dumbbell Romanian deadlift: soft knees that stay put, push the hips back, dumbbells slide down the front
     of the thighs to below the knees with a flat back, then drive the hips forward to stand tall. */
  MOTION['rdls'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 0, knee: 18, trunk: 0 }], [1, { shin: 4, knee: 26, trunk: 68 }]], t);
    stand(J, b, { stance: 0.12, toeOut: 4, ...k, head: lerp(0, -18, t) });
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      armTo(J, S, v(sh.x + 0.03, sh.y - armReach(b), -s * 0.15), v(-1, 0, -s * 0.2));
    }
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  };

  /* ---- Conventional barbell deadlift: feet hip width under the bar, bar over the middle of the foot and close to
     the shins, shoulders slightly ahead of the bar, flat back. The bar travels in a straight vertical line. */
  MOTION['bb-deadlift'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 0, knee: 18, trunk: 0 }], [0.55, { shin: 6, knee: 34, trunk: 45 }], [1, { shin: 22, knee: 92, trunk: 66 }]], t);
    stand(J, b, { stance: 0.14, toeOut: 10, ...k, head: lerp(0, -22, t) });
    const shY = (J.shoulderL.y + J.shoulderR.y) / 2;
    const barY = Math.max(0.225, shY - armReach(b) * 0.99);
    const bar = v(lerp(0.13, 0.09, t), barY, 0);
    for (const S of ['L', 'R']) armTo(J, S, add(bar, v(0, 0, -side(S) * 0.27)), v(-1, 0, -side(S) * 0.15));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    return J;
  };

  /* ---- Bent-over dumbbell row: hinge to about 30 degrees above level with soft knees and a flat back; pull the
     dumbbells to the lower ribs, elbows close and driving back, then lower under control to a full stretch. */
  MOTION['bent-over-rows'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.14, toeOut: 6, shin: 8, knee: 32, trunk: 58, head: -20 });
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      const hangP = v(sh.x + 0.03, sh.y - armReach(b), sh.z - s * 0.02);
      const rowP = add(sh, mul(fr.up, -0.24), mul(fr.fwd, 0.05), mul(fr.left, s * 0.07)); // beside the lower ribs
      armTo(J, S, mix(hangP, rowP, t), add(mul(fr.fwd, -1), mul(fr.left, s * 0.25)));
    }
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) };
    return J;
  };

  /* ---- Standing dumbbell overhead press: dumbbells at shoulder height, forearms vertical, glutes and abs tight;
     press straight up until the arms are nearly straight overhead, head through at the top. */
  MOTION['overhead-press'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.15, toeOut: 8, shin: 1, knee: 18, trunk: lerp(-1, 1, t), head: lerp(-6, 4, t) });
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      const rack = add(sh, mul(fr.up, 0.11), mul(fr.fwd, 0.07), mul(fr.left, s * 0.06));
      const top = add(sh, mul(fr.up, armReach(b) * 0.99), mul(fr.left, -s * 0.03));
      armTo(J, S, mix(rack, top, t), add(mul(fr.left, s), mul(fr.fwd, 0.35), mul(fr.up, -0.5)));
    }
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  };

  /* ---- Dumbbell biceps curl: stand tall, upper arms still at the sides; curl the dumbbells up, palms up, until
     the forearms are vertical, then lower all the way under control. No swinging. */
  MOTION['db-bicep-curl'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.13, toeOut: 6, shin: 1, knee: 18, trunk: 1, head: -4 });
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: lerp(4, 14, t), abd: 7, elbow: lerp(20, 140, t), grip: true });
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  };

  /* ---- Dumbbell floor press: lying on the floor, knees bent, dumbbells over the shoulders; lower until the upper
     arms rest on the floor at about 45 degrees, forearms vertical, pause, press back up. */
  MOTION['floor-press'] = (t, b) => {
    const J = {};
    const P = v(0, b.back, 0);
    torso(J, b, P, v(-1, 0, 0), v(0, 1, 0), { head: -8 });
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      const ankle = feetFlat(J, b, S, 0.5, 0.17, 6);
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0, 0.2, 0));
      const top = add(sh, v(0.02, armReach(b) * 0.99, s * b.shW * 0.25));
      const low = add(sh, v(0.17, 0.02 + b.fa + b.grip, -s * 0.17));
      armTo(J, S, mix(top, low, t), v(0.3, -0.6, -s * 0.8));
    }
    J.props = { flatExerciseMat: true, pairDumbbells: { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) } };
    return J;
  };

  /* ---- Kettlebell swing: hike the bell back between the thighs with a flat-back hinge, then snap the hips
     forward so the bell floats to chest height on straight arms; the arms guide, the hips drive. */
  MOTION['kb-swing'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 8, knee: 32, trunk: 58 }], [1, { shin: 1, knee: 18, trunk: -2 }]], t);
    const fr = stand(J, b, { stance: 0.2, toeOut: 12, ...k, head: lerp(-25, -4, t) });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const low = add(J.pelvis, v(-0.03, -0.17, 0));                      // hands between the thighs
    const ang = lerp(-10, 88, t) * D;                                   // arm angle from straight down
    const swing = add(shC, v(Math.sin(ang) * armReach(b), -Math.cos(ang) * armReach(b), 0));
    const hand = t < 0.15 ? mix(low, swing, t / 0.15) : swing;
    for (const S of ['L', 'R']) armTo(J, S, add(hand, mul(fr.left, side(S) * 0.045)), v(-1, 0, -side(S) * 0.1));
    J.props.kettlebell = { pos: hand };
    return J;
  };

  /* ---- Reverse lunge: from standing, step one foot back and lower until both knees are bent about 90 degrees,
     back knee just above the floor, torso upright, front knee over the ankle; drive through the front heel to
     step back in. Dumbbells hang at the sides. */
  MOTION['reverse-lunges'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 0, knee: 18, trunk: 2 }], [1, { shin: 14, knee: 92, trunk: 8 }]], t);
    const fr = stand(J, b, { stance: 0.12, toeOut: 6, ...k, head: -4 });
    // rear (right) foot: steps back onto the ball of the foot
    const back = smooth(Math.min(1, t / 0.6));
    const lift = Math.sin(Math.PI * back) * 0.06;
    const ankle = v(lerp(0, -0.74, back), lerp(b.ankleH, 0.13, back) + lift, 0.12);
    J.ankleR = ankle;
    J.toeR = add(ankle, v(b.foot * 0.85, -lerp(0.05, 0.11, back), 0));
    J.kneeR = add(mix(J.hipR, ankle, 0.5), v(0.12, -0.08, 0));
    hangArms(J, b, 0.06, 0.02);
    for (const S of ['L', 'R']) J['wrist' + S] = add(J['wrist' + S], mul(fr.left, 0));
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) };
    return J;
  };

  /* ==== Batch 3 ==== */

  /* ---- Dumbbell lateral raise: soft elbows, raise out to the sides (a little forward of straight sideways) to
     shoulder height, no shrugging, lower slowly. */
  MOTION['db-lateral-raise'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.13, toeOut: 6, shin: 1, knee: 18, trunk: 3, head: -4 });
    for (const S of ['L', 'R']) arm(J, b, S, fr, { abd: lerp(12, 84, t), flex: lerp(6, 18, t), elbow: 24, grip: true });
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) };
    return J;
  };

  /* ---- Dumbbell shrug: arms long at the sides, lift the shoulders straight up toward the ears, pause, lower. */
  MOTION['shrug-upright'] = (t, b) => {
    const J = {};
    stand(J, b, { stance: 0.13, toeOut: 6, shin: 1, knee: 18, trunk: 2, head: -4 });
    hangArms(J, b, 0.07, 0.0);
    for (const S of ['L', 'R']) J['wrist' + S] = add(J['wrist' + S], v(0, 0.06 * t, 0));
    J.shrug = 14 * t;                                    // shoulder elevation (deg, at the collarbones)
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) };
    return J;
  };

  /* ---- Standing calf raise: dumbbells at the sides, rise onto the balls of the feet as high as possible, pause,
     lower the heels under control. */
  MOTION['calf-raise'] = (t, b) => {
    const J = {};
    stand(J, b, { stance: 0.12, toeOut: 6, shin: 0, knee: 18, trunk: 1, head: -4 });
    hangArms(J, b, 0.07, 0.0);
    const dy = 0.075 * t;
    for (const k of Object.keys(J)) if (J[k] && typeof J[k].x === 'number' && !k.startsWith('toe')) J[k] = add(J[k], v(0, dy, 0));
    for (const S of ['L', 'R']) J['toe' + S] = v(J['ankle' + S].x + b.foot * 0.9, 0.03, J['ankle' + S].z); // balls of the feet stay down
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) };
    return J;
  };

  /* ---- Farmer's carry: tall posture, shoulders down and back, heavy dumbbells at the sides, short steady steps. */
  MOTION['other-farmers-carry'] = (t, b) => {
    const J = {};
    stand(J, b, { stance: 0.11, toeOut: 5, shin: 0, knee: 20, trunk: 2, head: -4 });
    const stride = 0.2;
    for (const S of ['L', 'R']) {
      const s = side(S), x = (S === 'L' ? 1 : -1) * lerp(stride, -stride, t);
      const lift = Math.max(0, Math.sin(Math.PI * t)) * 0.03 * (S === 'L' ? 1 : 0);
      J['ankle' + S] = v(x, b.ankleH + lift, -s * 0.11);
      J['toe' + S] = add(J['ankle' + S], v(b.foot, -0.05, 0));
      J['knee' + S] = add(mix(J['hip' + S], J['ankle' + S], 0.5), v(0.12, 0, 0));
    }
    hangArms(J, b, 0.08, 0.0);
    J.shrug = -3;
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) };
    return J;
  };

  /* ---- Standing barbell overhead press: bar resting on the front of the shoulders, hands just outside them;
     press in a straight line, move the head back to clear the bar, then through under it at lockout. */
  MOTION['bb-overhead-press'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.14, toeOut: 8, shin: 1, knee: 18, trunk: lerp(-2, 1, t), head: t < 0.5 ? -18 * Math.sin(Math.PI * t * 2) : 4 * (t - 0.5) * 2 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const rack = add(J.neck, mul(fr.fwd, b.chest + 0.02), mul(fr.up, -0.06));
    const top = add(shC, mul(fr.up, armReach(b) * 0.99), mul(fr.fwd, 0.02));
    const bar = v(lerp(rack.x, top.x, smooth(t)), lerp(rack.y, top.y, t), 0);
    for (const S of ['L', 'R']) armTo(J, S, add(bar, mul(fr.left, side(S) * (b.shW + 0.06))), add(mul(fr.fwd, 0.6), mul(fr.up, -1), mul(fr.left, side(S) * 0.3)));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    return J;
  };

  /* ---- Barbell bent-over row: hinge until the torso is near level, overhand grip a little wider than the
     shoulders; pull the bar to the upper stomach, elbows back, squeeze the shoulder blades, lower to straight arms. */
  MOTION['bb-bent-row'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.15, toeOut: 8, shin: 10, knee: 36, trunk: 66, head: -24 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const hangP = v(shC.x + 0.04, shC.y - armReach(b), 0);
    const rowP = add(shC, mul(fr.up, -0.27), mul(fr.fwd, b.chest + 0.03));   // upper stomach
    const bar = mix(hangP, rowP, t);
    for (const S of ['L', 'R']) armTo(J, S, add(bar, mul(fr.left, side(S) * (b.shW + 0.08))), add(mul(fr.fwd, -1), mul(fr.left, side(S) * 0.3)));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    return J;
  };

  /* ---- Single-arm kettlebell row: wide hinge, free hand braced on the knee, row the bell to the hip, elbow close. */
  MOTION['kb-row'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.24, toeOut: 14, shin: 10, knee: 40, trunk: 60, head: -22 });
    const shR = J.shoulderR;
    const hangP = v(shR.x + 0.03, shR.y - armReach(b), shR.z);
    const rowP = add(shR, mul(fr.up, -0.25), mul(fr.fwd, 0.04), mul(fr.left, -0.06));
    armTo(J, 'R', mix(hangP, rowP, t), add(mul(fr.fwd, -1), mul(fr.left, -0.2)));
    armTo(J, 'L', add(mix(J.hipL, J.ankleL, 0.45), v(0.13, 0, 0)), v(-0.3, 0, -1)); // hand on the left knee
    J.props.kettlebell = { pos: J.wristR };
    return J;
  };

  /* ---- Overhead triceps extension: both hands cup the top of one dumbbell overhead; elbows stay pointing up and
     close to the head while the dumbbell lowers behind the head, then extend. Ribs down. */
  MOTION['tricep-overhead'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.14, toeOut: 6, shin: 1, knee: 18, trunk: 0, head: -4 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const top = add(shC, mul(fr.up, armReach(b) * 0.97), mul(fr.fwd, 0.02));
    const low = add(J.neck, mul(fr.up, 0.1), mul(fr.fwd, -0.17));       // behind the head
    const hand = mix(top, low, t);
    for (const S of ['L', 'R']) armTo(J, S, add(hand, mul(fr.left, side(S) * 0.05)), add(mul(fr.up, 1), mul(fr.fwd, 0.4), mul(fr.left, side(S) * 0.25)));
    J.props.gobletDumbbell = { top: add(hand, mul(fr.up, 0.02)), bottom: add(hand, mul(fr.up, -0.25)) };
    return J;
  };

  /* ---- Cable face pull: rope at face height in front; pull toward the forehead, hands apart, elbows high and
     out, finishing with the knuckles beside the ears; return with control. */
  MOTION['other-face-pull'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.15, toeOut: 6, shin: 2, knee: 22, trunk: -3, head: -2 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const anchor = v(shC.x + 1.05, shC.y + 0.08, 0);
    for (const S of ['L', 'R']) {
      const s = side(S);
      const reach = add(shC, mul(fr.fwd, armReach(b) * 0.96), mul(fr.up, 0.04), mul(fr.left, s * 0.07));
      const ear = add(J['shoulder' + S], mul(fr.up, 0.2), mul(fr.fwd, 0.06), mul(fr.left, s * 0.06));
      armTo(J, S, mix(reach, ear, t), add(mul(fr.left, s), mul(fr.up, 0.35)));
    }
    J.props = { flatFloorPlatform: true, cableRig: { anchor, handL: J.wristL, handR: J.wristR } };
    return J;
  };

  /* ---- Single-arm kettlebell press: bell racked on the back of the forearm at the shoulder, wrist straight, elbow
     tucked; press straight up to lockout beside the ear, biceps by the ear; free arm out for balance. */
  MOTION['kb-clean-press'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.15, toeOut: 8, shin: 1, knee: 18, trunk: 0, head: -3 });
    const sh = J.shoulderR;
    const rack = add(sh, mul(fr.up, 0.04), mul(fr.fwd, 0.13), mul(fr.left, 0.1));
    const top = add(sh, mul(fr.up, armReach(b) * 0.99), mul(fr.left, 0.04));
    armTo(J, 'R', mix(rack, top, t), add(mul(fr.up, -1), mul(fr.fwd, 0.5), mul(fr.left, -0.4)));
    arm(J, b, 'L', fr, { abd: 28, flex: 6, elbow: 22 });
    J.props.kettlebell = { pos: J.wristR };
    return J;
  };

  /* ---- Medicine ball slam: ball overhead on long arms, tall; slam it down hard in front of the feet by hinging
     and bending the knees, arms following through. */
  MOTION['other-medball-slam'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 0, knee: 18, trunk: -4 }], [1, { shin: 24, knee: 78, trunk: 52 }]], t);
    const fr = stand(J, b, { stance: 0.2, toeOut: 12, ...k, head: lerp(-8, -20, t) });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const up = add(shC, mul(fr.up, armReach(b) * 0.85), mul(fr.fwd, 0.08));
    const floorP = v(0.4, 0.13, 0);
    const ball = mix(up, floorP, t);
    for (const S of ['L', 'R']) armTo(J, S, add(ball, v(0, 0, -side(S) * 0.13)), add(mul(fr.left, side(S)), v(0, -0.3, 0)));
    J.props.medBall = { center: ball };
    return J;
  };

  /* ---- Kneeling: knees on the floor hip width, shins flat behind, tops of the feet down. lean = thigh lean
     forward from vertical. Returns the hip centre. */
  function kneel(J, b, lean = 0) {
    for (const S of ['L', 'R']) {
      const s = side(S);
      const knee = v(0, 0.07, -s * b.hipW);
      J['ankle' + S] = v(-b.sh + 0.02, 0.1, -s * b.hipW);
      J['toe' + S] = add(J['ankle' + S], v(-b.foot, -0.06, 0));
      J['knee' + S] = add(knee, v(0.12, -0.04, 0));
    }
    return add(v(0, 0.07, 0), mul(sag(lean), b.th));
  }

  /* ---- Lat pulldown (tall kneeling at a high pulley): wide overhand bar, arms long overhead; lean back slightly,
     drive the elbows down and back to bring the bar to the upper chest, then let it rise under control. */
  MOTION['cable-pulldown'] = (t, b) => {
    const J = {};
    const lean = lerp(-4, -14, t);
    const P = kneel(J, b, 0);
    const fr = torso(J, b, v(P.x, P.y, 0), sag(lean), sag(lean + 90), { head: lerp(-8, -14, t) });
    for (const S of ['L', 'R']) legTo(J, b, S, J['ankle' + S], v(1, -0.2, 0), v(-1, -0.4, 0));
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const top = add(shC, v(0.08, armReach(b) * 0.97, 0));
    const chest = add(J.neck, mul(fr.fwd, b.chest + 0.06), mul(fr.up, -0.05));
    const bar = mix(top, chest, t);
    for (const S of ['L', 'R']) armTo(J, S, add(bar, v(0, 0, -side(S) * (b.shW * 1.75))), add(mul(fr.left, side(S)), v(-0.4, -0.6, 0)));
    J.props = { flatFloorPlatform: true, cableRig: { anchor: v(top.x, top.y + 0.45, 0) } };
    return J;
  };

  /* ---- Barbell ab rollout: kneeling, hands on the bar under the shoulders; roll the bar forward as far as you can
     keep a flat back and braced core (hips extend, body lowers toward the floor), then pull back with the abs. */
  MOTION['plank-rollout'] = (t, b) => {
    const J = {};
    const thighLean = lerp(18, 58, t);
    const hip = kneel(J, b, thighLean);
    const bar = v(lerp(0.52, 1.12, t), 0.2, 0);
    const reach = armReach(b) * 0.98, Lt = shoulderLine(b);
    // torso angle that puts the shoulders one arm's length from the bar
    let lo = -40, hi = 85, phi = 30;
    for (let i = 0; i < 40; i++) {
      phi = (lo + hi) / 2;
      const sh = add(hip, mul(v(Math.cos(phi * D), Math.sin(phi * D), 0), Lt));
      if (len(sub(sh, bar)) > reach) hi = phi; else lo = phi; // distance grows as the torso rises
    }
    const dir = v(Math.cos(phi * D), Math.sin(phi * D), 0);
    torso(J, b, v(hip.x, hip.y, 0), dir, v(Math.sin(phi * D), -Math.cos(phi * D), 0), { head: 10 });
    for (const S of ['L', 'R']) legTo(J, b, S, J['ankle' + S], v(1, -0.3, 0), v(-1, -0.4, 0));
    for (const S of ['L', 'R']) armTo(J, S, add(bar, v(0, 0, -side(S) * (b.shW + 0.02))), v(-0.2, -0.3, -side(S) * 0.9));
    J.props = { flatExerciseMat: true, barbell: { center: bar, halfWidth: 0.6 } };
    return J;
  };

  /* ---- Dead bug: on the back, arms up over the shoulders, hips and knees at 90 degrees; lower one arm overhead and
     the opposite leg long, low back pressed into the floor, then return. */
  MOTION['core-decompression'] = (t, b) => {
    const J = {};
    const fr = torso(J, b, v(0, b.back, 0), v(-1, 0, 0), v(0, 1, 0), { head: -6 });
    void fr;
    for (const S of ['L', 'R']) {
      const s = side(S), hip = J['hip' + S];
      const knee90 = add(hip, v(0.02, b.th, 0));
      const ankle90 = add(knee90, v(b.sh * 0.98, 0, 0));
      const ankleLong = add(hip, v((b.th + b.sh) * 0.96, 0.14, 0));
      const ext = S === 'L' ? t : 0;
      const ankle = mix(ankle90, ankleLong, ext);
      J['ankle' + S] = ankle;
      J['knee' + S] = add(mix(hip, ankle, 0.5), v(0, 0.15, 0));
      J['toe' + S] = add(ankle, v(0.08, 0.12, 0));
      const sh = J['shoulder' + S];
      const upP = add(sh, v(0, armReach(b) * 0.97, 0));
      const over = add(sh, v(-armReach(b) * 0.94, 0.1, -s * 0.05));
      armTo(J, S, S === 'R' ? mix(upP, over, t) : upP, v(0.2, 0, -s));
    }
    J.props = { flatExerciseMat: true };
    return J;
  };

  /* ==== One movement per exercise (step 7): exercises that used to borrow a related movement ==== */

  /* ---- Renegade row: high plank on two dumbbells, feet wide; row one dumbbell to the ribs without letting the
     hips turn or sag, lower it, repeat on the other side. */
  MOTION['db-renegade-row'] = (t, b) => {
    const J = {};
    const handY = DBH, A = v(0, 0.12, 0);
    const legL = (b.th + b.sh) * REACH, Lt = shoulderLine(b), L = legL + Lt;
    const shY = handY + (b.ua + b.fa) * REACH + 0.005;
    const th = Math.asin((shY - A.y) / L), dir = v(Math.cos(th), Math.sin(th), 0);
    const hip = add(A, mul(dir, legL));
    const fr = torso(J, b, hip, dir, v(Math.sin(th), -Math.cos(th), 0), { head: 8 });
    const handX = A.x + Math.cos(th) * L;
    for (const S of ['L', 'R']) {
      const s = side(S);
      const floorP = v(handX, handY, -s * (b.shW + 0.05));
      const rowP = add(J['shoulder' + S], mul(fr.up, -0.3), mul(fr.fwd, 0.02), mul(fr.left, s * 0.12)); // beside the lower ribs
      armTo(J, S, S === 'R' ? mix(floorP, rowP, t) : floorP, S === 'R' ? add(mul(fr.fwd, -1), mul(fr.up, -0.3)) : v(-0.5, 0.3, -s * 0.8));
      J['ankle' + S] = v(A.x, A.y, -s * 0.26);
      J['knee' + S] = add(mix(J['hip' + S], J['ankle' + S], 0.5), v(0, -0.12, 0));
      J['toe' + S] = add(J['ankle' + S], v(0.05, -0.11, 0));
    }
    J.props = { flatExerciseMat: true, pairDumbbells: { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) } };
    return J;
  };
  const DBH = 0.06; // a dumbbell handle's height when it rests on the floor (head radius)

  /* ---- Chin-up: as the pull-up, with an underhand grip about shoulder width; chest to the bar. */
  MOTION['bw-chinup'] = (t, b) => {
    const J = MOTION['bw-pullup'](t, b);
    for (const S of ['L', 'R']) J['wrist' + S] = v(J['wrist' + S].x, J['wrist' + S].y, -side(S) * b.shW * 0.95);
    return J;
  };

  /* ---- Close-grip bench press: hands about shoulder width, elbows tucked close to the ribs, bar to the lower
     sternum, press back over the shoulders. Triceps emphasis. */
  MOTION['bb-close-grip-bench'] = (t, b) => {
    const J = {};
    onBench(J, b);
    const sh = J.shoulderL, armLen = (b.ua + b.fa) * REACH + b.grip;
    const x = lerp(sh.x, sh.x + 0.2, smooth(t)), y = lerp(sh.y + armLen, sh.y + b.chest + 0.03, t);
    for (const S of ['L', 'R']) armTo(J, S, v(x, y, -side(S) * b.shW * 0.95), v(0.7, -0.5, -side(S) * 0.35));
    J.props.barbell = { center: v(x, y, 0), halfWidth: 0.8 };
    return J;
  };

  /* ---- Cable rope triceps pushdown: facing a high pulley, slight forward lean, elbows pinned to the sides; push
     the rope down until the arms are nearly straight, hands apart at the bottom, then let the forearms come back
     up to about level without the elbows moving. */
  MOTION['other-tricep-pushdown'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.15, toeOut: 6, shin: 3, knee: 22, trunk: 10, head: -6 });
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: 10, abd: 5, elbow: lerp(105, 20, t), turn: -10, grip: true });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    J.props.cableRig = { anchor: v(shC.x + 0.38, 2.15, 0), handL: J.wristL, handR: J.wristR };
    return J;
  };

  /* ---- Barbell floor glute bridge: lying on the floor, knees bent, feet flat about hip width, bar across the hip
     crease; drive the hips up until shoulders, hips and knees line up, squeeze, lower to just off the floor. */
  MOTION['bb-glute-bridge'] = (t, b) => {
    const J = {};
    const S0 = v(-0.46, 0.09, 0);                               // shoulder line on the floor
    const Lt = shoulderLine(b), phi = lerp(4, 26, t);           // torso angle up from the floor
    const P = add(S0, mul(v(Math.cos(phi * D), Math.sin(phi * D), 0), Lt));
    torso(J, b, P, sub(S0, P), v(Math.sin(phi * D), Math.cos(phi * D), 0), { head: 20 });
    const topP = add(S0, mul(v(Math.cos(26 * D), Math.sin(26 * D), 0), Lt));
    const footX = topP.x + b.th * 0.78;
    for (const S of ['L', 'R']) {
      const s = side(S);
      const ankle = feetFlat(J, b, S, footX, 0.15, 8);
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0.05, 0.15, -s * 0.02));
      armTo(J, S, add(P, v(0, b.chest + 0.04, -s * 0.36)), v(-0.2, 0.4, -s * 0.8));
    }
    J.props = { flatExerciseMat: true, barbell: { center: add(P, v(0.02, b.chest + 0.04, 0)), halfWidth: 0.8 } };
    return J;
  };

  /* ---- Single-leg dumbbell RDL: stand on one leg with a soft knee, hinge at the hip while the free leg reaches
     straight back in line with the torso, hips square, dumbbells close to the standing leg; return to tall. */
  MOTION['db-single-leg-rdl'] = (t, b) => {
    const J = {};
    const trunk = lerp(0, 78, t);
    stand(J, b, { stance: 0.1, toeOut: 4, shin: lerp(0, 6, t), knee: lerp(18, 26, t), trunk, head: lerp(-2, -16, t) });
    const back = v(-Math.sin(trunk * D), -Math.cos(trunk * D), 0);  // free leg continues the line of the torso
    const legLen = (b.th + b.sh) * 0.97;
    const ankle = add(J.hipR, mul(back, legLen));
    J.ankleR = v(ankle.x, Math.max(ankle.y, b.ankleH + 0.04 * t), ankle.z);
    J.kneeR = add(mix(J.hipR, J.ankleR, 0.5), mul(v(Math.cos(trunk * D), -Math.sin(trunk * D), 0), -0.12));
    J.toeR = add(J.ankleR, mul(v(Math.cos(trunk * D) * 0.3, -1, 0), b.foot));
    hangArms(J, b, 0.04, 0.03);
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) };
    return J;
  };

  /* ---- Bench dip: hands on the bench edge just behind the hips, fingers forward, legs out with heels down;
     lower by bending the elbows straight back to about 90 degrees, hips close to the bench, press up. */
  MOTION['bw-bench-dip'] = (t, b) => {
    const J = {};
    const top = 0.46, handY = top + 0.03;
    const shY = lerp(handY + (b.ua + b.fa) * REACH, handY + b.fa + 0.04, t);
    const up = sag(4), shC = v(0.0, shY, 0);
    const P = sub(shC, mul(up, shoulderLine(b)));
    torso(J, b, P, up, sag(94), { head: -6 });
    for (const S of ['L', 'R']) {
      const s = side(S);
      armTo(J, S, v(-0.07, handY, -s * (b.shW - 0.01)), v(-1, 0, -s * 0.15));
      const ankle = v(0.6, b.ankleH, -s * 0.13);                  // within reach, so the hips stay up off the floor
      J['ankle' + S] = ankle;
      J['toe' + S] = add(ankle, v(0.05, 0.13, 0));             // heels down, toes up
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0, 0.12, 0));
    }
    J.props = { bench: { x0: -0.62, x1: -0.04, top, w: 0.2 } };
    return J;
  };

  /* ---- Straight-arm cable pulldown: facing a high pulley, slight hip hinge, arms long with soft elbows; sweep the
     bar down in an arc to the thighs using the lats, without bending the elbows more, then let it rise. */
  MOTION['other-straight-arm-pulldown'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.15, toeOut: 6, shin: 4, knee: 24, trunk: 28, head: -10 });
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: lerp(150, 25, t), abd: 10, elbow: 22, grip: true });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    J.props.cableRig = { anchor: v(shC.x + 0.75, 2.15, 0), bar: true };
    return J;
  };

  /* ---- Yates row: underhand grip, torso more upright (about 45 degrees), pull the bar to the lower stomach with
     the elbows close. */
  MOTION['bb-yates-row'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.15, toeOut: 8, shin: 7, knee: 30, trunk: 42, head: -14 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const hangP = v(shC.x + 0.05, shC.y - armReach(b), 0);
    const rowP = add(shC, mul(fr.up, -0.33), mul(fr.fwd, b.chest + 0.04));   // lower stomach
    const bar = mix(hangP, rowP, t);
    for (const S of ['L', 'R']) armTo(J, S, add(bar, mul(fr.left, side(S) * (b.shW + 0.02))), add(mul(fr.fwd, -1), mul(fr.left, side(S) * 0.15)));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    return J;
  };

  /* ---- Single-leg glute bridge: on the back, one foot flat, the other leg held straight in line with the thigh;
     drive the hips up through the planted heel until shoulders, hips and knee line up; keep the hips level. */
  MOTION['bw-glute-bridge'] = (t, b) => {
    const J = MOTION['bb-glute-bridge'](t, b);
    const thighDir = norm(sub(J.kneeL, J.hipL));
    const kneeUp = add(J.hipR, mul(norm(sub(add(J.hipL, mul(thighDir, b.th)), J.hipL)), b.th)); // right thigh parallel to the left
    J.ankleR = add(kneeUp, mul(thighDir, b.sh * 0.97));
    J.kneeR = add(mix(J.hipR, J.ankleR, 0.5), v(0, 0.12, 0));
    J.toeR = add(J.ankleR, v(0.03, 0.14, 0));
    for (const S of ['L', 'R']) armTo(J, S, add(J['shoulder' + S], v(0.32, -0.02, -side(S) * 0.12)), v(0, 1, 0)); // arms on the floor
    J.props = { flatExerciseMat: true };
    return J;
  };

  window.PulseLiftMotion = {
    BODY,
    has: (id) => !!MOTION[id],
    build: (id, t, body) => MOTION[id](t, body || BODY),
    ids: () => Object.keys(MOTION)
  };
})();
