import { describe, expect, it } from "vitest";
import {
  createCookTimer,
  pauseCookTimer,
  remainingTimerSeconds,
  resumeCookTimer,
} from "../cook-timer";

describe("cook timers", () => {
  it("calculates remaining time from epoch timestamps across elapsed time", () => {
    const timer = createCookTimer("step-1", "Tumis", 90, 1_000);
    expect(remainingTimerSeconds(timer, 31_000)).toBe(60);
    expect(remainingTimerSeconds(timer, 100_000)).toBe(0);
  });

  it("preserves remaining seconds when paused and resumed", () => {
    const timer = createCookTimer("step-2", "Rebus", 120, 10_000);
    const paused = pauseCookTimer(timer, 40_000);
    const resumed = resumeCookTimer(paused, 1_000_000);
    expect(remainingTimerSeconds(paused, 900_000)).toBe(90);
    expect(resumed.endsAtEpochMs).toBe(1_090_000);
  });

  it("rejects non-positive timer durations", () => {
    expect(() => createCookTimer("bad", "Timer", 0)).toThrow(RangeError);
  });
});
