"use client";

import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from "react";
import type { IngredientSuggestion, RankedRecipe, RecipeDetail } from "@/domain/types";
import { BUDGET_LABELS, DIETARY_LABELS, DURATION_LABELS, EQUIPMENT_LABELS } from "@/domain/types";
import { SearchIcon } from "@/components/icons";
import MobileFilterSheet from "./MobileFilterSheet";
import type { RecipeSearchFilters } from "./MobileFilterSheet";
import RecipeCard from "./RecipeCard";

type Props = { initialRecipes: RecipeDetail[] };
type DisplayRecipe = { recipe: RecipeDetail };

const QUICK_INGREDIENTS = ["Telur ayam", "Tahu putih", "Tempe", "Ayam", "Cabai rawit"];
const EQUIPMENT = Object.entries(EQUIPMENT_LABELS) as Array<[keyof typeof EQUIPMENT_LABELS, string]>;
const DIETS = Object.entries(DIETARY_LABELS) as Array<[keyof typeof DIETARY_LABELS, string]>;

export default function RecipeSearchClient({ initialRecipes }: Props) {
  const [query, setQuery] = useState("");
  const [recipes, setRecipes] = useState<DisplayRecipe[]>(() => initialRecipes.map((recipe) => ({ recipe })));
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pantry, setPantry] = useState<IngredientSuggestion[]>([]);
  const [ingredientText, setIngredientText] = useState("");
  const [suggestions, setSuggestions] = useState<IngredientSuggestion[]>([]);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [assumeStaples, setAssumeStaples] = useState(true);
  const [duration, setDuration] = useState("");
  const [equipment, setEquipment] = useState("");
  const [diet, setDiet] = useState("");
  const [budget, setBudget] = useState("");
  const [exclude, setExclude] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const filtersForSheet: RecipeSearchFilters = { duration, equipment, diet, budget, exclude };

  const filters = useMemo(() => {
    let active = 0;
    if (duration) active++;
    if (equipment) active++;
    if (diet) active++;
    if (budget) active++;
    if (exclude.trim()) active++;
    return active;
  }, [duration, equipment, diet, budget, exclude]);

  const search = useCallback(async (nextQuery = query) => {
    setLoading(true);
    setError("");
    setHasSearched(true);
    try {
      const params = new URLSearchParams({
        q: nextQuery,
        pantry: pantry.map((item) => item.slug).join(","),
        assumeStaples: assumeStaples ? "1" : "0",
        pageSize: "50",
      });
      if (duration) params.set("duration", duration);
      if (equipment) params.set("equipment", equipment);
      if (diet) params.set("diet", diet);
      if (budget) params.set("budget", budget);
      if (exclude.trim()) {
        params.set("exclude", exclude.trim().split(",").map((item) => item.trim()).filter(Boolean).join(","));
      }
      const response = await fetch(`/api/recipes/search?${params}`);
      if (!response.ok) {
        const body = await response.json() as { error?: { message?: string } };
        throw new Error(body.error?.message ?? "Pencarian resep tidak dapat dimuat. Coba lagi.");
      }
      const body = await response.json() as {
        items: RankedRecipe[];
        fallback: { items: RankedRecipe[]; reason: string } | null;
        totalMatches: number;
      };
      const results = body.items.length ? body.items : body.fallback?.items ?? [];
      setRecipes(results.map((item) => ({ recipe: item.recipe })));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Terjadi kesalahan saat mencari resep.");
    } finally {
      setLoading(false);
    }
  }, [query, pantry, assumeStaples, duration, equipment, diet, budget, exclude]);

  useEffect(() => {
    if (!ingredientText.trim()) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/ingredients/suggest?q=${encodeURIComponent(ingredientText)}&limit=8`, { signal: controller.signal });
        if (!response.ok) throw new Error("Saran bahan tidak tersedia.");
        const body = await response.json() as { data: IngredientSuggestion[] };
        setSuggestions(body.data.filter((item) => !pantry.some((selected) => selected.slug === item.slug)));
      } catch (reason) {
        if (reason instanceof Error && reason.name !== "AbortError") setError(reason.message);
      }
    }, 140);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [ingredientText, pantry]);

  function addIngredient(item: IngredientSuggestion) {
    setPantry((items) => items.some((existing) => existing.slug === item.slug) ? items : [...items, item]);
    setIngredientText("");
    setSuggestions([]);
    setActiveSuggestion(-1);
  }

  function onIngredientKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && suggestions.length) {
      event.preventDefault();
      setActiveSuggestion((active) => (active + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && suggestions.length) {
      event.preventDefault();
      setActiveSuggestion((active) => (active - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter" && activeSuggestion >= 0) {
      event.preventDefault();
      addIngredient(suggestions[activeSuggestion]);
    } else if (event.key === "Escape") {
      setSuggestions([]);
      setActiveSuggestion(-1);
    }
  }

  function clearFilters() {
    setDuration("");
    setEquipment("");
    setDiet("");
    setBudget("");
    setExclude("");
  }

  return (
    <div>
      <section aria-labelledby="search-title" style={{ padding: "32px 0 24px" }}>
        <p style={{ color: "var(--accent-tint-text)", fontWeight: 700, margin: "0 0 8px" }}>Resep rumahan Nusantara</p>
        <h1 id="search-title" className="editorial-title" style={{ fontSize: "clamp(1.75rem, 4.5vw, 2.5rem)", maxWidth: 720, margin: "0 0 10px" }}>
          Mau masak apa hari ini?
        </h1>
        <p style={{ color: "var(--text-secondary)", maxWidth: "65ch", margin: "0 0 24px" }}>
          Cari resep favorit atau temukan ide masakan dari bahan yang tersedia di dapur.
        </p>

        <form onSubmit={(event) => { event.preventDefault(); void search(query); }} style={{ display: "flex", gap: 8, alignItems: "stretch" }}>
          <label htmlFor="recipe-query" className="sr-only">Cari resep atau bahan</label>
          <input
            id="recipe-query"
            className="control"
            style={{ flex: "1 1 240px", minWidth: 0 }}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Contoh: ayam kecap, sup tahu..."
            maxLength={160}
          />
          <button className="primary-button" type="submit" disabled={loading}><SearchIcon width={20} height={20} />Cari</button>
        </form>

        <section aria-labelledby="pantry-heading" style={{ borderTop: "1px solid var(--border-hairline)", paddingTop: 16, marginTop: 20 }}>
          <h2 id="pantry-heading" style={{ fontSize: 18, margin: "0 0 8px" }}>Punya bahan tertentu?</h2>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            {pantry.map((item) => (
              <span className="tag" key={item.slug}>
                {item.canonicalName}
                <button type="button" aria-label={`Hapus ${item.canonicalName}`} onClick={() => setPantry((items) => items.filter((selected) => selected.slug !== item.slug))} style={{ border: 0, background: "transparent", color: "inherit", cursor: "pointer", padding: 0, fontSize: 18, minWidth: 44, minHeight: 44 }}>×</button>
              </span>
            ))}
            {!pantry.length && <span style={{ color: "var(--text-muted)" }}>Tambahkan bahan agar resep bisa disesuaikan dengan isi dapur.</span>}
          </div>
          <div style={{ position: "relative", maxWidth: 520 }}>
            <label htmlFor="ingredient-entry" className="sr-only">Tambah bahan</label>
            <input
              id="ingredient-entry"
              className="control"
              style={{ width: "100%" }}
              value={ingredientText}
              onChange={(event) => { setIngredientText(event.target.value); setActiveSuggestion(-1); }}
              onKeyDown={onIngredientKeyDown}
              placeholder="Ketik bahan, misalnya telur atau tahu..."
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={suggestions.length > 0}
              aria-controls="ingredient-suggestions"
              aria-activedescendant={activeSuggestion >= 0 ? `ingredient-option-${activeSuggestion}` : undefined}
            />
            {suggestions.length > 0 && (
              <ul id="ingredient-suggestions" role="listbox" style={{ position: "absolute", zIndex: 20, top: "calc(100% + 4px)", left: 0, right: 0, maxHeight: 280, overflowY: "auto", margin: 0, padding: 4, listStyle: "none", border: "1px solid var(--border-control)", borderRadius: 10, background: "var(--bg-surface)", boxShadow: "0 2px 8px rgb(28 25 23 / 12%)" }}>
                {suggestions.map((item, index) => (
                  <li key={item.slug}>
                    <button id={`ingredient-option-${index}`} type="button" role="option" aria-selected={activeSuggestion === index} onMouseDown={(event) => event.preventDefault()} onClick={() => addIngredient(item)} style={{ width: "100%", minHeight: 48, border: 0, borderRadius: 6, padding: "8px 12px", background: activeSuggestion === index ? "var(--bg-surface-subtle)" : "transparent", color: "var(--text-primary)", textAlign: "left", cursor: "pointer" }}>
                      {item.canonicalName}{item.matchedSynonym ? <span style={{ color: "var(--text-muted)" }}> · {item.matchedSynonym}</span> : ""}
                    </button>
                  </li>
                ))}
                </ul>
              )}
          </div>
          <p style={{ margin: "8px 0", color: "var(--text-muted)", fontSize: 14 }}>Bahan populer</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {QUICK_INGREDIENTS.map((item) => (
              <button type="button" key={item} className="secondary-button" onClick={() => {
                void fetch(`/api/ingredients/suggest?q=${encodeURIComponent(item)}&limit=1`)
                  .then(async (response) => {
                    if (!response.ok) throw new Error("Saran bahan tidak tersedia.");
                    return response.json() as Promise<{ data: IngredientSuggestion[] }>;
                  })
                  .then((body) => { if (body.data[0]) addIngredient(body.data[0]); })
                  .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Saran bahan tidak tersedia."));
              }}>
                + {item}
              </button>
            ))}
          </div>
        </section>
      </section>

      <section aria-label="Filter resep" style={{ borderBlock: "1px solid var(--border-hairline)", padding: "12px 0", marginBottom: 20 }}>
        <div className="filter-row">
          <label className="staple-toggle">
            <input type="checkbox" checked={assumeStaples} onChange={(event) => setAssumeStaples(event.target.checked)} />
            <span>Anggap bumbu dasar tersedia</span>
          </label>
          <button className="secondary-button" type="button" onClick={() => setFilterOpen(true)}>Filter{filters ? ` (${filters})` : ""}</button>
          {duration && <span className="tag">{DURATION_LABELS[duration as keyof typeof DURATION_LABELS]}</span>}
          {equipment && <span className="tag">{EQUIPMENT_LABELS[equipment as keyof typeof EQUIPMENT_LABELS]}</span>}
          {diet && <span className="tag">{DIETARY_LABELS[diet as keyof typeof DIETARY_LABELS]}</span>}
          {budget && <span className="tag">{BUDGET_LABELS[budget as keyof typeof BUDGET_LABELS]}</span>}
          {filters > 0 && <button className="secondary-button" type="button" onClick={clearFilters}>Hapus filter</button>}
        </div>
      </section>

      <section aria-labelledby="results-heading" style={{ paddingBottom: 40 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <h2 id="results-heading" style={{ fontSize: 20, margin: "0 0 16px" }}>{hasSearched ? "Hasil pencarian" : "Inspirasi resep"}</h2>
          {!loading && !error && <span style={{ color: "var(--text-muted)" }}>{recipes.length} resep</span>}
        </div>
        {error && (
          <div className="error-panel" role="alert" style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <p style={{ margin: 0 }}>{error}</p><button className="secondary-button" type="button" onClick={() => void search()}>Coba Muat Ulang</button>
          </div>
        )}
        {loading && <div className="recipe-grid" aria-label="Memuat resep" aria-busy="true">{Array.from({ length: 6 }, (_, index) => <div key={index} className="recipe-card"><div className="recipe-card-image skeleton" /><div className="recipe-card-body"><div className="skeleton" style={{ height: 24, marginBottom: 12 }} /><div className="skeleton" style={{ height: 48 }} /></div></div>)}</div>}
        {!loading && !error && recipes.length === 0 && (
          <div className="partial-panel">
            <h3 style={{ marginTop: 0 }}>Resep belum ditemukan</h3>
            <p>Coba kata kunci lain atau hapus sebagian filter untuk melihat lebih banyak pilihan.</p>
          </div>
        )}
        {!loading && !error && recipes.length > 0 && (
          <div className="recipe-grid">
            {recipes.map(({ recipe }) => <RecipeCard key={recipe.id} recipe={recipe} />)}
          </div>
        )}
      </section>

      <MobileFilterSheet
        open={filterOpen}
        filters={filtersForSheet}
        onChange={(field, value) => {
          if (field === "duration") setDuration(value);
          else if (field === "equipment") setEquipment(value);
          else if (field === "diet") setDiet(value);
          else if (field === "budget") setBudget(value);
          else setExclude(value);
        }}
        onClose={() => setFilterOpen(false)}
        onApply={() => { setFilterOpen(false); void search(); }}
      />
    </div>
  );
}
