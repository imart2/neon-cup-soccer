// Neon Cup — audio.js
// One job: all sounds, synthesised with WebAudio. No audio files, no network.

export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    kick() { tone(180, 0.09, 'triangle', 0.14, 90); },
    pass() { tone(420, 0.07, 'sine', 0.1, 620); },
    bounce() { tone(120, 0.05, 'square', 0.05, 80); },
    goal() {
      tone(523, 0.16, 'sine', 0.14);
      setTimeout(() => tone(659, 0.16, 'sine', 0.14), 140);
      setTimeout(() => tone(784, 0.3, 'sine', 0.16), 280);
    },
    whistle() { tone(2200, 0.35, 'square', 0.05); },
    click() { tone(700, 0.05, 'sine', 0.08); },
  };
}
