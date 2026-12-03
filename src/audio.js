export function createGameAudio() {
  let ctx = null;
  let muted = false;
  let started = false;
  let windGain = null;

  function ensureStarted() {
    if (muted) return;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    if (!started && ctx) {
      started = true;
      // Soft filtered alpine breeze bed
      const bufferSize = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;

      windGain = ctx.createGain();
      windGain.gain.value = 0.025;

      src.connect(filter);
      filter.connect(windGain);
      windGain.connect(ctx.destination);
      src.start();
    }
  }

  function playTone(freq, dur, type = "sine", vol = 0.08, slideTo = null) {
    if (muted || !ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playFootstep(sprint = false) {
    playTone(sprint ? 125 : 95, 0.06, "triangle", sprint ? 0.035 : 0.022, 48);
  }

  function playJump() {
    playTone(165, 0.14, "sine", 0.05, 310);
  }

  function playLand() {
    playTone(90, 0.09, "triangle", 0.05, 42);
  }

  function playSit() {
    playTone(330, 0.14, "sine", 0.04, 240);
  }

  function playApple() {
    if (muted || !ctx || ctx.state !== "running") return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => playTone(f, 0.28, "triangle", 0.07), idx * 65);
    });
  }

  function toggleMute() {
    muted = !muted;
    if (windGain) windGain.gain.value = muted ? 0 : 0.025;
    return muted;
  }

  return {
    ensureStarted,
    playFootstep,
    playJump,
    playLand,
    playSit,
    playApple,
    toggleMute,
    isMuted: () => muted,
  };
}
