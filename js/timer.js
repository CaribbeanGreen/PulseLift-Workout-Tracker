/* ==========================================================================
   Rest & Recovery Countdown Timer Widget
   ========================================================================== */
const restTimerWidget = document.getElementById('restTimerWidget');
const timerDisplay = document.getElementById('timerDisplay');
const timerModeLabel = document.getElementById('timerModeLabel');
const timerRingProgress = document.getElementById('timerRingProgress');
const timerPlayPauseBtn = document.getElementById('timerPlayPauseBtn');
const playIcon = document.getElementById('playIcon');
const pauseIcon = document.getElementById('pauseIcon');
const timerMinus15Btn = document.getElementById('timerMinus15Btn');
const timerPlus15Btn = document.getElementById('timerPlus15Btn');
const timerResetBtn = document.getElementById('timerResetBtn');
const soundToggleBtn = document.getElementById('soundToggleBtn');
const soundIconOn = document.getElementById('soundIconOn');
const soundIconOff = document.getElementById('soundIconOff');
const timerFlashOverlay = document.getElementById('timerFlashOverlay');
const presetButtons = document.querySelectorAll('.preset-btn');

const RING_CIRCUMFERENCE = 2 * Math.PI * 27;

let timerTotalSeconds = 90;
let timerRemainingSeconds = 90;
let timerIntervalId = null;
let timerIsRunning = false;

function formatTimeMMSS(totalSecs) {
  const clamped = Math.max(0, Math.ceil(totalSecs));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function updateTimerUI() {
  timerDisplay.textContent = formatTimeMMSS(timerRemainingSeconds);

  const fraction =
    timerTotalSeconds > 0
      ? Math.max(0, Math.min(1, timerRemainingSeconds / timerTotalSeconds))
      : 0;
  const offset = RING_CIRCUMFERENCE * (1 - fraction);
  timerRingProgress.style.strokeDashoffset = `${offset}`;

  if (timerRemainingSeconds <= 10 && timerRemainingSeconds > 0) {
    timerRingProgress.style.stroke = '#fb7185';
  } else {
    timerRingProgress.style.stroke = '#ffb24a';
  }

  playIcon.classList.toggle('hidden', timerIsRunning);
  pauseIcon.classList.toggle('hidden', !timerIsRunning);
  restTimerWidget.classList.toggle('timer-running', timerIsRunning);
}

function startRestTimer(seconds, customLabel) {
  if (typeof seconds === 'number' && seconds > 0) {
    timerTotalSeconds = seconds;
    timerRemainingSeconds = seconds;
  }
  if (customLabel) {
    timerModeLabel.textContent = customLabel;
  }

  presetButtons.forEach((btn) => {
    const btnSecs = Number(btn.getAttribute('data-seconds'));
    btn.classList.toggle('active', btnSecs === timerTotalSeconds);
  });

  restTimerWidget.classList.remove('timer-alert');
  timerFlashOverlay.classList.remove('active');

  if (timerIntervalId) clearInterval(timerIntervalId);
  timerIsRunning = true;
  updateTimerUI();

  const targetEndTime = Date.now() + timerRemainingSeconds * 1000;

  timerIntervalId = setInterval(() => {
    const msLeft = targetEndTime - Date.now();
    timerRemainingSeconds = Math.max(0, Math.ceil(msLeft / 1000));
    updateTimerUI();

    if (msLeft <= 0) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
      timerIsRunning = false;
      timerRemainingSeconds = 0;
      updateTimerUI();
      triggerTimerFinishedAlert();
    }
  }, 200);
}

function toggleTimerPlayPause() {
  getAudioContext();
  if (timerIsRunning) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
    timerIsRunning = false;
    updateTimerUI();
  } else {
    if (timerRemainingSeconds <= 0) {
      timerRemainingSeconds = timerTotalSeconds;
    }
    startRestTimer(timerRemainingSeconds);
  }
}

function resetTimer() {
  if (timerIntervalId) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
  timerIsRunning = false;
  timerRemainingSeconds = timerTotalSeconds;
  restTimerWidget.classList.remove('timer-alert');
  timerFlashOverlay.classList.remove('active');
  updateTimerUI();
}

function nudgeTimer(deltaSeconds) {
  timerRemainingSeconds = Math.max(0, timerRemainingSeconds + deltaSeconds);
  timerTotalSeconds = Math.max(timerTotalSeconds, timerRemainingSeconds);
  if (timerIsRunning) {
    startRestTimer(timerRemainingSeconds);
  } else {
    updateTimerUI();
  }
}

function triggerTimerFinishedAlert() {
  restTimerWidget.classList.add('timer-alert');
  timerFlashOverlay.classList.remove('active');
  void timerFlashOverlay.offsetWidth;
  timerFlashOverlay.classList.add('active');

  play8BitTimerChime();

  if ('vibrate' in navigator) {
    try {
      navigator.vibrate([140, 70, 140, 70, 280]);
    } catch (_) {}
  }

  showToast('⏰ Rest complete! Ready for your next set.');
}

function updateSoundToggleUI() {
  soundIconOn.classList.toggle('hidden', !appState.soundEnabled);
  soundIconOff.classList.toggle('hidden', appState.soundEnabled);
}

timerPlayPauseBtn.addEventListener('click', toggleTimerPlayPause);
timerResetBtn.addEventListener('click', resetTimer);
timerMinus15Btn.addEventListener('click', () => nudgeTimer(-15));
timerPlus15Btn.addEventListener('click', () => nudgeTimer(15));

soundToggleBtn.addEventListener('click', () => {
  appState.soundEnabled = !appState.soundEnabled;
  saveAppState();
  updateSoundToggleUI();
  if (appState.soundEnabled) {
    play8BitTimerChime();
    showToast('🔊 8-Bit Chime Enabled (Preview played)');
  } else {
    showToast('🔇 Timer Audio Muted');
  }
});

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    getAudioContext();
    const secs = Number(btn.getAttribute('data-seconds'));
    const label = btn.getAttribute('data-label');
    startRestTimer(secs, label);
  });
});
