import type { PersistedState } from '../engine/types';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  /** Current progress value for display. */
  progress: (state: PersistedState) => number;
  target: number;
}

function threeStarCount(state: PersistedState): number {
  const modes = state.modeProgress ? Object.values(state.modeProgress) : [];
  if (modes.length === 0) {
    return Object.values(state.levelStars).filter((s) => s >= 3).length;
  }
  return modes.reduce(
    (sum, progress) =>
      sum + Object.values(progress.levelStars).filter((s) => s >= 3).length,
    0
  );
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-win',
    title: 'First Sort',
    description: 'Clear your first level',
    icon: 'flask',
    progress: (s) => s.totalLevelsWon,
    target: 1,
  },
  {
    id: 'levels-10',
    title: 'Getting Warm',
    description: 'Clear 10 levels',
    icon: 'flame',
    progress: (s) => s.totalLevelsWon,
    target: 10,
  },
  {
    id: 'levels-25',
    title: 'Colour Master',
    description: 'Clear 25 levels',
    icon: 'color-palette',
    progress: (s) => s.totalLevelsWon,
    target: 25,
  },
  {
    id: 'levels-50',
    title: 'Pour Legend',
    description: 'Clear 50 levels',
    icon: 'trophy',
    progress: (s) => s.totalLevelsWon,
    target: 50,
  },
  {
    id: 'three-stars-10',
    title: 'Flawless Ten',
    description: 'Earn 3 stars on 10 levels',
    icon: 'star',
    progress: threeStarCount,
    target: 10,
  },
  {
    id: 'streak-7',
    title: 'Week of Pours',
    description: 'Reach a 7-day streak',
    icon: 'calendar',
    progress: (s) => s.streak,
    target: 7,
  },
  {
    id: 'challenge-win',
    title: 'Challenger',
    description: 'Win a level in Challenge mode',
    icon: 'flash',
    progress: (s) => s.challengeWins,
    target: 1,
  },
  {
    id: 'daily-complete',
    title: 'Daily Ritual',
    description: 'Complete a Daily Challenge',
    icon: 'sunny',
    progress: (s) => s.dailyCompletedDates.length,
    target: 1,
  },
  {
    id: 'daily-7',
    title: 'Daily Devotee',
    description: 'Complete 7 Daily Challenges',
    icon: 'medal',
    progress: (s) => s.dailyCompletedDates.length,
    target: 7,
  },
];

/** Returns achievements newly unlocked by the given state. */
export function findNewAchievements(state: PersistedState): Achievement[] {
  return ACHIEVEMENTS.filter(
    (a) =>
      !state.achievementsUnlocked.includes(a.id) && a.progress(state) >= a.target
  );
}
