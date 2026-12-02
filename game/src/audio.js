// Tiny synthesised sound effects: no audio files, just an oscillator and a
// gain envelope through WebAudio. Created lazily on the first user gesture,
// because browsers block audio before one.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freqStart, freqEnd, duration, type, volume) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function noise(duration, volume) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    shoot() {
      tone(920, 320, 0.07, 'square', 0.045);
    },
    enemyHit() {
      tone(320, 140, 0.08, 'triangle', 0.09);
    },
    explode() {
      noise(0.35, 0.22);
      tone(180, 40, 0.3, 'sawtooth', 0.12);
    },
    playerHit() {
      noise(0.5, 0.3);
      tone(240, 30, 0.5, 'sawtooth', 0.16);
    },
    powerup() {
      tone(520, 1040, 0.16, 'sine', 0.12);
    },
    graze() {
      tone(1400, 1800, 0.05, 'sine', 0.05);
    },
    waveClear() {
      tone(440, 440, 0.1, 'triangle', 0.1);
      setTimeout(() => tone(660, 660, 0.12, 'triangle', 0.1), 110);
      setTimeout(() => tone(880, 880, 0.18, 'triangle', 0.1), 230);
    },
    bossAlarm() {
      tone(110, 110, 0.25, 'square', 0.1);
      setTimeout(() => tone(110, 110, 0.25, 'square', 0.1), 300);
    },
    gameOver() {
      tone(392, 392, 0.18, 'triangle', 0.12);
      setTimeout(() => tone(311, 311, 0.18, 'triangle', 0.12), 200);
      setTimeout(() => tone(233, 180, 0.4, 'triangle', 0.12), 400);
    },
  };
}
