import type { GameMode, ModeProgress, PersistedState } from '../engine/types';

export const GAME_MODES: GameMode[] = ['classic', 'challenge', 'relax', 'balls'];

export function createDefaultModeProgress(): ModeProgress {
  return { currentLevel: 1, highestUnlocked: 1, levelStars: {} };
}

export function createDefaultModeProgressMap(): Record<GameMode, ModeProgress> {
  return {
    classic: createDefaultModeProgress(),
    challenge: createDefaultModeProgress(),
    relax: createDefaultModeProgress(),
    balls: createDefaultModeProgress(),
  };
}

function cleanStars(raw: unknown): Record<number, number> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<number, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const level = Number(key);
    if (Number.isInteger(level) && level >= 1 && typeof value === 'number' && value > 0) {
      out[level] = Math.max(1, Math.min(3, Math.floor(value)));
    }
  }
  return out;
}

export function normalizeModeProgress(raw: unknown, legacy?: Partial<ModeProgress>): ModeProgress {
  const source = (raw && typeof raw === 'object' ? raw : legacy ?? {}) as Partial<ModeProgress>;
  const levelStars = cleanStars(source.levelStars);
  const highestFromStars = Object.keys(levelStars).reduce(
    (max, key) => Math.max(max, Number(key) + 1),
    1
  );
  const highestUnlocked = Math.max(
    1,
    highestFromStars,
    typeof source.highestUnlocked === 'number' && Number.isFinite(source.highestUnlocked)
      ? Math.floor(source.highestUnlocked)
      : 1,
    typeof source.currentLevel === 'number' && Number.isFinite(source.currentLevel)
      ? Math.floor(source.currentLevel)
      : 1
  );
  // currentLevel is the frontier: the next uncompleted level to play.
  return { currentLevel: highestUnlocked, highestUnlocked, levelStars };
}

/** Migration: pre-per-mode saves had one progress; it becomes Classic. */
export function normalizeModeProgressMap(
  raw: unknown,
  legacy: Partial<ModeProgress>
): Record<GameMode, ModeProgress> {
  const map = (raw && typeof raw === 'object' ? raw : {}) as Partial<
    Record<GameMode, unknown>
  >;
  return {
    classic: normalizeModeProgress(map.classic, legacy),
    challenge: normalizeModeProgress(map.challenge),
    relax: normalizeModeProgress(map.relax),
    balls: normalizeModeProgress(map.balls),
  };
}

export function getModeProgress(state: PersistedState, mode: GameMode): ModeProgress {
  return state.modeProgress?.[mode] ?? createDefaultModeProgress();
}

/** Returns state with one mode's progress replaced; legacy fields mirror Classic. */
export function withModeProgress(
  state: PersistedState,
  mode: GameMode,
  progress: ModeProgress
): PersistedState {
  const normalized = normalizeModeProgress(progress);
  const modeProgress = { ...createDefaultModeProgressMap(), ...state.modeProgress, [mode]: normalized };
  const classic = modeProgress.classic;
  return {
    ...state,
    modeProgress,
    currentLevel: classic.currentLevel,
    highestUnlocked: classic.highestUnlocked,
    levelStars: classic.levelStars,
  };
}

/**
 * Apply a level win. Winning the frontier unlocks the next level and moves
 * the frontier there; replaying an old level only improves its stars and
 * never moves the frontier backwards or fakes an advance.
 */
export function applyLevelWin(
  progress: ModeProgress,
  level: number,
  stars: number
): { progress: ModeProgress; newlyUnlocked: boolean; frontierLevel: number } {
  const previousHighest = Math.max(1, progress.highestUnlocked);
  const highestUnlocked = Math.max(previousHighest, level + 1);
  return {
    progress: {
      currentLevel: highestUnlocked,
      highestUnlocked,
      levelStars: {
        ...progress.levelStars,
        [level]: Math.max(progress.levelStars[level] ?? 0, stars),
      },
    },
    newlyUnlocked: highestUnlocked > previousHighest,
    frontierLevel: highestUnlocked,
  };
}
