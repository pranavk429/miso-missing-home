/* Tiny, synthesised paper foley. Silent until the visible sound control is
   pressed; no files, no autoplay, no trackers. */

export function createPaperAudio() {
  let ctx = null;
  let master = null;
  let noise = null;
  let enabled = false;
  let lastRub = 0;

  function init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const len = Math.floor(ctx.sampleRate * 1.2);
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return true;
  }

  function burst(at, duration, freq, q, gain, type = "bandpass") {
    if (!ctx || !enabled) return;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.playbackRate.value = 0.7 + Math.random() * 0.7;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), at + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    src.connect(filter);
    filter.connect(env);
    env.connect(master);
    src.start(at, Math.random() * 0.5);
    src.stop(at + duration + 0.02);
  }

  function rub(intensity = 1) {
    if (!enabled || !ctx) return;
    const now = ctx.currentTime;
    if (now - lastRub < 0.04) return;
    lastRub = now;
    burst(now, 0.055 + Math.random() * 0.035, 1500 + Math.random() * 1900, 0.8, 0.025 * Math.min(1.6, intensity));
  }

  function crinkle(strength = 1) {
    if (!enabled || !ctx) return;
    const now = ctx.currentTime;
    const n = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const at = now + i * (0.035 + Math.random() * 0.055);
      burst(
        at,
        0.035 + Math.random() * 0.07,
        700 + Math.random() * 3200,
        0.7 + Math.random() * 1.2,
        (0.018 + Math.random() * 0.035) * strength
      );
    }
  }

  function tick() {
    if (!enabled || !ctx) return;
    const now = ctx.currentTime;
    burst(now, 0.022, 2600 + Math.random() * 1400, 1.6, 0.022, "highpass");
  }

  return {
    get enabled() {
      return enabled;
    },
    async toggle() {
      if (!ctx && !init()) return false;
      enabled = !enabled;
      if (enabled) {
        try {
          await ctx.resume();
        } catch {}
      }
      master.gain.setTargetAtTime(enabled ? 0.6 : 0, ctx.currentTime, 0.04);
      return enabled;
    },
    rub,
    crinkle,
    tick,
  };
}
