/* ==========================================================================
   How to Use / Interactive Tutorial Modal & Guided Spotlight Tour
   ========================================================================== */
const openTutorialBtn = document.getElementById('openTutorialBtn');
const tutorialModal = document.getElementById('tutorialModal');
const closeTutorialBtn = document.getElementById('closeTutorialBtn');
const gotItTutorialBtn = document.getElementById('gotItTutorialBtn');
const startGuidedTourBtn = document.getElementById('startGuidedTourBtn');

const guidedTourPopover = document.getElementById('guidedTourPopover');
const tourStepCounter = document.getElementById('tourStepCounter');
const tourStepTitle = document.getElementById('tourStepTitle');
const tourStepText = document.getElementById('tourStepText');
const tourPrevBtn = document.getElementById('tourPrevBtn');
const tourNextBtn = document.getElementById('tourNextBtn');
const tourCloseBtn = document.getElementById('tourCloseBtn');

function openTutorialModal() {
  endGuidedTour();
  tutorialModal.classList.remove('hidden');
}

function closeTutorialModal() {
  tutorialModal.classList.add('hidden');
}

if (openTutorialBtn) openTutorialBtn.addEventListener('click', openTutorialModal);
if (closeTutorialBtn) closeTutorialBtn.addEventListener('click', closeTutorialModal);
if (gotItTutorialBtn) gotItTutorialBtn.addEventListener('click', closeTutorialModal);
if (tutorialModal) {
  tutorialModal.addEventListener('click', (e) => {
    if (e.target === tutorialModal) closeTutorialModal();
  });
}

const GUIDED_TOUR_STEPS = [
  {
    selector: '.stage-3d-column',
    title: '1. Hover Muscles & Rotate 360°',
    text: 'Move your cursor directly over any muscle on the 3D body (or hover a muscle pill) to pop up its name without clutter. Drag left/right to orbit 360°, or click "⤢ 360° Studio" to scrub reps!'
  },
  {
    selector: '.tracker-section',
    title: '2. Log Weight (kg), Reps & Set Pills',
    text: 'Enter your dumbbell weight (kg) and completed reps for Sets 1, 2, and 3. Click Set 1 / Set 2 / Set 3 (or ✓) to mark sets complete—everything saves automatically.'
  },
  {
    selector: '.day-overview-card',
    title: '3. Day A / B Progress & Save Workout Log',
    text: 'Track total completed sets and lifted volume (kg). Click "Save Workout Log" when finished to store your session in History, or "Reset Day" for your next workout.'
  },
  {
    selector: '#restTimerWidget',
    title: '4. Smart Rest Timer & 8-Bit Chime',
    text: 'Checking off a set automatically starts the recommended rest countdown (90s Compound, 60s Upper/Lunges, 3m Decompress). At 00:00, it flashes and plays an 8-bit chime!'
  }
];

let currentTourStep = -1;

function clearTourHighlights() {
  document.querySelectorAll('.tour-highlight-ring').forEach((el) => {
    el.classList.remove('tour-highlight-ring');
  });
}

function renderTourStep(idx) {
  clearTourHighlights();
  if (idx < 0 || idx >= GUIDED_TOUR_STEPS.length) {
    endGuidedTour();
    return;
  }
  currentTourStep = idx;
  const step = GUIDED_TOUR_STEPS[idx];
  const targetEl = document.querySelector(step.selector);

  if (targetEl) {
    targetEl.classList.add('tour-highlight-ring');
    targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  tourStepCounter.textContent = `TOUR ${idx + 1} / ${GUIDED_TOUR_STEPS.length}`;
  tourStepTitle.textContent = step.title;
  tourStepText.textContent = step.text;
  tourPrevBtn.disabled = idx === 0;
  tourNextBtn.textContent = idx === GUIDED_TOUR_STEPS.length - 1 ? 'Finish ✓' : 'Next →';
  guidedTourPopover.classList.remove('hidden');
}

function endGuidedTour() {
  clearTourHighlights();
  currentTourStep = -1;
  if (guidedTourPopover) guidedTourPopover.classList.add('hidden');
}

if (startGuidedTourBtn) {
  startGuidedTourBtn.addEventListener('click', () => {
    closeTutorialModal();
    renderTourStep(0);
  });
}

if (tourPrevBtn) {
  tourPrevBtn.addEventListener('click', () => {
    if (currentTourStep > 0) renderTourStep(currentTourStep - 1);
  });
}

if (tourNextBtn) {
  tourNextBtn.addEventListener('click', () => {
    if (currentTourStep < GUIDED_TOUR_STEPS.length - 1) {
      renderTourStep(currentTourStep + 1);
    } else {
      endGuidedTour();
      showToast('🎉 Tour completed! Hover any 3D muscle to try it out.');
    }
  });
}

if (tourCloseBtn) {
  tourCloseBtn.addEventListener('click', endGuidedTour);
}
