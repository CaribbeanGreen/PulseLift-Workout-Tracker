/* ==========================================================================
   Form-guide content: the single source of exercise coaching text
   ==========================================================================
   Shared by the tracker (classic scripts, loaded before js/data/program.js) and the 3D form guide
   (prototype/, loaded as a classic script before its modules). prototype/exercises.js adds the motion
   (placement, phase timing, poses) on top of this text.

   Per exercise: name, group, equipment, level, mechanic, rx, summary, muscles {primary, secondary},
   phases (4 × {name, breath, cue}, in the order they play), mistake (the one the 3D model can
   demonstrate), mistakes (others), callouts (labels pinned to body points).

   Form notes follow standard coaching guidance and have not yet been reviewed by a qualified trainer.
   Joint rule for every exercise: elbows and knees never lock fully straight.
*/
const FORM_GUIDE_CONTENT = {
  'db-bench-press': {
    name: 'Dumbbell Bench Press',
    group: 'Chest',
    equipment: 'Dumbbells, bench',
    level: 'Beginner',
    mechanic: 'Compound',
    rx: '3 sets × 8–12 reps · rest 60–90 s',
    summary: 'The basic chest press. Dumbbells let each arm move freely and go slightly deeper than a bar.',
    muscles: { primary: ['pecs'], secondary: ['frontDelts', 'triceps'] },
    mistake: {
      label: 'Elbows flared to 90°',
      fix: 'keep them about 45° from your sides.',
      banner: 'The upper arms line up with the shoulders, which loads the shoulder joint instead of the chest.',
      callout: 'elbow',
      badText: 'Elbows flared 90°',
      cam: 'top'
    },
    mistakes: [
      'Wrists bent back — keep knuckles pointing at the ceiling.',
      'Hips lifting off the bench to push the weight up.',
      'Bouncing out of the bottom instead of pausing.',
      'Feet in the air or shuffling — plant them flat.'
    ],
    callouts: [
      { id: 'elbow', text: 'Elbows about 45°', at: 'L.elbow' },
      { id: 'wrist', text: 'Wrists over elbows', at: 'R.wrist', left: true },
      { id: 'feet', text: 'Feet flat on the floor', at: 'L.ankle' },
      { id: 'back', text: 'Shoulder blades back and down', at: 'benchBack', left: true }
    ],
    phases: [
      {
        name: 'Set up',
        breath: 'Breathe in and brace',
        cue: 'Lie with your head, upper back and hips on the bench and both feet flat on the floor. Pull your shoulder blades back and down. Hold the dumbbells over your shoulders with a slight bend in the elbows.'
      },
      {
        name: 'Lower',
        breath: 'Breathe in',
        cue: 'Lower the dumbbells slowly, taking about two seconds. Keep your elbows about 45° out from your sides and your forearms upright.'
      },
      {
        name: 'Bottom',
        breath: 'Hold',
        cue: 'Stop when the dumbbells are level with your chest, or as low as your shoulders stay comfortable. Wrists stay stacked over elbows. Do not bounce.'
      },
      {
        name: 'Press',
        breath: 'Breathe out',
        cue: 'Press up and slightly inward until your arms are nearly straight. Keep your shoulder blades pinned to the bench and stop just short of locking the elbows.'
      }
    ]
  },

  'db-squat': {
    name: 'Dumbbell Squat',
    group: 'Legs',
    equipment: 'Dumbbells',
    level: 'Beginner',
    mechanic: 'Compound',
    rx: '3 sets × 10–12 reps · rest 90 s',
    summary: 'The main lower-body builder. Holding the dumbbells at your sides keeps the load easy to manage.',
    muscles: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'core', 'lowerBack'] },
    mistake: {
      label: 'Knees caving inward',
      fix: 'push them out in line with your toes.',
      banner: 'The knees fold toward each other on the way up, which strains the knee joint and takes work away from the glutes.',
      callout: 'knee',
      badText: 'Knees caving in',
      cam: 'front'
    },
    mistakes: [
      'Heels lifting — keep your whole foot on the floor.',
      'Chest dropping and back rounding.',
      'Cutting the depth short.',
      'Rising hips-first, turning it into a bow.'
    ],
    callouts: [
      { id: 'knee', text: 'Knees over toes', at: 'L.knee' },
      { id: 'back', text: 'Chest up, back straight', at: 'chest', left: true },
      { id: 'feet', text: 'Heels down', at: 'R.ankle', left: true }
    ],
    phases: [
      {
        name: 'Set up',
        breath: 'Breathe in and brace',
        cue: 'Stand with feet about shoulder-width apart, toes turned out slightly. Hold a dumbbell in each hand at your sides. Chest up, eyes forward, core tight.'
      },
      {
        name: 'Lower',
        breath: 'Breathe in',
        cue: 'Push your hips back and bend your knees together, as if sitting into a chair. Keep your knees tracking over your toes and your chest up.'
      },
      {
        name: 'Bottom',
        breath: 'Hold',
        cue: 'Go down until your thighs are about parallel to the floor, or as far as you can with heels flat and back straight.'
      },
      {
        name: 'Stand',
        breath: 'Breathe out',
        cue: 'Drive through your whole foot and stand up, pushing the floor away. Hips and chest rise together. Finish tall with your knees soft, not snapped straight.'
      }
    ]
  },

  'db-romanian-deadlift': {
    name: 'Romanian Deadlift',
    group: 'Legs',
    equipment: 'Dumbbells',
    level: 'Intermediate',
    mechanic: 'Compound',
    rx: '3 sets × 8–12 reps · rest 90 s',
    summary: 'A hip hinge that loads the hamstrings and glutes while the knees stay only slightly bent.',
    muscles: { primary: ['hamstrings', 'glutes'], secondary: ['lowerBack', 'forearms', 'upperBack'] },
    mistake: {
      label: 'Rounding the back',
      fix: 'hinge from the hips and keep your spine flat.',
      banner: 'The spine curls forward instead of the hips moving back, which shifts the load from the hamstrings onto the lower back.',
      callout: 'back',
      badText: 'Back rounded',
      cam: 'side'
    },
    mistakes: [
      'Bending the knees more and more, turning it into a squat.',
      'Letting the dumbbells drift away from your legs.',
      'Looking up and cranking your neck.',
      'Leaning back at the top.'
    ],
    callouts: [
      { id: 'back', text: 'Flat back', at: 'chest', left: true },
      { id: 'hips', text: 'Hips push back', at: 'hips' },
      { id: 'knee', text: 'Knees soft, not bending further', at: 'L.knee' }
    ],
    phases: [
      {
        name: 'Set up',
        breath: 'Breathe in and brace',
        cue: 'Stand tall with a dumbbell in each hand in front of your thighs, palms facing you. Soften your knees slightly and keep them at that angle throughout.'
      },
      {
        name: 'Hinge',
        breath: 'Breathe in',
        cue: 'Push your hips straight back and let your chest tip forward. Slide the dumbbells down close to your legs. Your back stays flat from head to tailbone.'
      },
      {
        name: 'Stretch',
        breath: 'Hold',
        cue: 'Stop when you feel a strong stretch in your hamstrings, usually with the dumbbells just below the knees. Do not chase depth by rounding your back.'
      },
      {
        name: 'Stand',
        breath: 'Breathe out',
        cue: 'Drive your hips forward to stand up, squeezing your glutes. Keep the dumbbells close to your legs the whole way. Do not lean back or lock your knees at the top.'
      }
    ]
  },

  'db-overhead-press': {
    name: 'Overhead Press',
    group: 'Shoulders',
    equipment: 'Dumbbells',
    level: 'Beginner',
    mechanic: 'Compound',
    rx: '3 sets × 8–10 reps · rest 90 s',
    summary: 'A standing press that builds the shoulders and makes the core hold the body steady.',
    muscles: { primary: ['frontDelts', 'sideDelts'], secondary: ['triceps', 'upperBack', 'core'] },
    mistake: {
      label: 'Leaning back',
      fix: 'squeeze your glutes and keep your ribs down.',
      banner: 'The lower back arches to push the weight up, which compresses the spine and turns the lift into an incline press.',
      callout: 'back',
      badText: 'Lower back arched',
      cam: 'side'
    },
    mistakes: [
      'Pressing forward instead of straight up.',
      'Using your legs to bounce the weight up.',
      'Elbows flared straight out to the sides at the bottom.',
      'Shrugging your shoulders to your ears.'
    ],
    callouts: [
      { id: 'wrist', text: 'Wrists over elbows', at: 'L.wrist' },
      { id: 'back', text: 'Ribs down, glutes tight', at: 'chest', left: true },
      { id: 'elbow', text: 'Elbows slightly forward', at: 'R.elbow', left: true }
    ],
    phases: [
      {
        name: 'Set up',
        breath: 'Breathe in and brace',
        cue: 'Stand with feet hip-width apart. Hold the dumbbells at shoulder height, palms facing forward, elbows slightly in front of your body. Squeeze your glutes and tighten your core.'
      },
      {
        name: 'Press',
        breath: 'Breathe out',
        cue: 'Press both dumbbells straight up until your arms are nearly straight and your upper arms are beside your ears. Stop just short of locking your elbows.'
      },
      {
        name: 'Top',
        breath: 'Hold',
        cue: 'Pause with the dumbbells over your shoulders, not out in front. Ribs stay down; do not lean back.'
      },
      {
        name: 'Lower',
        breath: 'Breathe in',
        cue: 'Lower under control, taking about two seconds, back to shoulder height.'
      }
    ]
  },

  'db-bent-over-row': {
    name: 'Bent-Over Row',
    group: 'Back',
    equipment: 'Dumbbells',
    level: 'Intermediate',
    mechanic: 'Compound',
    rx: '3 sets × 10–12 reps · rest 90 s',
    summary: 'A pull for the lats and upper back, done from a held hip hinge.',
    muscles: { primary: ['lats', 'upperBack'], secondary: ['rearDelts', 'biceps', 'lowerBack'] },
    mistake: {
      label: 'Standing up to heave the weight',
      fix: 'hold the hinge and let your arms do the pulling.',
      banner: 'The torso swings upright to jerk the weight up, so momentum does the work instead of the back.',
      callout: 'back',
      badText: 'Torso swinging up',
      cam: 'side'
    },
    mistakes: [
      'Rounding the back.',
      'Shrugging the shoulders toward the ears.',
      'Flaring the elbows wide.',
      'Pulling to the chest instead of the hips.'
    ],
    callouts: [
      { id: 'back', text: 'Flat back, torso about 45°', at: 'chest', left: true },
      { id: 'elbow', text: 'Elbows close to your sides', at: 'L.elbow' },
      { id: 'knee', text: 'Knees soft', at: 'R.knee', left: true }
    ],
    phases: [
      {
        name: 'Set up',
        breath: 'Breathe in and brace',
        cue: 'Hinge at the hips until your torso is about 45° to the floor, knees slightly bent, back flat. Let the dumbbells hang straight down from your shoulders, palms facing each other.'
      },
      {
        name: 'Pull',
        breath: 'Breathe out',
        cue: 'Pull the dumbbells toward your hips, leading with your elbows. Keep your elbows close to your sides and your torso still.'
      },
      { name: 'Squeeze', breath: 'Hold', cue: 'Pause for a second with your shoulder blades squeezed together.' },
      {
        name: 'Lower',
        breath: 'Breathe in',
        cue: 'Lower over two seconds until your arms are almost straight. Do not let your shoulders round forward or your torso rise.'
      }
    ]
  },

  'db-biceps-curl': {
    name: 'Biceps Curl',
    group: 'Arms',
    equipment: 'Dumbbells',
    level: 'Beginner',
    mechanic: 'Isolation',
    rx: '3 sets × 10–15 reps · rest 60 s',
    summary: 'The standard biceps exercise. Only the forearms should move.',
    muscles: { primary: ['biceps'], secondary: ['forearms', 'frontDelts'] },
    mistake: {
      label: 'Swinging the weight',
      fix: 'keep your elbows pinned and your torso still.',
      banner: 'The elbows drift forward and the torso leans back to throw the weight up, so the shoulders and momentum do the work instead of the biceps.',
      callout: 'elbow',
      badText: 'Elbows drifting forward',
      cam: 'side'
    },
    mistakes: [
      'Cutting the range short at the bottom.',
      'Bending the wrists back.',
      'Shrugging the shoulders.',
      'Rushing the way down.'
    ],
    callouts: [
      { id: 'elbow', text: 'Elbows pinned to your sides', at: 'L.elbow' },
      { id: 'wrist', text: 'Wrists straight', at: 'R.wrist', left: true },
      { id: 'back', text: 'Torso still', at: 'chest', left: true }
    ],
    phases: [
      {
        name: 'Set up',
        breath: 'Breathe in',
        cue: 'Stand tall with a dumbbell in each hand, arms straight, palms facing forward. Pin your elbows to your sides.'
      },
      {
        name: 'Curl',
        breath: 'Breathe out',
        cue: 'Bend your elbows and curl the dumbbells toward your shoulders. Your upper arms stay still; only your forearms move.'
      },
      {
        name: 'Squeeze',
        breath: 'Hold',
        cue: 'Stop when your forearms are just short of vertical and squeeze your biceps for a moment.'
      },
      {
        name: 'Lower',
        breath: 'Breathe in',
        cue: 'Lower over two seconds until your arms are almost straight, keeping a slight bend in the elbows. Do not let the weights drop.'
      }
    ]
  },

  'db-lateral-raise': {
    name: 'Lateral Raise',
    group: 'Shoulders',
    equipment: 'Dumbbells',
    level: 'Beginner',
    mechanic: 'Isolation',
    rx: '3 sets × 12–15 reps · rest 60 s',
    summary: 'Raises the arms out to the sides to work the side of the shoulder. Light weights only.',
    muscles: { primary: ['sideDelts'], secondary: ['frontDelts', 'upperBack'] },
    mistake: {
      label: 'Raising above shoulder height',
      fix: 'stop when your arms are level with your shoulders.',
      banner: 'The arms swing well above the shoulders, which usually means the weight is too heavy and the traps and momentum have taken over.',
      callout: 'wrist',
      badText: 'Too high',
      cam: 'front'
    },
    mistakes: [
      'Swinging the body to start the lift.',
      'Shrugging the shoulders up.',
      'Straight, locked elbows.',
      'Hands higher than elbows at the top.'
    ],
    callouts: [
      { id: 'wrist', text: 'Stop at shoulder height', at: 'L.wrist' },
      { id: 'elbow', text: 'Lead with the elbows', at: 'R.elbow', left: true },
      { id: 'back', text: 'No swinging', at: 'chest', left: true }
    ],
    phases: [
      {
        name: 'Set up',
        breath: 'Breathe in',
        cue: 'Stand tall with a light dumbbell in each hand at your sides, palms facing in, elbows slightly bent.'
      },
      {
        name: 'Raise',
        breath: 'Breathe out',
        cue: 'Lift your arms out to the sides, leading with your elbows, as if pouring water from two jugs. Keep the slight bend in your elbows.'
      },
      {
        name: 'Top',
        breath: 'Hold',
        cue: 'Stop when your arms are level with your shoulders. Going higher brings in the traps, not more shoulder.'
      },
      {
        name: 'Lower',
        breath: 'Breathe in',
        cue: 'Lower over two seconds. Keep tension on the shoulders; do not let the weights rest on your thighs.'
      }
    ]
  },

  'db-reverse-lunge': {
    name: 'Reverse Lunge',
    group: 'Legs',
    equipment: 'Dumbbells',
    level: 'Beginner',
    mechanic: 'Compound',
    rx: '3 sets × 10 reps per leg · rest 90 s',
    summary: 'A single-leg exercise that is easier on the knees than stepping forward.',
    muscles: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves', 'core'] },
    mistake: {
      label: 'Front knee caving inward',
      fix: 'keep it in line with your second toe.',
      banner: 'The front knee folds toward the middle as you push up, which strains the knee and means the glutes are not holding the leg steady.',
      callout: 'knee',
      badText: 'Knee caving in',
      cam: 'front'
    },
    mistakes: [
      'Stepping back too short, so the front knee shoots past the toes.',
      'Leaning the chest forward.',
      'Pushing off the back foot instead of the front heel.',
      'Feet in one line, like a tightrope — keep them hip-width.'
    ],
    callouts: [
      { id: 'knee', text: 'Front knee over the ankle', at: 'L.knee' },
      { id: 'back', text: 'Torso upright', at: 'chest', left: true },
      { id: 'rear', text: 'Back knee just above the floor', at: 'R.knee', left: true }
    ],
    phases: [
      {
        name: 'Set up',
        breath: 'Breathe in and brace',
        cue: 'Stand tall with feet hip-width apart and a dumbbell in each hand at your sides.'
      },
      {
        name: 'Step back',
        breath: 'Breathe in',
        cue: 'Take a long step straight back and lower your hips. Land on the ball of your back foot. Most of your weight stays on the front foot.'
      },
      {
        name: 'Bottom',
        breath: 'Hold',
        cue: 'Stop with both knees bent to about 90° and your back knee just above the floor. Front knee over the ankle, torso upright.'
      },
      {
        name: 'Drive up',
        breath: 'Breathe out',
        cue: 'Push through your front heel to stand, bringing your back foot forward to the start. Keep a slight bend in the standing knee.'
      }
    ]
  }
};

/* Library / routine exercise id -> form guide id. Several exercises can share one guide. */
const FORM_GUIDE_LINKS = {
  'goblet-squats': 'db-squat',
  'floor-press': 'db-bench-press',
  'db-flat-bench': 'db-bench-press',
  'bent-over-rows': 'db-bent-over-row',
  'rdls': 'db-romanian-deadlift',
  'overhead-press': 'db-overhead-press',
  'reverse-lunges': 'db-reverse-lunge',
  'db-lateral-raise': 'db-lateral-raise',
  'db-bicep-curl': 'db-biceps-curl'
};

/* Kept in its original shape for formGuideLinkHtml(): exercise id -> [guide id, guide name]. */
const FORM_GUIDES = Object.fromEntries(
  Object.entries(FORM_GUIDE_LINKS).map(([exId, guideId]) => [exId, [guideId, FORM_GUIDE_CONTENT[guideId].name]])
);

/* Form-guide content for a library or routine exercise id, or null. */
function getFormGuide(exId) {
  const guideId = FORM_GUIDE_LINKS[exId];
  return guideId ? { id: guideId, ...FORM_GUIDE_CONTENT[guideId] } : null;
}
