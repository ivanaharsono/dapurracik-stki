import { describe, expect, it } from "vitest";
import { getSeedCorpusRecipes } from "../corpus-loader";
import {
  BENCHMARK_QUERIES,
  computeQueryMetrics,
  runIrEvaluation,
} from "../evaluation";

describe("Orang 2 — 12-Query IR Evaluation (P@5, P@10, R@10, AP, MAP, MRR)", () => {
  it("computes P@5, P@10, R@10, AP, and RR accurately against manual math", () => {
    // Relevant = {D1, D3, D5, D8} (4 docs)
    // Retrieved = [D2, D1, D3, D4, D5, D6, D7, D8, D9, D10]
    // Ranks of relevant docs:
    // - D1 at rank 2 -> P@2 = 1/2 = 0.5
    // - D3 at rank 3 -> P@3 = 2/3
    // - D5 at rank 5 -> P@5 = 3/5 = 0.6
    // - D8 at rank 8 -> P@8 = 4/8 = 0.5
    // AP = (0.5 + 2/3 + 0.6 + 0.5) / 4 = 2.266666... / 4 = 0.566666...
    // P@5 = 3/5 = 0.6, P@10 = 4/10 = 0.4, R@10 = 4/4 = 1.0, RR = 1/2 = 0.5
    const m = computeQueryMetrics(
      ["D2", "D1", "D3", "D4", "D5", "D6", "D7", "D8", "D9", "D10"],
      ["D1", "D3", "D5", "D8"]
    );

    expect(m.precisionAt5).toBeCloseTo(0.6, 10);
    expect(m.precisionAt10).toBeCloseTo(0.4, 10);
    expect(m.recallAt10).toBeCloseTo(1.0, 10);
    expect(m.reciprocalRank).toBeCloseTo(0.5, 10);
    expect(m.averagePrecision).toBeCloseTo((0.5 + 2 / 3 + 0.6 + 0.5) / 4, 10);
  });

  it("evaluates all 12 benchmark queries across 4 models and meets KPI targets", () => {
    expect(BENCHMARK_QUERIES).toHaveLength(12);
    const corpus = getSeedCorpusRecipes();
    const report = runIrEvaluation(corpus);

    expect(report.corpusStats.totalDocs).toBe(corpus.length);
    expect(report.models.map((m) => m.modelKey)).toEqual([
      "VSM",
      "BM25",
      "VSM_NO_PREPROC",
      "BOOLEAN",
    ]);

    const vsm = report.models.find((m) => m.modelKey === "VSM")!;
    const bm25 = report.models.find((m) => m.modelKey === "BM25")!;
    const noPre = report.models.find((m) => m.modelKey === "VSM_NO_PREPROC")!;

    expect(vsm.perQuery).toHaveLength(12);
    expect(vsm.meanPrecisionAt5).toBeGreaterThanOrEqual(0.8);
    expect(vsm.map).toBeGreaterThanOrEqual(0.75);
    expect(bm25.meanPrecisionAt5).toBeGreaterThanOrEqual(0.8);
    expect(bm25.map).toBeGreaterThanOrEqual(0.75);
    expect(vsm.map).toBeGreaterThan(noPre.map);
  });
});
