"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RecipeDetail } from "@/domain/types";
import {
  createCookTimer,
  pauseCookTimer,
  remainingTimerSeconds,
  resumeCookTimer,
  type CookTimer,
} from "@/domain/cook-timer";
import { scaleIngredientQuantity } from "@/domain/portion-scaler";

type Props = { recipe: RecipeDetail; servings: number; onClose: () => void };
type WakeLockHandle = { release: () => Promise<void> };
type WakeLockNavigator = Navigator & {
  wakeLock?: { request: (type: "screen") => Promise<WakeLockHandle> };
};

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export default function CookModeModal({ recipe, servings, onClose }: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [showIngredients, setShowIngredients] = useState(false);
  const [dark, setDark] = useState(false);
  const [timers, setTimers] = useState<CookTimer[]>([]);
  const [now, setNow] = useState(Date.now());
  const [wakeAvailable, setWakeAvailable] = useState(false);
  const finishedTimerIds = useRef(new Set<string>());
  const step = recipe.steps[stepIndex];

  const ringForWakeLock = useCallback(async () => {
    const wakeLock = (navigator as WakeLockNavigator).wakeLock;
    if (!wakeLock) {
      setWakeAvailable(false);
      return;
    }
    try {
      const handle = await wakeLock.request("screen");
      setWakeAvailable(true);
      return handle;
    } catch (error) {
      setWakeAvailable(false);
      console.error("Screen Wake Lock tidak dapat diaktifkan.", error);
    }
  }, []);

  useEffect(() => {
    const previousTheme = document.documentElement.dataset.cookTheme;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let activeWakeLock: WakeLockHandle | undefined;
    let isMounted = true;
    const acquire = async () => {
      const handle = await ringForWakeLock();
      if (isMounted) activeWakeLock = handle;
      else if (handle) await handle.release();
    };
    void acquire();

    const onVisibilityChange = () => {
      setNow(Date.now());
      if (document.visibilityState === "hidden") activeWakeLock = undefined;
      if (document.visibilityState === "visible" && !activeWakeLock) void acquire();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      isMounted = false;
      document.body.style.overflow = previousOverflow;
      if (previousTheme) document.documentElement.dataset.cookTheme = previousTheme;
      else delete document.documentElement.dataset.cookTheme;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("keydown", onKeyDown);
      if (activeWakeLock) void activeWakeLock.release();
    };
  }, [onClose, ringForWakeLock]);

  useEffect(() => {
    document.documentElement.dataset.cookTheme = dark ? "dark" : "light";
  }, [dark]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, []);

  const activeTimers = useMemo(
    () => timers.filter((timer) => remainingTimerSeconds(timer, now) > 0),
    [timers, now]
  );
  useEffect(() => {
    for (const timer of timers) {
      const remaining = remainingTimerSeconds(timer, now);
      if (remaining === 0 && timer.endsAtEpochMs !== null && !finishedTimerIds.current.has(timer.id)) {
        finishedTimerIds.current.add(timer.id);
        try {
          const AudioContextConstructor = window.AudioContext;
          if (AudioContextConstructor) {
            const context = new AudioContextConstructor();
            const oscillator = context.createOscillator();
            const gain = context.createGain();
            oscillator.type = "sine";
            oscillator.frequency.value = 880;
            gain.gain.setValueAtTime(0.16, context.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.8);
            oscillator.connect(gain);
            gain.connect(context.destination);
            oscillator.start();
            oscillator.stop(context.currentTime + 0.8);
            oscillator.onended = () => { void context.close(); };
          }
        } catch (error) {
          console.error("Bunyi timer tidak dapat diputar.", error);
        }
      }
    }
  }, [timers, now]);

  function startTimer() {
    if (!step?.timerSeconds) return;
    const id = step.id;
    setTimers((items) => {
      const existing = items.find((timer) => timer.id === id);
      if (existing) {
        if (existing.pausedRemainingSeconds !== null) {
          finishedTimerIds.current.delete(id);
          return items.map((timer) => timer.id === id ? resumeCookTimer(timer) : timer);
        }
        return items;
      }
      finishedTimerIds.current.delete(id);
      return [...items, createCookTimer(id, step.timerLabel ?? `Langkah ${stepIndex + 1}`, step.timerSeconds ?? 1)];
    });
  }

  function toggleTimer(timer: CookTimer) {
    setTimers((items) => items.map((item) => item.id === timer.id
      ? item.pausedRemainingSeconds === null ? pauseCookTimer(item) : resumeCookTimer(item)
      : item));
  }

  function addMinute(timer: CookTimer) {
    const remaining = remainingTimerSeconds(timer);
    setTimers((items) => items.map((item) => item.id === timer.id
      ? createCookTimer(item.id, item.label, remaining + 60)
      : item));
    finishedTimerIds.current.delete(timer.id);
  }

  function moveStep(next: number) {
    setStepIndex(Math.max(0, Math.min(recipe.steps.length - 1, next)));
  }

  if (!step) return null;

  return (
    <div className="cook-screen" role="dialog" aria-modal="true" aria-labelledby="cook-step-title" data-cook-theme={dark ? "dark" : "light"}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", borderBottom: "1px solid var(--border-hairline)", paddingBottom: 12 }}>
        <button className="secondary-button" type="button" onClick={onClose}>Keluar</button>
        <p className="tabular" style={{ margin: 0, fontWeight: 700 }}>Langkah {stepIndex + 1} dari {recipe.steps.length}</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="secondary-button" type="button" onClick={() => setShowIngredients(true)}>Bahan</button>
          <button className="secondary-button" type="button" aria-pressed={dark} onClick={() => setDark((value) => !value)}>{dark ? "Gelap" : "Terang"}</button>
        </div>
      </header>
      <div aria-label={`Progres langkah ${stepIndex + 1} dari ${recipe.steps.length}`} style={{ height: 8, borderRadius: 9999, background: "var(--bg-surface-subtle)", marginTop: 16 }}>
        <div style={{ width: `${((stepIndex + 1) / recipe.steps.length) * 100}%`, height: "100%", borderRadius: 9999, background: "var(--accent-primary)" }} />
      </div>
      {activeTimers.length > 0 && (
        <div className="active-timer-stack" aria-label="Timer aktif">
          {activeTimers.map((timer) => (
            <button key={timer.id} className="active-timer-pill tabular" type="button" onClick={() => toggleTimer(timer)} aria-label={`${timer.label}, tersisa ${formatTime(remainingTimerSeconds(timer, now))}. Tekan untuk jeda atau lanjutkan`}>
              {timer.pausedRemainingSeconds !== null ? "Dijeda" : "Timer aktif"} · {timer.label} · {formatTime(remainingTimerSeconds(timer, now))}
            </button>
          ))}
        </div>
      )}

      <main style={{ width: "min(100%, 760px)", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", margin: "24px auto", paddingBottom: 24 }}>
        <p style={{ color: "var(--accent-tint-text)", fontWeight: 700, margin: "0 0 8px" }}>Langkah {step.stepNumber}</p>
        <h1 id="cook-step-title" className="editorial-title" style={{ fontSize: "clamp(1.5rem, 3.8vw, 2rem)", margin: "0 0 20px" }}>{recipe.title}</h1>
        <p className="cook-reading">{step.instruction}</p>
        {step.tip && <p className="partial-panel" style={{ fontSize: 16 }}>Tips: {step.tip}</p>}

        {step.timerSeconds && (
          <section aria-label="Timer langkah ini" style={{ border: "1px solid var(--border-hairline)", borderRadius: 12, background: "var(--bg-surface)", padding: 16, marginTop: 16 }}>
            <p style={{ margin: "0 0 8px", fontWeight: 700 }}>{step.timerLabel ?? "Timer langkah"}</p>
            <p className="tabular" style={{ fontSize: "clamp(2rem, 6vw, 3rem)", fontWeight: 700, lineHeight: 1, margin: "12px 0" }}>
              {formatTime(remainingTimerSeconds(timers.find((timer) => timer.id === step.id) ?? createCookTimer(step.id, "Langkah", step.timerSeconds), now))}
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="primary-button" type="button" disabled={timers.some((timer) => timer.id === step.id && timer.pausedRemainingSeconds === null)} onClick={startTimer}>
                {timers.some((timer) => timer.id === step.id) ? timers.find((timer) => timer.id === step.id)?.pausedRemainingSeconds !== null ? "Lanjutkan timer" : "Timer berjalan" : "Mulai Timer"}
              </button>
              {timers.some((timer) => timer.id === step.id) && <button className="secondary-button" type="button" onClick={() => { const timer = timers.find((item) => item.id === step.id); if (timer) addMinute(timer); }}>+1 menit</button>}
              {timers.some((timer) => timer.id === step.id) && <button className="secondary-button" type="button" onClick={() => { setTimers((items) => items.filter((timer) => timer.id !== step.id)); finishedTimerIds.current.delete(step.id); }}>Reset</button>}
            </div>
          </section>
        )}
      </main>

      <footer style={{ width: "min(100%, 760px)", display: "flex", justifyContent: "space-between", gap: 12, margin: "0 auto" }}>
        <button className="secondary-button" type="button" disabled={stepIndex === 0} onClick={() => moveStep(stepIndex - 1)}>Sebelumnya</button>
        {stepIndex < recipe.steps.length - 1
          ? <button className="primary-button" type="button" onClick={() => moveStep(stepIndex + 1)}>Langkah Berikutnya</button>
          : <button className="primary-button" type="button" onClick={onClose}>Selesai Memasak</button>}
      </footer>

      {showIngredients && (
        <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowIngredients(false); }}>
          <section className="mobile-sheet" role="dialog" aria-modal="true" aria-labelledby="cook-ingredients-title">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <h2 id="cook-ingredients-title" style={{ margin: 0 }}>Daftar bahan · {servings} porsi</h2>
              <button className="secondary-button" type="button" onClick={() => setShowIngredients(false)}>Tutup</button>
            </div>
            {recipe.ingredients.map((ingredient) => {
              const scaled = scaleIngredientQuantity(ingredient, recipe.defaultServings, servings);
              return <p key={ingredient.id} style={{ borderBottom: "1px solid var(--border-hairline)", paddingBlock: 8 }}><strong className="tabular">{scaled.displayQuantity}{scaled.unit ? ` ${scaled.unit}` : ""}</strong> {ingredient.canonicalName}</p>;
            })}
          </section>
        </div>
      )}
      {!wakeAvailable && <span aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0, 0, 0, 0)" }}>Screen Wake Lock tidak didukung atau tidak diizinkan browser.</span>}
    </div>
  );
}
