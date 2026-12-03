import { NextRequest, NextResponse } from "next/server";
import { SuggestQuerySchema } from "@/domain/schemas";
import { executeIngredientSuggest } from "@/ir/service";
import { jsonError } from "@/app/api/_lib/http";

export async function GET(req: NextRequest) {
  const limitRaw = req.nextUrl.searchParams.get("limit");
  const parsed = SuggestQuerySchema.safeParse({
    q: req.nextUrl.searchParams.get("q") ?? "",
    limit: limitRaw === null || limitRaw === "" ? 8 : Number(limitRaw),
  });

  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Parameter autocomplete bahan tidak valid.",
      parsed.error.flatten()
    );
  }

  try {
    const data = await executeIngredientSuggest(parsed.data.q, parsed.data.limit);
    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    console.error("GET /api/ingredients/suggest error:", err);
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Terjadi kesalahan saat mengambil saran bahan."
    );
  }
}
