import {
  applyPour,
  canonicalStateKey,
  getTopColor,
  getTopRunLength,
  isMeaningfulPour,
  isSolved,
  isTubeComplete,
  isTubeUniform,
  TUBE_CAPACITY,
} from './puzzleEngine';
import type { Tube } from './types';

export interface HintMove {
  from: number;
  to: number;
}

function scoreMove(tubes: Tube[], from: number, to: number): number {
  const source = tubes[from];
  const target = tubes[to];
  const run = getTopRunLength(source);
  const space = TUBE_CAPACITY - target.length;
  const poured = Math.min(run, space);

  // Completing a tube is always great
  if (target.length > 0 && isTubeUniform(target) && target.length + poured === TUBE_CAPACITY) {
    return 100;
  }
  // Emptying a tube (leaving room) is strong
  if (run === source.length && poured === run && target.length > 0) {
    return 80;
  }
  // Merging into a uniform non-empty tube is strong
  if (target.length > 0 && isTubeUniform(target)) {
    return 65 + poured * 5;
  }
  // Matching top color on mixed tube
  if (target.length > 0 && getTopColor(target) === getTopColor(source)) {
    return 40 + poured * 4;
  }
  // Pouring into an empty tube to uncover a layer underneath
  if (target.length === 0 && !isTubeUniform(source)) {
    return 20 + poured * 2;
  }
  return 1;
}

/**
 * Finds a solution path using bounded DFS with heuristic move ordering
 * and canonical symmetry pruning.
 */
export function findSolutionPath(
  initialTubes: Tube[],
  maxNodes = 40000,
  lockedIndex = -1
): HintMove[] | null {
  if (isSolved(initialTubes)) return [];

  const visited = new Set<string>();
  let visitedCount = 0;

  function getOrderedMoves(tubes: Tube[]): HintMove[] {
    const candidates: Array<{ from: number; to: number; score: number }> = [];
    let usedEmptyTarget = false;

    for (let from = 0; from < tubes.length; from++) {
      if (from === lockedIndex) continue;
      const source = tubes[from];
      if (source.length === 0 || isTubeComplete(source)) continue;

      for (let to = 0; to < tubes.length; to++) {
        if (to === lockedIndex) continue;
        if (!isMeaningfulPour(tubes, from, to)) continue;
        const target = tubes[to];

        // Symmetry: all empty tubes are interchangeable destinations
        if (target.length === 0) {
          if (usedEmptyTarget) continue;
          usedEmptyTarget = true;
        }

        // Don't move a full run of matching color onto a worse/equal uniform tube if we already have an exact merge elsewhere
        candidates.push({
          from,
          to,
          score: scoreMove(tubes, from, to),
        });
      }
      // Reset per-source empty tube symmetry check? Wait: empty tubes ARE identical per state!
      usedEmptyTarget = false;
    }

    candidates.sort((a, b) => b.score - a.score);
    return candidates.map(({ from, to }) => ({ from, to }));
  }

  const stack: Array<{ tubes: Tube[]; path: HintMove[] }> = [
    { tubes: initialTubes, path: [] },
  ];
  visited.add(canonicalStateKey(initialTubes));

  while (stack.length > 0 && visitedCount < maxNodes) {
    const current = stack.pop()!;
    visitedCount++;

    if (current.path.length > 90) continue;

    const moves = getOrderedMoves(current.tubes);
    // Push in reverse order so highest-scored move is popped first
    for (let i = moves.length - 1; i >= 0; i--) {
      const m = moves[i];
      const result = applyPour(current.tubes, m.from, m.to);
      if (!result) continue;

      if (isSolved(result.nextTubes)) {
        return [...current.path, m];
      }

      const key = canonicalStateKey(result.nextTubes);
      if (!visited.has(key)) {
        visited.add(key);
        stack.push({
          tubes: result.nextTubes,
          path: [...current.path, m],
        });
      }
    }
  }

  return null;
}

/**
 * Returns the best single next move for the player's Hint button.
 * Falls back to the highest-scoring legal move if the solver hits its node limit.
 */
export function getBestHintMove(tubes: Tube[], lockedIndex = -1): HintMove | null {
  const path = findSolutionPath(tubes, 25000, lockedIndex);
  if (path && path.length > 0) {
    return path[0];
  }

  let best: { move: HintMove; score: number } | null = null;
  for (let from = 0; from < tubes.length; from++) {
    if (from === lockedIndex) continue;
    if (tubes[from].length === 0 || isTubeComplete(tubes[from])) continue;
    for (let to = 0; to < tubes.length; to++) {
      if (to === lockedIndex) continue;
      if (!isMeaningfulPour(tubes, from, to)) continue;
      const score = scoreMove(tubes, from, to);
      if (!best || score > best.score) {
        best = { move: { from, to }, score };
      }
    }
  }
  return best ? best.move : null;
}
