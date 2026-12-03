import type {
  IrEvalQueryDetail,
  IrEvaluationReport,
  IrModelSummary,
  IrSearchHit,
  RecipeDetail,
} from "@/domain/types";
import { searchBm25 } from "./bm25";
import { searchBoolean } from "./boolean-retrieval";
import { buildInvertedIndex, type InvertedIndex } from "./index-builder";
import { preprocessText } from "./preprocessing";
import { searchVsm } from "./vsm";

export interface EvalBenchmarkQuery {
  queryId: string;
  query: string;
  booleanQuery: string;
  description: string;
  relevantDocCodes: string[];
}

export const BENCHMARK_QUERIES: EvalBenchmarkQuery[] = [
  {
    queryId: "Q01",
    query: "sup tahu telur jahe bening",
    booleanQuery: "sup AND (tahu OR telur OR jahe) AND bening",
    description: "Sup bening hangat berbahan tahu, telur, atau jahe",
    relevantDocCodes: [
      "DOC-002",
      "DOC-033",
      "DOC-039",
      "DOC-046",
      "DOC-048",
      "DOC-114",
      "DOC-122",
      "DOC-129",
    ],
  },
  {
    queryId: "Q02",
    query: "telor brambang cabe kecap",
    booleanQuery: "telor AND brambang AND cabe",
    description: "Uji sinonim lokal (telor, brambang, cabe) pada olahan telur berbumbu",
    relevantDocCodes: [
      "DOC-001",
      "DOC-004",
      "DOC-008",
      "DOC-009",
      "DOC-032",
      "DOC-060",
      "DOC-070",
    ],
  },
  {
    queryId: "Q03",
    query: "nasi rice cooker gurih",
    booleanQuery: '"rice cooker" AND (nasi OR beras)',
    description: "Olahan nasi dan bubur praktis menggunakan rice cooker",
    relevantDocCodes: [
      "DOC-021",
      "DOC-022",
      "DOC-023",
      "DOC-030",
      "DOC-072",
      "DOC-073",
      "DOC-074",
      "DOC-075",
      "DOC-076",
      "DOC-083",
    ],
  },
  {
    queryId: "Q04",
    query: "panggang renyah air fryer",
    booleanQuery: '"air fryer" AND renyah',
    description: "Hidangan panggang renyah menggunakan air fryer",
    relevantDocCodes: [
      "DOC-017",
      "DOC-018",
      "DOC-019",
      "DOC-020",
      "DOC-085",
      "DOC-086",
      "DOC-089",
      "DOC-090",
      "DOC-131",
    ],
  },
  {
    queryId: "Q05",
    query: "salad segar timun tanpa kompor",
    booleanQuery: '"tanpa kompor" AND timun',
    description: "Menu segar tanpa kompor berbahan mentimun / salad",
    relevantDocCodes: [
      "DOC-015",
      "DOC-016",
      "DOC-096",
      "DOC-097",
      "DOC-100",
      "DOC-101",
      "DOC-105",
      "DOC-132",
    ],
  },
  {
    queryId: "Q06",
    query: "kuah santan tradisional gurih",
    booleanQuery: "santan AND (kuah OR nasi)",
    description: "Masakan Nusantara berbumbu santan",
    relevantDocCodes: [
      "DOC-027",
      "DOC-028",
      "DOC-037",
      "DOC-044",
      "DOC-072",
      "DOC-073",
      "DOC-112",
      "DOC-115",
      "DOC-133",
    ],
  },
  {
    queryId: "Q07",
    query: "tempe tahu kecap manis",
    booleanQuery: "(tempe OR tahu) AND kecap AND manis",
    description: "Lauk tempe atau tahu berbumbu kecap manis",
    relevantDocCodes: ["DOC-001", "DOC-007", "DOC-055", "DOC-108", "DOC-127"],
  },
  {
    queryId: "Q08",
    query: "jamur tiram tumis sup",
    booleanQuery: "jamur AND tiram",
    description: "Beragam olahan jamur tiram tumis maupun berkuah",
    relevantDocCodes: [
      "DOC-012",
      "DOC-046",
      "DOC-047",
      "DOC-075",
      "DOC-083",
      "DOC-090",
      "DOC-120",
      "DOC-125",
      "DOC-134",
    ],
  },
  {
    queryId: "Q09",
    query: "mi kwetiau bihun kuah goreng",
    booleanQuery: "mi OR kwetiau OR bihun",
    description: "Aneka hidangan mi, kwetiau, dan bihun",
    relevantDocCodes: [
      "DOC-008",
      "DOC-024",
      "DOC-031",
      "DOC-041",
      "DOC-047",
      "DOC-049",
      "DOC-077",
      "DOC-078",
      "DOC-079",
      "DOC-080",
      "DOC-084",
    ],
  },
  {
    queryId: "Q10",
    query: "ikan tongkol kembung kemangi",
    booleanQuery: "ikan AND (kembung OR tongkol OR salmon OR lele)",
    description: "Aneka masakan ikan Nusantara (tongkol, kembung, lele, salmon)",
    relevantDocCodes: [
      "DOC-040",
      "DOC-051",
      "DOC-064",
      "DOC-074",
      "DOC-081",
      "DOC-086",
      "DOC-087",
      "DOC-107",
      "DOC-129",
    ],
  },
  {
    queryId: "Q11",
    query: "udang cumi saus tiram",
    booleanQuery: "(udang OR cumi) AND NOT santan",
    description: "Olahan seafood udang dan cumi tanpa santan",
    relevantDocCodes: [
      "DOC-025",
      "DOC-030",
      "DOC-047",
      "DOC-052",
      "DOC-054",
      "DOC-065",
      "DOC-077",
      "DOC-118",
      "DOC-121",
      "DOC-134",
      "DOC-135",
    ],
  },
  {
    queryId: "Q12",
    query: "pisang alpukat madu oatmeal tanpa kompor",
    booleanQuery: '"tanpa kompor" AND (pisang OR alpukat)',
    description: "Sarapan dan camilan sehat buah/oatmeal tanpa kompor",
    relevantDocCodes: [
      "DOC-013",
      "DOC-014",
      "DOC-098",
      "DOC-099",
      "DOC-102",
      "DOC-132",
    ],
  },
];

export interface QueryMetricsResult {
  precisionAt5: number;
  precisionAt10: number;
  recallAt10: number;
  averagePrecision: number;
  reciprocalRank: number;
}

/**
 * Menghitung metrik evaluasi IR standar: P@5, P@10, R@10, Average Precision (AP), dan Reciprocal Rank (RR).
 */
export function computeQueryMetrics(
  retrievedDocCodes: string[],
  relevantDocCodes: string[]
): QueryMetricsResult {
  const relevantSet = new Set(relevantDocCodes);
  const totalRelevant = relevantSet.size;
  if (totalRelevant === 0) {
    return {
      precisionAt5: 0,
      precisionAt10: 0,
      recallAt10: 0,
      averagePrecision: 0,
      reciprocalRank: 0,
    };
  }

  let relAt5 = 0;
  let relAt10 = 0;
  let relevantSoFar = 0;
  let apSum = 0;
  let reciprocalRank = 0;

  for (let i = 0; i < retrievedDocCodes.length; i++) {
    const rank = i + 1;
    if (relevantSet.has(retrievedDocCodes[i])) {
      relevantSoFar++;
      if (rank <= 5) relAt5++;
      if (rank <= 10) relAt10++;
      if (reciprocalRank === 0) reciprocalRank = 1 / rank;
      apSum += relevantSoFar / rank;
    }
  }

  return {
    precisionAt5: relAt5 / 5,
    precisionAt10: relAt10 / 10,
    recallAt10: relAt10 / totalRelevant,
    averagePrecision: apSum / totalRelevant,
    reciprocalRank,
  };
}

function round4(val: number): number {
  return Number(val.toFixed(4));
}

function evaluateScenario(
  modelKey: IrModelSummary["modelKey"],
  modelName: string,
  queries: EvalBenchmarkQuery[],
  runSearch: (q: EvalBenchmarkQuery) => IrSearchHit[]
): IrModelSummary {
  const perQuery: IrEvalQueryDetail[] = [];

  for (const q of queries) {
    const hits = runSearch(q);
    const retrievedCodes = hits.map((h) => h.docCode);
    const relevantSet = new Set(q.relevantDocCodes);
    const metrics = computeQueryMetrics(retrievedCodes, q.relevantDocCodes);

    perQuery.push({
      queryId: q.queryId,
      query: q.query,
      booleanQuery: q.booleanQuery,
      description: q.description,
      relevantDocCodes: q.relevantDocCodes,
      retrievedTop10: hits.slice(0, 10).map((h) => ({
        rank: h.rank,
        docCode: h.docCode,
        title: h.recipe.title,
        score: round4(h.score),
        isRelevant: relevantSet.has(h.docCode),
      })),
      precisionAt5: round4(metrics.precisionAt5),
      precisionAt10: round4(metrics.precisionAt10),
      recallAt10: round4(metrics.recallAt10),
      averagePrecision: round4(metrics.averagePrecision),
      reciprocalRank: round4(metrics.reciprocalRank),
      totalRetrieved: hits.length,
    });
  }

  const n = perQuery.length || 1;
  const mean = (fn: (item: IrEvalQueryDetail) => number) =>
    round4(perQuery.reduce((acc, item) => acc + fn(item), 0) / n);

  return {
    modelKey,
    modelName,
    meanPrecisionAt5: mean((d) => d.precisionAt5),
    meanPrecisionAt10: mean((d) => d.precisionAt10),
    meanRecallAt10: mean((d) => d.recallAt10),
    map: mean((d) => d.averagePrecision),
    mrr: mean((d) => d.reciprocalRank),
    avgRetrievedCount: round4(
      perQuery.reduce((acc, d) => acc + d.totalRetrieved, 0) / n
    ),
    perQuery,
  };
}

export function runIrEvaluation(
  recipes: RecipeDetail[],
  precomputedFullIndex?: InvertedIndex
): IrEvaluationReport {
  const fullIndex = precomputedFullIndex ?? buildInvertedIndex(recipes);
  const noPreprocIndex = buildInvertedIndex(recipes, {
    useNormalization: false,
    useStopwords: false,
    useStemming: false,
  });

  const vsmFull = evaluateScenario(
    "VSM",
    "VSM (TF-IDF + Cosine, Preprocessing 5 Tahap)",
    BENCHMARK_QUERIES,
    (q) => searchVsm(fullIndex, q.query, 0).hits
  );

  const bm25 = evaluateScenario(
    "BM25",
    "Okapi BM25 (k1 = 1.5, b = 0.75)",
    BENCHMARK_QUERIES,
    (q) => searchBm25(fullIndex, q.query, 0).hits
  );

  const vsmNoPreproc = evaluateScenario(
    "VSM_NO_PREPROC",
    "VSM Tanpa Preprocessing (Ablation)",
    BENCHMARK_QUERIES,
    (q) => searchVsm(noPreprocIndex, q.query, 0).hits
  );

  const booleanModel = evaluateScenario(
    "BOOLEAN",
    "Boolean Retrieval (AND / OR / NOT)",
    BENCHMARK_QUERIES,
    (q) => searchBoolean(fullIndex, q.booleanQuery, 0).hits
  );

  const sampleDoc = recipes[0];
  const sampleRaw = sampleDoc
    ? `${sampleDoc.title}. ${sampleDoc.subtitle} Bahan: ${sampleDoc.ingredients
        .slice(0, 5)
        .map((i) => i.canonicalName)
        .join(", ")}.`
    : "Tumisan cabe rawit, brambang, dan telor yang berkuah.";

  return {
    corpusStats: {
      totalDocs: fullIndex.totalDocs,
      vocabularySize: fullIndex.vocabularySize,
      avgTokensPerDoc: Number(fullIndex.avgdl.toFixed(2)),
      rawVocabularySize: fullIndex.rawVocabularySize,
    },
    models: [vsmFull, bm25, vsmNoPreproc, booleanModel],
    samplePreprocessing: {
      docCode: sampleDoc?.docCode ?? "DOC-001",
      title: sampleDoc?.title ?? "Contoh Dokumen",
      trace: preprocessText(sampleRaw),
    },
  };
}
