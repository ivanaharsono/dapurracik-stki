import { describe, expect, it } from "vitest";
import { getSeedCorpusRecipes } from "@/ir/corpus-loader";
import { normalizeIngredientTerm } from "../synonyms";
import { parseSearchIntent } from "../intent-parser";
import { rankPantryRecipes } from "../pantry-matcher";

describe("Orang 2 — Synonyms, Intent Parser & Pantry-First Matcher", () => {
  const corpus = getSeedCorpusRecipes();

  it("normalizes Indonesian culinary synonyms and typos", () => {
    expect(normalizeIngredientTerm("cabe")).toBe("cabai-rawit");
    expect(normalizeIngredientTerm("brambang")).toBe("bawang-merah");
    expect(normalizeIngredientTerm("telor")).toBe("telur");
    expect(normalizeIngredientTerm("sereh")).toBe("serai");
    expect(normalizeIngredientTerm("terong")).toBe("terong");
    expect(normalizeIngredientTerm("kangkng")).toBe("kangkung");
  });

  it("extracts duration, exclusions, equipment, dietary, budget, and pantry ingredients from natural queries", () => {
    const intent1 = parseSearchIntent(
      "masak cepat < 15 menit telur tahu tanpa santan 1 panci hemat"
    );
    expect(intent1.maxTimeMinutes).toBe(15);
    expect(intent1.durationBucket).toBe("UNDER_15");
    expect(intent1.excludeIngredientSlugs).toContain("santan");
    expect(intent1.equipment).toContain("ONE_POT");
    expect(intent1.budget).toBe("ECONOMICAL");
    expect(intent1.extractedPantrySlugs).toEqual(
      expect.arrayContaining(["telur", "tahu-putih"])
    );

    const intent2 = parseSearchIntent(
      "lauk vegetarian bebas susu air fryer < 30 menit tanpa cabai"
    );
    expect(intent2.durationBucket).toBe("UNDER_30");
    expect(intent2.dietary).toEqual(
      expect.arrayContaining(["VEGETARIAN", "DAIRY_FREE"])
    );
    expect(intent2.equipment).toContain("AIR_FRYER");
    expect(intent2.excludeIngredientSlugs).toContain("cabai-rawit");

    const intent3 = parseSearchIntent("salad buah tanpa kompor rendah karbo");
    expect(intent3.equipment).toContain("NO_STOVE");
    expect(intent3.dietary).toContain("LOW_CARB");
    expect(intent3.excludeIngredientSlugs).toHaveLength(0);
  });

  it("calculates pantry match percentage respecting assumeStaples toggle", () => {
    const withStaples = rankPantryRecipes(corpus, {
      pantrySlugs: ["telur", "tahu-putih", "bawang-putih", "jahe", "daun-bawang"],
      query: "",
      duration: null,
      maxTimeMinutes: null,
      equipment: [],
      dietary: [],
      budget: null,
      excludeIngredientSlugs: [],
      assumeStaples: true,
    });

    // DOC-002 Sup Tahu Telur Jahe Hangat: non-staple = tahu-putih, telur, bawang-putih, jahe, daun-bawang (5/5 = 100%)
    const doc002WithStaples = withStaples.items.find(
      (i) => i.recipe.docCode === "DOC-002"
    );
    expect(doc002WithStaples).toBeDefined();
    expect(doc002WithStaples?.matchPercentage).toBe(100);
    expect(doc002WithStaples?.missingIngredients).toHaveLength(0);

    // Without assumeStaples, air/minyak-goreng/garam/lada-putih count as missing (5/9 = 56%)
    const withoutStaples = rankPantryRecipes(corpus, {
      pantrySlugs: ["telur", "tahu-putih", "bawang-putih", "jahe", "daun-bawang"],
      query: "",
      duration: null,
      maxTimeMinutes: null,
      equipment: [],
      dietary: [],
      budget: null,
      excludeIngredientSlugs: [],
      assumeStaples: false,
    });
    const doc002WithoutStaples = withoutStaples.items.find(
      (i) => i.recipe.docCode === "DOC-002"
    );
    expect(doc002WithoutStaples?.matchPercentage).toBeLessThan(100);
    expect(doc002WithoutStaples?.missingIngredients.length).toBeGreaterThan(0);
  });

  it("provides 3-tier fallback that NEVER relaxes dietary, allergy, or exclusion rules", () => {
    // Impossible soft constraints (NO_STOVE + UNDER_15) with strict dietary (VEGETARIAN, DAIRY_FREE) & exclusion (santan, kacang-tanah)
    // Querying "soto" which is not NO_STOVE -> should trigger fallback Tier 3 RELAXED_FILTERS
    const res = rankPantryRecipes(corpus, {
      pantrySlugs: [],
      query: "soto",
      duration: "UNDER_15",
      maxTimeMinutes: 15,
      equipment: ["NO_STOVE"],
      dietary: ["VEGETARIAN", "DAIRY_FREE"],
      budget: null,
      excludeIngredientSlugs: ["santan", "kacang-tanah"],
      assumeStaples: true,
    });

    expect(res.items).toHaveLength(0);
    expect(res.fallback).not.toBeNull();
    expect(res.fallback?.tier).toBe("RELAXED_FILTERS");
    expect(res.fallback?.relaxedFilters.length).toBeGreaterThan(0);
    expect(res.fallback?.items.length).toBeGreaterThan(0);

    // Hard constraints MUST still hold on every fallback item!
    for (const item of res.fallback!.items) {
      expect(item.recipe.dietaryTags).toContain("VEGETARIAN");
      expect(item.recipe.dietaryTags).toContain("DAIRY_FREE");
      const slugs = item.recipe.ingredients.map((i) => i.slug);
      expect(slugs).not.toContain("santan");
      expect(slugs).not.toContain("kacang-tanah");
    }
  });
});
