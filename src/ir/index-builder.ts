import type {
  IrSearchHit,
  RecipeDetail,
  TopKOption,
} from "@/domain/types";
import {
  buildDocumentText,
  preprocessText,
  type PreprocessOptions,
} from "./preprocessing";

export interface InvertedIndex {
  totalDocs: number;
  vocabularySize: number;
  rawVocabularySize: number;
  avgdl: number;
  preprocessOptions: Required<PreprocessOptions>;
  allDocCodes: string[];
  recipesByDocCode: Map<string, RecipeDetail>;
  /** term -> Map<docCode, tf> */
  postings: Map<string, Map<string, number>>;
  /** term -> document frequency */
  df: Map<string, number>;
  /** term -> smoothed IDF = log10(N / df) + 1 */
  idf: Map<string, number>;
  /** docCode -> Map<term, tf * idf> */
  tfIdfVectors: Map<string, Map<string, number>>;
  /** docCode -> L2 norm ||d|| */
  docNorms: Map<string, number>;
  /** docCode -> total token count |d| after preprocessing */
  docLengths: Map<string, number>;
}

/**
 * Membangun inverted index, posting list, DF, smoothed IDF = log10(N/df) + 1,
 * vektor TF-IDF, norma L2 ||d||, serta panjang dokumen & avgdl untuk BM25.
 */
export function buildInvertedIndex(
  recipes: RecipeDetail[],
  options: PreprocessOptions = {}
): InvertedIndex {
  const preprocessOptions: Required<PreprocessOptions> = {
    useNormalization: options.useNormalization ?? true,
    useStopwords: options.useStopwords ?? true,
    useStemming: options.useStemming ?? true,
  };

  const sortedRecipes = [...recipes].sort((a, b) =>
    a.docCode.localeCompare(b.docCode)
  );
  const totalDocs = sortedRecipes.length;
  const allDocCodes: string[] = [];
  const recipesByDocCode = new Map<string, RecipeDetail>();
  const postings = new Map<string, Map<string, number>>();
  const docTermFreqs = new Map<string, Map<string, number>>();
  const docLengths = new Map<string, number>();
  const rawVocab = new Set<string>();

  let totalTokens = 0;

  for (const recipe of sortedRecipes) {
    const docCode = recipe.docCode;
    allDocCodes.push(docCode);
    recipesByDocCode.set(docCode, recipe);

    const rawText = buildDocumentText(recipe);
    const trace = preprocessText(rawText, preprocessOptions);

    // Hitung raw vocabulary size (sebelum stopword & stemming) untuk statistik evaluasi
    const rawTokens = trace.caseFolded
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    for (const rt of rawTokens) rawVocab.add(rt);

    const tfMap = new Map<string, number>();
    for (const term of trace.stemmed) {
      tfMap.set(term, (tfMap.get(term) ?? 0) + 1);
    }

    docTermFreqs.set(docCode, tfMap);
    docLengths.set(docCode, trace.stemmed.length);
    totalTokens += trace.stemmed.length;

    for (const [term, tf] of tfMap.entries()) {
      let termPostings = postings.get(term);
      if (!termPostings) {
        termPostings = new Map<string, number>();
        postings.set(term, termPostings);
      }
      termPostings.set(docCode, tf);
    }
  }

  const df = new Map<string, number>();
  const idf = new Map<string, number>();

  for (const [term, termPostings] of postings.entries()) {
    const docFreq = termPostings.size;
    df.set(term, docFreq);
    idf.set(term, totalDocs > 0 ? Math.log10(totalDocs / docFreq) + 1 : 0);
  }

  const tfIdfVectors = new Map<string, Map<string, number>>();
  const docNorms = new Map<string, number>();

  for (const docCode of allDocCodes) {
    const tfMap = docTermFreqs.get(docCode)!;
    const vec = new Map<string, number>();
    let sumSq = 0;

    for (const [term, tf] of tfMap.entries()) {
      const weight = tf * (idf.get(term) ?? 0);
      vec.set(term, weight);
      sumSq += weight * weight;
    }

    tfIdfVectors.set(docCode, vec);
    docNorms.set(docCode, Math.sqrt(sumSq));
  }

  return {
    totalDocs,
    vocabularySize: postings.size,
    rawVocabularySize: rawVocab.size,
    avgdl: totalDocs > 0 ? totalTokens / totalDocs : 0,
    preprocessOptions,
    allDocCodes,
    recipesByDocCode,
    postings,
    df,
    idf,
    tfIdfVectors,
    docNorms,
    docLengths,
  };
}

/**
 * Tie-breaking deterministik 4 tingkat:
 * score DESC -> matchedTerms DESC -> totalTimeMin ASC -> docCode ASC
 */
export function sortAndSliceIrHits(
  hits: Array<Omit<IrSearchHit, "rank">>,
  topK: TopKOption
): IrSearchHit[] {
  const sorted = [...hits].sort((a, b) => {
    if (Math.abs(b.score - a.score) > 1e-12) return b.score - a.score;
    if (b.matchedTerms.length !== a.matchedTerms.length) {
      return b.matchedTerms.length - a.matchedTerms.length;
    }
    if (a.recipe.totalTimeMin !== b.recipe.totalTimeMin) {
      return a.recipe.totalTimeMin - b.recipe.totalTimeMin;
    }
    return a.docCode.localeCompare(b.docCode);
  });

  const sliced = topK > 0 ? sorted.slice(0, topK) : sorted;
  return sliced.map((hit, idx) => ({
    ...hit,
    rank: idx + 1,
  }));
}

export function buildHitSnippet(recipe: RecipeDetail): string {
  const mainIngredients = recipe.ingredients
    .slice(0, 4)
    .map((i) => i.canonicalName)
    .join(", ");
  return mainIngredients
    ? `${recipe.subtitle} Bahan utama: ${mainIngredients}.`
    : recipe.subtitle;
}
