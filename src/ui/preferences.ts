// Preferências do usuário (P7): câmera, som discreto e movimento reduzido.
// Persistidas em localStorage de forma segura (fallback silencioso se indisponível).
export type CameraPreset = 'iso' | 'top' | 'side';
export type UserPreferences = {
  sound: boolean;
  reducedMotion: boolean;
  cameraPreset: CameraPreset;
};

export const PREFS_KEY = 'oficina-mecanica:prefs:v1';
const VALID_PRESETS: CameraPreset[] = ['iso', 'top', 'side'];

function systemPrefersReducedMotion(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
  } catch {
    return false;
  }
}

export function defaultPreferences(): UserPreferences {
  return { sound: false, reducedMotion: systemPrefersReducedMotion(), cameraPreset: 'iso' };
}

export function loadPreferences(): UserPreferences {
  const base = defaultPreferences();
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : base.sound,
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : base.reducedMotion,
      cameraPreset: VALID_PRESETS.includes(parsed.cameraPreset as CameraPreset)
        ? (parsed.cameraPreset as CameraPreset)
        : base.cameraPreset,
    };
  } catch {
    return base;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* ignora */ }
}

export function applyReducedMotion(reduced: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.reducedMotion = reduced ? 'true' : 'false';
}

export type SoundCue = 'place' | 'rotate' | 'run' | 'solved' | 'fail';

const CUE_FREQ: Record<SoundCue, number> = {
  place: 440,
  rotate: 520,
  run: 360,
  solved: 660,
  fail: 220,
};

export function createSoundFeedback(isEnabled: () => boolean) {
  let ctx: AudioContext | null = null;
  return {
    play(cue: SoundCue) {
      if (!isEnabled() || typeof window === 'undefined') return;
      try {
        const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!ctx) ctx = new AudioCtx();
        const now = ctx.currentTime;
        if (cue === 'solved') {
          const notes = [523.25, 659.25, 783.99];
          notes.forEach((freq, i) => {
            const t0 = now + i * 0.11;
            const osc = ctx!.createOscillator();
            const gain = ctx!.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t0);
            gain.gain.setValueAtTime(0.06, t0);
            gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
            osc.connect(gain);
            gain.connect(ctx!.destination);
            osc.start(t0);
            osc.stop(t0 + 0.26);
          });
          return;
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = cue === 'fail' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(CUE_FREQ[cue], now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      } catch { /* ignora áudio bloqueado */ }
    },
  };
}
