import fs from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { pool } from "../index";
import {
  getAllPublishedRecipes,
  getRecipeBySlug,
  suggestIngredientsFromDb,
} from "../repository";

afterAll(async () => {
  await pool.end();
});

describe("Orang 1 — PostgreSQL curated recipe repository", () => {
  it("contains >= 100 curated recipes, 4 equipment types, 4 dietary tags, SVG art, and JSON/CSV exports", async () => {
    const recipes = await getAllPublishedRecipes();
    expect(recipes.length).toBeGreaterThanOrEqual(100);

    const fastMenus = recipes.filter((r) => r.totalTimeMin <= 20);
    expect(fastMenus.length).toBeGreaterThanOrEqual(40);

    const seenDocCodes = new Set<string>();
    const seenEquipment = new Set<string>();
    const seenDietary = new Set<string>();

    for (const r of recipes) {
      expect(r.docCode).toMatch(/^DOC-\d{3}$/);
      expect(seenDocCodes.has(r.docCode)).toBe(false);
      seenDocCodes.add(r.docCode);
      for (const eq of r.equipment) seenEquipment.add(eq);
      for (const dt of r.dietaryTags) seenDietary.add(dt);

      expect(r.ingredients.length).toBeGreaterThanOrEqual(3);
      expect(r.steps.length).toBeGreaterThanOrEqual(2);
      expect(r.estimatedCostIdr).toBeGreaterThan(0);
      const svgPath = path.join(process.cwd(), "public", r.imageUrl);
      expect(fs.existsSync(svgPath)).toBe(true);
    }

    for (const eq of ["ONE_POT", "RICE_COOKER", "AIR_FRYER", "NO_STOVE"]) {
      expect(seenEquipment.has(eq)).toBe(true);
    }
    for (const dt of ["HALAL", "VEGETARIAN", "DAIRY_FREE", "LOW_CARB"]) {
      expect(seenDietary.has(dt)).toBe(true);
    }

    const jsonCorpusPath = path.join(process.cwd(), "dataset", "dapurracik_recipes_corpus.json");
    const csvCorpusPath = path.join(process.cwd(), "dataset", "dapurracik_recipes_corpus.csv");
    expect(fs.existsSync(jsonCorpusPath)).toBe(true);
    expect(fs.existsSync(csvCorpusPath)).toBe(true);

    const exportedJson = JSON.parse(fs.readFileSync(jsonCorpusPath, "utf-8"));
    expect(exportedJson.totalDocuments ?? exportedJson.length).toBe(recipes.length);
  });

  it("supports pg_trgm Indonesian synonym & typo autocomplete in PostgreSQL", async () => {
    const cabeSuggestions = await suggestIngredientsFromDb("cabe", 5);
    expect(cabeSuggestions.some((s) => s.slug === "cabai-rawit")).toBe(true);

    const brambangSuggestions = await suggestIngredientsFromDb("brambang", 5);
    expect(brambangSuggestions[0]?.slug).toBe("bawang-merah");

    const telorSuggestions = await suggestIngredientsFromDb("telor", 5);
    expect(telorSuggestions[0]?.slug).toBe("telur");
  });

  it("fetches single recipe detail by slug cleanly", async () => {
    const detail = await getRecipeBySlug("tumis-tahu-telur-kecap");
    expect(detail).not.toBeNull();
    expect(detail?.steps.some((s) => (s.timerSeconds ?? 0) > 0)).toBe(true);
    expect(await getRecipeBySlug("tidak-ada-slug")).toBeNull();
  });
});
