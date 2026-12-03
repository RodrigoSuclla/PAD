import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  startOffset = 0,
  type: OscillatorType = 'sine',
  volume = 0.14
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTapSound(enabled: boolean) {
  if (!enabled) return;
  playTone(540, 0.05, 0, 'triangle', 0.06);
}

export function playCorrectSound(enabled: boolean, combo = 1) {
  if (!enabled) return;
  const boost = Math.min(combo - 1, 5) * 28;
  playTone(523.25 + boost, 0.12, 0, 'sine', 0.13);
  playTone(659.25 + boost, 0.18, 0.09, 'sine', 0.14);
}

export function playWrongSound(enabled: boolean) {
  if (!enabled) return;
  playTone(235, 0.14, 0, 'sawtooth', 0.08);
  playTone(185, 0.22, 0.11, 'sawtooth', 0.08);
}

export function playLessonCompleteSound(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.14, 0.0, 'triangle', 0.13);
  playTone(659.25, 0.14, 0.11, 'triangle', 0.13);
  playTone(783.99, 0.16, 0.22, 'triangle', 0.14);
  playTone(1046.5, 0.34, 0.34, 'triangle', 0.15);
}

export async function triggerHaptic(kind: 'tap' | 'success' | 'error', enabled: boolean) {
  if (!enabled) return;
  try {
    if (kind === 'tap') {
      await Haptics.impact({ style: ImpactStyle.Light });
    } else if (kind === 'success') {
      await Haptics.notification({ type: NotificationType.Success });
    } else {
      await Haptics.notification({ type: NotificationType.Error });
    }
  } catch {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      if (kind === 'tap') navigator.vibrate(12);
      else if (kind === 'success') navigator.vibrate([18, 35, 22]);
      else navigator.vibrate([45, 30, 45]);
    }
  }
}
