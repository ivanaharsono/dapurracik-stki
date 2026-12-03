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

export interface Bm25Params {
  k1?: number;
  b?: number;
}

/**
 * Okapi BM25 probabilistik (default k1 = 1.5, b = 0.75).
 * idf_BM25(t) = ln((N - df + 0.5) / (df + 0.5) + 1)
 * lengthNorm = 1 - b + b * (|d| / avgdl)
 */
export function searchBm25(
  index: InvertedIndex,
  rawQuery: string,
  topK: TopKOption = 10,
  params: Bm25Params = {}
): IrSearchResponse {
  const k1 = params.k1 ?? 1.5;
  const b = params.b ?? 0.75;
  const startedAt = performance.now();

  const queryPreprocessing = preprocessText(rawQuery, index.preprocessOptions);
  const queryTerms = queryPreprocessing.stemmed;
  const normalizedExpression = queryTerms.join(" ");

  if (queryTerms.length === 0 || index.totalDocs === 0 || index.avgdl === 0) {
    return {
      method: "BM25",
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

  const queryTf = new Map<string, number>();
  for (const term of queryTerms) {
    queryTf.set(term, (queryTf.get(term) ?? 0) + 1);
  }

  const N = index.totalDocs;
  const avgdl = index.avgdl;
  const termBm25Idf = new Map<string, number>();
  const candidateDocs = new Set<string>();

  for (const term of queryTf.keys()) {
    const df = index.df.get(term) ?? 0;
    if (df === 0) continue;
    const idfVal = Math.log((N - df + 0.5) / (df + 0.5) + 1);
    termBm25Idf.set(term, idfVal);

    const posting = index.postings.get(term);
    if (posting) {
      for (const docCode of posting.keys()) {
        candidateDocs.add(docCode);
      }
    }
  }

  const rawHits: Array<Omit<IrSearchHit, "rank">> = [];

  for (const docCode of candidateDocs) {
    const recipe = index.recipesByDocCode.get(docCode);
    const docLen = index.docLengths.get(docCode) ?? 0;
    if (!recipe || docLen === 0) continue;

    const lengthNorm = 1 - b + b * (docLen / avgdl);
    const termBreakdown: IrTermContribution[] = [];
    const matchedTerms: string[] = [];
    let score = 0;

    for (const [term, tfQuery] of queryTf.entries()) {
      const idf = termBm25Idf.get(term);
      if (idf === undefined) continue;

      const tfDoc = index.postings.get(term)?.get(docCode) ?? 0;
      if (tfDoc === 0) continue;

      const tfNorm = (tfDoc * (k1 + 1)) / (tfDoc + k1 * lengthNorm);
      const contribution = tfQuery * idf * tfNorm;
      score += contribution;
      matchedTerms.push(term);

      termBreakdown.push({
        term,
        tfDoc,
        tfQuery,
        df: index.df.get(term) ?? 0,
        idf,
        weightDoc: tfNorm,
        weightQuery: tfQuery,
        contribution,
      });
    }

    if (score <= 0) continue;

    termBreakdown.sort((aItem, bItem) => bItem.contribution - aItem.contribution);

    rawHits.push({
      docCode,
      recipe,
      score,
      scoreLabel: `BM25 ${score.toFixed(4)}`,
      matchedTerms,
      termBreakdown,
      snippet: buildHitSnippet(recipe),
    });
  }

  const hits = sortAndSliceIrHits(rawHits, topK);

  return {
    method: "BM25",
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
