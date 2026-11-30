/*
 * PulseLift exercise definitions: text, muscles and poses.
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

export const EXERCISES = {
  'db-bench-press': {
    name: 'Dumbbell Bench Press', group: 'Chest', equipment: 'Dumbbells, bench', level: 'Beginner', mechanic: 'Compound',
    rx: '3 sets × 8–12 reps · rest 60–90 s', placement: 'bench', wedge: true,
    summary: 'The basic chest press. Dumbbells let each arm move freely and go slightly deeper than a bar.',
    muscles: { primary: ['pecs'], secondary: ['frontDelts', 'triceps'] },
    phases: downFirst(
      { name: 'Set up', breath: 'Breathe in and brace', cue: 'Lie with your head, upper back and hips on the bench and both feet flat on the floor. Pull your shoulder blades back and down. Hold the dumbbells over your shoulders with a slight bend in the elbows.' },
      { name: 'Lower', breath: 'Breathe in', cue: 'Lower the dumbbells slowly, taking about two seconds. Keep your elbows about 45° out from your sides and your forearms upright.' },
      { name: 'Bottom', breath: 'Hold', cue: 'Stop when the dumbbells are level with your chest, or as low as your shoulders stay comfortable. Wrists stay stacked over elbows. Do not bounce.' },
      { name: 'Press', breath: 'Breathe out', cue: 'Press up and slightly inward until your arms are nearly straight. Keep your shoulder blades pinned to the bench and stop just short of locking the elbows.' }),
    mistake: { label: 'Elbows flared to 90°', fix: 'keep them about 45° from your sides.', banner: 'The upper arms line up with the shoulders, which loads the shoulder joint instead of the chest.', callout: 'elbow', badText: 'Elbows flared 90°', cam: 'top' },
    mistakes: ['Wrists bent back — keep knuckles pointing at the ceiling.', 'Hips lifting off the bench to push the weight up.', 'Bouncing out of the bottom instead of pausing.', 'Feet in the air or shuffling — plant them flat.'],
    callouts: [{ id: 'elbow', text: 'Elbows about 45°', at: 'L.elbow' }, { id: 'wrist', text: 'Wrists over elbows', at: 'R.wrist', left: true },
      { id: 'feet', text: 'Feet flat on the floor', at: 'L.ankle' }, { id: 'back', text: 'Shoulder blades back and down', at: 'benchBack', left: true }],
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
    name: 'Dumbbell Squat', group: 'Legs', equipment: 'Dumbbells', level: 'Beginner', mechanic: 'Compound',
    rx: '3 sets × 10–12 reps · rest 90 s', placement: 'stand',
    summary: 'The main lower-body builder. Holding the dumbbells at your sides keeps the load easy to manage.',
    muscles: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'core', 'lowerBack'] },
    phases: downFirst(
      { name: 'Set up', breath: 'Breathe in and brace', cue: 'Stand with feet about shoulder-width apart, toes turned out slightly. Hold a dumbbell in each hand at your sides. Chest up, eyes forward, core tight.' },
      { name: 'Lower', breath: 'Breathe in', cue: 'Push your hips back and bend your knees together, as if sitting into a chair. Keep your knees tracking over your toes and your chest up.' },
      { name: 'Bottom', breath: 'Hold', cue: 'Go down until your thighs are about parallel to the floor, or as far as you can with heels flat and back straight.' },
      { name: 'Stand', breath: 'Breathe out', cue: 'Drive through your whole foot and stand up, pushing the floor away. Hips and chest rise together. Finish tall with your knees soft, not snapped straight.' }),
    mistake: { label: 'Knees caving inward', fix: 'push them out in line with your toes.', banner: 'The knees fold toward each other on the way up, which strains the knee joint and takes work away from the glutes.', callout: 'knee', badText: 'Knees caving in', cam: 'front' },
    mistakes: ['Heels lifting — keep your whole foot on the floor.', 'Chest dropping and back rounding.', 'Cutting the depth short.', 'Rising hips-first, turning it into a bow.'],
    callouts: [{ id: 'knee', text: 'Knees over toes', at: 'L.knee' }, { id: 'back', text: 'Chest up, back straight', at: 'chest', left: true }, { id: 'feet', text: 'Heels down', at: 'R.ankle', left: true }],
    torso(c) { const e = c.clamp(1 - c.u, -0.05, 1.08); c.pelvis(0, -1.0 * c.thigh * e, -0.5 * c.thigh * e, 17 * c.DEG * e); c.spine(9 * c.DEG * e); },
    arm(c, a) { hangArm(c, a, 0.09, 0.0); },
    leg(c, l) { const e = c.clamp(1 - c.u, 0, 1); standLeg(c, l); l.pole.x = l.s * c.lerp(0.34, -0.42, c.flare * e) + l.s * c.knee * 0.3; l.yaw = 16; }
  },

  'db-romanian-deadlift': {
    name: 'Romanian Deadlift', group: 'Legs', equipment: 'Dumbbells', level: 'Intermediate', mechanic: 'Compound',
    rx: '3 sets × 8–12 reps · rest 90 s', placement: 'stand',
    summary: 'A hip hinge that loads the hamstrings and glutes while the knees stay only slightly bent.',
    muscles: { primary: ['hamstrings', 'glutes'], secondary: ['lowerBack', 'forearms', 'upperBack'] },
    phases: downFirst(
      { name: 'Set up', breath: 'Breathe in and brace', cue: 'Stand tall with a dumbbell in each hand in front of your thighs, palms facing you. Soften your knees slightly and keep them at that angle throughout.' },
      { name: 'Hinge', breath: 'Breathe in', cue: 'Push your hips straight back and let your chest tip forward. Slide the dumbbells down close to your legs. Your back stays flat from head to tailbone.' },
      { name: 'Stretch', breath: 'Hold', cue: 'Stop when you feel a strong stretch in your hamstrings, usually with the dumbbells just below the knees. Do not chase depth by rounding your back.' },
      { name: 'Stand', breath: 'Breathe out', cue: 'Drive your hips forward to stand up, squeezing your glutes. Keep the dumbbells close to your legs the whole way. Do not lean back or lock your knees at the top.' }),
    mistake: { label: 'Rounding the back', fix: 'hinge from the hips and keep your spine flat.', banner: 'The spine curls forward instead of the hips moving back, which shifts the load from the hamstrings onto the lower back.', callout: 'back', badText: 'Back rounded', cam: 'side' },
    mistakes: ['Bending the knees more and more, turning it into a squat.', 'Letting the dumbbells drift away from your legs.', 'Looking up and cranking your neck.', 'Leaning back at the top.'],
    callouts: [{ id: 'back', text: 'Flat back', at: 'chest', left: true }, { id: 'hips', text: 'Hips push back', at: 'hips' }, { id: 'knee', text: 'Knees soft, not bending further', at: 'L.knee' }],
    torso(c) {
      const e = c.clamp(1 - c.u, -0.04, 1.06);
      c.pelvis(0, -0.12 * c.thigh * e, -0.44 * c.thigh * e, c.lerp(58, 30, c.flare) * c.DEG * e);
      c.spine(c.lerp(6, 46, c.flare) * c.DEG * e);
    },
    arm(c, a) { a.W.set(a.S.x - a.s * 0.02, a.S.y - (a.L1 + a.L2) * 0.97, a.S.z + 0.03); a.pole.set(a.s, 0, 0.05); },
    leg(c, l) { standLeg(c, l); l.pole.x = l.s * 0.18; }
  },

  'db-overhead-press': {
    name: 'Overhead Press', group: 'Shoulders', equipment: 'Dumbbells', level: 'Beginner', mechanic: 'Compound',
    rx: '3 sets × 8–10 reps · rest 90 s', placement: 'stand', upFirst: true,
    summary: 'A standing press that builds the shoulders and makes the core hold the body steady.',
    muscles: { primary: ['frontDelts', 'sideDelts'], secondary: ['triceps', 'upperBack', 'core'] },
    phases: upFirst(
      { name: 'Set up', breath: 'Breathe in and brace', cue: 'Stand with feet hip-width apart. Hold the dumbbells at shoulder height, palms facing forward, elbows slightly in front of your body. Squeeze your glutes and tighten your core.' },
      { name: 'Press', breath: 'Breathe out', cue: 'Press both dumbbells straight up until your arms are nearly straight and your upper arms are beside your ears. Stop just short of locking your elbows.' },
      { name: 'Top', breath: 'Hold', cue: 'Pause with the dumbbells over your shoulders, not out in front. Ribs stay down; do not lean back.' },
      { name: 'Lower', breath: 'Breathe in', cue: 'Lower under control, taking about two seconds, back to shoulder height.' }),
    mistake: { label: 'Leaning back', fix: 'squeeze your glutes and keep your ribs down.', banner: 'The lower back arches to push the weight up, which compresses the spine and turns the lift into an incline press.', callout: 'back', badText: 'Lower back arched', cam: 'side' },
    mistakes: ['Pressing forward instead of straight up.', 'Using your legs to bounce the weight up.', 'Elbows flared straight out to the sides at the bottom.', 'Shrugging your shoulders to your ears.'],
    callouts: [{ id: 'wrist', text: 'Wrists over elbows', at: 'L.wrist' }, { id: 'back', text: 'Ribs down, glutes tight', at: 'chest', left: true }, { id: 'elbow', text: 'Elbows slightly forward', at: 'R.elbow', left: true }],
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
    name: 'Bent-Over Row', group: 'Back', equipment: 'Dumbbells', level: 'Intermediate', mechanic: 'Compound',
    rx: '3 sets × 10–12 reps · rest 90 s', placement: 'stand', upFirst: true,
    summary: 'A pull for the lats and upper back, done from a held hip hinge.',
    muscles: { primary: ['lats', 'upperBack'], secondary: ['rearDelts', 'biceps', 'lowerBack'] },
    phases: upFirst(
      { name: 'Set up', breath: 'Breathe in and brace', cue: 'Hinge at the hips until your torso is about 45° to the floor, knees slightly bent, back flat. Let the dumbbells hang straight down from your shoulders, palms facing each other.' },
      { name: 'Pull', breath: 'Breathe out', cue: 'Pull the dumbbells toward your hips, leading with your elbows. Keep your elbows close to your sides and your torso still.' },
      { name: 'Squeeze', breath: 'Hold', cue: 'Pause for a second with your shoulder blades squeezed together.' },
      { name: 'Lower', breath: 'Breathe in', cue: 'Lower over two seconds until your arms are almost straight. Do not let your shoulders round forward or your torso rise.' }),
    mistake: { label: 'Standing up to heave the weight', fix: 'hold the hinge and let your arms do the pulling.', banner: 'The torso swings upright to jerk the weight up, so momentum does the work instead of the back.', callout: 'back', badText: 'Torso swinging up', cam: 'side' },
    mistakes: ['Rounding the back.', 'Shrugging the shoulders toward the ears.', 'Flaring the elbows wide.', 'Pulling to the chest instead of the hips.'],
    callouts: [{ id: 'back', text: 'Flat back, torso about 45°', at: 'chest', left: true }, { id: 'elbow', text: 'Elbows close to your sides', at: 'L.elbow' }, { id: 'knee', text: 'Knees soft', at: 'R.knee', left: true }],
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
    name: 'Biceps Curl', group: 'Arms', equipment: 'Dumbbells', level: 'Beginner', mechanic: 'Isolation',
    rx: '3 sets × 10–15 reps · rest 60 s', placement: 'stand', upFirst: true, twist: 90,
    summary: 'The standard biceps exercise. Only the forearms should move.',
    muscles: { primary: ['biceps'], secondary: ['forearms', 'frontDelts'] },
    phases: upFirst(
      { name: 'Set up', breath: 'Breathe in', cue: 'Stand tall with a dumbbell in each hand, arms straight, palms facing forward. Pin your elbows to your sides.' },
      { name: 'Curl', breath: 'Breathe out', cue: 'Bend your elbows and curl the dumbbells toward your shoulders. Your upper arms stay still; only your forearms move.' },
      { name: 'Squeeze', breath: 'Hold', cue: 'Stop when your forearms are just short of vertical and squeeze your biceps for a moment.' },
      { name: 'Lower', breath: 'Breathe in', cue: 'Lower over two seconds until your arms are almost straight, keeping a slight bend in the elbows. Do not let the weights drop.' }),
    mistake: { label: 'Swinging the weight', fix: 'keep your elbows pinned and your torso still.', banner: 'The elbows drift forward and the torso leans back to throw the weight up, so the shoulders and momentum do the work instead of the biceps.', callout: 'elbow', badText: 'Elbows drifting forward', cam: 'side' },
    mistakes: ['Cutting the range short at the bottom.', 'Bending the wrists back.', 'Shrugging the shoulders.', 'Rushing the way down.'],
    callouts: [{ id: 'elbow', text: 'Elbows pinned to your sides', at: 'L.elbow' }, { id: 'wrist', text: 'Wrists straight', at: 'R.wrist', left: true }, { id: 'back', text: 'Torso still', at: 'chest', left: true }],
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
    name: 'Lateral Raise', group: 'Shoulders', equipment: 'Dumbbells', level: 'Beginner', mechanic: 'Isolation',
    rx: '3 sets × 12–15 reps · rest 60 s', placement: 'stand', upFirst: true,
    summary: 'Raises the arms out to the sides to work the side of the shoulder. Light weights only.',
    muscles: { primary: ['sideDelts'], secondary: ['frontDelts', 'upperBack'] },
    phases: upFirst(
      { name: 'Set up', breath: 'Breathe in', cue: 'Stand tall with a light dumbbell in each hand at your sides, palms facing in, elbows slightly bent.' },
      { name: 'Raise', breath: 'Breathe out', cue: 'Lift your arms out to the sides, leading with your elbows, as if pouring water from two jugs. Keep the slight bend in your elbows.' },
      { name: 'Top', breath: 'Hold', cue: 'Stop when your arms are level with your shoulders. Going higher brings in the traps, not more shoulder.' },
      { name: 'Lower', breath: 'Breathe in', cue: 'Lower over two seconds. Keep tension on the shoulders; do not let the weights rest on your thighs.' }),
    mistake: { label: 'Raising above shoulder height', fix: 'stop when your arms are level with your shoulders.', banner: 'The arms swing well above the shoulders, which usually means the weight is too heavy and the traps and momentum have taken over.', callout: 'wrist', badText: 'Too high', cam: 'front' },
    mistakes: ['Swinging the body to start the lift.', 'Shrugging the shoulders up.', 'Straight, locked elbows.', 'Hands higher than elbows at the top.'],
    callouts: [{ id: 'wrist', text: 'Stop at shoulder height', at: 'L.wrist' }, { id: 'elbow', text: 'Lead with the elbows', at: 'R.elbow', left: true }, { id: 'back', text: 'No swinging', at: 'chest', left: true }],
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
    name: 'Reverse Lunge', group: 'Legs', equipment: 'Dumbbells', level: 'Beginner', mechanic: 'Compound',
    rx: '3 sets × 10 reps per leg · rest 90 s', placement: 'stand',
    summary: 'A single-leg exercise that is easier on the knees than stepping forward.',
    muscles: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves', 'core'] },
    phases: downFirst(
      { name: 'Set up', breath: 'Breathe in and brace', cue: 'Stand tall with feet hip-width apart and a dumbbell in each hand at your sides.' },
      { name: 'Step back', breath: 'Breathe in', cue: 'Take a long step straight back and lower your hips. Land on the ball of your back foot. Most of your weight stays on the front foot.' },
      { name: 'Bottom', breath: 'Hold', cue: 'Stop with both knees bent to about 90° and your back knee just above the floor. Front knee over the ankle, torso upright.' },
      { name: 'Drive up', breath: 'Breathe out', cue: 'Push through your front heel to stand, bringing your back foot forward to the start. Keep a slight bend in the standing knee.' }),
    mistake: { label: 'Front knee caving inward', fix: 'keep it in line with your second toe.', banner: 'The front knee folds toward the middle as you push up, which strains the knee and means the glutes are not holding the leg steady.', callout: 'knee', badText: 'Knee caving in', cam: 'front' },
    mistakes: ['Stepping back too short, so the front knee shoots past the toes.', 'Leaning the chest forward.', 'Pushing off the back foot instead of the front heel.', 'Feet in one line, like a tightrope — keep them hip-width.'],
    callouts: [{ id: 'knee', text: 'Front knee over the ankle', at: 'L.knee' }, { id: 'back', text: 'Torso upright', at: 'chest', left: true }, { id: 'rear', text: 'Back knee just above the floor', at: 'R.knee', left: true }],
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

export const EXERCISE_ORDER = ['db-bench-press', 'db-overhead-press', 'db-lateral-raise', 'db-bent-over-row', 'db-biceps-curl',
  'db-squat', 'db-romanian-deadlift', 'db-reverse-lunge'];
