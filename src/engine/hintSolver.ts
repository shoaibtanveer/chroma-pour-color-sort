import {
  applyPour,
  canonicalStateKey,
  getTopColor,
  getTopRunLength,
  countCompletedTubes,
  hasAnyValidMove,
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
 * Returns the best single next move for the player's Hint button: the
 * first move of a shortest (A*) solution from the current board that
 * never revisits a state already seen this attempt. Returns null when
 * no such path is found within budget — the UI then suggests Undo /
 * Restart / +1 Tube instead of showing a useless looping move. (The old
 * heuristic fallback scored partial pours highly and could suggest
 * pouring a colour in, then straight back out, forever.)
 */
export function getBestHintMove(
  tubes: Tube[],
  lockedIndex = -1,
  options: HintOptions = {}
): HintMove | null {
  const path = findShortestSolutionPath(
    tubes,
    options.maxNodes ?? 60000,
    lockedIndex,
    options.avoidStateKeys
  );
  return path && path.length > 0 ? path[0] : null;
}

export interface HintOptions {
  /** Canonical keys of board states already visited this attempt
   *  (excluding the current state). A hint must never lead back to one. */
  avoidStateKeys?: Iterable<string>;
  maxNodes?: number;
}

/** Admissible-ish lower bound on moves remaining: every colour run above
 *  one-per-colour must be merged away, and a single pour can remove at
 *  most one run. */
function heuristic(tubes: Tube[]): number {
  let runs = 0;
  const colours = new Set<string>();
  for (const tube of tubes) {
    for (let i = 0; i < tube.length; i++) {
      colours.add(tube[i]);
      if (i === 0 || tube[i] !== tube[i - 1]) runs++;
    }
  }
  return Math.max(0, runs - colours.size);
}

function isPartialPour(tubes: Tube[], from: number, to: number): boolean {
  const run = getTopRunLength(tubes[from]);
  const space = TUBE_CAPACITY - tubes[to].length;
  return tubes[to].length > 0 && run > space;
}

interface AStarNode {
  tubes: Tube[];
  path: HintMove[];
  g: number;
  f: number;
  tie: number;
}

/**
 * Shortest-path (A*) solution from the CURRENT board, used for hints.
 * Unlike the DFS above (kept for fast level generation), this never
 * returns a wandering path: partial pours that split a colour run carry
 * a small extra cost so they are only chosen when genuinely needed, and
 * states in `avoidStateKeys` (already visited this attempt) are never
 * re-entered — so following hints can never loop back and forth.
 * Returns null when no path is found within the node budget.
 */
export function findShortestSolutionPath(
  initialTubes: Tube[],
  maxNodes = 60000,
  lockedIndex = -1,
  avoidStateKeys?: Iterable<string>
): HintMove[] | null {
  return searchShortest(initialTubes, maxNodes, lockedIndex, avoidStateKeys).path;
}

function searchShortest(
  initialTubes: Tube[],
  maxNodes: number,
  lockedIndex: number,
  avoidStateKeys?: Iterable<string>
): { path: HintMove[] | null; exhausted: boolean } {
  if (isSolved(initialTubes)) return { path: [], exhausted: true };
  // With a vine-locked bottle the goal is completing any tube (which
  // frees the vine); the locked bottle itself can never be sorted yet.
  const isGoal = (t: Tube[]) =>
    isSolved(t) || (lockedIndex >= 0 && countCompletedTubes(t) >= 1);
  if (isGoal(initialTubes)) return { path: [], exhausted: true };
  const avoid = new Set(avoidStateKeys ?? []);
  avoid.delete(canonicalStateKey(initialTubes));

  const heap: AStarNode[] = [];
  const push = (node: AStarNode) => {
    heap.push(node);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent].f < heap[i].f || (heap[parent].f === heap[i].f && heap[parent].tie >= heap[i].tie)) break;
      [heap[parent], heap[i]] = [heap[i], heap[parent]];
      i = parent;
    }
  };
  const pop = (): AStarNode | undefined => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0 && last) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < heap.length && (heap[l].f < heap[smallest].f || (heap[l].f === heap[smallest].f && heap[l].tie > heap[smallest].tie))) smallest = l;
        if (r < heap.length && (heap[r].f < heap[smallest].f || (heap[r].f === heap[smallest].f && heap[r].tie > heap[smallest].tie))) smallest = r;
        if (smallest === i) break;
        [heap[smallest], heap[i]] = [heap[i], heap[smallest]];
        i = smallest;
      }
    }
    return top;
  };

  const bestG = new Map<string, number>();
  bestG.set(canonicalStateKey(initialTubes), 0);
  push({ tubes: initialTubes, path: [], g: 0, f: heuristic(initialTubes), tie: 0 });

  let expanded = 0;
  while (heap.length > 0 && expanded < maxNodes) {
    const current = pop()!;
    expanded++;
    if (current.path.length > 90) continue;

    let usedEmptyTarget = false;
    const moves: Array<{ from: number; to: number; score: number }> = [];
    for (let from = 0; from < current.tubes.length; from++) {
      if (from === lockedIndex) continue;
      const source = current.tubes[from];
      if (source.length === 0 || isTubeComplete(source)) continue;
      usedEmptyTarget = false;
      for (let to = 0; to < current.tubes.length; to++) {
        if (to === lockedIndex) continue;
        if (!isMeaningfulPour(current.tubes, from, to)) continue;
        if (current.tubes[to].length === 0) {
          if (usedEmptyTarget) continue;
          usedEmptyTarget = true;
        }
        moves.push({ from, to, score: scoreMove(current.tubes, from, to) });
      }
    }

    for (const m of moves) {
      const result = applyPour(current.tubes, m.from, m.to);
      if (!result) continue;
      const key = canonicalStateKey(result.nextTubes);
      if (avoid.has(key) && !isGoal(result.nextTubes)) continue;
      // Partial pours (splitting a run because the target has too little
      // room) are allowed but penalised: only on a genuinely shortest
      // route, never as a lazy heuristic suggestion.
      const stepCost = 1 + (isPartialPour(current.tubes, m.from, m.to) ? 0.35 : 0);
      const g = current.g + stepCost;
      if (isGoal(result.nextTubes)) {
        return { path: [...current.path, { from: m.from, to: m.to }], exhausted: false };
      }
      const known = bestG.get(key);
      if (known !== undefined && known <= g) continue;
      bestG.set(key, g);
      push({
        tubes: result.nextTubes,
        path: [...current.path, { from: m.from, to: m.to }],
        g,
        f: g + heuristic(result.nextTubes),
        tie: m.score,
      });
    }
  }
  return { path: null, exhausted: heap.length === 0 };
}

export type BoardStuckStatus = 'stuck' | 'solvable' | 'unknown';

/**
 * Dead-end check for the current board. 'stuck' only when proven: either
 * no legal useful move exists, or the A* solver exhausts the reachable
 * state space without finding a solution. If the solver merely runs out
 * of node budget the answer is 'unknown' — never falsely tell the player
 * they are stuck.
 */
export function checkBoardStuck(
  tubes: Tube[],
  lockedIndex = -1,
  maxNodes = 30000
): BoardStuckStatus {
  if (isSolved(tubes)) return 'solvable';
  if (!hasAnyValidMove(tubes, lockedIndex)) return 'stuck';
  const { path, exhausted } = searchShortest(tubes, maxNodes, lockedIndex);
  if (path) return 'solvable';
  return exhausted ? 'stuck' : 'unknown';
}
