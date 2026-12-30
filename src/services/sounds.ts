import { Platform } from 'react-native';
import { SOUND_DATA_URIS } from './soundAssets';

/**
 * Sound effects.
 * - Web: generated Web Audio tones (no assets needed).
 * - Native (Android/iOS): embedded WAV data URIs played with expo-audio.
 *   Players are created lazily, one per effect, and reused. All native
 *   calls are guarded so a missing/failed audio module can never crash
 *   the game (e.g. in Expo Go or before the next EAS build).
 */

type SoundName = 'select' | 'pour' | 'complete' | 'error' | 'win' | 'coin';

const NATIVE_SOURCES: Record<SoundName, { uri: string }> = {
  select: { uri: SOUND_DATA_URIS.select },
  pour: { uri: SOUND_DATA_URIS.pour },
  complete: { uri: SOUND_DATA_URIS.complete },
  error: { uri: SOUND_DATA_URIS.error },
  win: { uri: SOUND_DATA_URIS.win },
  coin: { uri: SOUND_DATA_URIS.coin },
};

const nativePlayers: Partial<Record<SoundName, any>> = {};
let nativeAudioModeSet = false;

function playNative(name: SoundName): void {
  if (Platform.OS === 'web') return;
  try {
    // Lazy require so web bundles and tests never touch the native module.
    const audio = require('expo-audio');
    if (!nativeAudioModeSet) {
      nativeAudioModeSet = true;
      audio
        .setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false })
        .catch(() => {});
    }
    let player = nativePlayers[name];
    if (!player) {
      player = audio.createAudioPlayer(NATIVE_SOURCES[name]);
      nativePlayers[name] = player;
    }
    player.seekTo(0);
    player.play();
  } catch {
    // Audio unavailable (Expo Go / module missing) — stay silent.
  }
}

let audioCtx: any = null;

function getWebAudioContext(): any {
  if (Platform.OS !== 'web') return null;
  if (typeof window === 'undefined') return null;
  const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume?.().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  endFrequency: number,
  durationSec: number,
  type: 'sine' | 'triangle' = 'sine',
  volume = 0.08,
  delaySec = 0
): void {
  const ctx = getWebAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== frequency) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Gracefully skip if audio playback is blocked
  }
}

export function playSelectSound(enabled: boolean): void {
  if (!enabled) return;
  playNative('select');
  playTone(480, 560, 0.07, 'sine', 0.055);
}

export function playPourSound(enabled: boolean, count = 1): void {
  if (!enabled) return;
  playNative('pour');
  for (let i = 0; i < Math.min(count, 3); i++) {
    const base = 320 + i * 75;
    playTone(base, base * 1.45, 0.11, 'sine', 0.065, i * 0.065);
  }
}

export function playTubeCompleteSound(enabled: boolean): void {
  if (!enabled) return;
  playNative('complete');
  playTone(523.25, 523.25, 0.12, 'triangle', 0.07, 0);
  playTone(659.25, 659.25, 0.16, 'triangle', 0.07, 0.08);
  playTone(783.99, 783.99, 0.24, 'triangle', 0.08, 0.16);
}

export function playErrorSound(enabled: boolean): void {
  if (!enabled) return;
  playNative('error');
  playTone(210, 140, 0.14, 'triangle', 0.06);
}

export function playWinSound(enabled: boolean): void {
  if (!enabled) return;
  playNative('win');
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, n, 0.26, 'triangle', 0.08, idx * 0.09);
  });
}

export function playCoinSound(enabled: boolean): void {
  if (!enabled) return;
  playNative('coin');
  playTone(880, 1174.66, 0.12, 'sine', 0.06, 0);
  playTone(1174.66, 1567.98, 0.18, 'sine', 0.055, 0.07);
}
