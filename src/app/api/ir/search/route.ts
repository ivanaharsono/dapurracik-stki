import { NextRequest, NextResponse } from "next/server";
import { parseIrSearchUrlParams } from "@/domain/schemas";
import { BooleanQueryError } from "@/ir/boolean-retrieval";
import { executeIrSearch } from "@/ir/service";
import { jsonError } from "@/app/api/_lib/http";

export async function GET(req: NextRequest) {
  const parsed = parseIrSearchUrlParams(req.nextUrl.searchParams);
  if (!parsed.success) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Parameter pencarian IR tidak valid.",
      parsed.error.flatten()
    );
  }

  try {
    const result = await executeIrSearch(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof BooleanQueryError) {
      return jsonError(400, "INVALID_BOOLEAN_QUERY", err.message);
    }
    console.error("GET /api/ir/search error:", err);
    return jsonError(500, "INTERNAL_ERROR", "Terjadi kesalahan saat mencari dokumen.");
  }
}
