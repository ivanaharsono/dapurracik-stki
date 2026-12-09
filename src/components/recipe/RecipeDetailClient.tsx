"use client";

import { useEffect, useMemo, useState } from "react";
import { EQUIPMENT_LABELS, type RecipeDetail } from "@/domain/types";
import { scaleIngredientQuantity } from "@/domain/portion-scaler";
import { TimerIcon } from "@/components/icons";
import CookModeModal from "./CookModeModal";

export default function RecipeDetailClient({ recipe }: { recipe: RecipeDetail }) {
  const [servings, setServings] = useState(recipe.defaultServings);
  const [checked, setChecked] = useState<string[]>([]);
  const [checklistLoaded, setChecklistLoaded] = useState(false);
  const [cookMode, setCookMode] = useState(false);
  const storageKey = `dapurracik:checked:${recipe.slug}`;
  const checkedSet = useMemo(() => new Set(checked), [checked]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.every((id) => typeof id === "string")) setChecked(parsed);
      }
    } catch (error) {
      console.error("Checklist bahan tidak dapat dibaca dari penyimpanan lokal.", error);
    } finally {
      setChecklistLoaded(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!checklistLoaded) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(checked));
    } catch (error) {
      console.error("Checklist bahan tidak dapat disimpan di penyimpanan lokal.", error);
    }
  }, [checked, checklistLoaded, storageKey]);

  function changeServings(next: number) {
    setServings(Math.max(1, Math.min(10, next)));
  }

  function toggleIngredient(id: string) {
    setChecked((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);
  }

  return (
    <>
      <header style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 20, marginBottom: 24 }}>
        <img src={recipe.imageUrl} alt={recipe.imageAlt} width={800} height={600} style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 12, border: "1px solid var(--border-hairline)" }} />
        <div>
          <p style={{ fontWeight: 700, color: "var(--accent-tint-text)", margin: "0 0 8px" }}>{recipe.docCode} · {recipe.totalTimeMin} menit</p>
          <h1 className="editorial-title" style={{ fontSize: "clamp(1.5rem, 3.5vw, 2.125rem)", margin: "0 0 10px" }}>{recipe.title}</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: 18, margin: "0 0 16px" }}>{recipe.subtitle}</p>
          <p style={{ color: "var(--text-muted)" }}>{recipe.equipment.map((item) => EQUIPMENT_LABELS[item]).join(" · ")} · Rp{recipe.estimatedCostIdr.toLocaleString("id-ID")}/porsi</p>
          <button type="button" className="primary-button" onClick={() => setCookMode(true)}>Mulai Mode Masak</button>
        </div>
      </header>

      <div className="detail-layout">
        <aside className="detail-sticky" aria-label="Porsi dan bahan">
          <section style={{ border: "1px solid var(--border-hairline)", borderRadius: 12, background: "var(--bg-surface)", padding: 16, marginBottom: 16 }}>
            <h2 style={{ fontSize: 18, margin: "0 0 12px" }}>Atur porsi</h2>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button className="portion-button" type="button" aria-label="Kurangi porsi" disabled={servings <= 1} onClick={() => changeServings(servings - 1)}>−</button>
              <output className="tabular" aria-live="polite" style={{ minWidth: 92, textAlign: "center", fontSize: 22, fontWeight: 700 }}>{servings} porsi</output>
              <button className="portion-button" type="button" aria-label="Tambah porsi" disabled={servings >= 10} onClick={() => changeServings(servings + 1)}>+</button>
            </div>
          </section>
          <section style={{ border: "1px solid var(--border-hairline)", borderRadius: 12, background: "var(--bg-surface)", padding: 16 }}>
            <h2 style={{ fontSize: 18, margin: "0 0 4px" }}>Bahan</h2>
            <p style={{ color: "var(--text-muted)", margin: "0 0 8px" }}>Centang bahan yang sudah disiapkan.</p>
            {recipe.ingredients.map((ingredient) => {
              const scaled = scaleIngredientQuantity(ingredient, recipe.defaultServings, servings);
              const isChecked = checkedSet.has(ingredient.id);
              return (
                <label key={ingredient.id} className={`ingredient-row${isChecked ? " is-checked" : ""}`}>
                  <input className="ingredient-checkbox" type="checkbox" checked={isChecked} onChange={() => toggleIngredient(ingredient.id)} />
                  <span className="ingredient-copy">
                    <span className="ingredient-heading">
                      <span className="ingredient-name">{ingredient.canonicalName}{ingredient.preparationNote ? `, ${ingredient.preparationNote}` : ""}</span>
                      <strong className="ingredient-quantity tabular">{scaled.displayQuantity}{scaled.unit ? ` ${scaled.unit}` : ""}</strong>
                    </span>
                    <span className="ingredient-notes">
                      <span className={`ingredient-status${ingredient.isPantryStaple ? " is-staple" : isChecked ? " is-ready" : ""}`}>
                        {ingredient.isPantryStaple ? "Bumbu dasar" : isChecked ? "Ada" : "Kurang"}
                      </span>
                      {ingredient.isOptional && <span className="ingredient-optional">Opsional</span>}
                    </span>
                    {ingredient.quickSubstitute && <span className="ingredient-substitute">Pengganti: {ingredient.quickSubstitute}</span>}
                  </span>
                </label>
              );
            })}
          </section>
        </aside>

        <section aria-labelledby="steps-heading">
          <h2 id="steps-heading" style={{ fontSize: 20 }}>Langkah memasak</h2>
          <ol className="recipe-steps">
            {recipe.steps.map((step) => (
              <li key={step.id} className="recipe-step">
                <span className="step-number" aria-hidden="true">{String(step.stepNumber).padStart(2, "0")}</span>
                <div className="step-copy">
                  <p className="step-instruction">{step.instruction}</p>
                  {step.timerSeconds && (
                    <p className="step-timer tabular">
                      <TimerIcon width={18} height={18} />
                      <span>{step.timerLabel ?? `${Math.floor(step.timerSeconds / 60)} menit`}</span>
                    </p>
                  )}
                  {step.tip && <p className="step-tip"><strong>Tips:</strong> {step.tip}</p>}
                </div>
              </li>
            ))}
          </ol>
          <div className="steps-action">
            <button type="button" className="primary-button" onClick={() => setCookMode(true)}>Mulai Mode Masak</button>
          </div>
        </section>
      </div>
      <div className="mobile-cook-cta">
        <button type="button" className="primary-button" onClick={() => setCookMode(true)}>Mulai Mode Masak</button>
      </div>
      {cookMode && <CookModeModal recipe={recipe} servings={servings} onClose={() => setCookMode(false)} />}
    </>
  );
}
