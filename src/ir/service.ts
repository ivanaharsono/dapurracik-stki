import {
  getAllPublishedRecipes,
  getRecipeBySlug,
  suggestIngredientsFromDb,
} from "@/db/repository";
import { rankPantryRecipes } from "@/domain/pantry-matcher";
import type {
  IngredientSuggestion,
  IrEvaluationReport,
  IrSearchResponse,
  RecipeDetail,
  RetrievalMethod,
  SearchFilterOptions,
  SearchResultPayload,
  TopKOption,
} from "@/domain/types";
import { searchBm25 } from "./bm25";
import { searchBoolean } from "./boolean-retrieval";
import {
  getSeedCorpusRecipes,
  getSeedRecipeBySlug,
  suggestSeedIngredients,
} from "./corpus-loader";
import { runIrEvaluation } from "./evaluation";
import { buildInvertedIndex, type InvertedIndex } from "./index-builder";
import { searchVsm } from "./vsm";

interface CachedIrState {
  recipes: RecipeDetail[];
  index: InvertedIndex;
  evaluationReport: IrEvaluationReport | null;
}

const globalForIr = globalThis as unknown as {
  __dapurracikIrCache?: CachedIrState;
};

export function resetIrServiceCache(): void {
  globalForIr.__dapurracikIrCache = undefined;
}

export async function loadCorpusRecipes(): Promise<RecipeDetail[]> {
  try {
    const dbRecipes = await getAllPublishedRecipes();
    if (dbRecipes.length > 0) return dbRecipes;
  } catch {
    // Fallback ke korpus seed offline jika PostgreSQL belum siap atau tidak terjangkau
  }
  return getSeedCorpusRecipes();
}

export async function getIrEngineState(): Promise<CachedIrState> {
  if (globalForIr.__dapurracikIrCache) {
    return globalForIr.__dapurracikIrCache;
  }

  const recipes = await loadCorpusRecipes();
  const index = buildInvertedIndex(recipes);
  const state: CachedIrState = {
    recipes,
    index,
    evaluationReport: null,
  };
  globalForIr.__dapurracikIrCache = state;
  return state;
}

export async function executeIrSearch(params: {
  q: string;
  method: Exclude<RetrievalMethod, "PANTRY">;
  topK: TopKOption;
}): Promise<IrSearchResponse> {
  const { index } = await getIrEngineState();

  if (params.method === "BOOLEAN") {
    return searchBoolean(index, params.q, params.topK);
  }
  if (params.method === "BM25") {
    return searchBm25(index, params.q, params.topK);
  }
  return searchVsm(index, params.q, params.topK);
}

export async function executeIrEvaluation(): Promise<IrEvaluationReport> {
  const state = await getIrEngineState();
  if (!state.evaluationReport) {
    state.evaluationReport = runIrEvaluation(state.recipes, state.index);
  }
  return state.evaluationReport;
}

export async function executePantryRecipeSearch(
  options: SearchFilterOptions
): Promise<SearchResultPayload> {
  const { recipes } = await getIrEngineState();
  return rankPantryRecipes(recipes, options);
}

export async function executeIngredientSuggest(
  q: string,
  limit = 8
): Promise<IngredientSuggestion[]> {
  try {
    const dbSuggestions = await suggestIngredientsFromDb(q, limit);
    if (dbSuggestions.length > 0 || !q.trim()) {
      return dbSuggestions;
    }
    return suggestSeedIngredients(q, limit);
  } catch {
    return suggestSeedIngredients(q, limit);
  }
}

export async function executeGetRecipeBySlug(
  slug: string
): Promise<RecipeDetail | null> {
  try {
    const dbRecipe = await getRecipeBySlug(slug);
    if (dbRecipe) return dbRecipe;
  } catch {
    // Fallback ke korpus seed jika PostgreSQL tidak terjangkau
  }
  return getSeedRecipeBySlug(slug);
}
