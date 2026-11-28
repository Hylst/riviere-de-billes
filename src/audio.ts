export class AudioController {
  ctx: AudioContext | null = null;
  bgmOscillators: OscillatorNode[] = [];
  bgmGain: GainNode | null = null;
  bgmLFO: OscillatorNode | null = null;
  muted: boolean = false;
  volume: number = 0.25;
  intensity: number = 0;
  targetIntensity: number = 0;

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private createTone(freq: number, type: OscillatorType, attack: number, decay: number, volume: number) {
    if (this.muted || !this.ctx) return null;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, this.ctx.currentTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + attack + decay);
    osc.start();
    osc.stop(this.ctx.currentTime + attack + decay + 0.1);
    return osc;
  }

  playShoot() {
    if (!this.ctx) return;
    this.createTone(900, 'triangle', 0.01, 0.12, 0.25);
    this.createTone(450, 'sine', 0.02, 0.08, 0.15);
  }

  playPop(count: number) {
    if (!this.ctx) return;
    const baseFreq = 440 + count * 60;
    for (let i = 0; i < Math.min(count, 6); i++) {
      setTimeout(() => {
        this.createTone(baseFreq + i * 90, 'sine', 0.01, 0.15, 0.2);
        this.createTone(baseFreq * 1.5 + i * 45, 'triangle', 0.01, 0.08, 0.08);
      }, i * 45);
    }
  }

  playCombo(multiplier: number) {
    if (!this.ctx) return;
    const notes = [523, 659, 784, 1047, 1319, 1568, 2093];
    const count = Math.min(multiplier + 1, notes.length);
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        this.createTone(notes[i], 'sine', 0.02, 0.18, 0.15);
        if (i === count - 1) {
          this.createTone(notes[i] * 1.5, 'triangle', 0.01, 0.4, 0.12);
        }
      }, i * 80);
    }
  }

  playPowerUp(type: string) {
    if (!this.ctx) return;
    if (type === 'bomb') {
      this.createTone(150, 'sawtooth', 0.02, 0.4, 0.3);
      this.createTone(80, 'square', 0.02, 0.5, 0.2);
    } else if (type === 'slowmotion') {
      this.createTone(600, 'sine', 0.1, 0.8, 0.15);
      setTimeout(() => this.createTone(400, 'sine', 0.1, 0.6, 0.12), 150);
    } else {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => {
        setTimeout(() => this.createTone(freq, 'sine', 0.02, 0.15, 0.15), i * 60);
      });
    }
  }

  playLevelComplete() {
    if (!this.ctx) return;
    const arpeggio = [261, 329, 392, 523, 659, 784, 1047];
    arpeggio.forEach((freq, i) => {
      setTimeout(() => {
        this.createTone(freq, 'sine', 0.03, 0.25, 0.18);
        if (i === arpeggio.length - 1) {
          this.createTone(freq, 'triangle', 0.05, 1.0, 0.2);
        }
      }, i * 100);
    });
  }

  playGameOver() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + 0.8);
    gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1.0);
    osc.start();
    osc.stop(this.ctx.currentTime + 1.0);
  }

  playLifeLost() {
    if (!this.ctx) return;
    this.createTone(300, 'sawtooth', 0.02, 0.3, 0.25);
    setTimeout(() => this.createTone(200, 'sawtooth', 0.02, 0.4, 0.2), 100);
  }

  playClick() {
    if (!this.ctx) return;
    this.createTone(1200, 'sine', 0.005, 0.05, 0.1);
  }

  startBGM() {
    if (this.muted || !this.ctx) return;
    this.stopBGM();

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.connect(this.ctx.destination);
    this.bgmGain.gain.value = 0.04;

    // Create ambient drone chords
    const createDrone = (freq: number, detune: number, gainVal: number) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.connect(gain);
      gain.connect(this.bgmGain!);
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      gain.gain.value = gainVal;
      osc.start();
      this.bgmOscillators.push(osc);
    };

    // Layered ambient chords
    createDrone(130.81, 0, 0.2);     // C3
    createDrone(196.00, 5, 0.12);    // G3
    createDrone(261.63, -3, 0.1);    // C4
    createDrone(392.00, 7, 0.08);    // G4
    createDrone(523.25, -5, 0.06);   // C5
  }

  updateIntensity(intensity: number) {
    this.targetIntensity = intensity;
  }

  update() {
    if (!this.ctx || !this.bgmGain || this.muted) return;
    this.intensity += (this.targetIntensity - this.intensity) * 0.05;
    const baseVolume = 0.04 + this.intensity * 0.04;
    this.bgmGain.gain.setTargetAtTime(baseVolume, this.ctx.currentTime, 0.1);
  }

  stopBGM() {
    this.bgmOscillators.forEach(osc => {
      try { osc.stop(); } catch (e) {}
    });
    this.bgmOscillators = [];
    if (this.bgmGain) {
      this.bgmGain.disconnect();
      this.bgmGain = null;
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopBGM();
    }
  }
}

export const audioController = new AudioController();
