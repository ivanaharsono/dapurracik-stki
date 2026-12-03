import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as getIrSearch } from "../ir/search/route";
import { GET as getIrEvaluate } from "../ir/evaluate/route";
import { GET as getRecipeSearch } from "../recipes/search/route";
import { GET as getIngredientSuggest } from "../ingredients/suggest/route";
import { GET as getRecipeDetail } from "../recipes/[slug]/route";

describe("Orang 2 — 5 Zod-Validated API Route Handlers", () => {
  it("GET /api/ir/search supports VSM, BM25, BOOLEAN, topK, and rejects invalid Zod/Boolean queries", async () => {
    const vsmReq = new NextRequest(
      "http://localhost:3000/api/ir/search?q=sup+tahu+telur+jahe&method=VSM&topK=5"
    );
    const vsmRes = await getIrSearch(vsmReq);
    expect(vsmRes.status).toBe(200);
    const vsmBody = await vsmRes.json();
    expect(vsmBody.method).toBe("VSM");
    expect(vsmBody.hits.length).toBeLessThanOrEqual(5);
    expect(vsmBody.hits[0].docCode).toBe("DOC-002");

    const bm25Req = new NextRequest(
      "http://localhost:3000/api/ir/search?q=cabe+brambang+telor&method=BM25&topK=10"
    );
    const bm25Res = await getIrSearch(bm25Req);
    expect(bm25Res.status).toBe(200);
    const bm25Body = await bm25Res.json();
    expect(bm25Body.method).toBe("BM25");
    expect(bm25Body.queryPreprocessing.stemmed).toEqual(
      expect.arrayContaining(["cabai", "bawang", "merah", "telur"])
    );

    const badTopK = new NextRequest(
      "http://localhost:3000/api/ir/search?q=tahu&method=VSM&topK=99"
    );
    expect((await getIrSearch(badTopK)).status).toBe(400);

    const badBool = new NextRequest(
      "http://localhost:3000/api/ir/search?q=tahu+AND&method=BOOLEAN"
    );
    const badBoolRes = await getIrSearch(badBool);
    expect(badBoolRes.status).toBe(400);
    expect((await badBoolRes.json()).error.code).toBe("INVALID_BOOLEAN_QUERY");
  });

  it("GET /api/ir/evaluate returns corpusStats and 4 evaluated IR models", async () => {
    const res = await getIrEvaluate();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.corpusStats.totalDocs).toBeGreaterThanOrEqual(100);
    expect(body.models).toHaveLength(4);
    expect(body.models.map((m: { modelKey: string }) => m.modelKey)).toEqual([
      "VSM",
      "BM25",
      "VSM_NO_PREPROC",
      "BOOLEAN",
    ]);
  });

  it("GET /api/recipes/search filters pantry, smart filters, and validates params with Zod", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/recipes/search?pantry=telur,tahu-putih&duration=UNDER_15&diet=HALAL&assumeStaples=1"
    );
    const res = await getRecipeSearch(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items.length).toBeGreaterThan(0);
    expect(body.pagination.page).toBe(1);
    expect(body.elapsedMs).toBeGreaterThanOrEqual(0);

    const badReq = new NextRequest(
      "http://localhost:3000/api/recipes/search?duration=INVALID_BUCKET"
    );
    expect((await getRecipeSearch(badReq)).status).toBe(400);
  });

  it("GET /api/ingredients/suggest returns matching ingredients including Indonesian synonyms", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/ingredients/suggest?q=cabe&limit=5"
    );
    const res = await getIngredientSuggest(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(
      body.data.some((d: { slug: string }) => d.slug === "cabai-rawit")
    ).toBe(true);

    const badReq = new NextRequest(
      "http://localhost:3000/api/ingredients/suggest?limit=999"
    );
    expect((await getIngredientSuggest(badReq)).status).toBe(400);
  });

  it("GET /api/recipes/[slug] returns 200 for valid slug, 404 for missing, and 400 for invalid slug format", async () => {
    const okRes = await getRecipeDetail(
      new NextRequest("http://localhost:3000/api/recipes/tumis-tahu-telur-kecap"),
      { params: Promise.resolve({ slug: "tumis-tahu-telur-kecap" }) }
    );
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.data.docCode).toBe("DOC-001");

    const notFoundRes = await getRecipeDetail(
      new NextRequest("http://localhost:3000/api/recipes/resep-tidak-ada"),
      { params: Promise.resolve({ slug: "resep-tidak-ada" }) }
    );
    expect(notFoundRes.status).toBe(404);
    expect((await notFoundRes.json()).error.code).toBe("NOT_FOUND");

    const badSlugRes = await getRecipeDetail(
      new NextRequest("http://localhost:3000/api/recipes/INVALID_SLUG!"),
      { params: Promise.resolve({ slug: "INVALID_SLUG!" }) }
    );
    expect(badSlugRes.status).toBe(400);
  });
});
