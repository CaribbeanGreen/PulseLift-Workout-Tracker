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
  if (window.PulseLift3D) {
    window.PulseLift3D.destroyAllCardViewers();
  }

  const dayKey = appState.activeDay;
  const exercises = getDayExercises(dayKey);
  const otherDayLabel = dayKey === 'dayA' ? 'Day B' : 'Day A';

  workoutContainer.innerHTML = exercises
    .map((ex, idx) => {
      const exState = ensureExerciseState(ex);
      const allSetsDone = exState.sets.every((s) => s.completed);
      const repUnitLabel = ex.unitOverride || 'reps';
      const canvasId = `canvas3d-${ex.id}`;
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
            data-action="spotlight-muscle"
            data-exercise-id="${ex.id}"
            data-muscle-key="${m.key}"
            title="Hover or tap to spotlight ${m.name} on the 3D model"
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
              <span class="exercise-order-badge">${ex.order} · ${pillarInfo.label} · ${allSetsDone ? 'COMPLETED' : '3D MUSCLE MAP'}</span>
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
              ${FORM_GUIDES[ex.id] ? humanPosterHtml(ex.id, `data-action="open-3d-studio" data-exercise-id="${ex.id}"`) : `
                <div class="canvas-3d-box" title="Drag left/right to rotate 360° around the 3D athlete">
                  <canvas id="${canvasId}" class="exercise-3d-canvas"></canvas>
                  <button
                    type="button"
                    class="clinical-light-btn"
                    data-action="toggle-clinical-bg"
                    data-exercise-id="${ex.id}"
                    title="Switch between White Clinical Ecorché Studio and Dark Studio"
                  >
                    ☀️/🌙
                  </button>
                  <button
                    type="button"
                    class="expand-3d-btn"
                    data-action="open-3d-studio"
                    data-exercise-id="${ex.id}"
                    title="Open Full 360° 3D Studio Inspector"
                  >
                    ⤢ 360° Studio
                  </button>
                </div>
                <div class="card-360-toolbar" role="group" aria-label="360° Camera Presets for ${ex.name}">
                  <button type="button" class="mini-cam-btn" data-action="card-cam" data-exercise-id="${ex.id}" data-yaw="48" data-pitch="18">45°</button>
                  <button type="button" class="mini-cam-btn" data-action="card-cam" data-exercise-id="${ex.id}" data-yaw="0" data-pitch="12">Side</button>
                  <button type="button" class="mini-cam-btn" data-action="card-cam" data-exercise-id="${ex.id}" data-yaw="90" data-pitch="12">Front</button>
                  <button type="button" class="mini-cam-btn" data-action="card-cam" data-exercise-id="${ex.id}" data-yaw="270" data-pitch="12">Back</button>
                  <button type="button" class="mini-cam-btn active" data-action="card-spin" data-exercise-id="${ex.id}" title="Toggle continuous 360° rotation">↻ 360°</button>
                </div>
              `}
            </div>

            <div class="cues-and-muscles">
              <div class="muscle-tags" aria-label="Target Muscles (Hover or tap to spotlight on 3D figure)">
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

  if (window.PulseLift3D) {
    exercises.forEach((ex) => {
      if (FORM_GUIDES[ex.id]) return; // poster card: the Human plays in the Studio instead
      const canvasId = `canvas3d-${ex.id}`;
      const cardEl = workoutContainer.querySelector(`[data-card-exercise="${ex.id}"]`);
      const spinBtn = cardEl ? cardEl.querySelector('[data-action="card-spin"]') : null;

      window.PulseLift3D.createViewer(canvasId, ex.id, {
        poseId: ex.poseId || ex.id,
        activeMuscles: typeof buildExerciseActiveMusclesMap === 'function' ? buildExerciseActiveMusclesMap(ex) : null,
        initialYaw: ex.defaultYaw !== undefined ? ex.defaultYaw : 42,
        initialPitch: 16,
        autoSpin: true,
        showLabels: true,
        onSpinStateChange: (isSpinning) => {
          if (spinBtn) {
            spinBtn.classList.toggle('active', isSpinning);
          }
        }
      });
    });
  }
}

/* ==========================================================================
   Full-Screen 360° 3D Studio Modal Logic
   ========================================================================== */
const modal3DStudio = document.getElementById('modal3DStudio');
const modal3DCanvas = document.getElementById('modal3DCanvas');
const modal3DTitle = document.getElementById('modal3DTitle');
const modal3DOrderBadge = document.getElementById('modal3DOrderBadge');
const modal3DMuscles = document.getElementById('modal3DMuscles');
const modal3DCues = document.getElementById('modal3DCues');
const modal3DAngleBadge = document.getElementById('modal3DAngleBadge');
const closeModal3DBtn = document.getElementById('closeModal3DBtn');
const modalSpinToggleBtn = document.getElementById('modalSpinToggleBtn');
const modalSpeedBtn = document.getElementById('modalSpeedBtn');
const modalPauseBtn = document.getElementById('modalPauseBtn');
const modalRepScrubber = document.getElementById('modalRepScrubber');
const modalCamButtons = document.querySelectorAll('[data-modal-cam]');

let modalViewerInstance = null;

/* Human Studio (rebuild step 6a): exercises with a form guide open the Three.js Human guide,
   embedded, instead of the old shape-built figure. */
const humanStudioModal = document.getElementById('humanStudioModal');
const humanStudioFrame = document.getElementById('humanStudioFrame');

/* Old poses that do not retarget well onto the Human yet (rebuild step 6c): keep the old Studio. */
const HUMAN_RETARGET_SKIP = new Set(['anatomical-mannequin', 'bb-deadlift', 'childs-pose-traction', 'core-decompression', 'cable-pulldown']);

function openHumanStudioModal(exId) {
  const guide = typeof getFormGuide === 'function' ? getFormGuide(exId) : null;
  if (!humanStudioModal) return false;
  const ex = findExerciseProgramData(exId);
  if (!guide) {
    // No form guide: play the exercise's old motion on the Human (retargeted)
    const poseId = ex && (ex.poseId || ex.id);
    const builders = window.PulseLift3D && window.PulseLift3D.poseBuilders;
    if (!poseId || !builders || !builders[poseId] || HUMAN_RETARGET_SKIP.has(poseId)) return false;
    document.getElementById('humanStudioTitle').textContent = ex.name;
    document.getElementById('humanStudioBadge').textContent = `${ex.order ? ex.order + ' · ' : ''}3D HUMAN · BETA`;
    document.getElementById('humanStudioFullLink').href = `prototype/retarget.html?pose=${poseId}`;
    humanStudioFrame.src = `prototype/retarget.html?pose=${poseId}&embed=1`;
    humanStudioModal.classList.remove('hidden');
    return true;
  }
  document.getElementById('humanStudioTitle').textContent = guide.name;
  document.getElementById('humanStudioBadge').textContent =
    `${ex && ex.order ? ex.order + ' · ' : ''}3D FORM GUIDE`;
  document.getElementById('humanStudioFullLink').href = `prototype/index.html?exercise=${guide.id}`;
  humanStudioFrame.src = `prototype/index.html?exercise=${guide.id}&embed=1&character=human`;
  humanStudioModal.classList.remove('hidden');
  return true;
}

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
  if (openHumanStudioModal(exId)) return;
  const ex = findExerciseProgramData(exId);
  if (!ex || !window.PulseLift3D) return;

  const exMuscles = ex.muscles || ex.muscleDetails || [];
  const exScheme = ex.scheme || ex.prescription || '';
  modal3DOrderBadge.textContent = `${ex.order} · 360° 3D ANATOMICAL STUDIO (${exScheme})`;
  modal3DTitle.textContent = ex.name;
  modal3DMuscles.innerHTML = exMuscles
    .map(
      (m) => `
      <button
        type="button"
        class="muscle-tag ${m.primary ? 'primary-muscle' : ''}"
        data-modal-muscle-key="${m.key}"
      >
        <span class="muscle-dot ${m.primary ? 'primary-dot' : 'secondary-dot'}"></span>
        <span>${m.name}</span>
      </button>`
    )
    .join('');
  modal3DCues.innerHTML = ex.cues.map((c) => `<li>${c}</li>`).join('');

  modal3DStudio.classList.remove('hidden');

  if (modalViewerInstance) {
    window.PulseLift3D.removeViewer(modal3DCanvas);
  }

  modalViewerInstance = window.PulseLift3D.createViewer(modal3DCanvas, ex.id, {
    poseId: ex.poseId || ex.id,
    activeMuscles: typeof buildExerciseActiveMusclesMap === 'function' ? buildExerciseActiveMusclesMap(ex) : null,
    initialYaw: ex.defaultYaw !== undefined ? ex.defaultYaw : 42,
    initialPitch: 16,
    initialZoom: 1.08,
    autoSpin: true,
    showLabels: true,
    onPhaseUpdate: (repT, phaseName, activeCycle, yawDeg) => {
      modal3DAngleBadge.textContent = `${phaseName} · Orbit ${yawDeg}°`;
      if (modalViewerInstance && modalViewerInstance.manualCycle === null) {
        modalRepScrubber.value = String(Math.round(activeCycle * 100));
      }
    },
    onSpinStateChange: (isSpinning) => {
      modalSpinToggleBtn.classList.toggle('active', isSpinning);
    }
  });

  modalSpinToggleBtn.classList.add('active');
  modalSpeedBtn.textContent = 'Speed: 1x';
  modalPauseBtn.textContent = '⏸ Pause';
}

function close3DStudioModal() {
  modal3DStudio.classList.add('hidden');
  if (modalViewerInstance && window.PulseLift3D) {
    window.PulseLift3D.removeViewer(modal3DCanvas);
    modalViewerInstance = null;
  }
}

closeModal3DBtn.addEventListener('click', close3DStudioModal);
modal3DStudio.addEventListener('click', (e) => {
  if (e.target === modal3DStudio) close3DStudioModal();
});

modal3DMuscles.addEventListener('mouseover', (e) => {
  const tag = e.target.closest('[data-modal-muscle-key]');
  if (tag && modalViewerInstance) {
    modalViewerInstance.setSpotlightMuscle(tag.getAttribute('data-modal-muscle-key'));
  }
});
modal3DMuscles.addEventListener('mouseout', () => {
  if (modalViewerInstance) modalViewerInstance.setSpotlightMuscle(null);
});
modal3DMuscles.addEventListener('click', (e) => {
  const tag = e.target.closest('[data-modal-muscle-key]');
  if (tag && modalViewerInstance) {
    const key = tag.getAttribute('data-modal-muscle-key');
    const next = modalViewerInstance.spotlightMuscleKey === key ? null : key;
    modalViewerInstance.setSpotlightMuscle(next);
  }
});

modalCamButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!modalViewerInstance) return;
    const [yaw, pitch] = btn.getAttribute('data-modal-cam').split(',').map(Number);
    modalViewerInstance.setCameraAngle(yaw, pitch);
    modalCamButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

modalSpinToggleBtn.addEventListener('click', () => {
  if (!modalViewerInstance) return;
  const spinning = modalViewerInstance.toggleAutoSpin();
  modalSpinToggleBtn.classList.toggle('active', spinning);
  if (spinning) {
    modalCamButtons.forEach((b) => b.classList.remove('active'));
  }
});

modalSpeedBtn.addEventListener('click', () => {
  if (!modalViewerInstance) return;
  modalViewerInstance.speed = modalViewerInstance.speed === 1.0 ? 0.45 : 1.0;
  modalSpeedBtn.textContent =
    modalViewerInstance.speed === 1.0 ? 'Speed: 1x' : 'Speed: 0.5x Slow-Mo';
});

modalPauseBtn.addEventListener('click', () => {
  if (!modalViewerInstance) return;
  modalViewerInstance.manualCycle = null;
  modalViewerInstance.paused = !modalViewerInstance.paused;
  modalPauseBtn.textContent = modalViewerInstance.paused ? '▶ Play' : '⏸ Pause';
});

modalRepScrubber.addEventListener('input', (e) => {
  if (!modalViewerInstance) return;
  const val = Number(e.target.value) / 100;
  modalViewerInstance.paused = true;
  modalViewerInstance.manualCycle = val;
  modalPauseBtn.textContent = '▶ Play';
});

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

// Hovering a Muscle Tag spotlights that muscle on the card's 3D figure
workoutContainer.addEventListener('mouseover', (e) => {
  const muscleTag = e.target.closest('[data-action="spotlight-muscle"]');
  if (!muscleTag || !window.PulseLift3D) return;
  const exId = muscleTag.getAttribute('data-exercise-id');
  const muscleKey = muscleTag.getAttribute('data-muscle-key');
  const viewer = window.PulseLift3D.getViewer(document.getElementById(`canvas3d-${exId}`));
  if (viewer) viewer.setSpotlightMuscle(muscleKey);
});

workoutContainer.addEventListener('mouseout', (e) => {
  const muscleTag = e.target.closest('[data-action="spotlight-muscle"]');
  if (!muscleTag || !window.PulseLift3D) return;
  const exId = muscleTag.getAttribute('data-exercise-id');
  const viewer = window.PulseLift3D.getViewer(document.getElementById(`canvas3d-${exId}`));
  if (viewer) viewer.setSpotlightMuscle(null);
});

workoutContainer.addEventListener('click', (e) => {
  // 1. Toggle Clinical Light / Dark Studio Background on 3D Canvas
  const lightBtn = e.target.closest('[data-action="toggle-clinical-bg"]');
  if (lightBtn && window.PulseLift3D) {
    const exId = lightBtn.getAttribute('data-exercise-id');
    const viewer = window.PulseLift3D.getViewer(document.getElementById(`canvas3d-${exId}`));
    if (viewer) {
      const isLight = viewer.toggleClinicalLight();
      showToast(isLight ? '☀️ Clinical White Ecorché View' : '🌙 Dark Studio View');
    }
    return;
  }

  // 2. Spotlight Muscle Tag on Click/Tap
  const muscleTag = e.target.closest('[data-action="spotlight-muscle"]');
  if (muscleTag && window.PulseLift3D) {
    const exId = muscleTag.getAttribute('data-exercise-id');
    const muscleKey = muscleTag.getAttribute('data-muscle-key');
    const viewer = window.PulseLift3D.getViewer(document.getElementById(`canvas3d-${exId}`));
    if (viewer) {
      const next = viewer.spotlightMuscleKey === muscleKey ? null : muscleKey;
      viewer.setSpotlightMuscle(next);
    }
    return;
  }

  // 3. Card 360° Camera Preset Button
  const camBtn = e.target.closest('[data-action="card-cam"]');
  if (camBtn && window.PulseLift3D) {
    const exId = camBtn.getAttribute('data-exercise-id');
    const yaw = Number(camBtn.getAttribute('data-yaw'));
    const pitch = Number(camBtn.getAttribute('data-pitch'));
    const canvas = document.getElementById(`canvas3d-${exId}`);
    const viewer = window.PulseLift3D.getViewer(canvas);
    if (viewer) {
      viewer.setCameraAngle(yaw, pitch);
      const toolbar = camBtn.closest('.card-360-toolbar');
      if (toolbar) {
        toolbar.querySelectorAll('.mini-cam-btn').forEach((b) => b.classList.remove('active'));
        camBtn.classList.add('active');
      }
    }
    return;
  }

  // 4. Card 360° Auto-Spin Toggle Button
  const spinBtn = e.target.closest('[data-action="card-spin"]');
  if (spinBtn && window.PulseLift3D) {
    const exId = spinBtn.getAttribute('data-exercise-id');
    const canvas = document.getElementById(`canvas3d-${exId}`);
    const viewer = window.PulseLift3D.getViewer(canvas);
    if (viewer) {
      const isSpinning = viewer.toggleAutoSpin();
      const toolbar = spinBtn.closest('.card-360-toolbar');
      if (toolbar && isSpinning) {
        toolbar.querySelectorAll('.mini-cam-btn').forEach((b) => b.classList.remove('active'));
      }
      spinBtn.classList.toggle('active', isSpinning);
    }
    return;
  }

  // 5. Open Full-Screen 360° 3D Studio Modal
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
    badge.textContent = `${programEx.order} · ${pillarInfo.label} · ${allSetsDone ? 'COMPLETED' : '3D MUSCLE MAP'}`;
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
