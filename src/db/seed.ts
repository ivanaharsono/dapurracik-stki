import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "./index";
import {
  ingredients,
  ingredientSynonyms,
  recipeIngredients,
  recipes,
  recipeSteps,
} from "./schema";
import { SEED_INGREDIENTS, SEED_RECIPES } from "./seed-data";
import { EXTRA_INGREDIENTS, EXTRA_RECIPES } from "./seed-data-extra";
import { generateRecipeArtFiles } from "./artwork";
import { cleanText } from "@/domain/synonyms";

const ALL_INGREDIENTS = [...SEED_INGREDIENTS, ...EXTRA_INGREDIENTS];
const ALL_RECIPES = [...SEED_RECIPES, ...EXTRA_RECIPES];

function csvCell(value: string | number): string {
  const s = String(value).replace(/"/g, '""');
  return `"${s}"`;
}

async function seed() {
  console.log("Menyiapkan ekstensi & indeks PostgreSQL...");
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pg_trgm;`);
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS ingredients_name_trgm_idx ON ingredients USING gin (lower(canonical_name) gin_trgm_ops);`
  );
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS ingredient_synonyms_term_trgm_idx ON ingredient_synonyms USING gin (normalized_term gin_trgm_ops);`
  );
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS recipes_title_trgm_idx ON recipes USING gin (lower(title) gin_trgm_ops);`
  );

  console.log(`Menyemai ${ALL_INGREDIENTS.length} bahan & sinonim...`);
  const ingredientIdBySlug = new Map<string, string>();
  const ingredientNameBySlug = new Map<string, string>();

  for (const item of ALL_INGREDIENTS) {
    const [row] = await db
      .insert(ingredients)
      .values({
        slug: item.slug,
        canonicalName: item.canonicalName,
        category: item.category,
        isPantryStaple: item.isPantryStaple ?? false,
        allergens: item.allergens ?? [],
        quickSubstitute: item.quickSubstitute ?? null,
      })
      .onConflictDoUpdate({
        target: ingredients.slug,
        set: {
          canonicalName: item.canonicalName,
          category: item.category,
          isPantryStaple: item.isPantryStaple ?? false,
          allergens: item.allergens ?? [],
          quickSubstitute: item.quickSubstitute ?? null,
        },
      })
      .returning({ id: ingredients.id });

    ingredientIdBySlug.set(item.slug, row.id);
    ingredientNameBySlug.set(item.slug, item.canonicalName);

    const uniqueTerms = new Set([item.canonicalName, ...item.synonyms]);
    for (const term of uniqueTerms) {
      const normalized = cleanText(term);
      if (!normalized) continue;
      await db
        .insert(ingredientSynonyms)
        .values({
          ingredientId: row.id,
          term,
          normalizedTerm: normalized,
        })
        .onConflictDoNothing({ target: ingredientSynonyms.normalizedTerm });
    }
  }

  console.log(`Menyemai ${ALL_RECIPES.length} resep terkurasi (DOC-001..DOC-${String(ALL_RECIPES.length).padStart(3, "0")})...`);
  const exportedDataset = [];

  for (let rIdx = 0; rIdx < ALL_RECIPES.length; rIdx++) {
    const r = ALL_RECIPES[rIdx];
    const docCode = `DOC-${String(rIdx + 1).padStart(3, "0")}`;
    const totalTimeMin = r.prepTimeMin + r.cookTimeMin;
    const imageUrl = `/images/recipes/${r.slug}.svg`;
    const imageAlt = `Ilustrasi hidangan ${r.title}`;

    const [recipeRow] = await db
      .insert(recipes)
      .values({
        docCode,
        slug: r.slug,
        title: r.title,
        subtitle: r.subtitle,
        visualStyle: r.visualStyle,
        imageUrl,
        imageAlt,
        prepTimeMin: r.prepTimeMin,
        cookTimeMin: r.cookTimeMin,
        totalTimeMin,
        defaultServings: r.defaultServings,
        budgetTier: r.budgetTier,
        estimatedCostIdr: r.estimatedCostIdr,
        equipment: r.equipment,
        dietaryTags: r.dietaryTags,
        dishTags: r.dishTags,
        isPublished: true,
      })
      .onConflictDoUpdate({
        target: recipes.slug,
        set: {
          docCode,
          title: r.title,
          subtitle: r.subtitle,
          visualStyle: r.visualStyle,
          imageUrl,
          imageAlt,
          prepTimeMin: r.prepTimeMin,
          cookTimeMin: r.cookTimeMin,
          totalTimeMin,
          defaultServings: r.defaultServings,
          budgetTier: r.budgetTier,
          estimatedCostIdr: r.estimatedCostIdr,
          equipment: r.equipment,
          dietaryTags: r.dietaryTags,
          dishTags: r.dishTags,
          isPublished: true,
        },
      })
      .returning({ id: recipes.id });

    await db
      .delete(recipeIngredients)
      .where(eq(recipeIngredients.recipeId, recipeRow.id));
    await db
      .delete(recipeSteps)
      .where(eq(recipeSteps.recipeId, recipeRow.id));

    for (let idx = 0; idx < r.ingredients.length; idx++) {
      const ing = r.ingredients[idx];
      const ingredientId = ingredientIdBySlug.get(ing.slug);
      if (!ingredientId) {
        throw new Error(
          `Ingredient slug "${ing.slug}" referenced by "${r.slug}" not found`
        );
      }

      await db.insert(recipeIngredients).values({
        recipeId: recipeRow.id,
        ingredientId,
        displayGroup: ing.displayGroup ?? "Bahan Utama",
        quantity: ing.quantity !== null ? String(ing.quantity) : null,
        unit: ing.unit,
        unitType: ing.unitType,
        preparationNote: ing.preparationNote ?? null,
        isOptional: ing.isOptional ?? false,
        isScalable: ing.isScalable ?? ing.unitType !== "TO_TASTE",
        sortOrder: idx + 1,
      });
    }

    for (let idx = 0; idx < r.steps.length; idx++) {
      const st = r.steps[idx];
      await db.insert(recipeSteps).values({
        recipeId: recipeRow.id,
        stepNumber: idx + 1,
        instruction: st.instruction,
        timerSeconds: st.timerSeconds ?? null,
        timerLabel: st.timerLabel ?? null,
        tip: st.tip ?? null,
      });
    }

    const ingredientNames = r.ingredients.map(
      (i) => ingredientNameBySlug.get(i.slug) ?? i.slug
    );
    const fullText = [
      r.title,
      r.subtitle,
      `Bahan: ${ingredientNames.join(", ")}.`,
      `Langkah: ${r.steps.map((s) => s.instruction).join(" ")}`,
      `Tag: ${r.dishTags.join(", ")}.`,
    ].join(" ");

    exportedDataset.push({
      doc_id: docCode,
      slug: r.slug,
      title: r.title,
      subtitle: r.subtitle,
      total_time_min: totalTimeMin,
      budget_tier: r.budgetTier,
      estimated_cost_idr: r.estimatedCostIdr,
      equipment: r.equipment.join(";"),
      dietary_tags: r.dietaryTags.join(";"),
      dish_tags: r.dishTags.join(";"),
      ingredients: ingredientNames.join(";"),
      content: fullText,
    });
  }

  generateRecipeArtFiles(
    ALL_RECIPES.map((r) => ({
      slug: r.slug,
      title: r.title,
      visualStyle: r.visualStyle,
      accentColor: r.accentColor,
    })),
    path.join(process.cwd(), "public")
  );

  // Export standalone reproducible dataset files (JSON + CSV) for UAS submission
  const datasetDir = path.join(process.cwd(), "dataset");
  fs.mkdirSync(datasetDir, { recursive: true });
  fs.writeFileSync(
    path.join(datasetDir, "dapurracik_recipes_corpus.json"),
    JSON.stringify(exportedDataset, null, 2),
    "utf8"
  );

  const headers = Object.keys(exportedDataset[0]);
  const csvLines = [
    headers.join(","),
    ...exportedDataset.map((row) =>
      headers
        .map((h) => csvCell(row[h as keyof typeof row] as string | number))
        .join(",")
    ),
  ];
  fs.writeFileSync(
    path.join(datasetDir, "dapurracik_recipes_corpus.csv"),
    csvLines.join("\n"),
    "utf8"
  );

  console.log(
    `Selesai! ${ALL_RECIPES.length} resep (${ALL_INGREDIENTS.length} bahan), ilustrasi SVG, dan dataset JSON/CSV siap digunakan.`
  );
}

seed()
  .catch((err) => {
    console.error("Seed gagal:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
