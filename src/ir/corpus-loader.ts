import { SEED_INGREDIENTS, SEED_RECIPES } from "@/db/seed-data";
import { EXTRA_INGREDIENTS, EXTRA_RECIPES } from "@/db/seed-data-extra";
import { cleanText, levenshtein } from "@/domain/synonyms";
import type {
  IngredientSuggestion,
  RecipeDetail,
  RecipeIngredientItem,
  RecipeStepItem,
} from "@/domain/types";

const ALL_SEED_INGREDIENTS = [...SEED_INGREDIENTS, ...EXTRA_INGREDIENTS];
const ALL_SEED_RECIPES = [...SEED_RECIPES, ...EXTRA_RECIPES];

let cachedSeedCorpus: RecipeDetail[] | null = null;

/**
 * Membangun korpus RecipeDetail deterministik dari data seed TypeScript.
 * Dipakai sebagai sumber uji unit/evaluasi offline maupun fallback saat DB belum tersedia.
 */
export function getSeedCorpusRecipes(): RecipeDetail[] {
  if (cachedSeedCorpus) return cachedSeedCorpus;

  const ingBySlug = new Map(ALL_SEED_INGREDIENTS.map((i) => [i.slug, i]));

  cachedSeedCorpus = ALL_SEED_RECIPES.map((r, rIdx) => {
    const docCode = `DOC-${String(rIdx + 1).padStart(3, "0")}`;
    const recipeId = `seed-${docCode.toLowerCase()}`;
    const allergensSet = new Set<string>();

    const ingredients: RecipeIngredientItem[] = r.ingredients.map((ri, idx) => {
      const def = ingBySlug.get(ri.slug);
      const allergens = def?.allergens ?? [];
      for (const a of allergens) allergensSet.add(a);

      return {
        id: `${recipeId}-ing-${idx + 1}`,
        ingredientId: `seed-ing-${ri.slug}`,
        slug: ri.slug,
        canonicalName: def?.canonicalName ?? ri.slug,
        category: def?.category ?? "lainnya",
        isPantryStaple: def?.isPantryStaple ?? false,
        allergens,
        quickSubstitute: def?.quickSubstitute ?? null,
        displayGroup: ri.displayGroup ?? "Bahan Utama",
        quantity: ri.quantity,
        unit: ri.unit,
        unitType: ri.unitType,
        preparationNote: ri.preparationNote ?? null,
        isOptional: ri.isOptional ?? false,
        isScalable: ri.isScalable ?? ri.unitType !== "TO_TASTE",
        sortOrder: idx + 1,
      };
    });

    const steps: RecipeStepItem[] = r.steps.map((st, idx) => ({
      id: `${recipeId}-step-${idx + 1}`,
      stepNumber: idx + 1,
      instruction: st.instruction,
      timerSeconds: st.timerSeconds ?? null,
      timerLabel: st.timerLabel ?? null,
      tip: st.tip ?? null,
    }));

    return {
      id: recipeId,
      docCode,
      slug: r.slug,
      title: r.title,
      subtitle: r.subtitle,
      visualStyle: r.visualStyle,
      imageUrl: `/images/recipes/${r.slug}.svg`,
      imageAlt: `Ilustrasi hidangan ${r.title}`,
      prepTimeMin: r.prepTimeMin,
      cookTimeMin: r.cookTimeMin,
      totalTimeMin: r.prepTimeMin + r.cookTimeMin,
      defaultServings: r.defaultServings,
      budgetTier: r.budgetTier,
      estimatedCostIdr: r.estimatedCostIdr,
      equipment: r.equipment,
      dietaryTags: r.dietaryTags,
      dishTags: r.dishTags,
      allergens: Array.from(allergensSet),
      ingredients,
      steps,
    };
  });

  return cachedSeedCorpus;
}

export function getSeedRecipeBySlug(slug: string): RecipeDetail | null {
  return getSeedCorpusRecipes().find((r) => r.slug === slug) ?? null;
}

export function suggestSeedIngredients(
  rawQuery: string,
  limit = 8
): IngredientSuggestion[] {
  const cleaned = cleanText(rawQuery);
  if (!cleaned) {
    const popularSlugs = [
      "telur",
      "tahu-putih",
      "tempe",
      "ayam",
      "bawang-merah",
      "cabai-rawit",
      "kecap-manis",
      "daun-bawang",
    ];
    const bySlug = new Map(ALL_SEED_INGREDIENTS.map((i) => [i.slug, i]));
    return popularSlugs
      .map((s) => bySlug.get(s))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .slice(0, limit)
      .map((item) => ({
        slug: item.slug,
        canonicalName: item.canonicalName,
        category: item.category,
        isPantryStaple: item.isPantryStaple ?? false,
        matchedSynonym: null,
      }));
  }

  const scored: Array<{ suggestion: IngredientSuggestion; score: number }> = [];
  for (const item of ALL_SEED_INGREDIENTS) {
    const canonicalLower = cleanText(item.canonicalName);
    let bestScore = 0;
    let matchedSynonym: string | null = null;

    if (canonicalLower.startsWith(cleaned)) {
      bestScore = Math.max(bestScore, 2.0);
    } else if (canonicalLower.includes(cleaned)) {
      bestScore = Math.max(bestScore, 1.5);
    }

    for (const syn of item.synonyms) {
      const normSyn = cleanText(syn);
      if (!normSyn) continue;
      if (normSyn === cleaned && bestScore < 1.9) {
        bestScore = 1.9;
        matchedSynonym = canonicalLower.includes(cleaned) ? null : syn;
      } else if (normSyn.includes(cleaned) && bestScore < 1.4) {
        bestScore = 1.4;
        matchedSynonym = canonicalLower.includes(cleaned) ? null : syn;
      } else if (cleaned.length >= 4) {
        const maxDist = cleaned.length >= 7 ? 2 : 1;
        const dist = levenshtein(cleaned, normSyn);
        if (dist <= maxDist) {
          const sim = 1 - dist / Math.max(cleaned.length, normSyn.length);
          if (sim > bestScore) {
            bestScore = sim;
            matchedSynonym = canonicalLower.includes(cleaned) ? null : syn;
          }
        }
      }
    }

    if (bestScore > 0) {
      scored.push({
        score: bestScore,
        suggestion: {
          slug: item.slug,
          canonicalName: item.canonicalName,
          category: item.category,
          isPantryStaple: item.isPantryStaple ?? false,
          matchedSynonym,
        },
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.suggestion);
}
