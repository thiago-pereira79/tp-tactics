class TacticalAudioService {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.65;

  public configure(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || this.volume <= 0 || typeof window === 'undefined') {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    delaySec = 0,
    gainScale = 0.2
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      const peak = Math.max(0.001, this.volume * gainScale);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Audio playback gracefully ignored if blocked
    }
  }

  public playMove(symbol: 'X' | 'O'): void {
    // Gentle warm marimba-like pop
    if (symbol === 'X') {
      this.playTone(523.25, 0.085, 'sine', 0, 0.16);
      this.playTone(659.25, 0.065, 'triangle', 0.02, 0.08);
    } else {
      this.playTone(392.0, 0.085, 'sine', 0, 0.16);
      this.playTone(493.88, 0.065, 'triangle', 0.02, 0.08);
    }
  }

  public playVictory(): void {
    // Cheerful ascending major triad
    this.playTone(523.25, 0.12, 'triangle', 0, 0.18);
    this.playTone(659.25, 0.12, 'triangle', 0.08, 0.18);
    this.playTone(783.99, 0.14, 'triangle', 0.16, 0.2);
    this.playTone(1046.5, 0.26, 'sine', 0.24, 0.18);
  }

  public playDefeat(): void {
    // Soft descending two-note sigh (never harsh)
    this.playTone(349.23, 0.15, 'sine', 0, 0.16);
    this.playTone(261.63, 0.24, 'sine', 0.12, 0.15);
  }

  public playDraw(): void {
    // Playful balanced double tap
    this.playTone(440.0, 0.11, 'sine', 0, 0.14);
    this.playTone(440.0, 0.14, 'sine', 0.11, 0.12);
  }

  public playAchievement(): void {
    this.playTone(587.33, 0.1, 'triangle', 0, 0.16);
    this.playTone(880.0, 0.2, 'triangle', 0.08, 0.16);
  }

  public playClick(): void {
    this.playTone(560, 0.035, 'sine', 0, 0.07);
  }

  public playReset(): void {
    this.playTone(493.88, 0.07, 'sine', 0, 0.11);
    this.playTone(392.0, 0.09, 'sine', 0.06, 0.1);
  }
}

export const audioService = new TacticalAudioService();
