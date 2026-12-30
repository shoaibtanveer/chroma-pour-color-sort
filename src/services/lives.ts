/**
 * 5-lives system (pure functions, unit-tested).
 * - Max 5 lives. A failed attempt (restarting an uncompleted level after
 *   making moves, including stuck restarts) costs 1 life.
 * - 1 life regenerates every 30 minutes, timestamp-based so it works
 *   offline and across app restarts.
 * - Clock changes are handled sanely: results are always clamped 0..5 and
 *   a backwards clock never grants or removes lives.
 */
export const MAX_LIVES = 5;
export const LIFE_REGEN_MS = 30 * 60 * 1000;
export const LIVES_REFILL_COIN_COST = 100;

export interface LivesState {
  lives: number;
  livesUpdatedAt: number | null;
}

const clampLives = (n: number) =>
  Math.max(0, Math.min(MAX_LIVES, Math.floor(Number.isFinite(n) ? n : MAX_LIVES)));

/** Apply time-based regeneration. Returns a new state (same ref if unchanged). */
export function applyLivesRegen(state: LivesState, now = Date.now()): LivesState {
  const lives = clampLives(state.lives);
  if (lives >= MAX_LIVES) {
    return state.lives === MAX_LIVES && state.livesUpdatedAt === null
      ? state
      : { lives: MAX_LIVES, livesUpdatedAt: null };
  }
  const anchor = state.livesUpdatedAt;
  if (anchor === null || !Number.isFinite(anchor) || now <= anchor) {
    // No anchor yet (or clock moved backwards): start the clock now,
    // grant nothing, take nothing.
    return { lives, livesUpdatedAt: anchor !== null && now <= anchor ? anchor : now };
  }
  const gained = Math.floor((now - anchor) / LIFE_REGEN_MS);
  if (gained <= 0) return { lives, livesUpdatedAt: anchor };
  const next = Math.min(MAX_LIVES, lives + gained);
  return {
    lives: next,
    // Keep the remainder so partial progress toward the next life counts.
    livesUpdatedAt: next >= MAX_LIVES ? null : anchor + gained * LIFE_REGEN_MS,
  };
}

/** Milliseconds until the next life regenerates (0 when full). */
export function msUntilNextLife(state: LivesState, now = Date.now()): number {
  const s = applyLivesRegen(state, now);
  if (s.lives >= MAX_LIVES || s.livesUpdatedAt === null) return 0;
  return Math.max(0, s.livesUpdatedAt + LIFE_REGEN_MS - now);
}

/** Spend one life (after applying regen). Caller checks lives > 0 first. */
export function spendLife(state: LivesState, now = Date.now()): LivesState {
  const s = applyLivesRegen(state, now);
  if (s.lives <= 0) return s;
  return {
    lives: s.lives - 1,
    // Regen clock starts at the spend if it wasn't already running.
    livesUpdatedAt: s.livesUpdatedAt ?? now,
  };
}

/** Add lives (rewarded ad / coin refill), capped at MAX. */
export function addLives(state: LivesState, count: number, now = Date.now()): LivesState {
  const s = applyLivesRegen(state, now);
  const next = Math.min(MAX_LIVES, s.lives + Math.max(0, Math.floor(count)));
  return { lives: next, livesUpdatedAt: next >= MAX_LIVES ? null : s.livesUpdatedAt ?? now };
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}
