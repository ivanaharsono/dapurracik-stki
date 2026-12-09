import { describe, expect, it } from "vitest";
import type { RecipeDetail } from "@/domain/types";
import { buildInvertedIndex } from "../index-builder";
import { BooleanQueryError, searchBoolean } from "../boolean-retrieval";
import { searchVsm } from "../vsm";
import { searchBm25 } from "../bm25";
import { getSeedCorpusRecipes } from "../corpus-loader";

function makeToyRecipe(
  docCode: string,
  title: string,
  subtitle: string,
  totalTimeMin: number
): RecipeDetail {
  return {
    id: docCode.toLowerCase(),
    docCode,
    slug: docCode.toLowerCase(),
    title,
    subtitle,
    visualStyle: "soup-bowl",
    imageUrl: "/images/recipes/toy.svg",
    imageAlt: title,
    prepTimeMin: Math.floor(totalTimeMin / 2),
    cookTimeMin: Math.ceil(totalTimeMin / 2),
    totalTimeMin,
    defaultServings: 2,
    budgetTier: "ECONOMICAL",
    estimatedCostIdr: 10000,
    equipment: ["ONE_POT"],
    dietaryTags: ["HALAL", "DAIRY_FREE"],
    dishTags: [],
    allergens: [],
    ingredients: [],
    steps: [],
  };
}

describe("Orang 2 — IR Index Builder, Boolean, VSM (TF-IDF Cosine), and Okapi BM25", () => {
  const toyDocs: RecipeDetail[] = [
    makeToyRecipe("DOC-001", "Sup Tahu Telur", "Kuah jahe hangat", 15),
    makeToyRecipe("DOC-002", "Tumis Tahu Kecap", "Tahu goreng manis pedas", 12),
    makeToyRecipe("DOC-003", "Soto Ayam Santan", "Kuah santan kuning gurih", 25),
  ];

  it("builds inverted index, df, smoothed idf = log10(N/df)+1, TF-IDF vectors, L2 norm, and avgdl accurately", () => {
    const index = buildInvertedIndex(toyDocs);

    expect(index.totalDocs).toBe(3);
    // Check df of "tahu" (appears in DOC-001 and DOC-002 -> df = 2)
    expect(index.df.get("tahu")).toBe(2);
    expect(index.df.get("telur")).toBe(1);
    expect(index.df.get("santan")).toBe(1);

    const expectedIdfTahu = Math.log10(3 / 2) + 1;
    const expectedIdfTelur = Math.log10(3 / 1) + 1;
    expect(index.idf.get("tahu")).toBeCloseTo(expectedIdfTahu, 10);
    expect(index.idf.get("telur")).toBeCloseTo(expectedIdfTelur, 10);

    // DOC-002 has "tahu" twice ("Tumis Tahu Kecap" + "Tahu goreng manis pedas")
    const doc2Postings = index.postings.get("tahu");
    const doc2Tf = doc2Postings?.get("DOC-002");
    expect(doc2Tf).toBe(2);

    const vec2 = index.tfIdfVectors.get("DOC-002")!;
    expect(vec2.get("tahu")).toBeCloseTo(2 * expectedIdfTahu, 10);

    // Verify L2 norm ||d||
    let sumSq = 0;
    for (const w of vec2.values()) sumSq += w * w;
    expect(index.docNorms.get("DOC-002")).toBeCloseTo(Math.sqrt(sumSq), 10);

    // Verify avgdl
    const totalLen =
      (index.docLengths.get("DOC-001") ?? 0) +
      (index.docLengths.get("DOC-002") ?? 0) +
      (index.docLengths.get("DOC-003") ?? 0);
    expect(index.avgdl).toBeCloseTo(totalLen / 3, 10);
  });

  it("computes VSM TF-IDF Cosine Similarity matching manual calculation and sum of term contributions", () => {
    const index = buildInvertedIndex(toyDocs);
    const res = searchVsm(index, "tahu telur", 5);

    expect(res.method).toBe("VSM");
    expect(res.totalMatched).toBe(2);
    expect(res.hits[0].docCode).toBe("DOC-001"); // Matches both tahu and telur
    expect(res.hits[1].docCode).toBe("DOC-002"); // Matches tahu only

    // Manual math check for DOC-001 vs query "tahu telur"
    const idfTahu = Math.log10(3 / 2) + 1;
    const idfTelur = Math.log10(3 / 1) + 1;
    const normQ = Math.sqrt(idfTahu ** 2 + idfTelur ** 2);
    const normD1 = index.docNorms.get("DOC-001")!;
    const expectedDot = 1 * idfTahu * idfTahu + 1 * idfTelur * idfTelur;
    const expectedCosine = expectedDot / (normQ * normD1);

    expect(res.hits[0].score).toBeCloseTo(expectedCosine, 10);
    const contribSum = res.hits[0].termBreakdown.reduce(
      (acc, item) => acc + item.contribution,
      0
    );
    expect(contribSum).toBeCloseTo(res.hits[0].score, 10);
  });

  it("enforces deterministic 4-level tie-breaking (score DESC -> matchedTerms DESC -> totalTimeMin ASC -> docCode ASC)", () => {
    const tieDocs: RecipeDetail[] = [
      makeToyRecipe("DOC-010", "Tumis Bayam", "Sayur segar", 20),
      makeToyRecipe("DOC-005", "Cah Bayam", "Sayur segar", 10),
      makeToyRecipe("DOC-002", "Sup Bayam", "Sayur segar", 10),
    ];
    const index = buildInvertedIndex(tieDocs);
    const res = searchVsm(index, "bayam", 5);

    // Same token count, same tf=1 for bayam -> exact same cosine score -> sorted by totalTimeMin ASC then docCode ASC
    expect(res.hits.map((h) => h.docCode)).toEqual(["DOC-002", "DOC-005", "DOC-010"]);
  });

  it("computes Okapi BM25 (k1=1.5, b=0.75) matching manual calculation", () => {
    const index = buildInvertedIndex(toyDocs);
    const res = searchBm25(index, "tahu telur", 5);

    expect(res.method).toBe("BM25");
    expect(res.hits[0].docCode).toBe("DOC-001");

    const k1 = 1.5;
    const b = 0.75;
    const N = 3;
    const avgdl = index.avgdl;
    const dl1 = index.docLengths.get("DOC-001")!;
    const normLen1 = 1 - b + b * (dl1 / avgdl);

    const idfTahu = Math.log((N - 2 + 0.5) / (2 + 0.5) + 1);
    const idfTelur = Math.log((N - 1 + 0.5) / (1 + 0.5) + 1);

    const scoreTahu = idfTahu * ((1 * (k1 + 1)) / (1 + k1 * normLen1));
    const scoreTelur = idfTelur * ((1 * (k1 + 1)) / (1 + k1 * normLen1));

    expect(res.hits[0].score).toBeCloseTo(scoreTahu + scoreTelur, 10);
  });

  it("parses and evaluates Boolean queries with AND, OR, NOT, parentheses, and NOT > AND > OR precedence", () => {
    const index = buildInvertedIndex(toyDocs);

    // Precedence check: "telur OR tahu AND NOT kecap" == "telur OR (tahu AND (NOT kecap))"
    const res1 = searchBoolean(index, "telur OR tahu AND NOT kecap", 0);
    expect(res1.hits.map((h) => h.docCode)).toEqual(["DOC-001"]);

    // Parentheses override: "(tahu OR soto) AND NOT santan"
    const res2 = searchBoolean(index, "(tahu OR soto) AND NOT santan", 0);
    expect(res2.hits.map((h) => h.docCode)).toEqual(["DOC-002", "DOC-001"]); // totalTimeMin 12 < 15

    // Synonym normalization inside Boolean query: "telor AND NOT santan"
    const res3 = searchBoolean(index, "telor AND NOT santan", 0);
    expect(res3.hits.map((h) => h.docCode)).toEqual(["DOC-001"]);

    // Invalid Boolean syntax throws BooleanQueryError
    expect(() => searchBoolean(index, "tahu AND", 5)).toThrow(BooleanQueryError);
    expect(() => searchBoolean(index, "(tahu OR telur", 5)).toThrow(BooleanQueryError);
  });

  it("supports Top-5, Top-10, and All (topK = 0) on full 136-recipe corpus", () => {
    const corpus = getSeedCorpusRecipes();
    expect(corpus.length).toBeGreaterThanOrEqual(100);

    const index = buildInvertedIndex(corpus);
    const top5 = searchVsm(index, "tahu telur pedas", 5);
    const top10 = searchVsm(index, "tahu telur pedas", 10);
    const all = searchVsm(index, "tahu telur pedas", 0);

    expect(top5.hits).toHaveLength(5);
    expect(top10.hits).toHaveLength(10);
    expect(all.hits.length).toBe(all.totalMatched);
    expect(all.hits.length).toBeGreaterThan(10);
  });

  it("treats quoted multi-word Boolean phrases as conjunction tokens, not exact positional phrases", () => {
    const corpus = getSeedCorpusRecipes();
    const index = buildInvertedIndex(corpus);
    const phrase = searchBoolean(index, '"rice cooker" AND nasi', 0);
    expect(phrase.normalizedExpression).toContain("AND");
    expect(phrase.hits.length).toBeGreaterThan(0);
  });

  it("excludes recipes that actually contain an ingredient negated by Boolean NOT", () => {
    const corpus = getSeedCorpusRecipes();
    const index = buildInvertedIndex(corpus);
    const res = searchBoolean(index, "kuah AND NOT santan", 0);
    expect(res.hits.some((hit) => hit.recipe.ingredients.some((item) => item.slug === "santan"))).toBe(false);
  });
});
