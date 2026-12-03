import { NextResponse } from "next/server";
import { executeIrEvaluation } from "@/ir/service";
import { jsonError } from "@/app/api/_lib/http";

export async function GET() {
  try {
    const report = await executeIrEvaluation();
    return NextResponse.json(report, { status: 200 });
  } catch (err) {
    console.error("GET /api/ir/evaluate error:", err);
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Terjadi kesalahan saat menghitung evaluasi IR."
    );
  }
}
