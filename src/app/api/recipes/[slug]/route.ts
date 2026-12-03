import { NextRequest, NextResponse } from "next/server";
import { RecipeSlugSchema } from "@/domain/schemas";
import { executeGetRecipeBySlug } from "@/ir/service";
import { jsonError } from "@/app/api/_lib/http";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const rawParams = await context.params;
  const parsed = RecipeSlugSchema.safeParse(rawParams);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Slug resep tidak valid.",
      parsed.error.flatten()
    );
  }

  try {
    const data = await executeGetRecipeBySlug(parsed.data.slug);
    if (!data) {
      return jsonError(
        404,
        "NOT_FOUND",
        `Resep dengan slug "${parsed.data.slug}" tidak ditemukan.`
      );
    }
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    console.error("GET /api/recipes/[slug] error:", err);
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Terjadi kesalahan saat mengambil detail resep."
    );
  }
}
