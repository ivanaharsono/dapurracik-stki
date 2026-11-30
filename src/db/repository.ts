import { asc, eq, sql } from "drizzle-orm";
import { db } from "./index";
import {
  ingredients,
  ingredientSynonyms,
  recipeIngredients,
  recipes,
  recipeSteps,
} from "./schema";
import { cleanText } from "@/domain/synonyms";
import type {
  BudgetTier,
  DietaryTag,
  DishVisualStyle,
  Equipment,
  IngredientCategory,
  IngredientSuggestion,
  RecipeDetail,
  RecipeIngredientItem,
  RecipeStepItem,
  UnitType,
} from "@/domain/types";

function assembleRecipes(
  recipeRows: Array<typeof recipes.$inferSelect>,
  riRows: Array<{
    ri: typeof recipeIngredients.$inferSelect;
    ing: typeof ingredients.$inferSelect;
  }>,
  stepRows: Array<typeof recipeSteps.$inferSelect>
): RecipeDetail[] {
  const ingByRecipe = new Map<string, RecipeIngredientItem[]>();
  const allergensByRecipe = new Map<string, Set<string>>();

  for (const { ri, ing } of riRows) {
    const list = ingByRecipe.get(ri.recipeId) ?? [];
    list.push({
      id: ri.id,
      ingredientId: ing.id,
      slug: ing.slug,
      canonicalName: ing.canonicalName,
      category: ing.category as IngredientCategory,
      isPantryStaple: ing.isPantryStaple,
      allergens: ing.allergens,
      quickSubstitute: ing.quickSubstitute,
      displayGroup: ri.displayGroup,
      quantity: ri.quantity !== null ? Number(ri.quantity) : null,
      unit: ri.unit,
      unitType: ri.unitType as UnitType,
      preparationNote: ri.preparationNote,
      isOptional: ri.isOptional,
      isScalable: ri.isScalable,
      sortOrder: ri.sortOrder,
    });
    ingByRecipe.set(ri.recipeId, list);

    const aSet = allergensByRecipe.get(ri.recipeId) ?? new Set<string>();
    for (const a of ing.allergens) aSet.add(a);
    allergensByRecipe.set(ri.recipeId, aSet);
  }

  const stepsByRecipe = new Map<string, RecipeStepItem[]>();
  for (const st of stepRows) {
    const list = stepsByRecipe.get(st.recipeId) ?? [];
    list.push({
      id: st.id,
      stepNumber: st.stepNumber,
      instruction: st.instruction,
      timerSeconds: st.timerSeconds,
      timerLabel: st.timerLabel,
      tip: st.tip,
    });
    stepsByRecipe.set(st.recipeId, list);
  }

  return recipeRows.map((r) => ({
    id: r.id,
    docCode: r.docCode,
    slug: r.slug,
    title: r.title,
    subtitle: r.subtitle,
    visualStyle: r.visualStyle as DishVisualStyle,
    imageUrl: r.imageUrl,
    imageAlt: r.imageAlt,
    prepTimeMin: r.prepTimeMin,
    cookTimeMin: r.cookTimeMin,
    totalTimeMin: r.totalTimeMin,
    defaultServings: r.defaultServings,
    budgetTier: r.budgetTier as BudgetTier,
    estimatedCostIdr: r.estimatedCostIdr,
    equipment: r.equipment as Equipment[],
    dietaryTags: r.dietaryTags as DietaryTag[],
    dishTags: r.dishTags,
    allergens: Array.from(allergensByRecipe.get(r.id) ?? []),
    ingredients: (ingByRecipe.get(r.id) ?? []).sort(
      (a, b) => a.sortOrder - b.sortOrder
    ),
    steps: (stepsByRecipe.get(r.id) ?? []).sort(
      (a, b) => a.stepNumber - b.stepNumber
    ),
  }));
}

export async function getAllPublishedRecipes(): Promise<RecipeDetail[]> {
  const [recipeRows, riRows, stepRows] = await Promise.all([
    db
      .select()
      .from(recipes)
      .where(eq(recipes.isPublished, true))
      .orderBy(asc(recipes.docCode)),
    db
      .select({ ri: recipeIngredients, ing: ingredients })
      .from(recipeIngredients)
      .innerJoin(ingredients, eq(recipeIngredients.ingredientId, ingredients.id))
      .orderBy(asc(recipeIngredients.sortOrder)),
    db.select().from(recipeSteps).orderBy(asc(recipeSteps.stepNumber)),
  ]);

  return assembleRecipes(recipeRows, riRows, stepRows);
}

export async function getRecipeBySlug(
  slug: string
): Promise<RecipeDetail | null> {
  const recipeRows = await db
    .select()
    .from(recipes)
    .where(eq(recipes.slug, slug))
    .limit(1);

  if (recipeRows.length === 0) return null;
  const recipe = recipeRows[0];

  const [riRows, stepRows] = await Promise.all([
    db
      .select({ ri: recipeIngredients, ing: ingredients })
      .from(recipeIngredients)
      .innerJoin(ingredients, eq(recipeIngredients.ingredientId, ingredients.id))
      .where(eq(recipeIngredients.recipeId, recipe.id))
      .orderBy(asc(recipeIngredients.sortOrder)),
    db
      .select()
      .from(recipeSteps)
      .where(eq(recipeSteps.recipeId, recipe.id))
      .orderBy(asc(recipeSteps.stepNumber)),
  ]);

  return assembleRecipes([recipe], riRows, stepRows)[0] ?? null;
}

export async function suggestIngredientsFromDb(
  rawQuery: string,
  limit = 8
): Promise<IngredientSuggestion[]> {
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
    const rows = await db
      .select()
      .from(ingredients)
      .where(eq(ingredients.isPantryStaple, false))
      .orderBy(asc(ingredients.canonicalName));

    const bySlug = new Map(rows.map((r) => [r.slug, r]));
    const ordered = popularSlugs
      .map((s) => bySlug.get(s))
      .filter((r): r is typeof ingredients.$inferSelect => Boolean(r));

    return ordered.slice(0, limit).map((r) => ({
      slug: r.slug,
      canonicalName: r.canonicalName,
      category: r.category as IngredientCategory,
      isPantryStaple: r.isPantryStaple,
      matchedSynonym: null,
    }));
  }

  // Uses PostgreSQL pg_trgm similarity + prefix/substring matching across canonical names and synonyms
  const pattern = `%${cleaned}%`;
  const result = await db.execute<{
    slug: string;
    canonical_name: string;
    category: string;
    is_pantry_staple: boolean;
    matched_synonym: string | null;
    rank_score: number;
  }>(sql`
    SELECT DISTINCT ON (i.slug)
      i.slug,
      i.canonical_name,
      i.category,
      i.is_pantry_staple,
      CASE
        WHEN lower(i.canonical_name) LIKE ${pattern} THEN NULL
        ELSE s.term
      END AS matched_synonym,
      GREATEST(
        CASE WHEN lower(i.canonical_name) LIKE ${cleaned + "%"} THEN 2.0 ELSE 0 END,
        CASE WHEN s.normalized_term = ${cleaned} THEN 1.9 ELSE 0 END,
        CASE WHEN lower(i.canonical_name) LIKE ${pattern} THEN 1.5 ELSE 0 END,
        CASE WHEN s.normalized_term LIKE ${pattern} THEN 1.4 ELSE 0 END,
        similarity(lower(i.canonical_name), ${cleaned}),
        COALESCE(similarity(s.normalized_term, ${cleaned}), 0)
      ) AS rank_score
    FROM ingredients i
    LEFT JOIN ingredient_synonyms s ON s.ingredient_id = i.id
    WHERE
      lower(i.canonical_name) LIKE ${pattern}
      OR s.normalized_term LIKE ${pattern}
      OR similarity(lower(i.canonical_name), ${cleaned}) >= 0.25
      OR similarity(s.normalized_term, ${cleaned}) >= 0.28
    ORDER BY i.slug, rank_score DESC
  `);

  const sorted = [...result.rows]
    .sort((a, b) => Number(b.rank_score) - Number(a.rank_score))
    .slice(0, limit);

  return sorted.map((r) => ({
    slug: r.slug,
    canonicalName: r.canonical_name,
    category: r.category as IngredientCategory,
    isPantryStaple: r.is_pantry_staple,
    matchedSynonym: r.matched_synonym,
  }));
}

export async function getAllIngredientsForLookup() {
  const rows = await db
    .select()
    .from(ingredients)
    .orderBy(asc(ingredients.canonicalName));
  return rows.map((r) => ({
    slug: r.slug,
    canonicalName: r.canonicalName,
    category: r.category as IngredientCategory,
    isPantryStaple: r.isPantryStaple,
  }));
}
