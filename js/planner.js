/* ==========================================================================
   Smart Moderate Workout Coach & Day A/B Rearranger Engine
   ========================================================================== */
function findRawExerciseById(exId) {
  for (const dKey of ['dayA', 'dayB']) {
    const found = WORKOUT_PROGRAM[dKey].exercises.find((x) => x.id === exId);
    if (found) return found;
  }
  if (typeof EXERCISE_LIBRARY_DATA !== 'undefined') {
    const lib = EXERCISE_LIBRARY_DATA.find((x) => x.id === exId);
    if (lib) {
      const isTimeBased = /s\s+(hold|round|walk|carry)/i.test(lib.prescription || '');
      return {
        id: lib.id,
        order: lib.order,
        name: lib.name,
        poseId: lib.poseId || lib.id,
        scheme: lib.prescription || '3 × 10–12',
        defaultWeight: lib.category === 'bodyweight' || isTimeBased ? 0 : 12,
        defaultReps: isTimeBased ? 45 : 10,
        unitOverride: isTimeBased ? 'sec' : undefined,
        restSeconds: lib.mechanic === 'Compound' ? 90 : lib.mechanic === 'Core & Mobility' ? 120 : 60,
        restLabel: lib.mechanic === 'Compound' ? '90s Compound' : '60s Moderate',
        defaultYaw: 40,
        muscles: lib.muscleDetails || [],
        cues: lib.cues || [],
        primaryMuscles: lib.primaryMuscles || [],
        secondaryMuscles: lib.secondaryMuscles || [],
        mechanic: lib.mechanic || 'Compound',
        difficulty: lib.difficulty || 'Beginner'
      };
    }
  }
  return null;
}

function ensureExerciseState(ex) {
  if (!appState.exercises[ex.id]) {
    appState.exercises[ex.id] = {
      variantKey: ex.defaultVariantKey || null,
      sets: [
        { completed: false, weight: ex.defaultWeight ?? 12, reps: ex.defaultReps ?? 10 },
        { completed: false, weight: ex.defaultWeight ?? 12, reps: ex.defaultReps ?? 10 },
        { completed: false, weight: ex.defaultWeight ?? 12, reps: ex.defaultReps ?? 10 }
      ]
    };
  }
  return appState.exercises[ex.id];
}

function getDayExercises(dayKey) {
  const prefix = dayKey === 'dayA' ? 'A' : 'B';
  const orderList =
    appState.customRoutine && Array.isArray(appState.customRoutine[dayKey]) && appState.customRoutine[dayKey].length > 0
      ? appState.customRoutine[dayKey]
      : WORKOUT_PROGRAM[dayKey].exercises.map((e) => e.id);

  const resolvedList = [];
  orderList.forEach((exId, idx) => {
    const raw = findRawExerciseById(exId);
    if (!raw) return;
    ensureExerciseState(raw);
    const resolved = getResolvedExerciseData(raw);
    resolvedList.push({
      ...resolved,
      order: `${prefix}${idx + 1}`,
      slotIndex: idx
    });
  });
  return resolvedList;
}

/**
 * Classifies an exercise into one of the 4 Moderate Full-Body Pillars:
 * - 'legs' (Lower Body: Quads / Glutes / Hamstrings / Calves)
 * - 'push' (Upper Push: Chest / Front & Side Delts / Triceps)
 * - 'pull' (Upper Pull: Lats / Upper Back / Rear Delts / Biceps)
 * - 'core' (Core & Spinal Decompression / Mobility)
 */
function classifyExercisePillar(ex) {
  const id = (ex.id || '').toLowerCase();
  if (
    id.includes('decompress') ||
    id.includes('spinal-hang') ||
    id.includes('plank') ||
    id.includes('deadbug') ||
    id.includes('bird-dog') ||
    id.includes('twist') ||
    id.includes('crunch') ||
    id.includes('rollout') ||
    ex.unitOverride === 'sec'
  ) {
    return { key: 'core', label: '🧘 Core & Decompress', sequenceRank: 4, spinalLoad: 0.2 };
  }

  const primaryKeys = (ex.muscles || []).filter((m) => m.primary).map((m) => m.key);
  const allKeys = (ex.muscles || []).map((m) => m.key);
  const hasAny = (keys, targets) => keys.some((k) => targets.includes(k));

  if (hasAny(primaryKeys, ['quads', 'glutes', 'hamstrings', 'calves'])) {
    const isHeavyHingeOrSquat =
      id.includes('squat') || id.includes('rdl') || id.includes('deadlift') || id.includes('swing');
    return {
      key: 'legs',
      label: '🦵 Lower Body',
      sequenceRank: 1,
      spinalLoad: isHeavyHingeOrSquat ? 1.2 : 0.85
    };
  }
  if (hasAny(primaryKeys, ['pecs', 'frontDelts', 'sideDelts', 'triceps'])) {
    const isCompoundPush = !id.includes('fly') && !id.includes('raise') && !id.includes('tricep');
    return {
      key: 'push',
      label: '🫸 Upper Push',
      sequenceRank: isCompoundPush ? 2 : 3,
      spinalLoad: id.includes('overhead') ? 0.8 : 0.45
    };
  }
  if (hasAny(primaryKeys, ['lats', 'upperBack', 'rearDelts', 'biceps', 'forearms'])) {
    const isCompoundPull = !id.includes('curl') && !id.includes('face-pull') && !id.includes('shrug');
    return {
      key: 'pull',
      label: '🫷 Upper Pull',
      sequenceRank: isCompoundPull ? 2 : 3,
      spinalLoad: id.includes('row') ? 0.9 : 0.45
    };
  }
  if (hasAny(allKeys, ['core', 'lowerBack'])) {
    return { key: 'core', label: '🧘 Core & Decompress', sequenceRank: 4, spinalLoad: 0.25 };
  }
  return { key: 'push', label: '🫸 Upper Push', sequenceRank: 2, spinalLoad: 0.5 };
}

/**
 * Determines what equipment an exercise (or its active variant) requires.
 * Returns one of: 'dumbbell' | 'bodyweight' | 'pullup_bar' | 'bench' | 'bands_cables' | 'barbell' | 'kettlebell'
 */
function getExerciseEquipmentKey(exOrId) {
  const ex = typeof exOrId === 'string' ? findRawExerciseById(exOrId) : exOrId;
  if (!ex) return 'bodyweight';
  const id = (ex.id || '').toLowerCase();

  // Check B4 Core & Spinal Hang active variant
  if (id === 'core-spinal-hang') {
    const st = appState && appState.exercises && appState.exercises['core-spinal-hang'];
    const vKey = (st && st.variantKey) || ex.activeVariantKey || ex.defaultVariantKey || 'childs-pose';
    return vKey === 'dead-hang' ? 'pullup_bar' : 'bodyweight';
  }
  if (id === 'core-decompression') return 'bodyweight';
  if (id.includes('pullup') || id.includes('chinup') || id.includes('hanging') || id.includes('muscle-up')) {
    return 'pullup_bar';
  }
  if (id.includes('bench') || id.includes('incline') || id.includes('decline') || id.includes('preacher') || id.includes('pullover') || id.includes('chest-supported') || id.includes('stepup')) {
    return 'bench';
  }
  if (
    id === 'goblet-squats' ||
    id === 'floor-press' ||
    id === 'bent-over-rows' ||
    id === 'rdls' ||
    id === 'overhead-press' ||
    id === 'reverse-lunges' ||
    id.startsWith('db-')
  ) {
    return 'dumbbell';
  }
  if (id.startsWith('bb-')) return 'barbell';
  if (id.startsWith('kb-')) return 'kettlebell';
  if (id.startsWith('bw-')) return 'bodyweight';
  if (id.includes('cable') || id.includes('face-pull') || id.includes('pulldown') || id.includes('band') || id.includes('pallof') || id.includes('pushdown') || id.includes('pullthrough')) {
    return 'bands_cables';
  }
  return 'bodyweight';
}

function isExerciseDoableWithUserEquipment(exOrId) {
  const eq = (appState && appState.availableEquipment) || DEFAULT_AVAILABLE_EQUIPMENT;
  const reqKey = getExerciseEquipmentKey(exOrId);
  if (reqKey === 'bench') {
    return Boolean(eq.bench && (eq.dumbbell || eq.barbell));
  }
  return Boolean(eq[reqKey]);
}

function getEquipmentAwareQuickAddPool() {
  const eq = (appState && appState.availableEquipment) || DEFAULT_AVAILABLE_EQUIPMENT;
  const fullCatalog = [
    // Lower Body
    { id: 'goblet-squats', pillar: 'legs', req: 'dumbbell', name: 'Goblet Squats', label: '🦵 Goblet Squats (Dumbbell)' },
    { id: 'rdls', pillar: 'legs', req: 'dumbbell', name: 'Romanian Deadlifts', label: '🦵 Romanian Deadlifts (Dumbbell)' },
    { id: 'reverse-lunges', pillar: 'legs', req: 'dumbbell', name: 'Dumbbell Reverse Lunges', label: '🦵 Dumbbell Reverse Lunges' },
    { id: 'db-sumo-squat', pillar: 'legs', req: 'dumbbell', name: 'Dumbbell Sumo Squat', label: '🦵 Dumbbell Sumo Squat' },
    { id: 'db-calf-raise', pillar: 'legs', req: 'dumbbell', name: 'Standing Dumbbell Calf Raise', label: '🦵 Standing Dumbbell Calf Raise' },
    { id: 'bw-squat', pillar: 'legs', req: 'bodyweight', name: 'Bodyweight Air Squat', label: '🦵 Bodyweight Air Squat (No Equip)' },
    { id: 'bw-walking-lunge', pillar: 'legs', req: 'bodyweight', name: 'Bodyweight Walking Lunges', label: '🦵 Bodyweight Walking Lunges (No Equip)' },
    { id: 'bw-glute-bridge', pillar: 'legs', req: 'bodyweight', name: 'Floor Glute Bridge', label: '🦵 Floor Glute Bridge (No Equip)' },
    { id: 'bw-calf-raise', pillar: 'legs', req: 'bodyweight', name: 'Bodyweight Calf Raises', label: '🦵 Bodyweight Calf Raises (No Equip)' },
    { id: 'bb-back-squat', pillar: 'legs', req: 'barbell', name: 'Barbell Back Squat', label: '🦵 Barbell Back Squat (Barbell)' },
    { id: 'bb-rdl', pillar: 'legs', req: 'barbell', name: 'Barbell Romanian Deadlift', label: '🦵 Barbell RDL (Barbell)' },
    { id: 'kb-swing', pillar: 'legs', req: 'kettlebell', name: 'Two-Hand Kettlebell Swing', label: '🦵 Kettlebell Swing (Kettlebell)' },
    { id: 'kb-goblet-squat', pillar: 'legs', req: 'kettlebell', name: 'Kettlebell Goblet Squat', label: '🦵 Kettlebell Goblet Squat' },

    // Upper Push
    { id: 'floor-press', pillar: 'push', req: 'dumbbell', name: 'Dumbbell Floor Press', label: '🫸 Dumbbell Floor Press (No Bench)' },
    { id: 'overhead-press', pillar: 'push', req: 'dumbbell', name: 'Dumbbell Overhead Press', label: '🫸 Dumbbell Overhead Press' },
    { id: 'db-lateral-raise', pillar: 'push', req: 'dumbbell', name: 'Dumbbell Lateral Raises', label: '🫸 Dumbbell Lateral Raises' },
    { id: 'db-arnold-press', pillar: 'push', req: 'dumbbell', name: 'Seated / Standing Arnold Press', label: '🫸 Dumbbell Arnold Press' },
    { id: 'db-tricep-overhead', pillar: 'push', req: 'dumbbell', name: 'Overhead Dumbbell Tricep Extension', label: '🫸 Dumbbell Overhead Tricep Extension' },
    { id: 'db-bench-press', pillar: 'push', req: 'bench', name: 'Flat Dumbbell Bench Press', label: '🫸 Flat Dumbbell Bench Press (Bench)' },
    { id: 'bw-pushup', pillar: 'push', req: 'bodyweight', name: 'Classic Floor Push-Ups', label: '🫸 Classic Floor Push-Ups (No Equip)' },
    { id: 'bw-pike-pushup', pillar: 'push', req: 'bodyweight', name: 'Pike Shoulder Push-Ups', label: '🫸 Pike Shoulder Push-Ups (No Equip)' },
    { id: 'bw-diamond-pushup', pillar: 'push', req: 'bodyweight', name: 'Diamond Tricep Push-Ups', label: '🫸 Diamond Tricep Push-Ups (No Equip)' },
    { id: 'bb-overhead-press', pillar: 'push', req: 'barbell', name: 'Standing Barbell Overhead Press', label: '🫸 Barbell Overhead Press (Barbell)' },
    { id: 'kb-clean-press', pillar: 'push', req: 'kettlebell', name: 'Kettlebell Clean & Press', label: '🫸 Kettlebell Clean & Press' },

    // Upper Pull
    { id: 'bent-over-rows', pillar: 'pull', req: 'dumbbell', name: 'Dumbbell Bent-Over Rows', label: '🫷 Dumbbell Bent-Over Rows' },
    { id: 'db-single-arm-row', pillar: 'pull', req: 'dumbbell', name: 'Single-Arm Staggered Dumbbell Row', label: '🫷 Single-Arm Dumbbell Row (No Bench)' },
    { id: 'db-bicep-curl', pillar: 'pull', req: 'dumbbell', name: 'Dumbbell Supinating Bicep Curls', label: '🫷 Dumbbell Supinating Bicep Curls' },
    { id: 'db-hammer-curl', pillar: 'pull', req: 'dumbbell', name: 'Dumbbell Neutral-Grip Hammer Curls', label: '🫷 Dumbbell Hammer Curls' },
    { id: 'db-rear-delt-fly', pillar: 'pull', req: 'dumbbell', name: 'Bent-Over Dumbbell Rear Delt Fly', label: '🫷 Dumbbell Rear Delt Fly' },
    { id: 'db-shrug', pillar: 'pull', req: 'dumbbell', name: 'Standing Dumbbell Shrugs', label: '🫷 Standing Dumbbell Shrugs' },
    { id: 'bw-superman', pillar: 'pull', req: 'bodyweight', name: 'Prone Floor Back & Rear-Delt Raise', label: '🫷 Prone Floor Back & Rear-Delt Raise (No Equip)' },
    { id: 'bw-inverted-row', pillar: 'pull', req: 'bodyweight', name: 'Bodyweight Inverted Row (Sturdy Table)', label: '🫷 Bodyweight Inverted Row (No Equip)' },
    { id: 'bw-pullup', pillar: 'pull', req: 'pullup_bar', name: 'Overhand Pull-Ups', label: '🫷 Overhand Pull-Ups (Pull-Up Bar)' },
    { id: 'bw-chinup', pillar: 'pull', req: 'pullup_bar', name: 'Underhand Chin-Ups', label: '🫷 Underhand Chin-Ups (Pull-Up Bar)' },
    { id: 'other-face-pull', pillar: 'pull', req: 'bands_cables', name: 'Band / Cable Face Pulls', label: '🫷 Band / Cable Face Pulls (Band/Cable)' },
    { id: 'other-band-pullapart', pillar: 'pull', req: 'bands_cables', name: 'Resistance Band Pull-Aparts', label: '🫷 Resistance Band Pull-Aparts (Band)' },
    { id: 'bb-bent-row', pillar: 'pull', req: 'barbell', name: 'Barbell Bent-Over Row', label: '🫷 Barbell Bent-Over Row (Barbell)' },
    { id: 'kb-gorilla-row', pillar: 'pull', req: 'kettlebell', name: 'Alternating Kettlebell Gorilla Rows', label: '🫷 Kettlebell Gorilla Rows' },

    // Core & Decompression
    { id: 'core-decompression', pillar: 'core', req: 'bodyweight', name: 'Core & Supine 90/90 Decompression', label: '🧘 Core & Supine 90/90 Decompression (Floor)' },
    { id: 'core-spinal-hang', pillar: 'core', req: 'bodyweight', name: "Child's Pose & Lat Traction (No Bar)", label: "🧘 Child's Pose & Lat Traction (Floor · No Bar)" },
    { id: 'bw-plank', pillar: 'core', req: 'bodyweight', name: 'Forearm RKC Plank', label: '🧘 Forearm RKC Plank (Floor)' },
    { id: 'bw-dead-bug', pillar: 'core', req: 'bodyweight', name: 'Contralateral Dead Bug', label: '🧘 Contralateral Dead Bug (Floor)' },
    { id: 'bw-bird-dog', pillar: 'core', req: 'bodyweight', name: 'Quadruped Bird-Dog', label: '🧘 Quadruped Bird-Dog (Floor)' }
  ];

  const filtered = fullCatalog.filter((item) => {
    if (item.req === 'bench') return Boolean(eq.bench && (eq.dumbbell || eq.barbell));
    return Boolean(eq[item.req]);
  });

  // Always guarantee at least floor/bodyweight options if user unchecked everything
  return filtered.length > 0 ? filtered : fullCatalog.filter((item) => item.req === 'bodyweight');
}

function getBestPillarRecommendation(pillarKey, dayKey) {
  const pool = getEquipmentAwareQuickAddPool().filter((x) => x.pillar === pillarKey);
  if (pool.length === 0) {
    return { recId: 'bw-squat', recName: 'Bodyweight Exercise' };
  }
  const currentIds = new Set([
    ...((appState.customRoutine && appState.customRoutine.dayA) || []),
    ...((appState.customRoutine && appState.customRoutine.dayB) || [])
  ]);
  const unused = pool.find((x) => !currentIds.has(x.id));
  const chosen = unused || (dayKey === 'dayB' && pool[1] ? pool[1] : pool[0]);
  return { recId: chosen.id, recName: chosen.name };
}

/**
 * Evaluates a Day's routine specifically for a MODERATE, SUSTAINABLE Full-Body Plan
 * AND verifies that every exercise matches the user's available equipment.
 */
function evaluateModeratePlan(dayKey) {
  const exercises = getDayExercises(dayKey);
  const count = exercises.length;
  const totalSets = count * 3;
  const estMinutes = Math.round(count * 9.5);

  const recLegs = getBestPillarRecommendation('legs', dayKey);
  const recPush = getBestPillarRecommendation('push', dayKey);
  const recPull = getBestPillarRecommendation('pull', dayKey);
  const recCore = getBestPillarRecommendation('core', dayKey);

  const pillars = {
    legs: { label: '🦵 Lower Body', count: 0, recId: recLegs.recId, recName: recLegs.recName },
    push: { label: '🫸 Upper Push', count: 0, recId: recPush.recId, recName: recPush.recName },
    pull: { label: '🫷 Upper Pull', count: 0, recId: recPull.recId, recName: recPull.recName },
    core: { label: '🧘 Core / Decompress', count: 0, recId: recCore.recId, recName: recCore.recName }
  };

  let totalSpinalLoad = 0;
  const equipmentMismatches = [];

  const classified = exercises.map((ex, index) => {
    const info = classifyExercisePillar(ex);
    if (pillars[info.key]) pillars[info.key].count += 1;
    totalSpinalLoad += info.spinalLoad;

    const reqEquip = getExerciseEquipmentKey(ex);
    const doable = isExerciseDoableWithUserEquipment(ex);
    if (!doable) {
      const replacement = getBestPillarRecommendation(info.key, dayKey);
      equipmentMismatches.push({
        index,
        exId: ex.id,
        exName: ex.name,
        reqKey: reqEquip,
        reqLabel: EQUIPMENT_LABELS[reqEquip] || reqEquip,
        replacementId: replacement.recId,
        replacementName: replacement.recName
      });
    }

    return { ex, index, reqEquip, doable, ...info };
  });

  // Check if sequence is optimal (rank should be non-decreasing: Legs(1) -> Push/Pull(2) -> Isolation(3) -> Core/Decompress(4))
  let isSequenceOptimal = true;
  let sequenceIssueText = '';
  for (let i = 0; i < classified.length - 1; i++) {
    if (classified[i].sequenceRank > classified[i + 1].sequenceRank) {
      isSequenceOptimal = false;
      if (classified[i].key === 'core') {
        sequenceIssueText = `Move "${classified[i].ex.name}" to the end (#${count}) so you don't pre-fatigue your core stabilizer muscles before "${classified[i + 1].ex.name}".`;
      } else if (classified[i + 1].key === 'legs' && classified[i].key !== 'legs') {
        sequenceIssueText = `Put "${classified[i + 1].ex.name}" earlier (#1) while your legs and lower-back bracing are freshest.`;
      } else {
        sequenceIssueText = `Put heavy compound lifts before smaller isolation/core exercises for better energy and joint safety.`;
      }
      break;
    }
  }

  const missingPillars = Object.entries(pillars)
    .filter(([, p]) => p.count === 0)
    .map(([k, p]) => ({ key: k, ...p }));

  const overloadedPillars = Object.entries(pillars)
    .filter(([, p]) => p.count >= 3)
    .map(([, p]) => p.label);

  const tips = [];
  let statusLevel = 'sweet-spot'; // 'sweet-spot' | 'caution' | 'hardcore-warning'
  let badgeText = '✅ SWEET SPOT · MODERATE & SUSTAINABLE';
  let summaryText = `Ideal moderate load (${count} exercises · ${totalSets} sets · ~${estMinutes} mins). Every exercise matches your selected equipment!`;

  if (equipmentMismatches.length > 0) {
    statusLevel = 'caution';
    badgeText = '🛠️ EQUIPMENT MISMATCH DETECTED';
    equipmentMismatches.forEach((m) => {
      tips.push(
        `Equipment Alert: "${m.exName}" requires ${m.reqLabel} (which you unchecked above). Click "🔄 Swap to Available Equipment" to replace it with "${m.replacementName}".`
      );
    });
  }

  if (count > 5 || totalSets > 15 || totalSpinalLoad > 3.6) {
    statusLevel = 'hardcore-warning';
    badgeText = '⚠️ OVER MODERATE LIMIT · GETTING HARDCORE';
    summaryText = `This day has ${count} exercises (${totalSets} sets, ~${estMinutes} mins). For a moderate full-body plan, 4–5 exercises (12–15 sets) is the upper limit before recovery & form quality drop.`;
    tips.push(
      `Trim ${count - 5 > 0 ? count - 5 : 1} exercise(s) or move one to ${dayKey === 'dayA' ? 'Day B' : 'Day A'} to stay in the 12–15 set Moderate Sweet Spot.`
    );
  } else if (count < 3) {
    statusLevel = 'caution';
    badgeText = '💡 LIGHT / EXPRESS SESSION';
    summaryText = `Currently ${count} exercise(s) (${totalSets} sets, ~${estMinutes} mins). Great for a quick recovery day, or add ${4 - count} more for a complete 4-pillar moderate workout.`;
  }

  if (overloadedPillars.length > 0) {
    if (statusLevel === 'sweet-spot') statusLevel = 'caution';
    tips.push(
      `High overlap on ${overloadedPillars.join(', ')} (3+ exercises). On a moderate full-body plan, 1–2 exercises per movement pattern prevents local joint overuse.`
    );
  }

  if (missingPillars.length > 0) {
    if (statusLevel === 'sweet-spot') {
      statusLevel = 'caution';
      badgeText = '💡 MODERATE LOAD · MISSING MOVEMENT PILLAR';
    }
    tips.push(
      `Missing ${missingPillars.map((m) => m.label).join(' & ')} on ${dayKey === 'dayA' ? 'Day A' : 'Day B'}. Click a "+ Add" pill below (filtered to your equipment) to balance all 4 full-body pillars.`
    );
  }

  if (!isSequenceOptimal && sequenceIssueText) {
    if (statusLevel === 'sweet-spot') {
      statusLevel = 'caution';
      badgeText = '💡 GOOD MODERATE VOLUME · ORDER TIP';
    }
    tips.push(`Order Suggestion: ${sequenceIssueText}`);
  }

  if (tips.length === 0) {
    tips.push(
      'Sequence & Equipment Check Passed: Compound Lower Body first → Upper Push & Pull in the middle → Core & Spinal Decompression last, using only your available equipment.'
    );
  }

  // Load meter percentage (4 exercises / 12 sets = 72% right inside the 60%–85% Moderate Sweet Spot)
  const loadPct = Math.min(100, Math.round((count / 6) * 85 + (totalSpinalLoad / 4.2) * 15));

  return {
    dayKey,
    count,
    totalSets,
    estMinutes,
    loadPct,
    statusLevel,
    badgeText,
    summaryText,
    pillars,
    missingPillars,
    equipmentMismatches,
    isSequenceOptimal,
    tips,
    classified
  };
}

function renderModerateCoachWidget() {
  if (!moderateCoachWidget) return;
  const dayKey = appState.activeDay;
  const evalA = evaluateModeratePlan('dayA');
  const evalB = evaluateModeratePlan('dayB');
  const cur = dayKey === 'dayA' ? evalA : evalB;

  if (togglePlanAssistantBtn) {
    togglePlanAssistantBtn.classList.toggle('active', Boolean(appState.planAssistantOpen));
  }

  const eq = (appState && appState.availableEquipment) || DEFAULT_AVAILABLE_EQUIPMENT;
  const equipPillsHtml = Object.entries(EQUIPMENT_LABELS)
    .map(([eqKey, eqLabel]) => {
      const isChecked = Boolean(eq[eqKey]);
      return `
        <button
          type="button"
          class="lib-filter-pill equip-selector-pill ${isChecked ? 'active' : ''}"
          data-action="toggle-user-equipment"
          data-equip-key="${eqKey}"
          aria-pressed="${isChecked}"
          title="Toggle whether you have ${eqLabel}"
        >
          <span>${isChecked ? '✓' : '+'}</span>
          <span>${eqLabel}</span>
        </button>
      `;
    })
    .join('');

  const pillarChipsHtml = Object.entries(cur.pillars)
    .map(([, p]) => {
      const covered = p.count > 0;
      const overloaded = p.count >= 3;
      return `
        <div class="coach-pillar-chip ${covered ? (overloaded ? 'pillar-over' : 'pillar-ok') : 'pillar-missing'}">
          <span>${p.label}</span>
          <strong>${covered ? `${p.count}× ✓` : 'Missing'}</strong>
          ${
            !covered
              ? `<button type="button" class="coach-quick-add-btn" data-action="coach-add-exercise" data-day="${dayKey}" data-ex-id="${p.recId}" title="Add ${p.recName} (Matches your equipment)">+ Add ${p.recName}</button>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  const tipsHtml = cur.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join('');

  // Quick-add options strictly filtered to the user's selected equipment!
  const quickAddPool = getEquipmentAwareQuickAddPool();

  const buildDayBuilderColumn = (dKey, dLabel, dEval) => {
    const otherDay = dKey === 'dayA' ? 'dayB' : 'dayA';
    const otherLabel = dKey === 'dayA' ? 'Day B' : 'Day A';
    const rows = dEval.classified
      .map(
        (item, idx) => `
        <div class="builder-ex-row ${!item.doable ? 'builder-row-mismatch' : ''}">
          <div class="builder-ex-left">
            <span class="builder-order-tag">${dKey === 'dayA' ? 'A' : 'B'}${idx + 1}</span>
            <div>
              <div class="builder-ex-name">
                ${escapeHtml(item.ex.name)}
                ${!item.doable ? `<span class="equip-mismatch-tag" title="Requires ${EQUIPMENT_LABELS[item.reqEquip] || item.reqEquip}">⚠️ No ${EQUIPMENT_LABELS[item.reqEquip] || item.reqEquip}</span>` : ''}
              </div>
              <div class="builder-ex-meta">${item.label} · ${escapeHtml(item.ex.scheme)}</div>
            </div>
          </div>
          <div class="builder-ex-actions">
            <button type="button" class="builder-icon-btn" data-action="move-ex-up" data-day="${dKey}" data-index="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move Up earlier in workout">↑</button>
            <button type="button" class="builder-icon-btn" data-action="move-ex-down" data-day="${dKey}" data-index="${idx}" ${idx === dEval.classified.length - 1 ? 'disabled' : ''} title="Move Down later in workout">↓</button>
            <button type="button" class="builder-icon-btn" data-action="transfer-ex-day" data-from-day="${dKey}" data-index="${idx}" title="Move to ${otherLabel}">⇄ ${otherLabel}</button>
            <button type="button" class="builder-icon-btn danger" data-action="remove-ex-day" data-day="${dKey}" data-index="${idx}" ${dEval.classified.length <= 1 ? 'disabled' : ''} title="Remove from ${dLabel}">✕</button>
          </div>
        </div>
      `
      )
      .join('');

    const optionsHtml = quickAddPool
      .map((opt) => `<option value="${opt.id}">${opt.label}</option>`)
      .join('');

    return `
      <div class="builder-day-col ${appState.activeDay === dKey ? 'active-builder-col' : ''}">
        <div class="builder-col-header">
          <div>
            <span class="builder-day-title">${dLabel}</span>
            <span class="builder-day-sub">${dEval.count} exercises · ${dEval.totalSets} sets (~${dEval.estMinutes}m)</span>
          </div>
          <span class="builder-status-dot status-${dEval.statusLevel}">${
            dEval.statusLevel === 'sweet-spot'
              ? 'Moderate ✓'
              : dEval.statusLevel === 'hardcore-warning'
              ? 'Too Heavy ⚠️'
              : 'Tip 💡'
          }</span>
        </div>
        <div class="builder-ex-list">${rows}</div>
        <div class="builder-add-bar">
          <select id="quickAddSelect-${dKey}" class="builder-select" aria-label="Add doable exercise to ${dLabel}">
            ${optionsHtml}
          </select>
          <button type="button" class="btn-ghost btn-xs" data-action="builder-select-add" data-day="${dKey}">+ Add to ${dLabel}</button>
        </div>
      </div>
    `;
  };

  moderateCoachWidget.innerHTML = `
    <!-- Dedicated Page Hero Header -->
    <section class="analysis-hero-card">
      <div class="analysis-hero-top">
        <div>
          <span class="exercise-order-badge">MODERATE FULL-BODY PLANNER &amp; AI COACH</span>
          <h2 class="library-main-heading">Day A &amp; Day B — Plan Rearranger &amp; Moderate Coach</h2>
          <p class="library-main-desc">
            First select the equipment you own below so the Coach only recommends exercises you can do. Then customize your <strong>Day A</strong> and <strong>Day B</strong> routines while staying inside the <strong>Moderate Sweet Spot (3–5 exercises · 9–15 sets · ~35–45 mins)</strong>.
          </p>
        </div>
        <div class="analysis-hero-actions">
          <button type="button" class="btn-secondary btn-sm" data-action="back-to-tracker">
            ← Back to 2-Day Workout Tracker
          </button>
          <button type="button" class="btn-accent btn-sm" data-action="coach-auto-order-both">
            ✨ Auto-Order Day A &amp; B
          </button>
          <button type="button" class="btn-danger-outline btn-sm" data-action="coach-reset-default-plan">
            ↺ Restore Default Plan
          </button>
        </div>
      </div>

      <!-- Step 1: Ask First What Equipment the User Has -->
      <div class="coach-equipment-bar" role="region" aria-label="Select Your Available Workout Equipment">
        <div class="coach-equip-prompt">
          <span class="coach-equip-badge">🤖 STEP 1 · YOUR EQUIPMENT</span>
          <span class="coach-equip-question">What equipment do you have available? (Click to toggle — suggestions &amp; quick-add only show exercises you can do):</span>
        </div>
        <div class="coach-equip-pills">
          ${equipPillsHtml}
        </div>
      </div>
    </section>

    <!-- Step 2: Moderate Coach Evaluation for Active Day (with Day A / Day B Switcher) -->
    <section class="analysis-panel-card">
      <div class="analysis-panel-header">
        <div>
          <span class="exercise-order-badge">STEP 2 · MODERATE LOAD &amp; 4-PILLAR CHECK</span>
          <h3 class="analysis-panel-title">🩺 Moderate Workout Evaluation (${dayKey === 'dayA' ? '🟦 Day A Routine' : '🟪 Day B Routine'})</h3>
        </div>
        <div class="library-filter-pills" role="group" aria-label="Switch Coach Evaluation Day">
          <button type="button" class="lib-filter-pill ${dayKey === 'dayA' ? 'active' : ''}" data-action="coach-switch-day" data-day="dayA">
            🟦 Inspect Day A (${evalA.count} Ex · ${evalA.totalSets} Sets)
          </button>
          <button type="button" class="lib-filter-pill ${dayKey === 'dayB' ? 'active' : ''}" data-action="coach-switch-day" data-day="dayB">
            🟪 Inspect Day B (${evalB.count} Ex · ${evalB.totalSets} Sets)
          </button>
        </div>
      </div>

      <div class="coach-summary-bar status-${cur.statusLevel}">
        <div class="coach-summary-left">
          <div class="coach-badge-row">
            <span class="coach-verdict-badge status-${cur.statusLevel}">${cur.badgeText}</span>
            <span class="coach-time-pill">⏱ ~${cur.estMinutes} min · ${cur.totalSets} total sets (Moderate Cap: 15 sets)</span>
          </div>
          <p class="coach-summary-text">${escapeHtml(cur.summaryText)}</p>
          <ul class="coach-tips-list">${tipsHtml}</ul>
        </div>

        <div class="coach-summary-right">
          <div class="coach-meter-box">
            <div class="coach-meter-labels">
              <span>Light</span>
              <span class="sweet-spot-label">🎯 Moderate Sweet Spot (3–5 Ex)</span>
              <span>Hardcore ⚠️</span>
            </div>
            <div class="coach-meter-track">
              <div class="coach-sweet-zone" title="Ideal Moderate Zone: 3 to 5 exercises (9–15 sets)"></div>
              <div class="coach-meter-fill status-${cur.statusLevel}" style="width: ${cur.loadPct}%"></div>
            </div>
          </div>

          <div class="coach-action-btns">
            ${
              cur.equipmentMismatches.length > 0
                ? `<button type="button" class="btn-accent btn-xs" data-action="coach-swap-equipment" data-day="${dayKey}" title="Automatically swap exercises that need missing equipment with alternatives you can do">🔄 Swap to Available Equipment (${cur.equipmentMismatches.length})</button>`
                : ''
            }
            ${
              !cur.isSequenceOptimal
                ? `<button type="button" class="btn-accent btn-xs" data-action="coach-auto-order" data-day="${dayKey}" title="Put Compound Legs first, Upper Push/Pull second, and Core/Decompression last">✨ Auto-Order ${dayKey === 'dayA' ? 'Day A' : 'Day B'}</button>`
                : ''
            }
            ${
              cur.count > 5
                ? `<button type="button" class="btn-accent btn-xs" data-action="coach-trim-moderate" data-day="${dayKey}" title="Trim excess exercises to stay within the 5-exercise moderate limit">⚖️ Trim to Moderate Cap (5)</button>`
                : ''
            }
          </div>
        </div>
      </div>

      <div class="coach-pillars-bar" style="margin-top: 0.9rem;" aria-label="4 Moderate Full-Body Pillars Check">
        ${pillarChipsHtml}
      </div>
    </section>

    <!-- Step 3: Always-Visible Side-by-Side Day A & Day B Plan Rearranger Board -->
    <section class="analysis-panel-card">
      <div class="analysis-panel-header">
        <div>
          <span class="exercise-order-badge">STEP 3 · SIDE-BY-SIDE ROUTINE REARRANGER</span>
          <h3 class="analysis-panel-title">🧭 Rearrange Day A &amp; Day B Exercises (Filtered to Your Equipment)</h3>
          <p class="coach-builder-desc">
            Use <strong>↑ / ↓</strong> to change exercise order, <strong>⇄ Day A / B</strong> to move an exercise to the other day, or pick from the dropdown below (which only lists exercises matching your equipment from Step 1).
          </p>
        </div>
      </div>
      <div class="builder-two-col">
        ${buildDayBuilderColumn('dayA', '🟦 Day A Routine', evalA)}
        ${buildDayBuilderColumn('dayB', '🟪 Day B Routine', evalB)}
      </div>
    </section>
  `;
}

function autoOrderRoutineDay(dayKey) {
  const list = getDayExercises(dayKey);
  const sorted = [...list].sort((a, b) => {
    const rankA = classifyExercisePillar(a).sequenceRank;
    const rankB = classifyExercisePillar(b).sequenceRank;
    return rankA - rankB;
  });
  appState.customRoutine[dayKey] = sorted.map((x) => x.id);
}

function addExerciseToRoutineDay(dayKey, exId) {
  if (!appState.customRoutine || !Array.isArray(appState.customRoutine[dayKey])) {
    appState.customRoutine = getDefaultRoutineOrder();
  }
  const dayList = appState.customRoutine[dayKey];
  const dayLabel = dayKey === 'dayA' ? 'Day A' : 'Day B';
  if (dayList.includes(exId)) {
    showToast(`Already in ${dayLabel}!`);
    return false;
  }
  const raw = findRawExerciseById(exId);
  if (!raw) return false;
  ensureExerciseState(raw);

  // Insert right before the final Core/Decompression slot if one is at the end
  const lastId = dayList[dayList.length - 1];
  const lastEx = lastId ? findRawExerciseById(lastId) : null;
  if (lastEx && classifyExercisePillar(lastEx).key === 'core' && classifyExercisePillar(raw).key !== 'core') {
    dayList.splice(dayList.length - 1, 0, exId);
  } else {
    dayList.push(exId);
  }

  saveAppState();
  updateHeaderAndStats();
  renderExerciseCards();
  const evalNow = evaluateModeratePlan(dayKey);
  if (evalNow.count > 5) {
    showToast(`⚠️ Added "${raw.name}" (${evalNow.count} exercises on ${dayLabel} — above 5-exercise moderate cap)`);
  } else {
    showToast(`✓ Added "${raw.name}" to ${dayLabel} (${evalNow.count} exercises · Moderate Load)`);
  }
  return true;
}

function handleRoutineRearrangeClick(e) {
  const backTrackerBtn = e.target.closest('[data-action="back-to-tracker"]');
  if (backTrackerBtn) {
    window.location.hash = 'tracker';
    switchPageView('tracker');
    return true;
  }

  const switchCoachDayBtn = e.target.closest('[data-action="coach-switch-day"]');
  if (switchCoachDayBtn) {
    const targetDay = switchCoachDayBtn.getAttribute('data-day');
    if (targetDay === 'dayA' || targetDay === 'dayB') {
      appState.activeDay = targetDay;
      saveAppState();
      updateHeaderAndStats();
      renderExerciseCards();
    }
    return true;
  }

  const equipToggleBtn = e.target.closest('[data-action="toggle-user-equipment"]');
  if (equipToggleBtn) {
    const eqKey = equipToggleBtn.getAttribute('data-equip-key');
    if (eqKey) {
      if (!appState.availableEquipment) {
        appState.availableEquipment = { ...DEFAULT_AVAILABLE_EQUIPMENT };
      }
      appState.availableEquipment[eqKey] = !appState.availableEquipment[eqKey];
      // Ensure at least Bodyweight/Floor stays enabled if everything else is turned off
      const anyEnabled = Object.values(appState.availableEquipment).some(Boolean);
      if (!anyEnabled) {
        appState.availableEquipment.bodyweight = true;
      }
      // If user unchecked Pull-Up Bar while B4 is set to dead-hang, automatically switch B4 to Child's Pose (No Bar)
      if (
        eqKey === 'pullup_bar' &&
        !appState.availableEquipment.pullup_bar &&
        appState.exercises['core-spinal-hang'] &&
        appState.exercises['core-spinal-hang'].variantKey === 'dead-hang'
      ) {
        appState.exercises['core-spinal-hang'].variantKey = 'childs-pose';
      }
      saveAppState();
      updateHeaderAndStats();
      renderExerciseCards();
      const statusStr = appState.availableEquipment[eqKey] ? 'Available ✓' : 'Not Available ✕';
      showToast(`🛠️ ${EQUIPMENT_LABELS[eqKey] || eqKey}: ${statusStr} (Suggestions updated)`);
    }
    return true;
  }

  const swapEquipBtn = e.target.closest('[data-action="coach-swap-equipment"]');
  if (swapEquipBtn) {
    const dKey = swapEquipBtn.getAttribute('data-day') || appState.activeDay;
    const evalNow = evaluateModeratePlan(dKey);
    const arr = appState.customRoutine[dKey];
    if (arr && evalNow.equipmentMismatches.length > 0) {
      evalNow.equipmentMismatches.forEach((m) => {
        if (m.exId === 'core-spinal-hang' && m.reqKey === 'pullup_bar') {
          if (appState.exercises['core-spinal-hang']) {
            appState.exercises['core-spinal-hang'].variantKey = 'childs-pose';
          }
        } else if (m.replacementId && !arr.includes(m.replacementId)) {
          arr[m.index] = m.replacementId;
          const rawRep = findRawExerciseById(m.replacementId);
          if (rawRep) ensureExerciseState(rawRep);
        }
      });
      saveAppState();
      updateHeaderAndStats();
      renderExerciseCards();
      showToast('🔄 Swapped exercises to match your available equipment!');
    }
    return true;
  }

  const moveUpBtn = e.target.closest('[data-action="move-ex-up"]');
  if (moveUpBtn) {
    const dKey = moveUpBtn.getAttribute('data-day');
    const idx = Number(moveUpBtn.getAttribute('data-index'));
    const arr = appState.customRoutine[dKey];
    if (arr && idx > 0 && idx < arr.length) {
      const tmp = arr[idx - 1];
      arr[idx - 1] = arr[idx];
      arr[idx] = tmp;
      saveAppState();
      updateHeaderAndStats();
      renderExerciseCards();
      showToast('Moved exercise earlier in sequence.');
    }
    return true;
  }

  const moveDownBtn = e.target.closest('[data-action="move-ex-down"]');
  if (moveDownBtn) {
    const dKey = moveDownBtn.getAttribute('data-day');
    const idx = Number(moveDownBtn.getAttribute('data-index'));
    const arr = appState.customRoutine[dKey];
    if (arr && idx >= 0 && idx < arr.length - 1) {
      const tmp = arr[idx + 1];
      arr[idx + 1] = arr[idx];
      arr[idx] = tmp;
      saveAppState();
      updateHeaderAndStats();
      renderExerciseCards();
      showToast('Moved exercise later in sequence.');
    }
    return true;
  }

  const transferBtn = e.target.closest('[data-action="transfer-ex-day"]');
  if (transferBtn) {
    const fromDay = transferBtn.getAttribute('data-from-day');
    const toDay = fromDay === 'dayA' ? 'dayB' : 'dayA';
    const idx = Number(transferBtn.getAttribute('data-index'));
    const fromArr = appState.customRoutine[fromDay];
    const toArr = appState.customRoutine[toDay];
    if (fromArr && toArr && fromArr.length > 1 && idx >= 0 && idx < fromArr.length) {
      const [movedId] = fromArr.splice(idx, 1);
      if (!toArr.includes(movedId)) {
        toArr.push(movedId);
      }
      saveAppState();
      updateHeaderAndStats();
      renderExerciseCards();
      const movedEx = findRawExerciseById(movedId);
      showToast(`Moved "${movedEx ? movedEx.name : movedId}" to ${toDay === 'dayA' ? 'Day A' : 'Day B'}`);
    } else if (fromArr && fromArr.length <= 1) {
      showToast('Keep at least 1 exercise on each workout day.');
    }
    return true;
  }

  const removeBtn = e.target.closest('[data-action="remove-ex-day"]');
  if (removeBtn) {
    const dKey = removeBtn.getAttribute('data-day');
    const idx = Number(removeBtn.getAttribute('data-index'));
    const arr = appState.customRoutine[dKey];
    if (arr && arr.length > 1 && idx >= 0 && idx < arr.length) {
      const [removedId] = arr.splice(idx, 1);
      saveAppState();
      updateHeaderAndStats();
      renderExerciseCards();
      const remEx = findRawExerciseById(removedId);
      showToast(`Removed "${remEx ? remEx.name : removedId}" from ${dKey === 'dayA' ? 'Day A' : 'Day B'}`);
    }
    return true;
  }

  const toggleBuilderBtn = e.target.closest('[data-action="toggle-plan-builder"]');
  if (toggleBuilderBtn) {
    appState.planAssistantOpen = !appState.planAssistantOpen;
    saveAppState();
    renderModerateCoachWidget();
    return true;
  }

  const autoOrderBtn = e.target.closest('[data-action="coach-auto-order"]');
  if (autoOrderBtn) {
    const dKey = autoOrderBtn.getAttribute('data-day') || appState.activeDay;
    autoOrderRoutineDay(dKey);
    saveAppState();
    updateHeaderAndStats();
    renderExerciseCards();
    showToast('✨ Auto-ordered: Compound Legs → Upper Push/Pull → Core & Decompression!');
    return true;
  }

  const autoOrderBothBtn = e.target.closest('[data-action="coach-auto-order-both"]');
  if (autoOrderBothBtn) {
    autoOrderRoutineDay('dayA');
    autoOrderRoutineDay('dayB');
    saveAppState();
    updateHeaderAndStats();
    renderExerciseCards();
    showToast('✨ Auto-ordered both Day A & Day B for optimal energy & spine safety!');
    return true;
  }

  const trimBtn = e.target.closest('[data-action="coach-trim-moderate"]');
  if (trimBtn) {
    const dKey = trimBtn.getAttribute('data-day') || appState.activeDay;
    autoOrderRoutineDay(dKey);
    const arr = appState.customRoutine[dKey];
    if (arr && arr.length > 5) {
      // Keep the first 4 core compounds + the final decompression exercise
      const lastCore = arr[arr.length - 1];
      appState.customRoutine[dKey] = [...arr.slice(0, 4), lastCore];
      saveAppState();
      updateHeaderAndStats();
      renderExerciseCards();
      showToast('⚖️ Trimmed to 5 exercises (15 sets) — back in the Moderate Sweet Spot!');
    }
    return true;
  }

  const quickAddPillarBtn = e.target.closest('[data-action="coach-add-exercise"]');
  if (quickAddPillarBtn) {
    const dKey = quickAddPillarBtn.getAttribute('data-day') || appState.activeDay;
    const exId = quickAddPillarBtn.getAttribute('data-ex-id');
    if (exId) addExerciseToRoutineDay(dKey, exId);
    return true;
  }

  const selectAddBtn = e.target.closest('[data-action="builder-select-add"]');
  if (selectAddBtn) {
    const dKey = selectAddBtn.getAttribute('data-day');
    const sel = document.getElementById(`quickAddSelect-${dKey}`);
    if (sel && sel.value) {
      addExerciseToRoutineDay(dKey, sel.value);
    }
    return true;
  }

  const resetDefaultBtn = e.target.closest('[data-action="coach-reset-default-plan"]');
  if (resetDefaultBtn) {
    appState.customRoutine = getDefaultRoutineOrder();
    saveAppState();
    updateHeaderAndStats();
    renderExerciseCards();
    showToast('↺ Restored Default Moderate 2-Day Full-Body Plan!');
    return true;
  }

  return false;
}

if (togglePlanAssistantBtn) {
  togglePlanAssistantBtn.addEventListener('click', () => {
    window.location.hash = 'planner';
    switchPageView('planner');
  });
}

if (moderateCoachWidget) {
  moderateCoachWidget.addEventListener('click', (e) => {
    handleRoutineRearrangeClick(e);
  });
}
