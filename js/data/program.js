/* ==========================================================================
   2-Day Full-Body Workout Program Data (with 3D Muscle Keys)
   ========================================================================== */
/* FORM_GUIDES (exercise id -> form guide) now lives in js/data/form-guides.js. */
function formGuideLinkHtml(exId) {
  const g = FORM_GUIDES[exId];
  if (!g) return '';
  return `<a class="quick-rest-trigger form-guide-link" href="prototype/index.html?exercise=${g[0]}" title="Open the step-by-step 3D form guide: ${g[1]}">📘 Form guide</a>`;
}

/* Card stage for exercises with a form guide (rebuild step 6b): a still poster of the Human
   (prototype/posters/<guide id>.webp) and a play button that opens the Human Studio. `actionAttrs`
   are the attributes the page's click handler listens for. Returns '' when there is no guide. */
function humanPosterHtml(exId, actionAttrs) {
  const g = FORM_GUIDES[exId];
  if (!g) return '';
  return `
    <div class="canvas-3d-box human-poster-box">
      <img class="human-poster" src="prototype/posters/${g[0]}.webp" alt="${g[1]}: the 3D Human at the hardest point of the rep" loading="lazy" decoding="async" />
      <button type="button" class="human-poster-play" ${actionAttrs} title="Play the step-by-step 3D form guide">
        <span class="human-poster-play-icon" aria-hidden="true">▶</span> Play 3D form guide
      </button>
    </div>`;
}

/* Old poses that do not retarget well onto the Human yet (rebuild step 6c): their exercises keep the
   old live viewer and old Studio. */
const HUMAN_RETARGET_SKIP = new Set(['anatomical-mannequin', 'bb-deadlift', 'childs-pose-traction', 'core-decompression', 'cable-pulldown']);

/* Pose id an exercise can show on the retargeted Human, or null. */
function humanRetargetPoseId(ex) {
  const poseId = ex && (ex.poseId || ex.id);
  const builders = window.PulseLift3D && window.PulseLift3D.poseBuilders;
  return poseId && builders && builders[poseId] && !HUMAN_RETARGET_SKIP.has(poseId) ? poseId : null;
}

/* Card stage for any exercise that can show the Human: the form-guide poster when it has a guide,
   otherwise the retargeted pose poster (prototype/posters/pose-<pose id>.webp). '' when neither. */
function humanCardPosterHtml(ex, actionAttrs) {
  if (FORM_GUIDES[ex.id]) return humanPosterHtml(ex.id, actionAttrs);
  const poseId = humanRetargetPoseId(ex);
  if (!poseId) return '';
  return `
    <div class="canvas-3d-box human-poster-box">
      <img class="human-poster human-poster-pose" src="prototype/posters/pose-${poseId}.webp" alt="${escapeHtml(ex.name)}: the 3D Human at the hardest point of the rep" loading="lazy" decoding="async" />
      <button type="button" class="human-poster-play" ${actionAttrs} title="Play this exercise on the 3D Human (beta)">
        <span class="human-poster-play-icon" aria-hidden="true">▶</span> Play 3D (beta)
      </button>
    </div>`;
}

const WORKOUT_PROGRAM = {
  dayA: {
    id: 'dayA',
    name: 'Day A — Squat, Floor Press, Row & Decompress',
    description:
      'Drag any 3D model to orbit 360°, or hover/tap a muscle badge to spotlight that exact muscle on the 3D body.',
    exercises: [
      {
        id: 'goblet-squats',
        order: 'A1',
        name: 'Goblet Squats',
        scheme: '3 × 10–12',
        defaultWeight: 20,
        defaultReps: 12,
        restSeconds: 90,
        restLabel: '90s Compound',
        defaultYaw: 42,
        muscles: [
          { name: 'Quadriceps', key: 'quads', primary: true },
          { name: 'Gluteus Maximus', key: 'glutes', primary: true },
          { name: 'Core / Abs', key: 'core', primary: false },
          { name: 'Upper Back', key: 'upperBack', primary: false }
        ],
        cues: [
          'Cup the top weight plate tight against your sternum with elbows tucked inside knees.',
          'Sit your hips straight down between your heels while keeping your spine tall and chest proud.',
          'Drive evenly through your mid-foot and squeeze glutes at top lockout.'
        ]
      },
      {
        id: 'floor-press',
        order: 'A2',
        name: 'Dumbbell Floor Press',
        scheme: '3 × 8–12',
        defaultWeight: 18,
        defaultReps: 10,
        restSeconds: 60,
        restLabel: '60s Upper',
        defaultYaw: 52,
        muscles: [
          { name: 'Pectoralis Major', key: 'pecs', primary: true },
          { name: 'Triceps Brachii', key: 'triceps', primary: true },
          { name: 'Anterior Delts', key: 'frontDelts', primary: false }
        ],
        cues: [
          'Lie flat on the floor/bench with knees bent and feet firmly planted for lumbar stability.',
          'Tuck elbows at a 45° angle from your ribs; lower under control until triceps gently pause.',
          'Press both dumbbells vertically over mid-chest to full lockout.'
        ]
      },
      {
        id: 'bent-over-rows',
        order: 'A3',
        name: 'Dumbbell Bent-Over Rows',
        scheme: '3 × 10–12',
        defaultWeight: 18,
        defaultReps: 12,
        restSeconds: 90,
        restLabel: '90s Compound',
        defaultYaw: -42,
        muscles: [
          { name: 'Latissimus Dorsi', key: 'lats', primary: true },
          { name: 'Rhomboids & Traps', key: 'upperBack', primary: true },
          { name: 'Posterior Delts', key: 'rearDelts', primary: false },
          { name: 'Biceps Brachii', key: 'biceps', primary: false }
        ],
        cues: [
          'Hinge hips back to a ~45° torso angle with a braced core and flat neutral spine.',
          'Pull the dumbbells in an arc toward your hip pocket (driving elbows past your torso).',
          'Pause 1 second at peak lat contraction, then lower over 2 seconds.'
        ]
      },
      {
        id: 'core-decompression',
        order: 'A4',
        name: 'Core & Post-Workout Decompression',
        scheme: '3 × 60s Rounds',
        defaultWeight: 0,
        defaultReps: 60,
        unitOverride: 'sec',
        restSeconds: 180,
        restLabel: '3m Decompress',
        defaultYaw: 35,
        muscles: [
          { name: 'Transverse Abdominis', key: 'core', primary: true },
          { name: 'Lumbar Spine', key: 'lowerBack', primary: true },
          { name: 'Hip Flexors / Quads', key: 'quads', primary: false }
        ],
        cues: [
          'Perform slow contralateral Deadbugs followed by 90/90 supine decompression.',
          'Keep your lower back gently imprinted into the mat with 4s nasal inhales and 6s exhales.',
          'Allow axial spinal tension to release completely between sets.'
        ]
      }
    ]
  },

  dayB: {
    id: 'dayB',
    name: 'Day B — RDL, Overhead Press, Lunges & Spinal Hang',
    description:
      'Posterior-chain hip hinge, scapular-plane overhead press, unilateral leg stability, and passive overhead spinal traction in 360° 3D.',
    exercises: [
      {
        id: 'rdls',
        order: 'B1',
        name: 'Romanian Deadlifts (RDLs)',
        scheme: '3 × 10–12',
        defaultWeight: 22,
        defaultReps: 12,
        restSeconds: 90,
        restLabel: '90s Compound',
        defaultYaw: -38,
        muscles: [
          { name: 'Hamstrings', key: 'hamstrings', primary: true },
          { name: 'Gluteus Maximus', key: 'glutes', primary: true },
          { name: 'Erector Spinae', key: 'lowerBack', primary: false },
          { name: 'Forearms / Grip', key: 'forearms', primary: false }
        ],
        cues: [
          'Unlock knees to a fixed 15° soft bend and push your hips horizontally straight back.',
          'Keep lats engaged so the dumbbells shave closely down the front of your thighs and shins.',
          'Pause when hamstring stretch peaks, then snap hips forward to stand tall.'
        ]
      },
      {
        id: 'overhead-press',
        order: 'B2',
        name: 'Dumbbell Overhead Press',
        scheme: '3 × 8–12',
        defaultWeight: 14,
        defaultReps: 10,
        restSeconds: 60,
        restLabel: '60s Upper',
        defaultYaw: 50,
        muscles: [
          { name: 'Ant. & Lat. Delts', key: 'frontDelts', primary: true },
          { name: 'Triceps Brachii', key: 'triceps', primary: true },
          { name: 'Upper Pecs', key: 'pecs', primary: false },
          { name: 'Core Stabilizers', key: 'core', primary: false }
        ],
        cues: [
          'Squeeze glutes and brace your ribcage down so your lower back does not arch.',
          'Press dumbbells upward in the scapular plane (~30° forward of shoulders) to full lockout.',
          'Lower under control back to chin/clavicle level before the next rep.'
        ]
      },
      {
        id: 'reverse-lunges',
        order: 'B3',
        name: 'Dumbbell Reverse Lunges',
        scheme: '3 × 10 / leg',
        defaultWeight: 14,
        defaultReps: 10,
        restSeconds: 60,
        restLabel: '60s Lunges',
        defaultYaw: 32,
        muscles: [
          { name: 'Quadriceps', key: 'quads', primary: true },
          { name: 'Glute Maximus', key: 'glutes', primary: true },
          { name: 'Hamstrings', key: 'hamstrings', primary: false }
        ],
        cues: [
          'Hold dumbbells at your sides and step backward into a clean 90/90 knee bend.',
          'Keep a slight 15° forward torso lean over your front thigh to load the front glute and quad.',
          'Drive firmly through your front heel to return smoothly to standing.'
        ]
      },
      {
        id: 'core-spinal-hang',
        order: 'B4',
        name: "Core & Spinal Decompression (No-Bar Alt: Child's Pose Traction)",
        poseId: 'childs-pose-traction',
        scheme: '3 × 45s Holds',
        defaultWeight: 0,
        defaultReps: 45,
        unitOverride: 'sec',
        restSeconds: 180,
        restLabel: '3m Decompress',
        defaultYaw: 38,
        defaultVariantKey: 'childs-pose',
        variants: [
          {
            key: 'childs-pose',
            label: "🧘 No Bar: Child's Pose & Lat Traction",
            name: "Core & Spinal Traction — Child's Pose (No Bar)",
            poseId: 'childs-pose-traction',
            defaultYaw: 38,
            muscles: [
              { name: 'Lumbar Discs (Traction)', key: 'lowerBack', primary: true },
              { name: 'Latissimus Dorsi', key: 'lats', primary: true },
              { name: 'Transverse Abdominis', key: 'core', primary: false }
            ],
            cues: [
              'Kneel on your exercise mat, walk your hands far forward on the floor, and grip the mat with your fingertips.',
              'Sit your hips slowly back toward your heels while pulling back through your hips to traction your lats and lower back.',
              'Breathe deeply into your lower ribs (4s inhale, 6s exhale) to decompress the lumbar spine after RDLs.'
            ]
          },
          {
            key: 'deadbug-9090',
            label: '🛌 No Bar: Supine Dead Bug & 90/90 Release',
            name: 'Core & Lumbar Release — Supine Dead Bug (No Bar)',
            poseId: 'core-decompression',
            defaultYaw: 35,
            muscles: [
              { name: 'Transverse Abdominis', key: 'core', primary: true },
              { name: 'Lumbar Spine', key: 'lowerBack', primary: true },
              { name: 'Hip Flexors / Quads', key: 'quads', primary: false }
            ],
            cues: [
              'Lie flat on the floor mat with knees bent at 90° and lower back gently imprinted into the floor.',
              'Slowly extend opposite arm and leg toward the floor without letting your lumbar spine arch.',
              'Finish each 45s set by hugging both knees toward your chest to gently open the lower-back facet joints.'
            ]
          },
          {
            key: 'bar-hang',
            label: '🏋️ With Bar: Overhead Spinal Dead Hang',
            name: 'Core & Spinal Hang (Overhead Bar)',
            poseId: 'core-spinal-hang',
            defaultYaw: -45,
            muscles: [
              { name: 'Lumbar Discs (Traction)', key: 'lowerBack', primary: true },
              { name: 'Latissimus Dorsi', key: 'lats', primary: true },
              { name: 'Forearm Grip', key: 'forearms', primary: false }
            ],
            cues: [
              'Grip an overhead bar shoulder-width apart (keep toes lightly touching floor if needed).',
              'Relax your hips and lumbar spine so gravity gently elongates and decompresses the lower back.',
              'Take slow, deep lateral ribcage breaths throughout the hang.'
            ]
          }
        ],
        muscles: [
          { name: 'Lumbar Discs (Traction)', key: 'lowerBack', primary: true },
          { name: 'Latissimus Dorsi', key: 'lats', primary: true },
          { name: 'Transverse Abdominis', key: 'core', primary: false }
        ],
        cues: [
          'Kneel on your exercise mat, walk your hands far forward on the floor, and grip the mat with your fingertips.',
          'Sit your hips slowly back toward your heels while pulling back through your hips to traction your lats and lower back.',
          'Breathe deeply into your lower ribs (4s inhale, 6s exhale) to decompress the lumbar spine after RDLs.'
        ]
      }
    ]
  }
};

function getResolvedExerciseData(ex) {
  if (!ex || !ex.variants || !ex.variants.length) return ex;
  const savedVarKey =
    (appState && appState.exercises && appState.exercises[ex.id] && appState.exercises[ex.id].variantKey) ||
    ex.defaultVariantKey ||
    ex.variants[0].key;
  const activeVar = ex.variants.find((v) => v.key === savedVarKey) || ex.variants[0];
  return {
    ...ex,
    activeVariantKey: activeVar.key,
    name: activeVar.name,
    poseId: activeVar.poseId,
    defaultYaw: activeVar.defaultYaw !== undefined ? activeVar.defaultYaw : ex.defaultYaw,
    muscles: activeVar.muscles,
    cues: activeVar.cues
  };
}
