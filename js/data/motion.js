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
    const knee = o.knee, hipFlex = o.hipFlex, ref = o.ref || o; // ref: the leg position that sets the bar height
    // bar high enough that the feet clear the floor by about 15 cm in the hang
    const legDrop = b.th * Math.cos(ref.hipFlex * D) + b.sh * Math.cos((ref.knee - ref.hipFlex) * D);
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

  /* ==== Step 7, batch 2 (10 December) ==== */

  // Swap a pair of dumbbells for a barbell held in the same hands
  function toBar(J) {
    const p = J.props || {};
    delete p.pairDumbbells;
    p.barbell = { center: mix(J.wristL, J.wristR, 0.5), halfWidth: 0.8 };
    J.props = p;
    return J;
  }
  // Handle across the palm with the palm facing in: perpendicular to the forearm, in the side plane
  const neutralAxis = (J) => norm(cross(norm(sub(J.wristL, J.elbowL)), v(0, 0, 1)));
  // Seated on the end of a flat bench, feet flat on the floor in front. trunk: lean forward (deg).
  function seat(J, b, o = {}) {
    const P = v(0, BENCH_TOP + 0.09, 0);
    const fr = torso(J, b, P, sag(o.trunk || 0), sag((o.trunk || 0) + 90), { head: o.head || -4 });
    for (const S of ['L', 'R']) {
      const s = side(S);
      const ankle = feetFlat(J, b, S, b.th * 0.95 + 0.06, o.stance || 0.17, o.toeOut || 10);
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0.12, 0.05, -s * 0.03));
    }
    J.props = { bench: { x0: -0.45, x1: 0.15, top: BENCH_TOP, w: 0.15 } };
    return fr;
  }
  // Push-up family. o: handW (hand half width), feetY (raised feet), handDrop (elbow bend, 0..1 of the way down),
  // pole (elbow direction for the left arm), shift (sideways body shift at the bottom, archer).
  function pushup(b, t, o) {
    const J = {};
    const A = v(0, (o.feetY || 0) + 0.12, 0);
    const legL = (b.th + b.sh) * REACH, Lt = shoulderLine(b), L = legL + Lt;
    const armTop = 0.035 + (b.ua + b.fa) * REACH;
    const shY = lerp(armTop, o.low || 0.2, t);
    const top = Math.asin(Math.min(0.99, (armTop - A.y) / L));
    const th = Math.asin(Math.min(0.99, (shY - A.y) / L));
    const dir = v(Math.cos(th), Math.sin(th), 0);
    const hip = add(A, mul(dir, legL), v(0, 0, (o.shift || 0) * t));
    const fr = torso(J, b, hip, dir, v(Math.sin(th), -Math.cos(th), 0), { head: 8 });
    const handX = A.x + Math.cos(top) * L + (o.handFwd || 0);
    for (const S of ['L', 'R']) {
      const s = side(S);
      const pole = o.pole ? v(o.pole.x, o.pole.y, -s * o.pole.z) : v(-0.55, 0.35, -s * 0.75);
      armTo(J, S, v(handX, 0.03, -s * o.handW), pole);
      J['ankle' + S] = v(A.x, A.y, -s * (o.feetW || 0.09));
      J['knee' + S] = add(mix(J['hip' + S], J['ankle' + S], 0.5), v(0, -0.12, 0));
      J['toe' + S] = add(J['ankle' + S], v(0.05, -0.11, 0));
    }
    J.props = { flatExerciseMat: true };
    if (o.feetY) J.props.bench = { x0: A.x - 0.3, x1: A.x + 0.12, top: o.feetY, w: 0.16 };
    void fr;
    return J;
  }

  /* ---- Hammer curl: palms facing each other the whole way, upper arms still at the sides. */
  MOTION['db-hammer-curl'] = (t, b) => {
    const J = MOTION['db-bicep-curl'](t, b);
    J.props.pairDumbbells.axis = neutralAxis(J);
    return J;
  };
  /* ---- Barbell curl: underhand, hands about shoulder width; elbows stay at the sides, no hip swing. */
  MOTION['bb-bicep-curl'] = (t, b) => toBar(MOTION['db-bicep-curl'](t, b));
  /* ---- Reverse curl: as the barbell curl, with an overhand grip (knuckles up). */
  MOTION['bb-reverse-curl'] = (t, b) => toBar(MOTION['db-bicep-curl'](t, b));
  /* ---- Kettlebell horn curl: both hands on the horns, bell hanging below; curl to the chest, elbows still. */
  MOTION['kb-horn-curl'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.13, toeOut: 6, shin: 1, knee: 18, trunk: 1, head: -4 });
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: lerp(6, 18, t), abd: -4, elbow: lerp(22, 135, t), grip: true });
    const c = mix(J.wristL, J.wristR, 0.5);
    for (const S of ['L', 'R']) J['wrist' + S] = add(c, mul(fr.left, side(S) * 0.045));
    J.props.kettlebell = { pos: c };
    return J;
  };
  /* ---- Concentration curl: seated on the bench end, feet wide, elbow braced against the inside of the thigh;
     curl the dumbbell toward the shoulder without moving the upper arm. Free hand on the other thigh. */
  MOTION['db-concentration-curl'] = (t, b) => {
    const J = {};
    const fr = seat(J, b, { trunk: 38, stance: 0.3, toeOut: 22, head: -14 });
    arm(J, b, 'R', fr, { flex: 42, abd: -12, elbow: lerp(24, 135, t), grip: true });
    armTo(J, 'L', add(mix(J.hipL, J.kneeL, 0.7), v(0, 0.1, 0)), v(-0.3, 0, -0.9));
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1), one: 'R' };
    return J;
  };

  /* ---- Push-up variants */
  MOTION['bw-diamond-pushup'] = (t, b) => pushup(b, t, { handW: 0.06, pole: v(-0.9, 0.3, 0.2), low: 0.24 });
  MOTION['bw-wide-pushup'] = (t, b) => pushup(b, t, { handW: b.shW + 0.24, pole: v(-0.2, 0.4, 0.95), low: 0.19 });
  MOTION['bw-decline-pushup'] = (t, b) => pushup(b, t, { handW: b.shW + 0.07, feetY: 0.45, low: 0.28 });
  /* ---- Archer push-up: hands very wide; lower toward one hand while the other arm stays long out to the side. */
  MOTION['bw-archer-pushup'] = (t, b) => {
    const J = pushup(b, t, { handW: b.shW + 0.34, pole: v(-0.3, 0.4, 0.9), low: 0.22, shift: -0.12 });
    return J;
  };
  /* ---- Pike push-up: hips high in an upside-down V, hands a little wider than the shoulders; bend the elbows to
     bring the top of the head toward the floor in front of the hands, then press back. */
  MOTION['bw-pike-pushup'] = (t, b) => {
    const J = {};
    const A = v(0, 0.1, 0), legL = (b.th + b.sh) * REACH, Lt = shoulderLine(b);
    const a = lerp(62, 57, t) * D;                              // legs: angle up from the floor
    const hip = add(A, v(Math.cos(a) * legL, Math.sin(a) * legL, 0));
    const beta = lerp(52, 74, t) * D;                           // trunk: angle down from level, hips -> head
    const dir = v(Math.cos(beta), -Math.sin(beta), 0);
    const fr = torso(J, b, hip, dir, v(-Math.sin(beta), -Math.cos(beta), 0), { head: -10 });
    void fr;
    const sh0 = add(add(A, v(Math.cos(62 * D) * legL, Math.sin(62 * D) * legL, 0)), mul(v(Math.cos(52 * D), -Math.sin(52 * D), 0), Lt));
    for (const S of ['L', 'R']) {
      const s = side(S);
      armTo(J, S, v(sh0.x + 0.1, 0.03, -s * (b.shW + 0.06)), v(-0.6, 0.2, -s * 0.8));
      J['ankle' + S] = v(A.x, A.y, -s * 0.12);
      J['knee' + S] = add(mix(J['hip' + S], J['ankle' + S], 0.5), v(0.12, 0, 0));
      J['toe' + S] = add(J['ankle' + S], v(0.1, -0.08, 0));
    }
    J.props = { flatExerciseMat: true };
    return J;
  };

  /* ---- Squats */
  /* Front squat: bar in the front rack on the shoulders, elbows high and pointing forward, torso upright. */
  MOTION['bb-front-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 18, trunk: 3 }], [1, { shin: 34, knee: 118, trunk: 20 }]], t);
    const fr = stand(J, b, { stance: 0.2, toeOut: 15, ...k, head: -4 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const bar = add(shC, mul(fr.fwd, 0.1), mul(fr.up, 0.05));
    for (const S of ['L', 'R']) armTo(J, S, add(bar, mul(fr.left, side(S) * (b.shW + 0.02))), add(mul(fr.fwd, 1), mul(fr.up, 0.35), mul(fr.left, side(S) * 0.15)));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    return J;
  };
  /* Low-bar squat: bar lower on the back (across the rear shoulders), hands wider, more forward lean, hips back. */
  MOTION['bb-low-bar-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 2, knee: 18, trunk: 8 }], [1, { shin: 24, knee: 108, trunk: 50 }]], t);
    const fr = stand(J, b, { stance: 0.24, toeOut: 18, ...k, head: -16 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const bar = add(shC, mul(fr.fwd, -0.12), mul(fr.up, -0.02));
    for (const S of ['L', 'R']) armTo(J, S, add(bar, mul(fr.left, side(S) * 0.34)), add(mul(fr.up, -1), mul(fr.fwd, -1.2)));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    return J;
  };
  /* Box squat: back squat sitting back onto a box at parallel, shins near vertical, pause, drive up. */
  MOTION['bb-box-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 2, knee: 18, trunk: 5 }], [1, { shin: 12, knee: 98, trunk: 44 }]], t);
    const fr = stand(J, b, { stance: 0.24, toeOut: 16, ...k, head: -12 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const bar = add(shC, mul(fr.fwd, -0.1), mul(fr.up, 0.05));
    for (const S of ['L', 'R']) armTo(J, S, add(bar, mul(fr.left, side(S) * 0.4)), add(mul(fr.up, -1), mul(fr.fwd, -0.6)));
    const low = standFrom(b, { shin: 12, knee: 98, x: 0 });
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    J.props.bench = { x0: low.x - 0.3, x1: low.x + 0.06, top: low.y - 0.1, w: 0.22 };
    return J;
  };
  /* Sumo squat: wide stance, toes well out, one dumbbell hanging between the legs from both hands, chest up. */
  MOTION['db-sumo-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 2, knee: 18, trunk: 4 }], [1, { shin: 22, knee: 100, trunk: 16 }]], t);
    const fr = stand(J, b, { stance: 0.34, toeOut: 34, ...k, head: -4 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const hand = add(shC, v(0.03, -armReach(b) * 0.97, 0));
    for (const S of ['L', 'R']) armTo(J, S, add(hand, mul(fr.left, side(S) * 0.05)), v(-1, 0, -side(S) * 0.3));
    J.props.gobletDumbbell = { top: add(hand, v(0, 0.02, 0)), bottom: add(hand, v(0, -0.25, 0)) };
    return J;
  };
  /* Hack squat (barbell): bar held behind the legs, arms long; squat down keeping the chest up, bar close. */
  MOTION['bb-hack-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 2, knee: 18, trunk: 4 }], [1, { shin: 26, knee: 100, trunk: 24 }]], t);
    stand(J, b, { stance: 0.16, toeOut: 10, ...k, head: -6 });
    const shY = (J.shoulderL.y + J.shoulderR.y) / 2;
    const bar = v(J.pelvis.x - 0.15, shY - armReach(b) * 0.98, 0);
    for (const S of ['L', 'R']) armTo(J, S, add(bar, v(0, 0, -side(S) * (b.shW + 0.06))), v(1, 0, -side(S) * 0.2));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    return J;
  };

  /* ---- Deadlift and hinge variants */
  /* Sumo deadlift: very wide stance, toes out, hands inside the knees, hips closer to the bar, torso more upright. */
  MOTION['bb-sumo-deadlift'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 4, knee: 26, trunk: 0 }], [1, { shin: 14, knee: 92, trunk: 46 }]], t);
    stand(J, b, { stance: 0.33, toeOut: 34, ...k, head: lerp(0, -14, t) });
    const shY = (J.shoulderL.y + J.shoulderR.y) / 2;
    const bar = v(lerp(0.1, 0.12, t), Math.max(0.225, shY - armReach(b) * 0.99), 0);
    for (const S of ['L', 'R']) armTo(J, S, add(bar, v(0, 0, -side(S) * 0.17)), v(-1, 0, -side(S) * 0.1));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    return J;
  };
  /* Stiff-leg deadlift: knees soft and fixed, hinge far forward with a flat back, bar close to the legs. */
  MOTION['bb-stiff-leg-dl'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 0, knee: 18, trunk: 0 }], [1, { shin: 2, knee: 20, trunk: 82 }]], t);
    stand(J, b, { stance: 0.12, toeOut: 6, ...k, head: lerp(0, -24, t) });
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      armTo(J, S, v(sh.x + 0.03, sh.y - armReach(b), -s * (b.shW + 0.04)), v(-1, 0, -s * 0.2));
    }
    return toBar(J);
  };
  /* Barbell RDL: the dumbbell RDL with a bar sliding down the thighs. */
  MOTION['bb-rdl'] = (t, b) => {
    const J = MOTION['rdls'](t, b);
    for (const S of ['L', 'R']) J['wrist' + S] = v(J['wrist' + S].x, J['wrist' + S].y, -side(S) * (b.shW + 0.04));
    return toBar(J);
  };
  /* Rack pull: a deadlift from a bar set just below the knees to standing tall. */
  MOTION['bb-rack-pull'] = (t, b) => MOTION['bb-deadlift'](t * 0.5, b);
  /* Good morning: bar on the upper back, soft knees, push the hips back and lower the chest toward level. */
  MOTION['bb-good-morning'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 0, knee: 18, trunk: 2 }], [1, { shin: 3, knee: 26, trunk: 72 }]], t);
    const fr = stand(J, b, { stance: 0.15, toeOut: 8, ...k, head: lerp(-6, -24, t) });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const bar = add(shC, mul(fr.fwd, -0.1), mul(fr.up, 0.05));
    for (const S of ['L', 'R']) armTo(J, S, add(bar, mul(fr.left, side(S) * 0.4)), add(mul(fr.up, -1), mul(fr.fwd, -0.6)));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    return J;
  };
  /* Kettlebell single-leg RDL: one bell in the hand opposite the standing leg. */
  MOTION['kb-single-leg-rdl'] = (t, b) => {
    const J = MOTION['db-single-leg-rdl'](t, b);
    delete J.props.pairDumbbells;
    J.props.kettlebell = { pos: J.wristR };
    return J;
  };

  /* ---- Rows and rear delts */
  /* Single-arm dumbbell row: free hand braced on a bench, feet wide, back flat; row to the hip, elbow close. */
  MOTION['db-single-arm-row'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.2, toeOut: 10, shin: 20, knee: 58, trunk: 78, head: -24 });
    const shR = J.shoulderR, shL = J.shoulderL;
    const hangP = v(shR.x + 0.03, shR.y - armReach(b), shR.z);
    const rowP = add(shR, mul(fr.up, -0.2), mul(fr.fwd, 0.1), mul(fr.left, -0.13));
    armTo(J, 'R', mix(hangP, rowP, t), add(mul(fr.fwd, -1), mul(fr.left, -0.35)));
    const benchTop = Math.max(0.3, shL.y - (b.ua + b.fa) * REACH + 0.02);
    armTo(J, 'L', v(shL.x + 0.06, benchTop + 0.02, shL.z), v(-1, 0, -0.3));
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0), one: 'R' };
    J.props.bench = { x0: shL.x - 0.3, x1: shL.x + 0.35, top: benchTop, w: 0.16 };
    return J;
  };
  /* Rear delt fly: hinged with a flat back, soft elbows; raise the dumbbells out to the sides to shoulder height,
     squeezing the shoulder blades, then lower slowly. */
  MOTION['db-rear-delt-fly'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.14, toeOut: 6, shin: 8, knee: 32, trunk: 62, head: -20 });
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      const ang = lerp(6, 80, t) * D;                       // from hanging to out at shoulder height
      const out = mul(fr.left, s * Math.sin(ang)), down = v(0, -Math.cos(ang), 0);
      armTo(J, S, add(sh, mul(add(out, down), armReach(b) * 0.95)), add(v(0, 1, 0), mul(fr.left, s * 0.2)));
    }
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) };
    return J;
  };
  /* Triceps kickback: hinged, upper arm pinned along the side parallel to the torso; straighten the elbow to push
     the dumbbell back, then return to 90 degrees. */
  MOTION['db-tricep-kickback'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.14, toeOut: 6, shin: 8, knee: 30, trunk: 60, head: -20 });
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: -6, abd: 9, elbow: lerp(95, 22, t), grip: true });
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: neutralAxis(J) };
    return J;
  };
  /* Inverted row: under a bar at hip height, heels on the floor, body straight; pull the chest to the bar. */
  MOTION['bw-inverted-row'] = (t, b) => {
    const J = {};
    const barY = 0.92, grip = armReach(b);
    const A = v(1.3, b.ankleH, 0), legL = (b.th + b.sh) * REACH, L = legL + shoulderLine(b);
    const shY = lerp(barY - grip * 0.99, barY - b.chest - 0.06, t);
    const th = Math.asin((shY - A.y) / L);
    const dir = v(-Math.cos(th), Math.sin(th), 0);
    const hip = add(A, mul(dir, legL));
    torso(J, b, hip, dir, v(Math.sin(th), Math.cos(th), 0), { head: -6 });
    for (const S of ['L', 'R']) {
      const s = side(S);
      armTo(J, S, v(-0.02, barY, -s * b.shW * 1.3), v(0.3, -1, -s * 0.5));
      J['ankle' + S] = v(A.x, A.y, -s * 0.1);
      J['knee' + S] = add(mix(J['hip' + S], J['ankle' + S], 0.5), v(0, 0.12, 0));
      J['toe' + S] = add(J['ankle' + S], v(0.05, 0.13, 0));
    }
    J.props = { pullUpBar: true };
    return J;
  };

  /* ---- Shoulders and traps */
  /* Front raise (alternating): one arm rises forward to shoulder height, soft elbow, overhand; the other waits. */
  MOTION['db-front-raise'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.13, toeOut: 6, shin: 1, knee: 18, trunk: 2, head: -4 });
    arm(J, b, 'L', fr, { flex: lerp(10, 88, t), abd: 6, elbow: 22, grip: true });
    arm(J, b, 'R', fr, { flex: 10, abd: 6, elbow: 22, grip: true });
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  };
  /* Arnold press: start with the dumbbells in front of the face, palms toward you, elbows forward; turn the palms
     out as the elbows open, and press overhead. */
  MOTION['db-arnold-press'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.15, toeOut: 8, shin: 1, knee: 18, trunk: lerp(-1, 1, t), head: -4 });
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      const low = add(sh, mul(fr.up, 0.14), mul(fr.fwd, 0.17), mul(fr.left, -s * 0.06));
      const top = add(sh, mul(fr.up, armReach(b) * 0.99), mul(fr.left, -s * 0.03));
      const pole = add(mul(fr.fwd, lerp(1, 0.1, t)), mul(fr.left, s * lerp(0.15, 1, t)), mul(fr.up, -0.4));
      armTo(J, S, mix(low, top, smooth(t)), pole);
    }
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  };
  /* Seated dumbbell press: sitting tall on the bench end, feet planted, press from the shoulders to overhead. */
  MOTION['db-seated-ohp'] = (t, b) => {
    const J = {};
    const fr = seat(J, b, { trunk: lerp(-2, 0, t), head: lerp(-4, 2, t) });
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      const rack = add(sh, mul(fr.up, 0.11), mul(fr.fwd, 0.07), mul(fr.left, s * 0.06));
      const top = add(sh, mul(fr.up, armReach(b) * 0.99), mul(fr.left, -s * 0.03));
      armTo(J, S, mix(rack, top, t), add(mul(fr.left, s), mul(fr.fwd, 0.35), mul(fr.up, -0.5)));
    }
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  };
  /* Upright row: from the thighs, lead with the elbows and lift the weights close to the body to lower-chest
     height, elbows up and out above the hands; stop below shoulder height. */
  function uprightRow(J, b, fr, t, half) {
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      const low = add(sh, mul(fr.up, -armReach(b) * 0.97), mul(fr.fwd, 0.1), mul(fr.left, -s * (b.shW - half)));
      const high = add(J.neck, mul(fr.up, -0.21), mul(fr.fwd, b.chest + 0.04), mul(fr.left, s * half));
      armTo(J, S, mix(low, high, t), add(mul(fr.left, s), mul(fr.up, lerp(0, 0.9, t)), mul(fr.fwd, -0.2)));
    }
  }
  MOTION['db-upright-row'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.14, toeOut: 6, shin: 1, knee: 18, trunk: 2, head: -4 });
    uprightRow(J, b, fr, t, 0.13);
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  };
  MOTION['bb-upright-row'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.14, toeOut: 6, shin: 1, knee: 18, trunk: 2, head: -4 });
    uprightRow(J, b, fr, t, 0.15);
    return toBar(J);
  };
  /* Barbell shrug: bar in front of the thighs on long arms, hands just outside the hips; shoulders straight up. */
  MOTION['bb-shrug'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.14, toeOut: 6, shin: 1, knee: 18, trunk: 3, head: -4 });
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      armTo(J, S, add(sh, mul(fr.up, -armReach(b) * 0.98 + 0.06 * t), mul(fr.fwd, 0.1), mul(fr.left, s * 0.02)), v(-1, 0, -s * 0.3));
    }
    J.shrug = 14 * t;
    return toBar(J);
  };

  /* ---- Lying triceps and chest */
  /* Lying dumbbell triceps extension: on the bench, upper arms angled slightly back from vertical and still; bend
     only the elbows to lower the dumbbells beside the head, palms facing, then straighten. */
  MOTION['db-skullcrusher'] = (t, b) => {
    const J = {};
    const fr = onBench(J, b);
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: 102, abd: 4, elbow: lerp(22, 112, t), grip: true });
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: neutralAxis(J) };
    return J;
  };
  /* Barbell skullcrusher: as above with a bar, hands about shoulder width, lowered toward the forehead. */
  MOTION['bb-skullcrusher'] = (t, b) => {
    const J = {};
    const fr = onBench(J, b);
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: 100, abd: -2, elbow: lerp(22, 108, t), grip: true });
    return toBar(J);
  };
  /* Barbell floor press: lying on the floor, bar lowered until the upper arms touch the floor, then pressed. */
  MOTION['bb-floor-press'] = (t, b) => {
    const J = MOTION['floor-press'](t, b);
    for (const S of ['L', 'R']) J['wrist' + S] = v(J['wrist' + S].x, J['wrist' + S].y, -side(S) * b.shW * 1.35);
    return toBar(J);
  };
  /* Squeeze (crush) press: dumbbells pressed hard together over the chest the whole time, lowered to the
     sternum and pressed back up. */
  MOTION['db-crush-press'] = (t, b) => {
    const J = {};
    onBench(J, b);
    const sh = J.shoulderL, armLen = armReach(b);
    for (const S of ['L', 'R']) {
      const s = side(S);
      const top = v(sh.x + 0.04, sh.y + armLen * 0.97, -s * 0.075);
      const low = v(sh.x + 0.17, sh.y + b.chest + 0.07, -s * 0.075);
      armTo(J, S, mix(top, low, smooth(t)), v(0.5, -0.5, -s * 0.6));
    }
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) };
    return J;
  };
  /* Dumbbell pullover: lying on the bench, one dumbbell held over the chest by the top plate on almost straight
     arms; lower it in an arc behind the head until the arms are beside the ears, then pull back over the chest. */
  MOTION['db-pullover'] = (t, b) => {
    const J = {};
    const fr = onBench(J, b);
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: lerp(78, 168, t), abd: -8, elbow: 26, grip: true });
    const hand = mix(J.wristL, J.wristR, 0.5);
    for (const S of ['L', 'R']) J['wrist' + S] = add(hand, v(0, 0, -side(S) * 0.06));
    J.props.gobletDumbbell = { top: add(hand, v(0, 0.02, 0)), bottom: add(hand, v(0, -0.25, 0)) };
    return J;
  };

  /* ---- Core */
  /* Russian twist: sitting on the floor leaning back about 45 degrees, knees bent, heels down, one dumbbell held
     upright at the chest; turn the shoulders side to side, the hips stay square. */
  MOTION['db-russian-twist'] = (t, b) => {
    const J = {};
    const P = v(0, 0.1, 0), rotA = lerp(-34, 34, t);
    const up = sag(-42), fwd0 = sag(48);
    const fwd = rot(fwd0, norm(up), rotA);
    const fr = torso(J, b, P, up, fwd, { head: 18 });
    J.hipL = add(P, v(0, 0, -b.hipW)); J.hipR = add(P, v(0, 0, b.hipW));    // hips stay square
    for (const S of ['L', 'R']) {
      const s = side(S);
      const ankle = feetFlat(J, b, S, 0.44, 0.12, 8);
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0.05, 0.2, 0));
    }
    const cup = gobletHold(J, b, fr, 0.02);
    J.props = { flatExerciseMat: true, gobletDumbbell: { top: add(cup, mul(fr.up, 0.02)), bottom: add(cup, mul(fr.up, -0.25)) } };
    return J;
  };
  /* Hollow hold to V-up: lying on the back with the low back pressed down, shoulders and legs off the floor and
     arms overhead; fold up until the hands reach toward the shins, then lower back to the hollow. */
  MOTION['bw-hollow-hold'] = (t, b) => {
    const J = {};
    const P = v(0, b.back * 0.85, 0);
    const a = lerp(14, 52, t) * D, l = lerp(16, 58, t) * D;      // torso and legs, angle up from the floor
    const up = v(-Math.cos(a), Math.sin(a), 0);
    const fr = torso(J, b, P, up, v(Math.sin(a), Math.cos(a), 0), { head: 12 });
    const legDir = v(Math.cos(l), Math.sin(l), 0);
    for (const S of ['L', 'R']) {
      const s = side(S), hip = J['hip' + S];
      J['ankle' + S] = add(hip, mul(legDir, (b.th + b.sh) * REACH));
      J['knee' + S] = add(mix(hip, J['ankle' + S], 0.5), mul(v(-Math.sin(l), Math.cos(l), 0), 0.12));
      J['toe' + S] = add(J['ankle' + S], mul(legDir, b.foot * 0.9));
      const over = add(J['shoulder' + S], mul(up, armReach(b) * 0.95), v(0, 0, -s * 0.03));
      const toShin = add(mix(J['knee' + S], J['ankle' + S], 0.4), v(0, 0.1, -s * 0.04));
      armTo(J, S, mix(over, toShin, smooth(t)), v(0, -1, -s * 0.5));
      void fr;
    }
    J.props = { flatExerciseMat: true };
    return J;
  };
  /* Bicycle crunch: lying, hands lightly behind the head, shoulders off the floor; bring one knee in while the other
     leg reaches long, turning the opposite elbow toward the bent knee, then switch. */
  MOTION['bw-bicycle-crunch'] = (t, b) => {
    const J = {};
    const P = v(0, b.back * 0.85, 0), a = 22 * D, twist = lerp(24, -24, t);
    const up = v(-Math.cos(a), Math.sin(a), 0);
    const fr = torso(J, b, P, up, rot(v(Math.sin(a), Math.cos(a), 0), norm(up), twist), { head: 14 });
    J.hipL = add(P, v(0, 0, -b.hipW)); J.hipR = add(P, v(0, 0, b.hipW));
    for (const S of ['L', 'R']) {
      const s = side(S), hip = J['hip' + S];
      const bent = S === 'L' ? 1 - t : t;
      const kneeIn = add(hip, v(b.th * 0.55, b.th * 0.8, 0)), kneeOut = add(hip, v(b.th * 0.97, 0.12, 0));
      const kneeP = mix(kneeOut, kneeIn, bent);
      const ankle = mix(add(kneeOut, v(b.sh * 0.96, 0.08, 0)), add(kneeIn, v(b.sh * 0.6, -b.sh * 0.55, 0)), bent);
      J['ankle' + S] = ankle;
      J['knee' + S] = add(mix(hip, ankle, 0.5), mul(norm(sub(kneeP, mix(hip, ankle, 0.5))), 0.12));
      J['toe' + S] = add(ankle, v(0.12, 0.06, 0));
      armTo(J, S, add(J.head, mul(fr.left, s * 0.09), mul(fr.up, -0.06), mul(fr.fwd, -0.04)), add(mul(fr.left, s), mul(fr.fwd, 0.4)));
    }
    J.props = { flatExerciseMat: true };
    return J;
  };
  /* Hanging leg raise: from a dead hang, lift the legs (knees soft) to hip height or higher without swinging. */
  MOTION['bw-hanging-leg-raise'] = (t, b) => hang(b, t, { pull: 0, knee: lerp(22, 28, t), hipFlex: lerp(6, 96, t), ref: { knee: 22, hipFlex: 6 } });
  /* Forearm plank: elbows under the shoulders, forearms flat, body in one straight line, glutes and abs tight. */
  MOTION['bw-rkc-plank'] = (t, b) => {
    const J = {};
    const A = v(0, 0.12, 0), legL = (b.th + b.sh) * REACH, L = legL + shoulderLine(b);
    const shY = 0.04 + b.ua * 0.97 + 0.004 * Math.sin(Math.PI * t);
    const th = Math.asin((shY - A.y) / L), dir = v(Math.cos(th), Math.sin(th), 0);
    const hip = add(A, mul(dir, legL));
    torso(J, b, hip, dir, v(Math.sin(th), -Math.cos(th), 0), { head: 6 });
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      const elbow = v(sh.x + 0.02, 0.04, sh.z);
      J['elbow' + S] = add(elbow, v(0, -0.05, 0));
      J['wrist' + S] = v(elbow.x + b.fa * 0.98, 0.04, -s * (b.shW - 0.06));
      J['ankle' + S] = v(A.x, A.y, -s * 0.08);
      J['knee' + S] = add(mix(J['hip' + S], J['ankle' + S], 0.5), v(0, -0.12, 0));
      J['toe' + S] = add(J['ankle' + S], v(0.05, -0.11, 0));
    }
    J.props = { flatExerciseMat: true };
    return J;
  };
  /* Superman: face down, arms long overhead; lift the arms, chest and legs a little off the floor and hold. */
  MOTION['bw-superman-hold'] = (t, b) => {
    const J = {};
    const P = v(0, b.back * 0.9, 0), a = lerp(2, 14, t) * D, l = lerp(2, 12, t) * D;
    const up = v(Math.cos(a), Math.sin(a), 0);
    torso(J, b, P, up, v(Math.sin(a), -Math.cos(a), 0), { head: -4 });
    const legDir = v(-Math.cos(l), Math.sin(l), 0);
    for (const S of ['L', 'R']) {
      const s = side(S), hip = J['hip' + S];
      J['ankle' + S] = add(hip, mul(legDir, (b.th + b.sh) * REACH));
      J['knee' + S] = add(mix(hip, J['ankle' + S], 0.5), v(0, -0.12, 0));
      J['toe' + S] = add(J['ankle' + S], v(-0.1, -0.06, 0));
      const aa = a * 1.3 + 7 * D;
      const reach = add(J['shoulder' + S], mul(v(Math.cos(aa), Math.sin(aa), 0), armReach(b) * 0.94), v(0, 0.02, -s * 0.15));
      armTo(J, S, reach, v(0, 1, -s * 0.3));
    }
    J.props = { flatExerciseMat: true };
    return J;
  };
  /* Dumbbell side bend: one dumbbell at the side, bend straight sideways toward it, then use the opposite obliques
     to come back up past upright. Hips still. */
  MOTION['db-side-bend'] = (t, b) => {
    const J = {};
    stand(J, b, { stance: 0.13, toeOut: 6, shin: 1, knee: 18, trunk: 1, head: -4 });
    const a = lerp(-8, 24, t) * D;                            // + bends toward the right (the dumbbell side)
    const up = v(0, Math.cos(a), Math.sin(a));
    const P = J.pelvis, fr = torso(J, b, P, up, v(1, 0, 0), { head: -4 });
    J.hipL = add(P, v(0, 0, -b.hipW)); J.hipR = add(P, v(0, 0, b.hipW)); // hips stay level
    const shR = J.shoulderR;
    armTo(J, 'R', add(shR, mul(fr.up, -armReach(b) * 0.98), mul(fr.left, -0.05)), v(-1, 0, 0.3));
    armTo(J, 'L', add(J.head, mul(fr.left, 0.1), mul(fr.up, -0.02), mul(fr.fwd, -0.05)), add(mul(fr.left, 1), mul(fr.fwd, 0.3)));
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0), one: 'R' };
    return J;
  };

  /* ==== Step 7, batch 3 (10 December) ==== */

  // Hands on the hips (bodyweight lunges and split squats)
  function handsOnHips(J, b, fr) {
    for (const S of ['L', 'R']) {
      const s = side(S);
      armTo(J, S, add(J['hip' + S], mul(fr.left, s * 0.07), mul(fr.up, 0.1), mul(fr.fwd, 0.02)), add(mul(fr.left, s), mul(fr.fwd, -0.4)));
    }
  }
  // Bar across the upper back (back squat position), hands just outside the shoulders
  function barOnBack(J, b, fr) {
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const bar = add(shC, mul(fr.fwd, -0.1), mul(fr.up, 0.05));
    for (const S of ['L', 'R']) armTo(J, S, add(bar, mul(fr.left, side(S) * 0.4)), add(mul(fr.up, -1), mul(fr.fwd, -0.6)));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
  }

  /* ---- Bulgarian split squat: top of the rear foot on a bench behind, front foot far enough forward that the
     front shin stays fairly upright; lower straight down until the front thigh is about level, torso tall. */
  function bulgarian(b, t) {
    const J = {};
    const k = at([[0, { shin: 2, knee: 18, trunk: 4 }], [1, { shin: 16, knee: 96, trunk: 12 }]], t);
    const fr = stand(J, b, { stance: 0.12, toeOut: 6, ...k, head: -4 });
    const ankle = v(-0.85, 0.5, 0.12);                         // rear foot laces-down on the bench
    J.ankleR = ankle;
    J.toeR = add(ankle, v(-b.foot * 0.9, -0.03, 0));
    J.kneeR = add(mix(J.hipR, ankle, 0.5), v(0.04, -0.12, 0));
    J.props.bench = { x0: -1.12, x1: -0.66, top: 0.45, w: 0.18 };
    return { J, fr };
  }
  MOTION['db-bulgarian-split-squat'] = (t, b) => {
    const { J } = bulgarian(b, t);
    hangArms(J, b, 0.07, 0.02);
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) };
    return J;
  };
  MOTION['bw-bulgarian-split'] = (t, b) => { const { J, fr } = bulgarian(b, t); handsOnHips(J, b, fr); return J; };
  MOTION['bb-split-squat'] = (t, b) => { const { J, fr } = bulgarian(b, t); barOnBack(J, b, fr); return J; };

  /* ---- Walking lunge: step forward into the lunge (back knee just above the floor), then bring the back foot
     through. Drawn as the reverse lunge moved forward, so the rear foot stays planted and the front foot steps. */
  function forwardLunge(b, t) {
    const J = MOTION['reverse-lunges'](t, b);
    const back = smooth(Math.min(1, t / 0.6)), dx = 0.74 * back;
    for (const k of Object.keys(J)) if (J[k] && typeof J[k].x === 'number') J[k] = add(J[k], v(dx, 0, 0));
    const lift = Math.sin(Math.PI * back) * 0.06;               // the front foot lifts as it steps
    J.ankleL = add(J.ankleL, v(0, lift, 0)); J.toeL = add(J.toeL, v(0, lift, 0));
    J.ankleR = v(0, J.ankleR.y, J.ankleR.z); J.toeR = add(J.ankleR, sub(J.toeR, add(J.ankleR, v(-dx, 0, 0))));
    return J;
  }
  MOTION['db-walking-lunge'] = (t, b) => forwardLunge(b, t);
  MOTION['bw-lunge'] = (t, b) => {
    const J = forwardLunge(b, t);
    delete J.props.pairDumbbells;
    const fr = { left: v(0, 0, -1), up: norm(sub(J.neck, J.pelvis)), fwd: v(1, 0, 0) };
    handsOnHips(J, b, fr);
    return J;
  };
  /* ---- Barbell reverse lunge: bar on the upper back, step back into the lunge, torso tall. */
  MOTION['bb-lunge'] = (t, b) => {
    const J = MOTION['reverse-lunges'](t, b);
    delete J.props.pairDumbbells;
    const fr = { left: v(0, 0, -1), up: norm(sub(J.neck, J.pelvis)), fwd: norm(cross(v(0, 0, -1), norm(sub(J.neck, J.pelvis)))) };
    barOnBack(J, b, fr);
    return J;
  };
  /* ---- Kettlebell tactical lunge: reverse lunge holding one bell; at the bottom it passes under the front thigh
     to the other hand. Drawn with the bell travelling from the right hand to under the left thigh. */
  MOTION['kb-tactical-lunge'] = (t, b) => {
    const J = MOTION['reverse-lunges'](t, b);
    delete J.props.pairDumbbells;
    J.wristR = add(J.wristR, v(0.1 * smooth(t), 0.04 * smooth(t), -0.1 * smooth(t))); // bell swings in toward the front leg
    J.props.kettlebell = { pos: J.wristR };
    return J;
  };

  /* ---- Step-up: one foot flat on a bench in front, drive through it to stand tall on the bench, bringing the back
     foot up beside it; step back down with control. */
  MOTION['db-step-up'] = (t, b) => {
    const J = {}, top = 0.45;
    const P = v(lerp(0.04, 0.3, smooth(t)), lerp(0.9, top + 0.93, smooth(t)), 0);
    const trunk = lerp(14, 3, t);
    const fr = torso(J, b, P, sag(trunk), sag(trunk + 90), { head: -6 });
    const ankL = v(0.33, top + b.ankleH, -0.11);
    const ankR = mix(v(-0.04, b.ankleH, 0.11), v(0.33, top + b.ankleH + 0.03 * (1 - t), 0.11), smooth(Math.min(1, Math.max(0, (t - 0.15) / 0.6))));
    for (const [S, A] of [['L', ankL], ['R', ankR]]) {
      J['ankle' + S] = A;
      J['knee' + S] = add(mix(J['hip' + S], A, 0.5), v(0.12, 0, 0));
      J['toe' + S] = add(A, v(b.foot, -0.05, 0));
    }
    hangArms(J, b, 0.07, 0.02);
    void fr;
    J.props = { flatFloorPlatform: true, bench: { x0: 0.1, x1: 0.7, top, w: 0.2 }, pairDumbbells: { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) } };
    return J;
  };

  /* ---- Jump squat: squat to about parallel, then drive up fast and leave the floor, landing softly. */
  MOTION['bw-jump-squat'] = (t, b) => {
    const s = t < 0.5 ? t / 0.5 : Math.max(0, 1 - (t - 0.5) / 0.3);
    const J = MOTION['bw-squat'](s * 0.85, b);
    const air = t > 0.75 ? smooth((t - 0.75) / 0.25) * 0.24 : 0;
    if (air) {
      for (const k of Object.keys(J)) if (J[k] && typeof J[k].x === 'number') J[k] = add(J[k], v(0, air, 0));
      for (const S of ['L', 'R']) J['toe' + S] = add(J['ankle' + S], v(0.08, -0.12, 0)); // toes point down in the air
    }
    return J;
  };
  /* ---- Pistol squat: squat all the way down on one leg with the other leg held straight out in front, arms
     reaching forward for balance, standing heel down. */
  MOTION['bw-pistol-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 18, trunk: 6 }], [1, { shin: 36, knee: 122, trunk: 34 }]], t);
    const fr = stand(J, b, { stance: 0.1, toeOut: 6, ...k, head: -8 });
    const a = lerp(20, 4, t) * D;                              // free leg: angle below level, straight out in front
    const legLen = (b.th + b.sh) * REACH;
    J.ankleR = add(J.hipR, v(Math.cos(a) * legLen, -Math.sin(a) * legLen, 0));
    J.ankleR = v(J.ankleR.x, Math.max(J.ankleR.y, 0.09), J.ankleR.z);
    J.kneeR = add(mix(J.hipR, J.ankleR, 0.5), v(0, 0.12, 0));
    J.toeR = add(J.ankleR, v(0.05, 0.13, 0));
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: lerp(70, 100, t), abd: 6, elbow: 20 });
    return J;
  };

  /* ---- Thruster: dumbbells at the shoulders, front squat to parallel, then drive up and press overhead in one
     motion. */
  MOTION['db-thruster'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 18, trunk: 4, press: 0 }], [0.45, { shin: 30, knee: 112, trunk: 22, press: 0 }], [0.75, { shin: 6, knee: 24, trunk: 3, press: 0.35 }], [1, { shin: 2, knee: 18, trunk: 0, press: 1 }]], t);
    const fr = stand(J, b, { stance: 0.18, toeOut: 14, shin: k.shin, knee: k.knee, trunk: k.trunk, head: -4 });
    for (const S of ['L', 'R']) {
      const s = side(S), sh = J['shoulder' + S];
      const rack = add(sh, mul(fr.up, 0.1), mul(fr.fwd, 0.08), mul(fr.left, s * 0.05));
      const topP = add(sh, mul(fr.up, armReach(b) * 0.99), mul(fr.left, -s * 0.03));
      armTo(J, S, mix(rack, topP, k.press), add(mul(fr.left, s), mul(fr.fwd, 0.35), mul(fr.up, -0.5)));
    }
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  };
  /* ---- Push press: a short dip at the knees with the torso upright, then drive the legs and press the bar
     overhead. */
  MOTION['bb-push-press'] = (t, b) => {
    const k = at([[0, { dip: 0, press: 0 }], [0.3, { dip: 1, press: 0 }], [0.55, { dip: 0, press: 0.3 }], [1, { dip: 0, press: 1 }]], t);
    const J = MOTION['bb-overhead-press'](k.press, b);
    const drop = 0.08 * k.dip;
    for (const key of Object.keys(J)) if (J[key] && typeof J[key].x === 'number' && !/ankle|toe/.test(key)) J[key] = add(J[key], v(0.025 * k.dip, -drop, 0));
    for (const S of ['L', 'R']) J['knee' + S] = add(J['knee' + S], v(0.06 * k.dip, 0, 0));
    J.props.barbell = { center: mix(J.wristL, J.wristR, 0.5), halfWidth: 0.8 };
    return J;
  };
  MOTION['kb-push-press'] = (t, b) => {
    const k = at([[0, { dip: 0, press: 0 }], [0.3, { dip: 1, press: 0 }], [0.55, { dip: 0, press: 0.3 }], [1, { dip: 0, press: 1 }]], t);
    const J = MOTION['kb-clean-press'](k.press, b);
    const drop = 0.08 * k.dip;
    for (const key of Object.keys(J)) if (J[key] && typeof J[key].x === 'number' && !/ankle|toe/.test(key)) J[key] = add(J[key], v(0.025 * k.dip, -drop, 0));
    for (const S of ['L', 'R']) J['knee' + S] = add(J['knee' + S], v(0.06 * k.dip, 0, 0));
    J.props.kettlebell = { pos: J.wristR };
    return J;
  };
  /* ---- Overhead squat: bar locked out overhead with a wide (snatch) grip, slightly behind the head; squat deep
     keeping the bar over the middle of the feet and the torso upright. */
  MOTION['bb-overhead-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 18, trunk: 2 }], [1, { shin: 34, knee: 116, trunk: 24 }]], t);
    const fr = stand(J, b, { stance: 0.22, toeOut: 18, ...k, head: -2 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const half = 0.48, out = half - b.shW;                     // wide grip: hands well outside the shoulders
    const bar = v(0.03 + 0.02 * t, shC.y + Math.sqrt(armReach(b) ** 2 - out * out) * 0.97, 0);
    for (const S of ['L', 'R']) armTo(J, S, add(bar, v(0, 0, -side(S) * half)), add(mul(fr.left, side(S)), mul(fr.fwd, -0.3), v(0, -0.5, 0)));
    J.props.barbell = { center: bar, halfWidth: 0.8 };
    return J;
  };
  MOTION['kb-overhead-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 18, trunk: 2 }], [1, { shin: 30, knee: 108, trunk: 22 }]], t);
    const fr = stand(J, b, { stance: 0.2, toeOut: 16, ...k, head: -2 });
    const sh = J.shoulderR;
    armTo(J, 'R', v(0.04, sh.y + armReach(b) * 0.97 * Math.cos(k.trunk * D * 0.5), sh.z - 0.02), add(mul(fr.left, -1), v(0, -0.5, 0)));
    arm(J, b, 'L', fr, { abd: 40, flex: 20, elbow: 22 });
    J.props.kettlebell = { pos: J.wristR };
    return J;
  };

  /* ---- Kettlebell swing variants */
  MOTION['kb-single-arm-swing'] = (t, b) => {
    const J = MOTION['kb-swing'](t, b);
    const fr = { left: v(0, 0, -1), up: norm(sub(J.neck, J.pelvis)), fwd: v(1, 0, 0) };
    J.wristR = add(J.wristR, v(0, 0, -0.045));
    J.props.kettlebell = { pos: J.wristR };
    arm(J, b, 'L', { up: fr.up, fwd: norm(cross(fr.left, fr.up)), left: fr.left }, { abd: 30, flex: lerp(-10, 30, t), elbow: 30 });
    return J;
  };
  /* American swing: the same hip drive, carried on until the bell is overhead with the arms by the ears. */
  MOTION['kb-american-swing'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 8, knee: 32, trunk: 58 }], [0.6, { shin: 1, knee: 18, trunk: -2 }], [1, { shin: 1, knee: 18, trunk: -2 }]], t);
    const fr = stand(J, b, { stance: 0.2, toeOut: 12, ...k, head: lerp(-25, 6, t) });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const ang = lerp(-10, 172, t) * D;
    const hand = add(shC, v(Math.sin(ang) * armReach(b), -Math.cos(ang) * armReach(b), 0));
    for (const S of ['L', 'R']) armTo(J, S, add(hand, mul(fr.left, side(S) * 0.045)), v(-1, 0, -side(S) * 0.1));
    J.props.kettlebell = { pos: hand };
    return J;
  };
  /* Kettlebell sumo deadlift: wide stance, bell on the floor between the feet; hinge and bend the knees to grip the
     handle with both hands, flat back, then stand tall. */
  MOTION['kb-sumo-deadlift'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 4, knee: 24, trunk: 2 }], [1, { shin: 18, knee: 96, trunk: 48 }]], t);
    stand(J, b, { stance: 0.3, toeOut: 30, ...k, head: lerp(-2, -16, t) });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const hand = v(shC.x + 0.02, Math.max(0.3, shC.y - armReach(b) * 0.98), 0);
    for (const S of ['L', 'R']) armTo(J, S, add(hand, v(0, 0, -side(S) * 0.045)), v(-1, 0, -side(S) * 0.2));
    J.props.kettlebell = { pos: hand };
    return J;
  };
  /* ---- Woodchopper: one dumbbell held in both hands, from high over the right shoulder diagonally down across the
     body to outside the left knee, turning the torso and pivoting the back foot; arms long. */
  MOTION['db-woodchopper'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 20, trunk: 0 }], [1, { shin: 22, knee: 78, trunk: 40 }]], t);
    stand(J, b, { stance: 0.2, toeOut: 12, ...k, head: -6 });
    const up = norm(sub(J.neck, J.pelvis));
    const turn = lerp(-38, 32, t);
    const fr = torso(J, b, J.pelvis, up, rot(norm(cross(v(0, 0, -1), up)), up, turn), { head: -6 });
    J.hipL = add(J.pelvis, v(0, 0, -b.hipW)); J.hipR = add(J.pelvis, v(0, 0, b.hipW));
    const high = add(J.shoulderR, v(0.12, 0.3, 0.1)), low = v(0.36, 0.66, -0.14);
    const hand = mix(high, low, smooth(t));
    for (const S of ['L', 'R']) armTo(J, S, add(hand, v(0, 0, -side(S) * 0.05)), add(mul(fr.fwd, -0.4), v(0, -1, 0)));
    J.props.gobletDumbbell = { top: add(hand, v(0, 0.02, 0)), bottom: add(hand, v(0, -0.25, 0)) };
    return J;
  };
  /* ---- Suitcase carry: one heavy kettlebell in one hand, walking tall without leaning toward it. */
  MOTION['kb-farmers-carry'] = (t, b) => {
    const J = MOTION['other-farmers-carry'](t, b);
    delete J.props.pairDumbbells;
    J.props.kettlebell = { pos: J.wristR };
    return J;
  };
  /* ---- Neutral-grip pull-up: palms facing on parallel handles about shoulder width; chest to the handles. */
  MOTION['bw-neutral-pullup'] = (t, b) => {
    const J = MOTION['bw-pullup'](t, b);
    for (const S of ['L', 'R']) J['wrist' + S] = v(J['wrist' + S].x, J['wrist' + S].y, -side(S) * b.shW * 1.05);
    return J;
  };

  /* ==== Step 7, batch 4 (10 December): exercises that needed new equipment ==== */

  // Equipment drawn by retarget.js from a movement's props: boxes { c, h: half extents, rot: pitch deg, mat } and rods
  // { a, b, r, mat }, all in this space. mat: 'pad' (default for boxes), 'iron' (default for rods), 'steel', 'band'.
  const BX = (c, h, rot = 0, mat = 'pad') => ({ c, h, rot, mat });
  const RD = (a, b, r = 0.022, mat = 'iron') => ({ a, b, r, mat });
  function equip(J, boxes = [], rods = []) {
    J.props = J.props || {};
    J.props.boxes = (J.props.boxes || []).concat(boxes);
    J.props.rods = (J.props.rods || []).concat(rods);
    return J;
  }
  const column = (x, z, top = 2.05) => [RD(v(x, 0, z), v(x, top, z), 0.035), RD(v(x - 0.12, 0.01, z), v(x + 0.12, 0.01, z), 0.03)];
  const sideOf = (S) => side(S);

  /* ---- Benches set at an angle ---- */
  // Back on a bench inclined `deg` (head up), seated on a flat seat, feet flat in front. Returns the chest frame;
  // fr.fwd is the chest normal (the way a press goes).
  function onIncline(J, b, deg) {
    const a = deg * D, u = v(-Math.cos(a), Math.sin(a), 0), n = v(Math.sin(a), Math.cos(a), 0);
    const seatTop = 0.45, hinge = v(-0.12, seatTop, 0);
    const s = (0.1 - b.back * Math.cos(a)) / Math.sin(a);
    const P = add(hinge, mul(u, s), mul(n, b.back));
    const fr = torso(J, b, P, u, n, { head: -6 });
    for (const S of ['L', 'R']) {
      const ankle = feetFlat(J, b, S, 0.42, 0.2, 12);
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0.08, 0.12, -sideOf(S) * 0.03));
    }
    const padC = add(hinge, mul(u, 0.4), mul(n, -0.04)), legX = add(hinge, mul(u, 0.55)).x;
    J.props = { flatFloorPlatform: true };
    equip(J, [BX(v(0.06, seatTop - 0.04, 0), v(0.2, 0.04, 0.15)), BX(padC, v(0.4, 0.04, 0.15), -deg)],
      [RD(v(0.06, 0, 0), v(0.06, seatTop - 0.08, 0), 0.03), RD(v(legX, 0, 0), add(hinge, mul(u, 0.55), mul(n, -0.08)), 0.03)]);
    return fr;
  }
  // Decline bench: head lower than the hips, knees hooked over the high end, ankles under a roller.
  function onDecline(J, b, deg) {
    const a = deg * D, u = v(-Math.cos(a), -Math.sin(a), 0), n = v(-Math.sin(a), Math.cos(a), 0);
    const hinge = v(0.12, 0.62, 0);
    const P = add(hinge, mul(u, 0.08), mul(n, b.back));
    const fr = torso(J, b, P, u, n, { head: -4 });
    for (const S of ['L', 'R']) {
      const s = sideOf(S);
      legTo(J, b, S, v(0.42, 0.34, -s * 0.12), v(1, 0.7, 0), v(0.4, -1, 0));
    }
    const padC = add(hinge, mul(u, 0.45), mul(n, -0.04));
    J.props = { flatFloorPlatform: true };
    equip(J, [BX(padC, v(0.45, 0.04, 0.15), deg), BX(v(0.26, 0.6, 0), v(0.08, 0.05, 0.15))],
      [RD(v(0.48, 0.32, -0.2), v(0.48, 0.32, 0.2), 0.045, 'pad'), RD(v(0.2, 0, 0), v(0.2, 0.56, 0), 0.03), RD(add(hinge, mul(u, 0.75)), v(add(hinge, mul(u, 0.75)).x, 0, 0), 0.03)]);
    return fr;
  }
  // Press from the chest along the chest normal (incline and decline benches)
  function anglePress(J, b, fr, t, o) {
    for (const S of ['L', 'R']) {
      const s = sideOf(S), sh = J['shoulder' + S];
      const top = add(sh, mul(fr.fwd, armReach(b) * 0.98), mul(fr.left, -s * (o.bar ? -0.1 : 0.05)));
      const low = add(sh, mul(fr.fwd, b.chest - (o.bar ? -0.03 : 0.02)), mul(fr.up, -0.1), mul(fr.left, s * (o.bar ? 0.11 : 0.12)));
      armTo(J, S, mix(top, low, smooth(t)), add(mul(fr.left, s * 0.8), mul(fr.fwd, -0.5), mul(fr.up, -0.3)));
    }
    if (o.bar) {
      const c = mix(J.wristL, J.wristR, 0.5);
      for (const S of ['L', 'R']) J['wrist' + S] = add(c, mul(fr.left, sideOf(S) * b.shW * 1.5));
      J.props.barbell = { center: c, halfWidth: 0.8 };
    } else J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  }
  MOTION['db-incline-press'] = (t, b) => { const J = {}; return anglePress(J, b, onIncline(J, b, 30), t, {}); };
  MOTION['bb-incline-bench'] = (t, b) => { const J = {}; return anglePress(J, b, onIncline(J, b, 30), t, { bar: true }); };
  MOTION['db-decline-press'] = (t, b) => { const J = {}; return anglePress(J, b, onDecline(J, b, 18), t, {}); };
  MOTION['bb-decline-bench'] = (t, b) => { const J = {}; return anglePress(J, b, onDecline(J, b, 18), t, { bar: true }); };
  MOTION['db-incline-fly'] = (t, b) => {
    const J = {}, fr = onIncline(J, b, 30);
    for (const S of ['L', 'R']) arm(J, b, S, fr, { abd: lerp(8, 82, t), flex: lerp(88, 85, t), elbow: lerp(20, 32, t), turn: 30, grip: true });
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: norm(fr.up) };
    return J;
  };
  /* Incline curl: back on a 55-degree bench, arms hanging straight down behind the body; curl without moving the
     upper arms, which stretches the long head of the biceps. */
  MOTION['db-incline-curl'] = (t, b) => {
    const J = {};
    onIncline(J, b, 55);
    for (const S of ['L', 'R']) {
      const sh = J['shoulder' + S], e = lerp(20, 138, t);
      J['elbow' + S] = add(sh, v(-0.03, -b.ua, 0));
      J['wrist' + S] = add(J['elbow' + S], mul(rot(v(0, -1, 0), v(0, 0, 1), e), b.fa + b.grip));
    }
    J.grip = 'under';
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  };
  /* Chest-supported row: lying face down on a bench set at about 35 degrees, feet on the floor behind; row both
     dumbbells to the ribs, squeeze the shoulder blades, lower to straight arms. */
  MOTION['db-chest-supported-row'] = (t, b) => {
    const J = {}, a = 35 * D;
    const up = v(Math.cos(a), Math.sin(a), 0), fwd = v(Math.sin(a), -Math.cos(a), 0);
    const fr = torso(J, b, v(-0.25, 0.86, 0), up, fwd, { head: 10 });
    for (const S of ['L', 'R']) {
      const s = sideOf(S), sh = J['shoulder' + S];
      const ankle = v(-0.64, 0.12, -s * 0.13);
      J['ankle' + S] = ankle; J['toe' + S] = add(ankle, v(0.11, -0.09, 0));
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0.12, -0.04, 0));
      const hangP = add(sh, v(0.02, -armReach(b) * 0.98, 0));
      const rowP = add(sh, mul(up, -0.24), v(0, -0.06, 0), mul(fr.left, s * 0.1));
      armTo(J, S, mix(hangP, rowP, t), add(mul(fwd, -1), mul(fr.left, s * 0.3)));
    }
    const padC = add(mix(J.pelvis, J.neck, 0.4), mul(fwd, b.chest + 0.05));
    J.props = { flatFloorPlatform: true, pairDumbbells: { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0) } };
    return equip(J, [BX(padC, v(0.4, 0.04, 0.15), 35)], [RD(v(padC.x - 0.25, 0, 0), v(padC.x - 0.25, padC.y - 0.18, 0), 0.03), RD(v(padC.x + 0.2, 0, 0), v(padC.x + 0.2, padC.y + 0.05, 0), 0.03)]);
  };
  /* Tate press: lying, dumbbells over the chest end to end; bend the elbows out to the sides to bring the inner
     ends down to the chest, then press back up with the triceps. */
  MOTION['db-tate-press'] = (t, b) => {
    const J = {};
    onBench(J, b);
    for (const S of ['L', 'R']) {
      const s = sideOf(S), sh = J['shoulder' + S];
      const top = v(sh.x + 0.05, sh.y + armReach(b) * 0.97, -s * 0.12);
      const low = v(sh.x + 0.12, sh.y + b.chest + 0.06, -s * 0.09);
      armTo(J, S, mix(top, low, smooth(t)), v(0, -0.2, -s));
    }
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) };
    return J;
  };

  /* ---- Cable stations (free-standing pulleys drawn as columns) ---- */
  /* Cable crossover: two high pulleys either side, a step forward, slight lean; hands sweep down and together in
     front of the hips with a soft, fixed elbow bend, then open back up under control. */
  MOTION['other-cable-crossover'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.16, toeOut: 8, shin: 4, knee: 24, trunk: 14, head: -6 });
    for (const S of ['L', 'R']) arm(J, b, S, fr, { abd: lerp(78, 14, t), flex: lerp(24, 64, t), elbow: 26, grip: true });
    const aL = v(-0.15, 1.95, -0.9), aR = v(-0.15, 1.95, 0.9);
    J.props.cableRig = { anchor: aL, anchorL: aL, anchorR: aR, noColumn: true };
    return equip(J, [], [...column(-0.15, -0.95), ...column(-0.15, 0.95)]);
  };
  /* Bayesian cable curl: facing away from a low pulley, the working arm starts behind the body; curl without letting
     the elbow drift forward. */
  MOTION['other-cable-curl'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.15, toeOut: 6, shin: 3, knee: 22, trunk: 6, head: -4 });
    arm(J, b, 'R', fr, { flex: -26, abd: 8, elbow: lerp(22, 132, t), grip: true });
    arm(J, b, 'L', fr, { flex: 4, abd: 8, elbow: 22 });
    const anchor = v(-0.6, 0.15, 0.28);
    J.props.cableRig = { anchor, noColumn: true, one: 'R' };
    return equip(J, [], column(-0.66, 0.28));
  };
  /* Cable lateral raise: side-on to a low pulley, cable across the front of the body to the far hand; raise the arm
     out to shoulder height, free hand on the column. */
  MOTION['other-cable-lateral-raise'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.15, toeOut: 6, shin: 2, knee: 20, trunk: 3, head: -4 });
    arm(J, b, 'R', fr, { abd: lerp(10, 84, t), flex: lerp(10, 16, t), elbow: 24, grip: true });
    armTo(J, 'L', v(0.02, 1.05, -0.5), v(-0.3, -1, -0.3));
    J.props.cableRig = { anchor: v(0.02, 0.12, -0.5), noColumn: true, one: 'R' };
    return equip(J, [], column(0.02, -0.56));
  };
  /* Overhead cable triceps extension: facing away from a pulley at chest height, rope behind the head, split stance
     and forward lean; extend the elbows forward and up, upper arms beside the head. */
  MOTION['other-cable-overhead-tricep'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.16, toeOut: 6, shin: 6, knee: 26, trunk: 28, head: -4 });
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: 162, abd: 9, elbow: lerp(122, 22, t), grip: true });
    J.props.cableRig = { anchor: v(-0.7, 1.15, 0), noColumn: true };
    return equip(J, [], column(-0.76, 0));
  };
  /* Seated cable row: seated, feet on the plate with soft knees; from a forward reach, sit tall and row the handle to
     the stomach, elbows close and back, then reach forward with control. */
  MOTION['other-seated-cable-row'] = (t, b) => {
    const J = {}, seatTop = 0.32;
    const trunk = lerp(18, -6, t);
    const fr = torso(J, b, v(0, seatTop + 0.1, 0), sag(trunk), sag(trunk + 90), { head: -6 });
    for (const S of ['L', 'R']) {
      const s = sideOf(S);
      const ankle = v(0.66, 0.28, -s * 0.13);
      J['ankle' + S] = ankle; J['toe' + S] = add(ankle, v(0.04, 0.14, 0));
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0, 0.14, -s * 0.03));
    }
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const reach = add(shC, mul(fr.fwd, armReach(b) * 0.96), mul(fr.up, -0.12));
    const pull = add(J.waist, mul(fr.fwd, b.chest + 0.05), mul(fr.up, 0.04));
    const hand = mix(reach, pull, smooth(t));
    for (const S of ['L', 'R']) armTo(J, S, add(hand, mul(fr.left, sideOf(S) * 0.05)), add(mul(fr.fwd, -1), mul(fr.left, sideOf(S) * 0.3), v(0, -0.3, 0)));
    J.props = { flatFloorPlatform: true, cableRig: { anchor: v(1.05, 0.34, 0), noColumn: true } };
    return equip(J, [BX(v(0.02, seatTop - 0.04, 0), v(0.32, 0.04, 0.16)), BX(v(0.72, 0.28, 0), v(0.02, 0.15, 0.22))],
      [RD(v(0.02, 0, 0), v(0.02, seatTop - 0.08, 0), 0.03), ...column(1.1, 0, 1.2)]);
  };
  /* Pallof press: side-on to a pulley at chest height, handle at the sternum with both hands; press straight out
     and hold without letting the cable turn the torso, then bring it back. */
  MOTION['other-pallof-press'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.2, toeOut: 8, shin: 4, knee: 26, trunk: 2, head: -4 });
    const start = add(J.neck, mul(fr.fwd, b.chest + 0.06), mul(fr.up, -0.16));
    const hand = add(start, mul(fr.fwd, 0.3 * smooth(t)));
    for (const S of ['L', 'R']) armTo(J, S, add(hand, mul(fr.left, sideOf(S) * 0.03)), add(mul(fr.left, sideOf(S)), v(0, -0.6, 0)));
    J.props.cableRig = { anchor: v(start.x, start.y, -0.95), noColumn: true };
    return equip(J, [], column(start.x, -1.0));
  };
  /* Cable pull-through: facing away from a low pulley, rope between the legs; hinge back with soft knees, then drive
     the hips forward to stand tall, arms long. */
  MOTION['other-cable-pullthrough'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 2, knee: 20, trunk: 2 }], [1, { shin: 8, knee: 34, trunk: 68 }]], t);
    const fr = stand(J, b, { stance: 0.22, toeOut: 14, ...k, head: lerp(-4, -20, t) });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const hand = add(shC, mul(v(-0.18 * t, -1, 0), armReach(b) * 0.95));
    for (const S of ['L', 'R']) armTo(J, S, add(hand, mul(fr.left, sideOf(S) * 0.04)), v(-1, 0, -sideOf(S) * 0.2));
    J.props.cableRig = { anchor: v(-0.95, 0.18, 0), noColumn: true };
    return equip(J, [], column(-1.0, 0));
  };
  /* Kneeling cable crunch: kneeling below a high pulley, rope held beside the ears; curl the ribs toward the hips by
     rounding the spine (the hips stay put), then return. */
  MOTION['other-cable-crunch'] = (t, b) => {
    const J = {};
    const P = kneel(J, b, 8);
    const lean = lerp(18, 62, t);
    const fr = torso(J, b, v(P.x, P.y, 0), sag(lean), sag(lean + 90), { curve: lerp(4, 34, t), head: lerp(10, 26, t) });
    for (const S of ['L', 'R']) legTo(J, b, S, J['ankle' + S], v(1, -0.2, 0), v(-1, -0.4, 0));
    for (const S of ['L', 'R']) armTo(J, S, add(J.head, mul(fr.left, sideOf(S) * 0.09), mul(fr.fwd, 0.04), mul(fr.up, -0.08)), add(mul(fr.left, sideOf(S)), mul(fr.fwd, 0.6)));
    J.props = { flatFloorPlatform: true, cableRig: { anchor: v(0.5, 2.0, 0), noColumn: true } };
    return equip(J, [], [...column(0.62, 0, 2.1), RD(v(0.62, 2.08, 0), v(0.5, 2.08, 0), 0.025)]);
  };
  /* Seated lat pulldown: thighs locked under the pads, wide overhand bar; lean back slightly and pull the bar to the
     upper chest, elbows down and back, then let it rise to full stretch. */
  MOTION['other-lat-pulldown'] = (t, b) => {
    const J = {}, seatTop = 0.48;
    const lean = lerp(-4, -14, t);
    const fr = torso(J, b, v(0, seatTop + 0.1, 0), sag(lean), sag(lean + 90), { head: lerp(-6, -14, t) });
    for (const S of ['L', 'R']) {
      const ankle = feetFlat(J, b, S, 0.46, 0.17, 10);
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0.1, 0.1, 0));
    }
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const top = add(shC, v(0.08, armReach(b) * 0.97, 0));
    const chest = add(J.neck, mul(fr.fwd, b.chest + 0.06), mul(fr.up, -0.05));
    const bar = mix(top, chest, t);
    for (const S of ['L', 'R']) armTo(J, S, add(bar, v(0, 0, -sideOf(S) * (b.shW * 1.75))), add(mul(fr.left, sideOf(S)), v(-0.4, -0.6, 0)));
    const anc = v(top.x, top.y + 0.45, 0);
    J.props = { flatFloorPlatform: true, cableRig: { anchor: anc, bar: true, noColumn: true } };
    return equip(J, [BX(v(0, seatTop - 0.04, 0), v(0.2, 0.04, 0.17))],
      [RD(v(0, 0, 0), v(0, seatTop - 0.08, 0), 0.03), ...column(0.66, 0, anc.y + 0.05), RD(v(0.66, anc.y + 0.04, 0), v(anc.x, anc.y + 0.04, 0), 0.025), RD(v(0.36, seatTop + 0.2, -0.22), v(0.36, seatTop + 0.2, 0.22), 0.05, 'pad')]);
  };
  /* Pec deck and reverse pec deck: seated with the arms at shoulder height; the handles sweep between out to the
     sides and in front of the chest. */
  function pecDeck(b, t, reverse) {
    const J = {}, seatTop = 0.45;
    const fr = torso(J, b, v(0, seatTop + 0.1, 0), sag(reverse ? 6 : -4), sag(reverse ? 96 : 86), { head: -4 });
    for (const S of ['L', 'R']) {
      const ankle = feetFlat(J, b, S, 0.4, 0.18, 10);
      J['knee' + S] = add(mix(J['hip' + S], ankle, 0.5), v(0.1, 0.1, 0));
    }
    const a = (reverse ? lerp(6, 84, t) : lerp(84, 8, t)) * D;
    for (const S of ['L', 'R']) {
      const s = sideOf(S), sh = J['shoulder' + S];
      const dir = v(Math.cos(a), 0, -s * Math.sin(a));
      armTo(J, S, add(sh, mul(dir, armReach(b) * 0.9), v(0, -0.02, 0)), v(0, -1, 0));
    }
    const shY = J.shoulderL.y;
    J.props = { flatFloorPlatform: true, cableRig: { anchor: v(-0.5, shY, 0), noColumn: true, noCable: true } };
    const pad = reverse ? BX(v(b.chest + 0.14, shY - 0.15, 0), v(0.04, 0.24, 0.16)) : BX(v(-b.back - 0.06, shY - 0.12, 0), v(0.04, 0.3, 0.17));
    return equip(J, [BX(v(0, seatTop - 0.04, 0), v(0.2, 0.04, 0.17)), pad],
      [RD(v(0, 0, 0), v(0, seatTop - 0.08, 0), 0.03), RD(v(reverse ? 0.62 : -0.24, 0, 0), v(reverse ? 0.62 : -0.24, 1.75, 0), 0.04)]);
  }
  MOTION['other-machine-fly'] = (t, b) => pecDeck(b, t, false);
  MOTION['other-reverse-pec-deck'] = (t, b) => pecDeck(b, t, true);
  /* Band pull-apart: arms straight out in front at shoulder height holding a band; pull it apart until the hands
     are out to the sides and the band touches the chest, squeezing the shoulder blades. */
  MOTION['other-band-pullapart'] = (t, b) => {
    const J = {};
    stand(J, b, { stance: 0.14, toeOut: 6, shin: 1, knee: 18, trunk: 1, head: -4 });
    const a = lerp(12, 82, t) * D;
    for (const S of ['L', 'R']) {
      const s = sideOf(S), sh = J['shoulder' + S];
      armTo(J, S, add(sh, mul(v(Math.cos(a), 0, -s * Math.sin(a)), armReach(b) * 0.92)), v(0, -1, 0));
    }
    J.props.cableRig = { anchor: J.neck, noColumn: true, band: true };
    return J;
  };

  /* ---- Machines ---- */
  /* 45-degree leg press: reclined seat, feet hip width on the sled; lower the sled until the knees are about 90
     degrees with the low back down, then press back without locking the knees. */
  MOTION['other-leg-press'] = (t, b) => {
    const J = {};
    const P = v(0, 0.5, 0), ra = 40 * D;
    const up = v(-Math.cos(ra), Math.sin(ra), 0), fwd = v(Math.sin(ra), Math.cos(ra), 0);
    torso(J, b, P, up, fwd, { head: 14 });
    const dir = v(Math.cos(45 * D), Math.sin(45 * D), 0), L = lerp(0.84, 0.44, smooth(t));
    const surf = v(-Math.sin(45 * D), Math.cos(45 * D), 0);
    for (const S of ['L', 'R']) {
      const s = sideOf(S), hip = J['hip' + S];
      const ankle = add(hip, mul(dir, L), v(0, 0, -s * 0.06));
      J['ankle' + S] = ankle; J['toe' + S] = add(ankle, mul(surf, b.foot));
      J['knee' + S] = add(mix(hip, ankle, 0.5), v(-0.08, 0.12, -s * 0.05));
      armTo(J, S, add(hip, v(0.06, -0.02, -s * 0.2)), v(-0.5, 0, -s));
    }
    const plateC = add(mix(J.ankleL, J.ankleR, 0.5), mul(dir, 0.05), mul(surf, 0.08));
    const padC = add(P, mul(up, 0.38), mul(fwd, -b.back - 0.04));
    J.props = { flatFloorPlatform: true, pairDumbbells: { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0), hidden: true } };
    return equip(J, [BX(v(0.04, 0.37, 0), v(0.2, 0.04, 0.18)), BX(padC, v(0.38, 0.04, 0.18), -40), BX(plateC, v(0.02, 0.26, 0.26), 45, 'iron')],
      [RD(v(0.25, 0.2, -0.34), v(1.45, 1.4, -0.34), 0.03), RD(v(0.25, 0.2, 0.34), v(1.45, 1.4, 0.34), 0.03), RD(v(0.04, 0, 0), v(0.04, 0.33, 0), 0.04)]);
  };
  /* Machine hack squat: back and shoulders against the sliding pad, feet on the angled platform; sit down to about
     parallel, then drive up keeping the back on the pad. */
  MOTION['other-hack-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 4, knee: 20, trunk: 16 }], [1, { shin: 30, knee: 108, trunk: 24 }]], t);
    const fr = stand(J, b, { stance: 0.18, toeOut: 14, ...k, head: -2 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    for (const S of ['L', 'R']) armTo(J, S, add(J['shoulder' + S], mul(fr.up, 0.1), mul(fr.fwd, 0.08), mul(fr.left, sideOf(S) * 0.06)), add(mul(fr.left, sideOf(S)), v(0, -1, 0)));
    const padC = add(mix(J.pelvis, J.neck, 0.55), mul(fr.fwd, -b.back - 0.05));
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0), hidden: true };
    return equip(J, [BX(padC, v(0.34, 0.04, 0.17), 90 - k.trunk), BX(add(shC, mul(fr.up, 0.06)), v(0.05, 0.04, 0.24), 90 - k.trunk)],
      [RD(v(-0.55, 0, -0.32), v(-0.1, 1.9, -0.32), 0.035), RD(v(-0.55, 0, 0.32), v(-0.1, 1.9, 0.32), 0.035)]);
  };
  /* Leg extension: seated with the knees at the edge of the seat and the pad on the front of the shins; straighten
     the knees to nearly straight, squeeze, lower under control. */
  MOTION['other-leg-extension'] = (t, b) => {
    const J = {}, seatTop = 0.5;
    const fr = torso(J, b, v(0, seatTop + 0.1, 0), sag(-8), sag(82), { head: -4 });
    const e = lerp(4, 70, smooth(t)) * D;                       // shin angle forward of straight down
    for (const S of ['L', 'R']) {
      const s = sideOf(S), hip = J['hip' + S];
      const knee = add(hip, v(b.th * 0.99, -0.02, 0));
      const ankle = add(knee, v(Math.sin(e) * b.sh * 0.98, -Math.cos(e) * b.sh * 0.98, 0));
      J['knee' + S] = add(knee, v(0.02, 0.1, 0)); J['ankle' + S] = ankle;
      J['toe' + S] = add(ankle, v(Math.cos(e) * b.foot, Math.sin(e) * b.foot, 0));
      armTo(J, S, add(hip, v(0.02, -0.04, -s * 0.24)), v(-0.5, 0, -s));
    }
    const roll = add(mix(J.ankleL, J.ankleR, 0.5), v(0.07 * Math.cos(e), 0.07 * Math.sin(e) - 0.02, 0));
    J.props = { flatFloorPlatform: true, pairDumbbells: { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0), hidden: true } };
    void fr;
    return equip(J, [BX(v(0.06, seatTop - 0.04, 0), v(0.24, 0.04, 0.17)), BX(v(-b.back - 0.08, seatTop + 0.32, 0), v(0.04, 0.3, 0.17), -8)],
      [RD(v(roll.x, roll.y, -0.2), v(roll.x, roll.y, 0.2), 0.045, 'pad'), RD(v(0.06, 0, 0), v(0.06, seatTop - 0.08, 0), 0.04)]);
  };
  /* Seated leg curl: legs out straight on the lower pad, thigh pad holding the legs down; curl the heels down and
     back under the seat, then return without locking the knees. */
  MOTION['other-leg-curl'] = (t, b) => {
    const J = {}, seatTop = 0.5;
    torso(J, b, v(0, seatTop + 0.1, 0), sag(-10), sag(80), { head: -4 });
    const e = lerp(72, -18, smooth(t)) * D;
    for (const S of ['L', 'R']) {
      const s = sideOf(S), hip = J['hip' + S];
      const knee = add(hip, v(b.th * 0.99, -0.02, 0));
      const ankle = add(knee, v(Math.sin(e) * b.sh * 0.98, -Math.cos(e) * b.sh * 0.98, 0));
      J['knee' + S] = add(knee, v(0.02, 0.1, 0)); J['ankle' + S] = ankle;
      J['toe' + S] = add(ankle, v(Math.cos(e) * b.foot, Math.sin(e) * b.foot, 0));
      armTo(J, S, add(hip, v(0.02, -0.04, -s * 0.24)), v(-0.5, 0, -s));
    }
    const roll = add(mix(J.ankleL, J.ankleR, 0.5), v(-0.06 * Math.cos(e), -0.06 * Math.sin(e) - 0.02, 0));
    J.props = { flatFloorPlatform: true, pairDumbbells: { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0), hidden: true } };
    return equip(J, [BX(v(0.06, seatTop - 0.04, 0), v(0.24, 0.04, 0.17)), BX(v(-b.back - 0.08, seatTop + 0.32, 0), v(0.04, 0.3, 0.17), -10),
      BX(add(mix(J.hipL, J.kneeL, 0.6), v(0, 0.13, 0.11)), v(0.06, 0.03, 0.2))],
    [RD(v(roll.x, roll.y, -0.2), v(roll.x, roll.y, 0.2), 0.045, 'pad'), RD(v(0.06, 0, 0), v(0.06, seatTop - 0.08, 0), 0.04)]);
  };
  /* 45-degree back extension: hips on the pad, heels under the roller, body straight; lower the torso by hinging at
     the hips, then rise until the body is in one line again (no further). Arms crossed on the chest. */
  MOTION['other-back-extension'] = (t, b) => {
    const J = {}, la = 45 * D;
    const legDir = v(Math.cos(la), Math.sin(la), 0), legL = (b.th + b.sh) * REACH;
    const A = v(-0.6, 0.15, 0), P = add(A, mul(legDir, legL));
    const phi = lerp(45, -32, smooth(t)) * D;                   // torso direction: in line with the legs -> folded down
    const up = v(Math.cos(phi), Math.sin(phi), 0), fwd = v(Math.sin(phi), -Math.cos(phi), 0);
    const fr = torso(J, b, P, up, fwd, { head: 4 });
    for (const S of ['L', 'R']) {
      const s = sideOf(S);
      J['ankle' + S] = v(A.x, A.y, -s * 0.1);
      J['knee' + S] = add(mix(J['hip' + S], J['ankle' + S], 0.5), mul(v(Math.sin(la), -Math.cos(la), 0), 0.12));
      J['toe' + S] = add(J['ankle' + S], v(0.05, -0.12, 0));
      armTo(J, S, add(J.chest, mul(fwd, b.chest + 0.05), mul(fr.left, -s * 0.1), mul(up, 0.08)), add(mul(fr.left, s), mul(fwd, 0.4)));
    }
    J.props = { flatFloorPlatform: true };
    return equip(J, [BX(add(P, mul(legDir, -0.12), mul(v(Math.sin(la), -Math.cos(la), 0), 0.14)), v(0.18, 0.04, 0.17), 45), BX(v(-0.66, 0.04, 0), v(0.2, 0.03, 0.2), 0, 'iron')],
      [RD(v(-0.58, 0.24, -0.18), v(-0.58, 0.24, 0.18), 0.04, 'pad'), RD(v(-0.62, 0, 0), add(P, mul(legDir, -0.2), v(0, -0.2, 0)), 0.035)]);
  };
  /* Trap-bar deadlift: stand inside the hexagonal bar, neutral handles at the sides; hips lower and torso more upright
     than a straight-bar deadlift, push the floor away to stand tall. */
  MOTION['other-trap-bar-dl'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 2, knee: 20, trunk: 2 }], [1, { shin: 20, knee: 88, trunk: 40 }]], t);
    stand(J, b, { stance: 0.15, toeOut: 8, ...k, head: lerp(-2, -12, t) });
    const shX = (J.shoulderL.x + J.shoulderR.x) / 2, shY = (J.shoulderL.y + J.shoulderR.y) / 2;
    const y = Math.max(0.2, shY - armReach(b) * 0.98), hx = shX + 0.02;
    for (const S of ['L', 'R']) armTo(J, S, v(hx, y, -sideOf(S) * 0.28), v(-1, 0, -sideOf(S) * 0.2));
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0), hidden: true };
    const hex = [[0.34, 0.2], [0.02, 0.38], [-0.3, 0.2], [-0.3, -0.2], [0.02, -0.38], [0.34, -0.2]].map(([x, z]) => v(hx + x - 0.02, y, z));
    const rods = hex.map((p, i) => RD(p, hex[(i + 1) % 6], 0.016, 'steel'));
    for (const s of [-1, 1]) {
      rods.push(RD(v(hx - 0.07, y, s * 0.28), v(hx + 0.07, y, s * 0.28), 0.017, 'steel'));
      rods.push(RD(v(hx, y, s * 0.28), v(hx, y, s * 0.38), 0.016, 'steel'));
      rods.push(RD(v(hx + 0.02, y, s * 0.38), v(hx + 0.02, y, s * 0.72), 0.022, 'steel'));
      rods.push(RD(v(hx + 0.02, y, s * 0.55), v(hx + 0.02, y, s * 0.6), 0.2));
    }
    return equip(J, [], rods);
  };

  /* ==== Step 7, batch 5 (10 December): the last exercises ==== */

  const isPt = (o) => o && typeof o.x === 'number' && typeof o.y === 'number' && typeof o.z === 'number';
  // Move a whole pose (joints and props that sit somewhere; not directions or sizes) by d
  function shiftAll(J, d) {
    const walk = (o) => {
      for (const k of Object.keys(o)) {
        if (k === 'axis' || k === 'h') continue;
        if (isPt(o[k])) o[k] = add(o[k], d);
        else if (o[k] && typeof o[k] === 'object') walk(o[k]);
      }
    };
    walk(J);
    return J;
  }
  // Blend two poses joint by joint (props from the nearer one)
  function blendPose(A, B, u) {
    const J = {};
    for (const k of Object.keys(A)) J[k] = isPt(A[k]) && isPt(B[k]) ? mix(A[k], B[k], u) : (u < 0.5 ? A[k] : B[k]);
    J.props = u < 0.5 ? A.props : B.props;
    return J;
  }
  // Phase t through a list of [t, poseBuilder] keys, blending neighbours
  function phases(t, keys) {
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, f0] = keys[i], [t1, f1] = keys[i + 1];
      if (t <= t1) return blendPose(f0(), f1(), smooth((t - t0) / Math.max(t1 - t0, 1e-6)));
    }
    return keys[keys.length - 1][1]();
  }
  // armTo, but never past 97% of the arm's reach (joint rule)
  function armToR(J, b, S, target, pole) {
    const sh = J['shoulder' + S], d = sub(target, sh), L = len(d), max = armReach(b) * 0.97;
    armTo(J, S, L > max ? add(sh, mul(d, max / L)) : target, pole);
  }
  const frameOf = (J) => {
    const up = norm(sub(J.neck, J.pelvis)), left = norm(sub(J.hipL, J.hipR));
    return { up, left, fwd: norm(cross(left, up)) };
  };

  /* ---- Same movement, same or different equipment: each exercise gets its own entry ---- */
  MOTION['db-flat-bench'] = (t, b) => MOTION['db-bench-press'](t, b);
  MOTION['db-flat-fly'] = (t, b) => MOTION['db-chest-fly'](t, b);
  MOTION['db-shrug'] = (t, b) => MOTION['shrug-upright'](t, b);
  MOTION['db-calf-raise'] = (t, b) => MOTION['calf-raise'](t, b);
  MOTION['db-overhead-tricep'] = (t, b) => MOTION['tricep-overhead'](t, b);
  MOTION['bb-hip-thrust'] = (t, b) => MOTION['hip-thrust'](t, b);
  MOTION['bb-ab-rollout'] = (t, b) => MOTION['plank-rollout'](t, b);
  /* Zottman curl: curl up palms up, turn the palms down at the top and lower slowly. The rep player cannot yet tell
     the way up from the way down, so this shows the curl (underhand). */
  MOTION['db-zottman-curl'] = (t, b) => MOTION['db-bicep-curl'](t, b);
  /* Dumbbell hip thrust: one dumbbell held across the hip crease. */
  MOTION['db-hip-thrust'] = (t, b) => {
    const J = MOTION['hip-thrust'](t, b);
    const c = J.props.barbell.center;
    delete J.props.barbell;
    for (const S of ['L', 'R']) J['wrist' + S] = add(c, v(0, 0.02, -sideOf(S) * 0.09));
    J.props.gobletDumbbell = { top: add(c, v(0, 0, -0.13)), bottom: add(c, v(0, 0, 0.13)) };
    return J;
  };
  /* Barbell calf raise: bar on the upper back, rise onto the balls of the feet. */
  MOTION['bb-calf-raise'] = (t, b) => {
    const J = MOTION['calf-raise'](t, b);
    delete J.props.pairDumbbells;
    barOnBack(J, b, frameOf(J));
    return J;
  };
  MOTION['kb-floor-press'] = (t, b) => { const J = MOTION['floor-press'](t, b); delete J.props.pairDumbbells; J.props.kettlebells = {}; return J; };

  /* ---- Kettlebells ---- */
  MOTION['kb-double-press'] = (t, b) => { const J = MOTION['overhead-press'](t, b); delete J.props.pairDumbbells; J.props.kettlebells = {}; return J; };
  MOTION['kb-thruster'] = (t, b) => { const J = MOTION['db-thruster'](t, b); delete J.props.pairDumbbells; J.props.kettlebells = {}; return J; };
  MOTION['kb-renegade-row'] = (t, b) => { const J = MOTION['db-renegade-row'](t, b); delete J.props.pairDumbbells; J.props.kettlebells = {}; return J; };
  MOTION['kb-bottoms-up-press'] = (t, b) => { const J = MOTION['kb-clean-press'](t, b); J.props.kettlebell.bottomsUp = true; return J; };
  MOTION['kb-overhead-tricep'] = (t, b) => {
    const J = MOTION['tricep-overhead'](t, b);
    const c = mix(J.wristL, J.wristR, 0.5);
    delete J.props.gobletDumbbell;
    for (const S of ['L', 'R']) J['wrist' + S] = add(c, v(0, 0, -sideOf(S) * 0.045));
    J.props.kettlebell = { pos: c };
    return J;
  };
  /* Double front-rack squat: a bell on the back of each forearm at the chest, elbows in, squat to parallel. */
  MOTION['kb-front-rack-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 18, trunk: 3 }], [1, { shin: 34, knee: 116, trunk: 20 }]], t);
    const fr = stand(J, b, { stance: 0.2, toeOut: 15, ...k, head: -4 });
    const c = add(J.neck, mul(fr.fwd, b.chest + 0.07), mul(fr.up, -0.13));
    for (const S of ['L', 'R']) armTo(J, S, add(c, mul(fr.left, sideOf(S) * 0.09)), add(mul(fr.up, -1), mul(fr.left, sideOf(S) * 0.3)));
    J.props.kettlebells = {};
    return J;
  };
  /* Cossack squat: very wide stance; sit deep over one leg while the other stays long with the toes up, chest up,
     bell held at the chest. */
  MOTION['kb-cossack-squat'] = (t, b) => {
    const J = {};
    const P = v(lerp(0, -0.12, t), lerp(0.9, 0.46, smooth(t)), lerp(0, -0.3, smooth(t)));
    const trunk = lerp(6, 32, t);
    const fr = torso(J, b, P, sag(trunk), sag(trunk + 90), { head: -6 });
    J.hipL = add(P, v(0, 0, -b.hipW)); J.hipR = add(P, v(0, 0, b.hipW));
    const aL = v(0, b.ankleH, -0.45), aR = v(0, b.ankleH, 0.45);
    J.ankleL = aL; J.toeL = add(aL, v(b.foot * 0.9, -0.05, -0.06));
    J.kneeL = add(mix(J.hipL, aL, 0.5), v(0.12, 0, -0.06));
    J.ankleR = aR; J.toeR = mix(add(aR, v(b.foot, -0.05, 0.05)), add(aR, v(0.04, 0.14, 0.02)), smooth(t));
    J.kneeR = add(mix(J.hipR, aR, 0.5), v(0.12, 0.04 * t, 0));
    const cup = gobletHold(J, b, fr, 0.04);
    for (const S of ['L', 'R']) J['wrist' + S] = add(cup, mul(fr.left, sideOf(S) * 0.045));
    J.props = { flatFloorPlatform: true, kettlebell: { pos: add(cup, v(0, -0.12, 0)) } };
    return J;
  };
  /* Kettlebell snatch: hike the bell back, drive the hips, let it float up close to the body and punch through to
     lockout overhead so the bell lands softly on the back of the forearm. */
  MOTION['kb-snatch'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 8, knee: 32, trunk: 58 }], [0.5, { shin: 1, knee: 18, trunk: -2 }], [1, { shin: 1, knee: 18, trunk: 0 }]], t);
    const fr = stand(J, b, { stance: 0.2, toeOut: 12, ...k, head: lerp(-25, 0, t) });
    const sh = J.shoulderR, ang = lerp(-12, 178, smooth(t)) * D;
    const hand = add(sh, v(Math.sin(ang) * armReach(b) * 0.98 * (t > 0.3 && t < 0.85 ? 0.82 : 1), -Math.cos(ang) * armReach(b) * 0.98, -0.02));
    armTo(J, 'R', hand, add(mul(fr.left, -1), v(0, -0.6, 0)));
    arm(J, b, 'L', fr, { abd: 24, flex: lerp(-10, 20, t), elbow: 26 });
    J.props.kettlebell = { pos: hand };
    return J;
  };
  /* Kettlebell halo: bell held upside down by the horns at chest height, circled slowly around the head, close to it,
     ribs down and hips still. */
  MOTION['kb-halo'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.14, toeOut: 6, shin: 1, knee: 18, trunk: 0, head: -2 });
    const th = lerp(0, 2 * Math.PI, t), r = 0.2;
    const c = add(J.neck, v(0.02, 0.06, 0), v(Math.cos(th) * r, 0, Math.sin(th) * r));
    const tan = v(-Math.sin(th), 0, Math.cos(th));
    for (const S of ['L', 'R']) armTo(J, S, add(c, mul(tan, sideOf(S) * 0.045)), add(mul(fr.fwd, -0.3), v(0, -1, 0), mul(fr.left, sideOf(S) * 0.6)));
    J.props.kettlebell = { pos: c, bottomsUp: true };
    return J;
  };
  /* Windmill: bell locked out overhead, feet turned away from it; push the hips out toward the bell side and hinge
     down until the free hand reaches the front foot, eyes on the bell, arm vertical the whole time. */
  MOTION['kb-windmill'] = (t, b) => {
    const J = {};
    stand(J, b, { stance: 0.24, toeOut: 20, shin: 2, knee: 20, trunk: 0, head: 0 });
    const a = lerp(0, 55, smooth(t)) * D;
    const P = add(J.pelvis, v(0, -0.03 * t, 0.07 * t));
    const up = norm(v(Math.sin(a) * 0.3, Math.cos(a), -Math.sin(a)));
    const fr = torso(J, b, P, up, v(1, 0, 0), { head: lerp(0, -30, t) });
    J.hipL = add(P, v(0, 0, -b.hipW)); J.hipR = add(P, v(0, 0, b.hipW));
    armTo(J, 'R', add(J.shoulderR, v(0, armReach(b) * 0.97, 0)), add(mul(fr.left, -1), v(0, -0.3, 0)));
    armToR(J, b, 'L', add(mix(J.hipL, J.ankleL, lerp(0.3, 0.92, smooth(t))), v(0.07, 0, -0.04)), add(mul(fr.left, 1), v(0, 0.3, 0)));
    J.props.kettlebell = { pos: J.wristR };
    return J;
  };
  /* Turkish get-up (first half): from lying with the bell pressed up, roll to the elbow, then to the hand, then lift
     the hips into a high bridge, eyes on the bell and its arm vertical throughout. */
  MOTION['kb-turkish-getup'] = (t, b) => {
    const J = {};
    const k = at([[0, { a: 0, px: 0, py: b.back * 0.9, hx: -0.05, hy: 0.05, hz: -0.5 }], [0.35, { a: 32, px: 0, py: b.back * 0.9, hx: -0.28, hy: 0.04, hz: -0.42 }],
      [0.65, { a: 52, px: 0.02, py: 0.12, hx: -0.4, hy: 0.03, hz: -0.42 }], [1, { a: 40, px: 0.08, py: 0.42, hx: -0.42, hy: 0.03, hz: -0.42 }]], t);
    const a = k.a * D, up = v(-Math.cos(a), Math.sin(a), 0), fwd = v(Math.sin(a), Math.cos(a), 0);
    const fr = torso(J, b, v(k.px, k.py, 0), up, fwd, { head: lerp(-6, 10, t) });
    J.ankleR = v(0.44, b.ankleH, 0.12); J.toeR = add(J.ankleR, v(b.foot, -0.05, 0));
    J.kneeR = add(mix(J.hipR, J.ankleR, 0.5), v(0.04, 0.14, 0));
    J.ankleL = v(0.78, 0.09, -0.3); J.toeL = add(J.ankleL, v(0.03, 0.13, -0.02));
    J.kneeL = add(mix(J.hipL, J.ankleL, 0.5), v(0, 0.12, 0));
    armTo(J, 'R', add(J.shoulderR, v(0, armReach(b) * 0.97, 0)), add(mul(fr.left, -1), v(0, -0.3, 0)));
    armToR(J, b, 'L', v(k.hx, k.hy, k.hz), v(0.2, 0.4, -1));
    J.props = { flatExerciseMat: true, kettlebell: { pos: J.wristR } };
    return J;
  };

  /* ---- Barbell ---- */
  /* Zercher squat: bar held in the crooks of the elbows against the body, hands together, torso upright; squat to
     parallel. */
  MOTION['bb-zercher-squat'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 18, trunk: 4 }], [1, { shin: 32, knee: 112, trunk: 22 }]], t);
    const fr = stand(J, b, { stance: 0.2, toeOut: 15, ...k, head: -4 });
    for (const S of ['L', 'R']) {
      const s = sideOf(S), sh = J['shoulder' + S];
      const E = add(sh, mul(norm(add(mul(fr.fwd, 0.5), mul(fr.up, -0.86))), b.ua));
      J['elbow' + S] = E;
      J['wrist' + S] = add(E, mul(norm(add(mul(fr.up, 0.88), mul(fr.fwd, 0.05), mul(fr.left, -s * 0.45))), b.fa));
    }
    const c = add(mix(J.elbowL, J.elbowR, 0.5), mul(fr.fwd, 0.03), mul(fr.up, 0.04));
    const rods = [RD(add(c, v(0, 0, -0.85)), add(c, v(0, 0, 0.85)), 0.014, 'steel')];
    for (const s of [-1, 1]) rods.push(RD(add(c, v(0, 0, s * 0.62)), add(c, v(0, 0, s * 0.67)), 0.2));
    return equip(J, [], rods);
  };
  /* Landmine (T-bar) row: straddle the bar, one end anchored on the floor behind; hinge with a flat back, both hands
     on a V-handle under the plate end; row to the chest, elbows back. */
  MOTION['bb-landmine-row'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.2, toeOut: 12, shin: 10, knee: 36, trunk: 56, head: -22 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const hangP = add(shC, v(0.03, -armReach(b) * 0.97, 0)), rowP = add(shC, mul(fr.up, -0.25), mul(fr.fwd, b.chest + 0.05));
    const hand = mix(hangP, rowP, t);
    for (const S of ['L', 'R']) armTo(J, S, add(hand, mul(fr.left, sideOf(S) * 0.05)), add(mul(fr.fwd, -1), mul(fr.left, sideOf(S) * 0.3)));
    const pivot = v(-1.25, 0.04, 0), end = add(hand, mul(norm(sub(hand, pivot)), 0.22));
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0), hidden: true };
    return equip(J, [], [RD(pivot, end, 0.022, 'steel'), RD(add(end, mul(norm(sub(hand, pivot)), -0.05)), add(end, mul(norm(sub(hand, pivot)), -0.01)), 0.14)]);
  };
  /* Power clean: from the floor as in a deadlift, push the bar past the knees, extend explosively onto the toes with
     a shrug, then pull under and catch it on the front of the shoulders in a quarter squat, elbows high. */
  MOTION['bb-power-clean'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 22, knee: 92, trunk: 66, rack: 0, toes: 0 }], [0.35, { shin: 6, knee: 34, trunk: 45, rack: 0, toes: 0 }],
      [0.6, { shin: 0, knee: 18, trunk: -4, rack: 0, toes: 1 }], [1, { shin: 14, knee: 56, trunk: 10, rack: 1, toes: 0 }]], t);
    const fr = stand(J, b, { stance: 0.15, toeOut: 10, shin: k.shin, knee: k.knee, trunk: k.trunk, head: -6 });
    const shC = mix(J.shoulderL, J.shoulderR, 0.5);
    const hangBar = v(Math.max(0.09, shC.x + 0.04), Math.max(0.225, shC.y - armReach(b) * 0.98), 0);
    const rackBar = add(shC, mul(fr.fwd, 0.1), mul(fr.up, 0.05));
    const bar = mix(hangBar, rackBar, k.rack);
    for (const S of ['L', 'R']) armToR(J, b, S, add(bar, mul(fr.left, sideOf(S) * (b.shW + 0.05))), add(mul(fr.fwd, k.rack - (1 - k.rack)), mul(fr.up, 0.35 * k.rack), mul(fr.left, sideOf(S) * 0.2)));
    if (k.toes > 0.01) {
      const dy = 0.06 * k.toes;
      for (const key of Object.keys(J)) if (isPt(J[key]) && !key.startsWith('toe')) J[key] = add(J[key], v(0, dy, 0));
      J.shrug = 12 * k.toes;
    }
    J.props.barbell = { center: mix(J.wristL, J.wristR, 0.5), halfWidth: 0.8 };
    return J;
  };

  /* ---- Bodyweight skills ---- */
  /* Wall handstand push-up: hands a little wider than the shoulders near a wall, heels resting on it; lower the top
     of the head to the floor under control, then press back to straight arms. */
  MOTION['bw-handstand-pushup'] = (t, b) => {
    const J = {};
    const shY = lerp(0.035 + (b.ua + b.fa) * REACH, b.fa + 0.1, smooth(t));
    const shC = v(-0.02, shY, 0), up = v(0, -1, 0);
    const P = add(shC, mul(up, -shoulderLine(b)));
    torso(J, b, P, up, v(-1, 0, 0), { head: -6 });
    for (const S of ['L', 'R']) {
      const s = sideOf(S);
      armTo(J, S, v(-0.06, 0.03, -s * (b.shW + 0.08)), v(0.4, 0.3, -s * 0.8));
      J['ankle' + S] = add(J['hip' + S], v(0.18, (b.th + b.sh) * 0.96, 0));
      J['knee' + S] = add(mix(J['hip' + S], J['ankle' + S], 0.5), v(-0.12, 0, 0));
      J['toe' + S] = add(J['ankle' + S], v(-0.04, 0.12, 0));
    }
    J.props = { flatExerciseMat: true };
    // Stall-bar frame instead of a solid wall so the camera can see the body: heels rest on the top rung
    const hy = J.ankleL.y, wx = J.ankleL.x + 0.05;
    return equip(J, [], [RD(v(wx, 0, -0.5), v(wx, hy + 0.15, -0.5), 0.03), RD(v(wx, 0, 0.5), v(wx, hy + 0.15, 0.5), 0.03),
      RD(v(wx, hy, -0.5), v(wx, hy, 0.5), 0.02, 'steel'), RD(v(wx, hy * 0.5, -0.5), v(wx, hy * 0.5, 0.5), 0.02, 'steel')]);
  };
  /* Bar muscle-up: from a hang, pull hard to the lower chest, lean the chest over the bar as the wrists turn over, then
     press out to straight arms on top. */
  MOTION['bw-muscle-up'] = (t, b) => {
    if (t <= 0.5) return MOTION['bw-pullup'](t / 0.5, b);
    const J0 = MOTION['bw-pullup'](0, b), barY = J0.wristL.y, u = smooth((t - 0.5) / 0.5);
    const J = {};
    const shY = lerp(barY - 0.17, barY + (b.ua + b.fa) * REACH * 0.96 - 0.02, u);
    const lean = lerp(-12, 12, u) - 10 * Math.sin(Math.PI * u);
    const up = sag(lean), shC = v(lerp(0, 0.06, u), shY, 0);
    const P = sub(shC, mul(up, shoulderLine(b)));
    const fr = torso(J, b, P, up, sag(lean + 90), { head: -4 });
    for (const S of ['L', 'R']) {
      const s = sideOf(S);
      armTo(J, S, v(0.05, barY, -s * b.shW * 1.2), add(mul(fr.fwd, -1), v(0, lerp(-0.3, 0.6, u), 0), mul(fr.left, s * 0.3)));
      const thigh = sag(180 - 12 - lean), hip = J['hip' + S], kneeP = add(hip, mul(thigh, b.th));
      legTo(J, b, S, add(kneeP, mul(sag(180 + 40 - 12 - lean), b.sh)), v(1, 0, 0), v(0.4, -1, 0));
    }
    J.props = { pullUpBar: true };
    return J;
  };
  /* Sissy squat: up on the toes, knees travel forward and down while hips, torso and head stay in one straight line
     leaning back; one hand can hold a support. */
  MOTION['bw-sissy-squat'] = (t, b) => {
    const J = {};
    const sl = lerp(6, 62, smooth(t)) * D, lean = lerp(4, 44, smooth(t)) * D;
    let fr = null;
    for (const S of ['L', 'R']) {
      const s = sideOf(S), ankle = v(0, 0.13, -s * 0.11);
      J['ankle' + S] = ankle; J['toe' + S] = add(ankle, v(b.foot * 0.85, -0.1, 0));
      const knee = add(ankle, v(Math.sin(sl) * b.sh, Math.cos(sl) * b.sh, 0));
      J['knee' + S] = add(knee, v(0.12, 0, 0));
      if (S === 'L') {
        const dir = v(-Math.sin(lean), Math.cos(lean), 0), hip = add(knee, mul(dir, b.th));
        fr = torso(J, b, v(hip.x, hip.y, 0), dir, v(Math.cos(lean), Math.sin(lean), 0), { head: -8 });
      }
    }
    armTo(J, 'R', v(0.25, 1.0, 0.4), v(-0.3, -1, 0.3));
    arm(J, b, 'L', fr, { flex: 80, abd: 6, elbow: 22 });
    J.props = { flatFloorPlatform: true };
    return equip(J, [], [RD(v(0.3, 0, 0.45), v(0.3, 1.3, 0.45), 0.025)]);
  };
  /* Nordic curl: kneeling tall with the heels held down; lower the body forward as slowly as possible in one straight
     line from knees to head, catch with the hands at the bottom, push back up. */
  MOTION['bw-nordic-curl'] = (t, b) => {
    const J = {};
    const a = lerp(8, 72, smooth(t)) * D;
    for (const S of ['L', 'R']) {
      const s = sideOf(S);
      J['ankle' + S] = v(-b.sh + 0.02, 0.1, -s * b.hipW);
      J['toe' + S] = add(J['ankle' + S], v(-0.04, -0.06, 0));
      J['knee' + S] = v(0.12, 0.03, -s * b.hipW);
    }
    const dir = v(Math.sin(a), Math.cos(a), 0), hip = add(v(0, 0.07, 0), mul(dir, b.th));
    const fr = torso(J, b, hip, dir, v(Math.cos(a), -Math.sin(a), 0), { head: -6 });
    const catchU = smooth(Math.max(0, (t - 0.65) / 0.35));
    for (const S of ['L', 'R']) {
      const s = sideOf(S);
      const chestHold = add(J.chest, mul(fr.fwd, b.chest + 0.05), mul(fr.left, -s * 0.08));
      const floor = v(J['shoulder' + S].x + 0.12, 0.03, J['shoulder' + S].z);
      armTo(J, S, mix(chestHold, floor, catchU), add(mul(fr.left, s), mul(fr.up, -0.4)));
    }
    J.props = { flatExerciseMat: true };
    return equip(J, [], [RD(v(-b.sh - 0.02, 0.19, -0.2), v(-b.sh - 0.02, 0.19, 0.2), 0.045, 'pad')]);
  };
  /* Single-leg stair calf raise: ball of one foot on the edge of a step, heel hanging; let the heel sink below the step,
     then rise as high as possible. Other foot tucked behind, fingertips on a rail. */
  MOTION['bw-calf-raise'] = (t, b) => {
    const J = {};
    stand(J, b, { stance: 0.11, toeOut: 4, shin: 0, knee: 18, trunk: 1, head: -4 });
    const stepTop = 0.2, h = lerp(-16, 34, smooth(t)) * D;
    const toe = v(0.1, stepTop + 0.03, 0.11);
    const ankle = sub(toe, v(Math.cos(h) * b.foot, -Math.sin(h) * b.foot, 0));
    const d = sub(ankle, J.ankleR);
    shiftAll(J, d);
    J.toeR = toe;
    J.ankleL = add(J.ankleR, v(-0.16, 0.2, -0.08)); J.toeL = add(J.ankleL, v(0.06, -0.12, 0));
    J.kneeL = add(mix(J.hipL, J.ankleL, 0.5), v(0.14, 0, 0));
    armTo(J, 'L', v(J.shoulderL.x + 0.15, J.shoulderL.y - 0.3, -0.5), v(-0.3, -1, -0.3));
    hangArms(J, b, 0.07, 0.02);
    armTo(J, 'L', v(J.shoulderL.x + 0.15, J.shoulderL.y - 0.32, -0.5), v(-0.3, -1, -0.3));
    J.props = { flatFloorPlatform: true };
    return equip(J, [BX(v(toe.x + 0.17, stepTop / 2, 0), v(0.2, stepTop / 2, 0.4), 0, 'iron')], [RD(v(0.3, 0, -0.55), v(0.3, 1.15, -0.55), 0.022)]);
  };
  /* Burpee: squat and plant the hands, jump the feet back to a plank, lower the chest to the floor, push up, jump the
     feet back in, then jump up with the arms overhead. */
  MOTION['bw-burpee'] = (t, b) => {
    const squatDown = () => { const J = MOTION['bw-squat'](1, b); for (const S of ['L', 'R']) armToR(J, b, S, v(0.35, 0.03, -sideOf(S) * 0.2), v(0.3, 0.5, -sideOf(S))); return J; };
    const stand0 = () => MOTION['bw-squat'](0, b);
    const plank = (u) => () => { const J = MOTION['bw-pushup'](u, b); const hx = J.wristL.x; return shiftAll(J, v(0.35 - hx, 0, 0)); };
    const jump = () => {
      const J = {};
      const fr = stand(J, b, { stance: 0.14, toeOut: 6, shin: 0, knee: 18, trunk: 0, head: 0 });
      for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: 168, abd: 12, elbow: 22 });
      shiftAll(J, v(0, 0.18, 0));
      for (const S of ['L', 'R']) J['toe' + S] = add(J['ankle' + S], v(0.08, -0.12, 0));
      return J;
    };
    return phases(t, [[0, stand0], [0.15, squatDown], [0.3, plank(0)], [0.45, plank(1)], [0.6, plank(0)], [0.75, squatDown], [1, jump]]);
  };
  /* Ring dips: support on two gymnastic rings at the sides, rings turned out slightly at the top; lower until the
     upper arms are level, keeping the rings close to the body, press up. */
  MOTION['other-ring-dips'] = (t, b) => {
    const J = MOTION['other-dips'](t, b);
    delete J.props.dipBars;
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0), hidden: true };
    const rods = [];
    for (const S of ['L', 'R']) {
      const w = J['wrist' + S];
      rods.push(RD(add(w, v(0, 0.06, 0)), v(w.x, 2.6, w.z), 0.008, 'band'));
      rods.push(RD(add(w, v(-0.08, 0, 0)), add(w, v(0.08, 0, 0)), 0.02, 'iron'));
    }
    return equip(J, [], rods);
  };
  /* Wall ball: medicine ball at the chest, front squat to parallel, then drive up and throw it to a target high on
     the wall in front, arms following through. */
  MOTION['other-wall-ball'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 3, knee: 18, trunk: 3, toss: 0 }], [0.45, { shin: 32, knee: 112, trunk: 22, toss: 0 }], [0.75, { shin: 6, knee: 22, trunk: 2, toss: 0.4 }], [1, { shin: 2, knee: 18, trunk: 0, toss: 1 }]], t);
    const fr = stand(J, b, { stance: 0.2, toeOut: 14, shin: k.shin, knee: k.knee, trunk: k.trunk, head: lerp(-4, 12, k.toss) });
    const chest = add(J.neck, mul(fr.fwd, b.chest + 0.14), mul(fr.up, -0.12));
    const high = add(mix(J.shoulderL, J.shoulderR, 0.5), mul(fr.up, armReach(b) * 0.8), mul(fr.fwd, 0.25));
    const ball = mix(chest, high, k.toss);
    for (const S of ['L', 'R']) armTo(J, S, add(ball, v(0, 0, -sideOf(S) * 0.13)), add(mul(fr.left, sideOf(S)), v(0, -0.6, 0)));
    J.props.medBall = { center: ball };
    // Target on a post to the side (a solid wall in front would hide the body from the camera)
    return equip(J, [BX(v(1.1, 2.9, 0), v(0.02, 0.14, 0.14), 0, 'band')], [RD(v(1.1, 0, 0.6), v(1.1, 3.05, 0.6), 0.035), RD(v(1.1, 2.9, 0.6), v(1.1, 2.9, 0.14), 0.025)]);
  };
  /* Battle ropes: athletic half squat, chest up, one rope end in each hand; alternate the hands up and down quickly
     so waves travel along the ropes to the anchor. */
  MOTION['other-battle-ropes'] = (t, b) => {
    const J = {};
    const fr = stand(J, b, { stance: 0.22, toeOut: 12, shin: 18, knee: 60, trunk: 22, head: -6 });
    const ph = t * 4 * Math.PI, anchor = 2.7;
    const rods = [];
    for (const S of ['L', 'R']) {
      const s = sideOf(S), sh = J['shoulder' + S];
      const hand = add(sh, mul(fr.fwd, 0.3), v(0.1, -0.45 + 0.17 * Math.sin(ph + (s > 0 ? 0 : Math.PI)), -s * 0.04));
      armToR(J, b, S, hand, add(mul(fr.left, s * 0.5), v(-0.5, -1, 0)));
      const hd = J['wrist' + S];
      let prev = hd;
      for (let i = 1; i <= 12; i++) {
        const u = i / 12, x = lerp(hd.x, anchor, u);
        const y = lerp(hd.y, 0.12, u) + 0.16 * (1 - u) * Math.sin(ph + (s > 0 ? 0 : Math.PI) - u * 9);
        const p = v(x, Math.max(0.03, y), lerp(hd.z, -s * 0.25, u));
        rods.push(RD(prev, p, 0.018));
        prev = p;
      }
    }
    J.props.pairDumbbells = { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(1, 0, 0), hidden: true };
    return equip(J, [BX(v(anchor + 0.05, 0.12, 0), v(0.06, 0.12, 0.35), 0, 'iron')], rods);
  };
  /* Box jump: swing the arms back and load the hips, jump up onto the box, land softly in a half squat with both feet
     on top, then step down. */
  MOTION['other-box-jump'] = (t, b) => {
    const J = {};
    const k = at([[0, { shin: 2, knee: 18, trunk: 2, dx: 0, dy: 0, arm: 6 }], [0.35, { shin: 22, knee: 74, trunk: 36, dx: 0, dy: 0, arm: -40 }],
      [0.65, { shin: 10, knee: 64, trunk: 16, dx: 0.3, dy: 0.48, arm: 120 }], [1, { shin: 22, knee: 82, trunk: 30, dx: 0.56, dy: 0.5, arm: 60 }]], t);
    const fr = stand(J, b, { stance: 0.15, toeOut: 8, shin: k.shin, knee: k.knee, trunk: k.trunk, head: -6 });
    for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: k.arm, abd: 6, elbow: 24 });
    shiftAll(J, v(k.dx, k.dy, 0));
    if (t > 0.45 && t < 0.85) for (const S of ['L', 'R']) J['toe' + S] = add(J['ankle' + S], v(0.1, -0.11, 0));
    return equip(J, [BX(v(0.62, 0.25, 0), v(0.25, 0.25, 0.32), 0, 'iron')]);
  };
  /* Ab wheel rollout: kneeling, hands on the wheel handles under the shoulders; roll out as far as you can keep the
     back flat and abs braced, then pull back with the abs. */
  MOTION['other-ab-wheel'] = (t, b) => {
    const J = {};
    const thighLean = lerp(18, 60, t);
    const hip = kneel(J, b, thighLean);
    const bar = v(lerp(0.5, 1.15, t), 0.1, 0);
    const reach = armReach(b) * 0.98, Lt = shoulderLine(b);
    let lo = -40, hi = 85, phi = 30;
    for (let i = 0; i < 40; i++) {
      phi = (lo + hi) / 2;
      const sh = add(hip, mul(v(Math.cos(phi * D), Math.sin(phi * D), 0), Lt));
      if (len(sub(sh, bar)) > reach) hi = phi; else lo = phi;
    }
    const dir = v(Math.cos(phi * D), Math.sin(phi * D), 0);
    torso(J, b, v(hip.x, hip.y, 0), dir, v(Math.sin(phi * D), -Math.cos(phi * D), 0), { head: 10 });
    for (const S of ['L', 'R']) legTo(J, b, S, J['ankle' + S], v(1, -0.3, 0), v(-1, -0.4, 0));
    for (const S of ['L', 'R']) armTo(J, S, add(bar, v(0, 0, -sideOf(S) * 0.13)), v(-0.2, -0.3, -sideOf(S) * 0.9));
    J.props = { flatExerciseMat: true, pairDumbbells: { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1), hidden: true } };
    return equip(J, [], [RD(add(bar, v(0, 0, -0.05)), add(bar, v(0, 0, 0.05)), 0.095), RD(add(bar, v(0, 0, -0.17)), add(bar, v(0, 0, 0.17)), 0.014, 'steel')]);
  };

  /* Seated wrist curl: forearms along the thighs, wrists just past the knees, palms up; let the dumbbells roll down
     to the fingers, then curl the wrists up. Only the wrists move. */
  MOTION['db-wrist-curl'] = (t, b) => {
    const J = {};
    const fr = seat(J, b, { trunk: 28, head: -20, stance: 0.15 });
    const a = lerp(-40, 35, smooth(t)) * D;
    for (const S of ['L', 'R']) {
      const s = sideOf(S), knee = J['knee' + S];
      const wrist = add(knee, v(0.06, 0.06, s * 0.02));
      armToR(J, b, S, wrist, add(mul(fr.left, s * 0.3), v(-0.3, -1, 0)));
    }
    const ax = v(0, 0, 1);
    J.props.pairDumbbells = { leftCenter: add(J.wristL, v(0.07 * Math.cos(a), 0.07 * Math.sin(a), 0)), rightCenter: add(J.wristR, v(0.07 * Math.cos(a), 0.07 * Math.sin(a), 0)), axis: ax };
    return J;
  };

  /* Waiter's walk: one kettlebell locked out overhead, arm by the ear, ribs down; walk tall without leaning away. */
  MOTION['kb-waiter-carry'] = (t, b) => {
    const J = MOTION['other-farmers-carry'](t, b);
    delete J.props.pairDumbbells;
    const fr = frameOf(J);
    armToR(J, b, 'R', add(J.shoulderR, mul(fr.up, armReach(b)), mul(fr.left, -0.03)), add(mul(fr.left, -1), mul(fr.up, -0.3)));
    J.props.kettlebell = { pos: J.wristR, bottomsUp: false };
    return J;
  };
  /* Devil's press: hands on two dumbbells, chest to the floor, push up and jump the feet in, then hinge and swing both
     bells from between the legs to overhead in one move. */
  MOTION['db-devils-press'] = (t, b) => {
    const plank = (u) => () => { const J = MOTION['bw-pushup'](u, b); return shiftAll(J, v(0.35 - J.wristL.x, 0, 0)); };
    const hinge = () => {
      const J = {};
      const fr = stand(J, b, { stance: 0.18, toeOut: 10, shin: 14, knee: 52, trunk: 62, head: -24 });
      for (const S of ['L', 'R']) armToR(J, b, S, add(J['shoulder' + S], v(-0.08, -armReach(b), sideOf(S) * 0.12)), add(mul(fr.fwd, -1), mul(fr.left, sideOf(S) * 0.3)));
      return J;
    };
    const top = () => {
      const J = {};
      const fr = stand(J, b, { stance: 0.18, toeOut: 10, shin: 1, knee: 18, trunk: 0, head: 0 });
      for (const S of ['L', 'R']) arm(J, b, S, fr, { flex: 170, abd: 8, elbow: 22 });
      return J;
    };
    const J = phases(t, [[0, plank(0)], [0.25, plank(1)], [0.45, plank(0)], [0.7, hinge], [1, top]]);
    J.props = { ...(J.props || {}), pairDumbbells: { leftCenter: J.wristL, rightCenter: J.wristR, axis: v(0, 0, 1) } };
    return J;
  };

  /* ==== Mistake demo (11 December) ====
     The Studio can show an exercise's common mistake (EXERCISE_GUIDE_DEMO in js/data/exercise-guides.js). Each kind bends
     the finished pose: J is changed in place. Held props move with the hands; benches, machines and racks stay put. */
  const LEG_KEYS = /^(hip|knee|ankle|toe)[LR]$|^pelvis$/;
  const HELD = ['pairDumbbells', 'barbell', 'kettlebell', 'kettlebells', 'gobletDumbbell', 'medBall'];
  function rotAbout(p, c, axis, ang) { // Rodrigues: rotate point p about the unit axis through c
    const d = sub(p, c), cs = Math.cos(ang), sn = Math.sin(ang);
    const r = add(mul(d, cs), mul(cross(axis, d), sn), mul(axis, dot(axis, d) * (1 - cs)));
    return add(c, r);
  }
  function rotDir(p, axis, ang) { return sub(rotAbout(p, v(0, 0, 0), axis, ang), v(0, 0, 0)); }
  // Rotate the joints whose names pass keep(), and the held props, about axis through c.
  function bendPose(J, keep, c, axis, ang) {
    for (const k of Object.keys(J)) if (k !== 'props' && isPt(J[k]) && keep(k)) J[k] = rotAbout(J[k], c, axis, ang);
    const walk = (o) => {
      for (const k of Object.keys(o)) {
        if (isPt(o[k])) o[k] = k === 'axis' ? rotDir(o[k], axis, ang) : rotAbout(o[k], c, axis, ang);
        else if (o[k] && typeof o[k] === 'object') walk(o[k]);
      }
    };
    for (const h of HELD) if (J.props && J.props[h]) walk(J.props[h]);
  }
  // Signed angle so that the neck moves toward `toward` when rotating about axis through c
  function signToward(J, c, axis, toward) {
    const n1 = rotAbout(J.neck, c, axis, 0.1);
    return dot(sub(n1, J.neck), toward) >= 0 ? 1 : -1;
  }
  const upperBody = (k) => !LEG_KEYS.test(k);
  const aboveWaist = (k) => !LEG_KEYS.test(k) && k !== 'waist';
  const arms = (k) => /^(shoulder|elbow|wrist)[LR]$/.test(k);
  const MISTAKES = {
    // Knees fall in toward each other, more the deeper the knee bend
    kneesIn(J) {
      const { left } = frameOf(J);
      for (const S of ['L', 'R']) {
        const mid = mix(J['hip' + S], J['ankle' + S], 0.5), bend = Math.min(1, len(sub(J['knee' + S], mid)) / 0.12);
        J['knee' + S] = add(J['knee' + S], mul(left, -sideOf(S) * 0.05 * (0.3 + 0.7 * bend)));
      }
    },
    // Back rounds: the spine curls forward at the waist and again at the chest
    roundBack(J) {
      const { left, fwd } = frameOf(J), sgn = signToward(J, J.waist, left, fwd);
      bendPose(J, aboveWaist, J.waist, left, sgn * 16 * D);
      const sgn2 = signToward(J, J.chest, left, fwd);
      bendPose(J, (k) => aboveWaist(k) && k !== 'chest', J.chest, left, sgn2 * 18 * D);
    },
    // Lower back arches / the body leans back
    leanBack(J) {
      const { left, fwd } = frameOf(J), sgn = signToward(J, J.waist, left, fwd);
      bendPose(J, aboveWaist, J.waist, left, -sgn * 18 * D);
    },
    // Swinging the weight: the torso rocks back as the weight comes up
    swing(J, t) {
      const { left, fwd } = frameOf(J), sgn = signToward(J, J.pelvis, left, fwd);
      bendPose(J, upperBody, J.pelvis, left, -sgn * 30 * D * (0.25 + 0.75 * smooth(t)));
    },
    // Folding at the hips instead of keeping the body in one line
    foldHips(J) {
      const { left, fwd } = frameOf(J), sgn = signToward(J, J.pelvis, left, fwd);
      bendPose(J, upperBody, J.pelvis, left, sgn * 25 * D);
    },
    // Torso or hips rotate (twisting toward the weight, hips opening)
    twist(J) {
      const { up } = frameOf(J);
      bendPose(J, (k) => !/^(knee|ankle|toe)[LR]$/.test(k), J.pelvis, up, 28 * D);
    },
    // Leaning sideways
    leanSide(J) {
      const { fwd } = frameOf(J);
      bendPose(J, aboveWaist, J.waist, fwd, 15 * D);
    },
    // Elbows flare out to the sides (hands stay where they are)
    elbowsFlare(J) {
      const { left } = frameOf(J);
      for (const S of ['L', 'R']) {
        J['elbow' + S] = add(J['elbow' + S], mul(left, sideOf(S) * 0.26));
        J['wrist' + S] = add(J['wrist' + S], mul(left, sideOf(S) * 0.05));
      }
    },
    // Elbows drift forward (curls, pushdowns, lying extensions)
    elbowsForward(J) {
      const { fwd } = frameOf(J), d = mul(fwd, 0.13);
      for (const S of ['L', 'R']) { J['elbow' + S] = add(J['elbow' + S], mul(fwd, 0.24)); J['wrist' + S] = add(J['wrist' + S], d); }
      for (const h of HELD) if (J.props && J.props[h]) shiftAll({ p: J.props[h] }, d);
    },
    // Elbows drop toward the floor
    elbowsDown(J) {
      for (const S of ['L', 'R']) J['elbow' + S] = add(J['elbow' + S], v(0, -0.22, 0));
    },
    // The load drifts forward, away from the body
    armsForward(J) {
      const { fwd } = frameOf(J), d = mul(fwd, 0.16);
      for (const k of Object.keys(J)) if (/^(elbow|wrist)[LR]$/.test(k)) J[k] = add(J[k], k.startsWith('wrist') ? d : mul(d, 0.6));
      for (const h of HELD) if (J.props && J.props[h]) shiftAll({ p: J.props[h] }, d);
    },
    // Lying or bridging: the lower back over-arches, pushing the belly up past the hips
    archHips(J) {
      const dy = v(0, 0.08, 0);
      J.waist = add(J.waist, dy); J.pelvis = add(J.pelvis, mul(dy, 0.6));
      J.hipL = add(J.hipL, mul(dy, 0.5)); J.hipR = add(J.hipR, mul(dy, 0.5));
      J.head = add(J.head, v(0, -0.04, 0));
    },
    // Hips sag toward the floor (planks, push-ups, rollouts)
    hipsSag(J) {
      const dy = v(0, -0.11, 0);
      J.pelvis = add(J.pelvis, dy); J.hipL = add(J.hipL, dy); J.hipR = add(J.hipR, dy);
      J.waist = add(J.waist, mul(dy, 0.75));
      for (const S of ['L', 'R']) J['knee' + S] = add(J['knee' + S], mul(dy, 0.5));
    },
    // Hips pike up high
    hipsPike(J) {
      const dy = v(0, 0.13, 0);
      J.pelvis = add(J.pelvis, dy); J.hipL = add(J.hipL, dy); J.hipR = add(J.hipR, dy);
      J.waist = add(J.waist, mul(dy, 0.75));
      for (const S of ['L', 'R']) J['knee' + S] = add(J['knee' + S], mul(dy, 0.5));
    },
    // Heels come off the floor
    heelsUp(J) {
      for (const S of ['L', 'R']) J['ankle' + S] = add(J['ankle' + S], v(0, 0.07, 0));
    },
    // Hinge turned into a squat: hips drop, knees push forward
    squatHinge(J) {
      const { fwd } = frameOf(J), dy = v(0, -0.12, 0);
      for (const k of Object.keys(J)) if (k !== 'props' && isPt(J[k]) && !/^(ankle|toe)[LR]$/.test(k)) J[k] = add(J[k], dy);
      for (const S of ['L', 'R']) J['knee' + S] = add(J['knee' + S], mul(v(fwd.x, 0, fwd.z), 0.1));
      for (const h of HELD) if (J.props && J.props[h]) shiftAll({ p: J.props[h] }, dy);
    },
    // Shoulders shrug up toward the ears
    shrug(J) { J.shrug = (J.shrug || 0) + 16; },
    // Neck: chin pulled to the chest, or head cranked back
    headDown(J) { const { left, fwd } = frameOf(J); const sgn = signToward(J, J.neck, left, fwd); J.head = rotAbout(J.head, J.neck, left, sgn * 35 * D); },
    headUp(J) { const { left, fwd } = frameOf(J); const sgn = signToward(J, J.neck, left, fwd); J.head = rotAbout(J.head, J.neck, left, -sgn * 35 * D); }
  };
  function applyMistake(J, kind, t) {
    const f = MISTAKES[kind];
    if (!f || !J.neck || !J.pelvis) return J;
    f(J, t);
    J.mistake = kind;
    return J;
  }

  window.PulseLiftMotion = {
    BODY,
    has: (id) => !!MOTION[id],
    build: (id, t, body, mistake) => {
      const J = MOTION[id](t, body || BODY);
      return mistake ? applyMistake(J, mistake, t) : J;
    },
    mistakes: () => Object.keys(MISTAKES),
    ids: () => Object.keys(MOTION)
  };
})();
