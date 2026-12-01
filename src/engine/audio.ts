class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq: number, duration = 0.12, type: OscillatorType = 'triangle', volume = 0.05) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playChop() {
    this.playTone(140, 0.07, 'square', 0.03);
  }

  playBuild() {
    this.playTone(260, 0.09, 'triangle', 0.04);
  }

  playMilestone() {
    this.playTone(440, 0.15, 'triangle', 0.06);
    setTimeout(() => this.playTone(554, 0.2, 'triangle', 0.06), 90);
    setTimeout(() => this.playTone(659, 0.3, 'triangle', 0.06), 180);
  }

  playAlert() {
    this.playTone(190, 0.25, 'sawtooth', 0.05);
  }
}

export const soundEngine = new SoundEngine();
