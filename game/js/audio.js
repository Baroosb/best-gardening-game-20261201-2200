// Sunward Plots sound: small WebAudio synth with a soft, woody voice —
// plucked notes for planting, a poured-water sweep, chimes for harvest.
const Sound = (() => {
  let ctx = null;
  let muted = false;

  function ac() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freqFrom, freqTo, dur, type, gain, delay = 0) {
    if (muted) return;
    try {
      const a = ac(), t = a.currentTime + delay;
      const osc = a.createOscillator(), g = a.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(a.destination);
      osc.start(t); osc.stop(t + dur);
    } catch { /* audio unavailable: play silent */ }
  }

  return {
    unlock() { try { ac(); } catch { /* ignore */ } },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    plant() { tone(300, 140, 0.12, 'triangle', 0.14); },
    water() { tone(900, 300, 0.28, 'sine', 0.10); tone(1200, 420, 0.22, 'sine', 0.05, 0.05); },
    refill() { tone(400, 900, 0.2, 'sine', 0.09); },
    harvest() { tone(660, 660, 0.1, 'triangle', 0.1); tone(880, 880, 0.12, 'triangle', 0.1, 0.08); tone(1320, 1320, 0.16, 'triangle', 0.08, 0.16); },
    coin() { tone(1560, 1560, 0.07, 'square', 0.05); tone(2090, 2090, 0.14, 'square', 0.05, 0.06); },
    shoo() { tone(500, 900, 0.09, 'square', 0.07); },
    dawn() { tone(1046, 1046, 0.1, 'sine', 0.07); tone(1318, 1318, 0.1, 'sine', 0.07, 0.12); tone(1568, 1568, 0.18, 'sine', 0.07, 0.24); },
    wilt() { tone(320, 90, 0.4, 'triangle', 0.1); },
  };
})();
