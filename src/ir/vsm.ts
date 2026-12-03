import type {
  IrSearchHit,
  IrSearchResponse,
  IrTermContribution,
  TopKOption,
} from "@/domain/types";
import {
  buildHitSnippet,
  sortAndSliceIrHits,
  type InvertedIndex,
} from "./index-builder";
import { preprocessText } from "./preprocessing";

/**
 * Vector Space Model (VSM) dengan pembobotan TF-IDF + Cosine Similarity.
 * IDF = log10(N / df) + 1
 * Cosine(q, d) = (q · d) / (||q|| * ||d||)
 */
export function searchVsm(
  index: InvertedIndex,
  rawQuery: string,
  topK: TopKOption = 10
): IrSearchResponse {
  const startedAt = performance.now();
  const queryPreprocessing = preprocessText(rawQuery, index.preprocessOptions);
  const queryTerms = queryPreprocessing.stemmed;
  const normalizedExpression = queryTerms.join(" ");

  if (queryTerms.length === 0 || index.totalDocs === 0) {
    return {
      method: "VSM",
      rawQuery,
      normalizedExpression,
      topK,
      totalMatched: 0,
      totalCorpusDocs: index.totalDocs,
      queryPreprocessing,
      hits: [],
      elapsedMs: Number((performance.now() - startedAt).toFixed(2)),
    };
  }

  // Hitung frekuensi term query (tfQuery) dan bobot TF-IDF query
  const queryTf = new Map<string, number>();
  for (const term of queryTerms) {
    queryTf.set(term, (queryTf.get(term) ?? 0) + 1);
  }

  const queryWeights = new Map<string, number>();
  let queryNormSq = 0;

  for (const [term, tfQ] of queryTf.entries()) {
    const idfVal = index.idf.get(term) ?? 0;
    const wQ = tfQ * idfVal;
    if (wQ > 0) {
      queryWeights.set(term, wQ);
      queryNormSq += wQ * wQ;
    }
  }

  const queryNorm = Math.sqrt(queryNormSq);
  if (queryNorm === 0) {
    return {
      method: "VSM",
      rawQuery,
      normalizedExpression,
      topK,
      totalMatched: 0,
      totalCorpusDocs: index.totalDocs,
      queryPreprocessing,
      hits: [],
      elapsedMs: Number((performance.now() - startedAt).toFixed(2)),
    };
  }

  // Kumpulkan dokumen kandidat dari posting list untuk setiap term query
  const candidateDocs = new Set<string>();
  for (const term of queryWeights.keys()) {
    const posting = index.postings.get(term);
    if (!posting) continue;
    for (const docCode of posting.keys()) {
      candidateDocs.add(docCode);
    }
  }

  const rawHits: Array<Omit<IrSearchHit, "rank">> = [];

  for (const docCode of candidateDocs) {
    const recipe = index.recipesByDocCode.get(docCode);
    const docNorm = index.docNorms.get(docCode) ?? 0;
    const docVec = index.tfIdfVectors.get(docCode);
    if (!recipe || docNorm === 0 || !docVec) continue;

    const denom = queryNorm * docNorm;
    const termBreakdown: IrTermContribution[] = [];
    const matchedTerms: string[] = [];
    let dotProduct = 0;

    for (const [term, weightQuery] of queryWeights.entries()) {
      const weightDoc = docVec.get(term) ?? 0;
      if (weightDoc <= 0) continue;

      const tfDoc = index.postings.get(term)?.get(docCode) ?? 0;
      const tfQuery = queryTf.get(term) ?? 0;
      const df = index.df.get(term) ?? 0;
      const idf = index.idf.get(term) ?? 0;
      const product = weightDoc * weightQuery;
      dotProduct += product;
      matchedTerms.push(term);

      termBreakdown.push({
        term,
        tfDoc,
        tfQuery,
        df,
        idf,
        weightDoc,
        weightQuery,
        contribution: product / denom,
      });
    }

    const score = dotProduct / denom;
    if (score <= 0) continue;

    termBreakdown.sort((a, b) => b.contribution - a.contribution);

    rawHits.push({
      docCode,
      recipe,
      score,
      scoreLabel: `Cosine ${score.toFixed(4)}`,
      matchedTerms,
      termBreakdown,
      snippet: buildHitSnippet(recipe),
    });
  }

  const hits = sortAndSliceIrHits(rawHits, topK);

  return {
    method: "VSM",
    rawQuery,
    normalizedExpression,
    topK,
    totalMatched: rawHits.length,
    totalCorpusDocs: index.totalDocs,
    queryPreprocessing,
    hits,
    elapsedMs: Number((performance.now() - startedAt).toFixed(2)),
  };
}
