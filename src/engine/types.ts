export type ColorId =
  | 'coral'
  | 'sky'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'rose'
  | 'cyan'
  | 'lime'
  | 'orange'
  | 'indigo'
  | 'teal'
  | 'gold';

export type Tube = ColorId[];

export interface PourMove {
  from: number;
  to: number;
  color: ColorId;
  count: number;
}

export interface LevelConfig {
  level: number;
  tubes: Tube[];
  colorCount: number;
  emptyTubes: number;
  parMoves: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
}

export type ThemeId = 'midnight' | 'sunrise' | 'ocean' | 'candy';

export interface GameTheme {
  id: ThemeId;
  name: string;
  description: string;
  cost: number;
  isDark: boolean;
  bgGradient: [string, string, string];
  surface: string;
  surfaceElevated: string;
  surfaceBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentGlow: string;
  accentText: string;
  success: string;
  warning: string;
  danger: string;
  tubeGlass: string;
  tubeBorder: string;
  tubeBorderSelected: string;
  tubeHighlight: string;
  badgeBg: string;
}

export type ScreenName = 'home' | 'game' | 'levels' | 'shop';

export type GameMode = 'classic' | 'challenge' | 'relax';

export interface PersistedState {
  currentLevel: number;
  highestUnlocked: number;
  levelStars: Record<number, number>;
  coins: number;
  streak: number;
  lastCompletedDate: string | null;
  totalLevelsWon: number;
  adsRemoved: boolean;
  selectedTheme: ThemeId;
  unlockedThemes: ThemeId[];
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  colorblindMode: boolean;
}

export type RewardType = 'undo' | 'hint' | 'extraTube' | 'coins' | 'themePreview';
