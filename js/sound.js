/* ==========================================================================
   Web Audio API — 8-Bit Retro Chime & Sound Effects
   ========================================================================== */
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function play8BitTimerChime() {
  if (!appState.soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [
    { freq: 523.25, start: 0.0, duration: 0.11, type: 'square' },
    { freq: 659.25, start: 0.12, duration: 0.11, type: 'square' },
    { freq: 783.99, start: 0.24, duration: 0.11, type: 'square' },
    { freq: 1046.5, start: 0.36, duration: 0.18, type: 'square' },
    { freq: 783.99, start: 0.56, duration: 0.12, type: 'square' },
    { freq: 1046.5, start: 0.7, duration: 0.38, type: 'square' }
  ];

  notes.forEach((n) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = n.type;
    osc.frequency.setValueAtTime(n.freq, now + n.start);

    gain.gain.setValueAtTime(0.0001, now + n.start);
    gain.gain.linearRampToValueAtTime(0.18, now + n.start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + n.start);
    osc.stop(now + n.start + n.duration + 0.02);
  });
}

function playSetCompleteBlip(isCompleted) {
  if (!appState.soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  if (isCompleted) {
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.06);
  } else {
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(329.63, now + 0.06);
  }

  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}
