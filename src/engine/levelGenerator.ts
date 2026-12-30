import { COLOR_ORDER } from '../constants/colors';
import { findSolutionPath } from './hintSolver';
import {
  cloneTubes,
  getTopColor,
  getTopRunLength,
  isSolved,
  isTubeComplete,
  TUBE_CAPACITY,
} from './puzzleEngine';
import type { ColorId, DifficultyTier, GameMode, LevelConfig, SpecialKind, Tube } from './types';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getLevelParams(level: number): {
  colorCount: number;
  emptyTubes: number;
  scrambleSteps: number;
  difficulty: LevelConfig['difficulty'];
} {
  // Difficulty ramps fast, but early levels keep two empty tubes so a
  // single wrong pour cannot dead-end the board while players are learning.
  // From level 5 there is one empty tube, so every pour has to be planned,
  // and the colour count climbs quickly (5 colours by level 5, 8 by 13).
  if (level <= 1) {
    return { colorCount: 2, emptyTubes: 1, scrambleSteps: 6, difficulty: 'easy' };
  }
  if (level <= 2) {
    return { colorCount: 3, emptyTubes: 2, scrambleSteps: 18, difficulty: 'easy' };
  }
  if (level <= 4) {
    return { colorCount: 4, emptyTubes: 2, scrambleSteps: 34, difficulty: 'medium' };
  }
  // Whole-range balance audit 2026-12-30: the old ramp jumped a colour
  // every ~3 levels early on (8 colours by level 8 Super Hard, par 21,
  // then level 9 Normal dropped to par 13 — a spike then a cliff).
  // Ramp now adds a colour every ~5-10 levels so Normal feels
  // medium-easy, Hard hard-but-fair and Super Hard the peak of each
  // 4-level cycle without sudden spikes. Level 29+ unchanged.
  if (level <= 8) {
    return { colorCount: 5, emptyTubes: 1, scrambleSteps: 42, difficulty: 'medium' };
  }
  if (level <= 12) {
    return { colorCount: 6, emptyTubes: 1, scrambleSteps: 54, difficulty: 'hard' };
  }
  if (level <= 18) {
    return { colorCount: 7, emptyTubes: 1, scrambleSteps: 66, difficulty: 'hard' };
  }
  if (level <= 28) {
    return { colorCount: 8, emptyTubes: 1, scrambleSteps: 78, difficulty: 'expert' };
  }
  // Late-game re-tuned 2026-12-30 to a middle ground: Level 35 at
  // 11 colours / 1 empty was a bit too hard, then 10 colours / 2 empty
  // was a bit too easy. Now 10 colours / 1 empty (colour ramp stays one
  // step lower, but the single spare tube is back).
  if (level <= 40) {
    return { colorCount: 9, emptyTubes: 1, scrambleSteps: 80, difficulty: 'expert' };
  }
  if (level <= 55) {
    // Bigger boards: 10 colours = 11 tubes in three rows.
    return { colorCount: 10, emptyTubes: 1, scrambleSteps: 110, difficulty: 'expert' };
  }
  // Endgame boards: 11 colours = 12 tubes (13 in Relax with 2 spares);
  // Hard/Super Hard/Challenge bonuses can still reach the 12-colour cap.
  return {
    colorCount: 11,
    emptyTubes: 1,
    scrambleSteps: 125 + Math.min(30, level - 55),
    difficulty: 'expert',
  };
}

/**
 * Difficulty cycle (user-requested pattern, repeats every 4 levels):
 *   Normal, Normal, Hard, Super Hard, Normal, Normal, Hard, Super Hard...
 * i.e. levels 1-2 Normal, 3 Hard, 4 Super Hard, 5-6 Normal, 7 Hard,
 * 8 Super Hard, 9-10 Normal, 11 Hard, 12 Super Hard, and so on.
 * Absolute difficulty still scales with level number (colour ramp in
 * getLevelParams), so an early Hard is easier than a late Normal.
 * Hard: +1 colour, 1 empty tube, more scramble.
 * Super Hard: +2 colours, 1 empty tube, maximum scramble.
 * (Relax mode still grants its 2 spare tubes; Challenge stacks its own +1.)
 */
export function getDifficultyTier(level: number): DifficultyTier {
  const pos = (Math.max(1, Math.floor(level)) - 1) % 4;
  return pos === 2 ? 'hard' : pos === 3 ? 'super-hard' : 'normal';
}

export const TIER_LABEL: Record<DifficultyTier, string> = {
  normal: 'NORMAL',
  hard: 'HARD',
  'super-hard': 'SUPER HARD',
};

/** Win coin multiplier per tier: Hard +50%, Super Hard double. */
export function tierCoinMultiplier(tier: DifficultyTier): number {
  return tier === 'super-hard' ? 2 : tier === 'hard' ? 1.5 : 1;
}

/**
 * Generates a guaranteed-solvable board using mathematically reversible pours.
 *
 * If we move `k` units of color `C` from tube `Y` -> tube `X` such that:
 *   - After removing `k`, `Y` is either empty OR still exposes color `C` on top
 *   - `X` has room for `k` units
 * Then the forward pour `X -> Y` is ALWAYS legal and reverses it.
 */
function scrambleByReversePours(
  colorIds: ColorId[],
  emptyTubes: number,
  steps: number,
  rng: () => number
): Tube[] {
  const tubes: Tube[] = colorIds.map((c) => Array(TUBE_CAPACITY).fill(c));
  for (let i = 0; i < emptyTubes; i++) {
    tubes.push([]);
  }

  let lastFrom = -1;
  let lastTo = -1;

  for (let step = 0; step < steps * 2; step++) {
    const candidates: Array<{ from: number; to: number; k: number; weight: number }> = [];

    for (let from = 0; from < tubes.length; from++) {
      const source = tubes[from];
      if (source.length === 0) continue;

      const topColor = getTopColor(source)!;
      const runLen = getTopRunLength(source);

      for (let to = 0; to < tubes.length; to++) {
        if (from === to) continue;
        // Avoid immediately undoing the previous reverse move
        if (from === lastTo && to === lastFrom) continue;

        const target = tubes[to];
        const freeSpace = TUBE_CAPACITY - target.length;
        if (freeSpace <= 0) continue;

        const maxK = Math.min(runLen, freeSpace);
        for (let k = 1; k <= maxK; k++) {
          const leavesSameOrEmpty = k === source.length || k < runLen;
          if (!leavesSameOrEmpty) continue;

          // Strongly prefer spreading color onto different colors to create rich mixes
          const targetTop = getTopColor(target);
          if (targetTop === topColor) continue;

          let weight = 1;
          if (target.length > 0 && targetTop !== topColor) weight += 4;
          if (k === 1 || k === 2) weight += 2;
          if (isTubeComplete(source)) weight += 3;

          candidates.push({ from, to, k, weight });
        }
      }
    }

    if (candidates.length === 0) break;

    const totalWeight = candidates.reduce((sum, c) => sum + c.weight, 0);
    let pick = rng() * totalWeight;
    let chosen = candidates[candidates.length - 1];
    for (const c of candidates) {
      pick -= c.weight;
      if (pick <= 0) {
        chosen = c;
        break;
      }
    }

    const color = tubes[chosen.from][tubes[chosen.from].length - 1];
    for (let i = 0; i < chosen.k; i++) {
      tubes[chosen.from].pop();
      tubes[chosen.to].push(color);
    }

    lastFrom = chosen.from;
    lastTo = chosen.to;

    // Stop once we've done enough steps AND no full completed tube remains
    const completedRemaining = tubes.filter(isTubeComplete).length;
    if (step >= steps && completedRemaining === 0) {
      break;
    }
  }

  // Ensure empty tubes sit nicely at the end after shuffling non-empty tubes
  const filled = shuffleArray(
    tubes.filter((t) => t.length > 0),
    rng
  );
  const empties = tubes.filter((t) => t.length === 0);
  // If reverse pours left partial tubes everywhere (all tubes filled), compact a pair back cleanly?
  // Wait: filled count <= colorCount + emptyTubes always, and emptyTubes >= 1 always.
  // If somehow fewer than emptyTubes are empty, we still have a valid solvable board with the exact same total slots!
  return [...filled, ...empties];
}

function getHandcraftedLevel(level: number): LevelConfig | null {
  if (level === 1) {
    // Super satisfying instant-onboarding intro level (3 pours to win)
    return {
      level: 1,
      tubes: [
        ['coral', 'sky', 'coral', 'sky'],
        ['sky', 'coral', 'sky', 'coral'],
        [],
      ],
      colorCount: 2,
      emptyTubes: 1,
      parMoves: 4,
      difficulty: 'easy',
      tier: 'normal',
    };
  }
  if (level === 2) {
    return {
      level: 2,
      tubes: [
        ['emerald', 'amber', 'sky', 'emerald'],
        ['sky', 'emerald', 'amber', 'sky'],
        ['amber', 'sky', 'emerald', 'amber'],
        [],
        [],
      ],
      colorCount: 3,
      emptyTubes: 2,
      parMoves: 10,
      difficulty: 'easy',
      tier: 'normal',
    };
  }
  return null;
}

/** Special levels: every 5th level from level 10 hides the colours below
 * the top run of each tube (shown as "?") until they are exposed. The
 * underlying board is generated exactly like a normal level, so it stays
 * guaranteed solvable — only the information shown to the player changes. */
export function getSpecialKind(level: number): SpecialKind | undefined {
  if (level >= 10 && level % 5 === 0) return 'hidden';
  // Vine bottle: every 7th level from level 14 (hidden levels take priority).
  if (level >= 14 && level % 7 === 0) return 'vine';
  return undefined;
}

/** Picks the vine-locked tube: a full, mixed tube (never an empty/spare tube,
 * so the player always has room to manoeuvre before it unlocks). */
export function pickVineTubeIndex(tubes: Tube[]): number {
  let best = -1;
  let bestDistinct = 1;
  for (let i = 0; i < tubes.length; i++) {
    if (tubes[i].length !== TUBE_CAPACITY) continue;
    const distinct = new Set(tubes[i]).size;
    if (distinct > bestDistinct) {
      bestDistinct = distinct;
      best = i;
    }
  }
  return best;
}

/** True when a solver path completes some tube before ever touching the
 * vine-locked tube — i.e. the player can always unlock it. */
function pathUnlocksVine(
  tubes: Tube[],
  path: Array<{ from: number; to: number }>,
  vineIndex: number
): boolean {
  let board = cloneTubes(tubes);
  for (const move of path) {
    if (move.from === vineIndex || move.to === vineIndex) return false;
    const next = board.map((t) => [...t]);
    const color = next[move.from][next[move.from].length - 1];
    let run = 0;
    for (let i = next[move.from].length - 1; i >= 0 && next[move.from][i] === color; i--) run++;
    const count = Math.min(run, TUBE_CAPACITY - next[move.to].length);
    for (let i = 0; i < count; i++) next[move.to].push(next[move.from].pop()!);
    board = next;
    if (board.some((t, i) => i !== vineIndex && isTubeComplete(t))) return true;
  }
  return false;
}

export function generateLevel(
  level: number,
  mode: GameMode = 'classic',
  seedSalt = 0,
  applyTier = true
): LevelConfig {
  const safeLevel = Math.max(1, Math.floor(level));
  const handcrafted = getHandcraftedLevel(safeLevel);
  if (handcrafted) {
    return {
      ...handcrafted,
      tubes: cloneTubes(handcrafted.tubes),
    };
  }

  const base = getLevelParams(safeLevel);
  const tier: DifficultyTier = applyTier ? getDifficultyTier(safeLevel) : 'normal';
  const tierColors = tier === 'super-hard' ? 2 : tier === 'hard' ? 1 : 0;
  // Scramble halfway back toward the original (Hard 1.25 / Super 1.5,
  // softened to 1.15 / 1.35, now 1.20 / 1.42).
  const tierScramble = tier === 'super-hard' ? 1.42 : tier === 'hard' ? 1.2 : 1;
  // Game modes: Challenge adds a colour and removes the spare tube;
  // Relax keeps two empty tubes at every level for a calm game.
  const colorCount = Math.min(
    12,
    base.colorCount + tierColors + (mode === 'challenge' ? 1 : 0)
  );
  // Middle-ground tuning: Hard keeps a single spare tube at every level
  // (the brief 29+ second spare made late Hard levels too easy).
  const emptyTubes =
    mode === 'relax'
      ? 2
      : tier !== 'normal' || mode === 'challenge'
        ? 1
        : base.emptyTubes;
  const scrambleSteps = Math.round(
    base.scrambleSteps *
      tierScramble *
      (mode === 'challenge' ? 1.3 : mode === 'relax' ? 0.8 : 1)
  );
  const difficulty =
    tier === 'super-hard' ? 'expert' : tier === 'hard' && base.difficulty === 'easy' ? 'medium' : base.difficulty;

  // Generate several candidate boards and keep the hardest one: the board
  // whose shortest solution (from the hint solver) is longest. Boards that
  // collapse in a handful of pours are rejected, so levels stay challenging
  // even though every board is guaranteed solvable by construction.
  const special = getSpecialKind(safeLevel);
  // Balance rule (every level): estimate actual difficulty from the
  // solver's shortest solution and pick the board CLOSEST to a target
  // for that tier, instead of the hardest board found. Normal targets
  // a medium-easy solve, Hard a bit longer, Super Hard the longest;
  // specials and Challenge add a little, Relax (2 spares) less.
  const targetSolutionLength = Math.max(
    6,
    Math.round(
      colorCount * 2.1 +
        (tier === 'super-hard' ? 4 : tier === 'hard' ? 2 : 0) +
        (special ? 1 : 0) +
        (mode === 'challenge' ? 1 : mode === 'relax' ? -2 : 0)
    )
  );
  // Cap solver effort on the biggest boards so generation stays snappy;
  // boards are solvable by construction regardless of solver success.
  const maxAttempts = colorCount >= 11 ? 14 : 40;
  const solverNodes = colorCount >= 11 ? 9000 : 20000;
  let tubes: Tube[] = [];
  let bestSolutionLength = -1;
  let vineTubeIndex: number | undefined;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const modeSeed =
      mode === 'challenge' ? 424243 : mode === 'relax' ? 987654 : mode === 'balls' ? 555001 : 1337;
    const rng = createSeededRng(safeLevel * 7919 + attempt * 104729 + modeSeed + seedSalt);
    const chosenColors = shuffleArray(COLOR_ORDER, rng).slice(0, colorCount);
    const candidate = scrambleByReversePours(
      chosenColors,
      emptyTubes,
      scrambleSteps,
      rng
    );

    if (isSolved(candidate) || candidate.some(isTubeComplete)) {
      continue;
    }

    const solution = findSolutionPath(candidate, solverNodes);
    const solutionLength = solution ? solution.length : 0;

    // Vine levels: only accept a board where the solver completes a tube
    // before touching the locked bottle, so unlocking is always possible.
    let candidateVine: number | undefined;
    if (special === 'vine') {
      const idx = pickVineTubeIndex(candidate);
      const hasSpare = candidate.some((t, i) => i !== idx && t.length === 0);
      if (idx < 0 || !hasSpare || !solution || !pathUnlocksVine(candidate, solution, idx)) {
        continue;
      }
      candidateVine = idx;
    }

    // Every level: keep the board closest to the tier target length.
    // Solver failures (length 0) only win if nothing else was found.
    const better =
      solutionLength > 0 &&
      (bestSolutionLength <= 0 ||
        Math.abs(solutionLength - targetSolutionLength) <
          Math.abs(bestSolutionLength - targetSolutionLength));
    if (better || tubes.length === 0) {
      bestSolutionLength = solutionLength;
      tubes = candidate;
      vineTubeIndex = candidateVine;
    }
    if (bestSolutionLength === targetSolutionLength) {
      break;
    }
  }

  if (tubes.length === 0) {
    // Extremely defensive fallback (e.g. vine acceptance never met):
    // one plain scrambled board, still solvable by construction.
    const rng = createSeededRng(safeLevel * 7919 + 999331 + seedSalt);
    const chosenColors = shuffleArray(COLOR_ORDER, rng).slice(0, colorCount);
    tubes = scrambleByReversePours(chosenColors, emptyTubes, scrambleSteps, rng);
    if (special === 'vine') {
      const idx = pickVineTubeIndex(tubes);
      vineTubeIndex = idx >= 0 ? idx : undefined;
    }
  }

  // Par is based on the real shortest solution of the chosen board.
  const parMoves =
    bestSolutionLength > 0
      ? Math.max(bestSolutionLength, colorCount * 2)
      : Math.round(colorCount * 3.4);

  return {
    level: safeLevel,
    tubes,
    colorCount,
    emptyTubes,
    parMoves,
    difficulty,
    tier,
    special,
    vineTubeIndex: special === 'vine' ? vineTubeIndex : undefined,
  };
}

/** Daily Challenge: one date-seeded board per day, same for every player.
 * Uses a fixed mid-game difficulty (level 12 params) with the date as seed,
 * so it never interferes with normal level progression. */
export function generateDailyLevel(dateKey: string): LevelConfig {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (Math.imul(hash, 31) + dateKey.charCodeAt(i)) >>> 0;
  }
  const cfg = generateLevel(12, 'classic', hash, false);
  return {
    ...cfg,
    special: undefined,
    vineTubeIndex: undefined,
    isDaily: true,
    dailyDate: dateKey,
  };
}
