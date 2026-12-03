import { NextRequest, NextResponse } from "next/server";
import { parseSearchUrlParams } from "@/domain/schemas";
import { executePantryRecipeSearch } from "@/ir/service";
import { jsonError } from "@/app/api/_lib/http";

export async function GET(req: NextRequest) {
  const parsed = parseSearchUrlParams(req.nextUrl.searchParams);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Parameter pencarian resep tidak valid.",
      parsed.error.flatten()
    );
  }

  try {
    const {
      q,
      pantry,
      duration,
      equipment,
      diet,
      budget,
      exclude,
      assumeStaples,
      page,
      pageSize,
    } = parsed.data;

    const result = await executePantryRecipeSearch({
      pantrySlugs: pantry,
      query: q,
      duration,
      maxTimeMinutes: null,
      equipment,
      dietary: diet,
      budget,
      excludeIngredientSlugs: exclude,
      assumeStaples,
    });

    const totalItems = result.items.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const offset = (page - 1) * pageSize;
    const pagedItems = result.items.slice(offset, offset + pageSize);

    return NextResponse.json(
      {
        items: pagedItems,
        fallback: result.fallback,
        parsedIntent: result.parsedIntent,
        totalMatches: result.totalMatches,
        pagination: {
          page,
          pageSize,
          totalItems,
          totalPages,
        },
        elapsedMs: result.elapsedMs ?? 0,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("GET /api/recipes/search error:", err);
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Terjadi kesalahan saat mencari resep."
    );
  }
}
