import assert from 'node:assert/strict';
import test from 'node:test';
import { findSolutionPath, getBestHintMove } from '../src/engine/hintSolver';
import { generateLevel } from '../src/engine/levelGenerator';
import {
  applyPour,
  calculateStars,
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
