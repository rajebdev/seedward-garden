// Offline Web Audio synthesizer for crisp gardening and dusk-defense feedback.

export class GardenAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'sine', gainPeak = 0.08, slideTo = null) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPlant() {
    this.playTone(230, 0.09, 'triangle', 0.09, 340);
    setTimeout(() => this.playTone(390, 0.08, 'sine', 0.06, 460), 45);
  }

  playWater() {
    this.playTone(520, 0.14, 'sine', 0.055, 760);
    setTimeout(() => this.playTone(680, 0.12, 'sine', 0.045, 920), 60);
  }

  playRefill() {
    this.playTone(360, 0.12, 'sine', 0.06, 620);
    setTimeout(() => this.playTone(520, 0.14, 'sine', 0.06, 840), 75);
  }

  playHarvest() {
    this.playTone(523.25, 0.11, 'triangle', 0.08, 659.25);
    setTimeout(() => this.playTone(659.25, 0.11, 'triangle', 0.08, 783.99), 65);
    setTimeout(() => this.playTone(783.99, 0.16, 'sine', 0.07, 1046.5), 130);
  }

  playCompost() {
    this.playTone(170, 0.11, 'triangle', 0.09, 250);
  }

  playCoin() {
    this.playTone(880, 0.09, 'sine', 0.07, 1318.5);
  }

  playShot() {
    this.playTone(460, 0.07, 'triangle', 0.04, 300);
  }

  playPestHit() {
    this.playTone(210, 0.08, 'square', 0.035, 130);
  }

  playDuskBell() {
    this.playTone(440, 0.28, 'sine', 0.07, 330);
    setTimeout(() => this.playTone(554.37, 0.34, 'sine', 0.06, 440), 140);
  }

  playDawnChime() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.22, 'sine', 0.06), idx * 80);
    });
  }
}
