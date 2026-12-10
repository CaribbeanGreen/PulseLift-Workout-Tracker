function calculateDayStats(dayKey) {
  const exercises = getDayExercises(dayKey);
  let completedSets = 0;
  let totalSets = 0;
  let totalVolume = 0;

  exercises.forEach((ex) => {
    const exState = ensureExerciseState(ex);
    exState.sets.forEach((s) => {
      totalSets += 1;
      if (s.completed) {
        completedSets += 1;
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (w > 0 && r > 0) {
          totalVolume += w * r;
        }
      }
    });
  });

  return { completedSets, totalSets, totalVolume: Math.round(totalVolume * 10) / 10 };
}

function updateHeaderAndStats() {
  const statsA = calculateDayStats('dayA');
  const statsB = calculateDayStats('dayB');

  tabDayAProgress.textContent = `${statsA.completedSets}/${statsA.totalSets}`;
  tabDayBProgress.textContent = `${statsB.completedSets}/${statsB.totalSets}`;

  const isDayA = appState.activeDay === 'dayA';
  tabDayA.classList.toggle('active', isDayA);
  tabDayA.setAttribute('aria-selected', String(isDayA));
  tabDayB.classList.toggle('active', !isDayA);
  tabDayB.setAttribute('aria-selected', String(!isDayA));

  const currentProgram = WORKOUT_PROGRAM[appState.activeDay];
  const currentStats = isDayA ? statsA : statsB;

  activeDayHeading.textContent = currentProgram.name;
  activeDayDesc.textContent = currentProgram.description;
  setsCompletedStat.textContent = `${currentStats.completedSets} / ${currentStats.totalSets}`;
  dayVolumeStat.textContent = `${currentStats.totalVolume.toLocaleString()} kg`;

  const pct =
    currentStats.totalSets > 0
      ? Math.round((currentStats.completedSets / currentStats.totalSets) * 100)
      : 0;
  dayProgressBar.style.width = `${pct}%`;

  autoStartTimerCheckbox.checked = appState.autoStartTimer;
  updateSoundToggleUI();
  renderModerateCoachWidget();
}

function renderExerciseCards() {
  const dayKey = appState.activeDay;
  const exercises = getDayExercises(dayKey);
  const otherDayLabel = dayKey === 'dayA' ? 'Day B' : 'Day A';

  workoutContainer.innerHTML = exercises
    .map((ex, idx) => {
      const exState = ensureExerciseState(ex);
      const allSetsDone = exState.sets.every((s) => s.completed);
      const repUnitLabel = ex.unitOverride || 'reps';
      const pillarInfo = classifyExercisePillar(ex);

      const variantsHtml =
        ex.variants && ex.variants.length
          ? `
          <div class="variant-switcher-bar" role="group" aria-label="Choose Exercise Equipment / Alternative">
            <span class="variant-switcher-label">EQUIPMENT / NO-BAR ALTERNATIVE:</span>
            <div class="variant-pills-row">
              ${ex.variants
                .map(
                  (v) => `
                <button
                  type="button"
                  class="lib-filter-pill ${ex.activeVariantKey === v.key ? 'active' : ''}"
                  data-action="swap-variant"
                  data-exercise-id="${ex.id}"
                  data-variant-key="${v.key}"
                >
                  ${v.label}
                </button>`
                )
                .join('')}
            </div>
          </div>`
          : '';

      const musclesHtml = ex.muscles
        .map(
          (m) => `
          <button
            type="button"
            class="muscle-tag ${m.primary ? 'primary-muscle' : ''}"
            data-muscle-key="${m.key}"
            title="${m.name}"
          >
            <span class="muscle-dot ${m.primary ? 'primary-dot' : 'secondary-dot'}"></span>
            <span>${m.name}</span>
          </button>`
        )
        .join('');

      const cuesHtml = ex.cues.map((c) => `<li>${c}</li>`).join('');

      const setPillsHtml = exState.sets
        .map(
          (s, idx) => `
          <button
            type="button"
            class="set-pill ${s.completed ? 'completed' : ''}"
            data-action="toggle-set"
            data-exercise-id="${ex.id}"
            data-set-index="${idx}"
            aria-pressed="${s.completed}"
            title="Toggle Set ${idx + 1} completion"
          >
            <span>Set ${idx + 1}</span>
            <span>${s.completed ? '✓' : '○'}</span>
          </button>
        `
        )
        .join('');

      const setRowsHtml = exState.sets
        .map(
          (s, idx) => `
          <div class="set-log-row ${s.completed ? 'row-completed' : ''}" data-row-exercise="${ex.id}" data-row-index="${idx}">
            <span class="set-row-badge">#${idx + 1}</span>
            <div class="input-with-unit">
              <input
                type="number"
                class="log-input"
                min="0"
                max="500"
                step="0.5"
                value="${s.weight}"
                data-action="input-weight"
                data-exercise-id="${ex.id}"
                data-set-index="${idx}"
                aria-label="${ex.name} Set ${idx + 1} Weight in kilograms"
              />
              <span class="input-unit">kg</span>
            </div>
            <div class="input-with-unit">
              <input
                type="number"
                class="log-input"
                min="0"
                max="999"
                step="1"
                value="${s.reps}"
                data-action="input-reps"
                data-exercise-id="${ex.id}"
                data-set-index="${idx}"
                aria-label="${ex.name} Set ${idx + 1} ${repUnitLabel}"
              />
              <span class="input-unit">${repUnitLabel}</span>
            </div>
            <button
              type="button"
              class="set-check-btn ${s.completed ? 'completed' : ''}"
              data-action="toggle-set"
              data-exercise-id="${ex.id}"
              data-set-index="${idx}"
              aria-label="Mark Set ${idx + 1} complete"
              title="Mark Set ${idx + 1} complete"
            >
              ✓
            </button>
          </div>
        `
        )
        .join('');

      return `
        <article class="exercise-card ${allSetsDone ? 'card-completed' : ''}" data-day="${dayKey}" data-card-exercise="${ex.id}">
          <div class="card-top-bar">
            <div>
              <span class="exercise-order-badge">${ex.order} · ${pillarInfo.label} · ${allSetsDone ? 'COMPLETED' : '3D FORM'}</span>
              <h3 class="exercise-title">${ex.name}</h3>
            </div>
            <div class="exercise-prescription">
              <span class="rep-scheme-badge">${ex.scheme}</span>
              <button
                type="button"
                class="quick-rest-trigger"
                data-action="start-exercise-rest"
                data-rest-seconds="${ex.restSeconds}"
                data-rest-label="${ex.name.toUpperCase()} (${ex.restLabel})"
                title="Start recommended ${ex.restLabel} rest timer"
              >
                ⏱ Rest ${ex.restSeconds === 180 ? '3m' : ex.restSeconds + 's'}
              </button>
              ${formGuideLinkHtml(ex.id)}
            </div>
          </div>

          ${variantsHtml}

          <div class="visual-stage">
            <div class="stage-3d-column">
              ${humanCardPosterHtml(ex, `data-action="open-3d-studio" data-exercise-id="${ex.id}"`)}
            </div>

            <div class="cues-and-muscles">
              <div class="muscle-tags" aria-label="Target muscles">
                ${musclesHtml}
              </div>
              <ul class="form-cues-list" aria-label="Key Form Cues">
                ${cuesHtml}
              </ul>
            </div>
          </div>

          <div class="tracker-section">
            <div class="set-pills-bar">
              <span class="set-pills-label">Quick Set Pills</span>
              <div class="set-pills-group">
                ${setPillsHtml}
              </div>
            </div>

            <div class="set-log-table">
              <div class="set-log-header">
                <span>Set</span>
                <span>Weight (kg)</span>
                <span>${ex.unitOverride ? 'Duration (sec)' : 'Reps Completed'}</span>
                <span style="text-align:right">Done</span>
              </div>
              ${setRowsHtml}
            </div>
          </div>
        </article>
      `;
    })
    .join('');

}

/* ==========================================================================
   3D Studio: the Three.js Human in a modal (the old WebGL Studio was retired in step 6)
   ========================================================================== */
/* Human Studio (rebuild step 6a): exercises with a form guide open the Three.js Human guide,
   embedded, instead of the old shape-built figure. */
const humanStudioModal = document.getElementById('humanStudioModal');
const humanStudioFrame = document.getElementById('humanStudioFrame');

function openHumanStudioModal(exId) {
  const guide = typeof getFormGuide === 'function' ? getFormGuide(exId) : null;
  if (!humanStudioModal) return false;
  const ex = findExerciseProgramData(exId);
  if (!guide) {
    // No form guide: play the exercise's old motion on the Human (retargeted)
    const poseId = humanRetargetPoseId(ex);
    if (!poseId) return false;
    document.getElementById('humanStudioTitle').textContent = ex.name;
    document.getElementById('humanStudioBadge').textContent = `${ex.order ? ex.order + ' · ' : ''}3D FORM`;
    document.getElementById('humanStudioFullLink').classList.add('hidden'); // the full retarget page is a dev tool
    fillHumanStudioInfo(ex);
    humanStudioFrame.src = `prototype/retarget.html?pose=${poseId}&embed=1`;
    humanStudioModal.classList.remove('hidden');
    return true;
  }
  document.getElementById('humanStudioFullLink').classList.remove('hidden');
  humanStudioInfo.classList.add('hidden');
  document.getElementById('humanStudioTitle').textContent = guide.name;
  document.getElementById('humanStudioBadge').textContent =
    `${ex && ex.order ? ex.order + ' · ' : ''}3D FORM GUIDE`;
  document.getElementById('humanStudioFullLink').href = `prototype/index.html?exercise=${guide.id}`;
  humanStudioFrame.src = `prototype/index.html?exercise=${guide.id}&embed=1&character=human`;
  humanStudioModal.classList.remove('hidden');
  return true;
}

/* Side panel for exercises without a written guide: prescription, rep phases, muscles, cues */
const humanStudioInfo = document.getElementById('humanStudioInfo');

function fillHumanStudioInfo(ex) {
  humanStudioExId = ex.id;
  const muscles = ex.muscles || ex.muscleDetails || [];
  const chips = [ex.scheme || ex.prescription, ex.mechanic, ex.difficulty, ex.equipmentLabel].filter(Boolean);
  document.getElementById('humanStudioRx').innerHTML = chips
    .map((c, i) => `<span class="${i === 0 ? 'rep-scheme-badge' : 'hs-chip'}">${escapeHtml(String(c))}</span>`)
    .join('');
  document.getElementById('humanStudioMuscles').innerHTML = muscles
    .map(
      (m) => `<span class="muscle-tag ${m.primary ? 'primary-muscle' : ''}">
        <span class="muscle-dot ${m.primary ? 'primary-dot' : 'secondary-dot'}"></span>${escapeHtml(m.name)}</span>`
    )
    .join('');
  document.getElementById('humanStudioCues').innerHTML = (ex.cues || [])
    .map((c) => `<li>${escapeHtml(c)}</li>`)
    .join('');
  fillHumanStudioGuide(typeof getExerciseGuide === 'function' ? getExerciseGuide(ex) : null);
  setHumanStudioPhase(0);
  humanStudioInfo.classList.remove('hidden');
  humanStudioInfo.scrollTop = 0;
}

/* The four rep steps follow the rep the Human plays (0 into position, 1 hold, 2 return, 3 reset).
   With a written guide (js/data/exercise-guides.js) each step has its own name, breath and cue. */
const HUMAN_STUDIO_GENERIC_PHASES = [
  ['Into position', 'Move to the hardest point under control.'],
  ['Hold', 'Pause briefly and keep the target muscle working.'],
  ['Return', "Come back slowly; don't drop the weight."],
  ['Reset', 'Soft lockout, breathe, brace for the next rep.']
];

/* Mistake demo: the button asks the embedded Human to act out the common mistake, and again to go back. */
let humanStudioExId = '', humanStudioDemoKind = '', humanStudioShowingMistake = false;

function setHumanStudioMistake(kind) {
  humanStudioShowingMistake = !!kind;
  const btn = document.getElementById('humanStudioMistakeBtn');
  btn.textContent = kind ? 'Show correct form' : 'Show this mistake on the model';
  btn.setAttribute('aria-pressed', String(!!kind));
  btn.classList.toggle('active', !!kind);
  document.querySelector('.human-studio-body').classList.toggle('showing-mistake', !!kind);
  if (humanStudioFrame.contentWindow) {
    humanStudioFrame.contentWindow.postMessage({ type: 'pulselift-mistake', kind }, location.origin);
  }
}

if (document.getElementById('humanStudioMistakeBtn')) {
  document.getElementById('humanStudioMistakeBtn').addEventListener('click', () => {
    setHumanStudioMistake(humanStudioShowingMistake ? '' : humanStudioDemoKind);
  });
}

function fillHumanStudioGuide(guide) {
  const phases = guide
    ? guide.p.map(([name, breath, cue]) => ({ name, breath: EXERCISE_GUIDE_BREATH[breath] || '', cue }))
    : HUMAN_STUDIO_GENERIC_PHASES.map(([name, cue]) => ({ name, breath: '', cue }));
  document.getElementById('humanStudioPhases').innerHTML = phases
    .map(
      (ph, i) => `<li data-phase="${i}"><strong>${escapeHtml(ph.name)}${
        ph.breath ? ` <span class="hs-breath">${escapeHtml(ph.breath)}</span>` : ''
      }</strong><span>${escapeHtml(ph.cue)}</span></li>`
    )
    .join('');
  const block = document.getElementById('humanStudioMistakeBlock');
  block.classList.toggle('hidden', !guide);
  setHumanStudioMistake('');
  humanStudioDemoKind = guide && typeof EXERCISE_GUIDE_DEMO_BY_ID !== 'undefined' ? EXERCISE_GUIDE_DEMO_BY_ID[humanStudioExId] || '' : '';
  document.getElementById('humanStudioMistakeBtn').classList.toggle('hidden', !humanStudioDemoKind);
  if (!guide) return;
  document.getElementById('humanStudioMistake').innerHTML =
    `<strong>${escapeHtml(guide.m[0])}:</strong> ${escapeHtml(guide.m[1])}`;
  document.getElementById('humanStudioMistakes').innerHTML = (guide.x || [])
    .map((x) => `<li>${escapeHtml(x)}</li>`)
    .join('');
}

function setHumanStudioPhase(index) {
  humanStudioInfo.querySelectorAll('[data-phase]').forEach((li) => {
    li.classList.toggle('active', Number(li.getAttribute('data-phase')) === index);
  });
}

// The embedded Human (prototype/retarget.js) reports the rep phase as it plays
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || !e.data || e.data.type !== 'pulselift-phase') return;
  if (e.source !== humanStudioFrame.contentWindow) return;
  setHumanStudioPhase(e.data.index);
});

function closeHumanStudioModal() {
  if (!humanStudioModal || humanStudioModal.classList.contains('hidden')) return;
  humanStudioModal.classList.add('hidden');
  humanStudioFrame.src = 'about:blank'; // unload the page so its WebGL stops
}

if (humanStudioModal) {
  document.getElementById('closeHumanStudioBtn').addEventListener('click', closeHumanStudioModal);
  humanStudioModal.addEventListener('click', (e) => {
    if (e.target === humanStudioModal) closeHumanStudioModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeHumanStudioModal();
  });
}

function open3DStudioModal(exId) {
  if (!openHumanStudioModal(exId)) showToast('No 3D demo for this exercise yet');
}

/* ==========================================================================
   Event Handlers for Tracker, Set Pills, 3D Card Controls & History
   ========================================================================== */
function switchDay(dayKey) {
  if (appState.activeDay === dayKey) return;
  appState.activeDay = dayKey;
  saveAppState();
  updateHeaderAndStats();
  renderExerciseCards();
}

tabDayA.addEventListener('click', () => switchDay('dayA'));
tabDayB.addEventListener('click', () => switchDay('dayB'));

autoStartTimerCheckbox.addEventListener('change', (e) => {
  appState.autoStartTimer = e.target.checked;
  saveAppState();
});

workoutContainer.addEventListener('click', (e) => {
  // Open the 3D Studio (Human)
  const studioBtn = e.target.closest('[data-action="open-3d-studio"]');
  if (studioBtn) {
    const exId = studioBtn.getAttribute('data-exercise-id');
    open3DStudioModal(exId);
    return;
  }

  // 6. Toggle Set Pill / Set Check Row
  const toggleBtn = e.target.closest('[data-action="toggle-set"]');
  if (toggleBtn) {
    const exId = toggleBtn.getAttribute('data-exercise-id');
    const setIdx = Number(toggleBtn.getAttribute('data-set-index'));
    const exState = appState.exercises[exId];
    if (!exState || !exState.sets[setIdx]) return;

    const newCompleted = !exState.sets[setIdx].completed;
    exState.sets[setIdx].completed = newCompleted;
    saveAppState();

    playSetCompleteBlip(newCompleted);
    updateSingleExerciseCardDOM(exId);
    updateHeaderAndStats();

    if (newCompleted && appState.autoStartTimer) {
      const programEx = findExerciseProgramData(exId);
      if (programEx) {
        startRestTimer(
          programEx.restSeconds,
          `REST · ${programEx.name.toUpperCase()} (${programEx.restLabel})`
        );
      }
    }
    return;
  }

  // 7. Start Exercise Rest Timer
  const restBtn = e.target.closest('[data-action="start-exercise-rest"]');
  if (restBtn) {
    const secs = Number(restBtn.getAttribute('data-rest-seconds')) || 90;
    const label = restBtn.getAttribute('data-rest-label') || 'REST TIMER';
    startRestTimer(secs, label);
    showToast(`Timer started: ${secs === 180 ? '3m' : secs + 's'}`);
    return;
  }

  // 8. Swap Exercise Alternative (e.g., No-Bar Floor Traction vs. Bar Hang on B4)
  const varBtn = e.target.closest('[data-action="swap-variant"]');
  if (varBtn) {
    const exId = varBtn.getAttribute('data-exercise-id');
    const varKey = varBtn.getAttribute('data-variant-key');
    if (appState.exercises[exId]) {
      appState.exercises[exId].variantKey = varKey;
      saveAppState();
      renderExerciseCards();
      const resolved = findExerciseProgramData(exId);
      showToast(`Switched to: ${resolved ? resolved.name : varKey}`);
    }
    return;
  }

  // 9. Card Rearrange Actions (Move Up, Move Down, Move to Other Day, Remove)
  handleRoutineRearrangeClick(e);
});

workoutContainer.addEventListener('input', (e) => {
  const target = e.target;
  const action = target.getAttribute('data-action');
  if (action !== 'input-weight' && action !== 'input-reps') return;

  const exId = target.getAttribute('data-exercise-id');
  const setIdx = Number(target.getAttribute('data-set-index'));
  const exState = appState.exercises[exId];
  if (!exState || !exState.sets[setIdx]) return;

  const val = Math.max(0, Number(target.value) || 0);
  if (action === 'input-weight') {
    exState.sets[setIdx].weight = val;
  } else {
    exState.sets[setIdx].reps = val;
  }

  saveAppState();
  updateHeaderAndStats();
});

function findExerciseProgramData(exId) {
  for (const dayKey of ['dayA', 'dayB']) {
    const dayExs = getDayExercises(dayKey);
    const foundInRoutine = dayExs.find((x) => x.id === exId);
    if (foundInRoutine) return foundInRoutine;
  }
  const raw = findRawExerciseById(exId);
  if (raw) return getResolvedExerciseData(raw);
  return null;
}

function updateSingleExerciseCardDOM(exId) {
  const card = workoutContainer.querySelector(`[data-card-exercise="${exId}"]`);
  if (!card) return;
  const exState = appState.exercises[exId];
  const programEx = findExerciseProgramData(exId);
  const allSetsDone = exState.sets.every((s) => s.completed);

  card.classList.toggle('card-completed', allSetsDone);
  const badge = card.querySelector('.exercise-order-badge');
  if (badge && programEx) {
    const pillarInfo = classifyExercisePillar(programEx);
    badge.textContent = `${programEx.order} · ${pillarInfo.label} · ${allSetsDone ? 'COMPLETED' : '3D FORM'}`;
  }

  const pills = card.querySelectorAll('.set-pill');
  pills.forEach((pill, idx) => {
    const isDone = exState.sets[idx].completed;
    pill.classList.toggle('completed', isDone);
    pill.setAttribute('aria-pressed', String(isDone));
    pill.innerHTML = `<span>Set ${idx + 1}</span><span>${isDone ? '✓' : '○'}</span>`;
  });

  const rows = card.querySelectorAll('.set-log-row');
  rows.forEach((row, idx) => {
    const isDone = exState.sets[idx].completed;
    row.classList.toggle('row-completed', isDone);
    const checkBtn = row.querySelector('.set-check-btn');
    if (checkBtn) {
      checkBtn.classList.toggle('completed', isDone);
    }
  });
}

resetDayBtn.addEventListener('click', () => {
  const dayKey = appState.activeDay;
  const exercises = getDayExercises(dayKey);
  exercises.forEach((ex) => {
    const exState = ensureExerciseState(ex);
    exState.sets.forEach((s) => {
      s.completed = false;
    });
  });
  saveAppState();
  updateHeaderAndStats();
  renderExerciseCards();
  showToast(`${dayKey === 'dayA' ? 'Day A' : 'Day B'} completed sets reset.`);
});

logWorkoutBtn.addEventListener('click', () => {
  const dayKey = appState.activeDay;
  const exercises = getDayExercises(dayKey);
  const stats = calculateDayStats(dayKey);

  const now = new Date();
  const formattedDate = now.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const entry = {
    id: Date.now(),
    dayKey,
    dayTitle: dayKey === 'dayA' ? 'Day A Full-Body Routine' : 'Day B Full-Body Routine',
    isoDate: toLocalIsoDate(now),
    weekdayIdx: getMonFirstWeekdayIdx(now),
    timestamp: formattedDate,
    completedSets: stats.completedSets,
    totalSets: stats.totalSets,
    totalVolume: stats.totalVolume,
    exercises: exercises.map((ex) => ({
      id: ex.id,
      name: ex.name,
      sets: ensureExerciseState(ex).sets.map((s) => ({ ...s }))
    }))
  };

  workoutHistory.unshift(entry);
  if (workoutHistory.length > 100) {
    workoutHistory = workoutHistory.slice(0, 100);
  }
  saveWorkoutHistory({
    reason: `Logged ${dayKey === 'dayA' ? 'Plan A' : 'Plan B'} (${entry.isoDate})`
  });
  if (appState.autoDownloadBackupOnLog) {
    exportBackupJsonFile(`pulselift-auto-backup-${dayKey}`);
  }
  renderHistoryPanel();
  historyDrawer.classList.remove('hidden');
  toggleHistoryBtn.setAttribute('aria-expanded', 'true');
  showToast(`🛡️ Logged & Auto-Backed Up ${dayKey === 'dayA' ? 'Plan A' : 'Plan B'} (${WEEKDAY_NAMES_FULL[entry.weekdayIdx]})!`);
});
