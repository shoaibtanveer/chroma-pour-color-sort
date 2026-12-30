import type { ColorId, PourMove, Tube } from './types';

export const TUBE_CAPACITY = 4;

export function cloneTubes(tubes: Tube[]): Tube[] {
  return tubes.map((tube) => [...tube]);
}

export function getTopColor(tube: Tube): ColorId | null {
  if (tube.length === 0) return null;
  return tube[tube.length - 1];
}

export function getTopRunLength(tube: Tube): number {
  if (tube.length === 0) return 0;
  const top = tube[tube.length - 1];
  let count = 0;
  for (let i = tube.length - 1; i >= 0; i--) {
    if (tube[i] === top) count++;
    else break;
  }
  return count;
}

export function isTubeUniform(tube: Tube): boolean {
  if (tube.length <= 1) return true;
  const first = tube[0];
  for (let i = 1; i < tube.length; i++) {
    if (tube[i] !== first) return false;
  }
  return true;
}

export function isTubeComplete(tube: Tube): boolean {
  return tube.length === TUBE_CAPACITY && isTubeUniform(tube);
}

export function isSolved(tubes: Tube[]): boolean {
  for (const tube of tubes) {
    if (tube.length === 0) continue;
    if (!isTubeComplete(tube)) return false;
  }
  return true;
}

export function countCompletedTubes(tubes: Tube[]): number {
  let count = 0;
  for (const tube of tubes) {
    if (isTubeComplete(tube)) count++;
  }
  return count;
}

export function canPour(tubes: Tube[], from: number, to: number): boolean {
  if (from === to) return false;
  if (from < 0 || to < 0 || from >= tubes.length || to >= tubes.length) return false;

  const source = tubes[from];
  const target = tubes[to];

  if (source.length === 0) return false;
  if (target.length >= TUBE_CAPACITY) return false;

  // Pouring into an empty tube is allowed if source is not already a single-color tube
  // (Wait: allowing it on UI even for non-complete uniform tubes is fine, so players aren't confused)
  if (target.length === 0) {
    return true;
  }

  return source[source.length - 1] === target[target.length - 1];
}

export function isMeaningfulPour(tubes: Tube[], from: number, to: number): boolean {
  if (!canPour(tubes, from, to)) return false;
  const source = tubes[from];
  const target = tubes[to];
  // Don't waste a move shuffling a full or uniform tube into an empty tube
  if (target.length === 0 && isTubeUniform(source)) return false;
  return true;
}

export function applyPour(
  tubes: Tube[],
  from: number,
  to: number
): { nextTubes: Tube[]; move: PourMove; completedTarget: boolean } | null {
  if (!canPour(tubes, from, to)) return null;

  const nextTubes = cloneTubes(tubes);
  const source = nextTubes[from];
  const target = nextTubes[to];
  const color = source[source.length - 1];
  const availableSpace = TUBE_CAPACITY - target.length;
  const runLength = getTopRunLength(source);
  const pourCount = Math.min(availableSpace, runLength);

  for (let i = 0; i < pourCount; i++) {
    const popped = source.pop();
    if (popped !== undefined) {
      target.push(popped);
    }
  }

  return {
    nextTubes,
    move: {
      from,
      to,
      color,
      count: pourCount,
    },
    completedTarget: isTubeComplete(target),
  };
}

export function undoMove(tubes: Tube[], move: PourMove): Tube[] {
  const nextTubes = cloneTubes(tubes);
  const source = nextTubes[move.from];
  const target = nextTubes[move.to];
  for (let i = 0; i < move.count; i++) {
    const popped = target.pop();
    if (popped !== undefined) {
      source.push(popped);
    }
  }
  return nextTubes;
}

export function hasAnyValidMove(tubes: Tube[], lockedIndex = -1): boolean {
  for (let i = 0; i < tubes.length; i++) {
    if (i === lockedIndex) continue;
    if (tubes[i].length === 0 || isTubeComplete(tubes[i])) continue;
    for (let j = 0; j < tubes.length; j++) {
      if (j === lockedIndex) continue;
      if (isMeaningfulPour(tubes, i, j)) return true;
    }
  }
  return false;
}

export function calculateStars(moves: number, parMoves: number): number {
  if (moves <= parMoves) return 3;
  if (moves <= Math.ceil(parMoves * 1.45) + 2) return 2;
  return 1;
}

export function canonicalStateKey(tubes: Tube[]): string {
  return tubes
    .map((t) => t.join(','))
    .sort()
    .join('|');
}
