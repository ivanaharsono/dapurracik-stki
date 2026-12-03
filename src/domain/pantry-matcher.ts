import { preprocessText } from "@/ir/preprocessing";
import { parseSearchIntent } from "./intent-parser";
import {
  DEFAULT_PANTRY_STAPLE_SET,
  fuzzyWordMatches,
  normalizeIngredientTerm,
  resolveExclusionSlugs,
} from "./synonyms";
import type {
  MissingIngredientInfo,
  RankedRecipe,
  RecipeDetail,
  SearchFilterOptions,
  SearchResultPayload,
} from "./types";

function scoreRecipeForPantryAndQuery(
  recipe: RecipeDetail,
  pantrySet: Set<string>,
  queryKeywords: string[],
  assumeStaples: boolean
): RankedRecipe {
  const hasPantry = pantrySet.size > 0;
  const scoredIngredients = recipe.ingredients.filter(
    (ing) =>
      !ing.isOptional &&
      !(assumeStaples && (ing.isPantryStaple || DEFAULT_PANTRY_STAPLE_SET.has(ing.slug)))
  );

  const matchedSlugs: string[] = [];
  const missingIngredients: MissingIngredientInfo[] = [];
  let matchedScoredCount = 0;

  for (const ing of scoredIngredients) {
    if (pantrySet.has(ing.slug)) {
      matchedScoredCount++;
      matchedSlugs.push(ing.slug);
    } else {
      missingIngredients.push({
        slug: ing.slug,
        canonicalName: ing.canonicalName,
        quickSubstitute: ing.quickSubstitute,
      });
    }
  }

  // Sertakan bahan opsional jika memang ada di pantry pengguna
  for (const ing of recipe.ingredients) {
    if (ing.isOptional && pantrySet.has(ing.slug) && !matchedSlugs.includes(ing.slug)) {
      matchedSlugs.push(ing.slug);
    }
  }

  const totalScoredCount = scoredIngredients.length;
  const matchPercentage = !hasPantry
    ? null
    : totalScoredCount === 0
      ? 100
      : Math.round((matchedScoredCount / totalScoredCount) * 100);

  // Hitung textScore berdasarkan kata kunci query pada judul, tag, subjudul, & bahan
  let textScore = 0;
  if (queryKeywords.length > 0) {
    const titleLower = recipe.title.toLowerCase();
    const subtitleLower = recipe.subtitle.toLowerCase();
    const tagsLower = recipe.dishTags.join(" ").toLowerCase();
    const ingNamesLower = recipe.ingredients
      .map((i) => i.canonicalName.toLowerCase())
      .join(" ");
    const ingSlugs = new Set(recipe.ingredients.map((i) => i.slug));

    const preprocTerms = preprocessText(queryKeywords.join(" ")).stemmed;
    const allTerms = Array.from(new Set([...queryKeywords, ...preprocTerms]));

    for (const kw of queryKeywords) {
      const normalizedSlug = normalizeIngredientTerm(kw);
      if (normalizedSlug && ingSlugs.has(normalizedSlug)) {
        textScore += 3;
      }
      if (titleLower.includes(kw)) textScore += 4;
      else if (tagsLower.includes(kw)) textScore += 2.5;
      else if (ingNamesLower.includes(kw)) textScore += 2;
      else if (subtitleLower.includes(kw)) textScore += 1.5;
      else if (fuzzyWordMatches(kw, `${titleLower} ${ingNamesLower} ${tagsLower}`)) {
        textScore += 1;
      }
    }

    for (const st of allTerms) {
      if (titleLower.includes(st)) textScore += 1;
      else if (tagsLower.includes(st)) textScore += 0.5;
    }
  }

  return {
    recipe,
    matchPercentage,
    matchedCount: matchedScoredCount,
    totalScoredCount,
    matchedSlugs,
    missingIngredients,
    textScore,
  };
}

function compareRankedRecipes(a: RankedRecipe, b: RankedRecipe): number {
  const pctA = a.matchPercentage ?? -1;
  const pctB = b.matchPercentage ?? -1;
  if (pctB !== pctA) return pctB - pctA;
  if (Math.abs(b.textScore - a.textScore) > 1e-9) return b.textScore - a.textScore;
  if (a.missingIngredients.length !== b.missingIngredients.length) {
    return a.missingIngredients.length - b.missingIngredients.length;
  }
  if (a.recipe.totalTimeMin !== b.recipe.totalTimeMin) {
    return a.recipe.totalTimeMin - b.recipe.totalTimeMin;
  }
  return a.recipe.docCode.localeCompare(b.recipe.docCode);
}

/**
 * Mesin Pantry-First & Smart Filters dengan 3 tingkat fallback yang TIDAK PERNAH
 * melonggarkan batasan diet, alergi, maupun eksklusi bahan pengguna.
 */
export function rankPantryRecipes(
  recipes: RecipeDetail[],
  options: SearchFilterOptions
): SearchResultPayload {
  const startedAt = performance.now();
  const parsedIntent = parseSearchIntent(options.query);

  const effectiveDietary = Array.from(
    new Set([...options.dietary, ...parsedIntent.dietary])
  );

  const effectiveExcludeSet = new Set<string>();
  for (const rawEx of [
    ...options.excludeIngredientSlugs,
    ...parsedIntent.excludeIngredientSlugs,
  ]) {
    const resolved = resolveExclusionSlugs(rawEx);
    if (resolved.length > 0) {
      for (const s of resolved) effectiveExcludeSet.add(s);
    } else {
      effectiveExcludeSet.add(rawEx);
    }
  }

  const effectiveEquipment = Array.from(
    new Set([...options.equipment, ...parsedIntent.equipment])
  );
  const effectiveBudget = options.budget ?? parsedIntent.budget;
  const effectiveDuration = options.duration ?? parsedIntent.durationBucket;
  const effectiveMaxTime = options.maxTimeMinutes ?? parsedIntent.maxTimeMinutes;

  const pantrySet = new Set<string>();
  for (const rawSlug of options.pantrySlugs) {
    const norm = normalizeIngredientTerm(rawSlug) ?? rawSlug;
    if (norm) pantrySet.add(norm);
  }

  const hasPantry = pantrySet.size > 0;
  const queryKeywords = parsedIntent.keywords;
  const hasKeywords = queryKeywords.length > 0;

  // Hard constraints: diet, alergi, dan eksklusi (TIDAK PERNAH dilonggarkan)
  const passesHardConstraints = (recipe: RecipeDetail): boolean => {
    for (const tag of effectiveDietary) {
      if (!recipe.dietaryTags.includes(tag)) return false;
    }
    if (effectiveDietary.includes("DAIRY_FREE") && recipe.allergens.includes("susu")) {
      return false;
    }
    for (const ing of recipe.ingredients) {
      if (effectiveExcludeSet.has(ing.slug)) return false;
    }
    return true;
  };

  // Soft constraints: durasi, alat, budget (hanya dilonggarkan di Tier 3)
  const passesSoftConstraints = (recipe: RecipeDetail): boolean => {
    if (effectiveDuration === "UNDER_15" && recipe.totalTimeMin > 15) return false;
    if (effectiveDuration === "UNDER_30" && recipe.totalTimeMin > 30) return false;
    if (effectiveDuration === "OVER_30" && recipe.totalTimeMin <= 30) return false;
    if (effectiveMaxTime !== null && recipe.totalTimeMin > effectiveMaxTime) {
      return false;
    }
    if (
      effectiveEquipment.length > 0 &&
      !effectiveEquipment.some((eq) => recipe.equipment.includes(eq))
    ) {
      return false;
    }
    if (effectiveBudget !== null && recipe.budgetTier !== effectiveBudget) {
      return false;
    }
    return true;
  };

  const hardValidRecipes = recipes.filter(passesHardConstraints);
  const scoredAllHardValid = hardValidRecipes.map((r) =>
    scoreRecipeForPantryAndQuery(r, pantrySet, queryKeywords, options.assumeStaples)
  );

  // Tier 1: Cocok penuh terhadap hard + soft + pantry + keywords
  const strictMatches = scoredAllHardValid
    .filter((item) => {
      if (!passesSoftConstraints(item.recipe)) return false;
      if (hasPantry && item.matchedCount === 0) return false;
      if (hasKeywords && item.textScore <= 0) return false;
      return true;
    })
    .sort(compareRankedRecipes);

  if (strictMatches.length > 0) {
    return {
      items: strictMatches,
      fallback: null,
      parsedIntent,
      totalMatches: strictMatches.length,
      elapsedMs: Number((performance.now() - startedAt).toFixed(2)),
    };
  }

  // Tier 2 (NEAR_MATCH): Pertahankan seluruh hard & soft filters, longgarkan syarat ketat kata kunci/pantry
  const softValidPool = scoredAllHardValid.filter((item) =>
    passesSoftConstraints(item.recipe)
  );
  const nearMatches = softValidPool
    .filter((item) => item.matchedCount > 0 || item.textScore > 0)
    .sort(compareRankedRecipes);

  if (nearMatches.length > 0) {
    return {
      items: [],
      fallback: {
        tier: "NEAR_MATCH",
        reason:
          "Tidak ada resep yang cocok 100% dengan seluruh kata kunci/bahan, namun resep berikut mendekati bahan & filter Anda.",
        relaxedFilters: [],
        items: nearMatches.slice(0, 8),
      },
      parsedIntent,
      totalMatches: 0,
      elapsedMs: Number((performance.now() - startedAt).toFixed(2)),
    };
  }

  // Tier 3 (RELAXED_FILTERS): Longgarkan filter lunak (durasi, alat, budget), TETAP patuhi diet & eksklusi
  const relaxedFilters: string[] = [];
  if (effectiveDuration !== null || effectiveMaxTime !== null) {
    relaxedFilters.push("durasi");
  }
  if (effectiveEquipment.length > 0) {
    relaxedFilters.push("alat");
  }
  if (effectiveBudget !== null) {
    relaxedFilters.push("budget");
  }

  const relevantHardValid = scoredAllHardValid
    .filter((item) => {
      if (hasPantry && item.matchedCount > 0) return true;
      if (hasKeywords && item.textScore > 0) return true;
      return !hasPantry && !hasKeywords;
    })
    .sort(compareRankedRecipes);

  const tier3Items =
    relevantHardValid.length > 0
      ? relevantHardValid.slice(0, 8)
      : [...scoredAllHardValid].sort(compareRankedRecipes).slice(0, 8);

  const fallback =
    tier3Items.length > 0
      ? {
          tier: "RELAXED_FILTERS" as const,
          reason:
            relaxedFilters.length > 0
              ? `Filter lunak (${relaxedFilters.join(", ")}) dilonggarkan sementara. Seluruh aturan diet & eksklusi bahan tetap dijaga ketat.`
              : "Menampilkan rekomendasi terdekat yang tetap mematuhi aturan diet & eksklusi bahan Anda.",
          relaxedFilters,
          items: tier3Items,
        }
      : null;

  return {
    items: [],
    fallback,
    parsedIntent,
    totalMatches: 0,
    elapsedMs: Number((performance.now() - startedAt).toFixed(2)),
  };
}
