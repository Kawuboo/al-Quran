// Night ambience made on the fly: soft wind and distant crickets. No music, no recording to download.
export function createAmbience() {
  let ctx = null, master = null, on = false, chirpTimer = 0;

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // wind: brown noise through a low-pass filter whose opening drifts slowly
    const len = ctx.sampleRate * 6;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    }
    const wind = ctx.createBufferSource();
    wind.buffer = buf; wind.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 380;
    const lfo = ctx.createOscillator(), lfoDepth = ctx.createGain();
    lfo.frequency.value = 0.06; lfoDepth.gain.value = 220;
    lfo.connect(lfoDepth).connect(lp.frequency);
    const windLevel = ctx.createGain();
    windLevel.gain.value = 0.3;
    wind.connect(lp).connect(windLevel).connect(master);
    wind.start(); lfo.start();
  }

  // a cricket: a few quick high pulses, somewhere left or right
  function chirp() {
    const t = ctx.currentTime, f = 4300 + Math.random() * 700;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const g = ctx.createGain();
    g.gain.value = 0;
    if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; g.connect(pan).connect(master); } else g.connect(master);
    const osc = ctx.createOscillator();
    osc.frequency.value = f;
    osc.connect(g);
    const pulses = 2 + Math.floor(Math.random() * 3), level = 0.012 + Math.random() * 0.012;
    for (let k = 0; k < pulses; k++) {
      const s = t + k * 0.055;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(level, s + 0.008);
      g.gain.linearRampToValueAtTime(0, s + 0.035);
    }
    osc.start(t);
    osc.stop(t + pulses * 0.055 + 0.05);
  }
  function loop() {
    if (!on) return;
    chirp();
    chirpTimer = setTimeout(loop, 500 + Math.random() * 2600);
  }

  return {
    get on() { return on; },
    set(next) {
      on = next;
      if (!ctx) build(); // only after the visitor asks for it: browsers require a click first
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(on ? 0.7 : 0, t + 1.5);
      clearTimeout(chirpTimer);
      if (on) { ctx.resume(); loop(); } else setTimeout(() => !on && ctx.suspend(), 1600);
    },
  };
}
