// Nova Salvage — synthesised sound effects. One job: every sound the game makes,
// built from WebAudio oscillators and noise, with no audio files and no network.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), ctx.currentTime + dur);
      amp.gain.setValueAtTime(gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
    } catch {
      // Sound is garnish: never let a synth failure break the game.
    }
  }

  function noise(dur, gain, lowpass) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    try {
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const amp = ctx.createGain();
      amp.gain.value = gain;
      src.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);
      src.start();
    } catch {
      // Sound is garnish: never let a synth failure break the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    laser() {
      tone(880, 0.09, 'square', 0.05, 220);
    },
    enemyShot() {
      tone(320, 0.14, 'sawtooth', 0.035, 140);
    },
    explosion() {
      noise(0.28, 0.22, 900);
      tone(160, 0.22, 'triangle', 0.12, 40);
    },
    hit() {
      noise(0.18, 0.18, 1400);
      tone(220, 0.15, 'sawtooth', 0.1, 60);
    },
    pickup() {
      tone(660, 0.08, 'sine', 0.09);
      setTimeout(() => tone(990, 0.12, 'sine', 0.09), 70);
    },
    waveClear() {
      tone(523, 0.12, 'triangle', 0.1);
      setTimeout(() => tone(659, 0.12, 'triangle', 0.1), 110);
      setTimeout(() => tone(784, 0.2, 'triangle', 0.1), 220);
    },
    gameOver() {
      tone(392, 0.25, 'triangle', 0.1, 370);
      setTimeout(() => tone(311, 0.25, 'triangle', 0.1, 290), 240);
      setTimeout(() => tone(233, 0.5, 'triangle', 0.1, 110), 480);
    },
    start() {
      tone(440, 0.1, 'triangle', 0.09, 660);
      setTimeout(() => tone(880, 0.16, 'triangle', 0.09), 100);
    },
  };
}
