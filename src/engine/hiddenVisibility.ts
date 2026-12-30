import type { GameMode, Tube } from './types';

/**
 * Hidden Colours visibility.
 *
 * The exposed top run is always visible. In addition, one or two layers
 * below that run are revealed as "peek" clues (mixed across the board:
 * some bottles peek one extra layer, some peek two). Their positions are
 * random looking (centre, bottom, wherever), but they are derived
 * deterministically from level + mode + bottle index, so re-renders,
 * restarts of the same attempt and undoing back to the same board always
 * reveal the same layer. No mutable visibility flags are stored: the
 * visible set is a pure function of the current board and the seed.
 */

function hashSeed(seed: string): number {
  // FNV-1a style hash with a final avalanche so neighbouring bottle
  // indices land on well-spread peek positions.
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  return hash >>> 0;
}

export function hiddenPeekSeed(
  level: number,
  mode: GameMode,
  bottleIndex: number
): string {
  return `hidden:${level}:${mode}:${bottleIndex}`;
}

/** Index of the first layer of the exposed top run (== tube.length when empty). */
export function topRunStartIndex(tube: Tube): number {
  let start = tube.length;
  while (start > 0 && tube[start - 1] === tube[tube.length - 1]) {
    start--;
  }
  return start;
}

/**
 * The extra revealed layers below the top run: randomly one or two of
 * them (seeded per bottle, so the board is a mix), at random positions.
 * Empty when there is nothing hidden to peek at (empty tube, single
 * layer, or a tube that is already one solid colour). At least one
 * layer stays hidden whenever two or more were hidden, so a peek never
 * gives the whole bottle away.
 */
export function hiddenPeekIndices(tube: Tube, seed: string): number[] {
  const topRunStart = topRunStartIndex(tube);
  if (topRunStart <= 0) return [];
  // Candidates are every layer below the top run: bottom .. just under
  // the top run.
  const candidates = Array.from({ length: topRunStart }, (_, i) => i);
  // Seeded shuffle (independent hash stream from the count roll below).
  let state = hashSeed(`${seed}:positions`);
  const nextRandom = () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const wanted = 1 + (hashSeed(`${seed}:count`) % 2); // 1 or 2 extra layers
  const count = Math.min(
    wanted,
    topRunStart > 1 ? topRunStart - 1 : 1
  );
  return candidates.slice(0, count).sort((a, b) => a - b);
}

/** All layer indices that should be shown in a hidden-colours bottle. */
export function hiddenVisibleIndices(tube: Tube, seed: string): Set<number> {
  const visible = new Set<number>();
  const topRunStart = topRunStartIndex(tube);
  for (let i = topRunStart; i < tube.length; i++) {
    visible.add(i);
  }
  for (const peek of hiddenPeekIndices(tube, seed)) {
    visible.add(peek);
  }
  return visible;
}

export function isLayerHiddenInHiddenMode(
  tube: Tube,
  index: number,
  seed: string
): boolean {
  if (index < 0 || index >= tube.length) return false;
  return !hiddenVisibleIndices(tube, seed).has(index);
}
