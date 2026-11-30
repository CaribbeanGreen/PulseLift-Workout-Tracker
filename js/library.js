const librarySearchInput = document.getElementById('librarySearchInput');
const clearLibrarySearchBtn = document.getElementById('clearLibrarySearchBtn');
const libraryCategoryTabs = document.getElementById('libraryCategoryTabs');
const libraryMechanicPills = document.getElementById('libraryMechanicPills');
const libraryDifficultyPills = document.getElementById('libraryDifficultyPills');
const clearDummyFilterBtn = document.getElementById('clearDummyFilterBtn');
const resetAllLibraryFiltersBtn = document.getElementById('resetAllLibraryFiltersBtn');
const libraryMatchCountText = document.getElementById('libraryMatchCountText');
const activeDummyMuscleChips = document.getElementById('activeDummyMuscleChips');
const dummyHoverReadout = document.getElementById('dummyHoverReadout');
const librarySectionsContainer = document.getElementById('librarySectionsContainer');

const libraryState = {
  activePage: 'tracker',
  searchQuery: '',
  category: 'all',
  mechanic: 'all',
  difficulty: 'all',
  selectedMuscles: new Set()
};

let libraryInitialized = false;

function updateLibraryCategoryCounts() {
  const navCount = document.querySelector('.nav-pill-count');
  if (navCount) navCount.textContent = String(EXERCISE_LIBRARY_DATA.length);

  if (!libraryCategoryTabs) return;
  const allBtn = libraryCategoryTabs.querySelector('[data-lib-cat="all"]');
  if (allBtn) allBtn.textContent = `All 5 Sections (${EXERCISE_LIBRARY_DATA.length})`;

  const catLabels = {
    dumbbell: '🏋️ Dumbbell',
    barbell: '🧱 Barbell',
    kettlebell: '🔔 Kettlebell',
    bodyweight: '🤸 Bodyweight',
    other: '⚙️ Other Equipment'
  };
  Object.keys(catLabels).forEach((catKey) => {
    const btn = libraryCategoryTabs.querySelector(`[data-lib-cat="${catKey}"]`);
    if (btn) {
      const cnt = EXERCISE_LIBRARY_DATA.filter((ex) => ex.section === catKey).length;
      btn.textContent = `${catLabels[catKey]} (${cnt})`;
    }
  });
}

updateLibraryCategoryCounts();

function countExercisesForMuscle(muscleKey) {
  return EXERCISE_LIBRARY_DATA.filter((ex) =>
    ex.muscleDetails.some((m) => m.key === muscleKey)
  ).length;
}

function initLibraryMannequinFilter() {
  if (libraryInitialized) return;
  libraryInitialized = true;
  updateLibraryCategoryCounts();

  // Bind the front and back SVG Anatomical Dummy Regions
  document.querySelectorAll('.dummy-muscle-region').forEach((regionEl) => {
    const mKey = regionEl.getAttribute('data-dummy-muscle');
    const mLabel = regionEl.getAttribute('data-muscle-label') || MUSCLE_FRIENDLY_LABELS[mKey] || mKey;

    regionEl.addEventListener('mouseenter', () => {
      document.querySelectorAll(`.dummy-muscle-region[data-dummy-muscle="${mKey}"]`).forEach((el) => {
        el.classList.add('dummy-hovered');
      });
      if (dummyHoverReadout) {
        const count = countExercisesForMuscle(mKey);
        const isSel = libraryState.selectedMuscles.has(mKey);
        dummyHoverReadout.textContent = `${mLabel} · ${count} exercises (${isSel ? 'Click to remove filter' : 'Click to filter'})`;
      }
    });

    regionEl.addEventListener('mouseleave', () => {
      document.querySelectorAll(`.dummy-muscle-region[data-dummy-muscle="${mKey}"]`).forEach((el) => {
        el.classList.remove('dummy-hovered');
      });
      updateDummyReadoutDefault();
    });

    regionEl.addEventListener('click', () => {
      toggleDummyMuscleFilter(mKey);
    });
  });
}

function updateDummyReadoutDefault() {
  if (!dummyHoverReadout) return;
  if (libraryState.selectedMuscles.size === 0) {
    dummyHoverReadout.textContent = 'Hover or click any muscle on the dummy to filter exercises';
  } else {
    const names = Array.from(libraryState.selectedMuscles).map(
      (k) => MUSCLE_FRIENDLY_LABELS[k] || k
    );
    dummyHoverReadout.textContent = `Filtering by Dummy: ${names.join(' + ')}`;
  }
}

function toggleDummyMuscleFilter(muscleKey) {
  if (!muscleKey) return;
  if (libraryState.selectedMuscles.has(muscleKey)) {
    libraryState.selectedMuscles.delete(muscleKey);
  } else {
    libraryState.selectedMuscles.add(muscleKey);
  }
  syncDummyVisualState();
  renderExerciseLibrarySections();
}

function syncDummyVisualState() {
  const selectedArr = Array.from(libraryState.selectedMuscles);

  // Sync SVG Anterior & Posterior Mannequin
  document.querySelectorAll('.dummy-muscle-region').forEach((el) => {
    const mKey = el.getAttribute('data-dummy-muscle');
    el.classList.toggle('dummy-selected', libraryState.selectedMuscles.has(mKey));
  });

  // Toggle Clear Dummy Filter button
  if (clearDummyFilterBtn) {
    clearDummyFilterBtn.classList.toggle('hidden', selectedArr.length === 0);
  }

  // Render active muscle chips in status bar
  if (activeDummyMuscleChips) {
    activeDummyMuscleChips.innerHTML = selectedArr
      .map(
        (mKey) => `
        <button type="button" class="dummy-active-chip" data-remove-dummy-muscle="${mKey}" title="Click to remove muscle filter">
          <span>🎯 ${escapeHtml(MUSCLE_FRIENDLY_LABELS[mKey] || mKey)}</span>
          <span>✕</span>
        </button>
      `
      )
      .join('');
  }

  updateDummyReadoutDefault();
}

function filterLibraryExercise(ex) {
  // 1. Equipment category filter
  if (libraryState.category !== 'all' && ex.section !== libraryState.category) {
    return false;
  }

  // 2. Movement mechanic filter
  if (libraryState.mechanic !== 'all' && ex.mechanic !== libraryState.mechanic) {
    return false;
  }

  // 3. Difficulty filter
  if (libraryState.difficulty !== 'all' && ex.difficulty !== libraryState.difficulty) {
    return false;
  }

  // 4. GUI Mannequin Muscle Filter (matches if exercise targets ANY of the selected muscles on the dummy)
  if (libraryState.selectedMuscles.size > 0) {
    const targetsSelectedMuscle = ex.muscleDetails.some((m) =>
      libraryState.selectedMuscles.has(m.key)
    );
    if (!targetsSelectedMuscle) return false;
  }

  // 5. Search bar query
  if (libraryState.searchQuery.trim() !== '') {
    const q = libraryState.searchQuery.trim().toLowerCase();
    const hay = [
      ex.name,
      ex.equipmentLabel,
      ex.mechanic,
      ex.difficulty,
      ...ex.muscleDetails.map((m) => m.name),
      ...ex.muscleDetails.map((m) => MUSCLE_FRIENDLY_LABELS[m.key] || ''),
      ...ex.cues
    ]
      .join(' ')
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }

  return true;
}

/* Paging (rebuild step 5): each section renders its first few cards, and "Show more" appends the
   next batch without re-rendering, so 3D viewers already on screen keep running. Every call to
   renderExerciseLibrarySections() (a filter change or opening the page) starts the paging again. */
const LIBRARY_PAGE_SIZE_ALL = 6;      // per section when all five sections are shown
const LIBRARY_PAGE_SIZE_SECTION = 12; // when one section is picked
const libraryPaging = { bySection: new Map(), exById: new Map() }; // section key -> { list, shown }

function libraryPageSize() {
  return libraryState.category === 'all' ? LIBRARY_PAGE_SIZE_ALL : LIBRARY_PAGE_SIZE_SECTION;
}

function libraryShowMoreHtml(secKey) {
  const page = libraryPaging.bySection.get(secKey);
  if (!page || page.shown >= page.list.length) return '';
  const left = page.list.length - page.shown;
  const next = Math.min(libraryPageSize(), left);
  return `<button type="button" class="lib-show-more-btn" data-lib-show-more="${secKey}">Show ${next} more <span class="lib-show-more-left">(${left} left)</span></button>`;
}

function showMoreLibraryExercises(secKey) {
  const page = libraryPaging.bySection.get(secKey);
  const sectionEl = librarySectionsContainer && librarySectionsContainer.querySelector(`[data-section-key="${secKey}"]`);
  if (!page || !sectionEl) return;
  const batch = page.list.slice(page.shown, page.shown + libraryPageSize());
  page.shown += batch.length;
  const grid = sectionEl.querySelector('.exercise-grid');
  grid.insertAdjacentHTML('beforeend', batch.map(libraryCardHtml).join(''));
  const holder = sectionEl.querySelector('.lib-show-more-row');
  if (holder) holder.innerHTML = libraryShowMoreHtml(secKey);
}

function libraryCardHtml(ex) {
          const muscleBadgesHtml = ex.muscleDetails
            .map(
              (m) => `
              <span
                class="muscle-tag ${m.primary ? 'primary-muscle' : ''}"
                data-muscle-key="${m.key}"
                data-lib-card-muscle="${m.key}"
                title="Click to filter by this muscle"
              >
                <i class="muscle-dot ${m.primary ? 'primary-dot' : 'secondary-dot'}"></i>
                ${escapeHtml(m.name)}
              </span>
            `
            )
            .join('');

          const cuesHtml = ex.cues.map((cue) => `<li>${escapeHtml(cue)}</li>`).join('');

          return `
            <article class="exercise-card library-exercise-card" data-lib-exercise="${ex.id}">
              <div class="card-top-bar">
                <div>
                  <span class="exercise-order-badge">${escapeHtml(ex.order)} · ${escapeHtml(ex.equipmentLabel.toUpperCase())}</span>
                  <h3 class="exercise-title">${escapeHtml(ex.name)}</h3>
                </div>
                <div class="exercise-prescription">
                  <span class="rep-scheme-badge" title="Recommended Sets × Reps">${escapeHtml(ex.prescription)}</span>
                </div>
              </div>

              <div class="visual-stage">
                <div class="stage-3d-column">
                  ${humanCardPosterHtml(ex, `data-open-studio="${ex.id}"`)}
                </div>

                <div class="cues-and-muscles">
                  <div class="muscle-tags" aria-label="Target muscles (click to filter)">
                    ${muscleBadgesHtml}
                  </div>
                  <ul class="form-cues-list" aria-label="Key Form Cues">
                    ${cuesHtml}
                  </ul>
                </div>
              </div>

              <div class="lib-card-meta-row">
                <div class="lib-meta-chips">
                  <span class="lib-meta-chip">⚙️ ${escapeHtml(ex.equipmentLabel)}</span>
                  <span class="lib-meta-chip">📐 ${escapeHtml(ex.mechanic)}</span>
                  <span class="lib-meta-chip">📊 ${escapeHtml(ex.difficulty)}</span>
                </div>
                <div class="lib-card-actions-group">
                  <button
                    type="button"
                    class="lib-add-day-btn"
                    data-lib-add-day="dayA"
                    data-lib-ex-id="${ex.id}"
                    title="Add ${escapeHtml(ex.name)} to Day A Routine"
                  >
                    + Day A
                  </button>
                  <button
                    type="button"
                    class="lib-add-day-btn"
                    data-lib-add-day="dayB"
                    data-lib-ex-id="${ex.id}"
                    title="Add ${escapeHtml(ex.name)} to Day B Routine"
                  >
                    + Day B
                  </button>
                  <button
                    type="button"
                    class="quick-rest-trigger"
                    data-open-studio="${ex.id}"
                  >
                    🔍 360° Form
                  </button>
                  ${formGuideLinkHtml(ex.id)}
                </div>
              </div>
            </article>
          `;
}

function renderExerciseLibrarySections() {
  if (!librarySectionsContainer) return;

  const matchingExercises = EXERCISE_LIBRARY_DATA.filter(filterLibraryExercise);
  libraryPaging.bySection.clear();
  libraryPaging.exById = new Map(matchingExercises.map((ex) => [ex.id, ex]));

  const visibleSections = EXERCISE_LIBRARY_SECTIONS.filter(
    (sec) => libraryState.category === 'all' || sec.key === libraryState.category
  );

  let totalRendered = 0;
  const sectionsHtml = visibleSections
    .map((sec) => {
      const secExercises = matchingExercises.filter((ex) => ex.section === sec.key);
      if (secExercises.length === 0 && (libraryState.searchQuery || libraryState.selectedMuscles.size > 0 || libraryState.mechanic !== 'all' || libraryState.difficulty !== 'all')) {
        return '';
      }
      totalRendered += secExercises.length;

      const shown = Math.min(libraryPageSize(), secExercises.length);
      libraryPaging.bySection.set(sec.key, { list: secExercises, shown });
      const cardsHtml = secExercises.slice(0, shown).map(libraryCardHtml).join('');

      return `
        <section class="library-equipment-section" data-section-key="${sec.key}">
          <div class="library-section-banner" data-sec="${sec.key}">
            <div class="sec-banner-left">
              <div class="sec-icon-box" aria-hidden="true">${sec.icon}</div>
              <div>
                <h3 class="sec-banner-title">${escapeHtml(sec.title)}</h3>
                <p class="sec-banner-sub">${escapeHtml(sec.subtitle)}</p>
              </div>
            </div>
            <span class="sec-count-pill">${secExercises.length} Exercise${secExercises.length === 1 ? '' : 's'}</span>
          </div>
          <div class="exercise-grid">
            ${cardsHtml}
          </div>
          <div class="lib-show-more-row">${libraryShowMoreHtml(sec.key)}</div>
        </section>
      `;
    })
    .filter(Boolean)
    .join('');

  if (!sectionsHtml) {
    librarySectionsContainer.innerHTML = `
      <div class="lib-empty-state">
        <h3>No exercises match your current filters</h3>
        <p class="mannequin-card-subtitle">Try clicking another muscle on the Mannequin or clearing your search query.</p>
        <button type="button" class="btn-accent btn-sm" id="emptyStateResetBtn">Reset All Filters</button>
      </div>
    `;
    const emptyReset = document.getElementById('emptyStateResetBtn');
    if (emptyReset) emptyReset.addEventListener('click', resetAllLibraryFilters);
  } else {
    librarySectionsContainer.innerHTML = sectionsHtml;
  }

  if (libraryMatchCountText) {
    libraryMatchCountText.textContent = `Showing ${totalRendered} of ${EXERCISE_LIBRARY_DATA.length} exercises`;
  }

}

function resetAllLibraryFilters() {
  libraryState.searchQuery = '';
  libraryState.category = 'all';
  libraryState.mechanic = 'all';
  libraryState.difficulty = 'all';
  libraryState.selectedMuscles.clear();

  if (librarySearchInput) librarySearchInput.value = '';
  if (clearLibrarySearchBtn) clearLibrarySearchBtn.classList.add('hidden');

  if (libraryCategoryTabs) {
    libraryCategoryTabs.querySelectorAll('.lib-filter-pill').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-lib-cat') === 'all');
    });
  }
  if (libraryMechanicPills) {
    libraryMechanicPills.querySelectorAll('.lib-filter-pill').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-lib-mech') === 'all');
    });
  }
  if (libraryDifficultyPills) {
    libraryDifficultyPills.querySelectorAll('.lib-filter-pill').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-lib-diff') === 'all');
    });
  }

  syncDummyVisualState();
  renderExerciseLibrarySections();
}

if (librarySearchInput) {
  librarySearchInput.addEventListener('input', (e) => {
    libraryState.searchQuery = e.target.value;
    if (clearLibrarySearchBtn) {
      clearLibrarySearchBtn.classList.toggle('hidden', !libraryState.searchQuery);
    }
    renderExerciseLibrarySections();
  });
}

if (clearLibrarySearchBtn) {
  clearLibrarySearchBtn.addEventListener('click', () => {
    libraryState.searchQuery = '';
    if (librarySearchInput) librarySearchInput.value = '';
    clearLibrarySearchBtn.classList.add('hidden');
    renderExerciseLibrarySections();
  });
}

if (libraryCategoryTabs) {
  libraryCategoryTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lib-cat]');
    if (!btn) return;
    libraryState.category = btn.getAttribute('data-lib-cat');
    libraryCategoryTabs.querySelectorAll('.lib-filter-pill').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderExerciseLibrarySections();
  });
}

if (libraryMechanicPills) {
  libraryMechanicPills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lib-mech]');
    if (!btn) return;
    libraryState.mechanic = btn.getAttribute('data-lib-mech');
    libraryMechanicPills.querySelectorAll('.lib-filter-pill').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderExerciseLibrarySections();
  });
}

if (libraryDifficultyPills) {
  libraryDifficultyPills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lib-diff]');
    if (!btn) return;
    libraryState.difficulty = btn.getAttribute('data-lib-diff');
    libraryDifficultyPills.querySelectorAll('.lib-filter-pill').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderExerciseLibrarySections();
  });
}

if (clearDummyFilterBtn) {
  clearDummyFilterBtn.addEventListener('click', () => {
    libraryState.selectedMuscles.clear();
    syncDummyVisualState();
    renderExerciseLibrarySections();
  });
}

if (resetAllLibraryFiltersBtn) {
  resetAllLibraryFiltersBtn.addEventListener('click', resetAllLibraryFilters);
}

if (activeDummyMuscleChips) {
  activeDummyMuscleChips.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-remove-dummy-muscle]');
    if (!chip) return;
    const mKey = chip.getAttribute('data-remove-dummy-muscle');
    libraryState.selectedMuscles.delete(mKey);
    syncDummyVisualState();
    renderExerciseLibrarySections();
  });
}

// Delegated interactions for Exercise Library Cards (360° camera presets, Studio modal, hover spotlight, and click muscle tag to filter)
if (librarySectionsContainer) {
  librarySectionsContainer.addEventListener('click', (e) => {
    const moreBtn = e.target.closest('[data-lib-show-more]');
    if (moreBtn) {
      showMoreLibraryExercises(moreBtn.getAttribute('data-lib-show-more'));
      return;
    }
    const studioBtn = e.target.closest('[data-open-studio]');
    if (studioBtn) {
      open3DStudioModal(studioBtn.getAttribute('data-open-studio'));
      return;
    }

    const musclePill = e.target.closest('[data-lib-card-muscle]');
    if (musclePill) {
      const mKey = musclePill.getAttribute('data-lib-card-muscle');
      toggleDummyMuscleFilter(mKey);
      showToast(`🎯 Mannequin Filter: ${MUSCLE_FRIENDLY_LABELS[mKey] || mKey}`);
      return;
    }

    const addDayBtn = e.target.closest('[data-lib-add-day]');
    if (addDayBtn) {
      const dKey = addDayBtn.getAttribute('data-lib-add-day');
      const exId = addDayBtn.getAttribute('data-lib-ex-id');
      if (dKey && exId) {
        addExerciseToRoutineDay(dKey, exId);
      }
    }
  });


}
