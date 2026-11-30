export type Equipment = "ONE_POT" | "RICE_COOKER" | "AIR_FRYER" | "NO_STOVE";

export type DietaryTag = "HALAL" | "VEGETARIAN" | "DAIRY_FREE" | "LOW_CARB";

export type BudgetTier = "ECONOMICAL" | "STANDARD" | "SPECIAL";

export type DurationBucket = "UNDER_15" | "UNDER_30" | "OVER_30";

export type UnitType = "MASS" | "VOLUME" | "COUNT" | "TO_TASTE";

export type IngredientCategory =
  | "protein"
  | "sayur"
  | "bumbu"
  | "karbohidrat"
  | "susu_olahan"
  | "lainnya";

export type DishVisualStyle =
  | "soup-bowl"
  | "stir-fry"
  | "rice-bowl"
  | "crispy-plate"
  | "noodle-bowl"
  | "fresh-salad"
  | "egg-skillet";

export interface IngredientRecord {
  id: string;
  slug: string;
  canonicalName: string;
  category: IngredientCategory;
  isPantryStaple: boolean;
  allergens: string[];
  quickSubstitute: string | null;
  synonyms: string[];
}

export interface RecipeIngredientItem {
  id: string;
  ingredientId: string;
  slug: string;
  canonicalName: string;
  category: IngredientCategory;
  isPantryStaple: boolean;
  allergens: string[];
  quickSubstitute: string | null;
  displayGroup: string;
  quantity: number | null;
  unit: string | null;
  unitType: UnitType;
  preparationNote: string | null;
  isOptional: boolean;
  isScalable: boolean;
  sortOrder: number;
}

export interface RecipeStepItem {
  id: string;
  stepNumber: number;
  instruction: string;
  timerSeconds: number | null;
  timerLabel: string | null;
  tip: string | null;
}

export interface RecipeDetail {
  id: string;
  docCode: string;
  slug: string;
  title: string;
  subtitle: string;
  visualStyle: DishVisualStyle;
  imageUrl: string;
  imageAlt: string;
  prepTimeMin: number;
  cookTimeMin: number;
  totalTimeMin: number;
  defaultServings: number;
  budgetTier: BudgetTier;
  estimatedCostIdr: number;
  equipment: Equipment[];
  dietaryTags: DietaryTag[];
  dishTags: string[];
  allergens: string[];
  ingredients: RecipeIngredientItem[];
  steps: RecipeStepItem[];
}

export interface MissingIngredientInfo {
  slug: string;
  canonicalName: string;
  quickSubstitute: string | null;
}

export interface RankedRecipe {
  recipe: RecipeDetail;
  matchPercentage: number | null;
  matchedCount: number;
  totalScoredCount: number;
  matchedSlugs: string[];
  missingIngredients: MissingIngredientInfo[];
  textScore: number;
}

export interface ParsedIntent {
  rawQuery: string;
  keywords: string[];
  maxTimeMinutes: number | null;
  durationBucket: DurationBucket | null;
  equipment: Equipment[];
  dietary: DietaryTag[];
  budget: BudgetTier | null;
  excludeIngredientSlugs: string[];
  extractedPantrySlugs: string[];
}

export interface SearchFilterOptions {
  pantrySlugs: string[];
  query: string;
  duration: DurationBucket | null;
  maxTimeMinutes: number | null;
  equipment: Equipment[];
  dietary: DietaryTag[];
  budget: BudgetTier | null;
  excludeIngredientSlugs: string[];
  assumeStaples: boolean;
}

export interface SearchResultPayload {
  items: RankedRecipe[];
  fallback: {
    tier: "NEAR_MATCH" | "RELAXED_FILTERS";
    reason: string;
    relaxedFilters: string[];
    items: RankedRecipe[];
  } | null;
  parsedIntent: ParsedIntent;
  totalMatches: number;
  elapsedMs?: number;
}

export type RetrievalMethod = "VSM" | "BOOLEAN" | "BM25" | "PANTRY";
export type TopKOption = 5 | 10 | 0;

export interface PreprocessingTrace {
  raw: string;
  caseFolded: string;
  normalized: string;
  tokens: string[];
  withoutStopwords: string[];
  stemmed: string[];
}

export interface IrTermContribution {
  term: string;
  tfDoc: number;
  tfQuery: number;
  df: number;
  idf: number;
  weightDoc: number;
  weightQuery: number;
  contribution: number;
}

export interface IrSearchHit {
  rank: number;
  docCode: string;
  recipe: RecipeDetail;
  score: number;
  scoreLabel: string;
  matchedTerms: string[];
  termBreakdown: IrTermContribution[];
  snippet: string;
}

export interface IrSearchResponse {
  method: Exclude<RetrievalMethod, "PANTRY">;
  rawQuery: string;
  normalizedExpression: string;
  topK: TopKOption;
  totalMatched: number;
  totalCorpusDocs: number;
  queryPreprocessing: PreprocessingTrace;
  hits: IrSearchHit[];
  elapsedMs: number;
}

export interface IrEvalQueryDetail {
  queryId: string;
  query: string;
  booleanQuery: string;
  description: string;
  relevantDocCodes: string[];
  retrievedTop10: Array<{
    rank: number;
    docCode: string;
    title: string;
    score: number;
    isRelevant: boolean;
  }>;
  precisionAt5: number;
  precisionAt10: number;
  recallAt10: number;
  averagePrecision: number;
  reciprocalRank: number;
  totalRetrieved: number;
}

export interface IrModelSummary {
  modelKey: "VSM" | "BM25" | "VSM_NO_PREPROC" | "BOOLEAN";
  modelName: string;
  meanPrecisionAt5: number;
  meanPrecisionAt10: number;
  meanRecallAt10: number;
  map: number;
  mrr: number;
  avgRetrievedCount: number;
  perQuery: IrEvalQueryDetail[];
}

export interface IrEvaluationReport {
  corpusStats: {
    totalDocs: number;
    vocabularySize: number;
    avgTokensPerDoc: number;
    rawVocabularySize: number;
  };
  models: IrModelSummary[];
  samplePreprocessing: {
    docCode: string;
    title: string;
    trace: PreprocessingTrace;
  };
}

export interface IngredientSuggestion {
  slug: string;
  canonicalName: string;
  category: IngredientCategory;
  isPantryStaple: boolean;
  matchedSynonym: string | null;
}

export interface ScaledIngredientResult {
  quantity: number | null;
  displayQuantity: string;
  unit: string | null;
  isApproximate: boolean;
}

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  ONE_POT: "1 Panci",
  RICE_COOKER: "Rice Cooker",
  AIR_FRYER: "Air Fryer",
  NO_STOVE: "Tanpa Kompor",
};

export const DIETARY_LABELS: Record<DietaryTag, string> = {
  HALAL: "Halal",
  VEGETARIAN: "Vegetarian",
  DAIRY_FREE: "Bebas Susu",
  LOW_CARB: "Rendah Karbo",
};

export const BUDGET_LABELS: Record<BudgetTier, string> = {
  ECONOMICAL: "Ekonomis",
  STANDARD: "Standar",
  SPECIAL: "Spesial",
};

export const DURATION_LABELS: Record<DurationBucket, string> = {
  UNDER_15: "< 15 mnt",
  UNDER_30: "< 30 mnt",
  OVER_30: "> 30 mnt",
};
