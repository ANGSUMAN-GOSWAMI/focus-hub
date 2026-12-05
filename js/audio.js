(function (global) {
  'use strict';

  let audioCtx = null;

  function getContext() {
    if (audioCtx) return audioCtx;
    const AudioContextClass = global.AudioContext || global.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
    return audioCtx;
  }

  function playTone(freq, startOffset, duration, gainPeak) {
    const ctx = getContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  const FocusAudio = {
    playSessionComplete() {
      try {
        playTone(523.25, 0.0, 0.35, 0.14); // C5
        playTone(659.25, 0.14, 0.4, 0.14); // E5
        playTone(783.99, 0.28, 0.65, 0.16); // G5
      } catch (e) {}
    },
    playTaskComplete() {
      try {
        playTone(587.33, 0.0, 0.14, 0.08);
        playTone(880.0, 0.08, 0.22, 0.08);
      } catch (e) {}
    },
  };

  global.FocusHub = global.FocusHub || {};
  global.FocusHub.audio = FocusAudio;
})(window);
