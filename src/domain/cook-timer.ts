export interface CookTimer {
  id: string;
  label: string;
  durationSeconds: number;
  endsAtEpochMs: number | null;
  pausedRemainingSeconds: number | null;
}

export function createCookTimer(
  id: string,
  label: string,
  durationSeconds: number,
  nowEpochMs = Date.now()
): CookTimer {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    throw new RangeError("Durasi timer harus lebih besar dari nol.");
  }
  return {
    id,
    label,
    durationSeconds,
    endsAtEpochMs: nowEpochMs + durationSeconds * 1000,
    pausedRemainingSeconds: null,
  };
}

export function remainingTimerSeconds(timer: CookTimer, nowEpochMs = Date.now()): number {
  if (timer.pausedRemainingSeconds !== null) return timer.pausedRemainingSeconds;
  if (timer.endsAtEpochMs === null) return 0;
  return Math.max(0, Math.ceil((timer.endsAtEpochMs - nowEpochMs) / 1000));
}

export function pauseCookTimer(timer: CookTimer, nowEpochMs = Date.now()): CookTimer {
  if (timer.endsAtEpochMs === null) return timer;
  return {
    ...timer,
    endsAtEpochMs: null,
    pausedRemainingSeconds: remainingTimerSeconds(timer, nowEpochMs),
  };
}

export function resumeCookTimer(timer: CookTimer, nowEpochMs = Date.now()): CookTimer {
  if (timer.pausedRemainingSeconds === null) return timer;
  return {
    ...timer,
    endsAtEpochMs: nowEpochMs + timer.pausedRemainingSeconds * 1000,
    pausedRemainingSeconds: null,
  };
}

export function reconcileCookTimer(timer: CookTimer, nowEpochMs = Date.now()): CookTimer {
  if (timer.endsAtEpochMs === null || timer.endsAtEpochMs > nowEpochMs) return timer;
  return { ...timer, endsAtEpochMs: nowEpochMs, pausedRemainingSeconds: 0 };
}
