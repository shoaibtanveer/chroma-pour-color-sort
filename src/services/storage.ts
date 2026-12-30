import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GameMode, PersistedState, VesselShape } from '../engine/types';
import {
  createDefaultModeProgressMap,
  normalizeModeProgressMap,
} from './progress';

const STORAGE_KEY = '@chroma_pour_state_v1';

export const DEFAULT_PERSISTED_STATE: PersistedState = {
  currentLevel: 1,
  highestUnlocked: 1,
  levelStars: {},
  modeProgress: createDefaultModeProgressMap(),
  coins: 120,
  streak: 0,
  lastCompletedDate: null,
  totalLevelsWon: 0,
  adsRemoved: false,
  selectedTheme: 'midnight',
  unlockedThemes: ['midnight'],
  soundEnabled: true,
  hapticsEnabled: true,
  colorblindMode: false,
  dailyCompletedDates: [],
  achievementsUnlocked: [],
  challengeWins: 0,
  selectedMode: 'classic',
  selectedVessel: 'classic',
  unlockedVessels: ['classic'],
  lives: 5,
  livesUpdatedAt: null,
};

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(date = new Date()): string {
  const copy = new Date(date);
  copy.setDate(copy.getDate() - 1);
  return getTodayKey(copy);
}

export function computeUpdatedStreak(
  currentStreak: number,
  lastCompletedDate: string | null,
  now = new Date()
): { streak: number; isFirstWinToday: boolean; today: string } {
  const today = getTodayKey(now);
  if (lastCompletedDate === today) {
    return { streak: Math.max(1, currentStreak), isFirstWinToday: false, today };
  }
  const yesterday = getYesterdayKey(now);
  if (lastCompletedDate === yesterday) {
    return { streak: currentStreak + 1, isFirstWinToday: true, today };
  }
  return { streak: 1, isFirstWinToday: true, today };
}

export async function loadPersistedState(): Promise<PersistedState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const modeProgress = normalizeModeProgressMap(parsed.modeProgress, {
      currentLevel: parsed.currentLevel,
      highestUnlocked: parsed.highestUnlocked,
      levelStars: parsed.levelStars,
    });
    return {
      ...DEFAULT_PERSISTED_STATE,
      ...parsed,
      // Legacy top-level fields mirror Classic progression.
      currentLevel: modeProgress.classic.currentLevel,
      highestUnlocked: modeProgress.classic.highestUnlocked,
      modeProgress,
      unlockedThemes:
        Array.isArray(parsed.unlockedThemes) && parsed.unlockedThemes.length > 0
          ? Array.from(new Set(['midnight', ...parsed.unlockedThemes]))
          : DEFAULT_PERSISTED_STATE.unlockedThemes,
      levelStars: modeProgress.classic.levelStars,
      dailyCompletedDates: Array.isArray(parsed.dailyCompletedDates)
        ? parsed.dailyCompletedDates.filter((d): d is string => typeof d === 'string')
        : [],
      achievementsUnlocked: Array.isArray(parsed.achievementsUnlocked)
        ? parsed.achievementsUnlocked.filter((a): a is string => typeof a === 'string')
        : [],
      challengeWins:
        typeof parsed.challengeWins === 'number' && parsed.challengeWins >= 0
          ? parsed.challengeWins
          : 0,
      selectedMode: (['classic', 'challenge', 'relax', 'balls'] as GameMode[]).includes(
        parsed.selectedMode as GameMode
      )
        ? (parsed.selectedMode as GameMode)
        : 'classic',
      selectedVessel: (['classic', 'soda', 'jar', 'goblet'] as VesselShape[]).includes(
        parsed.selectedVessel as VesselShape
      )
        ? (parsed.selectedVessel as VesselShape)
        : 'classic',
      unlockedVessels: Array.isArray(parsed.unlockedVessels)
        ? Array.from(
            new Set<VesselShape>([
              'classic',
              ...parsed.unlockedVessels.filter((v): v is VesselShape =>
                (['classic', 'soda', 'jar', 'goblet'] as VesselShape[]).includes(v as VesselShape)
              ),
            ])
          )
        : ['classic'],
      lives:
        typeof parsed.lives === 'number' && Number.isFinite(parsed.lives)
          ? Math.max(0, Math.min(5, Math.floor(parsed.lives)))
          : 5,
      livesUpdatedAt:
        typeof parsed.livesUpdatedAt === 'number' && Number.isFinite(parsed.livesUpdatedAt)
          ? parsed.livesUpdatedAt
          : null,
    };
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

export async function savePersistedState(state: PersistedState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors gracefully
  }
}

export async function clearPersistedState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage clear errors gracefully
  }
}
