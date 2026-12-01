'use strict';

/* =========================================================================
   MODULE 8: SoundEngine — Web Audio API 효과음 (외부 파일 없음)
   ========================================================================= */
const SoundEngine = {
  ctx: null,
  muted: false,

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  },

  tone(freq, duration = 0.12, type = 'triangle', gainVal = 0.12, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  },

  playSelect() { this.tone(520, 0.06, 'sine', 0.08); },
  playSwap() { this.tone(360, 0.08, 'triangle', 0.09); },
  playInvalid() { this.tone(180, 0.12, 'sawtooth', 0.07); this.tone(140, 0.12, 'sawtooth', 0.07, 0.07); },
  playMatch(combo = 1) {
    const base = 440 + Math.min(combo, 6) * 75;
    this.tone(base, 0.11, 'triangle', 0.12);
    this.tone(base * 1.25, 0.14, 'sine', 0.11, 0.06);
  },
  playAttack() { this.tone(190, 0.12, 'sawtooth', 0.12); this.tone(110, 0.15, 'square', 0.09, 0.05); },
  playGuard() { this.tone(330, 0.12, 'sine', 0.12); this.tone(495, 0.18, 'triangle', 0.12, 0.07); },
  playHeal() { this.tone(523, 0.12, 'sine', 0.1); this.tone(659, 0.12, 'sine', 0.1, 0.07); this.tone(784, 0.18, 'sine', 0.1, 0.14); },
  playHit() { this.tone(130, 0.16, 'sawtooth', 0.13); },
  playLevelUp() {
    [523, 659, 784, 1046].forEach((f, idx) => this.tone(f, 0.22, 'triangle', 0.13, idx * 0.09));
  }
};
