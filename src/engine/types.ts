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

export type SpecialKind = 'hidden' | 'vine';

/** Repeating difficulty cycle tier: Normal, Normal, Hard, Super Hard. */
export type DifficultyTier = 'normal' | 'hard' | 'super-hard';

export interface LevelConfig {
  level: number;
  tubes: Tube[];
  colorCount: number;
  emptyTubes: number;
  parMoves: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  /** Position in the Normal/Normal/Hard/Super-Hard cycle. */
  tier: DifficultyTier;
  /** Special mechanic for this level, if any (hidden colours / vine bottle). */
  special?: SpecialKind;
  /** Index of the vine-locked tube on vine levels (locked until a tube completes). */
  vineTubeIndex?: number;
  /** True when this board is the Daily Challenge. */
  isDaily?: boolean;
  /** Date key (YYYY-MM-DD) for Daily Challenge boards. */
  dailyDate?: string;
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

export type VesselShape = 'classic' | 'soda' | 'jar' | 'goblet';

export type ScreenName = 'home' | 'game' | 'levels' | 'shop';

export type GameMode = 'classic' | 'challenge' | 'relax' | 'balls';

/** Separate level progression for one game mode. currentLevel is the
 * frontier (next uncompleted level) and always equals highestUnlocked. */
export interface ModeProgress {
  currentLevel: number;
  highestUnlocked: number;
  levelStars: Record<number, number>;
}

export interface PersistedState {
  currentLevel: number;
  highestUnlocked: number;
  levelStars: Record<number, number>;
  /** Per-mode progression; legacy fields above mirror Classic. */
  modeProgress: Record<GameMode, ModeProgress>;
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
  /** Date keys (YYYY-MM-DD) on which the Daily Challenge was completed. */
  dailyCompletedDates: string[];
  /** Achievement ids the player has unlocked. */
  achievementsUnlocked: string[];
  /** Total wins in Challenge mode. */
  challengeWins: number;
  /** Last selected game mode, restored on launch. */
  selectedMode: GameMode;
  /** Selected vessel (bottle) shape skin. */
  selectedVessel: VesselShape;
  /** Vessel shape skins the player owns. */
  unlockedVessels: VesselShape[];
  /** Current lives (0..5). */
  lives: number;
  /** Epoch ms of last lives change/regen anchor; null = full/never spent. */
  livesUpdatedAt: number | null;
}

export type RewardType = 'undo' | 'hint' | 'extraTube' | 'coins' | 'themePreview';
