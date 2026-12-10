const MUSCLE_FRIENDLY_LABELS = {
  pecs: 'Pectorals (Chest)',
  frontDelts: 'Front Delts',
  sideDelts: 'Side Delts',
  rearDelts: 'Rear Delts',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms & Grip',
  core: 'Core / Abs',
  quads: 'Quadriceps',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  lats: 'Lats',
  upperBack: 'Upper Back & Traps',
  lowerBack: 'Lower Back'
};

const EXERCISE_LIBRARY_SECTIONS = [
  {
    key: 'dumbbell',
    title: '1. Dumbbell Exercises',
    icon: '🏋️',
    subtitle: 'Complete free-weight dumbbell encyclopedia: presses, flyes, rows, raises, curls, extensions, squats, hinges, lunges, and rotational core work.'
  },
  {
    key: 'barbell',
    title: '2. Barbell Exercises',
    icon: '🧱',
    subtitle: 'Complete barbell & EZ-bar encyclopedia: powerlifting compounds, Olympic lifts, squats, deadlifts, presses, rows, and isolation movements.'
  },
  {
    key: 'kettlebell',
    title: '3. Kettlebell Exercises',
    icon: '🔔',
    subtitle: 'Complete kettlebell encyclopedia: ballistic swings, snatches, cleans, presses, goblet & rack squats, Turkish get-ups, and loaded carries.'
  },
  {
    key: 'bodyweight',
    title: '4. Bodyweight Exercises',
    icon: '🤸',
    subtitle: 'Complete calisthenics & bodyweight encyclopedia: push-up progressions, pull-ups, dips, single-leg squats, gymnastics core, and spinal decompression.'
  },
  {
    key: 'other',
    title: '5. Other Equipment Exercises',
    icon: '⚙️',
    subtitle: 'Complete gym & specialty equipment encyclopedia: Cable Pulleys, Gym Machines, Dip Stations, Resistance Bands, Medicine Balls, Battle Ropes, and Sleds.'
  }
];

function makeEx(section, order, id, poseId, equipmentLabel, name, prescription, mechanic, difficulty, primaryKeys, secondaryKeys, cues) {
  const muscleDetails = [
    ...primaryKeys.map((k) => ({
      name: MUSCLE_FRIENDLY_LABELS[k] || k,
      key: k,
      primary: true
    })),
    ...secondaryKeys.map((k) => ({
      name: MUSCLE_FRIENDLY_LABELS[k] || k,
      key: k,
      primary: false
    }))
  ];
  return {
    id,
    poseId,
    section,
    equipmentLabel,
    order,
    name,
    prescription,
    mechanic,
    difficulty,
    muscleDetails,
    cues
  };
}

function buildExerciseActiveMusclesMap(ex) {
  const list = ex.muscles || ex.muscleDetails || [];
  if (!list.length) return null;
  const map = {};
  list.forEach((m) => {
    map[m.key] = m.primary ? 1.0 : 0.68;
  });
  return map;
}

const EXERCISE_LIBRARY_DATA = [
  /* ==========================================================================
     SECTION 1: DUMBBELL EXERCISES (45 Exercises)
     ========================================================================== */
  makeEx('dumbbell', 'DB-01', 'goblet-squats', 'goblet-squats', 'Dumbbell', 'Dumbbell Goblet Squat', '3 × 10–12 reps', 'Compound', 'Beginner', ['quads', 'glutes'], ['core', 'upperBack'], [
    'Cup top plates of the dumbbell vertically against your sternum with elbows tucked.',
    'Sit hips down and back between your knees while keeping your chest tall.',
    'Drive through mid-foot and heels to stand tall and squeeze glutes at lockout.'
  ]),
  makeEx('dumbbell', 'DB-02', 'floor-press', 'floor-press', 'Dumbbell', 'Dumbbell Floor Press', '3 × 8–12 reps', 'Compound', 'Beginner', ['pecs', 'triceps'], ['frontDelts', 'core'], [
    'Lie flat on the solid floor mat with knees bent and upper back planted.',
    'Lower dumbbells with elbows at a 45° tuck until triceps pause gently on the mat.',
    'Press explosively to lockout over mid-chest without bouncing elbows.'
  ]),
  makeEx('dumbbell', 'DB-03', 'bent-over-rows', 'bent-over-rows', 'Dumbbell', 'Dumbbell Bent-Over Row', '3 × 10–12 reps', 'Compound', 'Intermediate', ['lats', 'upperBack'], ['rearDelts', 'biceps', 'lowerBack'], [
    'Hinge hips back to a ~45° torso angle with a flat, neutral spine.',
    'Pull dumbbells toward your hip pockets in a smooth arc, squeezing shoulder blades.',
    'Lower under full control to a deep lat stretch without rounding shoulders.'
  ]),
  makeEx('dumbbell', 'DB-04', 'rdls', 'rdls', 'Dumbbell', 'Dumbbell Romanian Deadlift (RDL)', '3 × 10–12 reps', 'Compound', 'Intermediate', ['hamstrings', 'glutes'], ['lowerBack', 'forearms'], [
    'Keep a soft ~15° knee bend and push hips straight backward toward the wall.',
    'Shave the dumbbells down the front of your thighs and shins with lats packed.',
    'Stop at mid-shin when hamstrings reach full stretch, then snap hips forward.'
  ]),
  makeEx('dumbbell', 'DB-05', 'overhead-press', 'overhead-press', 'Dumbbell', 'Standing Dumbbell Overhead Press', '3 × 8–12 reps', 'Compound', 'Intermediate', ['frontDelts', 'sideDelts', 'triceps'], ['core', 'upperBack'], [
    'Squeeze glutes and brace abs so your lower back stays neutral (no rib flare).',
    'Press dumbbells vertically from shoulder height in a slight scapular-plane arc.',
    'Lock out directly stacked over shoulders, ears, and mid-foot.'
  ]),
  makeEx('dumbbell', 'DB-06', 'reverse-lunges', 'reverse-lunges', 'Dumbbell', 'Dumbbell Reverse Lunges', '3 × 10 / leg', 'Compound', 'Beginner', ['quads', 'glutes'], ['hamstrings', 'calves', 'forearms'], [
    'Step backward hip-width apart and lower until both knees form ~90° angles.',
    'Keep your front shin vertical and slight forward torso lean to load the front glute.',
    'Drive firmly through your front heel to return to the standing stance.'
  ]),
  makeEx('dumbbell', 'DB-07', 'db-flat-bench', 'db-flat-bench', 'Dumbbell', 'Dumbbell Flat Bench Press', '4 × 8–12 reps', 'Compound', 'Beginner', ['pecs', 'triceps'], ['frontDelts'], [
    'Retract shoulder blades into the flat bench pad with feet planted firmly.',
    'Lower dumbbells with a 45° elbow angle for a deep pectoral stretch at chest level.',
    'Press up and slightly inward until dumbbells almost touch over mid-chest.'
  ]),
  makeEx('dumbbell', 'DB-08', 'db-incline-press', 'db-incline-press', 'Dumbbell', 'Dumbbell Incline Bench Press (30°)', '4 × 8–12 reps', 'Compound', 'Intermediate', ['pecs', 'frontDelts'], ['triceps'], [
    'Set bench to a 30°–45° incline to bias the clavicular (upper) pectoral fibers.',
    'Lower dumbbells under control to the sides of your upper chest.',
    'Drive vertically overhead without letting shoulders roll forward off the pad.'
  ]),
  makeEx('dumbbell', 'DB-09', 'db-decline-press', 'db-decline-press', 'Dumbbell', 'Dumbbell Decline Bench Press', '3 × 10–12 reps', 'Compound', 'Intermediate', ['pecs', 'triceps'], ['frontDelts'], [
    'Secure feet on a slight 15° decline bench to emphasize lower sternal pec fibers.',
    'Lower dumbbells to the lower chest line while keeping wrists stacked over elbows.',
    'Press smoothly to lockout and squeeze the lower chest.'
  ]),
  makeEx('dumbbell', 'DB-10', 'db-flat-fly', 'db-flat-fly', 'Dumbbell', 'Dumbbell Flat Chest Fly', '3 × 12–15 reps', 'Isolation', 'Beginner', ['pecs'], ['frontDelts', 'biceps'], [
    'Start with dumbbells above chest, palms facing each other and a soft 20° elbow bend.',
    'Open arms in a wide hugging arc until you feel a deep stretch across the chest.',
    'Squeeze pecs together to bring the dumbbells back up along the same arc.'
  ]),
  makeEx('dumbbell', 'DB-11', 'db-incline-fly', 'db-incline-fly', 'Dumbbell', 'Dumbbell Incline Chest Fly', '3 × 12–15 reps', 'Isolation', 'Beginner', ['pecs', 'frontDelts'], ['biceps'], [
    'Perform on a 30° incline bench to isolate the upper chest clavicular head.',
    'Keep elbow angle fixed as you lower into a controlled stretch.',
    'Bring hands together above your collarbone by contracting the upper pecs.'
  ]),
  makeEx('dumbbell', 'DB-12', 'db-crush-press', 'db-crush-press', 'Dumbbell', 'Dumbbell Squeeze (Hex) Press', '3 × 12–15 reps', 'Compound', 'Beginner', ['pecs', 'triceps'], ['frontDelts'], [
    'Press two hexagonal dumbbells tightly against each other with neutral palms.',
    'Maintain constant inward crushing pressure as you lower to your sternum and press up.',
    'Maximizes peak inner-pectoral and tricep contraction throughout the entire rep.'
  ]),
  makeEx('dumbbell', 'DB-13', 'db-pullover', 'db-pullover', 'Dumbbell', 'Dumbbell Bench Pullover', '3 × 10–12 reps', 'Compound', 'Intermediate', ['lats', 'pecs'], ['triceps', 'core'], [
    'Lie perpendicular or flat on the bench holding one dumbbell with both hands overhead.',
    'Keep a slight elbow bend and arc the weight backward behind your head for a lat/ribcage stretch.',
    'Pull the dumbbell back over your chest by driving with your lats and sternal pecs.'
  ]),
  makeEx('dumbbell', 'DB-14', 'db-single-arm-row', 'db-single-arm-row', 'Dumbbell', 'Single-Arm Tripod Dumbbell Row', '3 × 10–12 / arm', 'Compound', 'Beginner', ['lats', 'upperBack'], ['biceps', 'rearDelts', 'forearms'], [
    'Brace your non-working hand on a bench with a flat, horizontal back.',
    'Sweep the dumbbell backward toward your hip crease like starting a lawnmower.',
    'Avoid twisting the torso—let the scapula protract at the bottom and retract at the top.'
  ]),
  makeEx('dumbbell', 'DB-15', 'db-chest-supported-row', 'db-chest-supported-row', 'Dumbbell', 'Chest-Supported Incline Dumbbell Row', '3 × 10–15 reps', 'Compound', 'Beginner', ['upperBack', 'lats'], ['rearDelts', 'biceps'], [
    'Lie chest-down on a 30°–45° incline bench to eliminate lower-back momentum.',
    'Row both dumbbells up and back while squeezing rhomboids and mid-traps together.',
    'Pause 1 second at the top before lowering slowly to a full stretch.'
  ]),
  makeEx('dumbbell', 'DB-16', 'db-renegade-row', 'db-renegade-row', 'Dumbbell', 'Dumbbell Renegade Row', '3 × 8 / side', 'Compound', 'Advanced', ['core', 'lats', 'pecs'], ['triceps', 'upperBack', 'frontDelts'], [
    'Assume a wide-foot push-up plank gripping hex dumbbells on the floor.',
    'Brace glutes and obliques hard to prevent hip rotation as you row one dumbbell to your ribs.',
    'Alternate sides with zero hip sway, combining anti-rotation core stability with back pulling.'
  ]),
  makeEx('dumbbell', 'DB-17', 'db-shrug', 'db-shrug', 'Dumbbell', 'Standing Dumbbell Shrugs', '4 × 12–15 reps', 'Isolation', 'Beginner', ['upperBack'], ['forearms'], [
    'Hold heavy dumbbells at your sides with arms completely straight.',
    'Elevate your shoulders straight up toward your ears (slight upward-and-back angle).',
    'Hold peak trap contraction for 2 full seconds before lowering under control.'
  ]),
  makeEx('dumbbell', 'DB-18', 'db-seated-ohp', 'db-seated-ohp', 'Dumbbell', 'Seated Dumbbell Shoulder Press', '4 × 8–12 reps', 'Compound', 'Beginner', ['frontDelts', 'sideDelts'], ['triceps', 'upperBack'], [
    'Sit upright against an 80°–85° backrest with feet planted wide for stability.',
    'Lower dumbbells until handles reach ear/chin level with forearms vertical.',
    'Press smoothly overhead without clanging the weights together at the top.'
  ]),
  makeEx('dumbbell', 'DB-19', 'db-arnold-press', 'db-arnold-press', 'Dumbbell', 'Dumbbell Arnold Press', '3 × 10–12 reps', 'Compound', 'Intermediate', ['frontDelts', 'sideDelts'], ['triceps', 'rearDelts'], [
    'Start at chin height with palms facing you (supinated) like the top of a bicep curl.',
    'Rotate palms outward 180° as you press the dumbbells overhead in one fluid motion.',
    'Reverse the rotation on the way down to hit all three heads of the deltoid.'
  ]),
  makeEx('dumbbell', 'DB-20', 'db-lateral-raise', 'db-lateral-raise', 'Dumbbell', 'Standing Dumbbell Lateral Raise', '4 × 12–15 reps', 'Isolation', 'Beginner', ['sideDelts'], ['frontDelts', 'upperBack'], [
    'Stand tall with a slight 15° elbow bend and dumbbells held just in front of hips.',
    'Sweep arms outward in the scapular plane (30° forward) up to shoulder height.',
    'Lead with your elbows and lower slowly over 3 seconds for peak lateral delt tension.'
  ]),
  makeEx('dumbbell', 'DB-21', 'db-rear-delt-fly', 'db-rear-delt-fly', 'Dumbbell', 'Bent-Over Dumbbell Rear Delt Fly', '3 × 15–20 reps', 'Isolation', 'Beginner', ['rearDelts', 'upperBack'], ['sideDelts', 'lowerBack'], [
    'Hinge torso forward nearly parallel to the floor with a soft bend in the elbows.',
    'Sweep dumbbells wide out to the sides in a reverse-fly arc, leading with pinkies/elbows.',
    'Focus on isolating the posterior deltoids rather—avoid shrugging the upper traps.'
  ]),
  makeEx('dumbbell', 'DB-22', 'db-front-raise', 'db-front-raise', 'Dumbbell', 'Alternating Dumbbell Front Raise', '3 × 12 / arm', 'Isolation', 'Beginner', ['frontDelts'], ['pecs', 'sideDelts', 'core'], [
    'Hold dumbbells in front of thighs with a neutral or pronated grip.',
    'Raise one arm straight forward to eye level without swinging your torso.',
    'Lower slowly under control before raising the opposite arm.'
  ]),
  makeEx('dumbbell', 'DB-23', 'db-upright-row', 'db-upright-row', 'Dumbbell', 'Dumbbell Wide-Grip Upright Row', '3 × 10–12 reps', 'Compound', 'Intermediate', ['sideDelts', 'upperBack'], ['frontDelts', 'biceps', 'forearms'], [
    'Hold dumbbells in front of thighs and pull elbows high and wide up to shoulder level.',
    'Keep the dumbbells slightly wider than shoulder-width for comfortable shoulder mechanics.',
    'Lower smoothly without letting shoulders slump forward.'
  ]),
  makeEx('dumbbell', 'DB-24', 'db-bicep-curl', 'db-bicep-curl', 'Dumbbell', 'Dumbbell Supinating Bicep Curl', '3 × 10–12 reps', 'Isolation', 'Beginner', ['biceps'], ['forearms', 'frontDelts'], [
    'Pin your upper arms against your ribcage so elbows do not swing forward.',
    'Supinate wrists (turn pinkies up) as you curl the dumbbells toward shoulders.',
    'Squeeze biceps hard at the top, then lower all the way to full elbow extension.'
  ]),
  makeEx('dumbbell', 'DB-25', 'db-hammer-curl', 'db-hammer-curl', 'Dumbbell', 'Dumbbell Neutral-Grip Hammer Curl', '3 × 10–12 reps', 'Isolation', 'Beginner', ['biceps', 'forearms'], ['frontDelts'], [
    'Keep palms facing each other (neutral thumbs-up grip) throughout the entire curl.',
    'Targets the brachialis and brachioradialis for upper-arm thickness and forearm strength.',
    'Pause briefly at the top and lower with zero body momentum.'
  ]),
  makeEx('dumbbell', 'DB-26', 'db-incline-curl', 'db-incline-curl', 'Dumbbell', 'Incline Bench Dumbbell Bicep Curl', '3 × 10–12 reps', 'Isolation', 'Intermediate', ['biceps'], ['forearms'], [
    'Sit back on a 45°–60° incline bench and let arms hang straight behind your torso.',
    'Places the long head of the biceps under a loaded stretch at the bottom of every rep.',
    'Curl up while keeping elbows pointed straight at the floor.'
  ]),
  makeEx('dumbbell', 'DB-27', 'db-concentration-curl', 'db-concentration-curl', 'Dumbbell', 'Seated Dumbbell Concentration Curl', '3 × 12 / arm', 'Isolation', 'Beginner', ['biceps'], ['forearms'], [
    'Sit on a bench and brace the back of your working upper arm against your inner thigh.',
    'Curl the dumbbell toward your face with strict isolation and zero shoulder involvement.',
    'Squeeze the bicep peak for 1 second at the top before lowering.'
  ]),
  makeEx('dumbbell', 'DB-28', 'db-zottman-curl', 'db-zottman-curl', 'Dumbbell', 'Dumbbell Zottman Curl', '3 × 10–12 reps', 'Isolation', 'Intermediate', ['biceps', 'forearms'], [], [
    'Curl the dumbbells up with palms supinated (facing up) to overload the biceps.',
    'Rotate wrists 180° at the top so palms face down (pronated).',
    'Lower slowly over 3 seconds in the pronated grip to hammer the forearms and brachioradialis.'
  ]),
  makeEx('dumbbell', 'DB-29', 'db-wrist-curl', 'db-wrist-curl', 'Dumbbell', 'Seated Dumbbell Wrist Curl & Extension', '3 × 15–20 reps', 'Isolation', 'Beginner', ['forearms'], [], [
    'Rest forearms flat across your thighs or a bench with wrists hanging over the edge.',
    'Let the dumbbell roll into fingers, then curl wrists upward for full forearm flexion.',
    'Flip palms down for reverse wrist curls to train wrist extensors equally.'
  ]),
  makeEx('dumbbell', 'DB-30', 'db-overhead-tricep', 'db-overhead-tricep', 'Dumbbell', 'Overhead Dumbbell Tricep Extension', '3 × 10–15 reps', 'Isolation', 'Beginner', ['triceps'], ['core', 'frontDelts'], [
    'Cup the top plate of one dumbbell overhead with both hands and elbows tucked in.',
    'Lower the weight behind your head to maximally stretch the long head of the triceps.',
    'Extend elbows straight up to full lockout while keeping ribs braced.'
  ]),
  makeEx('dumbbell', 'DB-31', 'db-skullcrusher', 'db-skullcrusher', 'Dumbbell', 'Lying Dumbbell Tricep Extension (Skullcrusher)', '3 × 10–12 reps', 'Isolation', 'Intermediate', ['triceps'], ['forearms'], [
    'Lie flat and hold a pair of dumbbells with neutral palms angled slightly back.',
    'Hinge only at the elbows to lower the bells beside your temples.',
    'Extend forearms back to lockout using pure tricep contraction.'
  ]),
  makeEx('dumbbell', 'DB-32', 'db-tricep-kickback', 'db-tricep-kickback', 'Dumbbell', 'Dumbbell Tricep Kickback', '3 × 12–15 reps', 'Isolation', 'Beginner', ['triceps'], ['rearDelts'], [
    'Hinge torso forward and pin your upper arms parallel to your torso.',
    'Extend forearms straight back until elbows lock out completely.',
    'Squeeze the shortened tricep position for 1 full second before bending the elbow.'
  ]),
  makeEx('dumbbell', 'DB-33', 'db-tate-press', 'db-tate-press', 'Dumbbell', 'Dumbbell Tate Press', '3 × 12–15 reps', 'Isolation', 'Intermediate', ['triceps'], ['pecs'], [
    'Lie flat with dumbbells held over chest and elbows flared outward.',
    'Bend elbows inward so the inner ends of the dumbbells touch your chest without moving upper arms.',
    'Snap elbows back to full extension to isolate the lateral and medial tricep heads.'
  ]),
  makeEx('dumbbell', 'DB-34', 'db-walking-lunge', 'db-walking-lunge', 'Dumbbell', 'Dumbbell Walking Lunges', '3 × 12 steps / leg', 'Compound', 'Intermediate', ['quads', 'glutes'], ['hamstrings', 'calves', 'forearms'], [
    'Hold dumbbells at your sides with proud posture and take a controlled stride forward.',
    'Lower until your back knee hovers 1 inch above the floor.',
    'Drive through your front foot to step directly into the next forward lunge.'
  ]),
  makeEx('dumbbell', 'DB-35', 'db-bulgarian-split-squat', 'db-bulgarian-split-squat', 'Dumbbell', 'Dumbbell Bulgarian Split Squat', '3 × 8–12 / leg', 'Compound', 'Intermediate', ['quads', 'glutes'], ['hamstrings', 'calves', 'core'], [
    'Elevate your rear foot laces-down on a bench behind you and hold dumbbells at your sides.',
    'Lower your hips down and slightly back until your front thigh is parallel to the floor.',
    'Drive hard through your front foot—lean torso slightly forward for glutes or stay upright for quads.'
  ]),
  makeEx('dumbbell', 'DB-36', 'db-step-up', 'db-step-up', 'Dumbbell', 'Dumbbell Box / Bench Step-Ups', '3 × 10 / leg', 'Compound', 'Beginner', ['quads', 'glutes'], ['hamstrings', 'calves'], [
    'Place your entire working foot flat on a knee-height box or bench.',
    'Lean slightly forward and drive through the elevated heel without pushing off the back foot.',
    'Lower yourself back down over 2–3 seconds under strict single-leg control.'
  ]),
  makeEx('dumbbell', 'DB-37', 'db-sumo-squat', 'db-sumo-squat', 'Dumbbell', 'Dumbbell Wide-Stance Sumo Squat', '3 × 12–15 reps', 'Compound', 'Beginner', ['glutes', 'quads'], ['hamstrings', 'core'], [
    'Take a wide stance with toes turned out 45° and hold a heavy dumbbell hanging between legs.',
    'Push knees wide in line with toes as you squat deep with a vertical torso.',
    'Squeeze glutes and inner thighs (adductors) on the way up.'
  ]),
  makeEx('dumbbell', 'DB-38', 'db-single-leg-rdl', 'db-single-leg-rdl', 'Dumbbell', 'Single-Leg Dumbbell RDL', '3 × 10 / leg', 'Compound', 'Intermediate', ['hamstrings', 'glutes'], ['lowerBack', 'core', 'forearms'], [
    'Balance on one leg with a soft knee bend and reach the back leg straight behind you like a seesaw.',
    'Keep hips square to the floor as the dumbbell travels down to mid-shin.',
    'Drive the standing hip forward to return to upright posture.'
  ]),
  makeEx('dumbbell', 'DB-39', 'db-hip-thrust', 'db-hip-thrust', 'Dumbbell', 'Dumbbell Bench Hip Thrust', '3 × 12–15 reps', 'Compound', 'Beginner', ['glutes'], ['hamstrings', 'core'], [
    'Rest upper back across a bench with a heavy dumbbell held across your hip crease.',
    'Drive through heels to extend hips until thighs and torso form a flat tabletop.',
    'Keep chin tucked and ribs down to isolate the gluteus maximus at peak lockout.'
  ]),
  makeEx('dumbbell', 'DB-40', 'db-calf-raise', 'db-calf-raise', 'Dumbbell', 'Standing Dumbbell Calf Raise', '4 × 15–20 reps', 'Isolation', 'Beginner', ['calves'], ['forearms'], [
    'Stand with balls of your feet on a step or flat platform holding heavy dumbbells.',
    'Lower heels into a deep 2-second stretch, then press up high onto your big toes.',
    'Pause 1 second at peak plantarflexion on every rep.'
  ]),
  makeEx('dumbbell', 'DB-41', 'db-thruster', 'db-thruster', 'Dumbbell', 'Dumbbell Full-Body Thrusters', '3 × 10–12 reps', 'Compound', 'Intermediate', ['quads', 'glutes', 'frontDelts'], ['triceps', 'core'], [
    'Hold dumbbells at shoulder height and descend into a full front squat.',
    'Drive explosively out of the bottom and transfer leg momentum directly into an overhead press.',
    'Lower weights back to shoulders smoothly as you descend into the next rep.'
  ]),
  makeEx('dumbbell', 'DB-42', 'db-devils-press', 'db-devils-press', 'Dumbbell', "Dumbbell Devil's Press", '3 × 8–10 reps', 'Compound', 'Advanced', ['core', 'glutes', 'frontDelts', 'pecs'], ['hamstrings', 'triceps', 'lats'], [
    'Perform a chest-to-floor burpee holding hex dumbbells, then jump feet wide.',
    'Hike the dumbbells between your legs and snap hips to swing them straight overhead in one motion.',
    'High-output full-body conditioning combining a burpee, press, and double snatch.'
  ]),
  makeEx('dumbbell', 'DB-43', 'db-russian-twist', 'db-russian-twist', 'Dumbbell', 'Weighted Dumbbell Russian Twist', '3 × 20 total reps', 'Core & Mobility', 'Beginner', ['core'], ['forearms'], [
    'Sit in a V-sit position with torso leaned back 45° and knees bent.',
    'Hold one dumbbell at chest height and rotate your ribcage side-to-side.',
    'Move from your obliques rather than just swinging your arms.'
  ]),
  makeEx('dumbbell', 'DB-44', 'db-side-bend', 'db-side-bend', 'Dumbbell', 'Standing Dumbbell Oblique Side Bend', '3 × 15 / side', 'Isolation', 'Beginner', ['core'], ['forearms', 'lowerBack'], [
    'Hold a single dumbbell in one hand and stand tall with feet hip-width apart.',
    'Allow the dumbbell to slide down the outside of your thigh by laterally flexing your spine.',
    'Contract the opposite obliques and quadratus lumborum to pull your torso upright.'
  ]),
  makeEx('dumbbell', 'DB-45', 'db-woodchopper', 'db-woodchopper', 'Dumbbell', 'Dumbbell Rotational Woodchopper', '3 × 12 / side', 'Core & Mobility', 'Beginner', ['core', 'frontDelts'], ['glutes', 'quads'], [
    'Hold one dumbbell with both hands near your outside knee in a quarter squat.',
    'Pivot your back foot and drive diagonally across your body to lift the bell overhead.',
    'Control the diagonal return path with braced obliques.'
  ]),

  /* ==========================================================================
     SECTION 2: BARBELL EXERCISES (35 Exercises)
     ========================================================================== */
  makeEx('barbell', 'BB-01', 'bb-back-squat', 'bb-back-squat', 'Barbell', 'Barbell High-Bar Back Squat', '4 × 6–8 reps', 'Compound', 'Intermediate', ['quads', 'glutes'], ['hamstrings', 'lowerBack', 'core'], [
    'Rest the barbell across your upper traps, pulling down on the bar to engage lats.',
    'Take a 360° diaphragmatic breath and descend until hip crease passes below knees.',
    'Keep knees tracking over toes and drive chest and hips up together out of the hole.'
  ]),
  makeEx('barbell', 'BB-02', 'bb-low-bar-squat', 'bb-low-bar-squat', 'Barbell', 'Barbell Low-Bar Powerlifting Squat', '4 × 5 reps', 'Compound', 'Intermediate', ['glutes', 'quads', 'hamstrings'], ['lowerBack', 'core'], [
    'Shelf the barbell slightly lower across the rear deltoids with a proud, braced back.',
    'Sit hips further back with a slightly more inclined torso angle to recruit maximum posterior chain.',
    'Drive hips straight up out of the bottom while maintaining upper-back tightness.'
  ]),
  makeEx('barbell', 'BB-03', 'bb-front-squat', 'bb-front-squat', 'Barbell', 'Barbell Clean-Grip Front Squat', '4 × 6–8 reps', 'Compound', 'Intermediate', ['quads', 'core'], ['glutes', 'upperBack'], [
    'Rack the barbell across your front deltoids with fingertips under the bar and elbows high.',
    'Maintain a vertical torso as you squat deep—high elbows prevent the bar from rolling forward.',
    'Places tremendous demand on the quadriceps and thoracic extensors.'
  ]),
  makeEx('barbell', 'BB-04', 'bb-zercher-squat', 'bb-zercher-squat', 'Barbell', 'Barbell Zercher Squat', '3 × 6–8 reps', 'Compound', 'Advanced', ['quads', 'glutes', 'core', 'upperBack'], ['biceps', 'lowerBack'], [
    'Cradle the barbell in the crooks of your elbows with knuckles clasped tightly together.',
    'Squat deep until elbows pass between your knees while bracing your entire anterior core.',
    'Stand up powerfully—unmatched for upper-back, core, and quad ruggedness.'
  ]),
  makeEx('barbell', 'BB-05', 'bb-box-squat', 'bb-box-squat', 'Barbell', 'Barbell Parallel Box Squat', '4 × 5–8 reps', 'Compound', 'Intermediate', ['glutes', 'hamstrings', 'quads'], ['lowerBack', 'core'], [
    'Sit hips back with vertical shins until you pause gently on a parallel box.',
    'Keep your core 100% braced on the box (do not rock or relax spinal tension).',
    'Explode upward from the dead-stop pause to build concentric starting strength.'
  ]),
  makeEx('barbell', 'BB-06', 'bb-overhead-squat', 'bb-overhead-squat', 'Barbell', 'Barbell Snatch-Grip Overhead Squat', '3 × 5–8 reps', 'Compound', 'Advanced', ['quads', 'glutes', 'frontDelts', 'sideDelts'], ['upperBack', 'core', 'lowerBack'], [
    'Hold the barbell locked out overhead with a wide snatch grip and active upward shoulder press.',
    'Descend into a full squat while keeping the bar stacked directly over your mid-foot.',
    'The ultimate test of ankle, hip, and thoracic mobility paired with full-body stability.'
  ]),
  makeEx('barbell', 'BB-07', 'bb-hack-squat', 'bb-hack-squat', 'Barbell', 'Barbell Behind-the-Back Hack Squat', '3 × 8–10 reps', 'Compound', 'Intermediate', ['quads'], ['glutes', 'forearms', 'core'], [
    'Stand in front of the barbell and grip it behind your calves/hamstrings.',
    'Keep torso upright and drive knees forward as you pull the bar up the back of your legs.',
    'Old-school quad builder invented by George Hackenschmidt.'
  ]),
  makeEx('barbell', 'BB-08', 'bb-lunge', 'bb-lunge', 'Barbell', 'Barbell Back-Rack Reverse Lunge', '3 × 8 / leg', 'Compound', 'Intermediate', ['quads', 'glutes'], ['hamstrings', 'core', 'lowerBack'], [
    'Secure the barbell across your upper traps just like a back squat.',
    'Step backward into a controlled lunge while keeping your torso tall and hips square.',
    'Drive through the lead heel to return to the starting position.'
  ]),
  makeEx('barbell', 'BB-09', 'bb-split-squat', 'bb-split-squat', 'Barbell', 'Barbell Bulgarian Split Squat', '3 × 8 / leg', 'Compound', 'Advanced', ['quads', 'glutes'], ['hamstrings', 'core'], [
    'Elevate your rear foot on a bench with a loaded barbell across your upper back.',
    'Descend under strict control to full single-leg depth.',
    'Drive straight up to build unilateral leg size and hip stability.'
  ]),
  makeEx('barbell', 'BB-10', 'bb-deadlift', 'bb-deadlift', 'Barbell', 'Barbell Conventional Deadlift', '3 × 5–6 reps', 'Compound', 'Advanced', ['hamstrings', 'glutes', 'lowerBack'], ['lats', 'quads', 'forearms', 'upperBack'], [
    'Align barbell over mid-foot, grip just outside shins, and pull slack out of the bar.',
    'Push the floor away with your legs while keeping the bar dragging close up the shins.',
    'Lock out by driving hips into the bar and standing tall without hyperextending spine.'
  ]),
  makeEx('barbell', 'BB-11', 'bb-sumo-deadlift', 'bb-sumo-deadlift', 'Barbell', 'Barbell Wide-Stance Sumo Deadlift', '3 × 5–6 reps', 'Compound', 'Advanced', ['glutes', 'quads', 'hamstrings'], ['lowerBack', 'forearms', 'upperBack'], [
    'Take a wide stance with toes angled out 45° and grip the bar inside your knees.',
    'Wedge hips close to the bar with a tall chest and push knees wide.',
    'Drive the floor apart with your feet to lock out hips and knees simultaneously.'
  ]),
  makeEx('barbell', 'BB-12', 'bb-rdl', 'bb-rdl', 'Barbell', 'Barbell Romanian Deadlift (RDL)', '3 × 8–10 reps', 'Compound', 'Intermediate', ['hamstrings', 'glutes'], ['lowerBack', 'lats', 'forearms'], [
    'Unrack at hip height, unlock knees 15°, and push hips straight backward.',
    'Keep lats engaged so the barbell slides directly along your thighs and upper shins.',
    'Reverse the movement as soon as your hips stop moving backward.'
  ]),
  makeEx('barbell', 'BB-13', 'bb-stiff-leg-dl', 'bb-stiff-leg-dl', 'Barbell', 'Barbell Stiff-Leg Deadlift', '3 × 8–10 reps', 'Compound', 'Intermediate', ['hamstrings', 'lowerBack'], ['glutes', 'forearms'], [
    'Start each rep from the floor with legs nearly straight and hips high.',
    'Places maximum lengthen-range stretch on the hamstrings and spinal erectors.',
    'Maintain a braced neutral spine from floor to lockout.'
  ]),
  makeEx('barbell', 'BB-14', 'bb-rack-pull', 'bb-rack-pull', 'Barbell', 'Barbell Elevated Rack Pull', '3 × 6–8 reps', 'Compound', 'Intermediate', ['upperBack', 'lowerBack', 'glutes'], ['lats', 'forearms', 'hamstrings'], [
    'Set safety pins just below or above the kneecap inside a power rack.',
    'Pull the heavy barbell to full lockout, squeezing traps, lats, and glutes hard at the top.',
    'Builds tremendous upper-back thickness and lockout strength.'
  ]),
  makeEx('barbell', 'BB-15', 'bb-hip-thrust', 'bb-hip-thrust', 'Barbell', 'Barbell Padded Hip Thrust', '4 × 8–12 reps', 'Compound', 'Beginner', ['glutes'], ['hamstrings', 'core', 'quads'], [
    'Position upper back against a bench and roll a padded barbell over your hip crease.',
    'Drive through heels to full hip extension with shins vertical at the top.',
    'Hold peak glute squeeze for 1–2 seconds with chin tucked.'
  ]),
  makeEx('barbell', 'BB-16', 'bb-glute-bridge', 'bb-glute-bridge', 'Barbell', 'Barbell Floor Glute Bridge', '3 × 10–12 reps', 'Compound', 'Beginner', ['glutes'], ['hamstrings', 'core'], [
    'Lie flat on the floor mat with knees bent and padded barbell over hips.',
    'Bridge hips up until knees, hips, and shoulders form a straight diagonal line.',
    'Shortened range of motion isolates the glutes with minimal quad involvement.'
  ]),
  makeEx('barbell', 'BB-17', 'bb-good-morning', 'bb-good-morning', 'Barbell', 'Barbell Good Morning', '3 × 8–10 reps', 'Compound', 'Intermediate', ['hamstrings', 'lowerBack', 'glutes'], ['core', 'upperBack'], [
    'Place the barbell across your back-squat shelf and unlock knees slightly.',
    'Hinge hips far backward until your torso approaches 30°–45° above parallel.',
    'Drive hips forward to stand tall—strengthens the entire posterior chain for squats and deadlifts.'
  ]),
  makeEx('barbell', 'BB-18', 'bb-bench-press', 'bb-bench-press', 'Barbell', 'Barbell Flat Bench Press', '4 × 6–10 reps', 'Compound', 'Intermediate', ['pecs', 'triceps', 'frontDelts'], ['core'], [
    'Plant feet firmly on the floor and retract shoulder blades into the flat bench pad.',
    'Lower the bar under control to your lower sternum with forearms vertical.',
    'Press the bar slightly back toward the rack until elbows lock out over shoulders.'
  ]),
  makeEx('barbell', 'BB-19', 'bb-incline-bench', 'bb-incline-bench', 'Barbell', 'Barbell Incline Bench Press', '4 × 8–10 reps', 'Compound', 'Intermediate', ['pecs', 'frontDelts'], ['triceps'], [
    'Set bench to a 30° incline and grip the bar slightly wider than shoulder-width.',
    'Lower the bar smoothly to your upper chest just below the clavicles.',
    'Drive straight up to build upper-chest shelf and anterior deltoid strength.'
  ]),
  makeEx('barbell', 'BB-20', 'bb-decline-bench', 'bb-decline-bench', 'Barbell', 'Barbell Decline Bench Press', '3 × 8–10 reps', 'Compound', 'Intermediate', ['pecs', 'triceps'], ['frontDelts'], [
    'Lie on a 15° decline bench with feet hooked securely.',
    'Lower the bar to the lower sternum with elbows tucked ~45°.',
    'Press to lockout—reduces shoulder strain while overloading the lower pectorals.'
  ]),
  makeEx('barbell', 'BB-21', 'bb-close-grip-bench', 'bb-close-grip-bench', 'Barbell', 'Close-Grip Barbell Bench Press', '3 × 8–10 reps', 'Compound', 'Intermediate', ['triceps', 'pecs'], ['frontDelts'], [
    'Grip the barbell shoulder-width apart (do not put hands touching, which strains wrists).',
    'Keep elbows tucked close to your ribs as you lower the bar to your lower chest.',
    'Press explosively to lockout for heavy compound tricep overload.'
  ]),
  makeEx('barbell', 'BB-22', 'bb-floor-press', 'bb-floor-press', 'Barbell', 'Barbell Floor Press', '3 × 6–8 reps', 'Compound', 'Intermediate', ['triceps', 'pecs'], ['frontDelts', 'core'], [
    'Lie flat on the floor inside a rack and unrack the barbell over mid-chest.',
    'Lower until your triceps rest briefly on the floor to eliminate stretch-reflex momentum.',
    'Press powerfully to lockout to build raw mid-range and tricep pressing power.'
  ]),
  makeEx('barbell', 'BB-23', 'bb-bent-row', 'bb-bent-row', 'Barbell', 'Barbell Bent-Over Pendlay Row', '3 × 8–10 reps', 'Compound', 'Intermediate', ['lats', 'upperBack'], ['rearDelts', 'biceps', 'lowerBack'], [
    'Hinge torso nearly parallel to the floor with hamstrings loaded and spine neutral.',
    'Row the barbell explosively into your lower sternum / upper abdomen.',
    'Control the eccentric descent to full arm extension while maintaining torso angle.'
  ]),
  makeEx('barbell', 'BB-24', 'bb-yates-row', 'bb-yates-row', 'Barbell', 'Barbell Underhand Yates Row', '3 × 8–12 reps', 'Compound', 'Intermediate', ['lats', 'biceps'], ['upperBack', 'lowerBack', 'rearDelts'], [
    'Take a shoulder-width supinated (underhand) grip and hinge to a ~60° torso angle.',
    'Pull the bar along your thighs into your lower waist, driving elbows straight back.',
    'Maximizes lower-lat and bicep recruitment.'
  ]),
  makeEx('barbell', 'BB-25', 'bb-landmine-row', 'bb-landmine-row', 'Barbell', 'Barbell T-Bar / Landmine Row', '4 × 8–12 reps', 'Compound', 'Intermediate', ['lats', 'upperBack'], ['rearDelts', 'biceps', 'lowerBack'], [
    'Straddle a landmine-anchored barbell and hinge hips back to 45°.',
    'Pull the loaded sleeve up to your chest while squeezing shoulder blades together.',
    'Natural arc path provides constant tension across the entire mid-back and lats.'
  ]),
  makeEx('barbell', 'BB-26', 'bb-shrug', 'bb-shrug', 'Barbell', 'Barbell Power Shrug', '4 × 10–15 reps', 'Isolation', 'Beginner', ['upperBack'], ['forearms', 'lowerBack'], [
    'Hold a loaded barbell in front of thighs with a double-overhand or strapped grip.',
    'Shrug shoulders straight up toward your ears and pause 1 second at the top.',
    'Lower under control without rolling shoulders.'
  ]),
  makeEx('barbell', 'BB-27', 'bb-overhead-press', 'bb-overhead-press', 'Barbell', 'Standing Barbell Military Press', '3 × 6–8 reps', 'Compound', 'Intermediate', ['frontDelts', 'sideDelts', 'triceps'], ['upperBack', 'core'], [
    'Start with the bar resting on the front deltoids / clavicles and elbows slightly forward.',
    'Tuck chin slightly back as the bar clears your forehead, then push head "through the window".',
    'Keep quads, glutes, and abs locked tight to form a rigid pillar from floor to bar.'
  ]),
  makeEx('barbell', 'BB-28', 'bb-push-press', 'bb-push-press', 'Barbell', 'Barbell Explosive Push Press', '4 × 5–6 reps', 'Compound', 'Intermediate', ['frontDelts', 'sideDelts', 'triceps'], ['quads', 'glutes', 'core'], [
    'Dip knees 4 inches with an upright torso, then drive violently through the floor.',
    'Use the leg drive impulse to launch the heavy barbell overhead to lockout.',
    'Lower back to the front rack under control to build total-body overhead power.'
  ]),
  makeEx('barbell', 'BB-29', 'bb-upright-row', 'bb-upright-row', 'Barbell', 'Barbell Shoulder-Width Upright Row', '3 × 10–12 reps', 'Compound', 'Intermediate', ['sideDelts', 'upperBack'], ['frontDelts', 'biceps', 'forearms'], [
    'Grip the barbell shoulder-width apart and pull elbows upward to shoulder level.',
    'Keep the bar close to your body and stop when upper arms are parallel to the floor.',
    'Targets the lateral deltoids and upper trapezius simultaneously.'
  ]),
  makeEx('barbell', 'BB-30', 'bb-bicep-curl', 'bb-bicep-curl', 'Barbell', 'Standing Barbell / EZ-Bar Bicep Curl', '3 × 8–12 reps', 'Isolation', 'Beginner', ['biceps'], ['forearms', 'frontDelts'], [
    'Grip the barbell or cambered EZ-bar at shoulder width with elbows pinned to your sides.',
    'Curl the bar in a smooth arc up to chest height without leaning your lower back.',
    'Lower slowly over 3 seconds to full extension.'
  ]),
  makeEx('barbell', 'BB-31', 'bb-reverse-curl', 'bb-reverse-curl', 'Barbell', 'Barbell Overhand Reverse Curl', '3 × 10–15 reps', 'Isolation', 'Beginner', ['forearms', 'biceps'], [], [
    'Take a pronated (palms-down) shoulder-width grip on the barbell.',
    'Curl the bar upward while keeping wrists straight and elbows tucked.',
    'Directly targets the brachioradialis and wrist extensors for thick forearms.'
  ]),
  makeEx('barbell', 'BB-32', 'bb-skullcrusher', 'bb-skullcrusher', 'Barbell', 'Barbell / EZ-Bar Lying Skullcrusher', '3 × 10–12 reps', 'Isolation', 'Intermediate', ['triceps'], ['forearms'], [
    'Lie on a flat bench holding an EZ-bar or barbell angled slightly behind vertical.',
    'Lower the bar toward your forehead or just behind the crown of your head by bending elbows.',
    'Extend elbows back up without moving your upper arms.'
  ]),
  makeEx('barbell', 'BB-33', 'bb-power-clean', 'bb-power-clean', 'Barbell', 'Barbell Power Clean', '4 × 3–5 reps', 'Compound', 'Advanced', ['glutes', 'hamstrings', 'upperBack', 'quads'], ['calves', 'core', 'frontDelts', 'forearms'], [
    'Pull the bar smoothly from the floor to mid-thigh, then explosively triple-extend hips, knees, and ankles.',
    'Shrug and pull yourself under the bar, catching it cleanly on your front deltoid rack with high elbows.',
    'Stand tall to complete the lift—premier builder of athletic rate-of-force development.'
  ]),
  makeEx('barbell', 'BB-34', 'bb-calf-raise', 'bb-calf-raise', 'Barbell', 'Standing Barbell Calf Raise', '4 × 15–20 reps', 'Isolation', 'Beginner', ['calves'], ['core', 'upperBack'], [
    'Rack the barbell across your upper back and stand with toes on weight plates or a block.',
    'Press high onto the balls of your feet and hold peak contraction for 1–2 seconds.',
    'Control the lowering phase for a full Achilles and gastrocnemius stretch.'
  ]),
  makeEx('barbell', 'BB-35', 'bb-ab-rollout', 'bb-ab-rollout', 'Barbell', 'Barbell Ab Rollout', '3 × 8–12 reps', 'Core & Mobility', 'Intermediate', ['core', 'lats'], ['frontDelts', 'triceps', 'glutes'], [
    'Kneel behind a barbell loaded with round plates and grip shoulder-width apart.',
    'Lock glutes and abs into posterior pelvic tilt as you roll the bar forward.',
    'Pull the bar back to your knees using your lats and rectus abdominis.'
  ]),

  /* ==========================================================================
     SECTION 3: KETTLEBELL EXERCISES (26 Exercises)
     ========================================================================== */
  makeEx('kettlebell', 'KB-01', 'kb-swing', 'kb-swing', 'Kettlebell', 'Two-Hand Kettlebell Swing', '4 × 15–20 reps', 'Compound', 'Intermediate', ['glutes', 'hamstrings', 'lowerBack'], ['core', 'forearms', 'frontDelts'], [
    'Hike the kettlebell high between your thighs like a football snap—hinge, do not squat.',
    'Snap hips forward explosively into a standing plank; let the bell float to chest height.',
    'Wait until wrists nearly touch your hips before hinging back for the next rep.'
  ]),
  makeEx('kettlebell', 'KB-02', 'kb-single-arm-swing', 'kb-single-arm-swing', 'Kettlebell', 'Single-Arm Kettlebell Swing', '3 × 10 / arm', 'Compound', 'Intermediate', ['glutes', 'hamstrings', 'core'], ['lowerBack', 'forearms', 'upperBack'], [
    'Hike and swing the kettlebell with one hand while shadowing with your free arm.',
    'Pack your working shoulder into its socket and resist torso rotation at the bottom and top.',
    'Builds anti-rotational core strength alongside explosive hip power.'
  ]),
  makeEx('kettlebell', 'KB-03', 'kb-american-swing', 'kb-american-swing', 'Kettlebell', 'American Overhead Kettlebell Swing', '3 × 12–15 reps', 'Compound', 'Intermediate', ['glutes', 'hamstrings', 'frontDelts', 'upperBack'], ['core', 'lowerBack'], [
    'Drive the kettlebell from the hip hinge all the way to overhead lockout with ears between arms.',
    'Keep ribs braced at the top so the overhead finish comes from shoulders and thoracic extension.',
    'Guide the bell back down through the hip hinge smoothly.'
  ]),
  makeEx('kettlebell', 'KB-04', 'kb-sumo-deadlift', 'kb-sumo-deadlift', 'Kettlebell', 'Kettlebell Sumo Deadlift', '3 × 12–15 reps', 'Compound', 'Beginner', ['glutes', 'hamstrings', 'quads'], ['lowerBack', 'core', 'forearms'], [
    'Stand with feet wide and the kettlebell centered directly between your ankles.',
    'Hinge hips back, grip the handle, and break the handle in half to engage your lats.',
    'Stand tall by driving heels into the floor.'
  ]),
  makeEx('kettlebell', 'KB-05', 'kb-single-leg-rdl', 'kb-single-leg-rdl', 'Kettlebell', 'Kettlebell Single-Leg RDL', '3 × 10 / leg', 'Compound', 'Intermediate', ['hamstrings', 'glutes'], ['core', 'lowerBack', 'forearms'], [
    'Hold the kettlebell in the hand opposite your standing leg.',
    'Hinge at the standing hip while reaching your free leg straight back in line with your torso.',
    'Return to standing by squeezing the glute and hamstring of the planted leg.'
  ]),
  makeEx('kettlebell', 'KB-06', 'kb-goblet-squat', 'kb-goblet-squat', 'Kettlebell', 'Kettlebell Goblet Squat', '3 × 10–12 reps', 'Compound', 'Beginner', ['quads', 'glutes'], ['core', 'upperBack'], [
    'Hold the kettlebell by the horns close to your chest with elbows pointing straight down.',
    'Descend into a deep squat while prying knees gently outward with your elbows.',
    'Maintain an upright spine and drive straight up through the whole foot.'
  ]),
  makeEx('kettlebell', 'KB-07', 'kb-front-rack-squat', 'kb-front-rack-squat', 'Kettlebell', 'Double Kettlebell Front Rack Squat', '4 × 8–10 reps', 'Compound', 'Intermediate', ['quads', 'glutes', 'core'], ['upperBack', 'lowerBack'], [
    'Clean two kettlebells into the front rack position with forearms vertical and wrists straight.',
    'Breathe behind the shield (maintain abdominal tension) as you squat deep.',
    'Drive up powerfully—anterior load heavily recruits quads and upper-back stabilizers.'
  ]),
  makeEx('kettlebell', 'KB-08', 'kb-cossack-squat', 'kb-cossack-squat', 'Kettlebell', 'Kettlebell Lateral Cossack Squat', '3 × 8 / side', 'Compound', 'Intermediate', ['quads', 'glutes'], ['hamstrings', 'calves', 'core'], [
    'Take a very wide stance holding a kettlebell at chest height.',
    'Shift hips laterally into a deep squat on one leg while keeping the opposite leg straight with toes pulled up.',
    'Improves hip mobility, adductor strength, and frontal-plane knee stability.'
  ]),
  makeEx('kettlebell', 'KB-09', 'kb-tactical-lunge', 'kb-tactical-lunge', 'Kettlebell', 'Kettlebell Pass-Through Tactical Lunge', '3 × 10 / leg', 'Compound', 'Intermediate', ['quads', 'glutes'], ['hamstrings', 'core', 'forearms'], [
    'Step backward into a reverse lunge while passing the kettlebell underneath your front thigh.',
    'Stand tall and alternate legs on the next repetition.',
    'Challenges single-leg balance and anti-lateral-flexion core control.'
  ]),
  makeEx('kettlebell', 'KB-10', 'kb-overhead-squat', 'kb-overhead-squat', 'Kettlebell', 'Single-Arm Kettlebell Overhead Squat', '3 × 6 / arm', 'Compound', 'Advanced', ['quads', 'glutes', 'frontDelts', 'core'], ['upperBack', 'sideDelts'], [
    'Lock one kettlebell out overhead with bicep by your ear and wrist straight.',
    'Keep the overhead arm vertical as you descend into a full-depth squat.',
    'Demands exceptional thoracic extension and shoulder stability.'
  ]),
  makeEx('kettlebell', 'KB-11', 'kb-clean-press', 'kb-clean-press', 'Kettlebell', 'Single-Arm Kettlebell Clean & Press', '3 × 8 / arm', 'Compound', 'Intermediate', ['frontDelts', 'sideDelts', 'triceps', 'core'], ['glutes', 'hamstrings', 'lats'], [
    'Clean the bell smoothly into the front rack position with wrist straight and thumb at collarbone.',
    'Brace your obliques against the offset load and press the bell vertically overhead.',
    'Lower back to the rack with control before cycling the next repetition.'
  ]),
  makeEx('kettlebell', 'KB-12', 'kb-double-press', 'kb-double-press', 'Kettlebell', 'Double Kettlebell Military Press', '4 × 6–8 reps', 'Compound', 'Intermediate', ['frontDelts', 'sideDelts', 'triceps'], ['core', 'upperBack', 'glutes'], [
    'Clean two kettlebells into the rack position and squeeze glutes and quads tight.',
    'Press both bells overhead to lockout while keeping ribs stacked over your pelvis.',
    'Pull the bells actively back down into the rack using your lats.'
  ]),
  makeEx('kettlebell', 'KB-13', 'kb-push-press', 'kb-push-press', 'Kettlebell', 'Kettlebell Push Press & Jerk', '3 × 8 / arm', 'Compound', 'Intermediate', ['frontDelts', 'sideDelts', 'triceps', 'quads'], ['glutes', 'core', 'calves'], [
    'Dip knees slightly and drive through heels to launch the kettlebell from rack to overhead.',
    'Lock the elbow out crisp overhead while absorbing the force with a braced core.',
    'Allows you to handle heavier bells and train explosive triple extension.'
  ]),
  makeEx('kettlebell', 'KB-14', 'kb-snatch', 'kb-snatch', 'Kettlebell', 'Single-Arm Kettlebell Snatch', '4 × 10 / arm', 'Compound', 'Advanced', ['glutes', 'hamstrings', 'frontDelts', 'upperBack'], ['core', 'lowerBack', 'forearms'], [
    'Hike the kettlebell between legs and drive hips explosively to pull the bell close to your body.',
    'Punch your hand smoothly through the handle at head height so the bell lands softly overhead without banging your wrist.',
    'The "Tsar of Kettlebell Lifts" for full-body power and VO2 max conditioning.'
  ]),
  makeEx('kettlebell', 'KB-15', 'kb-bottoms-up-press', 'kb-bottoms-up-press', 'Kettlebell', 'Kettlebell Bottoms-Up Overhead Press', '3 × 6–8 / arm', 'Compound', 'Advanced', ['frontDelts', 'forearms', 'core'], ['sideDelts', 'triceps', 'upperBack'], [
    'Clean the kettlebell upside-down so the heavy sphere balances directly above the handle.',
    'Crush the handle with maximum grip force to keep the bell from tipping as you press overhead.',
    'Unrivaled for rotator cuff irradiation, grip strength, and shoulder stability.'
  ]),
  makeEx('kettlebell', 'KB-16', 'kb-row', 'kb-row', 'Kettlebell', 'Kettlebell Bent-Over Gorilla Row', '3 × 10–12 reps', 'Compound', 'Intermediate', ['lats', 'upperBack'], ['biceps', 'rearDelts', 'core', 'lowerBack'], [
    'Set a wide, athletic hip-hinge stance over the kettlebell with torso braced.',
    'Row the handle toward your lower ribs while keeping shoulders square to the floor.',
    'Pause briefly at peak contraction before lowering smoothly.'
  ]),
  makeEx('kettlebell', 'KB-17', 'kb-renegade-row', 'kb-renegade-row', 'Kettlebell', 'Kettlebell Plank Row', '3 × 8 / side', 'Compound', 'Advanced', ['core', 'lats'], ['pecs', 'triceps', 'upperBack'], [
    'Set a strong wide-stance plank and row the kettlebell up to your hip crease.',
    'Keep pelvis completely level against rotational torque.',
    'Lower with control and switch sides.'
  ]),
  makeEx('kettlebell', 'KB-18', 'kb-halo', 'kb-halo', 'Kettlebell', 'Kettlebell Shoulder Halo', '3 × 10 / direction', 'Core & Mobility', 'Beginner', ['frontDelts', 'sideDelts', 'rearDelts', 'core'], ['upperBack', 'triceps'], [
    'Hold the kettlebell upside-down by the horns at chest height with ribs braced.',
    'Circle the bell tightly around your head like a halo, skimming past the back of your neck.',
    'Mobilizes the thoracic spine and glenohumeral joint while firing the core.'
  ]),
  makeEx('kettlebell', 'KB-19', 'kb-turkish-getup', 'kb-turkish-getup', 'Kettlebell', 'Kettlebell Turkish Get-Up (TGU)', '3 × 3 / side', 'Compound', 'Advanced', ['core', 'frontDelts', 'glutes', 'quads'], ['upperBack', 'triceps', 'hamstrings'], [
    'Lie on your back with the kettlebell locked out vertically over one shoulder.',
    'Keep eyes on the bell as you transition from roll-to-elbow, tall-sit, hip-sweep, half-kneeling, to standing.',
    'Reverse every step under control—builds 360° shoulder stability and total-body linkage.'
  ]),
  makeEx('kettlebell', 'KB-20', 'kb-windmill', 'kb-windmill', 'Kettlebell', 'Kettlebell Overhead Windmill', '3 × 6 / side', 'Core & Mobility', 'Advanced', ['core', 'glutes', 'hamstrings'], ['frontDelts', 'upperBack', 'lowerBack'], [
    'Lock the kettlebell overhead and turn both feet 45° away from the loaded side.',
    'Push the loaded hip backward and slide your free hand down the inside of your front leg.',
    'Keep the overhead arm vertical to train obliques, hip hinge, and thoracic rotation.'
  ]),
  makeEx('kettlebell', 'KB-21', 'kb-floor-press', 'kb-floor-press', 'Kettlebell', 'Kettlebell Single/Double Floor Press', '3 × 8–12 reps', 'Compound', 'Beginner', ['pecs', 'triceps'], ['frontDelts', 'core', 'forearms'], [
    'Lie flat on the floor mat with the kettlebell resting on the outside of your forearm.',
    'Lower until your tricep touches the mat, then press vertically to lockout.',
    'Offset center of mass recruits extra wrist and shoulder stabilizers.'
  ]),
  makeEx('kettlebell', 'KB-22', 'kb-horn-curl', 'kb-horn-curl', 'Kettlebell', 'Kettlebell Goblet Horn Bicep Curl', '3 × 12–15 reps', 'Isolation', 'Beginner', ['biceps', 'forearms'], ['core'], [
    'Grip the sides of the kettlebell handle (the horns) with both hands.',
    'Keep elbows pinned to your ribs as you curl the bell from thighs to chin.',
    'Lower slowly to a full bicep stretch.'
  ]),
  makeEx('kettlebell', 'KB-23', 'kb-overhead-tricep', 'kb-overhead-tricep', 'Kettlebell', 'Kettlebell Overhead Tricep Extension', '3 × 12–15 reps', 'Isolation', 'Beginner', ['triceps'], ['core', 'forearms'], [
    'Hold the kettlebell by the horns behind your head with elbows pointed forward.',
    'Extend elbows straight overhead to full lockout without flaring ribs.',
    'Great finisher for the long head of the triceps.'
  ]),
  makeEx('kettlebell', 'KB-24', 'kb-farmers-carry', 'kb-farmers-carry', 'Kettlebell', 'Kettlebell Suitcase & Rack Carry', '3 × 40m / side', 'Compound', 'Beginner', ['core', 'forearms', 'upperBack'], ['glutes', 'quads', 'calves'], [
    'Hold a heavy kettlebell in one hand at your side (Suitcase) or at chest height (Rack).',
    'Walk tall with level shoulders—resist leaning toward or away from the weight.',
    'Fires the quadratus lumborum and obliques intensely.'
  ]),
  makeEx('kettlebell', 'KB-25', 'kb-waiter-carry', 'kb-waiter-carry', 'Kettlebell', "Kettlebell Overhead Waiter's Walk", '3 × 30m / arm', 'Core & Mobility', 'Intermediate', ['frontDelts', 'sideDelts', 'core', 'upperBack'], ['triceps', 'forearms'], [
    'Press one kettlebell overhead with bicep near your ear and walk slowly forward.',
    'Keep wrist neutral and shoulder blades packed down and back.',
    'Builds bullet-proof overhead stability.'
  ]),
  makeEx('kettlebell', 'KB-26', 'kb-thruster', 'kb-thruster', 'Kettlebell', 'Kettlebell Squat-to-Press Thruster', '3 × 10–12 reps', 'Compound', 'Intermediate', ['quads', 'glutes', 'frontDelts'], ['triceps', 'core'], [
    'Squat deep with one or two kettlebells in the front rack position.',
    'Drive out of the squat and press the bells overhead in one fluid sequence.',
    'High-metabolic full-body strength builder.'
  ]),

  /* ==========================================================================
     SECTION 4: BODYWEIGHT EXERCISES (30 Exercises)
     ========================================================================== */
  makeEx('bodyweight', 'BW-01', 'bw-pushup', 'bw-pushup', 'Bodyweight', 'Strict Full-Range Push-Ups', '3 × 12–20 reps', 'Compound', 'Beginner', ['pecs', 'triceps'], ['frontDelts', 'core'], [
    'Set hands slightly wider than shoulders and screw palms into the mat.',
    'Keep a straight line from head to heels—glutes and abs braced—as chest touches near the floor.',
    'Press all the way to protraction at the top without letting hips sag.'
  ]),
  makeEx('bodyweight', 'BW-02', 'bw-diamond-pushup', 'bw-diamond-pushup', 'Bodyweight', 'Diamond (Close-Grip) Tricep Push-Ups', '3 × 10–15 reps', 'Compound', 'Intermediate', ['triceps', 'pecs'], ['frontDelts', 'core'], [
    'Place hands close together under your sternum forming a diamond shape with thumbs and index fingers.',
    'Lower your chest to your hands while keeping elbows tucked close to your ribs.',
    'Press up powerfully—one of the highest EMG activators for the triceps brachii.'
  ]),
  makeEx('bodyweight', 'BW-03', 'bw-decline-pushup', 'bw-decline-pushup', 'Bodyweight', 'Feet-Elevated Decline Push-Ups', '3 × 10–15 reps', 'Compound', 'Intermediate', ['pecs', 'frontDelts'], ['triceps', 'core'], [
    'Elevate your feet on a bench or box and place hands shoulder-width on the floor.',
    'Shifts a greater percentage of bodyweight onto the upper pectorals and anterior deltoids.',
    'Keep core tight so your lower back never arches.'
  ]),
  makeEx('bodyweight', 'BW-04', 'bw-wide-pushup', 'bw-wide-pushup', 'Bodyweight', 'Wide-Grip Chest Push-Ups', '3 × 12–20 reps', 'Compound', 'Beginner', ['pecs'], ['frontDelts', 'triceps', 'core'], [
    'Place hands wider than shoulder-width with fingers angled slightly outward.',
    'Lower chest deep between hands to emphasize outer pectoral stretch.',
    'Squeeze chest together as you press back to the top.'
  ]),
  makeEx('bodyweight', 'BW-05', 'bw-archer-pushup', 'bw-archer-pushup', 'Bodyweight', 'Archer Unilateral Push-Ups', '3 × 6–8 / side', 'Compound', 'Advanced', ['pecs', 'triceps', 'frontDelts'], ['core'], [
    'Take a wide hand stance and shift your torso weight over one working arm while keeping the other arm straight.',
    'Press back up using primarily the loaded side—bridges the gap to one-arm push-ups.',
    'Alternate sides or complete all reps on one side first.'
  ]),
  makeEx('bodyweight', 'BW-06', 'bw-pike-pushup', 'bw-pike-pushup', 'Bodyweight', 'Pike Shoulder Push-Ups', '3 × 8–12 reps', 'Compound', 'Intermediate', ['frontDelts', 'sideDelts', 'triceps'], ['upperBack', 'core'], [
    'Hike hips high into an inverted "V" pike position with hands shoulder-width apart.',
    'Lower the crown of your head forward between your hands to form a tripod.',
    'Press vertically back into the pike to build overhead pressing strength without weights.'
  ]),
  makeEx('bodyweight', 'BW-07', 'bw-handstand-pushup', 'bw-handstand-pushup', 'Bodyweight', 'Wall Handstand Push-Ups (HSPU)', '3 × 5–8 reps', 'Compound', 'Advanced', ['frontDelts', 'sideDelts', 'triceps'], ['upperBack', 'core'], [
    'Kick up into a braced handstand against a wall with glutes and abs locked.',
    'Lower under control until head lightly touches a mat in front of your hands.',
    'Press your full bodyweight back to locked-out arms.'
  ]),
  makeEx('bodyweight', 'BW-08', 'bw-bench-dip', 'bw-bench-dip', 'Bodyweight', 'Bench / Chair Tricep Dips', '3 × 12–15 reps', 'Isolation', 'Beginner', ['triceps'], ['frontDelts', 'pecs'], [
    'Grip the edge of a bench behind your back with legs extended forward.',
    'Slide your back straight down close to the bench until elbows reach 90°.',
    'Press through your palms to lock out the triceps.'
  ]),
  makeEx('bodyweight', 'BW-09', 'bw-pullup', 'bw-pullup', 'Bodyweight', 'Strict Overhand Pull-Ups', '3 × 6–12 reps', 'Compound', 'Intermediate', ['lats', 'biceps', 'upperBack'], ['forearms', 'core', 'rearDelts'], [
    'Start from a dead hang, then depress shoulder blades down and back to initiate the pull.',
    'Drive elbows down toward your hips until your chin clears the bar.',
    'Lower smoothly to a full dead hang to train lats through their full length.'
  ]),
  makeEx('bodyweight', 'BW-10', 'bw-chinup', 'bw-chinup', 'Bodyweight', 'Supinated Underhand Chin-Ups', '3 × 6–12 reps', 'Compound', 'Intermediate', ['biceps', 'lats'], ['upperBack', 'forearms', 'core'], [
    'Grip the overhead bar shoulder-width apart with palms facing toward you (supinated).',
    'Pull your chest all the way up to the bar by driving elbows down and back.',
    'Places the biceps and lower lats in their strongest mechanical line of pull.'
  ]),
  makeEx('bodyweight', 'BW-11', 'bw-neutral-pullup', 'bw-neutral-pullup', 'Bodyweight', 'Neutral-Grip Parallel Pull-Ups', '3 × 8–12 reps', 'Compound', 'Intermediate', ['lats', 'biceps', 'forearms'], ['upperBack', 'core'], [
    'Grip parallel handles with palms facing each other.',
    'Joint-friendly shoulder position that heavily recruits lats, biceps, and brachioradialis.',
    'Control the eccentric lowering for 2–3 seconds.'
  ]),
  makeEx('bodyweight', 'BW-12', 'bw-inverted-row', 'bw-inverted-row', 'Bodyweight', 'Inverted Bodyweight Rows (Australian Pull-Ups)', '3 × 10–15 reps', 'Compound', 'Beginner', ['upperBack', 'lats'], ['rearDelts', 'biceps', 'core'], [
    'Hang underneath a waist-high bar or suspension straps with a rigid straight body line.',
    'Row your sternum to the bar while squeezing shoulder blades together.',
    'Walk feet further forward to increase difficulty or bend knees to scale down.'
  ]),
  makeEx('bodyweight', 'BW-13', 'bw-muscle-up', 'bw-muscle-up', 'Bodyweight', 'Bar Muscle-Up', '3 × 3–5 reps', 'Compound', 'Advanced', ['lats', 'pecs', 'triceps', 'core'], ['biceps', 'upperBack', 'frontDelts', 'forearms'], [
    'Generate an explosive hollow-body pull-up pulling the bar toward your lower chest/waist.',
    'Transition wrists over the bar at the apex and press out into a straight-bar dip lockout.',
    'Advanced calisthenics skill combining explosive upper-body pull and push.'
  ]),
  makeEx('bodyweight', 'BW-14', 'bw-squat', 'bw-squat', 'Bodyweight', 'Bodyweight Tempo Air Squat', '3 × 15–20 reps', 'Compound', 'Beginner', ['quads', 'glutes'], ['hamstrings', 'calves', 'core'], [
    'Reach arms forward as a counterbalance while sitting hips down between your heels.',
    'Use a 3-second lowering tempo and pause 1 second at the bottom to build knee control.',
    'Drive up briskly while keeping knees tracking in line with mid-foot.'
  ]),
  makeEx('bodyweight', 'BW-15', 'bw-bulgarian-split', 'bw-bulgarian-split', 'Bodyweight', 'Bodyweight Bulgarian Split Squat', '3 × 12–15 / leg', 'Compound', 'Beginner', ['quads', 'glutes'], ['hamstrings', 'calves'], [
    'Elevate your rear foot on a couch, chair, or bench behind you.',
    'Lower into a deep single-leg squat while keeping your front foot flat.',
    'High-rep unilateral leg builder requiring zero external equipment.'
  ]),
  makeEx('bodyweight', 'BW-16', 'bw-pistol-squat', 'bw-pistol-squat', 'Bodyweight', 'Single-Leg Pistol Squat', '3 × 5 / leg', 'Compound', 'Advanced', ['quads', 'glutes', 'core'], ['hamstrings', 'calves'], [
    'Balance on one leg while extending your non-working leg straight out in front of you.',
    'Sit all the way down into a full-depth single-leg squat with arms reaching forward.',
    'Drive through your mid-foot to stand back up on one leg.'
  ]),
  makeEx('bodyweight', 'BW-17', 'bw-sissy-squat', 'bw-sissy-squat', 'Bodyweight', 'Bodyweight Sissy Squat (Quad Isolation)', '3 × 10–15 reps', 'Isolation', 'Intermediate', ['quads'], ['core', 'calves'], [
    'Rise onto the balls of your feet and lock hips and torso into a straight line.',
    'Lean backward by bending only at the knees to place an intense stretch on the rectus femoris.',
    'Extend knees to pull yourself back up (hold a post for balance if needed).'
  ]),
  makeEx('bodyweight', 'BW-18', 'bw-lunge', 'bw-lunge', 'Bodyweight', 'Bodyweight Walking & Reverse Lunges', '3 × 15 / leg', 'Compound', 'Beginner', ['quads', 'glutes'], ['hamstrings', 'calves'], [
    'Step backward or forward with an upright torso until both knees bend to 90°.',
    'Push through the front heel and squeeze glutes at the top.',
    'Perform with continuous rhythm for lower-body endurance.'
  ]),
  makeEx('bodyweight', 'BW-19', 'bw-nordic-curl', 'bw-nordic-curl', 'Bodyweight', 'Nordic Hamstring Eccentric Curl', '3 × 5–8 reps', 'Isolation', 'Advanced', ['hamstrings'], ['glutes', 'calves', 'core'], [
    'Kneel on a pad with ankles anchored securely under a heavy bar, partner, or couch.',
    'Keep hips locked extended and lower your torso forward as slowly as humanly possible.',
    'Catch yourself in a push-up at the bottom and pull back up with your hamstrings—proven to bulletproof knees.'
  ]),
  makeEx('bodyweight', 'BW-20', 'bw-glute-bridge', 'bw-glute-bridge', 'Bodyweight', 'Single-Leg Bodyweight Glute Bridge', '3 × 15 / leg', 'Isolation', 'Beginner', ['glutes'], ['hamstrings', 'core'], [
    'Lie on your back with one foot planted and the opposite knee hugged toward your chest.',
    'Drive through the planted heel to lift hips to full extension.',
    'Pause 2 seconds at the top to eliminate lumbar compensation.'
  ]),
  makeEx('bodyweight', 'BW-21', 'bw-calf-raise', 'bw-calf-raise', 'Bodyweight', 'Single-Leg Stair Calf Raise', '3 × 15–20 / leg', 'Isolation', 'Beginner', ['calves'], [], [
    'Stand on one foot on the edge of a step with the other foot tucked behind your ankle.',
    'Sink into a deep 2-second heel stretch, then press all the way up onto the ball of your foot.',
    'Single-leg loading doubles the resistance without needing weights.'
  ]),
  makeEx('bodyweight', 'BW-22', 'bw-jump-squat', 'bw-jump-squat', 'Bodyweight', 'Plyometric Squat Jumps', '3 × 10–12 reps', 'Compound', 'Intermediate', ['quads', 'glutes', 'calves'], ['hamstrings', 'core'], [
    'Drop rapidly into a quarter-to-half squat and swing arms back.',
    'Explode vertically into the air with full hip, knee, and ankle extension.',
    'Land softly on mid-foot with bent knees to absorb force quietly.'
  ]),
  makeEx('bodyweight', 'BW-23', 'bw-burpee', 'bw-burpee', 'Bodyweight', 'Athletic Chest-to-Floor Burpees', '3 × 12–15 reps', 'Compound', 'Intermediate', ['pecs', 'quads', 'glutes', 'core'], ['frontDelts', 'triceps', 'calves'], [
    'Hinge down, kick feet back into a plank, and perform a clean push-up.',
    'Snap feet back in wide outside your hands and jump vertically with hands overhead.',
    'Full-body metabolic conditioning staple.'
  ]),
  makeEx('bodyweight', 'BW-24', 'core-decompression', 'core-decompression', 'Bodyweight', 'Core & Post-Workout Decompression (90/90 & Dead Bug)', '3 × 45s / 3m', 'Core & Mobility', 'Beginner', ['core', 'lowerBack'], ['quads'], [
    'Lie completely flat on the solid floor mat and flatten your lumbar spine into the pad.',
    'Extend opposite arm and leg slowly while exhaling fully to lock ribs down.',
    'Finish with 90/90 nasal breathing to decompress lumbar discs after lifting.'
  ]),
  makeEx('bodyweight', 'BW-25', 'core-spinal-hang', 'core-spinal-hang', 'Bodyweight', 'Passive Spinal Decompression Hang', '3 × 45–60s', 'Core & Mobility', 'Beginner', ['lats', 'lowerBack', 'forearms'], ['core'], [
    'Grip the overhead bar shoulder-width apart and let your torso sink into passive traction.',
    'Breathe deeply into your lower ribs and allow gravity to lengthen the lumbar spine.',
    'Keep toes lightly touching the floor if needed to regulate grip intensity.'
  ]),
  makeEx('bodyweight', 'BW-26', 'bw-hanging-leg-raise', 'bw-hanging-leg-raise', 'Bodyweight', 'Hanging Strict Leg & Knee Raises', '3 × 10–15 reps', 'Core & Mobility', 'Intermediate', ['core', 'forearms'], ['lats', 'quads'], [
    'Hang from an overhead bar with shoulders active and body still (no swinging).',
    'Curl your pelvis upward (posterior pelvic tilt) as you raise legs to parallel or toes-to-bar.',
    'Lower slowly over 3 seconds to prevent momentum.'
  ]),
  makeEx('bodyweight', 'BW-27', 'bw-rkc-plank', 'bw-rkc-plank', 'Bodyweight', 'RKC High-Tension Forearm Plank & Side Plank', '3 × 45s hold', 'Core & Mobility', 'Beginner', ['core'], ['glutes', 'quads', 'frontDelts'], [
    'Place forearms on the mat, lock quads and glutes tight, and pull elbows isotonically toward toes.',
    'Generates 3x more abdominal activation than a passive plank.',
    'Breathe shallowly behind a rock-solid abdominal wall.'
  ]),
  makeEx('bodyweight', 'BW-28', 'bw-hollow-hold', 'bw-hollow-hold', 'Bodyweight', 'Gymnastics Hollow Body Hold & V-Ups', '3 × 30–45s', 'Core & Mobility', 'Intermediate', ['core'], ['quads'], [
    'Press your lower back flat into the floor mat with arms and straight legs extended off the ground.',
    'Maintain the banana-shaped hollow body tension without letting your lumbar spine arch off the mat.',
    'Foundational gymnastics core drill.'
  ]),
  makeEx('bodyweight', 'BW-29', 'bw-bicycle-crunch', 'bw-bicycle-crunch', 'Bodyweight', 'Slow Tempo Bicycle Crunches', '3 × 20 total reps', 'Core & Mobility', 'Beginner', ['core'], ['quads'], [
    'Lie supine with hands lightly behind ears and lift shoulder blades off the mat.',
    'Rotate your opposite shoulder toward the oncoming knee while fully extending the other leg.',
    'Pause 1 second on each rotation to fire internal and external obliques.'
  ]),
  makeEx('bodyweight', 'BW-30', 'bw-superman-hold', 'bw-superman-hold', 'Bodyweight', 'Prone Superman Posterior Chain Hold', '3 × 12–15 reps', 'Core & Mobility', 'Beginner', ['lowerBack', 'glutes'], ['upperBack', 'hamstrings', 'rearDelts'], [
    'Lie face-down on the floor mat with arms extended overhead.',
    'Simultaneously lift chest, arms, and thighs slightly off the mat by contracting glutes and spinal erectors.',
    'Hold 2 seconds at the top with neck neutral (looking down at the mat).'
  ]),

  /* ==========================================================================
     SECTION 5: OTHER EQUIPMENT EXERCISES (29 Exercises — Cables, Machines, Bands, Dip Bars, Med Ball, Sled)
     ========================================================================== */
  makeEx('other', 'EQ-01', 'other-dips', 'other-dips', 'Dip Station', 'Parallel Bar Chest & Tricep Dips', '3 × 8–12 reps', 'Compound', 'Intermediate', ['pecs', 'triceps', 'frontDelts'], ['core'], [
    'Support yourself on parallel dip bars with shoulders depressed away from ears.',
    'Lean torso ~15° forward and lower until upper arms reach parallel with the bars.',
    'Press forcefully through palms to full elbow lockout.'
  ]),
  makeEx('other', 'EQ-02', 'other-ring-dips', 'other-ring-dips', 'Gymnastic Rings', 'Gymnastic Ring Dips & Push-Ups', '3 × 8–10 reps', 'Compound', 'Advanced', ['pecs', 'triceps', 'frontDelts'], ['core', 'biceps', 'upperBack'], [
    'Stabilize yourself on suspended gymnastic rings and lower under tight control.',
    'Turn the rings out (RTO — palms forward) at top lockout for maximal pectoral and bicep tendon activation.',
    'Free-moving rings demand intense stabilizer recruitment.'
  ]),
  makeEx('other', 'EQ-03', 'other-face-pull', 'other-face-pull', 'Cable Pulley / Band', 'High-Pulley Cable Face Pulls', '3 × 15–20 reps', 'Isolation', 'Beginner', ['rearDelts', 'upperBack'], ['sideDelts', 'forearms'], [
    'Set the cable pulley or resistance band at upper-chest to forehead height.',
    'Pull the rope handles toward your forehead while externally rotating thumbs backward.',
    'Finish in a "double front bicep" pose to maximally contract rear delts and rotator cuffs.'
  ]),
  makeEx('other', 'EQ-04', 'other-lat-pulldown', 'other-lat-pulldown', 'Cable Pulley', 'Wide & Neutral-Grip Cable Lat Pulldown', '4 × 10–12 reps', 'Compound', 'Beginner', ['lats', 'upperBack'], ['biceps', 'rearDelts', 'forearms'], [
    'Secure thighs under the pad, depress scapulae, and lean torso back ~10°–15°.',
    'Pull the bar down to your upper chest by driving elbows down and in toward your ribs.',
    'Control the return all the way up for a full overhead lat stretch.'
  ]),
  makeEx('other', 'EQ-05', 'other-seated-cable-row', 'other-seated-cable-row', 'Cable Pulley', 'Seated Low-Pulley Cable Row', '4 × 10–12 reps', 'Compound', 'Beginner', ['upperBack', 'lats'], ['biceps', 'rearDelts', 'lowerBack', 'forearms'], [
    'Sit tall with knees slightly bent and chest proud.',
    'Pull the V-bar or wide handle into your lower sternum while squeezing shoulder blades together.',
    'Allow shoulder blades to protract slightly on the eccentric without rounding your lower back.'
  ]),
  makeEx('other', 'EQ-06', 'other-straight-arm-pulldown', 'other-straight-arm-pulldown', 'Cable Pulley', 'Straight-Arm Cable Lat Pulldown', '3 × 12–15 reps', 'Isolation', 'Beginner', ['lats'], ['triceps', 'core', 'pecs'], [
    'Stand stepped back from a high pulley with a slight hip hinge and arms nearly straight.',
    'Sweep the bar or rope in an arc down to your thighs using pure lat contraction.',
    'Isolates the lats without bicep fatigue.'
  ]),
  makeEx('other', 'EQ-07', 'other-cable-crossover', 'other-cable-crossover', 'Cable Pulley', 'Standing Dual-Cable Chest Crossover / Fly', '3 × 12–15 reps', 'Isolation', 'Beginner', ['pecs'], ['frontDelts', 'core'], [
    'Stand centered between dual pulleys and step one foot forward for stability.',
    'Sweep handles together in front of your chest with a soft bend in the elbows.',
    'Cross wrists slightly at peak contraction to train the pecs in their fully shortened range.'
  ]),
  makeEx('other', 'EQ-08', 'other-tricep-pushdown', 'other-tricep-pushdown', 'Cable Pulley', 'Cable Rope Tricep Pushdown', '4 × 12–15 reps', 'Isolation', 'Beginner', ['triceps'], ['forearms', 'core'], [
    'Pin elbows tightly to your sides and grip the rope attachment on a high pulley.',
    'Extend forearms straight down and pull the rope ends apart at the bottom.',
    'Keep shoulders still and squeeze triceps for 1 second at lockout.'
  ]),
  makeEx('other', 'EQ-09', 'other-cable-overhead-tricep', 'other-cable-overhead-tricep', 'Cable Pulley', 'Overhead Cable Rope Tricep Extension', '3 × 12–15 reps', 'Isolation', 'Beginner', ['triceps'], ['core'], [
    'Face away from the cable stack in a staggered stance with the rope behind your head.',
    'Extend elbows forward and upward to full lockout.',
    'Constant cable tension in the stretched overhead position stimulates rapid long-head tricep growth.'
  ]),
  makeEx('other', 'EQ-10', 'other-cable-curl', 'other-cable-curl', 'Cable Pulley', 'Low-Pulley Bayesian Cable Bicep Curl', '3 × 12–15 reps', 'Isolation', 'Beginner', ['biceps'], ['forearms'], [
    'Grip a low-pulley handle or bar with elbows pinned slightly behind or at your sides.',
    'Curl smoothly upward against continuous cable resistance from bottom to top.',
    'Pause at peak contraction and lower over 3 seconds.'
  ]),
  makeEx('other', 'EQ-11', 'other-cable-lateral-raise', 'other-cable-lateral-raise', 'Cable Pulley', 'Single-Arm Cable Lateral Raise', '3 × 12–15 / arm', 'Isolation', 'Beginner', ['sideDelts'], ['upperBack', 'frontDelts'], [
    'Stand sideways to a low pulley and sweep the cable handle outward to shoulder height.',
    'Unlike dumbbells, the cable provides maximum tension right at the bottom stretched position.',
    'Control the eccentric return all the way across your thighs.'
  ]),
  makeEx('other', 'EQ-12', 'other-pallof-press', 'other-pallof-press', 'Cable Pulley / Band', 'Cable Anti-Rotation Pallof Press', '3 × 12 / side', 'Core & Mobility', 'Beginner', ['core'], ['glutes', 'frontDelts'], [
    'Stand perpendicular to a chest-high cable or band and hold the handle at your sternum.',
    'Press the handle straight out in front of your chest and hold 2 seconds while resisting rotational pull.',
    'Gold-standard anti-rotation exercise for oblique and lumbar stability.'
  ]),
  makeEx('other', 'EQ-13', 'other-cable-pullthrough', 'other-cable-pullthrough', 'Cable Pulley', 'Low-Pulley Cable Pull-Through', '3 × 12–15 reps', 'Compound', 'Beginner', ['glutes', 'hamstrings'], ['lowerBack', 'core'], [
    'Face away from a low pulley straddling the rope attachment between your legs.',
    'Hinge hips far backward toward the weight stack with a flat back.',
    'Drive hips forward and squeeze glutes hard without pulling with your arms.'
  ]),
  makeEx('other', 'EQ-14', 'other-cable-crunch', 'other-cable-crunch', 'Cable Pulley', 'Kneeling Cable Rope Abdominal Crunch', '3 × 15–20 reps', 'Isolation', 'Beginner', ['core'], ['lats'], [
    'Kneel below a high pulley holding the rope ends beside your temples.',
    'Keep hips stationary and flex your thoracic/lumbar spine to curl elbows toward your knees.',
    'Allows progressive overload on the rectus abdominis ("six-pack" muscles).'
  ]),
  makeEx('other', 'EQ-15', 'other-leg-press', 'other-leg-press', 'Gym Machine', '45° Sled Leg Press Machine', '4 × 10–15 reps', 'Compound', 'Beginner', ['quads', 'glutes'], ['hamstrings', 'calves'], [
    'Keep your lower back and sacrum glued flat against the angled seat pad.',
    'Lower the sled until knees reach 90°+ flexion without letting your tailbone curl up.',
    'Press through heels and mid-foot (never lock knees out violently at the top).'
  ]),
  makeEx('other', 'EQ-16', 'other-hack-squat', 'other-hack-squat', 'Gym Machine', 'Linear Machine Hack Squat', '3 × 8–12 reps', 'Compound', 'Intermediate', ['quads', 'glutes'], ['hamstrings', 'calves'], [
    'Brace your back against the sliding sled pad with feet placed lower on the platform for quad bias.',
    'Descend all the way to full knee flexion until hamstrings cover calves.',
    'Drive powerfully back up the rails.'
  ]),
  makeEx('other', 'EQ-17', 'other-leg-extension', 'other-leg-extension', 'Gym Machine', 'Seated Machine Leg Extension', '3 × 12–15 reps', 'Isolation', 'Beginner', ['quads'], [], [
    'Align your knee joint directly with the machine pivot axis and grip the side handles tightly.',
    'Extend knees all the way to the top and hold the peak rectus femoris contraction for 1 second.',
    'Only isolation exercise that trains the rectus femoris in its fully shortened position.'
  ]),
  makeEx('other', 'EQ-18', 'other-leg-curl', 'other-leg-curl', 'Gym Machine', 'Seated / Lying Machine Hamstring Curl', '3 × 10–15 reps', 'Isolation', 'Beginner', ['hamstrings'], ['calves'], [
    'Set the ankle roller pad just above your heels and lock the thigh pad tightly.',
    'Curl heels down and back through a full range of motion to isolate knee-flexion hamstring fibers.',
    'Control the 3-second return without letting the weight stack slam.'
  ]),
  makeEx('other', 'EQ-19', 'other-machine-fly', 'other-machine-fly', 'Gym Machine', 'Pec Deck / Machine Chest Fly', '3 × 12–15 reps', 'Isolation', 'Beginner', ['pecs'], ['frontDelts'], [
    'Sit tall with shoulder blades retracted and handles set at mid-chest height.',
    'Sweep arms together in a wide arc and squeeze the inner pectorals for 1–2 seconds.',
    'Provides uniform resistance from full stretch to full contraction.'
  ]),
  makeEx('other', 'EQ-20', 'other-reverse-pec-deck', 'other-reverse-pec-deck', 'Gym Machine', 'Reverse Pec Deck Rear Delt Fly', '3 × 15–20 reps', 'Isolation', 'Beginner', ['rearDelts', 'upperBack'], ['sideDelts'], [
    'Face the pad on the pec-deck machine and grip the inner handles with arms extended.',
    'Sweep arms straight back by pushing outward rather than pinching traps together.',
    'Targets posterior deltoids with strict chest support.'
  ]),
  makeEx('other', 'EQ-21', 'other-back-extension', 'other-back-extension', 'Roman Chair / GHD', '45° Back Extension / Hyperextension', '3 × 12–15 reps', 'Compound', 'Beginner', ['glutes', 'hamstrings', 'lowerBack'], ['core'], [
    'Set the hip pad just below your hip crease so your pelvis can hinge freely.',
    'Lower torso with a neutral spine until you feel a deep hamstring stretch.',
    'Squeeze glutes and hamstrings to pull your torso back in line with your legs.'
  ]),
  makeEx('other', 'EQ-22', 'other-farmers-carry', 'other-farmers-carry', 'Farmer Handles / Trap Bar', "Heavy Farmer's Walk Carry", '3 × 40m walk', 'Compound', 'Beginner', ['forearms', 'upperBack', 'core'], ['glutes', 'quads', 'calves', 'lowerBack'], [
    'Crush the handles tightly, pull shoulders back and down, and brace your core 360°.',
    'Take short, quick, controlled heel-to-toe steps without letting the weights sway.',
    'Keep your gaze on the horizon and breathe rhythmically behind a braced abdominal wall.'
  ]),
  makeEx('other', 'EQ-23', 'other-trap-bar-dl', 'other-trap-bar-dl', 'Trap / Hex Bar', 'Trap Bar (Hex Bar) Deadlift', '4 × 6–8 reps', 'Compound', 'Beginner', ['quads', 'glutes', 'hamstrings'], ['upperBack', 'lowerBack', 'forearms', 'core'], [
    'Step inside the center of the hex bar and grip the neutral side handles.',
    'Keep chest proud and push the floor away—centered load reduces lumbar shear stress.',
    'Ideal hybrid between a squat and a deadlift for total-body power.'
  ]),
  makeEx('other', 'EQ-24', 'other-medball-slam', 'other-medball-slam', 'Medicine Ball', 'Medicine Ball Overhead Slam', '3 × 12–15 reps', 'Compound', 'Beginner', ['core', 'lats'], ['pecs', 'frontDelts', 'triceps', 'glutes'], [
    'Reach the medicine ball high overhead into full triple extension without overarching your lower back.',
    'Contract abs and lats violently to slam the ball straight down in front of your feet.',
    'Hinge hips and squat down to catch the bounce and flow into the next rep.'
  ]),
  makeEx('other', 'EQ-25', 'other-wall-ball', 'other-wall-ball', 'Medicine Ball', 'Medicine Ball Wall Balls', '3 × 15–20 reps', 'Compound', 'Intermediate', ['quads', 'glutes', 'frontDelts'], ['triceps', 'core', 'pecs'], [
    'Hold the medicine ball at chest height, squat to full depth, and drive up explosively.',
    'Throw the ball to a 9–10 ft target on the wall at the top of your drive.',
    'Absorb the catch smoothly and descend directly into the next squat.'
  ]),
  makeEx('other', 'EQ-26', 'other-battle-ropes', 'other-battle-ropes', 'Battle Ropes', 'Battle Rope Alternating Waves & Power Slams', '4 × 30s rounds', 'Compound', 'Beginner', ['frontDelts', 'core', 'forearms'], ['lats', 'upperBack', 'biceps', 'glutes'], [
    'Set an athletic quarter-squat stance and whip the heavy ropes in rapid alternating sine waves.',
    'Keep core braced so waves travel all the way to the anchor point.',
    'Torches upper-body endurance and anaerobic conditioning.'
  ]),
  makeEx('other', 'EQ-27', 'other-band-pullapart', 'other-band-pullapart', 'Resistance Band', 'Resistance Band Pull-Aparts', '3 × 20–25 reps', 'Isolation', 'Beginner', ['rearDelts', 'upperBack'], ['sideDelts', 'forearms'], [
    'Hold a resistance band at shoulder height with arms straight and shoulders depressed.',
    'Stretch the band wide across your chest by squeezing rear deltoids and rhomboids.',
    'Essential posture and shoulder-health drill.'
  ]),
  makeEx('other', 'EQ-28', 'other-box-jump', 'other-box-jump', 'Plyo Box', 'Plyometric Box Jumps', '4 × 5–6 reps', 'Compound', 'Intermediate', ['quads', 'glutes', 'calves'], ['hamstrings', 'core'], [
    'Load hips and arms rapidly, then jump explosively onto the center of the plyo box.',
    'Land softly like a cat in a stable athletic half-squat with both feet flat.',
    'Step down one foot at a time to protect your Achilles tendons.'
  ]),
  makeEx('other', 'EQ-29', 'other-ab-wheel', 'other-ab-wheel', 'Ab Wheel', 'Ab Wheel Rollout', '3 × 10–12 reps', 'Core & Mobility', 'Intermediate', ['core', 'lats'], ['frontDelts', 'triceps', 'glutes'], [
    'Kneel on a pad gripping the ab wheel and tuck your pelvis posteriorly (squeeze glutes).',
    'Roll forward as far as you can while maintaining zero lower-back arch.',
    'Contract abs and lats to pull the wheel back under your shoulders.'
  ])
];

/* Link library entries to their form guide (js/data/form-guides.js). `guide` is non-enumerable,
   so it is never copied into saved state or backups. */
for (const ex of EXERCISE_LIBRARY_DATA) {
  const guideId = FORM_GUIDE_LINKS[ex.id];
  if (!guideId) continue;
  ex.guideId = guideId;
  Object.defineProperty(ex, 'guide', { value: FORM_GUIDE_CONTENT[guideId], enumerable: false });
}
