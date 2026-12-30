import assert from 'node:assert/strict';
import test from 'node:test';
import { checkBoardStuck, findSolutionPath, getBestHintMove } from '../src/engine/hintSolver';
import { generateLevel } from '../src/engine/levelGenerator';
import {
  applyPour,
  calculateStars,
  canonicalStateKey,
  canPour,
  isSolved,
  isTubeComplete,
  TUBE_CAPACITY,
  undoMove,
} from '../src/engine/puzzleEngine';

test('puzzleEngine validates legal pours and rejects illegal pours', () => {
  const tubes = [
    ['coral', 'coral', 'sky'],
    ['sky', 'sky'],
    ['emerald', 'emerald', 'emerald', 'emerald'],
    [],
  ] as any;

  assert.equal(canPour(tubes, 0, 1), true);
  assert.equal(canPour(tubes, 1, 0), true);
  assert.equal(canPour(tubes, 0, 2), false); // full target
  assert.equal(canPour(tubes, 0, 3), true); // empty target
  assert.equal(canPour(tubes, 3, 0), false); // empty source
  assert.equal(canPour(tubes, 0, 0), false); // same tube
});

test('applyPour transfers contiguous top run and undoMove restores state exactly', () => {
  const initial = [
    ['coral', 'sky', 'sky'],
    ['coral', 'sky'],
    [],
  ] as any;

  const res = applyPour(initial, 0, 1);
  if (!res) assert.fail('Expected applyPour to succeed');
  assert.equal(res.move.count, 2);
  assert.equal(res.move.color, 'sky');
  assert.deepEqual(res.nextTubes[0], ['coral']);
  assert.deepEqual(res.nextTubes[1], ['coral', 'sky', 'sky', 'sky']);

  const reverted = undoMove(res.nextTubes, res.move);
  assert.deepEqual(reverted, initial);
});

test('isTubeComplete and isSolved work accurately', () => {
  const solved = [
    ['coral', 'coral', 'coral', 'coral'],
    ['sky', 'sky', 'sky', 'sky'],
    [],
  ] as any;
  assert.equal(isTubeComplete(solved[0]), true);
  assert.equal(isSolved(solved), true);

  const unsolved = [
    ['coral', 'coral', 'coral'],
    ['sky', 'sky', 'sky', 'coral'],
    [],
  ] as any;
  assert.equal(isSolved(unsolved), false);
});

test('Level 1 handcrafted board is solvable with the hint solver', () => {
  const lvl1 = generateLevel(1);
  const path = findSolutionPath(lvl1.tubes);
  // Note: Level 1 alternating coral/sky with 1 empty tube actually needs a check!
  assert.ok(path && path.length > 0, `Level 1 should be solvable, got: ${JSON.stringify(lvl1.tubes)}`);

  let board = lvl1.tubes;
  for (const step of path!) {
    const out = applyPour(board, step.from, step.to);
    assert.ok(out, `Expected valid pour ${step.from}->${step.to}`);
    board = out.nextTubes;
  }
  assert.equal(isSolved(board), true);
});

test('Generated levels 1..30 preserve exact color counts and have no impossible states', () => {
  for (let level = 1; level <= 30; level++) {
    const config = generateLevel(level);
    assert.equal(isSolved(config.tubes), false, `Level ${level} should not start solved`);

    // Every color must appear exactly TUBE_CAPACITY times
    const counts = new Map<string, number>();
    for (const tube of config.tubes) {
      assert.ok(tube.length <= TUBE_CAPACITY, `Level ${level} tube overflow`);
      for (const color of tube) {
        counts.set(color, (counts.get(color) ?? 0) + 1);
      }
    }
    assert.equal(counts.size, config.colorCount, `Level ${level} color count mismatch`);
    for (const [color, count] of counts.entries()) {
      assert.equal(count, TUBE_CAPACITY, `Level ${level} color ${color} count was ${count}`);
    }

    // Hint must return a legal move
    const hint = getBestHintMove(config.tubes);
    assert.ok(hint, `Level ${level} should have a hint move`);
    assert.equal(canPour(config.tubes, hint!.from, hint!.to), true);
  }
});

test('Generated levels 2..12 are solvable by hintSolver', () => {
  for (let level = 2; level <= 12; level++) {
    const config = generateLevel(level);
    const solution = findSolutionPath(config.tubes, 40000);
    assert.ok(solution && solution.length > 0, `Level ${level} solver returned no path`);

    let board = config.tubes;
    for (const move of solution!) {
      const next = applyPour(board, move.from, move.to);
      assert.ok(next);
      board = next.nextTubes;
    }
    assert.equal(isSolved(board), true, `Level ${level} solution did not solve board`);
  }
});

test('calculateStars assigns 1..3 stars fairly', () => {
  assert.equal(calculateStars(8, 10), 3);
  assert.equal(calculateStars(10, 10), 3);
  assert.equal(calculateStars(13, 10), 2);
  assert.equal(calculateStars(30, 10), 1);
});

import { generateDailyLevel, getSpecialKind } from '../src/engine/levelGenerator';
import { ACHIEVEMENTS, findNewAchievements } from '../src/constants/achievements';
import { DEFAULT_PERSISTED_STATE } from '../src/services/storage';

test('special hidden levels appear every 5th level from level 10', () => {
  assert.equal(getSpecialKind(9), undefined);
  assert.equal(getSpecialKind(10), 'hidden');
  assert.equal(getSpecialKind(11), undefined);
  assert.equal(getSpecialKind(15), 'hidden');
  assert.equal(generateLevel(10).special, 'hidden');
  assert.equal(generateLevel(12).special, undefined);
});

test('hidden special levels remain solvable by hintSolver', () => {
  for (const level of [10, 15, 20]) {
    const config = generateLevel(level);
    const solution = findSolutionPath(config.tubes, 60000);
    assert.ok(solution && solution.length > 0, `Level ${level} solver returned no path`);
    let board = config.tubes;
    for (const move of solution!) {
      const next = applyPour(board, move.from, move.to);
      assert.ok(next);
      board = next.nextTubes;
    }
    assert.equal(isSolved(board), true, `Level ${level} solution did not solve board`);
  }
});

test('daily challenge is deterministic per date and solvable', () => {
  const a = generateDailyLevel('2026-12-30');
  const b = generateDailyLevel('2026-12-30');
  const c = generateDailyLevel('2026-12-31');
  assert.deepEqual(a.tubes, b.tubes);
  assert.notDeepEqual(a.tubes, c.tubes);
  assert.equal(a.isDaily, true);
  assert.equal(a.dailyDate, '2026-12-30');
  const solution = findSolutionPath(a.tubes, 60000);
  assert.ok(solution && solution.length > 0, 'Daily board should be solvable');
});

test('achievements unlock from persisted stats', () => {
  const fresh = { ...DEFAULT_PERSISTED_STATE };
  assert.equal(findNewAchievements(fresh).length, 0);
  const progressed = {
    ...DEFAULT_PERSISTED_STATE,
    totalLevelsWon: 10,
    challengeWins: 1,
    dailyCompletedDates: ['2026-12-30'],
  };
  const ids = findNewAchievements(progressed).map((a) => a.id);
  assert.ok(ids.includes('first-win'));
  assert.ok(ids.includes('levels-10'));
  assert.ok(ids.includes('challenge-win'));
  assert.ok(ids.includes('daily-complete'));
  assert.equal(ACHIEVEMENTS.length, 9);
});

import { pickVineTubeIndex } from '../src/engine/levelGenerator';
import { countCompletedTubes } from '../src/engine/puzzleEngine';

test('vine levels appear every 7th level from 14, hidden takes priority', () => {
  assert.equal(getSpecialKind(13), undefined);
  assert.equal(getSpecialKind(14), 'vine');
  assert.equal(getSpecialKind(21), 'vine');
  assert.equal(getSpecialKind(28), 'vine');
  assert.equal(getSpecialKind(35), 'hidden'); // multiple of 5 and 7
  assert.equal(getSpecialKind(42), 'vine');
});

test('vine bottle is a full mixed tube and unlockable before it is touched', () => {
  for (const level of [14, 21, 28]) {
    const config = generateLevel(level);
    assert.equal(config.special, 'vine', `Level ${level} should be vine`);
    const vineIdx = config.vineTubeIndex;
    assert.ok(vineIdx !== undefined && vineIdx >= 0, `Level ${level} needs a vine tube`);
    const vineTube = config.tubes[vineIdx!];
    assert.equal(vineTube.length, TUBE_CAPACITY, 'vine tube must be full');
    assert.ok(new Set(vineTube).size > 1, 'vine tube must be mixed');
    assert.equal(pickVineTubeIndex(config.tubes) >= 0, true);
    // Normal empty spare tube still available while locked.
    assert.ok(config.tubes.some((t, i) => i !== vineIdx && t.length === 0));
    // Solver path completes a tube before touching the vine bottle,
    // and the whole board is solvable.
    const solution = findSolutionPath(config.tubes, 60000);
    assert.ok(solution && solution.length > 0, `Level ${level} solver returned no path`);
    let board = config.tubes;
    let unlockedAt = -1;
    for (let i = 0; i < solution!.length; i++) {
      const move = solution![i];
      if (unlockedAt < 0) {
        assert.notEqual(move.from, vineIdx, `Level ${level} touches vine before unlock`);
        assert.notEqual(move.to, vineIdx, `Level ${level} pours into vine before unlock`);
      }
      const next = applyPour(board, move.from, move.to);
      assert.ok(next);
      board = next.nextTubes;
      if (unlockedAt < 0 && countCompletedTubes(board) >= 1) unlockedAt = i;
    }
    assert.ok(unlockedAt >= 0, `Level ${level} never completes a tube`);
    assert.equal(isSolved(board), true, `Level ${level} solution did not solve board`);
  }
});

test('big endgame boards scale up and stay valid (softened late-game ramp)', () => {
  const lvl56 = generateLevel(56);
  assert.equal(lvl56.colorCount, 12);
  assert.equal(lvl56.tubes.length, 13);
  const lvl60relax = generateLevel(61, 'relax');
  assert.equal(lvl60relax.colorCount, 11);
  assert.equal(lvl60relax.tubes.length, 13);
  const lvl45 = generateLevel(45);
  assert.equal(lvl45.colorCount, 10);
  assert.equal(lvl45.tubes.length, 11);
  // Level 35 (Hard + Hidden) middle-ground tuning: 9 base + 1 tier =
  // 10 colours (was 11, too hard) with 1 empty tube (2 was too easy).
  const lvl35 = generateLevel(35);
  assert.equal(lvl35.tier, 'hard');
  assert.equal(lvl35.colorCount, 10);
  assert.equal(lvl35.emptyTubes, 1);
  for (const config of [lvl56, lvl60relax, lvl45]) {
    assert.equal(isSolved(config.tubes), false);
    const counts = new Map<string, number>();
    for (const tube of config.tubes) {
      assert.ok(tube.length <= TUBE_CAPACITY);
      for (const color of tube) counts.set(color, (counts.get(color) ?? 0) + 1);
    }
    assert.equal(counts.size, config.colorCount);
    for (const count of counts.values()) assert.equal(count, TUBE_CAPACITY);
    const hint = getBestHintMove(config.tubes);
    assert.ok(hint && canPour(config.tubes, hint.from, hint.to));
  }
});

test('balls mode generates a normal solvable board', () => {
  const config = generateLevel(8, 'balls');
  // Level 8 is Super Hard in the cycle: 5 base + 2 tier colours.
  assert.equal(config.colorCount, 7);
  const solution = findSolutionPath(config.tubes, 60000);
  assert.ok(solution && solution.length > 0);
  let board = config.tubes;
  for (const move of solution!) {
    const next = applyPour(board, move.from, move.to);
    assert.ok(next);
    board = next.nextTubes;
  }
  assert.equal(isSolved(board), true);
});

import { getDifficultyTier, tierCoinMultiplier } from '../src/engine/levelGenerator';
import {
  addLives,
  applyLivesRegen,
  formatCountdown,
  LIFE_REGEN_MS,
  MAX_LIVES,
  msUntilNextLife,
  spendLife,
} from '../src/services/lives';

test('difficulty cycle repeats Normal, Normal, Hard, Super Hard', () => {
  const tiers = Array.from({ length: 12 }, (_, i) => getDifficultyTier(i + 1));
  assert.deepEqual(tiers, [
    'normal', 'normal', 'hard', 'super-hard',
    'normal', 'normal', 'hard', 'super-hard',
    'normal', 'normal', 'hard', 'super-hard',
  ]);
  assert.equal(generateLevel(3).tier, 'hard');
  assert.equal(generateLevel(4).tier, 'super-hard');
  assert.equal(generateLevel(5).tier, 'normal');
  // Hard adds a colour + 1 empty tube; Super Hard adds two colours.
  assert.equal(generateLevel(3).colorCount, 5); // base 4 + 1
  assert.equal(generateLevel(3).emptyTubes, 1);
  assert.equal(generateLevel(4).colorCount, 6); // base 4 + 2
  assert.equal(generateLevel(4).emptyTubes, 1);
  assert.equal(generateLevel(5).colorCount, 5);
  assert.equal(tierCoinMultiplier('normal'), 1);
  assert.equal(tierCoinMultiplier('hard'), 1.5);
  assert.equal(tierCoinMultiplier('super-hard'), 2);
  // Daily Challenge stays Normal tier regardless of date.
  assert.equal(generateDailyLevel('2026-12-30').tier, 'normal');
});

test('whole-range balance: smooth curve, no spikes or trivial levels', () => {
  // Sampled Classic levels: colours grow gradually, par stays in a
  // fair band, and each cycle peaks at Hard/Super Hard.
  const sample: Array<[number, number, number]> = [
    // level, colours, empty tubes
    [1, 2, 1], [5, 5, 1], [10, 6, 1], [15, 8, 1], [20, 10, 1],
    [25, 8, 1], [30, 9, 1], [35, 10, 1], [40, 11, 1], [50, 10, 1],
    [60, 12, 1], [80, 12, 1],
  ];
  for (const [level, colours, empty] of sample) {
    const c = generateLevel(level);
    assert.equal(c.colorCount, colours, `Level ${level} colours`);
    assert.equal(c.emptyTubes, empty, `Level ${level} empty`);
    assert.ok(c.parMoves >= 4 && c.parMoves <= 28, `Level ${level} par ${c.parMoves}`);
  }
  // No sudden par spike between neighbouring levels in 5..40.
  let prev = generateLevel(5).parMoves;
  for (let level = 6; level <= 40; level++) {
    const par = generateLevel(level).parMoves;
    assert.ok(Math.abs(par - prev) <= 6, `Par spike at level ${level}: ${prev} -> ${par}`);
    prev = par;
  }
});

test('hard and super-hard levels remain solvable by hintSolver', () => {
  for (const level of [3, 4, 7, 8, 11, 12, 19, 20]) {
    const config = generateLevel(level);
    assert.ok(config.tier === 'hard' || config.tier === 'super-hard');
    const solution = findSolutionPath(config.tubes, 80000);
    assert.ok(solution && solution.length > 0, `Level ${level} (${config.tier}) unsolved`);
    let board = config.tubes;
    for (const move of solution!) {
      const next = applyPour(board, move.from, move.to);
      assert.ok(next);
      board = next.nextTubes;
    }
    assert.equal(isSolved(board), true, `Level ${level} solution did not solve board`);
  }
});

test('lives regen, spend, refill and clock safety', () => {
  const t0 = 1_700_000_000_000;
  // Spend from full starts the regen clock.
  let s = spendLife({ lives: 5, livesUpdatedAt: null }, t0);
  assert.deepEqual(s, { lives: 4, livesUpdatedAt: t0 });
  // No regen before 30 minutes; exactly 1 after.
  assert.equal(applyLivesRegen(s, t0 + LIFE_REGEN_MS - 1).lives, 4);
  s = applyLivesRegen(s, t0 + LIFE_REGEN_MS);
  assert.deepEqual(s, { lives: 5, livesUpdatedAt: null });
  // Long absence refills to cap, never above.
  assert.equal(applyLivesRegen({ lives: 0, livesUpdatedAt: t0 }, t0 + 100 * LIFE_REGEN_MS).lives, MAX_LIVES);
  // Partial progress carries over (remainder kept).
  const partial = applyLivesRegen({ lives: 2, livesUpdatedAt: t0 }, t0 + LIFE_REGEN_MS + 60000);
  assert.equal(partial.lives, 3);
  assert.equal(msUntilNextLife(partial, t0 + LIFE_REGEN_MS + 60000), LIFE_REGEN_MS - 60000);
  // Backwards clock grants/removes nothing.
  assert.equal(applyLivesRegen({ lives: 3, livesUpdatedAt: t0 }, t0 - 999999).lives, 3);
  // Spend at 0 stays 0; add caps at 5.
  assert.equal(spendLife({ lives: 0, livesUpdatedAt: t0 }, t0).lives, 0);
  assert.equal(addLives({ lives: 4, livesUpdatedAt: t0 }, 5, t0).lives, 5);
  assert.equal(addLives({ lives: 0, livesUpdatedAt: t0 }, 1, t0).lives, 1);
  assert.equal(formatCountdown(29 * 60000 + 5000), '29:05');
  assert.equal(formatCountdown(0), '0:00');
});

import {
  applyLevelWin,
  createDefaultModeProgressMap,
  getModeProgress,
  normalizeModeProgressMap,
  withModeProgress,
} from '../src/services/progress';
import type { PersistedState } from '../src/engine/types';

test('per-mode progression: legacy save migrates to Classic only', () => {
  const migrated = normalizeModeProgressMap(undefined, {
    currentLevel: 6,
    highestUnlocked: 6,
    levelStars: { 1: 3, 2: 2, 3: 3, 4: 1, 5: 2 },
  });
  assert.equal(migrated.classic.currentLevel, 6);
  assert.equal(migrated.classic.highestUnlocked, 6);
  assert.equal(migrated.classic.levelStars[3], 3);
  for (const mode of ['challenge', 'relax', 'balls'] as const) {
    assert.equal(migrated[mode].currentLevel, 1);
    assert.equal(migrated[mode].highestUnlocked, 1);
    assert.deepEqual(migrated[mode].levelStars, {});
  }
});

test('winning frontier unlocks next level; replay does not fake advance', () => {
  const start = { currentLevel: 3, highestUnlocked: 3, levelStars: { 1: 3, 2: 2 } };
  const win = applyLevelWin(start, 3, 2);
  assert.equal(win.newlyUnlocked, true);
  assert.equal(win.frontierLevel, 4);
  assert.equal(win.progress.currentLevel, 4);
  assert.equal(win.progress.highestUnlocked, 4);
  assert.equal(win.progress.levelStars[3], 2);

  // Replaying level 1 afterwards: stars improve, frontier stays at 4.
  const replay = applyLevelWin(win.progress, 1, 3);
  assert.equal(replay.newlyUnlocked, false);
  assert.equal(replay.frontierLevel, 4);
  assert.equal(replay.progress.currentLevel, 4);
  assert.equal(replay.progress.levelStars[1], 3);
});

test('modes progress independently and legacy fields mirror Classic', () => {
  const base = {
    currentLevel: 1,
    highestUnlocked: 1,
    levelStars: {},
    modeProgress: createDefaultModeProgressMap(),
  } as unknown as PersistedState;

  const classicWin = applyLevelWin(getModeProgress(base, 'classic'), 1, 3);
  let state = withModeProgress(base, 'classic', classicWin.progress);
  assert.equal(getModeProgress(state, 'classic').currentLevel, 2);
  assert.equal(getModeProgress(state, 'challenge').currentLevel, 1);
  assert.equal(state.currentLevel, 2); // legacy mirrors Classic

  const challengeWin = applyLevelWin(getModeProgress(state, 'challenge'), 1, 1);
  state = withModeProgress(state, 'challenge', challengeWin.progress);
  assert.equal(getModeProgress(state, 'challenge').currentLevel, 2);
  assert.equal(getModeProgress(state, 'classic').currentLevel, 2);
  assert.equal(getModeProgress(state, 'classic').levelStars[1], 3);
  assert.equal(getModeProgress(state, 'challenge').levelStars[1], 1);
  assert.equal(getModeProgress(state, 'relax').currentLevel, 1);
  assert.equal(getModeProgress(state, 'balls').currentLevel, 1);
  assert.equal(state.currentLevel, 2);
});

import {
  hiddenPeekIndices,
  hiddenPeekSeed,
  hiddenVisibleIndices,
  isLayerHiddenInHiddenMode,
  topRunStartIndex,
} from '../src/engine/hiddenVisibility';

test('hidden colours reveal top run plus 1-2 seeded random peek layers', () => {
  // Full mixed bottle, top run of 1: 3 hidden candidates, peek 1 or 2 of
  // them at random positions, at least one layer stays "?".
  const tube = ['coral', 'sky', 'emerald', 'amber'] as any;
  const counts = new Set<number>();
  const positions = new Set<number>();
  for (let bottle = 0; bottle < 40; bottle++) {
    const seed = hiddenPeekSeed(35, 'classic', bottle);
    const peek = hiddenPeekIndices(tube, seed);
    assert.ok(peek.length === 1 || peek.length === 2, `peek count ${peek.length}`);
    counts.add(peek.length);
    for (const idx of peek) {
      assert.ok(idx >= 0 && idx < 3, 'peek must be below the top run');
      positions.add(idx);
    }
    const visible = hiddenVisibleIndices(tube, seed);
    assert.ok(visible.has(3), 'top layer always visible');
    assert.equal(visible.size, 1 + peek.length);
    assert.ok(visible.size < tube.length, 'at least one layer stays hidden');
    // Deterministic: same seed + board always reveals the same layers
    // (re-render / restart / undo back to this board).
    assert.deepEqual(hiddenPeekIndices(tube, seed), peek);
    assert.deepEqual(
      [...hiddenVisibleIndices(tube, seed)].sort(),
      [...visible].sort()
    );
  }
  // Mix across the board: some bottles peek 1, some peek 2, and peek
  // positions vary (bottom, centre, just under the top).
  assert.deepEqual([...counts].sort(), [1, 2]);
  assert.deepEqual([...positions].sort(), [0, 1, 2]);

  // Different level/mode seeds give their own deterministic peeks.
  const seedA = hiddenPeekSeed(35, 'classic', 0);
  assert.notEqual(seedA, hiddenPeekSeed(35, 'challenge', 0));
  assert.notEqual(seedA, hiddenPeekSeed(40, 'classic', 0));
  assert.deepEqual(
    hiddenPeekIndices(tube, hiddenPeekSeed(35, 'balls', 3)),
    hiddenPeekIndices(tube, hiddenPeekSeed(35, 'balls', 3))
  );
});

test('hidden peek handles short, solid and empty bottles gracefully', () => {
  const seed = hiddenPeekSeed(10, 'classic', 0);
  assert.deepEqual(hiddenPeekIndices([] as any, seed), []);
  assert.deepEqual(hiddenPeekIndices(['coral'] as any, seed), []);
  // Two different layers: top + the one below are both visible.
  assert.deepEqual(hiddenPeekIndices(['coral', 'sky'] as any, seed), [0]);
  assert.equal(
    hiddenVisibleIndices(['coral', 'sky'] as any, seed).size,
    2
  );
  // Solid tube: nothing hidden, no peek needed.
  const solid = ['sky', 'sky', 'sky', 'sky'] as any;
  assert.equal(topRunStartIndex(solid), 0);
  assert.deepEqual(hiddenPeekIndices(solid, seed), []);
  assert.equal(hiddenVisibleIndices(solid, seed).size, 4);
  // Top run of 2 over 2 hidden layers: peek exactly 1, one stays "?".
  const topTwo = ['coral', 'emerald', 'amber', 'amber'] as any;
  for (let bottle = 0; bottle < 12; bottle++) {
    const s = hiddenPeekSeed(15, 'relax', bottle);
    const peek = hiddenPeekIndices(topTwo, s);
    assert.equal(peek.length, 1);
    assert.ok(peek[0] === 0 || peek[0] === 1);
    const visible = hiddenVisibleIndices(topTwo, s);
    assert.ok(visible.has(2) && visible.has(3), 'whole top run visible');
    assert.equal(visible.size, 3);
  }
});

test('hidden visibility derives from board state, so undo restores it', () => {
  const board = [
    ['coral', 'sky', 'emerald', 'amber'],
    ['amber', 'amber', 'sky'],
    [],
  ] as any;
  const seed = hiddenPeekSeed(35, 'classic', 0);
  const before = [...hiddenVisibleIndices(board[0], seed)].sort();
  const poured = applyPour(board, 0, 2);
  assert.ok(poured);
  // Newly exposed top is visible after the pour.
  const afterTube = poured!.nextTubes[0];
  assert.equal(
    isLayerHiddenInHiddenMode(afterTube, afterTube.length - 1, seed),
    false
  );
  const reverted = undoMove(poured!.nextTubes, poured!.move);
  assert.deepEqual(reverted, board);
  assert.deepEqual(
    [...hiddenVisibleIndices(reverted[0], seed)].sort(),
    before
  );
});


test('hint does not loop on partial pink pour (screenshot scenario)', () => {
  // FROM bottle: 2 pink on top; HERE bottle: pink top, only 1 space.
  // The old heuristic hint kept suggesting this partial pour back/forth.
  const board = [
    ['lime', 'cyan', 'rose', 'rose'],
    ['lime', 'violet', 'rose'],
    ['cyan', 'cyan', 'violet', 'violet'],
    ['rose', 'violet', 'lime', 'cyan'],
    ['lime'],
    [],
  ] as any;
  // The tempting partial pour 0 -> 1 (2 rose into 1 space) must not be
  // the hint when a better move exists.
  const firstHint = getBestHintMove(board);
  assert.ok(firstHint);
  assert.notDeepEqual(firstHint, { from: 0, to: 1 });
  let current = board;
  const stack: string[] = [canonicalStateKey(current)];
  const seen = new Set(stack);
  for (let step = 0; step < 40 && !isSolved(current); step++) {
    const hint = getBestHintMove(current, -1, {
      avoidStateKeys: stack.slice(0, -1),
    });
    assert.ok(hint, `hint should exist at step ${step}`);
    const out = applyPour(current, hint!.from, hint!.to);
    assert.ok(out);
    current = out!.nextTubes;
    const key = canonicalStateKey(current);
    assert.equal(seen.has(key), false, `hint looped back at step ${step}`);
    seen.add(key);
    stack.push(key);
  }
});

test('following hints solves generated levels without state repeats', () => {
  for (const level of [5, 10, 15, 20, 35, 40]) {
    const config = generateLevel(level);
    let board = config.tubes;
    const stack: string[] = [canonicalStateKey(board)];
    const seen = new Set(stack);
    let steps = 0;
    while (!isSolved(board) && steps < 80) {
      const hint = getBestHintMove(board, -1, {
        avoidStateKeys: stack.slice(0, -1),
      });
      assert.ok(hint, `level ${level}: hint missing at step ${steps}`);
      const out = applyPour(board, hint!.from, hint!.to);
      assert.ok(out);
      board = out!.nextTubes;
      const key = canonicalStateKey(board);
      assert.equal(seen.has(key), false, `level ${level}: hint repeated a state`);
      seen.add(key);
      stack.push(key);
      steps++;
    }
    assert.equal(isSolved(board), true, `level ${level}: hints did not solve`);
    assert.ok(steps <= config.parMoves + 2, `level ${level}: hint path too long`);
  }
});

test('dead-end detection: stuck, solvable, and hint explains by returning null', () => {
  // No useful moves: every tube full, tops all differ from neighbours.
  const dead = [
    ['coral', 'sky', 'coral', 'sky'],
    ['sky', 'coral', 'sky', 'coral'],
    ['emerald', 'amber', 'emerald', 'amber'],
    ['amber', 'emerald', 'amber', 'emerald'],
  ] as any;
  assert.equal(checkBoardStuck(dead), 'stuck');
  assert.equal(getBestHintMove(dead), null);

  // Legal moves exist but board is unsolvable (no empty tube, colours
  // can only shuffle between two tubes and never complete).
  const trap = [
    ['coral', 'coral', 'sky'],
    ['sky', 'sky', 'coral'],
    ['emerald', 'emerald', 'emerald', 'emerald'],
    ['amber', 'amber', 'amber'],
  ] as any;
  // amber has only 3 copies here by design of the trap; solver must not
  // claim solvable.
  assert.notEqual(checkBoardStuck(trap), 'solvable');

  const fresh = generateLevel(35);
  assert.equal(checkBoardStuck(fresh.tubes), 'solvable');
  assert.ok(getBestHintMove(fresh.tubes));
});
