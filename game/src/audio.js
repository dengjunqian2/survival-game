// All sound is synthesised with WebAudio — no audio files, no network.
// Every effect is a few oscillators or a burst of filtered noise.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.crackleGain = null;
    this.crackleSrc = null;
    this.windGain = null;
    this.windSrc = null;
  }

  // Must be called from a user gesture (click / key) the first time.
  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    if (this.ctx) this._startWind();
    return !!this.ctx;
  }

  // A soft wind bed under everything: looping filtered noise, barely there.
  _startWind() {
    if (!this.ctx || this.windSrc) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 320;
    const g = this.ctx.createGain();
    g.gain.value = this.muted ? 0 : 0.022;
    // The wind breathes: a slow LFO on the gain.
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain).connect(g.gain);
    lfo.start();
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start();
    this.windSrc = src;
    this.windGain = g;
  }

  setMuted(m) {
    this.muted = m;
    if (this.crackleGain) this.crackleGain.gain.value = m ? 0 : 0.05;
    if (this.windGain) this.windGain.gain.value = m ? 0 : 0.022;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, freq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t0);
  }

  chop() {
    this._noise(0.09, 0.25, 900);
    this._tone(140, 0.08, 'square', 0.08, 70);
  }
  pickup() {
    this._tone(660, 0.09, 'sine', 0.14);
    setTimeout(() => this._tone(880, 0.12, 'sine', 0.12), 70);
  }
  craft() {
    [523, 659, 784].forEach((f, i) => setTimeout(() => this._tone(f, 0.16, 'triangle', 0.13), i * 80));
  }
  eat() {
    this._tone(300, 0.07, 'square', 0.1, 180);
    setTimeout(() => this._tone(260, 0.07, 'square', 0.09, 160), 90);
  }
  hurt() {
    this._tone(220, 0.25, 'sawtooth', 0.16, 70);
  }
  swing() {
    this._noise(0.12, 0.1, 2400);
  }
  wolfDie() {
    this._tone(320, 0.3, 'sawtooth', 0.12, 60);
  }
  howl() {
    this._tone(520, 0.9, 'sine', 0.07, 760);
    setTimeout(() => this._tone(740, 0.7, 'sine', 0.05, 520), 350);
  }
  chime() {
    [523, 587, 659, 784, 880].forEach((f, i) => setTimeout(() => this._tone(f, 0.25, 'sine', 0.1), i * 110));
  }
  // A few birds at dawn: short rising chirps, never on a fixed schedule.
  birds() {
    if (!this.ctx || this.muted) return;
    const chirps = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < chirps; i++) {
      const delay = 150 + i * 320 + Math.random() * 180;
      const f = 2200 + Math.random() * 900;
      setTimeout(() => {
        this._tone(f, 0.09, 'sine', 0.05, f * 1.4);
        setTimeout(() => this._tone(f * 1.1, 0.07, 'sine', 0.04, f * 1.5), 110);
      }, delay);
    }
  }
  click() {
    this._tone(700, 0.05, 'sine', 0.1);
  }
  deny() {
    this._tone(160, 0.12, 'square', 0.1, 120);
  }

  // Fire crackle: a looping noise bed whose volume follows the fire.
  crackle(level) {
    if (!this.ctx || this.muted) return;
    if (!this.crackleSrc) {
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1400;
      f.Q.value = 0.6;
      const g = this.ctx.createGain();
      g.gain.value = 0;
      src.connect(f).connect(g).connect(this.ctx.destination);
      src.start();
      this.crackleSrc = src;
      this.crackleGain = g;
    }
    const target = Math.min(0.06, level * 0.06);
    this.crackleGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.3);
  }
}
