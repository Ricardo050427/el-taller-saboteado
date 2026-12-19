// Sintetizador de efectos de sonido navideños con Web Audio API (sin archivos externos)

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, duration = 0.15, type = 'sine', gainVal = 0.15, delay = 0) {
    const ctx = this.init();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  join() {
    this.tone(523.25, 0.12, 'triangle', 0.14, 0);
    this.tone(659.25, 0.16, 'triangle', 0.14, 0.08);
  }

  pop() {
    this.tone(440, 0.08, 'sine', 0.1, 0);
    this.tone(587.33, 0.09, 'sine', 0.1, 0.05);
  }

  tick() {
    this.tone(880, 0.05, 'sine', 0.06, 0);
  }

  giftPop() {
    // Sonido chispeante de tapa de regalo abriéndose
    this.tone(330, 0.09, 'triangle', 0.14, 0);
    this.tone(523.25, 0.12, 'triangle', 0.16, 0.06);
    this.tone(783.99, 0.18, 'sine', 0.14, 0.12);
  }

  blackoutSuspense() {
    // Sonido cinematográfico de tensión grave + subida rápida durante el apagón de 1.2s
    const ctx = this.init();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Sub-bajo profundo descendente (impacto de apagón)
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.9);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.exponentialRampToValueAtTime(0.32, now + 0.06);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 1.2);

    // Riser de tensión ascendente hacia la cortinilla
    const riser = ctx.createOscillator();
    const riserGain = ctx.createGain();
    riser.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 1.1);

    riser.frequency.setValueAtTime(130, now);
    riser.frequency.exponentialRampToValueAtTime(340, now + 1.12);
    riserGain.gain.setValueAtTime(0.001, now);
    riserGain.gain.exponentialRampToValueAtTime(0.11, now + 1.05);
    riserGain.gain.exponentialRampToValueAtTime(0.001, now + 1.18);

    riser.connect(filter);
    filter.connect(riserGain);
    riserGain.connect(ctx.destination);
    riser.start(now);
    riser.stop(now + 1.2);
  }

  santaChime() {
    // Acorde navideño brillante
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.35, 'triangle', 0.14, i * 0.09));
  }

  explosion() {
    const ctx = this.init();
    if (!ctx) return;
    // Ruido grave + trompeta del Grinch
    const bufferSize = ctx.sampleRate * 0.6;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.18));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.35, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    // Notas descendientes traviesas del Grinch
    this.tone(246.94, 0.2, 'sawtooth', 0.12, 0.15);
    this.tone(220.0, 0.2, 'sawtooth', 0.12, 0.32);
    this.tone(185.0, 0.4, 'sawtooth', 0.14, 0.48);
  }

  alarm() {
    // Alarma de reunión de emergencia
    for (let i = 0; i < 3; i++) {
      this.tone(740, 0.18, 'square', 0.11, i * 0.28);
      this.tone(554.37, 0.18, 'square', 0.11, i * 0.28 + 0.14);
    }
  }

  victorySanta() {
    const melody = [523.25, 659.25, 783.99, 659.25, 1046.5];
    melody.forEach((n, i) => this.tone(n, 0.32, 'triangle', 0.16, i * 0.13));
  }

  victoryGrinch() {
    const melody = [293.66, 277.18, 261.63, 246.94, 196.0];
    melody.forEach((n, i) => this.tone(n, 0.35, 'sawtooth', 0.12, i * 0.16));
  }
}

export const soundFX = new SoundFX();
