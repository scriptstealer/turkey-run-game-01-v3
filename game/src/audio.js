// All sound is synthesised with WebAudio: no audio files, no network.
// The context is created lazily on the first player gesture, and every
// call is guarded so a browser with no audio still runs the game.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  // Call from a key or click handler. Safe to call repeatedly.
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.35;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch (e) { /* audio is optional; the game plays on silently */ }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  // One oscillator note, optionally sliding in pitch.
  tone(freq, dur, type, vol, slideTo = 0, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* ignore */ }
  }

  // Short filtered-noise burst, for whooshes and thuds.
  noise(dur, vol, cutoff, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = cutoff;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t0);
    } catch (e) { /* ignore */ }
  }

  // The turkey's own voice: a quick gobble, two low notes and a trill.
  gobble() {
    this.tone(320, 0.09, 'square', 0.25, 180);
    this.tone(260, 0.09, 'square', 0.25, 150, 0.09);
    this.tone(420, 0.07, 'triangle', 0.3, 520, 0.18);
    this.tone(380, 0.07, 'triangle', 0.3, 480, 0.25);
  }

  // Corn pickup: a bright two-note chirp.
  chirp() {
    this.tone(880, 0.08, 'sine', 0.3, 1320);
    this.tone(1320, 0.12, 'sine', 0.25, 1760, 0.07);
  }

  dashWhoosh() { this.noise(0.22, 0.4, 1800); }

  // The farmer spots you: a low warning sting.
  alertSting() {
    this.tone(196, 0.16, 'sawtooth', 0.3, 147);
    this.tone(147, 0.22, 'sawtooth', 0.3, 98, 0.14);
  }

  // Getting caught or burned: a dull thud plus a falling note.
  hurtThud() {
    this.noise(0.18, 0.5, 400);
    this.tone(220, 0.35, 'sawtooth', 0.3, 55);
  }

  clickBlip() { this.tone(660, 0.06, 'sine', 0.2, 880); }

  // Stage clear: a rising little arpeggio.
  stageClear() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.3, 0, i * 0.09));
  }

  // Escaped: a warm fanfare. Caught: a sad descending line.
  winFanfare() {
    [392, 523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.3, 0, i * 0.11));
    this.tone(1047, 0.5, 'sine', 0.2, 0, 0.7);
  }

  loseSting() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.25, 'sawtooth', 0.22, 0, i * 0.16));
  }
}
